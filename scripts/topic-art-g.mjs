import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const width = 960, height = 720;
const ink = '#3b2549', dash = '#776783', paper = '#fffaf3', bone = '#f3ece7';
const gold = '#ffd569', blue = '#67bad5';
const path = (d, fill = 'none', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const oval = (cx, cy, rx, ry, fill, more = '') =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const text = (x, y, value, size, weight = 750) =>
  `<text x="${x}" y="${y}" fill="${ink}" stroke="none" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}">${value}</text>`;
const guess = (d, fill = bone) => path(d, fill, `stroke="${dash}" stroke-width="5" stroke-dasharray="12 9"`);
const detail = d => path(d, 'none', `stroke="${dash}" stroke-width="3.5" stroke-dasharray="5 6"`);
const filled = (d, color) => path(d, color, 'stroke-width="4"');
const mark = (d, color, size = 12) => path(d, 'none', `stroke-width="${size + 5}"`)
  + path(d, 'none', `stroke="${color}" stroke-width="${size}"`);
const eye = (x, y) => oval(x, y, 5, 5, 'none', `stroke="${dash}" stroke-width="3" stroke-dasharray="3 3"`);
 (x, y, scale, art) => `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;

function card(title, art, labels, caption = 'Color shows fossil finds. Dashes show a possible shape.') {
  const chips = [110, 500], colors = [gold, blue];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${paper}"/>
    ${text(73, 99, title, 56)}${text(75, 150, caption, 28, 500)}
    <g stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
      ${oval(480, 552, 366, 14, '#ece3f3', 'stroke="none"')}${art}
      <rect x="73" y="589" width="814" height="72" rx="24" fill="white" stroke-width="4"/>
      ${labels.map((label, i) => oval(chips[i], 625, 11, 11, colors[i], 'stroke-width="4"')
        + text(chips[i] + 24, 635, label, 25)).join('')}
    </g></svg>`;
}

const at = ([x, y], dx = 0, dy = 0) => `${x + dx} ${y + dy}`;
const shift = ([x, y], dx, dy) => [x + dx, y + dy];
const line = (...points) => `M${points.map(p => at(p)).join('L')}`;

function limb([a, b, c, f], w, far = false) {
  const n = Math.max(6, Math.round(w * .35));
  return guess(`M${at(a, -w, 0)}Q${at(b, -w, -16)} ${at(b, -n, 0)}`
    + `Q${at(c, -n - 4, -8)} ${at(c, -n, 0)}L${at(f, -n, -4)}`
    + `Q${at(f, -31, 1)} ${at(f, -31, 9)}Q${at(f, -9, 15)} ${at(f, 16, 10)}`
    + `L${at(c, n, 0)}Q${at(c, n + 2, -7)} ${at(b, n, -4)}`
    + `Q${at(a, w + 5, 33)} ${at(a, w, 1)}Q${at(a, 2, -19)} ${at(a, -w, 0)}Z`,
  far ? '#e9dfe9' : bone);
}

const bipedFar = p => p.map((joint, i) => shift(joint, [8, 17, 28, 42][i], -6));
const quadFar = p => p.map((joint, i) => shift(joint, 13 + i * 8, -9));

