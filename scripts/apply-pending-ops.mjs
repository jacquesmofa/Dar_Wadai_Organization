/**
 * Website robot, step 1: list changes made in the visual editor in English (an item added, moved or removed)
 * are mirrored into every other language file and into the translation memory, so each translation stays on
 * the right item. The editor notes them in editor/pending-ops.json; this empties it.
 * Run: node --experimental-strip-types scripts/apply-pending-ops.mjs
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { applyOp, mirrorForLanguage, remapMemory, formatLike } from '../src/editor/ops.ts';

const PENDING = 'editor/pending-ops.json';
if (!existsSync(PENDING)) { console.log('No list changes waiting.'); process.exit(0); }
const { ops = [] } = JSON.parse(readFileSync(PENDING, 'utf8'));
if (!ops.length) { console.log('No list changes waiting.'); process.exit(0); }
const langs = JSON.parse(readFileSync('src/content/languages.json', 'utf8')).languages.map((l) => l.code).filter((c) => c !== 'en');
const memPath = 'translations/memory.json';
const memory = existsSync(memPath) ? JSON.parse(readFileSync(memPath, 'utf8')) : null;
const files = Object.fromEntries(langs.map((c) => { const p = `src/content/i18n/${c}.json`; const text = existsSync(p) ? readFileSync(p, 'utf8') : '{}'; return [p, { text, data: JSON.parse(text) }]; }));
for (const o of ops) {
  for (const [p, f] of Object.entries(files)) { const m = mirrorForLanguage(o, p); if (m) applyOp(f.data, m); }
  if (memory) remapMemory(memory, o);
}
for (const [p, f] of Object.entries(files)) { const out = formatLike(f.text, f.data); if (out !== f.text) writeFileSync(p, out); }
if (memory) writeFileSync(memPath, JSON.stringify(memory) + '\n');
writeFileSync(PENDING, JSON.stringify({ ops: [] }) + '\n');
console.log(`Mirrored ${ops.length} list change(s) into ${langs.length} languages.`);
