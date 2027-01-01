// The railway map: all lines of Czechia, and over them the lines of the projects on this computer. Drawn as SVG, so that
// the stylesheet gives the colours of every theme. The data are part of the app; the map asks nothing from the network.
import { h } from './dom';
import { border, towns, type LonLat, type Town } from './data/cz';
import { nearest } from './geo';
import { lineName, linePieces, pieces, stations, stationsAlong, stops, type Place } from './railway';
import { canvasFont } from './theme';

type Pt = [x: number, y: number];
export type Bounds = [west: number, south: number, east: number, north: number];

/** The line of one project */
export interface OwnCourse { id: string; name: string; href: string; courses: LonLat[][] }

export interface Selection {
  lines: number[];
  /** One piece of track instead of whole lines */
  piece?: number | null;
  place?: Place | null;
}

export interface MapHandlers {
  /** A click on a piece of track, with the lines that use it */
  onTrack(piece: number, lines: number[]): void;
  /** A click on the lines of projects */
  onProjects(ids: string[]): void;
  /** After every change of the scale */
  onScale(canZoomIn: boolean, canZoomOut: boolean): void;
  labels: { map: string; help: string; project: (name: string) => string; unnamed: string };
}

const NS = 'http://www.w3.org/2000/svg';
function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, ...children: Node[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  el.append(...children);
  return el;
}

/** Drawing units: about 111 m, true to shape in the middle of the country */
const KX = Math.cos((49.8 * Math.PI) / 180) * 1000;
const KY = 1000;
const UNITS_PER_KM = KY / 111.2;
const unit = ([lon, lat]: LonLat): Pt => [(lon - 12) * KX, (51.1 - lat) * KY];
const path = (c: LonLat[]) => `M${c.map((p) => unit(p).map((v) => v.toFixed(1)).join(' ')).join('L')}`;

const boundsOf = (cs: LonLat[][]): Bounds => {
  const b: Bounds = [Infinity, Infinity, -Infinity, -Infinity];
  for (const c of cs) for (const [x, y] of c) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return b;
};
const COUNTRY = boundsOf([border, ...pieces.map(([, c]) => c)]);
const LAND = `${path(border)}Z`;
const NET = pieces.map(([, c]) => path(c)).join('');

/** Pixels a kilometre at which more names come in, and the limit: the lines are simplified to 160 m */
const TOWNS_AT = 3;
const STATIONS_AT = 7;
const STOPS_AT = 14;
const MAX_SCALE = 40;
/** How far from a line a click still means it, in pixels */
const REACH = 9;

const SIDES: Record<NonNullable<Town['side']> | 'ne' | 'nw' | 's', [number, number, 'start' | 'middle' | 'end']> = {
  n: [0, -10, 'middle'], ne: [7, -7, 'start'], e: [9, 4, 'start'], se: [7, 15, 'start'], s: [0, 19, 'middle'], sw: [-7, 15, 'end'], w: [-9, 4, 'end'], nw: [-7, -7, 'end'],
};

/** A town stands on the line it belongs to */
let townPoints: Pt[] | null = null;
function townPoint(i: number): Pt {
  townPoints ??= towns.map((t) => {
    const p: LonLat = [t.lon, t.lat];
    let best: LonLat = p, d = 4;
    for (const [, c] of pieces) for (const q of c) {
      const e = Math.hypot((q[0] - p[0]) * KX, (q[1] - p[1]) * KY) / UNITS_PER_KM;
      if (e < d) { d = e; best = q; }
    }
    return unit(best);
  });
  return townPoints[i];
}

export class RailwayMap {
  readonly el: HTMLElement;
  private svg: SVGSVGElement;
  private world: SVGGElement;
  private net: SVGPathElement;
  private hover = s('path', { class: 'hover' });
  private chosen = s('path', { class: 'chosen' });
  private ownLayer = s('g');
  private marks = s('g', { class: 'marks' });
  private tip = h('div', { class: 'map-tip', hidden: true, 'aria-hidden': 'true' });
  private w = 0;
  private h = 0;
  /** Pixels a unit, and where the unit 0, 0 lies */
  private k = 0;
  private at: Pt = [0, 0];
  /** What the map was fitted to; it is fitted again when the window changes, until somebody moves it */
  private fitted: Bounds | null = COUNTRY;
  private own: OwnCourse[] = [];
  private onlyOwn = false;
  private selection: Selection = { lines: [] };
  /** Stations of the chosen line: their names go first */
  private first = new Set<string>();
  /** The chosen line in drawing units */
  private chosenPoints: Pt[][] = [];
  private drag: { x: number; y: number; at: Pt; moved: boolean } | null = null;
  private measure = document.createElement('canvas').getContext('2d');
  private widths = new Map<string, number>();
  private frame = 0;
  private observer: ResizeObserver;

