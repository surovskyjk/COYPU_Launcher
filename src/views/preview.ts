// Previews of the files the tools exchange: plan and profile drawings, project facts, tables and text.
import type { AlignmentPreview, Preview } from '../api';
import { h } from '../dom';
import { fmt, fmtBytes, fmtDate, fmtLength, fmtNumber, fmtPlace, fmtUnit, plural, t } from '../i18n';
import { icon } from '../icons';
import { failure } from '../messages';
import { canvasFont, color, onTheme } from '../theme';

/** The elements of an alignment, by their kind in the preview. They differ in form as well as in colour, so that a black-and-white print stays readable. */
const KINDS = [
  { name: 'straight', color: 'series-2', width: 2, dash: [] },
  { name: 'transition', color: 'series-3', width: 2, dash: [4, 3] },
  { name: 'curve', color: 'series-1', width: 4, dash: [] },
];

type XY = [number, number];

/** Fit points into a canvas with equal scale on both axes (or independent scales for profiles). */
function drawCanvas(
  canvas: HTMLCanvasElement,
  draw: (ctx: CanvasRenderingContext2D, map: (p: XY) => XY, w: number, hgt: number) => void,
  pts: XY[],
  opts: { equal: boolean; pad?: number; left?: number; bottom?: number },
) {
  const render = () => {
    const r = canvas.getBoundingClientRect();
    if (r.width < 2 || pts.length === 0) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    const pad = opts.pad ?? 18;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const spanX = Math.max(1e-9, maxX - minX), spanY = Math.max(1e-9, maxY - minY);
    const left = opts.left ?? pad, bottom = opts.bottom ?? pad;
    let sx = (r.width - left - pad) / spanX, sy = (r.height - bottom - pad) / spanY;
    if (opts.equal) sx = sy = Math.min(sx, sy);
    const ox = left + (r.width - left - pad - spanX * sx) / 2;
    const oy = bottom + (r.height - bottom - pad - spanY * sy) / 2;
    const map = ([x, y]: XY): XY => [ox + (x - minX) * sx, r.height - (oy + (y - minY) * sy)];
    draw(ctx, map, r.width, r.height);
  };
  // the observer goes away with the canvas
  new ResizeObserver(render).observe(canvas);
  onTheme(() => {
    if (canvas.isConnected) render();
    return canvas.isConnected;
  });
}

/** Round values for the lines of a grid, at most `n` of them. */
function ticks(min: number, max: number, n: number): number[] {
  const raw = Math.max(1e-9, max - min) / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * mag).find((x) => x >= raw)!;
  const out: number[] = [];
  for (let i = Math.ceil(min / step); i * step <= max; i++) out.push(i * step);
  return out;
}

function planCanvas(a: AlignmentPreview): HTMLElement {
  const canvas = h('canvas', { class: 'plot plan', role: 'img', 'aria-label': `${t().files.plan}: ${a.name}` });
  const pts = a.plan.map(([x, y]) => [x, y] as XY);
  drawCanvas(canvas, (ctx, map) => {
    // one stroke for each element, so that its dash does not start again at every point
    for (let i = 1; i < a.plan.length;) {
      const kind = a.plan[i][2];
      const look = KINDS[kind] ?? KINDS[0];
      ctx.beginPath();
      ctx.moveTo(...map(pts[i - 1]));
      for (; i < a.plan.length && a.plan[i][2] === kind; i++) ctx.lineTo(...map(pts[i]));
      ctx.strokeStyle = color(look.color);
      ctx.lineWidth = look.width;
      ctx.setLineDash(look.dash);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // the start is filled, the end is open
    for (const [p, fill] of [[pts[0], 'ink'], [pts[pts.length - 1], 'surface']] as [XY, string][]) {
      ctx.beginPath();
      ctx.arc(...map(p), 4, 0, Math.PI * 2);
      ctx.fillStyle = color(fill);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = color('ink');
      ctx.stroke();
    }
  }, pts, { equal: true });
  return canvas;
}

/** Margins of the profile, with room for the figures of the grid */
const PROFILE = { pad: 28, left: 58, bottom: 52 };

function profileCanvas(a: AlignmentPreview): HTMLElement {
  const canvas = h('canvas', { class: 'plot profile', role: 'img', 'aria-label': t().files.profile });
  const pts = a.profile.map(([s, z]) => [s, z] as XY);
  const zs = pts.map((p) => p[1]);
  const s0 = pts[0][0], s1 = pts[pts.length - 1][0];
  drawCanvas(canvas, (ctx, map, w, hgt) => {
    // a grid with elevations on the left and stations in kilometres below, like the plots of COYPU
    ctx.font = canvasFont('note');
    ctx.lineWidth = 1;
    ctx.strokeStyle = color('line');
    ctx.fillStyle = color('ink-soft');
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const line = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };
    const heights = ticks(Math.min(...zs), Math.max(...zs), 5);
    const digits = heights.length > 1 && heights[1] - heights[0] < 1 ? 1 : 0;
    for (const z of heights) {
      const y = Math.round(map([s0, z])[1]) + 0.5;
      line(PROFILE.left, y, w - PROFILE.pad, y);
      ctx.fillText(fmtNumber(z, digits), PROFILE.left - 8, y);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const stations = ticks(s0 / 1000, s1 / 1000, 10);
    const kmDigits = stations.length > 1 && stations[1] - stations[0] < 1 ? 1 : 0;
    for (const k of stations) {
      const x = Math.round(map([k * 1000, zs[0]])[0]) + 0.5;
      line(x, PROFILE.pad, x, hgt - PROFILE.bottom + 8);
      ctx.fillText(fmtNumber(k, kmDigits), x, hgt - 28);
    }
    ctx.fillText(`${t().files.chainage} [${t().units.km}]`, (PROFILE.left + w - PROFILE.pad) / 2, hgt - 8);
    ctx.textAlign = 'left';
    ctx.fillText(`${t().files.elevation} [${t().units.m}]`, 8, 14);
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(...map(p)) : ctx.moveTo(...map(p))));
    ctx.strokeStyle = color('series-1');
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = color('series-1');
    for (const p of pts.length <= 400 ? pts : []) {
      const [x, y] = map(p);
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }, pts, { equal: false, ...PROFILE });
  return canvas;
}