const profiles = {
  sauropod: {
    trunk: 'M132 239q21-24 44-18q33 11 44 53q23 54 72 79q94-40 186-33q94-1 156 51q94 24 232-18q-81 67-220 70q-34-6-69-15q-89 63-225 36q-79-16-133-90q-42-55-54-89q-30 11-51-4q-10-9 8-22Z',
    hind: [[564, 395], [550, 450], [571, 493], [562, 523]], h: 36,
    fore: [[332, 405], [343, 452], [331, 494], [332, 523]], f: 27,
    face: [164, 235, 'M123 254q19 1 39-5'],
  },
  iguanodont: {
    trunk: 'M139 340q9-37 68-47q40-5 64 26q78 35 155 9q127-39 214 16q83 44 235 39q-92 35-233 8q-100 62-249 41q-94-9-139-65q-27 8-65 6l-41-14q-23-9-9-29Z',
    hind: [[529, 388], [485, 444], [543, 487], [521, 526]], h: 36,
    fore: [[331, 382], [349, 445], [323, 492], [309, 526]], f: 18,
    face: [223, 321, 'M137 355q33 13 79 5'],
  },
  duckbill: {
    trunk: 'M135 327q22-23 57-28q47-20 77 2q36 40 79 41q115-49 227-30q55 6 116 34q81 30 178 11q-78 48-186 41q-119 63-264 52q-99-4-158-80q-40 4-96 2q-51-3-30-45Z',
    hind: [[540, 384], [492, 447], [553, 488], [536, 526]], h: 36,
    fore: [[342, 391], [361, 444], [332, 492], [326, 525]], f: 18,
    face: [230, 310, 'M131 350q37 14 94-1'],
  },
  abelisaur: {
    trunk: 'M133 302q-4-30 30-37l70-12q43-3 68 29q31 42 83 44q111-40 212 14q132 45 275 23q-104 54-251 44q-101 56-215 23q-80-14-137-74q-63 12-111-6q-29-11-24-48Z',
    hind: [[536, 382], [477, 439], [544, 485], [520, 525]], h: 34,
    arm: [[355, 385], [370, 404], [359, 418]], a: 9,
    face: [252, 280, 'M138 324q41 13 98-2'],
  },
  megalosaur: {
    trunk: 'M122 304q5-26 46-34l88-22q44-5 69 36q31 36 71 33q96-36 192 5q123 44 285 9q-90 53-247 59q-118 71-234 22q-57-22-104-70q-75 13-135-1q-41-9-31-37Z',
    hind: [[534, 370], [469, 433], [541, 484], [519, 525]], h: 32,
    arm: [[357, 369], [392, 418], [349, 441]], a: 13,
    face: [271, 272, 'M124 322q53 8 118-4'],
  },
  tyrannosaur: {
    trunk: 'M117 282q9-35 89-46l60-6q36 1 58 47q25 38 88 26q104-31 208 34q94 30 251-13q-115 63-236 70q-116 72-242 21q-53-20-109-67q-83 12-137-5q-49-11-30-61Z',
    hind: [[542, 372], [474, 435], [550, 485], [520, 525]], h: 37,
    arm: [[364, 369], [383, 397], [357, 409]], a: 9,
    face: [278, 255, 'M120 311q56 13 132-1'],
  },
  oviraptor: {
    trunk: 'M224 257q18-25 37-36q17-35 45-11q33 24 34 64q20 48 60 59q103-41 191-2q92 35 191 7q-34 39-89 53q-56 7-89-3q-109 59-218 21q-75-23-91-107q-56 8-82-18Z',
    hind: [[542, 375], [482, 430], [540, 482], [515, 526]], h: 29,
    arm: [[393, 365], [428, 421], [381, 454]], a: 17,
    detail: 'M398 394q10 26 29 34m-45-19q10 28 25 35M618 358q63 17 123 4',
    face: [287, 248, 'M219 275q17 1 45-6'],
  },
  caudipterid: {
    trunk: 'M213 261q23-31 60-37q45-5 56 48q13 50 68 63q108-52 210 7q44 20 82 15q45-22 105-24q-25 22-52 35q31-9 62-6q-28 25-66 34q15 3 34 0q-59 42-107 13l-52-11q-99 48-213 23q-67-13-121-105q-39 5-69-21q-12-9 3-34Z',
    hind: [[547, 376], [497, 431], [556, 482], [529, 526]], h: 30,
    arm: [[397, 366], [438, 422], [374, 447]], a: 17,
    detail: 'M399 393q13 31 25 36m-43-24q7 27 29 37M635 377q28 13 63 3',
    face: [277, 247, 'M209 278q21 2 40-7'],
  },
  ankylosaur: {
    trunk: 'M116 402q9-34 48-51q51-29 102 16q76-70 220-68q135-7 204 79q41 27 102 42q15-19 49-16q24 5 26 26q-1 21-37 23q-27 0-40-12q-64 3-124-22q-114 61-268 34q-89-5-133-25q-66 17-120 4q-33-5-29-30Z',
    hind: [[589, 414], [556, 460], [579, 495], [568, 525]], h: 32,
    fore: [[327, 410], [336, 459], [316, 491], [308, 525]], f: 25,
    armor: 'M276 378q22-34 48-44l10 23m9-27q22-17 43-17l13 20m16-23q24-11 49-8l16 18m28-17q28-1 47 7l6 17m24-11q25 5 47 20l1 19m15-12q25 11 38 32',
    face: [230, 372, 'M122 412q30 10 64 2'],
  },
};

