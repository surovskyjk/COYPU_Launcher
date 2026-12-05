// The interactive network on the home screen: a schematic Czech railway map with running trains.
// Hovering a tool changes how the network is drawn, showing what that tool does to a line.
import { lines, outline, stations, type Station } from '../data/cz';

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

interface Train { path: Path; s: number; dir: 1 | -1; speed: number; hue: string; life: number }
interface Pulse { x: number; y: number; t: number; color: string }

const COLORS = {
  outline: 'rgba(140,170,230,0.35)',
  line: 'rgba(160,185,235,0.42)',
  corridor: 'rgba(205,220,255,0.75)',
  station: '#e8eefc',
  label: 'rgba(225,235,255,0.82)',
  yellow: '#f5c400',
  green: '#3fd28b',
  red: '#ff5a5f',
};

export interface HeroOptions {
  reducedMotion: boolean;
  accent: (id: string) => string;
  /** Region of the canvas the map should fill, as fractions of its size */
  frame: () => { x: number; y: number; w: number; h: number };
}

export class NetworkHero {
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
  private parallax: Pt = { x: 0, y: 0 };
  private mode: Mode = null;
  private modeT = 0;
  private raf = 0;
  private last = 0;
  private time = 0;
  private ro: ResizeObserver;
  private disposed = false;
  private praha: Pt = { x: 0, y: 0 };
  private scale = 1;

  constructor(private canvas: HTMLCanvasElement, private opts: HeroOptions) {
    this.ctx = canvas.getContext('2d')!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerleave', this.onLeave);
    canvas.addEventListener('click', this.onClick);
    this.resize();
    for (let i = 0; i < 9; i++) this.spawnTrain();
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
    const f = this.opts.frame();
    const fx = f.x * this.w, fy = f.y * this.h, fw = f.w * this.w, fh = f.h * this.h;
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
    const fast = path.corridor > 0;
    const hues = [COLORS.yellow, '#ffffff', COLORS.green, '#7cc4ff'];
    this.trains.push({
      path,
      s,
      dir,
      speed: (fast ? 55 : 30) * (0.8 + Math.random() * 0.4),
      hue: fromStation ? COLORS.yellow : hues[Math.floor(Math.random() * hues.length)],
      life: fromStation ? 1 : Infinity,
    });
    if (this.trains.length > 22) this.trains.splice(0, this.trains.length - 22);
  }

  private step(dt: number) {
    this.time += dt;
    this.modeT = Math.min(1, this.modeT + dt * 2.5);
    const target = this.pointer.x < 0 ? { x: 0, y: 0 } : { x: (this.pointer.x / this.w - 0.5) * -10, y: (this.pointer.y / this.h - 0.5) * -8 };
    this.parallax.x += (target.x - this.parallax.x) * Math.min(1, dt * 3);
    this.parallax.y += (target.y - this.parallax.y) * Math.min(1, dt * 3);
    for (const t of this.trains) {
      t.s += t.dir * t.speed * dt * (this.w / 1400 + 0.3);
      if (t.s > t.path.len || t.s < 0) {
        if (t.life !== Infinity) {
          t.life = 0;
          continue;
        }
        t.dir = t.dir === 1 ? -1 : 1;
        t.s = Math.max(0, Math.min(t.path.len, t.s));
      }
    }
    this.trains = this.trains.filter((t) => t.life > 0);
    for (const p of this.pulses) p.t += dt;
    this.pulses = this.pulses.filter((p) => p.t < 1.6);
  }

  // ------------------------------------------------------------ drawing

  private lineColor(p: Path): string {
    const m = this.mode;
    if (m === 'coypu') {
      // a "speed" reading: corridors fast, others slower
      return p.corridor > 0 ? COLORS.green : ['#f5c400', '#ff9f43', '#ff5a5f'][p.id.charCodeAt(0) % 3];
    }
    if (m === 'karto') return '#3cc8e6';
    if (m === 'builder') return '#ff8a3d';
    if (m === 'designer') return '#a78bfa';
    if (m === 'tdu') return '#f472b6';
    if (m === 'feeder') return '#3fd28b';
    return p.corridor > 0 ? COLORS.corridor : COLORS.line;
  }

