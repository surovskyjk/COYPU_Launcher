// The railway network on the home screen: every line of the Czech network, from ČÚZK's Data200 topographic
// database, drawn like the network map of the national timetable (and COYPU Karto's network view) in the
// S-JTSK grid. Hovering a tool redraws the network to show what that tool works with; hovering a station
// shows its name board.
import raw from '../data/network.json';

interface NetworkFile {
  source: { data: string; dataset: string; licence: string; terms: string; retrieved: string; changes: string };
  unit: number;
  origin: [number, number];
  size: [number, number];
  border: number[][];
  regions: number[][];
  rivers: number[][];
  lines: Record<string, number[][]>;
  stations: [string, string, number, number][];
}

const net = raw as unknown as NetworkFile;
export const networkSource = net.source;

type Pt = [number, number]; // map units (10 m), y pointing down
export type MapMode = 'feeder' | 'coypu' | 'karto' | 'builder' | 'designer' | 'tdu';

interface Chain {
  pts: Pt[];
  cum: number[];
  len: number;
  main: boolean;
  electrified: boolean;
  double: boolean;
  narrow: boolean;
  disused: boolean;
}

interface Station { name: string; x: number; y: number }
interface Label { station: Station; text: string; rank: 1 | 2 | 3 }
interface Train { route: Route; s: number; dir: 1 | -1; once: boolean; el: SVGGElement; parts: SVGPathElement[] }

const W = net.size[0];
const H = net.size[1];
const UNIT_M = net.unit;
const NS = 'http://www.w3.org/2000/svg';

function decode(parts: number[][]): Pt[][] {
  return parts.map((p) => {
    const out: Pt[] = [];
    let x = 0, y = 0;
    for (let i = 0; i < p.length; i += 2) {
      x += p[i];
      y += p[i + 1];
      out.push([x, H - y]);
    }
    return out;
  });
}

function chainOf(pts: Pt[], cls: string): Chain {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return {
    pts, cum, len: cum[cum.length - 1],
    main: cls.startsWith('m'), electrified: cls.includes('e'), double: cls.includes('d'), narrow: cls.includes('n'), disused: cls === 'x',
  };
}

const border = decode(net.border);
const regions = decode(net.regions);
const rivers = decode(net.rivers);
const chains: Chain[] = Object.entries(net.lines).flatMap(([cls, parts]) => decode(parts).map((p) => chainOf(p, cls)));
const stations: Station[] = net.stations.map(([name, , x, y]) => ({ name, x, y: H - y }));

/** Stations named on the map: the station's name in the data, the name shown, and its rank. */
const NAMED: [string, string, 1 | 2 | 3][] = [
  ['Praha hlavní nádraží', 'Praha', 1], ['Brno hlavní nádraží', 'Brno', 1], ['Ostrava hlavní nádraží', 'Ostrava', 1],
  ['Plzeň hlavní nádraží', 'Plzeň', 1],
  ['Olomouc hlavní nádraží', 'Olomouc', 2], ['Pardubice hlavní nádraží', 'Pardubice', 2], ['Hradec Králové hlavní nádraží', 'Hradec Králové', 2],
  ['České Budějovice', 'České Budějovice', 2], ['Ústí nad Labem hlavní nádraží', 'Ústí nad Labem', 2], ['Liberec', 'Liberec', 2],
  ['Česká Třebová', 'Česká Třebová', 2], ['Kolín', 'Kolín', 2], ['Cheb', 'Cheb', 2], ['Jihlava', 'Jihlava', 2], ['Přerov', 'Přerov', 2],
  ['Břeclav', 'Břeclav', 2], ['Děčín hlavní nádraží', 'Děčín', 2], ['Karlovy Vary', 'Karlovy Vary', 2], ['Havlíčkův Brod', 'Havlíčkův Brod', 2],
  ['Tábor', 'Tábor', 2],
  ['Bohumín', 'Bohumín', 3], ['Beroun', 'Beroun', 3], ['Most', 'Most', 3], ['Chomutov', 'Chomutov', 3], ['Opava východ', 'Opava', 3],
  ['Znojmo', 'Znojmo', 3], ['Šumperk', 'Šumperk', 3], ['Vsetín', 'Vsetín', 3], ['Veselí nad Lužnicí', 'Veselí n. L.', 3],
  ['Hranice na Moravě', 'Hranice', 3], ['Trutnov hlavní nádraží', 'Trutnov', 3], ['Mladá Boleslav hlavní nádraží', 'Mladá Boleslav', 3],
  ['Klatovy', 'Klatovy', 3], ['Strakonice', 'Strakonice', 3], ['Nymburk hlavní nádraží', 'Nymburk', 3], ['Zlín střed', 'Zlín', 3],
  ['Jindřichův Hradec', 'Jindřichův Hradec', 3], ['Turnov', 'Turnov', 3], ['Krnov', 'Krnov', 3], ['Domažlice', 'Domažlice', 3],
  ['Benešov u Prahy', 'Benešov', 3], ['Ústí nad Orlicí', 'Ústí n. O.', 3], ['Valašské Meziříčí', 'Val. Meziříčí', 3],
  ['Staré Město u Uherského Hradiště', 'Staré Město', 3], ['Třebíč', 'Třebíč', 3], ['Rakovník', 'Rakovník', 3],
];
const labels: Label[] = NAMED.flatMap(([name, text, rank]) => {
  const station = stations.find((s) => s.name === name);
  return station ? [{ station, text, rank }] : [];
});