function shape(p) {
  const { hind, fore, arm, face } = p;
  const armPath = arm && `M${at(arm[0], -p.a, -6)}Q${at(arm[1], 14, -7)} ${at(arm[1], 8, 8)}`
    + `L${at(arm[2], 12, 7)}q-10 12-31 8l10-7-15 1 11-10L${at(arm[1], -11, -4)}L${at(arm[0], -p.a - 2, 14)}`;
  return limb(fore ? quadFar(hind) : bipedFar(hind), p.h - 3, true)
    + (fore ? limb(quadFar(fore), p.f - 2, true) : '') + guess(p.trunk)
    + limb(hind, p.h) + (fore ? limb(fore, p.f) : guess(armPath))
    + detail((p.armor ?? '') + (p.detail ?? '') + face[2]) + eye(face[0], face[1]);
}

const atJoints = (joints, end = joints.length) => line(...joints.slice(0, end));
const tailMarks = (x, y, count, size, rise, color) => Array.from({ length: count }, (_, i) => {
  const s = Math.max(.55, 1 - i * .035);
  return mark(`M${x + i * size} ${y + i * rise}l${size * .56} ${rise * .5}`, color, 10 * s);
}).join('');
const ribs = (x, y, count, color) => Array.from({ length: count },
  (_, i) => mark(`M${x + i * 24} ${y - i * 3}q${30 + i * 3} 20 ${22 + i * 3} ${44 + i * 3}`, color, 7)).join('');
const hip = (x, y, color) => filled(`M${x - 37} ${y - 23}q33-14 83-8l-13 17-34 9-16 39-10-4 5-39-16 1Z`, color);
const jaw = (x, y, color) => filled(`M${x} ${y}q34 8 83 1l11 8-12 13q-54 9-81-5l-9-10Z`, color);
const upper = (x, y, color) => filled(`M${x} ${y}q24-17 41-33q8 14 11 25l39 10-6 9q-47 7-85 3Z`, color);
const skull = (d, holes, color) => filled(d, color) + holes.map(([x, y, rx, ry]) => oval(x, y, rx, ry, bone, 'stroke-width="3"')).join('');

function context(title, family, labels, evidence, adjustments = {}) {
  const p = { ...profiles[family], ...adjustments };
  return card(title, shape(p) + evidence(p), labels);
}

const isolated = {
  baalsaurus: ['Baalsaurus', 'One lower jawbone was found.', 'Lower jawbone',
    'M245 376q70-47 155-36q153 10 270-71l44 35q-60 76-153 107q-145 63-298 27l-26-25Z',
    'M282 401q89 23 215-8m-207-32q17 18 30-5m18-3q14 18 30-1m18 0q13 16 27 0m19 1q13 14 26-1m19 0 23-4'],
  angulomastacator: ['Angulomastacator', 'Look for the bend in this upper jawbone.', 'Upper jawbone',
    'M259 463l28-47q46-59 119-74q104-34 239-29l42 26-24 55q-134-15-267 30q-57 22-83 69l-56-4Z',
    'M291 468q44-67 175-91q89-19 188-17m-323 61 8 18m38-44 9 17m34-33 10 17m36-31 7 17m40-25 5 17m39-22 4 15m45-18 3 15'],
  indosaurus: ['Indosaurus', 'Part of the skull roof was found.', 'Skull roof',
    'M321 329l50-25 49 7 46-29 70 10 49 37 47-2 33 35-31 35-62 16-16 55-70 9-32-48-85-15-38-42Z',
    'M366 358q87 9 143-26m-110 73q52-34 112-31m25 3 62-16'],
  invictibellatrix: ['Invictibellatrix', 'One braincase was found. It protected the brain.', 'Braincase',
    'M300 357l44-27 24-44 59 22q53-17 105 1l48-21 35 40 57 35-43 43-49 7-23 49-59 14-69-17-23-47-61-8Z',
    'M344 366q65 23 104-3q30-13 62 0q52 24 117-1m-180 49q35-40 77 2'],
  dinevenator: ['Dinevenator', 'One thick bone from the skull roof was found.', 'Skull roof bone',
    'M339 430l-5-69 37-24 18-53 63-11 51 24 34-4 37 55 48 43-9 54-50 23-95-11-70 14Z',
    'M372 401q109-6 170-64m-124 100q45-17 71-12m-61-104q35 17 58 10'],
  hesperonychus: ['Hesperonychus', 'Hip bones had grown together.', 'Fused hip bones',
    'M284 340q84-57 156-38q85-27 222-11l38 20q-57 35-161 38q-81 47-88 133l-46 4q-20-58 1-124q-70 21-122-22Z',
    'M442 338q-17 9-14 25q4 13 19 9q19-8 21-26q-1-14-26-8Zm-11 68q-8 36-1 57'],
  sarcolestes: ['Sarcolestes', 'A piece of the lower jaw was found.', 'Lower jaw and tooth',
    'M238 408q81-45 165-44l10-14 13 12 7-7 5-15-2-8 8-3 1-9 8-3 11-14 12 16 7 4-3 8 7 7-10 19 13-2 8-14 12 11q72-7 166-32l39 30-20 62q-85 12-134 38q-120 25-296 8l-28-22Z',
    'M276 426q89-21 165-9t227-52m-235-10 41 1m-166 55q18-24 48-7'],
  nuthetes: ['Nuthetes', 'Part of a jaw and some teeth were found.', 'Lower jaw and teeth',
    'M257 417l24-33 24-1q0-22 19-40q-3 24 9 36l14-3 3-18 12-3 11 17 14-3q-1-31 22-56q-2 30 12 52l12-2q1-20 17-36q-2 21 9 33l10-1 6-17 15 2 5 12 10-2q3-24 23-41q-5 23 9 37l10-1 2-15 14-4 8 15 10-2q0-22 20-45q-2 26 10 39l8-3 5-19 12 1 6 14 21 13-8 63-45 28-106-8-70 18-98-11-64 6Z',
    'M284 406q169 12 347-40m-270 68q97 4 177-12'],
  erythrovenator: ['Erythrovenator', 'Only the top of a thigh bone was found.', 'Top of the thigh bone',
    'M349 350q-14-29 10-53q33-26 77-8l42 18q32 4 55-18l41 12q8 36-23 65q-50 40-55 110l-29-5-26 14-53-19q22-48 5-82Z',
    'M378 328q46 3 73 32q27 14 64-4m-75 23q13 31-1 66'],
  velocipes: ['Velocipes', 'This may be part of a lower leg bone.', 'Possible fibula',
    'M278 403q-22-24 5-54q25-30 59-21q86 36 217 17l92-20 38 15-12 27 3 32q-97-9-196 9q-103 23-169 9Z',
    'M305 357q41 34 162 20q82-12 169-25m-302 51q30 3 71-4'],
};

