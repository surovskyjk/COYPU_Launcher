// The look comes from the COYPU design manual (src/coypu): no colour and no font size is written anywhere else.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tools } from '../src-tauri/catalog.json';

const css = readFileSync('src/styles/main.css', 'utf8');
const manual = readFileSync('src/coypu/coypu.css', 'utf8');
const code = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
  .map((f) => ({ f, text: readFileSync(`src/${f}`, 'utf8') }));

describe('the look', () => {
  it('has no colour of its own', () => {
    const colour = /#[0-9a-f]{3,8}\b(?=['";, )])|\b(?:rgba?|hsla?)\(/gi;
    // the shadow of a window and what lies under it, at the top of main.css
    const rules = css.replace(/^ {2}--(?:shadow|backdrop): .*$/gm, '');
    expect(rules.match(colour)).toBeNull();
    for (const { f, text } of code) expect(text.match(colour), f).toBeNull();
  });

  it('takes every font size from the manual', () => {
    expect(css.match(/font(?:-size)?:[^;]*\d(?:px|rem|em|pt)/g)).toBeNull();
  });

  it('uses only values that exist', () => {
    const known = new Set([...`${manual}${css}`.matchAll(/(--[a-z0-9-]+):/g)].map((m) => m[1]));
    const used = [
      ...[...css.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]),
      ...code.flatMap(({ text }) => [...text.matchAll(/\bcolor\('([a-z0-9-]+)'\)/g)].map((m) => `--${m[1]}`)),
    ];
    expect(used.filter((x) => !known.has(x))).toEqual([]);
  });

  it('has a badge for every tool', () => {
    const icons = readFileSync('src/icons.ts', 'utf8');
    for (const t of tools) expect(icons, t.id).toMatch(new RegExp(`^  ${t.id}: \\{ 16: `, 'm'));
  });
});
