// Small rules of projects that the interface needs before it asks the Rust side: how a name will look, which
// number comes next, and what a file can be made from. The Rust side checks everything again.
import type { Container, ProjectView, Stage, Version } from './api';

export const DEFAULT_PATTERN = '{project}-{discipline}-{type}-{number:4}';
export const STAGES: Stage[] = ['wip', 'shared', 'published'];

type Part = { literal: string } | { field: string; width: number | null };

function parts(pattern: string): Part[] {
  return [...pattern.matchAll(/\{([a-z][a-z0-9_]*)(?::(\d+))?\}|([^{}]+)/g)].map((m) =>
    m[3] !== undefined ? { literal: m[3] } : { field: m[1], width: m[2] ? Number(m[2]) : null });
}

/** The name for these values; a field without a value shows as `…`. */
export function previewName(pattern: string, values: Record<string, string>): string {
  return parts(pattern).map((p) => {
    if ('literal' in p) return p.literal;
    const v = (values[p.field] ?? '').trim();
    if (!v) return '…';
    return p.field === 'number' && /^\d+$/.test(v) ? v.padStart(p.width ?? 1, '0') : v;
  }).join('');
}

/** An example name for a pattern the user is typing. */
export function exampleName(pattern: string, code: string): string {
  const sample: Record<string, string> = { project: code || 'ABC', number: '1', discipline: 'TRK', type: 'M3' };
  const values = Object.fromEntries(parts(pattern).flatMap((p) => {
    if ('literal' in p) return [];
    const width = p.width ?? 0;
    if (p.field === 'number' || p.field === 'project') return [[p.field, sample[p.field]]];
    const s = sample[p.field] ?? 'XX';
    return [[p.field, width ? s.padEnd(width, 'X').slice(0, width) : s]];
  }));
  return previewName(pattern, values);
}

/** The next free number among the files whose other fields are the same. */
export function nextNumber(project: ProjectView, values: Record<string, string>): string {
  const same = (c: Container) => project.fields.every(({ name }) =>
    name === 'number' || name === 'project' || (c.fields[name] ?? '').toLowerCase() === (values[name] ?? '').trim().toLowerCase());
  const used = project.containers.filter(same).map((c) => parseInt(c.fields.number ?? '', 10)).filter((n) => !Number.isNaN(n));
  const width = project.fields.find((f) => f.name === 'number')?.width ?? 1;
  return String(Math.max(0, ...used) + 1).padStart(width, '0');
}

/** Values that were used before in one field, for suggestions. */
export function usedValues(project: ProjectView, field: string): string[] {
  return [...new Set(project.containers.map((c) => c.fields[field]).filter(Boolean))].sort();
}

/** The newest version of a state that was not set aside. */
export function latest(c: Container, stage: Stage): Version | null {
  return c.versions.filter((v) => v.stage === stage && !v.setAside).at(-1) ?? null;
}

export interface Candidate { container: Container; version: Version; older: boolean }

/**
 * What a file can be made from: the newest version of each state of every other file, and older versions
 * that are chosen already, so that nothing disappears from the list without the user's doing.
 */
export function sourceCandidates(project: ProjectView, own: string | null, chosen: Set<string>): Candidate[] {
  return project.containers.filter((c) => c.id !== own).flatMap((c) => {
    const newest = new Set(STAGES.map((s) => latest(c, s)?.id));
    return c.versions
      .filter((v) => newest.has(v.id) || chosen.has(v.id))
      .reverse()
      .map((v) => ({ container: c, version: v, older: !newest.has(v.id) }));
  });
}

/** What can be handed over: the newest shared and published revisions of files without a conflict. */
export function sendable(project: ProjectView): { container: Container; version: Version }[] {
  const doubled = new Set(project.issues.filter((i) => i.code === 'duplicateName').map((i) => i.container));
  return project.containers.filter((c) => !c.locked && !c.conflict.length && !doubled.has(c.id)).flatMap((c) =>
    (['published', 'shared'] as Stage[]).map((s) => latest(c, s)).filter((v) => v !== null).map((version) => ({ container: c, version })));
}

/** Files whose newest version was made from this one. */
export function usedIn(project: ProjectView, id: string): Container[] {
  return project.containers.filter((c) => c.versions.filter((v) => !v.setAside).at(-1)?.sources.some((s) => s.container === id));
}

/** The revision a move will most likely get. The Rust side decides. */
export function nextRevision(c: Container, stage: Stage): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const majors = (s: Stage) => c.versions.filter((v) => v.stage === s).map((v) => parseInt(v.revision.slice(1), 10));
  const next = (s: Stage) => Math.max(0, ...majors(s)) + 1;
  if (stage !== 'wip') return `${stage === 'shared' ? 'P' : 'C'}${two(next(stage))}`;
  const p = next('shared');
  const minors = c.versions.filter((v) => v.stage === 'wip' && parseInt(v.revision.slice(1), 10) === p).map((v) => parseInt(v.revision.split('.')[1], 10));
  return `P${two(p)}.${two(Math.max(0, ...minors) + 1)}`;
}
