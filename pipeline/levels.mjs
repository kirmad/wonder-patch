// node pipeline/levels.mjs [--workers 2] [--limit 2] [--only trial|animals|topics|<key>|<batch>] [--dry]
// node pipeline/levels.mjs validate [<batch>] [write|check]   (defaults to checking all planned batches)
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { at, root, hc, useHc, workerCommand, refundInterrupted, MODELS, readJson, writeJson, writeText } from './lib.mjs';
import { LEVEL_STATE, LEVEL_STAGES, levelsPlan, levelFiles, levelDigest, levelProblems, nextLevelStage } from './levels-lib.mjs';

const argv = process.argv.slice(2);
let { batches } = levelsPlan();
if (argv[0] === 'validate' || argv[0] === 'hash') {
  const [cmd, id, stage = 'check'] = argv;
  const selected = id ? batches.filter(b => b.id === id) : batches;
  if (!selected.length || !LEVEL_STAGES.includes(stage) || argv.length > (cmd === 'hash' ? 2 : 3) || (cmd === 'hash' && !id)) {
    console.error('Use validate [<batch>] [write|check] or hash <batch>'); process.exit(2);
  }
  let failed = false;
  for (const b of selected) {
    const errors = levelProblems(b, cmd === 'hash' ? 'write' : stage);
    if (errors.length) { failed = true; console.error(`${b.id}: ${errors.join('\n  ')}`); }
    else console.log(cmd === 'hash' ? levelDigest(b) : `${b.id} ${stage}: OK (${b.entries.length} ids)`);
  }
  process.exit(failed ? 1 : 0);
}

const opts = { workers: '2', limit: '', only: '', dry: false };
for (let i = 0; i < argv.length; i++) {
  const k = argv[i].startsWith('--') && argv[i].slice(2);
  if (!Object.hasOwn(opts, k) || (k !== 'dry' && (!argv[i + 1] || argv[i + 1].startsWith('--')))) {
    console.error(`Invalid option: ${argv[i]}`); process.exit(2);
  }
  opts[k] = k === 'dry' || argv[++i];
}
const workers = Number(opts.workers), limit = opts.limit === '' ? Infinity : Number(opts.limit);
if (!Number.isSafeInteger(workers) || workers < 1 || (opts.limit && (!Number.isSafeInteger(limit) || limit < 1))) {
  console.error('--workers and --limit must be positive integers'); process.exit(2);
}
const targets = opts.only ? opts.only.split(',').map(s => s.trim()) : [];
const matches = (b, s) => b.id === s || b.kind === s || (s === 'trial' && b.id.startsWith('trial-')) || b.entries.every(e => e.key === s);
if (targets.some(s => !batches.some(b => matches(b, s)))) { console.error(`Unknown --only target: ${opts.only}`); process.exit(2); }
const pickQueue = () => batches.filter(b => !targets.length || targets.some(s => matches(b, s))).slice(0, limit);
let queue = pickQueue(), looked = Date.now();
if (opts.dry) {
  for (const b of queue) console.log(`${b.id} (${b.entries.length}): ${nextLevelStage(b) || 'complete'} — ${b.entries.map(e => e.id).join(', ')}`);
  console.log(`${queue.length} batches; ${queue.reduce((n, b) => n + b.entries.length, 0)} ids`);
  process.exit(0);
}

