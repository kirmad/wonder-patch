// Progress panel. Usage: node pipeline/panel.mjs [port]   or   node pipeline/panel.mjs --text
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { at, STAGES, plan, done, readJson } from './lib.mjs';
import { LEVEL_STAGES, levelsProgress } from './levels-lib.mjs';
import { addTopics, shelves } from './add.mjs';

const hc = process.env.HC_PATH || path.join(process.env.LOCALAPPDATA || '', 'Programs', 'herdr-core', 'herdr-core.exe');
const terminals = () => new Promise(resolve => {
  if (!fs.existsSync(hc)) return resolve([]);
  execFile(hc, ['ls', '--json'], { timeout: 8000, windowsHide: true }, (e, out) => {
    try { resolve(JSON.parse(out).terminals.map(t => ({ name: t.name || t.address, agent: t.agent || 'program', status: t.status || t.state, where: t.where || '' }))); } catch { resolve([]); }
  });
});

let cache = null, busy = null;
function levelStatus() {
  try { return levelsProgress(); }
  catch (e) { return { error: e.message, stages: LEVEL_STAGES, rows: [], alive: false, running: [], log: [] }; }
}

async function build() {
  const { subjects, batches } = plan();
  const state = readJson(at('pipeline', 'state.json'), {});
  const rows = subjects.map(s => {
    const mine = batches.filter(b => b.subject === s.id);
    const total = mine.reduce((n, b) => n + b.topics.length, 0);
    const stages = Object.fromEntries(STAGES.map(x => [x, 0]));
    for (const b of mine) for (const x of STAGES) { if (!done(b, x)) break; stages[x] += b.topics.length; }
    return { id: s.id, name: s.name, total, stages };
  });
  return {
    at: Date.now(), stages: STAGES, rows,
    alive: !!state.beat && Date.now() - state.beat < 120000, paused: fs.existsSync(at('pipeline', 'PAUSE')),
    running: Object.entries(state.running || {}).map(([batch, r]) => ({ batch, ...r })),
    log: (state.log || []).slice(-14).reverse(),
    agents: readJson(at('pipeline', 'agents.json'), []), levels: levelStatus(), terminals: await terminals()
  };
}
const status = async () => {
  if (cache && Date.now() - cache.at < 4000) return cache;
  busy ??= build().finally(() => { busy = null; });
  return (cache = await busy);
};

