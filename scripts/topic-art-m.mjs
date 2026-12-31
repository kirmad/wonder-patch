import { createRequire } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

// Card styling and basic SVG primitives from topic-art-k.mjs.
const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const label = (x, y, value, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" stroke="none" fill="${ink}">${value}</text>`;
const dash = (d, fill) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d, color = gold) => path(d, color, 'stroke-width="4"');
const detail = (d, color = '#8a6442', w = 4) => path(d, 'none', `stroke="${color}" stroke-width="${w}"`);
const pocket = (d, color = '#c18a46') => path(d, color, 'stroke-width="2.6"');
const placed = (x, y, a, content, sx = 1, sy = sx) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${sx} ${sy})">${content}</g>`;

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

function leg([x, y, u, v, w, bend = 0], color) {
  const len = v-y;
  return dash(`M${x-w} ${y}C${x-w-4} ${y+len*.35} ${u-w*.67+bend} ${v-len*.39} ${u-w*.57} ${v-15}
    Q${u-w-12} ${v-8} ${u-w-12} ${v+1}Q${u-w-11} ${v+10} ${u+7} ${v+9}
    Q${u+w*.65} ${v+8} ${u+w*.57} ${v-10}C${u+w*.6+bend} ${v-len*.4} ${x+w*.84} ${y+len*.37} ${x+w} ${y}
    Q${x+4} ${y-16} ${x-w} ${y}Z`, color);
}

