// Moves every topic batch through write, check, picture and spanish.
// Usage: node pipeline/run.mjs [--workers 4] [--subject science] [--limit 3] [--dry]
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { root, at, STAGES, MODELS, hc, useHc, workerCommand, refundInterrupted, plan, files, problems, readJson, writeJson } from './lib.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf('--' + name); return i < 0 ? fallback : process.argv[i + 1]; };
const WORKERS = Number(arg('workers', 4)), LIMIT = Number(arg('limit', Infinity)), ONLY = arg('subject', '');
const DRY = process.argv.includes('--dry'), MAX_TRIES = 3, TIMEOUT = 45 * 60e3;
const stateFile = at('pipeline', 'state.json');
const state = readJson(stateFile, { tries: {}, log: [] });
// A job cut off by a restart did not fail, so give its try back.
refundInterrupted(state);
const save = () => {
  try { writeJson(stateFile, { ...state, pid: process.pid, beat: Date.now(), workers: WORKERS }); } catch (e) { console.log('Progress save skipped:', e.message); }
};
const note = text => { console.log(new Date().toLocaleTimeString(), text); state.log = [...state.log, { at: Date.now(), text }].slice(-60); };

const RULES = `You are one worker in the pipeline for Wonder Patch, an ORIGINAL learning site for children aged 4 to 8, in ${root}.
Rules for every job:
- All wording is your own. Never copy or closely paraphrase any source. Do not open, copy or imitate PebbleGo or any other children's publisher. No song lyrics, book passages, brands or commercial characters.
- Be accurate. Read each topic's English Wikipedia text through the API (descriptive User-Agent, one request at a time, honour Retry-After), plus public sources such as NASA, NOAA, NIH, USGS or museums where useful. If something is uncertain or disputed, say so simply. Never invent.
- Short, warm, concrete sentences of 5 to 12 words in simple present or past tense. Handle hard history honestly and gently. Be respectful about cultures, faiths, bodies and disability. Health pages say to ask a trusted grown-up when that matters, and give no medical dosing.
- Write only the files named in this job. Do not start other agents, run git, or edit site code. Work without asking questions. Delete your scratch files.
- Validate with: node pipeline/validate.mjs <batch> <stage>. Fix everything it reports before you finish.
`;

function job(b, stage) {
  const f = files(b), rel = p => path.relative(root, p);
  const subject = plan().subjects.find(s => s.id === b.subject);
  const chapters = subject.chapters.map(c => `${c.key}=${c.label}`).join(', ');
  const list = b.topics.map(t => `- ${t.id} | ${t.name} | group ${t.group} (${t.groupName}) | Wikipedia: ${t.wiki} | ${t.note || ''}`).join('\n');
  const tasks = {
    write: `Write ${rel(f.write)}: a JSON array with one entry per topic:
{"id","name","subject":"${b.subject}","group","emoji","wiki","summary":"one friendly sentence","sections":{"s1":[],"s2":[],"s3":[],"s4":[],"s5":[]},"facts":[{"label":"When","value":"..."}],"words":{"hard word":"simple meaning"},"quiz":[{"q","choices":["","",""],"answer":0,"why"}],"tryIt":"one safe, easy thing to do or notice","related":["ids from this batch"],"sources":[{"title","url"}]}
Chapters: ${chapters}. Each has 2 to 4 sentences. Give 2 to 4 facts, 1 to 3 glossary words that appear verbatim in the sections, and exactly 3 quiz questions answerable from the text, with the correct position varied. List the sources you really read.`,
    check: `Fact-check ${rel(f.write)} as an independent, sceptical editor. Test every claim, date, number, quiz answer and glossary meaning against sources you fetch yourself. Fix wrong, misleading, stereotyped, scary or too-hard wording directly in that file, in your own original words, and rewrite anything that sits too close to a source's phrasing. Then write ${rel(f.check)}: {"<id>":{"checked":true,"fixes":["old -> new, source"],"unsure":["..."]}}. Never mark a topic checked unless you really compared it with a source.`,
    picture: `Find one picture for each topic in ${rel(f.write)} on Wikimedia Commons, and write ${rel(f.picture)}: {"<id>":{"src":"images/topics/<id>.<ext>","title","artist","license","licenseUrl","source","kind":"photo|drawing|map|painting"}}. Accept only public domain, CC0, CC BY or CC BY-SA; read the licence and author from the Commons API (extmetadata). Download about 960px wide into images/topics/. Choose by title, description and categories: the exact subject, clear and calm. Avoid gore, weapons in use, dead bodies, distress, nudity, private children, logos and copyrighted characters or artworks. If no suitable free picture exists, use {"none":"reason"}. Say in your last message whether you could really see the pictures; never claim a visual check you did not make.`,
    spanish: `Translate ${rel(f.write)} into simple, natural Latin American Spanish. Write ${rel(f.spanish)}: {"<id>":{"name","summary","sections","facts":[{"label","value"}],"words":{"palabra":"significado"},"quiz":[{"q","choices","why"}],"tryIt"}}. Keep the same sentence counts, fact counts and choice order. Each glossary word must appear verbatim in the Spanish sections. Translate it yourself, keep any hedging, and do not use an online translator.`
  };
  return `${RULES}\nBATCH: ${b.id}  STAGE: ${stage}\n\nJOB\n${tasks[stage]}\n\nTOPICS\n${list}\n`;
}

