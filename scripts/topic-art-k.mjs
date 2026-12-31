import { createRequire } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

// Card styling and basic SVG primitives from topic-art-i.mjs.
const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const label = (x, y, value, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" stroke="none" fill="${ink}">${value}</text>`;
const dash = (d, fill) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d, color = gold) => path(d, color, 'stroke-width="4"');
const bone = (d, color = gold, w = 9) =>
  path(d, 'none', `stroke-width="${w + 5}"`) + path(d, 'none', `stroke="${color}" stroke-width="${w}"`);
const detail = d => path(d, 'none', 'stroke="#8a6442" stroke-width="4"');
const shadow = 'stroke="none"';

function card(title, art, keys, caption = 'Bright colors show fossils. Dashes show a possible shape.') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
  <rect width="960" height="720" fill="url(#paper)"/>
  ${label(63, 88, title, 58, 800)}${label(66, 136, caption, 28, 540)}
  <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
    ${oval(478, 552, 331, 12, '#e8e0ef', shadow)}${art}
    <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
    ${keys.map((key, i) => {
      const x = [100, 492][i];
      return oval(x, 624, 11, 11, [gold, teal][i], 'stroke-width="3.5"') + label(x + 23, 633, key, keys.length === 1 ? 29 : 26, 720);
    }).join('')}
  </g></svg>`;
}

function leg([x, y, u, v, w], color) {
  const len = v-y;
  return dash(`M${x-w} ${y}C${x-w-4} ${y+len*.35} ${u-w*.67} ${v-len*.39} ${u-w*.57} ${v-15}
    Q${u-w-12} ${v-8} ${u-w-12} ${v+1}Q${u-w-11} ${v+10} ${u+7} ${v+9}
    Q${u+w*.65} ${v+8} ${u+w*.57} ${v-10}C${u+w*.6} ${v-len*.4} ${x+w*.84} ${y+len*.37} ${x+w} ${y}
    Q${x+4} ${y-16} ${x-w} ${y}Z`, color);
}

const poses = {
  erketu: ['#dce4d2', [112,194,'M89 207q12 4 26-2'], [519,406,512,530,23], [681,411,680,530,28], 48,
    'M128 183C220 174 276 222 343 280C408 337 459 346 506 351C575 332 651 354 702 382Q754 425 813 427Q855 428 901 401Q866 448 814 454Q755 463 710 438C668 455 593 470 524 451C448 431 397 395 332 325C259 249 200 209 120 211Q95 219 84 207Q77 196 94 185Q114 174 128 183Z'],
  fukuititan: ['#dedbea', [187,200,'M166 216q14 4 31-2'], [374,352,367,530,28], [600,404,607,530,27], 55,
    'M210 197C280 209 290 262 358 290C420 284 502 316 570 354C649 398 716 447 787 461Q850 475 903 450Q862 490 790 482C712 480 664 445 625 437Q565 472 463 443C390 428 331 397 302 336C276 279 244 236 199 219Q173 227 159 217Q153 207 162 193Q184 176 202 189Z'],
  fusuisaurus: ['#e7ddca', [231,195,'M205 211q14 3 33-1'], [435,347,426,530,32], [640,405,643,530,35], 57,
    'M253 198C306 213 300 270 355 297Q389 309 426 296Q497 296 561 339C633 384 710 405 784 400Q844 397 896 371Q873 409 804 429Q718 452 672 433Q550 488 455 448C372 433 323 376 292 311C269 261 253 222 241 217Q219 225 200 213L197 201Q202 183 224 180Q245 176 253 198Z'],
  janenschia: ['#e6d9cd', [159,292,'M133 306q18 5 34 1'], [374,409,364,530,32], [617,405,619,530,39], 58,
    'M183 290C228 297 271 324 326 343Q362 356 400 336C492 305 587 320 657 360Q700 387 734 412Q804 462 884 422Q854 469 781 467Q714 466 668 435C602 480 460 495 369 459Q314 442 274 396C224 346 195 320 168 314Q141 323 127 309Q116 297 133 285Q152 269 170 280Z'],
  volgatitan: ['#dfd5e7', [224,233,'M201 247q14 6 30 1'], [394,396,384,530,37], [610,405,614,530,39], 58,
    'M245 235C292 257 298 332 360 337C436 309 552 311 629 352Q680 380 721 402C771 426 832 413 900 385Q874 431 811 449Q748 464 671 428C598 479 485 492 400 469Q321 451 284 395C253 349 245 274 230 254Q210 261 193 250Q184 240 197 225Q218 205 234 221Z'],
  vulcanodon: ['#e7d8c6', [200,319,'M165 332q17 4 37 0'], [386,418,375,530,27], [582,397,584,530,33], 52,
    'M228 319C266 317 293 363 350 367C410 358 460 327 538 330Q613 329 656 371C721 431 773 457 877 468Q806 485 728 456Q676 437 633 422C568 466 487 471 410 458Q343 454 297 407C261 372 226 342 208 340Q176 349 158 336L156 319Q167 300 195 300Q216 300 228 319Z'],
  xianshanosaurus: ['#d8e6e1', [175,273,'M150 284q14 4 32 0'], [379,405,380,530,24], [556,402,559,530,28], 52,
    'M200 274C266 294 268 348 347 349C432 326 513 332 575 350Q624 367 668 389C738 424 801 408 887 366Q856 410 794 435Q728 462 615 421C541 466 458 474 381 454Q306 434 272 379C234 327 212 303 183 291Q155 296 145 286Q137 276 151 263Q177 244 192 260Z'],
  xinjiangtitan: ['#d8e4ed', [111,303,'M82 314q17 4 32 0'], [534,402,521,530,26], [686,420,691,530,34], 46,
    'M135 296C244 254 352 276 458 327Q499 347 523 344C584 330 653 344 700 369Q749 393 788 415Q847 439 909 434Q873 464 810 454Q751 453 730 439C681 479 591 474 543 455Q483 437 439 405C351 343 248 306 123 323Q94 333 77 320Q69 308 84 296Q111 281 135 296Z'],
  yongjinglong: ['#e5dece', [257,215,'M230 228q13 4 32 1'], [413,355,407,530,27], [597,401,607,530,30], 54,
    'M282 219C318 237 312 278 365 305C424 287 505 312 559 340Q613 371 665 385Q751 416 888 395Q834 440 725 438Q673 435 634 425C560 473 478 460 417 433C349 409 304 367 287 305Q269 249 267 236Q243 244 225 232Q216 219 233 201Q259 186 274 205Z'],
  yuanmousaurus: ['#e7deeb', [126,242,'M95 254q17 4 35-1'], [462,412,455,530,25], [631,409,637,530,33], 50,
    'M149 243C230 238 271 264 335 313C380 347 419 366 459 358Q555 326 631 351C695 372 735 406 783 412Q844 422 900 382Q873 435 809 444Q754 452 677 428C600 477 518 483 454 452C389 426 350 383 304 348C234 290 189 267 134 261Q106 270 89 258Q81 245 98 232Q121 217 141 234Z'],
  agustinia: ['#d9e3dd', [129,347,'M101 360q15 3 35-2'], [404,420,391,530,24], [573,415,578,530,27], 52,
    'M153 348C232 319 294 340 353 345C405 317 481 324 555 343Q609 361 664 402C749 461 825 484 898 456Q850 504 758 475Q693 458 621 428C557 461 493 471 419 457Q361 451 322 411C266 371 219 354 141 366Q117 376 95 364Q83 355 99 341Q121 324 145 339Z'],
  amanzia: ['#e7dbd0', [188,306,'M158 321q16 4 33-1'], [383,408,380,530,28], [600,402,604,530,34], 53,
    'M211 305Q249 322 290 334Q332 348 379 345C450 324 547 315 604 339Q664 364 705 397Q786 446 891 424Q855 458 772 458Q713 454 649 425C571 480 461 483 384 450Q333 429 288 385C251 350 224 337 201 328Q174 339 154 324Q142 309 161 292Q191 279 211 305Z'],
  choconsaurus: ['#dce4d1', [150,224,'M126 238q17 6 33-1'], [389,390,377,530,30], [606,411,613,530,34], 55,
    'M175 225C224 238 262 288 317 311Q342 322 371 322C438 297 534 312 602 352Q662 387 705 414Q777 465 884 439Q840 472 769 470Q705 468 651 436C582 484 487 480 405 452Q332 427 292 375C238 307 201 261 160 246Q140 252 121 242Q110 231 125 218Q144 199 165 214Z'],
  comahuesaurus: ['#dcdcec', [119,300,'M92 314q18 3 32-1'], [350,402,341,530,27], [541,410,543,530,29], 53,
    'M143 297C218 278 273 328 330 336C393 309 474 317 525 345C603 368 648 405 704 423C788 452 842 436 907 414Q887 452 821 462C726 482 637 441 594 424Q501 474 371 452C312 440 286 400 244 370Q177 319 130 321Q108 330 86 319Q75 307 91 294Q116 280 143 297Z'],
  qingxiusaurus: ['#dfd6e5', [257,260,'M228 275q16 5 36 0'], [405,401,398,530,37], [633,407,632,530,38], 59,
    'M284 260C316 279 308 322 365 339Q479 297 607 338Q673 358 715 387Q792 439 895 422Q845 468 748 454Q713 450 674 434C593 486 481 501 408 469C347 447 309 407 285 355Q261 307 268 283Q243 295 221 279Q207 269 225 252Q248 229 274 248Z'],
  dinheirosaurus: ['#d8e1eb', [112,324,'M83 338q17 3 35-2'], [365,423,352,530,22], [512,408,515,530,29], 46,
    'M138 323C216 301 270 320 332 348Q403 329 483 337C548 340 607 371 659 403Q746 461 810 457C856 455 888 428 915 408Q906 443 862 466C808 496 741 473 681 450Q608 422 562 417Q487 460 384 457C326 457 290 412 242 387Q185 349 123 347Q100 356 77 342Q67 331 83 318Q109 302 131 315Z'],
};

function quad(id, evidence) {
  const [color, [eyeX, eyeY, mouth], fore, hind, step, outline] = poses[id];
  const far = ([x, y, u, v, w]) => [x+step-11, y-13, u+step, v-16, w-6];
  const foreFar = far(fore), hindFar = far(hind);
  return leg(foreFar, '#d9cfdf') + leg(hindFar, '#d9cfdf') + dash(outline, color)
    + leg(fore, color) + leg(hind, color)
    + path(mouth, 'none', `stroke="${edge}" stroke-width="3.6"`)
    + oval(eyeX, eyeY, 5, 5, edge, shadow) + evidence({ fore, hind, foreFar, hindFar });
}

const shapes = {
  neck: 'M-17 1q2-6 7-5l11-2 6-5 5 1 4 7 3 2-1 7q-20 1-35 2Z',
  back: 'M-15 2l6-3 3-8 2-10 8-1 4 12 7 5 1 11q-15 4-31 0Z',
  tail: 'M-14 1l5-3 2-6 8-2 5 7 7 2q10 6 0 12q-15 2-27 0q5-6 0-10Z',
  chip: 'M-15 1l6-5 5 2 3-7 6 5 6-1 4 8-2 6-13 2-13-3Z',
};
const placed = (x, y, a, content) => `<g transform="translate(${x} ${y}) rotate(${a})">${content}</g>`;
const chain = (points, color = gold, form = 'tail') =>
  points.map(([x, y, s, a = 0, stretch = 1]) => placed(x, y, a,
    `<g transform="scale(${s*stretch} ${s})">${fossil(shapes[form], color)}</g>`)).join('');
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
  bone(`M${x+i*23} ${y+i%2*4}q-13 13 ${-4+i*2} ${39-i%2*8}`, color, 5)).join('');
const claws = ([,,x,y], color) => fossil(`M${x-26} ${y-1}q-8-7 2-11q10-2 20 4l-3 5q-11 0-19 2Z`, color)
  + fossil(`M${x-12} ${y-7}q-6-5 1-9q10-1 16 3l-2 4q-9-1-15 2Z`, color);

const drawings = {
  // Ksepka and Norell (2006, 2010): the neck sequence includes incomplete members.
  erketu: ['d4-05', 'Erketu', 'Long neck bones and part of a back leg', ['Long neck bones', 'Two lower leg bones'], () =>
    chain([[142,199,.43,0],[158,198,.44,0],[183,201,.59,10,1.4],[215,208,.64,17,1.5],[251,223,.68,26,1.65]], gold, 'neck')
    + chain([[279,241,.57,33,.88],[310,264,.7,36,1.55]], gold, 'chip')
    + chain([[344,291,.72,39,1.55],[376,320,.75,37,1.48]], gold, 'neck')
    + longBone(673,479,44,7,teal,-2) + longBone(688,479,44,5,teal,2)],
  fukuititan: ['d4-05', 'Fukuititan', 'Two wide upper arm bones and three tail-tip bones', ['Wide upper arm bones', 'Three tail-tip bones'], ({ fore, foreFar }) =>
    longBone(foreFar[0],foreFar[1]+12,71,12,gold,-5)
    + longBone(fore[0],fore[1],84,16,gold,4)
    + chain([[829,474,.39,-2],[848,471,.36,-10],[865,466,.32,-18]],teal)],
  fusuisaurus: ['d4-05', 'Fusuisaurus', 'A pointed hip bone and three broken tail bones', ['Pointed hip bone', 'Three broken tail bones'], () =>
    fossil('M602 366Q629 359 653 372l27 10-9 10 11 6-19 6-11 15-13-1-8-20q-18 0-37 16l5-18-14-2q3-18 17-28Z')
    + chain([[689,406,.77,15],[716,411,.72,6],[742,413,.68,1]],teal,'chip')],
  histriasaurus: ['d4-06', 'Histriasaurus', 'Part of one back bone', ['One back bone with a tall arch'], () =>
    fossil('M399 450q-12-27 5-49l25-52-39-22-75-45-24-31 17-21 25 10 46 41 59 21 17-45 3-38 17-19 19 11 16-6 13 21-1 45 14 29 44-23 51-45 28-8 14 22-20 36-67 38-42 32 18 42q20 23 9 54q-10 39-50 47q-76 16-113-14q-15-13-9-31Z')
    + fossil('M423 447q59-27 113-3q28 13 16 37q-11 26-57 28q-48 5-73-13q-27-19 1-49Z','#f0b858')
    + detail('M315 255q61 55 133 77l29 68m170-150q-39 49-123 79l-23 69m-24-172q-2 75 13 111m21-103q-7 61 7 76m-89 151q48-25 104-5'),
    'Only one broken back bone belongs here for sure.'],
  janenschia: ['d4-07', 'Janenschia', 'A sturdy right lower leg and foot', ['Lower leg and ankle', 'Bones of the back foot'], () =>
    fossil('M596 452l13-8 13 4 10-3 11 8-6 12q-20 9-37 1Z')
    + longBone(614,472,45,9) + longBone(632,474,42,6,gold,4)
    + fossil('M605 517q12-7 24-2l3 7-8 5-19-2Z')
    + bone('M615 525l-24 7m29-6-11 8m16-8-3 8m7-8 9 7',teal,6)],
  volgatitan: ['d5-04', 'Volgatitan', 'Seven bones from the front and middle of the tail', ['Seven tail bones'], () =>
    chain([[662,397,1.02,16],[698,408,.94,16],[730,418,.83,12],
      [762,426,.75,4],[793,426,.67,-5],[818,423,.61,-13],[841,417,.58,-15]])],
  vulcanodon: ['d5-04', 'Vulcanodon', 'Sturdy legs and wide back-toe claws', ['Front and back leg bones', 'Two wide back-toe claws'], ({ hind }) =>
    longBone(384,418,58,11,gold,3) + longBone(379,480,38,7,gold,4)
    + longBone(582,397,77,13,gold,-1) + longBone(584,477,37,10)
    + claws(hind,teal)],
  xenoposeidon: ['d5-04', 'Xenoposeidon', 'A broken back bone with a forward-leaning arch', ['Back bone with a slanting arch'], () =>
    fossil('M333 402Q356 369 388 348L353 283l-23-31 20-20 25 6 19-16 29 7 25-16 22 17-3 29 24 31 35 33 37 25 48 9 32 18 15 34-4 44-27 36-38 19-69-3-58 6-71-13q-42-10-57-39-18-34-1-57Z')
    + fossil('M333 406q27-30 65-19q35 10 31 52q-3 42-38 56q-47 4-59-33q-9-30 1-56Z','#f0b858')
    + detail('M360 260Q398 307 414 349Q439 388 490 407m-74-156q14 55 49 81q39 32 94 44m-108-84q7 39 62 85m-68-10q46 30 113 37m-116 25q67 12 168-4m-149 53q62 14 140-6m-248-54q22-22 49-4m-55 44q13 26 44 20'),
    'Only one broken back bone has been found.'],
  xianshanosaurus: ['d5-04', 'Xianshanosaurus', 'Ten joined tail bones, ribs and a thigh bone', ['Ten tail bones', 'Thigh bone and ribs'], () =>
    chain(series(10,598,383,182,43,9,.63,.44))
    + ribs(423,375,3,teal) + longBone(556,402,80,13,teal,-2)],
  xinjiangtitan: ['d5-04', 'Xinjiangtitan', 'All eighteen neck bones and a robust thigh bone', ['Eighteen neck bones', 'Back and thigh bones'], () =>
    chain([[130,310,.35,-14],[145,306,.39,-15],[162,302,.45,-14],[179,299,.5,-10],
      [198,297,.52,-6],[217,296,.55,-2],[236,296,.56,2],[256,297,.57,5],
      [277,300,.59,8],[298,304,.64,12],[320,309,.66,15],[343,316,.68,18],
      [366,324,.7,21],[391,335,.74,23],[416,347,.78,27],[444,362,.82,29],
      [473,377,.86,25],[502,387,.9,15]],gold,'neck')
    + chain(series(12,527,384,165,11,-14,.47,.45).slice(0,11),teal,'back')
    + chain([[692,395,.45,16]],teal,'chip')
    + longBone(686,414,71,15,teal,-3)],
  yongjinglong: ['d5-05', 'Yongjinglong', 'A spoon-like tooth, long shoulder blade and ridged back bones', ['Spoon-like tooth', 'Shoulder and back bones'], () =>
    fossil('M243 219q0-5 4-5q4 0 4 5l4 4q2 5-3 7q-7 2-10-3Z')
    + fossil('M395 382q6-15 39-26l90-17 3 11-90 22-27 21-14-2Z',teal)
    + chain([[394,329,.65,-7],[418,329,.66,1],[442,332,.68,8],[466,335,.67,12],[491,340,.69,14],[517,347,.71,16],[545,357,.74,19]],teal,'back')
    + path('M483 333l13 9m-11 0 11-9m14 7 14 10m-13-1 12-8m15 7 14 11m-13-2 11-7','none','stroke="#397e85" stroke-width="2.6"')],
  yuanmousaurus: ['d5-05', 'Yuanmousaurus', 'A neck fragment, leg bones and a claw', ['Part of one neck bone', 'Leg bones and a claw'], () =>
    chain([[341,347,1,39,1.18]],gold,'chip')
    + longBone(462,412,54,10,teal,4) + longBone(456,473,46,7,teal,1)
    + longBone(631,409,70,13,teal,-3) + longBone(636,484,37,9,teal,-1)
    + fossil('M614 521q-14 0-18 11q13-4 21-3q6-5-3-8Z',teal)],
  zhuchengtitan: ['d5-05', 'Zhuchengtitan', 'One unusually wide upper arm bone', ['Left upper arm bone'], () =>
    fossil('M380 232q15-24 53-25q33-7 59 5q44-7 79 9l8 13q-12 42-26 77q-11 38-11 86q2 45 20 75q13 22-1 40q-20 18-51 9q-22 10-50 2q-32 0-43-16q-10-19 2-40q23-47 17-92q-16-9-26-26l-18-37q-14-39-12-80Z')
    + detail('M396 244q45-23 104-10q35-2 57 9m-158 15q8 53 48 83q14 11 17 26m-3-111q-2 35-15 52q-7 18 8 34m75-81q-25 71-22 128q1 51 24 88m-81 19q39-27 93-4'),
    'Only one upper arm bone has been found.'],
  agustinia: ['d5-06', 'Agustinia', 'Broken backbone, lower leg and foot bones, not armor', ['Broken back and tail bones', 'Lower leg and foot bones'], () =>
    chain([[411,362,.62,-4],[437,361,.67,0],[463,363,.65,3],[556,376,.64,12],[581,384,.62,16],
      [607,397,.61,20],[633,413,.56,24],[655,424,.48,26],[678,436,.43,24]],gold,'chip')
    + longBone(570,475,48,7,teal,-5) + longBone(584,479,43,5,teal,1)
    + bone('M576 523l-13 9m18-9-8 10m12-10v9',teal,5)],
  amanzia: ['d5-06', 'Amanzia', 'Some neck and tail bones from several dinosaurs', ['Some neck bones', 'Some tail bones'], () =>
    chain([[245,336,.64,23],[270,346,.68,22],[297,357,.72,18]],gold,'neck')
    + chain([[648,395,.77,24],[678,410,.69,26],[705,425,.62,20],[730,434,.55,13],[754,439,.52,8],[776,442,.48,2],[796,441,.43,-4]],teal),
    'Dashes show a possible shape. Bones came from several finds.'],
  choconsaurus: ['d5-06', 'Choconsaurus', 'Nine back bones and some neck and tail finds', ['Nine back bones', 'Neck and tail pieces'], () =>
    chain([[376,343,.64,-15],[401,339,.65,-8],[425,336,.65,-3],[448,336,.66,0],
      [493,343,.66,10],[517,350,.67,15],[541,358,.67,17],[565,368,.67,21],[590,378,.69,24]],gold,'back')
    + chain([[278,325,.66,42],[304,346,.62,37],[640,404,.64,24],[669,418,.57,23]],teal,'chip')],
  comahuesaurus: ['d5-06', 'Comahuesaurus', 'Some of the tail bones and a sturdy upper arm', ['Some tail bones', 'Sturdy upper arm bone'], () =>
    chain(series(10,578,394,193,58,7,.65,.42)) + longBone(350,403,76,15,teal,5),
    'Dashes show a possible shape. Bones came from several finds.'],
  qingxiusaurus: ['d6-06', 'Qingxiusaurus', 'A paddle-shaped tail piece, chest bones and upper arms', ['Paddle-shaped tail piece', 'Chest and upper arm bones'], ({ fore, foreFar }) =>
    fossil('M672 419l1-9-3-16q-2-9 5-14q12-9 22-2q7 6 2 12l-9 19-1 12-10-2-5 3Z')
    + longBone(foreFar[0],foreFar[1]+10,63,12,teal,-8)
    + longBone(fore[0],fore[1]+5,69,14,teal,4)
    + fossil('M463 413q20-22 39-12q12 8 3 22q-9 14-32 17q-15-6-10-27Z',teal)],
  dinheirosaurus: ['d6-06', 'Dinheirosaurus', 'Two neck bones and a row of back bones', ['Two neck bones', 'Back bones'], () =>
    chain([[303,368,.69,31,1.3],[330,380,.76,18,1.28]],gold,'neck')
    + chain(series(9,356,381,172,-4,-12,.57,.60),teal,'back')],
  // McPhee et al. (2016): AMNH FR 5631 is only tentatively linked to the old quarry find.
  algoasaurus: ['d6-06', 'Algoasaurus', 'A claw bone that might belong to Algoasaurus', ['Possible claw bone'], () =>
    fossil('M303 383q2-36 37-68q37-39 109-40q97-2 166 53q53 42 79 105q-36-26-79-37q-57-10-111 15q-41 22-76 63q-35 24-72 7q-38-16-53-57q-7-19 0-41Z')
    + fossil('M330 376q27-28 60-7q33 28 26 67q-5 30-42 31q-34-5-48-34q-16-30 4-57Z','#f0b858')
    + detail('M362 345q73-50 168-24q82 24 130 83m-229-22q82-43 169-10m-266 30q12-30 40-17m-42 38q18 30 53 27'),
    'This claw bone might belong to Algoasaurus.'],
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
      writeText(at('images', 'topics', `${id}-k.png`), await page.screenshot());
    }
    if (sheet) {
      await page.setViewportSize({ width: 1584, height: 976 });
      await page.setContent(`<style>body{margin:14px;background:white;display:grid;grid-template-columns:repeat(5,300px);gap:14px}img{display:block;width:300px;height:225px}</style>`
        + Object.keys(drawings).map(id => `<img alt="${id}" src="data:image/png;base64,${readFileSync(at('images', 'topics', `${id}-k.png`)).toString('base64')}">`).join(''));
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
    const src = `images/topics/${id}-k.png`;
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
if (!mode) throw new Error('Usage: node scripts\\topic-art-k.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode === '--publish') publish();
else await render(mode, sheet);