const poses = {
  katepensaurus: ['#d9e3da', [118,284,'M92 297q16 4 33-1'], [385,409,377,530,27], [575,404,584,530,32], 53,
    'M139 283C209 280 260 316 312 334Q352 348 379 338C454 306 522 314 586 348Q637 378 690 414C766 459 836 453 910 423Q875 464 809 473C730 480 664 445 625 431Q501 486 390 452C328 438 310 404 263 369C217 335 179 308 127 306Q105 313 88 300Q78 290 94 280Q118 266 139 283Z'],
  lamplughsaura: ['#e7d9cc', [172,256,'M135 271q20 4 40-2'], [397,414,379,530,35,-6], [585,391,592,530,45,11], 65,
    'M197 253C268 266 278 322 342 342Q370 348 399 334C485 298 559 313 623 353C673 384 713 434 779 452Q827 464 897 449Q854 485 790 482C715 478 674 441 633 422Q598 461 540 469C462 489 383 473 346 442Q304 416 269 361C228 303 209 282 177 281Q146 289 128 276Q117 264 134 251Q160 230 186 243Z'],
  leinkupal: ['#dcdcea', [102,307,'M74 321q16 3 35-2'], [403,414,393,530,23], [556,407,568,530,31], 49,
    'M127 307C188 286 259 315 326 343Q356 355 388 349C448 326 525 330 570 356C627 384 671 421 722 443C804 481 867 442 923 412Q909 454 859 477C804 501 751 489 683 458Q631 435 602 426C531 469 447 468 403 450Q340 427 289 394C221 350 171 329 116 331Q93 338 73 325Q60 315 76 304Q101 288 121 300Z'],
  lessemsaurus: ['#e9dcc6', [220,241,'M186 257q18 5 41-2'], [425,416,404,530,41,-12], [628,397,628,530,47,10], 61,
    'M244 240C291 258 306 311 364 331Q395 343 431 320C508 294 594 305 654 352C723 408 785 452 895 451Q837 478 779 469Q700 460 668 422C601 481 490 492 418 468C346 452 308 416 279 352Q250 291 229 267Q200 277 181 261Q170 249 187 237Q212 219 235 231Z'],
  lirainosaurus: ['#e1d8e8', [187,263,'M163 276q12 4 29-1'], [401,412,394,530,23], [580,416,584,530,28], 48,
    'M211 265C258 277 270 331 330 354Q356 366 385 355C456 329 544 348 604 379C667 412 722 423 789 402Q768 439 712 445Q657 452 620 431C561 467 464 470 407 453Q353 443 318 413C276 372 248 306 200 287Q178 294 159 280Q149 270 165 258Q184 243 205 255Z'],
  liubangosaurus: ['#d9e5e9', [139,238,'M111 250q15 4 32-1'], [429,403,417,530,33], [656,410,660,530,38], 56,
    'M167 234C241 233 284 297 354 328Q390 345 426 330C493 306 585 321 652 355C721 392 778 444 897 435Q849 472 781 465Q726 461 687 435C623 486 507 486 426 453C365 431 339 396 294 351C240 297 194 263 151 262Q130 269 106 255Q95 244 112 233Q134 217 159 228Z'],
  gobititan: ['#e6d9cd', [180,225,'M155 238q15 3 30-2'], [419,396,406,530,32], [602,404,609,530,34], 51,
    'M205 229C271 244 280 309 344 327Q375 339 411 324C486 299 566 325 619 361C662 389 701 421 745 420Q826 422 906 362Q876 421 813 441Q730 469 651 426C586 480 482 481 418 454C343 429 315 387 291 339C256 273 227 254 192 247Q171 254 152 240Q142 229 159 217Q178 202 198 220Z'],
  gongxianosaurus: ['#ddd9eb', [173,316,'M137 332q20 4 43-2'], [384,436,371,530,32,-4], [574,394,580,530,44,12], 57,
    'M201 316C252 326 286 363 334 372Q365 380 406 354C474 310 557 314 611 351Q671 396 723 423C776 449 822 438 874 415Q856 456 792 469Q725 480 625 429C573 474 489 485 410 474C346 467 306 432 266 395Q221 353 181 342Q154 352 132 336Q118 324 138 311Q162 293 189 304Z'],
  ibirania: ['#dce7d4', [304,311,'M280 325q14 4 28 0'], [438,448,430,530,24], [597,449,597,530,30], 42,
    'M329 315C365 324 367 374 421 389C476 366 545 375 590 398Q631 417 663 442Q718 471 779 444Q759 474 711 480Q669 488 633 469C568 505 497 507 441 486Q388 473 365 428C337 378 330 344 315 337Q291 344 275 329Q264 315 282 304Q304 287 325 306Z'],
  ingentia: ['#e4d7e5', [239,220,'M201 238q19 4 42-2'], [421,409,407,530,38,10], [609,397,619,530,43,9], 62,
    'M266 219C322 222 313 293 368 317Q393 329 429 312C503 281 584 306 637 347C689 393 745 421 806 427Q845 430 885 412Q865 448 809 459Q731 470 658 423C590 473 492 484 422 463Q347 441 310 380C273 320 283 267 249 248Q222 259 197 243Q184 230 202 216Q229 195 253 209Z'],
  itapeuasaurus: ['#d3e2e8', [120,293,'M94 306q15 4 30-2'], [365,413,357,530,26], [537,403,548,530,30], 46,
    'M142 292C206 299 260 337 319 340Q343 343 365 328C426 280 506 288 563 332Q622 373 676 408C755 457 846 467 918 447Q882 483 822 485Q732 487 651 447Q608 427 586 422C513 465 431 470 370 451Q304 435 263 393C223 354 175 326 130 315Q107 323 89 309Q80 296 96 286Q119 273 142 292Z'],
  kaijutitan: ['#e2d9e8', [241,182,'M211 199q17 4 36-2'], [455,369,444,530,40], [659,414,660,530,41], 65,
    'M266 182C333 185 323 264 388 287Q419 300 456 284C534 278 607 313 664 359Q725 404 772 417Q841 438 905 412Q870 455 812 461Q739 466 696 432C614 486 510 480 453 454C378 422 333 367 311 304C292 251 280 216 252 208Q223 221 206 205Q195 192 211 178Q233 159 255 173Z'],
  ligabuesaurus: ['#dce6d9', [137,230,'M104 244q19 4 38-1'], [476,381,462,530,37], [662,410,670,530,41], 59,
    'M164 229C243 226 319 285 379 310Q425 326 470 309C541 289 615 316 669 352C723 387 775 454 897 458Q847 481 783 470Q740 462 699 436C636 478 537 475 477 449C411 429 365 389 312 345C253 296 189 261 149 255Q125 265 101 248Q90 236 107 224Q129 208 155 219Z'],
};

function quad(id, evidence) {
  const [color, [eyeX, eyeY, mouth], fore, hind, step, outline] = poses[id];
  const far = ([x, y, u, v, w, bend]) => [x+step-11, y-13, u+step, v-16, w-6, bend];
  return leg(far(fore), '#d9cfdf') + leg(far(hind), '#d9cfdf') + dash(outline, color)
    + leg(fore, color) + leg(hind, color) + detail(mouth, edge, 3.6)
    + oval(eyeX, eyeY, 5, 5, edge, 'stroke="none"') + evidence();
}

