import { readdirSync, readFileSync } from 'node:fs';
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

/** Without {z}: the Czech preposition z or ze, a word the other languages do not have */
const placeholders = (s: string) => [...new Set([...s.matchAll(/\{((?!z\})\w+)\}/g)].map((m) => m[1]))].sort().join(',');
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

describe('the note that the Launcher is unfinished', () => {
  it('stands at the top of the README with the words of the app', () => {
    const top = readFileSync('README.md', 'utf8').split('\n![')[0];
    for (const { unfinished: u } of [en, cs, de]) expect(top).toContain(`> **${u.label}.** ${u.note}\n`);
  });
});

describe('plural', () => {
  it('picks one, few and other in Czech and one and other in English', async () => {
    const { czechOf, plural, setLang } = await import('./index');
    setLang('cs');
    expect([1, 2, 4, 5, 0].map((n) => plural(cs.folders.files, n))).toEqual(['1 soubor', '2 soubory', '4 soubory', '5 souborů', '0 souborů']);
    const steps = (d: number, n: number) => plural(cs.guides.progress, n, { d, z: czechOf(n) });
    expect([steps(0, 1), steps(2, 5), steps(2, 6), steps(2, 17), steps(1, 3)]).toEqual(['0 z 1 kroku', '2 z 5 kroků', '2 ze 6 kroků', '2 ze 17 kroků', '1 ze 3 kroků']);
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

describe('numbers', () => {
  it('are written the way of each language, with a real minus and the unit', async () => {
    const { fmtBytes, fmtLength, fmtNumber, fmtPlace, fmtUnit, setLang } = await import('./index');
    setLang('cs');
    expect(fmtNumber(1650)).toBe('1\u202f650');
    expect(fmtNumber(-12.5, 1)).toBe('\u221212,5');
    expect(fmtNumber(-0.01, 1)).toBe('0,0');
    expect(fmtPlace(6424)).toBe('km\u00a06,424');
    expect(fmtLength(18185)).toBe('18,185\u00a0km');
    expect(fmtUnit(300, 'm')).toBe('300\u00a0m');
    expect(fmtBytes(1536 * 1024)).toBe('1,5\u00a0MB');
    setLang('de');
    expect(fmtNumber(1650.5, 1)).toBe('1\u202f650,5');
    setLang('en');
    expect(fmtNumber(1650.5, 1)).toBe('1,650.5');
  });
});

describe('the language of the COYPU design manual', () => {
  const texts = [['cs', cs], ['en', en], ['de', de]].flatMap(([l, d]) => [...leaves(d)].map(([k, v]) => [`${l} ${k}`, v] as const));
  it('uses the names of the tools: COYPU alone is the family', () => {
    for (const [k, v] of texts) {
      expect(v, k).not.toMatch(/TrackDesignUtility/);
      expect(v, k).not.toMatch(/(projekt|project|v|in|pro|for|für|von) COYPU(?=[.,: ]|$)(?! (Feeder|Speed|Karto|Builder|Designer|Cadastre|Launcher|project|chain|tool))/i);
    }
  });
  it('shouts nowhere and keeps to the signs of the font', () => {
    for (const [k, v] of texts) {
      expect(v, k).not.toMatch(/\b(NOT|NICHT|NEODPOVÍDÁ|POZOR|WARNING|ACHTUNG)\b/);
      expect(v, k).not.toMatch(/[⌀≐▲▼▸]|\.\.\./);
    }
  });
});

describe('docs/design/german-terms.md', () => {
  const texts = ['src/i18n/de.ts', ...readdirSync('src/content', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => `src/content/${f}`)]
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n');
  const page = readFileSync('docs/design/german-terms.md', 'utf8');
  const column = (text: string, n: number) => text
    .split('\n')
    .filter((l) => /^\| (?!Czech|-)/.test(l))
    .flatMap((l) => l.split('|')[n].split(', ').map((w) => w.trim()));

  it('lists only words the program uses', () => {
    const words = column(page, 3);
    expect(words.length).toBeGreaterThan(20);
    for (const w of words) expect(texts, w).toContain(w);
  });

  it('has replaced the words it does not use', () => {
    // These two also have a meaning of their own: the official kilometres of a line, and a route
    const words = column(page.split('## Still to be confirmed')[0], 4).filter((w) => !['Kilometrierung', 'Trasse'].includes(w));
    expect(words.length).toBeGreaterThan(10);
    // "(Tangentenabrückung)" stays beside Abrückmaß, so a word counts only from its beginning
    for (const w of words) expect(texts, w).not.toMatch(new RegExp(`(?<![A-Za-zäöüß])${w}`));
  });
});
