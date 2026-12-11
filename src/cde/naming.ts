// The container naming rules, mirrored from src-tauri/src/cde/naming.rs so the forms can check values as
// they are typed. The Rust side checks again on every save; the tests keep both in step.
import type { Naming, Preset, State, Text } from './api';

export interface FieldProblem { key: string; code: 'required' | 'delimiter' | 'chars' | 'not_in_list' | 'pattern' | 'too_short' | 'too_long' }

/** `#` a digit, `A` a capital letter, `*` a capital letter or digit; any other character stands for itself. */
export function matchesPattern(pattern: string, value: string): boolean {
  const p = [...pattern];
  const v = [...value];
  return p.length === v.length && p.every((pc, i) => {
    const vc = v[i];
    if (pc === '#') return /^[0-9]$/.test(vc);
    if (pc === 'A') return /^[A-Z]$/.test(vc);
    if (pc === '*') return /^[A-Z0-9]$/.test(vc);
    return pc === vc;
  });
}

const fieldCharsOk = (v: string) => /^[A-Za-z0-9_.-]*$/.test(v);

export function checkFields(naming: Naming, values: Record<string, string>): FieldProblem[] {
  const out: FieldProblem[] = [];
  for (const f of naming.fields) {
    const v = (values[f.key] ?? '').trim();
    const len = [...v].length;
    let code: FieldProblem['code'] | null = null;
    if (!v) code = f.optional ? null : 'required';
    else if (v.includes(naming.delimiter)) code = 'delimiter';
    else if (!fieldCharsOk(v)) code = 'chars';
    else if ((f.kind ?? 'free') === 'list' && !(f.values ?? []).some((c) => c.code === v)) code = 'not_in_list';
    else if (f.kind === 'pattern' && !matchesPattern(f.pattern ?? '', v)) code = 'pattern';
    else if ((f.kind ?? 'free') === 'free' && len < (f.minLen ?? 1)) code = 'too_short';
    else if ((f.kind ?? 'free') === 'free' && len > (f.maxLen ?? 12)) code = 'too_long';
    if (code) out.push({ key: f.key, code });
  }
  return out;
}

export function compose(naming: Naming, values: Record<string, string>): string {
  return naming.fields.map((f) => (values[f.key] ?? '').trim()).filter(Boolean).join(naming.delimiter);
}

export function textOf(t: Text | undefined, lang: string): string {
  if (!t) return '';
  if (typeof t === 'string') return t;
  return t[lang] ?? t.en ?? Object.values(t)[0] ?? '';
}

/** Moves allowed between states (ISO 19650-1: share for review, publish what was reviewed, archive). */
export function allowedTargets(from: State): State[] {
  switch (from) {
    case 'wip': return ['wip', 'shared', 'archived'];
    case 'shared': return ['wip', 'published', 'archived'];
    case 'published': return ['wip', 'archived'];
    case 'archived': return ['wip'];
  }
}

export function revisionPattern(p: Preset, s: State): string {
  return s === 'wip' ? p.revisions.wip : s === 'shared' ? p.revisions.shared : p.revisions.published;
}

/** Fill a revision pattern with numbers: the first numeric group with `n`, the others with 1. */
function fill(pattern: string, n: number): string {
  let out = '';
  let first = true;
  for (const group of pattern.match(/#+|[^#]+/g) ?? []) {
    if (group.startsWith('#')) {
      out += String(first ? n : 1).padStart(group.length, '0');
      first = false;
    } else {
      out += group.replace(/A/g, 'A').replace(/\*/g, '0');
    }
  }
  return out;
}

/** The first number in a revision code (`P02.01` → 2), or 0. */
function major(rev: string): number {
  const m = rev.match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

/**
 * A suggested revision for moving to `to`: the next number of that state's revisions in the history, so
 * P01 → P02 and C01 → C02; work in progress continues the next shared number (P02.01).
 */
export function suggestRevision(p: Preset, history: { to: State; revision: string }[], to: State): string {
  const pattern = revisionPattern(p, to);
  const last = (s: State) => [...history].reverse().find((t) => t.to === s && t.revision)?.revision ?? '';
  if (to === 'wip') {
    const shared = major(last('shared'));
    const wip = last('wip');
    if (wip && major(wip) > shared) {
      // Already working towards the next shared revision: bump the minor number
      const nums = wip.match(/\d+/g) ?? [];
      if (nums.length > 1 && matchesPattern(pattern, wip)) {
        const width = nums[nums.length - 1].length;
        const next = String(parseInt(nums[nums.length - 1], 10) + 1).padStart(width, '0');
        const idx = wip.lastIndexOf(nums[nums.length - 1]);
        const candidate = wip.slice(0, idx) + next + wip.slice(idx + width);
        if (matchesPattern(pattern, candidate)) return candidate;
      }
      return wip;
    }
    return fill(pattern, shared + 1);
  }
  const prev = major(last(to));
  return fill(pattern, prev + 1);
}

export function isOverdue(due: string, done: boolean, today = new Date()): boolean {
  if (!due || done) return false;
  const iso = today.toISOString().slice(0, 10);
  return due < iso;
}

/**
 * Suggested fields for a new deliverable: the preset's defaults, the next free number for a counter field
 * (a pattern of only `#`), and for a free-text field without a default the value most deliverables already
 * use, typically the originator's code.
 */
export function suggestFields(p: Preset, projectCode: string, existing: Record<string, string>[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of p.naming.fields) {
    const kind = f.kind ?? 'free';
    let v = (f.default ?? '').replace('{project}', projectCode);
    if (!v && kind === 'pattern' && f.pattern && /^#+$/.test(f.pattern)) {
      const used = existing.map((e) => e[f.key] ?? '').filter((s) => /^\d+$/.test(s)).map((s) => parseInt(s, 10));
      const next = String(Math.max(0, ...used) + 1);
      if (next.length <= f.pattern.length) v = next.padStart(f.pattern.length, '0');
    } else if (!v && kind === 'free') {
      const counts = new Map<string, number>();
      for (const e of existing) {
        const x = e[f.key];
        if (x) counts.set(x, (counts.get(x) ?? 0) + 1);
      }
      let n = 0;
      for (const [x, c] of counts) {
        if (c > n) {
          v = x;
          n = c;
        }
      }
    }
    if (v) out[f.key] = v;
  }
  return out;
}
