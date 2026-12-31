import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const width = 960, height = 720;
const ink = '#3b2549', dash = '#776783', paper = '#fffaf3', bone = '#f3ece7';
const colors = ['#ffd569', '#67bad5'];
const path = (d, fill = 'none', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const ellipse = (x, y, rx, ry, fill, more = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const text = (x, y, value, size, weight = 750) =>
  `<text x="${x}" y="${y}" fill="${ink}" stroke="none" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}">${value}</text>`;
const guess = (d, fill = bone) => path(d, fill, `stroke="${dash}" stroke-width="5" stroke-dasharray="12 9"`);
const detail = d => path(d, 'none', `stroke="${dash}" stroke-width="4" stroke-dasharray="6 7"`);
const dot = (x, y) => ellipse(x, y, 5, 5, 'none', `stroke="${dash}" stroke-width="3" stroke-dasharray="3 3"`);
const lines = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
const known = (d, i, size = 13, solid = false) => solid
  ? path(d, colors[i], 'stroke-width="5"')
  : path(d, 'none', `stroke-width="${size + 6}"`) + path(d, 'none', `stroke="${colors[i]}" stroke-width="${size}"`);
const shift = ([x, y], dx = 0, dy = 0) => [x + dx, y + dy];
const between = ([ax, ay], [bx, by], t) => [ax + (bx - ax) * t, ay + (by - ay) * t];
const at = ([x, y], dx, dy) => shift([x, y], dx, dy).join(' ');
const fossilCaption = 'Color shows fossil finds. Dashes show a possible shape.';
const move = (x, y, scale, art) => `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
const closeUp = ([x, y], r, lead, art, label, note = '') =>
  path(lead, 'none', `stroke="${dash}" stroke-width="4"`)
  + ellipse(x, y, r, r, '#fff', 'stroke-width="4"')
  + move(x, y, 1, art)
  + text(x + r + 16, y + (note ? -4 : 9), label, 28)
  + (note ? text(x + r + 16, y + 27, note, 22, 500) : '');

function card(title, drawing, finds, caption = 'Color shows what we found. Dashes show a guess.') {
  const chips = [112, 500];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${paper}"/>
    ${text(73, 99, title, 56)}${text(75, 150, caption, 30, 500)}
    <g stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
      ${ellipse(480, 552, 380, 15, '#ece3f3', 'stroke="none"')}${drawing}
      ${finds.map(([, d, size, filled], i) => known(d, i, size, filled)).join('')}
      <rect x="73" y="589" width="814" height="72" rx="24" fill="white" stroke-width="4"/>
      ${finds.map(([label], i) => ellipse(chips[i], 625, 11, 11, colors[i], 'stroke-width="4"')
        + text(chips[i] + 24, 635, label, 27)).join('')}
    </g></svg>`;
}

// The two femurs start at the same pelvic landmark. Only the far leg's
// projection and step change. Fossil marks use the same joints as the outline.
function leg({ hip, knee, hock, foot, bulk }, far = false) {
  const w = bulk, slim = Math.round(w * .48);
  return guess(`M${at(hip, -w, 4)}Q${at(knee, -w, -22)} ${at(knee, -slim - 1, 2)}`
    + `Q${at(hock, -slim - 7, -10)} ${at(hock, -slim, 1)}L${at(foot, -slim, -3)}`
    + `Q${at(foot, -32, 2)} ${at(foot, -34, 10)}Q${at(foot, -20, 15)} ${at(foot, 12, 12)}`
    + `Q${at(foot, 17, 8)} ${at(foot, slim, -3)}L${at(hock, slim, 0)}`
    + `Q${at(hock, slim + 6, -8)} ${at(knee, slim + 4, -6)}`
    + `Q${at(hip, w + 9, 36)} ${at(hip, w, 6)}Q${at(hip, 2, -16)} ${at(hip, -w, 4)}Z`,
  far ? '#e7dce7' : bone);
}

const farLeg = p => ({
  hip: shift(p.hip, 12, -5),
  knee: shift(p.knee, 20, -6),
  hock: shift(p.hock, 34, -8),
  foot: shift(p.foot, 52, -8),
  bulk: p.bulk - 2,
});

function biped({ x, y, head, shoulder, hip, knee, hock, foot, bulk, back, belly, tip,
  reach, curl = 0, beak = false, feathers = false, wing = false, thumb = false, upright = false, tapered = false }) {
  const crown = [x + head, y + 3], throat = [x + head - 5, y + (tapered ? 32 : 27)];
  const [sx, sy] = shoulder, [hx] = hip;
  const upperNeck = upright
    ? `C${x + 72} ${y + 40} ${sx - 65} ${sy - 80} ${sx - 14} ${sy - 28}`
    : `Q${x + 83} ${y + 33} ${sx - 22} ${sy - 21}`;
  const lowerNeck = upright
    ? `C${sx - 63} ${sy + 9} ${x + 48} ${y + 62} ${throat.join(' ')}`
    : `Q${x + 75} ${sy + 38} ${throat.join(' ')}`;
  const nose = beak ? 'l-19 4-14-7q4-16 15-23'
    : tapered ? `Q${x + 12} ${y + 30} ${x - 16} ${y + 29}Q${x - 36} ${y + 26} ${x - 30} ${y + 16}Q${x - 22} ${y + 8} ${x} ${y}`
      : `Q${x + 8} ${y + 36} ${x - 8} ${y + 24}Q${x - 12} ${y + 12} ${x} ${y}`;
  const tailTop = [hx + 64, back + 28], tailLow = [hx + 59, belly - 13], [tx, ty] = tip;
  const body = guess(`M${x} ${y}Q${x + head * .62} ${y - 11} ${crown.join(' ')}${upperNeck}`
    + `C${sx + 30} ${back - 19} ${hx - 22} ${back - 17} ${tailTop.join(' ')}`
    + `Q${tx - 100} ${ty + 28} ${tx} ${ty}Q${tx - 57} ${ty + 51} ${tailLow.join(' ')}`
    + `Q${hx - 33} ${belly + 21} ${sx - 11} ${belly - 6}${lowerNeck}${nose}Z`);
  const elbow = shift(shoulder, reach, curl);
  const hand = shift(elbow, -reach + (thumb ? -13 : -24), upright ? 34 : thumb ? 12 : 26);
  const fin = thumb ? 'q-12 4-14 11 11 2 20-4'
    : wing ? 'q-9 23-30 25l8-11-16 5 13-17'
      : 'q-9 14-19 14l4-8-9 3 7-13';
  const arm = guess(`M${at(shoulder, -8, -9)}Q${at(elbow, 11, -9)} ${at(elbow, 8, 6)}`
    + `L${at(hand, 1, 1)}${fin}L${at(elbow, -8, 1)}L${at(shoulder, -10, 10)}`);
  const plumage = feathers ? detail(`M${at(tailTop, -25, 20)}Q${tx - 135} ${ty + 38} ${tx - 39} ${ty + 18}`
    + (wing ? `M${at(shoulder, -14, 13)}q-10 28-24 44m29-38q-11 39-27 47` : '')) : '';
  const eye = dot(x + head * .72, y + 9);
  const mouth = detail(`M${x + 2} ${y + 18}q${head * .38} 6 ${head * .64} 2`);
  const p = { hip, knee, hock, foot, bulk, x, y, head, crown, throat, shoulder, elbow, hand, tailTop, tailLow, tip };
  return { ...p, drawing: leg(farLeg(p), true) + body + leg(p) + arm + plumage + eye + mouth };
}

function domeHead({ x, y, rise, length, belly, tailY, stance = 0 }) {
  const hip = [543, 371], knee = [497 + stance, 431], hock = [551 + stance, 481], foot = [527 + stance, 525];
  const hind = { hip, knee, hock, foot, bulk: 29 };
  const front = x + 24, rear = front + length;
  const dome = `M${front} ${y}C${front + 7} ${y - rise} ${rear - 22} ${y - rise - 11} ${rear} ${y + 8}`;
  const backEdge = `Q${rear + 13} ${y + 25} ${rear + 7} ${y + 43}`;
  const root = [635, 369];
  const trunk = guess(`${dome}${backEdge}Q${rear + 16} ${y + 56} 335 353`
    + `C433 308 533 320 ${root.join(' ')}L856 ${tailY}Q782 ${tailY + 30} 615 407`
    + `Q505 ${belly + 27} 401 ${belly}Q341 ${belly - 12} 304 397`
    + `Q${rear - 21} ${y + 84} ${rear - 29} ${y + 60}Q${x + 38} ${y + 53} ${x + 14} ${y + 51}`
    + `Q${x - 16} ${y + 39} ${x + 8} ${y + 18}Z`);
  const arm = guess('M342 390q25 1 29 22-7 16-23 20l-22 5-12-5 8-6-10-3 27-8-7-15');
  return { drawing: leg(farLeg(hind), true) + trunk + leg(hind) + arm
    + dot(front + 26, y + 29) + detail(`M${x + 2} ${y + 39}q14 6 38-3`),
  dome, rear, y, front };
}

function tyrannosaur() {
  const hip = [548, 361], knee = [482, 430], hock = [550, 479], foot = [527, 525];
  const hind = { hip, knee, hock, foot, bulk: 31 };
  const trunk = guess('M125 274Q123 247 160 241L244 222Q275 216 300 240'
    + 'Q316 261 318 292Q337 317 379 314C441 296 510 294 571 330'
    + 'Q686 362 868 333Q794 389 613 399Q519 461 415 432'
    + 'Q348 413 313 365Q277 338 252 322Q198 333 146 321Q119 310 125 274Z');
  const arm = guess('M340 381q26 0 23 19l-13 17-22 2-11-5 12-5-9-3 16-5 2-9');
  return { ...hind, drawing: leg(farLeg(hind), true) + trunk + leg(hind) + arm
    + dot(254, 249) + detail('M131 294q53-13 101-3l43-14') };
}

function longneck() {
  const hip = [570, 371], knee = [536, 441], hock = [576, 483], foot = [559, 521];
  const hind = { hip, knee, hock, foot, bulk: 24 };
  const fore = (x, y, far) => guess(`M${x - 19} ${y + 12}q2-34 21-31 22 5 14 30`
    + 'q-12 57-18 103l12 16q5 9-3 12h-48q-13 0-11-8l19-20q7-48 14-102Z',
  far ? '#e7dce7' : bone);
  const trunk = guess('M160 223q29-24 63-9C272 229 303 305 375 317'
    + 'C439 300 510 278 584 308Q639 318 678 355Q771 392 882 376'
    + 'Q836 419 676 415Q627 441 570 432Q412 465 367 406'
    + 'C292 372 249 295 211 251h-46q-17-8-5-28Z');
  return { ...hind, drawing: fore(436, 380, true) + leg(farLeg(hind), true) + trunk
    + fore(398, 382, false) + leg(hind) + dot(201, 228) + detail('M167 240q18 2 35-4') };
}

function armor({ x = 163, nose = 413, top = 302, shoulder = 330, hip = 610, club = '', tall = 0, tail = 435, horn = false } = {}) {
  const foot = [347, 525], hind = [628, 527], footTop = [359, 472], tailRoot = [640, 398];
  const far = guess('M338 430l-34 86h40l41-82M603 416q52 15 56 53l26 49h-46l-24-45-30-43', '#e7dce7');
  const head = `M${x} ${nose}q-13-11-5-28l31-33q25-15 58-13l47 27`;
  const end = club === 'wide' ? `q19-17 38-3l30 13-18 7q-4 15-43 19l-30-6`
    : club === 'slim' ? `q16-12 39-7 33 5 29 22-26 15-62 9`
      : club === 'flat' ? `l18-14 12 11 18-9 17 6-14 15-24 10-23 1`
        : `q47-3 80-20-52 47-112 41`;
  const trunk = guess(`${head}Q${shoulder + 44} ${top - 28} ${hip - 40} ${top}q57 12 92 53Q719 ${tail} 785 ${tail}`
    + `${end}Q710 ${tail + 27} 649 432L638 482l12 37q8 16-2 20h-59q-13-6 1-15l14-9-9-54`
    + `Q489 472 397 446l-17 35-4 44q9 12-2 15h-62q-10-6 4-16l13-8 4-58 12-28`
    + `q-35-17-57-31L${x + 40} ${nose + 7}q-29 5-40-7Z`);
  const plates = [[shoulder, top + 56], [shoulder + 52, top + 18], [shoulder + 110, top + 10],
    [shoulder + 173, top + 15], [shoulder + 232, top + 36], [shoulder + 288, top + 67]];
  const topPlates = plates.map(([a, b], i) => guess(`M${a - 19} ${b}q2 ${-19 - tall - (i < 2 && horn ? 24 : 0)} 23 ${-21 - tall - (i < 2 && horn ? 24 : 0)}l21 ${24 + tall + (i < 2 && horn ? 24 : 0)}Z`)).join('');
  const flanks = plates.slice(0, 5).map(([a, b]) => detail(`M${a + 2} ${b + 41}q22-17 44-3l-16 16q-15 7-28-13`)).join('');
  const cheek = horn ? guess(`M${x + 58} ${nose - 31}l36-27-10 28 21 8-51 14Z`) : '';
  return { drawing: far + trunk + topPlates + flanks + cheek + dot(x + 54, nose - 34)
    + detail(`M${x - 4} ${nose - 5}l46-3`), x, nose, top, shoulder, hip, tail, foot, hind, footTop, tailRoot, plates };
}

const skull = ({ x, y, head }) =>
  `M${x - 10} ${y + 19}q9-17 ${head + 5}-14l5 12-9 6-24 4Z`;
const segment = (start, end, from, to) => lines([between(start, end, from), between(start, end, to)]);
const thigh = ({ hip, knee }) => segment(hip, knee, .16, .88);
const shin = ({ knee, hock }) => segment(knee, hock, .15, .86);
const metatarsus = ({ hock, foot }) => segment(hock, foot, .13, .87);
const toes = ({ foot }) => `M${at(foot, 0, 2)}l-23 6m18-4-11 7m14-7-4 6`;
const pelvis = ({ hip }) => `M${at(hip, -30, -11)}q24-15 53 0m-32-4-11 23m21-21 15 14`;
const arms = ({ shoulder, elbow, hand }) => segment(shoulder, elbow, .08, .86) + segment(elbow, hand, .16, .92);
const quad = (a, b, c, t) => between(between(a, b, t), between(b, c, t), t);
const tailBones = ({ tailTop, tailLow, tip: [x, y] }) => {
  const point = t => between(quad(tailTop, [x - 100, y + 28], [x, y], t),
    quad(tailLow, [x - 57, y + 51], [x, y], t), .56);
  return [.05, .17, .29, .41].map(t => lines([point(t), point(t + .065)])).join('');
};
const fingers = ({ hand }) => `M${at(hand, -2, 2)}l-12 11m14-10-9 12`;
const distalMetatarsals = ({ hock, foot }) => [-6, 0, 6].map(dx =>
  lines([shift(between(hock, foot, .64), dx), shift(between(hock, foot, .96), dx)])).join('');
const artFor = (name, profile, finds, caption) => card(name, profile.drawing, finds.map(
  ([label, recipe, size, filled]) => [label, typeof recipe === 'string' ? recipe : recipe(profile), size, filled]), caption);

const alvarezsaur = changes => biped({
  x: 253, y: 245, head: 39, shoulder: [390, 334], hip: [539, 343],
  knee: [499, 401], hock: [542, 468], foot: [519, 525], bulk: 16,
  back: 317, belly: 374, tip: [861, 320], reach: 16, curl: 10, thumb: true, feathers: true,
  ...changes,
});
const ornithomimid = changes => biped({
  x: 287, y: 193, head: 37, shoulder: [425, 332], hip: [547, 344],
  knee: [502, 401], hock: [556, 467], foot: [533, 525], bulk: 20,
  back: 311, belly: 391, tip: [844, 337], reach: 26, curl: 23, beak: true, upright: true,
  ...changes,
});

const colored = d => known(d, 0, 0, true);
const ridge = d => path(d, 'none', 'stroke="#a4632e" stroke-width="4"');
const bonePatch = (shape, rows) => colored(shape) + rows.flat().map(([x, y]) =>
  ellipse(x, y, 5, 5, '#eaa66d', 'stroke-width="3"')).join('');
const domeCap = ({ dome, rear, y, front }) => colored(`${dome}Q${rear + 8} ${y + 26} ${rear + 3} ${y + 33}`
  + `Q${rear - 22} ${y + 16} ${front + 40} ${y + 18}L${front + 9} ${y + 22}Z`);
const hipPatch = colored('M-60 4q10-13 32-13 20-1 34-13 22-16 51-11l8 14q-6 15-42 27l-6 16-15 4-11-14-18 1-14 9-11-5 3-9Z')
  + ridge('M-39 6q15-3 32-16l12 8-5 12');

export const drawings = {
  kol: () => artFor('Kol', biped({
    x: 254, y: 239, head: 39, shoulder: [390, 334], hip: [539, 343],
    knee: [497, 399], hock: [548, 457], foot: [520, 525], bulk: 16,
    back: 318, belly: 374, tip: [872, 315], reach: 16, curl: 12, tapered: true,
  }), [['Only the right foot was found', p => [-5, 0, 5].map((dx, i) =>
    lines([shift(between(p.hock, p.foot, .31 + (i === 1 ? .22 : 0)), dx),
      shift(between(p.hock, p.foot, .65), dx * .55), shift(p.foot, dx, -1)])).join('') + toes(p), 4]],
  'Color marks the fossil. Dashed lines show a guess.'),
  calamosaurus: () => {
    const p = biped({
      x: 234, y: 231, head: 55, shoulder: [392, 339], hip: [529, 356],
      knee: [489, 415], hock: [538, 473], foot: [505, 525], bulk: 18,
      back: 324, belly: 382, tip: [869, 324], reach: 27, curl: 25, tapered: true,
    });
    const vertebra = colored('M-17 0l5-9 8-2 5-12 7 3 3 12 7 3-2 16-24 2Z') + ridge('M-9 4q10 5 19 0');
    return card('Calamosaurus', p.drawing + move(302, 278, .8, vertebra) + move(324, 298, .8, vertebra),
      [['Two neck bones']], fossilCaption);
  },
  dynamoterror: () => artFor('Dynamoterror', tyrannosaur(), [
    ['Top of skull', 'M236 230q20-11 44-1l13 13-18-1-17 1-20-3Z', 0, true],
    ['Some other bones', p => 'M420 341q16 14 21 39m6-46q15 13 20 37M331 413l11-1'
      + `M${at(p.foot, -24, 9)}l10-3m14 4 9-1`, 7],
  ], fossilCaption),
  alaskacephale: () => {
    const p = domeHead({ x: 168, y: 278, rise: 49, length: 86, belly: 425, tailY: 365 });
    const patch = bonePatch('M-47-17q16-26 48-10l47 27-4 26-25 15-47-11Z',
      [[[-30,-11],[-12,-11],[6,-5],[26,4]],[[-24,9],[-7,15],[11,21],[31,25]]]);
    return card('Alaskacephale', p.drawing + move(p.rear - 5, p.y + 29, .37, patch)
      + closeUp([444, 237], 62, 'M292 300Q334 258 380 251', patch, 'Two rows of bumps'),
    [['Bumpy bone at the back of its head']], fossilCaption);
  },
  amtocephale: () => {
    const p = domeHead({ x: 158, y: 279, rise: 65, length: 93, belly: 416, tailY: 375, stance: -5 });
    return card('Amtocephale', p.drawing + domeCap(p) + ridge('M194 270q17-27 48-30'),
      [['Top of the bony dome']], fossilCaption);
  },
  brontotholus: () => {
    const p = domeHead({ x: 151, y: 281, rise: 47, length: 105, belly: 436, tailY: 378, stance: 2 });
    const overhead = colored('M-42 0Q-18-15 20-31Q32-34 36-20Q40 0 35 21Q32 33 22 30Q-10 20-42 0Z');
    return card('Brontotholus', p.drawing + domeCap(p)
      + closeUp([454, 230], 56, 'M279 271Q341 222 397 235', overhead, 'Dome from above'),
    [['Wide bony dome']], fossilCaption);
  },
  sphaerotholus: () => {
    const p = domeHead({ x: 169, y: 280, rise: 72, length: 87, belly: 425, tailY: 357, stance: 4 });
    const patch = bonePatch('M-49-11q12-28 42-25 27 3 53 26L35 25Q11 43-22 33Q-43 19-49-11Z',
      [[[-32,-12],[-13,-17],[7,-14],[26,-7]],[[-29,1],[-10,-3],[10,1],[29,10]],[[-21,17],[-3,13],[16,18],[29,22]]]);
    return card('Sphaerotholus', p.drawing + move(p.rear - 4, p.y + 31, .37, patch)
      + closeUp([441, 239], 62, 'M290 305Q323 259 378 253', patch, 'Three rows in one kind', 'Sphaerotholus triregnum'),
    [['Bumpy bone at the back of its head']], fossilCaption);
  },
  caseosaurus: () => {
    const p = biped({
      x: 204, y: 255, head: 62, shoulder: [369, 343], hip: [532, 360],
      knee: [484, 420], hock: [533, 472], foot: [507, 525], bulk: 19,
      back: 327, belly: 385, tip: [891, 348], reach: 37, curl: 31, tapered: true,
    });
    return card('Caseosaurus', p.drawing + move(...p.hip, .58, hipPatch)
      + closeUp([633, 242], 65, 'M549 343Q559 308 586 286', move(0, 0, .87, hipPatch), 'Hip bone'),
    [['Right hip bone with a raised ridge']], fossilCaption);
  },
  borogovia: () => artFor('Borogovia', biped({
    x: 240, y: 224, head: 52, shoulder: [383, 330], hip: [544, 344],
    knee: [497, 404], hock: [547, 468], foot: [522, 524], bulk: 17,
    back: 311, belly: 376, tip: [879, 306], reach: 23, curl: 27, feathers: true, wing: true,
  }), [
    ['Lower leg pieces', p => segment(p.knee, p.hock, .55, .84), 10],
    ['Foot bones and flat claw', p => segment(p.hock, p.foot, .65, .97) + toes(p) + `M${at(p.foot, -23, 8)}h-7`, 6],
  ]),
  dyoplosaurus: () => artFor('Dyoplosaurus', armor({ x: 166, nose: 410, top: 315, shoulder: 317, tail: 415, club: 'slim' }),
    [['Skull piece', p => `M${p.x + 38} ${p.nose - 43}l25-10 20 4`, 12],
      ['Long, narrow tail club', p => `M783 ${p.tail + 4}q18-10 37-7l37 5 22 15-26 13-50 7Z`, 0, true]]),
  meroktenos: () => artFor('Meroktenos', longneck(), [
    ['Thick thigh bone', thigh, 18],
    ['Hip and foot pieces', p => `M${at(p.hip, -20, -8)}q18-9 35-4` + segment(p.hock, p.foot, .44, .79), 10],
  ], 'Color shows found bones. Four legs are a guess here.'),
  parvicursor: () => artFor('Parvicursor', alvarezsaur({ x: 264, y: 242, head: 34, belly: 369, tip: [854, 308], reach: 12 }), [
    ['Hip bones', pelvis, 10], ['Parts of a back leg', p => thigh(p) + shin(p) + metatarsus(p), 9],
  ]),
  xiyunykus: () => artFor('Xiyunykus', alvarezsaur({ x: 233, y: 244, head: 48, shoulder: [382, 338], belly: 386, tip: [879, 332], reach: 32, curl: 23 }), [
    ['Strong upper arm', p => segment(p.shoulder, p.elbow, .08, .84), 14],
    ['Other arm bones', p => segment(p.elbow, p.hand, .24, .88), 10],
  ]),
  khulsanurus: () => artFor('Khulsanurus', alvarezsaur({ x: 247, y: 235, head: 43, shoulder: [396, 332], tip: [872, 315], reach: 17 }), [
    ['Neck and tail bones', p => `M${at(p.crown, -2, 26)}l12 11m8 8 15 15m7 7 12 12` + tailBones(p), 9],
    ['Shoulder and upper arm', p => `M${at(p.shoulder, 17, -14)}l-16 11` + segment(p.shoulder, p.elbow, .15, .91), 9],
  ]),
  tugulusaurus: () => artFor('Tugulusaurus', alvarezsaur({ x: 223, y: 257, head: 54, shoulder: [376, 340], belly: 386, tip: [873, 343], reach: 24, curl: 16, feathers: false }), [
    ['Thumb bones and thigh', p => `M${at(p.hand, 0, 5)}l-9 6` + thigh(p), 9],
    ['Four tail bone pieces', tailBones, 9],
  ]),
  xixianykus: () => artFor('Xixianykus', alvarezsaur({ x: 251, y: 237, head: 37, hip: [536, 338], knee: [500, 385],
    hock: [548, 465], foot: [521, 526], back: 312, belly: 365, tip: [854, 298], reach: 12 }), [
    ['Hip bones', pelvis, 10], ['Long leg bones', p => thigh(p) + shin(p) + metatarsus(p), 9],
  ]),
  hexing: () => artFor('Hexing', ornithomimid({ x: 277, y: 195, head: 42, tip: [850, 342] }), [
    ['Skull and beak', skull, 0, true], ['Arm and leg bones', p => arms(p) + thigh(p) + shin(p), 10],
  ]),
  tototlmimus: () => artFor('Tototlmimus', ornithomimid({ x: 297, y: 185, head: 36, shoulder: [430, 334],
    foot: [526, 525], belly: 397, tip: [836, 341], feathers: true }), [
    ['Finger bones', fingers, 7], ['Foot and toe bones', p => distalMetatarsals(p) + toes(p), 4],
  ]),
  ferganocephale: () => card('Ferganocephale', '', [
    ['Fossil tooth', 'M416 431q-34-42-23-88 11-43 87-103 64 48 82 87 18 43-15 88-18 26-57 35l-5 40-41 2-11-48Z', 0, true],
  ], 'Only teeth have been found. The body is unknown.'),
};

async function render(playwrightDir, ids) {
  const require = createRequire(join(resolve(playwrightDir), 'package.json'));
  const { chromium } = require('playwright');
  const output = fileURLToPath(new URL('../images/topics/', import.meta.url));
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
  if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-c.mjs <Playwright package directory> [topic IDs]');
  await render(playwrightDir, ids);
}
