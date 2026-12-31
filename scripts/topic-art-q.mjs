import { createRequire } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

// Card palette, dashed silhouettes and SVG conventions from topic-art-o.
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
  patagosaurus: ['#e5dfc9', [157,242], [411,393,405,528,36], [614,396,622,529,43], 64,
    'M175 230C235 212 267 262 326 296Q362 320 404 301C486 265 578 284 645 338C718 397 769 451 846 451Q889 452 920 423Q903 467 848 475C771 485 707 453 663 419C604 479 481 502 413 469Q343 449 295 386C237 312 226 263 169 261Q139 271 117 253Q105 240 126 230Q150 215 175 230Z'],
  pellegrinisaurus: ['#e2d9e8', [190,222], [357,388,351,528,32], [547,400,555,529,40], 56,
    'M214 220C261 229 267 273 306 300Q333 317 359 302C426 271 510 290 568 332C635 381 660 415 735 429Q834 452 925 391Q899 447 810 462C726 477 648 445 590 417C528 479 425 479 364 450Q317 429 283 370C249 313 222 252 195 248Q166 257 152 240Q144 228 162 218Q190 205 214 220Z'],
  petrobrasaurus: ['#dce8df', [147,278], [372,407,358,528,31], [595,398,599,529,37], 56,
    'M165 269C226 266 247 300 299 322Q326 338 367 321C447 286 541 300 604 339C684 389 729 440 795 447Q852 451 906 420Q885 464 814 474C738 481 670 443 622 424C547 484 451 488 367 457Q315 439 275 395C226 339 200 300 158 295Q126 305 111 290Q99 277 120 267Q146 254 165 269Z'],
  phosphatotitan: ['#e8ddd6', [234,230], [423,401,418,527,30], [592,409,597,528,39], 53,
    'M255 222C306 231 307 279 353 309Q380 327 418 313C482 290 565 302 611 343C673 398 724 429 798 415Q840 408 867 379Q862 423 814 440C742 467 668 443 624 413C563 476 472 482 424 453Q369 428 337 370C314 329 280 258 242 248Q214 256 199 241Q188 227 208 219Q232 207 255 222Z'],
  pilmatueia: ['#d7e5df', [186,275], [398,395,387,527,28], [577,377,584,528,35], 59,
    'M212 270C230 269 247 273 266 282l-7-21q15 6 23 25l12 6-7-25q17 7 28 31l13 6-7-25q18 5 31 25l17-4-4-24q17 8 24 19C456 256 527 266 587 310C644 352 671 405 740 433Q823 464 925 425Q895 470 813 475C735 485 656 449 613 405C565 469 474 478 402 447C350 424 311 372 271 332Q233 299 199 298Q172 310 153 291Q144 277 163 269Q189 257 212 270Z'],
  pulanesaura: ['#e5e2cd', [117,398], [394,399,394,528,29], [595,380,602,529,39], 60,
    'M139 386C190 375 221 370 268 348Q318 324 366 312C445 282 528 278 592 310C658 343 699 398 759 411Q835 430 911 383Q878 442 798 449C731 458 667 427 622 400C557 471 466 490 388 462Q332 446 291 421C260 399 227 407 181 416Q155 421 133 419Q105 427 82 414Q72 400 94 389Q113 377 139 386Z'],
  qiaowanlong: ['#dce3ee', [175,194], [478,376,468,530,29], [635,401,641,529,36], 53,
    'M194 184C262 185 299 221 346 257Q395 292 449 299C504 300 581 299 645 344C703 386 752 439 808 448Q869 461 918 421Q893 472 836 477C766 484 700 456 663 427C608 477 531 483 473 458C407 430 354 376 309 314Q235 216 181 213Q152 223 138 204Q131 189 151 182Q174 173 194 184Z'],
  quetecsaurus: ['#e7d8ce', [197,245], [441,383,430,528,36], [647,407,649,529,43], 57,
    'M223 240C270 243 310 261 358 285Q393 304 434 288C513 256 603 290 659 341C719 396 757 443 823 443Q879 444 916 407Q900 461 840 475C775 488 705 451 666 423C594 480 522 488 447 461C376 436 336 390 291 333Q252 279 204 270Q176 279 161 263Q152 248 174 239Q197 227 223 240Z'],
  qunkasaura: ['#d9e7d5', [166,207], [375,388,366,528,32], [564,404,569,528,42], 58,
    'M188 202C244 209 260 264 304 293Q339 317 371 301C427 278 518 302 574 337Q625 371 674 396C750 436 841 427 918 366Q902 418 832 446C741 483 655 441 600 419C542 482 442 481 381 451Q327 424 290 362C257 306 212 238 174 232Q146 240 128 224Q118 211 137 201Q168 187 188 202Z'],
  rhoetosaurus: ['#ddd9eb', [154,301], [375,405,363,528,38], [589,391,592,528,48], 68,
    'M179 293C230 278 275 298 309 312Q338 325 374 305C447 268 531 272 601 316C674 364 724 415 793 438Q852 458 916 433Q896 473 823 480C750 486 682 449 623 407C563 475 460 491 384 471C331 456 296 419 257 379Q211 332 163 325Q132 334 113 318Q102 304 123 295Q151 280 179 293Z'],
  venenosaurus: ['#dbe8ec', [219,225], [412,373,408,529,25], [580,387,583,529,29], 54,
    'M242 217C285 206 309 229 348 261Q381 289 416 283C482 270 544 290 602 326C671 369 718 411 787 427Q855 441 922 398Q897 449 821 458C748 467 675 431 617 403C552 452 481 456 416 432C359 406 329 361 293 307Q255 247 230 246Q204 253 187 238Q177 225 197 216Q220 205 242 217Z'],
  volkheimeria: ['#e8dccb', [209,267], [410,417,399,528,35], [613,408,619,529,47], 63,
    'M232 262C286 250 314 283 354 311Q385 333 417 316C487 275 576 289 631 332C694 382 746 429 789 425Q819 422 838 401Q831 440 795 450C729 470 678 443 646 414C580 479 486 499 420 476C365 457 329 417 291 367Q248 302 221 290Q190 302 172 286Q162 273 181 262Q207 249 232 262Z'],
  wamweracaudia: ['#e2e8d2', [100,217], [465,405,450,528,28], [624,388,626,529,32], 60,
    'M119 210C218 169 309 237 365 286Q421 335 460 319C525 294 575 289 628 324C702 369 743 439 816 456Q879 471 923 443Q899 490 821 485C738 480 687 432 648 415C592 471 521 482 466 457C396 426 348 379 301 327C239 260 180 215 112 239Q85 249 66 233Q55 219 76 211Q95 199 119 210Z'],
  yunmenglong: ['#d7e6e9', [103,200], [522,373,517,529,29], [691,399,695,529,39], 53,
    'M124 193C217 174 279 205 344 231C400 254 461 284 524 286C591 286 652 299 706 347Q758 392 823 420Q879 441 922 410Q901 451 856 457C797 460 745 439 713 417C656 478 582 473 525 445C451 410 416 374 354 329C277 269 195 212 113 225Q86 235 68 216Q58 203 79 192Q100 181 124 193Z'],
  zapalasaurus: ['#e8ded5', [104,346], [352,407,341,529,28], [541,386,550,528,35], 57,
    'M124 335C173 319 223 338 276 325Q315 317 352 295C411 261 486 272 541 308C593 342 635 385 700 414Q829 469 921 395Q898 449 824 468C724 489 631 445 573 410C511 470 424 489 353 454Q297 426 250 403C200 379 168 357 115 366Q85 377 68 360Q57 347 80 336Q106 323 124 335Z'],
};

