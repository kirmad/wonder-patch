/* Teaching printables for Wonder Patch: window.PatchTeach = { items, render }.
   render(container, itemId, animals, options) draws one item and returns its title.
   Every option can be left out:
   view        a lesson id, a thinking sheet id, or a month such as "2027-03" (handy for the last part of a link)
   month, year the calendar month (1 to 12) and year; weekStart is 0 for Sunday or 1 for Monday
   animal, other  animal ids to put on the thinking sheets
   base        the start of links between items, "#/teach/" unless changed */
window.PatchTeach = (() => {
  const ITEMS = [
    { id: 'lessons', label: 'Lesson plans', hint: 'Six short plans for home or class' },
    { id: 'calendar', label: 'Animal calendar', hint: 'Any month, with something small to try each day' },
    { id: 'organizers', label: 'Thinking sheets', hint: 'Compare, wonder, follow a life and draw a home' },
    { id: 'reading-log', label: 'Reading log', hint: 'Keep track of the animals you read about' },
    { id: 'bookmarks', label: 'Bookmarks', hint: 'Four to color, cut out and keep' },
    { id: 'letter', label: 'Letter to families', hint: 'A one-page hello that explains the site' }
  ];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const GROUPS = { fish: 'Fish', sharks: 'Sharks', whales: 'Whales and Dolphins', mammals: 'Mammals', birds: 'Birds', reptiles: 'Reptiles', amphibians: 'Amphibians', bugs: 'Bugs', 'sea-creatures': 'Sea Creatures' };
  const CHAPTERS = ['Body', 'Home', 'Food', 'Growing up', 'Wow!'];
  const MIN_YEAR = 1600, MAX_YEAR = 9999;
  const SHAPES = [
    ['<rect x="2" y="2" width="20" height="20" rx="4"/>', '#ffc94d'],
    ['<circle cx="12" cy="12" r="10.5"/>', '#ff8f70'],
    ['<path d="M12 1l11 21H1z"/>', '#8ed0b4'],
    ['<path d="M12 1l11 11-11 11L1 12z"/>', '#a9b8f5'],
    ['<path d="M2 2h9a11 11 0 0 1 11 11v9h-9A11 11 0 0 1 2 11z"/>', '#ffc94d']
  ];
  const LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="18" height="18" rx="4" fill="#ffc94d"/><circle cx="30" cy="10" r="9" fill="#ff8f70"/><path d="M10 21l9 18H1z" fill="#8ed0b4"/><path d="M30 21l9 9-9 9-9-9z" fill="#a9b8f5"/></svg>';

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const patch = i => `<svg class="pt-patch" viewBox="0 0 24 24" aria-hidden="true"><g fill="${SHAPES[i % 5][1]}">${SHAPES[i % 5][0]}</g></svg>`;
  const outline = i => `<svg class="pt-patch" viewBox="0 0 24 24" aria-hidden="true"><g fill="#fff" stroke="#3b2549" stroke-width="1.4">${SHAPES[i % 5][0]}</g></svg>`;
  const lines = (a, key) => (Array.isArray(a?.sections?.[key]) ? a.sections[key] : []);
  const rule = n => `<div class="pt-rules">${'<i></i>'.repeat(n)}</div>`;
  const animalHref = id => `#/animal/${encodeURIComponent(id)}`;

  const LESSONS = [
    {
      id: 'keeping-warm', title: 'Two Ways to Stay Warm', time: '30 minutes',
      goal: 'Children name one way two cold-weather animals are alike and one way they are different.',
      need: ['A device for reading together', 'One Compare sheet for each child or pair', 'Pencils', 'A coat or a blanket'],
      animals: ['emperor-penguin', 'polar-bear'],
      links: [['World map', '#/map'], ['Compare sheet', 'organizers/compare']],
      steps: [
        'Put on the coat. Ask what it does for you, and what an animal might use instead.',
        'Read the Body chapter for the penguin. Children hug themselves when they hear about something that keeps it warm.',
        'Do the same with the polar bear. Write both animals’ ways of staying warm on the Compare sheet.',
        'Open the map. Tap Antarctica, then the Arctic Ocean. Find out whether these two could meet in the wild.',
        'Each child finishes the sheet, then tells a partner one match and one difference.'
      ],
      ask: ['Which words told you how the animal stays warm?', 'Why might a penguin huddle, but a bear not need to?', 'What would each animal find hard about living where you live?'],
      easier: 'Fill in only the Body row. Let children draw their answers.',
      harder: 'Bring in a third animal from a hot place and explain how its body suits the heat.'
    },
    {
      id: 'round-we-go', title: 'Round We Go', time: '35 minutes',
      goal: 'Children put the stages of a butterfly’s life in order and explain why we can draw them in a ring.',
      need: ['A device for reading together', 'One Life circle sheet for each child', 'Crayons', 'Space to move'],
      animals: ['monarch-butterfly', 'red-eyed-tree-frog'],
      links: [['Life circle sheet', 'organizers/life'], ['Butterfly word search', '#/print/monarch-butterfly/words']],
      steps: [
        'Ask everyone to think of something they can do now that they could not do as a baby.',
        'Read the monarch’s Growing up chapter once, just to listen.',
        'Read it again and act it out. Curl up as an egg, wriggle as a caterpillar, stay still in the chrysalis, then open your wings.',
        'Draw one stage in each ring of the Life circle sheet and add a word or two.',
        'Start at any ring and tell the story around the page until you are back where you began.'
      ],
      ask: ['Which stage changes the most from the one before?', 'What does the caterpillar do that the butterfly does not?', 'Where on the ring would a new egg go?'],
      easier: 'An adult writes egg, caterpillar, chrysalis and butterfly. Children add the pictures.',
      harder: 'Make a second ring for the red-eyed tree frog. Find a stage that happens in water.'
    },
    {
      id: 'map-clues', title: 'Whose Home Is This?', time: '25 minutes',
      goal: 'Children use a map and an article to give a reason why a place suits an animal.',
      need: ['A device for reading together', 'One Draw a home sheet for each child', 'Crayons', 'Three scraps of paper'],
      animals: ['giant-panda', 'green-sea-turtle', 'red-fox'],
      links: [['World map', '#/map'], ['Draw a home sheet', 'organizers/home']],
      steps: [
        'Before you begin, write one clue from each animal’s Home chapter on a scrap of paper. Leave out the animal’s name.',
        'Read a clue aloud. Children point to land or water on the map and say why they chose it.',
        'Open the article and check. Look at the small map to see all the places that animal lives.',
        'Repeat with the other two clues. Notice which animal lives in the most places.',
        'Children choose one animal and draw its home, with food and somewhere to rest.'
      ],
      ask: ['Which word in the clue helped you most?', 'Could the turtle and the panda swap homes? What would go wrong?', 'Why can a red fox live in so many places?'],
      easier: 'Show the three animal pages first. Children match each clue to a picture.',
      harder: 'Children write a clue for a new animal and test it on someone else.'
    },
    {
      id: 'lunch-helpers', title: 'Lunch Order, Please!', time: '30 minutes',
      goal: 'Children sort animals by what they eat and point to the sentence that proves it.',
      need: ['A device for reading together', 'Three bowls or paper circles', 'Paper and crayons', 'A notepad for the waiter'],
      animals: ['african-elephant', 'barn-owl', 'red-fox'],
      links: [['Sorting Baskets game', '#/games/sort'], ['Elephant activity sheet', '#/print/african-elephant/activity']],
      steps: [
        'Label the bowls Plants, Other animals and Both.',
        'Choose a waiter. The waiter asks, “What would the elephant like today?” Children guess the order.',
        'Read the Food chapter. Change the order if the article says something different.',
        'Draw the meal on paper and place it in the matching bowl. Repeat for the owl and the fox.',
        'Play Sorting Baskets together. The first round sorts by family, and the next sorts by food.'
      ],
      ask: ['Which sentence helped you choose the bowl?', 'What body part helps this animal get its food?', 'Which animal’s order surprised you?'],
      easier: 'Use two bowls and two animals: the elephant and the owl.',
      harder: 'Children pick a mystery animal, look only at its photo, and predict the bowl before reading.'
    },
    {
      id: 'garden-helpers', title: 'Tiny Garden Helpers', time: '40 minutes',
      goal: 'Children ask a question about a small animal, then look for the answer by reading and watching.',
      need: ['A device for reading together', 'One Wonder sheet for each child', 'Clipboard or stiff card', 'A safe outdoor spot or a window'],
      animals: ['honey-bee', 'ladybug'],
      links: [['Wonder sheet', 'organizers/wonder'], ['Ladybug one-page facts', '#/print/ladybug/onepage']],
      steps: [
        'Ask what bugs do all day. Children draw or write what they already know on the Wonder sheet.',
        'Each child adds one question about bees or ladybugs.',
        'Read the Food and Wow! chapters for both. Listen for ways these bugs help plants.',
        'Spend ten quiet minutes outside or at a window. Watch any small animals, but do not touch them. Stay well back from bees.',
        'Finish the sheet. Say whether each new fact came from reading or from watching.'
      ],
      ask: ['How does a ladybug’s meal help a gardener?', 'What did you see that the article did not tell you?', 'What would you like to find out next?'],
      easier: 'Do one shared sheet. An adult writes while children talk.',
      harder: 'Count the visitors to one plant for five minutes. Try again on another day and compare.'
    },
    {
      id: 'expert-show', title: 'The Five-Fact Show', time: '45 minutes, or two short visits',
      goal: 'Children gather five facts about one animal, share them aloud and say where they found them.',
      need: ['A device for reading', 'A printed stick puppet', 'Scissors, tape and a craft stick', 'Five small pieces of paper'],
      animals: ['humpback-whale'],
      links: [['Whale stick puppet', '#/print/humpback-whale/puppet'], ['Say where I read it', '#/print/humpback-whale/cite'], ['All the animals', '#/']],
      steps: [
        'Choose an animal, or press Surprise me until one makes you curious. The links here use the humpback whale as an example.',
        'Read all five chapters. After each one, close your eyes and say the best bit in your own words.',
        'Draw or write one fact from each chapter on its own piece of paper.',
        'Make the puppet. Put the five papers in the order you want to tell them.',
        'Put on the show. End with, “I read about this on Wonder Patch.” The audience asks one question.'
      ],
      ask: ['Which fact would make a friend want to hear more?', 'How could you say that without copying the page?', 'If you do not know an answer, where could you look?'],
      easier: 'Share two facts instead of five, and let the puppet do the talking.',
      harder: 'Turn one fact into a true-or-false question, then explain the answer.'
    }
  ];
  const SHEETS = [
    { id: 'compare', label: 'Compare two animals', hint: 'Compare' },
    { id: 'wonder', label: 'Know, wonder, learned', hint: 'Wonder' },
    { id: 'life', label: 'Life circle', hint: 'Life circle' },
    { id: 'home', label: 'Draw a home', hint: 'Draw a home' }
  ];

  // Same date, same prompt, on every device.
  function hash(text) {
    let h = 2166136261;
    for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return (h ^ (h >>> 13)) >>> 0;
  }
  const HARSH = /\b(kill\w*|die[sd]?|dead|death|blood\w*|extinct|hunt\w*|poison\w*|venom\w*|poop\w*|dung|mat(e|es|ing)|bit|bites?|biting|weapons?|attack\w*|hurts?|nets?|skull|sick)\b/i;
  const VISIBLE = /\b(black|white|red|blue|green|yellow|orange|brown|gray|golden|pink|purple|spots?|stripes?|bands?|fins?|flippers?|tail|wings?|ears?|eyes?|legs?|beak|shell|horns?|snout|fur|feathers?)\b/i;
  const TELLS = [
    ['Draw it', a => lines(a, 'body').filter(s => VISIBLE.test(s))],
    ['Guess it', a => (a.quiz || []).map(q => q?.q)],
    ['Share it', a => lines(a, 'fun').slice(0, 1)],
    ['Map it', a => (a.where || []).map(w => `Find ${/ocean/i.test(w) ? 'the ' : ''}${w} on the map.`)],
    ['Picture it', a => a.sizeCompare ? [`${a.sizeCompare[0].toUpperCase()}${a.sizeCompare.slice(1)}.`] : []],
    ['Word hunt', a => Object.keys(a.words || {}).filter(w => w.length < 13).map(w => `What does “${w}” mean?`)]
  ];
  const mod = (n, m) => ((n % m) + m) % m;

  function dayPrompts(animals, year, month) {
    const groups = new Map();
    for (const a of animals) {
      if (!a?.id || !a.name || a.name.length > 24 || HARSH.test(a.name)) continue;
      if (!groups.has(a.group)) groups.set(a.group, []);
      groups.get(a.group).push(a);
    }
    const sets = [...groups.values()];
    sets.forEach(s => s.sort((x, y) => hash(x.id) - hash(y.id)));
    const start = Math.round(utc(year, month, 1) / 864e5), prompts = [];
    for (let i = 0; i < daysIn(year, month); i++) {
      let found = null;
      const day = start + i;
      for (let skip = 0; skip < sets.length && !found; skip++) {
        const set = sets[mod(day + skip, sets.length)], a = set[mod(Math.floor(day / sets.length), set.length)];
        for (let k = 0; k < TELLS.length && !found; k++) {
          const [label, find] = TELLS[mod(day + Math.floor(day / sets.length) + k, TELLS.length)];
          const options = find(a).filter(s => typeof s === 'string' && s.length <= 54 && !HARSH.test(s));
          if (options.length) found = { a, label, text: options[hash(a.id + day) % options.length] };
        }
      }
      prompts.push(found);
    }
    return prompts;
  }
  function utc(year, month, day) { return new Date(0).setUTCFullYear(year, month - 1, day); }
  const daysIn = (year, month) => new Date(utc(year, month + 1, 0)).getUTCDate();

  // Each sheet is a fixed box that fits inside both Letter and A4 margins.
  function sheet(html, { title, name = false, cls = '' }) {
    return `<section class="pt-sheet ${cls}" data-title="${esc(title)}"><div class="pt-in"><div class="pt-top"><span class="pt-brand">${LOGO}Wonder Patch</span>${name ? '<span class="pt-name">My name<i></i></span>' : ''}</div><div class="pt-body">${html}</div><p class="pt-foot"></p></div></section>`;
  }
  const heading = (title, sub) => `<header class="pt-title"><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</header>`;

  function lessonLinks(l, state) {
    const read = l.animals.map(id => state.byId.get(id)).filter(Boolean).map(a => [a.name, animalHref(a.id)]);
    return { read, use: l.links.filter(([, href]) => !href.startsWith('#/print/') || state.byId.has(href.split('/')[2])).map(([label, href]) => [label, href.startsWith('#') ? href : state.base + href]) };
  }
  const linkList = list => `<ul>${list.map(([label, href]) => `<li><a href="${esc(href)}">${esc(label)}</a></li>`).join('')}</ul>`;

  function lessonSheet(l, state) {
    const { read, use } = lessonLinks(l, state), n = LESSONS.indexOf(l);
    return sheet(`<header class="pt-title pt-lesson-title">${patch(n)}<div><h2>${esc(l.title)}</h2><p>${esc(l.time)}</p></div></header>
      <p class="pt-goal"><b>Goal</b> ${esc(l.goal)}</p>
      <div class="pt-plan"><section><h3>What to do</h3><ol class="pt-steps">${l.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></section>
        <aside><section><h3>Gather</h3><ul class="pt-need">${l.need.map(s => `<li>${esc(s)}</li>`).join('')}</ul></section>
        ${read.length ? `<section><h3>Read</h3>${linkList(read)}</section>` : ''}<section><h3>Open or print</h3>${linkList(use)}</section></aside></div>
      <section class="pt-ask"><h3>Ask along the way</h3><ul>${l.ask.map(s => `<li>${esc(s)}</li>`).join('')}</ul></section>
      <div class="pt-levels"><section><h3>Make it easier</h3><p>${esc(l.easier)}</p></section><section><h3>Make it harder</h3><p>${esc(l.harder)}</p></section></div>`, { title: l.title, cls: 'pt-lesson' });
  }

  const nameSlot = (a, label) => a ? `<b class="pt-animal">${esc(a.name)}</b>` : `<span class="pt-slot"><small>${label}</small></span>`;
  const clues = (a, key, label) => a && lines(a, key).length ? `<section class="pt-clues"><h3>Clues from “${label}”</h3><p>${lines(a, key).map(esc).join(' ')}</p></section>` : '';
  const organizers = {
    compare: ({ animal, other }) => `${heading('Side by side', 'Fill in both sides. Color the shape in the middle if they match.')}
      <div class="pt-compare"><div class="pt-pair">${nameSlot(animal, 'First animal')}<span></span>${nameSlot(other, 'Second animal')}</div>
      ${['Body', 'Home', 'Food', 'Growing up', 'Size'].map((label, i) => `<div class="pt-row"><div></div><p>${outline(i)}<b>${label}</b></p><div></div></div>`).join('')}</div>
      <section class="pt-end"><h3>The biggest difference is</h3>${rule(2)}</section>`,
    wonder: ({ animal }) => `${heading('What I know, wonder and learned', 'Use words, pictures or both.')}
      <div class="pt-about"><b>I am finding out about</b>${nameSlot(animal, '')}</div>
      <div class="pt-bands">${[['I already know', 'Fill this in before you read.'], ['I wonder', 'What do you want to ask?'], ['I learned', 'Fill this in after you read.']].map(([h, p], i) => `<section>${patch(i)}<div><h3>${h}</h3><p>${p}</p></div>${rule(4)}</section>`).join('')}</div>
      <div class="pt-about"><b>I found this out from</b><span class="pt-slot"></span></div>`,
    life: ({ animal }) => `${heading('Life circle', 'Draw how the animal changes. Follow the arrows, then go around again!')}
      <div class="pt-about"><b>This is the life of</b>${nameSlot(animal, '')}</div>
      <div class="pt-life"><svg viewBox="0 0 720 620" aria-hidden="true"><g fill="none" stroke="#3b2549" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M487 92q90 20 112 88M601 158l-1 24-20-12"/><path d="M604 440q-26 72-112 91M514 512l-24 19 26 13"/><path d="M233 531q-90-20-114-90M117 465l1-26 20 13"/><path d="M116 182q24-70 110-91M206 108l22-17-26-10"/></g></svg>
        ${['Start here', 'Next', 'Then', 'Last'].map((w, i) => `<div class="pt-stage-${i + 1}"><b>${i + 1}. ${w}</b><i></i></div>`).join('')}<p>…and around<br>we go again!</p></div>
      ${clues(animal, 'life', 'Growing up')}`,
    home: ({ animal }) => `${heading('Draw a home', 'Show the wild place where the animal lives.')}
      <div class="pt-about"><b>This is the home of</b>${nameSlot(animal, '')}</div>
      <div class="pt-frame"></div>
      <section class="pt-checks"><h3>Color a shape when you have drawn</h3><ul>${['something to eat', 'a place to rest or hide', 'water, plants, rocks or ice', 'another living thing'].map((t, i) => `<li>${outline(i)}${t}</li>`).join('')}</ul></section>
      ${clues(animal, 'habitat', 'Home')}
      <section class="pt-end"><h3>This home is good for the animal because</h3>${rule(2)}</section>`
  };

  function calendarSheet({ month, year, weekStart, animals }) {
    const first = mod(new Date(utc(year, month, 1)).getUTCDay() - weekStart, 7), count = daysIn(year, month);
    const prompts = dayPrompts(animals, year, month), weeks = Math.ceil((first + count) / 7);
    const names = DAYS.slice(weekStart).concat(DAYS.slice(0, weekStart));
    const cell = i => {
      const d = i - first + 1;
      if (d < 1 || d > count) return '<td class="pt-empty"></td>';
      const p = prompts[d - 1];
      return `<td data-day="${d}"><div class="pt-day"><p><b>${d}</b>${p ? `<span>${p.label}</span>` : ''}</p>${p ? `<a href="${esc(animalHref(p.a.id))}">${esc(p.a.name)}</a><p>${esc(p.text)}</p>` : ''}</div></td>`;
    };
    const title = `${MONTHS[month - 1]} ${year}`;
    return sheet(`${heading(title, 'Do one small thing each day. Look up the animal on Wonder Patch to find out more.')}
      <table class="pt-calendar" aria-label="${title}" style="--pt-weeks: ${weeks}"><thead><tr>${names.map(n => `<th scope="col" aria-label="${n}">${n.slice(0, 3)}</th>`).join('')}</tr></thead>
      <tbody>${Array.from({ length: weeks }, (_, w) => `<tr>${Array.from({ length: 7 }, (_, i) => cell(w * 7 + i)).join('')}</tr>`).join('')}</tbody></table>`, { title: `Animal calendar: ${title}` });
  }

  const LOG_ROWS = 7;
  const readingLog = () => sheet(`${heading('My reading log', 'Color one shape for each chapter you read.')}
    <ul class="pt-key">${CHAPTERS.map((c, i) => `<li>${patch(i)}${c}</li>`).join('')}</ul>
    <table class="pt-log"><thead><tr><th scope="col">Date</th><th scope="col">Animal and chapters</th><th scope="col">Something I want to remember</th></tr></thead>
    <tbody>${`<tr><td></td><td><div>${CHAPTERS.map((_, i) => outline(i)).join('')}</div></td><td></td></tr>`.repeat(LOG_ROWS)}</tbody></table>
    <div class="pt-about"><b>The animal I would read about again is</b><span class="pt-slot"></span></div>`, { title: 'Reading log', name: true });

  const ART = [
    ['A slow reader sees more.', '<path d="M22 142c0-10 8-14 18-14h54c9 0 11-8 11-22 0-10 5-17 13-17s13 7 12 17c-2 24-12 36-32 36z"/><path d="M112 90l-5-18M124 91l5-18" fill="none"/><circle cx="106" cy="68" r="5"/><circle cx="130" cy="69" r="5"/><path d="M114 107q5 5 10 0" fill="none"/><circle cx="62" cy="92" r="38"/><path d="M62 54v76M24 92h76" fill="none"/><rect x="38" y="68" width="16" height="16" rx="3"/><circle cx="78" cy="76" r="9"/><path d="M46 99l10 17H36z"/><path d="M78 98l10 10-10 10-10-10z"/>'],
    ['Just one more page?', '<path d="M38 66L34 34l24 14h24l24-14-4 32"/><rect x="34" y="48" width="72" height="100" rx="34"/><circle cx="55" cy="76" r="15"/><circle cx="85" cy="76" r="15"/><circle cx="55" cy="76" r="5"/><circle cx="85" cy="76" r="5"/><path d="M63 90h14l-7 13z"/><path d="M54 106l8 8-8 8-8-8zM70 106l8 8-8 8-8-8zM86 106l8 8-8 8-8-8zM62 122l8 8-8 8-8-8zM78 122l8 8-8 8-8-8z"/><path d="M14 150h112" fill="none"/><path d="M52 147v8M60 147v8M80 147v8M88 147v8" fill="none"/>'],
    ['Big breath. Dive in!', '<path d="M12 108a45 45 0 0 1 90 0c10 0 14-6 16-18l-14-14 20 2 10-16 2 24c-1 32-14 58-44 58H54c-26 0-42-14-42-36z"/><path d="M14 117c26 10 52 10 78 0" fill="none"/><circle cx="34" cy="98" r="4"/><path d="M58 122l12 18H50z"/><path d="M56 40l7 7-7 7-7-7zM40 26l7 7-7 7-7-7zM72 26l7 7-7 7-7-7z"/>']
  ];
  const bookmarks = () => sheet(`${heading('Bookmarks to color', 'Color them first. Cut along the dashed lines, then punch the circle and add some yarn.')}
    <div class="pt-marks">${ART.map(([words, art]) => `<div class="pt-mark"><i class="pt-hole"></i><div class="pt-quilt">${[3, 2, 1, 0].map(outline).join('')}</div><svg viewBox="4 16 134 144" aria-hidden="true"><g fill="#fff" stroke="#3b2549" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${art}</g></svg><h3>${words}</h3><div class="pt-quilt">${[0, 1, 2, 3].map(outline).join('')}</div><p>This belongs to</p><span class="pt-slot"></span></div>`).join('')}
      <div class="pt-mark"><i class="pt-hole"></i><div class="pt-own"><p>Draw an<br>animal here</p></div><h3>My favorite animal</h3><div class="pt-quilt">${[0, 1, 2, 3].map(outline).join('')}</div><p>This belongs to</p><span class="pt-slot"></span></div></div>
    <p class="pt-note">For a stronger bookmark, print on card or glue the page to a cereal box before you cut.</p>`, { title: 'Bookmarks' });

  function letter({ animals, base }) {
    const web = /^https?:$/.test(location.protocol) ? location.href.split('#')[0] : '';
    const spanish = Object.keys(window.CRITTERS_ES || {}).length;
    return sheet(`<div class="pt-letter"><p class="pt-date">Date<span class="pt-slot"></span></p>
      <p class="pt-dear">Dear<span class="pt-slot"></span></p>
      <p>We are reading about animals on a website called <b>Wonder Patch</b>, and you can use it at home too. It is made for children from about 4 to 8 years old. There are ${animals.length} animals to meet, each with photos and short chapters about its body, home, food and life.</p>
      <div class="pt-where"><b>Find it here:</b> ${web ? `<a href="${esc(web)}">${esc(web)}</a>` : '<span class="pt-slot"></span>'}</div>
      <h2>A good first visit</h2>
      <ol class="pt-steps"><li>Let your child choose an animal, or press <b>Surprise me</b>.</li><li>Read a chapter together. Press <b>Read to me</b> to hear it, and tap a bold word to see what it means.</li><li>Try the three questions at the end. Two right answers win a sticker.</li></ol>
      <p>Ten minutes is plenty. Afterward, ask, “What will you tell someone about that animal?”</p>
      <h2>Good to know</h2>
      <ul class="pt-dots"><li>Nobody needs an account. Stickers are kept in the browser you use, so they will not appear on another device.</li>
        ${spanish ? '<li>Animal pages with an <b>Español</b> button can be read in Spanish. A computer translated them, so you may spot mistakes.</li>' : ''}
        <li>If a picture might upset your child, you can hide it on the <a href="#/grownups">For grown-ups</a> page.</li>
        <li>There is also a <a href="#/map">world map</a>, some <a href="#/games">games</a> and pages to print, such as this month’s <a href="${esc(base)}calendar">animal calendar</a>.</li></ul>
      <p>We would love to hear which animal your family likes best.</p>
      <p class="pt-from">From<span class="pt-slot"></span></p></div>`, { title: 'Letter to families' });
  }

  function animalPicker(id, label, chosen, animals) {
    const groups = [...new Set(animals.map(a => a.group))];
    return `<label for="${id}">${label}<select id="${id}"><option value="">Leave blank</option>${groups.map(g => `<optgroup label="${esc(GROUPS[g] || g || 'Animals')}">${animals.filter(a => a.group === g).map(a => `<option value="${esc(a.id)}"${chosen === a ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  }
  const picker = (label, list, chosen, all) => `<label for="pt-view">${label}<select id="pt-view"><option value="">${all}</option>${list.map(x => `<option value="${x.id}"${x.id === chosen ? ' selected' : ''}>${esc(x.title || x.label)}</option>`).join('')}</select></label>`;

  function controls(id, state) {
    if (id === 'lessons') return picker('Plan', LESSONS, state.view, 'All six plans');
    if (id === 'organizers') return picker('Sheet', SHEETS, state.view, 'All four sheets') + animalPicker('pt-animal', 'Animal', state.animal, state.animals) + `<div id="pt-other-box">${animalPicker('pt-other', 'Second animal, for Compare', state.other, state.animals)}</div>`;
    if (id === 'calendar') return `<label for="pt-month">Month<select id="pt-month">${MONTHS.map((m, i) => `<option value="${i + 1}"${i + 1 === state.month ? ' selected' : ''}>${m}</option>`).join('')}</select></label>
      <label for="pt-year">Year<input id="pt-year" type="number" inputmode="numeric" min="${MIN_YEAR}" max="${MAX_YEAR}" step="1" value="${state.year}" aria-describedby="pt-status"></label>
      <label for="pt-week">Weeks start on<select id="pt-week"><option value="0">Sunday</option><option value="1"${state.weekStart ? ' selected' : ''}>Monday</option></select></label>
      <div class="pt-turn"><button type="button" data-turn="-1">Month before</button><button type="button" data-turn="1">Month after</button></div>`;
    return '';
  }

  const draw = {
    lessons: s => LESSONS.filter(l => !s.view || l.id === s.view).map(l => lessonSheet(l, s)).join(''),
    calendar: calendarSheet,
    organizers: s => SHEETS.filter(x => !s.view || x.id === s.view).map(x => sheet(organizers[x.id](s), { title: x.label, name: true })).join(''),
    'reading-log': readingLog,
    bookmarks,
    letter
  };

  const tooTall = el => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
  function fit(body) {
    const days = [...body.querySelectorAll('.pt-day')];
    const full = () => tooTall(body) || days.some(tooTall);
    for (let size = 1; size > .6; size -= .025) {
      body.style.setProperty('--pt-fit', size.toFixed(3));
      if (!full()) return;
    }
  }

  const isMonth = n => Number.isInteger(n) && n >= 1 && n <= 12;
  const isYear = n => Number.isInteger(n) && n >= MIN_YEAR && n <= MAX_YEAR;

  function render(container, itemId, allAnimals, options) {
    const o = options || {}, now = new Date();
    const item = ITEMS.find(i => i.id === itemId) || ITEMS[0];
    const animals = (Array.isArray(allAnimals) ? allAnimals : []).filter(a => a?.id && a.name);
    const byId = new Map(animals.map(a => [a.id, a]));
    const when = /^(\d{4})-(\d{1,2})$/.exec(o.view || '') || [];
    const pick = (test, ...list) => list.map(Number).find(test);
    const state = {
      animals, byId,
      base: o.base || '#/teach/',
      view: { lessons: LESSONS, organizers: SHEETS }[item.id]?.some(x => x.id === o.view) ? o.view : '',
      animal: byId.get(o.animal), other: byId.get(o.other),
      month: pick(isMonth, o.month, when[2], now.getMonth() + 1),
      year: pick(isYear, o.year, when[1], now.getFullYear()),
      weekStart: Number(o.weekStart) === 1 ? 1 : 0
    };

    container.innerHTML = `<div class="pt-root"><div class="pt-controls"><h1>${esc(item.label)}</h1><p>${esc(item.hint)}</p>
      <nav aria-label="Teaching printables">${ITEMS.map(i => `<a href="${esc(state.base + i.id)}"${i === item ? ' aria-current="page"' : ''}>${esc(i.label)}</a>`).join('')}</nav>
      <div class="pt-choices">${controls(item.id, state)}</div>
      <button type="button" class="pt-print">Save as PDF or print</button>
      <p class="pt-status" id="pt-status" role="status"></p><p class="pt-tip">To save a file, choose “Save as PDF” in the print window. Print at 100% size.</p>
      <div class="pt-open"></div></div><div class="pt-stage"></div></div>`;
    const root = container.firstElementChild, stage = root.querySelector('.pt-stage'), status = root.querySelector('.pt-status');
    const el = id => root.querySelector('#' + id);

    function update(announce) {
      const other = el('pt-other-box');
      if (other) other.hidden = !!state.view && state.view !== 'compare';
      stage.classList.add('pt-measure');
      stage.innerHTML = draw[item.id](state);
      stage.querySelectorAll('.pt-body').forEach(fit);
      stage.classList.remove('pt-measure');
      const sheets = [...stage.children];
      sheets.forEach((s, i) => {
        const label = [s.dataset.title, sheets.length > 1 ? `Page ${i + 1} of ${sheets.length}` : ''].filter(Boolean).join(' · ');
        s.setAttribute('aria-label', label);
        s.querySelector('.pt-foot').textContent = label;
      });
      // The preview shrinks on small screens, so a chosen plan also gets full-size links.
      const plan = item.id === 'lessons' && LESSONS.find(l => l.id === state.view);
      const links = plan ? lessonLinks(plan, state) : null;
      root.querySelector('.pt-open').innerHTML = links ? `<h2>Open the pages for this plan</h2>${linkList([...links.read, ...links.use])}` : '';
      status.textContent = announce ? `Ready: ${sheets.length > 1 ? `${sheets.length} pages` : sheets[0].dataset.title}` : '';
    }

    if (el('pt-view')) el('pt-view').onchange = e => { state.view = e.target.value; update(true); };
    for (const key of ['animal', 'other']) if (el('pt-' + key)) el('pt-' + key).onchange = e => { state[key] = byId.get(e.target.value); update(true); };
    if (item.id === 'calendar') {
      const year = el('pt-year');
      el('pt-month').onchange = e => { state.month = Number(e.target.value); update(true); };
      el('pt-week').onchange = e => { state.weekStart = Number(e.target.value); update(true); };
      year.oninput = () => {
        const n = Number(year.value), ok = isYear(n);
        year.setAttribute('aria-invalid', !ok);
        if (ok) { state.year = n; update(true); }
      };
      year.onchange = () => {
        if (isYear(Number(year.value))) return;
        year.value = state.year;
        year.setAttribute('aria-invalid', false);
        status.textContent = `Please choose a year from ${MIN_YEAR} to ${MAX_YEAR}. Still showing ${state.year}.`;
      };
      root.querySelectorAll('[data-turn]').forEach(b => b.onclick = () => {
        const at = state.year * 12 + state.month - 1 + Number(b.dataset.turn), y = Math.floor(at / 12);
        if (!isYear(y)) return;
        state.year = y;
        state.month = at % 12 + 1;
        year.value = y;
        el('pt-month').value = state.month;
        update(true);
      });
    }
    root.querySelector('.pt-print').onclick = () => window.print();
    update(false);

    const zoom = () => stage.style.setProperty('--pt-zoom', Math.min(1, root.clientWidth / 816).toFixed(3));
    zoom();
    if (window.ResizeObserver) new ResizeObserver(zoom).observe(root);
    return item.label;
  }

  return { items: ITEMS, render };
})();
