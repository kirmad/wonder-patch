import { createRequire } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

// Card and drawing primitives adapted from topic-art-h.mjs.
const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const label = (x, y, value, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" stroke="none" fill="${ink}">${value}</text>`;
const dash = (d, fill) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d, color = gold) => path(d, color, 'stroke-width="4.5"');
const bone = (d, color = gold, w = 9) =>
  path(d, 'none', `stroke-width="${w + 5}"`) + path(d, 'none', `stroke="${color}" stroke-width="${w}"`);
const detail = d => path(d, 'none', 'stroke="#8a6442" stroke-width="4"');
const shift = ([x, y], dx, dy) => [x + dx, y + dy];
const line = (...points) => 'M' + points.map(p => p.join(' ')).join('L');
const atJoint = (joint, dx, dy) => shift(joint, dx, dy).join(' ');

function card(title, art, keys, caption = 'Bright colors show fossils. Dashes show a possible shape.') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
  <rect width="960" height="720" fill="url(#paper)"/>
  ${label(63, 88, title, 58, 800)}${label(66, 136, caption, 28, 540)}
  <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
    ${oval(478, 552, 331, 12, '#e8e0ef', 'stroke="none"')}${art}
    <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
    ${keys.map((key, i) => {
      const x = [100, 492][i];
      return oval(x, 624, 11, 11, [gold, teal][i], 'stroke-width="3.5"') + label(x + 23, 633, key, keys.length === 1 ? 29 : 26, 720);
    }).join('')}
  </g></svg>`;
}

function post([x, y], [u, v], w, fill) {
  const narrow = w * .48;
  return dash(`M${x-w} ${y}Q${x-w-4} ${y+42} ${u-narrow} ${v-12}
    Q${u-43} ${v-7} ${u-39} ${v+7}Q${u-12} ${v+17} ${u+20} ${v+10}
    Q${u+24} ${v+5} ${u+narrow} ${v-10}Q${u+24} ${y+48} ${x+w} ${y}
    Q${x+6} ${y-24} ${x-w} ${y}Z`, fill);
}

function farPost(root, end, w) {
  const [x, y] = shift(root, 22, -12);
  const [u, v] = shift(end, 57, -12);
  return dash(`M${x-w} ${y}Q${x-21} ${y+53} ${u-20} ${v-16}
    L${u-25} ${v-4}Q${u-29} ${v+13} ${u+15} ${v+9}
    Q${u+24} ${v+8} ${u+19} ${v-5}Q${u+11} ${y+47} ${x+w} ${y}Z`, '#e2d9e5');
}

function quad(p, art) {
  const { head, trunk, shoulder, hip, fore, hind, color, w, face } = p;
  return farPost(shoulder, fore, w - 4) + farPost(hip, hind, w + 1)
    + dash(head + trunk, color) + post(shoulder, fore, w, color) + post(hip, hind, w + 5, color)
    + path(face[2], 'none', `stroke="${edge}" stroke-width="3.8" stroke-dasharray="5 6"`)
    + oval(face[0], face[1], 5, 5, edge, 'stroke="none"') + art(p);
}

function shape(p) {
  const [x, y] = p.n;
  const noses = {
    round: `M${x+7} ${y+6}q-12 0-21-2q-20-9-10-24q27-22 61-15q18 4 30 23`,
    flat: `M${x+9} ${y+11}q-28 10-40-5q-9-16 22-31q30-16 56-2q13 5 21 16`,
    blunt: `M${x+10} ${y+11}q-27 8-53 1l-4-20q5-19 29-27q34-8 48 15l16 17`,
    high: `M${x+11} ${y+11}q-22 8-37-4l2-17q9-28 39-27q33-1 49 31`,
  };
  return { w: 27, ...p, head: noses[p.head ?? 'round'],
    face: p.face ?? [x + 22, y - 15, `M${x - (p.head === 'blunt' ? 41 : 26)} ${y+2}q19 6 38 1`] };
}

const silhouettes = {
  caieiria: shape({ n:[174,269], shoulder:[380,405], hip:[597,398], fore:[367,530], hind:[589,530], w:28, color:'#dce2d5',
    trunk:'C257 270 286 355 379 346Q476 315 595 353Q668 381 715 377Q819 369 882 345Q826 397 696 410Q654 409 628 414Q528 479 399 454Q326 442 280 395Q218 321 181 275Z' }),
  cathartesaura: shape({ n:[147,354], head:'flat', shoulder:[359,416], hip:[553,418], fore:[354,529], hind:[547,529], w:24, color:'#ddd9e8',
    trunk:'C252 343 294 351 330 349Q390 312 469 319Q545 324 598 367Q669 399 739 421Q815 448 901 427Q848 469 750 453Q679 444 613 421Q548 471 404 458Q326 455 274 416Q199 373 156 365Z' }),
  cedarosaurus: shape({ n:[203,209], head:'high', shoulder:[423,349], hip:[616,413], fore:[411,529], hind:[626,529], w:24, color:'#e3ddcd',
    trunk:'C302 207 314 285 384 291Q451 292 508 331Q584 388 655 412Q727 439 890 446Q794 469 651 448Q544 480 432 414Q354 384 320 328Q274 255 214 220Z' }),
  cetiosauriscus: shape({ n:[155,313], head:'flat', shoulder:[363,408], hip:[563,405], fore:[360,530], hind:[570,530], w:26, color:'#d9e2e7',
    trunk:'C241 306 280 342 348 350Q446 317 557 350Q616 375 676 396Q784 428 884 413Q828 451 735 447Q670 447 607 426Q520 480 385 452Q318 435 273 394Q216 344 164 324Z' }),
  chebsaurus: shape({ n:[208,285], head:'blunt', shoulder:[398,412], hip:[609,400], fore:[400,529], hind:[610,529], w:28, color:'#e6dbcf',
    trunk:'C304 278 316 355 393 354Q486 320 605 352Q685 377 714 406Q782 435 868 420Q804 465 706 440Q676 430 651 427Q528 480 414 457Q328 452 287 390Q251 335 218 296Z' }),
  dongyangosaurus: shape({ n:[156,271], head:'high', shoulder:[385,401], hip:[612,403], fore:[365,528], hind:[613,529], w:31, color:'#d9e2df',
    trunk:'C248 269 266 326 348 342Q452 325 572 344Q657 356 703 405Q770 445 891 416Q835 468 721 444Q686 434 664 426Q555 483 422 465Q332 459 281 398Q205 312 167 282Z' }),
  dyslocosaurus: shape({ n:[176,355], head:'flat', shoulder:[365,413], hip:[550,416], fore:[351,529], hind:[545,529], w:26, color:'#e0dce9',
    trunk:'C254 343 275 318 315 330Q365 335 415 319Q512 301 585 363Q674 413 764 419Q837 429 892 408Q872 440 801 447Q707 450 599 424Q494 478 377 457Q308 451 269 405Q225 371 185 366Z' }),
  elaltitan: shape({ n:[157,248], head:'blunt', shoulder:[393,402], hip:[630,412], fore:[386,529], hind:[636,529], w:33, color:'#e4d9e5',
    trunk:'C257 243 282 338 364 339Q506 301 633 359Q689 384 732 410Q805 446 888 432Q832 462 741 449Q696 441 678 435Q549 499 418 479Q326 472 282 403Q213 298 167 259Z' }),
  tangvayosaurus: shape({ n:[157,231], shoulder:[388,403], hip:[585,411], fore:[382,529], hind:[580,529], w:25, color:'#d9e3d7',
    trunk:'C253 222 268 331 364 345Q474 322 590 364Q653 395 705 399Q813 406 890 378Q845 431 715 438Q666 438 625 426Q503 482 405 455Q326 439 286 383Q210 254 164 237Z' }),
  tastavinsaurus: shape({ n:[191,251], head:'high', shoulder:[403,365], hip:[620,403], fore:[391,529], hind:[613,530], w:28, color:'#e3decf',
    trunk:'C292 241 296 298 368 309Q455 292 549 330Q616 355 657 380Q737 420 885 408Q812 446 688 433Q644 465 493 454Q392 446 337 390Q268 297 202 262Z' }),
  tazoudasaurus: shape({ n:[185,300], head:'blunt', shoulder:[401,399], hip:[602,399], fore:[384,529], hind:[603,529], w:29, color:'#e6dacf',
    trunk:'C267 302 290 362 361 356Q446 328 545 334Q655 351 686 397Q745 455 872 453Q791 477 699 442Q671 429 646 422Q559 459 413 451Q341 446 288 398Q237 341 195 311Z' }),
  tienshanosaurus: shape({ n:[129,216], head:'flat', shoulder:[448,416], hip:[618,407], fore:[438,530], hind:[621,529], w:26, color:'#e1dceb',
    trunk:'C200 198 246 207 298 262C349 315 383 370 439 363Q515 331 606 359Q658 376 706 413Q791 459 886 442Q809 486 712 457Q676 448 653 432Q552 487 454 456Q377 434 325 361C271 283 218 236 138 227Z' }),
  tornieria: shape({ n:[117,305], head:'flat', shoulder:[363,418], hip:[541,408], fore:[357,529], hind:[545,529], w:23, color:'#d9dfe9',
    trunk:'C207 301 263 315 341 353Q414 322 523 343Q573 350 620 373Q742 415 797 432Q863 448 906 419Q889 458 826 457Q748 456 629 417Q599 408 574 413Q487 467 386 459Q307 448 253 389Q166 322 126 316Z' }),
  uberabatitan: shape({ n:[174,221], head:'high', shoulder:[402,393], hip:[609,409], fore:[396,529], hind:[601,529], w:31, color:'#dce0d1',
    trunk:'C274 232 284 326 367 333Q483 305 619 357Q678 383 734 394Q821 406 884 378Q843 449 737 437Q695 434 659 427Q550 488 423 471Q341 459 297 406Q234 316 185 232Z' }),
  uriash: shape({ n:[164,295], head:'blunt', shoulder:[386,411], hip:[611,415], fore:[370,530], hind:[609,530], w:33, color:'#ded9e7',
    trunk:'C253 280 281 346 356 353Q471 314 612 364Q682 398 740 419Q822 444 885 405Q852 453 751 455Q700 448 654 436Q549 492 401 470Q326 456 277 403Q218 341 174 306Z' }),
  utetitan: shape({ n:[169,246], shoulder:[381,393], hip:[600,417], fore:[374,529], hind:[599,529], w:29, color:'#d8e3dd',
    trunk:'C267 237 281 323 352 333Q449 316 552 345Q623 365 678 395Q798 445 895 432Q817 473 698 445Q656 437 635 433Q540 488 420 461Q326 439 280 377Q208 274 176 252Z' }),
};

function vertebra(x, y, scale, angle, color, form) {
  const parts = {
    regular: 'M-16 3q5-7 12-6l1-8q3-5 8-2l4 11 9 4-1 8q-15 5-32 0Z',
    centrum: 'M-16-5q16-3 32 0v13q-16 5-32 0Z',
    wing: 'M-17 4l-6-6 15 1 7-4 5-11 7 2-1 13 12 3-5 6v4q-19 4-33 0Z',
    hollow: 'M-17 0l10-3 2-9 10-1 3 11 10 2-1 11q-17 6-34 0Z',
  };
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">`
    + fossil(parts[form], color)
    + (form === 'hollow' ? path('M-11 5Q0-2 11 5Q0 13-11 5Z', '#fff8ed', 'stroke-width="2.8"') : '') + '</g>';
}

