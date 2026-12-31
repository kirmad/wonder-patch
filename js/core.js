// Shared parts: saved settings, pages, the tree, levels, speech and small pieces of HTML.
window.WP = window.WP || {};
(() => {
  const { icon, pocket } = WP.art;
  const ROOT = document.documentElement.dataset.root || '';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const slug = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem('patch-' + key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem('patch-' + key, JSON.stringify(value)); } catch { /* private mode */ } }
  };
  const list = (key) => { const v = store.get(key, []); return new Set(Array.isArray(v) ? v : []); };

  // Picture and sound paths in the data start at the site's top folder.
  const fix = m => { for (const k of ['src', 'poster', 'outline']) if (m?.[k] && !/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(m[k])) m[k] = ROOT + m[k]; };
  const records = [...(window.CRITTERS || []), ...(window.PATCH_TOPICS || [])];
  if (ROOT) records.forEach(r => { fix(r.photo); (r.gallery || []).forEach(fix); fix(r.video); fix(r.sound); });

  // Scripts that only some pages need.
  class DataLoadError extends Error {}
  const loading = {};
  function script(src) {
    return loading[src] ??= new Promise((done, fail) => {
      const s = document.createElement('script');
      s.src = src; s.async = false; s.onload = done; s.onerror = () => { delete loading[src]; s.remove(); fail(new DataLoadError('Could not load ' + src)); };
      document.head.append(s);
    });
  }
  const need = (...files) => Promise.all(files.map(f => script(ROOT + f)));

  /* Pages: one shape for animals and topics. */
  const animals = (window.CRITTERS || []).slice().sort((a, b) => a.name.localeCompare(b.name));
  const subjects = window.PATCH_SUBJECTS || [];
  const topics = (window.PATCH_TOPICS || []).slice().sort((a, b) => a.name.localeCompare(b.name));
  const byKey = new Map();
  const groupTitle = t => subjects.find(s => s.id === t.subject)?.groups.find(g => g.id === t.group)?.name || t.familyName || '';
  const page = (r, kind) => ({
    id: r.id, kind, name: r.name, href: `#/${kind}/${encodeURIComponent(r.id)}`, record: r, sticker: kind === 'topic' ? 'topic:' + r.id : r.id,
    line: kind === 'topic' ? r.summary || '' : r.sections?.fun?.[0] || r.sections?.body?.[0] || '', sub: kind === 'topic' ? groupTitle(r) : r.sub || ''
  });
  animals.forEach(a => byKey.set('animal/' + a.id, page(a, 'animal')));
  topics.forEach(t => byKey.set('topic/' + t.id, page(t, 'topic')));
  const pages = [...byKey.values()];
  const getPage = (kind, id) => byKey.get(kind + '/' + id);

  const topicFiles = window.PATCH_TOPIC_FILES;
  const topicOrdinal = new Map((window.PATCH_TOPICS || []).map((t, i) => [t.id, i]));
  const topicData = { en: Object.create(null), es: Object.create(null), search: Object.create(null) };
  window.PATCH_TOPIC_ADD = (slot, data) => Object.assign(topicData[slot], data);
  const topicPart = i => need(`topics-data/${topicFiles.parts[i]}.js`);
  const hasTopicSpanish = id => topicFiles ? topicFiles.files[topicOrdinal.get(id)]?.[1] != null : Object.hasOwn(window.PATCH_TOPICS_ES || {}, id);
  const topicSpanishCount = topicFiles ? topics.filter(t => hasTopicSpanish(t.id)).length : Object.keys(window.PATCH_TOPICS_ES || {}).length;
  async function topicText(p, lang = 'en') {
    if (!topicFiles) return lang === 'es' ? window.PATCH_TOPICS_ES?.[p.id] : p.record;
    const data = topicData[lang], i = topicFiles.files[topicOrdinal.get(p.id)]?.[lang === 'es' ? 1 : 0];
    if (i == null && lang === 'es') return undefined;
    if (i == null) throw new DataLoadError(`Missing topic: ${p.id}`);
    if (!data[p.id]) await topicPart(i);
    const detail = data[p.id];
    if (!detail) throw new DataLoadError(`Missing topic: ${p.id}`);
    if (lang === 'es') return detail;
    const photo = detail.photo && { ...detail.photo };
    if (ROOT) fix(photo);
    return { ...p.record, ...detail, photo };
  }
  const topicSearch = async () => {
    if (!topicFiles) return null;
    await Promise.all(topicFiles.search.map(topicPart));
    return topicData.search;
  };

  const hidden = list('hidden-pictures'), pictures = new Map(animals.map(a => [a.id, { photo: a.photo, gallery: a.gallery }]));
  const applyHidden = a => { const p = pictures.get(a.id), off = hidden.has(a.id); a.photo = off ? null : p.photo; a.gallery = off ? [] : p.gallery; };
  animals.forEach(applyHidden);

  /* The tree. If tree-data.js is missing, a plain one is made from the groups in the data. */
  const HOMES = { animals: 'animals', plants: 'plants', science: 'science', 'my-body-and-feelings': 'body', 'people-and-history': 'history', 'our-world': 'world' };
  function plainTree() {
    const node = (path, name, children = [], own = []) => ({ id: path.at(-1) || 'home', path, name, icon: '', description: '', children, pages: own, count: own.length + children.reduce((n, c) => n + c.count, 0), start: own[0] || children.find(c => c.start)?.start || null, compare: [], links: [], levels: [], sources: [] });
    const names = { fish: 'Fish', sharks: 'Sharks', whales: 'Whales and Dolphins', mammals: 'Mammals', birds: 'Birds', reptiles: 'Reptiles', amphibians: 'Amphibians', bugs: 'Bugs', 'sea-creatures': 'Sea Creatures' };
    const groups = [...new Set(animals.map(a => a.group))].map(g => node(['animals', g], names[g] || g, [], pages.filter(p => p.record.group === g && p.kind === 'animal')));
    const shelf = (home, ids) => ids.map(id => subjects.find(s => s.id === id)).filter(Boolean).map(s => node([home, s.id], s.name, [], pages.filter(p => p.record.subject === s.id)));
    const kids = [node(['animals'], 'Animals', groups)];
    for (const [id, name, ids] of [['plants', 'Plants', ['plants']], ['science', 'Science', ['science', 'earth-and-space', 'dinosaurs-and-fossils', 'dinosaurs', 'technology']], ['my-body-and-feelings', 'My Body and Feelings', ['health-and-feelings']], ['people-and-history', 'People and History', ['history', 'people']], ['our-world', 'Our World', ['places-and-communities', 'celebrations-and-cultures', 'arts-and-music']]]) {
      const s = shelf(id, ids);
      kids.push(s.length === 1 ? node([id], name, [], s[0].pages) : node([id], name, s));
    }
    return node([], 'Wonder Patch', kids);
  }
  const tree = window.PATCH_TREE || plainTree(), nodes = new Map(), nodeOf = new Map();
  (function walk(n, parent) {
    nodes.set(n.path.join('/'), n);
    n.up = parent;
    n.pages.forEach((p, i) => { const own = byKey.get(p.kind + '/' + p.id); if (own) { n.pages[i] = own; nodeOf.set(own, n); } });
    n.children.forEach(c => walk(c, n));
  })(tree, null);
  const nodeAt = path => nodes.get(Array.isArray(path) ? path.join('/') : path);
  const under = n => n.all ??= [...n.pages, ...n.children.flatMap(under)];
  const subjectOf = x => HOMES[(x?.path || nodeOf.get(x)?.path || [])[0]] || 'all';
  const nodeHref = n => n.path.length ? '#/explore/' + n.path.map(encodeURIComponent).join('/') : '#/';
  const lineage = n => { const out = []; for (; n; n = n.up) out.unshift(n); return out; };

  /* What this child has done, kept on this device only. */
  const stickers = list('stickers'), explored = list('explored');
  const showCount = () => $$('[data-sticker-count]').forEach(e => { e.textContent = stickers.size; e.hidden = !stickers.size; });
  const addSticker = (p, level) => {
    stickers.add(p.sticker); store.set('stickers', [...stickers]); showCount();
    if (level > 1) { const all = store.get('level-stickers', {}); all[p.sticker] = [...new Set([...(all[p.sticker] || []), level])]; store.set('level-stickers', all); }
  };
  const markExplored = p => { const k = p.sticker; if (!explored.has(k)) { explored.add(k); store.set('explored', [...explored]); } };
  const seen = p => explored.has(p.sticker) || stickers.has(p.sticker);
  const seenIn = n => under(n).filter(seen).length;

  /* Reading levels. Files load only when a page needs them. */
  const LEVELS = [null, ['Explorer', 'Short, clear sentences', 'Explorador'], ['Investigator', 'How and why it works', 'Investigador'], ['Expert', 'Evidence and big ideas', 'Experto']];
  let level = [1, 2, 3].includes(store.get('level', 1)) ? store.get('level', 1) : 1;
  const levelData = {};
  window.PATCH_LEVELS_ADD = (key, data) => { Object.assign(levelData, data); };
  const levelInfo = id => {
    const v = Object.hasOwn(window.PATCH_LEVELS || {}, id) ? PATCH_LEVELS[id] : null;
    const levels = (Array.isArray(v) ? v : v?.levels || []).map(Number).filter(n => n === 2 || n === 3);
    return { levels: [1, ...levels], file: v?.file || v?.key || window.PATCH_LEVELS_FILES?.[id] };
  };
  const nearest = (have, want) => have.slice().sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || a - b)[0];
  const indexReady = script(ROOT + 'levels-index.js').catch(() => {});
  async function levelText(id, want) {
    await indexReady;
    const { levels, file } = levelInfo(id), use = nearest(levels, want);
    if (use === 1) return { level: 1, levels };
    if (!levelData[id] && file && /^[\w-]+$/.test(file)) await need(`levels-data/${file}.js`).catch(() => {});
    const d = levelData[id]?.[use];
    return d ? { level: use, levels, data: d, science: levelData[id].science } : { level: 1, levels: levels.filter(n => n === 1 || levelData[id]?.[n]) };
  }

  /* Speech. */
  const synth = window.speechSynthesis;
  let speechLang = 'en', run = 0, onStop = null;
  const hush = () => $$('.on,.now').forEach(e => e.classList.remove('on', 'now'));
  function stopSpeech() { run++; synth?.cancel(); hush(); const f = onStop; onStop = null; f?.(); }
  function say(text, rate = .9, hooks = {}) {
    if (!synth) return;
    $$('audio,video').forEach(m => m.pause());
    const u = new SpeechSynthesisUtterance(text), voices = synth.getVoices().filter(v => v.lang.startsWith(speechLang));
    u.voice = voices.find(v => /natural|aria|jenny|samantha/i.test(v.name)) || voices[0] || null;
    u.lang = speechLang === 'es' ? 'es-MX' : 'en-US';
    u.rate = rate; Object.assign(u, hooks); synth.speak(u);
  }
  const cheer = text => { stopSpeech(); say(text, .95); };
  // Reads every .s inside an element, lighting up each sentence and word. more() may supply another element to go on with.
  function readAloud(el, { more, done } = {}) {
    stopSpeech();
    onStop = done;
    const mine = ++run;
    let queue = $$('.s', el);
    const next = i => {
      if (mine !== run) return;
      hush();
      if (i >= queue.length) { const again = more?.(); if (again) { queue = $$('.s', again); return queue.length ? next(0) : stopSpeech(); } return stopSpeech(); }
      const s = queue[i], words = $$('[data-at]', s);
      s.classList.add('on');
      const box = s.getBoundingClientRect();
      if (box.bottom > innerHeight - 110 || box.top < 0) s.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
      say(s.textContent, Number(store.get('speed', .9)) || .9, {
        onboundary(e) { if (mine !== run || (e.name && e.name !== 'word')) return; words.forEach(w => w.classList.remove('now')); words.findLast(w => Number(w.dataset.at) <= e.charIndex)?.classList.add('now'); },
        onend: () => next(i + 1), onerror: () => { if (mine === run) stopSpeech(); }
      });
    };
    next(0);
  }
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Wraps every word for highlighting and turns glossary words into buttons.
  function markText(sentence, glossary = {}) {
    const keys = Object.keys(glossary).sort((a, b) => b.length - a.length);
    const spans = (text, start) => text.replace(/\S+|\s+/g, (t, at) => /\s/.test(t) ? t : `<span data-at="${start + at}">${esc(t)}</span>`);
    if (!keys.length) return spans(sentence, 0);
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?:s|es)?(?![\\p{L}\\p{N}])`, 'giu');
    let html = '', at = 0;
    for (const m of sentence.matchAll(pattern)) {
      const key = keys.find(k => k.toLowerCase() === m[1].toLowerCase());
      html += spans(sentence.slice(at, m.index), at) + `<button type="button" class="word" data-word="${esc(key)}" data-means="${esc(glossary[key])}">${spans(m[0], m.index)}</button>`;
      at = m.index + m[0].length;
    }
    return html + spans(sentence.slice(at), at);
  }

  let opener = null;
  const card = $('#wordCard');
  function closeWord() { if (!card.hidden) { card.hidden = true; if (opener?.isConnected) opener.focus({ preventScroll: true }); } }
  function openWord(b) {
    stopSpeech(); opener = b;
    const { word, means } = b.dataset, es = speechLang === 'es';
    card.lang = speechLang;
    card.innerHTML = `${pocket()}<div><h2>${esc(word)}</h2><p>${esc(means)}</p><div class="row"><button type="button" class="btn" data-say="${esc(`${word}. ${means}`)}">${icon('hear')}${es ? 'Escuchar' : 'Hear it'}</button><button type="button" class="btn dark" id="wordClose">${es ? 'Entendido' : 'Got it'}</button></div></div>`;
    card.hidden = false;
    $('#wordClose').onclick = closeWord; $('#wordClose').focus();
  }

  /* Small pieces of HTML. */
  const hear = (text, label) => synth ? `<button type="button" class="hear" data-say="${esc(text)}" aria-label="${esc(label || 'Hear ' + text)}">${icon('hear')}</button>` : '';
  const pic = (r, eager) => r.photo ? `<img class="pic" src="${esc(r.photo.src)}" alt="${esc(r.name)}" ${eager ? '' : 'loading="lazy" decoding="async"'}>` : `<span class="pic" role="img" aria-label="${esc(r.name)}">${esc(r.emoji || '?')}</span>`;
  // A picture seen through its subject's own window shape. It is decoration next to a written name.
  const win = (r, subject) => `<span class="win${r?.photo?.kind && r.photo.kind !== 'photo' ? ' paper' : ''}" data-subject="${subject}" aria-hidden="true">${r?.photo ? `<img src="${esc(r.photo.src)}" alt="" loading="lazy" decoding="async">` : `<i>${esc(r?.emoji || '')}</i>`}</span>`;
  const web = (url, text) => /^https?:\/\//.test(url || '') ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);
  const creditLine = (kind, m) => `${web(m.source, kind)}: ${esc(m.artist || 'Unknown')}, ${web(m.licenseUrl, m.license)}`;
  const pictureNote = m => {
    if (m.kind === 'illustration' || m.kind === 'drawing') {
      const refs = (m.basedOn || []).map(r => creditLine(r.title || 'Reference', r)).join('; ');
      return `<b>This is a drawing, not a photo.</b> ${creditLine('Drawing', m)}${refs ? `. Based on ${refs}` : ''}`;
    }
    return m.kind && m.kind !== 'photo' ? `<b>This is a picture someone made, not a photo.</b> ${creditLine('Picture', m)}` : creditLine('Photo', m);
  };
  const row = (p, where) => {
    const s = subjectOf(p);
    return `<li class="row-item" data-subject="${s}"><a href="${p.href}">${win(p.record, s)}<span><b>${esc(p.name)}</b>${where ? `<em>${esc(nodeOf.get(p)?.name || '')}</em>` : ''}<small>${esc(p.line)}</small>${seen(p) ? `<i class="done">${icon('tick')}Explored</i>` : ''}</span></a>${hear(`${p.name}. ${p.line}`, 'Hear about ' + p.name)}</li>`;
  };
  // Long lists arrive a part at a time. A list a child has opened stays open when they come back to it.
  const lists = [], opened = {};
  function moreButtons(id) {
    const { items, size, at } = lists[id], left = items.length - at;
    if (left <= 0) return '';
    return `<div class="row more-row"><button type="button" class="btn" data-more="${id}">${icon('more')}<span>Show more (${left} left)</span></button>${left > size ? `<button type="button" class="btn" data-more="${id}" data-all><span>Show all ${items.length}</span></button>` : ''}</div>`;
  }
  function rows(items, { size = 24, where = false } = {}) {
    if (!items.length) return '';
    const id = lists.length, key = `${location.hash}|${id}`, at = Math.max(size, opened[key] || 0);
    lists.push({ items, size, where, at, key });
    return `<ul class="rows" id="list-${id}">${items.slice(0, at).map(p => row(p, where)).join('')}</ul>${moreButtons(id)}`;
  }
  function showMore(b) {
    const id = b.dataset.more, l = lists[id], ul = $('#list-' + id), from = ul.children.length;
    const to = 'all' in b.dataset ? l.items.length : l.at + l.size;
    ul.insertAdjacentHTML('beforeend', l.items.slice(l.at, to).map(p => row(p, l.where)).join(''));
    l.at = opened[l.key] = to;
    b.closest('.more-row').outerHTML = moreButtons(id);
    ul.children[from]?.querySelector('a').focus({ preventScroll: true });
  }
  // Pages without a place in the tree still get a trail back.
  const main = $('#main');
  function put(html, { subject = 'all', trail = [], here = '' } = {}) {
    document.body.dataset.subject = subject;
    const steps = [['#/', 'Home'], ...trail];
    $('#trail').innerHTML = here ? `<ol>${steps.map(([href, name], i) => `<li><a href="${esc(href)}">${i ? '' : icon('home')}<span>${esc(name)}</span></a></li>`).join('')}<li><b aria-current="page">${pocket('tiny')}<span>${esc(here)}</span></b></li></ol>` : '';
    $('#trail').hidden = !here;
    const strip = $('#trail');
    strip.scrollLeft = strip.scrollWidth;
    main.innerHTML = html;
  }
  const guide = (text, extra = '') => `<div class="guide">${pocket()}<p>${esc(text)}</p>${hear(text, 'Hear Pocket')}${extra}</div>`;
  const shuffle = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

  // Defined as properties, not copied, so that changing WP.level or WP.speechLang changes the values above.
  Object.defineProperties(WP, Object.getOwnPropertyDescriptors({
    ROOT, esc, slug, $, $$, store, need, DataLoadError, animals, subjects, topics, pages, getPage, hidden, pictures, applyHidden, tree, nodeAt, nodeOf, under, subjectOf, nodeHref, lineage,
    topicText, hasTopicSpanish, topicSpanishCount, topicSearch, topicOrdinal,
    stickers, explored, showCount, addSticker, markExplored, seen, seenIn, LEVELS, levelText, levelInfo, indexReady, get level() { return level; }, set level(n) { level = n; store.set('level', n); },
    synth, stopSpeech, say, cheer, readAloud, calm, get speechLang() { return speechLang; }, set speechLang(v) { speechLang = v; },
    forgetLists() { lists.length = 0; }, markText, openWord, closeWord, hear, pic, win, web, creditLine, pictureNote, row, rows, showMore, put, guide, shuffle, today, main, views: {}, cleanup: null
  }));
})();
