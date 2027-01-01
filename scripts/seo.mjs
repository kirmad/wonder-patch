// Gives every article, family, game and printable its own plain page, so search engines and links can reach it.
// The app keeps its pages behind "#", which search engines ignore. Usage: node scripts/seo.mjs <built site folder>
// Nothing here is committed: the deploy workflow runs it on the finished copy of the site.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { GAMES, DRAW, PRINT, TEACH } from './seo-words.mjs';

const root = path.resolve(import.meta.dirname, '..'), out = path.resolve(process.argv[2] || '');
if (!process.argv[2] || out === root || !fs.existsSync(path.join(out, 'index.html'))) { console.error('Usage: node scripts/seo.mjs <built site folder>'); process.exit(2); }
const SITE = `https://${process.env.SITE_DOMAIN || 'wonderpatch.org'}`;
// Lets Bing and others check that page updates really come from this site. It is meant to be public.
export const INDEXNOW_KEY = '5f1c7d1e0a7b4c3c9d2be6c84a90f3d7';

/* Load the same data the app uses. */
const parts = {};
const app = vm.createContext({ console, localStorage: { getItem: () => null }, matchMedia: () => ({ matches: false }), navigator: {}, addEventListener() {}, document: { documentElement: { dataset: {} }, querySelector: () => null, addEventListener() {} } });
vm.runInContext('window = globalThis', app);
const run = f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8').replace(/^\uFEFF/, ''), app, { filename: f });
['data.js', 'topics.js', 'tree-data.js', 'levels-index.js', 'js/art.js', 'play.js', 'play-topics.js', 'draw-art.js', 'draw.js', 'print.js', 'print-topics.js', 'teach.js'].forEach(run);
const { CRITTERS: animals, PATCH_TOPICS: topics, PATCH_SUBJECTS: subjects, PATCH_TREE: tree, PATCH_TOPIC_FILES: files } = app;
const { icon, pocket, lines } = app.WP.art;
app.PATCH_TOPIC_ADD = (slot, data) => { parts.last = data; };
const loaded = files.parts.map(k => { run(`topics-data/${k}.js`); return parts.last; });
const levels = {};
app.PATCH_LEVELS_ADD = (key, data) => Object.assign(levels, data);
for (const k of new Set(Object.values(app.PATCH_LEVELS_FILES))) run(`levels-data/${k}.js`);

/* Small helpers */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const abs = p => SITE + p.split('/').map(encodeURIComponent).join('/');
const clip = (s, n) => { s = s.replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const t = s.slice(0, n - 1); return t.slice(0, t.lastIndexOf(' ')).replace(/[,;:.]$/, '') + '…'; };
// Whole sentences where they fit, so descriptions do not stop halfway.
const sentences = (list, n) => { let s = ''; for (const x of list.filter(Boolean)) { if (s && s.length + x.length + 1 > n) break; s += (s ? ' ' : '') + x; } return clip(s, n); };
const HOMES = { animals: 'animals', plants: 'plants', science: 'science', 'my-body-and-feelings': 'body', 'people-and-history': 'history', 'our-world': 'world' };
const CHAPTERS = { body: 'Body', habitat: 'Home', food: 'Food', life: 'Growing up', fun: 'Wow!' };
const DIET = { herbivore: 'Plants (herbivore)', carnivore: 'Other animals (carnivore)', omnivore: 'Plants and animals (omnivore)' };

/* Pages and their place in the tree */
const pages = new Map(), nodeOf = new Map(), parent = new Map(), nodes = [];
for (const a of animals) pages.set('animal/' + a.id, { kind: 'animal', id: a.id, name: a.name, r: a, url: `/animals/${a.id}/`, app: `/#/animal/${a.id}` });
topics.forEach((t, i) => pages.set('topic/' + t.id, { kind: 'topic', id: t.id, name: t.name, r: { ...t, ...loaded[files.files[i][0]][t.id] }, url: `/${t.subject === 'dinosaurs' ? 'dinosaurs' : 'topics'}/${t.id}/`, app: `/#/topic/${t.id}` }));
const nodeUrl = n => { const p = n.path.join('/'); return !p ? '/' : p === 'animals' ? '/animals/' : p === 'science/dinosaurs-and-fossils' ? '/dinosaurs/' : `/explore/${p}/`; };
(function visit(n, up) {
  nodes.push(n); if (up) parent.set(n, up);
  n.own = (n.pages || []).map(p => pages.get(p.kind + '/' + p.id)).filter(Boolean);
  n.own.forEach(p => nodeOf.set(p, n));
  (n.children || []).forEach(c => visit(c, n));
})(tree, null);
const all = [...pages.values()], lineage = n => { const l = []; for (; n; n = parent.get(n)) l.unshift(n); return l; };
const under = n => [...n.own, ...(n.children || []).flatMap(under)];
const homeOf = n => HOMES[n?.path[0]] || 'all';
const lost = all.filter(p => !nodeOf.has(p)); if (lost.length) throw new Error(`No place in the tree: ${lost.slice(0, 5).map(p => p.id)}`);