interface Box { x: number; y: number; w: number }
const NAME_HEIGHT = 14;

/** Where the name of a stop goes: beside it, inside the picture, and clear of the line and of the other names if it can be. */
function nameBox([x, y]: XY, w: number, width: number, height: number, path: XY[], names: Box[]): Box {
  const up = y - NAME_HEIGHT - 5, down = y + 5, right = x + 6, left = x - w - 6;
  const middle = Math.max(4, Math.min(width - w - 4, x - w / 2));
  const places = [
    [right, up], [left, up], [right, down], [left, down],
    [middle, up - 3], [middle, down + 3], [x + 9, y - NAME_HEIGHT / 2], [x - w - 9, y - NAME_HEIGHT / 2],
  ].map(([px, py]) => ({ x: px, y: py, w }));
  const cost = (b: Box) => {
    if (b.x < 2 || b.y < 2 || b.x + w > width - 2 || b.y + NAME_HEIGHT > height - 2) return Infinity;
    if (names.some((n) => b.x < n.x + n.w + 4 && n.x < b.x + w + 4 && Math.abs(b.y - n.y) < NAME_HEIGHT)) return 1e6;
    let hits = 0;
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1], [bx, by] = path[i];
      const steps = Math.min(200, Math.ceil(Math.hypot(bx - ax, by - ay) / 3)) || 1;
      for (let k = 0; k <= steps; k++) {
        const px = ax + ((bx - ax) * k) / steps, py = ay + ((by - ay) * k) / steps;
        if (px > b.x - 1 && px < b.x + w + 1 && py > b.y - 1 && py < b.y + NAME_HEIGHT + 1) hits++;
      }
    }
    return hits;
  };
  const costs = places.map(cost);
  return places[costs.indexOf(Math.min(...costs))];
}

/** Lat/lon polyline (centreline of a .coypu line) with stops, schematic, no basemap. */
function latLonCanvas(line: [number, number][], stops: { lat: number | null; lon: number | null; name: string }[]): HTMLElement {
  const canvas = h('canvas', { class: 'plot plan', role: 'img', 'aria-label': t().files.mapNote });
  const lat0 = line.length ? line[0][0] : 50;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const pts = line.map(([lat, lon]) => [lon * k, lat] as XY);
  const stopPts = stops.filter((s) => s.lat !== null && s.lon !== null).map((s) => ({ p: [s.lon! * k, s.lat!] as XY, name: s.name }));
  drawCanvas(canvas, (ctx, map, w, hgt) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(...map(p)) : ctx.moveTo(...map(p))));
    ctx.strokeStyle = color('series-1');
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.font = canvasFont('note');
    const every = stopPts.length <= 14 ? 1 : Math.ceil(stopPts.length / 14);
    const path = pts.map(map);
    const names: Box[] = [];
    stopPts.forEach((s, i) => {
      const [x, y] = map(s.p);
      ctx.beginPath();
      ctx.arc(x, y, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = color('surface');
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = color('ink');
      ctx.stroke();
      if (i % every) return;
      const box = nameBox([x, y], ctx.measureText(s.name).width, w, hgt, path, names);
      names.push(box);
      ctx.fillStyle = color('ink');
      ctx.fillText(s.name, box.x, box.y + NAME_HEIGHT - 3);
    });
  }, [...pts, ...stopPts.map((s) => s.p)], { equal: true, pad: 28 });
  return canvas;
}

