// The alignment strip of the design manual: curvature on a zero line, right curves above, left curves below, stations as rings.
import { h } from './dom';
import { lineLength } from './geo';
import { fmt, fmtLength, fmtPlace, t } from './i18n';
import type { Axis } from './own-lines';
import { stationNear, stationsAlong } from './railway';

const W = 288, H = 46, MID = 23, PAD = 6;
/** A curve of this radius or a sharper one reaches the full height; a line without such a curve stays flatter */
const FULL = 1 / 500;

export interface Strip {
  /** The curvature as an SVG path; empty when the file has none */
  curve: string;
  /** Places of the stations, in the units of the drawing */
  rings: number[];
  ends: [string, string];
  /** Metres */
  length: number;
}

export function stripOf(axis: Axis): Strip {
  const drawn = lineLength(axis.course) * 1000;
  const length = axis.curvature.at(-1)?.[0] || drawn;
  const x = (share: number) => PAD + share * (W - 2 * PAD);
  const top = Math.max(FULL, ...axis.curvature.map(([, k]) => Math.abs(k)));
  const curve = axis.curvature.some(([, k]) => k !== 0)
    ? `M${x(0)} ${MID}${axis.curvature.map(([m, k]) => `L${x(m / length).toFixed(1)} ${(MID - (k / top) * (MID - 4)).toFixed(1)}`).join('')}L${x(1)} ${MID}Z`
    : '';
  const stops = stationsAlong(axis.course);
  const rings: number[] = [];
  for (const s of stops) {
    const at = x((s.km * 1000) / drawn);
    if (rings.every((r) => Math.abs(r - at) > 11)) rings.push(at);
  }
  const first = stationNear(axis.course[0], 1.5), last = stationNear(axis.course[axis.course.length - 1], 1.5);
  return {
    curve, rings, length,
    ends: first && last && first !== last ? [first, last] : [fmtPlace(axis.start), fmtPlace(axis.start + length)],
  };
}

export function stripView(axis: Axis): HTMLElement {
  const { curve, rings, ends, length } = stripOf(axis);
  const ns = 'http://www.w3.org/2000/svg';
  const part = (tag: string, attrs: Record<string, string | number>) => {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  };
  const svg = part('svg', { class: 'strip', role: 'img', viewBox: `0 0 ${W} ${H}`, 'aria-label': fmt(t().home.strip, { a: ends[0], b: ends[1], l: fmtLength(length) }) });
  if (curve) svg.append(part('path', { class: 'curve', d: curve }));
  svg.append(part('path', { class: 'axis', d: `M${PAD} ${MID}H${W - PAD}` }), ...rings.map((cx) => part('circle', { class: 'station', cx: cx.toFixed(1), cy: MID, r: 4.5 })));
  return h('div', { class: 'strip-box' }, svg, h('div', { class: 'ends', 'aria-hidden': 'true' }, h('span', null, ends[0]), h('span', null, ends[1])));
}
