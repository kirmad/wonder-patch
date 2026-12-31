import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { at, readJson, plan, done } from './lib.mjs';

export const LEVEL_STAGES = ['write', 'check'];
export const LEVEL_STATE = at('pipeline', 'levels-state.json');
export const ANIMAL_SECTIONS = ['body', 'habitat', 'food', 'life', 'fun'];
const TRIAL = {
  animals: ['leopard', 'jaguar', 'cheetah', 'great-white-shark', 'whale-shark', 'tiger-shark'],
  topics: ['melting', 'evaporation', 'gravity', 'wedge-shaped-writing', 'life-along-the-nile', 'shang-china']
};
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BATCH_SIZE = 6;

export function levelsPlan() {
  const seen = new Set();
  const subjects = readJson(at('pipeline', 'topics.json')).subjects;
  const baseTopics = new Set(subjects.flatMap(s => s.groups.flatMap(g => g.topics.map(t => t.id))));
  const known = plan();
  const shelves = { animals: new Map(), topics: new Map(subjects.map(s => [s.id, []])) };
  const all = new Map();
  for (const [kind, dir] of [['animals', 'content'], ['topics', 'topics']]) {
    for (const name of fs.readdirSync(at(dir)).filter(f => f.endsWith('.json')).sort()) {
      const data = readJson(at(dir, name));
      if (!Array.isArray(data)) throw Error(`Invalid Level 1 file: ${dir}/${name}`);
      for (const page of data) {
        const { id, group, subject } = page;
        const key = kind === 'animals' ? group : subject;
        if (!SLUG.test(id) || !SLUG.test(key) || seen.has(id)) throw Error(`Invalid or duplicate Level 1 id: ${id}`);
        seen.add(id);
        const chapters = kind === 'animals' ? ANIMAL_SECTIONS.map(key => ({ key, label: key })) : known.subjects.find(s => s.id === key)?.chapters;
        if (!chapters) throw Error(`Unknown subject for ${id}: ${key}`);
        const entry = { id, key, kind, name: page.name, wiki: page.wiki, input: [dir, name], chapters, page };
        all.set(id, entry);
        if (kind === 'topics' && !baseTopics.has(id)) continue;
        if (!shelves[kind].has(key)) shelves[kind].set(key, []);
        shelves[kind].get(key).push(entry);
      }
    }
  }
  for (const id of baseTopics) if (all.get(id)?.kind !== 'topics') throw Error(`Missing planned Level 1 topic: ${id}`);
  const trials = Object.entries(TRIAL).map(([kind, ids]) => ({
    id: `trial-${kind}`, kind, entries: ids.map(id => {
      const entry = all.get(id);
      if (entry?.kind !== kind) throw Error(`Missing trial Level 1 page: ${id}`);
      return entry;
    })
  }));
  const reserved = new Set(trials.flatMap(b => b.entries.map(e => e.id)));
  const queues = Object.fromEntries(Object.entries(shelves).map(([kind, shelves]) => {
    const queue = [];
    for (const [key, allEntries] of shelves) {
      const entries = allEntries.filter(e => !reserved.has(e.id));
      for (let i = 0; i < entries.length; i += BATCH_SIZE) {
        const turn = i / BATCH_SIZE + 1;
        queue.push({ id: `${kind}-${key}-${String(turn).padStart(2, '0')}`, kind, turn, entries: entries.slice(i, i + BATCH_SIZE) });
      }
    }
    return [kind, queue.sort((a, b) => a.turn - b.turn)];
  }));
  const batches = [...trials];
  for (let i = 0; i < Math.max(queues.animals.length, queues.topics.length); i++) {
    for (const kind of ['animals', 'topics']) if (queues[kind][i]) batches.push(queues[kind][i]);
  }
  // Later waves keep their own batch names, so adding topics never reshuffles finished levels.
  let later = 0;
  for (const b of known.batches) {
    const ids = b.topics.map(t => t.id).filter(id => !baseTopics.has(id));
    if (!ids.length || !done(b, 'write') || !done(b, 'check')) continue;
    for (let i = 0; i < ids.length; i += 4) {
      const entries = ids.slice(i, i + 4).map(id => all.get(id)).filter(Boolean);
      if (entries.length) batches.push({ id: `topics-${b.id}-${i / 4 + 1}`, kind: 'topics', turn: b.turn + 1, entries });
      later += entries.length;
    }
  }
  const totals = Object.fromEntries(Object.entries(shelves).map(([kind, groups]) => [kind, [...groups.values()].flat().length]));
  totals.topics += later;
  return { batches, totals };
}

