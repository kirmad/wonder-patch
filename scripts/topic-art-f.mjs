import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const width = 960, height = 720;
const ink = '#392a49', paper = '#fffaf2', unknown = '#f1e9e3', edge = '#766581';
const palette = ['#ffd168', '#84cbd7', '#b9db92'];
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (cx, cy, rx, ry, fill) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const text = (x, y, value, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" stroke="none" fill="${ink}">${value}</text>`;
const dash = (d, fill = unknown) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="12 9"`);
const detail = d => path(d, 'none', `stroke="${edge}" stroke-width="3.8" stroke-dasharray="6 6"`);
const solid = (d, color) => path(d, color, 'stroke-width="5"');
const bone = (d, color, w = 10) => path(d, 'none', `stroke-width="${w + 5}"`)
  + path(d, 'none', `stroke="${color}" stroke-width="${w}"`);
const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="${edge}" stroke="none"/>`;
const p = ([x, y], dx = 0, dy = 0) => `${x + dx} ${y + dy}`;
const shift = ([x, y], dx, dy) => [x + dx, y + dy];

function card(title, art, keys, caption = 'Color shows fossil finds. Dashes show a possible shape.') {
  const columns = keys.length === 3 ? [105, 370, 628] : [105, 495];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${paper}"/>
    ${text(73, 101, title, 55, 780)}${text(75, 152, caption, 28, 500)}
    <g stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      ${art}
      <rect x="73" y="589" width="814" height="72" rx="24" fill="#fff" stroke-width="4"/>
      ${keys.map((key, i) => oval(columns[i], 625, 10, 10, palette[i])
        + text(columns[i] + 23, 634, key, keys.length === 3 ? 24 : 27, 720)).join('')}
    </g></svg>`;
}

const ground = () => `<g stroke="none">${oval(485, 550, 345, 13, '#eae1f0')}</g>`;
const marks = entries => entries.map(([d, width], i) =>
  width === 0 ? solid(d, palette[i]) : bone(d, palette[i], width)).join('');
const single = (title, caption, key, shape, texture = '') =>
  card(title, solid(shape, palette[0]) + path(texture, 'none', 'stroke-width="4"'), [key], caption);

function uprightLeg(hip, knee, ankle, toes, w, far = false) {
  const a = Math.round(w / 2);
  return dash(`M${p(hip,-w,-8)}Q${p(knee,-w,-25)} ${p(knee,-a,-2)}Q${p(ankle,-a-5,-9)} ${p(ankle,-a,1)}`
    + `L${p(toes,-a,1)}Q${p(toes,-31,1)} ${p(toes,-37,9)}L${p(toes,-39,14)}`
    + `Q${p(toes,-22,17)} ${p(toes,13,16)}Q${p(toes,20,14)} ${p(toes,a,2)}`
    + `L${p(ankle,a,1)}Q${p(ankle,a+6,-5)} ${p(knee,a+5,3)}`
    + `Q${p(hip,w+5,39)} ${p(hip,w,-3)}Q${p(hip,4,-22)} ${p(hip,-w,-8)}Z`, far ? '#e9dfeb' : unknown);
}

function biped(title, opt, keys, fossils) {
  const { head, crown, shoulder, hip, knee, ankle, toes, tail, top, belly, w,
    arm = [shoulder[0]+16, shoulder[1]+50], paw = [shoulder[0]-22, shoulder[1]+64],
    beak = false, slope = 0, feathers = false, inset = '' } = opt;
  const [x,y] = head, [sx,sy] = shoulder, [hx,hy] = hip, [tx,ty] = tail;
  const far = uprightLeg(shift(hip,10,-4),shift(knee,19,-8),shift(ankle,25,-9),shift(toes,30,-10),w-3,true);
  const near = uprightLeg(hip,knee,ankle,toes,w);
  const torso = dash(`M${x} ${y+11}Q${x+14} ${y+slope} ${x+crown} ${y-3}`
    + `C${x+crown+32} ${y+2} ${sx-39} ${sy-30} ${sx-6} ${sy-24}`
    + `Q${hx-65} ${top-25} ${hx+27} ${top+1}Q${tx-77} ${ty+13} ${tx} ${ty}`
    + `Q${tx-50} ${ty+34} ${hx+48} ${hy+22}Q${hx-24} ${belly+20} ${sx} ${belly}`
    + `C${sx-34} ${belly-7} ${x+crown+13} ${y+44} ${x+crown-5} ${y+40}`
    + `Q${x+13} ${y+38} ${x-11} ${y+34}${beak ? 'q-15-7 0-15' : 'q-4-8 3-15'}Z`);
  const arms = dash(`M${p(shoulder,-9,-4)}Q${p(arm,8,-9)} ${p(arm,8,3)}L${p(paw,3,4)}`
    + `q-4 8-18 12l2-6-9 2 7-8L${p(arm,-8,0)}L${p(shoulder,-10,11)}Z`);
  const quills = feathers ? detail(`M${p(arm,2,2)}Q${p(paw,-5,23)} ${p(paw,-24,23)}`
    + `m14-7q-15 14-26 15m12-1q-15 12-26 11M${hx+38} ${top+21}Q${tx-65} ${ty+32} ${tx-29} ${ty+21}`) : '';
  return card(title, ground() + far + torso + arms + near + quills + eye(x+crown*.62,y+11)
    + detail(`M${x-9} ${y+29}q15 3 ${crown*.56} 2`) + marks(fossils) + inset, keys);
}

const closeUp = (label, art) => `<g transform="translate(0 -19)">${oval(813, 249, 59, 59, '#fff')}
  ${art}${text(723, 332, label, 22, 700)}</g>`;

function stockyLeg(joint, foot, w, far = false) {
  return dash(`M${p(joint,-w,-9)}Q${p(joint,-w-7,45)} ${p(foot,-w/2,1)}`
    + `q-23 8-24 15q17 5 43 2q11-6 9-15L${p(joint,w,4)}Q${p(joint,4,-20)} ${p(joint,-w,-9)}Z`,
  far ? '#e9dfeb' : unknown);
}

function quadruped(title, opt, keys, fossils) {
  const { shoulder, hip, fore, hind, trunk, head, trim = '', armor = '' } = opt;
  return card(title, ground()
    + stockyLeg(shift(shoulder,17,-3),shift(fore,37,-10),21,true)
    + stockyLeg(shift(hip,20,-5),shift(hind,37,-10),26,true)
    + dash(trunk) + dash(head) + trim
    + stockyLeg(shoulder,fore,24) + stockyLeg(hip,hind,29)
    + armor + marks(fossils.slice(0, keys.length)) + fossils.slice(keys.length).map(([d]) => path(d, 'none', 'stroke-width="3"')).join(''), keys);
}

const armorPlates = (coords, size = 1) => coords.map(([x,y]) =>
  `<g transform="translate(${x} ${y}) scale(${size})">${dash('M-28 9Q-24-8 0-16Q21-12 31 5Q27 14 0 16Q-18 16-28 9Z', '#e8e0df')}</g>`).join('');
function ankylosaur({ head, back, tail, armor }) {
  return {
    shoulder:[365,410], hip:[624,397], fore:[346,522], hind:[610,526],
    trunk:`M315 386Q356 ${back+20} 448 ${back}Q565 ${back-30} 651 ${back+27}Q685 ${back+38} 710 393${tail}Q641 461 590 467Q505 491 373 463Q338 454 315 429Z`,
    head,
    trim:eye(262,405) + detail('M206 429q22 5 40 3'),
    armor,
  };
}

const drawings = {
  gremlin: () => single('Gremlin', 'Just one bone from the top of the head was found.', 'Bone above the eye',
    'M246 436q-18-15-5-36l22-27 48-12 29-26 46-6 37-31q46-19 106-29l99-4q22 37 47 63l35 30q-7 55-61 85q-56 28-110 34l-43-7-38 14-46-14-53 1-28-16-61-3Z',
    'M362 464q29-47 75-79 46-29 80-106M483 456q34-13 53-39 42-18 103-26m-124 46q67-38 158-37'),
  gryphoceratops: () => single('Gryphoceratops', 'Only a piece of the lower jaw was found.', 'Deep lower jaw',
    'M255 375q11-65 58-91q29 11 66 14l79 10 39-5 35 14 34-2 37 20 44 6 48 31-18 27 11 23-30 32q-97 42-214 19-99-18-189-62Z',
    'M276 367q57-39 128-29l105 9 59 19 66 5M297 397q97 47 194 40l76-5m-252-29 25 11m15 4 22 8m203-4 51-16'),
  notoceratops: () => single('Notoceratops', 'One piece of the lower jaw was found, with no teeth.', 'Left lower jaw',
    'M208 397q8-37 27-55l32-3 27-12 37 4 34-13 44 3 34-12 34 6 38-11 44 4 26-9 36 11 35-3 24 18 52 9 16 22-19 33-44 18q-195 71-417 47l-43-18-14-21Z',
    'M231 385q59 24 119 16 185-11 352-65M267 427q196 15 402-52m-345-5 25-9m17 2 25-9m18 1 28-10m16 0 27-9m23 0 31-12m17 2 27-9'),
  tanystrosuchus: () => single('Tanystrosuchus', 'Only one neck bone was found.', 'Neck bone',
    'M230 428q-22-58 9-103q38-25 80 3l51 11 31-21 27-54 45-28 64 4 33 27 1 35 38 23q50-27 95-8 22 41 12 93-41 31-79 21l-81 18-99 4-88-12-50 8q-35 12-89-21Z',
    'M264 345q29 31 20 75m399-84q-21 32-11 66M289 413q182-19 365-14M367 368q55-27 105-25l91-2 45 16m-196-19 32-53 26-13m82 33-33 16-56-3'),
  monoclonius: () => card('Monoclonius',
    dash('M198 411q6-42 59-60l60-22q6-57 58-82 68-32 119 16 37 47-15 108-53 59-125 83-66 17-144-21Z')
    + eye(310,359) + detail('M209 416q36 0 70 10m88-130q46-36 80-3 6 29-35 59-21 12-42 15')
    + marks([['M332 326q14-49 49-65l32-8 26 8 21-4 24 17q15 39-9 67l-20 18-10-15q29-26 22-56l-32-10-30 9-31 20-19 28Z',0]]),
    ['Young frill bone'], 'A young frill is the best clue. The face is a guess.'),
  niobrarasaurus: () => quadruped('Niobrarasaurus', ankylosaur({
    head:'M194 420q9-38 53-42 41-9 73 12l26 24q-25 29-62 31l-30-5q-63 5-60-20Z',
    back:342, tail:'Q779 429 877 434Q830 453 710 447',
    armor:armorPlates([[375,380],[435,363],[493,351],[555,356],[618,368],[665,383],[460,399],[523,392],[595,398]],.83),
  }), ['Snout & cheek', 'Armor plates'], [
    ['M204 417q23-19 41-19l11 8-11 12-26 10Z M282 424l26-18-7 34-21-3Z',0],
    ['M440 394q18-18 35-11l11 12q-18 13-36 10Z M571 386q12-14 31-8l10 11-30 9Z',0],
  ]),
  texasetes: () => quadruped('Texasetes', ankylosaur({
    head:'M189 423q8-39 83-42 43 1 70 34-12 26-68 29-25-2-56 3-28-2-29-24Z',
    back:354, tail:'Q777 426 871 420Q812 454 704 449',
    armor:armorPlates([[366,385],[424,376],[485,375],[552,375],[615,386],[667,396]],.79),
  }), ['Shoulder & hip', 'Armor pieces'], [
    ['M352 412q19-41 55-48m180 45q37-17 65-15',11],
    ['M407 370q9-10 27-13 10 7 12 14-15 10-34 8Z M592 384q12-15 25-13l15 14-19 10Z',0],
  ]),
  stegopelta: () => quadruped('Stegopelta', ankylosaur({
    head:'M189 420q12-35 63-42 57-10 94 36-8 27-66 34l-43-7-38 2Z',
    back:347, tail:'Q784 407 868 420Q820 448 710 447',
    armor:armorPlates([[340,382],[389,357],[440,348],[489,345]],.80),
  }), ['Hip shield', 'Neck & shoulder'], [
    ['M517 362q44-46 112-35 48 5 73 40l9 26q-38 25-93 12-70-12-101-43Z',0],
    ['M356 388q-28-2-62-23 17 27 52 42Z M322 383q13-24 34-28l23 8-13 20-20 10Z',0],
    ['M539 365l22-17 26 11 17-21 25 12 22-9 19 17 20 7m-129-17 6 29 23 13 20-17 26 23 23-16 35 6m-105 5-6-31m20-21 7 35m18-22 8 46m15-55 8 39m12-23 8 24',3],
  ]),
  xixiposaurus: () => biped('Xixiposaurus', {
    head:[218,235], crown:77, shoulder:[435,379], hip:[592,383], knee:[529,447], ankle:[579,492],
    toes:[556,523], tail:[870,412], top:355, belly:433, w:30, arm:[455,450],paw:[414,475],slope:17,
    inset:oval(272,245,9,7,paper),
  }, ['Skull & jaw', 'Neck bones', 'Back leg bones'], [
    ['M211 255q17-10 30-11 25-9 46-20l13 14-10 18q-33 19-80 16Z',0],
    ['M309 266l18 16m9 8 17 16m8 12 16 17m9 8 18 13',9],
    ['M592 383l-63 64m6 5 44 40m-1 5-22 26',10],
  ]),
  yixianosaurus: () => biped('Yixianosaurus', {
    head:[197,263], crown:71, shoulder:[425,327], hip:[582,347], knee:[526,419], ankle:[576,482],
    toes:[548,525], tail:[870,333], top:312, belly:386, w:23, arm:[454,395],paw:[360,414],
  }, ['Arm & long hand', 'Feather traces'], [
    ['M424 327l29 68-50 13-43 6m43-6-45-5-16 13m33-2-33 15-6 11m43-20-22 19-5 8',8],
    ['M439 400q-31 22-52 29m62-23q-27 28-52 35m59-30q-21 28-40 39',5],
  ]),
  lophostropheus: () => biped('Lophostropheus', {
    head:[170,234],crown:104,shoulder:[406,333],hip:[574,369],knee:[500,423],ankle:[554,492],
    toes:[536,526],tail:[887,371],top:331,belly:407,w:24,arm:[435,396],paw:[385,414],
  }, ['Neck bones', 'Tail bones'], [
    ['M286 263l14 8m7 5 16 10m8 5 17 10m11 5 17 9',12],
    ['M626 363l17 5m8 1 17 3m10 1 19 2m10 1 14 1m9 0 17 0m8-1 16-1',9],
  ]),
  pandoravenator: () => biped('Pandoravenator', {
    head:[171,251],crown:99,shoulder:[411,328],hip:[586,357],knee:[510,419],ankle:[574,485],
    toes:[544,522],tail:[880,344],top:321,belly:397,w:25,arm:[435,385],paw:[384,406],
    inset:closeUp('Ankle bone', solid('M778 258q-4-17 9-27l13 4 16-23 17 21 15-6q15 15 4 38-16 18-42 14-24 0-32-21Z',palette[1])
      + path('M781 251q30 14 69-7m-59-6 6-5m45 5 4-5','none','stroke-width="3"')),
  }, ['Tail bones', 'Leg & ankle'], [
    ['M636 356l30 0m-18 7 39-5m-14 9 37-7m-15 9 32-9m-11 9 31-10',8],
    ['M516 431l7-5 42 45-5 8Z M561 479q0-9 8-7l5 6 8-4 5 9-6 10-17-1Z',0],
  ]),
  luoyanggia: () => biped('Luoyanggia', {
    head:[285,201],crown:68,shoulder:[434,343],hip:[571,369],knee:[525,427],ankle:[561,475],
    toes:[537,522],tail:[799,325],top:332,belly:408,w:26,arm:[448,400],paw:[387,424],
    beak:true,feathers:true,slope:-9,
    inset:closeUp('Jaw from above',solid('M765 239q30-3 50 11 13-7 43-17l4 14q-23 9-46 24-25-14-47-18Z',palette[0])),
  }, ['Lower jaw', 'Hip bones', 'Foot bones'], [
    ['M273 233q25 10 51 1l25-4-4 13-29 8-36-5Z',0],
    ['M533 355q36-7 65 5m-27 8-20 37-5 17m29-48 24 30',9],
    ['M558 481l-22 35m27-32-21 34m25-32-19 33',6],
  ]),
  shanyangosaurus: () => biped('Shanyangosaurus', {
    head:[223,232],crown:70,shoulder:[423,335],hip:[561,355],knee:[516,414],ankle:[563,483],
    toes:[534,525],tail:[860,332],top:327,belly:385,w:20,arm:[444,388],paw:[391,408],
  }, ['Upper arm', 'Long leg & foot'], [
    ['M422 337q16 23 20 49',11],
    ['M561 355q-37 18-45 59l47 69-29 42',9],
  ]),
  xiaosaurus: () => biped('Xiaosaurus', {
    head:[222,239],crown:67,shoulder:[412,348],hip:[570,373],knee:[510,428],ankle:[555,482],
    toes:[539,524],tail:[872,366],top:336,belly:410,w:23,arm:[422,403],paw:[386,431],beak:true,
  }, ['Straight upper arm', 'Back leg', 'Jaw piece'], [
    ['M412 349l10 54',11],
    ['M570 373l-60 55 45 54-16 42m1 1-28 10m26-8-17 11',10],
    ['M217 269q20 12 42 8',8],
  ]),
};

async function render(playwrightDir, ids) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const output = fileURLToPath(new URL('../images/topics/', import.meta.url));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const id of ids.length ? ids : Object.keys(drawings)) {
      if (!Object.hasOwn(drawings, id)) throw new Error(`Unknown drawing: ${id}`);
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${drawings[id]()}`);
      const overflow = await page.locator('text').evaluateAll(nodes =>
        nodes.some(node => { const {x, y, width, height} = node.getBBox(); return x < 55 || x + width > 902 || y + height > 661; }));
      if (overflow) throw new Error(`Text outside card: ${id}`);
      await page.screenshot({ path: join(output, `${id}.png`) });
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [playwrightDir, ...ids] = process.argv.slice(2);
  if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-f.mjs <Playwright package directory> [topic IDs]');
  await render(playwrightDir, ids);
}
