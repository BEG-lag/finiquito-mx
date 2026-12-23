/**
 * Regression tests for the second review (2026-12-23): notices and texts.
 * No default amount changes; each case checks that too.
 */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { calculateSeverance, type Locale, type SeveranceInput, type SeveranceResult } from '../src/index.ts';
import { t } from '../web/src/i18n.ts';
import { EXAMPLE, isComplete, toInput } from '../web/src/state.ts';

const run = (
  startDate: string,
  endDate: string,
  amount: string,
  reason: SeveranceInput['reason'],
  rest: Partial<SeveranceInput> = {},
  locale: Locale = 'es',
): SeveranceResult =>
  calculateSeverance({ startDate, endDate, salary: { amount, period: 'monthly' }, reason, ...rest }, { locale });
const notice = (r: SeveranceResult, code: string) => r.notices.find((n) => n.code === code);
const total = (r: SeveranceResult): string => r.totals.total.formatted;

describe('1. SDI below the one that results from the benefits entered (arts. 84 and 89)', () => {
  const benefits = { aguinaldoDays: 60, vacationPremiumPercent: 50 };
  const at = (sdi: string, extra = {}) =>
    run('2018-01-01', '2026-06-30', '30000', 'unjustified-dismissal', {
      benefits: { ...benefits, integratedDailySalary: sdi, ...extra },
    });

  it('warns with the SDI and the total of those benefits', () => {
    const r = at('1050');
    expect(total(r)).toBe('$204,854.90');
    expect(notice(r, 'integrated-below-benefits')?.level).toBe('warning');
    expect(notice(r, 'integrated-below-benefits')?.message).toContain('$1,194.52');
    expect(notice(r, 'integrated-below-benefits')?.message).toContain('$217,861.70');
    expect(notice(at('1194.52'), 'integrated-below-benefits')).toBeUndefined();
  });

  it('counts the other monthly benefits too: 1,194.52 + 3,000/30 = 1,294.52', () => {
    expect(notice(at('1200', { otherMonthly: 3000 }), 'integrated-below-benefits')?.message).toContain('$1,294.52');
  });
});

describe('2. salary on the payment date (art. 48) vs the day the right arises (art. 89)', () => {
  it('is shown as a point to validate whenever the three months are owed', () => {
    for (const reason of ['unjustified-dismissal', 'worker-rescission'] as const) {
      const n = notice(run('2019-03-01', '2026-10-31', '25000', reason), 'salary-at-payment-date');
      expect(n?.level).toBe('warning');
      expect(n?.message).toContain('a la fecha en que se realice el pago');
      expect(n?.message).toMatch(/art\. 89/);
    }
    expect(notice(run('2019-03-01', '2026-10-31', '25000', 'resignation'), 'salary-at-payment-date')).toBeUndefined();
  });

  it('not before 2012-12-01: art. 48 did not say it yet', () => {
    const indicators = { minimumWageDaily: '62.33' };
    const at = (end: string) => run('2008-01-01', end, '15000', 'unjustified-dismissal', { indicators });
    expect(notice(at('2012-11-30'), 'salary-at-payment-date')).toBeUndefined();
    expect(notice(at('2012-12-01'), 'salary-at-payment-date')).toBeDefined();
  });
});

describe('3. salary below the minimum wage', () => {
  const at = (amount: string, benefits = {}) =>
    calculateSeverance({
      startDate: '2020-01-01',
      endDate: '2026-06-30',
      salary: { amount, period: 'daily' },
      reason: 'unjustified-dismissal',
      benefits,
    });

  it('says that the whole total is low and gives the one with the minimum wage', () => {
    expect(total(at('200'))).toBe('$47,783.35');
    expect(total(at('315.04'))).toBe('$61,142.86');
    const message = notice(at('200'), 'salary-below-minimum')?.message;
    expect(message).toMatch(/Todo el total/);
    expect(message).toContain('$61,142.86');
  });

  it('gives no figure when an SDI was entered, because it would mix both salaries', () => {
    const message = notice(at('200', { integratedDailySalary: '215' }), 'salary-below-minimum')?.message;
    expect(message).toMatch(/Todo el total/);
    expect(message).not.toContain('sería');
  });
});

