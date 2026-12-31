// Places on the Earth: from the coordinates of a project file to longitude and latitude, and small measures on them.
// Good to a few metres, which is enough to draw a line on the map; nothing is computed further from it.
import type { LonLat } from './data/cz';

export type { LonLat };

const RAD = Math.PI / 180;

// ------------------------------------------------------------------ ellipsoids

interface Ellipsoid { a: number; e2: number }
const ellipsoid = (a: number, invF: number): Ellipsoid => ({ a, e2: (2 - 1 / invF) / invF });
const WGS84 = ellipsoid(6378137, 298.257223563);
const BESSEL = ellipsoid(6377397.155, 299.1528128);

/** S-JTSK to WGS 84 (EPSG:5239 turned to the position vector rotation): metres, arc seconds, parts per million */
const JTSK = { t: [572.213, 85.334, 461.94], r: [4.9732, 1.529, 5.2484], s: 3.5378 };

function toWgs84(lat: number, lon: number): LonLat {
  const { a, e2 } = BESSEL;
  const n = a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2);
  const [x, y, z] = [n * Math.cos(lat) * Math.cos(lon), n * Math.cos(lat) * Math.sin(lon), n * (1 - e2) * Math.sin(lat)];
  const [rx, ry, rz] = JTSK.r.map((v) => (v / 3600) * RAD);
  const m = 1 + JTSK.s * 1e-6;
  const X = JTSK.t[0] + m * (x - rz * y + ry * z);
  const Y = JTSK.t[1] + m * (rz * x + y - rx * z);
  const Z = JTSK.t[2] + m * (-ry * x + rx * y + z);
  const p = Math.hypot(X, Y);
  let phi = Math.atan2(Z, p * (1 - WGS84.e2));
  for (let i = 0; i < 4; i++) phi = Math.atan2(Z + WGS84.e2 * (WGS84.a / Math.sqrt(1 - WGS84.e2 * Math.sin(phi) ** 2)) * Math.sin(phi), p);
  return [Math.atan2(Y, X) / RAD, phi / RAD];
}

// ------------------------------------------------------------------ S-JTSK / Krovak East North (EPSG:5514)

const krovak = (() => {
  const e = Math.sqrt(BESSEL.e2);
  const phiC = 49.5 * RAD;
  const alphaC = (30 + 17 / 60 + 17.30311 / 3600) * RAD;
  const phiP = 78.5 * RAD;
  const A = (BESSEL.a * Math.sqrt(1 - BESSEL.e2)) / (1 - BESSEL.e2 * Math.sin(phiC) ** 2);
  const B = Math.sqrt(1 + (BESSEL.e2 * Math.cos(phiC) ** 4) / (1 - BESSEL.e2));
  const g0 = Math.asin(Math.sin(phiC) / B);
  const t0 = (Math.tan(Math.PI / 4 + g0 / 2) * ((1 + e * Math.sin(phiC)) / (1 - e * Math.sin(phiC))) ** ((e * B) / 2)) / Math.tan(Math.PI / 4 + phiC / 2) ** B;
  const n = Math.sin(phiP);
  const r0 = (0.9999 * A) / Math.tan(phiP);
  return (east: number, north: number): LonLat => {
    // Files write the two numbers with or without the minus and in both orders. In the area of the system, the distance
    // to the south is always the bigger one.
    const [y, x] = [Math.abs(east), Math.abs(north)].sort((p, q) => p - q);
    const r = Math.hypot(x, y);
    const d = Math.atan2(y, x) / n;
    const s = 2 * (Math.atan((r0 / r) ** (1 / n) * Math.tan(phiP / 2 + Math.PI / 4)) - Math.PI / 4);
    const u = Math.asin(Math.cos(alphaC) * Math.sin(s) - Math.sin(alphaC) * Math.cos(s) * Math.cos(d));
    const v = Math.asin((Math.cos(s) * Math.sin(d)) / Math.cos(u));
    let phi = u;
    for (let i = 0; i < 6; i++) {
      phi = 2 * (Math.atan(t0 ** (-1 / B) * Math.tan(u / 2 + Math.PI / 4) ** (1 / B) * ((1 + e * Math.sin(phi)) / (1 - e * Math.sin(phi))) ** (e / 2)) - Math.PI / 4);
    }
    return toWgs84(phi, (24 + 50 / 60) * RAD - v / B);
  };
})();

