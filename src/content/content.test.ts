import { describe, expect, it } from 'vitest';
import { articles, glossary, sourceGroups } from './academy';
import { guides } from './guides';
import { referenceGroups, referenceUrl } from './references';
import type { L10n } from './types';

// Keep in sync with ALLOWED_HOSTS in src-tauri/src/launch.rs
const LAUNCH_RS = await import('node:fs').then((fs) => fs.readFileSync(new URL('../../src-tauri/src/launch.rs', import.meta.url), 'utf8'));
const allowed = new Set([...LAUNCH_RS.matchAll(/^\s+"([a-z0-9.-]+)",$/gm)].map((m) => m[1]));

const full = (l: L10n) => l.cs.trim() !== '' && l.en.trim() !== '' && l.de.trim() !== '';
const host = (url: string) => new URL(url).host;

describe('academy', () => {
  it('articles are complete in three languages', () => {
    const ids = new Set<string>();
    for (const a of articles) {
      expect(ids.has(a.id), a.id).toBe(false);
      ids.add(a.id);
      expect(full(a.title) && full(a.summary) && full(a.body), a.id).toBe(true);
    }
  });
  it('every source is https on an allowlisted host', () => {
    const urls = [...articles.flatMap((a) => a.sources), ...sourceGroups.flatMap((g) => g.items)].map((s) => s.url);
    expect(allowed.size).toBeGreaterThan(10);
    for (const u of urls) {
      expect(u.startsWith('https://'), u).toBe(true);
      expect(allowed.has(host(u)), u).toBe(true);
    }
  });
  it('glossary rows have all three languages', () => {
    for (const g of glossary) expect(g.cs && g.en && g.de, g.en).toBeTruthy();
  });
});

describe('guides', () => {
  it('steps are unique and complete', () => {
    for (const g of guides) {
      expect(full(g.title) && full(g.summary), g.id).toBe(true);
      const ids = g.steps.map((s) => s.id);
      expect(new Set(ids).size, g.id).toBe(ids.length);
      for (const s of g.steps) expect(full(s.title) && full(s.body), `${g.id}/${s.id}`).toBe(true);
    }
  });
  it('bodies hold no links, local paths or HTML', () => {
    for (const g of guides) {
      for (const s of g.steps) {
        for (const text of Object.values(s.body)) {
          expect(text, s.id).not.toMatch(/https?:\/\/|[A-Z]:\\Users|\/home\/|<\/?(a|b|i|p|br|div|span|img|script|style|iframe|strong|em)\b/i);
        }
      }
    }
  });
});

describe('references', () => {
  const items = referenceGroups.flatMap((g) => g.items);
  const urls = [...items.flatMap((r) => (r.url ? [r.url] : [])), ...referenceGroups.flatMap((g) => g.links ?? []).map((x) => x.url)];
  it('every link is https on an allowlisted host, in every language', () => {
    expect(urls.length).toBeGreaterThan(20);
    for (const u of urls) {
      for (const l of ['cs', 'en', 'de'] as const) {
        const resolved = referenceUrl(u, l);
        expect(resolved.startsWith('https://'), resolved).toBe(true);
        expect(resolved.includes('{'), resolved).toBe(false);
        expect(allowed.has(host(resolved)), resolved).toBe(true);
      }
    }
  });
  it('EUR-Lex links open in the language of the app', () => {
    const lex = urls.filter((u) => host(referenceUrl(u, 'en')) === 'eur-lex.europa.eu');
    expect(lex.length).toBeGreaterThan(5);
    for (const u of lex) expect(referenceUrl(u, 'cs')).toContain('/legal-content/CS/');
  });
  it('groups and items are complete in three languages', () => {
    for (const g of referenceGroups) {
      expect(full(g.title) && full(g.intro), g.id).toBe(true);
      const codes = g.items.map((r) => r.code);
      expect(new Set(codes).size, g.id).toBe(codes.length);
      for (const r of g.items) expect(full(r.title) && full(r.note), r.code).toBe(true);
      for (const x of g.links ?? []) expect(full(x.label), x.url).toBe(true);
    }
  });
  it('items without a link of their own sit in a group that says where to find them', () => {
    for (const g of referenceGroups) if (g.items.some((r) => !r.url)) expect(g.links?.length, g.id).toBeGreaterThan(0);
  });
});
