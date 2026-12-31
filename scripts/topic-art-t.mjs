import { createRequire } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const far = '#ded5e3';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const text = (x, y, t, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${t}</text>`;
const dash = (d, fill) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d, fill = gold) => path(d, fill, 'stroke-width="4.5"');
const line = (d, stroke = '#906241', w = 4) => path(d, 'none', `stroke="${stroke}" stroke-width="${w}"`);
const place = (x, y, a, s, art) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;
const dot = (x, y, r = 5, fill = edge) => oval(x, y, r, r, fill, 'stroke="none"');
const curveBone = (d, c, w = 8) => line(d, ink, w + 4) + line(d, c, w);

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

function leg([x, y, k, l, u, v, top, ankle], c) {
  return dash(`M${x-top} ${y}Q${x-top-6} ${y+25} ${k-top*.65} ${l}
    Q${u-ankle} ${v-28} ${u-ankle} ${v-10}q-26 9-26 18q8 11 ${ankle+22} 7q${ankle+12} 4 ${ankle+10} -9
    L${u+ankle} ${v-13}Q${u+ankle+4} ${v-43} ${k+top*.62} ${l}
    Q${x+top+12} ${y+24} ${x+top} ${y}Q${x} ${y-18} ${x-top} ${y}Z`, c);
}

function pose({ body, c, eye, mouth, back, front, trim = '' }, evidence) {
  const [b, f] = back;
  const other = (p, step, lift = 14) => p.map((v, i) =>
    i === 0 ? v + 6 : i === 2 || i === 4 ? v + step : i === 5 ? v - lift : i === 6 ? v - 4 : v);
  return trim + (front ? leg(other(front, f), far) : '') + leg(other(b, f, front ? 14 : 9), far)
    + dash(body, c) + (front ? leg(front, c) : '') + leg(b, c) + line(mouth, edge, 3.6)
    + evidence + dot(...eye);
}

const shapes = {
  rukwatitan: { c:'#d8e6da', eye:[148,212], mouth:'M116 226q20 7 39-1',
    body:'M112 219q4-16 29-21 18-6 37 2c68-3 103 41 155 77q54 38 94 25c78-30 163-22 229 31 68 55 98 101 170 104q49 2 90-36-23 54-79 63c-67 13-134-28-181-66-58 79-157 99-236 78-68-17-111-59-146-112-40-61-65-122-112-128-18 8-57 6-50-17Z',
    front:[419,390,426,461,416,523,28,16], back:[[618,392,596,457,613,523,37,21],53] },
  sanpasaurus: { c:'#e8dec8', eye:[122,275], mouth:'M94 289q18 6 38-3',
    body:'M92 280q4-19 29-22 20-4 38 5c90-12 120 58 192 71 45 7 82-35 147-35 66-4 111 25 165 73 78 69 158 75 247 34-48 57-123 70-188 50q-46-14-82-39c-54 67-155 76-224 54-76-23-127-67-168-112-38-42-71-62-105-62-25 10-57 3-51-17Z',
    front:[402,405,403,467,388,523,22,14], back:[[594,394,563,467,580,523,32,18],55] },
  eolambia: { c:'#dbe7d7', eye:[247,269], mouth:'M100 298q35 5 79-3',
    body:'M99 280q15-16 61-15 24-2 56-18 32-16 61 2c36 21 49 60 92 72q41 11 88-11c62-29 132-38 201 1 70 43 155 53 248 19-44 42-135 68-223 38-37 49-116 84-190 87-83 5-155-26-200-66q-34-28-76-67c-37 4-97-2-118-10q-15-5 0-32Z',
    front:[381,368,377,447,354,523,20,10], back:[[590,366,545,439,574,523,36,17],56] },
  huehuecanauhtlus: { c:'#e5ded0', eye:[254,284], mouth:'M122 316q26 5 64-3',
    body:'M118 300q8-15 44-17 43-3 72-20 30-12 51 6 24 16 48 45 34 36 73 24c67-24 138-35 203-3 57 28 123 51 180 48q60-1 115-27-31 36-93 53-66 17-152 0c-37 36-105 61-167 57-78-3-141-16-186-62q-42-40-95-72c-39 4-67 3-89-3q-16-6-4-29Z',
    front:[399,387,389,451,373,524,17,9], back:[[581,386,539,456,567,524,29,16],55] },
  jinzhousaurus: { c:'#e6ddd2', eye:[249,253], mouth:'M105 279q40 9 69 2',
    body:'M106 264q17-18 67-16 22-6 46-16 38-11 62 0c33 16 42 64 82 75 48 13 89-22 154-27 81-7 126 27 204 52q100 30 188-17c-17 33-91 65-153 65q-58 1-104-14c-47 59-122 83-202 79-65-3-124-28-163-69q-42-42-80-75c-26 3-80 0-107-11q-11-5 6-26Z',
    front:[384,360,366,439,344,523,24,12], back:[[590,354,540,433,563,524,37,17],69] },
  kelumapusaura: { c:'#d6e5e6', eye:[251,304], mouth:'M104 329q33 11 91 0',
    body:'M98 311q2-14 26-16l62 2q25-1 45-17 27-15 54-3 24 11 36 36 37 39 87 22c63-28 140-51 215-15 54 26 101 59 158 67q65 8 134-30c-41 62-143 78-226 50-56 57-123 75-203 70-76-5-140-34-181-77q-42-46-79-53-57 14-102 5-35-5-26-41Z',
    front:[388,383,393,459,374,524,19,10], back:[[601,375,555,449,577,524,31,16],62] },
  monkonosaurus: { c:'#dce7d4', eye:[155,404], mouth:'M113 425q18 6 38-2',
    trim:[
      'M253 369q-5-23 15-48l22 1 17 37-16 22Z',
      'M304 337q-3-37 24-66l16 4 30 40-22 33Z',
      'M372 308q3-51 42-78l25 11 25 56-24 21Z',
      'M461 300q12-49 49-71l20 13 19 64-26 18Z',
      'M545 303q14-42 47-54l17 14 16 69-32 9Z',
      'M626 332q13-31 36-37l16 18 8 51-29 8Z',
      'M694 375q11-25 36-25l16 21 4 30-28 5Z',
    ].map(d => dash(d,'#e3d9e5')).join(''),
    body:'M111 414q7-19 38-26 21-5 36 5 29 3 67-34c39-42 106-72 186-72 88-7 165 18 225 65 76 57 157 68 232 20q-34 55-92 68c-65 14-122-10-163-24-66 63-147 80-231 76-78-5-130-32-179-55q-24-11-57-1-31 17-59 5-17-7-3-27Z',
    front:[344,423,342,478,324,524,23,13], back:[[583,400,559,467,580,523,35,18],55] },
  lutungutali: { c:'#e1e7d0', eye:[200,258], mouth:'M136 281q23 3 42-3',
    body:'M128 276q19-17 45-24 21-13 43-11 23 1 40 22 25 36 64 53 54 23 115-4c53-22 108-27 161-4 64 29 131 52 196 51q58 0 115-16-36 25-99 37-91 15-198-27c-55 33-120 40-196 31-92-9-137-40-174-73q-25-18-52-23-36 10-60-3Z',
    front:[362,350,351,425,339,525,12,6], back:[[554,334,522,416,544,526,20,9],45] },
  eucoelophysis: { c:'#e3e6d3', eye:[201,239], mouth:'M133 260q19 4 47-1',
    body:'M124 258q24-15 52-23 18-13 39-9 25 4 38 26 39 65 82 75 48 14 88-5c57-27 115-22 174-4 87 26 181 40 309 7-48 32-125 49-198 49q-60-1-110-17c-38 26-100 44-166 38-102-4-160-39-197-87q-22-31-56-41-27 7-52 1Z',
    front:[368,357,370,426,353,523,12,6], back:[[560,347,528,425,550,524,21,9],58] },
};

function vertebra(x, y, s, a = 0, tall = 0, c = gold) {
  return place(x, y, a, s, fossil(`M-15 0l5-7 8-2 4 ${-8-tall} 7 1 3 ${13+tall} 5 4q6 8-3 13l-26 0q-7-4-3-14Z`, c)
    + line('M-11 5q12 5 23 0', c === teal ? '#39808c' : '#a87643', 2));
}
const row = (pts, c = gold) => pts.map(p => vertebra(p[0], p[1], p[2], p[3], p[4], c)).join('');
function longBone(x, y, a, n, w, c = teal, broken = false) {
  const end = broken ? `l${-w*.45} -4 ${-w*.51} 5 ${-w*.48} -3` : `q${-w*.65} 5 ${-w*1.44} 0`;
  return place(x, y, a, 1, fossil(`M${-w} 4q${w} -12 ${2*w} -3q4 ${n*.15} ${-w*.22} ${n*.3}
    Q${w*.27} ${n*.54} ${w*.6} ${n*.78}q${w*.34} ${n*.1} ${w*.15} ${n*.22}${end}
    Q${-w*.85} ${n*.89} ${-w*.52} ${n*.78}Q${-w*.33} ${n*.55} ${-w*.68} ${n*.28}Q${-w-4} 13 ${-w} 4Z`, c));
}
const hip = (x, y, s, a = 0, h = 0, c = teal) => place(x, y, a, s,
  fossil(`M-40-5l11-14q19 ${5-h} 43 ${-2-h/2}l32 8 13 12-12 6-27-1-9 19-14-4-9-13-20 5Z`, c)
  + line('M-21-2q19-7 42-3l22 3', c === teal ? '#38828d' : '#a87643', 3));
const ribs = (x, y, n, c, step = 19, l = 45) => Array.from({ length:n }, (_, i) =>
  curveBone(`M${x+i*step} ${y-i%3*3}q-17 10 ${-10+i*2} ${l-i%3*6}`, c, 5)).join('');
const tooth = (x, y, s, a = 0) => place(x, y, a, s,
  fossil('M-9 10q2-15 12-30 6 3 7 9l-1 22Z','#ffe6a7'));

function saltopus() {
  const c = '#e0ddeb';
  const body = 'M134 280q12-17 37-22 26-14 45-8 20 5 34 32c22 36 61 53 94 50 41-8 76-27 118-25 47 2 85 29 147 43 87 20 176 11 297-37-38 33-142 67-243 63q-71 0-141-22c-45 40-89 51-140 45-60-4-95-28-137-69q-20-18-49-27-29 6-54-1-12-5-8-22Z';
  return dash('M330 347q23-2 33 18l-1 27 21 17-9 8-18-5-20-9 2-19-19-20Z',far)
    + leg([487,341,507,416,465,517,19,8],far) + dash(body,c)
    + dash('M311 352q20-5 30 14l-9 30 27 14-1 12-13 2-34-15-5-12 8-19-13-15Z',c)
    + leg([481,348,438,416,406,526,22,9],c) + line('M135 292q19 5 38-3',edge,3.6) + dot(192,274)
    + longBone(482,351,31,67,10) + longBone(446,415,17,96,6)
    + curveBone('M417 514l-26 16m26-15-11 17',teal,5)
    + longBone(318,360,-7,26,5) + longBone(324,387,-65,23,4)
    + hip(474,333,.68,5,1,gold)
    + row([[366,343,.47],[391,334,.49],[415,326,.52],[440,322,.52],[465,322,.47],
      [508,331,.48,14],[532,337,.45,13],[553,345,.43,13],[575,351,.41,13],[597,357,.37,11],[617,362,.33,8]])
    + ribs(384,351,3,gold,17,25);
}

const drawings = {
  // Gorscak et al. (2014), RRBP 07409: rear neck, tail, shoulder and forelimb.
  rukwatitan: ['d4-15','Rukwatitan','Rear neck, tail and front leg bones',['Neck and tail bones','Shoulder and front leg'],() => pose(shapes.rukwatitan,
    row([[285,279,.75,37],[309,298,.8,33],[337,314,.81,23],
      [654,358,.69,33],[675,374,.65,32],[695,390,.57,30],[730,415,.43,23],[747,423,.4,18],[763,428,.37,15]])
    + fossil('M384 374q17-21 44-24l25-1 2 11-29 7-24 17-14 8Z',teal)
    + longBone(420,394,-4,64,14) + longBone(425,468,8,42,8,teal,true))],
  // McPhee et al. (2016), IVPP V156A: three diagnostic dorsal vertebrae only.
  sanpasaurus: ['d4-15','Sanpasaurus','Three back bones with raised ridges',['Three back bones'],() => pose(shapes.sanpasaurus,
    [[457,338,-7],[495,331,0],[533,333,10]].map(([x,y,a]) =>
      place(x,y,a,1,fossil('M-15 2l8-8 4-10 1-17 9-2 3 18 10 14 3 12-8 8-28-2-5-7Z')
        + line('M-12 5l15 4 16-4M2-23l4 20','#a87643',2.7))).join('')),
    'The back bones are certain. The rest is a possible shape.'],
  // McDonald et al. (2012, 2017), composite of skull and postcranial finds.
  eolambia: ['d4-16','Eolambia','Long low skull and bones from the body',['Skull and jaw bones','Spine, hip and leg bones'],() => pose(shapes.eolambia,
    fossil('M129 279l32-3 30-5 25-13q24-12 42 1l11 17-9 21-34 8-35-4-30-10-32-1Z')
    + fossil('M145 302l36 1 28 9 44-7 7 7-17 12-34 3-36-9-31-5Z')
    + line('M180 293l46 9 19-4m-44 19 30 3')
    + row([[447,335,.57,-12],[468,327,.6,-8],[489,323,.62,-5],[511,322,.64],[533,321,.63],[554,323,.64,6],[577,326,.61,7],[646,345,.5,15],[665,351,.47,15]],teal)
    + hip(588,355,.91,4) + longBone(587,374,30,67,13) + longBone(550,445,-19,65,10))],
  // Herne et al. (2019), left maxilla NMV P229196; tooth slots, not a full skull.
  galleonosaurus: ['d4-16','Galleonosaurus','Ship-shaped upper jaw with tooth slots',['One upper jaw'],() =>
    fossil('M173 389q30-22 69-56l51-21 70-19 54-61q19-14 35 3l39 65 49 27 71 12 58 1 63 28 37 7q12 13-7 23-92 27-200 30-120 7-234-7-105-10-155-20Z')
    + fossil('M178 393q107 3 201 13 162 19 383-25l7 9-12 12q-217 58-454 21l-119-17Z','#eab056')
    + line('M234 373l66-35 81-21 48-52m-85 116q109 10 189 2l83-13')
    + Array.from({length:15},(_,i)=>oval(223+i*34,407+15*Math.sin(i/14*Math.PI)-i*.8,7,3.8,'#b77b44','stroke-width="1.8"')).join(''),
    'The upper jaw looks a bit like the bottom of a ship.'],
  // Ramírez-Velasco et al. (2012), IGM 6253: jaw scraps, trunk, tail and pelvis.
  huehuecanauhtlus: ['d4-17','Huehuecanauhtlus','Jaw pieces, tall tail bones and bent hip',['Jaw and spine pieces','Ribs and hip bones'],() => pose(shapes.huehuecanauhtlus,
    fossil('M181 309l11-9 12 1 9-7 16 4-8 15-15 6-18-2Z')
    + fossil('M178 323l18-1 17 6-5 8-25-3Z')
    + row([[338,344,.45,17],[356,351,.46,10],[430,352,.62,-13],[454,344,.66,-8],[478,339,.65,-4],
      [504,337,.69,2],[620,365,.65,14,22],[646,374,.62,17,23],[671,383,.57,16,20]])
    + ribs(430,373,5,teal,19,40) + hip(566,376,.9,8)
    + curveBone('M555 388q-12 14-20 30m41-30 11 21',teal,6))],
  // You & Li (2009): articulated skull roof and braincase.
  jintasaurus: ['d4-18','Jintasaurus','Skull roof and curved bones at the back',['Back of the skull'],() =>
    fossil('M228 336l22-43 85-36 70 7 70-26 75 30 64-6 92 37 18 36-42 42-53 22-17 57-33 18-12-26 5-53-48-2-31 27-37-2-40-29-49 6 7 50-13 26-30-17-17-58-51-15Z','#e9b259')
    + fossil('M228 336l22-43 85-36 70 7 70-26 75 30 64-6 92 37 18 36-51-8-68 11-54 21-67-17-62 16-55-18-68-6-49 12Z')
    + fossil('M244 344q55-17 99 5 31 15 14 71l-3 34-17-12-17-48-36-10Z')
    + fossil('M710 345q-45-16-89 5-30 16-21 51l-4 58 15-13 24-48 39-14Z')
    + fossil('M439 393q36-18 69 0 16 20 0 36l-35 12-29-11Z','#f8c66b')
    + line('M277 307l65-27 66 6 65-25 70 26 67-6 68 25m-202-42 2 61m-20 87q22 12 45-1'),
    'Only the back is known. Two bones curve down.'],
  // Barrett et al. (2009, 2012), IVPP V12691; skull and associated skeleton.
  jinzhousaurus: ['d4-18','Jinzhousaurus','Long snout and bones from most of the body',['Skull and jaws','Spine, hip and leg bones'],() => pose(shapes.jinzhousaurus,
    fossil('M128 262l37-5 48-14 32-1 28 12 6 24-14 17-45 7-36-12-57-5-6-10Z')
    + fossil('M133 289l49 4 33 10 47-8 7 9-31 18-29-6-35-11-41-5Z')
    + fossil('M146 267l34-5q18-1 26 6l-12 7-39 4Z','#f0bb5d')
    + line('M185 284l40 9 28-5')
    + row([[412,337,.51,-17],[434,329,.57,-18],[457,317,.61,-14],[480,311,.64,-10],[505,307,.67,-5],
      [531,307,.66,2],[556,311,.64,8],[583,318,.59,11],[614,324,.54,15],[638,332,.52,17],[661,340,.45,16],[681,346,.42,16],[702,352,.38,12]],teal)
    + hip(586,346,1,5) + ribs(438,344,5,teal,19,46)
    + longBone(583,373,33,67,14) + longBone(545,439,-13,68,9)
    + longBone(384,371,13,58,8) + longBone(371,433,16,63,6))],
  // Rozadilla et al. (2022), MPCN-PV 807: jaws, neck, sacrum and tail arch.
  kelumapusaura: ['d4-18','Kelumapusaura','Broad duck-bill with a deep lower jaw',['Upper and lower jaws','Neck and spine bones'],() => pose(shapes.kelumapusaura,
    fossil('M118 321q17-8 42-4l39-3 30-9 25 4 8 8-13 10-53 1-36 5-32-2Z')
    + fossil('M126 336l32 1 36-7 57-1 12-14 10 9-6 18-29 13-46 5-59-9Z')
    + line('M146 343q25 7 46 0m15 2 43-6')
    + row([[326,341,.58,15],[566,342,.59,2],[591,343,.59,8],[615,348,.56,12]],teal)
    + curveBone('M673 370l7-12 11-4',teal,6))],
  // Maidment & Wei (2006): relocated ilio-sacral block; plate shapes unknown.
  monkonosaurus: ['d6-16','Monkonosaurus','Hip and spine inside a possible plated shape',['Hip and spine bones'],() => pose(shapes.monkonosaurus,
    hip(578,394,1.08,10,0,gold) + row([[531,376,.56,4],[553,378,.59,5],[575,380,.57,8],[597,384,.55,10]])),
    'Dashes show a possible shape, not the real plates.'],
  // Martínez et al., PVSJ 884: slender, saddle-shaped right ilium.
  ignotosaurus: ['d6-16','Ignotosaurus','Thin right hip bone',['One thin right hip bone'],() =>
    fossil('M203 337l39-32 73 12 82 5 95-17 82-38 63-18 85 6 33 21-14 25-40 19-82 19-47 25-50 35-34 29-55-9-27-37-56-4-45 26-38-7-13-22-45 3Z')
    + fossil('M225 347l95 3 112-10 77-26 80-21 91-25 61 1-12 23-57 24-113 33-65 48-43 11-19-31-91-14-65 20-34-4Z','#edb657')
    + line('M334 409q22-43 78-56l72-14m-16 54q36-17 58-36m26-24q92-42 160-44'),
    'The middle of this hip bone is especially thin.'],
  // Peecook et al. (2013), NHCC LB32: pelvis and four partial anterior caudals.
  lutungutali: ['d6-17','Lutungutali','Tall hip and four bones at the base of the tail',['Tall hip bones','Four tail bones'],() => pose(shapes.lutungutali,
    hip(548,332,.87,2,13,gold) + curveBone('M540 340l-23 34m38-30 23 30',gold,7)
    + row([[602,337,.58,12],[624,344,.55,14],[646,350,.52,12],[668,357,.5,12]],teal))],
  // Benton & Walker (2011), NHMUK R3915: partial spine and limbs preserved mostly as molds.
  saltopus: ['d6-17','Saltopus','Tiny two-legged animal with a long tail',['Hip and spine shapes','Arm and leg shapes'],saltopus,
    'Bright colors show bone shapes left in rock.'],
  // Irmis et al. (2007), TTU P9021: restricted premaxilla plus anterior dentary.
  technosaurus: ['d6-17','Technosaurus','Tooth-bearing pieces from the upper and lower jaws',['Upper jaw tip','Lower jaw piece'],() =>
    fossil('M267 325q12-29 42-49l44-13 25-30 27 7-10 35 16 23-19 19-28-2-39 21-41 3Z')
    + [301,329,356,383].map((x,i)=>tooth(x,331-i*4,.82,174)).join('')
    + line('M292 312l49-25 37-26')
    + fossil('M432 442l34-27 76-14 102-4 41 10 30-5 15 22-18 15 15 17-48 21-80 9-79-6-62-13Z',teal)
    + [479,510,545,582,615,652,680].map((x,i)=>tooth(x,418-i*1.7,.86,9)).join('')
    + line('M470 446q99-28 218-12m-164 27q90 9 164-6','#38828d'),
    'These jaw pieces are the best clues.'],
  // Müller & Garcia (2023, corrected 2024), CAPPA/UFSM 0374 and 0375.
  amanasaurus: ['d6-17','Amanasaurus','Hip and knee ends of two thigh bones',['Hip end of one thigh','Knee end of another'],() =>
    place(329,330,20,1,fossil('M-74-31q-8-38 31-51 34-10 60 12 23 0 44 25l-6 31q-23 7-31 39l-2 47-16 6-11-11-17 7-10-11 4-29 6-53q-17-17-41-6Z')
      + line('M-61-43q25-20 58-7l21 14m-11 6 20 40-7 49m-33-58q-4 23-9 41'))
    + place(626,360,-21,1,fossil('M-42-115l18 7 13-10 17 8 19-8 9 21q-12 42 3 95l24 36q22 49-12 73-35 18-56-11-19 25-48 11-30-13-20-55l18-50q9-46 0-117Z',teal)
      + fossil('M-73 59q17-28 49-13l12 37-14 20q-37 12-48-18Zm67 19q7-38 43-38 27 6 30 29-2 39-41 40-28-2-32-31Z','#52b5c1')
      + line('M-26-78q14 59-5 111M14-73q-8 60 12 97m-74 52q14-14 25 1m39 8q11-23 33-15','#38828d')),
    'These two pieces came from different animals.'],
  // Sullivan & Lucas (1999), Ezcurra (2006) and 2025 revision; no tentative jaw material shown.
  eucoelophysis: ['d6-17','Eucoelophysis','Hip and hind leg of a possible four-legged shape',['Hip bones','Hind leg bones'],() => pose(shapes.eucoelophysis,
    hip(558,343,.73,8,0,gold) + curveBone('M554 351l-23 31',gold,7)
    + longBone(559,356,23,65,10) + longBone(534,425,-11,82,7)
    + curveBone('M538 430q13 44 12 76m-2 1-20 19m22-17-9 18',teal,4.5))],
  // Paes Neto et al. (2025), UFRGS-PV-1365: left ilium and associated ischium.
  itaguyra: ['d6-17','Itaguyra','Two different hip bones',['Upper hip bone','Longer hip bone'],() =>
    fossil('M202 346l24-36 33 4 41-41 31 14 42-7 42-31 56-2 66-53 53-6 53 13 22 23-13 28-41 12-46 14-37 41-34 22-35 1-33 37-48 12-14-29-40-24-34 11-30 38-33 6-16-17Z')
    + fossil('M226 356q90-54 176-46 67 2 125-56l72-41 42 2-13 37-70 22-33 42-68 29-40 39-53 7-11-27-33-18-34 8-38 37-29 3Z','#edb657')
    + line('M257 355q43-47 93-41 32 3 71-19m-33 69q30-27 83-46m31-32q65-51 110-56')
    + fossil('M371 421l41-16 36 7 15 14 67 0q63 17 110 19l46-8 23 15 26 3-3 26-33 11-86 1-112-10-78 4-43-22-14-22Z',teal)
    + line('M393 436q28 7 57 0 101 7 155 31l76-5m-226-3q52-9 94 5','#38828d'),
    'A faint ridge crosses the upper hip bone.'],
  // Sen et al. (2026), IITKGPR1191; incomplete skull and mandible, no referred femora.
  rewasaurus: ['d6-18','Rewasaurus','Pointed lower jaw and parts of the skull',['Lower jaw','Upper jaw pieces'],() =>
    fossil('M180 370l45-22 53-5 41 1 40-20 51 2 37-22 47 0 38 12 48-9 32 14 43-21 27 10 31-8 28 22 42-6 21 22-22 41-66 21-74 11-65 22-117 9-124-10-103-20-57-18Z')
    + fossil('M185 373l61-8 49 3 44-14 92 3 58-14 62 6 66-10 38 11 73-24 41 4 9 18-55 31-137 29-112 17-112-7-107-19-62-18Z','#edb657')
    + [
      [268,351,.8,22],[297,348,.9,14],[329,345,.8,11],[362,332,1.1,6],[397,331,.94,4],
      [432,323,1,5],[466,310,1.07,5],[502,312,1.04,5],[537,320,1.02,7],[568,318,.87,10],
    ].map(args=>tooth(...args)).join('')
    + fossil('M240 283l31-33 54-12 40 8 34-18 63-6 40 9 24-9 43 11 17 22-10 24-87 11-110 1-56 12-59 3Z',teal)
    + [270,300,330,362,397,433,464,496,532].map((x,i)=>tooth(x,294-i*2,.67+i*.035,149+i*3)).join('')
    + line('M263 280l50-20 58 6 58-18m9 18q56-15 103-12','#38828d')
    + line('M277 397q84 20 180 15l124-19m69-10 79-27'),
    'The pointed front of the lower jaw has no teeth.'],
  // Sarıgül et al. (2018), TTU P-11254b: partial left dentary lacking its tip.
  soumyasaurus: ['d6-18','Soumyasaurus','Tiny broken lower jaw with cone-shaped teeth',['One lower jaw piece'],() =>
    fossil('M199 341l35-22 46 4 37-12 67 3 50-10 59 4 41-20 34 8 61-4 51 11 46-10 25 15-12 33 17 23-17 31-56 13-48-5-66 13-72-12-95 6-78-14-76 3-42-15 10-22Z')
    + [254,296,338,384,428,475,524,574,622,671].map((x,i)=>tooth(x,326-i*2.6,1.15-i%3*.18,-12+i*.7)).join('')
    + line('M223 365q99-13 203-8 147 12 283-22m-460 51q90-15 168 0m125 7 103-10 67-16'),
    'The teeth taper like cones. The jaw tip is missing.'],
  // Fraser et al. (2002), VMNH 1745: type left ilium; omit isolated referrals.
  agnosphitys: ['d6-18','Agnosphitys','Left hip bone with an open leg socket',['One left hip bone'],() =>
    fossil('M203 360q12-24 43-42l39 1 19-42 67-11 60 13 48-22 57-28 77-16 65 12 71 3-19 26-48 26-44 10-51 26-38 38-8 40-41 26-38-10 13-32-19-35-36-8-31 12-10 35-23 25-35-12 15-38-18-21-61 23-43 1Z')
    + fossil('M236 348l69-22 33-34 36-5 63 13 53-15 55-35 69-17 60 3-32 27-91 29-50 45-45 39-26-36-56-11-57 31-32 16-37 1Z','#edb657')
    + line('M310 364q44-47 109-38 48 1 73 45m14-56q59-54 121-59m-289 48 58 4'),
    'The big opening is where the leg fitted.'],
  // Pretto et al. (2022), UFSM 11348a: partial right ilium. Tentative femur omitted.
  gamatavus: ['d6-18','Gamatavus','Broken right hip bone with a rounded ridge',['Part of the right hip'],() =>
    fossil('M285 324l37-17 29-48 86-11 58 11 44-22 60 7 21 27 39 4-12 33 19 23-27 34-34 11-33 39-47 21-46-7-22 18-31-11-20-34-44-2-22-27-47-1 11-26Z')
    + fossil('M304 341l61-43 54-20 61 6 59-23 65 1 22 25-22 20 15 26-35 16-37 57-39 13-30-10-40 16-17-29-51-11-25-22-38 1Z','#edb657')
    + line('M351 347q44-55 112-44 82 4 105 66m-157 21q47-43 101-25m41-54 50-19'),
    'This is the hip piece scientists used to name it.'],
};

const pictureFile = id => `images/topics/${id}-t.png`;

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const [id, [, name, , keys, draw, caption]] of Object.entries(drawings)) {
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(name, draw(), keys, caption)}`);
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
if (!mode) throw new Error('Usage: node scripts\\topic-art-t.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode === '--publish') publish();
else await render(mode, sheet);