const clear = (e: Element) => { while (e.firstChild) e.firstChild.remove(); };

const pathD = (parts: Pt[][], close = false) =>
  parts.map((p) => 'M' + p.map(([x, y]) => `${x} ${y}`).join('L') + (close ? 'Z' : '')).join('');

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent?: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent?.append(e);
  return e;
}

/** Splits chains into runs whose segments share a class, one path per class. */
function classify(classOf: (c: Chain, i: number) => number, classes: number, filter: (c: Chain) => boolean = (c) => !c.disused): string[] {
  const runs: Pt[][][] = Array.from({ length: classes }, () => []);
  for (const c of chains) {
    if (!filter(c)) continue;
    let run: Pt[] = [c.pts[0]];
    let cls = classOf(c, 0);
    for (let i = 1; i < c.pts.length; i++) {
      const k = i < c.pts.length - 1 ? classOf(c, i) : cls;
      run.push(c.pts[i]);
      if (k !== cls || i === c.pts.length - 1) {
        runs[cls].push(run);
        run = [c.pts[i]];
        cls = k;
      }
    }
  }
  return runs.map((r) => pathD(r));
}

/** Traction of each line: electrified or not, straight from the ČÚZK attributes. */
function tractionClasses(): string[] {
  return classify((c) => (c.electrified ? 0 : 1), 2);
}

