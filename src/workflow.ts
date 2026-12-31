// The way of a project from the alignment to the model, with the checks beside it: which step has a file, and which file
// is out of date. Read from the states of the files; the Launcher computes nothing here.
import type { Container, ProjectView, SourceView, Version } from './api';

export type StepId = 'axis' | 'speed' | 'model' | 'parcels' | 'structure';
export type StepState = 'done' | 'outdated' | 'conflict' | 'waiting';

export interface Step {
  id: StepId;
  state: StepState;
  /** The file that decides the state, and its newest version */
  container: Container | null;
  version: Version | null;
  /** The source that has a newer revision; empty when only the source of a source has one */
  newer: (SourceView & { typeKey: string }) | null;
}

const FILES: Record<StepId, string[]> = {
  axis: ['landxml', 'coypuf'],
  speed: ['coypu'],
  model: ['coypub', 'ifc'],
  parcels: ['tdu-project'],
  /** COYPU Designer has no release yet, so no file of a project belongs here */
  structure: [],
};
export const MAIN: StepId[] = ['axis', 'speed', 'model'];
export const CHECKS: StepId[] = ['parcels', 'structure'];

const newest = (c: Container) => c.versions.filter((v) => !v.setAside).at(-1) ?? null;
const stateOf = (c: Container): StepState => (c.conflict.length ? 'conflict' : c.freshness === 'current' ? 'done' : 'outdated');
const URGENT: StepState[] = ['conflict', 'outdated', 'done', 'waiting'];

/** One step: of more files, the one that needs attention, and otherwise the newest. */
export function step(p: ProjectView, id: StepId): Step {
  const files = p.containers
    .filter((c) => FILES[id].includes(c.typeKey) && newest(c))
    .sort((a, b) => URGENT.indexOf(stateOf(a)) - URGENT.indexOf(stateOf(b)) || newest(b)!.time.localeCompare(newest(a)!.time));
  const c = files[0];
  if (!c) return { id, state: 'waiting', container: null, version: null, newer: null };
  const version = newest(c);
  const source = version?.sources.find((s) => s.status === 'newer');
  const typeKey = p.containers.find((x) => x.id === source?.container)?.typeKey ?? '';
  return { id, state: stateOf(c), container: c, version, newer: source ? { ...source, typeKey } : null };
}
