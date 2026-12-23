import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import './styles.css';

import {
  calculateSeverance,
  LFT_VERSION,
  MINIMUM_WAGES,
  SeveranceInputError,
  UMA_VALUES,
  type Locale,
  type SeveranceResult,
} from '../../src/index.ts';
import { isUiKey, t, type UiKey } from './i18n.ts';
import { renderResult } from './render.ts';
import {
  decodeLocale,
  decodeState,
  EMPTY,
  encodeState,
  EXAMPLE,
  isComplete,
  linkState,
  NUMBER_FIELDS,
  pageUrl,
  parseCapture,
  toInput,
  unreadableFields,
  type CaptureProblem,
  type FormState,
  type NumberField,
} from './state.ts';

function $<T extends HTMLElement>(sel: string, type: new () => T): T {
  const el = document.querySelector(sel);
  if (!(el instanceof type)) throw new Error(`missing element ${sel}`);
  return el;
}

const form = $('#form', HTMLFormElement);
const resultBody = $('#result-body', HTMLDivElement);
const exampleNote = $('#example-note', HTMLParagraphElement);
const live = $('#live', HTMLParagraphElement);

// Screen readers hear only the new total, once typing pauses, not the whole table.
let announceTimer: ReturnType<typeof setTimeout> | undefined;
function announce(text: string): void {
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => {
    if (live.textContent !== text) live.textContent = text;
  }, 700);
}

let locale: Locale = 'es';
let state: FormState = { ...EXAMPLE };
let showingExample = true;
/** Fields whose text cannot be read as one number. There is no result until they are fixed. */
let unreadable = new Map<NumberField, CaptureProblem>();

// ------------------------------------------------------------------ i18n

function applyI18n(): void {
  document.documentElement.lang = locale === 'en' ? 'en' : 'es-MX';
  document.title = t(locale, 'meta.title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t(locale, 'meta.description'));
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.dataset['i18n'] ?? '';
    if (isUiKey(key)) el.textContent = t(locale, key);
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-attr]')) {
    const [attr, key] = (el.dataset['i18nAttr'] ?? '').split(':');
    if (attr && key && isUiKey(key)) el.setAttribute(attr, t(locale, key));
  }
  renderSources();
}

function renderSources(): void {
  const list = $('#sources', HTMLUListElement);
  const uma = UMA_VALUES[UMA_VALUES.length - 1];
  const items: [string, string, string][] = [[t(locale, 'footer.lft'), LFT_VERSION.lastReformDof, LFT_VERSION.url]];
  for (const mw of MINIMUM_WAGES.slice(-2)) {
    items.push([t(locale, 'footer.mw').replace('{year}', mw.from.slice(0, 4)), mw.source.dofDate, mw.source.url]);
  }
  if (uma) items.push([t(locale, 'footer.uma'), uma.source.dofDate, uma.source.url]);
  list.replaceChildren(
    ...items.map(([label, date, url]) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = url;
      a.rel = 'noopener';
      a.textContent = `${label} ${date}`;
      li.append(a);
      return li;
    }),
  );
}

// ------------------------------------------------------------------ form <-> state

type TextField = 'start' | 'end' | NumberField;
const TEXT_FIELDS: TextField[] = ['start', 'end', ...NUMBER_FIELDS];

const field = (name: string): HTMLInputElement => $(`#${name}`, HTMLInputElement);
const select = (name: string): HTMLSelectElement => $(`#${name}`, HTMLSelectElement);

function writeForm(s: FormState): void {
  for (const name of TEXT_FIELDS) field(name).value = s[name];
  select('period').value = s.period;
  select('seniorityBase').value = s.seniorityBase;
  select('mutualAs').value = s.mutualAs;
  select('twenty').value = s.twenty;
  field('tax').checked = s.tax;
  for (const r of form.querySelectorAll<HTMLInputElement>('input[name="zone"]')) r.checked = r.value === s.zone;
  for (const r of form.querySelectorAll<HTMLInputElement>('input[name="reason"]')) r.checked = r.value === s.reason;
}

