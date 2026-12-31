// Makes a clean copy of the site in a git folder, rebuilds and checks it there, then commits and pushes.
// Usage: node scripts/publish.mjs <git folder> [--message "What changed"] [--no-push]
// Writing can carry on in this folder meanwhile: only finished, checked pages are published.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..'), args = process.argv.slice(2);
const noPush = args.includes('--no-push'), m = args.indexOf('--message');
const message = m >= 0 ? args[m + 1] : 'Update Wonder Patch';
if (!args[0] || args[0].startsWith('--') || !message) { console.error('Usage: node scripts/publish.mjs <git folder> [--message "What changed"] [--no-push]'); process.exit(2); }
const to = path.resolve(args[0]);
if (to === root || root.startsWith(to + path.sep) || to.startsWith(root + path.sep)) throw new Error('Use a folder outside this one');
if (!fs.existsSync(path.join(to, '.git'))) throw new Error(`${to} is not a git folder`);

const run = (cmd, list, opts = {}) => execFileSync(cmd, list, { cwd: to, stdio: 'inherit', ...opts });
const lines = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(l => l.startsWith('/')).map(l => l.slice(1)) : [];

// Working files, old designs, rebuilt files and everything still waiting for a grown-up's approval stay behind.
const skip = new Set(['.git', '_site', 'node_modules', 'next', 'old-site', 'topics-data', 'levels-data', 'scripts/.cache',
  'pipeline/jobs', 'pipeline/logs', 'pipeline/state.json', 'pipeline/levels-state.json', 'pipeline/agents.json', 'pipeline/PAUSE',
  ...['images', 'media'].flatMap(d => lines(path.join(root, d, '.gitignore')).map(f => `${d}/${f}`))]);
const used = new Set();
for (const f of fs.readdirSync(path.join(root, 'pipeline', 'pictures')).filter(f => f.endsWith('.json'))) {
  for (const p of Object.values(JSON.parse(fs.readFileSync(path.join(root, 'pipeline', 'pictures', f), 'utf8').replace(/^\uFEFF/, '')))) if (p.src) used.add(p.src);
}
const wanted = rel => !skip.has(rel) && !/\.(tmp|log|partial)$/.test(rel) && !/(^|\/)\.env/.test(rel)
  && !(rel.startsWith('images/topics/') && !used.has(rel));

const keep = new Set();
let copied = 0;
function copy(rel) {
  for (const e of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (!wanted(r)) continue;
    if (e.isDirectory()) { copy(r); continue; }
    const from = path.join(root, r), dest = path.join(to, r), a = fs.statSync(from), b = fs.statSync(dest, { throwIfNoEntry: false });
    keep.add(r);
    if (b && b.size === a.size && Math.abs(b.mtimeMs - a.mtimeMs) < 2000) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(from, dest);
    fs.utimesSync(dest, a.atime, a.mtime);
    copied++;
  }
}
copy('');
let removed = 0;
(function clean(rel) {
  for (const e of fs.readdirSync(path.join(to, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (r === '.git') continue;
    if (e.isDirectory()) { clean(r); if (!fs.readdirSync(path.join(to, r)).length) fs.rmdirSync(path.join(to, r)); }
    else if (!keep.has(r)) { fs.rmSync(path.join(to, r)); removed++; }
  }
})('');
console.log(`Copied ${copied} files, removed ${removed}`);

// Rebuild in the copy, so it always matches its own content, just as the GitHub check expects.
for (const d of ['topics-data', 'levels-data']) fs.mkdirSync(path.join(to, d), { recursive: true });
for (const f of ['topics.js', 'levels-index.js']) fs.rmSync(path.join(to, f), { force: true });
for (const s of ['topics', 'levels', 'topic-assets']) run(process.execPath, [path.join(to, 'scripts', `${s}.mjs`)]);

run('git', ['add', '--all']);
if (!execFileSync('git', ['status', '--porcelain'], { cwd: to, encoding: 'utf8' }).trim()) { console.log('Nothing new to publish'); process.exit(0); }
run('git', ['commit', '--quiet', '-m', message, ...args.flatMap((a, i) => a === '--trailer' ? ['--trailer', args[i + 1]] : [])]);
if (noPush) console.log('Committed, not pushed'); else run('git', ['push', '--set-upstream', 'origin', 'main']);
