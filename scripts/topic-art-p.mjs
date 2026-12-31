import { createRequire } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const text = (x, y, t, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${t}</text>`;
const dash = (d, fill) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d, fill = gold) => path(d, fill, 'stroke-width="4.5"');
const line = (d, stroke = '#8a6442', w = 4) => path(d, 'none', `stroke="${stroke}" stroke-width="${w}"`);
const dot = (x, y, r = 5, fill = edge) => oval(x,y,r,r,fill,'stroke="none"');
const place = (x,y,s,a,art) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;

function card(name, art, keys, caption = 'Bright colors show fossils. Dashes show a possible shape.') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
    <rect width="960" height="720" fill="url(#paper)"/>
    ${text(63, 88, name, 58, 800)}${text(66, 136, caption, 28, 540)}
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      ${oval(478, 552, 331, 12, '#e8e0ef', 'stroke="none"')}${art}
      <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
      ${keys.map((key, i) => {
        const x = [100, 492][i];
        return oval(x, 624, 11, 11, [gold, teal][i], 'stroke-width="3.5"') + text(x+23, 633, key, keys.length === 1 ? 29 : 26, 720);
      }).join('')}
    </g></svg>`;
}

function leg([[x,y],[k,l],[a,b],[u,v]], w, fill) {
  return dash(`M${x-w} ${y-9}Q${k-w} ${l-21} ${k-11} ${l+5}L${a-7} ${b+5}L${u-9} ${v-3}
    Q${u-33} ${v} ${u-39} ${v+10}Q${u-34} ${v+16} ${u-7} ${v+12}
    Q${u+15} ${v+14} ${u+16} ${v+4}L${a+7} ${b}L${k+12} ${l}
    Q${x+w+18} ${y+19} ${x+w} ${y-3}Q${x+2} ${y-22} ${x-w} ${y-9}Z`, fill);
}

function animal({body, color, hip, feet, arms, face, mouth, w}, evidence) {
  const [x,y] = hip;
  return dash(arms[0], '#e0d8e6') + leg([[x+7,y-5],...feet[1]], w-4, '#e0d8e6')
    + dash(body, color) + dash(arms[1], color) + leg([hip,...feet[0]], w, color)
    + line(mouth, edge, 3.6) + evidence() + dot(...face);
}

const kang = {
  color:'#d9e6d5', hip:[526,350], w:23, face:[221,274],
  body:'M153 280Q167 262 197 257Q216 245 238 253Q261 260 271 289Q293 321 344 327Q394 326 432 307Q496 282 551 305Q621 338 693 346Q774 359 881 316Q847 355 776 371Q674 391 588 362Q529 402 454 405Q342 416 283 355Q251 320 230 311Q196 322 166 315Q139 307 153 280Z',
  feet:[[[488,420],[539,471],[509,526]],[[524,417],[584,462],[569,515]]],
  arms:['M322 338q25 9 43 31l-10 27-27 18-21-2 15-12-9 2 24-25-15-19Z',
    'M340 348q24 8 40 29q4 15-15 33l-30 20-20 1 11-11-18 5 14-14-15 3 28-28-9-24Z'],
  mouth:'M149 300q21 8 53-4',
};
const trans = {
  color:'#e4ddcd', hip:[558,365], w:30, face:[234,317,6],
  body:'M108 321Q121 302 165 302Q192 283 222 284Q262 281 283 299Q302 309 324 339Q354 365 389 356Q462 318 540 323Q604 323 655 354Q765 413 904 362Q877 398 808 419Q718 440 648 405Q578 454 498 449Q394 453 339 414Q296 387 251 363Q211 370 176 361L119 361Q93 354 108 321Z',
  feet:[[[521,429],[552,476],[520,526]],[[562,423],[605,469],[589,515]]],
  arms:['M378 385q25-4 36 11l-9 33-27 37-32 4 20-18 17-28-5-26Z',
    'M351 396q23-7 38 7l-4 32-32 49-31 6 15-17-16 5 18-19 18-32Z'],
  mouth:'M105 345q35 9 70 0',
};
const ptero = {
  color:'#d7e5e7', hip:[589,372], w:36, face:[237,264,6],
  body:'M96 289Q112 272 157 270Q184 248 219 246Q256 242 279 265Q302 295 318 321Q349 357 395 348Q474 299 539 303Q606 307 666 341Q756 395 908 358Q867 405 786 424Q708 439 660 415Q594 468 499 475Q390 479 327 418Q285 388 235 321Q198 325 164 322L106 320Q82 314 96 289Z',
  feet:[[[544,445],[585,484],[548,530]],[[587,439],[637,479],[620,518]]],
  arms:['M409 384q18 5 22 17l-26 56-3 46-31 12-19-4 19-17 1-41 19-58Z',
    'M372 389q21-2 31 16l-20 62-8 49q-18 16-49 14l-11-6 28-18 4-49 11-51Z'],
  mouth:'M95 305q38 8 78-3',
};

