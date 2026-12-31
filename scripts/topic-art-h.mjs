import { writeFileSync, renameSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const label = (x, y, value, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" stroke="none" fill="${ink}">${value}</text>`;
const dash = (d, fill) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fine = d => path(d, 'none', `stroke="${edge}" stroke-width="3.8" stroke-dasharray="5 6"`);
const fossil = (d, color = gold) => path(d, color, 'stroke-width="4.5"');
const bone = (d, color = gold, w = 9) =>
  path(d, 'none', `stroke-width="${w + 5}"`) + path(d, 'none', `stroke="${color}" stroke-width="${w}"`);
const detail = d => path(d, 'none', 'stroke="#8a6442" stroke-width="4"');
const eye = (x, y) => oval(x, y, 5, 5, edge, 'stroke="none"');
const at = ([x, y], dx = 0, dy = 0) => `${x + dx} ${y + dy}`;
const shift = ([x, y], dx, dy) => [x + dx, y + dy];
const line = (...points) => 'M' + points.map(p => at(p)).join('L');
const ground = () => oval(478, 552, 331, 12, '#e8e0ef', 'stroke="none"');

function card(title, art, keys, caption = 'Bright colors show fossils. Dashes show a possible shape.') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
  <rect width="960" height="720" fill="url(#paper)"/>
  ${label(63, 88, title, 58, 800)}${label(66, 136, caption, 28, 540)}
  <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
    ${ground()}${art}
    <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
    ${keys.map((key, i) => {
      const x = [100, 492][i];
      return oval(x, 624, 11, 11, [gold, teal][i], 'stroke-width="3.5"') + label(x + 23, 633, key, keys.length === 1 ? 29 : 26, 720);
    }).join('')}
  </g></svg>`;
}

function post([x, y], [u, v], w, fill) {
  const narrow = w * .44;
  return dash(`M${x-w} ${y}Q${x-w-4} ${y+42} ${u-narrow} ${v-12}
    Q${u-43} ${v-7} ${u-39} ${v+7}Q${u-12} ${v+17} ${u+20} ${v+10}
    Q${u+24} ${v+5} ${u+narrow} ${v-10}Q${u+24} ${y+48} ${x+w} ${y}
    Q${x+6} ${y-24} ${x-w} ${y}Z`, fill);
}

function quad(p, art) {
  const { head, trunk, shoulder, hip, fore, hind, color, w = 28, face, accents = '' } = p;
  return post(shift(shoulder, 14, -7), shift(fore, 43, -11), w - 4, '#e2d9e5')
    + post(shift(hip, 11, -9), shift(hind, 42, -11), w, '#e2d9e5')
    + dash(trunk, color) + dash(head, color)
    + post(shoulder, fore, w, color) + post(hip, hind, w + 6, color)
    + fine(face[2]) + eye(face[0], face[1]) + accents + art(p);
}

function sauropod(p) {
  const { n, trunk, w, head = 'soft' } = p;
  const [x, y] = n;
  const faces = {
    soft: `M${x+7} ${y+6}q-12 0-21-2q-20-9-10-24q27-22 61-15q18 4 30 23`,
    low: `M${x+9} ${y+11}q-28 10-40-5q-9-16 22-31q30-16 56-2q13 5 21 16`,
    square: `M${x+10} ${y+11}q-27 8-53 1l-4-20q5-19 29-27q34-8 48 15l16 17`,
    tall: `M${x+11} ${y+11}q-22 8-37-4l2-17q9-28 39-27q33-1 49 31`,
  };
  return {
    ...p, head: '', trunk: faces[head] + trunk, w,
    face: p.face ?? [x + 22, y - 15, `M${x - (head === 'square' ? 41 : 26)} ${y+2}q19 6 38 1`],
  };
}

const sauropods = {
  astigmasaura: sauropod({ n:[147,379], head:'low', shoulder:[347,419], hip:[560,406], fore:[343,526], hind:[555,530], color:'#dadfd5',
    trunk:'C256 371 275 357 326 328Q431 279 535 333Q604 360 657 374Q761 407 883 417Q817 436 669 418Q631 413 592 414Q493 479 365 458Q302 454 258 412Q222 382 156 390Z' }),
  ruixinia: sauropod({ n:[191,207], shoulder:[414,394], hip:[594,412], fore:[407,529], hind:[594,531], color:'#ded9e8',
    trunk:'C307 211 283 326 405 337Q509 315 608 367Q714 422 797 397Q844 387 889 392Q855 401 799 422Q733 450 643 428Q554 478 409 448Q325 437 280 372Q239 317 228 258Q220 230 198 213Z' }),
  bonitasaura: sauropod({ n:[153,287], head:'tall', shoulder:[372,387], hip:[603,400], fore:[364,526], hind:[610,526], color:'#e6dbcf',
    trunk:'C238 280 261 340 345 332Q473 303 605 337Q668 358 697 373Q795 399 886 367Q814 421 693 420Q673 417 646 415Q521 462 408 450Q303 444 256 398Q225 363 196 327Q180 308 164 298Z' }),
  brasilotitan: sauropod({ n:[168,304], head:'square', shoulder:[402,400], hip:[587,405], fore:[407,526], hind:[573,527], color:'#d9e0e6', w:24,
    trunk:'C273 299 308 365 385 350Q513 315 616 361Q726 411 869 396Q825 442 643 422Q577 463 460 456Q349 453 289 400Q210 321 178 315Z' }),
  bravasaurus: sauropod({ n:[178,271], shoulder:[375,414], hip:[573,414], fore:[376,529], hind:[562,529], color:'#e5daea', w:23,
    trunk:'C249 274 305 375 377 362Q484 334 592 374Q721 412 792 368Q838 341 880 352Q832 362 800 387Q706 451 616 424Q511 477 406 452Q319 440 279 388Q220 316 185 277Z' }),
  sibirotitan: sauropod({ n:[159,262], head:'soft', shoulder:[378,411], hip:[584,413], fore:[370,527], hind:[578,528], color:'#dbe3d9',
    trunk:'C261 267 278 331 364 347Q463 317 605 358Q756 413 875 398Q784 442 650 419Q527 478 388 454Q331 444 297 408Q234 319 166 268Z' }),
  smitanosaurus: sauropod({ n:[161,332], head:'low', shoulder:[372,394], hip:[562,402], fore:[358,526], hind:[561,529], color:'#ddd9e8',
    trunk:'C255 313 276 323 300 319Q345 281 389 316Q492 287 574 331Q628 359 673 378Q733 393 786 419Q839 442 896 431Q848 456 778 441Q725 426 656 417Q610 413 600 420Q501 470 377 445Q304 438 257 385Q210 345 170 343Z' }),
  sonorasaurus: sauropod({ n:[208,198], shoulder:[412,353], hip:[606,422], fore:[400,528], hind:[608,529], color:'#e4ded0', w:25,
    trunk:'C305 198 290 257 369 287Q425 288 508 331Q596 400 685 422Q805 439 874 464Q759 459 645 451Q532 472 429 414Q354 400 315 351Q275 286 250 235Q233 209 215 204Z' }),
  soriatitan: sauropod({ n:[156,220], head:'tall', shoulder:[426,360], hip:[626,423], fore:[442,529], hind:[627,531], color:'#dee0ed', w:29,
    trunk:'C268 211 270 258 344 292Q399 312 464 308Q520 300 612 373Q690 431 883 451Q769 473 664 449Q557 467 448 423Q358 408 310 369Q242 298 208 266Q180 237 167 231Z' }),
  antarctosaurus: sauropod({ n:[157,320], head:'square', shoulder:[364,422], hip:[617,421], fore:[363,528], hind:[617,531], color:'#d9e2df', w:32,
    trunk:'C262 304 278 371 351 357Q487 320 611 360Q697 392 721 412Q815 444 881 416Q804 478 689 433Q552 487 411 472Q306 455 271 409Q217 348 167 331Z' }),
};

function vertebra(x, y, scale = 1, color = gold, angle = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">`
    + fossil('M-16 3q5-7 12-6l1-8q3-5 8-2l4 11 9 4-1 8q-15 5-32 0Z', color)
    + '</g>';
}

const chain = (points, color) => points.map(([x, y, s, a]) => vertebra(x, y, s, color, a)).join('');
const teeth = (x, y, count, color = teal) => bone(Array.from({ length: count }, (_, i) =>
  `M${x+i*8} ${y}l1 7`).join(''), color, 3.5);
const jaw = (d, color = gold) => fossil(d, color);
const quadCard = (id, title, keys, evidence, caption) => card(title, quad(sauropods[id], evidence), keys, caption);

function leg([a, b, c, f], w, fill, claw = false) {
  return dash(`M${at(a,-w,-8)}Q${at(b,-w,-13)} ${at(b,-11,4)}
    L${at(c,-6,4)}L${at(f,-8,-2)}
    ${claw ? `Q${at(f,-25,-17)} ${at(f,-33,-4)}L${at(f,-19,0)}` : ''}
    Q${at(f,-32,0)} ${at(f,-37,10)}Q${at(f,-16,16)} ${at(f,16,10)}
    L${at(c,7,0)}L${at(b,12,0)}Q${at(a,w+17,29)} ${at(a,w,-1)}
    Q${at(a,0,-19)} ${at(a,-w,-8)}Z`, fill);
}

function biped(p, art) {
  const { trunk, arm, wing, joints, face, color, w, clue = '', claw = true } = p;
  const far = joints.map((j, i) => shift(j, [10, 17, 27, 45][i], [-6, -8, -12, -10][i]));
  return leg(far, w - 3, '#e2dce9', claw) + dash(trunk, color)
    + leg(joints, w, color, claw) + dash(arm, color) + fine(wing + face[2] + clue)
    + eye(face[0], face[1]) + art(p);
}

const bipeds = {
  diuqin: {
    trunk:'M132 293q29-14 71-22q44-13 68 19q30 44 92 47q82-37 168-17q71 10 120 29q111 22 229-4q-61 34-133 43l14-9q-50 20-134 12q-119 63-236 37q-101-18-155-104q-43 12-94 4q-30-7-10-35Z',
    joints:[[554,384],[501,452],[548,486],[526,528]], w:30, color:'#dfd9e7',
    arm:'M368 355Q409 366 439 411Q426 436 382 470l-21 3 15-18-28 10 14-16-31 12 23-21-31 11q54-40 49-51l-19-33Z',
    wing:'M392 390q18 16 17 30q-20 23-47 37m31-49q2 14-41 41', face:[229,291,'M133 315q39 8 81-4'],
  },
  harenadraco: {
    trunk:'M160 255q9-16 45-22q56-16 73 18q9 22 33 49q30 19 64 12q89-38 170-9q45 16 81 20q108 18 249-14q-44 32-95 39l12-11q-71 34-191 26q-86 61-185 31q-111-23-169-112q-54 16-77 3q-18-9-10-30Z',
    joints:[[524,345],[473,405],[532,454],[508,531]], w:22, color:'#dce2d7',
    arm:'M364 336q25 12 40 39q-12 32-42 59l-18 4 9-14-23 15 8-17-20 11 8-19q28-32 33-48l-9-21Z',
    wing:'M377 371q-1 21-31 49m37-43q-9 25-24 38', face:[231,251,'M163 273q26 6 62-3'],
  },
  kank: {
    trunk:'M129 317q26-32 57-56q26-27 56-30q44 0 59 51q12 31 53 18q102-35 194 15q87 38 168 28q89-7 158-33q-54 46-108 55l10-13q-93 39-181 21q-100 59-205 38q-91-16-111-65q-13-30-19-64q-29 8-64 30q-51 29-67 21q-6-5 0-16Z',
    joints:[[546,357],[496,414],[547,468],[530,530]], w:27, color:'#d8dfe9',
    arm:'M369 335q45 5 64 48q-14 25-51 56l-24 7 16-17-27 9 12-14-28 10q45-36 56-55l-30-32Z',
    wing:'M394 367q10 13 10 25l-38 34m37-40q-3 18-25 37', face:[236,250,'M134 326q37-13 87-46'],
  },
  kuru: {
    trunk:'M153 280q20-25 61-31q21-1 39-16l5 4 5 9q28 6 42 38q27 43 69 47q89-35 173-11q50 12 92 27q104 21 241-23q-27 35-74 46l10-13q-41 25-105 32l15-13q-51 20-109 15q-128 59-228 27q-108-25-146-98q-39 14-76 7q-24-8-14-47Z',
    joints:[[553,373],[496,435],[542,488],[522,529]], w:33, color:'#e4d6df',
    arm:'M366 354q47 3 75 45q-10 38-72 65l-23 3 14-13-32 8 19-17-34 9q51-33 71-53l-28-35Z',
    wing:'M403 393q-1 22-50 51m56-44q-5 21-43 43M649 365q76 21 171-19', face:[247,268,'M151 306q35 11 86-4'],
  },
};

const duckbill = {
  trunk:'M127 339q16-29 64-46q11-33 41-54q38-19 52 22q7 36 41 58q26 20 77 10q152-72 269 11q100 51 211 30q-79 56-214 31q-137 71-267 57q-106-8-166-79q-33 11-73 9q-52 0-35-49Z',
  head:'', shoulder:[348,385], hip:[562,380], fore:[327,526], hind:[549,527], w:28, color:'#dbe3d9',
  face:[238,306,'M128 363q37 15 89-2'],
};

const nodosaur = {
  trunk:'M245 405q53-76 110-92q6-18 16-24l14 15q23-31 51-34l21 13q28-18 58-18l21 16q78-2 130 63q52 56 206 85q-67 31-225-10q-119 64-245 52q-103-4-157-34Z',
  head:'M107 441q1-31 44-63q62-42 114 6l25 38q-13 33-75 46q-62 16-94-3q-17-8-14-24Z',
  shoulder:[340,425], hip:[588,421], fore:[325,528], hind:[580,528], w:32, color:'#dddce9',
  face:[222,399,'M110 448q25 13 73 5'],
  accents: [[310,380],[360,350],[426,328],[502,322],[571,339],[627,367],[395,391],[465,374],[537,383],[594,398]].map(([x,y], i) =>
    dash(`M${x-22} ${y+10}q5-15 22-${i < 2 ? 31 : 25}q14 6 23 19q-17 14-45 12Z`, '#ebdfd4')).join(''),
};

const longNecks = {
  astigmasaura: () => quadCard('astigmasaura', 'Astigmasaura', ['Hind legs and feet', 'Hip and tail bones'], ({ hip, hind }) =>
    bone(`M${at(shift(hip,14,3))}L583 453m1 7L597 499m0 4-4 11-15 5m15-5-4 7`, gold, 10)
    + bone(line(hip,[545,456]) + line([545,464],[554,505],hind) + 'm0 0-24 5m24-5-14 7m14-7-4 8', gold, 11)
    + fossil('M514 383q37-20 86 2l-8 17-28 9-14 31-13-4 2-32-24-2Z', teal)
    + chain(Array.from({length:20},(_,i)=>[590+i*10,383+26*Math.sin(i/20*Math.PI/2),.54-i*.012,12]),teal)),
  ruixinia: () => quadCard('ruixinia', 'Ruixinia', ['Neck bones', 'Tail and fused tip'], () =>
    chain(Array.from({length:15},(_,i)=>[239+4.1*i+.40*i*i,222+13*i-.31*i*i,.53,78-5*i]),gold)
    + chain(Array.from({length:45},(_,i)=>[615+i*5.1,389+25*Math.sin((i+1)/56*Math.PI),.32-i*.003,10-i*.42]),teal)
    + bone('M840 406q24-6 46-13',teal,7)),
  bonitasaura: () => quadCard('bonitasaura', 'Bonitasaura', ['Square lower jaw', 'Skull and spine pieces'], () =>
    jaw('M128 291q26 7 41 2l28-9 15 5-13 12q-35 15-70 3Z') + teeth(132,291,4,gold)
    + fossil('M169 258l17 2 22 18-7 11-19-5-10-13Z',teal)
    + chain([[277,335,.65,32],[355,354,.8,0],[438,341,.78,0],[474,338,.77,0],[622,379,.65,14],[662,390,.52,14]],teal)),
  brasilotitan: () => quadCard('brasilotitan', 'Brasilotitan', ['Lower jaw', 'Neck bones and a claw'], () =>
    jaw('M124 306q19 7 42 4l27-9 9 7-6 9q-39 14-69 3Z')
    + chain([[270,341,.79,33],[298,362,.85,30]],teal)
    + fossil('M540 534q3-13 18-13q14 6 7 14q-14-4-25-1Z',teal)),
  bravasaurus: () => quadCard('bravasaurus', 'Bravasaurus', ['Skull and spine pieces', 'Thigh bone'], ({ hip }) =>
    fossil('M189 250q23-4 39 9l-1 13-16-1-17-11Z')
    + chain([[254,308,.7,48],[268,327,.7,46],[358,378,.72,4],[437,367,.78,-6],[488,365,.8,2],[620,395,.66,15],[647,401,.58,15],[675,406,.52,4]])
    + bone(line(hip,[559,470]),teal,16)),
  brontomerus: () => card('Brontomerus',
    fossil('M252 258q47-47 114-43q63 4 98 42q47 42 104 56q61 0 92 29q32 21 56 48q-13 13-39 15q-55-28-92-3l-48 32-13 47q-13 20-48 5l-10-39-38-21q-92-19-151-75q-25-41-25-93Z')
    + detail('M267 266q86-47 150 7q82 76 154 65m-295-30q90 78 216 82m5 60q-10-21-31-36m103-46q30-18 69 4'),
    ['Wide front of the hip bone'], 'This hip bone is the surest fossil clue.'),
  sibirotitan: () => quadCard('sibirotitan', 'Sibirotitan', ['Spine bones', 'Part of a foot'], () =>
    chain([[245,303,.65,38],[272,327,.75,34],[304,349,.8,22],[418,364,.9,0]])
    + bone('M539 381q32-5 69 3m-66-3-9-13m20 11-7-15m20 14-2-17m17 18 5-16m11 19 9-12m-61 13-7 8m22-10-4 11m20-11 1 13m14-12 7 12m7-10 10 9',gold,7)
    + bone('M573 515l-17 14m23-14-9 16m15-14-3 14',teal,7)),
  smitanosaurus: () => quadCard('smitanosaurus', 'Smitanosaurus', ['Back of the skull', 'First three neck bones'], () =>
    fossil('M174 310q18-5 35 2l7 11-13 14-17-1-14-11Z')
    + chain([[225,331,.55,8],[248,335,.62,10],[273,341,.73,13]],teal)),
  sonorasaurus: () => quadCard('sonorasaurus', 'Sonorasaurus', ['Long lower front leg', 'Other fossil pieces'], ({ fore }) =>
    bone('M394 427L392 511m14-80-4 82',gold,10)
    + bone(line(shift(fore,14,-5),shift(fore,-19,3)) + 'M589 470l15 43m-3-42 13 40M467 356q43 15 49 64',teal,8)
    + chain([[654,433,.65,9],[675,438,.59,9]],teal)),
  soriatitan: () => quadCard('soriatitan', 'Soriatitan', ['Upper front leg', 'Tooth, ribs and tail bones'], ({ shoulder }) =>
    bone(line(shoulder,[432,434]),gold,17)
    + teeth(142,225,1,teal) + bone('M468 341q42 23 36 65m-5-58q45 27 40 69',teal,8)
    + chain([[669,421,.69,14],[694,429,.62,13],[717,435,.56,12]],teal)),
  antarctosaurus: () => quadCard('antarctosaurus', 'Antarctosaurus', ['Part of the skull', 'Possible lower jaw'], () =>
    fossil('M158 292q19-17 43 0q14 7 13 20l-11 13-16-9-18 0-9-9Z')
    + oval(187,301,7,6,'#fff8e9','stroke-width="3"')
    + jaw('M112 323q36 7 69 0l11 8-12 9q-40 9-67 0Z',teal)),
};

const drawings = {
  ...longNecks,
  heptasteornis: () => card('Heptasteornis',
    fossil('M311 233l31 14 25-8 28 21 31-5q-15 96 2 145l12 37q0 28-30 39q-25 7-42-10q-23 18-54 7q-26-7-24-34l17-56q13-65 4-150Z')
    + fossil('M536 271l36-14 22 13 30-5 22 20q-2 71 9 108l22 61q3 23-21 32q-22 8-44-5q-17 14-38 8q-34-6-32-34l6-54q4-89-12-130Z')
    + detail('M338 276q19 32 13 97l-14 45m48-142q-11 49 8 128m-68 30q19-32 43-4q13-24 39-12M573 300q29 49 15 119m31-108q3 62 16 91m-64 53q23-33 47-13q13-21 33-8'),
    ['Two broken ankle ends'], 'These lower-leg fragments don’t show the rest of the dinosaur.'),
  diuqin: () => card('Diuqin', biped(bipeds.diuqin, () =>
    fossil('M362 356q9-7 19 0l17 9-2 10 37 27q8 4 7 12q-5 12-15 6l-43-37q-20-8-20-27Z')
    + oval(426,408,3.3,3.6,ink) + oval(420,404,2.7,2.8,ink)
    + chain([[491,346,.64,5],[513,348,.63,6],[626,373,.55,2],[647,374,.52,2]],teal)),
    ['Upper arm with two dents', 'Spine fragments']),
  harenadraco: () => card('Harenadraco', biped(bipeds.harenadraco, () =>
    bone('M524 450l8 8m-2 5-18 55m23-53-16 54m10-42-14 41m-15 10-22 8',gold,6)
    + fossil('M488 336l25-9 11 6 16-3 9 13-16 9-13-5-19 9-13-8Z', teal)),
    ['Long, slim foot bones', 'Hip fragments']),
  kank: () => card('Kank', biped(bipeds.kank, () =>
    fossil('M269 281l6-10 11 1 4 9 13 6 8-2 8 8-2 10q-24 10-44-3l-6-10Z')
    + oval(287,289,7,3.7,'#fff7e6','stroke-width="2.4"') + oval(301,295,5,3,'#fff7e6','stroke-width="2.4"')
    + bone('M528 528l-16 2-14 5m23 0-13 7',teal,6) + teeth(155,321,3)),
    ['Neck bone with air spaces', 'Possible teeth and toe bones']),
  kuru: () => card('Kuru', biped(bipeds.kuru, ({ joints }) =>
    fossil('M205 269q14-17 29-15l14-14 6 3-1 12 17 2 7 13-10 10-12-1q-16 12-33 5Z')
    + jaw('M161 303q29 4 49 0l23-6 5 9q-29 14-72 13Z')
    + oval(245,269,8,8,'#fff9ef','stroke-width="3"')
    + oval(204,309,4.4,2.7,'#fff9ef','stroke-width="1.8"') + oval(215,306,3.6,2.4,'#fff9ef','stroke-width="1.8"')
    + bone(line(joints[0],joints[1]) + 'M533 508l-11 18-17 3',teal,8)
    + fossil('M510 529q-10-15-21-4q6-2 12 6Z',teal)),
    ['Skull and lower jaw', 'Leg bones and toe claw']),
  pectinodon: () => card('Pectinodon',
    fossil('M288 479q13-53 64-113q93-111 282-135q-87 49-105 92l-1 16-14 2 3 16-14 3 3 16-15 2 2 17-16 4 2 18-16 5 2 17-15 5 3 15-19 6q4 34-12 47q-90 23-154-17Z')
    + detail('M322 475q32-38 107-62q66-87 153-149m-225 218q38-13 72-13m-12-59 21-16'),
    ['Comb-like bumps on one edge'], 'Only teeth have been found. This one is drawn much bigger.'),
  tamarro: () => card('Tamarro',
    fossil('M610 227q40-5 55 18q13 23-15 57l-65 50q-87 69-199 119q-40 37-70 30q-33-6-31-36q-15-16-3-36q9-18 36-21q85-19 199-111q49-47 62-55Z')
    + detail('M311 436q25 2 44-8q94-33 210-133q26-22 58-38m-246 210q111-58 192-130m-253 122q-12 15 11 26m305-238q31 2 12 26')
    + oval(592,304,10,6,ink,'transform="rotate(-37 592 304)"'),
    ['Foot bone with a small hole'], 'One bone from between the ankle and toes was found.'),
  adelolophus: () => card('Adelolophus',
    fossil('M243 449l17-36-4-24 27-9 41-50 34-11 32-45q23-27 72-35l29 18 26-7 13 27 31 14-8 20 36 31 72 30 61 9-7 28 20 18-22 32q-63-6-134 19q-141 37-279 6Z')
    + detail('M270 438q131 57 297 2q74-23 134-19M294 403q75-67 143-77q57-10 107 22m-146-50q26-18 43-25m69 25 27 15')
    + bone('M289 453q88 28 203 3q74-16 143-30',gold,7),
    ['Part of the right upper jaw'], 'Only this jaw fragment was found. The crest shape is unknown.'),
  pawpawsaurus: () => card('Pawpawsaurus', quad(nodosaur, () =>
    fossil('M117 431q24-39 64-46l23-12 23 7 16-3 19 14 8 14-12 21-21 4-17 14-20-4q-45 15-73 1Z')
    + oval(222,406,11,10,'#fff9ef','stroke-width="3"')
    + oval(139,424,9,4.5,'#fff9ef','stroke-width="3"')
    + fossil('M206 398q15-18 31-9l3 10-15-2-17 7Z',teal)),
    ['Skull without the lower jaw', 'Bony eyelid']),
  arenysaurus: () => card('Arenysaurus', quad(duckbill, ({ shoulder }) =>
    fossil('M191 304q5-21 21-37q22-17 44-3l12 17-8 18-19 4-11 16-26-3Z')
    + oval(237,304,9,8,'#fff9ef','stroke-width="3"')
    + bone(line(shoulder,[348,454]),teal,15)),
    ['Domed forehead bones', 'Upper arm bone']),
  coahuilasaurus: () => card('Coahuilasaurus', quad({
    ...duckbill, color:'#e7dbd5', shoulder:[354,409], hip:[606,388], fore:[368,529], hind:[579,529],
    trunk:'M103 390q19-27 85-34q27-40 76-57q41-14 60 30q25 35 73 24q124-57 243-23q122 47 252 11q-83 64-223 65q-111 67-260 63q-103-1-168-56q-48 15-101 12q-45-3-37-35Z',
    face:[269,324,'M105 408q45 8 113-10'],
  }, () =>
    jaw('M108 390q32-19 79-22l28 8-9 13-41 6-5 10-9-5-8 9-8-5-7 7-9-4-11 1Z')
    + jaw('M106 409q46 1 92-13l20 1 2 10q-47 18-86 17l-14 12-11-5Z',teal)
    + fossil('M256 311q19-10 33-4l11 13-15 8-8-14-16 5Z')),
    ['Upper beak and skull pieces', 'Downturned lower jaw']),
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
      const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
        const { x, y, width, height } = node.getBBox();
        return x < 55 || x + width > (nodes.length === 4 && y > 589 && x < 490 ? 473 : 895) || y + height > 660;
      }).map(node => node.textContent));
      if (overflow.length) throw new Error(`Text exceeds its card area: ${id}: ${overflow.join('; ')}`);
      const file = join(output, `${id}-h.png`), pending = file + '.tmp';
      writeFileSync(pending, await page.screenshot());
      renameSync(pending, file);
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [playwrightDir, ...ids] = process.argv.slice(2);
  if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-h.mjs <Playwright package directory> [topic IDs]');
  await render(playwrightDir, ids);
}
