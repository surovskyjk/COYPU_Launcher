import { describe, expect, it } from 'vitest';
import { FEATURED, LINE_NUMBERS, railRoute, stationNamed } from './network';

const KM = 100; // map units per km (10 m units)

function distanceToRoute(route: [number, number][], x: number, y: number): number {
  let best = Infinity;
  for (let i = 1; i < route.length; i++) {
    const [ax, ay] = route[i - 1], [bx, by] = route[i];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx - x, ay + t * dy - y));
  }
  return best;
}

function length(route: [number, number][]): number {
  let s = 0;
  for (let i = 1; i < route.length; i++) s += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]);
  return s;
}

describe('network map', () => {
  it.each(LINE_NUMBERS.map((n) => [n.no, n] as const))('line number %s lies on its line', (_, n) => {
    const from = stationNamed(n.from), to = stationNamed(n.to), via = stationNamed(n.via);
    expect(from, n.from).toBeDefined();
    expect(to, n.to).toBeDefined();
    expect(via, n.via).toBeDefined();
    const route = railRoute(n.from, n.to);
    expect(route.length).toBeGreaterThan(1);
    // the route passes the station named as via, so the number is drawn on the right line
    expect(distanceToRoute(route, via!.x, via!.y)).toBeLessThan(1.5 * KM);
    // and it is a plausible railway route, not a detour through another part of the network
    expect(length(route)).toBeLessThan(1.75 * Math.hypot(to!.x - from!.x, to!.y - from!.y));
  });

  it('follows the fourth corridor for the tool views', () => {
    const route = railRoute(FEATURED.from, FEATURED.to);
    for (const name of ['Benešov u Prahy', 'Tábor', 'Veselí nad Lužnicí']) {
      const s = stationNamed(name);
      expect(s, name).toBeDefined();
      expect(distanceToRoute(route, s!.x, s!.y)).toBeLessThan(1.5 * KM);
    }
  });
});