function feederCanvas(reference: XY[], polygon: XY[], pis: { x: number; y: number }[]): HTMLElement {
  const canvas = h('canvas', { class: 'plot plan', role: 'img', 'aria-label': t().files.tangentPolygon });
  drawCanvas(canvas, (ctx, map) => {
    ctx.beginPath();
    polygon.forEach((p, i) => (i ? ctx.lineTo(...map(p)) : ctx.moveTo(...map(p))));
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = color('series-3');
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    reference.forEach((p, i) => (i ? ctx.lineTo(...map(p)) : ctx.moveTo(...map(p))));
    ctx.strokeStyle = color('series-1');
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = color('series-3');
    for (const pi of pis) {
      const [x, y] = map([pi.x, pi.y]);
      ctx.fillRect(x - 3, y - 3, 6, 6);
    }
  }, [...reference, ...polygon], { equal: true });
  return canvas;
}

function facts(rows: [string, string | HTMLElement | null | undefined][]): HTMLElement {
  return h('dl', { class: 'facts' }, ...rows.filter(([, v]) => v !== null && v !== undefined && v !== '').flatMap(([k, v]) => [h('dt', null, k), h('dd', null, v as string | HTMLElement)]));
}

function legend(): HTMLElement {
  const d = t().files;
  return h('div', { class: 'legend' },
    ...[d.legendLine, d.legendSpiral, d.legendCurve].map((l, i) => h('span', null, h('i', { class: KINDS[i].name }), l)));
}

/** Line categories COYPU stores as codes (`project_metadata.LINE_CATEGORY_CODES`). */
function categoryLabel(code: string): string {
  const labels: Record<string, string> = t().files.lineCategories;
  return labels[code] ?? code;
}

/**
 * The project properties of a `.coypu` file, labelled and in the order of COYPU's dialog. Unknown keys are left
 * out; the line fields are skipped when the line section below shows them anyway.
 */
function metadataRows(metadata: [string, string][], hasLine: boolean): [string, string | null][] {
  const d = t().files.meta;
  const values = new Map(metadata);
  const lineKeys = new Set(['lineNumber', 'lineName', 'lineCategory']);
  const rows: [string, string | null][] = [];
  for (const [key, label] of Object.entries(d)) {
    if (hasLine && lineKeys.has(key)) continue;
    let value = values.get(key);
    if (!value) continue;
    if (key === 'lineCategory') value = value === 'custom' ? values.get('lineCategoryCustom') || value : categoryLabel(value);
    rows.push([label, value]);
  }
  return rows;
}

