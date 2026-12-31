import { describe, expect, it } from 'vitest';
import { isFormula, pieces } from './formula';

describe('formulas in the articles', () => {
  it('tells formulas from names in files', () => {
    for (const s of ['D', 'R_v', 's₁', '1/R', 'L / (2R)', 'α − L/R', 'E = −Y', 'P / v', 'F_t(v)', 'v² / R_v', 'κ(s) = s / A²', '√(1000 · (120 + 50) / 11,8) ≈ 120 km/h', 'D = 120 mm']) expect(isFormula(s), s).toBe(true);
    for (const s of ['railway=halt', 'CoordGeom', 'PVI', 'spiType="clothoid"', 'contact_line', 'light_rail', 'Line', 'length']) expect(isFormula(s), s).toBe(false);
  });

  it('keeps the whole text and marks only the symbols', () => {
    const s = 'm_ef · dv/dt = F_t(v) − 9,81 m/s² · sin φ + 120 km/h';
    const p = pieces(s);
    expect(p.map(([k, x]) => (k === 'index' ? `_${x}` : x)).join('')).toBe(s);
    expect(p.filter(([k]) => k === 'symbol').map(([, x]) => x)).toEqual(['m', 'dv', 'dt', 'F', 'v', 'φ']);
    expect(p.filter(([k]) => k === 'index').map(([, x]) => x)).toEqual(['ef', 't']);
  });
});