if (process.argv.includes('--text')) {
  const draw = async () => {
    const s = await status();
    const bar = (n, t) => { const f = t ? Math.round(n / t * 10) : 0; return '#'.repeat(f) + '.'.repeat(10 - f) + ` ${n}/${t}`.padEnd(9); };
    console.clear();
    console.log(`WONDER PATCH PIPELINE   ${s.paused ? 'paused' : s.alive ? 'running' : 'stopped'}   ${new Date().toLocaleTimeString()}\n`);
    console.log(''.padEnd(26) + s.stages.map(x => x.padEnd(21)).join(''));
    for (const r of s.rows) console.log(r.name.slice(0, 25).padEnd(26) + s.stages.map(x => bar(r.stages[x], r.total).padEnd(21)).join(''));
    console.log(`\nReading levels 2–3   ${s.levels.error || (s.paused ? 'paused' : s.levels.alive ? 'running' : 'stopped')}`);
    console.log(''.padEnd(26) + s.levels.stages.map(x => x.padEnd(21)).join(''));
    for (const r of s.levels.rows) console.log(r.name.padEnd(26) + s.levels.stages.map(x => bar(r.stages[x], r.total).padEnd(21)).join(''));
    console.log('\nWorking now');
    for (const r of s.running) console.log(`  ${r.batch} ${r.stage} (${r.model}) ${Math.round((Date.now() - r.since) / 60000)} min`);
    for (const r of s.levels.running) console.log(`  Levels: ${r.batch} ${r.stage} (${r.model}) ${Math.round((Date.now() - r.since) / 60000)} min`);
    if (!s.running.length && !s.levels.running.length) console.log('  nobody');
  };
  await draw();
  setInterval(draw, 5000);
} else {
  const port = Number(process.argv[2]) || 4322;
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Wonder Patch progress</title><style>
body{margin:0;background:#fffaf3;color:#3b2549;font:16px/1.45 "Trebuchet MS","Segoe UI",sans-serif}main{max-width:1200px;margin:auto;padding:24px}h1,h2{font-family:Georgia,serif;margin:0 0 10px}h2{margin-top:32px}
table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #e3d8e6}.wrap{overflow-x:auto}
.bar{position:relative;height:26px;min-width:110px;background:#ece3f3;border-radius:6px;overflow:hidden}.bar i{position:absolute;inset:0 auto 0 0;background:#8ed0b4}.bar b{position:relative;padding:0 8px;line-height:26px;font-size:14px}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:0 32px}ul{padding-left:18px;overflow-wrap:anywhere}small{color:#67566f}</style></head><body><main>
<h1>Wonder Patch progress</h1><p><a href="/add">Add topics</a></p><p id="top" role="status">Loading</p><div class="wrap"><table id="grid"></table></div>
<h2>Reading levels 2–3</h2><p id="level-status"></p><div class="wrap"><table id="level-grid"></table></div>
<div class="cols"><section><h2>Pipeline workers</h2><ul id="run"></ul></section><section><h2>Copilot subagents</h2><ul id="agents"></ul></section><section><h2>herdr terminals</h2><ul id="terms"></ul></section><section><h2>Latest events</h2><ul id="log"></ul></section></div></main><script>
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),$=i=>document.getElementById(i),mins=t=>Math.max(0,Math.round((Date.now()-t)/60000))+' min';
const N={write:'Written',check:'Fact-checked',picture:'Picture',spanish:'Spanish'},L=(a,f,z)=>a.length?a.map(x=>'<li>'+f(x)+'</li>').join(''):'<li>'+z+'</li>';
const grid=(s,label)=>'<tr><th>'+label+'</th>'+s.stages.map(x=>'<th>'+N[x]+'</th>').join('')+'</tr>'+s.rows.map(r=>'<tr><th>'+E(r.name)+'</th>'+s.stages.map(x=>'<td><div class="bar"><i style="width:'+(r.total?100*r.stages[x]/r.total:0)+'%"></i><b>'+r.stages[x]+' / '+r.total+'</b></div></td>').join('')+'</tr>').join('');
async function go(){try{const s=await(await fetch('/status')).json(),t=s.rows.reduce((n,r)=>n+r.total,0),d=s.rows.reduce((n,r)=>n+r.stages.spanish,0);
$('top').textContent=(s.paused?'Paused':s.alive?'Running':'Stopped')+'. '+d+' of '+t+' new topics have finished every stage. Updated '+new Date(s.at).toLocaleTimeString()+'.';
$('grid').innerHTML=grid(s,'Subject');
$('level-status').textContent=s.levels.error?'Unavailable: '+s.levels.error:s.paused?'Paused':s.levels.alive?'Running':'Stopped';
$('level-grid').innerHTML=grid(s.levels,'Pages');
$('run').innerHTML=L([...s.running,...s.levels.running.map(r=>({...r,batch:'Levels: '+r.batch}))],r=>'<b>'+E(r.batch)+'</b> '+E(N[r.stage])+'<br><small>'+E(r.model)+', '+mins(r.since)+', try '+E(r.attempt)+'</small>','None working');
$('agents').innerHTML=L(s.agents,a=>'<b>'+E(a.name)+'</b> '+E(a.status)+'<br><small>'+E(a.task)+'</small>','None listed');
$('terms').innerHTML=L(s.terminals,a=>'<b>'+E(a.name)+'</b> '+E(a.status)+' <small>'+E(a.agent)+' '+E(a.where)+'</small>','None found');
$('log').innerHTML=L([...s.log,...s.levels.log.map(x=>({...x,text:'Levels: '+x.text}))].sort((a,b)=>b.at-a.at).slice(0,14),x=>'<small>'+new Date(x.at).toLocaleTimeString()+'</small> '+E(x.text),'Nothing yet')}catch{$('top').textContent='The panel server is not answering.'}}
go();setInterval(go,5000)</script></body></html>`;
  const addPage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Add topics</title><style>
body{margin:0;background:#fffaf3;color:#3b2549;font:18px/1.5 "Trebuchet MS","Segoe UI",sans-serif}main{max-width:640px;margin:auto;padding:28px 20px}h1{font-family:Georgia,serif}label{display:block;margin:18px 0 6px;font-weight:bold}
select,input,textarea,button{font:inherit;width:100%;box-sizing:border-box;padding:12px;border:2px solid #3b2549;border-radius:8px;background:#fff;color:inherit}button{margin-top:20px;background:#ffd569;font-weight:bold;cursor:pointer}button:disabled{opacity:.6}</style></head><body><main>
<a href="/">Back to progress</a><h1>Add topics</h1><form id="f"><label for="s">Subject</label><select id="s"></select><label for="g">Group (pick one or type a new name)</label><input id="g" list="gl" required maxlength="60"><datalist id="gl"></datalist>
<label for="n">Topics, one per line</label><textarea id="n" rows="8" required></textarea><label for="o">Anything to include? (optional)</label><input id="o" maxlength="300"><button>Add to the pipeline</button></form><div id="r" role="status"></div></main><script>
const $=i=>document.getElementById(i);let all=[];const fill=()=>{$('gl').replaceChildren(...all.find(x=>x.id===$('s').value).groups.map(g=>new Option(g.name,g.name)))};
fetch('/shelves').then(r=>r.json()).then(d=>{all=d;$('s').replaceChildren(...d.map(x=>new Option(x.name,x.id)));fill()});$('s').onchange=()=>{$('g').value='';fill()};
$('f').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;$('r').textContent='Checking names...';const p=[];
try{const q=await fetch('/add',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subject:$('s').value,group:$('g').value,names:$('n').value.split('\\n'),note:$('o').value})}),d=await q.json();if(!q.ok)throw Error(d.error);
for(const a of d.added)p.push('Added '+a.name+' (source: '+a.wiki+')');for(const x of d.skipped)p.push('Skipped '+x.name+': '+x.why);if(d.added.length)$('n').value=''}catch(x){p.push(x.message)}
$('r').replaceChildren(...p.map(t=>Object.assign(document.createElement('p'),{textContent:t})));b.disabled=false}</script></body></html>`;
  const json = (res, code, value) => res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(value));
  let adding = Promise.resolve();
  http.createServer(async (req, res) => {
    // Only pages served by this panel may use it, so other websites cannot add topics.
    if (![`localhost:${port}`, `127.0.0.1:${port}`].includes(req.headers.host)) { res.writeHead(403).end(); return; }
    if (req.url === '/add' && req.method === 'POST') {
      if (req.headers.origin !== `http://${req.headers.host}` || !/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 403, { error: 'Not allowed' });
      let body = '';
      for await (const part of req) { body += part; if (body.length > 50000) return json(res, 413, { error: 'That list is too long' }); }
      adding = adding.then(async () => {
        try { const d = JSON.parse(body); json(res, 200, await addTopics({ ...d, names: Array.isArray(d.names) ? d.names : [] })); cache = null; } catch (e) { json(res, 400, { error: e.message }); }
      });
      return;
    }
    if (req.url === '/add') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(addPage); return; }
    if (req.url === '/shelves') return json(res, 200, shelves());
    if (req.url === '/status') {
      try { const s = await status(); res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(s)); } catch (e) { res.writeHead(500).end(e.message); }
    } else if (req.url === '/') res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page);
    else res.writeHead(404).end();
  }).listen(port, '127.0.0.1', () => console.log(`Progress panel: http://localhost:${port}`));
}