/* One page */
const made = [];
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const head = ({ url, title, description, image, type = 'website', data = [] }) => `<title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${abs(url)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta property="og:site_name" content="Wonder Patch"><meta property="og:type" content="${type}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${abs(url)}"><meta property="og:image" content="${abs(image || '/images/site/social.png')}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/images/site/icon.svg" type="image/svg+xml"><link rel="icon" href="/images/site/icon-192.png" sizes="192x192" type="image/png"><link rel="apple-touch-icon" href="/images/site/icon-180.png">
  ${data.map(ld).join('\n  ')}`;
function write(url, html) { const f = path.join(out, ...url.split('/').filter(Boolean), 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }
const FOOT = `<footer><a href="/animals/">Animals</a><a href="/dinosaurs/">Dinosaurs</a><a href="/games/">Games</a><a href="/draw/">Draw</a><a href="/printables/">Printables</a><a href="/all-pages/">All pages</a><a href="/about/">About</a><a href="/#/credits">Credits</a></footer>`;
function page({ url, title, description, subject = 'all', trail = [], here, main, image, pictures = [], type, data = [], index = true }) {
  if (made.some(m => m.url === url)) throw new Error('Two pages at ' + url);
  const crumbs = [['/', 'Home'], ...trail, [url, here]];
  const list = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([u, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(u) })) };
  write(url, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  ${head({ url, title, description, image, type, data: [list, ...data] })}
  <link rel="stylesheet" href="/css/trail.css"><link rel="stylesheet" href="/css/patch.css"><link rel="stylesheet" href="/css/rooms.css"><link rel="stylesheet" href="/css/page.css">
</head>
<body data-subject="${subject}">
  <a class="skip" href="#main">Skip to the page</a>
  <header class="bar"><a class="brand" href="/" aria-label="Wonder Patch home">${pocket()}<span>Wonder Patch</span></a>
    <nav class="menu" aria-label="Main"><a href="/#/map">${icon('map')}<span>Map</span></a><a href="/games/">${icon('games')}<span>Games</span></a><a href="/draw/">${icon('draw')}<span>Draw</span></a><a href="/printables/">${icon('make')}<span>Print</span></a></nav></header>
  <nav class="trail" aria-label="You are here"><ol>${crumbs.slice(0, -1).map(([u, n], i) => `<li><a href="${u}">${i ? '' : icon('home')}<span>${esc(n)}</span></a></li>`).join('')}<li><b aria-current="page">${pocket('tiny')}<span>${esc(here)}</span></b></li></ol></nav>
  <main id="main" tabindex="-1">${main}</main>
  ${FOOT}
</body>
</html>
`);
  made.push({ url, index, pictures: [...new Set([image, ...pictures].filter(Boolean))] });
}
const top = (title, text, subject, extra = '') => `<div class="flood shelf-top">${lines(subject)}<div class="wrap"><h1>${esc(title)}</h1><p class="what">${esc(text)}</p>${extra}</div></div>`;
const hook = p => p.r.summary || p.r.sections?.fun?.[0] || '';
const win = (r, s) => `<span class="win${r.photo?.kind && r.photo.kind !== 'photo' ? ' paper' : ''}" data-subject="${s}" aria-hidden="true">${r.photo ? `<img src="/${esc(r.photo.src)}" alt="" loading="lazy" decoding="async">` : `<i>${esc(r.emoji || '')}</i>`}</span>`;
const rows = list => `<ul class="rows">${list.map(p => { const s = homeOf(nodeOf.get(p)); return `<li class="row-item" data-subject="${s}"><a href="${p.url}">${win(p.r, s)}<span><b>${esc(p.name)}</b><small>${esc(hook(p))}</small></span></a></li>`; }).join('')}</ul>`;
const makes = list => `<div class="makes">${list.map(([href, label, hint]) => `<a href="${href}">${icon('make')}<span><b>${esc(label)}</b><small>${esc(hint)}</small></span></a>`).join('')}</div>`;
const publisher = { '@type': 'Organization', name: 'Wonder Patch', url: SITE + '/', logo: abs('/images/site/icon-512.png') };

/* Articles */
const question = /^(what|why|how|who|where|when|which|do|does|is|are|can)\b|\?$/i;
function articleTitle(p) {
  const n = p.name;
  if (question.test(n)) return `${n}${n.endsWith('?') ? '' : ':'} ${n.endsWith('?') ? 'Facts' : 'facts'} for kids | Wonder Patch`;
  return `${n} facts for kids | Wonder Patch`;
}
for (const p of all) {
  const { r, kind, id } = p, n = nodeOf.get(p), subject = homeOf(n), image = r.photo && '/' + r.photo.src;
  const names = kind === 'animal' ? CHAPTERS : Object.fromEntries((subjects.find(s => s.id === r.subject)?.chapters || Object.keys(r.sections).map((key, i) => ({ key, label: `Part ${i + 1}` }))).map(c => [c.key, c.label]));
  const chapters = (secs, h) => Object.keys(names).filter(k => secs?.[k]?.length).map(k => `<${h}>${esc(names[k])}</${h}><p>${secs[k].map(esc).join(' ')}</p>`).join('');
  const facts = kind === 'animal' ? [['Size', `${r.size}, ${r.sizeCompare}`], ['Lives in', r.where.join(', ')], ['Eats', DIET[r.diet] || r.diet]] : (r.facts || []).map(f => [f.label, f.value]);
  const more = levels[id] || {}, words = { ...more[3]?.words, ...more[2]?.words, ...r.words };
  const ph = r.photo, drawn = ph?.kind && ph.kind !== 'photo';
  const credit = ph ? `${drawn ? '<b>This is a picture someone made, not a photo.</b> ' : ''}${drawn ? 'Picture' : 'Photo'}: ${esc(ph.creator || ph.artist)}, ${ph.licenseUrl ? `<a href="${esc(ph.licenseUrl)}" rel="license noopener">${esc(ph.license)}</a>` : esc(ph.license)}${/^https?:/.test(ph.source || '') ? ` (<a href="${esc(ph.source)}" rel="noopener">source</a>)` : ''}` : '';
  const kinds = (kind === 'animal' ? app.PatchPrint.kinds : app.PatchTopicPrint.kinds).filter(k => !['strip', 'cite'].includes(k.id));
  const kin = [...(r.related || []).map(x => pages.get('topic/' + x)), ...n.own.filter(x => x !== p && x.r.sub && x.r.sub === r.sub), ...n.own.slice(n.own.indexOf(p) + 1), ...n.own].filter(x => x && x !== p);
  const next = [...new Set(kin)].slice(0, 6);
  const description = sentences([hook(p), ...Object.values(r.sections).flat().filter(s => s !== hook(p))], 155);
  const level = (k, name, text) => more[k] ? `<details class="deeper"><summary><b>${name}</b><small>${text}</small></summary>${chapters(more[k].sections, 'h3')}${more[k].howWeKnow?.length ? `<h3>How we know</h3><p>${more[k].howWeKnow.map(esc).join(' ')}</p>` : ''}${more[k].openQuestion ? `<h3>Still a mystery</h3><p>${esc(more[k].openQuestion)}</p>` : ''}</details>` : '';
  const sources = [...new Map([...(r.sources || []), ...(more[2]?.sources || []), ...(more[3]?.sources || [])].filter(s => /^https?:/.test(s.url)).map(s => [s.url, s])).values()];
  page({
    url: p.url, title: articleTitle(p), description, subject, here: p.name, image, type: 'article',
    trail: lineage(n).slice(1).map(x => [nodeUrl(x), x.name]),
    data: [{
      '@context': 'https://schema.org', '@type': ['Article', 'LearningResource'], headline: clip(p.name, 110), description, url: abs(p.url), inLanguage: 'en', isAccessibleForFree: true,
      learningResourceType: 'Article', audience: { '@type': 'EducationalAudience', educationalRole: 'student' }, license: 'https://creativecommons.org/licenses/by/4.0/', author: publisher, publisher,
      ...(image ? { image: { '@type': 'ImageObject', contentUrl: abs(image), creditText: String(ph.creator || ph.artist), creator: { '@type': /wonder patch/i.test(ph.artist) ? 'Organization' : 'Person', name: String(ph.creator || ph.artist) }, ...(ph.licenseUrl ? { license: ph.licenseUrl } : {}), ...(/^https?:/.test(ph.source || '') ? { acquireLicensePage: ph.source } : {}) } } : {})
    }],
    main: `<article><header class="flood cover">${lines(subject)}<div class="cover-in"><div class="title-side"><h1>${esc(p.name)}</h1><p class="what">${esc(hook(p))}</p>
        <div class="row"><a class="btn dark big" href="${p.app}">${icon('hear')}Hear it and play</a></div></div>
        <figure>${ph ? `<img class="pic${drawn ? ' whole' : ''}" src="${esc(image)}" alt="${esc(drawn ? `Picture of ${p.name}` : p.name)}" fetchpriority="high">` : `<span class="pic">${esc(r.emoji)}</span>`}</figure></div></header>
      ${credit ? `<div class="wrap under-cover"><p class="credit">${credit}</p></div>` : ''}
      <div class="wrap page-body"><div class="page-text">${chapters(r.sections, 'h2')}
        ${r.tryIt ? `<h2>Try it</h2><p>${esc(r.tryIt)}</p>` : ''}
        ${more[2] || more[3] ? `<h2>Want to know more?</h2>${level(2, 'Investigator', 'More detail, for confident readers')}${level(3, 'Expert', 'The full story, for older readers')}` : ''}</div>
        <aside>${facts.length ? `<div class="facts"><h2>Quick facts</h2><dl>${facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>` : ''}
        ${Object.keys(words).length ? `<div class="facts"><h2>New words</h2><dl>${Object.entries(words).map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>` : ''}</aside></div>
      <section class="wrap block"><h2>${esc(question.test(p.name) ? 'Quick quiz' : `${p.name} quiz`)}</h2><ol class="page-quiz">${r.quiz.map(q => `<li><b>${esc(q.q)}</b><ul>${q.choices.map(c => `<li>${esc(c)}</li>`).join('')}</ul><details><summary>See the answer</summary><p>${esc(q.choices[q.answer])}. ${esc(q.why)}</p></details></li>`).join('')}</ol>
        <p><a class="btn" href="/#/${kind === 'animal' ? 'quiz' : 'topic-quiz'}/${id}">${icon('star')}Play the quiz and win a sticker</a></p></section></article>
      <section class="wrap block"><h2>Free printables</h2>${makes([...kinds.map(k => [`/#/${kind === 'animal' ? 'print' : 'print-topic'}/${id}/${k.id}`, k.label, k.hint]), ...(ph?.outline ? [[`/#/color/${id}`, 'Coloring page', 'Print it and color it in']] : [])])}</section>
      <section class="wrap block"><h2>Read next</h2>${rows(next)}<p><a class="btn" href="${nodeUrl(n)}">See all of ${esc(n.name)}</a></p></section>
      ${sources.length ? `<details class="wrap sources"><summary>Where these facts come from</summary><ul>${sources.map(s => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title || s.url)}</a></li>`).join('')}</ul></details>` : '<div class="wrap sources"></div>'}`
  });
}

