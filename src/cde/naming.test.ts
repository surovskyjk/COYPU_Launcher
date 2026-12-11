import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Preset } from './api';
import { allowedTargets, checkFields, compose, isOverdue, matchesPattern, suggestFields, suggestRevision, textOf } from './naming';

const preset = (id: string): Preset => JSON.parse(readFileSync(new URL(`../../src-tauri/presets/${id}.json`, import.meta.url), 'utf8'));

describe('container naming (mirror of naming.rs)', () => {
  it('matches patterns like the Rust side', () => {
    expect(matchesPattern('######', '000123')).toBe(true);
    expect(matchesPattern('######', '00012')).toBe(false);
    expect(matchesPattern('P##.##', 'P01.02')).toBe(true);
    expect(matchesPattern('C##', 'c01')).toBe(false);
    expect(matchesPattern('A*', 'B7')).toBe(true);
  });

  it('composes and checks an ISO 19650 container ID', () => {
    const p = preset('iso19650');
    const v = { project: 'TR092', originator: 'ABC', volume: 'ZZ', level: 'ZZ', type: 'DR', role: 'C', number: '000001' };
    expect(compose(p.naming, v)).toBe('TR092-ABC-ZZ-ZZ-DR-C-000001');
    expect(checkFields(p.naming, v)).toEqual([]);
    expect(checkFields(p.naming, { ...v, type: 'XX' })).toEqual([{ key: 'type', code: 'not_in_list' }]);
    expect(checkFields(p.naming, { ...v, originator: 'A-B' })).toEqual([{ key: 'originator', code: 'delimiter' }]);
    expect(checkFields(p.naming, { ...v, originator: 'A/B' })).toEqual([{ key: 'originator', code: 'chars' }]);
    expect(checkFields(p.naming, { ...v, number: '12' })).toEqual([{ key: 'number', code: 'pattern' }]);
    expect(checkFields(p.naming, { ...v, originator: '' })).toEqual([{ key: 'originator', code: 'required' }]);
  });

  it('every template value of the built-in presets passes its own rules', () => {
    for (const id of ['iso19650', 'cz-rail', 'simple']) {
      const p = preset(id);
      for (const tpl of p.deliverables ?? []) {
        for (const [k, v] of Object.entries(tpl.fields ?? {})) {
          const problems = checkFields({ ...p.naming, fields: p.naming.fields.filter((f) => f.key === k) }, { [k]: v });
          expect(problems, `${id}: ${k}=${v}`).toEqual([]);
        }
      }
    }
  });

  it('suggests the next revision', () => {
    const p = preset('iso19650');
    expect(suggestRevision(p, [], 'shared')).toBe('P01');
    expect(suggestRevision(p, [], 'wip')).toBe('P01.01');
    const h = [{ to: 'shared' as const, revision: 'P01' }];
    expect(suggestRevision(p, h, 'shared')).toBe('P02');
    expect(suggestRevision(p, h, 'published')).toBe('C01');
    expect(suggestRevision(p, h, 'wip')).toBe('P02.01');
    expect(suggestRevision(p, [...h, { to: 'wip', revision: 'P02.01' }], 'wip')).toBe('P02.02');
  });

  it('follows the ISO 19650 state moves', () => {
    expect(allowedTargets('wip')).not.toContain('published');
    expect(allowedTargets('shared')).toContain('published');
    expect(allowedTargets('archived')).toEqual(['wip']);
  });

  it('reads localized text and overdue dates', () => {
    expect(textOf({ en: 'Drawing', cs: 'Výkres' }, 'cs')).toBe('Výkres');
    expect(textOf({ en: 'Drawing' }, 'de')).toBe('Drawing');
    const day = new Date('2027-01-10T10:00:00Z');
    expect(isOverdue('2027-01-09', false, day)).toBe(true);
    expect(isOverdue('2027-01-09', true, day)).toBe(false);
    expect(isOverdue('', false, day)).toBe(false);
  });

  it('suggests the fields of a new deliverable', () => {
    const p = preset('cz-rail');
    const existing = [
      { project: 'TR092', originator: 'PRJ', number: '0007' },
      { project: 'TR092', originator: 'PRJ', number: '0012' },
      { project: 'TR092', originator: 'ABC', number: 'x' },
    ];
    const s = suggestFields(p, 'TR092', existing);
    expect(s.project).toBe('TR092');
    expect(s.originator).toBe('PRJ');
    expect(s.object).toBe('XX');
    expect(s.number).toBe('0013');
    expect(suggestFields(p, 'TR092', []).number).toBe('0001');
    expect(suggestFields(p, 'TR092', [{ number: '9999' }]).number).toBeUndefined();
  });
});