function one([title, caption, label, outline, texture]) {
  return card(title, filled(outline, gold) + path(texture, 'none', 'stroke="#977042" stroke-width="5"'), [label], caption);
}

const drawings = {
  ...Object.fromEntries(Object.entries(isolated).map(([id, data]) => [id, () => one(data)])),
  barrosasaurus: () => context('Barrosasaurus', 'sauropod', ['Three back bones'], () =>
    [[373, 346], [442, 338], [513, 346]].map(([x, y]) => filled(
      `M${x} ${y}l9-5 5-12 8 1 2 11 14 5-2 11q-17 6-37 2Z`, gold)).join('')),
  choyrodon: () => context('Choyrodon', 'iguanodont', ['Skull bones', 'Neck ribs'], () =>
    skull('M150 338q17-31 68-35q28 1 42 28l-8 25q-40 21-91 4Z', [[222, 322, 11, 11], [180, 335, 13, 8]], gold)
    + mark('M266 345q17 12 37 19m-26-24q15 10 40 15', blue, 6)),
  dahalokely: () => context('Dahalokely', 'abelisaur', ['Neck and back bones', 'Rib pieces'], () =>
    tailMarks(389, 354, 6, 26, -2, gold) + mark('M312 320l10 9', gold) + ribs(404, 363, 3, blue)),
  erectopus: () => context('Erectopus', 'megalosaur', ['Upper jaw', 'Hand, leg and foot casts'], p =>
    upper(151, 305, gold) + mark(atJoints(p.hind) + line(shift(p.hind[3], -19, 6), p.hind[3])
      + line(p.arm[2], shift(p.arm[2], -13, 6)), blue)),
  eocarcharia: () => card('Eocarcharia',
    guess('M169 369q20-43 98-59l142-27q84-46 162-44q82-7 145 36q42 35 43 88l-38 30q-12 60-60 93q-71 45-142 16q-94-36-182-38l-108-8q-67-2-69-35q-5-28 9-52Z')
    + detail('M171 407q68 24 188 8q77-8 149 15M518 357q31-48 92-40m2 3q4 66-62 77q-39-2-32-40')
    + filled('M524 318q29-28 68-32l30-10 33 10 13 19-15 21-31 2-30 21-9 34-24 10-12-17 8-39-30 6Z', gold),
    ['Heavy brow bone'], 'Color shows the brow bone. Dashes show a possible head.'),
  navajoceratops: () => card('Navajoceratops',
    guess('M223 259q104-62 191-13l68 64q35-28 68-64q89-54 187 11q-10 106-60 156q-71 70-197 96q-126-26-197-96q-50-50-60-154Z')
    + filled('M236 264l32-24 32 4 37-13 27 16 44 4q48 22 74 63q29-40 73-64l42-4 29-17 35 13 36 1 29 20-25 39q-66-34-111-4l-74 73-34 93-41-2-24-88-78-79q-50-25-110 8Z', gold)
    + detail('M278 347q52-43 96 2q35 37 41 85q-103-4-137-87Zm404 0q-52-43-96 2q-35 37-41 85q103-4 137-87Z'),
    ['Notched back edge'], 'Color shows the fossil. Dashes show the rest of the frill.'),
  nodocephalosaurus: () => context('Nodocephalosaurus', 'ankylosaur', ['Knobby parts of the skull'], () =>
    skull('M154 392q0-17 18-22l8-14 15 5 12-12 12 12 14-5 16 15 11 20-11 22-26-7-13 13-28-4Z',
      [[230, 373, 9, 8]], gold)),
  oohkotokia: () => context('Oohkotokia', 'ankylosaur', ['Skull pieces', 'Neck armor'], () =>
    skull('M149 389q19-23 46-29l37 4 19-7 4 26-8 23q-55 13-98-3Z', [[226, 377, 10, 8]], gold)
    + filled('M274 369l17-16 18 5 8 15-11 10-26-1Zm45-28 18-14 16 3 6 15-13 12-21-2Z', blue)),
  platypelta: () => context('Platypelta', 'ankylosaur', ['Skull pieces', 'Hip armor'], () =>
    skull('M146 392q19-34 55-38q32 1 53 24l-14 26-26-4-28 18-32-9Z', [[226, 375, 10, 8]], gold)
    + filled('M518 327l29-16 24 5 11 15-21 13-34-2Zm61 22 21-17 29 11 6 13-31 7Z', blue)),
  tsagantegia: () => context('Tsagantegia', 'ankylosaur', ['Skull, without the lower jaw'], () =>
    skull('M109 404q19-17 48-29l59-20q29-5 43 18l3 15-23 14-18-8-102 25-12-4Z',
      [[231, 371, 11, 7], [131, 401, 8, 5]], gold), {
    trunk: profiles.ankylosaur.trunk.replace('M116 402q9-34 48-51q51-29 102 16',
      'M97 404q28-39 78-47q55-24 91 10'),
  }),
  tongtianlong: () => context('Tongtianlong', 'oviraptor', ['Skull and beak', 'Spine and limb bones'], p =>
    skull('M227 265q15-16 42-35l29-2 23 18 3 31-26 13-23-6-23 12-25-7-12-9Z',
      [[285, 252, 14, 12]], gold)
    + mark(atJoints(p.hind, 3) + atJoints(p.arm) + 'M318 294q17 48 81 54q77-22 144-5', blue, 9)),
  xingtianosaurus: () => context('Xingtianosaurus', 'caudipterid', ['Arms and hands', 'Leg, hip and tail bones'], p =>
    mark(atJoints(p.arm) + 'm0 0-13 5m15-4-9 9', gold, 9) + hip(...p.hind[0], blue)
    + mark(atJoints(p.hind), blue, 10) + tailMarks(594, 358, 8, 18, 0, blue)),
  zhuchengtyrannus: () => context('Zhuchengtyrannus', 'tyrannosaur', ['Upper jaw', 'Lower jaw'], () =>
    upper(130, 289, gold) + jaw(135, 314, blue)),
  ajnabia: () => context('Ajnabia', 'duckbill', ['Upper jaw pieces', 'Lower jaw piece'], () =>
    upper(160, 333, gold) + jaw(157, 352, blue)),
};

async function render(playwrightDir, ids) {
  const require = createRequire(join(resolve(playwrightDir), 'package.json'));
  const { chromium } = require('playwright');
  const output = fileURLToPath(new URL('../images/topics/', import.meta.url));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const id of ids.length ? ids : Object.keys(drawings)) {
      if (!Object.hasOwn(drawings, id)) throw new Error(`Unknown drawing: ${id}`);
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${drawings[id]()}`);
      if (await page.locator('text').evaluateAll(nodes => nodes.some(node => {
        const { x, width: textWidth } = node.getBBox();
        return x + textWidth > (x < 130 ? 887 : x < 500 ? 476 : 866);
      }))) throw new Error(`Text exceeds its card area: ${id}`);
      await page.screenshot({ path: join(output, `${id}.png`) });
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [playwrightDir, ...ids] = process.argv.slice(2);
  if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-g.mjs <Playwright package directory> [topic IDs]');
  await render(playwrightDir, ids);
}
