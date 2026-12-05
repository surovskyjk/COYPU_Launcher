import { describe, expect, it } from 'vitest';
import { cs } from './cs';
import { de } from './de';
import { en } from './en';

type Tree = { [k: string]: unknown };

function leaves(obj: unknown, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof obj === 'string') out.set(prefix, obj);
  else if (Array.isArray(obj)) obj.forEach((v, i) => leaves(v, `${prefix}[${i}]`).forEach((s, k) => out.set(k, s)));
  else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Tree)) leaves(v, prefix ? `${prefix}.${k}` : k).forEach((s, key) => out.set(key, s));
  }
  return out;
}

const placeholders = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join(',');
const forms: Record<string, number> = { en: 2, cs: 3, de: 2 };

describe('translations', () => {
  const ref = leaves(en);
  it('English plurals have one and other', () => {
    for (const [k, v] of ref) if (v.includes('|')) expect(v.split('|').length, k).toBe(forms.en);
  });
  for (const [name, dict] of [['cs', cs], ['de', de]] as const) {
    it(`${name} has exactly the English keys`, () => {
      const keys = leaves(dict);
      expect([...keys.keys()].sort()).toEqual([...ref.keys()].sort());
    });
    it(`${name} keeps every placeholder and leaves nothing empty`, () => {
      for (const [k, v] of leaves(dict)) {
        expect(v.trim().length, k).toBeGreaterThan(0);
        expect(placeholders(v), k).toBe(placeholders(ref.get(k) ?? ''));
      }
    });
    it(`${name} writes every plural form`, () => {
      for (const [k, v] of leaves(dict)) {
        if (ref.get(k)?.includes('|')) expect(v.split('|').length, k).toBe(forms[name]);
        else expect(v.includes('|'), k).toBe(false);
      }
    });
  }
});

describe('plural', () => {
  it('picks one, few and other in Czech and one and other in English', async () => {
    const { plural, setLang } = await import('./index');
    setLang('cs');
    expect([1, 2, 4, 5, 0].map((n) => plural(cs.folders.files, n))).toEqual(['1 soubor', '2 soubory', '4 soubory', '5 souborů', '0 souborů']);
    expect(plural(cs.guides.progress, 1, { d: 0 })).toBe('0 z 1 kroku');
    setLang('en');
    expect([1, 3].map((n) => plural(en.folders.files, n))).toEqual(['1 file', '3 files']);
    setLang('de');
    expect(plural(de.files.curves, 1)).toBe('1 Kreisbogen');
  });
});

describe('fold', () => {
  it('matches search terms without diacritics or case', async () => {
    const { fold } = await import('./index');
    expect(fold('Převýšení')).toBe('prevyseni');
    expect(fold('Überhöhung')).toBe('uberhohung');
    expect(fold('Přechodnice').includes(fold('prechod'))).toBe(true);
  });
});
