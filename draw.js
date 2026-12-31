(() => {
  const size = 320;
  const svgNS = 'http://www.w3.org/2000/svg';
  const art = window.PatchDrawArt || [];
  const pen = '#3b2549', guide = '#a394b2';
  const icon = d => `<svg class="dr-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
  const activities = [
    { id: 'color', label: 'Color a picture', hint: 'Pick a color and tap a part of the picture. Try the brush, too!', icon: icon('M5 16c0-7 5-12 12-12 6 0 11 4 11 9 0 8-11 3-11 9 0 2 2 6-3 6-5 0-9-5-9-12zm7-5h.1m6-2h.1m5 4h.1M10 18h.1') },
    { id: 'copy-color', label: 'Match the colors', hint: 'Look at the little picture, then try its colors. Your own colors are welcome, too.', icon: icon('M3 8h11v15H3zM18 8h11v15H18zM6 19l2-5 3 5m10 0 2-5 3 5') },
    { id: 'dots', label: 'Join the dots', hint: 'Start at 1. Tap the numbers in order, or drag from dot to dot.', icon: icon('M5 23l10-15 12 12M5 21h.1M15 6h.1M27 21h.1') },
    { id: 'trace', label: 'Trace a picture', hint: 'Start at the big dot and follow the arrow along the dotted line.', icon: icon('M5 25h.1m4-5h.1m4-5h.1m5-4 8-6m-7 0h7v7') },
    { id: 'steps', label: 'Draw step by step', hint: 'Look at the bold line in the guide. Try it on your own paper, then tap Next step.', icon: icon('M4 27h8v-8h8v-8h8M22 5h6v6') },
    { id: 'mirror', label: 'Finish the mirror', hint: 'Draw on the empty side. Think about what you would see in a mirror.', icon: icon('M16 3v26M13 8L4 23h9m6-15 9 15h-9') },
    { id: 'letters', label: 'Trace letters and numbers', hint: 'Choose a letter or number. Start at the big dot and follow each arrow.', icon: icon('M3 25L10 7l7 18M6 19h8m7-8 4-4v18m-4 0h8') },
    { id: 'free', label: 'Make your own art', hint: 'Brush, stamp and try new colors. This paper is all yours!', icon: icon('M10 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zm14 13 1 4 4 2-4 1-1 5-2-5-4-1 4-2z') }
  ];
  const colors = [
    ['Purple ink', pen], ['Plum', '#514061'], ['Red', '#f46f74'], ['Orange', '#ff9d5c'], ['Yellow', '#ffd569'],
    ['Pink', '#faa9cc'], ['Violet', '#a98bda'], ['Blue', '#74a9ed'], ['Sky blue', '#b9e3f6'], ['Teal', '#6acbbd'],
    ['Green', '#8bc86c'], ['Lime', '#c9e893'], ['Brown', '#b37b58'], ['Cream', '#ffe2b1'], ['Gray', '#bac2da'], ['White', '#ffffff']
  ];
  const glyphs = {
    A: ['M87 252L160 68L233 252', 'M110 194H210'], B: ['M101 252V68H163C240 68 239 153 164 153H101', 'M164 153C252 153 252 252 164 252H101'],
    C: ['M225 94C164 28 83 85 83 160S164 293 225 226'], D: ['M98 252V68H139C260 68 260 252 139 252Z'],
    E: ['M222 68H99V252H222', 'M99 158H199'], F: ['M222 68H99V252', 'M99 158H199'],
    G: ['M225 94C164 28 83 85 83 160S163 286 229 224V175H173'], H: ['M98 68V252', 'M222 68V252', 'M98 158H222'],
    I: ['M105 68H215', 'M160 68V252', 'M105 252H215'], J: ['M119 68H223', 'M186 68V194Q186 252 141 252Q98 252 95 215'],
    K: ['M98 68V252', 'M225 68L98 177', 'M150 133L228 252'], L: ['M100 68V252H225'],
    M: ['M77 252V68L160 181L243 68V252'], N: ['M96 252V68L224 252V68'],
    O: ['M160 68C265 68 265 252 160 252S55 68 160 68Z'], P: ['M99 252V68H164C246 68 246 164 164 164H99'],
    Q: ['M160 68C265 68 265 252 160 252S55 68 160 68Z', 'M188 202L242 266'], R: ['M99 252V68H164C246 68 246 164 164 164H99', 'M153 164L232 252'],
    S: ['M220 92C192 57 96 54 97 115C98 172 228 152 225 217C222 269 125 265 91 228'], T: ['M78 68H242', 'M160 68V252'],
    U: ['M92 68V179Q92 252 160 252Q228 252 228 179V68'], V: ['M82 68L160 252L238 68'],
    W: ['M60 68L103 252L160 130L217 252L260 68'], X: ['M92 68L228 252', 'M228 68L92 252'],
    Y: ['M78 68L160 167L242 68', 'M160 167V252'], Z: ['M87 68H234L87 252H234'],
    0: ['M160 68C254 68 254 252 160 252S66 68 160 68Z'], 1: ['M109 113L169 68V252', 'M112 252H224'],
    2: ['M97 105C107 54 223 53 223 120C223 166 135 188 96 252H228'], 3: ['M101 88C146 58 221 60 221 109Q221 152 158 153Q229 153 229 202C229 258 151 268 101 230'],
    4: ['M188 68L88 191H237', 'M188 68V252'], 5: ['M220 68H112L100 153C161 121 231 149 231 201C231 261 145 270 97 230'],
    6: ['M210 79C141 40 87 122 91 197C95 270 226 271 226 199C226 133 125 132 92 179'], 7: ['M89 68H232L135 252'],
    8: ['M160 153C73 153 82 68 160 68S247 153 160 153C65 153 63 252 160 252S255 153 160 153Z'],
    9: ['M227 142C190 188 92 181 92 122C92 49 223 51 228 120C234 194 186 271 110 244']
  };
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const paths = new Map();
  function path(d) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }
  function measure(d) {
    const p = document.createElementNS(svgNS, 'path');
    p.setAttribute('d', d);
    const length = p.getTotalLength();
    return { length, at: n => {
      const { x, y } = p.getPointAtLength(n);
      return [x, y];
    } };
  }
  function sample(d, count, closed = false) {
    const line = measure(d);
    const n = count || Math.max(2, Math.ceil(line.length / 6) + 1);
    return Array.from({ length: n }, (_, i) => line.at(i * line.length / (closed ? n : n - 1)));
  }
  // Put dots where the outline bends most, so even ten dots keep the shape.
  function shapeDots(d, count) {
    const all = sample(d, 480, true), n = all.length, gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const room = count > 20 ? 9 : count > 10 ? 14 : 20;
    const off = (q, a, b) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / len)) : 0;
      return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy);
    };
    let far = 0;
    for (let i = 1; i < n; i++) if (gap(all[i], all[0]) > gap(all[far], all[0])) far = i;
    const picked = [0, far];
    while (picked.length < count) {
      picked.sort((a, b) => a - b);
      let best = -1, score = 0, spare = -1, widest = 0;
      picked.forEach((from, k) => {
        const to = k + 1 < picked.length ? picked[k + 1] : n;
        if (to - from > widest) { widest = to - from; spare = Math.floor((from + to) / 2); }
        for (let i = from + 1; i < to; i++) {
          const o = off(all[i], all[from], all[to % n]);
          if (o > score && picked.every(j => gap(all[i], all[j]) >= room)) { score = o; best = i; }
        }
      });
      picked.push(score > 1.5 ? best : spare);
    }
    return picked.sort((a, b) => a - b).map(i => all[i]);
  }
  function line(ctx, points) {
    if (!points.length) return;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.stroke();
  }
  function circle(ctx, [x, y], r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function frame(ctx, color = pen, width = 2.6) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.setLineDash([]);
  }
  function picture(ctx, art, fills = {}, colored = false, selected = -1) {
    if (!art) return;
    frame(ctx);
    let index = -1, focusRegion;
    for (const stroke of art.strokes) {
      const p = path(stroke.d);
      if (stroke.closed) {
        index++;
        ctx.fillStyle = colored ? stroke.color : fills[index] || '#fff';
        ctx.fill(p);
        if (selected === index) focusRegion = p;
      }
      ctx.stroke(p);
    }
    if (focusRegion) {
      frame(ctx, '#a33a1c', 4);
      ctx.setLineDash([5, 5]);
      ctx.stroke(focusRegion);
      ctx.setLineDash([]);
    }
  }
  function arrow(ctx, points, start = 0, color = pen) {
    const p = points[start], q = points[Math.min(points.length - 1, start + 4)];
    if (!p || !q) return;
    const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const wing = a => [q[0] - 8 * Math.cos(angle + a), q[1] - 8 * Math.sin(angle + a)];
    frame(ctx, color, 2.8);
    line(ctx, [wing(.65), q, wing(-.65)]);
    circle(ctx, p, 6, color);
  }
  function groups(art) {
    const items = art.strokes.map(stroke => stroke.d);
    while (items.length < 5) {
      let i = items.findIndex(d => typeof d === 'string');
      if (items.every(d => typeof d === 'string')) i = 0;
      const points = typeof items[i] === 'string' ? sample(items[i]) : items[i];
      const middle = Math.floor(points.length / 2);
      items.splice(i, 1, points.slice(0, middle + 1), points.slice(middle));
    }
    const length = Math.min(8, items.length);
    return Array.from({ length }, (_, i) =>
      items.slice(Math.floor(i * items.length / length), Math.floor((i + 1) * items.length / length)));
  }
  function dotLabels(points) {
    const placed = [];
    return points.map(([x, y], i) => {
      const before = points[(i + points.length - 1) % points.length], after = points[(i + 1) % points.length];
      const angle = Math.atan2(after[1] - before[1], after[0] - before[0]) - Math.PI / 2;
      const choices = [13, 21, 29].flatMap(radius => [0, Math.PI, .8, -.8, 2.35, -2.35].map(offset =>
        [x + radius * Math.cos(angle + offset), y + radius * Math.sin(angle + offset)]));
      const best = choices.find(([u, v]) => u >= 10 && u <= 310 && v >= 8 && v <= 312 &&
        placed.every(([p, q]) => Math.abs(u - p) > 16 || Math.abs(v - q) > 11) &&
        points.every(([p, q]) => Math.hypot(u - p, v - q) > 9)) ||
        [Math.max(10, Math.min(310, x + 12)), Math.max(8, Math.min(312, y - 12))];
      placed.push(best);
      return best;
    });
  }
  const blank = () => ({ fills: {}, marks: [], dot: 0, run: 0, at: 0, step: 0 });
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage can be disabled. */ }
  }
  function paintMark(ctx, mark) {
    ctx.save();
    const { tool, color, points } = mark;
    if (tool === 'eraser') ctx.globalCompositeOperation = 'destination-out';
    frame(ctx, color, tool === 'eraser' ? 24 : 6);
    const [x, y] = points[0];
    if (tool === 'circle') circle(ctx, points[0], 18, color);
    else if (tool === 'square') { ctx.fillStyle = color; ctx.fillRect(x - 17, y - 17, 34, 34); }
    else if (tool === 'triangle' || tool === 'star') {
      const total = tool === 'star' ? 10 : 3;
      ctx.beginPath();
      for (let i = 0; i < total; i++) {
        const angle = (2 * i / total - .5) * Math.PI, radius = tool === 'star' && i % 2 ? 9 : 20;
        ctx[i ? 'lineTo' : 'moveTo'](x + radius * Math.cos(angle), y + radius * Math.sin(angle));
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    } else if (points.length === 1) circle(ctx, points[0], ctx.lineWidth / 2, color);
    else line(ctx, points);
    ctx.restore();
  }

  function render(container, activityId, pictureId, helpers = {}) {
    const activity = activities.find(item => item.id === activityId) || activities[0];
    const mode = activity.id;
    const artNeeded = !['free', 'letters'].includes(mode);
    const sheet = artNeeded ? art.find(item => item.id === pictureId) || art[0] : null;
    const root = document.createElement('section');
    root.className = 'dr-studio';
    if (artNeeded && !sheet) {
      root.textContent = 'The drawing pictures could not be loaded.';
      container.replaceChildren(root);
      return () => root.remove();
    }
    const ac = new AbortController();
    const on = (node, type, fn, options = {}) => node.addEventListener(type, fn, { ...options, signal: ac.signal });
    const $ = selector => root.querySelector(selector);
    const esc = helpers.esc || (text => String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]));
    const button = (act, label, attrs = '') => `<button type="button" data-dr-action="${act}" ${attrs}>${label}</button>`;
    const copy = mode === 'copy-color', fill = copy || mode === 'color', dots = mode === 'dots';
    const steps = mode === 'steps', mirror = mode === 'mirror', letters = mode === 'letters';
    const trace = letters || mode === 'trace', tools = fill || steps || mirror || mode === 'free';
    const glyphKey = 'patch-draw-v1-current-glyph', levelKey = `patch-draw-v1-dots-${sheet?.id}-level`;
    const validGlyph = c => typeof c === 'string' && c.length === 1 && alphabet.includes(c);
    const levels = [10, 20, 40], previousLevel = dots ? read(levelKey) : null;
    const initial = String(pictureId ?? (letters ? read(glyphKey) || 'A' : 'A')).toUpperCase();
    let glyph = validGlyph(initial) ? initial : 'A', level = levels.includes(previousLevel) ? previousLevel : 10;
    let shade = fill ? '#ffd569' : pen, tool = fill ? 'fill' : 'brush';
    let state, key, history = [], active = null, tick = 0, focusRegion = -1, dotPoints, labels, traceDs, tracePoints;
    const stages = steps ? groups(sheet) : [];
    const title = sheet ? `${activity.label}: ${sheet.name}` : activity.label;
    const hint = mirror && !sheet.symmetric
      ? `Draw a flipped ${sheet.name.toLowerCase()} on the empty side. Together they make a mirror picture.` : activity.hint;
    root.innerHTML = `
      <div class="dr-screen">
        <header class="dr-heading">
          ${activity.icon}<div><h2>${esc(title)}</h2><p>${esc(hint)}</p></div>
          ${helpers.say ? button('hear', '♪ Hear how') : ''}
        </header>
        ${dots ? `<div class="dr-controls" role="group" aria-label="Number of dots">
          ${levels.map(n => button('level', `${n} dots`, `data-dr-value="${n}" aria-pressed="${n === level}"`)).join('')}
        </div>` : ''}
        ${letters ? `<div class="dr-controls dr-letters">
          ${button('glyph-prev', '← Back', 'aria-label="Previous letter or number"')}
          <label>Choose a letter or number <select class="dr-glyph">${[...alphabet].map(c => `<option${c === glyph ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
          ${button('glyph-next', 'Next →', 'aria-label="Next letter or number"')}
        </div>` : ''}
        ${tools ? `<div class="dr-tray">
          <div class="dr-controls" role="group" aria-label="Drawing tools">
            ${[...(fill ? [['fill', 'Fill']] : []), ['brush', 'Brush'], ['eraser', 'Eraser'],
              ...(mode === 'free' ? [['circle', '● Circle'], ['square', '■ Square'], ['triangle', '▲ Triangle'], ['star', '★ Star']] : [])
            ].map(([t, label]) => button('tool', label, `data-dr-value="${t}" aria-pressed="${t === tool}"`)).join('')}
          </div>
          <div class="dr-palette" role="group" aria-label="Colors">
            ${colors.map(([label, value]) => button('color', '<span aria-hidden="true"></span>',
              `class="dr-swatch" data-dr-value="${value}" aria-pressed="${value === shade}" aria-label="${label}" title="${label}" style="--dr-swatch:${value}"`)).join('')}
          </div>
        </div>` : ''}
        <div class="dr-work${steps ? ' dr-with-steps' : copy ? ' dr-with-model' : ''}">
          ${copy || steps ? `<figure class="dr-reference"><canvas class="dr-model" role="img" aria-label="${copy ? 'Colored model' : 'Step-by-step guide'}"></canvas>
            <figcaption>${copy ? 'Color model' : '<span class="dr-step-label"></span>'}</figcaption></figure>` : ''}
          <div class="dr-paper">
            <canvas class="dr-base" aria-hidden="true"></canvas>
            <canvas class="dr-pad" role="img" aria-label="${esc(`${sheet?.name || (letters ? 'Letter and number tracing' : 'Blank')} drawing paper`)}"></canvas>
          </div>
        </div>
        ${steps ? `<div class="dr-controls">${button('prev', '← Back a step')}${button('next', 'Next step →')}</div>` : ''}
        ${dots ? `<div class="dr-controls">${button('dot', 'Join dot 1')}</div>` : ''}
        ${fill ? `<details class="dr-regions"><summary>Fill with buttons</summary>
          <p>Pick a color, then choose a part of the picture.</p>
          <div class="dr-controls">${sheet.regions.map((r, i) => button('region', esc(r.name), `data-dr-value="${i}"`)).join('')}</div>
        </details>` : ''}
        <p class="dr-status" aria-live="polite" aria-atomic="true"></p>
        <div class="dr-controls dr-actions">
          ${button('undo', 'Undo')}${button('reset', 'Start over')}
          ${mirror || mode === 'free' ? button('finish', 'I’m done!') : ''}
          ${button('save', '↓ Save PNG')}${button('print', 'Print paper')}
        </div>
        <div class="dr-controls dr-reset" hidden><span>Start with fresh paper?</span>${button('confirm-reset', 'Start fresh')}${button('keep', 'Keep my work')}</div>
      </div>
      <div class="dr-worksheet" hidden>
        <h2>${esc(title)}</h2><p></p><div class="dr-print-art"></div>
      </div>`;
    container.replaceChildren(root);
    const base = $('.dr-base'), pad = $('.dr-pad'), model = $('.dr-model'), status = $('.dr-status');
    const print = $('.dr-worksheet'), work = $('.dr-screen');
    const inkLayer = tools ? document.createElement('canvas') : null;
    let cachedMarks, scene = [], reference = [];
    const hit = document.createElement('canvas').getContext('2d');
    const tell = text => { status.textContent = text; };
    const say = text => { helpers.stopSpeech?.(); helpers.say?.(text); };
    const clipMirror = ctx => { if (mirror) { ctx.beginPath(); ctx.rect(160, 0, 160, size); ctx.clip(); } };
    const persist = () => write(key, state);
    function resetContext() {
      key = `patch-draw-v1-${mode}-${sheet?.id || 'paper'}${dots ? `-${level}` : letters ? `-${glyph}` : ''}`;
      state = { ...blank(), ...read(key) };
      history = [];
      if (dots) {
        dotPoints = shapeDots(sheet.outline, level);
        labels = dotLabels(dotPoints);
      }
      if (trace) {
        traceDs = letters ? glyphs[glyph] : [sheet.outline];
        tracePoints = traceDs.map(d => sample(d));
        if (letters) pad.setAttribute('aria-label', `Trace ${glyph}`);
      }
      tell(trace && state.run >= traceDs.length ? 'You followed the whole guide!' :
        letters ? `Ready to trace ${glyph}.` : dots && state.dot ? join(state.dot) : '');
      update();
    }
    function remember() { history.push(state); if (history.length > 60) history.shift(); }
    function setState(next, message) {
      remember();
      state = { ...state, ...next };
      persist();
      if (message) tell(message);
      update();
    }
    const prep = (canvas, clear = true) => {
      const ctx = canvas.getContext('2d');
      ctx.setTransform(canvas.width / size, 0, 0, canvas.height / size, 0, 0);
      if (clear) ctx.clearRect(0, 0, size, size);
      return ctx;
    };
    function dotsArt(ctx, n, paper) {
      if (n >= level && !paper) { picture(ctx, sheet, {}, true); return; }
      frame(ctx, paper ? pen : '#8051a2', 3);
      line(ctx, dotPoints.slice(0, n));
      ctx.font = `bold ${level === 40 ? 10 : 12}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = n; i < level; i++) {
        const next = i === n && !paper;
        circle(ctx, dotPoints[i], next ? 5 : 2.8, next ? '#8051a2' : pen);
        if (!paper && level === 40 && i > n + 9) continue;
        ctx.fillStyle = pen;
        if (next) {
          ctx.fillStyle = '#ffe6a7';
          ctx.fillRect(labels[i][0] - 9, labels[i][1] - 7, 18, 14);
          ctx.fillStyle = pen;
        }
        ctx.fillText(String(i + 1), ...labels[i]);
      }
    }
    function tracing(ctx, progress, paper) {
      if (!letters && !paper && progress.run >= traceDs.length) {
        picture(ctx, sheet);
        return;
      }
      if (letters) {
        frame(ctx, '#e2dce9', 1.2);
        for (const y of [68, 160, 252]) line(ctx, [[37, y], [283, y]]);
      }
      frame(ctx, guide, 3.4);
      ctx.setLineDash([1, 8]);
      traceDs.forEach(d => ctx.stroke(path(d)));
      frame(ctx, '#8051a2', 4.5);
      for (let i = 0; i < progress.run; i++) ctx.stroke(path(traceDs[i]));
      if (progress.at && progress.run < traceDs.length) line(ctx, tracePoints[progress.run].slice(0, progress.at));
      if (paper) {
        tracePoints.forEach((points, i) => {
          arrow(ctx, points);
          ctx.fillStyle = pen;
          ctx.font = 'bold 11px system-ui';
          ctx.fillText(String(i + 1), points[0][0] + 8, points[0][1] - 8);
        });
      } else if (progress.run < traceDs.length) arrow(ctx, tracePoints[progress.run], progress.at);
    }
    function mirrorArt(ctx) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 160, size);
      ctx.clip();
      if (!sheet.symmetric) {
        ctx.translate(1, 80);
        ctx.scale(.49, .49);
      }
      picture(ctx, sheet);
      ctx.restore();
      frame(ctx, guide, 2);
      ctx.setLineDash([4, 7]);
      line(ctx, [[160, 16], [160, 304]]);
      ctx.setLineDash([]);
    }
    function stepArt(ctx, step) {
      ctx.save();
      ctx.globalAlpha = .20;
      picture(ctx, sheet);
      ctx.restore();
      for (let j = 0; j <= step; j++) {
        frame(ctx, j === step ? '#8051a2' : guide, j === step ? 4 : 2);
        for (const part of stages[j]) typeof part === 'string' ? ctx.stroke(path(part)) : line(ctx, part);
      }
    }
    function background(ctx, paper = false, decorate = true) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, size, size);
      if (fill) picture(ctx, sheet, paper ? {} : state.fills, false, decorate ? focusRegion : -1);
      if (dots) dotsArt(ctx, paper ? 0 : active?.dot ?? state.dot, paper);
      if (trace) tracing(ctx, paper ? blank() : active?.progress || state, paper);
      if (mirror) mirrorArt(ctx);
    }
    function marks(ctx) {
      ctx.save();
      clipMirror(ctx);
      state.marks.forEach(mark => paintMark(ctx, mark));
      ctx.restore();
    }
    function draw() {
      tick = 0;
      const progress = active?.progress || state;
      const nextScene = [base.width, state.fills, focusRegion, dotPoints, active?.dot ?? state.dot, tracePoints, progress.run, progress.at];
      if (nextScene.some((value, i) => value !== scene[i])) {
        background(prep(base));
        scene = nextScene;
      }
      if (inkLayer) {
        if (cachedMarks !== state.marks || inkLayer.width !== pad.width || inkLayer.height !== pad.height) {
          inkLayer.width = inkLayer.height = pad.width;
          marks(prep(inkLayer));
          cachedMarks = state.marks;
        }
        const ctx = prep(pad);
        ctx.drawImage(inkLayer, 0, 0, size, size);
        if (active?.mark) {
          ctx.save();
          clipMirror(ctx);
          paintMark(ctx, active.mark);
          ctx.restore();
        }
      }
      if (model && (model.width !== reference[0] || state.step !== reference[1])) {
        const ctx = prep(model);
        if (steps) stepArt(ctx, state.step);
        else picture(ctx, sheet, {}, true);
        reference = [model.width, state.step];
      }
    }
    function requestDraw() { if (!tick) tick = requestAnimationFrame(draw); }
    function resize() {
      [base, pad, model].filter(Boolean).forEach(canvas => {
        const pixels = Math.max(1, Math.round(canvas.getBoundingClientRect().width * (window.devicePixelRatio || 1)));
        if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels;
      });
      requestDraw();
    }
    function update() {
      $('[data-dr-action=undo]').disabled = !history.length;
      if (dots) {
        const next = $('[data-dr-action=dot]');
        next.disabled = state.dot >= level;
        next.textContent = next.disabled ? 'Picture complete!' : `Join dot ${state.dot + 1}`;
      }
      if (steps) {
        $('.dr-step-label').textContent = `Step ${state.step + 1} of ${stages.length}`;
        $('[data-dr-action=prev]').disabled = !state.step;
        $('[data-dr-action=next]').textContent = state.step + 1 === stages.length ? 'I’m done!' : 'Next step →';
      }
      requestDraw();
    }
    function chooseRegion(i) {
      const region = sheet.regions[i];
      if (!region) return;
      const message = !copy ? `You colored ${region.name.toLowerCase()}!` : region.color === shade
        ? `You found the model’s color for ${region.name.toLowerCase()}!` : `You tried a color for ${region.name.toLowerCase()}! You can keep it or try the model’s color.`;
      if (state.fills[i] === shade) tell(message);
      else setState({ fills: { ...state.fills, [i]: shade } }, message);
    }
    const join = n => n >= level ? 'You joined all the dots! Look at your picture.' : `You joined dot ${n}! Next is ${n + 1}.`;
    function fillAt(p) {
      for (let i = sheet.regions.length - 1; i >= 0; i--) {
        if (hit.isPointInPath(path(sheet.regions[i].d), ...p)) { chooseRegion(i); break; }
      }
    }
    const point = e => {
      const box = pad.getBoundingClientRect();
      return [(e.clientX - box.left) * size / box.width, (e.clientY - box.top) * size / box.height];
    };
    const gap = (a, b) => a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : Infinity;
    function dotAt(p) {
      const i = active.dot, target = dotPoints[i];
      if (!target) return;
      const neighbor = Math.min(gap(target, dotPoints[i - 1]), gap(target, dotPoints[i + 1]));
      const tolerance = Math.max(5, Math.min(27, neighbor * .75));
      if (gap(p, target) <= tolerance && gap(p, target) < gap(p, dotPoints[i - 1])) active.dot++;
    }
    function traceAt(p) {
      const progress = active.progress, points = tracePoints[progress.run];
      if (!points) return;
      if (!active.tracing) {
        if (gap(p, points[progress.at]) > 19) return;
        active.tracing = true;
      }
      let closest = -1, distance = 17;
      for (let i = Math.max(0, progress.at - 2); i < Math.min(points.length, progress.at + 5); i++) {
        const d = gap(p, points[i]);
        if (d < distance) { distance = d; closest = i; }
      }
      if (closest >= progress.at) progress.at = closest + 1;
      if (progress.at >= points.length - 2 && gap(p, points.at(-1)) <= 11) {
        progress.run++;
        progress.at = 0;
        active.tracing = false;
        active.strokeDone = true;
      }
    }
    function traverse(p) {
      const old = active.last;
      const length = Math.ceil(gap(old, p) / 4);
      if (!length) return;
      for (let i = 1; i <= length; i++) {
        const at = i / length, q = [old[0] + at * (p[0] - old[0]), old[1] + at * (p[1] - old[1])];
        if (dots) dotAt(q);
        if (trace && !active.strokeDone) traceAt(q);
      }
      active.last = p;
    }
    function palm(e) {
      return e.pointerType === 'touch' && (!e.isPrimary || Math.max(e.width, e.height) > 55);
    }
    on(pad, 'pointerdown', e => {
      if (active && active.type === 'touch' && e.pointerType === 'pen') end(false);
      if (active || e.button !== 0 || palm(e)) return;
      const start = point(e);
      if (mirror && start[0] < 160) return;
      e.preventDefault();
      active = { id: e.pointerId, type: e.pointerType, last: start };
      try { pad.setPointerCapture(e.pointerId); } catch { /* Pointer already ended. */ }
      if (dots) { active.dot = state.dot; dotAt(start); }
      else if (trace) {
        active.progress = { run: state.run, at: state.at };
        traceAt(start);
      } else if (tool === 'fill') active.fill = start;
      else active.mark = { tool, color: shade, points: [start] };
      requestDraw();
    });
    on(pad, 'pointermove', e => {
      if (e.pointerId !== active?.id) return;
      const coalesced = e.getCoalescedEvents?.();
      for (const event of coalesced?.length ? coalesced : [e]) {
        const p = point(event);
        if (dots || trace) traverse(p);
        const mark = active.mark;
        if (mark && ['brush', 'eraser'].includes(mark.tool) && gap(p, mark.points.at(-1)) >= 1) {
          mark.points.push(p.map(n => +n.toFixed(1)));
        }
      }
      requestDraw();
    });
    function end(commit) {
      if (!active) return;
      const { mark, fill: target, dot, progress, id } = active;
      active = null;
      if (pad.hasPointerCapture(id)) pad.releasePointerCapture(id);
      if (commit) {
        if (target) fillAt(target);
        else if (mark) setState({ marks: [...state.marks, mark] }, mark.tool === 'eraser' ? 'You made room for something new.' : 'Nice making! Keep going if you like.');
        else if (dots && dot > state.dot) setState({ dot }, join(dot));
        else if (trace && (progress.run > state.run || progress.at > state.at)) {
          setState(progress, progress.run >= traceDs.length ? 'You followed the whole guide!' :
            progress.run > state.run ? 'Nice tracing! Try the next start dot.' : 'Good trying! You can pick up at the big dot.');
        }
      }
      requestDraw();
    }
    on(pad, 'pointerup', e => {
      if (e.pointerId !== active?.id) return;
      if (dots || trace) traverse(point(e));
      end(true);
    });
    on(pad, 'pointercancel', e => { if (e.pointerId === active?.id) end(false); });
    on(pad, 'lostpointercapture', e => { if (e.pointerId === active?.id) end(false); });
    on(pad, 'contextmenu', e => e.preventDefault());
    on(root, 'focusin', e => {
      if (e.target.dataset.drAction === 'region') { focusRegion = Number(e.target.dataset.drValue); requestDraw(); }
    });
    on(root, 'focusout', e => {
      if (e.target.dataset.drAction === 'region') { focusRegion = -1; requestDraw(); }
    });
    function swatches(action, value) {
      root.querySelectorAll(`[data-dr-action="${action}"]`).forEach(b =>
        b.setAttribute('aria-pressed', String(b.dataset.drValue === String(value))));
    }
    function selectGlyph(value) {
      glyph = value;
      write(glyphKey, glyph);
      $('.dr-glyph').value = glyph;
      resetContext();
    }
    if (letters) on($('.dr-glyph'), 'change', e => { end(false); selectGlyph(e.target.value); });
    function snapshot(drawPage, width = 1280) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = width;
      drawPage(prep(canvas));
      return canvas;
    }
    function save() {
      const canvas = snapshot(ctx => background(ctx, false, false));
      const ink = snapshot(marks);
      canvas.getContext('2d').drawImage(ink, 0, 0, size, size);
      const link = document.createElement('a');
      link.download = `wonder-patch-${mode}-${sheet?.id || (letters ? glyph : 'art')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      tell('Your picture is ready to keep!');
    }
    function worksheet() {
      const gallery = $('.dr-print-art');
      gallery.replaceChildren();
      const text = print.querySelector('p');
      const add = (paint, caption) => {
        const image = document.createElement('img'), figure = document.createElement('figure');
        image.alt = caption;
        image.src = snapshot(paint, steps ? 520 : 1280).toDataURL('image/png');
        figure.append(image);
        if (caption) {
          const name = document.createElement('figcaption');
          name.textContent = caption;
          figure.append(name);
        }
        gallery.append(figure);
      };
      gallery.classList.toggle('dr-print-steps', steps);
      gallery.classList.toggle('dr-print-copy', copy);
      text.textContent = hint + (copy ? ' Use the finished model as your color guide.' : '');
      if (steps) {
        stages.forEach((_, i) => add(ctx => stepArt(ctx, i), `Step ${i + 1}`));
        add(ctx => { frame(ctx, guide, 1); ctx.strokeRect(1, 1, size - 2, size - 2); }, 'Your turn!');
      } else {
        if (copy) add(ctx => picture(ctx, sheet, {}, true), 'Model: ' + sheet.regions.map(r =>
          `${r.name} – ${colors.find(([, code]) => code === r.color)?.[0].toLowerCase() || 'your choice'}`).join('; '));
        add(ctx => {
          background(ctx, true);
          if (mode === 'free') { frame(ctx, guide, 1); ctx.strokeRect(1, 1, size - 2, size - 2); }
        }, '');
      }
      print.hidden = false;
    }
    async function printPaper() {
      worksheet();
      await Promise.all([...print.querySelectorAll('img')].map(image => image.decode?.().catch(() => {})));
      if (!ac.signal.aborted) window.print();
    }
    on(window, 'beforeprint', () => { if (print.hidden) worksheet(); });
    on(window, 'afterprint', () => { print.hidden = true; });
    function activate(b) {
      if (b.disabled) return;
      const value = b.dataset.drValue, action = b.dataset.drAction;
      end(false);
      switch (action) {
        case 'hear': say(hint); break;
        case 'color':
          shade = value;
          swatches('color', shade);
          if (tool === 'eraser') { tool = 'brush'; swatches('tool', tool); }
          break;
        case 'tool': tool = value; swatches('tool', tool); break;
        case 'region': chooseRegion(Number(value)); break;
        case 'level':
          if (level !== Number(value)) {
            level = Number(value);
            write(levelKey, level);
            swatches('level', level);
            resetContext();
          }
          break;
        case 'dot': setState({ dot: state.dot + 1 }, join(state.dot + 1)); break;
        case 'glyph-prev': selectGlyph(alphabet[(alphabet.indexOf(glyph) + alphabet.length - 1) % alphabet.length]); break;
        case 'glyph-next': selectGlyph(alphabet[(alphabet.indexOf(glyph) + 1) % alphabet.length]); break;
        case 'prev': setState({ step: state.step - 1 }); break;
        case 'next':
          if (state.step + 1 < stages.length) setState({ step: state.step + 1 }, 'Nice trying! Here’s the next line.');
          else tell('You reached the last step! Every drawing is a little different.');
          break;
        case 'finish': tell('You made something of your own! Save it if you like.'); break;
        case 'undo':
          if (history.length) { state = history.pop(); persist(); tell('One change undone.'); update(); }
          break;
        case 'reset': $('.dr-reset').hidden = false; $('[data-dr-action=keep]').focus(); break;
        case 'confirm-reset': setState(blank(), 'Here’s fresh paper!'); // Fall through to close the prompt.
        case 'keep': $('.dr-reset').hidden = true; $('[data-dr-action=reset]').focus(); break;
        case 'save': save(); break;
        case 'print': printPaper(); break;
      }
    }
    let touchButton = null, touched = null;
    on(root, 'pointerdown', e => {
      if (!e.isPrimary) return;
      touched = null;
      touchButton = null;
      const b = e.target.closest('[data-dr-action]');
      if (e.pointerType === 'touch' && !palm(e) && b && !b.disabled) touchButton = { b, id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    on(root, 'pointermove', e => {
      if (touchButton?.id === e.pointerId && Math.hypot(e.clientX - touchButton.x, e.clientY - touchButton.y) > 12) touchButton = null;
    });
    on(root, 'pointercancel', e => { if (touchButton?.id === e.pointerId) touchButton = null; });
    on(root, 'pointerup', e => {
      if (touchButton?.id !== e.pointerId) return;
      const { b } = touchButton;
      touchButton = null;
      if (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-dr-action]') !== b) return;
      // Some browsers omit the click on the first tap after a drawing gesture.
      touched = b;
      activate(b);
    });
    on(root, 'click', e => {
      const b = e.target.closest('[data-dr-action]');
      if (!b) return;
      if (e.detail && touched === b) { touched = null; return; }
      activate(b);
    });
    resetContext();
    const observer = new ResizeObserver(resize);
    observer.observe(work);
    observer.observe(pad);
    if (model) observer.observe(model);
    on(window, 'resize', resize);
    resize();
    return () => {
      ac.abort();
      observer.disconnect();
      end(false);
      cancelAnimationFrame(tick);
      helpers.stopSpeech?.();
      root.remove();
    };
  }

  window.PatchDraw = {
    activities,
    pictures: art.map(({ id, name, subject, topicId }) => ({ id, name, subject, topicId })),
    render
  };
})();