function readForm(): FormState {
  const radio = (name: string): string =>
    form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';
  unreadable = new Map();
  const numbers = Object.fromEntries(
    NUMBER_FIELDS.map((n) => {
      const capture = parseCapture(field(n).value);
      if (!capture.ok) unreadable.set(n, capture.problem);
      return [n, capture.ok ? capture.value : ''];
    }),
  ) as Record<NumberField, string>;
  return {
    ...numbers,
    start: field('start').value,
    end: field('end').value,
    period: select('period').value as FormState['period'],
    zone: radio('zone') === 'zlfn' ? 'zlfn' : 'general',
    reason: (radio('reason') || 'resignation') as FormState['reason'],
    seniorityBase: select('seniorityBase').value as FormState['seniorityBase'],
    mutualAs: select('mutualAs').value as FormState['mutualAs'],
    twenty: select('twenty').value as FormState['twenty'],
    tax: field('tax').checked,
  };
}

// ------------------------------------------------------------------ compute

const ERROR_KEYS: Record<string, UiKey> = {
  startDate: 'error.startDate',
  endDate: 'error.endDate',
  'salary.amount': 'error.salary.amount',
  'indicators.minimumWageDaily': 'error.indicators.minimumWageDaily',
};

/** Form field behind each input path of the library. */
const FIELD_OF: Record<string, TextField> = {
  startDate: 'start',
  endDate: 'end',
  'salary.amount': 'salary',
  'salary.commissionsMonthlyAverage': 'commissions',
  'benefits.aguinaldoDays': 'aguinaldoDays',
  'benefits.vacationPremiumPercent': 'premium',
  'benefits.otherMonthly': 'other',
  'benefits.integratedDailySalary': 'sdi',
  'pending.wageDays': 'wageDays',
  'pending.vacationDaysFromPriorYears': 'priorVacation',
  'pending.vacationDaysTakenThisYear': 'takenVacation',
  'pending.aguinaldoPaid': 'aguinaldoPaid',
  'options.litigationMonths': 'months',
  'indicators.minimumWageDaily': 'mw',
  'indicators.umaDaily': 'uma',
};

function showError(id: string, message: string | null): void {
  const el = $(`#${id}`, HTMLParagraphElement);
  el.hidden = message === null;
  el.textContent = message ?? '';
}

function clearErrors(): void {
  for (const id of ['error-dates', 'error-salary', 'error-general']) showError(id, null);
  for (const el of form.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
}

/**
 * Says what is wrong where the result would be. Once the field is done (not
 * on every keystroke), it also marks it, opens its section and raises the alert.
 */
function fail(names: TextField[], message: string, typing: boolean): void {
  showInsteadOfResult(message);
  announce('');
  if (typing) return;
  for (const n of names) {
    field(n).setAttribute('aria-invalid', 'true');
    const section = field(n).closest('details');
    if (section) section.open = true;
  }
  const first = names[0];
  if (first === 'start' || first === 'end') showError('error-dates', message);
  else if (first === 'salary' || first === 'commissions') showError('error-salary', message);
  else showError('error-general', message);
}

function showInsteadOfResult(message: string): void {
  const p = document.createElement('p');
  p.className = 'empty';
  p.textContent = message;
  resultBody.replaceChildren(p);
}

/** Visible label of a field, to name it in an error. */
function labelOf(name: TextField): string {
  return field(name).closest('label')?.querySelector('[data-i18n]')?.textContent ?? name;
}

function update(typing = false): void {
  $('#mutual-field', HTMLLabelElement).hidden = state.reason !== 'mutual-agreement';
  exampleNote.hidden = !showingExample;
  // Behind "#", so the data never reaches the server. This also cleans old links with "?".
  history.replaceState(null, '', pageUrl(location.pathname, encodeState(state, locale)));
  clearErrors();

  if (unreadable.size > 0) {
    const messages = [...unreadable].map(([n, problem]) => `${labelOf(n)}: ${t(locale, `error.capture.${problem}`)}`);
    fail([...unreadable.keys()], messages.join(' '), typing);
    return;
  }
  if (!isComplete(state)) {
    showInsteadOfResult(t(locale, 'result.empty'));
    return;
  }

  let result: SeveranceResult;
  try {
    result = calculateSeverance(toInput(state), { locale });
  } catch (e) {
    if (!(e instanceof SeveranceInputError)) throw e;
    const name = FIELD_OF[e.field];
    const key = e.code ? (`error.${e.code}` as const) : ERROR_KEYS[e.field];
    const message = key ? t(locale, key) : `${name ? `${labelOf(name)}: ` : ''}${t(locale, 'error.generic')}`;
    fail(name ? [name] : [], message, typing);
    return;
  }
  resultBody.replaceChildren(renderResult(result, state, locale, location.href));
  announce(`${t(locale, 'result.total')}: ${result.totals.total.formatted}`);
}

// ------------------------------------------------------------------ events

for (const type of ['input', 'change']) {
  form.addEventListener(type, () => {
    state = readForm();
    showingExample = false;
    update(type === 'input');
  });
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
});