/* Families and subjects */
for (const n of nodes) {
  if (!n.path.length) continue;
  const list = under(n), subject = homeOf(n), g = n.levels?.[0] || {}, pic = list.find(p => p.r.photo && p.id === n.start?.id) || list.find(p => p.r.photo);
  const dino = n.path[1] === 'dinosaurs-and-fossils', kids = n.children || [];
  const plain = n.path.join('/') === 'animals' ? 'Animals for kids: facts, pictures and quizzes' : dino && n.path.length === 2 ? 'Dinosaurs for kids: facts, pictures and printables' : `${n.name} for kids: facts and pictures`;
  page({
    url: nodeUrl(n), title: `${plain} | Wonder Patch`, here: n.name, subject, image: pic && '/' + pic.r.photo.src,
    description: sentences([n.description || g.what, `Explore ${list.length} free pages with pictures, quizzes and printables.`, g.surprise], 155),
    trail: lineage(n).slice(1, -1).map(x => [nodeUrl(x), x.name]),
    data: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: n.name, url: abs(nodeUrl(n)), inLanguage: 'en', isAccessibleForFree: true, publisher }],
    main: `${top(n.name, n.description || g.what || '', subject, `<div class="row"><a class="btn dark big" href="/#/explore/${n.path.join('/')}">Explore ${esc(n.name)}</a></div>`)}
      ${g.spot || g.shared || g.surprise ? `<section class="wrap block page-guide">${[['How to spot them', g.spot], ['What they share', g.shared], ['Surprise!', g.surprise], ['Wonder about it', g.wonder]].filter(x => x[1]).map(([a, b]) => `<div><h2>${a}</h2><p>${esc(b)}</p></div>`).join('')}</section>` : ''}
      ${kids.length ? `<section class="wrap block"><h2>Choose a group</h2><ul class="rows">${kids.map(k => { const l = under(k), f = l.find(p => p.id === k.start?.id) || l.find(p => p.r.photo) || l[0]; return `<li class="row-item"><a href="${nodeUrl(k)}">${f ? win(f.r, homeOf(k)) : ''}<span><b>${esc(k.name)}</b><small>${esc(k.description || '')} ${l.length} pages.</small></span></a></li>`; }).join('')}</ul></section>` : ''}
      ${n.own.length ? `<section class="wrap block"><h2>${kids.length ? 'More pages' : `All ${n.own.length} pages`}</h2>${rows([...n.own].sort((a, b) => a.name.localeCompare(b.name)))}</section>` : ''}
      ${n.sources?.length ? `<details class="wrap sources"><summary>Where these facts come from</summary><ul>${n.sources.map(([t, u]) => `<li><a href="${esc(u)}" rel="noopener">${esc(t)}</a></li>`).join('')}</ul></details>` : '<div class="wrap sources"></div>'}`
  });
}