function quad(id, evidence) {
  const [color, [x, y], fore, hind, step, outline] = poses[id];
  const far = ([x, y, u, v, w]) => [x+step-10, y+10, u+step, v-15, w-6];
  return leg(far(fore), '#d9cfdf') + leg(far(hind), '#d9cfdf') + dash(outline, color)
    + leg(fore, color) + leg(hind, color)
    + detail(`M${x-29} ${y+13}q13 5 31-1`, edge, 3.6)
    + oval(x, y, 4.9, 4.9, edge, 'stroke="none"') + evidence;
}

const forms = {
  neck: 'M-19 2l6-5 12-1 6-7 6 1 4 7 6 4-2 8q-19 3-37 1Z',
  fork: 'M-18 2l10-6 7-4-6-12 3-3 10 11 2-17 5 1 2 17 7 9-1 11q-15 4-39 1Z',
  high: 'M-18 2l8-6 3-9-3-10 9-5 6 13 12 10 5 11-2 8q-15 4-38 0Z',
  tail: 'M-15 1l4-7 8-2 5-7 7 3 3 8 6 2q8 6 0 14q-15 3-32 0q4-6-1-11Z',
  slope: 'M-17 1l6-9 5-4 21 5 3 8q7 5 2 11q-17 4-36 0Z',
  short: 'M-13 1l5-8 7-2 1-7 7-1 2 7 5 7 1 14q-12 4-28 0Z',
  lower: 'M-16 0q9 2 15-2l4-7 10 1 4 8v10q-16 3-33 0Z',
  forward: 'M-16 1l9-7 1-12 6-2 7 13 12 7q6 5 0 12l-35 0Z',
};
const chain = (points, color = gold, form = 'tail', mark = () => '') => points.map(([x, y, s, a = 0, stretch = 1], i) =>
  placed(x, y, a, fossil(forms[form], color) + mark(i), s*stretch, s)).join('');

