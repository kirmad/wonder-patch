import { createRequire } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

// Card and SVG primitives follow topic-art-k.mjs.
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
const detail = (d, color = '#8a6442', w = 4) => path(d, 'none', `stroke="${color}" stroke-width="${w}"`);
const shadow = 'stroke="none"';

function card(name, art, keys, caption = 'Bright colors show fossils. Dashes show a possible shape.') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
  <rect width="960" height="720" fill="url(#paper)"/>
  ${label(63, 88, name, 58, 800)}${label(66, 136, caption, 28, 540)}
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
  malarguesaurus: ['#e8d9cb', [143,251,'M114 263q16 4 35-2'], [402,401,395,529,35], [605,399,613,530,43], 56,
    'M164 251C235 257 262 310 326 323Q362 334 397 322C484 288 566 309 631 351C686 386 731 422 786 428Q858 436 911 399Q883 447 820 460C750 473 691 443 656 427Q556 487 415 467C344 456 305 421 264 365C219 305 185 280 153 276Q128 283 110 268Q101 253 120 244Q141 232 159 245Z'],
  mendozasaurus: ['#dbdfcb', [248,221,'M220 235q12 4 31-2'], [407,367,400,530,40], [650,411,657,530,44], 58,
    'M268 220C305 231 314 266 352 279C421 259 490 286 544 312C603 338 646 350 688 384Q738 425 792 424Q844 423 902 388Q873 435 810 454Q744 470 694 436C603 500 484 501 414 472C359 456 319 422 297 367C276 310 277 263 252 244Q227 253 213 239Q202 224 220 213Q247 195 268 220Z'],
  menucocelsior: ['#e5dbeb', [165,309,'M137 320q15 5 31-2'], [373,405,371,529,27], [560,401,564,530,31], 47,
    'M187 308Q244 298 309 328Q340 339 362 335Q446 302 531 330Q576 344 621 370Q713 427 783 411Q852 396 902 416Q841 422 798 443C724 468 660 435 606 414C541 461 451 471 380 453Q311 437 270 381Q222 334 174 331Q144 338 132 324Q121 314 143 301Q166 290 187 308Z'],
  muyelensaurus: ['#d7e7e1', [128,192,'M102 203q12 3 28-2'], [390,380,386,529,21], [566,395,565,530,26], 46,
    'M151 191C224 181 246 221 289 262Q330 301 374 314C427 303 503 311 557 337Q608 359 658 386C740 430 822 407 914 353Q866 409 814 429C739 458 667 433 607 407C540 447 448 447 384 425C325 402 282 343 247 293C207 238 174 214 136 212Q116 220 98 206Q89 195 104 185Q124 173 144 186Z'],
  narambuenatitan: ['#dce2ed', [216,288,'M185 301q18 5 34 0'], [405,373,405,529,29], [585,403,589,530,33], 52,
    'M237 286C301 268 320 316 368 317C430 291 490 305 550 334Q602 353 649 375Q717 403 784 400Q844 395 893 367Q869 410 800 430C733 449 663 421 619 416Q554 466 424 457C363 454 315 416 291 373C266 331 242 314 224 311Q198 319 181 306Q167 294 186 283Q211 272 237 286Z'],
  ninjatitan: ['#e6decb', [117,285,'M92 298q17 4 30-2'], [353,401,346,529,28], [605,411,610,530,37], 56,
    'M143 283C238 253 274 320 341 323Q366 326 395 317Q505 285 607 346C677 389 720 445 793 458Q864 470 906 439Q883 481 809 485C742 488 679 455 645 433C562 479 427 486 371 460Q309 433 274 389C235 344 197 310 126 311Q102 318 87 303Q78 292 94 280Q118 267 139 279Z'],
  normanniasaurus: ['#dce8d7', [203,225,'M176 241q16 3 33-1'], [390,360,382,529,29], [583,403,590,530,35], 50,
    'M223 229C264 244 264 294 319 308Q348 317 382 298C448 281 529 307 582 342Q640 384 691 402C754 433 817 428 894 378Q867 432 800 453C738 473 678 450 629 425C570 473 455 473 398 451C326 429 297 385 270 326C254 283 233 252 210 247Q185 257 173 245Q159 232 175 220Q197 203 216 218Z'],
  macrurosaurus: ['#d8e6e3', [116,333,'M90 345q14 5 32-1'], [318,409,308,529,27], [499,402,504,530,33], 48,
    'M141 331C199 303 243 335 283 346Q303 352 331 333C409 307 476 314 522 341Q570 370 624 384C718 405 795 382 915 337Q862 397 752 420Q640 444 547 419C475 466 385 474 333 454Q283 432 239 391C210 368 181 353 128 355Q100 364 86 348Q77 337 93 325Q114 312 141 331Z'],
  pukyongosaurus: ['#e5dbe9', [201,191,'M175 204q18 5 32-1'], [392,366,383,529,26], [620,410,621,530,33], 50,
    'M222 193C255 207 266 272 309 290Q340 304 380 290C441 271 511 294 571 327C637 366 710 429 789 447Q851 462 902 438Q872 478 801 476C730 476 672 451 643 428C567 472 452 469 398 448C327 421 286 369 257 296C242 252 228 223 210 213Q182 223 169 209Q155 197 175 183Q203 169 222 193Z'],
  brohisaurus: ['#dfdfcd', [166,273,'M138 286q17 5 36 0'], [365,405,358,529,28], [553,401,557,530,35], 49,
    'M190 274C235 286 254 325 305 337Q335 343 375 326C453 304 510 316 565 343Q617 371 662 401C736 449 817 463 881 420Q849 472 788 482C719 485 662 452 605 421C541 466 441 485 374 458Q311 440 266 381C227 330 203 305 175 296Q151 305 133 291Q121 280 141 266Q167 250 190 274Z'],
  dinodocus: ['#d9e3ec', [127,230,'M96 241q18 4 34 0'], [412,389,402,529,34], [630,393,628,530,42], 59,
    'M151 227C229 210 263 264 322 301Q352 320 401 312C489 284 572 302 633 337C694 370 737 407 794 417Q846 430 907 414Q859 456 791 450Q723 445 675 414C587 472 491 482 419 460C344 436 293 391 254 333Q191 252 136 251Q112 261 92 244Q80 229 102 216Q126 203 151 227Z'],
  jiutaisaurus: ['#e5dccb', [150,319,'M119 331q18 4 38-1'], [362,418,355,529,24], [520,420,525,530,30], 46,
    'M173 315C237 317 261 350 319 355C382 326 472 337 523 361Q582 388 628 417C713 470 810 461 920 398Q884 452 814 475C727 501 642 477 561 442C508 482 423 493 365 476Q314 460 276 414C223 355 190 340 157 340Q132 350 115 335Q100 324 122 312Q149 296 173 315Z'],
  qinlingosaurus: ['#dfd9e8', [222,302,'M194 316q14 4 33-1'], [391,405,386,529,31], [609,394,609,530,38], 52,
    'M244 300C287 305 289 340 339 345C423 307 510 299 585 321C649 340 702 395 753 421Q822 454 899 428Q862 466 799 467C742 468 696 443 651 419C573 461 469 477 396 459C339 446 300 407 269 358Q243 325 232 325Q207 332 190 320Q178 306 199 295Q221 280 244 300Z'],
  zizhongosaurus: ['#e4ded2', [170,211,'M142 225q18 4 32-1'], [371,350,364,529,26], [584,407,591,530,33], 50,
    'M193 210C241 215 267 264 305 284Q331 298 370 281C433 278 498 310 558 349Q627 393 697 423Q789 457 897 403Q870 445 808 464C728 487 661 457 626 433C550 484 445 469 385 444C314 413 280 373 247 310Q211 240 179 235Q158 245 137 229Q124 216 145 202Q170 188 193 210Z'],
  gilmoreosaurus: ['#d5e5d8', [229,305,'M105 357q32 9 75-5'], [349,425,318,529,20], [574,383,547,530,45], 53,
    'M103 340Q123 327 157 325Q174 297 197 289Q229 279 252 294Q277 304 290 329Q318 359 369 351C462 306 557 291 634 331C715 372 786 394 905 363Q877 401 806 420Q738 437 657 414C584 470 469 485 387 461Q298 440 239 376Q202 380 167 377L115 374Q94 367 103 340Z'],
};