export const levelFiles = b => ({
  write: at('levels', `${b.id}.json`),
  check: at('pipeline', 'reports', `${b.id}.levels-check.json`)
});
const digest = value => createHash('sha256').update(value).digest('hex');
export const levelDigest = b => digest(fs.readFileSync(levelFiles(b).write));
function validDigest(file, expected) {
  const raw = fs.readFileSync(file, 'utf8'), lf = raw.replace(/\r\n/g, '\n');
  // Git may change text file line endings between Windows and the Pages build.
  return [raw, lf, lf.replaceAll('\n', '\r\n')].some(content => expected === digest(content));
}
const text = x => typeof x === 'string' && !!x.trim();
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const keys = (x, wanted) => obj(x) && Object.keys(x).length === wanted.length && wanted.every(k => Object.hasOwn(x, k));
const words = s => s.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || [];
const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
const sentences = (x, min, max, cap) => Array.isArray(x) && x.length >= min && x.length <= max && x.every(s =>
  text(s) && /[.!?]["'”’)]?$/.test(s.trim()) && [...segmenter.segment(s.trim())].length === 1 && words(s).length <= cap
);
const list = x => Array.isArray(x) && x.every(text);
const norm = s => s.toLowerCase().replace(/’/g, "'");
const validUrl = s => {
  try { const u = new URL(s); return ['https:', 'http:'].includes(u.protocol) && !!u.hostname && !u.username && !u.password && text(s); } catch { return false; }
};
const sources = x => Array.isArray(x) && x.length > 0 && x.every(s => keys(s, ['title', 'url']) && text(s.title) && validUrl(s.url));
const LEVEL_KEYS = ['sections', 'words', 'quiz', 'howWeKnow', 'openQuestion', 'sources'];

export function levelProblems(b, stage) {
  const f = levelFiles(b), data = readJson(f.write), out = [];
  if (!obj(data)) return ['missing or invalid levels JSON'];
  if (!keys(data, b.entries.map(e => e.id))) out.push('expected exactly the planned ids');
  for (const e of b.entries) {
    const { id, kind, chapters } = e;
    const row = data[id], animal = kind === 'animals';
    if (!keys(row, animal ? ['2', '3', 'science'] : ['2', '3'])) { out.push(`${id}: missing levels or unexpected keys`); continue; }
    if (animal && (!keys(row.science, ['name', 'class', 'order', 'family']) || !Object.values(row.science).every(text))) {
      out.push(`${id}: scientific name, class, order and family required`);
    }
    for (const n of [2, 3]) {
      const x = row[n], where = `${id} L${n}`, exact = n === 2 ? 4 : 5;
      const [min, max, cap, glossMin, glossMax] = n === 2 ? [4, 6, 16, 3, 5] : [5, 8, 22, 4, 7];
      if (!keys(x, LEVEL_KEYS)) { out.push(`${where}: incomplete or extra level fields`); continue; }
      if (!keys(x.sections, chapters.map(c => c.key))) out.push(`${where}: incorrect section keys`);
      for (const { key } of chapters) {
        if (!sentences(x.sections?.[key], min, max, cap)) out.push(`${where} ${key}: ${min}-${max} complete sentences, up to ${cap} words each`);
      }
      const glossary = obj(x.words) ? Object.entries(x.words) : [];
      const sectionText = obj(x.sections) ? Object.values(x.sections).flat().filter(text).map(s => ` ${words(norm(s)).join(' ')} `) : [];
      if (glossary.length < glossMin || glossary.length > glossMax || glossary.some(([w, d]) => {
        const term = words(norm(w)).join(' ');
        return !term || !text(d) || !sectionText.some(s => s.includes(` ${term} `));
      })) out.push(`${where}: ${glossMin}-${glossMax} defined glossary terms must occur in sections`);
      if (!Array.isArray(x.quiz) || x.quiz.length !== exact || x.quiz.some(q => !keys(q, ['q', 'choices', 'answer', 'why']) ||
        !text(q.q) || !text(q.why) || !list(q.choices) || q.choices.length !== 3 ||
        new Set(q.choices.map(s => norm(s.trim()))).size !== 3 || ![0, 1, 2].includes(q.answer))) out.push(`${where}: ${exact} complete quiz items with 3 distinct choices and a 0-based answer`);
      if (!sentences(x.howWeKnow, 2, 3, cap)) out.push(`${where}: howWeKnow needs 2-3 complete sentences of up to ${cap} words`);
      if (n === 2 ? x.openQuestion !== '' : !text(x.openQuestion) || !x.openQuestion.trim().endsWith('?')) out.push(`${where}: openQuestion ${n === 2 ? 'must be empty' : 'must be a question'}`);
      if (!sources(x.sources)) out.push(`${where}: at least one titled HTTP(S) source`);
    }
  }
  if (stage === 'check' && !out.length) {
    const report = readJson(f.check);
    if (!keys(report, ['digest', 'entries']) || !validDigest(f.write, report.digest)) return ['missing check report or check digest differs from current levels file'];
    if (!keys(report.entries, b.entries.map(e => e.id))) out.push('check report must contain exactly the planned ids');
    for (const { id } of b.entries) {
      const r = report.entries?.[id];
      if (!keys(r, ['checked', 'sources', 'fixes', 'uncertain', 'level1Differences']) || r.checked !== true ||
        !sources(r.sources) || !list(r.fixes) || !list(r.uncertain) || !list(r.level1Differences)) out.push(`${id}: incomplete independent check report`);
    }
  }
  return out;
}

export const nextLevelStage = b => LEVEL_STAGES.find(s => levelProblems(b, s).length);

export function levelsProgress() {
  const { batches, totals } = levelsPlan();
  const state = readJson(LEVEL_STATE, {});
  const rows = Object.entries(totals).map(([id, total]) => ({
    id, name: id === 'animals' ? 'Animals' : 'Topics', total, stages: { write: 0, check: 0 }
  }));
  for (const b of batches) {
    const next = nextLevelStage(b), row = rows.find(r => r.id === b.kind);
    if (next !== 'write') row.stages.write += b.entries.length;
    if (!next) row.stages.check += b.entries.length;
  }
  const alive = !!state.running && Date.now() - (state.beat || 0) < 120000;
  return {
    rows, alive, stages: LEVEL_STAGES,
    running: Object.entries(state.running || {}).map(([batch, r]) => ({ batch, ...r })),
    log: (state.log || []).slice(-14).reverse()
  };
}
