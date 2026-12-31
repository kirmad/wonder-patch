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
const eye = (x, y) => ellipse(x, y, 6, 6, paper, `stroke="${dash}" stroke-width="3" stroke-dasharray="3 3"`);
const far = d => guess(d, '#e7dce7');

// Fossil marks locate finds on a family-based outline; the marks are not bone tracings.
function card(title, drawing, finds, note = '') {
  const chips = [110, 500];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${paper}"/>
    ${text(73, 99, title, 56)}${text(75, 150, 'Color shows what we found. Dashes show a guess.', 30, 500)}
    ${note ? text(75, 186, note, 24, 550) : ''}
    <g stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      ${ellipse(480, 552, 380, 15, '#ece3f3', 'stroke="none"')}${drawing}
      ${finds.map(([, d, size], i) => size
        ? path(d, 'none', `stroke-width="${size + 6}"`) + path(d, 'none', `stroke="${colors[i]}" stroke-width="${size}"`)
        : path(d, colors[i])).join('')}
      <rect x="73" y="589" width="814" height="72" rx="24" fill="white" stroke-width="4"/>
      ${finds.map(([label], i) => ellipse(chips[i], 625, 11, 11, colors[i], 'stroke-width="4"')
        + text(chips[i] + 24, 635, label, 27)).join('')}
    </g></svg>`;
}

function sauropod(early) {
  const head = early ? [136, 239] : [128, 206];
  const [x, y] = head;
  const rise = early
    ? 'C220 224 253 266 294 303Q320 324 365 329'
    : 'C237 214 266 268 302 298Q326 319 365 329';
  const throat = early ? 'C291 399 235 298 171 272' : 'C289 405 232 271 167 239';
  const rearLegs = far('M398 418Q410 438 409 464L401 523Q397 533 408 534H432L438 479L447 422Z')
    + far('M596 412Q631 422 642 456L658 522Q666 531 656 534H631L609 477L575 439Z');
  const profile = guess(`M${x} ${y}q16-12 38-7${rise}
    Q414 301 486 304Q562 302 630 338C712 380 810 399 894 382
    C830 420 729 407 628 393Q613 412 596 430Q572 454 584 484L593 526
    Q600 535 595 540H551Q541 540 543 533L547 508L544 453
    Q474 473 400 445L387 482L384 528Q394 543 381 543H341Q330 541 336 532L343 523L344 453
    Q326 434 320 408${throat}q-24 7-44-2q-20-9 9-31Z`);
  return rearLegs + profile + eye(x + 29, y + 6) + detail(`M${x - 10} ${y + 19}q12 5 34 0`);
}

function nodosaur(longLegs) {
  const back = longLegs ? 287 : 305, low = longLegs ? 415 : 437;
  const rearLegs = far(`M321 ${low - 14}l-36 103q-5 10 10 11h31l31-63 9-48Z`)
    + far(`M582 ${low - 14}q48 8 66 55l24 47q5 12-8 13h-35l-27-45-37-41Z`);
  const profile = guess(`M144 ${low - 33}Q167 ${low - 62} 216 ${low - 51}
    Q239 ${low - 53} 269 ${back + 42}Q343 ${back - 19} 471 ${back}
    Q571 ${back + 1} 627 ${back + 52}Q723 ${low - 15} 860 ${low - 45}
    Q774 ${low + 17} 636 ${low + 3}Q618 ${low + 13} 607 ${low + 39}
    L622 520q13 11 4 19h-51q-14-3-8-13l7-11-20-58
    Q458 ${low + 43} 372 ${low + 16}L354 518q10 13 2 21h-53q-13-5-4-16l9-8 14-88
    Q277 ${low + 4} 247 ${low - 13}Q204 ${low + 10} 155 ${low - 4}q-29-9-11-29Z`);
  const scutes = detail(`M264 ${low - 28}q24-11 44-4m68 13q22 12 44 6m60 0q22 8 42-4
    M636 ${low - 14}q25 6 48 1m31-6 30-3m25-7 24-6`);
  return rearLegs + profile + scutes + eye(201, low - 34) + detail(`M145 ${low - 11}q16 4 37 0`);
}

const plate = (x, y, w, h) => `M${x - w} ${y}q${w * .7} ${-h} ${w * 1.2} ${-h}q${w * .55} 2 ${w * .8} ${h}q${-w} 9 ${-2 * w} 0Z`;
const plates = (points) => points.map(args => plate(...args)).join('');

// Both legs use the same pelvic landmark; the far leg is offset across the body.
function biped({ hip: [x, y], rear, profile, near, details }) {
  return `<g transform="translate(${x + 14} ${y - 6})">${far(rear)}</g>`
    + guess(profile) + `<g transform="translate(${x} ${y})">${guess(near)}</g>` + details;
}

function austrocheirus() {
  const body = biped({
    hip: [500, 368],
    rear: 'M-25-7Q21-26 25 18L11 55 62 105 58 137l-13 8H11q-8-4 2-11l24-9 2-15-61-50q-12-10-9-31Z',
    profile: `M130 276Q156 254 193 255Q219 256 237 281Q270 323 314 316
      Q410 290 510 312Q554 321 608 333Q742 349 879 316Q802 370 619 374
      Q568 384 535 403Q470 426 390 416Q309 412 264 371Q239 350 212 313
      Q179 329 132 316Q109 308 130 276Z`,
    near: 'M-23-23Q13-29 23-4Q31 22 8 44l-23 23 33 47-9 40-13 13h-63q-8-6 1-12l40-14 9-21-34-47q-9-15 1-33l12-20',
    details: guess('M325 350q0 28 36 44l-16 31-12 7-15 1 10-11-13 4 11-12 12-18q-25-6-37-28')
      + eye(200, 274) + detail('M124 304q34 8 76-7'),
  });
  return card('Austrocheirus', body, [
    ['Hand pieces', 'M336 420l-9 7m15-3-8 8', 8],
    ['Lower leg and foot pieces', 'M472 473l15 18m-10 25-9 6', 10],
  ]);
}

function eshanosaurus() {
  const body = biped({
    hip: [504, 395],
    rear: 'M-22-15Q20-25 22 16l-7 49 16 59q11 10 4 17H-6q-9-7 0-13l13-8-24-56-20-46Z',
    profile: `M260 226Q280 204 314 209Q337 211 347 237
      Q354 266 362 299Q370 321 391 328Q468 315 518 347Q548 368 581 380
      Q692 406 801 371Q754 421 592 431Q559 434 535 447Q487 474 429 472
      Q345 469 321 403Q308 368 316 311Q320 279 304 251Q285 266 258 253
      Q245 243 260 226Z`,
    near: 'M-31-20Q14-31 22 4Q24 23 2 48l-21 24 18 50q10 13 2 19h-66q-9-4-2-11l37-10-25-47q-9-19 1-37l10-22',
    details: guess('M374 347q28 15 23 40l-33 38q-14 25-35 24 17-12 17-23-14 17-28 16 14-10 18-23-13 13-25 11 11-6 18-20l36-27-11-11')
      + eye(308, 222) + detail('M253 242q21 2 49-4'),
  });
  return card('Eshanosaurus', body, [
    ['Lower jaw and teeth', 'M264 245l6 0 2-5 4 5 5-1 2-5 4 4 5-1 2-5 4 4 6-1-3 8-16 5-15-1Z'],
  ], 'One possibility: a long-clawed dinosaur.');
}

function qiupanykus() {
  const body = biped({
    hip: [500, 351],
    rear: 'M-16-7Q19-19 22 10L9 53l47 69-7 45q7 15-1 17H9q-8-5 2-11l20-9 4-39-55-68q-8-11-4-28Z',
    profile: `M141 261Q166 244 194 247Q216 249 226 273Q247 323 277 328
      Q326 333 392 313Q452 297 502 312Q548 322 587 340
      Q708 377 876 305Q797 370 592 372Q546 374 503 390
      Q447 410 384 397Q317 384 279 366Q238 350 204 277Q195 270 176 271
      L120 274Q126 265 141 261Z`,
    near: 'M-19-20Q14-26 19-9Q24 6 11 24l-37 41 40 58-9 46 5 11q2 7-11 7h-53q-9-4 0-11l34-13 8-39-43-54q-8-11 1-22l26-35',
    details: guess('M316 349q17 4 24 14l-4 12q-6 11-18 11l6-12-12 3 11-12-14-7')
      + eye(185, 257) + detail('M124 271l40-6'),
  });
  return card('Qiupanykus', body, [
    ['Tail bones', 'M583 352q13 4 25 7m12 1 22 1m11 0 18-1m11-1 16-2m10-1 14-2', 9],
    ['Back leg and foot', 'M497 364l-34 43m0 12 37 54m-1 10-7 29m-6 7-28 11', 9],
  ]);
}

function pegomastax() {
  const body = biped({
    hip: [522, 388],
    rear: 'M-21-12Q24-25 28 10q2 19-10 41l37 53-7 27q10 8 4 15H7q-7-5 2-11l17-9 3-18-48-44q-15-15-15-35Z',
    profile: `M209 286Q228 251 271 251Q309 251 328 279Q341 301 368 310
      Q431 301 481 325Q533 344 581 379Q695 424 849 397
      Q773 444 586 425Q553 428 506 456Q445 485 389 459Q356 443 340 405
      Q322 369 308 333Q293 316 274 319Q243 344 208 328Q198 329 182 322
      Q189 307 209 286Z`,
    near: 'M-33-27Q11-37 23-4Q31 15 12 41l-31 32 26 43-10 23q6 11-5 13h-61q-8-5 1-12l39-12 5-14-33-35q-13-15-2-31l16-21',
    details: guess('M372 353q25 12 17 30l-31 26q-14 14-29 8l13-10-13 1 14-11 18-18-10-9')
      + guess('M212 290q-18 7-30 32 16 8 26 6l18-13-14-25Z', '#e7dce7')
      + eye(269, 277) + detail('M184 320q18 0 38-6'),
  });
  // Sereno (2012), SAM-PK-K10488: predentary, partial dentaries and postorbital.
  return card('Pegomastax', body, [
    ['Lower jaw pieces', 'M213 316l9-6 9 4-4 9-12 5Zm19 4q15-8 40-12l3 7q-18 14-44 13Z'],
    ['Bone behind the eye', 'M284 269q10-6 21 3l-9 6-3 15-8-5Z'],
  ], 'A small plant-eater with a short beak.');
}

export const drawings = {
  austrocheirus,
  // Gilmore's material and the Smithsonian specimen record list spines and plates; their arrangement is uncertain.
  hoplitosaurus: () => card('Hoplitosaurus', nodosaur(false)
    + guess(plates([[419, 319, 19, 22], [477, 316, 18, 20], [532, 322, 17, 17], [582, 333, 17, 17]])), [
    ['Spikes and plates', 'M290 365q10-15 24-16q28-9 48-42q9 33-13 54q-26 14-59 4Z'
      + plates([[370, 387, 16, 12], [430, 374, 17, 12], [486, 373, 16, 12], [544, 380, 15, 10]])],
    ['Tail bone pieces', 'M653 424l21-2m12-1 17-2m12-2 13-3', 8],
  ], 'We don’t know exactly where the spikes sat.'),
  // The holotype includes over 100 osteoderms; the published tooth-wear study describes a separate right dentary.
  hungarosaurus: () => card('Hungarosaurus', nodosaur(true), [
    ['Armor pieces', plates([[290, 335, 19, 15], [335, 310, 20, 18], [389, 300, 19, 17],
      [444, 299, 20, 16], [499, 306, 19, 15], [553, 313, 17, 14], [599, 335, 15, 12],
      [347, 353, 15, 10], [409, 341, 16, 11], [470, 342, 15, 10], [529, 348, 16, 11], [583, 360, 14, 9]])],
    ['Lower jaw piece', 'M174 403q18 3 45-4', 9],
  ], 'The exact armor pattern is a guess.'),
  eshanosaurus,
  qiupanykus,
  pegomastax,
  // Rauhut (2003) designated a posterior dorsal vertebra as the name-bearing fossil.
  amygdalodon: () => card('Amygdalodon', sauropod(true), [
    ['One bone from the lower back', 'M530 320l3 10q-8 3-7 9q9 9 29 3q5-6-4-11l-3-10Z'],
  ]),
  andesaurus: () => card('Andesaurus', sauropod(false), [
    ['A row of tail bones', 'M628 365l17 5m11 3 17 5m11 2 16 4m11 2 15 3m11 2 12 2m11 1 11 1m10 1 10 1', 9],
    ['Back bones and rib bits', 'M474 325l16-1m13 1 14 1m13 1 13 2m-66 17q8 12 11 29m13-24 10 19', 9],
  ]),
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
  if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-d.mjs <Playwright package directory> [topic IDs]');
  await render(playwrightDir, ids);
}
