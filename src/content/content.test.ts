import { describe, expect, it } from 'vitest';
import { articles, glossary, sourceGroups } from './academy';
import { guides } from './guides';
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