/* Games and drawing */
const shelf = list => `<ul class="shelf">${list.map(([href, label, hint, art]) => `<li class="toy"><a href="${href}"><span class="toy-art"><span class="toy-box">${art}</span></span><span class="toy-name"><b>${esc(label)}</b><small>${esc(hint)}</small></span></a></li>`).join('')}</ul>`;
const LENS = '<svg viewBox="0 0 48 48" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="20" cy="20" r="14" fill="#fff"/><path d="M30 30l13 13M15 17c2-7 11-6 10 0-1 4-5 3-5 7M20 28.500h.1"/></svg>';
const shot = name => fs.existsSync(path.join(root, 'images', 'site', name)) ? `/images/site/${name}` : undefined;
const games = [{ id: 'guess-who', label: 'Guess who?', hint: 'Name the animal in a zoomed-in photo.', icon: LENS, app: '/#/game' }, ...app.PatchPlay.games.map(g => ({ ...g, id: g.id, label: g.label, hint: g.hint, icon: g.icon, app: `/#/games/${g.id}` })), ...app.PatchTopicPlay.games.map(g => ({ id: g.id, label: g.label, hint: g.hint, icon: g.icon, app: `/#/topic-games/${g.id}` }))];
if (animals.filter(a => a.sound?.src).length >= 4 && !games.some(g => g.id === 'sounds')) throw new Error('The sound game went missing');
for (const g of games) if (!GAMES[g.id]) throw new Error(`Add words for the game "${g.id}" to scripts/seo-words.mjs`);
const gameList = l => shelf(l.map(g => [`/games/${g.id}/`, g.label, g.hint, g.icon]));
page({
  url: '/games/', here: 'Games', subject: 'games', title: 'Free learning games for kids: animals, science and words | Wonder Patch', image: shot('game-pairs.jpg'),
  description: `Play ${games.length} free learning games for kids: memory match, animal quizzes, jigsaws, word games and more. No ads, no sign-up and nothing to download.`,
  main: `${top('Free learning games for kids', `${games.length} games about animals, science, words and more. No ads, no sign-up and nothing to download.`, 'games')}<div class="wrap"><section class="block"><h2>Animal games</h2>${gameList(games.filter(g => !g.app.includes('topic-games')))}</section><section class="block"><h2>Science, word and thinking games</h2>${gameList(games.filter(g => g.app.includes('topic-games')))}</section><section class="block"><h2>Like making things?</h2><div class="row"><a class="btn" href="/draw/">${icon('draw')}Drawing and coloring</a><a class="btn" href="/printables/">${icon('make')}Free printables</a></div></section></div>`
});
for (const g of games) {
  const w = GAMES[g.id], image = shot(`game-${g.id}.jpg`);
  page({
    url: `/games/${g.id}/`, here: g.label, subject: 'games', trail: [['/games/', 'Games']], image, title: `${w.title} | Wonder Patch`,
    description: sentences([g.hint, `A free online game for kids with no ads and no sign-up.`, w.learn], 155),
    data: [{ '@context': 'https://schema.org', '@type': ['LearningResource', 'Game'], name: g.label, description: g.hint, url: abs(`/games/${g.id}/`), inLanguage: 'en', isAccessibleForFree: true, learningResourceType: 'Game', audience: { '@type': 'EducationalAudience', educationalRole: 'student' }, publisher, ...(image ? { image: abs(image) } : {}) }],
    main: `${top(g.label, `${w.title}. ${g.hint}`, 'games', `<div class="row"><a class="btn dark big" href="${g.app}">${icon('games')}Play now</a></div>`)}
      <div class="wrap page-body"><div class="page-text"><h2>How to play</h2><ol>${w.how.map(x => `<li>${esc(x)}</li>`).join('')}</ol><h2>What it helps with</h2><p>${esc(w.learn)}</p><h2>Good to know</h2><p>It’s free, with no ads and no sign-up. It works on phones, tablets and computers.</p></div>
      ${image ? `<a class="page-shot" href="${g.app}"><img src="${image}" alt="The ${esc(g.label)} game on screen" width="960" height="720"></a>` : ''}</div>
      ${image ? '<p class="wrap credit page-note">Photos in this preview are credited on the <a href="/#/credits">credits page</a>.</p>' : ''}
      <section class="wrap block"><h2>More games</h2>${gameList([...games.slice(games.indexOf(g) + 1), ...games].filter(x => x !== g).slice(0, 4))}</section>`
  });
}
const draws = app.PatchDraw.activities, art = app.PatchDrawArt;
for (const d of draws) if (!DRAW[d.id]) throw new Error(`Add words for the drawing activity "${d.id}" to scripts/seo-words.mjs`);
page({
  url: '/draw/', here: 'Draw', subject: 'draw', title: 'Free online drawing and coloring for kids | Wonder Patch', image: shot('draw-color.jpg'),
  description: 'Color, trace, connect the dots, follow easy drawing steps and practice letters. Free online drawing for kids, with pages to print. No ads, no sign-up.',
  main: `${top('Drawing and coloring for kids', 'Color, trace, join the dots or make your own art, on the screen or on paper.', 'draw')}<div class="wrap"><section class="block"><h2>Things to draw</h2>${shelf(draws.map(d => [`/draw/${d.id}/`, d.label, d.hint, d.icon]))}</section></div>`
});
const coloring = '/printables/coloring-pages/';
const gallery = mode => `<ul class="page-gallery">${art.map(a => `<li><a href="${mode ? `/#/draw/${mode}/${a.id}` : `${coloring}${a.id}/`}"><img src="${coloring}${a.id}.svg" alt="${esc(a.name)} ${mode ? 'picture' : 'coloring page'}" loading="lazy" width="200" height="200"><b>${esc(a.name)}</b></a></li>`).join('')}</ul>`;
for (const d of draws) {
  const w = DRAW[d.id], image = shot(`draw-${d.id}.jpg`);
  page({
    url: `/draw/${d.id}/`, here: d.label, subject: 'draw', trail: [['/draw/', 'Draw']], image, title: `${w.title} | Wonder Patch`, description: sentences([w.text, 'Free, with no ads and no sign-up.', 'Works on phones, tablets and computers.'], 155),
    data: [{ '@context': 'https://schema.org', '@type': 'LearningResource', name: d.label, description: w.text, url: abs(`/draw/${d.id}/`), inLanguage: 'en', isAccessibleForFree: true, learningResourceType: 'Activity', publisher, ...(image ? { image: abs(image) } : {}) }],
    main: `${top(d.label, w.text, 'draw', `<div class="row"><a class="btn dark big" href="/#/draw/${d.id}">${icon('draw')}Start</a></div>`)}<div class="wrap page-body"><div class="page-text"><h2>How it works</h2><p>${esc(d.hint)}</p><p>It’s free, with no ads and no sign-up.</p></div>${image ? `<a class="page-shot" href="/#/draw/${d.id}"><img src="${image}" alt="${esc(d.label)} on screen" width="960" height="720"></a>` : ''}</div>
      ${['letters', 'free'].includes(d.id) ? '' : `<section class="wrap block"><h2>Choose a picture</h2>${gallery(d.id)}</section>`}<section class="wrap block"><h2>More to draw</h2>${shelf(draws.filter(x => x !== d).slice(0, 4).map(x => [`/draw/${x.id}/`, x.label, x.hint, x.icon]))}</section>`
  });
}

