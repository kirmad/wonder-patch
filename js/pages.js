// The pages a child wanders through: home, categories, articles and quizzes.
(() => {
  const W = WP, { esc, $, $$, store, hear, pic, win, rows, put, main, slug } = W, { icon, pocket, place, lines, levelSign } = W.art;
  const own = p => p && W.getPage(p.kind, p.id);
  const CHAPTERS = ['body', 'habitat', 'food', 'life', 'fun'];
  const TEXT = {
    en: { body: 'Body', habitat: 'Home', food: 'Food', life: 'Growing up', fun: 'Wow!', size: 'Size', where: 'Lives in', eats: 'Eats', science: 'Scientific name', family: 'Family', read: 'Read to me', stop: 'Stop', next: 'Next', quiz: 'Take the quiz', yes: 'Yes!', almost: 'Good try. It’s', more: 'Next question', finish: 'Finish', back: 'Back to', chapters: 'Chapters', facts: 'Quick facts', how: 'How we know', open: 'Still a mystery', tryIt: 'Try it', speed: 'Speed', slow: 'Slow', normal: 'Just right', fast: 'Fast', won: 'You won a sticker!', close: 'So close!', again: 'Try again', book: 'See my stickers', hearQ: 'Hear the question', shape: 'About as big as' },
    es: { body: 'Cuerpo', habitat: 'Hogar', food: 'Comida', life: 'Crecer', fun: '¡Guau!', size: 'Tamaño', where: 'Vive en', eats: 'Come', science: 'Nombre científico', family: 'Familia', read: 'Léeme', stop: 'Parar', next: 'Sigue', quiz: 'Haz la prueba', yes: '¡Sí!', almost: 'Buen intento. Es', more: 'Siguiente pregunta', finish: 'Terminar', back: 'Volver a', chapters: 'Capítulos', facts: 'Datos rápidos', how: 'Cómo lo sabemos', open: 'Aún es un misterio', tryIt: 'Inténtalo', speed: 'Velocidad', slow: 'Lenta', normal: 'Normal', fast: 'Rápida', won: '¡Ganaste una calcomanía!', close: '¡Casi!', again: 'Otra vez', book: 'Ver mis calcomanías', hearQ: 'Escuchar la pregunta' }
  };
  const PLACES = { 'North America': 'América del Norte', 'South America': 'América del Sur', Europe: 'Europa', Africa: 'África', Asia: 'Asia', Australia: 'Australia', Antarctica: 'Antártida', 'Arctic Ocean': 'océano Ártico', 'Atlantic Ocean': 'océano Atlántico', 'Pacific Ocean': 'océano Pacífico', 'Indian Ocean': 'océano Índico', 'Southern Ocean': 'océano Austral' };
  const DIETS = { en: { herbivore: 'Plants (herbivore)', carnivore: 'Other animals (carnivore)', omnivore: 'Plants and animals (omnivore)' }, es: { herbivore: 'Plantas (herbívoro)', carnivore: 'Otros animales (carnívoro)', omnivore: 'Plantas y animales (omnívoro)' } };
  const trailTo = n => W.lineage(n).filter(x => x.path.length).map(x => [W.nodeHref(x), x.name]);
  const progress = n => { const all = W.under(n).length, got = W.seenIn(n); return all ? `<span class="progress">${got ? `<i style="--done:${got / all}"></i>` : ''}${got ? `${got} of ${all} explored` : `${all} ${all === 1 ? 'page' : 'pages'} to explore`}</span>` : ''; };

  /* Home: a morning field with six places standing in it. */
  W.views[''] = () => {
    const last = store.get('last', null), at = last && W.getPage(last.kind, last.id);
    let day = store.get('today', null);
    if (day?.day !== W.today() || !W.getPage(day.kind, day.id)) {
      const fresh = W.pages.filter(p => !W.seen(p) && p.record.photo), pool = fresh.length ? fresh : W.pages;
      const pick = pool[(W.today() * 7919) % pool.length];
      day = pick ? { day: W.today(), kind: pick.kind, id: pick.id } : null;
      store.set('today', day);
    }
    const fresh = day && W.getPage(day.kind, day.id);
    const hello = at ? 'You’re back! Where shall we go today?' : 'Hi, I’m Pocket. Where shall we go?';
    const lead = (p, title, cls) => p ? `<div class="lead-item ${cls}" data-subject="${W.subjectOf(p)}"><a href="${p.href}">${win(p.record, W.subjectOf(p))}<span><em>${title}</em><b>${esc(p.name)}</b><small>${esc(p.line)}</small></span></a>${hear(`${title}. ${p.name}. ${p.line}`, `Hear about ${p.name}`)}</div>` : '';
    put(`<h1 class="sr">Wonder Patch</h1>
      <div class="morning"><div class="sun" aria-hidden="true"></div><div class="hello wrap">${W.guide(hello)}<div class="row">${at ? `<a class="btn big" href="${at.href}">${icon('next')}Go on with ${esc(at.name)}</a>` : ''}<button type="button" class="btn dark big" data-random>${icon('surprise')}Surprise me</button></div></div>
      <nav class="field" aria-label="Places to explore">${W.tree.children.map(n => `<div class="place" data-subject="${W.subjectOf(n)}"><a href="${W.nodeHref(n)}"><span class="stand">${place(W.subjectOf(n))}</span><span class="sign"><b>${esc(n.name)}</b><small>${esc(n.levels?.[W.level - 1]?.what || n.description || '')}</small></span></a>${hear(n.name)}</div>`).join('')}</nav></div>
      <section class="wrap leads" aria-label="Pick a page">${lead(at, 'Go on reading', 'go-on')}${lead(fresh, 'New today', 'new-today')}</section>
      <section class="wrap daily" id="daily"></section>`, { subject: 'home' });
    const box = $('#daily');
    const show = () => W.need('play.js').then(() => { if (box.isConnected) W.cleanup = PatchPlay.daily(box, W.animals, W.playHelpers); }).catch(() => {});
    if (window.IntersectionObserver) { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); show(); } }, { rootMargin: '400px' }); io.observe(box); } else show();
    return 'Wonder Patch';
  };

  /* Categories teach first, then offer paths. */
  function category(n, only) {
    const s = W.subjectOf(n), t = n.levels?.[W.level - 1] || n.levels?.[0] || {}, kids = n.children.filter(c => W.under(c).length || c.links?.length);
    const start = own(n.start), what = t.what || n.description || '', words = t.words || {};
    const sentence = x => `<span class="s">${W.markText(x, words)}</span>`;
    const note = (ic, title, text) => text ? `<div class="note-item">${icon(ic)}<div><h2><span class="s">${title}</span></h2><p>${sentence(text)}</p></div></div>` : '';
    const kid = c => `<li class="row-item path" data-subject="${W.subjectOf(c)}"><a href="${W.nodeHref(c)}">${win(own(c.start)?.record, W.subjectOf(c))}<span><b>${esc(c.name)}</b><small>${esc(c.levels?.[W.level - 1]?.what || c.description || '')}</small>${progress(c)}</span></a>${hear(`${c.name}. ${c.description || ''}`, 'Hear about ' + c.name)}</li>`;
    const compare = (n.compare || []).map(W.nodeAt).filter(Boolean), links = (n.links || []).map(W.nodeAt).filter(Boolean);
    const groups = [...new Set(n.pages.map(p => p.sub).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const sorted = groups.length > 1 && n.pages.length > 8;
    const picked = only && (only.pages || n.pages.filter(p => slug(p.sub) === only.sub));
    const chips = sorted && !only?.pages ? `<nav class="chips" aria-label="Kinds"><a href="${W.nodeHref(n)}" ${picked ? '' : 'aria-current="true"'}>All ${n.pages.length}</a>${groups.map(g => `<a href="${W.nodeHref(n)}/kind/${slug(g)}" ${picked && slug(g) === only.sub ? 'aria-current="true"' : ''}>${esc(g)} <i>${n.pages.filter(p => p.sub === g).length}</i></a>`).join('')}</nav>` : '';
    const title = picked ? only.title || groups.find(g => slug(g) === only.sub) : '';
    put(`<div class="flood">${lines(s)}<div class="wrap intro"><div class="say-it" id="teach"><h1><span class="s">${esc(n.name)}</span></h1><p class="what">${sentence(what)}</p>
        <div class="row">${W.synth ? `<button type="button" class="btn dark big" id="readTeach">${icon('hear')}<span>Read to me</span></button>` : ''}${progress(n)}</div></div>
        ${start ? `<a class="start" href="${start.href}">${win(start.record, s)}<span class="tag"><em>Start here</em>${esc(start.name)}</span></a>` : `<div class="start">${place(s)}</div>`}</div></div>
      ${t.spot || t.shared || t.surprise ? `<section class="wrap notes" aria-label="About ${esc(n.name)}">${note('eye', 'How to spot one', t.spot)}${note('share', 'What they share', t.shared)}${note('wow', 'A surprise', t.surprise)}</section>` : ''}
      ${t.wonder ? `<section class="wonder"><div class="wrap">${pocket()}<div><h2><span class="s">Something to wonder about</span></h2><p>${sentence(t.wonder)}</p></div></div></section>` : ''}
      ${kids.length ? `<section class="wrap block"><h2>Paths to follow</h2><ul class="rows paths">${kids.map(kid).join('')}</ul></section>` : ''}
      ${links.length ? `<section class="wrap block"><h2>These belong here too</h2><ul class="rows paths">${links.map(kid).join('')}</ul></section>` : ''}
      ${picked || n.pages.length ? `<section class="wrap block" id="pages"><h2 tabindex="-1">${title ? esc(title) : kids.length ? `More ${esc(n.name.toLowerCase())}` : 'Pages to read'}</h2>${chips}${rows(picked || n.pages)}${only?.pages ? `<p><a class="btn" href="${W.nodeHref(n)}">See everything in ${esc(n.name)}</a></p>` : ''}</section>` : ''}
      ${compare.length ? `<section class="wrap block"><h2>Compare ${esc(n.name)} with…</h2><ul class="pairs">${compare.map(c => `<li data-subject="${W.subjectOf(c)}"><a href="${W.nodeHref(c)}"><span class="two">${win(start?.record, s)}${win(own(c.start)?.record, W.subjectOf(c))}</span><span><b>${esc(c.name)}</b><small>${esc(c.levels?.[W.level - 1]?.what || c.description || '')}</small></span></a>${hear(`${c.name}. ${c.description || ''}`, 'Hear about ' + c.name)}</li>`).join('')}</ul></section>` : ''}
      ${n.sources?.length ? `<details class="wrap sources"><summary>Where these facts come from</summary><ul>${n.sources.map(x => `<li>${W.web(x[1], x[0])}</li>`).join('')}</ul></details>` : ''}`,
      { subject: s, trail: trailTo(n.up), here: n.name });
    const b = $('#readTeach');
    if (b) b.onclick = () => {
      if (b.dataset.on) return W.stopSpeech();
      const parts = ['.say-it', '.notes', '.wonder'].map(q => $(q)).filter(Boolean);
      let i = 0;
      W.readAloud(parts[0], { more: () => parts[++i], done: () => { delete b.dataset.on; b.innerHTML = `${icon('hear')}<span>Read to me</span>`; } });
      b.dataset.on = 1; b.innerHTML = `${icon('stop')}<span>Stop</span>`;
    };
    if (only) { const h = $('#pages h2'); requestAnimationFrame(() => { h.scrollIntoView(); h.focus({ preventScroll: true }); }); W.keepFocus = true; }
    return title ? `${title}: ${n.name}` : n.name;
  }
  W.views.explore = (...path) => {
    const k = path.indexOf('kind'), sub = k > 0 ? path[k + 1] : '', n = W.nodeAt((k > 0 ? path.slice(0, k) : path).filter(Boolean));
    if (!n || (sub && !n.pages.some(p => slug(p.sub) === sub))) return W.missing();
    return n.path.length ? category(n, sub && { sub }) : W.views['']();
  };
  // Old links (#/group/... and #/subject/...) open the smallest category that holds the same pages.
  function legacy(list, title) {
    if (!list.length) return W.missing();
    const paths = list.map(p => W.nodeOf.get(p)?.path).filter(Boolean);
    let path = paths[0] || [];
    for (const p of paths) { let i = 0; while (i < path.length && path[i] === p[i]) i++; path = path.slice(0, i); }
    const n = W.nodeAt(path);
    if (!n?.path.length) return W.missing();
    const whole = W.under(n).length === list.length;
    return category(n, title && !whole ? { pages: list, title } : null);
  }
  const FAMILY = { 'whales-and-dolphins': a => a.group === 'whales', 'seals-and-sea-lions': a => ['True Seals', 'Fur Seals', 'Sea Lions and Walrus'].includes(a.sub) };
  W.views.group = (id, sub) => {
    const kin = W.pages.filter(p => p.kind === 'animal' && (p.record.group === id || (id === 'mammals' && p.record.group === 'whales')));
    if (!sub || sub === 'all') return legacy(kin, sub ? 'All of them' : '');
    const l = kin.filter(p => FAMILY[sub] && id === 'mammals' ? FAMILY[sub](p.record) : slug(p.sub) === sub);
    return legacy(l, l[0] && slug(l[0].sub) === sub ? l[0].sub : '');
  };
  W.views.subject = (id, group) => {
    const l = W.pages.filter(p => p.kind === 'topic' && p.record.subject === id && (!group || p.record.group === group));
    return legacy(l, group ? l[0]?.sub : W.subjects.find(s => s.id === id)?.name);
  };

  /* Articles. */
  const listOf = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || 'many places';
  async function read(p) {
    const topic = p.kind === 'topic', wantSpanish = store.get('lang', 'en') === 'es';
    const [base, es] = await Promise.all([
      topic ? W.topicText(p) : p.record,
      !wantSpanish ? null : topic ? W.topicText(p, 'es') : W.need('data-es.js').then(() => window.CRITTERS_ES?.[p.id])
    ]);
    const lang = es ? 'es' : 'en', L = lang === 'es' ? { level: 1, levels: W.levelInfo(p.id).levels } : await W.levelText(p.id, W.level);
    const r = es ? { ...base, ...es, quiz: es.quiz.map((q, i) => ({ ...q, answer: base.quiz[i].answer })) } : L.data ? { ...base, ...L.data } : base;
    const subject = W.subjects.find(s => s.id === base.subject);
    const chapters = (p.kind === 'animal' ? CHAPTERS.map(key => ({ key, label: TEXT[lang][key], icon: key })) : (subject?.chapters || Object.keys(base.sections).map((key, i) => ({ key, label: `Part ${i + 1}` }))).map(c => ({ key: c.key, label: lang === 'es' ? c.labelEs || c.label : c.label }))).filter(c => r.sections?.[c.key]?.length);
    return { p, r, base, lang, chapters, level: L.level, levels: L.levels, science: L.science, T: TEXT[lang] };
  }
  const levelPicker = (now, id, have) => `<fieldset class="levels" ${id ? `id="${id}"` : ''}><legend class="sr">Reading level</legend>${[1, 2, 3].map(n => `<label><input type="radio" name="level-${id || 'top'}" value="${n}" ${n === now ? 'checked' : ''} data-level><span>${levelSign(n)}<b>${W.LEVELS[n][0]}</b><small>${have && !have.includes(n) ? 'Not written here yet' : W.LEVELS[n][1]}</small></span></label>`).join('')}</fieldset>`;
  W.levelPicker = levelPicker;

  async function article(kind, id) {
    const p = W.getPage(kind, id);
    if (!p) return W.missing();
    const mine = W.turn, d = await read(p);
    if (mine !== W.turn) return null;
    W.speechLang = d.lang;
    const { r, base, T, lang, chapters } = d, s = W.subjectOf(p), n = W.nodeOf.get(p);
    W.markExplored(p);
    const facts = kind === 'animal'
      ? [[T.size, `${r.size}, ${r.sizeCompare}`], [T.where, (r.where || []).map(w => lang === 'es' ? PLACES[w] || w : w).join(', ')], [T.eats, DIETS[lang][r.diet] || r.diet], ...(d.science ? [[T.science, d.science.name], [T.family, `${d.science.family} (${d.science.order}, ${d.science.class})`]] : [])]
      : (r.facts || []).map(f => [f.label, f.value]);
    const hasSpanish = kind === 'topic' ? W.hasTopicSpanish(p.id) : !window.CRITTERS_ES || Object.hasOwn(window.CRITTERS_ES, p.id);
    const hook = r.summary || r.sections?.fun?.[0] || '';
    const shots = r.photo && base.gallery?.length ? [base.photo, ...base.gallery] : [];
    const note = lang === 'es' ? (W.level > 1 ? 'Spanish pages use Explorer words for now.' : '') : d.level !== W.level ? `This page isn’t written for ${W.LEVELS[W.level][0]} yet. Here it is for ${W.LEVELS[d.level][0]}.` : '';
    const kin = (n?.pages || []).filter(x => x !== p), near = [...(base.related || []).map(x => W.getPage('topic', x)), ...kin.filter(x => x.sub === p.sub && !W.seen(x)), ...kin.filter(x => !W.seen(x)), ...kin.filter(x => x.sub === p.sub), ...kin];
    const next = [...new Set(near)].filter(x => x && x !== p).slice(0, 4);
    const far = W.pages.filter(x => W.subjectOf(x) !== s && x.record.photo), jump = far[(W.today() * 31 + p.id.length * 97 + p.id.charCodeAt(0) * 13) % (far.length || 1)];
    const sentences = key => { const t = r.sections[key], half = d.level === 1 ? 1 : Math.ceil(t.length / 2), out = []; for (let i = 0; i < t.length; i += half) out.push(`<p>${t.slice(i, i + half).map(x => `<span class="s">${W.markText(x, r.words)}</span>`).join(' ')}</p>`); return out.join(''); };
    put(`<article lang="${lang}" data-reading="${d.level}">
      <header class="flood cover">${lines(s)}<div class="cover-in"><div class="title-side"><h1>${esc(r.name)}</h1>${hook ? `<p class="what">${esc(hook)}</p>` : ''}
          <div class="row">${hear(`${r.name}. ${hook}`, `${lang === 'es' ? 'Escuchar' : 'Hear'} ${r.name}`)}${base.sound ? `<button type="button" class="btn" id="sound" lang="en">${icon('play')}<span>Its sound</span></button>` : ''}${hasSpanish ? `<button type="button" class="btn" id="lang" lang="${lang === 'es' ? 'en' : 'es'}">${lang === 'es' ? 'English' : 'Español'}</button>` : ''}</div></div>
        <figure>${pic({ ...r, photo: base.photo, emoji: base.emoji }, true).replace('class="pic"', base.photo && base.photo.kind && base.photo.kind !== 'photo' ? 'class="pic whole"' : 'class="pic"')}</figure></div></header>
      <div class="wrap under-cover" lang="en">${base.photo ? `<p class="credit"><span id="credit">${W.pictureNote(base.photo)}</span></p>` : ''}${shots.length ? `<div class="shots" role="group" aria-label="More photos">${shots.map((m, i) => `<button type="button" data-shot="${i}" aria-label="Photo ${i + 1}" aria-pressed="${!i}"><img src="${esc(m.src)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div>
      <section class="wrap reading" aria-label="${T.chapters}">
        <div class="reading-top" lang="en">${levelPicker(W.level, 'levels', d.levels)}${note ? `<p class="level-note" role="status">${pocket('tiny')}${note}</p>` : ''}</div>
        <div class="rail" role="tablist" aria-label="${T.chapters}" aria-orientation="vertical"><i class="rail-fill" aria-hidden="true"></i><i class="rail-pocket" aria-hidden="true">${pocket('tiny')}</i>${chapters.map((c, i) => `<button type="button" role="tab" id="tab-${c.key}" data-chapter="${c.key}" aria-controls="page" aria-selected="${!i}" tabindex="${i ? -1 : 0}"><i>${c.icon ? icon(c.icon) : i + 1}</i><span>${esc(c.label)}</span></button>`).join('')}</div>
        <div class="story"><div class="text" id="page" role="tabpanel" tabindex="-1"></div>
          <div class="row reader">${W.synth ? `<button type="button" class="btn dark big" id="read">${icon('hear')}<span>${T.read}</span></button>` : ''}<button type="button" class="btn next big" id="nextPage"></button>${W.synth ? `<label class="speed">${T.speed}<select id="speed"><option value="0.7">${T.slow}</option><option value="0.9">${T.normal}</option><option value="1.15">${T.fast}</option></select></label>` : ''}</div></div>
        ${facts.length ? `<aside class="facts"><h2>${T.facts}</h2><dl>${facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></aside>` : ''}
      </section>
      ${r.howWeKnow?.length ? `<section class="wrap how"><div>${icon('magnify')}<h2>${T.how}</h2><p>${r.howWeKnow.map(x => W.markText(x, r.words)).join(' ')}</p></div>${r.openQuestion ? `<div>${icon('talk')}<h2>${T.open}</h2><p class="open-q">${esc(r.openQuestion)}</p></div>` : ''}</section>` : ''}
      ${r.tryIt ? `<section class="wrap try">${icon('wow')}<div><h2>${T.tryIt}</h2><p>${esc(r.tryIt)}</p></div>${hear(r.tryIt, T.tryIt)}</section>` : ''}
      ${kind === 'animal' ? `<section class="wrap where" lang="en">${window.PatchMap ? PatchMap.svg(base.where || [], { name: base.name, legend: false, note: false }) : ''}<div><h2>Where in the world?</h2><p>This animal lives in some parts of ${esc(listOf((base.where || []).map(w => / Ocean$/.test(w) ? 'the ' + w : w)))}.</p><a class="btn" href="#/map">${icon('map')}Open the world map</a></div></section>` : ''}
      ${base.video ? `<section class="wrap watch" lang="en"><h2>Watch it</h2><video controls playsinline preload="none" ${base.video.poster ? `poster="${esc(base.video.poster)}"` : ''} src="${esc(base.video.src)}" aria-label="Video of ${esc(base.name)}"></video><p class="credit">${W.creditLine('Video', base.video)}</p></section>` : ''}
      ${base.sound ? `<audio id="audio" preload="none" src="${esc(base.sound.src)}"></audio>` : ''}
      <section class="quiz-call"><div class="wrap">${pocket()}<div><h2>${lang === 'es' ? '¿Qué recuerdas?' : 'What do you remember?'}</h2><a class="btn dark big" href="#/${kind === 'topic' ? 'topic-quiz' : 'quiz'}/${encodeURIComponent(p.id)}">${icon('star')}${T.quiz}</a></div></div></section></article>
      <section class="wrap block"><h2>Where next?</h2>${rows(next)}
        <ul class="rows paths onward">${n ? `<li class="row-item path"><a href="${W.nodeHref(n)}">${win(own(n.start)?.record || base, s)}<span><b>All of ${esc(n.name)}</b><small>${esc(n.description || '')}</small>${progress(n)}</span></a></li>` : ''}${jump ? `<li class="row-item path" data-subject="${W.subjectOf(jump)}"><a href="${jump.href}">${win(jump.record, W.subjectOf(jump))}<span><em>Somewhere quite different</em><b>${esc(jump.name)}</b><small>${esc(jump.line)}</small></span></a></li>` : ''}</ul></section>
      <section class="wrap block"><h2>Print and make</h2><div class="makes" id="makes"></div></section>
      ${r.sources?.length ? `<details class="wrap sources"><summary>Where these facts come from</summary><ul>${r.sources.map(x => `<li>${W.web(x.url, x.title || x.url)}</li>`).join('')}</ul></details>` : ''}`,
      { subject: s, trail: n ? trailTo(n) : [], here: p.name });
    if (base.sound) $('#makes').insertAdjacentHTML('afterend', `<p class="credit">${W.creditLine('Sound', base.sound)}</p>`);
    makes(p);
    // Very tall or wide pictures are shown whole instead of cropped.
    const cover = $('.cover img'), fit = () => { const shape = cover.naturalWidth / cover.naturalHeight; cover.classList.toggle('whole', shape < .72 || shape > 2.1 || !!base.photo.kind && base.photo.kind !== 'photo'); };
    if (cover) { cover.addEventListener('load', fit); if (cover.complete && cover.naturalWidth) fit(); }

    const tabs = $$('[role=tab]'), done = new Set(), panel = $('#page'), rail = $('.rail');
    let now = 0;
    const show = i => {
      now = i; done.add(i); W.closeWord();
      const c = chapters[i], after = chapters[i + 1];
      tabs.forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; b.classList.toggle('seen', done.has(j)); });
      panel.setAttribute('aria-labelledby', 'tab-' + c.key);
      panel.innerHTML = `<h2><span class="s">${esc(c.label)}</span></h2>${sentences(c.key)}`;
      rail.style.setProperty('--n', chapters.length); rail.style.setProperty('--at', chapters.length > 1 ? i / (chapters.length - 1) : 0);
      $('#nextPage').innerHTML = after ? `<span>${T.next}: ${esc(after.label)}</span>${icon('next')}` : `${icon('star')}<span>${T.quiz}</span>`;
      store.set('last', { kind, id: p.id, chapter: c.key });
    };
    const go = i => { W.stopSpeech(); show(i); };
    tabs.forEach((b, i) => {
      b.onclick = () => go(i);
      b.onkeydown = e => {
        const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); const j = (to + tabs.length) % tabs.length; go(j); tabs[j].focus();
      };
    });
    $('#nextPage').onclick = () => { if (now < chapters.length - 1) { go(now + 1); panel.focus({ preventScroll: true }); const y = panel.getBoundingClientRect(); if (y.top < 0 || y.top > innerHeight * .6) $('.reading').scrollIntoView({ behavior: W.calm() ? 'auto' : 'smooth' }); } else W.go(`#/${kind === 'topic' ? 'topic-quiz' : 'quiz'}/${encodeURIComponent(p.id)}`); };
    const kept = store.get('last', null), from = kept?.id === p.id && kept.kind === kind ? chapters.findIndex(c => c.key === kept.chapter) : 0;
    show(from > 0 && from < chapters.length - 1 ? from : 0);

    const readBtn = $('#read');
    if (readBtn) {
      readBtn.onclick = () => {
        if (readBtn.dataset.on) return W.stopSpeech();
        W.readAloud(panel, { more: () => { if (now >= chapters.length - 1) return null; show(now + 1); return panel; }, done: () => { delete readBtn.dataset.on; readBtn.innerHTML = `${icon('hear')}<span>${T.read}</span>`; } });
        readBtn.dataset.on = 1; readBtn.innerHTML = `${icon('stop')}<span>${T.stop}</span>`;
      };
      const speed = $('#speed'); speed.value = String(store.get('speed', .9)); if (!speed.value) speed.value = '0.9';
      speed.onchange = () => { store.set('speed', Number(speed.value)); W.stopSpeech(); };
    }
    if (hasSpanish) $('#lang').onclick = async () => { W.stopSpeech(); store.set('lang', lang === 'es' ? 'en' : 'es'); await W.refresh(); $('#lang')?.focus(); };
    const audio = $('#audio'), soundBtn = $('#sound');
    if (audio) {
      const paint = () => { soundBtn.innerHTML = `${icon(audio.paused ? 'play' : 'stop')}<span>${audio.paused ? 'Its sound' : 'Stop'}</span>`; };
      soundBtn.onclick = () => { if (!audio.paused) { audio.pause(); audio.currentTime = 0; } else { W.stopSpeech(); $$('video').forEach(v => v.pause()); audio.play().catch(() => { soundBtn.querySelector('span').textContent = 'Sound not found'; }); } };
      audio.onplay = audio.onpause = audio.onended = paint;
    }
    $$('video').forEach(v => { v.onplay = () => { W.stopSpeech(); audio?.pause(); }; });
    $$('[data-shot]').forEach(b => { b.onclick = () => { const m = shots[b.dataset.shot]; $('.cover figure .pic').src = m.src; $('#credit').innerHTML = W.pictureNote(m); $$('[data-shot]').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
    return p.name;
  }
  // Printables only become links once their script is here.
  async function makes(p) {
    const box = $('#makes'), topic = p.kind === 'topic';
    try { await W.need(topic ? 'print-topics.js' : 'print.js'); } catch { box.closest('section').remove(); return; }
    if (!box.isConnected) return;
    const kinds = topic ? PatchTopicPrint.kinds.filter(k => k.id !== 'strip') : PatchPrint.kinds;
    const link = (href, label, hint) => `<a href="${href}">${icon('make')}<span><b>${esc(label)}</b><small>${esc(hint)}</small></span></a>`;
    box.innerHTML = kinds.map(k => link(`#/${topic ? 'print-topic' : 'print'}/${encodeURIComponent(p.id)}/${k.id}`, k.label, k.hint)).join('') + (p.record.photo?.outline ? link(`#/color/${p.id}`, 'Coloring page', 'Print it and color it in') : '');
  }
  W.views.animal = id => article('animal', id);
  W.views.topic = id => article('topic', id);

  /* Quizzes follow the reading level. */
  async function quiz(kind, id) {
    const p = W.getPage(kind, id);
    if (!p) return W.missing();
    const mine = W.turn, d = await read(p);
    if (mine !== W.turn) return null;
    W.speechLang = d.lang;
    const { r, T, lang } = d, all = r.quiz, s = W.subjectOf(p), n = W.nodeOf.get(p), need = Math.min(all.length, Math.ceil(all.length * .6));
    let at = 0, score = 0;
    const frame = html => { put(`<div class="flood quiz-room">${lines(s)}<div class="wrap quiz" lang="${lang}">${html}</div></div>`, { subject: s, trail: [...(n ? trailTo(n) : []), [p.href, p.name]], here: 'Quiz' }); };
    const ask = () => {
      const q = all[at];
      frame(`<p class="steps" role="img" aria-label="${lang === 'es' ? `Pregunta ${at + 1} de ${all.length}` : `Question ${at + 1} of ${all.length}`}">${all.map((_, i) => `<i class="${i < at ? 'full' : i === at ? 'here' : ''}"></i>`).join('')}</p>
        <div class="titled"><h1 tabindex="-1">${esc(q.q)}</h1>${hear(q.q, T.hearQ)}</div>
        <div class="choices">${q.choices.map((c, i) => `<div><button type="button" class="choice" data-i="${i}"><i aria-hidden="true"></i><span>${esc(c)}</span></button>${hear(c)}</div>`).join('')}</div>
        <div class="verdict" role="status"></div><button type="button" class="btn dark big" id="next" hidden>${at === all.length - 1 ? T.finish : T.more}${icon('next')}</button>`);
      const buttons = $$('.choice'), next = $('#next');
      buttons.forEach(b => { b.onclick = () => {
        const right = Number(b.dataset.i) === q.answer;
        if (right) score++; else b.classList.add('wrong');
        buttons.forEach(x => { x.disabled = true; if (Number(x.dataset.i) === q.answer) x.classList.add('right'); });
        const text = `${right ? T.yes : `${T.almost} “${q.choices[q.answer]}”.`} ${q.why}`;
        $('.verdict').innerHTML = `${pocket('tiny')}<p>${esc(text)}</p>`; W.cheer(text);
        next.hidden = false; next.focus();
      }; });
      next.onclick = () => { at++; if (at < all.length) { ask(); $('h1').focus({ preventScroll: true }); scrollTo(0, 0); } else finish(); };
    };
    const finish = () => {
      const won = score >= need;
      if (won) W.addSticker(p, d.level);
      frame(`<div class="result"><div>${won ? `<h1>${T.won}</h1>` : `<h1>${T.close}</h1>`}<p class="what">${lang === 'es' ? `Acertaste ${score} de ${all.length}.` : `You got ${score} out of ${all.length}. ${won ? `${esc(p.name)} is in your sticker book now.` : `Get ${need} right to win the sticker. Read the page again and have another go.`}`}</p>
        <div class="row">${won ? `<a class="btn dark big" href="#/stickers/${W.nodeOf.get(p)?.path[0] || ''}">${icon('stickers')}${T.book}</a>` : `<button type="button" class="btn dark big" id="again">${T.again}</button>`}<a class="btn big" href="${p.href}">${T.back} ${esc(r.name)}</a></div></div>
        <div class="${won ? 'prize' : 'prize not-yet'}">${W.sticker(p, won)}${won ? `<svg class="rays" viewBox="0 0 200 200" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<path d="M100 14V2" transform="rotate(${i * 30} 100 100)"/>`).join('')}</svg>` : ''}</div></div>`);
      W.cheer($('h1').textContent); main.focus({ preventScroll: true }); scrollTo(0, 0);
      const again = $('#again');
      if (again) again.onclick = () => { at = score = 0; ask(); };
    };
    ask();
    return `${p.name} quiz`;
  }
  W.views.quiz = id => quiz('animal', id);
  W.views['topic-quiz'] = id => quiz('topic', id);
})();
