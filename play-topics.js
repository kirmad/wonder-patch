(() => {
  const icon = path => `<svg class="ptg-icon" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  const GAMES = [
    { id: 'word-lanterns', label: 'Word Lanterns', hint: 'Shine a light on a word. Pick what it means in the article.',
      icon: icon('<path d="M15 9a5 5 0 0 1 10 0m-12 3h14l4 6-4 14H13L9 18zm-4 6h22M16 24h8M20 21v6"/>') },
    { id: 'mailroom-trays', label: 'Mailroom Trays', hint: 'Deliver each article card to the subject tray where Wonder Patch files it.',
      icon: icon('<path d="M4 26h11l2 3h6l2-3h11v8H4zm6-4V7h20v15M10 8l10 8 10-8"/>') },
    { id: 'sentence-press', label: 'Sentence Press', hint: 'Put the word tiles in order to print the exact sentence from the article.',
      icon: icon('<path d="M9 27V15h22v12m-16-12V6h10v9M6 27h28v6H6zm9-6h10m-5-9h1"/>') },
    { id: 'clue-repair', label: 'Clue Repair', hint: 'One answer on the noticeboard got swapped. Find the mixed-up note.',
      icon: icon('<path d="M14 30l13-13m-3-8 3 5 5 1-4 5-5-1-10 11-5-1-1-5 11-10-1-5 5-4zm5 18 4 4m-2-8 5 1"/>') },
    { id: 'shelf-stray', label: 'Shelf Stray', hint: 'All but one of these articles live on the named shelf. Find the one filed somewhere else.',
      icon: icon('<path d="M5 30h30M8 29V10h6v19m4 0V10h6v19m4-18 4-1 5 16-4 2"/>') },
    { id: 'picture-pockets', label: 'Picture Pockets', hint: 'Open a picture pocket and a name pocket. Remember what you see to make pairs.',
      icon: icon('<path d="M5 13h14v19H5zm16-5h14v19H21zm3 14 4-5 4 5M8 23h8m-7 4h6"/>') },
    { id: 'question-stepping-stones', label: 'Question Stepping Stones', hint: 'Pick a subject, then visit its articles one question at a time.',
      icon: icon('<ellipse cx="9" cy="30" rx="6" ry="3"/><ellipse cx="28" cy="23" rx="7" ry="4"/><ellipse cx="13" cy="15" rx="6" ry="3"/><path d="M29 16V5l7 3-7 3"/>') },
    { id: 'shape-spool', label: 'Shape Spool', hint: 'Follow the shape pattern or count how it grows. Pick what comes next.',
      icon: icon('<circle cx="9" cy="15" r="5"/><path d="M17 20l5-10 5 10zm13-9h7v8h-7zM7 28h26m-4-4 4 4-4 4"/>') }
  ];

  const text = value => typeof value === 'string' ? value.trim() : '';
  const key = value => text(value).normalize('NFKC').replace(/\s+/g, ' ').toLowerCase();
  const list = value => Array.isArray(value) ? value : [];
  function unique(items, keyOf) {
    const seen = new Set();
    return items.filter(item => {
      const k = keyOf(item);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  function distinct(items, keyOf) {
    const counts = new Map();
    for (const item of items) {
      const k = keyOf(item);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return items.filter(item => counts.get(keyOf(item)) === 1);
  }
  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  const take = (items, n) => shuffle(items).slice(0, n);
  function indexBy(items, keyOf) {
    const indexed = new Map();
    for (const item of items) {
      const k = keyOf(item);
      if (!indexed.has(k)) indexed.set(k, []);
      indexed.get(k).push(item);
    }
    return indexed;
  }

  function getSupport(topics, subjects) {
    const all = unique(list(topics).filter(t => text(t?.id) && text(t.name)), t => t.id);
    const names = distinct(all, t => key(t.name));
    const shelves = distinct(unique(list(subjects).filter(s => text(s?.id) && text(s.name)), s => s.id), s => key(s.name));
    const bySubject = indexBy(names, t => t.subject);
    const quizzes = all.map(t => ({ t, qs: distinct(list(t.quiz).filter(q =>
      text(q?.q) && Number.isInteger(q.answer) && q.answer >= 0 &&
      q.answer < list(q.choices).length && q.choices.length >= 2 &&
      q.choices.every(c => text(c)) && new Set(q.choices.map(key)).size === q.choices.length
    ), q => key(q.q)) })).filter(x => x.qs.length);
    const byQuizSubject = indexBy(quizzes, x => x.t.subject);
    const groups = shelves.flatMap(s => {
      const byGroup = indexBy(bySubject.get(s.id) || [], t => t.group);
      return distinct(unique(list(s.groups).filter(g => text(g?.id) && text(g.name)), g => g.id), g => key(g.name))
        .map(g => ({ s, g, items: byGroup.get(g.id) || [] })).filter(x => x.items.length);
    });
    return {
      'word-lanterns': all.flatMap(t => {
        const entries = distinct(distinct(Object.entries(t.words || {}).filter(([w, d]) => text(w) && text(d)), ([w]) => key(w)), ([, d]) => key(d));
        return entries.length >= 2 ? [{ t, entries }] : [];
      }),
      'mailroom-trays': shelves.map(s => ({ s, items: bySubject.get(s.id) || [] })).filter(x => x.items.length),
      'sentence-press': all.flatMap(t => {
        const sentences = ['s1', 's2', 's3', 's4', 's5'].flatMap(k => list(t.sections?.[k])).map(text).filter(s => {
          const tiles = s.split(/\s+/);
          return /^[\p{Lu}\p{N}][^.!?]*[.!?]$/u.test(s) && tiles.length >= 4 && tiles.length <= 8 && new Set(tiles).size > 1;
        });
        return sentences.length ? [{ t, sentences }] : [];
      }),
      'clue-repair': quizzes.filter(x => x.qs.length >= 2),
      'shelf-stray': groups.filter(x => x.items.length >= 2 && groups.length > 1)
        .map(x => ({ ...x, others: groups.filter(y => y !== x) })),
      'picture-pockets': distinct(names.filter(t => text(t.photo?.src) || text(t.emoji)),
        t => text(t.photo?.src) ? `photo:${text(t.photo.src)}` : `emoji:${t.emoji.replace(/[\uFE0E\uFE0F]/g, '').trim()}`),
      'question-stepping-stones': shelves.map(s => ({ s, items: byQuizSubject.get(s.id) || [] })).filter(x => x.items.length >= 2),
      // Shape rules have their own data; the article is a reading suggestion, not a source of answers.
      'shape-spool': all.slice().sort((a, b) => Number(/pattern|sequence|timeline|count/i.test(b.name)) - Number(/pattern|sequence|timeline|count/i.test(a.name)))
    };
  }
  const minimum = { 'shape-spool': 1, 'question-stepping-stones': 1, 'shelf-stray': 1 };
  const available = (id, support) => support[id].length >= (minimum[id] ?? 2);
  const active = new WeakMap();

  function desk(container, game, helpers) {
    const { esc, say, stopSpeech, pic } = helpers;
    const root = document.createElement('section');
    const controller = new AbortController();
    root.className = `ptg-desk ptg-${game.id}`;
    const hear = (value, label) => say && value ? `<button type="button" class="ptg-button ptg-hear" data-ptg-say="${esc(value)}">${esc(label)}</button>` : '';
    root.innerHTML = `<header class="ptg-header">${game.icon}<div><p class="ptg-tag">Wonder Patch · Topic play</p><h1>${esc(game.label)}</h1></div></header>
      <p class="ptg-intro">${esc(game.hint)}</p>${hear(game.hint, 'Hear the rules')}
      <div class="ptg-panel"></div><p class="ptg-status" role="status" aria-live="polite" aria-atomic="true"></p><div class="ptg-actions"></div>`;
    const panel = root.querySelector('.ptg-panel');
    const actions = root.querySelector('.ptg-actions');
    const status = root.querySelector('.ptg-status');
    const speak = value => { stopSpeech?.(); say?.(value); };
    const button = (label, command, index = 0, extra = '') =>
      `<button type="button" class="ptg-button${extra}" data-ptg-command="${command}" data-ptg-index="${index}">${esc(label)}</button>`;
    const link = t => `<a class="ptg-link" href="#/topic/${encodeURIComponent(t.id)}">Read: ${esc(t.name)}</a>`;
    // The shared picture helper supplies the site's escaped image or emoji markup.
    const picture = t => `<span class="ptg-picture" aria-hidden="true" data-ptg-fallback="${esc(t.name)}">${
      pic ? pic(text(t.photo?.src) ? t : { ...t, photo: null }) : text(t.photo?.src) ? `<img src="${esc(t.photo.src)}" alt="">` : `<span>${esc(text(t.emoji) || t.name)}</span>`
    }</span>`;
    const tell = value => { status.textContent = value; };
    const title = (heading, progress) => `${progress ? `<p class="ptg-progress">${esc(progress)}</p>` : ''}<h2 tabindex="-1">${esc(heading)}</h2>`;
    const focusHeading = () => panel.querySelector('h2').focus();
    const show = (markup, focus) => {
      tell('');
      actions.replaceChildren();
      panel.innerHTML = markup;
      if (focus) focusHeading();
    };
    const ui = {
      panel, actions, esc, button, hear, link, picture, tell, title, show, action: () => {},
      end(praise, topics, again) {
        const articles = unique(topics, t => t.id);
        show(`<div class="ptg-finish"><span class="ptg-stamp" aria-hidden="true">✓</span>${title('All done!')}<p>${esc(praise)}</p>
          <div class="ptg-replay">${button('Play again', 'again', 0, ' ptg-main')}${articles.length ? '<h3>Keep exploring</h3>' : ''}</div>
          ${articles.length ? `<div class="ptg-links">${articles.map(link).join('')}</div>` : ''}</div>`, true);
        ui.action = command => { if (command === 'again') again(true); };
      }
    };
    root.addEventListener('click', e => {
      const control = e.target.closest('button');
      if (!control || control.disabled || control.getAttribute('aria-disabled') === 'true') return;
      if (control.hasAttribute('data-ptg-say')) speak(control.dataset.ptgSay);
      else if (control.dataset.ptgCommand) {
        if (['next', 'again', 'subject'].includes(control.dataset.ptgCommand)) stopSpeech?.();
        ui.action(control.dataset.ptgCommand, Number(control.dataset.ptgIndex), control);
      }
    }, { signal: controller.signal });
    root.addEventListener('error', e => {
      if (e.target.tagName !== 'IMG') return;
      const holder = e.target.closest('.ptg-picture');
      if (holder) holder.textContent = holder.dataset.ptgFallback;
    }, { capture: true, signal: controller.signal });
    container.replaceChildren(root);
    return { ui, cleanup() {
      if (controller.signal.aborted) return;
      controller.abort();
      root.remove();
      active.delete(container);
      stopSpeech?.();
    } };
  }

  const choice = (label, right = false, art = '') => ({ label, right, art });
  function rounds(ui, make, praise, chooseAgain, focus = false) {
    const { esc, button, hear, link, title, show, panel, actions, tell } = ui;
    const steps = make();
    let n = 0;
    const done = [];
    const replay = chooseAgain || (focus => rounds(ui, make, praise, null, focus));
    function showRound(focus) {
      const step = steps[n];
      const { options, prompt, context, extra, layout = 'notes' } = step;
      const opts = layout === 'trays' || layout === 'shapes' ? options : shuffle(options);
      const right = opts.findIndex(x => x.right);
      const heard = [prompt, context, step.spoken, ...opts.map(x => x.label)].filter(Boolean).join(' ');
      show(`${title(prompt, `Card ${n + 1} of ${steps.length}`)}${context ? `<p class="ptg-context">${esc(context)}</p>` : ''}
        ${extra || ''}<div class="ptg-tools">${hear(heard, 'Hear this card')}</div>
        <div class="ptg-options ptg-${layout}" role="group" aria-label="Choices">${opts.map((x, i) =>
          `<button type="button" class="ptg-button ptg-option" data-ptg-command="pick" data-ptg-index="${i}">${x.art}<span>${esc(x.label)}</span></button>`
        ).join('')}</div>`, focus);
      let solved = false;
      ui.action = (command, i, b) => {
        if (command === 'next' && solved) {
          if (++n < steps.length) showRound(true);
          else ui.end(praise, done, replay);
          return;
        }
        if (command !== 'pick' || solved) return;
        if (i !== right) {
          b.setAttribute('aria-disabled', 'true');
          tell(step.retry || 'Good try. Take another look and try a different card.');
          return;
        }
        solved = true;
        b.classList.add('ptg-right');
        b.insertAdjacentHTML('beforeend', '<span class="ptg-check">✓ Found it</span>');
        panel.querySelectorAll('[data-ptg-command="pick"]').forEach(el => { el.disabled = true; });
        if (step.t) done.push(step.t);
        actions.innerHTML = button(n + 1 < steps.length ? 'Next card' : 'Finish', 'next', 0, ' ptg-main') + (step.t ? link(step.t) : '');
        tell(step.yes);
        actions.firstElementChild.focus();
      };
    }
    showRound(focus);
  }

  function wordLanterns(ui, pool) {
    rounds(ui, () => take(pool, 4).map(({ t, entries }) => {
      const [answer, ...rest] = take(entries, 3);
      return { t, prompt: `What does “${answer[0]}” mean?`, context: `Word from ${t.name}`,
        options: [choice(answer[1], true), ...rest.map(([, d]) => choice(d))],
        yes: `You found the meaning! “${answer[0]}” means: ${answer[1]}.` };
    }), 'You looked closely at words and found what they mean.');
  }

  function mailroom(ui, pool) {
    rounds(ui, () => {
      const trays = take(pool, 3);
      const cards = shuffle(trays.flatMap(x => take(x.items, 2)));
      return cards.map((t, i) => ({
        t, layout: 'trays', prompt: 'Which subject tray gets this article?', context: t.name,
        extra: `<div class="ptg-parcel">${ui.picture(t)}<span>${ui.esc(text(t.summary) || t.name)}</span></div>`,
        spoken: text(t.summary),
        options: trays.map(({ s }) => {
          const count = cards.slice(0, i).filter(x => x.subject === s.id).length;
          return choice(`${s.name} · ${count} delivered`, s.id === t.subject, '<span class="ptg-tray" aria-hidden="true"></span>');
        }),
        retry: `Keep looking. Think about what “${t.name}” is about.`,
        yes: `Delivered! “${t.name}” goes in ${trays.find(x => x.s.id === t.subject).s.name}.`
      }));
    }, 'You kept sorting until every article was delivered.');
  }

  function sentencePress(ui, pool) {
    const { esc, title, show, button, hear, tell, panel, actions, link } = ui;
    let steps, at;
    function start(focus) {
      steps = take(pool, 3).map(({ t, sentences }) => ({ t, sentence: take(sentences, 1)[0] }));
      at = 0;
      showSentence(focus);
    }
    function showSentence(focus) {
      const { t, sentence } = steps[at];
      const target = sentence.split(/\s+/);
      const tiles = shuffle(target);
      if (tiles.every((w, i) => w === target[i])) {
        const other = tiles.findIndex(w => w !== tiles[0]);
        [tiles[0], tiles[other]] = [tiles[other], tiles[0]];
      }
      const placed = [];
      show(`${title('Can you print this sentence?', `Page ${at + 1} of ${steps.length}`)}
        <p class="ptg-context">From ${esc(t.name)}:</p><p class="ptg-model">${esc(sentence)}</p>
        <div class="ptg-tools">${hear(sentence, 'Hear the sentence')}</div>
        <p class="ptg-label">Your printing line</p><p class="ptg-line"></p>
        <div class="ptg-tiles" role="group" aria-label="Word tiles">${tiles.map((w, i) => button(w, 'tile', i)).join('')}</div>`, focus);
      const line = panel.querySelector('.ptg-line');
      const buttons = [...panel.querySelectorAll('[data-ptg-command="tile"]')];
      actions.innerHTML = button('Undo last word', 'undo');
      const undo = actions.firstElementChild;
      const paint = () => {
        line.textContent = placed.length ? placed.map(i => tiles[i]).join(' ') : 'Pick the first word.';
        buttons.forEach((b, i) => { b.disabled = placed.includes(i); });
        undo.disabled = !placed.length;
      };
      paint();
      ui.action = (command, i) => {
        if (command === 'tile' && placed.length < target.length) {
          if (tiles[i] !== target[placed.length]) return tell(`Good try. Look at word ${placed.length + 1} in the article sentence.`);
          placed.push(i);
          paint();
          if (placed.length === target.length) {
            tell(`You printed it! ${sentence}`);
            actions.innerHTML = button(at + 1 < steps.length ? 'Next sentence' : 'Finish', 'next', 0, ' ptg-main') + link(t);
            actions.firstElementChild.focus();
          } else {
            tell(`“${tiles[i]}” fits. ${placed.length} of ${target.length} words placed.`);
            (buttons.slice(i + 1).find(x => !x.disabled) || buttons.find(x => !x.disabled)).focus();
          }
        } else if (command === 'undo' && placed.length < target.length && placed.length) {
          const back = placed.pop();
          paint();
          tell(`“${tiles[back]}” is back with the word tiles.`);
          buttons[back].focus();
        } else if (command === 'next' && placed.length === target.length) {
          if (++at < steps.length) showSentence(true);
          else ui.end('You took it one word at a time and put each sentence in order.', steps.map(x => x.t), start);
        }
      };
    }
    start(false);
  }

  function clueRepair(ui, pool) {
    rounds(ui, () => take(pool, 3).map(({ t, qs }) => {
      const [changed, ...rest] = take(qs, 3);
      const mixed = take(changed.choices.filter((_, i) => i !== changed.answer), 1)[0];
      return { t, prompt: 'Which note has the mixed-up answer?', context: `Quiz notes from ${t.name}`,
        options: [choice(`${changed.q} Answer: ${mixed}`, true), ...rest.map(q => choice(`${q.q} Answer: ${q.choices[q.answer]}`))],
        retry: 'That answer matches the article’s quiz. Look for the note that needs a repair.',
        yes: `You caught the swap! The real answer is “${changed.choices[changed.answer]}”. ${text(changed.why)}`.trim() };
    }), 'You checked the notes carefully and repaired the answers that got swapped.');
  }

  function shelfStray(ui, pool) {
    rounds(ui, () => {
      return take(pool, 3).map(({ s, g, items, others }) => {
        const elsewhere = take(others, 1)[0];
        const stray = take(elsewhere.items, 1)[0];
        return { t: stray, prompt: 'Which article is filed on a different shelf?', context: `Shelf: ${s.name} › ${g.name}`,
          options: [...take(items, 2).map(t => choice(t.name)), choice(stray.name, true)],
          retry: `This article is on the “${g.name}” shelf. Which one is not?`,
          yes: `You spotted it! “${stray.name}” is filed under ${elsewhere.s.name} › ${elsewhere.g.name}.` };
      });
    }, 'You read the shelf labels and found the article that didn’t belong each time.');
  }

  function picturePockets(ui, pool) {
    const { esc, title, show, button, tell, picture, actions, panel } = ui;
    function start(focus) {
      const chosen = take(pool, 3);
      const pictures = shuffle(chosen).map(t => ({ t, photo: true }));
      const cards = pictures.concat(shuffle(chosen).map(t => ({ t, photo: false })));
      const faceUp = new Set(), matched = new Set();
      const row = (start, label) => `<div class="ptg-pocket-row" role="group" aria-label="${label}">${
        cards.slice(start, start + chosen.length).map((_, i) => button('', 'pocket', start + i, ' ptg-pocket')).join('')
      }</div>`;
      show(`${title('Find the pockets that go together')}<p class="ptg-label">Pictures</p>${row(0, 'Picture pockets')}
        <p class="ptg-label">Names</p>${row(chosen.length, 'Name pockets')}`, focus);
      const pockets = [...panel.querySelectorAll('.ptg-pocket')];
      const paint = () => pockets.forEach((b, i) => {
        const { t, photo } = cards[i];
        const up = faceUp.has(i), found = matched.has(i);
        const kind = photo ? 'Picture' : 'Name';
        const number = i % chosen.length + 1;
        b.setAttribute('aria-label', `${kind} pocket ${number}: ${up || found ? t.name : 'closed'}${found ? ', matched' : ''}`);
        b.classList.toggle('ptg-open', up || found);
        b.classList.toggle('ptg-right', found);
        b.disabled = found;
        b.innerHTML = up || found ? (photo ? picture(t) : `<b>${esc(t.name)}</b>`) : `<span aria-hidden="true">${photo ? '◇' : 'Aa'} <small>${number}</small></span>`;
        if (found) b.insertAdjacentHTML('beforeend', '<span class="ptg-check" aria-hidden="true">✓</span>');
      });
      paint();
      ui.action = (command, i) => {
        if (command === 'close') {
          const first = faceUp.values().next().value;
          faceUp.clear();
          paint();
          actions.replaceChildren();
          tell('Pockets closed. Use what you remember and try another pair.');
          pockets[first]?.focus();
          return;
        }
        if (command !== 'pocket' || matched.has(i) || faceUp.has(i) || faceUp.size === 2) return;
        const first = faceUp.values().next().value;
        const { t, photo } = cards[i];
        if (first !== undefined && cards[first].photo === photo) {
          tell(`Keep the first pocket open. Try a ${photo ? 'name' : 'picture'} pocket next.`);
          return;
        }
        faceUp.add(i);
        if (faceUp.size === 1) {
          paint();
          tell(`One pocket is open. Now open a ${photo ? 'name' : 'picture'} pocket.`);
        } else if (cards[first].t === t) {
          matched.add(first).add(i);
          faceUp.clear();
          if (matched.size === cards.length) return ui.end('You kept looking and remembering until every picture had its name.', chosen, start);
          paint();
          tell(`You matched ${t.name}! ${matched.size / 2} of ${chosen.length} pairs.`);
          (pockets.slice(i + 1).find(x => !x.disabled) || pockets.find(x => !x.disabled)).focus();
        } else {
          paint();
          tell('These two pockets are different. Look at both, then close them.');
          actions.innerHTML = button('Close the two pockets', 'close', 0, ' ptg-main');
          actions.firstElementChild.focus();
        }
      };
    }
    start(false);
  }

  function steppingStones(ui, pool) {
    function choose(focus) {
      ui.show(`${ui.title('Where will you go?')}<div class="ptg-options ptg-subjects" role="group" aria-label="Subjects">${
        pool.map(({ s }, i) => ui.button(s.name, 'subject', i)).join('')
      }</div>`, focus);
      ui.action = (command, i) => {
        if (command !== 'subject') return;
        const { s, items } = pool[i];
        rounds(ui, () => take(items, 5).map(({ t, qs }) => {
          const q = take(qs, 1)[0];
          return { t, prompt: q.q, context: `${s.name} › ${t.name}`,
            options: q.choices.map((c, i) => choice(c, i === q.answer)),
            yes: `You worked it out! ${text(q.why) || q.choices[q.answer]}` };
        }), 'You took the trail one question at a time and kept thinking through the tricky spots.', choose, true);
      };
    }
    choose(false);
  }

  const SHAPES = {
    circle: '<circle cx="10" cy="10" r="7"/>',
    triangle: '<path d="M10 2 18 17H2Z"/>',
    square: '<rect x="3" y="3" width="14" height="14" rx="1"/>',
    diamond: '<path d="m10 1 9 9-9 9-9-9Z"/>'
  };
  const shape = (name, count = 1) => `<svg viewBox="0 0 ${count * 20} 20" class="ptg-shape ptg-shape-${name}" aria-hidden="true">${
    Array.from({ length: count }, (_, i) => `<g transform="translate(${i * 20} 0)">${SHAPES[name]}</g>`).join('')
  }</svg>`;
  function shapeSpool(ui, pool) {
    const strip = (cells, labels) => `<ol class="ptg-strip" aria-label="Sequence">${cells.map((cell, i) =>
      `<li aria-label="${labels[i]}">${cell}</li>`).join('')}<li class="ptg-gap" aria-label="Missing piece">?</li></ol>`;
    rounds(ui, () => {
      const patterns = [2, 3].map(size => {
        const symbols = take(Object.keys(SHAPES), 3);
        const sequence = Array.from({ length: size * 2 + 1 }, (_, i) => symbols[i % size]);
        const answer = symbols[1];
        return { prompt: 'Which shape comes next?', context: `The same ${size === 2 ? 'two' : 'three'} shapes repeat in order.`,
          extra: strip(sequence.map(name => shape(name)), sequence),
          spoken: `The sequence is ${sequence.join(', ')}. Then a missing shape`,
          options: shuffle(symbols.map(name => choice(name, name === answer, shape(name)))), layout: 'shapes',
          yes: `You followed the repeat! The next shape is a ${answer}.` };
      });
      const start = take([1, 2], 1)[0];
      const counts = [start, start + 1, start + 2];
      const answer = start + 3;
      const labels = counts.map(n => `${n} ${n === 1 ? 'circle' : 'circles'}`);
      return [...patterns, { t: pool[0], prompt: 'Which patch comes next?', context: 'Add one circle at every step.',
        extra: strip(counts.map(n => shape('circle', n)), labels), spoken: `The patches are ${labels.join(', ')}. Then a missing patch`,
        options: shuffle([answer - 1, answer, answer + 1].map(n => choice(`${n} circles`, n === answer, shape('circle', n)))), layout: 'shapes',
        yes: `You counted one more. The next patch has ${answer} circles!` }];
    }, 'You spotted repeating shapes and counted how a sequence grows.');
  }

  const play = [wordLanterns, mailroom, sentencePress, clueRepair, shelfStray, picturePockets, steppingStones, shapeSpool];
  window.PatchTopicPlay = {
    needsText: id => ['word-lanterns', 'sentence-press', 'clue-repair', 'question-stepping-stones'].includes(id),
    get games() {
      const ids = window.PATCH_TOPIC_FILES?.games;
      if (ids) return GAMES.filter(g => ids.includes(g.id));
      const support = getSupport(window.PATCH_TOPICS, window.PATCH_SUBJECTS);
      return GAMES.filter(g => available(g.id, support));
    },
    render(container, gameId, topics = window.PATCH_TOPICS, subjects = window.PATCH_SUBJECTS, helpers) {
      active.get(container)?.();
      const index = GAMES.findIndex(g => g.id === gameId);
      const support = getSupport(topics, subjects);
      if (index < 0 || !available(gameId, support)) {
        container.replaceChildren();
        return () => {};
      }
      const { ui, cleanup } = desk(container, GAMES[index], helpers);
      active.set(container, cleanup);
      play[index](ui, support[gameId]);
      return cleanup;
    }
  };
})();