/* Printables */
const coords = d => typeof d === 'string' ? d : 'M' + d.map(p => Array.isArray(p) ? p.join(' ') : `${p.x} ${p.y}`).join('L');
fs.mkdirSync(path.join(out, ...coloring.split('/').filter(Boolean)), { recursive: true });
for (const a of art) {
  const size = [320, 320];
  const body = a.strokes.map(s => `<path d="${coords(s.d)}"${s.closed ? ' fill="#fff"' : ''}/>`).join('');
  fs.writeFileSync(path.join(out, 'printables', 'coloring-pages', a.id + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size[0]} ${size[1]}" width="${size[0]}" height="${size[1]}"><title>${esc(a.name)} coloring page by Wonder Patch</title><rect width="100%" height="100%" fill="#fff"/><g fill="none" stroke="#16243b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>\n`);
}
const teach = app.PatchTeach.items;
page({
  url: '/printables/', here: 'Printables', title: 'Free printables for kids: coloring, word searches and more | Wonder Patch',
  description: 'Free printables for kids: coloring pages, word searches, quizzes, puppets, fact cards and reading passages about animals, dinosaurs and science.',
  main: `${top('Free printables for kids', 'Coloring pages, word searches, quizzes, puppets and more. Print them or save them as PDFs. No sign-up.', 'all')}
    <section class="wrap block"><h2>Print and play</h2>${makes([[coloring, 'Coloring pages', `${art.length} original pictures to print or color on screen`], ...Object.values(PRINT).map(k => [`/printables/${k.slug}/`, k.name, k.text])])}</section>
    <section class="wrap block"><h2>For teachers and families</h2>${makes(teach.map(t => [`/printables/${t.id}/`, t.label, t.hint]))}</section>
    <section class="wrap block"><h2>A few to start with</h2>${gallery()}</section>`
});
page({
  url: coloring, here: 'Coloring pages', subject: 'draw', trail: [['/printables/', 'Printables']], title: 'Free coloring pages for kids to print or color online | Wonder Patch',
  description: `${art.length} free, original coloring pages for kids: animals, a dinosaur, a rocket, a train and more. Print them or color them online. No sign-up.`, pictures: art.map(a => `${coloring}${a.id}.svg`),
  main: `${top('Free coloring pages', 'Choose a picture to print, or color it right here on the screen.', 'draw')}<section class="wrap block"><h2 class="sr">Pictures</h2>${gallery()}</section>
    <section class="wrap block"><h2>More ways to use these pictures</h2><div class="row">${['copy-color', 'dots', 'trace', 'steps', 'mirror'].map(d => `<a class="btn" href="/draw/${d}/">${esc(draws.find(x => x.id === d).label)}</a>`).join('')}</div></section>`
});
for (const a of art) {
  const about = pages.get('animal/' + a.topicId) || pages.get('topic/' + a.topicId), svg = `${coloring}${a.id}.svg`;
  page({
    url: `${coloring}${a.id}/`, here: a.name, subject: 'draw', trail: [['/printables/', 'Printables'], [coloring, 'Coloring pages']], title: `${a.name} coloring page: free to print | Wonder Patch`, pictures: [svg],
    description: sentences([`A free ${a.name.toLowerCase()} coloring page for kids to print or color online.`, 'You can also trace it, join the dots or draw it step by step.'], 155),
    data: [{ '@context': 'https://schema.org', '@type': 'LearningResource', name: `${a.name} coloring page`, url: abs(`${coloring}${a.id}/`), image: abs(svg), inLanguage: 'en', isAccessibleForFree: true, learningResourceType: 'Coloring page', license: 'https://creativecommons.org/licenses/by/4.0/', publisher }],
    main: `${top(`${a.name} coloring page`, 'Print it and use crayons, or color it on the screen.', 'draw', `<div class="row"><a class="btn dark big" href="/#/draw/color/${a.id}">${icon('draw')}Color or print it</a></div>`)}
      <div class="wrap block page-sheet"><img src="${svg}" alt="${esc(a.name)} coloring page, a black and white outline to color in"></div>
      <section class="wrap block"><h2>More to do with this picture</h2>${makes(['copy-color', 'dots', 'trace', 'steps', 'mirror'].map(d => { const x = draws.find(y => y.id === d); return [`/#/draw/${d}/${a.id}`, x.label, x.hint]; }))}</section>
      ${about ? `<section class="wrap block"><h2>Read about it</h2>${rows([about])}</section>` : ''}<section class="wrap block"><h2>More coloring pages</h2>${gallery()}</section>`
  });
}
const leaves = nodes.filter(n => n.own.length);
for (const [kind, k] of Object.entries(PRINT)) {
  const groups = leaves.map(n => [n, n.own.filter(p => !k.only || p.kind === k.only).sort((a, b) => a.name.localeCompare(b.name))]).filter(g => g[1].length), total = groups.reduce((s, g) => s + g[1].length, 0);
  page({
    url: `/printables/${k.slug}/`, here: k.name, trail: [['/printables/', 'Printables']], title: `${k.title} | Wonder Patch`, image: shot(`print-${kind}.jpg`),
    description: sentences([k.text, `Choose from ${total.toLocaleString('en-US')} free sheets to print or save as PDF. No sign-up.`], 158),
    data: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: k.name, description: k.text, url: abs(`/printables/${k.slug}/`), inLanguage: 'en', isAccessibleForFree: true, publisher }],
    main: `${top(k.title, k.text, 'all')}<div class="wrap page-body"><div class="page-text"><h2>How to print one</h2><ol><li>Choose a group, then an animal or topic.</li><li>Tap “Print or save PDF”.</li></ol><p>There are ${total.toLocaleString('en-US')} to choose from. They’re free, with no sign-up.</p></div>${shot(`print-${kind}.jpg`) ? `<div class="page-shot"><img src="${shot(`print-${kind}.jpg`)}" alt="Example of a printable: ${esc(k.name.toLowerCase())}" width="960" height="720"></div>` : ''}</div>
      <section class="wrap block"><h2>Choose a group</h2>${groups.map(([n, l]) => `<details class="page-group"><summary><b>${esc(n.name)}</b><small>${l.length}</small></summary><ul>${l.map(p => `<li><a href="/#/${p.kind === 'animal' ? 'print' : 'print-topic'}/${p.id}/${kind}">${esc(p.name)}</a></li>`).join('')}</ul></details>`).join('')}</section>
      <section class="wrap block"><h2>More printables</h2>${makes([[coloring, 'Coloring pages', 'Print them or color on screen'], ...Object.entries(PRINT).filter(x => x[0] !== kind).slice(0, 5).map(([, x]) => [`/printables/${x.slug}/`, x.name, x.text])])}</section>`
  });
}
for (const t of teach) {
  if (!TEACH[t.id]) throw new Error(`Add words for "${t.id}" to scripts/seo-words.mjs`);
  page({
    url: `/printables/${t.id}/`, here: t.label, trail: [['/printables/', 'Printables']], title: `${TEACH[t.id]} | Wonder Patch`, description: sentences([`${t.hint}.`, 'Free to print or save as a PDF, for home or the classroom.', 'No sign-up needed.'], 155),
    main: `${top(TEACH[t.id], `${t.hint}.`, 'all', `<div class="row"><a class="btn dark big" href="/#/teach/${t.id}">${icon('make')}Open and print</a></div>`)}<div class="wrap page-body"><div class="page-text"><h2>How to use it</h2><p>Open it, then tap “Print or save PDF”. It’s free for home and classroom use, with no sign-up.</p></div></div><section class="wrap block"><h2>More for teachers and families</h2>${makes(teach.filter(x => x !== t).map(x => [`/printables/${x.id}/`, x.label, x.hint]))}</section>`
  });
}

/* About, index and the "not found" page */
page({
  url: '/about/', here: 'About', title: 'About Wonder Patch: a free learning site for curious kids', description: 'Wonder Patch is a free site where children explore animals, dinosaurs, science and history. No ads, no accounts and no tracking. Learn how it is made.',
  main: `${top('About Wonder Patch', 'A free place for curious kids to explore by themselves.', 'all')}<div class="wrap page-body"><div class="page-text">
    <h2>What’s here</h2><p>${animals.length} animals and ${topics.length.toLocaleString('en-US')} topics in science, dinosaurs, plants, history, people, places, health, art and technology. There are pictures on every page, quizzes, ${games.length} games, drawing activities and free printables. Many pages have three reading levels, and there is a Spanish version inside the app.</p>
    <h2>Safe for children</h2><p>There are no ads, accounts, comments or tracking. Stickers and settings stay in your own browser. Some links, such as sources and photo credits, lead to other websites.</p>
    <h2>How the pages are made</h2><p>The articles are written with AI and checked against sources by a second AI pass. No subject expert, teacher or native Spanish speaker has reviewed them all, so mistakes are possible. Sources are listed on topic pages.</p>
    <p>Most photos come from Wikimedia Commons under free licenses, with credit on each page. Many dinosaur pictures are original drawings that color the bones scientists have found and dash the parts that are guesses.</p>
    <h2>Found a mistake?</h2><p>Please <a href="https://github.com/kirmad/wonder-patch/issues" rel="noopener">tell us on GitHub</a>. The articles are free to reuse under <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener">CC BY 4.0</a>. Pictures keep their own licenses.</p></div></div>`
});
page({
  url: '/all-pages/', here: 'All pages', title: 'All pages | Wonder Patch', description: `Every page on Wonder Patch: ${animals.length} animals, ${topics.length} topics, games, drawing activities and printables for kids.`,
  main: `${top('All pages', 'Everything on Wonder Patch, by group.', 'all')}<div class="wrap block"><h2>Play and make</h2><p class="row"><a class="btn" href="/games/">Games</a><a class="btn" href="/draw/">Draw</a><a class="btn" href="/printables/">Printables</a></p>${leaves.map(n => `<details class="page-group"><summary><b>${esc(n.name)}</b><small>${n.own.length}</small></summary><p><a href="${nodeUrl(n)}">About ${esc(n.name)}</a></p><ul>${[...n.own].sort((a, b) => a.name.localeCompare(b.name)).map(p => `<li><a href="${p.url}">${esc(p.name)}</a></li>`).join('')}</ul></details>`).join('')}</div>`
});
page({ url: '/404-page/', here: 'Lost', title: 'Page not found | Wonder Patch', description: 'That page is not here.', index: false, main: `<div class="flood lost">${lines('all')}<div class="wrap">${pocket()}<div><h1>That page wandered off</h1><p class="what">Let’s find something else.</p><div class="row"><a class="btn dark big" href="/">${icon('home')}Go home</a><a class="btn big" href="/all-pages/">All pages</a></div></div></div></div>` });
fs.renameSync(path.join(out, '404-page', 'index.html'), path.join(out, '404.html')); fs.rmdirSync(path.join(out, '404-page'));
fs.writeFileSync(path.join(out, '404.html'), fs.readFileSync(path.join(out, '404.html'), 'utf8').replace(/\s*<link rel="canonical"[^>]*>/, '').replace('content="index, follow, max-image-preview:large"', 'content="noindex"').replace(/\s*<script type="application\/ld\+json">.*?<\/script>/g, ''));

/* The home page keeps the app, and gains a description, social preview and links to the plain pages. */
const homeFile = path.join(out, 'index.html'); let home = fs.readFileSync(homeFile, 'utf8');
const swap = (from, to) => { if (home.split(from).length !== 2) throw new Error('Home page changed; cannot find ' + from.slice(0, 50)); home = home.replace(from, () => to); };
const homeTitle = home.match(/<title>(.*?)<\/title>/)[1], homeText = `Free learning site for curious kids: ${animals.length} animals, ${topics.length.toLocaleString('en-US')} topics, dinosaurs, science, history, games and printables. No ads, no sign-up.`;
swap(home.match(/<title>.*?<\/title>\s*<meta name="description"[^>]*>\s*<link rel="icon"[^>]*>/s)[0], head({ url: '/', title: homeTitle, description: homeText, data: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Wonder Patch', alternateName: 'wonderpatch.org', url: SITE + '/', inLanguage: 'en', description: homeText, isAccessibleForFree: true, publisher }] }));
swap('<footer><a href="#/grownups">For grown-ups</a>', '<footer><a href="#/grownups">For grown-ups</a><a href="/animals/">Animals</a><a href="/dinosaurs/">Dinosaurs</a><a href="/games/">Games</a><a href="/printables/">Printables</a><a href="/all-pages/">All pages</a><a href="/about/">About</a>');
fs.writeFileSync(homeFile, home);

/* Sitemap and robots */
const listed = made.filter(m => m.index), urls = [{ url: '/', pictures: ['/images/site/social.png'] }, ...listed];
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map(u => `<url><loc>${esc(abs(u.url))}</loc>${u.pictures.map(i => `<image:image><image:loc>${esc(abs(i))}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(out, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);

/* Every link between these pages must lead somewhere. */
const broken = new Set(), known = new Map(), has = u => { if (!known.has(u)) known.set(u, fs.existsSync(path.join(out, ...decodeURIComponent(u).split('/').filter(Boolean), ...(u.endsWith('/') ? ['index.html'] : [])))); return known.get(u); };
for (const m of [...listed, { url: '/' }]) for (const [, u] of fs.readFileSync(path.join(out, ...m.url.split('/').filter(Boolean), 'index.html'), 'utf8').matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) if (u !== '/' && !has(u)) broken.add(`${m.url} -> ${u}`);
if (broken.size) { console.error([...broken].slice(0, 20).join('\n')); throw new Error(`${broken.size} broken links`); }
console.log(`${listed.length} search pages, sitemap with ${urls.length} addresses`);
