window.PatchPrint = (() => {
  const KINDS = [
    { id: 'article', label: 'Whole article', hint: 'Every chapter, with facts and new words' },
    { id: 'onepage', label: 'One-page facts', hint: 'The best bits on a single page' },
    { id: 'activity', label: 'Activity sheet', hint: 'Draw it, finish the facts and write' },
    { id: 'words', label: 'Word search', hint: 'Find the hidden words, with an answer page' },
    { id: 'quiz', label: 'Paper quiz', hint: 'Three questions, with an answer page' },
    { id: 'cards', label: 'Fact cards', hint: 'Cut, fold and collect three animals' },
    { id: 'puppet', label: 'Stick puppet', hint: 'Make a puppet and tell its story' },
    { id: 'cite', label: 'Say where I read it', hint: 'A citation for a school report' }
  ];
  const GROUPS = { fish: 'Fish', sharks: 'Sharks', whales: 'Whales and Dolphins', mammals: 'Mammals', birds: 'Birds', reptiles: 'Reptiles', amphibians: 'Amphibians', bugs: 'Bugs', 'sea-creatures': 'Sea Creatures' };
  const DIETS = { herbivore: 'Plants', carnivore: 'Other animals', omnivore: 'Plants and animals' };
  const CHAPTERS = [['body', 'Body'], ['habitat', 'Home'], ['food', 'Food'], ['life', 'Growing up'], ['fun', 'Wow!']];
  const PATCHES = [
    '<rect x="2" y="2" width="20" height="20" rx="4" fill="#ffc94d"/>',
    '<circle cx="12" cy="12" r="10.5" fill="#ff8f70"/>',
    '<path d="M12 1l11 21H1z" fill="#8ed0b4"/>',
    '<path d="M12 1l11 11-11 11L1 12z" fill="#a9b8f5"/>',
    '<path d="M2 2h9a11 11 0 0 1 11 11v9h-9A11 11 0 0 1 2 11z" fill="#ffc94d"/>'
  ];
  const LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="18" height="18" rx="4" fill="#ffc94d"/><circle cx="30" cy="10" r="9" fill="#ff8f70"/><path d="M10 21l9 18H1z" fill="#8ed0b4"/><path d="M30 21l9 9-9 9-9-9z" fill="#a9b8f5"/></svg>';
  const COMMON = new Set('main real time known world found closely about above across after again all almost along also although always among and another any are around away back because been before began behind being below best better between both but call called came can cannot come comes could did does done down during each either else enough even ever every few find first five for four from full gave get gets give gives goes going good got great grow grows had half has have having help helps her here hers him his how into its itself just keep keeps kind kinds know known last less let like likes little live lives long look looks lot lots made make makes many may mean might more most mostly move moves much must named near need needs never next nine not now off often one only onto open other others our out over own part parts people place places put quite rather ready really same see seem seems several she should show since six some something sometimes soon stay stays still such take takes ten than that the their them then there these they thing things this those three through too took toward turn turns two under until upon use used uses usually very want was way ways well went were what when where which while who whole whose why will with within without work works would year years yes yet you your seven eight eats eating animal animals'.split(' '));
  // Kept out of word lists and out of the random letters between them.
  const RUDE = 'ASS ARSE BUM BUTT BOOB BRA CRAP CUM CUNT COCK DAMN DICK DIE DEAD DUMB DYKE FAG FART FAT FUC FUK FUCK GAY GUN HATE HELL HOE HOMO IDIOT KILL KKK KNOB NAZI NIG NUDE PEE PENIS PISS POO PORN PUSSY RAPE SEX SHIT SHAG SLAG SLUT SPIC STUPID SUCK SUCKS TIT TWAT UGLY WANK WEED WHORE WTF XXX'.split(' ');

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const isWeb = url => /^https?:\/\//i.test(url || '');
  const lines = (a, key) => a.sections?.[key] || [];
  const allLines = a => CHAPTERS.flatMap(([key]) => lines(a, key));
  const patch = i => `<svg class="pp-patch" viewBox="0 0 24 24" aria-hidden="true">${PATCHES[i % PATCHES.length]}</svg>`;
  const groupName = a => GROUPS[a.group] || a.group || 'Animals';
  const facts = a => [
    ['Size', [a.size, a.sizeCompare].filter(Boolean).join(', ')],
    ['Lives in', (a.where || []).join(', ')],
    ['Eats', DIETS[a.diet] || a.diet]
  ].filter(f => f[1]);
  const factList = a => `<dl class="pp-facts">${facts(a).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  const glossary = a => {
    const words = Object.entries(a.words || {});
    return words.length ? `<section class="pp-gloss"><h2>${words.length > 1 ? 'Words' : 'A word'} to know</h2><dl>${words.map(([w, m]) => `<div><dt>${esc(w)}</dt><dd>${esc(m)}</dd></div>`).join('')}</dl></section>` : '';
  };
  const pic = (a, fallback) => `<div class="pp-pic${a.photo ? '' : ' pp-nopic'}">${a.photo ? `<img src="${esc(a.photo.src)}" alt="${esc(a.name)}">` : ''}<span class="pp-alt">${fallback || `<i>${esc(a.emoji || '🐾')}</i>`}</span></div>`;
  const credit = (a, note = '') => {
    const p = a.photo;
    if (!p) return '';
    return `<p class="pp-credit"><b>${esc(a.name)} photo:</b> ${esc(p.artist || 'Unknown')}. ${esc(p.license || '')}${isWeb(p.licenseUrl) ? ` (${esc(p.licenseUrl)})` : ''}.${isWeb(p.source) ? ` ${esc(p.source)}` : ''}${note ? ` ${note}` : ''}</p>`;
  };
  const writing = n => `<div class="pp-lines">${'<div class="pp-line"></div>'.repeat(n)}</div>`;
  const title = (a, over) => `<div class="pp-title">${over ? `<p>${esc(over)}</p>` : ''}<h1>${esc(a.name)}</h1></div>`;

  function random(seedText) {
    let seed = 2166136261;
    for (const c of seedText) seed = Math.imul(seed ^ c.codePointAt(0), 16777619);
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mixed(list, rnd) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  const plain = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/['’]s\b/gi, '');
  const tokens = s => (plain(s).match(/[\p{L}'’]+/gu) || []).filter(w => /^[a-z]+$/i.test(w));
  function spread(all) {
    const count = new Map();
    for (const a of all) for (const w of new Set(tokens(allLines(a).join(' ')).map(w => w.toLowerCase()))) count.set(w, (count.get(w) || 0) + 1);
    return w => count.get(w.toLowerCase()) || 0;
  }

  // Each sheet is a fixed box that fits inside both Letter and A4 margins.
  function sheet(html, { name = false, foot = '', cls = '' } = {}) {
    const el = document.createElement('section');
    el.className = `pp-sheet ${cls}`;
    el.innerHTML = `<div class="pp-in"><div class="pp-top"><span class="pp-brand">${LOGO}Wonder Patch</span>${name ? '<span class="pp-name">My name<i></i></span>' : ''}</div><div class="pp-body pp-fit">${html}</div><div class="pp-foot">${foot}<p class="pp-num"></p></div></div>`;
    return el;
  }
  const tooTall = el => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
  function fit(el) {
    for (let size = 1; size > .5; size -= .04) {
      el.style.setProperty('--pp-fit', size.toFixed(2));
      if (!tooTall(el)) return;
    }
  }

  const makers = {
    article(a, all, stage) {
      const add = (html, first) => {
        const s = sheet(html, { cls: 'pp-article' });
        stage.append(s);
        if (!first) s.querySelector('.pp-body').insertAdjacentHTML('beforeend', `<p class="pp-more">${esc(a.name)}, continued</p>`);
        return s.querySelector('.pp-body');
      };
      const node = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
      let body = add(`${title(a, groupName(a))}<div class="pp-lead">${pic(a)}${factList(a)}</div>`, true);
      let fresh = false;
      const place = el => {
        body.append(el);
        if (!tooTall(body)) { fresh = false; return; }
        if (!fresh) { el.remove(); body = add(''); fresh = true; return place(el); }
        const extra = [];
        while (tooTall(body) && el.querySelectorAll('p').length > 1) { const p = el.querySelector('p:last-of-type'); extra.unshift(p); p.remove(); }
        fresh = false;
        if (extra.length) { const rest = document.createElement('section'); rest.append(...extra); place(rest); }
      };
      CHAPTERS.forEach(([key, label], i) => {
        if (lines(a, key).length) place(node(`<section class="pp-chapter"><h2>${patch(i)}${label}</h2>${lines(a, key).map(s => `<p>${esc(s)}</p>`).join('')}</section>`));
      });
      const words = glossary(a);
      if (words) place(node(words));
      if (a.photo) place(node(`<section class="pp-source"><h2>About the photo</h2>${credit(a)}</section>`));
    },

    onepage(a, all, stage) {
      const wow = lines(a, 'fun');
      stage.append(sheet(`${title(a, groupName(a))}
        <div class="pp-lead">${pic(a)}${factList(a)}</div>
        <div class="pp-four">${CHAPTERS.slice(0, 4).map(([key, label], i) => lines(a, key).length ? `<section><h2>${patch(i)}${label}</h2>${lines(a, key).slice(0, 2).map(s => `<p>${esc(s)}</p>`).join('')}</section>` : '').join('')}</div>
        ${wow.length ? `<section class="pp-wow"><h2>Wow!</h2><p>${esc(wow[0])}</p></section>` : ''}${glossary(a)}`, { foot: credit(a) }));
    },

    activity(a, all, stage) {
      const rnd = random(a.id + 'activity'), seen = spread(all);
      const gloss = new Set(Object.keys(a.words || {}).map(w => w.toLowerCase()));
      const own = new Set(tokens(a.name).map(w => w.toLowerCase()));
      const used = new Set();
      const gaps = CHAPTERS.slice(0, 3).map(([key, label]) => {
        const options = lines(a, key).flatMap((text, row) => [...text.matchAll(/(?<![\p{L}'’-])[a-z]{4,12}(?![\p{L}'’-])/gu)].map(m => {
          const w = m[0], many = seen(w);
          return { text, at: m.index, w, score: (gloss.has(w) ? 8 : 0) + (many > 2 && many < 40 ? 3 : 0) + (w.length < 9 ? 1 : 0) - (/(ly|ed|ing|er|est)$/.test(w) ? 3 : 0) - row * .5 + Math.min(m.index / text.length, 1) * 2 };
        })).filter(o => !COMMON.has(o.w) && !own.has(o.w) && !used.has(o.w) && !RUDE.includes(o.w.toUpperCase())).sort((x, y) => y.score - x.score);
        const pick = options[0];
        if (!pick) return { label, html: '<span class="pp-gap pp-wide"></span>' };
        used.add(pick.w);
        return { label, word: pick.w, html: `${esc(pick.text.slice(0, pick.at))}<span class="pp-gap"></span>${esc(pick.text.slice(pick.at + pick.w.length))}` };
      });
      const bank = mixed(gaps.filter(g => g.word).map(g => g.word), rnd);
      stage.append(sheet(`${title(a, 'Draw it, find it, write it')}
        <section class="pp-draw"><h2>${patch(0)}Draw it in its wild home</h2><div></div></section>
        <section class="pp-gaps"><h2>${patch(1)}Finish the facts</h2>${bank.length ? `<p class="pp-bank">Pick from: ${bank.map(w => `<b>${esc(w)}</b>`).join(' ')}</p>` : ''}
        <dl>${gaps.map(g => `<div><dt>${g.label}</dt><dd>${g.html}</dd></div>`).join('')}</dl></section>
        <section><h2>${patch(2)}One thing I learned</h2>${writing(3)}</section>`, { name: true }));
    },

    words(a, all, stage) {
      const puzzle = wordSearch(a, all);
      const list = `<ul class="pp-words">${puzzle.placed.map(p => `<li>${p.word}</li>`).join('')}</ul>`;
      stage.append(sheet(`${title(a, 'Word search')}<p class="pp-how">Circle each word. Words go across <b>→</b> or down <b>↓</b>.</p>${gridSvg(puzzle, false)}${list}`, { name: true }));
      stage.append(sheet(`${title(a, 'Word search answers')}<p class="pp-how">Did you find all ${puzzle.placed.length}?</p>${gridSvg(puzzle, true)}${list}`));
    },

    quiz(a, all, stage) {
      const quiz = a.quiz || [], letter = i => String.fromCharCode(65 + i);
      stage.append(sheet(`<div class="pp-headpic">${title(a, 'Quiz time')}${pic(a)}</div><p class="pp-how">Read each question. Color the circle by your answer.</p>
        <ol class="pp-quiz">${quiz.map(q => `<li><h2>${esc(q.q)}</h2><ul>${q.choices.map((c, i) => `<li><i>${letter(i)}</i>${esc(c)}</li>`).join('')}</ul></li>`).join('')}</ol>`, { name: true, foot: credit(a) }));
      stage.append(sheet(`${title(a, 'Quiz answers')}
        <ol class="pp-quiz pp-answers">${quiz.map(q => `<li><h2>${esc(q.q)}</h2><p><i>${letter(q.answer)}</i><b>${esc(q.choices[q.answer])}</b></p><p>${esc(q.why)}</p></li>`).join('')}</ol>
        <section class="pp-score"><h2>Color one patch for each answer you got right</h2><div>${quiz.map((_, i) => patch(i)).join('')}</div></section>`));
    },

    cards(a, all, stage) {
      const near = x => (x.sub === a.sub ? 0 : 2) + (x.photo ? 0 : 1);
      const set = [a, ...all.filter(x => x.id !== a.id && x.group === a.group).sort((x, y) => near(x) - near(y)).slice(0, 2)];
      stage.append(sheet(`<p class="pp-how"><b>1.</b> Cut along the dashed lines. <b>2.</b> Fold down the middle. <b>3.</b> Glue the backs together. Collect them all!</p>
        ${set.map(x => `<div class="pp-card" data-group="${esc(x.group)}"><div class="pp-front">${pic(x)}<div class="pp-fit"><h2>${esc(x.name)}</h2><p>${esc(groupName(x))}</p></div></div>
          <div class="pp-back pp-fit"><h2>${esc(x.name)}</h2>${factList(x)}${lines(x, 'fun').length ? `<p class="pp-fun"><b>Wow!</b> ${esc(lines(x, 'fun')[0])}</p>` : ''}</div></div>`).join('')}`, { cls: 'pp-cards', foot: set.map(x => credit(x)).join('') }));
    },

    puppet(a, all, stage) {
      const spot = a.where?.[0], place = spot ? `in ${/ocean/i.test(spot) ? 'the ' : ''}${spot}` : 'far away';
      stage.append(sheet(`<div class="pp-puppet"><div class="pp-cut">${pic(a, `<b>Draw your<br>${esc(a.name)}<br>here</b>`)}</div><div class="pp-tab">${esc(a.name)}<small>Tape the stick behind here</small></div></div>
        <ol class="pp-steps"><li>${a.photo ? '' : 'Draw and color your animal. '}Cut along the dashed line.</li><li>Tape a craft stick to the back of the tab.</li><li>Put on a puppet show!</li></ol>
        <section class="pp-tale"><h2>Tell a story</h2>
        <p>One day ${esc(place)}, ${esc(a.name)} woke up and saw<i></i></p>
        <p>${esc(a.name)} wanted to eat, but<i></i></p>
        <p>Then a new friend came along and said<i></i></p>
        <p>At the end, everyone<i></i></p></section>`, { foot: credit(a, 'Cropped.') }));
    },

    cite(a, all, stage) {
      const c = citation(a);
      stage.append(sheet(`${title(a, 'Where I read it')}
        <p>When you use facts in a report, tell people where you found them. This is called a <b>citation</b>.</p>
        <section class="pp-cite"><h2>${patch(0)}Citation (MLA style)</h2><p id="pp-citation">${c.html}</p></section>
        <section><h2>${patch(1)}What the parts mean</h2><dl class="pp-facts">${c.parts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>
        ${c.url ? '' : '<p class="pp-note">This page was opened from a computer file, so it has no web address to list. Open the website to get a citation with one.</p>'}
        <section><h2>${patch(2)}A fact I used in my report</h2>${writing(3)}</section>`, { name: true }));
    }
  };

  function citation(a) {
    const now = new Date();
    const months = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
    const date = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    const site = document.title.split('|').pop().trim() || 'Wonder Patch';
    const url = isWeb(location.href) ? `${location.host}${location.pathname}#/animal/${encodeURIComponent(a.id)}` : '';
    const build = (name, book, link) => `“${name}.” ${book}${url ? `, ${link}` : ''}. Accessed ${date}.`;
    return {
      url,
      text: build(a.name, site, url),
      html: build(esc(a.name), `<i>${esc(site)}</i>`, esc(url)),
      parts: [['Article', a.name], ['Website', site], ...(url ? [['Address', url]] : []), ['Day I read it', date]]
    };
  }

  function wordSearch(a, all) {
    const rnd = random(a.id + 'words'), seen = spread(all), up = w => w.toUpperCase();
    const article = new Map();
    for (const w of tokens(allLines(a).join(' ')).map(up)) article.set(w, (article.get(w) || 0) + 1);
    const score = ([w, n]) => { const many = seen(w); return n * 2 + (many > 1 && many < 40 ? 3 : 0) - (/(LY|ED|ING|EST)$/.test(w) ? 2 : 0) + rnd(); };
    const extras = [...article].filter(([w]) => w.length > 3 && w.length < 9 && !COMMON.has(w.toLowerCase())).map(e => [e[0], score(e)]).sort((x, y) => y[1] - x[1]).map(e => e[0]);
    const chosen = [];
    for (const w of [...tokens(a.name), ...Object.keys(a.words || {}).flatMap(tokens)].map(up).concat(extras)) {
      if (chosen.length === 10) break;
      if (w.length < 3 || w.length > 14 || RUDE.includes(w)) continue;
      if (!chosen.some(c => c.includes(w) || w.includes(c))) chosen.push(w);
    }
    chosen.sort((x, y) => y.length - x.length);
    const size = Math.max(12, ...chosen.map(w => w.length));
    for (let tries = 0; ; tries++) {
      if (tries && tries % 60 === 0) chosen.pop();
      const puzzle = fillGrid(chosen, size, rnd);
      if (puzzle) return { ...puzzle, size, placed: mixed(puzzle.placed, rnd) };
    }
  }

  function fillGrid(words, size, rnd) {
    const cells = Array(size * size).fill(''), placed = [];
    const run = (x, y, dx, dy, n) => Array.from({ length: n }, (_, i) => (y + dy * i) * size + x + dx * i);
    for (const word of words) {
      let ok = false;
      for (let t = 0; t < 150 && !ok; t++) {
        const down = rnd() < .5 ? 1 : 0, across = 1 - down;
        const x = Math.floor(rnd() * (size - across * (word.length - 1))), y = Math.floor(rnd() * (size - down * (word.length - 1)));
        const spots = run(x, y, across, down, word.length);
        if (spots.every((c, i) => !cells[c] || cells[c] === word[i])) {
          spots.forEach((c, i) => { cells[c] = word[i]; });
          placed.push({ word, x, y, down });
          ok = true;
        }
      }
      if (!ok) return null;
    }
    const fixed = cells.map(Boolean), letters = 'ABCDEFGHIKLMNOPRSTUVWY';
    const letter = () => letters[Math.floor(rnd() * letters.length)];
    cells.forEach((c, i) => { if (!c) cells[i] = letter(); });
    const answers = new Set(placed.map(p => run(p.x, p.y, 1 - p.down, p.down, p.word.length).join()));
    // Change filler letters until they spell nothing rude and no word appears twice.
    for (let pass = 0; pass < 200; pass++) {
      let clean = true;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) {
        if (!dx && !dy) continue;
        for (const w of [...RUDE, ...words]) {
          const ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1);
          if (cells[y * size + x] !== w[0] || ex < 0 || ey < 0 || ex >= size || ey >= size) continue;
          const spots = run(x, y, dx, dy, w.length);
          if (!spots.every((c, i) => cells[c] === w[i])) continue;
          const loose = spots.find(c => !fixed[c]);
          if (loose !== undefined) { cells[loose] = letter(); clean = false; }
          else if (words.includes(w) && !answers.has(spots.join()) && !answers.has(spots.slice().reverse().join())) return null;
        }
      }
      if (clean) return { cells, placed, fixed };
    }
    return null;
  }

  function gridSvg({ cells, placed, fixed, size }, key) {
    const u = 40, all = size * u;
    return `<svg class="pp-grid" viewBox="-3 -3 ${all + 6} ${all + 6}" role="img" aria-label="${key ? 'Word search answers' : 'Word search letters'}"><rect x="-1" y="-1" width="${all + 2}" height="${all + 2}" rx="14" fill="#fff" stroke="#3b2549" stroke-width="3"/>
      ${key ? placed.map(p => `<rect x="${p.x * u + 4}" y="${p.y * u + 4}" width="${(p.down ? 1 : p.word.length) * u - 8}" height="${(p.down ? p.word.length : 1) * u - 8}" rx="16" fill="none" stroke="#a33a1c" stroke-width="3"/>`).join('') : ''}
      ${cells.map((c, i) => `<text x="${(i % size + .5) * u}" y="${(Math.floor(i / size) + .5) * u + 9}" ${key && !fixed[i] ? 'fill="#8d8093"' : `fill="#3b2549" ${key ? 'font-weight="bold"' : ''}`}>${c}</text>`).join('')}</svg>`;
  }

  async function copy(button, a, status) {
    const c = citation(a);
    let ok = true;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([c.text], { type: 'text/plain' }), 'text/html': new Blob([c.html], { type: 'text/html' }) })]);
    } catch {
      const range = document.createRange(), selection = getSelection();
      range.selectNodeContents(document.getElementById('pp-citation'));
      selection.removeAllRanges();
      selection.addRange(range);
      ok = document.execCommand('copy');
      if (ok) selection.removeAllRanges();
    }
    status.textContent = ok ? 'Copied! Now paste it in your report.' : 'The citation is selected. Press Ctrl+C or Command+C to copy it.';
  }

  const loaded = img => img.complete ? Promise.resolve() : new Promise(done => { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); });

  function render(container, a, kindId, allAnimals) {
    const kind = KINDS.find(k => k.id === kindId) || KINDS[0];
    container.innerHTML = `<div class="pp-root" data-group="${esc(a.group)}"><div class="pp-controls">
      <a class="pp-link" href="#/animal/${encodeURIComponent(a.id)}">Back to ${esc(a.name)}</a><h1>${esc(kind.label)}</h1><p>${esc(kind.hint)}</p>
      <nav aria-label="Things to print">${KINDS.map(k => `<a href="#/print/${encodeURIComponent(a.id)}/${k.id}" ${k === kind ? 'aria-current="page"' : ''}>${esc(k.label)}</a>`).join('')}</nav>
      <div class="pp-actions"><button type="button" class="pp-print">Save as PDF or print</button>${kind.id === 'cite' ? '<button type="button" class="pp-copy">Copy citation</button>' : ''}</div>
      <p class="pp-status" role="status"></p><p class="pp-tip">To save a file, choose “Save as PDF” in the print window. Print at 100% size.</p></div><div class="pp-stage"></div></div>`;
    const root = container.firstElementChild, stage = root.querySelector('.pp-stage'), status = root.querySelector('.pp-status');
    makers[kind.id](a, allAnimals?.length ? allAnimals : [a], stage);
    stage.querySelectorAll('.pp-fit').forEach(fit);

    const sheets = [...stage.children];
    sheets.forEach((s, i) => {
      const label = sheets.length > 1 ? `Page ${i + 1} of ${sheets.length}` : '';
      s.setAttribute('aria-label', label || kind.label);
      s.querySelector('.pp-num').textContent = [`${a.name}: ${kind.label}`, label].filter(Boolean).join(' · ');
    });

    const images = [...stage.querySelectorAll('img')];
    images.forEach(img => {
      const shape = () => img.parentElement.style.setProperty('--pp-ratio', Math.min(1.45, Math.max(.8, img.naturalWidth / img.naturalHeight || 1.33)));
      const failed = () => img.parentElement.classList.add('pp-nopic');
      img.addEventListener('load', shape, { once: true });
      img.addEventListener('error', failed, { once: true });
      if (img.complete) (img.naturalWidth ? shape : failed)();
    });

    const print = root.querySelector('.pp-print');
    print.onclick = async () => {
      print.disabled = true;
      status.textContent = images.every(i => i.complete) ? '' : 'Getting the pictures ready…';
      await Promise.race([
        Promise.all(images.map(img => loaded(img).then(() => img.decode()).catch(() => {}))),
        new Promise(done => setTimeout(done, 10000))
      ]);
      print.disabled = false;
      status.textContent = '';
      if (print.isConnected) window.print();
    };
    const copyButton = root.querySelector('.pp-copy');
    if (copyButton) copyButton.onclick = () => copy(copyButton, a, status);

    const zoom = () => stage.style.setProperty('--pp-zoom', Math.min(1, root.clientWidth / 816).toFixed(3));
    zoom();
    if (window.ResizeObserver) new ResizeObserver(zoom).observe(root);
    return `${a.name}: ${kind.label}`;
  }

  return { kinds: KINDS, render };
})();
