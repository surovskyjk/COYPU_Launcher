import { describe, expect, it } from 'vitest';
import { converter, distance, lineLength, nearest, type LonLat } from './geo';

/** The same four places in each system, computed with PROJ 9 */
const places: LonLat[] = [[14.311, 50.241], [12.1, 50.25], [18.85, 49.52], [16.61, 49.19]];
const known: Record<string, [number, number][]> = {
  'EPSG:5514': [[-748271.985, -1025017.966], [-903966.981, -999988.743], [-432657.644, -1139890.837], [-598077.827, -1161333.599]],
  'EPSG:25833': [[450868.877, 5565653.842], [293261.238, 5570451.592], [778622.711, 5492389.613], [617308.654, 5449825.154]],
  'EPSG:32632': [[878618.949, 5578934.226], [720994.157, 5571025.991], [1212359.719, 5532053.133], [1054254.113, 5476513.214]],
};

describe('coordinates', () => {
  it.each(Object.entries(known))('%s agrees with PROJ', (system, points) => {
    const to = converter(system)!;
    points.forEach((p, i) => expect(distance(to(...p), places[i]) * 1000).toBeLessThan(system === 'EPSG:5514' ? 12 : 1));
  });

  it('reads S-JTSK without the minus and in the other order', () => {
    const to = converter('EPSG:5514')!;
    const [e, n] = known['EPSG:5514'][0];
    for (const [a, b] of [[-e, -n], [n, e], [-n, -e]]) expect(to(a, b)).toEqual(to(e, n));
  });

  it('knows a system by its number or its name', () => {
    const jtsk = converter('EPSG:5514');
    for (const s of ['5514', 'S-JTSK / Krovak East North', 'EPSG:5514']) expect(converter(s)).toBe(jtsk);
    expect(converter('ETRS89 / UTM zone 33N')!(...known['EPSG:25833'][0])[0]).toBeCloseTo(14.311, 4);
    expect(converter('EPSG:4326')!(14, 50)).toEqual([14, 50]);
    for (const s of [null, '', 'local', 'EPSG:2180', 'EPSG:31468']) expect(converter(s)).toBeNull();
  });

  it('measures along a line', () => {
    const line: LonLat[] = [[14, 50], [14.1, 50], [14.1, 50.1]];
    expect(lineLength(line)).toBeCloseTo(7.148 + 11.12, 2);
    const n = nearest(line, [14.11, 50.05]);
    expect(n.distance).toBeCloseTo(0.714, 2);
    expect(n.along).toBeCloseTo(7.14 + 5.56, 1);
  });
});