function longBone(x, y, n, w, color, a = 0, broken = false) {
  const end = broken ? `L${w*.62} ${n}l${-w*.56} -4 ${-w*.44} 5 ${-w*.67} -5` : `Q0 ${n+7} ${-w*.74} ${n}`;
  return placed(x, y, a, fossil(`M${-w} 3Q0-8 ${w} 1Q${w+2} ${n*.15} ${w*.65} ${n*.29}
    Q${w*.30} ${n*.51} ${w*.54} ${n*.79}Q${w*.92} ${n*.91} ${w*.72} ${n}${end}
    Q${-w*.9} ${n*.9} ${-w*.46} ${n*.8}Q${-w*.36} ${n*.51} ${-w*.78} ${n*.28}Q${-w-3} ${n*.14} ${-w} 3Z`, color));
}
const ribs = (x, y, n, color) => Array.from({ length: n }, (_, i) =>
  bone(`M${x+i*23} ${y+i%2*4}q-13 13 ${-4+i*2} ${43-i%2*8}`, color, 5)).join('');
const hip = (x, y, color, a = 0) => placed(x, y, a,
  fossil('M-29 1q8-13 25-16q15-4 33 4l12 11-9 9-17-2-7 16-11-3-7-12-19 3Z', color));
const tooth = (x, y, a, color, s) => placed(x, y, a,
  fossil('M-5 7q-6-12-3-21q4-6 9-6q7 2 7 9q0 12-7 18Z', color), s);
const tailRow = (n, x, y, dx, dy, curve, s, end, stretch) => Array.from({ length: n }, (_, i) => {
  const t = i/(n-1);
  return [x+dx*t, y+dy*t+curve*Math.sin(Math.PI*t), s+(end-s)*t,
    Math.atan2(dy+curve*Math.PI*Math.cos(Math.PI*t), dx)*180/Math.PI, stretch];
});