function quad(id, evidence) {
  const [color, [eyeX, eyeY, mouth], fore, hind, step, outline] = poses[id];
  const far = ([x, y, u, v, w]) => [x+step-11, y-13, u+step, v-16, w-6];
  return leg(far(fore), '#d9cfdf') + leg(far(hind), '#d9cfdf') + dash(outline, color)
    + leg(fore, color) + leg(hind, color) + path(mouth, 'none', `stroke="${edge}" stroke-width="3.6"`)
    + oval(eyeX, eyeY, 5, 5, edge, shadow) + evidence();
}

const shapes = {
  neck: 'M-17 1q2-6 7-5l11-2 6-5 5 1 4 7 3 2-1 7q-20 1-35 2Z',
  wide: 'M-17 5l5-6 2-9-3-7 7-6 16 1 5 7-4 9 3 6 6 5-2 7-31 1Z',
  back: 'M-15 2l6-3 3-8 2-10 8-1 4 12 7 5 1 11q-15 4-31 0Z',
  tail: 'M-14 1l5-3 2-6 8-2 5 7 7 2q10 6 0 12q-15 2-27 0q5-6 0-10Z',
  low: 'M-18 1l6-4 3-6 10-1 7 5 11 2q-4 7 0 13q-19 4-38 0q3-5 1-9Z',
  wave: 'M-19 1Q-14-6-10-15Q-4-18 1-10Q4-2 17-4l5 8-3 11q-19 4-38 0l4-7Z',
  scooped: 'M-17 0l7-6 2-10 10-1 5 10 11 8q9 6 1 11q-17 4-36 1q8-6 0-13Z',
  doubleScoop: 'M-18 0l10-4 5-10 9 1 5 9 9 4q-9 5-1 12q-19 5-37 0q8-5 0-12Z',
  chip: 'M-15 1l6-5 5 2 3-7 6 5 6-1 4 8-2 6-13 2-13-3Z',
};
const placed = (x, y, a, content) => `<g transform="translate(${x} ${y}) rotate(${a})">${content}</g>`;
const chain = (points, color = gold, form = 'tail') =>
  points.map(([x, y, s, a = 0, stretch = 1]) => placed(x, y, a,
    `<g transform="scale(${s*stretch} ${s})">${fossil(shapes[form], color)}</g>`)).join('');