export function renderPreview(p: Preview): HTMLElement {
  const d = t().files;
  const info = facts([
    [d.size, fmtBytes(p.info.bytes)],
    [d.modified, fmtDate(p.info.modified, true)],
    [d.path, h('code', { class: 'path' }, p.info.path)],
  ]);
  const body: (HTMLElement | null)[] = [];
  switch (p.kind) {
    case 'landXml': {
      body.push(facts([[d.application, p.application], [d.crs, p.coordinateSystem]]));
      if (!p.alignments.length) body.push(failure(d.noAlignment));
      for (const a of p.alignments) {
        body.push(h('section', { class: 'alignment' },
          h('h4', null, a.name || d.alignment),
          facts([
            [d.length, a.length === null ? null : fmtLength(a.length)],
            [d.staStart, a.staStart === null ? null : fmtPlace(a.staStart)],
            [d.elements, [plural(d.straights, a.counts.lines), plural(d.transitions, a.counts.spirals), plural(d.curves, a.counts.curves)].join(', ')],
            [d.minRadius, a.minRadius === null ? null : fmtUnit(a.minRadius, t().units.m)],
          ]),
          a.plan.length > 1 ? h('figure', null, h('figcaption', null, d.plan), planCanvas(a), legend(), a.counts.spirals ? h('small', { class: 'muted' }, d.schematic) : null) : h('p', { class: 'muted' }, d.noGeometry),
          a.profile.length > 1 ? h('figure', null, h('figcaption', null, d.profile, a.profileName ? `: ${a.profileName}` : ''), profileCanvas(a)) : h('p', { class: 'muted' }, d.noProfile)));
      }
      break;
    }
    case 'coypuProject': {
      const line = p.line;
      body.push(facts([
        [d.application, p.application],
        [d.format, p.formatVersion === null ? null : String(p.formatVersion)],
        [d.savedAt, p.savedAt ? fmtDate(p.savedAt, true) : null],
        ...metadataRows(p.metadata, line !== null),
      ]));
      body.push(h('p', { class: `verdict ${p.hasKartoDataset ? 'verified' : 'unknown'}` }, icon(p.hasKartoDataset ? 'ok' : 'warning', 16), h('span', null, p.hasKartoDataset ? d.kartoYes : d.kartoNo)));
      if (line) {
        body.push(h('section', { class: 'alignment' },
          h('h4', null, [line.number, line.name].filter(Boolean).join(', ') || d.line),
          facts([[d.category, line.category ? categoryLabel(line.category) : null], [d.length, line.lengthKm === null ? null : fmtLength(line.lengthKm * 1000)], [d.stops, fmtNumber(line.stops.length)]]),
          line.latLon.length > 1 ? h('figure', null, latLonCanvas(line.latLon, line.stops), h('small', { class: 'muted' }, d.mapNote)) : null,
          line.stops.length
            ? h('details', { class: 'stops' }, h('summary', null, `${d.stops} (${line.stops.length})`),
                h('ol', null, ...line.stops.map((s) => h('li', null, s.name, s.km !== null ? h('small', { class: 'muted' }, ` ${fmtPlace(s.km * 1000)}`) : ''))))
            : null));
      }
      break;
    }
    case 'feederProject': {
      body.push(facts([[d.projectName, p.projectName], [d.application, p.appVersion ? `COYPU Feeder ${p.appVersion}` : null], [d.format, p.version], [d.epsg, p.workEpsg], [d.step, p.step === null ? null : String(p.step + 1)]]));
      if (p.reference.length > 1 || p.tangentPolygon.length > 1) {
        body.push(h('figure', null, h('figcaption', null, `${d.reference}, ${d.tangentPolygon}, ${plural(d.pis, p.pis.length)}`),
          feederCanvas(p.reference as XY[], p.tangentPolygon as XY[], p.pis)));
      }
      break;
    }
    case 'table': {
      body.push(h('p', { class: 'muted' }, plural(d.rows, p.totalRows), p.rows.length < p.totalRows ? `, ${fmt(d.showingRows, { n: fmtNumber(p.rows.length) })}` : ''));
      body.push(h('div', { class: 'table-wrap' }, h('table', { class: 'data' },
        h('thead', null, h('tr', null, ...p.headers.map((x) => h('th', null, x)))),
        h('tbody', null, ...p.rows.map((r) => h('tr', null, ...r.map((c) => h('td', null, c))))))));
      break;
    }
    case 'json': {
      body.push(facts(p.summary));
      body.push(h('pre', { class: 'code' }, p.text));
      if (p.truncated) body.push(h('p', { class: 'muted' }, d.truncated));
      break;
    }
    case 'image': {
      const safe = /^image\/(png|jpeg|webp|gif)$/.test(p.mime);
      body.push(safe ? h('img', { class: 'preview-image', alt: p.info.name, src: `data:${p.mime};base64,${p.dataBase64}` }) : h('p', { class: 'muted' }, d.noPreview));
      break;
    }
    case 'text': {
      body.push(h('pre', { class: 'code' }, p.text));
      if (p.truncated) body.push(h('p', { class: 'muted' }, d.truncated));
      break;
    }
    case 'other':
      body.push(h('p', { class: 'muted' }, d.noPreview));
      break;
  }
  return h('div', { class: 'preview-body' }, ...body, h('details', { class: 'file-info' }, h('summary', null, p.info.name), info));
}

export function typeLabel(key: string): string {
  return (t().files.type as Record<string, string>)[key] ?? t().files.type.other;
}

export function previewTypeKey(p: Preview): string {
  switch (p.kind) {
    case 'landXml': return 'landxml';
    case 'coypuProject': return 'coypu';
    case 'feederProject': return 'coypuf';
    case 'table': return 'csv';
    case 'json': return 'json';
    case 'image': return 'image';
    case 'text': return 'text';
    case 'other': return p.typeKey;
  }
}