const rel = p => path.relative(root, p);
function job(b, stage) {
  const f = levelFiles(b), write = rel(f.write), check = rel(f.check);
  const rules = `Wonder Patch is an ORIGINAL learning site at ${root}.
Use only your own wording. Never copy, closely paraphrase, or imitate any source or publisher. Do not open PebbleGo or any other children's publisher. Use only public, credible references. Read real sources yourself, using noninteractive APIs where available (such as Wikipedia/MediaWiki, Wikidata, GBIF, WoRMS, museum APIs); institutional reference pages are also useful. Send a descriptive User-Agent, one request at a time, avoid repeat fetches, and honor Retry-After. If one API is blocked, try a trustworthy alternative. Cite only things you read, not guessed URLs, search snippets, or uncited memory.
State uncertainty as uncertainty. Keep hard history and health gentle, accurate and respectful; no drug doses, dangerous experiments or upsetting details. Edit only the files named as outputs in this job; Level 1 and all site code are read-only. Do not use other agents, run git, create scratch files, or ask questions. Use Windows-style paths and run from the project root. Output valid UTF-8 JSON.
`;
  const shape = `schema: {"<id>":{"2":L,"3":L${b.kind === 'animals' ? ',"science":{"name":"scientific name","class":"...","order":"...","family":"..."}' : ''}}}
L = {"sections":{"<chapter>":["One complete sentence.","..."]},"words":{"term":"brief original definition"},"quiz":[{"q":"...?", "choices":["...","...","..."],"answer":0,"why":"..."}],"howWeKnow":["One complete sentence.","One more."],"openQuestion":"","sources":[{"title":"...","url":"https://..."}]}
Level 2, ages 7–10: 4–6 sentences per chapter, no more than 16 words each, explaining how and why; 3–5 glossary terms; exactly four quiz items; openQuestion is empty.
Level 3, ages 10+: 5–8 sentences per chapter, no more than 22 words each, adding mechanisms, evidence, meaningful measurements or dates, and scientific or scholarly terms; 4–7 glossary terms, each explained in plain words where it first appears, with no more than one new idea per sentence; exactly five reasoning questions (predictions, comparisons, cause and effect, or weighing evidence, not fact recall); end openQuestion with a question mark and ask a genuine unresolved question.
Both levels: every glossary term occurs in its own sections, 3 distinct plausible choices and a zero-based answer per quiz item, with varied correct positions; 2–3 howWeKnow sentences obeying the same word caps, explaining evidence actually used. Use correct units and scope; avoid confidence that sources cannot support.
${b.kind === 'animals' ? 'Independently verify scientific name, class, order and family from reputable taxonomy sources. Some Level 1 pages are broader than a single species; do not silently narrow one. Use the valid scope and explain limits, including “multiple” where no one taxon applies.' : ''}`;
  const tasks = stage === 'write' ? `Read Level 1 for each entry below. Research each entry and write ONLY ${write}, following this ${shape}
Run node pipeline\\levels.mjs validate ${b.id} write and fix all errors. Final response: summarize work and any uncertainty.` : `Independently check the writer's ${write}, following this ${shape}
Fetch sources yourself for each entry. Check claims, quantities, mechanisms, answer keys, definitions, uncertainty, sources and animal classification. Compare both levels with each other and the matching Level 1 entry, including likely Level 1 errors. Fix inaccuracies, close paraphrases, missing depth or reading-level problems in ${write}, but never edit Level 1. If you find a Level 1 discrepancy, explain in the report what needs revising and which evidence supports that. If no differences, use []. 
Write ONLY the two outputs ${write} (if corrections are needed) and ${check}, after your edits. The check report format is:
{"digest":"SHA-256 printed by node pipeline\\levels.mjs hash ${b.id} after all edits","entries":{"<id>":{"checked":true,"sources":[{"title":"...","url":"https://..."}],"fixes":[],"uncertain":[],"level1Differences":[]}}}
Put brief source-backed audit notes in the arrays as applicable. Report check sources independently read for each id. Do not mark checked without independent verification. Run node pipeline\\levels.mjs validate ${b.id} check and fix all errors. Final response: summarize changes, discrepancies and any uncertainty.`;
  const entries = b.entries.map(e => `- ${e.id} | ${e.name} | Level 1: ${e.input.join('\\')} | Wikipedia: ${e.wiki || 'find exact scope from Level 1'} | ${e.chapters.map(c => `${c.key}=${c.label}`).join(', ')}`);
  return `${rules}\n${b.id} / ${stage}\n${tasks}\n\nEntries\n${entries.join('\n')}\n`;
}