const drawings = {
  // Holwerda et al. (2021), PVL 4170; no tentatively referred jaws.
  patagosaurus: ['d4-13', 'Patagosaurus', 'Neck, back and tail bones, pelvis and right thigh', ['Bones along the spine', 'Hip and thigh bones'], () =>
    chain([[226,258,.73,25],[261,285,.83,41],[295,321,.88,40]],gold,'neck',() => pocket('M-6 3q8-6 17 0q-10 7-17 0Z'))
    + chain([[425,330,.93,-15],[460,320,1,-9],[498,313,1,1],[535,317,1,9]],gold,'high')
    + chain([[656,373,1,31],[689,395,.90,33],[721,416,.78,27]])
    + hip(611,367,teal,14) + longBone(615,397,81,18,teal,-3)],
  // Cerda et al. (2021), MPCA 1500; posterior neural spines are low and long.
  pellegrinisaurus: ['d4-13', 'Pellegrinisaurus', 'Selected tail bones with long low ridges and part of the right thigh', ['Tail bones with low ridges', 'Part of one thigh bone'], () =>
    chain([[587,365,.9,34],[616,388,.83,27],[649,409,.7,24]])
    + chain([[687,427,.64,16,1.12],[716,438,.62,14,1.19],[746,447,.59,8,1.21],[775,450,.56,1,1.18],[805,449,.52,-8,1.13]],gold,'slope')
    + longBone(546,398,70,15,teal,-3,true)],
  // Filippi et al. (2011), MAU-Pv-PH-449, disarticulated but associated.
  petrobrasaurus: ['d4-13', 'Petrobrasaurus', 'Teeth, neck and tail bones and a thigh and shin', ['Teeth, neck and tail bones', 'Thigh and shin bones'], () =>
    tooth(124,290,177,gold,.48) + tooth(139,293,168,gold,.43)
    + chain([[226,311,.75,33],[282,350,.92,32]],gold,'neck')
    + chain([[629,371,.85,30],[657,390,.77,33],[697,417,.69,28]])
    + longBone(595,395,78,16,teal,-3) + longBone(599,480,43,11,teal,0)],
  // Díez Díaz et al. (2025), NHMUK R.3853 lectotype and paralectotype.
  petrustitan: ['d4-13', 'Petrustitan', 'Left tibia and fibula of a small titanosaur', ['Left shinbone', 'Slender bone beside it'], () =>
    fossil('M339 245q24-28 69-26q35 0 60 17l-3 29-20 14q-17 53-11 110l-1 38 14 33-9 30-28 6-32-3-21-19 4-21q18-38 13-84l-8-69-20-18Z')
    + detail('M358 254q31-22 81-18m-48 38q18 41 16 103l-2 43m-24 47q17 11 45 4')
    + fossil('M498 251q18-32 54-45l50 18-3 29-22 23q-20 42-20 88l-4 44-4 26 12 22-4 27-27 13-34-4-15-20 9-27q18-71 15-128l-8-39Z',teal)
    + detail('M514 257q25-20 63-24m-29 39q-18 56-17 101l-6 47m-25 46q20 13 44 2','#347782',4),
    'These two bones are from one small titanosaur.'],
  // Longrich et al. (2026), MHNM.KHG.888; one dorsal, sacrum, one caudal, pelvis fragments.
  phosphatotitan: ['d4-13', 'Phosphatotitan', 'Back, hip and tail bones including a broad pubic bone', ['Back and tail bones', 'Hip bones'], () =>
    chain([[505,329,1,0],[643,386,.98,24]],gold,'short')
    + fossil('M554 350q8-16 24-13l9-4 10 7 11 1 10 14-7 12q-23-9-49 2Z',teal)
    + detail('M570 345l1 14m11-18 2 15m11-14 3 15','#347782',3.3)
    + fossil('M589 381q17-13 37 2l-4 10-13 1-4 17-11 13-28 4-8-8 15-11 4-17Z',teal)],
  // Coria et al. (2019), Windholz et al. (2022); no inferred horns or skin spikes in color.
  pilmatueia: ['d4-13', 'Pilmatueia', 'Forward-leaning forked neck and back bones, with ribs', ['Forked neck and back bones', 'Ribs'], () =>
    chain([[246,297,.69,12],[284,315,.79,17],[323,331,.86,12],[369,332,.91,-4],[424,313,1.02,-8],[470,305,1.05,1]],gold,'fork')
    + ribs(428,332,4,teal)],
  // McPhee et al. (2015); low browse is a hypothesis; forelimbs are planted under the shoulders.
  pulanesaura: ['d4-14', 'Pulanesaura', 'Neck and back bones and parts of one front leg', ['Neck and back bones', 'Front leg bones'], () =>
    chain([[277,378,.97,-23]],gold,'neck') + chain([[408,336,1.03,-5],[466,323,.91,-4],[502,322,.91,4]],gold,'high')
    + fossil('M387 429l8-4 7 4 8-3 3 11-1 16-10 8-18-3-4-8 5-11Z',teal)
    + longBone(394,466,54,10,teal),
    'Dashes show a possible shape and low feeding pose.'],
  // You & Li (2009), GJ 07-14; eight mid-cervicals and a right pelvic girdle.
  qiaowanlong: ['d4-14', 'Qiaowanlong', 'Eight joined neck bones and right hip bones', ['Eight neck bones', 'Right hip bones'], () =>
    chain([[209,208,.53,22,1.55],[238,218,.58,30,1.45],[267,234,.62,33,1.45],[297,253,.67,33,1.5],[328,275,.72,37,1.46],[361,300,.76,36,1.44],[398,323,.80,29,1.4],[438,342,.85,19,1.38]],gold,'fork')
    + hip(631,376,teal,14)
    + fossil('M625 390q11-2 17 7l-4 13-16 22-14 2-3-6 11-12 2-17Z',teal)],
  // González Riga & Ortiz David (2014), UNCUYO-LD-300; the S is on the proximal humerus.
  quetecsaurus: ['d4-14', 'Quetecsaurus', 'Part of an upper arm with an S-shaped edge, and neck and rib bones', ['Arm bone with an S edge', 'Neck bone and ribs'], () =>
    fossil('M412 394q6-19 26-10q19 10 28-2l2 19-9 17-12 10-4 26-8-3-8 5-8-4 3-22-9-17Z')
    + detail('M417 394q8-10 21-4q14 6 23-1')
    + chain([[377,327,.96,24]],teal,'neck') + ribs(480,327,5,teal)],
  // Mocho et al. (2024), HUE-EC-04; M-shaped laminations are on dorsal arches.
  qunkasaura: ['d4-14', 'Qunkasaura', 'Back bones with M-shaped ridges, pelvis and joined tail bones', ['Back bones with M ridges', 'Hip and tail bones'], () =>
    chain([[398,337,1.04,-9],[442,332,1.06,5],[486,339,1.04,9]],gold,'high',
      () => detail('M-12 8l7-13 7 9 5-11 11 13','#895a3f',3.5))
    + hip(558,379,teal,12) + chain(tailRow(11,601,374,207,58,27,.88,.40,.73),teal,'forward')],
  // Nair & Salisbury (2012), QM F1659; four unguals on right hind foot.
  rhoetosaurus: ['d4-14', 'Rhoetosaurus', 'Tail bones and a right hind leg with four clawed toes', ['Tail bones', 'Hind leg and four claws'], () =>
    chain([[620,354,1.01,27],[655,375,.87,30],[685,396,.80,30],[715,415,.73,27],[746,431,.66,20],[777,442,.6,15]])
    + longBone(588,393,72,17,teal,-4,true) + longBone(589,473,48,13,teal,0)
    + bone('M602 477q-2 23 1 41',teal,5)
    + [0,1,2,3].map(i => placed(554+i*13,526-i*.7,-8,
      fossil('M-4-2q3-6 10-3q3 3 1 6l-7 6-3 0Z',teal),1-i*.05)).join('')],
  // Curry Rogers & Wilson (2014), UA 9940; simplified rear view of the partial braincase.
  vahiny: ['d5-12', 'Vahiny', 'Part of a braincase viewed from behind', ['Part of the braincase'], () =>
    fossil('M231 331l43-22 27 3 47-27 45 8 23-19 25 21 35-8 29 9 34-19 24 17 43-7 44 27 38-1 39 27-12 24-46 17-51 1-28 21-38-2-17 41-29 23h-26l-18-20-15-4-13 7-18 19-29-3-21-23-9-35-32 1-28-21-52-6-41-17Z')
    + fossil('M283 341l25-13 40-6 45-18 33 9 26-13 24 9 30-7 28 7 32-8 40 14 21 12 33 2 22 17-25 18-44 4-29 18-35 1-20 20-31-7-28 7-29-8-27 7-21-19-40-4-30-13-34-2Z','#ffdf94')
    + pocket('M450 340q9-22 26-23q23-2 34 22l3 23q-4 23-32 25q-26 0-32-19Z','#87684a')
    + fossil('M435 400q42-23 89-1q1 23-23 31q-27 8-49-2q-17-9-17-28Z','#edb557')
    + detail('M313 343q34 3 78-22m176 2q28 11 75 20m-211 50q-22 11-28 28m123-27q20 8 28 27')
    + oval(398,370,8,5,'#87684a','stroke-width="2"') + oval(556,370,8,5,'#87684a','stroke-width="2"'),
    'The braincase is the bone that held the brain.'],
  // Tidwell et al. (2001), DMNS 40932; the illustrated fossae are divided by a ridge.
  venenosaurus: ['d5-12', 'Venenosaurus', 'Tail bones with hollow sides, shoulder blade and forearm', ['Hollows in tail bones', 'Shoulder and forearm'], () =>
    chain([[606,363,.97,29],[641,384,.88,28],[675,404,.78,23],[709,420,.66,18]],gold,'tail',
      i => pocket('M-10 3q13-7 25 1l-2 7q-13 4-22 0Z') + (i<2 ? detail('M2 1l2 11','#f9d38a',3.4) : ''))
    + fossil('M412 381q-8-10 3-18l22-8 22-7 28-21 25-3 9 8-4 12-27 11-32 5-27 17Z',teal)
    + longBone(410,450,70,10,teal,2)],
  // Bonaparte (1986), PVL 4077; short caudals and a tibia 58% of femur length.
  volkheimeria: ['d5-12', 'Volkheimeria', 'Short tail bones and a short shin compared with the thigh', ['Short tail bones', 'Thigh and shorter shin'], () =>
    chain([[651,365,.99,31],[677,388,.88,32],[704,407,.78,27],[730,423,.68,17]],gold,'short')
    + longBone(611,404,72,19,teal,-4) + longBone(620,481,42,13,teal,2)],
  // Mannion et al. (2019); tail only, with a possible mamenchisaurid-like neck.
  wamweracaudia: ['d5-12', 'Wamweracaudia', 'Selected bones from a row of thirty tail bones', ['Bones from the tail'], () =>
    chain([[647,364,.98,33],[678,388,.92,37],[706,411,.85,36],[734,434,.78,31],[762,450,.69,23],[789,461,.62,15],[813,466,.53,6],[834,469,.48,1]],gold,'tail',
      i => i>2 ? detail('M-10 11q12 4 24 0','#8a6442',3.4) : '')
    + bone('M652 378q0 14 10 20m24 7q1 14 9 18',gold,5),
    'Only tail bones were found. Dashes show a possible shape.'],
  // Lü et al. (2013), 41HIII-0006; seven anterior and two posterior cervicals and right femur.
  yunmenglong: ['d5-12', 'Yunmenglong', 'Long neck bones and a right thigh bone nearly two meters long', ['Long neck bones', 'One long thigh bone'], () =>
    chain([[151,212,.50,5,1.45],[179,216,.52,10,1.46],[209,223,.54,15,1.46],[241,233,.57,19,1.48],[275,246,.60,23,1.50],[311,262,.64,27,1.51],[348,281,.67,29,1.53],[437,329,.82,25,1.55],[492,352,.94,18,1.59]],gold,'neck')
    + longBone(692,397,90,18,teal,-2)],
  // Salgado et al. (2006); centra increase in length through the preserved caudal series.
  zapalasaurus: ['d5-12', 'Zapalasaurus', 'Tail bones that get longer and one partial neck bone', ['Tail bones get longer', 'Part of one neck bone'], () =>
    chain([[568,353,.88,28,.62],[589,369,.84,30,.69],[612,388,.78,31,.85],[639,405,.73,31,.95],[670,422,.66,25,1.17],[704,439,.58,19,1.45],[743,450,.52,11,1.78]],gold,'slope')
    + fossil('M239 352l9-6 3 4 8-7 8 3 1 6 12 5-2 10-18 2-9-5-9 1Z',teal)],
  // Hou et al. (1976); original jaw material only, avoiding uncertain postcranial associations.
  zigongosaurus: ['d5-12', 'Zigongosaurus', 'Pieces of the upper and lower jaws', ['Upper jaw piece', 'Lower jaw piece'], () =>
    fossil('M182 363q16-49 65-61l98-16 44-50 67-37 33 12-25 35-15 44q114 18 204 30l63 4 18 11-11 22-35 7-12-4-58 2q-88-10-157-13-158-11-257 28Z')
    + detail('M210 347q48-23 136-26l126 4m-80-18 37-54m65 79q113 9 206 12')
    + [0,1,2].map(i => tooth(246+27*i,355-i*3,181,gold,.83)).join('')
    + fossil('M186 429q28-30 75-33l130 3q93 5 186 31l99 11 56-5 32 17-15 24-18 1-17 13-19-6-27 7q-90 4-155-14l-143-24q-94-12-148 12l-26-10Z',teal)
    + detail('M220 437q36-29 110-22m24-1q95-1 195 25m96 18q33 5 71 0','#347782',4)
    + [0,1,2,3,4,5].map(i => oval(265+i*35,406+(i>2 ? (i-2)*2 : 0),8,4,'#478b92','stroke-width="2"')).join(''),
    'These jaw pieces helped scientists name it.'],
};

const pictureFile = id => `images/topics/${id}-q.png`;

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
if (!mode) throw new Error('Usage: node scripts\\topic-art-q.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode === '--publish') publish();
else await render(mode, sheet);
