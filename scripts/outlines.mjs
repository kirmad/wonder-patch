// Original outline illustrations for species that have no freely licensed picture.
//   node scripts/outlines.mjs            draw every species in SPECIES
//   node scripts/outlines.mjs <id> ...   draw only these
// Writes images/<id>-art.svg, images/<id>-outline.svg and merges scripts/illustrations.json.
//
// Animals are drawn in body coordinates, not pixels:
//   t = distance along the backbone (0 snout tip, 1 tail tip)
//   h = distance from the backbone, in body lengths (+ towards the back, - towards the belly)
// so published measurements ("dorsal fin at 63% of total length") can be typed in directly.
// Points are [t, h] or [t, h, 1], where 1 makes a sharp corner. To add a species, add an entry to SPECIES.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const W = 960, H = 720, INK = '#3b2549', PALE = '#edf4f7';
const n1 = v => String(Math.round(v * 10) / 10);
const xy = p => `${n1(p[0])} ${n1(p[1])}`;

// Smooth curve through points (Catmull-Rom as cubic Beziers), broken at sharp corners.
function curve(pts, closed = false) {
  const n = pts.length, at = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${xy(pts[0])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const b = at(i), c = at(i + 1), a = b[2] ? b : at(i - 1), e = c[2] ? c : at(i + 2);
    const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const span = gap(b, c), k1 = span / (gap(a, c) || 1) / 3, k2 = span / (gap(b, e) || 1) / 3;
    d += `C${xy([b[0] + (c[0] - a[0]) * k1, b[1] + (c[1] - a[1]) * k1])} ${xy([c[0] - (e[0] - b[0]) * k2, c[1] - (e[1] - b[1]) * k2])} ${xy(c)}`;
  }
  return d + (closed ? 'Z' : '');
}

// Monotone interpolation, so body profiles never bulge between stations.
function profile(st) {
  const x = st.map(s => s[0]), y = st.map(s => s[1]), n = x.length;
  const s = x.slice(1).map((v, i) => (y[i + 1] - y[i]) / (v - x[i]));
  const m = x.map((_, i) => i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]));
  return t => {
    if (t <= x[0]) return y[0];
    if (t >= x[n - 1]) return y[n - 1];
    const i = x.findIndex(v => v > t) - 1, w = x[i + 1] - x[i], u = (t - x[i]) / w, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * y[i] + (u3 - 2 * u2 + u) * w * m[i] + (3 * u2 - 2 * u3) * y[i + 1] + (u3 - u2) * w * m[i + 1];
  };
}

// Backbone given as pixel points, head first, animal facing left.
function backbone(ctrl) {
  let pts = [];
  for (let i = 0; i < ctrl.length - 1; i++) for (let j = 0; j < 80; j++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(k => ctrl[Math.max(0, Math.min(ctrl.length - 1, i + k))]), u = j / 80;
    pts.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)));
  }
  pts.push(ctrl.at(-1));
  for (let i = 0; i < 700; i++) pts = pts.map((p, j) => j && j < pts.length - 1 ? [0, 1].map(q => (pts[j - 1][q] + 2 * p[q] + pts[j + 1][q]) / 4) : p);
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = len.at(-1);
  const on = t => {
    const want = Math.max(0, Math.min(1, t)) * L;
    let i = len.findIndex(v => v >= want); i = Math.max(1, i);
    const u = (want - len[i - 1]) / (len[i] - len[i - 1]);
    return [0, 1].map(q => pts[i - 1][q] + (pts[i][q] - pts[i - 1][q]) * u);
  };
  return { L, at(t, h) {
    const m = Math.max(0, Math.min(1, t)), a = on(m - .012), b = on(m + .012), g = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / g, ty = (b[1] - a[1]) / g, p = on(t);
    const over = (t - m) * L;
    return [p[0] + tx * over + ty * h * L, p[1] + ty * over - tx * h * L];
  } };
}

function render(spec, colour) {
  const { L, at } = backbone(spec.spine), up = profile(spec.up), down = profile(spec.down);
  const flip = p => [spec.faces === 'right' ? W - p[0] : p[0], p[1], p[2]];
  const px = p => flip([...at(p[0], p[1]), p[2]]);
  const layers = { back: [], skin: [], front: [], tail: [] }, c = spec.colours;
  const fill = f => colour ? f : '#fff';
  const add = (layer, s) => layers[layer].push(s);
  const stroke = (w, col = INK) => `fill="none" stroke="${col}" stroke-width="${w}"`;

  const k = {
    L, up, down, INK, colour,
    // Fins on the midline go behind the body; near-side paired fins go in front with an open base.
    fin(pts, { layer = 'back', tint = c.fin, w = 8, rays = [] } = {}) {
      const p = pts.map(px), [a, b] = [pts[0], pts.at(-1)];
      if (layer === 'front') {
        const crease = [b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .007 + Math.abs(b[0] - a[0]) * .07], a].map(px);
        add(layer, `<path d="${curve(p)}${curve(crease).replace(/^M[^C]*/, '')}" fill="${fill(tint)}"/><path d="${curve(crease)}" ${stroke(3)}/>`);
      }
      add(layer, `<path d="${curve(p, layer === 'back')}" fill="${layer === 'back' ? fill(tint) : 'none'}" stroke="${INK}" stroke-width="${w}"/>`);
      for (const r of rays) add(layer, `<path d="${curve(r.map(px))}" ${stroke(3.5)}/>`);
    },
    // The tail fin shares one unbroken outline with the body. pixels: points are [x, y], for flukes seen at an angle.
    tail(pts, { tint = c.fin, pixels = false } = {}) { layers.tail.push([curve(pts.map(pixels ? flip : px), true), fill(tint)]); },
    line(pts, w = 5, layer = 'front', col = INK) { add(layer, `<path d="${curve(pts.map(px))}" ${stroke(w, colour ? col : INK)}/>`); },
    // Flat colour on the skin, clipped to the body. In the colouring sheet it becomes a thin line, or nothing.
    patch(pts, tint, { line = true } = {}) {
      const d = curve(pts.map(px), true);
      if (colour) add('skin', `<path d="${d}" fill="${tint}"/>`);
      else if (line) add('skin', `<path d="${d}" ${stroke(3)}/>`);
    },
    belly(tint, edge, { from = 0, to = spec.bellyTo ?? 1, line = false } = {}) {
      const f = profile(edge), ts = Array.from({ length: 41 }, (_, i) => from + (to - from) * i / 40);
      const top = ts.map(t => { const u = Math.max(0, 1 - (to - t) / .15) ** 2; return [t, f(t) * (1 - u) - down(t) * u]; });
      if (colour) k.patch([...top, ...ts.toReversed().map(t => [t, -down(t) - .02])], tint);
      else if (line) add('skin', `<path d="${curve(top.map(px))}" ${stroke(3)}/>`);
    },
    spot(t, h, r, tint, { ring, squash = 1, layer = 'skin' } = {}) {
      const [x, y] = px([t, h]), e = (q, a) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(q * L)}" ry="${n1(q * L * squash)}" ${a}/>`;
      if (ring) add(layer, e(r * ring, colour ? 'fill="#fff"' : stroke(3)));
      add(layer, e(r, colour ? `fill="${tint}"` : stroke(3)));
    },
    eye(t, h, rx, ry, { iris = '#e9d8a6', pupil = .62, tall = pupil, pupilTint = INK, tilt = 0 } = {}) {
      const [x, y] = px([t, h]), a = spec.faces === 'right' ? -tilt : tilt;
      add('front', `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${a})"><ellipse rx="${rx}" ry="${ry}" fill="${fill(iris)}" stroke="${INK}" stroke-width="5"/><ellipse rx="${n1(rx * pupil)}" ry="${n1(ry * tall)}" fill="${colour ? pupilTint : INK}"/><circle cx="${n1(-rx * .2)}" cy="${n1(-ry * .25)}" r="${n1(Math.max(1.8, ry * .2))}" fill="#fff"/></g>`);
    },
    // One curved slit for each t. bow bends the middle towards the tail; frill adds a ruffled edge.
    gills(ts, { top, bottom, bow = .006, lean = 0, w = 5, frill = 0, tint = '#f0b7b0' }) {
      ts.forEach((t, i) => {
        const [a, b] = [top, bottom].map(v => typeof v === 'function' ? v(i, t) : v), n = 10;
        const mid = u => t + lean * u + bow * Math.sin(Math.PI * u), hh = u => a + (b - a) * u;
        const slit = Array.from({ length: n + 1 }, (_, j) => [mid(j / n), hh(j / n)]);
        if (frill) {
          const edge = slit.map(([x, y], j) => [x + frill * Math.sin(Math.PI * j / n) ** .5 * (j % 2 ? 1 : .7), y]);
          add('front', `<path d="${curve([...slit, ...edge.toReversed()].map(px), true)}" fill="${fill(tint)}" stroke="${INK}" stroke-width="2.2"/>`);
        }
        add('front', `<path d="${curve(slit.map(px))}" ${stroke(w)}/>`);
      });
    },
    barbel(pts, w = 5) { k.line(pts, w + 4); add('front', `<path d="${curve(pts.map(px))}" ${stroke(w - 1, fill(c.barbel || c.body))}/>`); },
    // Triangles standing on the body edge. side: 1 back, -1 belly. teeth: [[t, length, halfBase], ...]
    teeth(teeth, side, rake = .3, layer = 'back') {
      for (const [t, len, half] of teeth) {
        const e = q => side * (side > 0 ? up(q) : down(q)), p = [[t - half, e(t - half) - side * .003], [t + rake * len, e(t) + side * len], [t + half, e(t + half) - side * .003]].map(px);
        add(layer, `<path d="M${p.map(xy).join('L')}Z" fill="#fff" stroke="${INK}" stroke-width="1.7"/>`);
      }
    },
    polygon(pts, tint, w = 3, layer = 'front') { add(layer, `<path d="M${pts.map(p => xy(px(p))).join('L')}Z" fill="${fill(tint)}" stroke="${INK}" stroke-width="${w}"/>`); },
    closed(pts, tint, w = 5, layer = 'front') { add(layer, `<path d="${curve(pts.map(px), true)}" fill="${fill(tint)}" stroke="${INK}" stroke-width="${w}"/>`); },
  };
  spec.draw(k, c);

  const N = 64, ts = Array.from({ length: N + 1 }, (_, i) => (i / N) ** 1.5 * (spec.bodyTo ?? 1));
  const body = curve([...ts.map(t => [t, up(t)]), ...ts.toReversed().map(t => [t, -down(t)])].map(px), true);
  // Body and tail are stroked first and filled on top, so only the outside half shows and the join is clean.
  // Before thinTo (a saw, a fine beak) the outline is lighter.
  const { thinTo = 0 } = spec, thick = ts.filter(t => t > thinTo);
  const lines = layers.tail.map(([d]) => `<path d="${d}" ${stroke(17)}/>`).join('')
    + (thinTo ? `<path d="${body}" ${stroke(8)}/><path d="${curve([[thinTo, up(thinTo)], ...thick.map(t => [t, up(t)]), ...thick.toReversed().map(t => [t, -down(t)]), [thinTo, -down(thinTo)]].map(px))}" ${stroke(17)}/>` : `<path d="${body}" ${stroke(17)}/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><clipPath id="b"><path d="${body}"/></clipPath></defs>`
    + `<rect width="${W}" height="${H}" fill="${colour ? PALE : '#fff'}"/><g stroke-linecap="round" stroke-linejoin="round">`
    + layers.back.join('') + lines + layers.tail.map(([d, tint]) => `<path d="${d}" fill="${tint}"/>`).join('') + `<path d="${body}" fill="${fill(c.body)}"/><g clip-path="url(#b)">${layers.skin.join('')}</g>`
    + layers.front.join('') + '</g></svg>\n';
}

