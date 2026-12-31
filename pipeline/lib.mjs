import fs from 'node:fs';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '..');
export const at = (...p) => path.join(root, ...p);
export const STAGES = ['write', 'check', 'picture', 'spanish'];
export const MODELS = { write: 'gpt-6.2-sol', check: 'gpt-6.1-sol', picture: 'gpt-6-luna', spanish: 'gpt-6.1-terra' };
const BATCH = 8;

export const readJson = (file, fallback = null) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch { return fallback; }
};
export const writeJson = (file, value) => writeText(file, JSON.stringify(value, null, 1));
export function writeText(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', value);
  // Windows refuses the rename while another program is reading the file, so wait and retry.
  for (let i = 0; ; i++) {
    try { fs.renameSync(file + '.tmp', file); return; } catch (e) {
      if (i >= 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
}

export const hc = process.env.HC_PATH || path.join(process.env.LOCALAPPDATA || '', 'Programs', 'herdr-core', 'herdr-core.exe');
export const useHc = fs.existsSync(hc) && !!process.env.HC_TERMINAL_ID;
export function workerCommand(prompt, model, name, where) {
  const cli = ['-p', `Read ${path.relative(root, prompt)} and complete the job in it.`, '--model', model, '--allow-all-tools', '--allow-all-urls', '--no-ask-user', '-s'];
  return useHc
    ? [hc, ['run', '--rm', '--no-notify', '--timeout', '3600', '--name', name, '--cwd', root, '--label', `where=${where}`, 'copilot', ...cli]]
    : ['copilot', cli];
}

export function refundInterrupted(state) {
  for (const [batch, { stage }] of Object.entries(state.running || {})) {
    const k = `${batch}:${stage}`;
    if (state.tries[k]) state.tries[k]--;
  }
  state.running = {};
}

// Later waves live in pipeline/more/*.json with the same shape as topics.json.
// They get their own batch names, so finished batches never change.
function readPlan() {
  const base = readJson(at('pipeline', 'topics.json'));
  if (!base) return { subjects: [], batches: [] };
  const dir = at('pipeline', 'more');
  const waves = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : [];
  const subjects = [], batches = [], seen = new Set();
  const add = (data, tag) => {
    for (const s of data?.subjects || []) {
      let subject = subjects.find(x => x.id === s.id);
      if (!subject) subjects.push(subject = { ...s, groups: [] });
      for (const g of s.groups) {
        const old = subject.groups.find(x => x.id === g.id);
        if (old) old.topics = [...old.topics, ...g.topics]; else subject.groups.push({ ...g });
      }
      const all = s.groups.flatMap(g => g.topics.map(t => ({ ...t, group: g.id, groupName: g.name }))).filter(t => !seen.has(t.id) && seen.add(t.id));
      for (let i = 0; i < all.length; i += BATCH) {
        batches.push({ id: `${s.id}${tag}-${String(i / BATCH + 1).padStart(2, '0')}`, subject: s.id, turn: i / BATCH, topics: all.slice(i, i + BATCH) });
      }
    }
  };
  add(base, '');
  for (const f of waves) add(readJson(path.join(dir, f)), '-' + f.replace(/\.json$/, ''));
  // Take one batch from each subject in turn so every subject grows together.
  batches.sort((a, b) => a.turn - b.turn);
  return { subjects, batches };
}

let planMark = '', planCache = null;
export function plan() {
  const dir = at('pipeline', 'more');
  const more = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : [];
  const mark = [stamp(at('pipeline', 'topics.json')), ...more.map(f => f + stamp(path.join(dir, f)))].join('|');
  if (!planCache || mark !== planMark) { planCache = readPlan(); planMark = mark; }
  return planCache;
}

export const files = b => ({
  write: at('topics', `${b.id}.json`),
  check: at('pipeline', 'reports', `${b.id}.check.json`),
  picture: at('pipeline', 'pictures', `${b.id}.json`),
  spanish: at('topics-es', `${b.id}.json`)
});

const KEYS = ['s1', 's2', 's3', 's4', 's5'];
const sections = x => KEYS.every(k => Array.isArray(x.sections?.[k]) && x.sections[k].length >= 2 && x.sections[k].every(s => typeof s === 'string' && s.trim()));
const quiz = (q, answers) => q?.length === 3 && q.every(i => i.q && i.why && i.choices?.length === 3 && (!answers || [0, 1, 2].includes(i.answer)));
const FREE = /^(public domain|pd\b|cc0|cc[ -]by(-sa)?[ -]\d)/i;

// Finished work is remembered until one of its files changes, so a large site stays quick to scan.
const passed = new Map();
const stamp = f => { try { const s = fs.statSync(f); return `${s.mtimeMs}:${s.size}`; } catch { return ''; } };
export function problems(b, stage) {
  const f = files(b), key = `${b.id}:${stage}`;
  const mark = [stamp(f[stage]), stamp(f.write), b.topics.map(t => t.id + t.group).join()].join('|');
  if (passed.get(key) === mark) return [];
  const out = findProblems(b, stage);
  if (out.length) passed.delete(key); else passed.set(key, mark);
  return out;
}

function findProblems(b, stage) {
  const f = files(b), data = readJson(f[stage]), out = [];
  if (!data) return ['missing or invalid JSON'];
  if (stage === 'write') {
    for (const t of b.topics) {
      const x = Array.isArray(data) && data.find(d => d.id === t.id);
      if (!x) { out.push(`${t.id}: missing`); continue; }
      if (!sections(x)) out.push(`${t.id}: sections s1-s5 need 2 or more sentences each`);
      if (!quiz(x.quiz, true)) out.push(`${t.id}: quiz`);
      if (x.subject !== b.subject || x.group !== t.group) out.push(`${t.id}: subject or group`);
      if (!x.summary || !Array.isArray(x.facts) || x.facts.length < 2) out.push(`${t.id}: summary or facts`);
      if (!Array.isArray(x.sources) || !x.sources.length) out.push(`${t.id}: sources`);
      const text = Object.values(x.sections || {}).flat().join(' ').toLowerCase();
      for (const w of Object.keys(x.words || {})) if (!text.includes(w.toLowerCase())) out.push(`${t.id}: glossary word "${w}" is not in the text`);
      if (!Object.keys(x.words || {}).length) out.push(`${t.id}: words`);
    }
  } else if (stage === 'check') {
    for (const t of b.topics) if (!data[t.id]?.checked) out.push(`${t.id}: not checked`);
    out.push(...problems(b, 'write'));
  } else if (stage === 'picture') {
    for (const t of b.topics) {
      const p = data[t.id];
      if (!p) { out.push(`${t.id}: missing`); continue; }
      if (p.none) continue;
      if (!FREE.test(p.license || '') || !p.artist || !p.source) out.push(`${t.id}: credit or licence`);
      const img = p.src && at(p.src);
      if (!/^images\/topics\/[\w-]+\.(jpe?g|png|webp|gif)$/.test(p.src || '') || !fs.existsSync(img) || !fs.statSync(img).size) out.push(`${t.id}: image file`);
    }
  } else {
    const en = readJson(f.write, []);
    for (const x of en) {
      const s = data[x.id];
      if (!s?.name || !s.summary || !sections(s) || !quiz(s.quiz)) { out.push(`${x.id}: incomplete`); continue; }
      for (const k of KEYS) if (s.sections[k].length !== x.sections[k].length) out.push(`${x.id}: ${k} sentence count`);
      if (s.facts?.length !== x.facts.length) out.push(`${x.id}: facts count`);
    }
  }
  return out;
}

export const done = (b, stage) => problems(b, stage).length === 0;