describe('5. service year that crosses 2023-01-01 and closes on the anniversary', () => {
  it('2020-07-01 to 2023-06-30 warns like the day before', () => {
    // Year 3: new table 16 days; split 10 x 184/365 + 16 x 181/365 = 12.9753.
    const n = notice(run('2020-07-01', '2023-06-30', '15000', 'resignation'), 'vacation-year-across-reform');
    expect(n?.message).toContain('(16 días)');
    expect(n?.message).toContain('12.9753');
    expect(notice(run('2020-07-01', '2023-06-29', '15000', 'resignation'), 'vacation-year-across-reform')).toBeDefined();
    // The next year starts on 2023-07-01, and a year that starts on 2023-01-01 does not cross.
    expect(notice(run('2020-07-01', '2024-06-30', '15000', 'resignation'), 'vacation-year-across-reform')).toBeUndefined();
    expect(notice(run('2020-01-01', '2023-12-31', '15000', 'resignation'), 'vacation-year-across-reform')).toBeUndefined();
  });
});

describe('6. workers who only earn commissions', () => {
  it('the average alone gives the same total as typed as salary, with the notice', () => {
    const only = calculateSeverance({
      startDate: '2019-03-01',
      endDate: '2026-10-31',
      salary: { amount: '0', period: 'monthly', commissionsMonthlyAverage: '29500' },
      reason: 'resignation',
    });
    expect(total(only)).toBe('$30,436.09');
    expect(total(run('2019-03-01', '2026-10-31', '29500', 'resignation'))).toBe('$30,436.09');
    const n = notice(only, 'commissions-only');
    expect(n?.level).toBe('warning');
    expect(n?.message).toMatch(/289/);
    expect(n?.message).toMatch(/art\. 89, párrafo segundo/);
  });

  it('the mixed case also mentions art. 89, second paragraph', () => {
    const r = calculateSeverance({
      startDate: '2019-03-01',
      endDate: '2026-10-31',
      salary: { amount: '9500', period: 'monthly', commissionsMonthlyAverage: '20000' },
      reason: 'resignation',
    });
    expect(notice(r, 'commissions-as-salary')?.message).toMatch(/art\. 89, párrafo segundo/);
  });

  it('the form accepts it and the help leads there, not to the salary field', () => {
    const s = { ...EXAMPLE, salary: '', commissions: '29500' };
    expect(isComplete(s)).toBe(true);
    expect(isComplete({ ...s, commissions: '' })).toBe(false);
    expect(calculateSeverance(toInput(s)).salary.daily.amount).toBe('983.33');
    expect(t('es', 'form.commissions.hint')).toMatch(/deja vacío el salario/);
    expect(t('es', 'form.commissions.hint')).not.toMatch(/captura ese promedio como salario/);
    expect(t('es', 'limits.variable')).toMatch(/art\. 89, párrafo segundo/);
  });

  it('no salary at all is still an error', () => {
    expect(() => run('2019-03-01', '2026-10-31', '0', 'resignation')).toThrow(/greater than zero/);
  });
});