const shapes = {
  neck: 'M-17 1q2-6 7-5l11-2 6-5 5 1 4 7 3 2-1 7q-20 1-35 2Z',
  fork: 'M-20 1l8-5 5-7 6 1 4 8 4-10 6-1 4 9 5 4-1 9q-21 6-40 1Z',
  back: 'M-15 2l6-3 3-8 2-10 8-1 4 12 7 5 1 11q-15 4-31 0Z',
  arch: 'M-19 6l5-8 8-4 3-14 8-2 4 12 10 5 2 7-7 4-8-4-7 6-7-2-7 4Z',
  tail: 'M-14 1l5-3 2-6 8-2 5 7 7 2q10 6 0 12q-15 2-27 0q5-6 0-10Z',
  spur: 'M-16 0l6-3 3-10-5-7 12 4 5 10 10 5 2 10q-15 4-32 0Z',
  chip: 'M-15 1l6-5 5 2 3-7 6 5 6-1 4 8-2 6-13 2-13-3Z',
};
const chain = (points, color = gold, form = 'tail') => points.map(([x, y, s, a = 0, stretch = 1]) =>
  placed(x, y, a, fossil(shapes[form], color), s*stretch, s)).join('');
const series = (count, x, y, dx, dy, curve, s, end, stretch = 1) =>
  Array.from({ length: count }, (_, i) => {
    const t = i/(count-1);
    return [x+dx*t, y+dy*t+curve*Math.sin(Math.PI*t), s+(end-s)*t,
      Math.atan2(dy+curve*Math.PI*Math.cos(Math.PI*t), dx)*180/Math.PI, stretch];
  });
function longBone(x, y, length, breadth, color = gold, a = 0) {
  return placed(x, y, a, fossil(`M${-breadth} 3Q0-8 ${breadth} 1Q${breadth+1} ${length*.16} ${breadth*.63} ${length*.29}
    Q${breadth*.29} ${length*.53} ${breadth*.48} ${length*.79}Q${breadth*.85} ${length*.91} ${breadth*.7} ${length}
    Q0 ${length+6} ${-breadth*.69} ${length}Q${-breadth*.83} ${length*.9} ${-breadth*.48} ${length*.8}
    Q${-breadth*.34} ${length*.51} ${-breadth*.78} ${length*.28}Q${-breadth-3} ${length*.14} ${-breadth} 3Z`, color));
}
const ribs = (x, y, n, color) => Array.from({ length: n }, (_, i) =>
  `<g>${detail(`M${x+i*23} ${y+i%2*4}q-13 13 ${-4+i*2} ${39-i%2*8}`, ink, 10)}${detail(`M${x+i*23} ${y+i%2*4}q-13 13 ${-4+i*2} ${39-i%2*8}`, color, 5)}</g>`).join('');
const toeFan = (x, y) => fossil(`M${x} ${y}q11-10 26-9l2 9-27 6Z`, teal)
  + Array.from({length: 5}, (_, i) =>
    placed(x+i*6, y+(i%2)*2-i*.7, 42+i*9,
      fossil('M-2 0q3-2 5 0l-1 11q-2 3-5 0Z', teal), 1, 1-i*.11)).join('');

