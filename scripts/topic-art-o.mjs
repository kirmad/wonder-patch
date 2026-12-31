import { createRequire } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const label = (x, y, text, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" stroke="none" fill="${ink}">${text}</text>`;
const dash = (d, fill) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d, color = gold) => path(d, color, 'stroke-width="4"');
const detail = (d, color = '#8a6442', w = 3.5) => path(d, 'none', `stroke="${color}" stroke-width="${w}"`);
const bone = (d, color, w = 7) => detail(d, ink, w + 4) + detail(d, color, w);
const pocket = (d, color = '#bd8544') => path(d, color, 'stroke-width="2.4"');
const placed = (x, y, a, content, sx = 1, sy = sx) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${sx} ${sy})">${content}</g>`;

function card(name, art, keys, caption = 'Bright colors show fossils. Dashes show a possible shape.') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
  <rect width="960" height="720" fill="url(#paper)"/>
  ${label(63, 88, name, 58, 800)}${label(66, 136, caption, 28, 540)}
  <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
    ${oval(478, 552, 331, 12, '#e8e0ef', 'stroke="none"')}${art}
    <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
    ${keys.map((key, i) => {
      const x = [100, 492][i];
      return oval(x, 624, 11, 11, [gold, teal][i], 'stroke-width="3.5"') + label(x + 23, 633, key, keys.length === 1 ? 29 : 26, 720);
    }).join('')}
  </g></svg>`;
}

function leg([x, y, u, v, w], color) {
  const len = v - y;
  return dash(`M${x-w} ${y}C${x-w-5} ${y+len*.34} ${u-w*.66} ${v-len*.41} ${u-w*.55} ${v-15}
    Q${u-w-12} ${v-8} ${u-w-12} ${v+1}Q${u-w-11} ${v+10} ${u+7} ${v+9}
    Q${u+w*.65} ${v+8} ${u+w*.57} ${v-10}C${u+w*.6} ${v-len*.4} ${x+w*.82} ${y+len*.38} ${x+w} ${y}
    Q${x+4} ${y-16} ${x-w} ${y}Z`, color);
}

const poses = {
  mnyamawamtuka: ['#deeadb', [147,232], [398,377,391,528,29], [600,389,605,529,37], 54,
    'M171 230C237 220 270 269 327 301Q357 319 389 305C474 280 552 295 618 335C695 380 730 417 811 417Q871 416 915 390Q890 437 817 450C746 458 684 425 638 403Q533 463 406 441C335 431 293 389 255 332C219 282 193 253 160 255Q128 264 114 248Q103 235 125 225Q153 212 171 230Z'],
  moabosaurus: ['#e9dfca', [128,304], [382,404,379,529,39], [610,406,619,529,47], 59,
    'M157 308C232 307 285 337 335 338Q362 341 388 326C452 304 568 317 624 350Q682 383 723 413C786 462 861 457 900 447Q881 481 805 482C736 482 679 454 650 431C578 488 466 490 388 467Q318 443 274 397C222 348 177 336 135 339Q99 345 86 329Q77 316 97 305Q123 287 148 299Z'],
  mongolosaurus: ['#dce4ef', [162,213], [399,378,389,529,25], [580,404,585,529,34], 53,
    'M185 216C241 224 257 284 300 308Q342 329 391 309C456 279 540 310 601 354Q671 413 737 439C793 463 845 432 893 396Q877 448 817 470C756 494 682 456 620 419C546 474 456 470 407 448C341 428 299 387 270 334C244 284 210 246 172 240Q145 249 130 233Q119 218 143 207Q168 196 185 216Z'],
  narindasaurus: ['#dbddd1', [122,266], [424,392,417,530,38], [619,397,628,530,46], 63,
    'M147 261C224 234 263 283 337 319Q373 337 419 311C501 274 588 312 644 350C725 403 753 452 821 459Q874 460 916 418Q901 469 838 482C759 498 706 451 661 426C578 486 481 483 426 458Q352 441 306 387C239 311 204 281 132 289Q103 298 89 281Q78 269 101 257Q125 246 147 261Z'],
  neuquensaurus: ['#e4d7e5', [257,278], [440,433,436,530,34], [603,422,609,530,43], 51,
    'M281 282C328 293 329 340 378 357Q408 366 441 344C514 314 595 327 640 370Q668 397 696 420C740 456 799 453 844 423Q831 468 785 480C732 493 682 470 648 450C595 503 511 508 443 490Q387 477 350 423C318 377 303 327 265 305Q237 315 225 299Q214 286 230 275Q256 259 277 275Z'],
  paludititan: ['#d7e8e5', [240,232], [403,393,394,528,25], [554,408,557,529,31], 47,
    'M263 230C304 240 311 284 352 309Q382 332 421 318C486 296 545 319 582 352Q619 386 665 399Q720 417 788 380Q774 429 716 442C659 455 625 434 589 417C527 471 443 464 399 443C351 417 323 365 301 320Q276 272 248 255Q221 265 207 249Q198 238 217 225Q244 210 263 230Z'],
  panamericansaurus: ['#ebdfce', [159,208], [437,356,431,529,27], [651,398,648,530,34], 53,
    'M182 207C252 202 292 249 351 278Q392 298 426 287C494 269 584 290 639 335C694 382 738 431 810 447Q867 459 908 425Q895 471 824 478C747 485 691 443 659 422C604 479 505 471 438 436Q365 399 314 347C259 292 223 236 169 232Q142 242 126 222Q115 207 136 199Q162 186 182 207Z'],
  pitekunsaurus: ['#d9e7d3', [122,278], [362,411,355,529,27], [550,396,561,529,34], 53,
    'M148 277C198 262 244 286 291 317Q320 337 357 329C416 302 495 305 557 337Q614 367 661 389C754 429 835 412 908 372Q889 421 810 442C736 461 663 436 606 413C542 466 438 480 366 450Q319 433 278 389C235 343 192 306 134 306Q105 317 89 296Q80 286 98 273Q126 256 148 277Z'],
  punatitan: ['#dcd8e9', [189,241], [398,390,386,529,35], [595,398,603,530,43], 55,
    'M211 239C271 242 273 300 323 316Q359 328 389 310C462 269 556 272 616 337C663 386 689 415 752 441Q819 468 908 445Q870 484 798 482C713 479 658 449 631 421C563 476 459 486 405 462C334 442 301 398 273 343C245 287 217 264 195 264Q169 273 154 257Q143 244 165 234Q192 219 211 239Z'],
  rayososaurus: ['#e7d9d4', [117,335], [369,407,358,529,30], [581,380,593,529,34], 56,
    'M143 334C195 323 244 340 297 338Q327 337 355 308C410 243 499 241 555 284Q593 316 633 355C696 427 783 441 911 406Q877 455 791 469C724 478 657 451 618 417C548 476 447 485 368 449Q323 429 274 407C230 381 184 357 128 360Q100 370 86 352Q76 339 94 329Q117 317 143 334Z'],
  shingopana: ['#e7dfc9', [209,223], [415,385,407,530,33], [629,410,633,530,36], 54,
    'M235 225C287 246 285 271 333 291Q367 301 411 289C499 268 564 302 621 344C689 394 713 453 779 470Q840 485 892 463Q854 503 785 497C716 491 676 463 646 436C577 484 487 487 416 454C354 428 318 382 282 320C255 277 236 252 220 251Q190 260 173 242Q165 229 185 219Q211 206 235 225Z'],
  suuwassea: ['#d8e6e5', [128,257], [326,383,317,529,26], [514,400,518,530,34], 48,
    'M153 257C208 251 227 289 269 307Q294 322 327 306C380 281 450 293 510 324C570 354 597 405 654 434C723 471 795 432 845 395Q886 367 928 374Q897 377 859 413C789 480 715 499 648 468Q588 445 550 415C488 461 394 470 331 441C281 423 255 383 226 342C197 304 174 277 139 284Q110 293 95 277Q85 266 106 255Q130 241 153 257Z'],
  tengrisaurus: ['#e9d8d1', [192,291], [401,406,388,529,30], [619,395,625,529,39], 55,
    'M217 293C269 296 294 328 345 336Q376 340 412 325C491 299 568 313 632 345Q681 374 733 400C799 430 850 403 902 354Q880 416 817 440C752 466 686 435 652 416C586 472 467 483 403 460Q350 439 306 393C264 349 235 321 202 317Q175 325 159 309Q148 297 170 285Q195 274 217 293Z'],
  tonganosaurus: ['#d8e5ce', [110,187], [450,400,443,529,27], [632,366,641,530,39], 57,
    'M137 187C209 159 248 189 308 235C364 280 390 315 442 322C492 325 526 284 588 299Q631 310 664 340C729 397 766 439 815 445Q864 452 906 427Q883 470 824 474C751 481 703 435 674 410C601 467 520 481 456 454C390 430 341 365 292 302C223 215 186 206 119 213Q91 220 79 207Q69 195 87 184Q111 170 137 187Z'],
  traukutitan: ['#dbdfed', [147,240], [358,370,350,529,32], [560,381,558,530,41], 58,
    'M172 238C225 222 257 269 303 290Q330 301 358 285C417 265 498 286 562 327C626 368 679 386 737 391Q828 397 905 350Q884 401 807 423C728 448 663 428 602 406C537 471 435 471 360 443C310 424 274 386 242 327C219 285 193 261 158 263Q129 273 112 256Q101 244 121 233Q147 219 172 238Z'],
  triunfosaurus: ['#e7ddc9', [218,199], [410,387,397,529,32], [589,409,595,530,38], 56,
    'M243 201C286 217 284 273 332 297Q367 315 404 297C485 270 554 307 608 347Q653 380 707 404C780 437 839 447 900 407Q880 457 809 473C739 483 674 453 621 426C550 484 468 480 412 451C353 424 312 384 282 324C249 261 248 235 225 223Q198 234 184 215Q174 203 194 193Q219 179 243 201Z'],
};

function quad(id, evidence) {
  const [color, [x, y], fore, hind, step, outline] = poses[id];
  const far = ([x, y, u, v, w]) => [x+step-10, y+10, u+step, v-15, w-6];
  return leg(far(fore), '#d9cfdf') + leg(far(hind), '#d9cfdf') + dash(outline, color)
    + leg(fore, color) + leg(hind, color)
    + detail(`M${x-29} ${y+13}q13 5 31-1`, edge, 3.6)
    + oval(x, y, 4.9, 4.9, edge, 'stroke="none"') + evidence;
}

const vertebrae = {
  neck: 'M-19 2l6-5 12-1 6-7 6 1 4 7 6 4-2 8q-19 3-37 1Z',
  ridge: 'M-17 0l6-6 7-1 1-6 9-2 1 7 10 5 2 11q-15 4-35 2Z',
  back: 'M-17 2l6-5 5-8 1-10 9-2 4 13 10 7 3 12q-19 5-38 2Z',
  tail: 'M-15 1l4-7 8-2 5-7 7 3 3 8 6 2q8 6 0 14q-15 3-32 0q4-6-1-11Z',
  flat: 'M-15 0l9-5 4-8 9 2 3 8 8 2v13q-19 4-32 0q5-6-1-12Z',
  hollow: 'M-19 0l9-9 5-7 10 2 5 8 11 5q6 6 1 14q-22 8-40 1q4-7-1-14Z',
  swollen: 'M-19 3l7-7 5-11q8-10 17-2l3 12 7 8-2 10q-19 4-37 0Z',
  whip: 'M-17 1q9 2 17 2q8 0 15-3l1 10q-8-2-16-2q-9 0-17 3Z',
  forward: 'M-15 1l5-6 2-8 7-2 5 8 12 4q8 5 2 14q-17 4-32 0Z',
};
const chain = (points, color = gold, form = 'tail') => points.map(([x, y, s, a = 0, stretch = 1]) =>
  placed(x, y, a, fossil(vertebrae[form], color), s*stretch, s)).join('');
const series = (count, x, y, dx, dy, curve, s, end, stretch = 1) =>
  Array.from({ length: count }, (_, i) => {
    const t = i/(count-1);
    return [x+dx*t, y+dy*t+curve*Math.sin(Math.PI*t), s+(end-s)*t,
      Math.atan2(dy+curve*Math.PI*Math.cos(Math.PI*t), dx)*180/Math.PI, stretch];
  });
function longBone(x, y, n, w, color, a = 0) {
  return placed(x, y, a, fossil(`M${-w} 3Q0-8 ${w} 1Q${w+2} ${n*.15} ${w*.65} ${n*.29}
    Q${w*.30} ${n*.51} ${w*.54} ${n*.79}Q${w*.92} ${n*.91} ${w*.72} ${n}
    Q0 ${n+7} ${-w*.74} ${n}Q${-w*.9} ${n*.9} ${-w*.46} ${n*.8}
    Q${-w*.36} ${n*.51} ${-w*.78} ${n*.28}Q${-w-3} ${n*.14} ${-w} 3Z`, color));
}
const ribs = (x, y, n, color) => Array.from({ length: n }, (_, i) =>
  bone(`M${x+i*23} ${y+i%2*4}q-13 13 ${-4+i*2} ${39-i%2*8}`, color, 5)).join('');
const feet = (x, y, color, n = 3) => Array.from({ length: n }, (_, i) =>
  fossil(`M${x+i*9} ${y+i%2*4}q5-4 9-1l-5 8q-5 4-8 0Z`, color)).join('');
const hip = (x, y, color, a = 0) => placed(x, y, a,
  fossil('M-29 1q8-13 25-16q15-4 33 4l12 11-9 9-17-2-7 16-11-3-7-12-19 3Z', color));
const tooth = (x, y, a, color, s) => placed(x, y, a,
  fossil('M-6 5q-5-9-3-16q4-8 9-9q8 2 9 9q0 11-6 17Z', color), s);

const drawings = {
  // Gorscak & O’Connor (2019): show the expanded rear face in an oblique view.
  mnyamawamtuka: ['d4-11', 'Mnyamawamtuka', 'Heart-ended tail bones, neck bones and leg bones', ['Heart-ended tail bones', 'Neck and leg bones'], () =>
    [[682,394,.95,22],[716,411,.76,18],[744,422,.58,11]].map(([x,y,s,a]) =>
      placed(x,y,a,fossil(vertebrae.tail)
        + fossil('M11 1q7-11 13-4q7 8-7 19q-14-4-15-11q0-7 9-4Z','#ffe294'),s)).join('')
    + chain([[226,269,.63,39],[261,300,.76,46],[289,332,.82,43],[322,355,.85,30]],teal,'neck')
    + longBone(398,381,74,14,teal,3) + longBone(601,393,71,16,teal,-2)
    + longBone(604,470,52,10,teal,1)],
  // Britt et al. (2017): holotype anterior dorsals; forked ribs are referred material.
  moabosaurus: ['d4-11', 'Moabosaurus', 'Three low-ridged back bones and fork-tipped neck ribs', ['Low-ridged back bones', 'Fork-tipped neck ribs'], () =>
    chain([[406,341,.98,-10],[444,334,1.05,-6],[484,333,1.06,2]],gold,'ridge')
    + bone('M185 331q28 4 53 18l24 2m-24-2 16 15m17-10q23 7 47 19l25-3m-25 3 19 14',teal,6),
    'Dashes show a possible shape. Bones came from many finds.'],
  // Mannion (2011): basicranium, five crowns and the first three cervicals.
  mongolosaurus: ['d4-11', 'Mongolosaurus', 'Back of the skull, narrow teeth and the first three neck bones', ['Skull piece and teeth', 'First three neck bones'], () =>
    fossil('M164 220l9-10 12 4 6 11-10 6-14-4Z')
    + [0,1,2].map(i => placed(140+i*6,232,-4,fossil('M0 0l4-1-1 7-2 2Z'))).join('')
    + chain([[195,237,.56,36,.78],[215,254,.68,51,.88],[236,277,.82,50,1.08]],teal,'neck')],
  // Royo-Torres et al. (2020): the tooth, two caudals and pieces of the limbs and hip.
  narindasaurus: ['d4-11', 'Narindasaurus', 'One lopsided tooth, hollow-sided tail bone and shin bones', ['Tooth and tail bones', 'Lower leg bones'], () =>
    placed(103,277,-10,fossil('M-9-2q3-6 7-3q7-8 12-1q4 5-6 15q-3 3-3 8h-5q1-6-4-10q-3-3-1-9Z'))
    + placed(668,386,29,fossil(vertebrae.hollow) + pocket('M0 2q6-5 15-3q4 6-3 9q-8 2-12-6Z'),1.03)
    + chain([[790,455,.62,14]],gold,'flat')
    + longBone(620,471,52,11,teal,-3) + longBone(633,474,48,5,teal,1)],
  // Xing et al. (2015): one braincase, with rear opening and low occipital knob.
  nebulasaurus: ['d4-11', 'Nebulasaurus', 'One braincase with a wide opening seen from behind', ['One braincase'], () =>
    fossil('M213 360l27-19 35-6 32-30 47-8 35-31 58 7 31-16 46 12 65 4 26 26 48 10 41 34 41 10 10 26-35 17-35-5-38 27-60 1-28 25-42-5-24 19-33-4-24-20-43 1-38-25-49-2-29-24-33-1-23-21Z')
    + fossil('M312 357q21-27 53-34l38-34 40 6 33-15 33 11 54 3 28 31 42 13 14 26-34 15-33-9-39 24-37-4-31 16-34-16-36 4-44-24-30 7Z','#ffdf94')
    + pocket('M414 365q21-34 61-35q44-1 68 35q-7 30-28 33q-31-10-72 0q-22-9-29-33Z','#87684a')
    + fossil('M437 409q18-17 43-16q29-1 47 17q-3 36-45 38q-41-1-45-39Z','#edb557')
    + detail('M244 369q35-1 62-27m-20 47q51-2 79 15m215-1q44-14 76-16m-237-80 45-18m43 2 35 18m-79 111q22 15 45 0'),
    'The braincase is the bone that held the brain.'],
  // Salgado, Apesteguía & Heredia (2005), MCS-5; osteoderm arrangement is unknown.
  neuquensaurus: ['d4-11', 'Neuquensaurus', 'Two skin bones, hip bones and sturdy hind leg bones', ['Two skin bones', 'Hip and back leg bones'], () =>
    fossil('M468 348q8-11 23-10q15 0 23 14q-21 11-46-4Z')
    + fossil('M520 340q9-8 21-4q8 1 12 10q-19 7-33-6Z')
    + detail('M478 347q12-5 22 1')
    + hip(599,392,teal,13)
    + longBone(603,422,56,19,teal,-2) + longBone(606,485,36,13,teal,0),
    'Dashes show a possible shape. Skin bone spots are guesses.'],
  // Apesteguía (2007); Lerzo (2026): one lost dorsal, figured in two pieces.
  nopcsaspondylus: ['d4-12', 'Nopcsaspondylus', 'One lost tall back bone with large hollows', ['One lost back bone'], () =>
    fossil('M300 339l12-18q51 44 108 25q25-14 24-60l-3-69 27-23 31 1 31 17-14 31 6 45q0 26 24 40q38 14 100-23l10 23q-32 38-64 53l-23 48-23 16-30-13-36 8-31-7-22 18-21-19-15-39q-59-18-91-54Z')
    + pocket('M420 385q15-29 36-32q18 17 5 47l-16 13Z')
    + pocket('M509 354q27-2 50 17q-5 35-33 47l-23-20Z')
    + detail('M474 213q11 70 0 133l-17 29m34-37 14 34 39-22m-184 16q44 18 66 8m133-8 63-36')
    + fossil('M428 479l15-19 21 5 13-16 12 13 30-3 19 20-7 34-28 15-40-3-30-13Z','#f0b858')
    + pocket('M461 479q24-9 52 3l-5 23q-24 9-45-7Z'),
    'An old picture is our clue to this lost bone.'],
  // Csiki et al. (2010), UBB NVM1: dorsal and caudal remains, pelvis and two unguals.
  paludititan: ['d4-12', 'Paludititan', 'Back and tail bones, a hip bone and two toe claws', ['Back and tail bones', 'Hip bone and toe claws'], () =>
    chain([[430,330,.68,-6],[455,328,.75,1],[482,331,.76,8]],gold,'back')
    + chain([[593,380,.76,28],[620,397,.65,20],[646,410,.53,15],[674,419,.54,8],[698,421,.46,-2]])
    + hip(552,379,teal,16) + feet(535,527,teal,2)],
  // Calvo & Porfiri (2010), MUCPv-417: slender 123 cm left humerus and five caudals.
  panamericansaurus: ['d5-10', 'Panamericansaurus', 'A long upper arm bone and five tail bones', ['Long upper arm bone', 'Five tail bones'], () =>
    longBone(437,360,104,14,gold,2)
    + chain([[675,378,1,36],[704,402,.84,36],[731,424,.74,30],[767,443,.66,21],[796,454,.58,13]],teal)],
  // Filippi & Garrido (2008): the grooves are in two anterior cervical vertebrae.
  pitekunsaurus: ['d5-10', 'Pitekunsaurus', 'A tooth, skull pieces and neck bones with small grooves', ['Tooth and skull pieces', 'Neck bones with grooves'], () =>
    fossil('M120 275l9-8 13 3 10 9-7 8-14-3-12 1Z')
    + tooth(100,289,166,gold,.46)
    + [[163,292,.58,4],[195,301,.72,17],[226,316,.76,28],[302,369,.98,36]].map(([x,y,s,a],i) =>
      placed(x,y,a,fossil(vertebrae.neck,teal) + (i===1 || i===2
        ? detail('M-3-2q7-4 14 0m-16 5q9-5 17-1','#347782',2.4) : ''),s)).join('')],
  // Zhang (1988), CV 00732: a dentary fragment with 18 positions, not a row of exposed teeth.
  protognathosaurus: ['d5-10', 'Protognathosaurus', 'Front of a lower jaw with eighteen tooth spots', ['Lower jaw piece', 'Replacement teeth'], () =>
    fossil('M201 385q16-49 57-79q31-23 75-24q72 0 128 23q82 34 155 32l54-12 39 5 31-12 18 15-14 21 9 18-21 15 5 24-22 17-42-3-40 20q-66 16-140-14q-68-25-122-24q-73-1-118 39q-26 20-48 4l-17-24Z')
    + fossil('M208 398q30-74 103-86q58-11 132 18q133 47 244 21l45-17 26-1-14 21-38 19q-102 44-263-8q-109-35-164 4q-37 23-58 69l-17-20Z','#ffdf94')
    + detail('M255 420q50-52 116-48q55 1 120 27m37 12q95 35 175-7m-430 0q24-18 42-20')
    + [376,358,344,334,330,330,332,335,342,350,357,364,369,372,373,371,367,361].map((y,i) => {
      const x = 245 + 27*i;
      return oval(x,y,7,5,'#a16c3b','stroke-width="2.3"')
        + ([3,7,11].includes(i) ? placed(x,y-1,12,fossil('M-5 1q0-8 8-17q5 6 3 14q-5 5-11 3Z',teal),.82) : '');
    }).join(''),
    'This one jaw piece has 18 spots for teeth.'],
  // Hechenleitner et al. (2020), CRILAR-Pv 614: articulated anterior to middle caudals.
  punatitan: ['d5-10', 'Punatitan', 'Thirteen joined tail bones, ribs and a neck piece', ['13 joined tail bones', 'Ribs and neck piece'], () =>
    chain(series(13,615,354,184,105,24,.73,.40,.73),gold,'forward')
    + ribs(423,340,3,teal)
    + placed(333,347,23,fossil('M-20 1l8-5 9 2 5-10 10 2 2 9 7 4-4 9-25-2-11-3Z',teal))],
  // Bonaparte (1996); Carballido et al. (2012): no dorsal material; arch is inferred.
  rayososaurus: ['d5-10', 'Rayososaurus', 'Racket-shaped shoulder blade, thigh and lower leg pieces', ['Wide shoulder blade', 'Back leg pieces'], () =>
    fossil('M363 410q-10-13 1-24l20-13 22-3 37-15q9-22 38-27l28 3 9 12-8 15-21 9-35 2-39 14-30 22-11 10Z')
    + detail('M377 399q30-23 68-34m9-7q24-12 51-16')
    + fossil('M574 418l12 6 7-5 12 5q-7 24-1 42l6 10-5 10q-18 6-31-1l-2-10q10-21 2-57Z',teal)
    + fossil('M600 489q9-6 17 0l-2 11-4 15-6-4-3 4-2-11Z',teal)],
  // Upchurch et al. (2021), IVPP V11121-1: the only specimen is one partial right forelimb.
  rhomaleopakhus: ['d5-10', 'Rhomaleopakhus', 'One front leg with two thick forearm bones', ['Upper arm, wrist and foot', 'Thick forearm bones'], () =>
    placed(468,196,10,
      fossil('M-73 2q33-27 84-20q40 2 68 20l-5 29-26 21-26 3-8 40 7 22-4 27-25 16-58-4-14-16 12-27 2-33-11-17-27-15Z')
      + detail('M-53 17q34-30 104-17m-73 57q41 13 31 48m-56 34q33-13 70-2'))
    + fossil('M377 360l17-21 39-2 19 13 13 25-9 24-7 32 3 22-17 17-40-1-16-14 9-26 2-29-11-22Z',teal)
    + fossil('M463 387q-10-19 1-34l20-6 20 9 7 18-8 24-8 43 2 16q-17 19-36 4l1-20 6-38Z',teal)
    + detail('M403 355q22 12 26 32l-9 56m58-75q12 18 3 46l-6 33','#397e85')
    + fossil('M407 476q29-11 58-2l14 8-9 10-55 2-13-9Z')
    + feet(396,495,gold,5)
    + detail('M409 500l-17 31m33-27-14 29m29-27-8 28m22-27-1 25m13-24 6 21',ink,12)
    + detail('M409 500l-17 31m33-27-14 29m29-27-8 28m22-27-1 25m13-24 6 21',gold,8),
    'Only part of one front leg is known.'],
  // Gorscak et al. (2017), RRBP 02100: partial expanded neck spines and nearly complete humerus.
  shingopana: ['d5-10', 'Shingopana', 'Rounded neck bone tops, ribs and an upper arm', ['Rounded neck bone tops', 'Upper arm and ribs'], () =>
    chain([[265,272,.72,47],[289,299,.85,40],[322,322,.91,27],[360,336,1.05,14]],gold,'swollen')
    + longBone(416,387,75,15,teal,4) + ribs(459,328,4,teal)],
  // Harris & Dodson (2004), ANS 21122: braincase, neck and distal caudal centra.
  suuwassea: ['d5-11', 'Suuwassea', 'Part of the skull, neck bones and slender tail bones', ['Skull and neck pieces', 'Slender tail bones'], () =>
    fossil('M126 257l11-8 12 7 6 12-14 5-11-4Z')
    + chain([[168,269,.57,13],[193,281,.65,28],[215,301,.77,37],[247,327,.77,37]],gold,'neck')
    + chain([[572,378,.66,37],[605,407,.52,35],[678,453,.38,16],[700,457,.33,8],[722,455,.31,-8],
      [744,450,.29,-15],[764,442,.26,-21],[783,433,.23,-26]],teal,'whip')],
  // Averianov & Skutschas (2017) and Averianov et al. (2025): separately found cervical.
  tengrisaurus: ['d5-11', 'Tengrisaurus', 'Tail bones with rounded rear ends and a possible neck bone', ['Tail bones', 'Possible neck bone'], () =>
    chain([[631,374,1.04,18],[675,397,.91,20],[737,421,.65,10]])
    + chain([[330,371,1.08,30,1.07]],teal,'neck'),
    'Dashes show a possible shape. The neck bone may fit.'],
  // Li et al. (2010): right limbs; the measured front limb is shorter.
  tonganosaurus: ['d5-11', 'Tonganosaurus', 'Shorter front leg bones, longer back leg bones and neck bones', ['Neck bones', 'Front and back leg bones'], () =>
    chain([[196,201,.59,12,1.28],[224,211,.62,22,1.31],[254,226,.65,32,1.34],
      [283,247,.71,39,1.36],[318,278,.75,43,1.36],[351,313,.78,40,1.36]],gold,'neck')
    + longBone(450,403,62,12,teal,4) + longBone(446,473,47,8,teal,4) + feet(424,527,teal)
    + longBone(632,367,85,16,teal,-5) + longBone(637,460,60,11,teal,-3) + feet(623,526,teal)],
  // Juárez Valieri & Calvo (2011), MUCPv 204: middle caudals have flat rear faces.
  traukutitan: ['d5-11', 'Traukutitan', 'Thirteen tail bones and the two thigh bones', ['13 tail bones', 'Two thigh bones'], () =>
    chain(series(5,586,354,96,44,2,.75,.56,.81))
    + chain(series(8,703,404,138,-10,13,.50,.30,.79),gold,'flat')
    + longBone(605,368,83,15,teal,-3) + longBone(561,382,95,21,teal,1)],
  // Mannion & Carvalho (2026): three joined front caudals, three haemal arches and an ischium.
  triunfosaurus: ['d5-11', 'Triunfosaurus', 'Three tail bones, arches below the tail and a hip bone', ['Tail bones and arches', 'Hip bone'], () =>
    [[625,375,1,18],[658,392,.88,23],[687,409,.85,25]].map(([x,y,s,a]) => placed(x,y,a,
      fossil('M-16 0l8-6 7-5-3-7 22-4 4 5-12 9 2 6 6 2 1 11q-15 5-34 2Z'),s)).join('')
    + bone('M624 389l1 14 9 9m22-6 1 13 10 8m20-5 2 12 8 6',gold,5)
    + fossil('M574 371q9-15 25-14l14 11-3 12-10 8q-10 22-30 38l-20 3-6-9 19-18 8-16Z',teal)],
};

const pictureFile = id => `images/topics/${id}-o.png`;

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const [id, [, name, , keys, draw, caption]] of Object.entries(drawings)) {
      const art = draw();
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(name, poses[id] ? quad(id, art) : art, keys, caption)}`);
      const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
        const { x, y, width, height } = node.getBBox();
        return x < 55 || x+width > (nodes.length === 4 && y > 589 && x < 490 ? 473 : 895) || y+height > 660;
      }).map(node => node.textContent));
      if (overflow.length) throw new Error(`Text exceeds its card area: ${id}: ${overflow.join('; ')}`);
      writeText(at(pictureFile(id)), await page.screenshot());
    }
    if (sheet) {
      await page.setViewportSize({ width: 1584, height: 970 });
      await page.setContent(`<style>body{margin:14px;background:white;display:grid;grid-template-columns:repeat(5,300px);gap:14px}img{display:block;width:300px;height:225px}</style>`
        + Object.keys(drawings).map(id => `<img alt="${id}" src="data:image/png;base64,${readFileSync(at(pictureFile(id))).toString('base64')}">`).join(''));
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
    const src = pictureFile(id);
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
if (!mode) throw new Error('Usage: node scripts\\topic-art-o.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode === '--publish') publish();
else await render(mode, sheet);
