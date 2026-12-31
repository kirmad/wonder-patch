// Publishes fact-checked topics and their lazy data. Run: node scripts/topics.mjs
// A topic appears once it is written and fact-checked. Pictures and Spanish join when ready.
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { at, plan, files, done, readJson, writeText } from '../pipeline/lib.mjs';

const lock = at('pipeline', 'topic-publish.tmp');
const safe = value => JSON.stringify(value).replace(/</g, '\\u003c');
const limit = 400_000, dir = at('topics-data'), out = at('topics.js');

function acquire() {
  const wait = new Int32Array(new SharedArrayBuffer(4));
  for (let i = 0; ; i++) {
    try { fs.mkdirSync(lock); return; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      if (i === 600) throw new Error(`Topic publisher is busy. If no publisher is running, remove ${lock} and retry.`);
      Atomics.wait(wait, 0, 0, 100);
    }
  }
}

function collect() {
  const { subjects, batches } = plan();
  const topics = [], spanish = Object.create(null);
  for (const b of batches) {
    if (!done(b, 'write') || !done(b, 'check')) continue;
    const f = files(b);
    const pictures = done(b, 'picture') ? readJson(f.picture, {}) : {};
    const es = done(b, 'spanish') ? readJson(f.spanish, {}) : {};
    const wanted = new Set(b.topics.map(t => t.id));
    for (const t of readJson(f.write, [])) {
      if (!wanted.has(t.id)) continue;
      const p = pictures[t.id];
      // `family` in the plan moves a dinosaur in the tree without changing its batch.
      const planned = b.topics.find(x => x.id === t.id);
      const family = t.subject === 'dinosaurs' ? { familyName: planned.family || planned.groupName } : {};
      topics.push({ ...t, ...family, photo: p && !p.none ? p : null });
      if (Object.hasOwn(es, t.id)) spanish[t.id] = es[t.id];
    }
  }
  const live = new Set(topics.map(t => t.id));
  for (const t of topics) t.related = (t.related || []).filter(id => live.has(id) && id !== t.id);
  const shelves = subjects.map(s => ({
    id: s.id, name: s.name, blurb: s.blurb, color: s.color, chapters: s.chapters,
    groups: s.groups.map(g => ({ id: g.id, name: g.name }))
  }));
  return { shelves, topics, spanish };
}

// Immutable parts go live before the atomically replaced manifest.
function writeParts(assets, prefix, slot, rows, index) {
  let chunk = [], bytes = 0, number = 0;
  function flush() {
    if (!chunk.length) return;
    const text = `window.PATCH_TOPIC_ADD(${safe(slot)},{${chunk.map(([, json]) => json).join(',')}});\n`;
    const hash = createHash('sha256').update(text).digest('hex').slice(0, 20);
    const key = `${prefix}-${++number}-${hash}`;
    const file = at('topics-data', key + '.js');
    if (Buffer.byteLength(text) > limit) throw new Error(`Oversized topic part: ${key}`);
    if (!fs.existsSync(file)) writeText(file, text);
    assets.add(key);
    if (index) for (const [id] of chunk) index.set(id, assets.size - 1);
    chunk = [];
    bytes = 0;
  }
  for (const [id, value] of rows) {
    const json = `${safe(id)}:${safe(value)}`, size = Buffer.byteLength(json) + 1;
    if (bytes + size > limit - 80) flush();
    chunk.push([id, json]);
    bytes += size;
  }
  flush();
}

// Each word stores gaps between topic ordinals as 5-bit digits, with a continuation bit.
const digits = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
function pack(ordinals) {
  let found = '', last = 0;
  for (const id of ordinals) {
    let n = id - last;
    while (n >= 32) { found += digits[(n & 31) + 32]; n >>>= 5; }
    found += digits[n];
    last = id;
  }
  return found;
}

function replaceManifest(text, assets) {
  const before = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  const previous = { window: {} };
  if (before) vm.runInNewContext(before, previous, { filename: out });
  const recent = new Set([...assets, ...(previous.window.PATCH_TOPIC_FILES?.parts || [])]);
  const now = new Date();
  // Mark the old parts at retirement, not at creation: they may have been live for years.
  if (before !== text) {
    for (const key of recent) {
      const file = at('topics-data', key + '.js');
      if (fs.existsSync(file)) fs.utimesSync(file, now, now);
    }
    writeText(out, text);
  }
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!f.isFile() || !/^[a-z0-9-]+-\d+-[a-f0-9]{20}\.js$/.test(f.name) || recent.has(f.name.slice(0, -3))) continue;
    const file = at('topics-data', f.name);
    if (now - fs.statSync(file).mtimeMs <= 86_400_000) continue;
    try { fs.rmSync(file, { force: true }); } catch (e) {
      if (!['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e;
    }
  }
}

function publish() {
  const { shelves, topics, spanish } = collect();
  const window = { PATCH_TOPICS: topics, PATCH_SUBJECTS: shelves };
  for (const file of [at('js', 'search-words.js'), at('play-topics.js')]) {
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window }, { filename: file });
  }
  const assets = new Set(), enFiles = new Map(), esFiles = new Map(), grouped = new Map(), postings = new Map();
  const metadata = topics.map((t, ordinal) => {
    const { id, name, subject, group, familyName, emoji, summary, photo, ...detail } = t;
    if (!grouped.has(subject)) grouped.set(subject, { en: [], es: [] });
    const { en, es } = grouped.get(subject);
    en.push([id, { ...detail, photo }]);
    if (Object.hasOwn(spanish, id)) es.push([id, spanish[id]]);
    const text = [t.wiki, t.summary, t.diet, ...(t.where || []), ...Object.values(t.sections || {}).flat()].join(' ');
    for (const term of new Set(window.PatchSearchWords(text))) {
      if (!postings.has(term)) postings.set(term, []);
      postings.get(term).push(ordinal);
    }
    return { id, name, subject, group, familyName, emoji, summary, photo: photo && { src: photo.src, kind: photo.kind } };
  });
  fs.mkdirSync(dir, { recursive: true });
  for (const s of shelves) {
    const { en, es } = grouped.get(s.id) || { en: [], es: [] };
    writeParts(assets, s.id, 'en', en, enFiles);
    writeParts(assets, s.id + '-es', 'es', es, esFiles);
    grouped.delete(s.id);
  }
  if (grouped.size) throw new Error('A topic has no known subject');
  const searchStart = assets.size;
  writeParts(assets, 'search', 'search', [...postings.keys()].sort().map(word => [word, pack(postings.get(word))]));
  const manifest = {
    parts: [...assets], files: metadata.map(({ id }) => [enFiles.get(id), esFiles.get(id)]),
    search: Array.from({ length: assets.size - searchStart }, (_, i) => searchStart + i),
    games: window.PatchTopicPlay.games.map(g => g.id)
  };
  replaceManifest(`window.PATCH_SUBJECTS = ${safe(shelves)};\nwindow.PATCH_TOPICS = ${safe(metadata)};\nwindow.PATCH_TOPIC_FILES = ${safe(manifest)};\n`, assets);
  console.log(`Topics live: ${topics.length}; pictures ${topics.filter(t => t.photo).length}; Spanish ${esFiles.size}`);
}

acquire();
try { publish(); } finally { fs.rmdirSync(lock); }
