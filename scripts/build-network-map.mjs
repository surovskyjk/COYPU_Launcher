// Builds src/data/network.json, the railway network on the home screen, from ČÚZK's Data200 topographic
// database (the DATA250 map service): every railway line with its category, electrification, number of tracks
// and gauge, the stations, the state border, the regions and the main rivers.
//
// Licence of the data: ČÚZK open data, CC BY 4.0. Attribution "ČÚZK, <year>", a link to the terms and a
// description of the changes travel with the file (see `source` below) and are shown with the map.
//
//   node scripts/build-network-map.mjs          (behind a proxy on Node 22: NODE_USE_ENV_PROXY=1)
//
// Coordinates are S-JTSK / Krovak East North (EPSG:5514), the national grid, in units of 10 m, delta encoded.
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVICE = 'https://ags.cuzk.cz/arcgis/rest/services/DATA250/MapServer';
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/network.json');
const UNIT = 10; // metres per stored unit
const PAGE = 2000;

async function query(layer, where, outFields, geometry = true) {
  const features = [];
  for (let offset = 0; ; offset += PAGE) {
    const params = new URLSearchParams({
      where, outFields, returnGeometry: String(geometry), outSR: '5514', orderByFields: 'OBJECTID',
      resultOffset: String(offset), resultRecordCount: String(PAGE), f: 'json',
    });
    const response = await fetch(`${SERVICE}/${layer}/query?${params}`, { headers: { 'User-Agent': 'COYPU-Launcher-map-build' } });
    if (!response.ok) throw new Error(`layer ${layer}: HTTP ${response.status}`);
    const page = await response.json();
    if (page.error) throw new Error(`layer ${layer}: ${JSON.stringify(page.error)}`);
    features.push(...page.features);
    if (!page.exceededTransferLimit && page.features.length < PAGE) return features;
  }
}

const key = ([x, y]) => `${Math.round(x)},${Math.round(y)}`;

/** Joins polylines that meet end to end where exactly two of them meet, so each chain is one path. */
function mergeChains(parts) {
  const ends = new Map();
  const add = (k, i) => ends.set(k, [...(ends.get(k) ?? []), i]);
  parts.forEach((p, i) => { add(key(p[0]), i); add(key(p[p.length - 1]), i); });
  const used = new Set();
  const chains = [];
  const extend = (chain, atEnd) => {
    for (;;) {
      const tip = atEnd ? chain[chain.length - 1] : chain[0];
      const others = (ends.get(key(tip)) ?? []).filter((i) => !used.has(i));
      if (others.length !== 1 || (ends.get(key(tip)) ?? []).length !== 2) return;
      const next = others[0];
      used.add(next);
      let seg = parts[next];
      if (atEnd) {
        if (key(seg[0]) !== key(tip)) seg = [...seg].reverse();
        chain.push(...seg.slice(1));
      } else {
        if (key(seg[seg.length - 1]) !== key(tip)) seg = [...seg].reverse();
        chain.unshift(...seg.slice(0, -1));
      }
    }
  };
  parts.forEach((p, i) => {
    if (used.has(i)) return;
    used.add(i);
    const chain = [...p];
    extend(chain, true);
    extend(chain, false);
    chains.push(chain);
  });
  return chains;
}

/** Douglas–Peucker simplification with a tolerance in metres. */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a], [bx, by] = points[b];
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
    let worst = -1, worstD = tolerance;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i];
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
      const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      if (d > worstD) { worstD = d; worst = i; }
    }
    if (worst > 0) { keep[worst] = 1; stack.push([a, worst], [worst, b]); }
  }
  return points.filter((_, i) => keep[i]);
}

/** Delta encodes a path in stored units, relative to the origin of the map. */
function encode(points, origin) {
  const out = [];
  let px = 0, py = 0;
  for (const [x, y] of points) {
    const qx = Math.round((x - origin[0]) / UNIT), qy = Math.round((y - origin[1]) / UNIT);
    if (out.length && qx === px && qy === py) continue;
    out.push(qx - px, qy - py);
    px = qx; py = qy;
  }
  return out.length >= 4 ? out : null;
}

const paths = (features) => features.flatMap((f) => f.geometry?.paths ?? []).filter((p) => p.length >= 2);
const count = (parts) => parts.reduce((n, p) => n + p.length / 2, 0);

