/**
 * Regression tests for the web layer, audit of 2026-12-23: captured amounts,
 * privacy of the link, service worker and visible limits.
 */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { calculateSeverance } from '../src/index.ts';
import { isUiKey, t } from '../web/src/i18n.ts';
import {
  decodeState,
  encodeState,
  EXAMPLE,
  linkState,
  pageUrl,
  parseCapture,
  toInput,
  unreadableFields,
} from '../web/src/state.ts';

const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');

describe('10. captured amounts are never reinterpreted in silence', () => {
  it.each([
    ['25000', '25000'],
    ['25,000', '25000'],
    ['$25,000.50', '25000.50'],
    ['1,234,567.89', '1234567.89'],
    [' 25000.5 ', '25000.5'],
    ['.5', '0.5'],
    ['0.125', '0.125'],
    ['2932.755', '2932.755'],
    ['5.', '5'],
    ['', ''],
  ])('reads %j as %j', (raw, value) => {
    expect(parseCapture(raw)).toEqual({ ok: true, value });
  });

  it.each([
    ['25000,50', 'comma'], // was read as 2,500,050
    ['25,00', 'comma'],
    ['1,5', 'comma'],
    ['1,23,456', 'comma'],
    ['25.000,50', 'comma'],
    ['25.000', 'dot'], // was read as 25
    ['416.667', 'dot'],
    ['1.234.567', 'format'],
    ['-3', 'format'],
    ['abc', 'format'],
    ['1/2', 'format'],
    ['1e5', 'format'],
    ['25 000', 'format'],
    ['1.23456', 'format'],
    ['1234567890', 'format'],
  ])('rejects %j (%s)', (raw, problem) => {
    expect(parseCapture(raw)).toEqual({ ok: false, problem });
  });

  it('form and link agree: ".5" pending days give the same total both ways', () => {
    const captured = parseCapture('.5');
    const state = { ...EXAMPLE, priorVacation: captured.ok ? captured.value : '' };
    const again = decodeState(encodeState(state, 'es'));
    expect(again).toEqual(state);
    expect(calculateSeverance(toInput(state)).totals.total.amount).toBe('163527.70');
  });

  it('values of a link that cannot be read are reported, not dropped', () => {
    expect(unreadableFields('i=2019-03-01&f=2026-10-31&s=25.000&sp=-3&ag=30')).toEqual({
      salary: '25.000',
      wageDays: '-3',
    });
    expect(unreadableFields(encodeState(EXAMPLE, 'es'))).toEqual({});
    expect(unreadableFields(`i=2019-02-30x&s=${'9'.repeat(500)}`)['salary']).toHaveLength(24);
  });
});

describe('8. the data stays behind # and never reaches the server', () => {
  it('writes the state after #, with nothing before it', () => {
    const url = new URL(pageUrl('/finiquito-mx/', encodeState(EXAMPLE, 'es')), 'https://beg-lag.github.io');
    expect(url.search).toBe('');
    expect(url.pathname).toBe('/finiquito-mx/');
    expect(decodeState(linkState(url.hash, url.search))).toEqual(EXAMPLE);
  });

  it('still reads old links with ?, and # wins when both exist', () => {
    const old = '?i=2019-03-01&f=2026-10-31&s=25000&p=m&m=inj';
    expect(decodeState(linkState('', old))).toEqual(EXAMPLE);
    expect(decodeState(linkState('#result', old))).toEqual(EXAMPLE);
    expect(decodeState(linkState('#i=2020-01-01&f=2026-10-31&s=9&p=m&m=ren', old))?.start).toBe('2020-01-01');
    expect(linkState('#lang=en', '')).toBe('lang=en');
  });

  it('the new fields travel in the link', () => {
    const s = { ...EXAMPLE, commissions: '20000', aguinaldoPaid: '3000' };
    expect(decodeState(encodeState(s, 'es'))).toEqual(s);
    expect(toInput(s).salary.commissionsMonthlyAverage).toBe('20000');
    expect(toInput(s).pending?.aguinaldoPaid).toBe('3000');
  });
});

describe('8 and 11. service worker', () => {
  type Handler = (event: Record<string, unknown>) => void;
  function load(cacheNames: string[]) {
    const handlers: Record<string, Handler> = {};
    const deleted: string[] = [];
    const fetched: unknown[] = [];
    const cache = { match: () => Promise.resolve(undefined), put: () => Promise.resolve(), addAll: () => Promise.resolve() };
    runInNewContext(readFileSync(new URL('../web/public/sw.js', import.meta.url), 'utf8'), {
      URL,
      Promise,
      caches: {
        keys: () => Promise.resolve(cacheNames),
        delete: (k: string) => Promise.resolve(deleted.push(k)),
        open: () => Promise.resolve(cache),
      },
      fetch: (r: unknown) => {
        fetched.push(r);
        return Promise.resolve({ ok: true, clone: () => ({}) });
      },
      self: {
        location: { origin: 'https://beg-lag.github.io' },
        clients: { claim: () => undefined, matchAll: () => Promise.resolve([]) },
        skipWaiting: () => undefined,
        addEventListener: (name: string, fn: Handler) => (handlers[name] = fn),
      },
    });
    return { handlers, deleted, fetched };
  }

  it('deletes only its own old caches: other calculators share the origin', async () => {
    const { handlers, deleted } = load(['finiquito-mx-r2-dev', 'finiquito-mx-old', 'plazos-mx-1', 'usura-mx-2']);
    let done: unknown;
    handlers['activate']?.({ waitUntil: (p: unknown) => (done = p) });
    await done;
    expect(deleted).toEqual(['finiquito-mx-old']);
  });

  it('an old link with ? does not send its data to the server again', async () => {
    const { handlers, fetched } = load([]);
    let done: unknown;
    handlers['fetch']?.({
      request: { method: 'GET', mode: 'navigate', url: 'https://beg-lag.github.io/finiquito-mx/?s=25000' },
      respondWith: (p: unknown) => (done = p),
    });
    await done;
    expect(fetched).toEqual(['./index.html']);
  });
});

describe('6 and 3. what the page says', () => {
  it('shows the limits on the page, outside the README', () => {
    expect(html).toContain('id="limits"');
    const text = (['limits.ptu', 'limits.term', 'limits.death', 'limits.disability'] as const).map((k) => t('es', k)).join(' ');
    for (const words of ['PTU', 'tiempo determinado', 'Muerte', 'ncapacidad', '54']) expect(text).toContain(words);
  });

  it('tells apart completed years from days in advance', () => {
    expect(t('es', 'form.priorVacation')).toMatch(/ya cumplidos/);
    expect(t('es', 'form.takenVacation')).toMatch(/por adelantado/);
  });

  it('the HTML and the Spanish dictionary say the same', () => {
    const plain = (s: string): string => s.replace(/\s+/g, ' ').trim();
    const found = [...html.matchAll(/data-i18n="([^"]+)"[^>]*>([^<]*)</g)];
    expect(found.length).toBeGreaterThan(60);
    for (const [, key = '', text = ''] of found) {
      expect(isUiKey(key), key).toBe(true);
      if (isUiKey(key)) expect(plain(text), key).toBe(t('es', key));
    }
  });
});
