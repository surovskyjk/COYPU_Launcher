// Language selection and string lookup. The language is chosen on first start (suggested from the
// system language) and stored in the launcher settings.
import { cs } from './cs';
import { de } from './de';
import { en, type Dict } from './en';
import type { Lang } from '../content/types';

export type { Lang };
export const LANGS: Lang[] = ['cs', 'en', 'de'];
const dicts: Record<Lang, Dict> = { cs, en, de };

let current: Lang = 'en';
let dict: Dict = en;
const listeners = new Set<() => void>();

export function suggestLang(): Lang {
  for (const l of navigator.languages ?? [navigator.language]) {
    const code = l.slice(0, 2).toLowerCase();
    if (code === 'cs' || code === 'sk') return 'cs';
    if (code === 'de') return 'de';
    if (code === 'en') return 'en';
  }
  return 'en';
}

export function setLang(l: Lang) {
  current = l;
  dict = dicts[l];
  if (typeof document !== 'undefined') document.documentElement.lang = l;
  for (const fn of listeners) fn();
}

export function lang(): Lang {
  return current;
}

export function onLangChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The current dictionary: `t().tools.install`. */
export function t(): Dict {
  return dict;
}

export function dictFor(l: Lang): Dict {
  return dicts[l];
}

/** Replace `{name}` placeholders. */
export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}

const locales: Record<Lang, string> = { cs: 'cs-CZ', en: 'en-GB', de: 'de-DE' };

export function locale(): string {
  return locales[current];
}

/** Plural categories, in the order their forms are written: `'{n} file|{n} files'`, in Czech `one|few|other`. */
const pluralOrder: Record<Lang, string[]> = { cs: ['one', 'few', 'other'], en: ['one', 'other'], de: ['one', 'other'] };

/** The form of a `|`-separated plural string that fits `n`, with `{n}` and any other placeholders filled. */
export function plural(forms: string, n: number, values: Record<string, string | number> = {}): string {
  const list = forms.split('|');
  const order = pluralOrder[current];
  const i = order.indexOf(new Intl.PluralRules(locale()).select(n));
  const form = list[i >= 0 ? i : order.length - 1] ?? list[list.length - 1];
  return fmt(form, { ...values, n: fmtNumber(n) });
}

/** The Czech "z" is said "ze" before some numbers: "2 ze 17 kroků", but "2 z 5 kroků". */
export const czechOf = (n: number): string => ([2, 3, 4, 6, 7, 12, 13, 14, 16, 17].includes(n) || (n >= 20 && n < 50) || (n >= 60 && n < 80) ? 'ze' : 'z');

/** Decimal comma and thousands with a narrow space in Czech and German, a point and a comma in English; a real minus. */
export function fmtNumber(n: number, digits = 0): string {
  const parts = new Intl.NumberFormat(locale(), { maximumFractionDigits: digits, minimumFractionDigits: digits, signDisplay: 'negative' }).formatToParts(n);
  return parts.map((p) => (p.type === 'minusSign' ? '\u2212' : p.type === 'group' && current !== 'en' ? '\u202f' : p.value)).join('');
}

/** A value with its unit; the two stay on one line. */
export function fmtUnit(n: number, unit: string, digits = 0): string {
  return `${fmtNumber(n, digits)}\u00a0${unit}`;
}

/** A length of a line, from metres: `18,185 km`. */
export function fmtLength(m: number): string {
  return fmtUnit(m / 1000, dict.units.km, 3);
}

/** A place on a line, from metres: `km 6,450`. */
export function fmtPlace(m: number): string {
  return `${dict.units.km}\u00a0${fmtNumber(m / 1000, 3)}`;
}

export function fmtBytes(n: number): string {
  const u = dict.units;
  if (n < 1024) return fmtUnit(n, u.B);
  if (n < 1024 ** 2) return fmtUnit(n / 1024, u.kB);
  if (n < 1024 ** 3) return fmtUnit(n / 1024 ** 2, u.MB, 1);
  return fmtUnit(n / 1024 ** 3, u.GB, 2);
}

export function fmtDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return dict.common.never;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return dict.common.unknown;
  return new Intl.DateTimeFormat(locale(), withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }).format(d);
}

/** Pick the current language from a localised record. */
export function loc<T>(r: Record<Lang, T>): T {
  return r[current];
}

/** Lower case without diacritics, so that "prevyseni" finds "převýšení" and "uberhohung" finds "Überhöhung". */
export function fold(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
}
