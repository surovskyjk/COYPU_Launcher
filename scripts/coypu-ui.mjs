// Copies the files of src/coypu again from a checkout of the COYPU design manual and notes its version.
// Run: node scripts/coypu-ui.mjs <folder with COYPU_UI>
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const from = process.argv[2];
if (!from || !existsSync(join(from, 'tokens', 'coypu.tokens.json'))) {
  console.error('Usage: node scripts/coypu-ui.mjs <folder with COYPU_UI>');
  process.exit(1);
}
const to = fileURLToPath(new URL('../src/coypu', import.meta.url));

/** The place of a file in COYPU_UI */
const source = (file) => (file === 'coypu.css' ? 'dist/coypu.css' : file.replace(/^signs\//, 'icons/signs/'));

const files = readdirSync(to, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name !== 'README.md')
  .map((e) => relative(to, join(e.parentPath, e.name)).split(sep).join('/'));
const missing = files.filter((f) => !existsSync(join(from, source(f))));
if (missing.length) {
  console.error(`Not in COYPU_UI any more: ${missing.join(', ')}`);
  process.exit(1);
}
for (const f of files) copyFileSync(join(from, source(f)), join(to, f));

const { version } = JSON.parse(readFileSync(join(from, 'tokens', 'coypu.tokens.json'), 'utf8'));
const commit = execFileSync('git', ['-C', from, 'rev-parse', '--short=7', 'HEAD'], { encoding: 'utf8' }).trim();
const readme = join(to, 'README.md');
writeFileSync(readme, readFileSync(readme, 'utf8')
  .replace(/^Version \*\*.*$/m, `Version **${version}** of [COYPU_UI](https://github.com/surovskyjk/COYPU_UI), commit \`${commit}\`.`));
console.log(`${files.length} files of COYPU_UI ${version} (${commit})`);
