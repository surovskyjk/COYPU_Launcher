// The network on the home screen: a schematic Czech railway map with running trains.
// Pointing at a tool changes how the network is drawn, showing what that tool does to a line.
import { lines, outline, stations, type Station } from './data/cz';
import { canvasFont, color, onTheme } from './theme';

type Pt = { x: number; y: number };
type Mode = string | null;

interface Path {
  id: string;
  corridor: number;
  pts: Pt[];
  cum: number[]; // cumulative length
  len: number;
  stationIds: string[];
}

interface Train { path: Path; s: number; dir: 1 | -1; speed: number; sent: boolean }
interface Pulse { x: number; y: number; t: number }

/** Speed bands of a line, slow to fast, in the mode of COYPU */
const SPEEDS = ['#c0392b', '#d2691e', '#b8860b'];
const FAST = '#2e9e4f';
const TRAIN_LENGTH = 14;

/** Where the name of a station starts, seen from its point */
const SIDES: Record<NonNullable<Station['side']> | 'ne', [number, number]> = {
  n: [0, -10], ne: [7, -6], e: [9, 4], se: [7, 15], sw: [-7, 15], w: [-9, 4],
};

const readColors = () => ({
  land: color('map-land'),
  border: color('line'),
  line: color('map-line'),
  corridor: color('map-corridor'),
  text: color('text'),
  background: color('panel'),
  accent: color('accent'),
  sign: color('title-bar'),
});

/** The same colour, more or less transparent */
const alpha = (hex: string, a: number) => `${hex}${Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0')}`;

export interface NetworkOptions {
  reducedMotion: boolean;
  /** The colour a tool draws in */
  accent: (id: string) => string;
}

export class NetworkMap {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private paths: Path[] = [];
  private outlinePts: Pt[] = [];
  private stationPts = new Map<string, Pt>();
  private trains: Train[] = [];
  private pulses: Pulse[] = [];
  private hover: Station | null = null;
  private pointer: Pt = { x: -1, y: -1 };
  private colors = readColors();
  private mode: Mode = null;
  private modeT = 0;
  private raf = 0;
  private last = 0;
  private ro: ResizeObserver;
  private disposed = false;
  private praha: Pt = { x: 0, y: 0 };
  private scale = 1;

  constructor(private canvas: HTMLCanvasElement, private opts: NetworkOptions) {
    this.ctx = canvas.getContext('2d')!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerleave', this.onLeave);
    canvas.addEventListener('click', this.onClick);
    this.resize();
    onTheme(() => {
      if (this.disposed) return false;
      this.colors = readColors();
      this.draw();
      return true;
    });
    for (let i = 0; i < 7; i++) this.spawnTrain();
    this.start();
  }

  setMode(mode: Mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.modeT = 0;
    if (this.opts.reducedMotion) this.draw();
  }

  setReducedMotion(reduced: boolean) {
    this.opts.reducedMotion = reduced;
    cancelAnimationFrame(this.raf);
    this.start();
  }

