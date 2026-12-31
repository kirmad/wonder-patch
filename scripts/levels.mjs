// Publishes independently checked reading levels for file:// and GitHub Pages.
import fs from 'node:fs';
import { at, readJson, writeText } from '../pipeline/lib.mjs';
import { levelFiles, levelProblems, levelsPlan } from '../pipeline/levels-lib.mjs';

const { batches } = levelsPlan();
const shelves = new Map(), levels = {}, files = {};
for (const b of batches) {
  if (levelProblems(b, 'check').length) continue;
  const data = readJson(levelFiles(b).write);
  for (const { id, key } of b.entries) {
    if (!shelves.has(key)) shelves.set(key, {});
    shelves.get(key)[id] = data[id];
    levels[id] = [2, 3];
    files[id] = key;
  }
}
const safe = value => JSON.stringify(value).replace(/</g, '\\u003c');
const dir = at('levels-data');
fs.mkdirSync(dir, { recursive: true });
for (const [key, pages] of shelves) {
  writeText(at('levels-data', `${key}.js`), `window.PATCH_LEVELS_ADD(${safe(key)}, ${safe(pages)});\n`);
}
writeText(at('levels-index.js'), `window.PATCH_LEVELS = ${safe(levels)};\nwindow.PATCH_LEVELS_FILES = ${safe(files)};\n`);
for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
  if (file.isFile() && /^[a-z0-9-]+\.js$/.test(file.name) && !shelves.has(file.name.slice(0, -3))) {
    fs.rmSync(at('levels-data', file.name));
  }
}
console.log(`Levels 2 and 3 live: ${Object.keys(levels).length} pages in ${shelves.size} files`);