/** A binary min-heap of [node, distance]. */
class Heap {
  private a: [number, number][] = [];
  get size() { return this.a.length; }
  push(n: number, d: number) {
    const a = this.a;
    a.push([n, d]);
    for (let i = a.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (a[p][1] <= a[i][1]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): [number, number] {
    const a = this.a;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l][1] < a[m][1]) m = l;
        if (r < a.length && a[r][1] < a[m][1]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

interface RailGraph { pts: Pt[]; adj: [number, number][][]; base: Map<Chain, number> }
let graphCache: RailGraph | null = null;

/**
 * The live network as a graph of its vertices. Data200 lines stop short of each other at junctions and
 * stations (a cartographic gap of 100 to 250 m is typical, some exceed 1 km), so every line end is joined to
 * the nearest point of each other line within 1.2 km.
 */
function railGraph(): RailGraph {
  if (graphCache) return graphCache;
  const live = chains.filter((c) => !c.disused);
  const base = new Map<Chain, number>();
  const pts: Pt[] = [];
  const owner: number[] = [];
  live.forEach((c, ci) => { base.set(c, pts.length); for (const p of c.pts) { pts.push(p); owner.push(ci); } });
  const adj: [number, number][][] = pts.map(() => []);
  const link = (a: number, b: number, w: number) => { adj[a].push([b, w]); adj[b].push([a, w]); };
  const SNAP = 1200 / UNIT_M, CELL = 600;
  const grid = new Map<number, number[]>();
  live.forEach((c) => {
    const o = base.get(c)!;
    for (let i = 1; i < c.pts.length; i++) {
      link(o + i - 1, o + i, c.cum[i] - c.cum[i - 1]);
      const [a, b] = [c.pts[i - 1], c.pts[i]];
      for (let gx = Math.floor((Math.min(a[0], b[0]) - SNAP) / CELL); gx <= Math.floor((Math.max(a[0], b[0]) + SNAP) / CELL); gx++)
        for (let gy = Math.floor((Math.min(a[1], b[1]) - SNAP) / CELL); gy <= Math.floor((Math.max(a[1], b[1]) + SNAP) / CELL); gy++) {
          const k = gx * 100000 + gy;
          const list = grid.get(k);
          if (list) list.push(o + i);
          else grid.set(k, [o + i]);
        }
    }
  });
  // Each line end is joined to every other line that passes within reach, not only to the nearest one: where
  // four line ends meet, joining each only to its nearest neighbour can leave two separate pairs.
  const snap = (i: number) => {
    const p = pts[i];
    const best = new Map<number, [number, number, number]>(); // owner -> segment end, distance, position
    for (const j of grid.get(Math.floor(p[0] / CELL) * 100000 + Math.floor(p[1] / CELL)) ?? []) {
      if (owner[j] === owner[i]) continue;
      const a = pts[j - 1], b = pts[j];
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
      const d = Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
      if (d <= SNAP && d < (best.get(owner[j])?.[1] ?? Infinity)) best.set(owner[j], [j, d, t]);
    }
    for (const [j, d, t] of best.values()) {
      const len = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
      link(i, j - 1, d + t * len);
      link(i, j, d + (1 - t) * len);
    }
  };
  live.forEach((c) => { const o = base.get(c)!; snap(o); snap(o + c.pts.length - 1); });
  graphCache = { pts, adj, base };
  return graphCache;
}

function nearestVertex(g: RailGraph, x: number, y: number): number {
  let best = 0, bd = Infinity;
  g.pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } });
  return best;
}

/** Shortest distances along the rails from one vertex to all others, with the previous vertex of each path. */
function dijkstra(g: RailGraph, src: number, dst = -1): { dist: Float64Array; prev: Int32Array } {
  const dist = new Float64Array(g.pts.length).fill(Infinity);
  const prev = new Int32Array(g.pts.length).fill(-1);
  const heap = new Heap();
  dist[src] = 0;
  heap.push(src, 0);
  while (heap.size) {
    const [n, d] = heap.pop();
    if (n === dst) break;
    if (d > dist[n]) continue;
    for (const [m, w] of g.adj[n]) if (d + w < dist[m]) { dist[m] = d + w; prev[m] = n; heap.push(m, d + w); }
  }
  return { dist, prev };
}

export function stationNamed(name: string): Station | undefined {
  return stations.find((s) => s.name === name);
}

/** The shortest route along the rails between two stations of the data, as a polyline in map units. */
export function railRoute(from: string, to: string): Pt[] {
  const a = stationNamed(from), b = stationNamed(to);
  if (!a || !b) return [];
  const g = railGraph();
  const src = nearestVertex(g, a.x, a.y), dst = nearestVertex(g, b.x, b.y);
  const { prev } = dijkstra(g, src, dst);
  const out: Pt[] = [];
  for (let n = dst; n >= 0; n = prev[n]) out.push(g.pts[n]);
  return out[out.length - 1] === g.pts[src] ? out.reverse() : [];
}