// ------------------------------------------------------------------ UTM (ETRS89 and WGS 84 are the same here)

function utm(zone: number, east: number, north: number): LonLat {
  const { a, e2 } = WGS84;
  const f = 1 - Math.sqrt(1 - e2);
  const n = f / (2 - f);
  const A = (a / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64);
  const beta = [n / 2 - (2 / 3) * n ** 2 + (37 / 96) * n ** 3, n ** 2 / 48 + n ** 3 / 15, (17 / 480) * n ** 3];
  const delta = [2 * n - (2 / 3) * n ** 2 - 2 * n ** 3, (7 / 3) * n ** 2 - (8 / 5) * n ** 3, (56 / 15) * n ** 3];
  const xi = north / (0.9996 * A);
  const eta = (east - 500000) / (0.9996 * A);
  let [x, y] = [xi, eta];
  beta.forEach((b, i) => {
    const j = 2 * (i + 1);
    x -= b * Math.sin(j * xi) * Math.cosh(j * eta);
    y -= b * Math.cos(j * xi) * Math.sinh(j * eta);
  });
  const chi = Math.asin(Math.sin(x) / Math.cosh(y));
  const lat = delta.reduce((s, d, i) => s + d * Math.sin(2 * (i + 1) * chi), chi);
  return [zone * 6 - 183 + Math.atan2(Math.sinh(y), Math.cos(x)) / RAD, lat / RAD];
}

// ------------------------------------------------------------------ which system a file uses

export type Converter = (east: number, north: number) => LonLat;

/**
 * The way from the coordinates of a file to longitude and latitude, by what the file says about its system:
 * `EPSG:5514`, `5514`, "S-JTSK / Krovak East North" or "ETRS89 / UTM zone 33N". Null for a system the Launcher does not know.
 */
export function converter(system: string | null): Converter | null {
  const s = system ?? '';
  const code = Number(/(?:^|EPSG:+)\s*(\d{4,5})\b/i.exec(s)?.[1] ?? 0);
  if (code === 5514 || (!code && /krovak|křovák|jtsk/i.test(s))) return krovak;
  const zone = (code >= 25828 && code <= 25838) || (code >= 32601 && code <= 32660) ? code % 100 : Number(/UTM\D*(\d{1,2})\s*N\b/i.exec(s)?.[1] ?? 0);
  if (zone >= 1 && zone <= 60) return (e, n) => utm(zone, e, n);
  if (code === 4326 || code === 4258) return (e, n) => [e, n];
  return null;
}

/** A place that can be on the map: numbers like these cannot come from a wrong system. */
export const onEarth = ([lon, lat]: LonLat) => Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) <= 85;

// ------------------------------------------------------------------ measures

const KM = 111.2;

/** Kilometres between two places that are close to each other. */
export function distance(a: LonLat, b: LonLat): number {
  return Math.hypot((a[0] - b[0]) * Math.cos(((a[1] + b[1]) / 2) * RAD), a[1] - b[1]) * KM;
}

export function lineLength(line: LonLat[]): number {
  return line.reduce((s, p, i) => (i ? s + distance(line[i - 1], p) : 0), 0);
}

/** The nearest place of a line: how far it is and how far along the line, both in kilometres. */
export function nearest(line: LonLat[], p: LonLat): { distance: number; along: number } {
  const kx = Math.cos(p[1] * RAD) * KM;
  let best = { distance: Infinity, along: 0 };
  let along = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = [(line[i - 1][0] - p[0]) * kx, (line[i - 1][1] - p[1]) * KM];
    const [dx, dy] = [(line[i][0] - p[0]) * kx - ax, (line[i][1] - p[1]) * KM - ay];
    const len = Math.hypot(dx, dy);
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len ** 2)) : 0;
    const d = Math.hypot(ax + t * dx, ay + t * dy);
    if (d < best.distance) best = { distance: d, along: along + t * len };
    along += len;
  }
  return best;
}
