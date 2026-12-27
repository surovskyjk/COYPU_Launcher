import { describe, expect, it } from 'vitest';
import type { Container, ProjectView, Stage, Version } from './api';
import { visible } from './dom';
import { exampleName, nextNumber, nextRevision, previewName, sendable, sourceCandidates, usedIn } from './projects';

const version = (id: string, stage: Stage, revision: string, extra: Partial<Version> = {}): Version => ({
  id, stage, state: stage, revision, suitability: 'S0', sha256: id, bytes: 1, path: '', note: '', time: '', by: '', person: null, accepted: [], setAside: false, sources: [], ...extra,
});
const container = (id: string, fields: Record<string, string>, versions: Version[]): Container => ({
  id, name: id, fields, typeKey: 'csv', originalName: '', title: '', description: '', author: '', heads: [], conflict: [], versions, history: [], freshness: 'current', locked: false,
});
const project = (containers: Container[]): ProjectView => ({
  path: '/p', id: 'p', name: '', code: 'T', description: '', pattern: '{project}-{type}-{number:4}', heads: [], conflict: false, issues: [], containers, transmittals: [],
  fields: [{ name: 'project', width: null }, { name: 'type', width: null }, { name: 'number', width: 4 }],
});

describe('names', () => {
  it('shows characters that would turn a name around', () => {
    expect(visible('b\u202Exslx.html')).toBe('b\uFFFDxslx.html');
    expect(visible('b\u202Exslx.html', '')).toBe('bxslx.html');
    expect(visible('Trať Köln – 1:500 “A”')).toBe('Trať Köln – 1:500 “A”');
  });

  it('shows the name while it is being typed', () => {
    expect(previewName('{project}-{type}-{number:4}', { project: 'T092', number: '7' })).toBe('T092-…-0007');
    expect(exampleName('{project}_{type:3}.{number:3}', '')).toBe('ABC_M3X.001');
  });
  it('counts numbers per type, whatever the case', () => {
    const p = project([container('a', { type: 'AL', number: '0004' }, []), container('b', { type: 'M3', number: '0009' }, [])]);
    expect(nextNumber(p, { type: 'al' })).toBe('0005');
    expect(nextNumber(p, { type: 'X' })).toBe('0001');
  });
});

describe('revisions and sources', () => {
  const a = container('a', {}, [version('1', 'wip', 'P01.01'), version('2', 'wip', 'P01.02'), version('3', 'shared', 'P01'), version('4', 'wip', 'P02.01', { setAside: true })]);
  it('follows the same rule as the Rust side', () => {
    expect(nextRevision(a, 'wip')).toBe('P02.02');
    expect(nextRevision(a, 'shared')).toBe('P02');
    expect(nextRevision(a, 'published')).toBe('C01');
  });
  it('offers the newest version of each state and keeps older ones that are chosen', () => {
    const p = project([a, container('b', {}, [version('9', 'wip', 'P01.01', { sources: [{ container: 'a', version: '3', name: 'a', revision: 'P01', status: 'current', newer: null }] })])]);
    expect(sourceCandidates(p, 'b', new Set()).map((c) => c.version.id)).toEqual(['3', '2']);
    expect(sourceCandidates(p, 'b', new Set(['1'])).map((c) => [c.version.id, c.older])).toEqual([['3', false], ['2', false], ['1', true]]);
    expect(usedIn(p, 'a').map((c) => c.id)).toEqual(['b']);
  });
  it('hands over the newest shared and published revisions, and nothing that is unclear', () => {
    const b = container('b', {}, [version('5', 'shared', 'P01'), version('6', 'shared', 'P02'), version('7', 'published', 'C01'), version('8', 'shared', 'P03', { setAside: true })]);
    const conflict = { ...container('c', {}, [version('10', 'shared', 'P01')]), conflict: [{ id: 'x', time: '', author: '', kind: 'move' as const, revision: 'P01', to: 'shared' as const, person: '', accepted: [], note: '' }] };
    const doubled = container('d', {}, [version('11', 'shared', 'P01')]);
    const p = { ...project([a, b, conflict, doubled]), issues: [{ code: 'duplicateName' as const, container: 'd', detail: '' }] };
    expect(sendable(p).map((s) => s.version.id)).toEqual(['3', '7', '6']);
  });
});
