// Merges content-es/*.json into data-es.js. Run: node scripts/spanish.mjs
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const read = dir => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(root, dir, f), 'utf8').replace(/^\uFEFF/, '')));
const english = new Map(read('content').flat().map(a => [a.id, a]));
const spanish = Object.assign({}, ...read('content-es'));
const errors = [];
for (const [id, s] of Object.entries(spanish)) {
  const a = english.get(id);
  if (!a) { errors.push(`${id}: no English article`); continue; }
  for (const k of ['body', 'habitat', 'food', 'life', 'fun']) if (s.sections?.[k]?.length !== a.sections[k].length) errors.push(`${id}: ${k} sentence count`);
  if (!s.name || !s.sub || !s.size || !s.sizeCompare || !s.words) errors.push(`${id}: missing field`);
  if (s.quiz?.length !== 3 || s.quiz.some(q => !q.q || q.choices?.length !== 3 || !q.why)) errors.push(`${id}: quiz`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const out = path.join(root, 'data-es.js');
fs.writeFileSync(out + '.tmp', 'window.CRITTERS_ES = ' + JSON.stringify(spanish).replace(/</g, '\\u003c') + ';\n');
fs.renameSync(out + '.tmp', out);
console.log(`Spanish: ${Object.keys(spanish).length} of ${english.size}`);