const drawings = {
  // Gomani (2005), Mal-175 and referred isolated teeth.
  karongasaurus: ['d4-08', 'Karongasaurus', 'A curved lower jaw piece and slender teeth', ['Lower jaw piece', 'Thin, loose teeth'], () =>
    fossil('M208 408Q221 346 267 315Q315 287 391 300L486 324q38 8 68-3l11 22-18 17 10 18-21 17q-56 26-119 11q-96-25-152 25l-25 17-28-13Z')
    + fossil('M222 407Q255 359 305 347Q363 329 430 360l49 15q-34 7-77-5q-92-21-146 36l-24 23Z','#edb557')
    + detail('M253 371q44-51 112-48m91 25q55 21 91-2m-287 78q55-54 119-36')
    + Array.from({length: 12}, (_, i) => oval(242+i*14, 397-55*Math.sin(i/15*Math.PI), 4, 7, '#aa743d', 'stroke-width="2"')).join('')
    + [[625,411,15,1],[687,422,0,.91],[738,437,-15,.81]].map(([x,y,a,s]) => placed(x,y,a,
      fossil('M-14 3Q-18-32-13-68q2-30 12-55q15 9 18 42l-2 79q-13 12-29 5Z',teal)
      + detail('M-6-4q-3-69 7-104m-11 38 24-19','#3f858d'),s)).join(''),
    'Only part of the lower jaw and loose teeth were found.'],
  // Ibiricu et al. (2013, 2015, 2020); select the vertebrae with well-established positions.
  katepensaurus: ['d4-08', 'Katepensaurus', 'Neck, back and tail bones, including back bones with holes', ['Back bones with holes', 'Neck and tail pieces'], () =>
    [[408,354,.9],[445,346,1],[484,346,1.05]].map(([x,y,s]) => placed(x,y,0,
      fossil('M-19 4l8-6 4-9 2-9 8-2 5 11 13 3 3 9-10 3 1 8q-16 5-33 0Z')
      + oval(14,-2,5,4,'#625971','stroke-width="1.7"'),s)).join('')
    + chain([[168,300,.54,8],[195,306,.57,11],[279,347,.65,26,1.15]],teal,'neck')
    + chain([[627,392,.74,28],[660,410,.59,26]],teal,'chip')],
  // Kutty et al. (2007); selected caudals and limb bones from multiple partial skeletons.
  lamplughsaura: ['d4-08', 'Lamplughsaura', 'Tail bones with points and sturdy leg bones', ['Pointed tail bones', 'Front and back leg bones'], () =>
    chain([[642,389,.97,28],[678,418,.83,33],[710,437,.75,24],[739,449,.62,16]],gold,'spur')
    + longBone(397,415,56,15,teal,7) + longBone(389,476,43,9,teal,10)
    + longBone(585,398,77,18,teal,-3) + longBone(590,482,37,11,teal,-2),
    'Dashes show a possible shape. Bones came from several finds.'],
  // Gallina & Otero (2015), the right tibia and fibula of the lectotype.
  laplatasaurus: ['d4-08', 'Laplatasaurus', 'Two bones from the right lower leg', ['Shin bone', 'Thin outer leg bone'], () =>
    placed(401,203,12,
      fossil('M-57 8Q-14-14 35 0q20 13 12 41L18 76q-13 43-7 72l18 107q15 24 11 42q-28 25-74 19l-16-16q-3-22 8-47q15-75 7-130q-5-42-23-76q-8-20 1-39Z')
      + pocket('M-20 17Q6 8 28 17q-18 23-25 62l-8 39q-5-45-22-81Z')
      + detail('M-33 86q27 65 15 155m-13 47q23-19 57-10'))
    + placed(551,209,12,
      fossil('M-37 3Q-13-8 25 2q17 8 17 22q-5 25-27 53q-10 38-4 86l12 107q11 28 4 38q-22 13-46 6q-18-11-11-29q7-37 4-87q-8-61-12-114l1-38q-10-19 0-43Z',teal)
      + pocket('M-21 8q18 5 45 4q-4 17-15 28q-8 12-18 37q-19-24-12-69Z','#4a9297')
      + detail('M-19 95q0 70 14 150','#397e85')),
    'Only two lower leg bones are known for sure.'],
  // Bonaparte (1986), MAA 91–92. Raveloson et al. (2019) discuss later referrals.
  lapparentosaurus: ['d4-08', 'Lapparentosaurus', 'Two partial back bones used to name it', ['Two broken back bones'], () =>
    placed(376,377,-12,
      fossil('M-128 24l16-40 36-9 24-24 20-5 13-56 27-9 19 10 21-1 6 55 18 21 30 3 28 23-16 20-27-4-10 16-25-6-12 26-23 20-29-6-22 16-32-12 4-24-24-9-24 8Z')
      + detail('M-91-5q40 1 77-41l13-52m19 10q5 59 56 70m-106 0 32 19 35-10m-63 56 26-34 34 8'))
    + placed(602,407,12,
      fossil('M-113 1l17-26 31-4 20-14 16-17 1-45 21-12 35 3 8 12-3 48 20 20 28 3 31 16-4 27-28 6-21-5-29 14L10 61l-23-11-26 15-12-17-35-4 9-28-23-3Z')
      + detail('M-77-9q52-3 65-48l6-43m23 2-1 42q7 25 61 39m-109-4 28 18 40-12m-5 40-18 16-18-9'),.91),
    'These two back bone pieces gave it its name.'],
  // Gallina et al. (2014): the type caudal plus originally assigned caudal paratypes.
  leinkupal: ['d4-09', 'Leinkupal', 'A wide front tail bone and other possible tail bones', ['Wide front tail bone', 'Other possible tail bones'], () =>
    placed(653,421,22,fossil('M-26 6l12-10 7-11 10-1 5 9 15 2 10 11-2 9-15-6-7 8-24-2Z')
      + detail('M-17 6q14-9 35-4m-20 8 10-14','#8a6442',2.4))
    + chain([[612,398,.78,27],[698,442,.67,23],[759,463,.52,8]],teal),
    'Dashes show a possible shape. Some other bones may fit.'],
  // Pol & Powell (2007), broad-ended scapula and cervicodorsal vertebrae.
  lessemsaurus: ['d4-09', 'Lessemsaurus', 'A wide-ended shoulder blade and backbone pieces', ['Wide shoulder blade', 'Some back bone pieces'], () =>
    fossil('M405 401q-6-15 18-27q25-9 55-4q28 4 63-17l17 4 2 17-12 14q-36 9-72 0-21-3-40 16l-20 12Z')
    + detail('M420 395q17-24 51-16 37 10 75-10','#8a6442',2.7)
    + chain([[424,343,.76,-13],[451,337,.82,-7],[482,334,.84,0],[517,337,.82,8],[553,343,.79,15]],teal,'arch')],
  // Díez Díaz et al. (2013), dorsal and caudal remains and four partial dorsal ribs.
  lirainosaurus: ['d4-09', 'Lirainosaurus', 'Some back and tail bones and pieces of ribs', ['Back and tail bones', 'Pieces of ribs'], () =>
    chain([[407,365,.65,-11],[433,360,.7,-6],[459,359,.74,0],[489,362,.74,7]],gold,'back')
    + chain([[608,402,.72,24],[636,416,.66,19],[661,428,.60,13],[687,434,.49,2]])
    + ribs(456,383,4,teal)],
  // Mo, Xu & Buffetaut (2010), the five adjoining dorsals of NHMG 8152.
  liubangosaurus: ['d4-09', 'Liubangosaurus', 'Five joined back bones', ['Five back bones in a row'], () =>
    [[460,360,-8],[492,357,-3],[525,357,2],[558,360,7],[591,366,11]].map(([x,y,a]) => placed(x,y,a,
      fossil('M-16 1l7-5 4-10 1-10 9-1 3 12 4 6 5 6-1 14q-17 5-31-1Z')
      + detail('M2-18v10l-9 12m9-12 8 10','#8a6442',2.6))).join('')],
  // You, Tang & Luo (2003), articulated middle and distal caudals and left hind limb.
  gobititan: ['d5-08', 'Gobititan', 'Forty-one tail bones and a back leg with five toes', ['41 tail bones', 'Back leg and toes'], () =>
    chain(series(41,668,413,219,-27,38,.44,.105,.60))
    + longBone(602,405,69,14,teal,-3) + longBone(604,478,38,8,teal,-2)
    + longBone(615,479,39,5,teal,1) + toeFan(584,522)],
  // He et al. (1998), including the calcaneum and other preserved ankle elements.
  gongxianosaurus: ['d5-08', 'Gongxianosaurus', 'Back leg and ankle bones on an early sauropod', ['Small ankle bones', 'Sturdy back leg bones'], () =>
    fossil('M558 514q9-9 22-7l12 9-3 9-29 3-7-7Z')
    + fossil('M587 518l13-5 8 5-2 10-17 1Z')
    + longBone(574,396,76,19,teal,-3) + longBone(578,475,33,10,teal,-2) + longBone(592,477,30,5,teal,2)],
  // Navarro et al. (2022), LPP-PV-0200–0207; show selected type material only.
  ibirania: ['d5-08', 'Ibirania', 'Backbone and lower front leg pieces of a small adult', ['Back and tail pieces', 'Lower front leg pieces'], () =>
    chain([[552,402,1,16]],gold,'back') + chain([[626,441,.81,26],[669,461,.66,13],[719,466,.54,-6]],gold,'chip')
    + longBone(432,484,35,7,teal,1) + chain([[447,505,.54,79,1.42]],teal,'chip'),
    'A small adult. Dashes show a possible shape.'],
  // Apaldetti et al. (2018), PVSJ 1086: posterior cervicals and right forelimb.
  ingentia: ['d5-08', 'Ingentia', 'Six thick neck bones and parts of a bent front leg', ['Six thick neck bones', 'Front leg bones'], () =>
    chain([[302,290,.84,65],[315,318,.9,59],[335,344,.93,48],[359,366,.99,39],[387,383,1,27],[419,393,1.02,13]],gold,'neck')
    + longBone(420,408,61,17,teal,-11) + longBone(432,474,45,9,teal,25) + longBone(419,477,39,6,teal,16)],
  // Lindoso et al. (2019), selected dorsal and caudal material and the paratype humerus.
  itapeuasaurus: ['d5-08', 'Itapeuasaurus', 'An upper arm bone, tall back bones and tail bones', ['Upper arm bone', 'Back and tail bones'], () =>
    longBone(365,412,71,16,gold,5)
    + [[401,333,.99,-13],[434,324,1.05,-6],[467,323,1.06,4],[502,328,.99,14]].map(([x,y,s,a]) =>
      placed(x,y,a,fossil(shapes.back,teal) + pocket('M-4 4l7-9 5 9Z','#4a9297'),s)).join('')
    + chain([[579,376,.78,25],[611,394,.72,28],[647,414,.67,29]],teal,'tail')],
  // Filippi et al. (2019), cervical, forelimb and hindlimb elements of MAU-Pv-CM-522.
  kaijutitan: ['d5-08', 'Kaijutitan', 'A split-tipped neck bone and bones from the legs', ['Split-tipped neck bone', 'Front and back leg bones'], () =>
    chain([[294,223,1.04,43,1.04]],gold,'fork') + chain([[381,329,1,29,1.05]],gold,'neck')
    + longBone(455,366,94,18,teal,-2) + longBone(454,466,54,11,teal,8)
    + longBone(659,415,66,20,teal,-2) + longBone(661,488,33,12,teal,0)],
  // Bellardini et al. (2022), dentition and limb material in the type and referred sample.
  ligabuesaurus: ['d5-08', 'Ligabuesaurus', 'Upper teeth, an upper arm bone and a long thigh bone', ['Upper teeth', 'Upper arm and thigh bones'], () =>
    Array.from({length: 4}, (_, i) => placed(109+i*9, 241-i*.7, -9,
      fossil('M-4-3q4-4 8 0l-1 7q-2 5-6 1Z'),1)).join('')
    + longBone(476,381,95,21,teal,5) + longBone(662,410,103,23,teal,-3)],
  // Marsh (1877), the partial sacrum and connected ilia, YPM 1835.
  atlantosaurus: ['d6-07', 'Atlantosaurus', 'Joined backbone and hip pieces', ['Hip and joined backbone pieces'], () =>
    fossil('M267 303q37-42 107-44l40 23 25 2 26 17 33-5 31-20q70-30 152 18l19 33-24 17-37-4-28 41-53 23-35-10-40 10-56-26-33-4-36-35-57-2Z')
    + fossil('M213 414q40-50 116-42l51 7 20 25 47 20 11 43-29 8-26-26-54-14-29 11-37-21-53 10Z')
    + fossil('M389 339l26-18 47 10 14 30-7 41-25 19-43-14-23-33Z','#f0b858')
    + fossil('M474 340l31-18 45 6 25 27-10 39-28 17-49-7-19-32Z','#f0b858')
    + pocket('M407 357q17-17 38-7l10 14q-13 18-42 9Z')
    + pocket('M497 353q19-15 41-9l15 13q-19 16-48 12Z')
    + detail('M280 311q53-41 108-25m184 23q56-29 112 6m-414 93q55-22 105-9m47-9q22 9 38 0m47-1q23 10 47-3'),
    'These bones may belong to a dinosaur with another name.'],
  // Mannion (2010), four dorsal centra of the English type series; sacral centra omitted.
  bothriospondylus: ['d6-07', 'Bothriospondylus', 'Four worn back bone pieces with deep side pockets', ['Four back bones with deep pockets'], () =>
    [[232,325,-13,1.03,1.06,'M-68-22q16-14 37-6l12-21 17 7 15-10 19 18 26-7 20 26-4 73q-26 35-55 23l-35-6q-33 13-50-14q-11-52-2-83Z'],
      [391,338,4,.9,.82,'M-72-19l19-20 30 3 19-17 18 6 10 16 31-3 18 25-4 58-19 15-67 4-29-6-20-20Z'],
      [547,352,-6,1,.71,'M-78-11l21-25 35-6 22 5 20-10 17 16 27 3 16 25-14 51-23 13-67-2-33 6-19-24Z'],
      [707,360,13,.91,.92,'M-74-20l24-17 30 6 13-19 25 4 13 15 26-2 15 23-5 66-18 17-44-11-31 13-38-14-12-24Z']].map(([x,y,a,sx,sy,d],i) =>
      placed(x,y,a,fossil(d)
        + pocket(`M-39-${5+i}q29-${20+i*3} 66-4l13 15q-2 25-26 30q-38 4-55-15Z`)
        + detail('M-28 6q31-13 56 1m-83 43q21 12 42 5m21 0q25 12 47-7'),sx,sy)).join(''),
    'The worn bones do not show a sure match to this name.'],
  // Pal & Ayyasami (2022): a lost and disputed probable tibia, known from photographs.
  bruhathkayosaurus: ['d6-07', 'Bruhathkayosaurus', 'A possible giant shin bone that is now lost', ['Possible giant shin bone'], () =>
    placed(492,372,31,
      fossil('M-69-153l30-13 35 8 26-9 43 23 14 27-12 29-34 35-8 66 8 64 21 43-7 29-30 13-37-5-26 9-33-21 1-28 22-57 3-55-15-70-17-29-4-28Z')
      + detail('M-53-125q34-29 88-10m-77 30 30 44 3 37m-13 20q13 62-14 126m57-237q-18 31-24 56m15 81q-4 47 23 91m-78 15q24-18 61-10')
      + pocket('M-69-109l15-14 18 13 14 29-21 16-18-19Z'),1.05,.94),
    'Photos show a possible shin bone. The fossil was lost.'],
  // Zaher et al. (2016), MACN A-IOR63: partial maxilla, seven sockets and one full tooth.
  campylodoniscus: ['d6-07', 'Campylodoniscus', 'Part of an upper jaw with a curved tooth', ['Upper jaw piece', 'One curved tooth'], () =>
    fossil('M239 363l9-35 45-25 33-5 20-32 31 11 22-8 20 13 26-4 13 18 38 6 25 20 24-5 16 22 42 5 15 24 37 14 22 32-19 18-43 4-58-20q-74-27-137-17q-83 9-162 25l-28-12Z')
    + fossil('M251 394q134-40 222-31q71 6 153 38l37 10 10 14-50 1-69-23q-75-29-148-18l-131 30-28-5Z','#f0b858')
    + detail('M268 375q116-42 193-36q77 5 164 49m-284-94q11 23-5 44m43-29 32 16m46-13 32 17')
    + [[285,403],[323,394],[362,385],[402,379],[442,377],[484,382],[526,391]].map(([x,y]) =>
      oval(x,y,10,6,'#a46b39','stroke-width="2.5"')).join('')
    + placed(430,380,10,fossil('M-13 2q9-7 24 0q10 43-5 83q-14 29-26 20q9-16 10-41q-2-33-3-62Z',teal)
      + detail('M1 12q11 51-10 79','#397e85',3.3)),
    'Only a piece of the upper jaw and teeth are known.'],
  // Owen (1876); Upchurch, Mannion & Barrett (2011), NHMUK 46869/46870.
  chondrosteosaurus: ['d6-07', 'Chondrosteosaurus', 'Two neck bones with hollows and passages', ['Two neck bones with hollows'], () =>
    placed(329,373,-12,
      fossil('M-144 12q-19-32 5-66l43-10 23 6 46-19 22-57 27-4 22 13-6 34 17 20 42 10 27 19 18 39-14 37-42 14-61 4-50-9-48 14-43-15Z')
      + pocket('M-97-23q40-11 76-5l44 7 36-11q22-4 27 9q-13 28-53 35l-46-2-46 14q-31 4-38-16Z')
      + detail('M-115-32q61-27 91-25l21-61m23 31q2 36 42 41m-148 45q30-16 67-12l36 5 49-9m-179 45q46 12 96-3'),.88)
    + placed(615,401,13,
      fossil('M-137 6l14-42 36-11 35 4 34-32 9-32 28-13 29 11-3 37 31 20 34 7 20 19 13 36-13 33-33 17-74 3-56-12-53 6-36-14Z')
      + pocket('M-82-9q17-17 57-17q25 3 39 15q29-13 62-7l26 16-14 22-59 8-37-5-41 9-32-14Z')
      + detail('M-67 4q28-19 63-11l16 12m1 0q40-19 63-6m-78-47 21-44m-27 144q52 8 93-4'),.85),
    'Two hollow neck bones are known. The name is uncertain.'],
  // Hulke (1872), Upchurch et al. (2011): show only the type arch, NHMUK R2522.
  eucamerotus: ['d6-07', 'Eucamerotus', 'The broken back bone arch with ridges and hollows', ['Broken back bone arch'], () =>
    fossil('M282 424l16-40 37-22 29-8 22-34 40-20 21-48 21-11 20 6 22-14 20 11 9 23-8 37 15 22 33 12 44-1 33 20 10 27-23 18-51-6-24 13-12 30-32 31-27-6-17-23-21-1-20 17-34 7-14-21-22-9-24 7-25-15Z')
    + pocket('M453 320l23-53 18 1q-12 42 8 70l24 33q-52-3-73-51Z')
    + pocket('M330 405q45-13 98-18q20 13 47 17l-15 16q-68 5-114 10Z')
    + detail('M316 394q66-14 127-30q39 24 98 21l70-18m-290 53q58-6 103-10l32 21 42 7m-23-177q-12 42 17 68l51 26m-26 81 27-21 49-9'),
    'This broken back bone has ridges and hollows.'],
};

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const [id, [, name, , keys, draw, caption]] of Object.entries(drawings)) {
      const art = poses[id] ? quad(id, draw) : draw();
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(name, art, keys, caption)}`);
      const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
        const { x, y, width, height } = node.getBBox();
        return x < 55 || x+width > (nodes.length === 4 && y > 589 && x < 490 ? 473 : 895) || y+height > 660;
      }).map(node => node.textContent));
      if (overflow.length) throw new Error(`Text exceeds its card area: ${id}: ${overflow.join('; ')}`);
      writeText(at('images', 'topics', `${id}-m.png`), await page.screenshot());
    }
    if (sheet) {
      await page.setViewportSize({ width: 1584, height: 1209 });
      await page.setContent(`<style>body{margin:14px;background:white;display:grid;grid-template-columns:repeat(5,300px);gap:14px}img{display:block;width:300px;height:225px}</style>`
        + Object.keys(drawings).map(id => `<img alt="${id}" src="data:image/png;base64,${readFileSync(at('images', 'topics', `${id}-m.png`)).toString('base64')}">`).join(''));
      await page.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      writeText(resolve(sheet), await page.screenshot());
    }
  } finally {
    await browser.close();
  }
}

function publish() {
  const updates = new Map();
  for (const [id, [batch, name, title]] of Object.entries(drawings)) {
    const src = `images/topics/${id}-m.png`;
    if (!statSync(at(src)).size) throw new Error(`Empty illustration: ${src}`);
    const records = updates.get(batch) ?? [];
    records.push([id, { src, title: `${name} — ${title}`, artist: 'Wonder Patch', license: 'CC BY 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'Made for Wonder Patch', kind: 'drawing' }]);
    updates.set(batch, records);
  }
  for (const [batch, records] of updates) {
    const file = at('pipeline', 'pictures', `dinosaurs-${batch}.json`);
    const raw = readFileSync(file, 'utf8');
    const current = JSON.parse(raw.replace(/^\uFEFF/, ''));
    let next = raw;
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    for (const [id, record] of records) {
      if (current[id]?.src === record.src) continue;
      if (!current[id]?.none) throw new Error(`Unexpected picture record: ${id}`);
      const old = new RegExp(`^( +)"${id}": \\{\\r?\\n[\\s\\S]*?^\\1\\}`, 'm');
      if (!old.test(next)) throw new Error(`Could not locate formatted picture entry: ${id}`);
      next = next.replace(old, (_, indent) =>
        JSON.stringify({ [id]: record }, null, indent).slice(2, -2).split('\n').join(eol));
      current[id] = record;
    }
    if (JSON.stringify(JSON.parse(next.replace(/^\uFEFF/, ''))) !== JSON.stringify(current)) {
      throw new Error(`Picture entry replacement changed unexpected data: ${batch}`);
    }
    if (next !== raw) writeText(file, next);
  }
}

const [mode, sheet] = process.argv.slice(2);
if (!mode) throw new Error('Usage: node scripts\\topic-art-m.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode === '--publish') publish();
else await render(mode, sheet);
