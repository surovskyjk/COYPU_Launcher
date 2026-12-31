// The railway lines and stations of Czechia (src/data/railway.json, from OpenStreetMap under the ODbL), and what the map
// asks about them: what lies at a place, where a line runs, and what fits the words somebody typed.
import raw from './data/railway.json?raw';
import { distance, nearest, type LonLat } from './geo';
import { fold } from './i18n';

interface Railway {
  /** Number in the timetable (empty when there is none) and name */
  lines: [string, string][];
  /** The lines that use a piece of track, by their place in `lines`, and its course */
  pieces: [number[], LonLat[]][];
  stations: Place[];
  /** Halts without points and signals */
  stops: Place[];
}
export type Place = [name: string, lon: number, lat: number];

export const { lines, pieces, stations, stops } = JSON.parse(raw) as Railway;

/** `092 Kralupy nad Vltavou – Neratovice` */
export const lineName = (i: number): string => lines[i].filter(Boolean).join(' ');

export const linePieces = (i: number): LonLat[][] => pieces.filter(([l]) => l.includes(i)).map(([, c]) => c);

/** The pieces of track within `within` kilometres, the nearest first. */
export function piecesAt(p: LonLat, within: number): number[] {
  const margin = within / 60;
  return pieces
    .map(([, c], i) => ({ i, d: c.some((q, k) => k > 0 && near(c[k - 1], q, p, margin)) ? nearest(c, p).distance : Infinity }))
    .filter((x) => x.d <= within)
    .sort((a, b) => a.d - b.d)
    .map((x) => x.i);
}

/** Whether a place can be close to a part of a line at all; a quick look before the exact one */
const near = (a: LonLat, b: LonLat, p: LonLat, m: number) =>
  p[0] >= Math.min(a[0], b[0]) - m && p[0] <= Math.max(a[0], b[0]) + m && p[1] >= Math.min(a[1], b[1]) - m && p[1] <= Math.max(a[1], b[1]) + m;

/** The lines through a station. */
export const linesAt = (p: LonLat, within = 0.6): number[] => [...new Set(piecesAt(p, within).flatMap((i) => pieces[i][0]))].sort((a, b) => a - b);

/** The lines a course follows for at least a third of its way. */
export function linesAlong(course: LonLat[]): number[] {
  if (course.length < 2) return [];
  const step = Math.max(1, Math.floor(course.length / 24));
  const samples = course.filter((_, i) => i % step === 0);
  const hits = new Map<number, number>();
  for (const p of samples) for (const l of linesAt(p, 0.5)) hits.set(l, (hits.get(l) ?? 0) + 1);
  return [...hits].filter(([, n]) => n >= samples.length / 3).map(([l]) => l).sort((a, b) => a - b);
}

/** The stations and halts a course passes, in its direction, with their distance from its start in kilometres. */
export function stationsAlong(course: LonLat[], within = 0.25): { name: string; km: number }[] {
  const lon = course.map((p) => p[0]), lat = course.map((p) => p[1]);
  const box = [lon.reduce((a, b) => Math.min(a, b), Infinity) - 0.01, lon.reduce((a, b) => Math.max(a, b), -Infinity) + 0.01,
    lat.reduce((a, b) => Math.min(a, b), Infinity) - 0.01, lat.reduce((a, b) => Math.max(a, b), -Infinity) + 0.01];
  return [...stations, ...stops]
    .filter(([, x, y]) => x >= box[0] && x <= box[1] && y >= box[2] && y <= box[3])
    .map(([name, x, y]) => ({ name, ...nearest(course, [x, y]) }))
    .filter((s) => s.distance <= within)
    .map((s) => ({ name: s.name, km: s.along }))
    .sort((a, b) => a.km - b.km);
}

/** The nearest station to a place, at most `within` kilometres away. */
export function stationNear(p: LonLat, within: number): string | null {
  const [best] = [...stations, ...stops].map(([n, x, y]) => ({ n, d: distance([x, y], p) })).sort((a, b) => a.d - b.d);
  return best && best.d <= within ? best.n : null;
}

// ------------------------------------------------------------------ search

export interface Found { lines: number[]; places: { place: Place; halt: boolean }[] }

/** How well a text fits a question: 0 the start, 1 the start of a word, 2 anywhere, -1 not at all. */
export function fit(text: string, question: string): number {
  const at = fold(text).indexOf(question);
  if (at < 0) return -1;
  if (at === 0) return 0;
  return fold(text).split(/[\s–\-/]+/).some((w) => w.startsWith(question)) ? 1 : 2;
}

const best = <T>(list: { x: T; r: number }[], max: number) => list.filter((e) => e.r >= 0).sort((a, b) => a.r - b.r).slice(0, max).map((e) => e.x);

/** Lines by number or name, stations by name; Czech letters may be typed without their marks. */
export function search(text: string, max = 8): Found {
  const q = fold(text.trim().replace(/\s+/g, ' ').replace(/\s-\s/g, ' – '));
  if (!q) return { lines: [], places: [] };
  return {
    lines: best(lines.map((_, x) => ({ x, r: fit(lineName(x), q) })), max),
    places: best([...stations.map((place) => ({ x: { place, halt: false }, r: fit(place[0], q) })), ...stops.map((place) => ({ x: { place, halt: true }, r: fit(place[0], q) }))], max),
  };
}
