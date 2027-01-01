// Starts Wonder Patch: links, the header and the reading level menu.
(() => {
  const W = WP, { $, $$, main } = W, search = $('#search'), { icon, pocket, levelSign } = W.art;
  $$('[data-icon]').forEach(e => { e.insertAdjacentHTML('afterbegin', icon(e.dataset.icon)); });
  $('.brand').insertAdjacentHTML('afterbegin', pocket());

  W.turn = 0;
  const places = new Map();
  let waiting, current = null, byLink = true, first = true;
  W.go = hash => { byLink = true; if (location.hash === hash) route(); else location.hash = hash; };
  const homeTitle = document.title;
  async function route(stay) {
    const turn = ++W.turn, back = !byLink && !first;
    byLink = false;
    W.stopSpeech(); W.speechLang = 'en'; W.keepFocus = false; W.forgetLists();
    if (typeof W.cleanup === 'function') W.cleanup();
    W.cleanup = null; $('#wordCard').hidden = true;
    if (stay !== true) levelMenu(false);
    const [, name = '', ...rest] = location.hash.split('/');
    const args = rest.map(x => { try { return decodeURIComponent(x); } catch { return ''; } });
    const view = Object.hasOwn(W.views, name) ? W.views[name] : W.missing;
    // On a slow connection, show Pocket's trail growing until the page is ready.
    clearTimeout(waiting); main.removeAttribute('aria-busy');
    $('.route-loading')?.remove();
    waiting = setTimeout(() => {
      main.setAttribute('aria-busy', 'true');
      main.insertAdjacentHTML('beforebegin', '<p class="wrap route-loading" role="status">One moment, getting this ready…</p>');
    }, 250);
    let title;
    try { title = await view(...args); } catch (e) {
      if (turn !== W.turn) return;
      if (e instanceof W.DataLoadError) {
        title = 'Could not load';
        W.put('<div class="wrap block"><h1>That didn’t load</h1><p>Try again in a moment. If the site has just updated, reload to get the newest pages.</p><div class="row"><button class="btn dark" type="button" id="retryRoute">Try again</button><button class="btn" type="button" id="reloadRoute">Reload site</button></div></div>');
        $('#retryRoute').onclick = () => route();
        $('#reloadRoute').onclick = () => location.reload();
      } else { console.error(e); title = W.missing(); }
    }
    if (turn !== W.turn || title === null) return;
    clearTimeout(waiting); main.removeAttribute('aria-busy'); $('.route-loading')?.remove();
    W.shown = location.hash;
    current = location.hash;
    document.title = title === 'Wonder Patch' ? homeTitle : `${title} | Wonder Patch`;
    $$('.menu a').forEach(a => a.toggleAttribute('data-here', name === a.hash.slice(2) || (a.hash === '#/games' && /game/.test(name))));
    if (name !== 'search') search.value = ''; else if (search.value.trim() !== args[0]) search.value = args[0] || '';
    if (stay === true) return;
    if (!first && document.activeElement !== search && !W.keepFocus) main.focus({ preventScroll: true });
    if (back && places.has(location.hash)) scrollTo(0, places.get(location.hash));
    else if (name !== 'search' && !W.keepFocus) scrollTo(0, 0);
    first = false;
  }
  // Draws the page again in place, after a change of level or language.
  W.refresh = async () => { const y = scrollY; await route(true); scrollTo(0, y); };
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  let resting;
  addEventListener('scroll', () => { clearTimeout(resting); resting = setTimeout(() => { if (current === location.hash) places.set(current, scrollY); }, 80); }, { passive: true });
  addEventListener('hashchange', () => route());

  let typing;
  const go = () => {
    clearTimeout(typing);
    const q = search.value.trim(), hash = q ? '#/search/' + encodeURIComponent(q) : '#/';
    if (location.hash.startsWith('#/search/')) { history.replaceState(null, '', hash); byLink = true; route(); } else if (q) W.go(hash);
  };
  search.oninput = () => { clearTimeout(typing); typing = setTimeout(go, 160); };
  search.onfocus = () => { W.buildSearch().catch(() => {}); };
  $('#searchForm').onsubmit = e => { e.preventDefault(); go(); };

  const menu = $('#levelMenu'), levelBtn = $('#levelBtn');
  const paintLevel = () => { levelBtn.innerHTML = `${levelSign(W.level)}<span>${W.LEVELS[W.level][0]}</span>`; levelBtn.setAttribute('aria-label', `Reading level: ${W.LEVELS[W.level][0]}. Change it`); };
  function levelMenu(open) {
    if (menu.hidden === !open) return;
    menu.hidden = !open; levelBtn.setAttribute('aria-expanded', open);
    if (open) { menu.innerHTML = `<h2>How deep shall we go?</h2>${W.levelPicker(W.level, 'menu')}`; $('input:checked', menu).focus(); }
  }
  levelBtn.onclick = () => levelMenu(menu.hidden);
  document.addEventListener('change', async e => {
    const r = e.target.closest('[data-level]');
    if (!r) return;
    const group = r.name, value = Number(r.value), inMenu = menu.contains(r);
    W.level = value; paintLevel();
    if (/^#\/(?:animal|topic|explore|group|subject|quiz|topic-quiz)\/|^#?\/?$/.test(location.hash)) await W.refresh();
    if (!inMenu) $(`input[name="${group}"][value="${value}"]`)?.focus({ preventScroll: true });
  });

  document.addEventListener('click', e => {
    const t = e.target, a = t.closest('a[href^="#"]');
    if (a) byLink = a.hash !== location.hash;
    if (!menu.hidden && t.isConnected && !menu.contains(t) && !levelBtn.contains(t)) levelMenu(false);
    const say = t.closest('[data-say]'), word = t.closest('.word'), more = t.closest('[data-more]');
    if (say) { W.stopSpeech(); W.say(say.dataset.say, .85); }
    else if (word) W.openWord(word);
    else if (more) W.showMore(more);
    else if (t.closest('[data-random]')) { const all = W.pages.filter(p => p.href !== location.hash); if (all.length) W.go(all[Math.floor(Math.random() * all.length)].href); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { W.closeWord(); if (!menu.hidden) { levelMenu(false); levelBtn.focus(); } }
    if (e.key === '/' && !e.target.closest('input,textarea,select')) { e.preventDefault(); search.focus(); }
  });
  $('#skip').onclick = e => { e.preventDefault(); main.focus(); };
  addEventListener('pagehide', W.stopSpeech);
  W.synth?.getVoices();
  paintLevel(); W.showCount(); route();
})();
