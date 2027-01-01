import { describe, expect, it } from 'vitest';
import { lineLength } from './geo';
import { lineName, linePieces, lines, linesAlong, linesAt, pieces, search, stationNear, stations, stationsAlong, stops } from './railway';

const at = (name: string): [number, number] => {
  const [, x, y] = [...stations, ...stops].find(([n]) => n === name)!;
  return [x, y];
};
const number = (n: string) => lines.findIndex((l) => l[0] === n);

describe('the railway map', () => {
  it('is whole and lies in Czechia', () => {
    expect(lines.length).toBeGreaterThan(200);
    expect(stations.length + stops.length).toBeGreaterThan(2500);
    const km = pieces.reduce((s, [, c]) => s + lineLength(c), 0);
    expect(km).toBeGreaterThan(8000);
    expect(km).toBeLessThan(10000);
    for (const [used, course] of pieces) {
      for (const l of used) expect(lines[l]).toBeDefined();
      expect(course.length).toBeGreaterThan(1);
      for (const [x, y] of course) expect(x > 12 && x < 19 && y > 48.4 && y < 51.2).toBe(true);
    }
    lines.forEach((_, i) => expect(linePieces(i).length, lineName(i)).toBeGreaterThan(0));
  });

  it('knows the lines through a station', () => {
    const names = linesAt(at('Neratovice')).map(lineName);
    expect(names.some((n) => n.startsWith('070'))).toBe(true);
    expect(names.some((n) => n.startsWith('092'))).toBe(true);
    expect(linesAt([10, 50])).toEqual([]);
  });

  it('finds the line a course follows, and its stations in order', () => {
    const course = linePieces(number('092')).sort((a, b) => lineLength(b) - lineLength(a))[0];
    expect(linesAlong(course).map((l) => lines[l][0])).toContain('092');
    const km = stationsAlong(course, 0.6).map((s) => s.km);
    expect(km.length).toBeGreaterThan(2);
    expect(km).toEqual([...km].sort((a, b) => a - b));
    expect(stationNear(at('Úžice'), 1)).toBe('Úžice');
    expect(stationNear([10, 50], 1)).toBeNull();
  });

  it('searches by number, by name and without diacritics', () => {
    expect(lines[search('092').lines[0]][0]).toBe('092');
    expect(search('ceska trebova').places[0].place[0]).toBe('Česká Třebová');
    expect(search('kolin').lines.length).toBeGreaterThan(1);
    expect(search('Kolín - Česká').lines.map((l) => lines[l][0])).toContain('010');
    expect(search('  ')).toEqual({ lines: [], places: [] });
    expect(search('xyzzy')).toEqual({ lines: [], places: [] });
  });
});