const nextStage = b => STAGES.find(s => problems(b, s).length);
const key = (b, s) => `${b.id}:${s}`;
const live = new Map();

function start(b, stage) {
  const k = key(b, stage), name = `wp-${stage}-${[...b.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36)}-${b.id}`.slice(0, 32).replace(/-+$/, '');
  const prompt = at('pipeline', 'jobs', `${b.id}.${stage}.md`), log = at('pipeline', 'logs', `${b.id}.${stage}.log`);
  for (const f of [prompt, log, files(b)[stage], at('images', 'topics', 'x')]) fs.mkdirSync(path.dirname(f), { recursive: true });
  const earlier = state.tries[k] ? `\nA previous attempt left these problems:\n${problems(b, stage).slice(0, 30).join('\n')}\n` : '';
  fs.writeFileSync(prompt, job(b, stage) + earlier);
  state.tries[k] = (state.tries[k] || 0) + 1;
  const [cmd, args] = workerCommand(prompt, MODELS[stage], name, `${b.id} ${stage}`);
  const out = fs.openSync(log, 'a');
  const child = spawn(cmd, args, { cwd: root, stdio: ['ignore', out, out], windowsHide: true });
  fs.closeSync(out);
  const timer = setTimeout(() => {
    note(`${k} timed out`);
    if (useHc) { try { execFileSync(hc, ['kill', name], { stdio: 'ignore' }); } catch { /* already gone */ } }
    child.kill();
  }, TIMEOUT);
  live.set(b.id, child);
  state.running[b.id] = { stage, model: MODELS[stage], since: Date.now(), terminal: useHc ? name : null, attempt: state.tries[k] };
  note(`${k} started with ${MODELS[stage]}, try ${state.tries[k]}`);
  save();
  const finish = code => {
    if (!live.delete(b.id)) return;
    clearTimeout(timer);
    delete state.running[b.id];
    const left = problems(b, stage);
    if (!left.length) { try { note(execFileSync(process.execPath, [at('scripts', 'topics.mjs')], { encoding: 'utf8' }).trim()); } catch (e) { note(`Publish failed: ${e.message.slice(0, 120)}`); } }
    note(left.length ? `${k} needs another go (exit ${code}): ${left[0]}` : `${k} finished`);
    save();
  };
  child.on('error', e => finish(e.message));
  child.on('exit', finish);
}

const WATCH = process.argv.includes('--watch');
const pick = () => plan().batches.filter(b => !ONLY || b.subject === ONLY).slice(0, LIMIT);
let queue = pick(), resting = false;
if (!queue.length) { console.log('No batches. Is pipeline/topics.json ready?'); process.exit(1); }
if (DRY) {
  for (const b of queue) console.log(b.id, b.topics.length, 'topics, next:', nextStage(b) || 'complete');
  process.exit(0);
}
note(`Runner started: ${queue.length} batches, ${WORKERS} workers, ${useHc ? 'herdr terminals' : 'plain processes'}`);
save();
const tick = () => {
  let waiting = 0;
  const latest = pick();
  if (latest.length > queue.length) note(`New topics found: ${latest.length - queue.length} more batches`);
  if (latest.length) queue = latest;
  for (const b of queue) {
    if (live.has(b.id)) { waiting++; continue; }
    const stage = nextStage(b);
    if (!stage || (state.tries[key(b, stage)] || 0) >= MAX_TRIES) continue;
    waiting++;
    if (live.size < WORKERS && !fs.existsSync(at('pipeline', 'PAUSE'))) start(b, stage);
  }
  save();
  if (waiting) resting = false;
  if (!waiting && !(WATCH && resting)) {
    const stuck = queue.filter(nextStage).map(b => key(b, nextStage(b)));
    note(stuck.length ? `Stopped; needs attention: ${stuck.join(', ')}` : 'All batches complete');
    save();
    if (!WATCH) process.exit(stuck.length ? 2 : 0);
    resting = true;
  }
};
tick();
setInterval(tick, 5000);
