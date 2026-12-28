/**
 * One numeral system in the Arabic UI.
 *
 * Arabic-Indic digits (٠-٩) drifted into hand-written copy while every number
 * the app computes rendered Latin, so the same card could show both. The rule
 * is Latin digits everywhere in the UI; this check fails the build if any
 * Arabic-Indic digit comes back into src.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'src';
const ARABIC_INDIC = /[\u0660-\u0669]/;
const SKIP = new Set(['node_modules']);

// Not UI, so the Latin-digit rule does not apply: this file builds the Arabic
// message a student forwards to his sheikh, and ayah numbers in that message
// are written in Arabic-Indic digits on purpose. Everything under src that
// renders a screen is still checked.
const MESSAGE_TEXT = new Set(['src/utils/sheikhReport.js']);

const walk = (dir, out = []) => {
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry)) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.(jsx?|json)$/.test(entry)) out.push(path);
  }
  return out;
};

const hits = [];
const exempted = [];
for (const file of walk(ROOT)) {
  if (MESSAGE_TEXT.has(file.replace(/\\/g, '/'))) {
    exempted.push(file.replace(/\\/g, '/'));
    continue;
  }
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (ARABIC_INDIC.test(line)) hits.push(`${file}:${i + 1}  ${line.trim().slice(0, 120)}`);
  });
}

if (hits.length) {
  console.error(`Arabic-Indic digits found in ${hits.length} place(s). The UI uses Latin digits:\n`);
  hits.forEach((h) => console.error('  ' + h));
  process.exit(1);
}
if (exempted.length) {
  console.log(`Numerals: Latin digits across the UI. Exempt as message text, not UI: ${exempted.join(', ')}`);
} else {
  console.log('Numerals: Latin digits only across src.');
}