describe('8 to 10. texts and conventions', () => {
  it('8. excess of advanced vacation is presented as a criterion, with art. 110 fr. I', () => {
    const r = run('2026-01-01', '2026-06-30', '25000', 'resignation', { pending: { vacationDaysTakenThisYear: 10 } });
    const message = notice(r, 'vacation-taken-exceeds-accrued')?.message;
    expect(message).toMatch(/criterio/);
    expect(message).toMatch(/110, fr\. I/);
    expect(message).toMatch(/33/);
  });

  it('9. the December aguinaldo is only called full when it is', () => {
    expect(notice(run('2019-03-01', '2026-12-10', '25000', 'resignation'), 'aguinaldo-check-paid')?.message).toMatch(
      /proporcional de 2026 \(344 de 365 días/,
    );
    expect(notice(run('2019-03-01', '2026-12-31', '25000', 'resignation'), 'aguinaldo-check-paid')?.message).toMatch(
      /2026 completo/,
    );
  });

  it('10. hired on February 29: warns when the anniversary convention decides the premium', () => {
    const at = (end: string, reason: SeveranceInput['reason'] = 'resignation') => run('2012-02-29', end, '25000', reason);
    const r = at('2027-02-27');
    // 12 x 15 x 696.24 = 125,323.20
    expect(r.items.find((i) => i.id === 'seniority-premium')?.amount.formatted).toBe('$125,323.20');
    expect(notice(r, 'leap-day-anniversary')?.level).toBe('warning');
    expect(notice(r, 'leap-day-anniversary')?.message).toContain('$125,323.20');
    expect(notice(at('2027-02-28'), 'leap-day-anniversary')).toBeUndefined();
    expect(notice(at('2027-02-26'), 'leap-day-anniversary')).toBeUndefined();
    expect(notice(at('2027-02-27', 'unjustified-dismissal'), 'leap-day-anniversary')).toBeUndefined();
  });
});

describe('12. labor courts before and after the reform of DOF 2019-05-01', () => {
  const at = (end: string, reason: SeveranceInput['reason'], locale: Locale = 'es') =>
    run('2010-01-01', end, '15000', reason, { indicators: { minimumWageDaily: '102.68' } }, locale);
  const text = (end: string, reason: SeveranceInput['reason'], code: string, locale: Locale = 'es') =>
    notice(at(end, reason, locale), code)?.message;

  it.each(['es', 'en'] as const)('dismissal before 2019-05-02 names the Junta only (%s)', (locale) => {
    const old = text('2019-05-01', 'unjustified-dismissal', 'reinstatement-alternative', locale);
    expect(old).toMatch(/Junta de Conciliación y Arbitraje/);
    expect(old).not.toMatch(/Centro|684/);
    // Eighth transitory article: the Juntas kept the cases until the new bodies opened.
    const middle = text('2020-06-30', 'unjustified-dismissal', 'reinstatement-alternative', locale);
    expect(middle).toMatch(/684-B/);
    expect(middle).toMatch(/Junta/);
    const now = text('2026-06-30', 'unjustified-dismissal', 'reinstatement-alternative', locale);
    expect(now).toMatch(/684-B/);
    expect(now).not.toMatch(/Junta/);
  });

  it('the written notice of art. 47 follows the text of its time', () => {
    const en = (end: string) => text(end, 'justified-dismissal', 'justified-dismissal-notice', 'en');
    expect(en('2010-12-31')).toMatch(/Junta.*next five days/);
    expect(en('2018-06-30')).toMatch(/Junta.*five business days/);
    expect(en('2020-06-30')).toMatch(/labor court \(or with the Junta/);
    expect(en('2026-06-30')).not.toMatch(/Junta/);
    expect(text('2020-06-30', 'justified-dismissal', 'justified-dismissal-notice')).toMatch(/Tribunal \(o a la Junta/);
    expect(text('2010-12-31', 'justified-dismissal', 'justified-dismissal-notice')).toMatch(/Junta.*cinco días siguientes/);
    expect(text('2018-06-30', 'justified-dismissal', 'justified-dismissal-notice')).toMatch(/Junta.*cinco días hábiles/);
    expect(text('2018-06-30', 'justified-dismissal', 'justified-dismissal-notice')).not.toMatch(/Tribunal|presume/);
    expect(text('2026-06-30', 'justified-dismissal', 'justified-dismissal-notice')).toMatch(/Tribunal.*presume/);
  });
});

describe('4, 13 and the count of warnings', () => {
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');

  it('4. platforms, domestic work, permanent staff and last year’s aguinaldo are on the page', () => {
    for (const key of ['limits.platforms', 'limits.home', 'limits.permanent', 'limits.priorAguinaldo'] as const) {
      expect(html).toContain(`data-i18n="${key}"`);
    }
    expect(t('es', 'limits.permanent')).toMatch(/de planta \(art\. 162\)/);
    expect(t('es', 'limits.platforms')).toMatch(/291-A/);
    expect(t('es', 'limits.home')).toMatch(/331/);
  });

  it('13. the English disclaimer covers tax advice', () => {
    expect(t('en', 'disclaimer.body')).toContain('Not legal or tax advice');
  });

  it('the count has singular and plural', () => {
    expect(t('es', 'notices.count.one')).toBe('1 advertencia abajo: revísala');
    expect(t('es', 'notices.count.many').replace('{n}', '3')).toBe('3 advertencias abajo: revísalas');
  });
});

describe('7. service worker: network first for the page', () => {
  type Handler = (event: Record<string, unknown>) => void;
  const ORIGIN = 'https://beg-lag.github.io/finiquito-mx/';
  const abs = (k: unknown): string => new URL(typeof k === 'string' ? k : (k as { url: string }).url, ORIGIN).href;
  const response = (body: string, ok = true) => ({ ok, body, clone: () => ({ ok, body }) });
  type Fake = ReturnType<typeof response> | { ok: boolean; body: string };

  function load(online: () => boolean, caches0: Record<string, string[]> = {}, ok = true, openPage = `${ORIGIN}?s=25000`) {
    const store = new Map(
      Object.entries(caches0).map(([name, urls]) => [name, new Map<string, Fake>(urls.map((u) => [abs(u), response('vieja')]))]),
    );
    const handlers: Record<string, Handler> = {};
    const navigated: string[] = [];
    const fetched: string[] = [];
    const get = (name: string) => {
      const found = store.get(name) ?? new Map<string, Fake>();
      store.set(name, found);
      return found;
    };
    runInNewContext(readFileSync(new URL('../web/public/sw.js', import.meta.url), 'utf8'), {
      URL,
      Promise,
      caches: {
        keys: () => Promise.resolve([...store.keys()]),
        delete: (k: string) => Promise.resolve(store.delete(k)),
        open: (name: string) =>
          Promise.resolve({
            addAll: (urls: string[]) => {
              for (const u of urls) get(name).set(abs(u), response('instalada'));
              return Promise.resolve();
            },
            match: (k: unknown) => Promise.resolve(get(name).get(abs(k))),
            put: (k: unknown, v: Fake) => Promise.resolve(get(name).set(abs(k), v)),
          }),
      },
      fetch: (k: unknown) => {
        fetched.push(abs(k));
        return online() ? Promise.resolve(response('red', ok)) : Promise.reject(new TypeError('offline'));
      },
      self: {
        location: new URL(`${ORIGIN}sw.js`),
        clients: {
          claim: () => Promise.resolve(),
          matchAll: () =>
            Promise.resolve([
              { url: openPage, navigate: (u: string) => (navigated.push(u), Promise.resolve(null)) },
            ]),
        },
        skipWaiting: () => Promise.resolve(),
        addEventListener: (name: string, fn: Handler) => (handlers[name] = fn),
      },
    });
    const wait = async (name: string): Promise<void> => {
      let done: unknown;
      handlers[name]?.({ waitUntil: (p: unknown) => (done = p) });
      await done;
    };
    const open = async (url: string, mode = 'navigate'): Promise<string | undefined> => {
      let done: unknown;
      handlers['fetch']?.({ request: { method: 'GET', mode, url: abs(url) }, respondWith: (p: unknown) => (done = p) });
      return ((await done) as Fake | undefined)?.body;
    };
    return { wait, open, store, navigated, fetched };
  }

  it('with a connection it serves the published page, not the saved one', async () => {
    const sw = load(() => true);
    await sw.wait('install');
    expect(await sw.open('./?i=2019-03-01&s=25000')).toBe('red');
    expect(sw.fetched).toEqual([`${ORIGIN}index.html`]);
  });

  it('without a connection it keeps working, with the last copy', async () => {
    let online = true;
    const sw = load(() => online);
    await sw.wait('install');
    online = false;
    expect(await sw.open('./')).toBe('instalada');
    expect(await sw.open('./favicon.svg', 'no-cors')).toBe('instalada');
    online = true;
    await sw.open('./');
    online = false;
    expect(await sw.open('./?s=1')).toBe('red');
  });

  it('a server error does not replace a working copy', async () => {
    const sw = load(() => true, {}, false);
    await sw.wait('install');
    expect(await sw.open('./')).toBe('instalada');
  });

  it('hashed files are still served from the cache', async () => {
    const sw = load(() => true);
    await sw.wait('install');
    expect(await sw.open('./favicon.svg', 'no-cors')).toBe('instalada');
  });

  it('whoever has the old cache-first version open gets the new page once, and other caches stay', async () => {
    const sw = load(() => true, { 'finiquito-mx-0123456789': ['./index.html'], 'plazos-mx-1': ['./index.html'] });
    await sw.wait('install');
    await sw.wait('activate');
    expect(sw.navigated).toEqual([`${ORIGIN}?s=25000`]);
    expect([...sw.store.keys()]).toEqual(['plazos-mx-1', 'finiquito-mx-r2-dev']);
    // Same address with "#" would only scroll: a new link keeps its data and changes the query.
    for (const [open, target] of [
      [`${ORIGIN}#i=2018-01-01&s=30000`, `${ORIGIN}?recarga#i=2018-01-01&s=30000`],
      [`${ORIGIN}?s=25000#result`, `${ORIGIN}?s=25000`],
    ] as const) {
      const page = load(() => true, { 'finiquito-mx-0123456789': ['./index.html'] }, true, open);
      await page.wait('activate');
      expect(page.navigated).toEqual([target]);
    }
    const later = load(() => true, { 'finiquito-mx-r2-0123456789': ['./index.html'] });
    await later.wait('install');
    await later.wait('activate');
    expect(later.navigated).toEqual([]);
    expect([...later.store.keys()]).toEqual(['finiquito-mx-r2-dev']);
  });
});

describe('found in the browser', () => {
  it('what the page hides stays hidden, whatever display its class sets', () => {
    const css = readFileSync(new URL('../web/src/styles.css', import.meta.url), 'utf8');
    expect(css).toMatch(/^\[hidden\] \{\s*display: none !important;/m);
  });
});
