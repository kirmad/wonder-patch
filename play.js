(() => {
  const icon = body => `<svg class="pl-icon" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const GAMES = [
    { id: 'pairs', label: 'Patch Pairs', hint: 'Turn over two patches. Match each photo with its name.',
      icon: icon('<rect x="4" y="9" width="22" height="26" rx="4" fill="var(--sun)"/><path d="M9 29l6-9 6 9z"/><rect x="22" y="15" width="22" height="26" rx="4" fill="var(--card)"/><path d="M28 25h10M28 32h7"/>') },
    { id: 'scramble', label: 'Mixed-Up Names', hint: 'The letters got muddled! Tap them in order to spell the animal’s name.',
      icon: icon('<rect x="3" y="20" width="18" height="18" rx="4" fill="var(--card)" transform="rotate(-12 12 29)"/><rect x="26" y="8" width="18" height="18" rx="4" fill="var(--sun)" transform="rotate(10 35 17)"/><path d="M31 21l4-9 4 9M32.500 18h5M9 25v9h6M28 38h13m-4-4l4 4-4 4"/>') },
    { id: 'jigsaw', label: 'Photo Fix', hint: 'The photo is in pieces! Tap two pieces to swap them, or drag one onto another.',
      icon: icon('<rect x="5" y="7" width="38" height="34" rx="4" fill="var(--card)"/><path d="M24 7v34M5 24h38"/><path d="M24 7h15a4 4 0 0 1 4 4v13H24z" fill="var(--sun)"/><path d="M10 37l5-7 5 7"/>') },
    { id: 'sort', label: 'Sorting Baskets', hint: 'Look at the animal. Which basket does it belong in?',
      icon: icon('<circle cx="24" cy="9" r="5" fill="var(--sun)"/><path d="M24 17v6m-4-3l4 4 4-4"/><path d="M4 28h17l-3 14H7zM27 28h17l-3 14H30z" fill="var(--card)"/><path d="M8 34h9M31 34h9"/>') },
    { id: 'sounds', label: 'Who Said That?', hint: 'Play the sound and listen closely. Which animal made it?',
      icon: icon('<path d="M8 19v11h8l10 8V11l-10 8z" fill="var(--sun)"/><path d="M32 18c3 4 3 9 0 13M38 12c6 7 6 18 0 25"/>') },
    { id: 'would-you-rather', label: 'This or That?', hint: 'Pick the one you like best. There is no wrong answer!',
      icon: icon('<path d="M24 44V20M24 27L10 13M24 27l14-14"/><path d="M8 22V11h11M40 22V11H29"/><circle cx="24" cy="8" r="4" fill="var(--sun)"/>') },
    { id: 'jokes', label: 'Giggle Patch', hint: 'Can you guess the funny ending? Tap to find out.',
      icon: icon('<rect x="5" y="6" width="38" height="36" rx="10" fill="var(--sun)"/><path d="M14 19l4-3 4 3M27 19l4-3 4 3M13 26h22c0 7-5 11-11 11s-11-4-11-11z"/>') }
  ];

  const GROUPS = {
    fish: ['Fish', 'it lives in water, has fins and breathes with gills'],
    sharks: ['Sharks', 'its skeleton is bendy cartilage instead of hard bone'],
    whales: ['Whales and Dolphins', 'it lives in water but comes up to breathe air'],
    mammals: ['Mammals', 'it breathes air, and its babies drink milk'],
    birds: ['Birds', 'it has feathers and a beak'],
    reptiles: ['Reptiles', 'it has scales and breathes air'],
    amphibians: ['Amphibians', 'it belongs with frogs and salamanders, and starts life in an egg with no hard shell'],
    bugs: ['Bugs', 'it has jointed legs and no bones, and lives on land'],
    'sea-creatures': ['Sea Creatures', 'it lives in the sea and has no backbone']
  };
  const DIETS = {
    herbivore: ['Plants', 'plants'], carnivore: ['Other animals', 'other animals'], omnivore: ['Plants and animals', 'both plants and animals']
  };

  const JOKES = [
    ['sloth', 'What did the sloth say when it won the race?', '“What race? I’m still walking home from last year’s party.”'],
    ['giraffe', 'Why did the giraffe lose at hide-and-seek?', 'Its feet were under the bed, but its head was upstairs.'],
    ['common-octopus', 'Why was the octopus late for the snowball fight?', 'It had to put on four pairs of mittens.'],
    ['emperor-penguin', 'Why did the penguin bring a towel to the picnic?', 'The chairs were made of ice, and it was a sunny day.'],
    ['zebra', 'Why did the zebra bring crayons to picture day?', 'It heard the photos would be in color.'],
    ['electric-eel', 'Why did everyone invite the electric eel to go camping?', 'It never needed batteries for its flashlight.'],
    ['tarantula', 'Why did the tarantula miss the start of the soccer game?', 'It was still tying shoe number eight.'],
    ['kangaroo', 'What did the sign on the kangaroo’s pouch say?', '“Baby on board. Bumpy ride ahead!”'],
    ['hermit-crab', 'What did the hermit crab say when the sleepover ended?', '“Bye! I’ll just grab my house and go.”'],
    ['bald-eagle', 'Why did the bald eagle buy a hairbrush?', 'To show everyone they had its name all wrong.'],
    ['king-cobra', 'Why didn’t the cobra wear a scarf in the cold?', 'It said, “I already look like one!”'],
    ['pufferfish', 'Who brought a balloon to the reef party?', 'Nobody. That was the pufferfish, feeling shy.'],
    ['clownfish', 'What did the anemone say when the clownfish came home?', '“Wipe your fins, please. I’m ticklish.”'],
    ['flamingo', 'Why did the flamingo buy only one rain boot?', 'Its other foot was taking the day off.'],
    ['sea-star', 'What happens when you tell a sea star, “Good job”?', 'You get a high five from every direction.'],
    ['moon-jellyfish', 'What did the jellyfish need to make a sandwich?', 'Just bread and peanut butter. It was already the jelly.'],
    ['koala', 'How did the koala like the movie?', 'It said the chair was the best part. Zzzz.'],
    ['bat', 'What did the bat say about its upside-down painting?', '“It looks perfect from up here!”'],
    ['great-white-shark', 'Who has the busiest job at the shark’s house?', 'The tooth fairy!'],
    ['archerfish', 'Why did the archerfish get a job in the garden?', 'It could water the flowers without leaving the pond.'],
    ['chameleon', 'Why did the teacher send back the chameleon’s school photo?', 'She thought it was a picture of the curtains.'],
    ['gorilla', 'What did the gorilla say when the band had no drum?', '“That’s all right. I brought my chest.”'],
    ['african-elephant', 'Why didn’t the elephant need a hose to wash the car?', 'It was wearing one on its face.'],
    ['firefly', 'Why couldn’t the firefly fall asleep?', 'Somebody left it switched on.'],
    ['honey-bee', 'Everyone clapped for the bee’s dance. What did the bee say?', '“That wasn’t a dance. That was the way to the flowers!”'],
    ['ant', 'What did the ant say while carrying a whole cookie?', '“Could somebody hold the door?”'],
    ['ladybug', 'How did the ladybug finish the dot-to-dot book so fast?', 'It had been practicing on its own back.'],
    ['sea-otter', 'Why did the sea otter bring a rock to the restaurant?', 'It likes to use its own silverware.'],
    ['walrus', 'Why did the walrus say no to a toothbrush?', 'It asked for a broom instead.'],
    ['giant-panda', 'What did the panda order at the pizza shop?', '“One bamboo pizza, please. No cheese, no sauce, no pizza.”'],
    ['green-sea-turtle', 'Why didn’t the sea turtle pack a tent for vacation?', 'It was already wearing the roof.'],
    ['swordfish', 'Why did the swordfish get a job at the donut shop?', 'It could carry a dozen on its nose.'],
    ['barn-owl', 'Why did the owl eat pancakes at bedtime?', 'For an owl, that’s breakfast!'],
    ['hummingbird', 'What did the hummingbird say when it was told to sit still?', '“This is me sitting still!”'],
    ['ostrich', 'Why did the ostrich bring a bucket to breakfast?', 'It needed an egg cup that would fit.'],
    ['blue-whale', 'What happened when the blue whale sat in the front row?', 'Everybody else watched the whale.'],
    ['polar-bear', 'What did the polar bear say when it climbed into the freezer?', '“Ooh, who turned up the heat?”'],
    ['red-fox', 'Why did the fox put a white sock on its tail?', 'It had run out of feet.'],
    ['tiger', 'Why did the tiger wear polka dots to the party?', 'Even a tiger needs a day off from stripes.'],
    ['scarlet-macaw', 'How did the macaw lose the quiet game?', 'It shouted, “Look how quiet I am!”']
  ];

  const EAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 11h.01M12 11h.01M16 11h.01"/></svg>';
  const random = n => Math.floor(Math.random() * n);
  const shuffle = list => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = random(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const oneOf = list => list[random(list.length)];
  // Take turns between groups so one large group does not fill the game.
  const mix = (list, n) => {
    const byGroup = new Map();
    shuffle(list).forEach(a => byGroup.set(a.group, [...(byGroup.get(a.group) || []), a]));
    const out = [], rows = shuffle([...byGroup.values()]);
    for (let i = 0; out.length < Math.min(n, list.length); i++) for (const row of rows) if (row[i] && out.length < n) out.push(row[i]);
    return out;
  };
  const deck = list => {
    let left = [], last;
    return () => {
      if (!left.length) {
        left = shuffle(list);
        if (left.length > 1 && left[left.length - 1] === last) left.reverse();
      }
      return (last = left.pop());
    };
  };
  const facts = (a, key) => Array.isArray(a.sections?.[key]) ? a.sections[key].filter(s => typeof s === 'string' && s) : [];
  const withSound = list => list.filter(a => a.sound?.src);
  const lettersOf = name => [...name].filter(c => /\p{L}/u.test(c));
  const upper = s => s.toLocaleUpperCase('en');
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  function stage(container, helpers) {
    const ac = new AbortController();
    const root = document.createElement('div');
    root.className = 'pl-play';
    container.replaceChildren(root);
    const esc = helpers.esc;
    const ctx = {
      root, esc, audio: null,
      on(type, fn, el = root) { el.addEventListener(type, fn, { signal: ac.signal }); },
      live: () => !ac.signal.aborted && root.isConnected,
      hush() {
        helpers.stopSpeech?.();
        ctx.audio?.pause();
      },
      say(text) { ctx.hush(); helpers.say?.(text); },
      hear: (text, label) => window.speechSynthesis ? `<button type="button" class="pl-hear" data-pl-say="${esc(text)}" aria-label="${esc(label || `Hear ${text}`)}">${EAR}</button>` : '',
      pic: a => `<span class="pl-pic">${helpers.pic(a)}</span>`,
      // For places where the name is already written beside the picture.
      quietPic: a => `<span class="pl-pic" aria-hidden="true">${helpers.pic(a)}</span>`,
      meet: list => `<div class="pl-meets">${list.map(a => `<a class="pl-meet" data-group="${esc(a.group)}" href="#/animal/${encodeURIComponent(a.id)}">${ctx.quietPic(a)}<b>${esc(a.name)}</b></a>`).join('')}</div>`,
      cleanup() { ac.abort(); ctx.hush(); if (ctx.audio) { ctx.audio.removeAttribute('src'); ctx.audio.load(); } }
    };
    ctx.on('click', e => {
      const b = e.target.closest('[data-pl-say]');
      if (b) ctx.say(b.dataset.plSay);
    });
    // Image errors do not bubble, so catch them on the way down.
    root.addEventListener('error', e => {
      const holder = e.target.tagName === 'IMG' && e.target.closest('.pl-pic');
      if (!holder) return;
      const blank = document.createElement('span');
      blank.className = 'pic';
      blank.setAttribute('role', 'img');
      blank.setAttribute('aria-label', e.target.alt);
      blank.textContent = '🐾';
      e.target.replaceWith(blank);
    }, { capture: true, signal: ac.signal });
    return ctx;
  }

  function frame(ctx, game, levels, start) {
    const { root, esc } = ctx;
    root.innerHTML = `<div class="pl-head">${game.icon}<h1>${esc(game.label)}</h1>${ctx.hear(`${game.label}. ${game.hint}`, 'Hear how to play')}</div>
      <p class="pl-hint">${esc(game.hint)}</p>
      ${levels.length ? `<div class="pl-levels" role="group" aria-label="Choose a game size">${levels.map(([name], i) => `<button type="button" class="pl-btn" data-level="${i}" aria-pressed="${!i}">${esc(name)}</button>`).join('')}</div>` : ''}
      <p class="pl-status" role="status"></p><div class="pl-board"></div><div class="pl-actions"></div><div class="pl-end"></div>`;
    const part = name => root.querySelector(`.pl-${name}`);
    const ui = {
      board: part('board'), actions: part('actions'), end: part('end'), level: 0,
      tell(text, aloud) { part('status').textContent = text; if (aloud) ctx.say(text); },
      reset(boardClass = '') { ui.board.hidden = false; ui.board.className = `pl-board ${boardClass}`; ui.board.innerHTML = ui.actions.innerHTML = ui.end.innerHTML = ''; ui.tell(''); },
      finish(praise, list, again = 'Play again') {
        ui.tell(praise, true);
        ui.actions.innerHTML = '';
        ui.end.innerHTML = `<button type="button" class="pl-btn pl-main" data-again>${esc(again)}</button><h2>Read about ${list.length > 1 ? 'these animals' : esc(list[0].name)}</h2>${ctx.meet(list)}`;
        ui.end.querySelector('[data-again]').focus();
      },
      empty(text) { ui.board.hidden = true; ui.tell(text); }
    };
    ctx.on('click', e => {
      const level = e.target.closest('[data-level]');
      if (level) {
        ui.level = Number(level.dataset.level);
        root.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-pressed', String(b === level)));
      } else if (!e.target.closest('[data-again]')) return;
      ctx.hush();
      start();
      if (!level) {
        root.querySelector('.pl-head').scrollIntoView({ block: 'nearest' });
        ui.board.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
      }
    });
    return ui;
  }

  function arrowKeys(ctx, grid, cols) {
    ctx.on('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols(), ArrowUp: -cols() }[e.key];
      const items = [...grid.querySelectorAll('button')], at = items.indexOf(e.target);
      if (!step || at < 0) return;
      e.preventDefault();
      items[at + step]?.focus();
    }, grid);
  }

  function pairs(ctx, game, animals) {
    const levels = [['3 pairs', 3], ['4 pairs', 4], ['6 pairs', 6]];
    const short = animals.filter(a => a.name.length <= 18 && a.name.split(/[\s-]/).every(w => w.length < 10));
    const pool = short.length >= 6 ? short : animals;
    let cards, open, found, tries, chosen;
    const ui = frame(ctx, game, levels, start);
    const label = (c, i) => `Patch ${i + 1}, ${c.up || c.done ? `${c.kind === 'photo' ? 'photo of' : 'name'} ${c.a.name}${c.done ? ', matched' : ''}` : c.kind === 'photo' ? 'hidden photo' : 'hidden name'}`;
    const paint = i => {
      const c = cards[i], b = ui.board.children[i];
      b.className = `pl-card pl-${c.kind} ${c.up ? 'pl-up' : ''} ${c.done ? 'pl-done' : ''}`;
      b.setAttribute('aria-label', label(c, i));
      b.innerHTML = c.up || c.done
        ? c.kind === 'photo' ? ctx.quietPic(c.a) : `<b>${ctx.esc(c.a.name)}</b>`
        : `<span class="pl-back" aria-hidden="true">${c.kind === 'photo' ? '<svg viewBox="0 0 48 48"><rect x="7" y="9" width="34" height="30" rx="5"/><circle cx="33" cy="18" r="3"/><path d="M8 35l11-13 9 10 5-5 7 8"/></svg>' : 'Aa'}</span>`;
    };
    function start() {
      chosen = mix(pool, levels[ui.level][1]);
      cards = shuffle(chosen.flatMap(a => [{ a, kind: 'photo' }, { a, kind: 'name' }]));
      chosen.forEach(a => { if (a.photo) new Image().src = a.photo.src; });
      open = []; found = 0; tries = 0;
      ui.reset(`pl-cards pl-of${cards.length}`);
      ui.board.innerHTML = cards.map((c, i) => `<button type="button" data-card="${i}"></button>`).join('');
      cards.forEach((c, i) => paint(i));
      ui.tell('Pick any patch to begin.');
    }
    ctx.on('click', e => {
      const b = e.target.closest('[data-card]');
      if (!b) return;
      const i = Number(b.dataset.card), c = cards[i];
      if (c.done || (open.length === 1 && open[0] === i)) return ctx.say(c.a.name);
      if (open.length === 2) {
        const old = open; open = [];
        old.forEach(n => { cards[n].up = false; paint(n); });
      }
      c.up = true; open.push(i); paint(i);
      if (open.length === 1) return ui.tell(`${c.a.name}! Now find its ${c.kind === 'photo' ? 'name' : 'photo'}.`, true);
      tries++;
      const [x, y] = open.map(n => cards[n]);
      if (x.a !== y.a || x.kind === y.kind) return ui.tell(`${x.a.name} and ${y.a.name}. Not a pair yet. Remember where they are, then pick another patch.`, true);
      open.forEach(n => { cards[n].done = true; cards[n].up = false; paint(n); });
      open = []; found++;
      if (found < chosen.length) ui.tell(`You matched ${y.a.name}! ${found} of ${chosen.length} pairs found.`, true);
      else ui.finish(`Every pair is together! You kept looking and remembering for ${plural(tries, 'turn', 'turns')}.`, chosen);
    });
    arrowKeys(ctx, ui.board, () => getComputedStyle(ui.board).gridTemplateColumns.split(' ').length);
    pool.length < 2 ? ui.empty('This game needs a few more animals.') : start();
  }

  function scramble(ctx, game, animals) {
    const span = (low, high) => animals.filter(a => { const n = lettersOf(a.name).length; return n >= low && n <= high; });
    const levels = [['Short names', span(3, 8)], ['Longer names', span(9, 14)]].filter(l => l[1].length).map(([n, l]) => [n, deck(l)]);
    let a, target, tiles, slots, locked, order, done = true;
    const ui = frame(ctx, game, levels.length > 1 ? levels : [], start);
    const paint = () => {
      let n = 0;
      ui.board.querySelector('.pl-slots').innerHTML = a.name.split(/\s+/).map(word => `<span class="pl-word" style="--n:${[...word].length}">${[...word].map(c => {
        if (!/\p{L}/u.test(c)) return `<i class="pl-mark">${ctx.esc(c)}</i>`;
        const i = n++, tile = slots[i];
        return `<i class="pl-slot ${locked[i] ? 'pl-right' : ''}">${tile == null ? '' : ctx.esc(tiles[tile])}</i>`;
      }).join('')}</span>`).join('');
      ui.board.querySelector('.pl-slots').setAttribute('aria-label', `Your word so far: ${slots.map(t => t == null ? 'blank' : tiles[t]).join(', ')}`);
      ui.board.querySelectorAll('[data-tile]').forEach(b => { b.disabled = slots.includes(Number(b.dataset.tile)); });
      const undo = ui.actions.querySelector('[data-undo]');
      if (undo) undo.disabled = !order.length;
    };
    function start() {
      a = levels[ui.level][1]();
      target = lettersOf(a.name).map(upper);
      do tiles = shuffle(target); while (new Set(target).size > 1 && tiles.join() === target.join());
      slots = target.map(() => null); locked = target.map(() => false); order = []; done = false;
      ui.reset('pl-spell');
      ui.board.innerHTML = `${ctx.pic(a)}<div class="pl-spelling"><div class="pl-slots" role="img"></div><div class="pl-tiles" role="group" aria-label="Letters to use">${tiles.map((t, i) => `<button type="button" class="pl-tile" data-tile="${i}" aria-label="Letter ${ctx.esc(t)}">${ctx.esc(t)}</button>`).join('')}</div></div>`;
      ui.actions.innerHTML = `<button type="button" class="pl-btn" data-undo>Take one back</button><button type="button" class="pl-btn" data-help>Help with a letter</button>${ctx.hear(a.name, 'Hear the animal’s name')}`;
      paint();
      ui.tell(`${target.length} letters. Which one comes first?`);
    }
    const check = () => {
      if (slots.includes(null)) return false;
      const right = slots.map((t, i) => tiles[t] === target[i]);
      order = [];
      if (right.every(Boolean)) {
        done = true; locked = right; paint();
        ui.board.classList.add('pl-solved');
        ui.finish(`You spelled ${a.name}! You worked it out letter by letter.`, [a], 'Another name');
        return true;
      }
      const before = locked.filter(Boolean).length;
      locked = right;
      slots = slots.map((t, i) => right[i] ? t : null);
      paint();
      const count = right.filter(Boolean).length;
      ui.tell(count > before ? `Good trying! ${plural(count, 'letter is', 'letters are')} in the right spot. Try the others in a new order.` : 'Good trying! Those letters want to swap places. Try a new order, or tap Help with a letter.', true);
      return true;
    };
    const focusNext = () => { if (!done) ui.board.querySelector('[data-tile]:not(:disabled)')?.focus({ preventScroll: true }); };
    const place = (tile, focus) => {
      const i = slots.indexOf(null);
      if (done || i < 0 || slots.includes(tile)) return;
      slots[i] = tile; order.push(i);
      paint();
      if (!check()) ui.tell(`${tiles[tile]} is in spot ${i + 1}.`);
      if (focus) focusNext();
    };
    const undo = () => {
      if (done || !order.length) return;
      const i = order.pop();
      ui.tell(`${tiles[slots[i]]} is back with the letters.`);
      slots[i] = null;
      paint();
      if (!order.length) focusNext();
    };
    const help = () => {
      if (done) return;
      const i = slots.findIndex((t, n) => t == null || tiles[t] !== target[n]);
      // Clear every guess that is not right, then set the next letter for good.
      slots = slots.map((t, n) => t != null && (locked[n] || (n < i && tiles[t] === target[n])) ? t : null);
      order = [];
      slots.forEach((t, n) => { if (t != null) locked[n] = true; });
      slots[i] = tiles.findIndex((t, n) => t === target[i] && !slots.includes(n));
      locked[i] = true;
      paint();
      if (!check()) ui.tell(`Here is a helper: ${target[i]} goes in spot ${i + 1}.`, true);
    };
    ctx.on('click', e => {
      const tile = e.target.closest('[data-tile]');
      if (tile) place(Number(tile.dataset.tile), true);
      else if (e.target.closest('[data-undo]')) undo();
      else if (e.target.closest('[data-help]')) help();
    });
    ctx.on('keydown', e => {
      if (done || !ctx.live() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
      if (e.key === 'Backspace') { e.preventDefault(); return undo(); }
      if (!/^\p{L}$/u.test(e.key)) return;
      const tile = tiles.findIndex((t, i) => t === upper(e.key) && !slots.includes(i));
      if (tile >= 0) place(tile, ui.board.contains(document.activeElement) || document.activeElement === document.body);
    }, document);
    levels.length ? start() : ui.empty('This game needs a few more animals.');
  }

  function jigsaw(ctx, game, animals) {
    const levels = [['4 pieces', 2], ['9 pieces', 3], ['16 pieces', 4]];
    let pool = animals.filter(a => a.photo?.src), next = deck(pool);
    let a, size, order, picked = null, done = true, drag = null, dragged = false, numbers = false;
    const ui = frame(ctx, game, levels, start);
    const cells = () => [...ui.board.querySelectorAll('[data-cell]')];
    const paint = () => cells().forEach((b, i) => {
      const piece = order[i], img = b.querySelector('img');
      img.style.left = `${-(piece % size) * 100}%`;
      img.style.top = `${-Math.floor(piece / size) * 100}%`;
      b.querySelector('span').textContent = piece + 1;
      b.setAttribute('aria-label', `Spot ${i + 1}, piece ${piece + 1}`);
      b.setAttribute('aria-pressed', String(picked === i));
    });
    function start() {
      if (!pool.length) { a = null; done = true; ui.reset(); return ui.empty('There are no photos to fix right now. Try another game!'); }
      a = next(); size = levels[ui.level][1]; picked = null; done = false; drag = null; dragged = false;
      const solved = Array.from({ length: size * size }, (_, i) => i);
      do order = shuffle(solved); while (order.some((p, i) => p === i));
      ui.reset('pl-fix');
      ui.board.innerHTML = `<div class="pl-peek"><p>Make this photo</p>${ctx.pic(a)}</div><div class="pl-grid ${numbers ? 'pl-numbers' : ''}" style="--size:${size}" role="group" aria-label="Puzzle, ${size} rows of ${size}">${solved.map(i => `<button type="button" class="pl-piece" data-cell="${i}"><img src="${ctx.esc(a.photo.src)}" alt="" draggable="false"><span aria-hidden="true"></span></button>`).join('')}</div>`;
      ui.actions.innerHTML = `<button type="button" class="pl-btn" data-numbers aria-pressed="${numbers}">Show numbers</button>`;
      const grid = ui.board.querySelector('.pl-grid');
      grid.addEventListener('error', () => { const bad = a; pool = pool.filter(x => x !== bad); next = deck(pool); start(); }, { capture: true, once: true });
      arrowKeys(ctx, grid, () => size);
      paint();
      ui.tell('Tap one piece, then tap where it should go.');
    }
    const swap = (from, to) => {
      picked = null;
      if (from !== to) [order[from], order[to]] = [order[to], order[from]];
      paint();
      if (from === to) return ui.tell('You put that piece down. Pick any piece.');
      const home = order.filter((p, i) => p === i).length;
      if (home < order.length) return ui.tell(`Swapped! ${plural(home, 'piece is', 'pieces are')} in the right spot out of ${order.length}.`);
      done = true;
      ui.board.classList.add('pl-solved');
      cells().forEach(b => { b.disabled = true; });
      ui.finish(`You fixed the photo of ${a.name}! You looked closely at every piece.`, [a], 'Another photo');
    };
    ctx.on('click', e => {
      if (e.target.closest('[data-numbers]')) {
        numbers = !numbers;
        ui.board.querySelector('.pl-grid').classList.toggle('pl-numbers', numbers);
        return e.target.closest('button').setAttribute('aria-pressed', String(numbers));
      }
      const b = e.target.closest('[data-cell]');
      if (dragged && e.detail) { dragged = false; return; }
      if (!b || done) return;
      const i = Number(b.dataset.cell);
      if (picked != null) return swap(picked, i);
      picked = i; paint();
      ui.tell(`Piece ${order[i] + 1} is ready. Where should it go?`);
    });
    const drop = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { el, moved, from } = drag;
      const under = moved && e.type === 'pointerup' ? document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-cell]') : null;
      el.classList.remove('pl-drag');
      el.style.transform = '';
      drag = null;
      if (under && ui.board.contains(under)) swap(from, Number(under.dataset.cell));
    };
    ctx.on('pointerdown', e => {
      const el = e.target.closest('[data-cell]');
      dragged = false;
      if (!el || done || drag || !e.isPrimary || e.button) return;
      drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, from: Number(el.dataset.cell), moved: false };
    });
    ctx.on('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const x = e.clientX - drag.x, y = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(x, y) < 10) return;
      if (!drag.moved) { drag.moved = dragged = true; picked = null; paint(); drag.el.classList.add('pl-drag'); }
      drag.el.style.transform = `translate(${x}px, ${y}px)`;
    }, document);
    ctx.on('pointerup', drop, document);
    ctx.on('pointercancel', drop, document);
    start();
  }

  function sort(ctx, game, animals) {
    const levels = [['By family', 'group'], ['By food', 'diet']];
    let mode, bins, queue, at, misses, all;
    const ui = frame(ctx, game, levels, start);
    const known = (a, key) => typeof a[key] === 'string' && (key === 'group' || Object.hasOwn(DIETS, a[key]));
    const label = key => mode === 'diet' ? DIETS[key][0] : Object.hasOwn(GROUPS, key) ? GROUPS[key][0] : key.replace(/-/g, ' ');
    const chooseBins = () => {
      const keys = [...new Set(animals.filter(a => known(a, mode)).map(a => a[mode]))];
      if (mode === 'diet') return Object.keys(DIETS).filter(k => keys.includes(k));
      const roomy = shuffle(keys.filter(k => animals.filter(a => a.group === k).length > 1));
      // Some patches overlap in real life (sharks are fish), so never offer both.
      const water = ['fish', 'sharks', 'whales', 'sea-creatures'], milk = ['mammals', 'whales'];
      const picked = [];
      for (const k of roomy) {
        const clash = set => set.includes(k) && picked.some(p => set.includes(p));
        if (picked.length < 3 && !clash(water) && !clash(milk)) picked.push(k);
      }
      return picked;
    };
    const showAnimal = () => {
      const a = queue[at];
      ui.board.querySelector('.pl-now').innerHTML = `${ctx.quietPic(a)}<div><p>Animal ${at + 1} of ${queue.length}</p><h2>${ctx.esc(a.name)}</h2>${ctx.hear(a.name)}</div>`;
    };
    const ask = () => mode === 'diet' ? `What does ${queue[at].name} eat?` : `Where does ${queue[at].name} belong?`;
    function start() {
      mode = levels[ui.level][1]; bins = chooseBins(); at = 0; misses = 0;
      ui.reset('pl-sorting');
      if (bins.length < 2) return ui.empty('This game needs a few more animals.');
      queue = shuffle(bins.flatMap(k => shuffle(animals.filter(a => a[mode] === k)).slice(0, 2)));
      all = queue.slice();
      ui.board.innerHTML = `<div class="pl-now"></div><div class="pl-bins">${bins.map((k, i) => `<div class="pl-bin" ${mode === 'group' ? `data-group="${ctx.esc(k)}"` : ''}><button type="button" data-bin="${i}">${ctx.esc(label(k))}</button><div class="pl-inside" aria-hidden="true"></div></div>`).join('')}</div>`;
      showAnimal();
      ui.tell(ask());
    }
    ctx.on('click', e => {
      const b = e.target.closest('[data-bin]');
      if (!b || at >= queue.length) return;
      const a = queue[at], right = a[mode];
      if (bins[Number(b.dataset.bin)] !== right) {
        misses++;
        const clue = mode === 'diet' ? facts(a, 'food').slice(0, 2).join(' ') : Object.hasOwn(GROUPS, right) ? `Look again: ${GROUPS[right][1]}.` : facts(a, 'body')[0] || '';
        return ui.tell(misses > 1 ? `Thanks for sticking with it. ${a.name} goes in the basket called ${label(right)}. Pop it in!` : `Good thinking. Here is a clue. ${clue}`, true);
      }
      b.nextElementSibling.insertAdjacentHTML('beforeend', ctx.pic(a));
      const yes = mode === 'diet' ? `Yes! ${a.name} eats ${DIETS[right][1]}.` : `Yes! ${a.name} belongs with ${label(right)}.`;
      at++; misses = 0;
      if (at < queue.length) { showAnimal(); return ui.tell(`${yes} Next: ${ask()}`, true); }
      ui.board.querySelector('.pl-now').remove();
      ui.board.querySelectorAll('[data-bin]').forEach(x => { x.disabled = true; });
      ui.finish(`${yes} All sorted! You used clues to find every basket.`, all);
    });
    start();
  }

  function sounds(ctx, game, animals) {
    const pool = withSound(animals);
    let round, rounds, a, solved, broken;
    const ui = frame(ctx, game, [], start);
    const audio = ctx.audio = new Audio();
    audio.preload = 'none';
    const button = () => ui.board.querySelector('[data-listen]');
    const showPlaying = on => { const b = button(); if (b) { b.classList.toggle('pl-playing', on); b.querySelector('b').textContent = on ? 'Stop' : 'Play the sound'; } };
    const trouble = () => {
      if (!ctx.live() || broken) return;
      broken = true;
      showPlaying(false);
      ui.tell('Oh, this sound will not play here. Let’s try a different one.');
      nextButton();
    };
    const nextButton = () => { ui.actions.innerHTML = `<button type="button" class="pl-btn pl-main" data-next>${round < rounds.length - 1 ? 'Next sound' : 'Finish'}</button>`; };
    const ask = () => {
      a = rounds[round]; solved = broken = false;
      const other = pool.filter(x => x !== a);
      const far = other.filter(x => x.group !== a.group), near = other.filter(x => x.group === a.group);
      const choices = shuffle([a, ...[...mix(far, 3), ...shuffle(near)].slice(0, 3)]);
      ui.reset('pl-listen');
      audio.src = a.sound.src;
      ui.board.innerHTML = `<p>Sound ${round + 1} of ${rounds.length}</p><button type="button" class="pl-play-sound" data-listen>${game.icon}<b>Play the sound</b></button><div class="pl-picks">${choices.map((c, i) => `<button type="button" class="pl-pick" data-pick="${i}">${ctx.quietPic(c)}<b>${ctx.esc(c.name)}</b></button>`).join('')}</div>`;
      ui.board.querySelectorAll('[data-pick]').forEach((b, i) => { b.animal = choices[i]; });
      ui.tell('Tap the big button to listen. You can play it as many times as you like.');
    };
    function start() { round = 0; rounds = mix(pool, Math.min(5, pool.length)); ask(); }
    ['playing', 'pause', 'ended'].forEach(t => ctx.on(t, () => showPlaying(t === 'playing'), audio));
    ctx.on('error', trouble, audio);
    ctx.on('click', e => {
      if (e.target.closest('[data-listen]')) {
        if (!audio.paused) return audio.pause();
        ctx.hush();
        audio.currentTime = 0;
        const mine = a;
        audio.play().catch(err => { if (err.name !== 'AbortError' && a === mine) trouble(); });
        return;
      }
      if (e.target.closest('[data-next]')) {
        ctx.hush();
        if (++round < rounds.length) { ask(); return button().focus(); }
        ui.reset(); ui.board.hidden = true;
        return ui.finish('You listened carefully to every sound. Super listening!', rounds);
      }
      const b = e.target.closest('[data-pick]');
      if (!b || solved || broken || b.getAttribute('aria-disabled')) return;
      if (b.animal !== a) {
        b.setAttribute('aria-disabled', 'true');
        return ui.tell(`Good guess! It was not ${b.animal.name}. Listen again and try another.`, true);
      }
      solved = true;
      b.classList.add('pl-right');
      ui.board.querySelectorAll('[data-pick]').forEach(x => { if (x !== b) x.setAttribute('aria-disabled', 'true'); });
      ui.tell(`Yes! That was ${a.name}. Great listening.`, true);
      nextButton();
      ui.end.innerHTML = ctx.meet([a]);
      ui.actions.querySelector('button').focus();
    });
    pool.length < 4 ? ui.empty('This game needs a few more animal sounds. Try another game!') : start();
  }

  const RATHER = [
    ['Which animal would you rather be for a day?', a => facts(a, 'fun')],
    ['Who would you rather invite to a sleepover?', a => a.sizeCompare ? [`Size: ${a.sizeCompare}.`] : []],
    ['Whose home would you rather visit?', a => facts(a, 'habitat').slice(0, 1)],
    ['Who would you rather have lunch with?', a => facts(a, 'food').slice(0, 1)],
    ['Who would you rather dress up as?', a => facts(a, 'body').slice(0, 1)],
    ['Whose family would you rather meet?', a => facts(a, 'life').slice(0, 1)],
    ['Whose special trick would you rather show your friends?', a => facts(a, 'fun')]
  ];
  function rather(ctx, game, animals) {
    const next = deck(RATHER);
    let pair;
    const ui = frame(ctx, game, [], start);
    function start() {
      let ask, pool, turns = 0;
      do { ask = next(); pool = animals.filter(a => ask[1](a).length); } while (pool.length < 2 && ++turns < RATHER.length);
      if (pool.length < 2) return ui.empty('This game needs a few more animals.');
      pair = mix(pool, 2).map(a => ({ a, fact: oneOf(ask[1](a)) }));
      ui.reset('pl-rather');
      ui.board.innerHTML = `<div class="pl-ask"><h2>${ctx.esc(ask[0])}</h2>${ctx.hear(`${ask[0]} ${pair.map(p => `${p.a.name}. ${p.fact}`).join(' Or, ')}`, 'Hear the question')}</div><div class="pl-two">${pair.map((p, i) => `<button type="button" class="pl-choice" data-group="${ctx.esc(p.a.group)}" data-rather="${i}" aria-pressed="false">${ctx.quietPic(p.a)}<b>${ctx.esc(p.a.name)}</b><span>${ctx.esc(p.fact)}</span></button>`).join('')}</div>`;
      ui.tell('Take your time and pick one.');
    }
    ctx.on('click', e => {
      const b = e.target.closest('[data-rather]');
      if (!b) return;
      ui.board.querySelectorAll('[data-rather]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const { a, fact } = pair[Number(b.dataset.rather)];
      const more = ['fun', 'body', 'habitat', 'food'].flatMap(k => facts(a, k).slice(0, 2)).filter(f => f !== fact);
      ui.finish(`You picked ${a.name}! ${more.length ? `Did you know? ${oneOf(more)} ` : ''}Can you tell someone why you chose it?`, pair.map(p => p.a), 'Another choice');
    });
    start();
  }

  function jokes(ctx, game, animals) {
    const byId = new Map(animals.map(a => [a.id, a]));
    const here = JOKES.filter(j => byId.has(j[0]));
    const next = deck(here.length ? here : JOKES);
    let joke;
    const ui = frame(ctx, game, [], start);
    function start() {
      joke = next();
      const a = byId.get(joke[0]);
      ui.reset('pl-joke');
      ui.board.innerHTML = `${a ? ctx.pic(a) : ''}<div class="pl-telling"><div class="pl-ask"><h2>${ctx.esc(joke[1])}</h2>${ctx.hear(joke[1], 'Hear the joke')}</div><button type="button" class="pl-btn pl-main" data-reveal>Tell me!</button><p class="pl-punch" hidden></p></div>`;
      ui.tell('Make a guess first. Silly guesses are the best!');
    }
    ctx.on('click', e => {
      const b = e.target.closest('[data-reveal]');
      if (!b) return;
      const punch = ui.board.querySelector('.pl-punch'), a = byId.get(joke[0]);
      b.remove();
      punch.hidden = false;
      punch.textContent = joke[2];
      const praise = 'Nice guessing! Now try telling this joke to someone.';
      if (a) ui.finish(praise, [a], 'Another joke');
      else {
        ui.end.innerHTML = '<button type="button" class="pl-btn pl-main" data-again>Another joke</button>';
        ui.end.firstChild.focus();
      }
      ui.tell(`${joke[2]} ${praise}`);
      ctx.say(joke[2]);
    });
    start();
  }

  const DAILY = 'patch-daily';
  const readVote = () => { try { return JSON.parse(localStorage.getItem(DAILY)); } catch { return null; } };
  const saveVote = vote => { try { localStorage.setItem(DAILY, JSON.stringify(vote)); return true; } catch { return false; } };
  function questionFor(animals, now, vote, date) {
    const all = animals.slice().sort((a, b) => a.id < b.id ? -1 : 1).flatMap(a => (Array.isArray(a.quiz) ? a.quiz : [])
      .filter(q => q?.q && Array.isArray(q.choices) && q.choices[q.answer] != null).map(q => ({ a, q })));
    if (!all.length) return null;
    // Keep today's voted question even if animals were added since the vote.
    const kept = vote?.date === date && all.find(x => x.a.id === vote.id && x.q.q === vote.q);
    if (kept) return kept;
    const gcd = (x, y) => y ? gcd(y, x % y) : x;
    let step = Math.max(1, Math.round(all.length * .618));
    while (gcd(step, all.length) > 1) step++;
    const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    return all[day % all.length * step % all.length];
  }
  function daily(container, animals, helpers) {
    const ctx = stage(container, helpers), { root, esc } = ctx;
    const now = new Date(), date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
    const vote = readVote(), today = questionFor(animals, now, vote, date);
    root.classList.add('pl-daily');
    if (!today) { root.remove(); return ctx.cleanup; }
    const { a, q } = today;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Question of the day');
    root.innerHTML = `<p class="pl-date"><b>Question of the day</b> ${esc(now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))}</p>
      <div class="pl-day"><div class="pl-star">${ctx.quietPic(a)}<b>${esc(a.name)}</b></div><div><div class="pl-ask"><h2>${esc(q.q)}</h2>${ctx.hear(`${q.q} ${q.choices.join(', or ')}?`, 'Hear the question')}</div>
      <div class="pl-votes" role="group" aria-label="Your vote">${q.choices.map((c, i) => `<button type="button" class="pl-vote" data-vote="${i}"><span>${esc(c)}</span></button>`).join('')}</div>
      <div class="pl-status" role="status"></div><div class="pl-more"></div></div></div>`;
    const reveal = (n, saved) => {
      const right = n === q.answer;
      root.querySelectorAll('[data-vote]').forEach((b, i) => {
        b.disabled = true;
        b.classList.toggle('pl-right', i === q.answer);
        const notes = [i === n && 'Your vote', i === q.answer && 'Answer'].filter(Boolean);
        if (notes.length) b.insertAdjacentHTML('beforeend', `<small>${notes.join(' and ')}</small>`);
      });
      const text = `${right ? 'You worked it out!' : `Thanks for thinking about it! The answer is “${q.choices[q.answer]}”.`} ${q.why || ''}`.trim();
      root.querySelector('.pl-status').textContent = text;
      root.querySelector('.pl-more').innerHTML = `<a class="pl-btn pl-main" href="#/animal/${encodeURIComponent(a.id)}">Read about ${esc(a.name)}</a><p class="pl-note">${saved ? 'Your vote is saved only on this device.' : 'Your vote could not be saved on this device.'} Come back tomorrow for a new question.</p>`;
      return text;
    };
    const old = vote?.date === date && vote.id === a.id && vote.q === q.q ? q.choices.indexOf(vote.choice) : -1;
    if (old >= 0) reveal(old, true);
    ctx.on('click', e => {
      const b = e.target.closest('[data-vote]');
      if (!b || b.disabled) return;
      const n = Number(b.dataset.vote);
      ctx.say(reveal(n, saveVote({ date, id: a.id, q: q.q, choice: q.choices[n] })));
      root.querySelector('.pl-more a').focus({ preventScroll: true });
    });
    return ctx.cleanup;
  }

  const RUN = { pairs, scramble, jigsaw, sort, sounds, 'would-you-rather': rather, jokes };
  window.PatchPlay = {
    get games() { return GAMES.filter(g => g.id !== 'sounds' || withSound(window.CRITTERS || []).length >= 4); },
    render(container, gameId, animals, helpers) {
      const game = GAMES.find(g => g.id === gameId);
      if (!game) { container.textContent = 'That game is not here. Pick another one to play.'; return () => {}; }
      const ctx = stage(container, helpers);
      RUN[game.id](ctx, game, animals);
      return ctx.cleanup;
    },
    daily
  };
})();