  private draw() {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.save();
    ctx.translate(this.parallax.x, this.parallax.y);
    const m = this.mode;
    const e = this.modeT;

    if (m === 'designer') this.drawGrid('rgba(167,139,250,0.10)', 24);

    // country outline
    ctx.beginPath();
    this.outlinePts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(40,70,140,0.10)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();
    ctx.setLineDash([]);

    if (m === 'karto') this.drawIsochrones(e);
    if (m === 'tdu') this.drawBuffers(e);

    // lines
    for (const p of this.paths) {
      const color = this.lineColor(p);
      const width = p.corridor > 0 ? 2.6 : 1.4;
      if (m === 'feeder') {
        this.drawOsmNodes(p, e);
        ctx.globalAlpha = 0.25 + 0.75 * ((Math.sin(this.time * 1.6 + p.cum.length) + 1) / 2) * e;
      }
      ctx.beginPath();
      p.pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (m === 'designer') ctx.setLineDash([6, 4]);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      if (m === 'builder') this.drawSleepers(p, e);
    }

    // trains
    for (const t of this.trains) {
      const head = this.at(t.path, t.s);
      const tailLen = 46;
      const grad = ctx.createLinearGradient(head.x, head.y, head.x - Math.cos(head.angle) * tailLen * t.dir, head.y - Math.sin(head.angle) * tailLen * t.dir);
      grad.addColorStop(0, t.hue);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.beginPath();
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const s = Math.max(0, Math.min(t.path.len, t.s - t.dir * (tailLen * i) / steps));
        const q = this.at(t.path, s);
        i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
      }
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(head.x, head.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = t.hue;
      ctx.shadowColor = t.hue;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // stations
    ctx.font = '500 11px "Inter Variable", system-ui, sans-serif';
    for (const st of stations) {
      const p = this.stationPts.get(st.id)!;
      const r = st.rank === 1 ? 4.5 : st.rank === 2 ? 3 : 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = st.rank === 1 ? '#0b1224' : COLORS.station;
      ctx.fill();
      if (st.rank === 1) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = COLORS.station;
        ctx.stroke();
      }
      if (st.rank === 1 || (st.rank === 2 && this.w > 1100)) {
        ctx.fillStyle = COLORS.label;
        ctx.fillText(st.name, p.x + 7, p.y - 6);
      }
    }

    // hover
    if (this.hover) {
      const p = this.stationPts.get(this.hover.id)!;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9 + Math.sin(this.time * 5) * 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS.yellow;
      ctx.lineWidth = 2;
      ctx.stroke();
      this.drawStationSign(this.hover.name, p);
    }

    for (const pu of this.pulses) {
      const k = pu.t / 1.6;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, 6 + k * 46, 0, Math.PI * 2);
      ctx.strokeStyle = pu.color;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /** A station name board: white text on dark blue, like the platform signs. */
  private drawStationSign(name: string, p: Pt) {
    const { ctx } = this;
    ctx.font = '600 13px "Inter Variable", system-ui, sans-serif';
    const w = ctx.measureText(name).width + 22;
    const x = Math.min(this.w - w - 8, p.x + 14);
    const y = Math.max(8, p.y - 38);
    ctx.fillStyle = '#123a8c';
    ctx.strokeStyle = '#e8eefc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(name, x + 11, y + 17.5);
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

  private drawOsmNodes(p: Path, e: number) {
    const { ctx } = this;
    ctx.fillStyle = `rgba(63,210,139,${0.55 * e})`;
    for (let s = 0; s < p.len; s += 7) {
      const q = this.at(p, s);
      const j = Math.sin(s * 12.9898 + p.len) * 2.2;
      ctx.fillRect(q.x + j - 1, q.y - j - 1, 2, 2);
    }
  }

  private drawSleepers(p: Path, e: number) {
    const { ctx } = this;
    ctx.strokeStyle = `rgba(255,138,61,${0.7 * e})`;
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

  private drawIsochrones(e: number) {
    const { ctx } = this;
    const base = this.scale * 0.55; // about one hour of fast rail travel, schematically
    ctx.font = '600 10px "JetBrains Mono Variable", monospace';
    for (let i = 1; i <= 4; i++) {
      const r = base * i * e + (this.opts.reducedMotion ? 0 : (this.time * 8) % 10);
      ctx.beginPath();
      ctx.arc(this.praha.x, this.praha.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(60,200,230,${0.32 - i * 0.05})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(60,200,230,0.75)';
      ctx.fillText(`${i} h`, this.praha.x + r * 0.71 + 4, this.praha.y - r * 0.71);
    }
  }

  private drawBuffers(e: number) {
    const { ctx } = this;
    for (const p of this.paths) {
      ctx.beginPath();
      p.pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      ctx.strokeStyle = `rgba(244,114,182,${0.16 * e})`;
      ctx.lineWidth = 16;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(244,114,182,${0.35 * e})`;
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
      const d = Math.hypot(p.x + this.parallax.x - this.pointer.x, p.y + this.parallax.y - this.pointer.y);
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
    this.pulses.push({ x: p.x, y: p.y, t: 0, color: COLORS.yellow });
    this.spawnTrain(this.hover.id);
    if (this.opts.reducedMotion) this.draw();
  };
}