const state = readJson(LEVEL_STATE, { tries: {}, log: [] });
const isRunning = pid => {
  if (!Number.isInteger(pid) || pid < 1) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
};
if (isRunning(state.pid)) { console.error(`Levels runner already running (PID ${state.pid})`); process.exit(2); }
const killTerminal = name => {
  if (name && fs.existsSync(hc)) {
    try { execFileSync(hc, ['kill', name], { stdio: 'ignore', timeout: 5000, windowsHide: true }); } catch { /* already gone */ }
  }
};
for (const r of Object.values(state.running || {})) {
  if (r.terminal) killTerminal(r.terminal);
  else if (isRunning(r.pid)) { try { process.kill(r.pid); } catch { /* already gone */ } }
}
refundInterrupted(state);
const live = new Map(), MAX_TRIES = 3, TIMEOUT = 75 * 60e3;
let quitting = false;
const save = (active = true) => {
  try { writeJson(LEVEL_STATE, { ...state, pid: active ? process.pid : null, beat: active ? Date.now() : null, workers }); }
  catch (e) { console.error('Levels progress save skipped:', e.message); }
};
function note(text) {
  console.log(new Date().toLocaleTimeString(), text);
  state.log = [...state.log, { at: Date.now(), text }].slice(-60);
}
const stageKey = (b, stage) => `${b.id}:${stage}`;
function start(b, stage) {
  const k = stageKey(b, stage), model = MODELS[stage];
  const name = `wpl-${b.id.slice(0, 12)}-${process.pid.toString(36)}-${[...b.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36)}-${stage[0]}`;
  const prompt = at('pipeline', 'jobs', `${b.id}.levels-${stage}.md`), log = at('pipeline', 'logs', `${b.id}.levels-${stage}.log`);
  for (const f of [prompt, log, levelFiles(b).write, levelFiles(b).check]) fs.mkdirSync(path.dirname(f), { recursive: true });
  const earlier = state.tries[k] ? `\nPrior attempt left these problems:\n${levelProblems(b, stage).slice(0, 30).join('\n')}\n` : '';
  writeText(prompt, job(b, stage) + earlier);
  state.tries[k] = (state.tries[k] || 0) + 1;
  const [cmd, args] = workerCommand(prompt, model, name, `levels ${b.id} ${stage}`);
  const out = fs.openSync(log, 'a');
  let child;
  try { child = spawn(cmd, args, { cwd: root, stdio: ['ignore', out, out], windowsHide: true }); } finally { fs.closeSync(out); }
  const stop = () => { if (useHc) killTerminal(name); child.kill(); };
  const timer = setTimeout(() => { note(`${k} timed out`); stop(); }, TIMEOUT);
  live.set(b.id, stop);
  state.running[b.id] = { stage, model, since: Date.now(), terminal: useHc ? name : null, attempt: state.tries[k], pid: child.pid };
  note(`${k} started with ${model}, try ${state.tries[k]}`);
  save();
  const finish = code => {
    if (quitting || !live.delete(b.id)) return;
    clearTimeout(timer);
    delete state.running[b.id];
    const errors = levelProblems(b, stage);
    note(errors.length ? `${k} incomplete (exit ${code}): ${errors[0]}` : `${k} finished`);
    save();
  };
  child.on('error', e => finish(e.message));
  child.on('close', finish);
}

// Topics become ready for Levels 2 and 3 once their Level 1 page is fact-checked.
function lookForMore() {
  looked = Date.now();
  try {
    const before = queue.length;
    ({ batches } = levelsPlan());
    queue = pickQueue();
    if (queue.length > before) note(`New pages ready for levels: ${queue.length - before} more batches`);
  } catch (e) { note(`Kept the current plan: ${e.message.slice(0, 120)}`); }
}

function tick() {
  if (Date.now() - looked > 5 * 60e3) lookForMore();
  let waiting = live.size;
  for (const b of queue) {
    if (live.has(b.id)) continue;
    const stage = nextLevelStage(b);
    if (!stage || (state.tries[stageKey(b, stage)] || 0) >= MAX_TRIES) continue;
    waiting++;
    if (live.size < workers && !fs.existsSync(at('pipeline', 'PAUSE'))) start(b, stage);
  }
  if (waiting) return save();
  if (fs.existsSync(at('pipeline', 'topics.json')) && !opts.only && !opts.limit) return save();
  const stuck = queue.filter(nextLevelStage).map(b => stageKey(b, nextLevelStage(b)));
  note(stuck.length ? `Stopped; needs attention: ${stuck.join(', ')}` : 'All selected levels batches complete');
  save(false);
  process.exit(stuck.length ? 2 : 0);
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  quitting = true;
  for (const stop of live.values()) stop();
  refundInterrupted(state);
  note('Levels runner interrupted; returned in-progress attempts');
  save(false);
  process.exit(130);
});
note(`Levels runner started: ${queue.length} batches, ${workers} workers, ${useHc ? 'herdr terminals' : 'plain processes'}`);
save();
tick();
setInterval(tick, 5000);