function series(count, x, y, dx, dy, curve, s, end, stretch = 1) {
  return Array.from({ length: count }, (_, i) => {
    const t = i/(count-1);
    return [x+dx*t, y+dy*t+curve*Math.sin(Math.PI*t), s+(end-s)*t,
      Math.atan2(dy+curve*Math.PI*Math.cos(Math.PI*t), dx)*180/Math.PI, stretch];
  });
}
function longBone(x, y, length, breadth, color = gold, a = 0) {
  return placed(x, y, a, fossil(`M${-breadth} 3Q0-8 ${breadth} 1Q${breadth+1} ${length*.16} ${breadth*.63} ${length*.29}
    Q${breadth*.29} ${length*.53} ${breadth*.48} ${length*.79}Q${breadth*.85} ${length*.91} ${breadth*.7} ${length}
    Q0 ${length+6} ${-breadth*.69} ${length}Q${-breadth*.83} ${length*.9} ${-breadth*.48} ${length*.8}
    Q${-breadth*.34} ${length*.51} ${-breadth*.78} ${length*.28}Q${-breadth-3} ${length*.14} ${-breadth} 3Z`, color));
}
const ribs = (x, y, n, color) => Array.from({ length: n }, (_, i) =>
  bone(`M${x+i*23} ${y+i%2*4}q-13 13 ${-4+i*2} ${39-i%2*8}`, color, 5)).join('');

