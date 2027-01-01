import { describe, expect, it, vi } from 'vitest';
import type { AlignmentPreview, Container, FileInfo, Preview, ProjectView, Version } from './api';
import type { LonLat } from './geo';
import { stations, stops } from './railway';

vi.stubGlobal('navigator', { language: 'cs' });
const { axesOf, axisFiles } = await import('./own-lines');
const { stripOf } = await import('./strip');
const { step } = await import('./workflow');

const info = {} as FileInfo;
const alignment = (plan: [number, number, number][], extra: Partial<AlignmentPreview> = {}): AlignmentPreview => ({
  name: '', length: null, staStart: null, counts: { lines: 0, spirals: 0, curves: 0 }, minRadius: null, plan, curvature: [], profile: [], profileName: null, ...extra,
});
const landXml = (coordinateSystem: string | null, ...alignments: AlignmentPreview[]): Preview => ({ kind: 'landXml', info, application: null, coordinateSystem, linearUnit: 'meter', alignments });

const version = (id: string, time: string, extra: Partial<Version> = {}): Version => ({
  id, stage: 'wip', state: 'wip', revision: 'P01.01', suitability: 'S0', sha256: id, bytes: 1, path: '', note: '', time, by: '', person: null, accepted: [], setAside: false, sources: [], ...extra,
});
const container = (id: string, typeKey: string, versions: Version[], extra: Partial<Container> = {}): Container => ({
  id, name: id, fields: {}, typeKey, originalName: '', title: '', description: '', author: '', heads: [], conflict: [], versions, history: [], freshness: 'current', locked: false, ...extra,
});
const project = (...containers: Container[]): ProjectView => ({
  path: '/p', id: 'p', name: '', code: 'T', description: '', pattern: '', heads: [], conflict: false, issues: [], containers, transmittals: [], fields: [],
});

describe('the lines of the projects', () => {
  it('puts an alignment on the map, and says why there is none', () => {
    // Prague, main station, in S-JTSK
    const { axes, problem } = axesOf(landXml('EPSG:5514', alignment([[-742000, -1043500, 0], [-741000, -1043500, 0]], { staStart: 1200, curvature: [[0, 0], [1000, 0]] })));
    expect(problem).toBeNull();
    expect(axes).toHaveLength(1);
    expect(axes[0].start).toBe(1200);
    expect(axes[0].course[0][0]).toBeCloseTo(14.44, 1);
    expect(axes[0].course[0][1]).toBeCloseTo(50.08, 1);

    expect(axesOf(landXml(null, alignment([[0, 0, 0], [5, 5, 0]]))).problem).toBe('system');
    expect(axesOf(landXml('EPSG:5514', alignment([]))).problem).toBe('none');
    expect(axesOf({ kind: 'text', info, text: '', truncated: false }).problem).toBe('none');
  });

  it('reads the line of a COYPU project, where the latitude stands first', () => {
    const p: Preview = { kind: 'coypuProject', info, application: null, formatVersion: null, savedAt: null, metadata: [], hasKartoDataset: false, line: { number: null, name: null, category: null, lengthKm: null, latLon: [[50.24, 14.31], [50.26, 14.52]], stops: [] } };
    expect(axesOf(p).axes[0].course).toEqual([[14.31, 50.24], [14.52, 50.26]]);
  });

  it('takes the newest version of the best file, never one that was set aside', () => {
    const p = project(
      container('speed', 'coypu', [version('s1', '2026-03-01')]),
      container('old', 'landxml', [version('a1', '2026-01-01')]),
      container('new', 'landxml', [version('b1', '2026-01-02'), version('b2', '2026-02-01'), version('b3', '2026-02-02', { setAside: true })]),
    );
    expect(axisFiles(p).map((v) => v.id)).toEqual(['b2', 'a1']);
    expect(axisFiles(project(p.containers[0])).map((v) => v.id)).toEqual(['s1']);
    expect(axisFiles(project())).toEqual([]);
  });
});

describe('the alignment strip', () => {
  const at = (name: string): LonLat => { const [, x, y] = [...stations, ...stops].find(([n]) => n === name)!; return [x, y]; };
  it('draws right curves above the line, left curves below it, and names the ends', () => {
    const s = stripOf({ course: [at('Neratovice'), at('Kralupy nad Vltavou')], start: 0, curvature: [[0, 0], [100, 0], [100, 1 / 300], [200, 1 / 300], [200, 0], [300, -1 / 600], [400, 0]] });
    const heights = [...s.curve.matchAll(/L[\d.]+ ([\d.]+)/g)].map((m) => Number(m[1]));
    expect(Math.min(...heights)).toBe(4);
    expect(Math.max(...heights)).toBe(32.5);
    expect(s.length).toBe(400);
    expect(s.ends).toEqual(['Neratovice', 'Kralupy nad Vltavou']);
  });
  it('draws no curves when the file has none, and says places where no station is near', () => {
    const s = stripOf({ course: [[10, 50], [10.01, 50]], start: 1500, curvature: [] });
    expect(s.curve).toBe('');
    expect(s.rings).toEqual([]);
    expect(s.ends[0]).toMatch(/1\.500/);
  });
});

describe('the way of a project', () => {
  const newer = { container: 'a', version: 'a1', name: 'a', revision: 'P01', status: 'newer' as const, newer: 'P02' };
  const p = project(
    container('a', 'landxml', [version('a1', '2026-01-01'), version('a2', '2026-01-05')]),
    container('s', 'coypu', [version('s1', '2026-01-02', { sources: [newer] })], { freshness: 'newer' }),
    container('s2', 'coypu', [version('s2', '2026-01-09')]),
  );
  it('shows the file that needs attention before a newer one that does not', () => {
    expect(step(p, 'axis')).toMatchObject({ state: 'done', version: { id: 'a2' }, newer: null });
    expect(step(p, 'speed')).toMatchObject({ state: 'outdated', container: { id: 's' }, newer: { newer: 'P02', typeKey: 'landxml' } });
  });
  it('waits where there is no file, also for a tool that has no release', () => {
    for (const id of ['model', 'parcels', 'structure'] as const) expect(step(p, id)).toMatchObject({ state: 'waiting', container: null });
  });
});
