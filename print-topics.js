window.PatchTopicPrint = (() => {
  const kinds = [
    { id: 'article', label: 'Whole article', hint: 'Read every chapter on paper.' },
    { id: 'onepage', label: 'One-page facts', hint: 'Take the big ideas with you.' },
    { id: 'activity', label: 'Activity sheet', hint: 'Draw, finish a fact, and write.' },
    { id: 'words', label: 'Word search', hint: 'Hunt for the topic words. The key prints separately.' },
    { id: 'quiz', label: 'Paper quiz', hint: 'Circle your choices. The key prints separately.' },
    { id: 'cards', label: 'Fold-up fact cards', hint: 'Cut and fold a pocket-sized set of facts.' },
    { id: 'try-it', label: 'Try-it notes', hint: 'Draw or write what you notice as you try it.' },
    { id: 'strip', label: 'Cut-out strip', hint: 'Sort or put clues in order when the article supports it.' },
    { id: 'cite', label: 'Citation', hint: 'Give credit to the article you read.' }
  ];

  const arr = value => Array.isArray(value) ? value : [];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const route = t => `#/topic/${encodeURIComponent(String(t.id ?? ''))}`;
  const printRoute = (t, k) => `#/print-topic/${encodeURIComponent(String(t.id ?? ''))}/${k.id}`;
  const paragraphs = lines => lines.map(line => `<p>${esc(line)}</p>`).join('');
  const web = url => /^https?:\/\//i.test(url || '');
  const link = (url, label) => web(url)
    ? `<a href="${esc(url)}">${esc(label)}</a>` : esc(label);

  const mark = '<svg class="ptp-mark" viewBox="0 0 40 40" aria-hidden="true"><circle cx="16" cy="16" r="11"/><path d="m24 24 10 10M16 11v10m-5-5h10m10-13v8m-4-4h8"/><circle cx="8" cy="32" r="2"/></svg>';
  const lines = n => `<div class="ptp-lines" aria-hidden="true">${'<span></span>'.repeat(n)}</div>`;
  const draw = '<div class="ptp-draw" aria-hidden="true"></div>';
  const note = text => `<p class="ptp-note">${esc(text)}</p>`;
  const section = (title, html) => `<section class="ptp-section"><h2>${esc(title)}</h2>${html}</section>`;
  const rows = items => `<dl class="ptp-rows">${items.map(([label, value]) =>
    `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;

  function imageSource(value) {
    const src = String(value ?? '').trim();
    if (!src || /[\x00-\x1f\\]/.test(src) || (!web(src) && /^(?:[a-z][a-z\d+.-]*:|\/\/|[#?])/i.test(src))) return '';
    try {
      const url = new URL(src, document.baseURI);
      return /^(?:https?:|file:)$/.test(url.protocol) ? url.href : '';
    } catch { return ''; }
  }

  function picture(t) {
    const p = t.photo, src = imageSource(p?.src);
    const fallback = `<div class="ptp-picture-mark" aria-hidden="true">${mark}</div>`;
    if (!src) return fallback;
    const label = p.kind === 'photo' ? 'Photo' : 'Picture';
    return `<figure class="ptp-picture">
      <img src="${esc(src)}" alt="${esc(p.alt || t.name)}"><div hidden class="ptp-picture-mark" aria-hidden="true">${mark}</div>
      <figcaption>${link(p.source, p.title || label)} · ${esc(p.artist || p.creator || 'Creator not listed')} · ${link(p.licenseUrl, p.license || 'License not listed')}${p.changes ? ` · ${esc(p.changes)}` : ''}</figcaption>
    </figure>`;
  }

  function sheet(t, tag, body, nameLine = false) {
    return `<article class="ptp-sheet">
      <header class="ptp-heading">
        <div class="ptp-ribbon"><span>${mark}Wonder Patch</span>${nameLine ? '<span class="ptp-name">Name <i></i></span>' : ''}</div>
        <p class="ptp-tag">${esc(tag)}</p><h1>${esc(t.name || 'Topic')}</h1>
      </header>${body}
    </article>`;
  }

  function pickGap(t, facts, chapters, words) {
    const first = facts.map(([, value]) => value);
    const candidates = [...first, ...chapters.flatMap(([, text]) => text)]
      .filter(value => typeof value === 'string' && value.length <= 125);
    for (const term of [...words.map(([w]) => w), ...candidates.flatMap(text => text.match(/\b[a-z]{5,12}\b/gi) || [])]) {
      if (typeof term !== 'string' || !/^[\p{L}][\p{L} -]{1,20}$/u.test(term)) continue;
      const literal = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, 'iu');
      for (const text of candidates) {
        const match = re.exec(text);
        if (match && text.length >= match[0].length + 15 && !re.test(text.slice(match.index + match[0].length))) {
          return `<p class="ptp-word-help">Word to use: <b>${esc(match[0])}</b></p><p>${esc(text.slice(0, match.index))}<span class="ptp-blank" aria-label="blank"></span>${esc(text.slice(match.index + match[0].length))}</p>`;
        }
      }
    }
    return `<p>${esc(t.name)} taught me that <span class="ptp-blank" aria-label="blank"></span>.</p>`;
  }

  function rng(key) {
    let state = 2166136261;
    for (const c of String(key)) state = Math.imul(state ^ c.codePointAt(0), 16777619);
    return n => {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      return (state >>> 0) % n;
    };
  }

  const foldLetters = text => String(text).normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z]/g, '');

  function puzzle(t, glossary) {
    const unique = new Map();
    for (const [word] of glossary) {
      const joined = foldLetters(word);
      const options = joined.length <= 16 ? [word] : word.split(/[\s-]+/);
      for (const label of options) {
        const letters = foldLetters(label);
        if (letters.length >= 2 && letters.length <= 16 && !unique.has(letters)) unique.set(letters, label);
      }
    }
    if (!unique.size) {
      const word = String(t.name || '').match(/[a-z]{3,16}\b/i)?.[0];
      if (word) unique.set(foldLetters(word), word);
    }
    const targets = [...unique].sort((a, b) => b[0].length - a[0].length).slice(0, 3);
    const n = Math.max(8, ...targets.map(([w]) => w.length));
    const rand = rng(t.id ?? t.name), filler = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const across = (r, c, i) => r * n + c + i;
    const down = (r, c, i) => (r + i) * n + c;
    const paths = word => [across, down].flatMap((offset, d) =>
      Array.from({ length: n * n }, (_, j) => [Math.floor(j / n), j % n])
        .filter(([r, c]) => (d ? r : c) + word.length <= n)
        .map(([r, c]) => Array.from(word, (_, i) => offset(r, c, i))));
    const choices = targets.map(([w]) => paths(w));
    let cells, occupied;
    for (let attempt = 0; attempt < 80; attempt++) {
      cells = Array(n * n).fill('');
      occupied = 0;
      targets.forEach(([word], i) => {
        const options = choices[i].filter(path => path.every((j, k) => !cells[j] || cells[j] === word[k]));
        if (!options.length) return;
        const path = options[rand(options.length)];
        path.forEach((j, k) => { cells[j] = word[k]; });
        occupied++;
      });
      cells = cells.map(c => c || filler[rand(filler.length)]);
      if (occupied === targets.length && targets.every(([w], i) => choices[i].filter(path =>
        path.every((j, k) => cells[j] === w[k])).length === 1)) break;
    }
    if (occupied !== targets.length) {
      targets.forEach(([word], row) => Array.from(word).forEach((c, i) => { cells[row * n + i] = c; }));
    }
    // Include every answer on the key even if one word occurs inside another.
    const placed = targets.map(([word, label], i) => ({
      word, label, paths: choices[i].filter(path => path.every((j, k) => cells[j] === word[k]))
    })).filter(p => p.paths.length);
    return { n, cells, placed };
  }

  function wordGrid({ n, cells, placed }, answers) {
    const highlights = new Set(placed.flatMap(p => p.paths.flat()));
    return `<table class="ptp-grid" aria-label="${answers ? 'Word search answer grid' : 'Word search letter grid'}"><tbody>${Array.from({ length: n }, (_, r) =>
      `<tr>${cells.slice(r * n, (r + 1) * n).map((c, i) =>
        `<td${answers && highlights.has(r * n + i) ? ' class="ptp-found"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <ul class="ptp-bank">${placed.map(({ word, label, paths }) => `<li><b>${esc(word)}</b>${label.toUpperCase() !== word ? ` (${esc(label)})` : ''}${answers ? ` — ${paths.map(path =>
        `row ${Math.floor(path[0] / n) + 1}, column ${path[0] % n + 1}, ${path[1] - path[0] === 1 ? 'across' : 'down'}`).join('; ')}` : ''}</li>`).join('')}</ul>`;
  }

  // Reviewed against the source sentences; edited text disables that strip until reviewed again.
  const sequences = {
    liquids: ['From cup to bowl', ['Water sits high in a tall, narrow cup.', 'Pour all that water into a wide bowl.', 'The water looks lower, but there is just as much.']],
    melting: ['Watch an ice cube change', ['Set an ice cube on a plate in a warm room.', 'Soon a little pool forms around the cube.', 'The cube gets smaller as the pool grows.']],
    evaporation: ['A wet mark dries', ['Make a small wet mark on a dry plate.', 'The water evaporates without boiling on a stove.', 'Look at the spot again when the plate looks dry.']],
    dissolving: ['Follow the sugar', ['Dry sugar looks like a pile of tiny grains.', 'Stir a small pinch into a cup of water.', 'The grains get smaller and disappear from view.']],
    clouds: ['How tiny drops make a cloud', ['Air that holds water vapor can cool down.', 'Some of the water vapor turns into tiny drops.', 'Together, those drops can make a cloud you see.']],
    thunderstorms: ['From lightning to thunder', ['Lightning is a bright flash of electricity.', 'Lightning heats the air around it very quickly.', 'That air pushes outward and makes the sound called thunder.']],
    'how-some-fossils-turn-to-stone': ['How wood can turn to stone', ['Mud or sand can cover a fallen tree.', ['Water moves through tiny spaces in the buried wood.', 'The water carries minerals into those little spaces.'], 'Over time, minerals build up and fill the gaps.']],
    'the-work-of-paleontologists': ['From the field to the lab', ['The team marks the find on a map.', 'When allowed, the team lifts it for study.', 'At the lab, workers carefully remove extra rock.']]
  };
  const matterClues = ['The book and air go in the matter group.', 'Sunlight is not matter, even when it fills a room.'];

  function cutOut(t) {
    const chapters = ['s1', 's2', 's3', 's4', 's5'].map(k => arr(t.sections?.[k]));
    const text = chapters.flat();
    if (t.id === 'what-is-matter' && matterClues.every(clue => text.includes(clue))) {
      return `<p>Ask a grown-up to help cut on the dashed lines. Put each clue in a group.</p>
        <div class="ptp-sort"><div><b>Matter</b></div><div><b>Not matter</b></div></div>
        <ul class="ptp-cut"><li>Sunlight</li><li>A book</li><li>Air</li></ul>`;
    }
    let spec = Object.hasOwn(sequences, t.id) ? sequences[t.id] : null;
    if (spec && !spec[1].flat().every(step => text.includes(step))) spec = null;
    if (!spec) {
      const signals = [/^First,\s+(.+)$/i, /^(?:Next|Then),\s+(.+)$/i, /^Finally,\s+(.+)$/i];
      for (const chapter of chapters) {
        for (let i = 0; i + signals.length <= chapter.length; i++) {
          const steps = signals.map((signal, offset) => signal.exec(chapter[i + offset])?.[1]);
          if (steps.every(Boolean)) { spec = ['Follow the steps', steps]; break; }
        }
        if (spec) break;
      }
    }
    if (!spec) return '';
    const [label, steps] = spec;
    return `<h2>${esc(label)}</h2><p>Ask a grown-up to help cut on the dashed lines. Put the clues in order, from what happens first to what happens last.</p>
      <ul class="ptp-cut">${[steps[2], steps[0], steps[1]].map(step => `<li>${esc([step].flat().join(' '))}</li>`).join('')}</ul>`;
  }

  function citation(t) {
    const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
    const url = web(location.href) ? new URL(route(t), location.href).href : '';
    return { text: `“${t.name || 'Topic'}” — Wonder Patch${url ? `, ${url}` : ''}. Read ${date}.`, url };
  }

  function bodyFor(kind, t, subject, allTopics, strip) {
    const chapters = ['s1', 's2', 's3', 's4', 's5'].flatMap((key, i) => {
      const text = arr(t.sections?.[key]).filter(Boolean);
      const label = arr(subject?.chapters).find(c => c?.key === key)?.label || `Chapter ${i + 1}`;
      return text.length ? [[label, text]] : [];
    });
    const facts = arr(t.facts).filter(f => f?.label && f?.value).map(f => [f.label, f.value]);
    const words = Object.entries(t.words || {}).filter(([word, definition]) => word && typeof definition === 'string');
    const quiz = arr(t.quiz).filter(q => q?.q && arr(q.choices).length && Number.isInteger(q.answer) && q.answer in q.choices);
    const page = (body, name = false, tag = kind.label) => sheet(t, tag, body, name);
    const summary = t.summary ? `<p class="ptp-lead">${esc(t.summary)}</p>` : '';
    const glossary = words.length ? section('Words to know', rows(words)) : '';

    switch (kind.id) {
      case 'article': {
        const sources = arr(t.sources).filter(s => s?.title || s?.url);
        const related = arr(t.related).map(id => arr(allTopics).find(x => x?.id === id)).filter(Boolean).slice(0, 3);
        return page(`${summary}<div class="ptp-intro">${picture(t)}${facts.length ? section('Quick facts', rows(facts)) : ''}</div>
          ${chapters.map(([label, text]) => section(label, paragraphs(text))).join('')}${glossary}
          ${t.tryIt ? section('Try it', paragraphs([t.tryIt])) : ''}
          ${sources.length ? section('Sources', `<ul class="ptp-sources">${sources.map(s => `<li>${link(s.url, s.title || s.url)}</li>`).join('')}</ul>`) : ''}
          ${related.length ? `<aside class="ptp-screen"><p>Read next: ${related.map(x => `<a href="${esc(route(x))}">${esc(x.name)}</a>`).join(' · ')}</p></aside>` : ''}`);
      }
      case 'onepage':
        return page(`${summary}<div class="ptp-intro">${picture(t)}${facts.length ? section('Quick facts', rows(facts.slice(0, 4))) : ''}</div>
          <div class="ptp-sampler">${chapters.map(([label, [line]]) => section(label, paragraphs([line]))).join('')}</div>
          ${glossary}`);
      case 'activity':
        return page(`${section('1 · Draw an idea from the article', draw)}${section('2 · Finish the fact', pickGap(t, facts, chapters, words))}
          ${section('3 · One thing I learned', lines(3))}`, true);
      case 'words': {
        const grid = puzzle(t, words);
        if (!grid.placed.length) return page(note('There are no words to hide for this topic yet.'));
        return page(`<p>Circle each word. Look left to right or top to bottom.</p>${wordGrid(grid, false)}`, true) +
          page(`<p>Read the bold, underlined letters to check your work. Count rows from the top and columns from the left.</p>${wordGrid(grid, true)}`, false, 'Word search · Answer key');
      }
      case 'quiz': {
        if (!quiz.length) return page(note('There are no quiz questions for this topic yet.'));
        const letter = i => String.fromCharCode(65 + i);
        const list = answers => `<ol class="ptp-quiz">${quiz.map(q => `<li><b>${esc(q.q)}</b>${answers
          ? `<p><strong>${letter(q.answer)} · ${esc(q.choices[q.answer])}</strong></p>${q.why ? paragraphs([q.why]) : ''}`
          : `<ul>${q.choices.map((c, i) => `<li><span>${letter(i)}</span>${esc(c)}</li>`).join('')}</ul>`}</li>`).join('')}</ol>`;
        return page(`<p>Circle the letter next to your answer.</p>${list(false)}`, true) +
          page(list(true), false, 'Paper quiz · Answer key');
      }
      case 'cards': {
        const set = facts.length ? facts : chapters.slice(0, 3).map(([label, [text]]) => [label, text]);
        return page(set.length ? `<p>With a grown-up, cut around each card on the dashed edge. Fold on the dotted middle line so both printed sides face out.</p>
          <ul class="ptp-cards">${set.map(([label, value]) => `<li><div>${mark}<b>${esc(label)}</b><small>${esc(t.name)}</small></div><div><p>${esc(value)}</p></div></li>`).join('')}</ul>` : note('No facts are available to make cards yet.'));
      }
      case 'try-it':
        return page(t.tryIt ? `${section('Your task', `<p class="ptp-task">${esc(t.tryIt)}</p>`)}
          ${section('When or where I tried it', lines(1))}
          ${section('Sketch a clue', draw)}${section('What I noticed', lines(2))}`
          : note('This article does not have a try-it task yet.'), Boolean(t.tryIt));
      case 'strip':
        return page(strip || note('This article does not have a cut-out strip.'));
      case 'cite': {
        const c = citation(t);
        return page(`<p>Tell your reader where you found your facts. You can use this line in your report.</p>
          <blockquote class="ptp-citation">${esc(c.text)}</blockquote>
          ${c.url ? '' : note('This copy was opened from a file. Open the website to include a web address.')}
          ${section('A fact I used', lines(2))}`);
      }
      default: return '';
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch { return false; }
  }

  function render(container, topic, kindId, subject, allTopics) {
    const t = topic || {}, kind = kinds.find(k => k.id === kindId) || kinds[0];
    const s = subject || arr(window.PATCH_SUBJECTS).find(x => x?.id === t.subject);
    const strip = cutOut(t);
    const title = `${t.name || 'Topic'} — ${kind.label}`;
    const root = document.createElement('div');
    root.className = 'ptp-root';
    if (/^#[0-9a-f]{6}$/i.test(s?.color || '')) root.style.setProperty('--ptp-subject', s.color);
    root.innerHTML = `<div class="ptp-controls ptp-screen">
      <a class="ptp-back" href="${esc(route(t))}">← Back to ${esc(t.name || 'topic')}</a>
      <nav aria-label="Topic printables">${kinds.filter(k => k.id !== 'strip' || strip).map(k =>
        `<a href="${esc(printRoute(t, k))}"${kind === k ? ' aria-current="page"' : ''} title="${esc(k.hint)}">${esc(k.label)}</a>`).join('')}</nav>
      <div class="ptp-actions">${kind.id !== 'strip' || strip ? '<button type="button" class="ptp-print">Print or save PDF</button>' : ''}
      ${kind.id === 'cite' ? '<button type="button" class="ptp-copy">Copy citation</button><span class="ptp-status" role="status"></span>' : ''}</div>
    </div><div class="ptp-stage">${bodyFor(kind, t, s, allTopics, strip)}</div>`;
    container.replaceChildren(root);
    const images = [...root.querySelectorAll('img')];
    images.forEach(img => {
      const fallback = () => { img.hidden = true; img.nextElementSibling.hidden = false; img.parentElement.classList.add('ptp-broken'); };
      img.addEventListener('error', fallback, { once: true });
      if (img.complete && !img.naturalWidth) fallback();
    });
    const print = root.querySelector('.ptp-print');
    if (print) print.onclick = async () => {
      print.disabled = true;
      try {
        await Promise.race([Promise.allSettled(images.map(img => img.decode())), new Promise(resolve => setTimeout(resolve, 1500))]);
        if (root.isConnected) window.print();
      } finally { print.disabled = false; }
    };
    const copy = root.querySelector('.ptp-copy');
    if (copy) copy.onclick = async () => {
      const quote = root.querySelector('.ptp-citation'), status = root.querySelector('.ptp-status');
      if (await copyText(quote.textContent)) { status.textContent = 'Citation copied.'; return; }
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(quote);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      status.textContent = copied ? 'Citation copied.' : 'Citation selected. Use your device’s Copy command.';
    };
    return title;
  }

  return { kinds, render };
})();
