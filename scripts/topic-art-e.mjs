import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const width = 960, height = 720;
const ink = '#3b2549', dash = '#776783', paper = '#fffaf3', bone = '#f3ece7';
const colors = ['#ffd569', '#67bad5'];
const path = (d, fill = 'none', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const ellipse = (x, y, rx, ry, fill, more = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const text = (x, y, value, size, weight = 750) =>
  `<text x="${x}" y="${y}" fill="${ink}" stroke="none" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}">${value}</text>`;
const guess = (d, far = false) =>
  path(d, far ? '#e9dfe9' : bone, `stroke="${dash}" stroke-width="5" stroke-dasharray="12 9"`);
const detail = d => path(d, 'none', `stroke="${dash}" stroke-width="3" stroke-dasharray="5 7"`);
const known = (d, i, solid = false) => solid
  ? path(d, colors[i], 'stroke-width="5"')
  : path(d, 'none', 'stroke-width="17"') + path(d, 'none', `stroke="${colors[i]}" stroke-width="10"`);
const pt = ([x, y], dx = 0, dy = 0) => `${x + dx} ${y + dy}`;
const shift = ([x, y], dx, dy) => [x + dx, y + dy];
const ratio = ([x, y], [u, v], t) => [Math.round(x + (u - x) * t), Math.round(y + (v - y) * t)];

function card(title, drawing, finds, caption = 'Color shows fossil finds. Dashes show a possible shape.') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${paper}"/>
    ${text(73, 99, title, 56)}${text(75, 150, caption, 30, 500)}
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      ${ellipse(480, 552, 366, 14, '#ece3f3', 'stroke="none"')}
      ${drawing}${finds.map(([, d, solid], i) => d ? known(d, i, solid) : '').join('')}
      <rect x="73" y="589" width="814" height="72" rx="24" fill="white" stroke-width="4"/>
      ${finds.map(([label], i) => {
        const x = 110 + i * 398;
        return ellipse(x, 625, 11, 11, colors[i], 'stroke-width="4"') + text(x + 24, 635, label, 26);
      }).join('')}
    </g></svg>`;
}

function hind(hip, knee, ankle, foot, w, far = false) {
  const s = Math.round(w * .42);
  return guess(`M${pt(hip, -w, -18)}Q${pt(knee, -w, -25)} ${pt(knee, -w, 0)}
    Q${pt(ankle, -s - 10, -9)} ${pt(ankle, -s, 3)}L${pt(foot, -s, -6)}
    Q${pt(foot, -33, -3)} ${pt(foot, -38, 7)}Q${pt(foot, -31, 13)} ${pt(foot, 6, 10)}
    Q${pt(foot, 15, 6)} ${pt(foot, s, -8)}L${pt(ankle, s, 0)}
    Q${pt(ankle, s + 5, -8)} ${pt(knee, w - 10, -5)}
    Q${pt(hip, w + 9, 37)} ${pt(hip, w, -9)}Q${pt(hip, 1, -28)} ${pt(hip, -w, -18)}Z`, far);
}

function column(joint, elbow, foot, w, far = false) {
  return guess(`M${pt(joint, -w, -9)}Q${pt(elbow, -w, -8)} ${pt(elbow, -w + 5, 6)}
    L${pt(foot, -w + 4, -10)}Q${pt(foot, -w - 18, 10)} ${pt(foot, -w - 8, 11)}
    L${pt(foot, w - 3, 11)}Q${pt(foot, w + 3, 5)} ${pt(foot, w - 5, -7)}
    L${pt(elbow, w - 5, 2)}Q${pt(joint, w + 4, 19)} ${pt(joint, w, -10)}
    Q${pt(joint, 0, -25)} ${pt(joint, -w, -9)}Z`, far);
}

const builds = {
  titanosaur: { head: [142, 222], neck: 56, shoulder: [418, 356], hip: [641, 383], tail: [897, 418], back: 301, belly: 456, bulk: 31 },
  sauropodiform: { head: [195, 233], neck: 54, shoulder: [385, 373], hip: [587, 372], tail: [889, 399], back: 312, belly: 435, bulk: 24 },
  iguanodont: { head: [182, 275], neck: 69, shoulder: [372, 390], hip: [563, 364], tail: [875, 405], back: 312, belly: 447, bulk: 29 },
  hadrosaur: { head: [149, 279], neck: 93, shoulder: [374, 391], hip: [560, 359], tail: [889, 388], back: 300, belly: 445, bulk: 30 },
  largeTheropod: { head: [129, 269], neck: 118, shoulder: [372, 378], hip: [534, 370], tail: [892, 343], back: 331, belly: 422, bulk: 28 },
  slenderTheropod: { head: [174, 259], neck: 73, shoulder: [382, 376], hip: [537, 366], tail: [879, 345], back: 337, belly: 412, bulk: 20 },
  earlySauropodomorph: { head: [220, 222], neck: 55, shoulder: [390, 371], hip: [549, 369], tail: [884, 388], back: 332, belly: 424, bulk: 23 },
};

function animal(type, changes = {}) {
  const { head, neck, shoulder, hip, tail, back, belly, bulk, narrow = 0, stance = 0 } = { ...builds[type], ...changes };
  const quad = ['titanosaur', 'sauropodiform', 'iguanodont', 'hadrosaur'].includes(type);
  const duck = ['iguanodont', 'hadrosaur'].includes(type);
  const bigHead = type === 'largeTheropod';
  const [x, y] = head, [sx, sy] = shoulder, [hx, hy] = hip, [tx, ty] = tail;
  const throat = [x + neck - 5, y + (bigHead ? 44 : duck ? 35 : 24)];
  const columnar = quad && !duck;
  const knee = [hx - (columnar ? 16 : 47) + stance, 449];
  const ankle = [hx + (columnar ? 0 : 1) + stance, 493];
  const foot = [hx - 19 + stance, 531];
  const elbow = quad ? [sx + (duck ? 23 : -5), 458] : [sx + 13, sy + 36];
  const hand = quad ? [sx - (duck ? 34 : 12), 531] : [sx - 25, sy + 56];
  const nose = duck ? `Q${x+12} ${y+35} ${x-5} ${y+31}q-12-7-9-18q4-10 14-13`
    : bigHead ? `Q${x+41} ${y+51} ${x+4} ${y+42}Q${x-15} ${y+38} ${x-9} ${y+20}L${x} ${y}`
      : `Q${x+28} ${y+31} ${x+3} ${y+22}Q${x-12} ${y+17} ${x} ${y}`;
  const crown = `Q${x+neck*.55} ${y-(bigHead ? 17 : 12)} ${x+neck} ${y+3}`;
  const top = `C${x+neck+35} ${y+26} ${sx-74} ${sy-52-narrow} ${sx-15} ${sy-42}
    C${sx+38} ${back-14} ${hx-52} ${back-19} ${hx+27} ${back+12}
    Q${hx+108} ${hy+6} ${tx} ${ty}`;
  const lowerNeck = columnar
    ? `C${sx-72} ${belly-33} ${sx-81} ${sy-1} ${sx-96} ${sy-8}Q${x+neck+43} ${y+47} ${pt(throat)}`
    : `C${sx-55} ${belly-29} ${x+neck+65} ${y+89-narrow} ${pt(throat)}`;
  const bottom = `Q${tx-94} ${ty+45} ${hx+43} ${hy+39}Q${hx-48} ${belly+22} ${sx-14} ${belly-7}${lowerNeck}`;
  const torso = guess(`M${x} ${y}${crown}${top}${bottom}${nose}Z`);
  const nearBack = columnar ? column(hip, knee, foot, bulk) : hind(hip, knee, ankle, foot, bulk);
  const farBack = columnar ? column(shift(hip, 24, -3), shift(knee, 37, -5), shift(foot, 45, -9), bulk - 4, true)
    : hind(shift(hip, 10, -4), shift(knee, 31, -6), shift(ankle, 38, -10), shift(foot, 52, -9), bulk - 3, true);
  const armWidth = duck ? 16 : 20;
  const nearArm = quad ? column(shoulder, elbow, hand, armWidth)
    : guess(`M${pt(shoulder, -8, -12)}Q${pt(elbow, 16, -12)} ${pt(elbow, 9, 5)}
      L${pt(hand, 3, 5)}q-10 7-16 3l6-6-8 1 7-7L${pt(elbow, -7, -3)}L${pt(shoulder, -11, 8)}`);
  const farArm = quad ? column(shift(shoulder, 26, -4), shift(elbow, 39, -6), shift(hand, 48, -9), armWidth - 3, true) : '';
  const face = ellipse(x + Math.round(neck * .72), y + (bigHead ? 12 : 9), 5, 5, 'none', `stroke="${dash}" stroke-width="3" stroke-dasharray="3 3"`)
    + detail(`M${x+2} ${y+(bigHead ? 29 : 18)}q${neck*.37} 5 ${neck*.59} 0`);
  const marks = {
    upperArm: `M${pt(shoulder)}L${pt(elbow)}`,
    forearm: `M${pt(elbow)}L${pt(hand, 0, -7)}`,
    thigh: `M${pt(hip)}L${pt(knee)}`,
    lowerThigh: `M${pt(ratio(hip, knee, .70))}L${pt(knee)}`,
    shin: columnar ? `M${pt(knee)}L${pt(foot, 0, -15)}` : `M${pt(knee)}L${pt(ankle)}`,
    shortShin: columnar ? `M${pt(ratio(knee, shift(foot, 0, -15), .55))}L${pt(foot, 0, -15)}`
      : `M${pt(ratio(knee, ankle, .55))}L${pt(ankle)}`,
    foot: quad ? `M${pt(foot, 2, -16)}l-3 16-15 2` : `M${pt(ankle)}L${pt(foot)}l-24 3`,
    toe: `M${pt(foot, -4, 1)}l-15 1`,
    ankle: quad ? `M${pt(foot, -2, -13)}l8 2` : `M${pt(ankle, -3, 1)}l8 3`,
    ilium: `M${hx-37} ${hy-19}q37-14 71-8m-34 1q-14 0-21 18`,
    lowerHip: `M${hx-7} ${hy-23}l-8 34m13-34q10 27 31 34`,
    hip: `M${hx-37} ${hy-19}q37-14 71-8m-34 1l-15 40m17-40q10 27 31 34`,
    shoulderTip: `M${sx+16} ${sy-22}l24 -13`,
    neck: `M${pt(ratio(throat, shoulder, .27), 10, -10)}q38 41 76 57`,
    lowerNeck: `M${sx-43} ${sy-39}l17 10`,
    twoSacral: `M${hx-16} ${hy-26}l8 1m20 1 8 1`,
    threeDorsal: `M${hx-111} ${hy-22}h8m17-4h8m17-4h8`,
    twoDorsal: `M${sx+61} ${back+25}l10-3M${hx-65} ${back+26}l10 1`,
    shortBack: `M${hx-62} ${hy-42}q12-3 24-3`,
    sacrum: `M${hx-30} ${hy-42}q28-1 49 5`,
    tail: `M${hx+45} ${hy+5}q66 12 123 11`,
    tailRoot: `M${hx+36} ${hy+2}q31 7 49 8`,
    tailBone: `M${hx+50} ${hy-3}l15 4`,
    ribs: `M${sx+90} ${back+27}q-22 37-7 74m34-76q-20 42-5 74m32-77q-11 41 0 65`,
    ribPieces: `M${sx+90} ${back+43}q-8 18-8 26m32-33q-7 17-7 28m32-32q-6 15-6 30`,
    upperJaw: `M${x+16} ${y+19}q${neck*.28} 4 ${neck*.55} -2`,
  };
  return { drawing: farArm + farBack + torso + nearBack + nearArm + face, marks };
}

function profile(title, type, changes, finds, inset = '') {
  const { drawing, marks } = animal(type, changes);
  return card(title, drawing + inset, finds.map(([label, parts, solid]) => [label, parts.map(p => {
    if (!marks[p]) throw new Error(`Unknown landmark: ${p}`);
    return marks[p];
  }).join(' '), solid]));
}

const specimen = (title, caption, label, outline, details) =>
  card(title, known(outline, 0, true) + path(details, 'none', 'stroke-width="5" stroke="#9c6e4e"'), [[label, '']], caption);

const ankleInset = ellipse(770, 246, 60, 55, '#fff', 'stroke-width="4"')
  + known('M734 225q20-9 40-6l32-3 4 22-28 6-5 29-21 1 1-28-22 1Z', 1, true)
  + text(693, 330, 'T-shaped part', 22);

const drawings = {
  archaeodontosaurus: () => card('Archaeodontosaurus',
    known('M191 393q-11-82 22-101 29-20 120-14 204 18 406 94l13 32-17 43-101-9q-193 22-336 29-97 13-107-74Z', 0, true)
    + known('M249 371q-23-25-17-55l8 1 1-13 11 4 5-14 11 7 5-12 10 12 7-4 8 11q0 32-24 62Z'
      + 'M350 383q-24-26-18-53l13 1 3-14 10 4 8-11 10 9 9-4 10 15q2 32-25 57Z'
      + 'M461 403q-22-27-14-52l10 2 5-11 11 5 8-9 8 10 9-2 8 19q-4 28-25 44Z'
      + 'M563 422q-18-22-14-42l13 1 6-10 10 6 8-5 11 13q0 23-19 38Z', 1, true)
    + path('M216 407q58 46 166 24l212-14q92-1 126-14m-460-43 17-49m87 57 14-40m96 64 16-35m78 54 12-24',
      'none', 'stroke-width="3" stroke="#9c6e4e"'),
    [['Lower jaw bone', ''], ['Teeth inside the jaw', '']], 'One piece of jaw with teeth is all we have.'),
  baotianmansaurus: () => profile('Baotianmansaurus', 'titanosaur', { head: [151, 255] }, [
    ['Spine and ribs', ['twoDorsal', 'sacrum', 'tailBone', 'ribs']], ['Shoulder blade tip', ['shoulderTip']],
  ]),
  barilium: () => profile('Barilium', 'iguanodont', { head: [170, 269], bulk: 33 }, [
    ['Back bone', ['shortBack']], ['Part of the hip', ['ilium']],
  ]),
  claosaurus: () => profile('Claosaurus', 'hadrosaur', { head: [180, 281], neck: 68, bulk: 23 }, [
    ['Jaw, backbone, and hip', ['upperJaw', 'neck', 'tail', 'ilium']], ['Arm and leg bones', ['upperArm', 'forearm', 'thigh', 'shin', 'foot']],
  ]),
  craspedodon: () => specimen('Craspedodon', 'Only three teeth have been found.', 'One worn fossil tooth',
    'M394 269q26-25 63-32l68-7q31 14 44 51l-2 34q-14 24-44 41-16 29-14 72l7 47-13 36-26-13-20 9-11-23 8-46q5-55-11-75-26-12-50-39l-11-33Z',
    'M403 271q40 10 66-26m-51 91q16-51 43-71m0 85q13-60 40-100m-15 99q33-41 44-96m-33 119q-25 67-10 113m-39-132q40 14 76-4'),
  datanglong: () => profile('Datanglong', 'largeTheropod', { head: [113, 265], neck: 133 }, [
    ['Spine above the hips', ['shortBack', 'sacrum', 'tailBone']], ['Hip bones', ['hip']],
  ]),
  guemesia: () => specimen('Guemesia', 'A braincase is the part that held its brain.', 'Part of the skull',
    'M300 372q22-17 30-64 26-44 97-45l46-10 65 11 88-6 36 14 15 29-17 24-30 11-15 31 10 39-46 5-39 25-50 17-53-8-19-40-46-6-41 9Z',
    'M330 370q31-27 87-24l32 17m9-80q67-19 133 0m-33 38 21-3m-31-22 12-1m47 6 14-2m-130 87q31-37 59-23l32 31'),
  huinculsaurus: () => profile('Huinculsaurus', 'slenderTheropod', { head: [253, 213], neck: 44, bulk: 17, narrow: 12 }, [
    ['Three back bones', ['threeDorsal']], ['Two spine bones at the hip', ['twoSacral']],
  ]),
  ornithodesmus: () => specimen('Ornithodesmus', 'Only a set of joined spine bones was found.', 'Six joined bones',
    'M195 367q21-21 61-23l17-56q25-15 48-4l53 16 74 9 72-1 65 9 44-4 79 18q29 21 26 51l-21 40-41 7-40-5-58 12-62-3-66 13-69-2-64 7-53-12-52-7q-23-9-23-65Z',
    'M236 378q22-18 45 1-16 20-43 17Zm65 2q32-22 52-4-11 18-40 22Zm58-31q-8 50 9 81m61-83q-6 46 10 83m61-81q-3 43 11 77m61-76q-8 41 9 73m57-69q-3 35 8 63'),
  plateosauravus: () => profile('Plateosauravus', 'earlySauropodomorph', { head: [210, 214], bulk: 28, belly: 435 }, [
    ['Upper arm bone', ['upperArm']], ['Thigh and shin bones', ['thigh', 'shin']],
  ]),
  camelotia: () => profile('Camelotia', 'sauropodiform', { head: [164, 236], hip: [603, 389], bulk: 29, belly: 461 }, [
    ['Backbone and ribs', ['shortBack', 'tailRoot', 'ribPieces']], ['Hip, leg, and toe bones', ['lowerHip', 'thigh', 'shortShin', 'toe']],
  ]),
  jaklapallisaurus: () => profile('Jaklapallisaurus', 'earlySauropodomorph', { head: [222, 230], neck: 48, bulk: 24, stance: 9 }, [
    ['Parts of the spine', ['shortBack', 'tailBone']], ['Leg, ankle, and toes', ['lowerThigh', 'shin', 'ankle', 'foot']],
  ]),
  nambalia: () => profile('Nambalia', 'earlySauropodomorph', { head: [243, 246], neck: 45, hip: [556, 367], bulk: 19, belly: 413, stance: -10 }, [
    ['Hip and thigh bones', ['ilium', 'thigh']], ['Shin and ankle pieces', ['shortShin', 'ankle']],
  ]),
  schleitheimia: () => profile('Schleitheimia', 'sauropodiform', { head: [191, 232], hip: [612, 382], bulk: 29 }, [
    ['Part of the hip', ['ilium']], ['Likely spine and thigh', ['lowerNeck', 'shortBack', 'tailBone', 'lowerThigh']],
  ]),
  sefapanosaurus: () => profile('Sefapanosaurus', 'earlySauropodomorph', { head: [221, 217], hip: [560, 368], bulk: 26 }, [
    ['Spine, arm, and leg bones', ['shortBack', 'upperArm', 'forearm', 'thigh', 'shin']], ['Foot and ankle bones', ['ankle', 'foot']],
  ], ankleInset),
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
      await page.screenshot({ path: join(output, `${id}.png`) });
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [playwrightDir, ...ids] = process.argv.slice(2);
  if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-e.mjs <Playwright package directory> [topic IDs]');
  await render(playwrightDir, ids);
}