/** Distance along the rails from Praha hlavní nádraží, in bands. */
function distanceBands(): string[] {
  const g = railGraph();
  const praha = stationNamed('Praha hlavní nádraží');
  const dist = praha ? dijkstra(g, nearestVertex(g, praha.x, praha.y)).dist : new Float64Array(g.pts.length).fill(Infinity);
  const bands = DISTANCE_BANDS_KM.map((km) => (km * 1000) / UNIT_M);
  return classify((c, i) => {
    const o = g.base.get(c)!;
    const d = (dist[o + i] + dist[o + Math.min(i + 1, c.pts.length - 1)]) / 2;
    const k = bands.findIndex((b) => d < b);
    return k < 0 ? bands.length : k;
  }, bands.length + 1);
}

/** Upper limits of the distance bands of the Karto view, in km; the last band is open. */
export const DISTANCE_BANDS_KM = [50, 100, 200];

/**
 * Timetable line numbers shown on the network, as on the network map of the national timetable: the number,
 * two stations of the data on that line, and the tier (tier 2 only on a wide map). Each number is placed on
 * the shortest route between its two stations; tests check that the route passes the station given as via.
 */
export const LINE_NUMBERS: { no: string; from: string; to: string; via: string; tier: 1 | 2 }[] = [
  { no: '011', from: 'Praha hlavní nádraží', to: 'Kolín', via: 'Český Brod', tier: 1 },
  { no: '010', from: 'Kolín', to: 'Česká Třebová', via: 'Přelouč', tier: 1 },
  { no: '090', from: 'Kralupy nad Vltavou', to: 'Ústí nad Labem hlavní nádraží', via: 'Roudnice nad Labem', tier: 1 },
  { no: '170', from: 'Beroun', to: 'Plzeň hlavní nádraží', via: 'Rokycany', tier: 1 },
  { no: '220', from: 'Tábor', to: 'České Budějovice', via: 'Veselí nad Lužnicí', tier: 1 },
  { no: '250', from: 'Havlíčkův Brod', to: 'Brno hlavní nádraží', via: 'Žďár nad Sázavou', tier: 1 },
  { no: '260', from: 'Česká Třebová', to: 'Brno hlavní nádraží', via: 'Svitavy', tier: 1 },
  { no: '270', from: 'Česká Třebová', to: 'Olomouc hlavní nádraží', via: 'Zábřeh na Moravě', tier: 1 },
  { no: '270', from: 'Hranice na Moravě', to: 'Ostrava hlavní nádraží', via: 'Studénka', tier: 1 },
  { no: '300', from: 'Brno hlavní nádraží', to: 'Přerov', via: 'Vyškov na Moravě', tier: 1 },
  { no: '330', from: 'Přerov', to: 'Břeclav', via: 'Otrokovice', tier: 1 },
  { no: '250', from: 'Brno hlavní nádraží', to: 'Břeclav', via: 'Šakvice', tier: 2 },
  { no: '140', from: 'Karlovy Vary', to: 'Cheb', via: 'Sokolov', tier: 2 },
  { no: '130', from: 'Teplice v Čechách', to: 'Most', via: 'Bílina', tier: 2 },
  { no: '190', from: 'Plzeň hlavní nádraží', to: 'Strakonice', via: 'Nepomuk', tier: 2 },
  { no: '180', from: 'Plzeň hlavní nádraží', to: 'Domažlice', via: 'Stod', tier: 2 },
  { no: '230', from: 'Kolín', to: 'Havlíčkův Brod', via: 'Čáslav', tier: 2 },
  { no: '225', from: 'Havlíčkův Brod', to: 'Jihlava', via: 'Šlapanov', tier: 2 },
  { no: '240', from: 'Třebíč', to: 'Brno hlavní nádraží', via: 'Náměšť nad Oslavou', tier: 2 },
  { no: '020', from: 'Kolín', to: 'Hradec Králové hlavní nádraží', via: 'Chlumec nad Cidlinou', tier: 2 },
  { no: '031', from: 'Pardubice hlavní nádraží', to: 'Hradec Králové hlavní nádraží', via: 'Opatovice nad Labem-Pohřebačka', tier: 2 },
  { no: '070', from: 'Praha hlavní nádraží', to: 'Mladá Boleslav hlavní nádraží', via: 'Neratovice', tier: 2 },
  { no: '310', from: 'Olomouc hlavní nádraží', to: 'Krnov', via: 'Bruntál', tier: 2 },
  { no: '280', from: 'Hranice na Moravě', to: 'Vsetín', via: 'Valašské Meziříčí', tier: 2 },
  { no: '340', from: 'Brno hlavní nádraží', to: 'Veselí nad Moravou', via: 'Kyjov', tier: 2 },
];

