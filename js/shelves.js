// Search, stickers, the games and drawing shelves, the map, printing and the pages for grown-ups.
(() => {
  const W = WP, { esc, $, $$, store, hear, pic, win, rows, put, main } = W, { icon, pocket, place, lines, levelSign } = W.art;
  // title is escaped here; line may hold markup, so callers escape anything from the data or the address.
  const top = (title, line, subject = 'all') => `<div class="flood shelf-top">${lines(subject)}<div class="wrap"><div class="titled"><h1>${esc(title)}</h1>${hear(`${title}. ${line.replace(/<[^>]*>/g, '')}`, 'Hear ' + title)}</div><p class="what">${line}</p></div></div>`;
  const homes = () => W.tree.children.map(n => ({ n, id: n.path[0], s: W.subjectOf(n), all: W.under(n) }));
  const byName = l => l.slice().sort((a, b) => a.name.localeCompare(b.name));

  /* Search. Words are compared the way they sound, so "dolfin" and "elefant" still match. */
  const words = text => window.PatchSearchWords(text);
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let before = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const line = [i];
      for (let j = 1; j <= b.length; j++) {
        line[j] = Math.min(prev[j] + 1, line[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) line[j] = Math.min(line[j], before[j - 2] + 1);
      }
      before = prev; prev = line;
    }
    return prev[b.length];
  }
  let index = null, postings;
  const BROADER = { sharks: 'fish', whales: 'mammals' };
  const branches = n => [...n.children, ...n.children.flatMap(branches)];
  const build = () => index ??= Promise.all([W.topicSearch(), W.need('js/search-words.js')]).then(([data]) => {
    postings = data;
    return [
      ...W.pages.map(p => {
        const kind = words([p.sub, BROADER[p.record.group], p.kind === 'animal' ? p.record.group : '', ...W.lineage(W.nodeOf.get(p)).slice(1).map(n => n.name)].join(' '));
        const ordinal = data && p.kind === 'topic' ? W.topicOrdinal.get(p.id) : undefined;
        const r = p.record, text = ordinal === undefined
          ? new Set(words([r.wiki, r.summary, r.diet, ...(r.where || []), ...Object.values(r.sections || {}).flat()].join(' '))) : null;
        return { p, name: words(p.name), kind, text, ordinal };
      }),
      ...branches(W.tree).map(n => ({ n, name: words(n.name), kind: [] }))
    ];
  }).catch(e => { index = null; throw e; });
  const digits = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
  function topicHits(term) {
    const hits = new Set();
    let last = 0, gap = 0, shift = 0;
    for (const c of postings?.[term] || '') {
      const n = digits.indexOf(c);
      gap += (n & 31) * 2 ** shift;
      if (n >= 32) shift += 5;
      else { last += gap; hits.add(last); gap = shift = 0; }
    }
    return hits;
  }
  function score(term, e, matches) {
    let best = 0;
    for (const [list, weight] of [[e.name, 100], [e.kind, 60]]) for (const w of list) {
      if (w === term) best = Math.max(best, weight);
      else if (w.startsWith(term)) best = Math.max(best, weight * .9);
      else if (term.length > 3 && w.includes(term)) best = Math.max(best, weight * .75);
      else if (term.length > 2 && best < weight * .7) {
        const max = term.length < 5 ? 1 : term.length < 9 ? 2 : 3;
        const d = Math.min(distance(term, w, max), term.length > 4 ? distance(term, w.slice(0, term.length), max) + .5 : 9);
        if (d <= max) best = Math.max(best, weight * (.7 - d * .15));
      }
    }
    return best < 40 && (e.text?.has(term) || matches.has(e.ordinal)) ? 40 : best;
  }
  function find(q, entries) {
    const terms = words(q);
    if (!terms.length) return { pages: [], nodes: [] };
    const matches = terms.map(topicHits);
    const hits = entries.map(e => {
      const s = terms.map((t, i) => score(t, e, matches[i]));
      return { e, s: s.every(Boolean) ? s.reduce((a, b) => a + b) / terms.length - e.name.length : 0 };
    }).filter(h => h.s > 0).sort((a, b) => b.s - a.s);
    const keep = hits.filter(h => h.s >= hits[0].s * .45);
    return { pages: keep.filter(h => h.e.p).map(h => h.e.p), nodes: keep.filter(h => h.e.n && h.s > 55).map(h => h.e.n), exact: hits[0]?.s > 80 };
  }
  W.buildSearch = build;
  let only = '';
  W.views.search = async q => {
    q = (q || '').trim();
    if (!q) return W.views['']();
    const mine = W.turn, entries = await build();
    if (mine !== W.turn) return null;
    return searchResults(q, entries);
  };
  function searchResults(q, entries) {
    const r = find(q, entries), found = homes().map(h => ({ ...h, list: r.pages.filter(p => W.subjectOf(p) === h.s) })).filter(h => h.list.length);
    if (only && !found.some(h => h.s === only)) only = '';
    const shown = only ? r.pages.filter(p => W.subjectOf(p) === only) : r.pages, best = shown[0];
    if (!shown.length && !r.nodes.length) {
      put(`${top('Nothing matches that', `I looked for “${esc(q)}”. Try a shorter word, or start from one of these places.`)}
        <nav class="wrap standing" aria-label="Places to explore">${homes().map(h => `<a href="${W.nodeHref(h.n)}" data-subject="${h.s}">${place(h.s)}<b>${esc(h.n.name)}</b></a>`).join('')}</nav>`, { here: 'Finding' });
      return 'Search';
    }
    const nodeRow = n => `<li class="row-item path" data-subject="${W.subjectOf(n)}"><a href="${W.nodeHref(n)}">${win(n.start && W.getPage(n.start.kind, n.start.id)?.record, W.subjectOf(n))}<span><b>${esc(n.name)}</b><small>${esc(n.description || '')}</small></span></a>${hear(`${n.name}. ${n.description || ''}`, 'Hear about ' + n.name)}</li>`;
    put(`${top(r.exact ? `Looking for “${q}”` : `Sounds like “${q}”`, `<span role="status">${r.pages.length} ${r.pages.length === 1 ? 'page' : 'pages'} found.</span>`)}
      ${best ? `<section class="wrap block"><h2 class="sr">Pages</h2>${found.length > 1 ? `<div class="chips" role="group" aria-label="Show only">${[['', 'Everything', r.pages.length], ...found.map(h => [h.s, h.n.name, h.list.length])].map(([s, name, n]) => `<button type="button" data-only="${s}" aria-pressed="${only === s}">${esc(name)} <i>${n}</i></button>`).join('')}</div>` : ''}
        <div class="best row-item" data-subject="${W.subjectOf(best)}"><a href="${best.href}">${win(best.record, W.subjectOf(best))}<span><em>Closest match</em><b>${esc(best.name)}</b><small>${esc(best.line)}</small></span></a>${hear(`${best.name}. ${best.line}`, 'Hear about ' + best.name)}</div></section>` : ''}
      ${r.nodes.length && !only ? `<section class="wrap block"><h2>Whole paths to follow</h2><ul class="rows paths">${r.nodes.slice(0, 4).map(nodeRow).join('')}</ul></section>` : ''}
      ${shown.length > 1 ? `<section class="wrap block"><h2>More pages</h2>${rows(shown.slice(1), { where: true })}</section>` : ''}`, { here: 'Finding' });
    $$('[data-only]').forEach(b => { b.onclick = () => { only = b.dataset.only; searchResults(q, entries); $(`[data-only="${only}"]`)?.focus(); }; });
    return 'Search';
  }

  /* Stickers: photos cut out in their subject's shape. */
  W.sticker = (p, won) => {
    const s = W.subjectOf(p), deep = store.get('level-stickers', {})[p.sticker] || [];
    return `<span class="sticker" data-subject="${s}">${won ? win(p.record, s) : W.seen(p) ? win(p.record, s) : `<span class="win" data-subject="${s}" aria-hidden="true"><i>?</i></span>`}${won && deep.length ? `<span class="marks">${deep.slice().sort().map(levelSign).join('')}<span class="sr">, won at ${deep.map(n => W.LEVELS[n]?.[0]).join(' and ')} level</span></span>` : ''}</span>`;
  };
  const stuck = l => `<ul class="album">${l.map(p => `<li><a href="${p.href}">${W.sticker(p, true)}<b>${esc(p.name)}</b></a></li>`).join('')}</ul>`;
  W.views.stickers = id => {
    const all = homes(), h = all.find(x => x.id === id), won = l => l.filter(p => W.stickers.has(p.sticker)), total = won(W.pages).length;
    if (id && !h) return W.missing();
    const tabs = `<nav class="album-tabs" aria-label="Pages in the sticker book">${all.filter(x => x !== h).map(x => `<a href="#/stickers/${x.id}" data-subject="${x.s}">${place(x.s)}<span><b>${esc(x.n.name)}</b><small>${won(x.all).length} of ${x.all.length}</small><i class="bar-line" style="--done:${x.all.length ? won(x.all).length / x.all.length : 0}"></i></span></a>`).join('')}</nav>`;
    if (!h) {
      const latest = [...W.stickers].reverse().map(k => W.pages.find(p => p.sticker === k)).filter(Boolean).slice(0, 12);
      put(`${top('My sticker book', total ? `You have ${total} ${total === 1 ? 'sticker' : 'stickers'}. Pick a page of your book.` : 'Your book is ready to fill. Read a page, then take its quiz to win a sticker.')}<div class="wrap">${latest.length ? `<section class="block"><h2>Your newest</h2>${stuck(latest)}</section>` : ''}<section class="block"><h2>Pages in your book</h2>${tabs}</section></div>`, { here: 'Stickers' });
      return 'My sticker book';
    }
    const mine = won(h.all), left = h.all.filter(p => !W.stickers.has(p.sticker)).sort((a, b) => W.seen(b) - W.seen(a) || a.name.localeCompare(b.name));
    put(`${top(h.n.name, mine.length ? `You have won ${mine.length} of ${h.all.length} stickers.` : `There are ${h.all.length} to win here. Read a page, then take its quiz.`, h.s)}
      <div class="wrap">${mine.length ? `<section class="block"><h2>Won</h2>${stuck(mine)}</section>` : ''}
      ${left.length ? `<section class="block"><h2>Still to find</h2>${left.some(W.seen) ? '<p>Gray ones are pages you have read. Their quiz is waiting.</p>' : ''}<ul class="album to-find" id="toFind"></ul><button type="button" class="btn more" id="moreFind">${icon('more')}<span></span></button></section>` : ''}
      <section class="block"><h2>Other pages in your book</h2>${tabs}</section></div>`, { subject: h.s, trail: [['#/stickers', 'Stickers']], here: h.n.name });
    let at = 0;
    const b = $('#moreFind'), add = () => {
      const ul = $('#toFind'), from = at;
      ul.insertAdjacentHTML('beforeend', left.slice(at, at += 24).map(p => `<li><a href="${p.href}">${W.sticker(p, false)}<b>${esc(p.name)}</b><span class="sr">, not won yet${W.seen(p) ? ', explored' : ''}</span></a></li>`).join(''));
      if (from) ul.children[from]?.querySelector('a').focus({ preventScroll: true });
      if (at >= left.length) b.remove(); else b.querySelector('span').textContent = `Show more (${left.length - at} left)`;
    };
    if (b) { add(); b.onclick = add; }
    return h.n.name + ' stickers';
  };

  /* Games stand on shelves. */
  const toy = (href, label, hint, art) => `<li class="toy"><a href="${href}"><span class="toy-art"><span class="toy-box">${art}</span></span><span class="toy-name"><b>${esc(label)}</b><small>${esc(hint)}</small></span></a>${hear(`${label}. ${hint}`, 'Hear about ' + label)}</li>`;
  const LENS = '<svg viewBox="0 0 48 48" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="20" cy="20" r="14" fill="#fff"/><path d="M30 30l13 13M15 17c2-7 11-6 10 0-1 4-5 3-5 7M20 28.500h.1"/></svg>';
  W.playHelpers = { esc, pic, stopSpeech: W.stopSpeech, say: t => W.say(t, .9) };
  const room = (id, subject, name, href, label) => { put(`<div class="wrap playroom"><div id="${id}"></div></div>`, { subject, trail: [[href, label]], here: name }); return $('#' + id); };
  W.views.games = async id => {
    const mine = W.turn;
    await W.need('play.js', 'play-topics.js');
    if (mine !== W.turn) return null;
    const g = PatchPlay.games.find(x => x.id === id);
    if (id && !g) return W.missing();
    if (g) { W.cleanup = PatchPlay.render(room('play', 'games', g.label, '#/games', 'Games'), id, W.animals, W.playHelpers); return g.label; }
    put(`${top('Games', 'Choose one from the shelf.')}<div class="wrap"><section class="block"><h2>With the animals</h2><ul class="shelf">${toy('#/game', 'Guess who?', 'Name the animal in a zoomed-in photo.', LENS)}${PatchPlay.games.map(x => toy('#/games/' + x.id, x.label, x.hint, x.icon)).join('')}</ul></section>
      ${W.topics.length ? `<section class="block"><h2>With everything else</h2><ul class="shelf">${PatchTopicPlay.games.map(x => toy('#/topic-games/' + x.id, x.label, x.hint, x.icon)).join('')}</ul></section>` : ''}</div>`, { subject: 'games', here: 'Games' });
    return 'Games';
  };
  W.views['topic-games'] = async id => {
    const mine = W.turn;
    await W.need('play-topics.js');
    if (mine !== W.turn) return null;
    const g = PatchTopicPlay.games.find(x => x.id === id);
    if (!g) return W.missing();
    const topics = PatchTopicPlay.needsText?.(id)
      ? await Promise.all(W.topics.map(t => W.topicText(W.getPage('topic', t.id)))) : W.topics;
    if (mine !== W.turn) return null;
    W.cleanup = PatchTopicPlay.render(room('play', 'games', g.label, '#/games', 'Games'), id, topics, W.subjects, W.playHelpers);
    return g.label;
  };
  W.views.game = () => {
    const pool = W.animals.filter(a => a.photo);
    if (pool.length < 3) return W.missing();
    const a = pool[Math.floor(Math.random() * pool.length)], same = W.shuffle(pool.filter(x => x !== a && x.group === a.group));
    const choices = W.shuffle([a, ...[...same, ...W.shuffle(pool.filter(x => x.group !== a.group))].slice(0, 2)]);
    put(`<div class="wrap playroom guess"><h1 class="sr">Guess who?</h1>${W.guide('I’m looking very closely. Who is this?')}<div class="guess-in"><div class="mystery"><img src="${esc(a.photo.src)}" alt="A zoomed-in mystery animal"></div>
      <div><div class="choices">${choices.map(x => `<div><button type="button" class="choice" data-id="${esc(x.id)}"><i aria-hidden="true"></i><span>${esc(x.name)}</span></button>${hear(x.name)}</div>`).join('')}</div><div class="verdict" role="status"></div>
      <div class="row" id="after" hidden><button type="button" class="btn dark big" id="another">Play another</button><a class="btn big" href="#/animal/${encodeURIComponent(a.id)}">Read about it</a></div></div></div></div>`, { subject: 'games', trail: [['#/games', 'Games']], here: 'Guess who?' });
    const buttons = $$('.choice');
    buttons.forEach(b => { b.onclick = () => {
      const right = b.dataset.id === a.id;
      buttons.forEach(x => { x.disabled = true; if (x.dataset.id === a.id) x.classList.add('right'); });
      if (!right) b.classList.add('wrong');
      $('.mystery').classList.add('open');
      const text = right ? `Yes! It’s ${a.name}.` : `Good guess. It’s ${a.name}.`;
      $('.verdict').innerHTML = `${pocket('tiny')}<p>${esc(text)}</p>`; W.cheer(text);
      $('#after').hidden = false; $('#another').focus();
    }; });
    $('#another').onclick = () => { W.stopSpeech(); W.views.game(); main.focus({ preventScroll: true }); scrollTo(0, 0); };
    return 'Guess who?';
  };

  W.views.draw = async (id, picture) => {
    const mine = W.turn;
    await W.need('draw-art.js', 'draw.js');
    if (mine !== W.turn) return null;
    const g = PatchDraw.activities.find(a => a.id === id);
    if (id && !g) return W.missing();
    if (g) {
      W.cleanup = PatchDraw.render(room('studio', 'draw', g.label, '#/draw', 'Draw'), id, picture || PatchDraw.pictures[0].id, { esc, stopSpeech: W.stopSpeech, say: t => W.say(t, .9) });
      return g.label;
    }
    put(`${top('Draw', 'What do you want to make?')}<div class="wrap"><section class="block"><h2 class="sr">Things to draw</h2><ul class="shelf">${PatchDraw.activities.map(a => toy('#/draw/' + a.id, a.label, a.hint, a.icon)).join('')}</ul></section></div>`, { subject: 'draw', here: 'Draw' });
    return 'Draw';
  };

  W.views.map = () => {
    if (!window.PatchMap) return W.missing();
    put(`<div class="wrap map-room"><h1 class="sr">World map</h1>${W.guide('Tap a place to see who lives there.')}<div id="world"></div></div>`, { subject: 'world', here: 'World map' });
    PatchMap.explore($('#world'), W.animals, { esc, tiles: l => rows(l.map(a => W.getPage('animal', a.id))), say: W.cheer });
    return 'World map';
  };

  /* Printing. */
  const sheet = async (kind, id, what = 'article') => {
    const p = W.getPage(kind, id), topic = kind === 'topic', mine = W.turn;
    if (!p) return W.missing();
    const [, record] = await Promise.all([W.need(topic ? 'print-topics.js' : 'print.js'), topic ? W.topicText(p) : p.record]);
    if (mine !== W.turn) return null;
    const n = W.nodeOf.get(p), kinds = topic ? PatchTopicPrint.kinds : PatchPrint.kinds;
    put('<div class="wrap print-room" id="paper"></div>', { subject: W.subjectOf(p), trail: [...(n ? [[W.nodeHref(n), n.name]] : []), [p.href, p.name]], here: kinds.find(k => k.id === what)?.label || 'Print' });
    return (topic ? PatchTopicPrint.render($('#paper'), record, what, W.subjects.find(s => s.id === record.subject), W.topics) : PatchPrint.render($('#paper'), record, what, W.animals)) || p.name;
  };
  W.views.print = (id, what) => sheet('animal', id, what || undefined);
  W.views['print-topic'] = (id, what) => sheet('topic', id, what || undefined);
  W.views.color = id => {
    const p = W.getPage('animal', id), a = p?.record;
    if (!a?.photo?.outline) return W.missing();
    put(`<div class="wrap print-room"><div class="color-page"><h1>Color the ${esc(a.name)}</h1><img src="${esc(a.photo.outline)}" alt="Line drawing of ${esc(a.name)} to color in"><p class="credit">Drawing by ${esc(a.photo.artist)}, ${esc(a.photo.license)}</p></div><div class="row"><button type="button" class="btn dark big" id="printColor">Save as PDF or print</button></div></div>`, { subject: 'animals', trail: [[p.href, p.name]], here: 'Coloring page' });
    $('#printColor').onclick = () => window.print();
    return `Color the ${a.name}`;
  };
  W.views.teach = async (id, view) => {
    const mine = W.turn;
    await W.need('teach.js');
    if (mine !== W.turn) return null;
    const item = PatchTeach.items.find(i => i.id === id);
    if (!item) return W.missing();
    put('<div class="wrap print-room" id="paper"></div>', { trail: [['#/grownups', 'For grown-ups']], here: item.label });
    return PatchTeach.render($('#paper'), id, W.animals, view ? { view } : {});
  };

  /* Long reference lists are written only when someone opens them. */
  let folds = [];
  const fold = (title, make) => `<details data-fold="${folds.push(make) - 1}"><summary>${esc(title)}</summary><div></div></details>`;
  const readyFolds = () => $$('[data-fold]').forEach(d => {
    const make = folds[d.dataset.fold], box = d.lastElementChild;
    let started = false;
    const fill = async () => {
      started = true;
      try {
        const content = make();
        if (typeof content !== 'string') box.innerHTML = '<p role="status">One moment, getting the credits…</p>';
        box.innerHTML = await content;
      } catch {
        box.innerHTML = '<p role="status">Those credits didn’t load. <button class="btn" type="button">Try again</button></p>';
        $('button', box).onclick = fill;
      }
    };
    d.addEventListener('toggle', () => { if (d.open && !started) fill(); });
  });
  W.views.credits = () => {
    folds = [];
    const lines = (p, record) => {
      const kept = p.kind === 'animal' ? W.pictures.get(p.id) : record;
      return [['photo', kept.photo], ...(kept.gallery || []).map(m => ['photo', m]), ['video', record.video], ['sound', record.sound]].filter(x => x[1]).map(([k, m]) => `<li>${W.web(m.source, `${p.name} ${m.kind && m.kind !== 'photo' ? 'picture' : k}`)}: ${esc(m.artist || 'Unknown')}, ${W.web(m.licenseUrl, m.license)}</li>`);
    };
    const credits = async all => {
      const items = await Promise.all(byName(all).map(async p => lines(p, p.kind === 'topic' ? await W.topicText(p) : p.record)));
      return `<ul class="credits">${items.flat().join('')}</ul>`;
    };
    put(`${top('Photo, video and sound credits', 'Thank you to everyone who shares their work.')}<div class="wrap prose"><p>Most files come from Wikimedia Commons. They are resized or converted, and photos are cropped on some screens. Each file keeps the license shown here.</p>${homes().map(h => fold(`${h.n.name} (${h.all.length} pages)`, () => credits(h.all))).join('')}<h2>Lettering and drawings</h2><p>The Trail lettering, Pocket, and the field, icons and patterns were drawn for Wonder Patch.</p></div>`, { here: 'Credits' });
    readyFolds();
    return 'Credits';
  };
  W.views.grownups = async () => {
    const mine = W.turn;
    await Promise.all([W.need('teach.js').catch(() => {}), W.need('data-es.js').catch(() => {}), W.indexReady]);
    if (mine !== W.turn) return null;
    folds = [];
    const ideas = [['Read together', 'Pick one page. Take turns reading a chapter each, then ask which fact was the biggest surprise.'], ['Compare two', 'Open a category and follow “Compare with”. Find one thing the two share and two things that differ.'], ['Find it on the map', 'Choose a place on the world map. Meet three animals there and guess why it suits them.'], ['Make and tell', 'Print a puppet or an activity sheet. Use facts from the page to tell a new story.']];
    const es = Object.keys(window.CRITTERS_ES || {}).length + W.topicSpanishCount, deep = Object.keys(window.PATCH_LEVELS || {}).length, subs = [...new Set(W.animals.map(a => a.sub))].sort();
    put(`${top('For grown-ups', 'Ideas, printables, pictures and settings.')}<div class="wrap prose">
      <h2>Ideas to try</h2><dl class="ideas">${ideas.map(i => `<div><dt>${i[0]}</dt><dd>${i[1]}</dd></div>`).join('')}</dl>
      ${window.PatchTeach ? `<h2>Plan and print</h2><div class="makes">${PatchTeach.items.map(i => `<a href="#/teach/${i.id}">${icon('make')}<span><b>${esc(i.label)}</b><small>${esc(i.hint)}</small></span></a>`).join('')}</div>` : ''}
      <h2>Reading levels</h2><p>Explorer suits roughly ages 4 to 7, Investigator 7 to 10, and Expert 10 and up. Nothing is locked, and a child can switch at any time. ${deep ? `${deep} of ${W.pages.length} pages have deeper versions so far.` : 'Investigator and Expert versions are still being written.'} Where one is missing, the closest level is shown with a short note. Category introductions have all three.</p>
      <h2>Hide a picture</h2><p>Hidden animal pictures are swapped for a simple symbol in this browser only. Preview pictures before sharing the site with a child.</p>
      <label class="pick">Kind of animal <select id="hideGroup">${subs.map(g => `<option>${esc(g)}</option>`).join('')}</select></label><p role="status" id="hideCount"></p><div class="hide-list" id="hideList"></div>
      <h2>Spanish</h2><p>Tap Español on a page to switch its story and quiz questions. ${es} of ${W.pages.length} pages have Spanish. A computer wrote these translations and no native speaker has checked them yet. Spanish uses the Explorer level. Menus, games and printables are in English.</p>
      <h2>What is saved</h2><p>Stickers, explored pages, the reading level and other choices stay in this browser. Nothing is sent anywhere.</p>
      <h2>All ${W.pages.length} pages</h2>${homes().map(h => fold(h.n.name, () => `<p class="all-pages">${byName(h.all).map(p => `<a href="${p.href}">${esc(p.name)}</a>`).join('')}</p>`)).join('')}
      <p><a class="btn" href="#/credits">Photo, video and sound credits</a></p></div>`, { here: 'For grown-ups' });
    readyFolds();
    const select = $('#hideGroup'), box = $('#hideList');
    const count = () => { $('#hideCount').textContent = `${W.hidden.size} hidden`; };
    const draw = () => {
      box.innerHTML = W.animals.filter(a => a.sub === select.value && W.pictures.get(a.id).photo).map(a => `<button type="button" data-hide="${esc(a.id)}" aria-pressed="${W.hidden.has(a.id)}"><img loading="lazy" alt="" src="${esc(W.pictures.get(a.id).photo.src)}"><b>${esc(a.name)}</b><small>${W.hidden.has(a.id) ? 'Hidden' : 'Showing'}</small></button>`).join('');
      count();
    };
    select.onchange = draw;
    box.onclick = e => {
      const b = e.target.closest('[data-hide]');
      if (!b) return;
      const id = b.dataset.hide;
      W.hidden.has(id) ? W.hidden.delete(id) : W.hidden.add(id);
      store.set('hidden-pictures', [...W.hidden]); W.applyHidden(W.getPage('animal', id).record);
      b.setAttribute('aria-pressed', W.hidden.has(id)); b.querySelector('small').textContent = W.hidden.has(id) ? 'Hidden' : 'Showing'; count();
    };
    draw();
    return 'For grown-ups';
  };
  W.missing = () => {
    put(`<div class="flood lost">${lines('all')}<div class="wrap">${pocket()}<div><h1>That page wandered off</h1><p class="what">Let’s find something else.</p><div class="row"><a class="btn dark big" href="#/">${icon('home')}Go home</a><button type="button" class="btn big" data-random>${icon('surprise')}Surprise me</button></div></div></div></div>`, { here: 'Lost' });
    return 'Not found';
  };
})();
