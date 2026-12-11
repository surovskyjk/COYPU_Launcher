// Previews of the files the tools exchange: plan and profile drawings, project facts, tables and text.
import type { AlignmentPreview, Preview } from '../api';
import { h, icon } from '../dom';
import { fmt, fmtBytes, fmtDate, fmtNumber, plural, t } from '../i18n';

// Drawn on white: straights in ink, transitions in railway blue, circular curves in amber.
const KIND_COLORS = ['#1b2330', '#0b57a4', '#d08a0e'];
const INK = '#1b2330';
const INK_SOFT = '#59626e';
const BLUE = '#0b57a4';
const UI_FONT = '"Barlow Semi Condensed", sans-serif';

type XY = [number, number];

/** Fit points into a canvas with equal scale on both axes (or independent scales for profiles). */
function drawCanvas(
  canvas: HTMLCanvasElement,
  draw: (ctx: CanvasRenderingContext2D, map: (p: XY) => XY, w: number, hgt: number) => void,
  pts: XY[],
  opts: { equal: boolean; pad?: number },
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
    let sx = (r.width - 2 * pad) / spanX, sy = (r.height - 2 * pad) / spanY;
    if (opts.equal) sx = sy = Math.min(sx, sy);
    const ox = pad + (r.width - 2 * pad - spanX * sx) / 2;
    const oy = pad + (r.height - 2 * pad - spanY * sy) / 2;
    const map = ([x, y]: XY): XY => [ox + (x - minX) * sx, r.height - (oy + (y - minY) * sy)];
    draw(ctx, map, r.width, r.height);
  };
  const ro = new ResizeObserver(render);
  ro.observe(canvas);
  // the observer goes away with the canvas
  return ro;
}

function planCanvas(a: AlignmentPreview): HTMLElement {
  const canvas = h('canvas', { class: 'plot plan', role: 'img', 'aria-label': `${t().files.plan}: ${a.name}` });
  const pts = a.plan.map(([x, y]) => [x, y] as XY);
  drawCanvas(canvas, (ctx, map) => {
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 1; i < a.plan.length; i++) {
      const p0 = map(pts[i - 1]), p1 = map(pts[i]);
      ctx.strokeStyle = KIND_COLORS[a.plan[i][2]] ?? KIND_COLORS[0];
      ctx.beginPath();
      ctx.moveTo(...p0);
      ctx.lineTo(...p1);
      ctx.stroke();
    }
    const s = map(pts[0]), e = map(pts[pts.length - 1]);
    for (const [p, c] of [[s, '#1d6b3b'], [e, '#a3261b']] as [XY, string][]) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    }
  }, pts, { equal: true });
  return canvas;
}

function profileCanvas(a: AlignmentPreview): HTMLElement {
  const canvas = h('canvas', { class: 'plot profile', role: 'img', 'aria-label': t().files.profile });
  const pts = a.profile.map(([s, z]) => [s, z] as XY);
  drawCanvas(canvas, (ctx, map, w, hgt) => {
    const zs = pts.map((p) => p[1]);
    const zmin = Math.min(...zs), zmax = Math.max(...zs);
    ctx.font = `500 12px ${UI_FONT}`;
    ctx.fillStyle = INK_SOFT;
    ctx.fillText(`${fmtNumber(zmax, 1)} m`, 6, 14);
    ctx.fillText(`${fmtNumber(zmin, 1)} m`, 6, hgt - 6);
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(...map(p)) : ctx.moveTo(...map(p))));
    ctx.lineTo(map(pts[pts.length - 1])[0], hgt);
    ctx.lineTo(map(pts[0])[0], hgt);
    ctx.closePath();
    ctx.fillStyle = 'rgba(11, 87, 164, 0.08)';
    ctx.fill();
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(...map(p)) : ctx.moveTo(...map(p))));
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = INK;
    for (const p of pts.length <= 400 ? pts : []) {
      const [x, y] = map(p);
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    void w;
  }, pts, { equal: false, pad: 20 });
  return canvas;
}

