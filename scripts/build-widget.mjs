// Generates scriptable/FieldmarksScanner.js from the shared TypeScript core.
// Usage: node scripts/build-widget.mjs   (FM_GAME_URL overrides the production URL)
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const GAME_URL = process.env.FM_GAME_URL ?? 'https://outerheavenx.github.io/fieldmarks/';

const res = await build({
  entryPoints: [join(root, 'src/shared/widget-entry.ts')],
  bundle: true, write: false, format: 'iife', globalName: 'FMCore', target: 'es2017', platform: 'neutral', minify: false, legalComments: 'none',
});
const core = res.outputFiles[0].text.trim();
if (/\brequire\(|\bimport\s|process\.|Buffer\b/.test(core)) throw new Error('Core bundle must not reference Node APIs');
const tpl = readFileSync(join(root, 'scriptable/template.js'), 'utf8');
const out = tpl.replace('__GAME_URL__', GAME_URL).replace('__CORE__', core);
writeFileSync(join(root, 'scriptable/FieldmarksScanner.js'), out);
console.log(`scriptable/FieldmarksScanner.js written (${out.length} bytes) → ${GAME_URL}`);
