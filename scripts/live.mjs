// Local preview that keeps serving the last good copy while content is being written.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const port = Number(process.argv[2]) || 4321;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webm': 'video/webm', '.mp4': 'video/mp4', '.ogv': 'video/ogg', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.flac': 'audio/flac' };
const good = new Map();
const contentCache = new Map();
let built = [], version = 0;

const usable = a => a && /^[a-z0-9-]+$/.test(a.id) && a.name && a.group && a.sub && a.size && a.sizeCompare && Array.isArray(a.where) && a.diet && a.words
  && ['body', 'habitat', 'food', 'life', 'fun'].every(k => a.sections?.[k]?.length)
  && a.quiz?.length === 3 && a.quiz.every(q => q.q && q.choices?.length === 3 && q.choices[q.answer] && q.why);

function refresh() {
  const next = new Map();
  for (const file of fs.readdirSync(root).filter(f => /^[\w-]+\.(html|css|js)$/.test(f) && f !== 'data.js')) {
    try {
      const text = fs.readFileSync(path.join(root, file), 'utf8');
      if (!text.trim()) continue;
      if (file.endsWith('.js')) new vm.Script(text);
      next.set(file, text);
    } catch (e) { console.log(`Keeping last good ${file}: ${e.message}`); }
  }
  try {
    const box = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8'), box);
    built = box.window.CRITTERS;
  } catch { /* data.js is being rewritten or does not exist yet */ }
  const media = new Map(built.map(a => [a.id, a]));
  const animals = new Map();
  const dir = path.join(root, 'content');
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    try { contentCache.set(file, JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))); } catch { /* use the last good copy */ }
    for (const a of contentCache.get(file) || []) {
      if (!usable(a) || animals.has(a.id)) continue;
      const m = media.get(a.id) || {};
      animals.set(a.id, { ...a, photo: m.photo || null, gallery: m.gallery || [], video: m.video || null, sound: m.sound || null });
    }
  }
  if (animals.size) next.set('data.js', 'window.CRITTERS = ' + JSON.stringify([...animals.values()]).replace(/</g, '\\u003c') + ';');
  let changed = false;
  for (const [file, text] of next) if (good.get(file) !== text) { good.set(file, text); changed = true; }
  if (changed) { version = Date.now(); console.log(`${new Date().toLocaleTimeString()} serving ${animals.size} animals`); }
}

const notice = () => `<script>setInterval(async()=>{try{const v=await(await fetch('/__version',{cache:'no-store'})).text();if(v!=='${version}'&&!document.getElementById('fresh')){const b=document.createElement('button');b.id='fresh';b.className='btn next';b.textContent='New animals are here!';b.style.cssText='position:fixed;right:20px;bottom:20px;z-index:4';b.onclick=()=>location.reload();document.body.append(b)}}catch{}},15000)</script></body>`;

http.createServer((req, res) => {
  let name;
  try { name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).slice(1) || 'index.html'; } catch { res.writeHead(400).end(); return; }
  if (name === '__version') { res.writeHead(200, { 'Cache-Control': 'no-store' }).end(String(version)); return; }
  const type = types[path.extname(name).toLowerCase()];
  if (good.has(name)) {
    const body = name === 'index.html' ? good.get(name).replace('</body>', notice) : good.get(name);
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body);
    return;
  }
  const file = path.resolve(root, name);
  const allowed = ['images', 'media', 'js', 'css', 'levels-data', 'topics-data'].some(d => file.startsWith(path.join(root, d) + path.sep));
  let stat;
  try { stat = allowed && type && fs.statSync(file); } catch { /* not found */ }
  if (!stat || !stat.isFile()) { res.writeHead(404).end('Not found'); return; }
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let start = 0, end = stat.size - 1;
  if (range && (range[1] || range[2])) {
    if (range[1]) { start = Number(range[1]); if (range[2]) end = Math.min(end, Number(range[2])); }
    else start = Math.max(0, stat.size - Number(range[2]));
    if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }).end(); return; }
  }
  const partial = start > 0 || end < stat.size - 1 || !!range;
  res.writeHead(partial ? 206 : 200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, ...(partial && { 'Content-Range': `bytes ${start}-${end}/${stat.size}` }) });
  fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`Wonder Patch: http://localhost:${port}`));

refresh();
setInterval(() => { try { refresh(); } catch (e) { console.log('Refresh skipped:', e.message); } }, 10000);