console.error('railway lines…');
const railway = await query(70, '1=1', 'RRC,RRA,FCO,RGC,TUC');
const disused = await query(75, '1=1', 'RRC');
console.error('stations, border, regions, rivers…');
const stations = await query(57, '1=1', 'NAMN1,KODSTANICE');
const border = await query(0, '1=1', 'ICC');
const regions = await query(1, '1=1', 'ICC');
const rivers = await query(97, '1=1', 'NAMN1');

// Line classes: m = main line, b = branch line; e = electrified; d = two or more tracks; n = narrow gauge
const classOf = (a) => `${a.RRC === 16 ? 'm' : 'b'}${a.RRA === 3 ? 'e' : ''}${a.FCO === 2 || a.FCO === 11 ? 'd' : ''}${a.RGC === 2 ? 'n' : ''}`;
const byClass = new Map();
for (const f of railway) {
  const c = classOf(f.attributes);
  byClass.set(c, [...(byClass.get(c) ?? []), ...paths([f])]);
}
byClass.set('x', paths(disused));

const borderChains = mergeChains(paths(border));
const all = [...borderChains.flat()];
const minX = Math.min(...all.map((p) => p[0])), maxX = Math.max(...all.map((p) => p[0]));
const minY = Math.min(...all.map((p) => p[1])), maxY = Math.max(...all.map((p) => p[1]));
const origin = [Math.floor(minX / 1000) * 1000, Math.floor(minY / 1000) * 1000];
const pack = (chains, tolerance) => chains.map((c) => encode(simplify(c, tolerance), origin)).filter(Boolean);

const lines = {};
for (const [c, parts] of [...byClass].sort()) lines[c] = pack(mergeChains(parts), 45);

// Lengths in km from the full-resolution geometry, before simplification
const lengthOf = (parts) => parts.reduce((s, p) => s + p.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), 0) / 1000;
const km = (test) => Math.round([...byClass].filter(([c]) => c !== 'x' && test(c)).reduce((s, [, parts]) => s + lengthOf(parts), 0));
const stats = {
  km: km(() => true), mainKm: km((c) => c.startsWith('m')), branchKm: km((c) => c.startsWith('b')),
  electrifiedKm: km((c) => c.includes('e')), multiTrackKm: km((c) => c.includes('d')), narrowKm: km((c) => c.includes('n')),
  stations: stations.length,
};

const network = {
  source: {
    data: 'ČÚZK, 2026',
    dataset: 'Data200 (ČÚZK map service DATA250)',
    licence: 'CC BY 4.0',
    terms: 'https://cuzk.gov.cz/Predpisy/Podminky-poskytovani-prostor-dat-a-sitovych-sluzeb/Podminky-poskytovani-prostorovych-dat-CUZK.aspx',
    retrieved: new Date().toISOString().slice(0, 10),
    changes: 'Railway lines, stations, the state border, region borders and rivers 20–50 m wide only; segments joined and simplified (Douglas–Peucker, 45 m for lines, 100 m for the state border, 250 m for regions, 180 m for rivers); coordinates rounded to 10 m.',
  },
  crs: 'EPSG:5514',
  unit: UNIT,
  origin,
  size: [Math.ceil((maxX - origin[0]) / UNIT), Math.ceil((maxY - origin[1]) / UNIT)],
  stats,
  border: pack(borderChains, 100),
  regions: pack(mergeChains(paths(regions)), 250),
  rivers: pack(mergeChains(paths(rivers)), 180),
  lines,
  stations: stations
    .map((f) => [f.attributes.NAMN1, f.attributes.KODSTANICE, Math.round((f.geometry.x - origin[0]) / UNIT), Math.round((f.geometry.y - origin[1]) / UNIT)])
    .sort((a, b) => String(a[1]).localeCompare(String(b[1]))),
};

writeFileSync(OUT, JSON.stringify(network));
const summary = Object.fromEntries(Object.entries(lines).map(([c, p]) => [c, `${p.length} paths, ${count(p)} points`]));
console.error(JSON.stringify({ stats, border: count(network.border), regions: count(network.regions), rivers: count(network.rivers), stations: network.stations.length, lines: summary }, null, 1));