const chain = (points, color = gold, form = 'regular') =>
  points.map(([x, y, s, a = 0]) => vertebra(x, y, s, a, color, form)).join('');

function tail(count, start, end, bend, scale, color = gold, form = 'regular') {
  return chain(Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const angle = Math.atan2(end[1] - start[1] + bend * Math.PI * Math.cos(Math.PI*t), end[0] - start[0]);
    return [start[0] + t * (end[0] - start[0]),
      start[1] + t * (end[1] - start[1]) + bend * Math.sin(Math.PI*t),
      scale * (1 - .54*t), angle * 180 / Math.PI];
  }), color, form);
}

const hipBone = ([x, y], color = teal) => fossil(
  `M${x-44} ${y-18}q36-25 76-12l-4 17-20 11-5 30-16 5-3-33-27 2Z`, color);
const blade = (shoulder, color = gold) => fossil(
  `M${atJoint(shoulder,-13,3)}q12-28 48-36l42-6 4 12-39 12-39 28-16-1Z`, color);
const upper = (joint, dx, dy, color = gold, w = 14) =>
  bone(line(shift(joint, 0, 2), shift(joint, dx, dy)), color, w);
const foot = ([x, y], color = gold) => bone(`M${x+1} ${y-12}l-19 10m24-8-10 10m15-8-6 9`, color, 5);
const spoon = (x, y, color, direction = 1) => fossil(
  `M${x-3} ${y}q-3 ${5*direction} 0 ${8*direction}q4 ${3*direction} 7 0q3 ${-3*direction} 0 ${-8*direction}Z`, color);