interface Route { pts: Pt[]; cum: number[]; len: number }
const routeOf = (pts: Pt[]): Route => {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] ?? 0 };
};
const at = (r: Route, s: number): Pt => {
  let i = 1;
  while (i < r.cum.length - 1 && r.cum[i] < s) i++;
  const a = r.pts[i - 1], b = r.pts[i];
  const k = Math.max(0, Math.min(1, (s - r.cum[i - 1]) / (r.cum[i] - r.cum[i - 1] || 1)));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};
let numberRoutes: Route[] | null = null;
const lineNumberRoutes = () => (numberRoutes ??= LINE_NUMBERS.map((n) => routeOf(railRoute(n.from, n.to))));

/** The line the tool views follow: Praha – České Budějovice, the fourth transit corridor. */
export const FEATURED = { from: 'Praha hlavní nádraží', to: 'České Budějovice' };
let featuredCache: Pt[] | null = null;
const featured = () => (featuredCache ??= railRoute(FEATURED.from, FEATURED.to));

export interface NetworkMapOptions {
  reducedMotion: boolean;
  /** Called with the station under the pointer, or null */
  onStation?: (name: string | null) => void;
}

let clipSeq = 0;

export class NetworkMap {
  readonly el: SVGSVGElement;
  private sign: HTMLDivElement;
  private scale = 1;
  private offset: Pt = [0, 0];
  private ro: ResizeObserver;
  private labelLayer: SVGGElement;
  private numberLayer: SVGGElement;
  private modeLayers = new Map<MapMode, SVGGElement>();
  private modeLayerHost: SVGGElement;
  private trainLayer: SVGGElement;
  private marker: SVGCircleElement;
  private clipId: string;
  private trains: Train[] = [];
  private raf = 0;
  private last = 0;
  private hover: Station | null = null;
  private disposed = false;

  constructor(private host: HTMLElement, private opts: NetworkMapOptions) {
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet', class: 'netmap', 'aria-hidden': 'true' });
    this.el = svg;
    svg.dataset.mode = '';
    this.clipId = `netmap-land-${++clipSeq}`;
    const clip = el('clipPath', { id: this.clipId }, el('defs', {}, svg));
    el('path', { d: pathD(border, true) }, clip);
    el('path', { class: 'n-land', d: pathD(border, true) }, svg);
    el('path', { class: 'n-regions', d: pathD(regions) }, svg);
    el('path', { class: 'n-rivers', d: pathD(rivers) }, svg);
    el('path', { class: 'n-border', d: pathD(border, true) }, svg);
    this.modeLayerHost = el('g', { class: 'n-modes-under' }, svg);
    const lines = el('g', { class: 'n-lines' }, svg);
    const pick = (f: (c: Chain) => boolean) => pathD(chains.filter(f).map((c) => c.pts));
    el('path', { class: 'n-disused', d: pick((c) => c.disused) }, lines);
    el('path', { class: 'n-electric branch', d: pick((c) => c.electrified && !c.main && !c.disused) }, lines);
    el('path', { class: 'n-branch', d: pick((c) => !c.main && !c.narrow && !c.disused) }, lines);
    el('path', { class: 'n-narrow', d: pick((c) => c.narrow && !c.disused) }, lines);
    el('path', { class: 'n-electric main', d: pick((c) => c.electrified && c.main) }, lines);
    el('path', { class: 'n-main', d: pick((c) => c.main) }, lines);
    el('g', { class: 'n-modes-over' }, svg);
    // Trains run under the names and numbers, so a passing train never hides a label.
    this.trainLayer = el('g', { class: 'n-trains' }, svg);
    this.numberLayer = el('g', { class: 'n-numbers' }, svg);
    this.labelLayer = el('g', { class: 'n-labels' }, svg);
    this.marker = el('circle', { class: 'n-marker', r: 0, cx: -999, cy: -999 }, svg);

    this.sign = document.createElement('div');
    this.sign.className = 'station-sign';
    this.sign.hidden = true;
    host.append(svg, this.sign);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    svg.addEventListener('pointermove', this.onMove);
    svg.addEventListener('pointerleave', this.onLeave);
    svg.addEventListener('click', this.onClick);
    this.resize();
    document.fonts?.ready.then(() => !this.disposed && this.placeLabels());
    for (let i = 0; i < 3; i++) this.addTrain();
    this.start();
  }