function tiltedTail(x, y, scale, angle, color) {
  return placed(x, y, angle, `<g transform="scale(${scale})">`
    + fossil('M-100 31q7-20 2-44l13-14 14-9-9-43-13-26 13-7 24 11 24 45 21 16 52 15 13-2 20 9q28 4 44 31q8 33-11 60q-43 21-105 19l-66-7q-33-2-36-54Z', color)
    + fossil('M-98-13q23-12 44 13q14 28 1 61q-11 18-34 11q-23-15-22-52q1-21 11-33Z', color === gold ? '#edb657' : '#50b4c1')
    + detail('M-71-93q11 28 27 52l28 24m-50-14q44 35 112 36m-99 31q77 17 141-5m-174-34q-13 28 1 53', color === gold ? '#8a6442' : '#32717d')
    + '</g>');
}

const drawings = {
  // González Riga, Previtera & Pirrone (2009), plus the caudal comparison in Gómez et al. (2024).
  malarguesaurus: ['d5-09', 'Malarguesaurus', 'Tail bones, ribs and leg pieces', ['Tail bones', 'Ribs and leg pieces'], () =>
    chain([[651,381,1.14,24],[682,396,.95,24],[730,423,.71,14],[753,432,.64,10],[824,442,.48,-10],[845,437,.41,-18],[862,430,.36,-22]], gold, 'wave')
    + ribs(442,359,2,teal) + fossil('M388 407l14-3 9 4-3 23-8 10-13-6Z',teal)
    + fossil('M589 408q15-9 29 1l5 15-10 36-10-3-9 3-9-10 9-27Z',teal)],
  // González Riga et al. (2018): broad spines, not abnormally shortened vertebrae.
  mendozasaurus: ['d5-09', 'Mendozasaurus', 'Wide neck bones and right hind foot bones', ['Wide neck bones', 'Back foot bones'], () =>
    chain([[289,272,.72,52],[309,298,.96,38],[341,318,1.10,25],[374,332,1.24,17],[414,346,1.29,11]], gold, 'wide')
    + bone('M651 518l-22 8m25-8-15 12m19-13-8 13m12-11 2 9',teal,7),
    'Dashes show a possible shape. Bones from several dinosaurs.'],
  // Aranciaga Rolando et al. (2022), MPCN-PV-798.
  menucocelsior: ['d5-09', 'Menucocelsior', 'Tail bones, an upper arm and a lower leg', ['Tail bones', 'Arm and lower leg'], () =>
    chain(series(17,589,369,229,51,24,.58,.36,.82))
    + longBone(373,403,67,13,teal,1) + longBone(570,475,48,6,teal,4)],
  // Soto Núñez, Montenegro & Perea (2026): forward-leaning spines on both bones.
  mesetasaurus: ['d5-09', 'Mesetasaurus', 'Two tail bones with forward-leaning tops', ['Two tail bones'], () =>
    tiltedTail(345,374,1.25,-8,gold) + tiltedTail(634,403,1.04,7,gold),
    'The raised tops of these tail bones lean forward.'],
  // Calvo, González Riga & Porfiri (2007): braincase and a disarticulated bonebed.
  muyelensaurus: ['d5-09', 'Muyelensaurus', 'Part of the skull, neck, tail and a straight thigh bone', ['Skull and neck pieces', 'Tail and thigh bones'], () =>
    fossil('M134 190l8-5 12 5 4 8-11 6-14-3Z')
    + chain([[217,230,.65,36],[242,249,.63,38],[264,273,.79,45],[290,298,.80,42],[319,322,.81,33]],gold,'neck')
    + chain([[608,371,.69,25],[634,384,.62,24],[658,395,.61,20],[680,403,.57,19],[720,416,.49,9],[739,418,.46,3],[756,418,.43,-5]],teal,'low')
    + longBone(567,393,87,9,teal,1),
    'Dashes show a possible shape. Bones came from several finds.'],
  // Filippi, García & Garrido (2011): 17 caudals and a partial skull.
  narambuenatitan: ['d5-09', 'Narambuenatitan', 'Upper jaw, a neck bone and seventeen tail bones', ['Upper jaw and neck', 'Seventeen tail bones'], () =>
    fossil('M182 291q11-10 22-8l17 4 7 7-6 5-18-1-18 4-7-5Z')
    + chain([[327,341,1.14,20,1.12]],gold,'neck')
    + chain(series(17,608,371,233,29,25,.57,.35,.76),teal,'low')],
  // Gallina et al. (2021); Mannion & Carvalho (2026), doi:10.1093/zoolinnean/zlag073.
  ninjatitan: ['d5-09', 'Ninjatitan', 'A shoulder blade and a hollow-sided tail bone', ['Shoulder blade', 'One tail bone'], () =>
    fossil('M342 414q-5-14 10-27l9-21 15 9q32-17 70-32l12 15q-40 24-64 32l-29 24-10 4Z')
    + fossil('M639 386l12-12 13 5 3 8 18 10 5 19q-27 5-55-8l-1-8Z',teal)
    + oval(660,398,9,4,'#397e85','transform="rotate(19 660 398)" stroke-width="2.5"'),
    'Dashes show a possible shape. Bones may not belong together.'],
  // Le Loeuff, Suteethorn & Buffetaut (2013), MHNH-2013.2.1.1–12.
  normanniasaurus: ['d5-09', 'Normanniasaurus', 'Two tail bones, a shoulder blade and hip pieces', ['Two tail bones', 'Shoulder and hip pieces'], () =>
    chain([[637,388,1.1,26]],gold,'scooped') + chain([[745,430,.82,3]],gold,'doubleScoop')
    + fossil('M378 385q-11-9-4-22l15-11 14 2 62-24 13 13-8 10-58 17-16 17Z',teal)
    + fossil('M558 364l15-10 27 5 17 9-8 9-11-3-7 16-11-1-5-14-16 3Z',teal)
    + fossil('M576 399l12-6 8 10-11 18-10-1-8-9Z',teal)],
  // Le Loeuff (1993); Open Paleo summarizes the worn lectotype centrum (NHMUK R151).
  iuticosaurus: ['d6-08', 'Iuticosaurus', 'The worn middle tail bone that anchors the name', ['One worn tail bone'], () =>
    fossil('M321 338q20-48 59-59q44-9 89 9q41 13 72 3q38-15 71 3q50 29 43 90q-4 50-42 68q-37 18-82 1q-31-8-66 3q-57 18-96 2q-61-28-48-120Z')
    + fossil('M335 328q29-41 64-21q34 25 25 74q-5 53-36 66q-38 9-60-30q-16-43 7-89Z','#edb657')
    + detail('M352 336q17-22 36-13q24 12 22 52q-4 39-23 51m53-111q70 32 156 8m-141 101q68-16 124 5m37-117q23 16 23 43'),
    'This worn piece comes from the middle of the tail.'],
  // Seeley (1876): separate tail finds, conventionally combined; sample each group.
  macrurosaurus: ['d6-08', 'Macrurosaurus', 'Larger and smaller tail bones from separate finds', ['Larger tail bones', 'Smaller tail bones'], () =>
    chain(series(9,545,367,130,34,10,.60,.37,.85),gold,'tail')
    + chain(series(9,732,401,129,-26,5,.34,.23,.95),teal,'low'),
    'Dashes show a possible shape. The two finds may not match.'],
  // Sauvage (1874): one worn, now apparently lost, narrow-crowned tooth.
  morinosaurus: ['d6-08', 'Morinosaurus', 'A single worn tooth', ['One worn tooth'], () =>
    fossil('M423 479q-16-75-11-151q4-66 59-134q12-14 21 5q22 56 39 114q19 64 6 163q-4 20-20 21q-47-18-94-18Z')
    + fossil('M471 194q12-14 21 5q13 32 22 62q0 24-19 41q-20-10-32-37q-10-31 8-71Z','#f3ad50')
    + detail('M439 313q-12 70 3 133m68-124q17 66 8 143m-78-2q41 0 70 15'),
    'Only one worn tooth gave this dinosaur its name.'],
  // De la Moussaye (1885); later referred teeth are not needed to show the type.
  neosodon: ['d6-08', 'Neosodon', 'The broad broken tooth the name was based on', ['One broken tooth'], () =>
    fossil('M402 433q-38-48-32-107q10-53 49-105l26 8 28 2 17 13 40 4q49 38 60 102q7 51-33 101q-25 39-48 38l-27-5-27-25-24-9Z')
    + fossil('M419 221l26 8 28 2 17 13 40 4 14 15-42 2-30-10-29-2-34-18Z','#ffdf92')
    + fossil('M402 433q32-34 68-28q50 14 66 68q-19 23-54 11l-27-25-24-9Z','#edb657')
    + detail('M430 266q-39 62-26 117m78-106q23 53 5 112m56-100q32 47 22 88m-124 53q39-13 70 33'),
    'The tooth that gave Neosodon its name was broken.'],
  // Dong, Paik & Kim (2001); the bite-marked caudal is referred rather than name-bearing.
  pukyongosaurus: ['d6-08', 'Pukyongosaurus', 'Broken neck and back bones plus a possible tail bone', ['Neck and back pieces', 'Linked tail bone'], () =>
    chain([[270,277,.74,58],[292,306,.79,49],[317,331,.86,37],[345,350,.95,28]],gold,'chip')
    + chain([[457,332,.88,7]],gold,'back')
    + fossil('M701 424l9-9 17 5 6 9 12 7-2 10q-24 6-46-10Z',teal)
    + detail('M714 430l-3 6m14-3-3 6m14-3-2 5','#32717d',2.5)],
  // Malkani (2003): many indeterminate fragments, not complete limb bones.
  brohisaurus: ['d6-08', 'Brohisaurus', 'Possible sauropod rib and limb fragments', ['Rib pieces', 'Limb bone pieces'], () =>
    bone('M398 370q-9 12-7 25m25-17q-7 11-5 25m27-26q-7 11-4 24',gold,7)
    + fossil('M354 432l9 1 9-6-2 19-4 12-10-4Z',teal)
    + fossil('M546 437l7 3 10-5 4 10-4 18-11-2-10-6Z',teal)
    + fossil('M550 491l6 3 8-5 5 7-2 14-14 2-7-7Z',teal),
    'Dashes show a possible shape. The bones are very broken.'],
  // Bohlin (1953); Barrett et al. (2002): Chinese type crown only.
  chiayusaurus: ['d6-09', 'Chiayusaurus', 'The single spoon-shaped Chinese tooth crown', ['One spoon-shaped crown'], () =>
    fossil('M429 470q4-35-19-62q-35-29-48-75q-15-51 12-84q31-36 76-50q24-9 46 3q58 28 86 74q24 38 2 80q-20 34-63 63q-18 27-16 52q-36 14-76-1Z')
    + fossil('M374 259q29-45 76-60q26-8 46 3q24 11 43 28q-39-17-71-11q-50 8-94 40Z','#ffdf92')
    + detail('M390 283q-20 50 17 92q31 32 45 63l3 15m26-219q36 32 35 77q-3 54-41 100m87-139q32 58-26 111'),
    'Just one tooth crown gave this dinosaur its name.'],
  // Agnolín et al. (2024): robust polygonal crowns with lengthwise grooves.
  clasmodosaurus: ['d6-09', 'Clasmodosaurus', 'Two examples of teeth with ridges and grooves', ['Ridged tooth crowns'], () =>
    placed(366,379,-13,
      fossil('M-68 113l-10-153 11-74 29-33 51-5 42 47 13 183-19 35-38 14-37-3Z')
      + fossil('M-38-147l51-5 14 66 8 154-24 59-37-3 12-55-15-161Z','#ffdf8a')
      + detail('M-67-108l18 42 9 166m70-206 19 53 5 140m-43-201 7 52 5 111', '#98643d', 5))
    + placed(603,390,12,
      fossil('M-54 101l-12-158 13-58 45-18 38 15 25 57 8 149-27 25-41 5-30-13Z')
      + fossil('M-8-133l38 15 11 60 8 140-13 31-41 5 7-42-10-135Z','#ffdf8a')
      + detail('M-49-91l13 51 9 126m42-190 8 51 10 130', '#98643d', 5)),
    'The tooth crowns have flat sides and long grooves.'],
  // Owen (1884), NHMUK 14695: fragments of the girdles and limbs.
  dinodocus: ['d6-09', 'Dinodocus', 'Leg bone fragments and hip pieces', ['Leg bone pieces', 'Hip pieces'], () =>
    fossil('M395 397l16-7 15 1 9 10-9 27-9 19-11 1-9 5-6-11 4-21Z')
    + fossil('M393 468l9 4 9-5-1 30-4 16-13 1-7-8Z')
    + fossil('M615 421l19 2 10-6-3 20-3 31-9-2-10 6-7-9Z')
    + fossil('M614 482l10 4 12-4 3 14-10 18-14-3Z')
    + fossil('M589 360l15-11 16 3 9-4 19 6 11 13-12 9-16-2-7 13-12-1-5-13-17 3Z',teal)
    + fossil('M609 392l12-4 8 8-8 18-12 1-6-8Z',teal)],
  // Wu et al. (2006), CAD-02: 18 contiguous caudals, with associated chevrons.
  jiutaisaurus: ['d6-09', 'Jiutaisaurus', 'Eighteen joined bones from the middle of the tail', ['Eighteen joined tail bones'], () =>
    chain(series(18,594,419,228,32,28,.46,.31,.89),gold,'low')],
  // Xue, Zhang & Bi (1996), NWUV 1112: right ilium, distal ischium and three sacrals.
  qinlingosaurus: ['d6-09', 'Qinlingosaurus', 'Two hip bones and three backbone bones at the hips', ['Hip bones', 'Three backbone bones'], () =>
    fossil('M543 375q23-25 57-27q28-3 55 18l16 11-12 9-19-3-15 18-10-5-7-13-23 3-15 13-14-1 5-14Z')
    + fossil('M607 405l10-7 9 9-10 11-17 9-10-4 4-10Z')
    + chain([[569,340,.57,-7],[591,337,.55,1],[613,340,.52,8]],teal,'back')],
  // Dong et al. (1983): a dorsal fragment, humerus and pubis are syntypes.
  zizhongosaurus: ['d6-09', 'Zizhongosaurus', 'An upper arm, a hip bone and a back fragment', ['Upper arm and hip', 'Piece of a back bone'], () =>
    longBone(371,350,113,13,gold,2)
    + fossil('M567 382l17-4 9 9-8 19-19 19-17 3-5-9 16-15Z')
    + fossil('M453 320l7-21 3-15 11-3 10 6-3 15 12 8-3 10-19 1-8 8Z',teal),
    'Dashes show a possible shape. The bones may go together.'],
  // Prieto-Márquez & Norell (2010): tooth-bearing maxilla and distinctive ilium.
  gilmoreosaurus: ['d6-09', 'Gilmoreosaurus', 'A duck-bill relative with part of a toothed upper jaw and a hip bone', ['Upper jaw and teeth', 'Hip bone'], () =>
    fossil('M147 340l20-12 12-17 8-4 26 6 11 16-7 12-29 9-33 2Z')
    + fossil('M156 346l12-2 47-8 2 7-8 6-50 9Z','#fff2c2')
    + detail('M165 347l2 8m8-10 2 8m8-10 2 8m8-10 2 8m8-10 2 7','#8a6442',2.4)
    + fossil('M513 373l24-13 28-8 34 3 31 7 9 10-7 8-21-3-16 12-12-2-10-10-20 1-30 6-11-3Z',teal),
    'Dashes show a possible shape. Bones came from several finds.'],
};

function pictureFile(id) {
  return `images/topics/${id}-n.png`;
}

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
      writeText(at(pictureFile(id)), await page.screenshot());
    }
    if (sheet) {
      await page.setViewportSize({ width: 1584, height: 1215 });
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
if (!mode) throw new Error('Usage: node scripts\\topic-art-n.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode === '--publish') publish();
else await render(mode, sheet);