function drawing(id, name, title, keys, evidence, caption) {
  return { id, title: `${name} — ${title}`, svg: () =>
    card(name, silhouettes[id] ? quad(silhouettes[id], evidence) : evidence(), keys, caption) };
}

const batches = {
  'dinosaurs-d4-02': [
    drawing('caieiria', 'Caieiria', 'Ten bones from the tail', ['Ten tail bones'], () =>
      tail(10, [626,387], [789,389], 5, .57, gold, 'wing')),
    drawing('cardiodon', 'Cardiodon', 'A heart-shaped tooth', ['Wrinkled tooth crown'], () =>
      fossil('M417 471l-7-43q-43-7-61-35q-16-31 5-69q16-29 52-58q45-36 94-70q10-8 21 1q12 52 46 103q29 45 28 75q-3 39-55 50q-33 7-65 2l-4 43-16 8-18-5Z')
      + detail('M410 428q29 3 65-1m-110-79q-8 37 42 61m-19-91q-15 52 37 81m-11-110q-15 49 28 104m3-132q-16 63 13 126m13-144q-9 62 4 144m22-156q-4 60 17 95q14 31-19 63m32-102q-5 29 11 58q15 33-24 49m52-69q13 21-9 48'),
      'One lost tooth gave Cardiodon its name.'),
    drawing('cathartesaura', 'Cathartesaura', 'An air-filled neck bone and other clues', ['Neck bone with hollows', 'Tail and thigh bones'], ({ hip }) =>
      chain([[309,375,1.05,16]], gold, 'hollow')
      + chain([[614,395,.76,17],[686,418,.54,15]], teal) + upper(hip,-8,57,teal,17)),
    drawing('cedarosaurus', 'Cedarosaurus', 'A cluster of stones and slim front-leg bones', ['Front leg and tail bones', 'Stones found by the belly'], ({ fore }) =>
      bone(line([413,420],shift(fore,-7,-13)) + line([424,424],shift(fore,2,-13)),gold,7)
      + [[500,426,9,7],[519,431,8,6],[536,429,6,6],[511,444,7,6],[528,443,8,6],[545,439,6,5],[541,450,5,4]]
        .map(([x,y,rx,ry]) => oval(x,y,rx,ry,teal,'stroke-width="3"')).join('')
      + chain([[659,428,.59,13],[684,436,.54,11],[706,441,.47,7]],gold,'wing'),
      'Bright colors show finds. Dashes show a possible shape.'),
    drawing('cetiosauriscus', 'Cetiosauriscus', 'Bones from the legs, hips and tail', ['Leg bones', 'Hip and tail bones'], ({ shoulder, fore, hip, hind }) =>
      upper(shoulder,0,59) + bone(line([363,477],shift(fore,1,-15)),gold,8)
      + upper(hip,4,72) + bone(line([567,486],shift(hind,0,-11)),gold,10) + foot(hind)
      + hipBone(hip) + tail(12,[615,399],[807,431],11,.6,teal)),
  ],
  'dinosaurs-d4-03': [
    drawing('chebsaurus', 'Chebsaurus', 'Spoon-shaped teeth and pieces of the neck', ['Skull pieces and teeth', 'Pieces of neck bones'], () =>
      fossil('M206 285q20 4 36-2l12 2-11 11-16 3-22-4Z')
      + fossil('M243 265l12 4 8 8-13 5-11-5Z')
      + [173,184,195].map(x => spoon(x,288,gold,-1)).join('')
      + chain([[273,300,.58,17],[290,312,.6,28],[307,325,.64,33],[325,340,.66,31],[345,352,.69,26],[367,360,.7,15]],teal,'centrum')),
  ],
  'dinosaurs-d4-04': [
    drawing('dongyangosaurus', 'Dongyangosaurus', 'Hollow back bones and a complete pelvis', ['Back bones with hollows', 'Hip, spine and tail bones'], ({ hip }) =>
      hipBone(hip) + chain(Array.from({ length:10 }, (_, i) => [381 + i*18, 359 + 10*(i/9)**2, .52, i*.8]),gold,'hollow')
      + fossil('M557 365q31-5 65 5l-2 12q-37-9-63-3Z',teal)
      + path('M567 367v10m10-10v10m11-9v11m10-10v11m11-9v11','none','stroke-width="2.8"')
      + chain([[640,380,.57,17],[662,389,.57,23]],teal)),
    drawing('duriatitan', 'Duriatitan', 'One piece of the left upper arm bone', ['Upper arm bone with a ridge'], () =>
      fossil('M380 238l21-26 22 8 22-19q39-10 72 3l47 27-8 20-25 7q-16 57-16 106q0 51 31 119l-10 24-30 13-26-5-28 4-26-14q-13-13-3-32q18-52 9-103q-2-19-12-36l-30-19-14-34 10-30Z')
      + detail('M401 220l2 38q18 12 30 31l-2 25q26 26 40 57m-18-129q42-14 77 1m-34 30q-20 80-1 150m-49 49q39-20 73 12'),
      'Only part of the left upper arm bone was found.'),
    drawing('dyslocosaurus', 'Dyslocosaurus', 'Incomplete bones from the legs and one foot', ['Ends of leg bones', 'Bones from one foot'], ({ fore, hip, hind }) =>
      bone(line(shift(fore,-5,-36),shift(fore,-7,-15)) + line(shift(fore,5,-33),shift(fore,3,-16)),gold,6)
      + bone(line(hip,shift(hip,-3,18)) + line(shift(hind,0,-34),shift(hind,-1,-15)),gold,9)
      + foot(hind,teal)),
    drawing('dzharatitanis', 'Dzharatitanis', 'One bone from near the base of the tail', ['One tail bone'], () =>
      fossil('M268 358q23-18 81-11l49-13 31-44 9-49-9-25 24-35 33 10 41-8 16 27-8 31-16 28 21 51 51 19 77-6 24 18-28 33-78 14-46 13q23 25 19 63q-7 40-41 51q-50 19-99-5q-29-14-30-52q0-28 18-49l-28-20-57-16-37-4Z')
      + detail('M453 207q17 44-4 105l-39 50m104-153q-5 59-37 101l-17 72m-157-21q64 2 101 32m256-36q-70 7-119 36')
      + fossil('M417 454q29-32 77-27q46 3 55 36q4 30-34 40q-52 16-87-10q-17-12-11-39Z','#f4b754')
      + detail('M438 463q22-19 55-17q22 1 38 18'),
      'This one bone probably came from the base of the tail.'),
    drawing('elaltitan', 'Elaltitan', 'Front-leg bones, part of a thigh and a possible heel bone', ['Front leg and part of thigh', 'Possible heel bone'], ({ shoulder, hip, fore, hind }) =>
      blade(shoulder) + upper(shoulder,-4,64,gold,17)
      + bone(line([382,473],shift(fore,-8,-14)) + line([394,476],shift(fore,3,-14)),gold,8)
      + upper(hip,3,33,gold,16)
      + fossil(`M${atJoint(hind,2,-14)}q6-10 14-5l3 7-5 6-11-1Z`,teal)),
  ],
  'dinosaurs-d5-02': [
    drawing('tangvayosaurus', 'Tangvayosaurus', 'A long stretch of tail and bones from two finds', ['Tail, neck and back leg', 'Part of an upper arm'], ({ shoulder, hip, hind }) =>
      tail(38,[613,396],[825,411],14,.33)
      + chain([[314,348,.83,37]]) + upper(hip,-3,66,gold,14)
      + bone(line([582,484],shift(hind,1,-13)),gold,9)
      + bone(line(shift(shoulder,-1,48),shift(shoulder,-2,69)),teal,14)),
    drawing('tastavinsaurus', 'Tastavinsaurus', 'A short shin beside a long thigh', ['Long thigh and short shin', 'Hip and tail bones'], ({ hip, hind }) =>
      hipBone(hip) + tail(25,[643,399],[818,422],12,.31,teal)
      + upper(hip,-6,76,gold,17) + bone(line([614,480],shift(hind,0,-9)),gold,13)),
    drawing('tazoudasaurus', 'Tazoudasaurus', 'A lower jaw with spoon-shaped teeth', ['Lower jaw and wide teeth', 'Neck bones'], () =>
      fossil('M144 305q24 4 52-3l30-10 9 5-5 9q-43 20-83 12Z')
      + [150,160,170,180,190,200].map((x,i) => spoon(x,305-i*.65,gold,-1)).join('')
      + chain([[264,333,.63,24],[286,346,.67,28],[308,361,.77,29],[333,375,.81,23]],teal)),
  ],
  'dinosaurs-d5-03': [
    drawing('tienshanosaurus', 'Tienshanosaurus', 'Spine and shoulder bones, but no skull', ['Spine bones', 'Shoulder and hip pieces'], ({ shoulder, hip }) =>
      chain([[244,237,.67,24],[278,257,.69,35],[314,288,.73,42],[457,378,.76,-8],[488,370,.76,-5],[518,366,.76,2]])
      + blade(shoulder,teal) + hipBone(hip)),
    drawing('tornieria', 'Tornieria', 'A skull fragment and bones from the neck and tail', ['Part of the skull', 'Neck and tail bones'], () =>
      fossil('M134 283q21-8 36 6l-3 15-13 6-19-9Z')
      + chain([[197,314,.65,14],[222,324,.71,18],[250,337,.77,20],[278,350,.78,23]],teal)
      + tail(15,[583,387],[806,442],12,.57,teal)),
    drawing('uberabatitan', 'Uberabatitan', 'Neck bones and lower leg bones from several animals', ['Neck bones', 'Shin bones that fit together'], ({ hind }) =>
      chain([[250,281,.55,46],[269,305,.6,50],[290,329,.69,43],[313,349,.73,31],[342,360,.77,15]])
      + bone(`M593 465q-6 10 2 19l-3 10L${atJoint(hind,-6,-12)}M610 466l-3 15-7 4 4 10L${atJoint(hind,5,-12)}`,teal,9)),
    drawing('uriash', 'Uriash', 'Tail, leg and foot bones from one dinosaur', ['Tail bones', 'Upper leg and foot bones'], ({ shoulder, hip, hind }) =>
      chain([[650,400,.9,16],[684,412,.78,19],[715,424,.68,15],[742,433,.62,10]])
      + upper(shoulder,-11,64,teal,18) + upper(hip,-1,63,teal,18)
      + bone(line(shift(hind,0,-12),shift(hind,-18,0)),teal,8)),
    drawing('utetitan', 'Utetitan', 'Thirty tail bones, a shoulder blade and a front leg', ['Thirty tail bones', 'Shoulder and front leg'], ({ shoulder, fore }) =>
      tail(30,[620,408],[835,447],16,.39)
      + blade(shoulder,teal) + upper(shoulder,-4,62,teal,16)
      + bone(line([370,462],shift(fore,-8,-17)) + line([381,463],shift(fore,3,-17)),teal,8)
      + bone(`M${atJoint(fore,-9,-10)}l-2 10m8-10-1 10m8-10v10`,teal,4)),
  ],
};