  /** Shows what a tool does to a line, or the plain network for null. */
  setMode(mode: MapMode | null) {
    if (mode && !this.modeLayers.has(mode)) this.buildMode(mode);
    for (const [m, g] of this.modeLayers) g.classList.toggle('on', m === mode);
    this.el.dataset.mode = mode ?? '';
  }

  setReducedMotion(reduced: boolean) {
    if (reduced === this.opts.reducedMotion) return;
    this.opts.reducedMotion = reduced;
    cancelAnimationFrame(this.raf);
    this.start();
  }

  destroy() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
  }

  // ------------------------------------------------------------ layout

  private resize() {
    const r = this.host.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    this.scale = Math.min(r.width / W, r.height / H);
    this.offset = [(r.width - W * this.scale) / 2, (r.height - H * this.scale) / 2];
    // Strokes, dashes and type are given in screen pixels in CSS, multiplied by --px (map units per pixel)
    this.el.style.setProperty('--px', `${1 / this.scale}px`);
    this.placeLabels();
    this.drawTrains();
  }

  /**
   * Places station names around their nodes, then the line numbers on their lines, without overlaps and the
   * important stations first. A station whose name does not fit keeps no node either.
   */
  private placeLabels() {
    clear(this.labelLayer);
    clear(this.numberLayer);
    const px = 1 / this.scale;
    const width = W * this.scale;
    const maxRank = width < 520 ? 1 : width < 820 ? 2 : 3;
    const ctx = document.createElement('canvas').getContext('2d');
    const measure = (text: string, font: string, size: number) => {
      if (!ctx) return text.length * size * 0.5;
      ctx.font = font;
      return ctx.measureText(text).width;
    };
    type Box = [number, number, number, number];
    const placed: Box[] = [];
    const shown = labels.filter((l) => l.rank <= maxRank);
    const nodes: Box[] = shown.map((l) => {
      const r = (l.rank === 1 ? 5 : l.rank === 2 ? 3.6 : 2.6) * px;
      return [l.station.x - r, l.station.y - r, l.station.x + r, l.station.y + r];
    });
    const hits = (b: Box) =>
      b[0] < 0 || b[1] < 0 || b[2] > W || b[3] > H ||
      [...placed, ...nodes].some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    const named = new Set<Label>();
    for (const l of shown) {
      const size = l.rank === 1 ? 15 : l.rank === 2 ? 12.5 : 11;
      const text = l.rank === 1 ? l.text.toUpperCase() : l.text;
      const tw = measure(text, `${l.rank === 3 ? 500 : 600} ${size}px "Barlow Semi Condensed", sans-serif`, size) * px;
      const th = size * 0.78 * px;
      const gap = (l.rank === 1 ? 8 : 6) * px;
      const { x, y } = l.station;
      const options: [number, number, string][] = [
        [x + gap, y + th / 2, 'start'], [x - gap, y + th / 2, 'end'], [x, y - gap, 'middle'], [x, y + gap + th, 'middle'],
        [x + gap * 0.7, y - gap * 0.7, 'start'], [x - gap * 0.7, y - gap * 0.7, 'end'], [x + gap * 0.7, y + gap * 0.7 + th, 'start'], [x - gap * 0.7, y + gap * 0.7 + th, 'end'],
      ];
      for (const [tx, ty, anchor] of options) {
        const x0 = anchor === 'start' ? tx : anchor === 'end' ? tx - tw : tx - tw / 2;
        const box: Box = [x0 - 2 * px, ty - th - 2 * px, x0 + tw + 2 * px, ty + 2 * px];
        if (hits(box)) continue;
        placed.push(box);
        named.add(l);
        el('text', { x: tx, y: ty, 'text-anchor': anchor, class: `n-label r${l.rank}` }, this.labelLayer).textContent = text;
        break;
      }
    }
    for (const l of shown) {
      if (l.rank === 1 || named.has(l)) el('circle', { class: `n-node r${l.rank}`, cx: l.station.x, cy: l.station.y }, this.labelLayer);
    }

    const routes = lineNumberRoutes();
    const maxTier = width < 640 ? 1 : 2;
    const th = 11 * 0.72 * px;
    LINE_NUMBERS.forEach((n, i) => {
      const route = routes[i];
      if (n.tier > maxTier || route.len === 0) return;
      const tw = measure(n.no, '700 11px "Barlow Semi Condensed", sans-serif', 11) * px;
      for (const f of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) {
        const [x, y] = at(route, route.len * f);
        const box: Box = [x - tw / 2 - 3 * px, y - th / 2 - 3 * px, x + tw / 2 + 3 * px, y + th / 2 + 3 * px];
        if (hits(box)) continue;
        placed.push(box);
        el('text', { x, y: y + th / 2, 'text-anchor': 'middle', class: 'n-number' }, this.numberLayer).textContent = n.no;
        break;
      }
    });
  }

  // ------------------------------------------------------------ modes

  private buildMode(mode: MapMode) {
    const under = mode === 'designer';
    const parent = under ? this.modeLayerHost : this.el.querySelector('.n-modes-over')!;
    const g = el('g', { class: `n-mode n-mode-${mode}` }, parent);
    const line = featured();
    if (mode === 'feeder') {
      // the polyline of one line and its vertices, at most one every 4 km so that they stay apart
      el('path', { class: 'n-featured', d: pathD([line]) }, g);
      const r = routeOf(line);
      let last = -Infinity;
      line.forEach(([x, y], i) => {
        if (i > 0 && i < line.length - 1 && r.cum[i] - last < 4000 / UNIT_M) return;
        last = r.cum[i];
        el('circle', { class: 'n-vertex', cx: x, cy: y }, g);
      });
    } else if (mode === 'coypu') {
      tractionClasses().forEach((d, i) => el('path', { class: `n-class t${i}`, d }, g));
    } else if (mode === 'karto') {
      distanceBands().forEach((d, i) => el('path', { class: `n-class b${i}`, d }, g));
    } else if (mode === 'builder') {
      el('path', { class: 'n-sleepers', d: pathD([line]) }, g);
      el('path', { class: 'n-rails', d: pathD([line]) }, g);
      el('path', { class: 'n-rails-gap', d: pathD([line]) }, g);
    } else if (mode === 'tdu') {
      el('path', { class: 'n-corridor', d: pathD([line]) }, g);
      el('path', { class: 'n-featured', d: pathD([line]) }, g);
    } else if (mode === 'designer') {
      const step = 20000 / UNIT_M;
      let d = '';
      for (let x = step; x < W; x += step) d += `M${x} 0V${H}`;
      for (let y = step; y < H; y += step) d += `M0 ${y}H${W}`;
      el('path', { class: 'n-grid', d, 'clip-path': `url(#${this.clipId})` }, g);
    }
    this.modeLayers.set(mode, g);
  }

  // ------------------------------------------------------------ trains

  /**
   * A train runs between stations along the rails: the ambient ones shuttle on the main corridors, one sent
   * from a station runs once from there to a major station at least 30 km away.
   */
  private addTrain(from?: Station) {
    let route: Route | undefined;
    let s = 0;
    let dir: 1 | -1 = 1;
    if (from) {
      const far = labels.filter((l) => l.rank <= 2 && Math.hypot(l.station.x - from.x, l.station.y - from.y) > 30000 / UNIT_M);
      const dest = far[Math.floor(Math.random() * far.length)];
      if (dest) route = routeOf(railRoute(from.name, dest.station.name));
    } else {
      const pool = lineNumberRoutes().filter((r, i) => LINE_NUMBERS[i].tier === 1 && r.len > 0);
      route = pool[Math.floor(Math.random() * pool.length)];
      if (route) { s = Math.random() * route.len; dir = Math.random() < 0.5 ? 1 : -1; }
    }
    if (!route || route.len === 0) return;
    const g = el('g', { class: from ? 'n-train dispatched' : 'n-train' }, this.trainLayer);
    const parts = [el('path', { class: 'case' }, g), el('path', { class: 'body' }, g)];
    this.trains.push({ route, s, dir, once: !!from, el: g, parts });
    while (this.trains.length > 6) this.trains.shift()!.el.remove();
    this.drawTrains();
  }

  private start() {
    if (this.disposed) return;
    this.trainLayer.classList.toggle('hidden', this.opts.reducedMotion);
    if (this.opts.reducedMotion) return;
    this.last = performance.now();
    const loop = (now: number) => {
      if (this.disposed) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      const speed = 22 / this.scale; // screen pixels per second
      for (const t of this.trains) {
        t.s += t.dir * speed * dt;
        if (t.s < 0 || t.s > t.route.len) {
          if (t.once) { t.el.remove(); t.s = NaN; continue; }
          t.dir = t.dir === 1 ? -1 : 1;
          t.s = Math.max(0, Math.min(t.route.len, t.s));
        }
      }
      this.trains = this.trains.filter((t) => !Number.isNaN(t.s));
      this.drawTrains();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Each train is a short piece of its line, 12 px long, ending at its head. */
  private drawTrains() {
    const len = 12 / this.scale;
    for (const t of this.trains) {
      const c = t.route;
      const a = Math.max(0, Math.min(c.len, t.s - t.dir * len)), b = Math.max(0, Math.min(c.len, t.s));
      const [lo, hi] = a < b ? [a, b] : [b, a];
      const pts: Pt[] = [at(c, lo)];
      for (let i = 0; i < c.pts.length; i++) if (c.cum[i] > lo && c.cum[i] < hi) pts.push(c.pts[i]);
      pts.push(at(c, hi));
      const d = pathD([pts]);
      for (const p of t.parts) p.setAttribute('d', d);
    }
  }

  // ------------------------------------------------------------ pointer

  private toMap(ev: PointerEvent | MouseEvent): Pt {
    const r = this.host.getBoundingClientRect();
    return [(ev.clientX - r.left - this.offset[0]) / this.scale, (ev.clientY - r.top - this.offset[1]) / this.scale];
  }

  private onMove = (ev: PointerEvent) => {
    const [x, y] = this.toMap(ev);
    let best: Station | null = null;
    let bestD = 14 / this.scale;
    for (const s of stations) {
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bestD) { bestD = d; best = s; }
    }
    if (best === this.hover) return;
    this.hover = best;
    this.el.classList.toggle('pointing', !!best);
    if (!best) {
      this.sign.hidden = true;
      this.marker.setAttribute('cx', '-999');
      this.opts.onStation?.(null);
      return;
    }
    this.marker.setAttribute('cx', String(best.x));
    this.marker.setAttribute('cy', String(best.y));
    this.sign.textContent = best.name;
    this.sign.hidden = false;
    const r = this.host.getBoundingClientRect();
    const sx = this.offset[0] + best.x * this.scale, sy = this.offset[1] + best.y * this.scale;
    const w = this.sign.offsetWidth;
    this.sign.style.setProperty('left', `${Math.max(4, Math.min(r.width - w - 4, sx + 12))}px`);
    this.sign.style.setProperty('top', `${Math.max(4, sy - 40)}px`);
    this.opts.onStation?.(best.name);
  };

  private onLeave = () => {
    this.hover = null;
    this.sign.hidden = true;
    this.el.classList.remove('pointing');
    this.marker.setAttribute('cx', '-999');
    this.opts.onStation?.(null);
  };

  private onClick = () => {
    if (this.hover && !this.opts.reducedMotion) this.addTrain(this.hover);
  };
}
