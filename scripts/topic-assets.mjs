// Check the published topic manifest and copy only its current parts when deploying.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { at } from '../pipeline/lib.mjs';

const window = {};
const run = (text, filename) => vm.runInNewContext(text, { window }, { filename });
run(fs.readFileSync(at('topics.js'), 'utf8'), 'topics.js');
const { PATCH_TOPICS: topics, PATCH_TOPIC_FILES: manifest } = window;
assert(topics.length, 'No topics published');
assert.equal(new Set(topics.map(t => t.id)).size, topics.length, 'Duplicate topic IDs');
const { parts, files, search } = manifest, payloads = [];
const used = new Set([...files.flat().filter(i => i != null), ...search]);
assert.equal(new Set(parts).size, parts.length, 'Duplicate topic parts');
assert.equal(used.size, parts.length, 'Unexpected topic parts');
for (const [i, key] of parts.entries()) {
  const match = /^[a-z0-9-]+-\d+-([a-f0-9]{20})$/.exec(key);
  assert(match && used.has(i), `Invalid topic part: ${key}`);
  const name = key + '.js', text = fs.readFileSync(at('topics-data', name), 'utf8');
  assert(Buffer.byteLength(text) <= 400_000, `${name}: too large`);
  assert(createHash('sha256').update(text).digest('hex').startsWith(match[1]), `${name}: hash mismatch`);
  window.PATCH_TOPIC_ADD = (slot, data) => { payloads[i] = { slot, data }; };
  run(text, name);
  assert(payloads[i], `${name}: missing data`);
}
const lookup = (slot, i, id) => {
  const p = payloads[i];
  assert(p?.slot === slot && Object.hasOwn(p.data, id), `${id}: missing ${slot} entry`);
  return p.data[id];
};
assert.equal(files.length, topics.length, 'Topic index size mismatch');
let spanish = 0;
for (const [i, t] of topics.entries()) {
  const [en, es] = files[i], { photo, sections, quiz } = lookup('en', en, t.id);
  assert(sections && quiz?.length, `${t.id}: incomplete article`);
  if (es != null) {
    assert(lookup('es', es, t.id).sections, `${t.id}: incomplete Spanish article`);
    spanish++;
  }
  assert.equal(photo?.src, t.photo?.src, `${t.id}: picture mismatch`);
  if (!photo) { console.log(`::warning::${t.id} has no picture`); continue; }
  assert(fs.statSync(at(photo.src), { throwIfNoEntry: false })?.size, `${t.id}: missing picture ${photo.src}`);
  assert(photo.artist && photo.license && photo.source, `${t.id}: incomplete picture credit`);
}
for (const i of search) assert.equal(payloads[i]?.slot, 'search', 'Missing search part');
if (process.argv[2]) {
  const dest = path.join(process.argv[2], 'topics-data');
  fs.mkdirSync(dest, { recursive: true });
  for (const key of parts) fs.copyFileSync(at('topics-data', key + '.js'), path.join(dest, key + '.js'));
}
console.log(`${topics.length} topics, ${spanish} translations and ${parts.length} parts checked`);