const WIKI = 'https://en.wikipedia.org/wiki/', FB = 'https://www.fishbase.se/summary/';
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// Crescent tail of the mackerel sharks: top and bottom are the lobe heights.
const crescentTail = (k, top, bottom, tint) => k.tail([[.85, .006, 1], [.88, .024], [.925, top * .62], [.985, top], [1, top + .002, 1], [.984, top - .022], [.972, top - .023, 1], [.945, top * .45], [.93, 0], [.94, -bottom * .45], [.975, -bottom, 1], [.955, -bottom + .003], [.915, -bottom * .62], [.88, -.024], [.85, -.006, 1]], { tint });

// Parts shared by the bamboo sharks (Chiloscyllium): long low anal fin, notched tail, thin paired fins, mouth just ahead of the eyes.
function bambooShark(k, iris) {
  k.tail([[.815, .008, 1], [.86, .024], [.92, .028], [.975, .021], [1.006, .006], [.998, -.013], [.976, -.02], [.962, -.006, 1], [.94, -.023], [.89, -.028], [.85, -.019], [.832, -.006, 1]]);
  k.fin([[.68, -.012, 1], [.715, -.037], [.76, -.044], [.803, -.036], [.823, -.006, 1]]);
  k.line([[.05, -.02], [.062, -.0195], [.073, -.0155]], 5);
  k.line([[.022, -.007], [.03, -.0105]], 4.5);
  k.barbel([[.026, -.0135], [.0235, -.027], [.028, -.036]], 3);
  k.eye(.089, .013, 13, 8.5, { iris, pupil: .58, tilt: 6 });
  k.line([[.099, -.0005], [.107, -.001]], 6.5);
  k.gills([.13, .142, .154, .166, .1725], { top: .004, bottom: -.017, bow: .004, w: 4.5 });
  k.fin([[.175, -.016, 1], [.184, -.05], [.204, -.077], [.232, -.082], [.25, -.066], [.248, -.04], [.224, -.016, 1]], { layer: 'front', rays: [[[.204, -.038], [.218, -.062]]] });
  k.fin([[.318, -.016, 1], [.332, -.046], [.354, -.065], [.38, -.066], [.396, -.05], [.386, -.03], [.37, -.014, 1]], { layer: 'front', rays: [[[.348, -.034], [.364, -.051]]] });
}