/** Lat/lon polyline (centreline of a .coypu line) with stops, schematic, no basemap. */
function latLonCanvas(line: [number, number][], stops: { lat: number | null; lon: number | null; name: string }[]): HTMLElement {
  const canvas = h('canvas', { class: 'plot plan', role: 'img', 'aria-label': t().files.mapNote });
  const lat0 = line.length ? line[0][0] : 50;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const pts = line.map(([lat, lon]) => [lon * k, lat] as XY);
  const stopPts = stops.filter((s) => s.lat !== null && s.lon !== null).map((s) => ({ p: [s.lon! * k, s.lat!] as XY, name: s.name }));
  drawCanvas(canvas, (ctx, map) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(...map(p)) : ctx.moveTo(...map(p))));
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.font = `600 12px ${UI_FONT}`;
    stopPts.forEach((s, i) => {
      const [x, y] = map(s.p);
      ctx.beginPath();
      ctx.arc(x, y, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#15315a';
      ctx.stroke();
      if (stopPts.length <= 14 || i % Math.ceil(stopPts.length / 14) === 0) {
        ctx.fillStyle = '#15315a';
        ctx.fillText(s.name, x + 6, y - 5);
      }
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
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    reference.forEach((p, i) => (i ? ctx.lineTo(...map(p)) : ctx.moveTo(...map(p))));
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#e4a21b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    for (const pi of pis) {
      const [x, y] = map([pi.x, pi.y]);
      ctx.fillRect(x - 3.5, y - 3.5, 7, 7);
      ctx.strokeRect(x - 3.5, y - 3.5, 7, 7);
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
    ...[[d.legendLine, KIND_COLORS[0]], [d.legendSpiral, KIND_COLORS[1]], [d.legendCurve, KIND_COLORS[2]]].map(([l, c]) =>
      h('span', null, h('i', { style: `background:${c}` }), l)));
}

const km = (m: number | null) => (m === null ? null : `${fmtNumber(m / 1000, 3)} ${t().units.km}`);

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
      for (const a of p.alignments) {
        body.push(h('section', { class: 'alignment' },
          h('h4', null, icon('map', 16), ' ', a.name || d.alignment),
          facts([
            [d.length, km(a.length)],
            [d.staStart, a.staStart === null ? null : `${fmtNumber(a.staStart, 3)} ${t().units.m}`],
            [d.elements, [plural(d.straights, a.counts.lines), plural(d.transitions, a.counts.spirals), plural(d.curves, a.counts.curves)].join(' · ')],
            [d.minRadius, a.minRadius === null ? null : `${fmtNumber(a.minRadius, 0)} ${t().units.m}`],
          ]),
          a.plan.length > 1 ? h('figure', null, h('figcaption', null, d.plan), planCanvas(a), legend(), a.counts.spirals ? h('small', { class: 'muted' }, d.schematic) : null) : h('p', { class: 'muted' }, d.noGeometry),
          a.profile.length > 1 ? h('figure', null, h('figcaption', null, d.profile, a.profileName ? ` — ${a.profileName}` : ''), profileCanvas(a)) : h('p', { class: 'muted' }, d.noProfile)));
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
      body.push(h('p', { class: `verdict ${p.hasKartoDataset ? 'verified' : 'unknown'}` }, icon(p.hasKartoDataset ? 'check' : 'warn', 16), h('span', null, p.hasKartoDataset ? d.kartoYes : d.kartoNo)));
      if (line) {
        body.push(h('section', { class: 'alignment' },
          h('h4', null, icon('map', 16), ' ', [line.number, line.name].filter(Boolean).join(' · ') || d.line),
          facts([[d.category, line.category ? categoryLabel(line.category) : null], [d.length, line.lengthKm === null ? null : `${fmtNumber(line.lengthKm, 3)} ${t().units.km}`], [d.stops, String(line.stops.length)]]),
          line.latLon.length > 1 ? h('figure', null, latLonCanvas(line.latLon, line.stops), h('small', { class: 'muted' }, d.mapNote)) : null,
          line.stops.length
            ? h('details', { class: 'stops' }, h('summary', null, `${d.stops} (${line.stops.length})`),
                h('ol', null, ...line.stops.map((s) => h('li', null, s.name, s.km !== null ? h('small', { class: 'muted' }, ` km ${fmtNumber(s.km, 3)}`) : ''))))
            : null));
      }
      break;
    }
    case 'feederProject': {
      body.push(facts([[d.projectName, p.projectName], [d.application, p.appVersion ? `COYPU Feeder ${p.appVersion}` : null], [d.format, p.version], [d.epsg, p.workEpsg], [d.step, p.step === null ? null : String(p.step + 1)]]));
      if (p.reference.length > 1 || p.tangentPolygon.length > 1) {
        body.push(h('figure', null, h('figcaption', null, `${d.reference} · ${d.tangentPolygon} · ${plural(d.pis, p.pis.length)}`),
          feederCanvas(p.reference as XY[], p.tangentPolygon as XY[], p.pis)));
      }
      break;
    }
    case 'table': {
      body.push(h('p', { class: 'muted' }, plural(d.rows, p.totalRows), p.rows.length < p.totalRows ? ` · ${fmt(d.showingRows, { n: p.rows.length })}` : ''));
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