$('#reset', HTMLButtonElement).addEventListener('click', () => {
  state = { ...EMPTY };
  showingExample = false;
  writeForm(state);
  update();
  field('start').focus();
});

$('#lang', HTMLButtonElement).addEventListener('click', () => {
  locale = locale === 'es' ? 'en' : 'es';
  applyI18n();
  update();
});

// "#" holds the calculation, so the skip link moves the focus without touching the address.
$('a.skip', HTMLAnchorElement).addEventListener('click', (e) => {
  e.preventDefault();
  const result = $('#result', HTMLElement);
  result.focus();
  result.scrollIntoView();
});

resultBody.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
  if (!target) return;
  if (target.dataset['action'] === 'print') window.print();
  if (target.dataset['action'] === 'notices') {
    // A button and not a "#" link: the address holds the calculation.
    const title = $('#notices-title', HTMLHeadingElement);
    title.focus({ preventScroll: true });
    title.scrollIntoView();
  }
  if (target.dataset['action'] === 'copy') {
    const done = (): void => {
      target.textContent = t(locale, 'actions.copied');
      setTimeout(() => (target.textContent = t(locale, 'actions.copy')), 2000);
    };
    navigator.clipboard.writeText(location.href).then(done, () => {
      window.prompt(t(locale, 'actions.copy'), location.href);
    });
  }
});

// Print the ISR estimate too: open collapsed sections while printing.
let openedForPrint: HTMLDetailsElement[] = [];
window.addEventListener('beforeprint', () => {
  openedForPrint = [...resultBody.querySelectorAll<HTMLDetailsElement>('details:not([open])')];
  for (const d of openedForPrint) d.open = true;
});
window.addEventListener('afterprint', () => {
  for (const d of openedForPrint) d.open = false;
  openedForPrint = [];
});

// ------------------------------------------------------------------ boot

function load(): void {
  const link = linkState(location.hash, location.search);
  const fromLink = decodeState(link);
  locale = decodeLocale(link);
  state = fromLink ?? { ...EXAMPLE };
  showingExample = fromLink === null;
  writeForm(state);
  if (fromLink) {
    // Numbers of the link that cannot be read are shown as written, with their error.
    for (const [name, raw] of Object.entries(unreadableFields(link))) field(name).value = raw;
    state = readForm();
  } else {
    unreadable = new Map();
  }
  applyI18n();
  update();
}

load();
// Opening another shared link in the same tab only changes what follows "#".
window.addEventListener('hashchange', () => {
  if (location.hash.includes('=')) load();
  else update();
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