export const SPECIES = {
  'southern-african-frilled-shark': {
    name: 'Southern African Frilled Shark',
    spine: [[75, 235], [220, 170], [380, 205], [480, 345], [580, 500], [720, 560], [840, 490], [885, 340], [850, 175]], bellyTo: .86,
    up: [[0, .012], [.008, .022], [.03, .029], [.07, .034], [.13, .038], [.3, .038], [.5, .036], [.65, .031], [.8, .018], [.92, .009], [1, .003]],
    down: [[0, .012], [.008, .02], [.03, .026], [.07, .03], [.13, .038], [.3, .04], [.5, .036], [.65, .029], [.8, .016], [.92, .007], [1, .003]],
    colours: { body: '#b9a394', fin: '#a58c7e' },
    draw(k) {
      k.tail([[.79, -.006, 1], [.815, -.02], [.86, -.036], [.9, -.041], [.95, -.026], [1.012, 0, 1], [.94, .015], [.86, .019], [.8, .01, 1]]);
      k.fin([[.632, .024, 1], [.665, .052], [.69, .062], [.712, .056], [.708, .02, 1]]);
      k.fin([[.65, -.018, 1], [.685, -.052], [.73, -.066], [.775, -.056], [.797, -.03], [.79, -.008, 1]]);
      k.belly('#cdbbae', [[0, -.012], [.1, -.02], [.5, -.02], [.8, -.008], [1, -.002]]);
      // Terminal mouth, slightly open, with three-pointed teeth.
      k.closed([[-.001, .004, 1], [.03, .001], [.066, -.008, 1], [.035, -.014], [.002, -.011, 1]], '#7d4258', 5);
      const cusp = (t, h, s, z) => k.polygon([[t - .0042, h], [t - .0036, h - s * z * .8], [t - .0014, h - s * z * .3], [t, h - s * z], [t + .0014, h - s * z * .3], [t + .0036, h - s * z * .8], [t + .0042, h]], '#fff', 1.6);
      [.009, .021, .033, .045].forEach((t, i) => { cusp(t, .0025 - i * .0011, 1, .0075); if (i < 3) cusp(t + .006, -.0125 + i * .0004, -1, .0065); });
      k.eye(.052, .016, 15, 13, { iris: '#b9d3c2', pupil: .68 });
      k.line([[.008, .013], [.013, .0145]], 5);
      // Six slits; the first runs right under the throat.
      k.gills(range(6, i => .088 + i * .0142), { top: i => .022 - i * .001, bottom: i => i ? -.029 + i * .0012 : -.0355, bow: .005, frill: .0088, w: 4 });
      k.fin([[.177, -.012, 1], [.172, -.042], [.171, -.068], [.19, -.087], [.231, -.093], [.268, -.074], [.27, -.042], [.246, -.014, 1]], { layer: 'front', rays: [[[.208, -.036], [.222, -.06]], [[.228, -.036], [.246, -.058]]] });
      k.fin([[.5, -.02, 1], [.535, -.052], [.575, -.061], [.618, -.052], [.636, -.035], [.605, -.018, 1]], { layer: 'front', rays: [[[.555, -.035], [.575, -.05]]] });
    },
    features: [
      ['Long, snake-like body with a broad, flattened head and a mouth at the very front of a blunt snout', WIKI + 'Southern_African_frilled_shark'],
      ['Six pairs of long gill slits, the first pair meeting over the throat, with frilly edges', WIKI + 'Southern_African_frilled_shark'],
      ['Teeth with three slender points; large, rounded eyes', WIKI + 'Southern_African_frilled_shark'],
      ['One small, short-based dorsal fin far back over the anal fin, starting about 63% of the way along the body', FB + 'Chlamydoselachus-africana.html'],
      ['Head about 17-18% of total length; long pelvic fins (about 12-15%); almost no gap between the anal and tail fins', FB + 'Chlamydoselachus-africana.html'],
      ['Rounded pectoral fins just behind the sixth gill slit; low, roughly triangular tail fin with no lower lobe; uniform brown', WIKI + 'Southern_African_frilled_shark'],
    ],
  },

  'bahamas-sawshark': {
    name: 'Bahamas Sawshark', faces: 'right',
    spine: [[48, 125], [320, 245], [540, 375], [730, 495], [912, 565]], bellyTo: .88, thinTo: .235,
    up: [[0, .003], [.012, .0075], [.07, .009], [.155, .0155], [.22, .02], [.265, .03], [.32, .038], [.42, .044], [.55, .042], [.7, .03], [.84, .017], [.93, .009], [1, .003]],
    down: [[0, .003], [.012, .0075], [.07, .009], [.155, .0155], [.22, .02], [.265, .026], [.32, .032], [.42, .04], [.55, .04], [.7, .027], [.84, .015], [.93, .008], [1, .003]],
    colours: { body: '#c9c3bd', fin: '#b5aca6', barbel: '#d9b9a4' },
    draw(k) {
      k.tail([[.83, .006, 1], [.865, .03], [.91, .039], [.97, .037], [1.018, .02], [1.012, -.002], [.985, -.014], [.965, -.009, 1], [.91, -.0145], [.85, -.006, 1]]);
      k.fin([[.495, .034, 1], [.525, .075], [.55, .102], [.565, .098], [.572, .062], [.6, .047, 1], [.58, .03, 1]]);
      k.fin([[.7, .022, 1], [.73, .062], [.755, .088], [.77, .084], [.776, .05], [.803, .034, 1], [.785, .016, 1]]);
      // 23 long spines a side (13 before the barbels, 10 after) with short ones between: 47 in all.
      const saw = [];
      const where = i => i < 13 ? .008 + i * .0118 : .163 + (i - 13) * .0094;
      range(23, i => { saw.push([where(i), .021, .0034]); saw.push([(where(i) + where(i + 1)) / 2, .0105, .0024]); });
      saw.unshift([.002, .0105, .0022]);
      k.teeth(saw, 1); k.teeth(saw, -1);
      k.belly('#f0ece6', [[.24, -.024], [.32, -.012], [.5, -.014], [.7, -.01], [.9, -.004], [1, 0]], { from: .24 });
      k.patch([[.01, .0022], [.1, .0024], [.2, .004], [.255, .004], [.255, -.004], [.2, -.004], [.1, -.0024], [.01, -.0022]], '#8a6a58', { line: false });
      k.line([[.03, 0], [.12, 0], [.235, 0]], 3);
      k.line([[.262, -.018], [.285, -.022], [.306, -.0205]], 5);
      k.line([[.222, -.0105], [.23, -.0095]], 6);
      k.eye(.288, .012, 19, 10, { iris: '#cfe0c0', pupil: .6, tilt: 17 });
      k.line([[.318, .01], [.323, .004]], 5);
      k.gills(range(5, i => .345 + i * .0125), { top: .008, bottom: -.022, bow: .004, w: 5 });
      k.barbel([[.157, .004], [.17, .036], [.194, .064], [.224, .078]].map(([t, h]) => [t, -h - .01]), 5);
      k.barbel([[.15, .006], [.151, .04], [.166, .074], [.192, .098]].map(([t, h]) => [t, -h - .01]), 5);
      k.fin([[.408, -.014, 1], [.432, -.052], [.47, -.098], [.504, -.114], [.523, -.1], [.511, -.056], [.497, -.018, 1]], { layer: 'front', rays: [[[.452, -.045], [.478, -.076]]] });
      k.fin([[.612, -.024, 1], [.635, -.05], [.66, -.06], [.685, -.05], [.668, -.022, 1]], { layer: 'front' });
      k.line([[.72, -.004], [.78, -.003], [.85, -.001]], 3.5);
    },
    features: [
      ['Flat, thin, saw-like snout just under one third of the total length, turned slightly so both edges can be seen', WIKI + 'Bahamas_sawshark'],
      ['About 47 spines on each side, long and short ones taking turns', WIKI + 'Bahamas_sawshark'],
      ['13 large spines before the barbels and 10 after; two long, string-like barbels midway between snout tip and mouth', 'https://biogeodb.stri.si.edu/caribbean/en/thefishes/species/5657'],
      ['Five gill slits on the side of the head, just ahead of the pectoral fin', WIKI + 'Bahamas_sawshark'],
      ['Large oval eye, about twice as wide as tall', WIKI + 'Bahamas_sawshark'],
      ['Two dorsal fins of about equal size, the first starting about halfway along; no anal fin', WIKI + 'Bahamas_sawshark'],
      ['Light gray above and whitish below, brown stripe down the saw, tail with no lower lobe, ridge along the tail base', 'https://biogeodb.stri.si.edu/caribbean/en/thefishes/species/5657'],
    ],
  },

  'deraniyagalas-beaked-whale': {
    name: "Deraniyagala's Beaked Whale",
    spine: [[58, 372], [220, 350], [420, 335], [620, 345], [760, 385], [858, 448]],
    up: [[0, .006], [.01, .012], [.05, .018], [.09, .026], [.13, .044], [.18, .064], [.28, .087], [.42, .099], [.55, .094], [.7, .068], [.85, .036], [.95, .021], [1, .014]],
    down: [[0, .006], [.01, .013], [.05, .022], [.09, .033], [.14, .046], [.22, .068], [.34, .093], [.47, .1], [.6, .084], [.75, .053], [.88, .029], [.96, .018], [1, .014]],
    colours: { body: '#8d9bb4', fin: '#76849f' },
    draw(k) {
      // One pair of level flukes, seen from slightly above; no notch in the middle.
      k.tail([[838, 412, 1], [868, 392], [905, 380], [942, 384, 1], [914, 408], [892, 440], [870, 482], [832, 526], [782, 556], [736, 566, 1], [776, 534], [804, 498], [818, 446, 1]], { tint: '#8d9bb4', pixels: true });
      k.fin([[.61, .078, 1], [.645, .106], [.68, .127], [.712, .132, 1], [.7, .112], [.697, .09], [.708, .06, 1]]);
      const mouth = [[-.001, .001], [.03, -.002], [.058, .004], [.082, .013], [.1, .012], [.118, .002], [.132, -.004]];
      k.belly('#e6ebf2', [[0, 0], [.14, -.012], [.2, -.03], [.35, -.042], [.55, -.04], [.75, -.022], [.94, -.02]], { to: .94, line: true });
      k.patch([[-.01, .001], ...mouth.slice(1), [.13, -.03], [.08, -.05], [-.01, -.03]], '#fbfcfd', { line: false });
      k.patch([[.134, -.012], [.142, .003], [.165, .008], [.195, .004], [.217, -.011], [.206, -.028], [.176, -.035], [.147, -.029]], '#d3dae6');
      for (const [t, h, r] of [[.155, -.008, .004], [.18, -.012, .005], [.165, -.024, .0035], [.192, -.021, .003]]) k.spot(t, h, r, '#aab5c9', { squash: .8 });
      k.patch([[.166, .02], [.18, .028], [.2, .026], [.206, .016], [.19, .007], [.172, .009]], '#56617c', { line: false });
      // Healed round bites from cookiecutter sharks.
      for (const [t, h] of [[.36, .035], [.47, .06], [.52, .012], [.6, .035], [.75, .022], [.41, -.012]]) k.spot(t, h, .009, '#dfe5ee', { squash: .7 });
      k.line(mouth, 6);
      k.closed([[.078, .008, 1], [.081, .024], [.0875, .034, 1], [.096, .025], [.1, .008, 1]], '#fffaf0', 5);
      k.eye(.187, .017, 11, 9, { iris: '#7a5b4a', pupil: .6 });
      k.line([[.118, -.036], [.155, -.032], [.185, -.036]], 4);
      k.fin([[.272, -.042, 1], [.29, -.078], [.322, -.115], [.342, -.122], [.346, -.105], [.332, -.072], [.312, -.04, 1]], { layer: 'front' });
    },
    features: [
      ['Spindle-shaped body, thickest near the middle, with a compressed tailstock and wide flukes', 'https://www.gbif.org/species/195728627'],
      ['Beak running smoothly into a low, sloping forehead; throat groove (one of two is visible from the side)', 'https://www.gbif.org/species/195728627'],
      ['Adult male: one large tooth on each side of the lower jaw, at the top of the arched mouthline', 'https://www.cetace.info/en/baleine-a-bec-de-deraniyagala-mesoplodon-hotaula/'],
      ['Dark back, lighter belly, white lower lip and pale, mottled cheek; eye about half a beak length behind the mouth', WIKI + "Deraniyagala's_beaked_whale"],
      ['Small, curved dorsal fin two thirds of the way along the body', WIKI + "Deraniyagala's_beaked_whale"],
      ['Flukes without a middle notch (drawn from related Mesoplodon whales, not confirmed for this species)', 'https://philippines.fieldmuseum.org/natural-history/taxonomy/312935'],
      ['Short flippers, dark eye patch and round scars from cookiecutter sharks', 'https://www.cetace.info/en/baleine-a-bec-de-deraniyagala-mesoplodon-hotaula/'],
    ],
  },

  'papuan-epaulette-shark': {
    name: 'Papuan Epaulette Shark',
    spine: [[60, 440], [220, 408], [390, 415], [560, 455], [720, 430], [835, 315], [860, 150]], bellyTo: .9,
    up: [[0, .006], [.003, .012], [.01, .02], [.03, .03], [.06, .038], [.1, .04], [.2, .044], [.32, .04], [.5, .03], [.68, .022], [.84, .013], [.95, .007], [1, .003]],
    down: [[0, .005], [.003, .01], [.01, .017], [.03, .024], [.08, .032], [.2, .042], [.3, .038], [.5, .027], [.68, .02], [.84, .012], [.95, .006], [1, .003]],
    colours: { body: '#efd2b4', fin: '#e3bd98' },
    draw(k) {
      const dark = '#6d4436';
      k.tail([[.85, .004, 1], [.89, .016], [.95, .019], [1.002, .01], [1.002, -.012], [.978, -.025], [.963, -.008, 1], [.945, -.029], [.905, -.035], [.873, -.022], [.863, -.004, 1]]);
      k.fin([[.758, -.01, 1], [.785, -.03], [.82, -.036], [.848, -.028], [.852, -.006, 1]]);
      k.fin([[.4, .03, 1], [.425, .072], [.446, .103], [.462, .106], [.476, .092], [.482, .055], [.488, .044, 1], [.47, .024, 1]]);
      k.fin([[.591, .02, 1], [.616, .062], [.637, .094], [.653, .099], [.666, .086], [.672, .05], [.68, .034, 1], [.66, .014, 1]]);
      // Far-side walking fins.
      k.fin([[.17, -.026, 1], [.19, -.066], [.212, -.088], [.235, -.088], [.246, -.066], [.226, -.026, 1]]);
      k.fin([[.34, -.026, 1], [.366, -.06], [.392, -.074], [.412, -.066], [.41, -.044], [.386, -.022, 1]]);
      k.belly('#fbeddd', [[0, -.012], [.1, -.02], [.3, -.022], [.6, -.012], [1, -.002]]);
      const spots = [[.1, .021, .0072], [.127, .027, .007], [.262, .024, .0095], [.3, .002, .0095], [.335, .023, .0095], [.372, -.004, .009], [.395, .02, .0085], [.43, .003, .009], [.475, .016, .0085], [.51, -.007, .008], [.545, .012, .0085], [.585, -.004, .008], [.625, .008, .008], [.67, -.003, .0075], [.715, .006, .0075], [.76, -.002, .007], [.805, .003, .0065], [.85, 0, .006]];
      for (const [t, h, r] of spots) k.spot(t, h, r, dark, { ring: 1.35, squash: .85 });
      k.spot(.2, .01, .0205, '#3c2430', { ring: 1.3 });
      for (const [t, h, r] of [[.163, .018, .0072], [.172, .034, .006], [.231, .03, .007], [.237, .01, .007], [.229, -.012, .007], [.158, -.004, .0062]]) k.spot(t, h, r, dark);
      for (const [t, h, r] of [[.441, .075, .0075], [.459, .058, .007], [.632, .067, .0072], [.65, .048, .007]]) k.spot(t, h, r, dark, { layer: 'back' });
      for (const [t, h, r] of [[.915, -.018, .006], [.945, .003, .0055]]) k.spot(t, h, r, dark, { layer: 'back' });
      k.line([[.024, -.013], [.036, -.0155], [.048, -.011]], 5);
      k.line([[.008, .001], [.013, -.002]], 5);
      k.barbel([[.011, -.007], [.0085, -.02], [.0115, -.03]], 3);
      k.eye(.066, .019, 13, 9, { iris: '#cda86b', pupil: .6, tilt: -8 });
      k.line([[.05, .031], [.066, .0345], [.082, .031]], 4.5);
      k.line([[.07, .0015], [.079, .0005]], 7);
      k.gills([.103, .115, .127, .139, .1465], { top: .006, bottom: -.016, bow: .004, w: 4.5 });
      k.fin([[.152, -.016, 1], [.128, -.048], [.112, -.082], [.12, -.107], [.147, -.115], [.176, -.1], [.192, -.062], [.2, -.018, 1]], { layer: 'front', rays: [[[.16, -.045], [.147, -.084]], [[.174, -.045], [.165, -.078]]] });
      k.fin([[.284, -.018, 1], [.29, -.054], [.306, -.086], [.334, -.1], [.36, -.09], [.366, -.06], [.348, -.018, 1]], { layer: 'front', rays: [[[.312, -.045], [.324, -.078]], [[.33, -.042], [.343, -.07]]] });
    },
    features: [
      ['Slender body, over half of it tail (vent about 30% of the way along), with a rounded snout', 'https://fishesofaustralia.net.au/home/species/5171'],
      ['Large dark spot with a pale ring behind each side of the head, surrounded by smaller dark spots', FB + 'Hemiscyllium-hallstromi.html'],
      ['Large, widely spaced dark spots with whitish margins; none in front of or below the eyes', 'https://fishesofaustralia.net.au/home/species/5171'],
      ['Two large, angular dorsal fins of about equal size (height about 7-8% of length), with a gap much longer than the first fin base', 'https://fishesofaustralia.net.au/home/species/5171'],
      ['Tail fin with a deep notch near the tip and no lower lobe', FB + 'Hemiscyllium-hallstromi.html'],
      ['Broad, paddle-like pectoral and pelvic fins used for walking', WIKI + 'Hemiscyllium'],
      ['Five small gill slits with the last two close together, small nasal barbels and a low anal fin just ahead of the tail fin (drawn from the closely related epaulette shark)', WIKI + 'Epaulette_shark'],
    ],
  },

  'barbelthroat-carpetshark': {
    name: 'Barbelthroat Carpetshark', faces: 'right',
    spine: [[62, 345], [220, 255], [410, 230], [600, 290], [755, 410], [885, 575]], bellyTo: .85,
    up: [[0, .008], [.006, .017], [.03, .029], [.07, .04], [.12, .046], [.22, .05], [.38, .045], [.55, .034], [.72, .023], [.85, .014], [.95, .007], [1, .003]],
    down: [[0, .008], [.006, .015], [.03, .024], [.08, .034], [.2, .046], [.36, .043], [.55, .031], [.72, .02], [.85, .012], [.95, .006], [1, .003]],
    colours: { body: '#ead9bd', fin: '#dcc6a4', barbel: '#f1b9a2' },
    draw(k) {
      k.tail([[.775, .008, 1], [.84, .026], [.91, .03], [.97, .025], [1.006, .006], [.997, -.014], [.975, -.019], [.96, -.006, 1], [.935, -.021], [.88, -.026], [.83, -.02], [.785, -.006, 1]]);
      k.fin([[.476, .034, 1], [.499, .068], [.518, .089], [.531, .088], [.536, .066], [.547, .046, 1], [.534, .028, 1]]);
      k.fin([[.655, .022, 1], [.68, .054], [.7, .073], [.714, .073], [.723, .055], [.736, .034, 1], [.714, .018, 1]]);
      k.fin([[.566, -.024, 1], [.592, -.052], [.617, -.062], [.637, -.056], [.65, -.036, 1], [.632, -.018, 1]]);
      k.belly('#fbf3e4', [[0, -.01], [.1, -.02], [.35, -.022], [.6, -.012], [1, -.002]]);
      // Six blurry saddles, rounded below, none on the gill region.
      for (const [t, w, low] of [[.255, .038, .002], [.375, .04, -.004], [.505, .037, .002], [.61, .029, .001], [.7, .028, .001], [.8, .025, 0]]) {
        const saddle = (g, d) => [[t - w * g, .07], [t - w * g, .028], [t - w * g * .72, low - d + .009], [t, low - d], [t + w * g * .72, low - d + .009], [t + w * g, .028], [t + w * g, .07]];
        k.patch(saddle(1.3, .009), '#cdb08c', { line: false }); k.patch(saddle(1.12, .003), '#b08c69', { line: false }); k.patch(saddle(.88, -.004), '#8f6a50');
      }
      k.line([[.026, -.0125], [.038, -.0165], [.05, -.0145]], 5);
      k.line([[.007, -.005], [.018, -.009]], 4);
      k.barbel([[.0095, -.009], [.0085, -.025], [.016, -.034]], 3);
      k.eye(.084, .017, 17, 9, { iris: '#c9d79f', pupil: .55, tilt: -18 });
      k.line([[.108, .009], [.11, .0085]], 6);
      k.gills([.133, .145, .157, .169, .1745], { top: .008, bottom: -.014, bow: .004, w: 4.5 });
      // The pair of throat barbels.
      k.barbel([[.11, -.03], [.108, -.06], [.117, -.086], [.133, -.101]], 7);
      k.barbel([[.086, -.028], [.08, -.058], [.087, -.086], [.101, -.103]], 7);
      k.fin([[.178, -.02, 1], [.192, -.056], [.212, -.079], [.234, -.082], [.247, -.066], [.244, -.042], [.224, -.02, 1]], { layer: 'front', rays: [[[.208, -.04], [.222, -.062]]] });
      k.fin([[.372, -.024, 1], [.392, -.054], [.415, -.071], [.436, -.069], [.446, -.052], [.436, -.022, 1]], { layer: 'front', rays: [[[.404, -.04], [.419, -.056]]] });
    },
    features: [
      ['Pair of soft barbels on the throat', FB + 'Cirrhoscyllium-expolitum.html'],
      ['Six blurry-edged dark saddles, rounded over the belly and continuing above the pelvic fins; no spots and no collar at the gills', FB + 'Cirrhoscyllium-expolitum.html'],
      ['Head about three times as long as the base of the first dorsal fin', FB + 'Cirrhoscyllium-expolitum.html'],
      ['Family features: slender body, cat-like eyes, mouth wholly in front of the eyes, tiny spiracles, two spineless dorsal fins with the first behind the pelvic fin bases, anal fin starting well ahead of the second dorsal fin', 'https://sharks.linnaeus.naturalis.nl/linnaeus_ng/app/views/highertaxa/taxon.php?id=62305&cat=TAB_DESCRIPTION'],
      ['Family features: fourth and fifth gill slits overlapping, small rounded pectoral fins about the size of the pelvic fins, narrow tail fin set in line with the body', 'https://fishdb.sinica.edu.tw/taxon/6009-fishdb'],
    ],
  },

  'bigeye-sand-tiger': {
    name: 'Bigeye Sand Tiger',
    spine: [[62, 330], [230, 330], [430, 350], [610, 370], [740, 335], [905, 215]], bellyTo: .8,
    up: [[0, .008], [.004, .018], [.015, .03], [.05, .046], [.1, .062], [.2, .085], [.33, .096], [.48, .082], [.62, .055], [.75, .027], [.85, .015], [1, .003]],
    down: [[0, .008], [.004, .017], [.015, .028], [.05, .042], [.1, .06], [.2, .085], [.35, .1], [.5, .085], [.62, .055], [.75, .025], [.85, .012], [1, .003]],
    colours: { body: '#a57d69', fin: '#8f6857' },
    draw(k) {
      k.tail([[.752, .02, 1], [.79, .034], [.87, .045], [.95, .037], [1.006, .012], [1, -.018], [.976, -.031], [.957, -.01, 1], [.91, -.027], [.86, -.044], [.846, -.066], [.84, -.098], [.822, -.108], [.798, -.084], [.775, -.048], [.76, -.018, 1]]);
      k.fin([[.355, .075, 1], [.395, .135], [.428, .182], [.448, .194], [.463, .182], [.464, .14], [.472, .108], [.488, .082, 1], [.46, .06, 1]]);
      k.closed([[.42, .172, 1], [.43, .184], [.448, .194], [.463, .182], [.463, .168, 1], [.442, .176]], '#fff', 5, 'back');
      k.fin([[.655, .036, 1], [.683, .076], [.705, .099], [.72, .098], [.725, .072], [.742, .044, 1], [.72, .024, 1]]);
      k.fin([[.703, -.026, 1], [.722, -.052], [.74, -.066], [.752, -.061], [.756, -.042], [.762, -.02, 1]]);
      k.belly('#ae8875', [[0, -.02], [.1, -.045], [.3, -.055], [.6, -.03], [1, -.002]]);
      // Long mouth running back past the eye, with slim teeth showing.
      k.closed([[.05, -.037, 1], [.085, -.0345], [.118, -.032], [.147, -.034, 1], [.118, -.047], [.085, -.054], [.058, -.05, 1]], '#4b2b35', 5);
      for (const [t, h, z] of [[.06, -.037, .013], [.069, -.0358, .014], [.079, -.035, .0085], [.088, -.0345, .012], [.098, -.034, .012], [.108, -.033, .01], [.118, -.0325, .008]]) k.polygon([[t - .0032, h], [t, h - z], [t + .0032, h]], '#fff', 1.8);
      for (const [t, h, z] of [[.065, -.0525, .012], [.074, -.054, .013], [.0835, -.054, .011], [.093, -.0525, .01], [.103, -.051, .008]]) k.polygon([[t - .003, h], [t, h + z], [t + .003, h]], '#fff', 1.8);
      k.line([[.034, -.018], [.043, -.024]], 6);
      k.eye(.098, .012, 23, 22, { iris: '#ee8d3c', pupil: .4, tall: .68, pupilTint: '#2f5a4a' });
      k.line([[.139, .014], [.143, .0115]], 5);
      k.gills(range(5, i => .207 + i * .0135), { top: .022, bottom: -.048, bow: .007, w: 5 });
      k.fin([[.268, -.045, 1], [.284, -.1], [.314, -.153], [.35, -.18], [.386, -.174], [.402, -.14], [.386, -.088], [.362, -.045, 1]], { layer: 'front', rays: [[[.317, -.09], [.345, -.135]]] });
      k.fin([[.565, -.045, 1], [.588, -.092], [.618, -.126], [.642, -.128], [.655, -.106], [.66, -.072], [.645, -.032, 1]], { layer: 'front', rays: [[[.606, -.07], [.626, -.1]]] });
    },
    features: [
      ['Large, bulky body and a long, bulbous, cone-shaped snout with a rounded tip', FB + 'Odontaspis-noronhai.html'],
      ['Very large dark orange eyes with upright oval, green-tinted pupils', WIKI + 'Bigeye_sand_tiger'],
      ['Large mouth reaching back past the eye, with narrow teeth showing (side cusplets are too small to draw)', WIKI + 'Bigeye_sand_tiger'],
      ['Five gill slits; medium-sized, broad pectoral fins with rounded tips', WIKI + 'Bigeye_sand_tiger'],
      ['Large, round-topped first dorsal fin closer to the pectoral than the pelvic fins; second about half its size, starting over the rear tips of the pelvic fins', WIKI + 'Bigeye_sand_tiger'],
      ['Pelvic fins almost as large as the first dorsal fin; anal fin smaller than the second dorsal and behind it', WIKI + 'Bigeye_sand_tiger'],
      ['Tail with a long, notched upper lobe and a short but distinct lower lobe; no keels', 'https://sharks.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?id=62538&cat=TAB_DESCRIPTION'],
      ['Plain brown all over; white tip on the first dorsal fin, which only some individuals have', WIKI + 'Bigeye_sand_tiger'],
    ],
  },

  'salmon-shark': {
    name: 'Salmon Shark', faces: 'right', prefer: true,
    spine: [[62, 285], [240, 320], [440, 375], [650, 425], [890, 455]], bodyTo: .925, bellyTo: .87,
    up: [[0, .003], [.006, .012], [.03, .034], [.08, .062], [.16, .09], [.28, .112], [.4, .114], [.55, .088], [.7, .048], [.8, .021], [.87, .014], [.925, .009]],
    down: [[0, .003], [.006, .012], [.03, .033], [.08, .06], [.16, .09], [.28, .12], [.4, .124], [.55, .096], [.7, .05], [.8, .021], [.87, .014], [.925, .009]],
    colours: { body: '#8c919d', fin: '#767b89' },
    draw(k) {
      crescentTail(k, .15, .13);
      k.fin([[.36, .095, 1], [.4, .158], [.436, .21], [.456, .226], [.472, .216], [.468, .17], [.478, .132], [.502, .102, 1], [.48, .08, 1]]);
      k.fin([[.758, .024, 1], [.774, .046], [.79, .054], [.796, .044], [.806, .028, 1], [.79, .014, 1]]);
      k.fin([[.758, -.024, 1], [.774, -.046], [.79, -.054], [.796, -.044], [.806, -.028, 1], [.79, -.014, 1]]);
      k.belly('#fafafa', [[0, -.004], [.06, -.022], [.14, -.026], [.28, -.03], [.42, -.05], [.6, -.045], [.8, -.012]], { line: true });
      for (const [t, h, r, q] of [[.17, -.062, .009, .8], [.4, -.095, .012, .6], [.435, -.074, .008, .8], [.47, -.09, .013, .6], [.52, -.068, .011, .7], [.555, -.082, .008, .7], [.6, -.06, .009, .7], [.7, -.034, .007, .7], [.225, -.095, .009, .6]]) k.spot(t, h, r, '#a3a6b1', { squash: q });
      k.line([[.047, -.038], [.075, -.0375], [.105, -.0395], [.134, -.044]], 6);
      for (const [t, h] of [[.064, -.039], [.076, -.0385], [.088, -.0385], [.1, -.04]]) k.polygon([[t - .0045, h], [t + .001, h - .011], [t + .0045, h]], '#fff', 2);
      k.line([[.033, -.014], [.041, -.018]], 5);
      k.eye(.077, .01, 14, 14, { iris: '#5a5566', pupil: .72 });
      k.gills(range(5, i => .212 + i * .0145), { top: .036, bottom: -.072, bow: .008, w: 5 });
      k.fin([[.285, -.04, 1], [.31, -.105], [.352, -.178], [.394, -.218], [.41, -.214], [.4, -.165], [.378, -.1], [.358, -.05, 1]], { layer: 'front', rays: [[[.33, -.092], [.366, -.16]]] });
      k.fin([[.625, -.05, 1], [.643, -.085], [.665, -.1], [.676, -.09], [.682, -.066], [.672, -.036, 1]], { layer: 'front' });
      // Main keel, and the second short keel on the lower tail lobe.
      k.line([[.78, 0], [.85, .001], [.918, 0]], 6);
      k.line([[.878, -.022], [.9, -.03], [.925, -.034]], 5);
    },
    features: [
      ['Heavy, spindle-shaped body with a short, cone-shaped snout', 'https://nas.er.usgs.gov/queries/FactSheet.aspx?SpeciesID=3857'],
      ['Large dark eyes set well forward', WIKI + 'Salmon_shark'],
      ['Gray above, white below with dusky blotches on the belly; first dorsal fin evenly dark with no light rear tip', FB + 'Lamna-ditropis.html'],
      ['Large first dorsal fin, tiny second dorsal fin and a tail with nearly equal lobes', 'https://nas.er.usgs.gov/queries/FactSheet.aspx?SpeciesID=3857'],
      ['Two keels: a long one on the tail base and a second, short one on the lower tail lobe', WIKI + 'Salmon_shark'],
      ['Five long gill slits ahead of the pectoral fins, small pelvic fins, and tiny second dorsal and anal fins level with each other (drawn from its close relative the porbeagle)', WIKI + 'Porbeagle'],
    ],
  },

  'longfin-mako': {
    name: 'Longfin Mako', prefer: true,
    spine: [[55, 325], [240, 300], [450, 285], [660, 300], [900, 350]], bodyTo: .925, bellyTo: .87,
    up: [[0, .003], [.006, .009], [.03, .022], [.08, .041], [.16, .06], [.28, .075], [.42, .077], [.58, .062], [.72, .035], [.8, .018], [.87, .012], [.925, .008]],
    down: [[0, .003], [.006, .009], [.03, .021], [.08, .04], [.16, .06], [.28, .078], [.42, .08], [.58, .064], [.72, .035], [.8, .018], [.87, .012], [.925, .008]],
    colours: { body: '#6f8fc4', fin: '#587ab2' },
    draw(k) {
      crescentTail(k, .145, .13);
      k.fin([[.415, .06, 1], [.452, .115], [.482, .158], [.502, .172], [.518, .162], [.516, .122], [.526, .094], [.55, .068, 1], [.52, .05, 1]]);
      k.fin([[.755, .021, 1], [.768, .036], [.781, .041], [.786, .034], [.796, .023, 1], [.78, .012, 1]]);
      k.fin([[.78, -.015, 1], [.792, -.033], [.806, -.041], [.812, -.034], [.821, -.02, 1], [.805, -.01, 1]]);
      // Far-side pectoral fin.
      k.fin([[.262, -.055, 1], [.262, -.13], [.278, -.205], [.302, -.262], [.322, -.27], [.334, -.25], [.33, -.17], [.33, -.06, 1]], { tint: '#dfe5f0' });
      k.belly('#fbfcfe', [[0, -.003], [.06, -.014], [.14, -.018], [.28, -.022], [.45, -.034], [.62, -.03], [.8, -.008]], { line: true });
      for (const [t, h, r, q] of [[.035, -.018, .006, .6], [.052, -.024, .005, .7], [.15, -.046, .007, .7], [.168, -.052, .006, .7], [.13, -.05, .006, .6], [.25, -.062, .007, .6]]) k.spot(t, h, r, '#a9b3c9', { squash: q });
      k.line([[.076, -.03], [.1, -.0285], [.125, -.0285], [.15, -.032]], 6);
      for (const [t, h] of [[.084, -.029], [.0935, -.0285], [.103, -.028]]) k.polygon([[t - .0036, h - .001], [t, h + .0095], [t + .0036, h - .001]], '#fff', 1.8);
      k.line([[.044, -.006], [.052, -.0095]], 5);
      k.eye(.102, .013, 16, 15, { iris: '#3f4a6b', pupil: .7 });
      k.gills(range(5, i => .205 + i * .0135), { top: (i, t) => k.up(t) - .012, bottom: -.05, bow: .007, w: 5 });
      // Near-side pectoral fin: as long as the head.
      k.fin([[.272, -.025, 1], [.306, -.105], [.352, -.19], [.402, -.254], [.43, -.27], [.449, -.257], [.44, -.215], [.404, -.13], [.372, -.07], [.358, -.03, 1]], { layer: 'front', rays: [[[.322, -.085], [.372, -.175]], [[.345, -.085], [.395, -.165]]] });
      k.fin([[.62, -.036, 1], [.64, -.069], [.664, -.086], [.677, -.077], [.684, -.055], [.673, -.026, 1]], { layer: 'front' });
      k.line([[.765, 0], [.85, .001], [.92, 0]], 7);
    },
    features: [
      ['Pectoral fins about as long as the head or longer, with a nearly straight front edge and broad tips', WIKI + 'Longfin_mako_shark'],
      ['Slim, spindle-shaped body, pointed snout and large eyes', WIKI + 'Longfin_mako_shark'],
      ['Long lower front teeth showing; five long gill slits reaching onto the top of the head', WIKI + 'Longfin_mako_shark'],
      ['Large, round-topped first dorsal fin set behind the pectoral fins', WIKI + 'Longfin_mako_shark'],
      ['Tiny second dorsal and anal fins, the anal fin starting under the end of the second dorsal base', 'https://biogeodb.stri.si.edu/sftep/en/thefishes/species/52'],
      ['Crescent tail with nearly equal lobes, small notch near the upper tip, and one strong keel', 'https://biogeodb.stri.si.edu/sftep/en/thefishes/species/52'],
      ['Dark blue above, white below, with dusky marks under the snout and around the mouth', FB + 'Isurus-paucus.html'],
    ],
  },

  'megamouth-shark': {
    name: 'Megamouth Shark', prefer: true,
    spine: [[75, 375], [250, 365], [430, 355], [600, 375], [740, 365], [900, 255]], bellyTo: .74,
    up: [[0, .004], [.004, .026], [.014, .05], [.035, .072], [.07, .089], [.14, .102], [.24, .102], [.36, .088], [.5, .062], [.62, .04], [.71, .024], [.82, .014], [1, .003]],
    down: [[0, .022], [.004, .046], [.014, .068], [.035, .086], [.08, .103], [.18, .11], [.28, .1], [.4, .08], [.52, .057], [.63, .036], [.71, .022], [.82, .011], [1, .003]],
    colours: { body: '#7f8796', fin: '#6b7383' },
    draw(k) {
      k.tail([[.705, .018, 1], [.75, .034], [.83, .043], [.92, .036], [1.008, .01], [.998, -.018], [.975, -.027], [.958, -.009, 1], [.9, -.022], [.83, -.032], [.795, -.044], [.785, -.07], [.778, -.1], [.762, -.104], [.742, -.074], [.725, -.04], [.712, -.016, 1]]);
      k.fin([[.4, .07, 1], [.432, .108], [.46, .131, 1], [.47, .112], [.485, .088], [.503, .067, 1], [.475, .05, 1]]);
      k.fin([[.595, .038, 1], [.617, .061], [.634, .073, 1], [.641, .06], [.655, .038, 1], [.635, .022, 1]]);
      k.fin([[.632, -.03, 1], [.648, -.05], [.662, -.058, 1], [.668, -.046], [.678, -.028, 1], [.66, -.016, 1]]);
      k.belly('#f4f5f7', [[0, -.055], [.12, -.058], [.2, -.05], [.32, -.04], [.5, -.03], [.74, -.012]], { line: true });
      // Huge mouth at the very front, held open: shiny white upper band, dark inside, thick lower lip.
      k.closed([[.0065, .035, 1], [.045, .041], [.1, .026], [.158, -.015], [.18, -.036, 1], [.12, -.004], [.06, .013], [.001, .011, 1]], '#fff', 5);
      k.closed([[.001, .011, 1], [.06, .013], [.12, -.004], [.18, -.036, 1], [.12, -.051], [.06, -.056], [.005, -.049, 1], [0, -.02]], '#4a3550', 6);
      k.closed([[.005, -.049, 1], [.06, -.056], [.12, -.051], [.18, -.036, 1], [.13, -.066], [.07, -.077], [.0145, -.0695, 1]], '#a9afbb', 5);
      for (const [t, h] of [[.014, .0105], [.028, .0115], [.042, .0115], [.056, .0115], [.07, .0095], [.084, .006], [.098, .0015]]) k.polygon([[t - .003, h], [t, h - .0075], [t + .003, h]], '#fff', 1.6);
      k.line([[.03, .054], [.038, .051]], 5);
      k.eye(.135, .034, 12, 10, { iris: '#d8dccb', pupil: .66 });
      k.gills(range(5, i => .222 + i * .0155), { top: .04, bottom: -.056, bow: .008, w: 5 });
      k.fin([[.292, -.05, 1], [.316, -.108], [.352, -.172], [.392, -.216], [.41, -.222], [.412, -.205], [.39, -.15], [.366, -.095], [.346, -.05, 1]], { layer: 'front' });
      k.closed([[.374, -.198, 1], [.392, -.216], [.41, -.222], [.412, -.205], [.402, -.178, 1], [.39, -.188]], '#fff', 5);
      k.fin([[.5, -.042, 1], [.52, -.078], [.545, -.099], [.56, -.094], [.565, -.072], [.555, -.038, 1]], { layer: 'front' });
    },
    features: [
      ['Huge, rounded head with an extremely short snout, tapering tadpole-like to a slim tail', FB + 'Megachasma-pelagios.html'],
      ['Very broad mouth at the front of the head, its corner behind the eye, with very small teeth and rubbery lips', FB + 'Megachasma-pelagios.html'],
      ['Bright white band along the upper jaw', WIKI + 'Megamouth_shark'],
      ['Moderately long gill slits that do not reach the top of the head', FB + 'Megachasma-pelagios.html'],
      ['Two low, angular dorsal fins, a small anal fin and long, narrow pectoral fins', FB + 'Megachasma-pelagios.html'],
      ['Uneven tail with a long upper lobe and a short, strong lower lobe; no keels', FB + 'Megachasma-pelagios.html'],
      ['Dark above and white below, with white on the pectoral fin tip standing for the white fin edges', WIKI + 'Megamouth_shark'],
    ],
  },

  'indo-pacific-finless-porpoise': {
    name: 'Indo-Pacific Finless Porpoise', faces: 'right', prefer: true,
    spine: [[60, 455], [230, 440], [430, 400], [630, 310], [780, 195]],
    up: [[0, .006], [.003, .024], [.012, .046], [.035, .071], [.07, .087], [.13, .099], [.25, .11], [.42, .11], [.6, .088], [.8, .05], [.94, .025], [1, .02]],
    down: [[0, .008], [.004, .023], [.015, .037], [.06, .06], [.13, .082], [.28, .107], [.43, .107], [.62, .08], [.8, .046], [.94, .023], [1, .02]],
    colours: { body: '#a3a9b6', fin: '#8e95a4' },
    draw(k) {
      k.tail([[754, 200, 1], [743, 160], [751, 112], [780, 66, 1], [789, 100], [808, 132], [834, 157, 1], [850, 184], [880, 212], [924, 232, 1], [884, 252], [836, 251], [786, 226, 1]], { tint: '#a3a9b6', pixels: true });
      k.patch([[-.02, -.012], [.05, -.02], [.1, -.022], [.17, -.052], [.2, -.085], [.15, -.12], [-.02, -.1]], '#d5d9e0', { line: false });
      k.belly('#c1c6d0', [[0, -.06], [.2, -.075], [.45, -.066], [.7, -.04], [.95, -.018]], { to: .95 });
      // Low, wide ridge covered in rows of tiny bumps, where other porpoises have a fin.
      const low = t => k.up(t) - .03 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .4) / .48))) ** .5;
      const ts = range(17, i => .4 + i * .03);
      k.patch([...ts.map(t => [t, low(t)]), ...ts.toReversed().map(t => [t, k.up(t) + .02])], '#7d8494');
      range(3, r => range(19, i => .43 + i * .0225 + (r % 2) * .011).forEach(t => { const h = k.up(t) - .0065 - r * .0078; if (h > low(t) + .003) k.spot(t, h, .0026, '#e4e7ec'); }));
      k.line([[.002, -.012], [.03, -.019], [.058, -.017], [.077, -.007]], 6);
      k.eye(.112, .012, 10, 9, { iris: '#5d5468', pupil: .65 });
      k.fin([[.2, -.045, 1], [.216, -.105], [.25, -.17], [.286, -.206], [.306, -.206], [.312, -.18], [.296, -.12], [.272, -.048, 1]], { layer: 'front', rays: [] });
    },
    features: [
      ['No dorsal fin; a low, wide ridge covered in rows of tiny bumps instead', 'https://tb.plazi.org/GgServer/xhtml/03B887D96B2EFFB9FFAA788AF6DB8BC9'],
      ['Ridge running from just ahead of the middle of the back to the tail stock', 'https://seamap.env.duke.edu/species/180478/html'],
      ['No beak; rounded forehead rising steeply from the snout tip; fairly slender body', 'https://seamap.env.duke.edu/species/180478/html'],
      ['Large flippers with rounded tips, reaching up to 20% of body length', WIKI + 'Indo-Pacific_finless_porpoise'],
      ['Flukes with a concave trailing edge', 'https://seamap.env.duke.edu/species/180478/html'],
      ['Plain gray, lighter around the mouth and throat', WIKI + 'Indo-Pacific_finless_porpoise'],
    ],
  },

  'slender-bamboo-shark': {
    name: 'Slender Bamboo Shark', prefer: true,
    spine: [[62, 330], [200, 235], [350, 235], [500, 340], [650, 445], [790, 430], [895, 300]], bellyTo: .87,
    up: [[0, .004], [.003, .009], [.012, .016], [.04, .024], [.08, .031], [.14, .035], [.25, .036], [.4, .032], [.6, .026], [.78, .018], [.9, .009], [1, .003]],
    down: [[0, .004], [.003, .008], [.012, .014], [.04, .021], [.08, .026], [.14, .032], [.25, .034], [.4, .029], [.6, .024], [.78, .016], [.9, .008], [1, .003]],
    colours: { body: '#d9bd98', fin: '#c8a880' },
    draw(k) {
      const dark = '#75513c';
      k.fin([[.385, .024, 1], [.402, .052], [.422, .071], [.438, .071], [.447, .054], [.456, .034, 1], [.44, .02, 1]]);
      k.fin([[.55, .02, 1], [.567, .048], [.587, .067], [.603, .067], [.612, .05], [.621, .03, 1], [.605, .016, 1]]);
      k.belly('#f7ead4', [[0, -.01], [.1, -.017], [.35, -.018], [.65, -.013], [.87, -.006]]);
      // Loose saddles made of darker skin, then rows of dots and dashes over them.
      for (const t of [.13, .205, .285, .355, .42, .5, .585, .665, .745, .82]) k.patch([[t - .014, .06], [t - .013, .02], [t - .007, .001], [t + .006, .001], [t + .013, .02], [t + .014, .06]], '#bf9a72', { line: false });
      const dash = (t, h, l) => k.patch([[t - l, h], [t, h + .0034], [t + l, h], [t, h - .0034]], dark);
      range(23, i => .118 + i * .0325).forEach((t, i) => {
        const m = k.up(t) / .036;
        dash(t, .021 * m, i % 3 ? .0055 : .0095);
        k.spot(t + .015, .0115 * m, .0036 * m ** .5, dark);
        if (t < .17) return;
        if (i % 2) dash(t + .004, .002 * m, .0085); else k.spot(t + .003, .001 * m, .0036 * m ** .5, dark);
        if (i % 2 === 0 && t > .17) k.spot(t + .019, -.0065 * m, .0032 * m ** .5, dark);
      });
      for (const [t, h] of [[.411, .05], [.428, .054], [.434, .04], [.576, .046], [.593, .05], [.599, .036], [.88, .015], [.915, -.017], [.94, .015], [.745, -.026], [.78, -.026]]) k.spot(t, h, .0032, dark, { layer: 'back' });
      for (const [t, h] of [[.03, .009], [.048, .014], [.062, .004]]) k.spot(t, h, .003, dark);
      bambooShark(k, '#d7b56c');
      k.line([[.405, -.0122], [.45, -.0118], [.53, -.011], [.66, -.0095]], 3);
    },
    features: [
      ['Very slender body with a long, slim tail; mouth in front of the eyes', WIKI + 'Slender_bamboo_shark'],
      ['Two rounded dorsal fins of the same size, smaller than the pelvic fins', WIKI + 'Slender_bamboo_shark'],
      ['Light brown above and cream below, with many dark spots and dashes forming faint bars and saddles', FB + 'Chiloscyllium-indicum.html'],
      ['Low ridge along the side; tail fin with a deep notch near the tip and no lower lobe', FB + 'Chiloscyllium-indicum.html'],
      ['Genus features: nostrils just behind the snout tip, mouth closer to the eyes than to the snout tip, eyes hardly raised, thin paired fins', WIKI + 'Chiloscyllium'],
      ['Long, low anal fin just ahead of the tail fin and first dorsal fin starting just behind the pelvic bases (drawn from the related Arabian carpetshark)', FB + 'Chiloscyllium-arabicum.html'],
      ['Short nostril barbels, spiracle behind and below the eye, and five gill slits with the last two close together (drawn from the related Arabian carpetshark)', WIKI + 'Arabian_carpetshark'],
    ],
  },

  'arabian-carpetshark': {
    name: 'Arabian Carpetshark', faces: 'right', prefer: true,
    spine: [[65, 235], [200, 330], [370, 400], [560, 420], [740, 365], [880, 220]], bellyTo: .87,
    up: [[0, .005], [.003, .011], [.012, .02], [.04, .03], [.08, .038], [.14, .043], [.25, .045], [.4, .042], [.6, .036], [.78, .025], [.9, .012], [1, .003]],
    down: [[0, .005], [.003, .01], [.012, .017], [.04, .025], [.08, .031], [.14, .038], [.25, .043], [.4, .039], [.6, .033], [.78, .022], [.9, .01], [1, .003]],
    colours: { body: '#dcb487', fin: '#e6a268' },
    draw(k) {
      k.fin([[.378, .034, 1], [.4, .073], [.43, .102], [.455, .106, 1], [.453, .075], [.452, .046, 1], [.435, .028, 1]]);
      k.fin([[.538, .028, 1], [.57, .066], [.602, .089], [.628, .092, 1], [.627, .064], [.627, .038, 1], [.61, .022, 1]]);
      k.belly('#fffaf0', [[0, -.01], [.1, -.02], [.35, -.022], [.65, -.017], [.87, -.007]]);
      // Raised ridge along the middle of the back, before and between the dorsal fins.
      k.line([[.115, .031], [.2, .0325], [.29, .032], [.372, .031]], 3.5);
      k.line([[.462, .0285], [.5, .0275], [.538, .0265]], 3.5);
      bambooShark(k, '#cfa95f');
    },
    features: [
      ['Plain tan with a white belly and orange-tinted fins, which only some adults have; no pattern', WIKI + 'Arabian_carpetshark'],
      ['Ridge along the middle of the back, before and between the dorsal fins', FB + 'Chiloscyllium-arabicum.html'],
      ['Dorsal fins with nearly straight rear edges, the second with a longer base than the first', FB + 'Chiloscyllium-arabicum.html'],
      ['First dorsal fin starting level with or just behind the end of the pelvic bases', FB + 'Chiloscyllium-arabicum.html'],
      ['Long, thick tail with a long, low anal fin just ahead of the tail fin; mouth well in front of the eyes', FB + 'Chiloscyllium-arabicum.html'],
      ['Short barbels in front of the nostrils, a large spiracle behind and below the eye, five short gill slits with the last two very close together, and small rounded paired fins', WIKI + 'Arabian_carpetshark'],
    ],
  },
};

const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SPECIES);
const unknown = ids.filter(id => !Object.hasOwn(SPECIES, id));
if (unknown.length) { console.error(`No drawing defined for: ${unknown.join(', ')}`); process.exit(1); }
mkdirSync(join(ROOT, 'images'), { recursive: true });
const recordFile = join(ROOT, 'scripts', 'illustrations.json');
const record = existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, 'utf8')) : {};
for (const id of ids) {
  const s = SPECIES[id], src = `images/${id}-art.svg`, outline = `images/${id}-outline.svg`;
  writeFileSync(join(ROOT, src), render(s, true));
  writeFileSync(join(ROOT, outline), render(s, false));
  record[id] = {
    src, outline, artist: 'Wonder Patch', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    source: null, title: `Outline drawing of ${s.name}`, kind: 'illustration', ...(s.prefer && { prefer: true }), basedOn: s.basedOn || [],
    features: s.features.map(([fact, url]) => `${fact} (${url})`),
  };
  console.log(`drew ${id}`);
}
writeFileSync(recordFile, JSON.stringify(record, null, 2) + '\n');