function centrum(color, pattern = 0) {
  if (pattern === 1) return fossil('M-108-31l24-27 45-7 46 12 34-4 39-12 40 20 2 66-29 28-37 5-52-12-42 14-45-8-28-28Z',color)
    + fossil('M-108-31l24-27 45-7 21 29 1 44-21 44-45-8-28-28Z','#edb657')
    + line('M-83-37q26-16 46-8l9 23-5 36-12 20-29-4-18-15m91-47q56 14 100-9m-100 62q44-14 90 2');
  if (pattern === 2) return fossil('M-107-23q10-33 42-35l37 9 34 8 34-13 30-28 25 6 8 19 24 24q21 43-12 75-36 19-79 9l-57-14q-35 22-62 7-35-17-24-67Z',color)
    + fossil('M-103-27q19-39 49-22 35 25 28 59-7 36-32 37-39 0-48-36-5-17 3-38Z',color === teal ? '#57b7c1' : '#ecb350')
    + line('M-88-22q16-24 34-7 17 20 10 47m40-30q55 14 99-2M4 23q48 9 102-8',color === teal ? '#367684' : '#8a6442');
  return fossil('M-110-21q17-40 51-40l67 22q24 2 55-16l35 2q32 16 31 48-1 35-33 52l-39-5-43-13-57 18q-52 15-68-26-13-20 1-42Z',color)
    + fossil('M-110-21q16-42 51-40 31 14 38 47 7 28-23 61-48 12-65-25-11-19-1-43Z', color === teal ? '#54b5c3' : '#edb657')
    + line('M-94-24q14-25 34-16 22 19 18 42m39-30q51 12 90-6M-7 19q53-15 101 4', color === teal ? '#367684' : '#8a6442');
}