async function render(playwrightDir) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const { id, svg } of Object.values(batches).flat()) {
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${svg()}`);
      const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
        const { x, y, width, height } = node.getBBox();
        return x < 55 || x + width > (nodes.length === 4 && y > 589 && x < 490 ? 473 : 895) || y + height > 660;
      }).map(node => node.textContent));
      if (overflow.length) throw new Error(`Text exceeds its card area: ${id}: ${overflow.join('; ')}`);
      writeText(at('images', 'topics', `${id}-i.png`), await page.screenshot());
    }
  } finally {
    await browser.close();
  }
}

function installPictures() {
  for (const [batch, drawings] of Object.entries(batches)) {
    const file = at('pipeline', 'pictures', `${batch}.json`);
    const raw = readFileSync(file, 'utf8');
    const pictures = JSON.parse(raw.replace(/^\uFEFF/, ''));
    let changed = false;
    for (const { id, title } of drawings) {
      const src = `images/topics/${id}-i.png`;
      if (!statSync(at(src)).size) throw new Error(`Empty illustration: ${src}`);
      if (pictures[id]?.src === src) continue;
      if (!pictures[id]?.none) throw new Error(`A picture is already assigned to ${id}; leaving ${batch} alone`);
      pictures[id] = { src, title, artist: 'Wonder Patch', license: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'Made for Wonder Patch', kind: 'drawing' };
      changed = true;
    }
    if (changed) {
      const next = (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(pictures, null, 2) + (raw.endsWith('\n') ? '\n' : '');
      writeText(file, raw.includes('\r\n') ? next.replace(/\n/g, '\r\n') : next);
    }
  }
}

const [mode, ...rest] = process.argv.slice(2);
if (!mode || rest.length) throw new Error('Usage: node scripts\\topic-art-i.mjs <Playwright package directory | --apply>');
if (mode === '--apply') installPictures();
else await render(mode);