  constructor(private on: MapHandlers) {
    const help = h('span', { id: 'map-help', class: 'sr-only' }, on.labels.help);
    this.net = s('path', { class: 'net', d: NET });
    this.world = s('g', {}, s('path', { class: 'land', d: LAND }), this.net, this.hover, this.chosen, this.ownLayer);
    this.svg = s('svg', { class: 'railmap drawing', role: 'group', tabindex: 0, 'aria-label': on.labels.map, 'aria-describedby': 'map-help' }, this.world, this.marks);
    this.el = h('div', { class: 'map' }, this.svg, this.tip, help);
    this.svg.addEventListener('pointerdown', this.down);
    this.svg.addEventListener('pointermove', this.move);
    this.svg.addEventListener('pointerup', this.up);
    this.svg.addEventListener('pointercancel', this.up);
    this.svg.addEventListener('pointerleave', () => this.point(null));
    this.svg.addEventListener('click', this.click);
    this.svg.addEventListener('wheel', this.wheel, { passive: false });
    this.svg.addEventListener('keydown', this.key);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.el);
  }

  destroy() {
    this.observer.disconnect();
    cancelAnimationFrame(this.frame);
  }

  // ---------------------------------------------------------------- what is shown

  setOwn(own: OwnCourse[]) {
    this.own = own;
    this.ownLayer.replaceChildren(...own.map((o) => {
      const d = o.courses.map(path).join('');
      return s('a', { class: 'own', href: o.href, 'aria-label': this.on.labels.project(o.name) }, s('path', { class: 'focus', d }), s('path', { d }));
    }));
    if (this.fitted) this.fit();
    this.draw();
  }

  setOnlyOwn(only: boolean) {
    this.onlyOwn = only;
    this.net.classList.toggle('pale', only);
    this.point(null);
    if (this.fitted) this.fit();
  }

  select(selection: Selection) {
    this.selection = selection;
    const courses = selection.piece != null ? [pieces[selection.piece][1]] : selection.lines.flatMap(linePieces);
    this.chosen.setAttribute('d', courses.map(path).join(''));
    this.chosenPoints = courses.map((c) => c.map(unit));
    this.first = new Set(courses.flatMap((c) => stationsAlong(c, 0.6)).map((x) => x.name));
    this.draw();
  }

  /** Show whole lines, or a place with its surroundings. */
  show(target: { lines: number[] } | { place: LonLat }) {
    if ('place' in target) {
      const [x, y] = target.place;
      const [dx, dy] = [0.16, 0.1];
      this.fitTo([x - dx, y - dy, x + dx, y + dy]);
    } else {
      this.fitTo(boundsOf(target.lines.flatMap(linePieces)), false, { x: Math.min(90, this.w * 0.12), top: 40, bottom: 48 });
    }
  }

  /** The whole country; with only the own lines also those abroad. */
  fit() {
    const abroad = this.onlyOwn ? this.own.flatMap((o) => o.courses) : [];
    const b = boundsOf(abroad);
    this.fitTo([Math.min(COUNTRY[0], b[0]), Math.min(COUNTRY[1], b[1]), Math.max(COUNTRY[2], b[2]), Math.max(COUNTRY[3], b[3])], true);
  }

  private fitTo(b: Bounds, keep = false, pad = { x: 18, top: 14, bottom: 30 }) {
    this.fitted = keep ? b : null;
    if (!this.w) return;
    const [x0, y0] = unit([b[0], b[3]]), [x1, y1] = unit([b[2], b[1]]);
    const k = Math.min((this.w - 2 * pad.x) / Math.max(1, x1 - x0), (this.h - pad.top - pad.bottom) / Math.max(1, y1 - y0));
    this.k = Math.max(this.minScale(), Math.min(k, MAX_SCALE / UNITS_PER_KM));
    this.at = [this.w / 2 - (this.k * (x0 + x1)) / 2, (this.h + pad.top - pad.bottom) / 2 - (this.k * (y0 + y1)) / 2];
    this.draw();
  }

  private minScale() {
    const [x0, y0] = unit([COUNTRY[0], COUNTRY[3]]), [x1, y1] = unit([COUNTRY[2], COUNTRY[1]]);
    const whole = Math.min(this.w / (x1 - x0), this.h / (y1 - y0));
    const b = this.fitted;
    if (!b) return whole * 0.6;
    const [a, c] = [unit([b[0], b[3]]), unit([b[2], b[1]])];
    return Math.min(whole * 0.6, (this.w - 40) / (c[0] - a[0]), (this.h - 50) / (c[1] - a[1]));
  }

  zoom(factor: number, [x, y]: Pt = [this.w / 2, this.h / 2]) {
    const k = Math.max(Math.min(this.k, this.minScale()), Math.min(this.k * factor, MAX_SCALE / UNITS_PER_KM));
    if (k === this.k) return;
    this.at = [x - ((x - this.at[0]) * k) / this.k, y - ((y - this.at[1]) * k) / this.k];
    this.k = k;
    this.moved();
  }

  private pan(dx: number, dy: number, from: Pt = this.at) {
    this.at = [from[0] + dx, from[1] + dy];
    this.moved();
  }

  /** The middle of the picture stays over the country or over an own line. */
  private moved() {
    this.fitted = null;
    const b = boundsOf([[[COUNTRY[0], COUNTRY[1]], [COUNTRY[2], COUNTRY[3]]], ...this.own.flatMap((o) => o.courses)]);
    const [x0, y0] = unit([b[0], b[3]]), [x1, y1] = unit([b[2], b[1]]);
    const keep = (at: number, size: number, a: number, z: number) => Math.min(size / 2 - a * this.k, Math.max(size / 2 - z * this.k, at));
    this.at = [keep(this.at[0], this.w, x0, x1), keep(this.at[1], this.h, y0, y1)];
    this.draw();
  }

  private resize() {
    const { width, height } = this.el.getBoundingClientRect();
    if (!width || !height || (width === this.w && height === this.h)) return;
    const before: Pt = [this.w, this.h];
    [this.w, this.h] = [width, height];
    this.svg.setAttribute('width', String(width));
    this.svg.setAttribute('height', String(height));
    if (this.fitted) this.fitTo(this.fitted, true);
    else {
      this.at = [this.at[0] + (width - before[0]) / 2, this.at[1] + (height - before[1]) / 2];
      this.draw();
    }
  }

  // ---------------------------------------------------------------- drawing

  private draw() {
    if (!this.w || this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.world.setAttribute('transform', `translate(${this.at.map((v) => v.toFixed(2)).join(' ')}) scale(${this.k.toFixed(6)})`);
      this.drawMarks();
      const max = MAX_SCALE / UNITS_PER_KM;
      this.on.onScale(this.k < max * 0.999, this.k > this.minScale() * 1.001);
    });
  }

  private screen([x, y]: Pt): Pt {
    return [this.at[0] + x * this.k, this.at[1] + y * this.k];
  }

  private textWidth(text: string, bold: boolean): number {
    const key = `${bold ? 'b' : 'n'}${text}`;
    let w = this.widths.get(key);
    if (w === undefined) {
      if (this.measure) this.measure.font = canvasFont('label', bold ? 600 : 400);
      w = this.measure?.measureText(text).width ?? text.length * 7;
      this.widths.set(key, w);
    }
    return w;
  }

  /** Squares of the screen that an own line or the chosen line goes through; a name there would hide the line. */
  private busySquares(): (b: Bounds) => boolean {
    const size = 6, columns = Math.ceil(this.w / size) + 1;
    const busy = new Set<number>();
    for (const c of [...this.chosenPoints, ...this.own.flatMap((o) => o.courses.map((x) => x.map(unit)))]) {
      c.forEach((q, i) => {
        if (!i) return;
        const [a, b] = [this.screen(c[i - 1]), this.screen(q)];
        if (Math.max(a[0], b[0]) < 0 || Math.max(a[1], b[1]) < 0 || Math.min(a[0], b[0]) > this.w || Math.min(a[1], b[1]) > this.h) return;
        const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / size) || 1;
        for (let k = 0; k <= steps; k++) {
          const [x, y] = [a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps];
          if (x >= 0 && y >= 0 && x <= this.w && y <= this.h) busy.add(Math.floor(y / size) * columns + Math.floor(x / size));
        }
      });
    }
    return ([x0, y0, x1, y1]) => {
      if (busy.size) for (let y = Math.floor(y0 / size); y <= y1 / size; y++) for (let x = Math.floor(x0 / size); x <= x1 / size; x++) if (busy.has(y * columns + x)) return true;
      return false;
    };
  }

  /** Rings and names, in the size of the screen. A name that would cover another one is left out. */
  private drawMarks() {
    const taken: Bounds[] = [];
    const free = (b: Bounds) => !taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
    const inside = ([x, y]: Pt) => x > -20 && y > -20 && x < this.w + 20 && y < this.h + 20;
    const rings: SVGElement[] = [], names: SVGElement[] = [];
    const ring = ([x, y]: Pt, r: number, cls = '') => rings.push(s('circle', { class: `ring ${cls}`, cx: x.toFixed(1), cy: y.toFixed(1), r }));
    const busy = this.busySquares();
    const name = (text: string, p: Pt, sides: (keyof typeof SIDES)[], cls: string, overLine = false): boolean => {
      const w = this.textWidth(text, cls !== '');
      for (const side of sides) {
        const [dx, dy, anchor] = SIDES[side];
        const x = p[0] + dx, y = p[1] + dy;
        const left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
        const box: Bounds = [left - 3, y - 12, left + w + 3, y + 5];
        if (box[0] < 0 || box[2] > this.w || box[1] < 0 || box[3] > this.h || !free(box) || (!overLine && busy([box[0] + 3, box[1] + 1, box[2] - 3, box[3] - 1]))) continue;
        taken.push(box);
        const t = s('text', { class: cls, x: x.toFixed(1), y: y.toFixed(1), 'text-anchor': anchor });
        t.textContent = text;
        names.push(t);
        return true;
      }
      return false;
    };
    const ALL: (keyof typeof SIDES)[] = ['e', 'w', 'n', 's', 'ne', 'se', 'nw', 'sw'];

    for (const o of this.own) {
      const ends = o.courses.flatMap((c) => [c[0], c[c.length - 1]]).map((p) => this.screen(unit(p)));
      for (const p of ends) if (inside(p)) ring(p, 4, 'own');
      const east = ends.reduce((a, b) => (b[0] > a[0] ? b : a));
      const text = o.name.length > 44 ? `${o.name.slice(0, 42)}…` : o.name;
      const sides: typeof ALL = ['ne', 'se', 'e', 'n', 's', 'nw', 'sw', 'w'];
      if (inside(east)) name(text, east, sides, 'own') || name(text, east, sides, 'own', true);
    }
    const place = this.selection.place;
    if (place) {
      const p = this.screen(unit([place[1], place[2]]));
      ring(p, 5, 'place');
      name(place[0], p, ALL, 'strong') || name(place[0], p, ALL, 'strong', true);
    }
    const scale = this.k * UNITS_PER_KM;
    if (scale < STATIONS_AT) {
      towns.forEach((t, i) => {
        if (t.rank === 3 && scale < TOWNS_AT) return;
        const p = this.screen(townPoint(i));
        if (!inside(p)) return;
        if (name(t.name, p, [t.side ?? 'ne'], t.rank === 1 ? 'strong' : '', true)) ring(p, t.rank === 1 ? 3.6 : 2.8);
      });
    } else {
      const all = scale < STOPS_AT ? stations : [...stations, ...stops];
      for (const [n, lon, lat] of this.first.size ? [...all].sort((a, b) => Number(this.first.has(b[0])) - Number(this.first.has(a[0]))) : all) {
        const p = this.screen(unit([lon, lat]));
        if (!inside(p) || n === place?.[0]) continue;
        ring(p, 2.8);
        if (!name(n, p, ALL, '') && this.first.has(n)) name(n, p, ALL, '', true);
      }
    }
    this.marks.replaceChildren(...rings, ...names);
  }

  // ---------------------------------------------------------------- pointer and keyboard

  private local(e: MouseEvent): Pt {
    const r = this.svg.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  /** What lies under a point: lines of projects first, then the nearest track. */
  private hit([x, y]: Pt): { own: OwnCourse[]; piece: number | null } {
    const u: Pt = [(x - this.at[0]) / this.k, (y - this.at[1]) / this.k];
    const p: LonLat = [u[0] / KX + 12, 51.1 - u[1] / KY];
    const reach = REACH / this.k / UNITS_PER_KM;
    const own = this.own.filter((o) => o.courses.some((c) => nearest(c, p).distance <= reach));
    if (own.length || this.onlyOwn) return { own, piece: null };
    let best = { i: -1, d: reach };
    const m: Pt = [reach / 60, reach / 100];
    pieces.forEach(([, c], i) => {
      if (!c.some((q, j) => j > 0 && p[0] >= Math.min(q[0], c[j - 1][0]) - m[0] && p[0] <= Math.max(q[0], c[j - 1][0]) + m[0] && p[1] >= Math.min(q[1], c[j - 1][1]) - m[1] && p[1] <= Math.max(q[1], c[j - 1][1]) + m[1])) return;
      const d = nearest(c, p).distance;
      if (d < best.d) best = { i, d };
    });
    return { own: [], piece: best.i < 0 ? null : best.i };
  }

  private point(p: Pt | null) {
    const { own, piece } = p ? this.hit(p) : { own: [], piece: null };
    this.hover.setAttribute('d', piece === null ? '' : path(pieces[piece][1]));
    this.svg.classList.toggle('over', own.length > 0 || piece !== null);
    const names = own.length ? own.map((o) => o.name) : piece === null ? [] : pieces[piece][0].length ? pieces[piece][0].map(lineName) : [this.on.labels.unnamed];
    this.tip.hidden = !names.length || !p;
    if (!names.length || !p) return;
    this.tip.replaceChildren(...names.map((n) => h('span', null, n)));
    const { offsetWidth: w, offsetHeight: t } = this.tip;
    this.tip.style.left = `${Math.max(4, Math.min(this.w - w - 4, p[0] + 14))}px`;
    this.tip.style.top = `${p[1] + 18 + t > this.h ? p[1] - t - 10 : p[1] + 18}px`;
  }

  private down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    this.drag = { x: e.clientX, y: e.clientY, at: this.at, moved: false };
  };

  private move = (e: PointerEvent) => {
    const d = this.drag;
    if (!d) return this.point(this.local(e));
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    if (!d.moved) {
      d.moved = true;
      this.svg.setPointerCapture(e.pointerId);
      this.svg.classList.add('dragging');
      this.point(null);
    }
    this.pan(dx, dy, d.at);
  };

  private up = () => {
    this.svg.classList.remove('dragging');
    // The click comes after this; it has to know that the map was moved
    const d = this.drag;
    setTimeout(() => { if (this.drag === d) this.drag = null; });
  };

  private click = (e: MouseEvent) => {
    // Enter on the link of a project
    if (e.detail === 0) return;
    e.preventDefault();
    if (this.drag?.moved) return;
    const { own, piece } = this.hit(this.local(e));
    if (own.length) this.on.onProjects(own.map((o) => o.id));
    else if (piece !== null) this.on.onTrack(piece, pieces[piece][0]);
  };

  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? 240 : 1);
    this.zoom(Math.exp(-Math.max(-240, Math.min(240, pixels)) * 0.0022), this.local(e));
    this.point(null);
  };

  private key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const step = 80;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => this.pan(step, 0), ArrowRight: () => this.pan(-step, 0), ArrowUp: () => this.pan(0, step), ArrowDown: () => this.pan(0, -step),
      '+': () => this.zoom(1.5), '=': () => this.zoom(1.5), '-': () => this.zoom(1 / 1.5), '0': () => this.fit(),
    };
    const act = moves[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  };
}
