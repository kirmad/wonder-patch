// Adds topics to the pipeline.
//   node pipeline/add.mjs --list
//   node pipeline/add.mjs --subject science --group "Weather" "Ball lightning" "Hail"
// A group that does not exist yet is created. Each call becomes its own wave, so finished work never changes.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { at, plan, readJson, writeJson } from './lib.mjs';

const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const AGENT = 'WonderPatchBuild/1.0 (original children\'s learning site)';

function takenIds() {
  const ids = new Map();
  for (const b of plan().batches) for (const t of b.topics) ids.set(t.id, t.name);
  for (const f of fs.readdirSync(at('content')).filter(f => f.endsWith('.json'))) for (const a of readJson(at('content', f), [])) ids.set(a.id, a.name);
  return ids;
}

// Wikipedia limits busy periods. Wait once, then let the writer confirm the source instead.
let busyUntil = 0;
async function wikiTitle(name) {
  const get = async params => {
    const r = await fetch('https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', ...params }), { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(20000) });
    if (r.status === 429 || r.status >= 500) throw Object.assign(new Error('busy'), { wait: Number(r.headers.get('retry-after')) || 20 });
    if (!r.ok) throw new Error(`Wikipedia answered ${r.status}`);
    return (await r.json()).query;
  };
  const page = Object.values((await get({ titles: name, redirects: 1, prop: 'pageprops', ppprop: 'disambiguation' })).pages || {})[0];
  if (page && !('missing' in page) && !('invalid' in page) && !page.pageprops) return { title: page.title, sure: true };
  const hit = (await get({ list: 'search', srsearch: name, srlimit: 1 })).search?.[0];
  return hit ? { title: hit.title, sure: false } : null;
}

async function findSource(name) {
  for (let go = 0; go < 2 && Date.now() >= busyUntil; go++) {
    try { return await wikiTitle(name); } catch (e) {
      if (go || e.wait > 30) { busyUntil = Date.now() + 60e3; break; }
      await new Promise(done => setTimeout(done, (e.wait || 3) * 1000));
    }
  }
  return { title: name, sure: false, unchecked: true };
}

export function shelves() {
  return plan().subjects.map(s => ({ id: s.id, name: s.name, groups: s.groups.map(g => ({ id: g.id, name: g.name })) }));
}

export async function addTopics({ subject, group, names, note = '' }) {
  const s = plan().subjects.find(x => x.id === subject);
  if (!s) throw new Error(`Unknown subject. Choose from: ${plan().subjects.map(x => x.id).join(', ')}`);
  const groupName = String(group || '').trim().slice(0, 60);
  if (!slug(groupName)) throw new Error('Choose a group or type a new one');
  const g = s.groups.find(x => x.id === groupName || x.name.toLowerCase() === groupName.toLowerCase()) || { id: `${s.id}-${slug(groupName)}`, name: groupName };
  const clean = [...new Set(names.map(n => String(n).replace(/[\x00-\x1f]/g, ' ').trim()).filter(Boolean))];
  if (!clean.length) throw new Error('Type at least one topic');
  if (clean.length > 200) throw new Error('Add up to 200 topics at a time');
  if (clean.some(n => n.length > 80)) throw new Error('Keep each topic name under 80 letters');
  const taken = takenIds(), added = [], skipped = [];
  for (const name of clean) {
    const id = slug(name);
    if (!id) { skipped.push({ name, why: 'no usable letters' }); continue; }
    if (taken.has(id)) { skipped.push({ name, why: `already on the site as "${taken.get(id)}"` }); continue; }
    const wiki = await findSource(name);
    if (!wiki) { skipped.push({ name, why: 'no source article found; try another name' }); continue; }
    taken.set(id, name);
    const doubt = wiki.sure ? '' : `The source page is a best guess. Confirm "${wiki.title}" really covers "${name}"; if not, find the right one.`;
    added.push({ id, name, wiki: wiki.title, unchecked: wiki.unchecked, note: [String(note).trim().slice(0, 300), doubt].filter(Boolean).join(' ') });
  }
  if (added.length) {
    const wave = 'a' + Date.now().toString(36);
    const { id, name, blurb, color, chapters } = s;
    writeJson(at('pipeline', 'more', `${wave}.json`), { subjects: [{ id, name, blurb, color, chapters, groups: [{ id: g.id, name: g.name, topics: added.map(({ unchecked, ...t }) => t) }] }] });
  }
  return { subject: s.name, group: g.name, added: added.map(({ name, wiki, unchecked }) => ({ name, wiki: unchecked ? 'the writer will confirm it' : wiki })), skipped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), opt = {}, names = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--list') opt.list = true;
    else if (args[i].startsWith('--')) { opt[args[i].slice(2)] = args[i + 1]; i++; }
    else names.push(args[i]);
  }
  if (opt.list) for (const s of shelves()) console.log(`${s.id}\n  ${s.groups.map(g => g.name).join('\n  ')}`);
  else {
    if (opt.file) names.push(...fs.readFileSync(opt.file, 'utf8').split(/\r?\n/));
    try {
      const r = await addTopics({ ...opt, names });
      for (const a of r.added) console.log(`Added ${a.name} (source: ${a.wiki}) to ${r.subject}, ${r.group}`);
      for (const x of r.skipped) console.log(`Skipped ${x.name}: ${x.why}`);
    } catch (e) { console.error(e.message); process.exitCode = 1; }
  }
}