const drawings = {
  // Haughton (1915); Cooper (1985). The leg assignment is tentative.
  kangnasaurus: ['10','Kangnasaurus','One tooth and a possible thigh bone',['One tooth','Possible thigh bone'],() =>
    animal(kang, () => fossil('M197 291l10-8 12 1 3 8-7 8-14 3Z')
      + fossil('M525 348q12 4 10 13l-15 14q-13 13-21 41l-13 5-9-8q14-31 33-57Z',teal)),
    'Dashes show a possible shape. The leg bone may not match.'],
  // Augustin et al. (2022), LPB (FGGUB) R.2070, frontals and basicranium.
  transylvanosaurus: ['10','Transylvanosaurus','Wide forehead and skull base',['Wide forehead bones','Bottom of the skull'],() =>
    animal(trans, () => fossil('M185 309q12-13 30-16l31 1 16 7-11 10-19-5-15 6-20 3Z')
      + line('M210 306l13-8 25 2','#8a6442',2.4)
      + fossil('M235 332l15-12 16 1 13 9-5 9-11 2-1 11-12 2-3-10-10-2Z',teal))],
  // Lambe (1902), CMN 1092; part of the left maxilla, with tall narrow crowns.
  didanodon: ['10','Didanodon','Left upper jaw with tall teeth',['Upper jaw with tall teeth'],() =>
    fossil('M234 305l45-37 37 2 45-30 22 9 44-24 39 15 38-20 54 28 26-9 50 19 27-10 50 25 20 61-31 47-80 32-94 15-112 6-111-6-68-24-19-31Z')
    + fossil('M241 367q103 42 236 28 149-11 241-62l-16 44-56 29-112 24-122 5-102-9-54-20Z','#edb657')
    + Array.from({length:11}, (_,i) => {
      const x=269+i*39, y=373+23*Math.sin(i/10*3.2)-i*2.7;
      return fossil(`M${x} ${y}l21-4q6 35 2 53l-9 16-12-9Z`,'#ffe5a7') + line(`M${x+10} ${y+6}l3 44`,'#aa7449',2.8);
    }).join('')
    + line('M275 307l48-10 59-32m29 35q99-35 196-12m-323 64q130 37 279-4'), 'The narrow teeth stick out of a piece of upper jaw.'],
  // Prieto-Márquez et al. (2013), IPS 29920; the cleaned dentary, without added material.
  koutalisaurus: ['10','Koutalisaurus','Lower jaw with a toothless front',['A curved lower jaw'],() =>
    fossil('M148 401q-6-25 23-31 36-3 65-42l42-51 49-13 218-10 35 7q55-9 86-47l38 3 24 24-13 41-45 28-18 53-25 47-44 10-69-14-151 8-101 20q-93 54-126 11Z')
    + fossil('M354 270l194-11 34 7q42-3 70-26l11 22-26 38-47 15-173 11-79-11Z','#edb657')
    + line('M168 409q46 10 102-42l58-45m-26 71q133-32 290-16 42 6 68-11m30-115q-22 32-64 61')
    + Array.from({length:13},(_,i)=>line(`M${364+i*18} ${278-i*.45}l-4 34`,'#a16a42',3)).join(''),
    'The front of this piece of lower jaw has no teeth.'],
  // Norman & Kurzanov (1997): type maxilla with broken front and top.
  arstanosaurus: ['10','Arstanosaurus','Back of the left upper jaw',['Broken upper jaw'],() =>
    fossil('M259 367l19-38 17-2 26-61 32 10 14-30 48 9 33-21 41 22 48-7 41 29 42 4 25 42 58 16 24 25-35 32-79-2-77 31-87 5-43 21-55-19-31-32Z')
    + fossil('M269 379q124 12 218-35 93 23 194-4l22 10 24 25-35 32-79-2-77 31-87 5-43 21-55-19-31-32Z','#edb657')
    + line('M297 355l55-61 28 12 59-33m-95 79q95-15 137-45l79 14m-96 104q125-53 219-55')
    + [354,384,420,452,486].map((x,i)=>fossil(`M${x} ${415-i*4}l16-6 9 6-6 19-11 7-8-13Z`,'#ffe5a7')).join(''),
    'This piece comes from the back of the left upper jaw.'],
  // Cope (1874): AMNH 3951 maxillary fragment; other scraps not drawn.
  cionodon: ['10','Cionodon','Upper jaw fragment with columns of teeth',['Jaw piece with stacked teeth'],() =>
    fossil('M293 316l30-51 43-11 24-42 63 18 61 19 51-7 58 41 19 53-21 27 9 50-42 47-68 1-17 26-52-10-34 5-53-33-42-9-1-37-32-37Z')
    + fossil('M312 370l73-18 51-49 48 2 44-16 62 8 47 43-16 23 9 50-42 47-68 1-17 26-52-10-34 5-53-33-42-9-1-37Z','#edb657')
    + [0,1,2].map(i=> {
      const x=403+i*53,y=376-i*12;
      return fossil(`M${x} ${y}l24-9 10 8-1 69-17 26-14-11Z`,'#ffe19a') + line(`M${x+5} ${y+21}l25-9m-24 32 23-7`,'#ad784d',3);
    }).join('') + line('M338 309l39-16 22-44m34 22l76 12 44-11'), 'This jaw piece shows how teeth were packed in columns.'],
  // Barrett & Bonsor (2021): sample elongate, six-sided centra only.
  eucercosaurus: ['10','Eucercosaurus','Examples of six-sided tail vertebrae',['Six-sided tail bones'],() =>
    place(313,376,1.14,-14,centrum(gold,1)) + place(610,415,1.02,9,centrum(gold,1)),
    'Some bones from the tail look six-sided from the end.'],
  fulgurotherium: ['11','Fulgurotherium','The opalized knee end of a thigh bone',['Knee end of an opal thigh bone'],() =>
    fossil('M325 241l55 8 38-15 61 22 56-5 38 15q-10 57 30 114 42 67 5 105-35 34-90 12-31-13-43-50-14 37-51 51-46 18-85-13-29-28-12-72 34-101-2-172Z','#ffcf67')
    + fossil('M335 275q37 54 135 50 61-4 111 40l19 33q-63-22-129-28-90-8-122-28Z','#91d7ce')
    + fossil('M332 420q42-21 81-27l28 12q-19 30-30 53l-62 22q-23-18-17-60Z','#94cfe6')
    + fossil('M519 425q40-20 99-1 13 56-34 73-43 17-64-14-12-20-1-58Z','#e7b6e4')
    + line('M355 265q28 43 116 49m-106 146q42-33 67-28m46-49q-2 31-3 63m67 9q28-14 51 3'),
    'This broken thigh bone turned to opal.'],
  // Baird & Horner (1979), the USNM 7189 lectotype only.
  hypsibema: ['11','Hypsibema','The sturdy tail bone that anchors the name',['One sturdy tail bone'],() =>
    fossil('M282 327q34-50 86-50l78 13 56-19 45 14 32-30 52 3 28 38 34 24q41 51 10 121-27 50-94 55l-78-11-75 7-67 13q-89 16-126-46-31-57 19-132Z')
    + fossil('M282 327q31-47 82-49 57 4 86 66 23 59-10 113-27 38-70 49-75 0-105-48-32-54 17-131Z','#edb657')
    + line('M292 358q30-57 83-47 41 7 57 59 10 60-29 101m66-128q114 20 192-11M476 444q73 5 176-27m-112-99 31-37'),
    'The sturdy bone comes from the tail.'],
  // Madzia et al. (2020), the right femur selected as lectotype.
  orthomerus: ['11','Orthomerus','The straight right thigh bone',['Straight right thigh bone'],() =>
    fossil('M318 257q25-34 64-34 33-3 41 28l-2 28q50-1 96 25 44 24 127 48l69 5q47-2 58 43 15 52-13 70-26 15-53-2-19 28-56 11-36-14-66-30L457 411l-75-22q-47-15-83-17-52 0-57-32-3-25 22-42 18-8 42-8Z')
    + fossil('M318 257q25-34 64-34 33-3 41 28l-2 28q-39 21-81 17l-33-6Z','#ffe494')
    + fossil('M684 361q50-15 73 13 32 38 15 81-14 30-40 23l-27-10q-24 22-54 9l-26-15q46-1 45-50Z','#edb657')
    + line('M268 327q36-29 77-10l63 36 197 65m-240-97q36-5 72 15l194 62m-64-38 76 24m62 84 19-51q8-11 31 0'),
    'The straight thigh bone is about half a meter long.'],
  // Barrett & Bonsor (2021): representative dorsal and caudal centra.
  syngonosaurus: ['11','Syngonosaurus','Examples of back and tail vertebrae',['Back bone','Tail bone'],() =>
    fossil('M210 342l40-6 28-43 34 8 19 29 44 14q37 28 32 67-8 43-59 57l-46-12-43 9q-61-9-67-61-6-38 18-62Z')
    + fossil('M228 359q30-22 60-7 24 11 54 3 28 2 41 32 10 34-28 55-17 10-53-4-31 13-57-2-36-17-33-46 2-22 16-31Z','#edb657')
    + line('M231 390q11-32 48-21 25 15 69 5m-88 46q24 10 44 1 43 15 61-10')
    + place(624,405,1.07,-17,centrum(teal)),
    'Scientists found pieces from several parts of the spine.'],
  // Leidy (1856; 1860): two caudals and a first phalanx.
  thespesius: ['11','Thespesius','Two tail vertebrae and a toe bone',['Two tail bones','One toe bone'],() =>
    place(321,320,.94,-13,centrum(gold,2))
    + place(574,307,.82,13, fossil('M-100-12q12-43 48-47l34 4 25-18 25 6 13 24 57 3 20 24-5 41-28 17-44-11-40 20-30-13-57 13-28-28Z')
      + fossil('M-100-12q12-43 48-47 34 13 34 51 3 32-19 46l-35 7-28-28Z','#edb657')
      + line('M-82-15q9-22 27-21 23 14 19 41M9-26q37 11 86 8m-99 39q37-23 89-2'))
    + fossil('M293 451q18-36 56-40 33-8 73 6 49 14 105 0l38-10q26 3 33 32 3 26-15 44-28 20-61 5-56-26-107-15-37 24-75 17-32-6-47-39Z',teal)
    + line('M322 452q32-18 55-6m25 6q59-14 124 6m25-35q21 5 26 24','#367684'),
    'Two tail bones and a toe bone gave this dinosaur its name.'],
  // Cope (1877), the little vertebral centers AMNH 5770.
  tichosteus: ['11','Tichosteus','Two small back-bone pieces',['Two little back bones'],() =>
    fossil('M227 348q12-33 39-44l40 6 26-18 42 14 42-9 24 18q26 31 10 70-7 38-46 61l-46-8-61 6q-42 2-62-28-17-26-8-68Z')
    + fossil('M231 346q21-43 47-37 35 12 42 52 8 41-24 82-42 2-61-27-17-28-4-70Z','#edb657')
    + line('M246 352q18-29 36-23 32 34 3 84m44-67 74-11m-68 66q47-12 85-7')
    + place(640,414,.84,20,centrum(gold,1)),
    'The little bones are each about as long as a thumb tip.'],
  // Leidy (1856), ANSP 9260 as usually figured: an incomplete, ridged hadrosaur tooth.
  trachodon: ['11','Trachodon','One ridged broken tooth',['One broken tooth'],() =>
    fossil('M373 489q8-49 20-95 11-41 22-94l14-42 24-39 33 9 56-31 33 30q-9 48-33 91-25 50-44 111-9 25-29 65l-45 7Z')
    + fossil('M373 489q13-58 28-100 24 20 83 26l14 14-29 65-45 7Z','#e9ad50')
    + line('M423 476q25-139 110-245m-130 139q16-83 47-121m24 141q34-77 62-116')
    + [[445,298],[459,284],[454,313],[473,291],[470,321],[461,337],[485,307],[477,346],[493,323]].map(([x,y])=>dot(x,y,3,'#9b6946')).join(''),
    'The name means rough tooth. The tooth is drawn much bigger.'],
  // Cope (1892); competing beak and frill interpretations of AMNH 3978.
  claorhynchus: ['11','Claorhynchus','Broken skull material of uncertain placement',['Broken skull pieces'],() =>
    fossil('M244 354l57-27 45-47 62-15 31-41 53 24 44 10 36 42-17 39-48 26-37 61-53 37-57-18-57-1-45-26-29-35Z')
    + fossil('M244 354l57-27 52 16 66-23 47-39 26-33 44 10 36 42-17 39-48 26-37 61-53 37-57-18-57-1-45-26-29-35Z','#edb657')
    + line('M272 370l59-13 26 17 50-10 60-46m-55 111 36-24 33-45m-154 54 64-4')
    + fossil('M571 402l39-21 18-40 54-16 42 26-4 34-36 26-9 53-54 20-53-37Z')
    + line('M588 425l52-18 20-43m-33 96 30-24 37-48'),
    'These pieces might be from a beak or a frill.'],
  // Coombs (1988), AMNH 3972: a chipped rootless, angular crown.
  diclonius: ['12','Diclonius','One chipped tooth crown without a root',['One tooth crown'],() =>
    fossil('M313 380l28-28 45-59 31-21 22-37 44-23 80 37 23 31 35 17 22 40-30 53-36 44-57 46-28 19-75-23-19-32-39-13Z')
    + fossil('M313 380l28-28 36-17 18 19 30-7 11 31-20 13 7 31-25 22-39-13Z','#eab252')
    + line('M469 235q34 88 22 246m23-229q33 28 59 63m-97 81q-4 35-25 59m69-5q41-41 72-93'),
    'The crown survived, but its root is missing.'],
  // Prieto-Márquez (2010), paired, partial premaxillae, AMNH 27414.
  glishades: ['12','Glishades','Two pieces from the tip of the upper jaw',['Two upper beak pieces'],() =>
    fossil('M232 395q8-37 52-66 66-42 113-99l24 7 19 25-16 45 8 36 27 34-8 35-45 22-58 40-71 2-46-24-11-30Z')
    + fossil('M516 379l37-41-4-41-17-33 17-32 27-8q50 60 105 91 40 25 61 64l-1 30-29 43-54 27-66-11-58-40-26-21Z')
    + line('M246 406q94-20 155-111m-144 139q64-1 120-30l47-31m121 8q51 45 168 39m-132-126q45 68 142 95')
    + [[296,375],[337,349],[372,320],[405,275],[573,267],[591,310],[639,347],[678,372]].map(([x,y]) => dot(x,y,5,'#8a6442')).join(''),
    'These small pieces may come from a young duck-bill.'],
  loncosaurus: ['12','Loncosaurus','The hip end of a thigh bone',['Hip end of a thigh bone'],() =>
    fossil('M247 355q-9-43 29-74 35-28 76-16l41 18 22-35 26-22 46 7 26 23-12 72q49 26 88 51l69 8 33 28-9 28-24 12-1 28-47 15q-104-9-180-67l-63-36-33-10-29 6q-45 13-58-36Z')
    + fossil('M247 355q-4-63 63-74 31-3 57 16l20 30-16 28-37 29q-67 21-87-29Z','#ffe49a')
    + line('M273 344q23-40 73-35m69-24q-30 51-2 81 63 69 206 101m-129-144 21 51 75 29m55 18-13 24 18 19'),
    'Only the end nearest the hip is known.'],
  // Dong (1979), IVPP V4732; 19 preserved rows in the published description.
  microhadrosaurus: ['12','Microhadrosaurus','A piece of lower jaw with stacks of teeth',['Lower jaw and stacked teeth'],() =>
    fossil('M146 357l53-21 173-1 152-10 78 1 33-39 10-64 40-15 36 18 12 34-22 40 11 51 40 36-11 39-41 31-88 5-70-9-165 8-149-5-93-21-27-40Z')
    + fossil('M146 357q222 7 426-7l30-24 33-39 12 33-11 54 18 30-104 18-198 3-158-8-45-21Z','#edb657')
    + Array.from({length:19},(_,i)=>{
      const x=170+i*22, y=350-9*Math.pow(i/18,2);
      return fossil(`M${x} ${y}l9-10 9 4 3 45-8 17-9-10Z`,'#ffe49e') + line(`M${x+3} ${y+15}l15-5m-13 19 14-4`,'#a07348',2.3);
    }).join('')
    + line('M159 414q162 41 414 15m74-184q19-14 50-9m-23 22q-23 68-6 112 18 31 59 38'),
    'Teeth are packed in stacks inside this lower jaw.'],
  // Cope (1889), AMNH 3971. No skull, so no crest is reconstructed.
  pteropelyx: ['12','Pteropelyx','Shoulder blade, hip and long hind leg',['Shoulder and hip bones','Hind leg bones'],() =>
    animal(ptero, () => fossil('M375 391q6-19 22-28l67-24 11 8-66 39-20 19Z')
      + fossil('M544 351q30-16 57-10l43 5 17 12-10 8-47-5-16 12-19-7-32 6-10-8Z')
      + fossil('M585 368l12 5-6 16-21 26-14 28-13 4-8-9 12-25 21-33Z',teal)
      + fossil('M546 447l12-1 13 16 18 15-3 11-11 2-17-14-16-16Z',teal)
      + fossil('M574 489l9 5-11 24-21 12-9-4 10-12Z',teal))],
  // Mohabey et al. (2024), the two former Jubbulpuria type caudals.
  jubbulpuria: ['12','Jubbulpuria','Two broken tail vertebrae',['Two broken tail bones'],() =>
    fossil('M207 382l28-30 35-7 27 10 35-17 19-56 23-27 17 10-5 56 19 14 30-1 15 16-19 23 16 37-14 32-51 14-59-14-43 2-46-14-23-20Z')
    + fossil('M207 382l28-30 35-7 24 19 2 39-14 41-46-14-23-20Z','#ecb553')
    + line('M227 383l19-12 26 3 7 23-10 30m54-43q58-18 96-9m-70 45 68 6m-61-87 13-59')
    + fossil('M511 402l22-33 56-8 46 9 32-14 50 8 35 21 8 42-25 41-51 7-53-15-46 15-50-11-24-26Z')
    + fossil('M511 402l22-33 56-8 28 19 8 43-20 43-20 9-50-11-24-26Z','#ecb553')
    + line('M538 404q17-24 46-20 23 21 10 55m36-50q53 15 100 2m-90 47q51-5 90 4'),
    'Two broken bones come from the tail of a small meat-eater.'],
};

const pictureFile = id => `images/topics/${id}-p.png`;

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const [id, [, name, , keys, draw, caption]] of Object.entries(drawings)) {
      const art = draw();
      if (!art.startsWith('<') || /NaN|undefined|=>/.test(art) || (caption !== undefined && typeof caption !== 'string')) {
        throw new Error(`Invalid illustration: ${id}`);
      }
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
    const file = at('pipeline', 'pictures', `dinosaurs-d6-${batch}.json`);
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
if (!mode) throw new Error('Usage: node scripts\\topic-art-p.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode === '--publish') publish();
else await render(mode, sheet);
