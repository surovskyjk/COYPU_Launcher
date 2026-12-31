// The lines of the projects on this computer, read from the alignments in their files. Nothing is written into a project.
import { api, type AlignmentPreview, type Preview, type ProjectView, type RecentProject, type Version } from './api';
import { converter, onEarth, type LonLat } from './geo';
import { store } from './state';

export interface Axis {
  course: LonLat[];
  /** Distance from the start in metres and 1/radius, right curves positive; empty when the file does not say it */
  curvature: [number, number][];
  /** Chainage of the start in metres */
  start: number;
}

/** Why a project has no line on the map */
export type NoLine = 'none' | 'system' | 'file';

export interface OwnLine {
  project: RecentProject;
  /** Null while the project is being read, or when it cannot be read */
  view: ProjectView | null;
  axes: Axis[];
  problem: NoLine | null;
  error: unknown;
}

/** Files that hold an alignment: the ones that describe it best first */
const TYPES = ['landxml', 'coypuf', 'coypu'];
/** A map must not wait minutes for one file */
const MAX_BYTES = 100 * 1024 * 1024;
const MAX_FILES = 4;
/** Points of one line on the map; more of them cannot be seen */
const MAX_POINTS = 2000;

const thin = (c: LonLat[]): LonLat[] => {
  const step = Math.ceil(c.length / MAX_POINTS);
  return step <= 1 ? c : [...c.filter((_, i) => i % step === 0), c[c.length - 1]];
};

function toAxis(points: number[][], system: string | null, a?: AlignmentPreview): Axis | null {
  const to = converter(system);
  if (!to) return null;
  const course = thin(points.map(([e, n]) => to(e, n)).filter(onEarth));
  return course.length > 1 ? { course, curvature: a?.curvature ?? [], start: a?.staStart ?? 0 } : null;
}

/** The alignments of a file on the Earth; the problem when there are none. */
export function axesOf(p: Preview): { axes: Axis[]; problem: NoLine | null } {
  const found = (list: (Axis | null)[], drawn: boolean): { axes: Axis[]; problem: NoLine | null } => {
    const axes = list.filter((a) => a !== null);
    return { axes, problem: axes.length ? null : drawn ? 'system' : 'none' };
  };
  switch (p.kind) {
    case 'landXml': {
      const list = p.alignments.filter((a) => a.plan.length > 1);
      return found(list.map((a) => toAxis(a.plan, p.coordinateSystem, a)), list.length > 0);
    }
    case 'feederProject': {
      const points = p.reference.length > 1 ? p.reference : p.tangentPolygon;
      return found([points.length > 1 ? toAxis(points, p.workEpsg) : null], points.length > 1);
    }
    case 'coypuProject': {
      const points = p.line?.latLon ?? [];
      return found([points.length > 1 ? toAxis(points.map(([lat, lon]) => [lon, lat]), 'EPSG:4326') : null], points.length > 1);
    }
    default:
      return { axes: [], problem: 'none' };
  }
}

/** The files to take the line from: the newest versions of the best type the project has. */
export function axisFiles(p: ProjectView): Version[] {
  for (const type of TYPES) {
    const newest = p.containers.filter((c) => c.typeKey === type).map((c) => c.versions.filter((v) => !v.setAside).at(-1)).filter((v) => v !== undefined);
    if (newest.length) return newest.sort((a, b) => b.time.localeCompare(a.time)).slice(0, MAX_FILES);
  }
  return [];
}

/** What was read from a file, by its checksum: the same content is not read twice */
const read = new Map<string, { axes: Axis[]; problem: NoLine | null }>();

async function axesOfVersion(root: string, v: Version): Promise<{ axes: Axis[]; problem: NoLine | null }> {
  const known = read.get(v.sha256);
  if (known) return known;
  if (v.bytes > MAX_BYTES) return { axes: [], problem: 'file' };
  const sep = store.info.platform === 'windows' ? '\\' : '/';
  try {
    const result = axesOf(await api.previewFile([root, ...v.path.split('/')].join(sep)));
    read.set(v.sha256, result);
    return result;
  } catch {
    return { axes: [], problem: 'file' };
  }
}

async function readLine(project: RecentProject): Promise<OwnLine> {
  const line: OwnLine = { project, view: null, axes: [], problem: 'none', error: null };
  try {
    line.view = await api.projectLoad(project.path);
  } catch (error) {
    return { ...line, problem: null, error };
  }
  for (const v of axisFiles(line.view)) {
    const r = await axesOfVersion(project.path, v);
    line.axes.push(...r.axes);
    if (r.problem && line.problem !== 'system') line.problem = r.problem;
  }
  return { ...line, project: { ...project, name: line.view.name }, problem: line.axes.length ? null : line.problem };
}

/** The lines as they were read last, so that the map is whole at once when somebody comes back to it */
let last: OwnLine[] | null = null;
export const lastLines = (): OwnLine[] | null => last;

/**
 * Read the projects of this computer, the last opened one first. `show` gets the list whenever a part of it is known:
 * a network drive that does not answer holds up only its own project.
 */
export async function readOwnLines(show: (lines: OwnLine[]) => void): Promise<void> {
  const projects = await api.projects();
  const before = last ?? [];
  const lines: OwnLine[] = projects.map((project) => before.find((l) => l.project.path === project.path) ?? { project, view: null, axes: [], problem: null, error: null });
  last = [...lines];
  show(last);
  const queue = projects.map((_, i) => i);
  const work = async () => {
    for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
      lines[i] = await readLine(projects[i]);
      last = [...lines];
      show(last);
    }
  };
  await Promise.all([work(), work(), work()]);
}
