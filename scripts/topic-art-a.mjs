import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ink = '#3b2549', sand = '#fffaf3', white = '#fff', lilac = '#ece3f3';
const sun = '#ffd569', teal = '#67bad5', forest = '#1d7048';
const width = 960, height = 720;
const dashed = 'stroke="#6f617b" stroke-width="6" stroke-dasharray="12 9"';
const path = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, r, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const ellipse = (x, y, rx, ry, fill, extra = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const text = (x, y, label, size, weight = 750, extra = '') =>
  `<text x="${x}" y="${y}" fill="${ink}" stroke="none" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" ${extra}>${label}</text>`;
const group = (transform, children) => `<g transform="${transform}">${children}</g>`;
const art = children => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${rect(0, 0, width, height, 0, sand)}
  <g stroke="${ink}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">${children}</g></svg>`;

const silhouette = d => path(d, '#f4ede8', dashed);
const mark = (d, color, thickness = 10) =>
  path(d, 'none', `stroke-width="${thickness + 7}"`) +
  path(d, 'none', `stroke="${color}" stroke-width="${thickness}"`);
const showBones = (title, body, finds, flip = false) => art(
  text(72, 97, title, 55)
  + text(74, 148, 'Color shows what we found. Dashes show a guess.', 31, 480)
  + ellipse(484, 547, 385, 23, lilac, 'stroke="none"')
  + group(flip ? 'translate(960 0) scale(-1 1)' : 'translate(0 0)',
    body + finds.map(([, d, thickness], i) => mark(d, i ? teal : sun, thickness)).join(''))
  + rect(74, 586, 812, 75, 24, white, 'stroke-width="4"')
  + finds.map(([label], i) => {
    const x = i ? 476 : 111;
    return circle(x, 623, 12, i ? teal : sun, 'stroke-width="4"')
      + text(x + 25, 634, label, 27);
  }).join(''));

function biped({ neck = 84, snout = 25, depth = 36, crest = 0, rump = 0, tail = 0,
  stride = 0, arm = 0, beak = false, lean = 0, bulky = 0, fowl = false, eye = true } = {}) {
  const y = 324 - neck, x = 230 - snout;
  const foot = 504 + stride;
  const mouth = beak
    ? `Q${x - 30} ${y + depth - 8} ${x - 24} ${y + depth - 20} Q${x - 12} ${y + 1} ${x + 10} ${y - 6}`
    : `Q${x - 29} ${y + depth - 1} ${x - 26} ${y + depth - 23} Q${x - 23} ${y + 2} ${x + 10} ${y - 5}`;
  const farLeg = silhouette(`M567 ${400 + rump} Q598 422 625 444 Q636 459 620 480
    L598 514 Q622 514 628 527 H573 Q566 521 573 507 L587 463 L533 430 Z`);
  const body = silhouette(`M${x + 10} ${y - 5}
    Q${x + 33} ${y - 17 - crest} 263 ${y + 6}
    C290 ${y + 38} 291 ${316 + lean} 357 ${324 + lean}
    Q427 ${304 - bulky} 507 ${310 - bulky}
    Q565 ${304 + rump} 611 ${328 + rump}
    ${fowl
      ? `Q702 ${374 + tail} 811 ${324 + tail} Q815 ${341 + tail} 791 ${355 + tail}
        Q803 ${356 + tail} 787 ${371 + tail} Q778 ${389 + tail} 729 ${393 + tail}`
      : `C703 ${359 + rump} 796 ${358 + tail} 883 ${302 + tail} Q842 ${385 + tail} 729 ${393 + tail}`}
    Q658 ${402 + rump} 607 ${390 + rump}
    Q592 422 550 436 L518 459 L${foot + 27} 507
    Q${foot + 49} 517 ${foot + 38} 537 H${foot - 38}
    Q${foot - 56} 530 ${foot - 39} 514 L${foot - 3} 504
    L481 460 Q470 446 490 426
    Q406 ${455 + bulky} 345 ${406 + lean}
    Q303 ${384 + lean} 273 ${y + depth + 31}
    Q260 ${y + depth + 3} 241 ${y + depth + 1}
    L${x} ${y + depth} ${mouth}Z`);
  const hand = silhouette(`M367 ${366 + lean} Q371 ${390 + arm} 352 ${406 + arm}
    L329 ${430 + arm} Q308 ${444 + arm} 301 ${432 + arm}
    Q297 ${423 + arm} 311 ${415 + arm} L331 ${395 + arm} L329 ${381 + lean}`);
  return farLeg + body + hand + (eye
    ? circle(x + 30, y + Math.round(depth * .34), 6, 'none', 'stroke="#6f617b" stroke-width="3" stroke-dasharray="3 3"')
    : '');
}

function stoutQuadruped() {
  return silhouette('M391 414Q386 440 363 478L356 518H322L331 469L355 402Z')
    + silhouette('M606 402Q659 418 664 463L687 510H642L623 475L589 434Z')
    + silhouette('M146 235Q167 215 206 219Q231 219 249 240C293 291 301 330 383 342'
      + 'Q470 301 558 323Q614 330 662 353Q765 389 864 371Q811 415 685 414L625 411'
      + 'Q603 447 589 469L597 517Q593 537 573 537H514Q497 533 512 522L540 511L534 463'
      + 'Q542 443 548 437Q467 457 409 437L391 472L390 532H336L341 476L352 419'
      + 'C279 397 247 321 221 269L174 270Q142 270 146 235Z')
    + circle(194, 240, 6, 'none', 'stroke="#6f617b" stroke-width="3" stroke-dasharray="3 3"');
}

// Fossil marks represent preserved regions, not traced bone outlines.
const fossilDrawings = {
  mbiresaurus: () => showBones('Mbiresaurus',
    biped({ neck: 80, snout: 36, depth: 33, stride: -1, lean: -6, tail: -3 }),
    [['Jaw and little teeth', 'M182 261Q207 268 238 260M187 261l2-7m12 9 2-7m13 6 1-7', 7],
      ['Spine, ribs and limbs', 'M267 275l15 24m26 29 21 13m35 2 29-6m18-3 32-3m19 0 26 0m25 4 30 3m60 26 22 8m18 5 21 4m16 2 24 1M395 343q25 26 26 58m1-61q24 24 30 58m-93-43-16 39-29 34m219-66-34 81m-3 18 27 52-32 9', 6]]),
  coloradisaurus: () => showBones('Coloradisaurus',
    biped({ neck: 98, snout: 36, depth: 43, stride: -1, lean: -3, rump: 3, bulky: 13, tail: 17, eye: false }),
    [['Skull and jaw', 'M179 241Q187 226 208 228Q223 219 242 231L249 247L233 257L185 258L177 252ZM185 247l34 4 16-6m-9-11h1', 8],
      ['Spine and bits of limbs', 'M268 254l12 22m11 19 16 21m12 14 21 10m24 4 25-5m253 37 19 4m27 6 14 2M361 363l-8 21-20 23m-7 8-11 11m212 80 3 11m-37 11h-9', 7]], true),
  ruehleia: () => showBones('Ruehleia',
    biped({ neck: 119, snout: 11, depth: 32, stride: 7, lean: 6, tail: 20, bulky: 10 }),
    [['Neck, back and tail', 'M263 232l14 25m10 17 14 25m10 15 20 19m11 8 22 8m22-7 30-7m15-3 29-3m17 0 25 1m14 4 24 6m61 24 26 9m18 5 26 4m18 4 27 0', 10],
      ['Hands, hip and limbs', 'M363 354l-15 35-36 39m6 0 13-7m196-44q17-11 38-7m-30 16-36 62-3 9m1 11 25 48', 8]], true),
  ignavusaurus: () => showBones('Ignavusaurus',
    biped({ neck: 113, snout: 28, depth: 37, stride: -10, tail: 41, lean: 12, eye: false }),
    [['Skull pieces and teeth', 'M190 235l16-2m8 4 13-11m-11 20 22-4m-50 3 15 2m-8-1 2-7m12 7 2-7', 7],
      ['Spine and limb bones', 'M268 247l12 26m11 22 12 22m18 21 25 11m31-1 30-10m16-4 30-5m18-2 24 3m19 1 35 8m60 51 24 10m14 4 25 6m15 2 23 2M357 370l-13 27-29 31m225-56-41 76m-4 12 13 50', 7]]),
  blikanasaurus: () => showBones('Blikanasaurus', stoutQuadruped(),
    [['Shin and ankle', 'M552 480l12 35-10 4', 14],
      ['Short, thick foot bones', 'M552 519l-33 10m37-7-18 8m23-8-3 8', 8]]),
  anomalipes: () => showBones('Anomalipes',
    biped({ neck: 68, snout: 20, depth: 36, crest: 10, stride: 19, rump: 6, fowl: true, arm: 9, beak: true }),
    [['Thigh and shin pieces', 'M550 375Q540 406 500 440M501 471L531 506M508 466l28 35', 8],
      ['Foot bone and toe bits', 'M533 508l-25 10m-5 3-8 3m-5 2-9 2', 7]]),
  caenagnathasia: () => showBones('Caenagnathasia',
    biped({ neck: 87, snout: 10, depth: 40, crest: 8, stride: 1, rump: 11, fowl: true, arm: 20, beak: true }),
    [['Front of the lower jaw', 'M204 261Q220 272 242 266', 12]]),
  citipes: () => showBones('Citipes',
    biped({ neck: 76, snout: 16, depth: 36, crest: 13, stride: -17, rump: 4, fowl: true, arm: 14, beak: true }),
    [['Three long foot bones', 'M513 511l-36 6m36-1-27 9m29-6-17 10', 4],
      ['Joined ankle bones', 'M510 505l7 9', 10]]),
  aratasaurus: () => showBones('Aratasaurus',
    biped({ neck: 61, snout: 32, depth: 35, stride: 4, rump: -4, lean: 7, arm: 17, tail: -12 }),
    [['Thigh and shin pieces', 'M513 430l-15 19m2 8 15 23', 12],
      ['Foot and three claws', 'M532 513l-28 9m-2 1-14 1m14-1-5 7m3-7-18-5', 4]], true),
  aristosuchus: () => showBones('Aristosuchus',
    biped({ neck: 50, snout: 48, depth: 27, stride: 11, tail: -27, lean: 1, arm: 8 }),
    [['Joined backbones', 'M512 343l43-1m-34-4v10m9-10v10m9-10v10m9-10v10', 7],
      ['Pieces of the hip', 'M513 362q15-8 36-5m-26 10-12 31-13 4', 10]]),
  cruxicheiros: () => showBones('Cruxicheiros',
    biped({ neck: 63, snout: 62, depth: 52, stride: 4, rump: -8, tail: 12, bulky: 19 }),
    [['Part of the thigh bone', 'M546 373Q526 384 513 405', 16],
      ['Probable ribs and spine bits', 'M328 344l15 8m62-16 18-4m-26 23q15 7 20 24m6-25q12 6 17 19m223 8 18 3', 8]], true),
  aviatyrannis: () => showBones('Aviatyrannis',
    biped({ neck: 60, snout: 31, depth: 32, stride: 17, arm: 17, lean: 5, tail: 25 }),
    [['Right hip bone', 'M503 365Q523 354 547 358Q567 361 583 351L569 372L552 374Q540 363 529 379L507 376Z', 10]], true),
  bagaraatan: () => showBones('Bagaraatan',
    biped({ neck: 69, snout: 55, depth: 51, stride: -2, crest: 7, arm: -7, tail: 8, bulky: 4 }),
    [['Jaw, hip and toe bit', 'M160 293Q191 299 228 291m277 69q23-10 53-5m-29 15-16 28m-22 130-10 0', 9],
      ['Neck and tail bones', 'M271 291l10 15m7 8 10 10m306 41 22 7m14 4 27 4m16 2 23 2m17-1 23-1m16-4 18-4', 8]]),
};

function fairTests() {
  const plant = x => group(`translate(${x} 0)`,
    ellipse(0, 521, 109, 19, '#e0d7e9', 'stroke="none"')
    + path('M-77 401H77L55 505Q0 526-55 505Z', '#e8a075')
    + path('M-88 384Q0 371 88 384L84 411Q0 426-84 411Z', '#f3b98c')
    + path('M0 382Q-3 320 11 261M0 352Q-19 328-50 318M3 327Q21 301 55 298', 'none', `stroke="${forest}" stroke-width="9"`)
    + path('M9 274Q-31 248 8 208Q42 237 9 274Z', '#8ed0b4')
    + path('M-13 332Q-64 341-82 295Q-43 283-13 332Z', '#8ed0b4')
    + path('M17 315Q34 274 84 279Q67 321 17 315Z', '#8ed0b4'));
  const droplet = x => group(`translate(${x} 569)`,
    path('M0-22Q-11-5-15 3Q-20 22 0 24Q20 22 15 3Q11-5 0-22Z', teal, 'stroke-width="5"'));
  return art(
    text(72, 97, 'A fair test', 55)
    + text(74, 150, 'Same plants. Only the water changes.', 32, 500)
    + rect(76, 180, 366, 474, 42, '#eef5eb', 'stroke="none"')
    + rect(518, 180, 366, 474, 42, '#eef5eb', 'stroke="none"')
    + plant(259) + plant(701)
    + droplet(259) + droplet(678) + droplet(724)
    + text(259, 626, 'Less water', 29, 750, 'text-anchor="middle"')
    + text(701, 626, 'More water', 29, 750, 'text-anchor="middle"'));
}

export const drawings = { ...fossilDrawings, 'fair-tests': fairTests };

async function render(playwrightDir, ids) {
  const require = createRequire(join(resolve(playwrightDir), 'package.json'));
  const { chromium } = require('playwright');
  const output = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'images', 'topics');
  await mkdir(output, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const id of ids.length ? ids : Object.keys(drawings)) {
      if (!Object.hasOwn(drawings, id)) throw new Error(`Unknown drawing: ${id}`);
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${drawings[id]()}`);
      await page.screenshot({ path: join(output, `${id}.png`) });
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [playwrightDir, ...ids] = process.argv.slice(2);
  if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-a.mjs <Playwright package directory> [topic IDs]');
  await render(playwrightDir, ids);
}