  destroy() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    this.canvas.removeEventListener('click', this.onClick);
  }

  private start() {
    if (this.disposed) return;
    if (this.opts.reducedMotion) {
      this.draw();
      return;
    }
    this.last = performance.now();
    const loop = (now: number) => {
      if (this.disposed) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.step(dt);
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------ geometry

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.project();
    if (this.opts.reducedMotion) this.draw();
  }

  private project() {
    // Room for the station names at the edges
    const fx = 26, fy = 22, fw = Math.max(1, this.w - 52), fh = Math.max(1, this.h - 44);
    const lat0 = 49.8;
    const k = Math.cos((lat0 * Math.PI) / 180);
    const xs = outline.map(([lon]) => lon * k);
    const ys = outline.map(([, lat]) => -lat);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const s = Math.min(fw / (maxX - minX), fh / (maxY - minY));
    this.scale = s;
    const ox = fx + (fw - (maxX - minX) * s) / 2;
    const oy = fy + (fh - (maxY - minY) * s) / 2;
    const p = (lon: number, lat: number): Pt => ({ x: ox + (lon * k - minX) * s, y: oy + (-lat - minY) * s });
    this.outlinePts = outline.map(([lon, lat]) => p(lon, lat));
    this.stationPts.clear();
    for (const st of stations) this.stationPts.set(st.id, p(st.lon, st.lat));
    this.praha = this.stationPts.get('PHA')!;
    const old = new Map(this.paths.map((x) => [x.id, x]));
    this.paths = lines.map((l) => {
      const pts = l.via.map((id) => this.stationPts.get(id)!).filter(Boolean);
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      return { id: l.id, corridor: l.corridor, pts, cum, len: cum[cum.length - 1], stationIds: l.via };
    });
    // keep trains on their lines, at the same relative position
    for (const t of this.trains) {
      const prev = old.get(t.path.id);
      const now = this.paths.find((x) => x.id === t.path.id);
      if (prev && now) {
        t.s = (t.s / Math.max(1, prev.len)) * now.len;
        t.path = now;
      }
    }
  }

  private at(path: Path, s: number): Pt & { angle: number } {
    const c = path.cum;
    let i = 1;
    while (i < c.length - 1 && c[i] < s) i++;
    const a = path.pts[i - 1], b = path.pts[i];
    const seg = c[i] - c[i - 1] || 1;
    const t = Math.max(0, Math.min(1, (s - c[i - 1]) / seg));
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
  }

  // ------------------------------------------------------------ simulation

  private spawnTrain(fromStation?: string) {
    const candidates = fromStation ? this.paths.filter((p) => p.stationIds.includes(fromStation)) : this.paths;
    if (!candidates.length) return;
    const path = candidates[Math.floor(Math.random() * candidates.length)];
    let s = Math.random() * path.len;
    let dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    if (fromStation) {
      const idx = path.stationIds.indexOf(fromStation);
      s = path.cum[idx];
      dir = idx === path.stationIds.length - 1 ? -1 : idx === 0 ? 1 : dir;
    }
    this.trains.push({ path, s, dir, speed: (path.corridor > 0 ? 40 : 22) * (0.8 + Math.random() * 0.4), sent: !!fromStation });
    if (this.trains.length > 20) this.trains.splice(0, this.trains.length - 20);
  }

  private step(dt: number) {
    this.modeT = Math.min(1, this.modeT + dt * 2.5);
    for (const t of this.trains) t.s += t.dir * t.speed * dt * (this.w / 1400 + 0.3);
    // A train the user sent ends its run at the last station, the others turn round there
    this.trains = this.trains.filter((t) => !t.sent || (t.s >= 0 && t.s <= t.path.len));
    for (const t of this.trains) {
      if (t.s >= 0 && t.s <= t.path.len) continue;
      t.dir = t.dir === 1 ? -1 : 1;
      t.s = Math.max(0, Math.min(t.path.len, t.s));
    }
    for (const p of this.pulses) p.t += dt;
    this.pulses = this.pulses.filter((p) => p.t < 0.8);
  }

  // ------------------------------------------------------------ drawing

  private lineColor(p: Path): string {
    // COYPU computes speeds: the corridors are fast, the other lines differ
    if (this.mode === 'coypu') return p.corridor > 0 ? FAST : SPEEDS[p.id.charCodeAt(0) % SPEEDS.length];
    if (this.mode) return this.opts.accent(this.mode);
    return p.corridor > 0 ? this.colors.corridor : this.colors.line;
  }

  private draw() {
    const { ctx, dpr, colors } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    const m = this.mode;
    const e = this.opts.reducedMotion ? 1 : this.modeT;

    // country outline
    ctx.beginPath();
    this.outlinePts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = colors.land;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = colors.border;
    ctx.stroke();

    if (m === 'designer') this.drawGrid(alpha(this.opts.accent(m), 0.18), 24);
    if (m === 'karto') this.drawIsochrones(this.opts.accent(m), e);
    if (m === 'tdu') this.drawParcels(this.opts.accent(m), e);

    // lines
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const p of this.paths) {
      const stroke = this.lineColor(p);
      if (m === 'feeder') {
        this.drawOsmNodes(p, stroke, e);
        ctx.globalAlpha = e;
      }
      ctx.beginPath();
      p.pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      if (m === 'designer') ctx.setLineDash([6, 4]);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = p.corridor > 0 ? 2.4 : 1.4;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      if (m === 'builder') this.drawSleepers(p, stroke, e);
    }

    // trains: a short piece of the line, thicker than the track
    ctx.lineCap = 'butt';
    for (const t of this.trains) {
      const a = Math.max(0, t.s - TRAIN_LENGTH / 2), b = Math.min(t.path.len, t.s + TRAIN_LENGTH / 2);
      const from = this.at(t.path, a), to = this.at(t.path, b);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      // through the stations between the two ends, so a train follows a bend
      t.path.cum.forEach((c, i) => { if (c > a && c < b) ctx.lineTo(t.path.pts[i].x, t.path.pts[i].y); });
      ctx.lineTo(to.x, to.y);
      ctx.strokeStyle = t.sent ? colors.accent : colors.text;
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    // stations
    for (const st of stations) {
      const p = this.stationPts.get(st.id)!;
      ctx.beginPath();
      ctx.arc(p.x, p.y, st.rank === 1 ? 4 : st.rank === 2 ? 3 : 2, 0, Math.PI * 2);
      ctx.fillStyle = st.rank === 3 ? colors.corridor : colors.background;
      ctx.fill();
      if (st.rank < 3) {
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = colors.text;
        ctx.stroke();
      }
    }
    this.drawNames();

    // the station under the pointer
    if (this.hover) {
      const p = this.stationPts.get(this.hover.id)!;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      this.drawStationName(this.hover.name, p);
    }

    for (const pu of this.pulses) {
      const k = pu.t / 0.8;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, 8 + k * 14, 0, Math.PI * 2);
      ctx.strokeStyle = colors.accent;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  /** The names of the bigger stations. On a small map a name that would cover another one is left out. */
  private drawNames() {
    const { ctx, colors } = this;
    const taken: { x: number; y: number; w: number }[] = [];
    for (const st of stations.filter((x) => x.rank < 3).sort((a, b) => a.rank - b.rank)) {
      const p = this.stationPts.get(st.id)!;
      ctx.font = canvasFont(st.rank === 1 ? 13 : 12, st.rank === 1 ? 600 : 400);
      const [dx, dy] = SIDES[st.side ?? 'ne'];
      const w = ctx.measureText(st.name).width;
      const x = p.x + dx - (dx < 0 ? w : dx === 0 ? w / 2 : 0), y = p.y + dy;
      if (taken.some((b) => x < b.x + b.w + 4 && b.x < x + w + 4 && Math.abs(y - b.y) < 12)) continue;
      taken.push({ x, y, w });
      // a halo in the colour of the land keeps a name readable where it crosses a line
      ctx.lineWidth = 3;
      ctx.strokeStyle = colors.land;
      ctx.strokeText(st.name, x, y);
      ctx.fillStyle = colors.text;
      ctx.fillText(st.name, x, y);
    }
  }

  /** The name beside the pointer: a dark chip, like the labels over the 3D view of COYPU Builder. */
  private drawStationName(name: string, p: Pt) {
    const { ctx } = this;
    ctx.font = canvasFont(13, 600);
    const w = ctx.measureText(name).width + 16;
    const x = Math.min(this.w - w - 6, p.x + 12);
    const y = Math.max(6, p.y - 34);
    ctx.fillStyle = this.colors.sign;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 24, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(name, x + 8, y + 16.5);
  }

  private drawGrid(color: string, step: number) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < this.w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.h);
    }
    for (let y = 0; y < this.h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.w, y);
    }
    ctx.stroke();
  }

  /** COYPU Feeder: scattered points become an alignment */
  private drawOsmNodes(p: Path, stroke: string, e: number) {
    const { ctx } = this;
    ctx.fillStyle = alpha(stroke, 0.6 * e);
    for (let s = 0; s < p.len; s += 7) {
      const q = this.at(p, s);
      const j = Math.sin(s * 12.9898 + p.len) * 3;
      ctx.fillRect(q.x + j - 1, q.y - j - 1, 2, 2);
    }
  }

  /** COYPU Builder: track with sleepers */
  private drawSleepers(p: Path, stroke: string, e: number) {
    const { ctx } = this;
    ctx.strokeStyle = alpha(stroke, 0.7 * e);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let s = 0; s < p.len; s += 6) {
      const q = this.at(p, s);
      const nx = -Math.sin(q.angle) * 4, ny = Math.cos(q.angle) * 4;
      ctx.moveTo(q.x - nx, q.y - ny);
      ctx.lineTo(q.x + nx, q.y + ny);
    }
    ctx.stroke();
  }

  /** COYPU Karto: travel time from Praha */
  private drawIsochrones(stroke: string, e: number) {
    const { ctx } = this;
    const base = this.scale * 0.55; // about one hour of fast rail travel, schematically
    ctx.font = canvasFont(11);
    for (let i = 1; i <= 4; i++) {
      const r = base * i * e;
      ctx.beginPath();
      ctx.arc(this.praha.x, this.praha.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(stroke, 0.7 - i * 0.12);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = this.colors.text;
      ctx.fillText(`${i} h`, this.praha.x + r * 0.71 + 4, this.praha.y - r * 0.71);
    }
  }

  /** TrackDesignUtility: the strip a construction touches and the parcels in it */
  private drawParcels(stroke: string, e: number) {
    const { ctx } = this;
    ctx.lineJoin = 'round';
    for (const p of this.paths) {
      ctx.beginPath();
      p.pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      ctx.strokeStyle = alpha(stroke, 0.14 * e);
      ctx.lineWidth = 16;
      ctx.stroke();
    }
    ctx.strokeStyle = alpha(stroke, 0.5 * e);
    ctx.lineWidth = 0.8;
    for (const p of this.paths) {
      for (let s = 0; s < p.len; s += 14) {
        const q = this.at(p, s);
        ctx.strokeRect(q.x - 5 + ((s * 7) % 5), q.y - 5, 9, 7);
      }
    }
  }

  // ------------------------------------------------------------ input

  private onMove = (ev: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect();
    this.pointer = { x: ev.clientX - r.left, y: ev.clientY - r.top };
    let best: Station | null = null;
    let bestD = 22;
    for (const st of stations) {
      const p = this.stationPts.get(st.id)!;
      const d = Math.hypot(p.x - this.pointer.x, p.y - this.pointer.y);
      if (d < bestD) {
        bestD = d;
        best = st;
      }
    }
    if (best !== this.hover) {
      this.hover = best;
      this.canvas.style.cursor = best ? 'pointer' : '';
      if (this.opts.reducedMotion) this.draw();
    }
  };

  private onLeave = () => {
    this.pointer = { x: -1, y: -1 };
    this.hover = null;
    if (this.opts.reducedMotion) this.draw();
  };

  private onClick = () => {
    if (!this.hover) return;
    const p = this.stationPts.get(this.hover.id)!;
    if (!this.opts.reducedMotion) this.pulses.push({ x: p.x, y: p.y, t: 0 });
    this.spawnTrain(this.hover.id);
    if (this.opts.reducedMotion) this.draw();
  };
}
