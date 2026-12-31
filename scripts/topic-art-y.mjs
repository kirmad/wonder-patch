import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const ochre = '#946040', blue = '#387b86';
const inferred = 'Bright colors show fossils. Dashes show a possible shape.';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x,y,rx,ry,fill,attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const line = (d,c = ochre,w = 4) => path(d,'none',`stroke="${c}" stroke-width="${w}"`);
const dash = (d,c = 'none') => path(d,c,`stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d,c = gold) => path(d,c,'stroke-width="4.5"');
const bone = (d,c = gold,w = 8) => line(d,ink,w+4)+line(d,c,w);
const dot = (x,y,r = 6) => oval(x,y,r,r,ink,'stroke="none"');
const pit = (x,y,rx,ry,c = ochre) => oval(x,y,rx,ry,c,'stroke-width="2"');
const place = (x,y,s,a,art) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;
const text = (x,y,value,size,weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${value}</text>`;

function card(name, art, keys, caption = inferred) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720">
    <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
    <rect width="960" height="720" fill="url(#paper)"/>
    ${text(63,88,name,58,800)}${text(66,136,caption,28,540)}
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      ${oval(478,552,331,12,'#e8e0ef','stroke="none"')}
      <g id="art">${art}</g>
      <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
      ${keys.map((key,i) => oval([100,492][i],624,11,11,[gold,teal][i],'stroke-width="3.5"')
        + text([123,515][i],633,key,keys.length === 1 ? 29 : 26,720)).join('')}
    </g></svg>`;
}

function leg([[x,y],[k,l],[a,b],[u,v]], w, fill, foot) {
  return dash(`M${x-w} ${y-9}Q${k-w} ${l-18} ${k-10} ${l+5}L${a-8} ${b+5}L${u-9} ${v-5}
    Q${u-foot} ${v-4} ${u-foot-5} ${v+6}Q${u-foot-8} ${v+13} ${u-20} ${v+12}L${u-5} ${v+8}
    Q${u-10} ${v+16} ${u+4} ${v+13}L${u+13} ${v+6}L${a+9} ${b}L${k+12} ${l}
    Q${x+w+13} ${y+19} ${x+w} ${y-3}Q${x+2} ${y-22} ${x-w} ${y-9}Z`,fill);
}
function pose({ body, eye, mouth, hips, near, far, width = 28, feet = 27, arm, c }, art) {
  return leg([[hips[0]+5,hips[1]-5],...far],width-5,'#e2dbe7',feet)
    + dash(body,c) + leg([hips,...near],width,c,feet) + dash(arm,c)
    + art + line(mouth,edge,3.6) + dot(...eye);
}
function shaft([x,y],[a,b],w,c = teal) {
  const n = Math.hypot(a-x,b-y);
  return place(x,y,1,Math.atan2(x-a,b-y)*180/Math.PI,
    fossil(`M${-w} 4q${w} -11 ${2*w} -3Q${w*.66} ${n*.32} ${w*.49} ${n*.55}
      Q${w*.48} ${n*.75} ${w*.78} ${n*.94}Q${w} ${n+7} ${-w*.8} ${n+1}
      Q${-w*.4} ${n*.73} ${-w*.5} ${n*.46}Q${-w*.72} ${n*.22} ${-w} 4Z`,c));
}
const tracks = (pts,c,width) => pts.slice(1).map((pt,i) => shaft(pts[i],pt,width[i],c)).join('');
const verts = (pts,c = gold,h = 1) => pts.map(([x,y,s = 1,a = 0]) => place(x,y,s,a,
  fossil(`M-17 3l6-8 7-1 4 ${-11*h} 7 1 2 ${11*h} 9 5-1 10q-15 7-33 0Z`,c)
  + line('M-11 5q12 5 23 0',c === teal ? blue : ochre,2))).join('');
const hip = (x,y,s,c = teal) => place(x,y,s,0,
  fossil('M-54-7l11-14q29 4 47-5l32 3 25 11-11 10-23 3-9 13-14-3-8-12-21 7-17 1Z',c)
  + line('M-36-10q30-4 51-11l22 3',c === teal ? blue : ochre,3));
const scapula = (x,y,s,a,c = teal) => place(x,y,s,a,
  fossil('M-9 9L-23 0l1-13 17-3 32-34q9-9 21-8l2 10-38 40 0 13Z',c)
  + line('M-11-5L40-47',c === teal ? blue : ochre,2.7));
const ribs = (pts,c = gold) => pts.map(([x,y,h]) => bone(`M${x} ${y}q-17 18 -8 ${h}`,c,5)).join('');
const claw = (x,y,s,a,c = teal,found = false) => place(x,y,s,a,
  (found ? fossil('M4-17q-31 0-47 24-6 9-4 22 14-20 30-22L2 6Q11-3 4-17Z',c)
    + line('M-2-10Q-26-7-38 12',blue,2.8)
    : path('M4-17q-31 0-47 24-6 9-4 22 14-20 30-22L2 6Q11-3 4-17Z',c,
      `stroke="${edge}" stroke-width="5" stroke-dasharray="8 6"`)));

// Rolando et al. (2022), MPM 21545. The claw and entire snout are inferred.
const maip = pose({
  c:'#d8e5e6',eye:[255,245],mouth:'M96 271q76 8 153-5',hips:[550,351],width:35,
  near:[[490,420],[555,472],[511,526]],far:[[559,414],[631,458],[625,514]],
  arm:'M374 352q20-5 30 7l-7 33q-4 12-17 22l-24 21-13-1 0-7 12-14-18 9-10-4 6-11 23-26Z',
  body:'M91 262q7-21 50-27l91-12q43-7 61 13l22 29q31 20 68 14 79-45 161-28 51 10 106 45 122 42 244 19-55 48-134 52-75 6-133-21-59 60-159 68-97 6-146-40-41-35-62-91-54 11-99 2-49 9-68-6-5-4-2-17Z',
}, verts([[316,270,.8,33],[393,296,.76,-21],[416,283,.81,-19],[439,274,.84,-11],
  [464,269,.9,-5],[491,268,.87,2],[518,269,.86,7],[544,273,.8,10],[567,280,.76,16],
  [655,323,.71,18],[676,330,.64,15]])
  + ribs([[404,308,55],[424,299,68],[444,292,82],[466,288,87],[490,286,88],[516,290,80]])
  + bone('M409 384q41 15 91 1m-49 8q31 4 60-4',gold,5)
  + scapula(380,359,.68,16)+shaft([548,347],[528,376],9)
  + shaft([550,479],[533,499],7)+claw(332,421,1.35,-27,'#d8e5e6'));

// Madsen (1976): the diagnostic left ilium and pelvic type series, not the referred jaws.
const marsh = pose({
  c:'#ecdcc8',eye:[218,250],mouth:'M109 279q40 9 92-2',hips:[553,353],width:38,
  near:[[495,422],[548,478],[507,526]],far:[[561,414],[624,453],[595,509]],
  arm:'M353 346q19-17 37-3 14 16-1 36l-16 20-16 3-5-6 12-12-17 8-7-5 8-14 13-11Z',
  body:'M104 269q1-26 28-39l44-6q21-13 48-12 32 0 51 29 18 41 58 53 26 6 48-5 71-33 144-25 55 7 106 41 132 31 249-18-36 54-115 73-73 18-142-3-48 41-131 56-88 13-146-26-42-30-78-103-43 17-87 9-42 9-72-4-10-5-5-20Z',
}, fossil('M490 321q13-17 38-15l23-6q26 7 61 15l15 9-10 9-44-2-10 12-18 2-10-13q-15 0-28 9l-13-1Z')
  + line('M504 322q15 3 25-4 16-10 34-4l46 9')
  + shaft([538,343],[506,381],9)+shaft([565,341],[572,370],8));

// Calvo et al. (2004), articulated right forearm/hand; Porfiri et al. (2014), juvenile skull and axial bones.
const mega = pose({
  c:'#dbe6d5',eye:[267,230],mouth:'M91 254q73 7 163-4',hips:[566,349],width:31,
  near:[[508,417],[568,469],[534,526]],far:[[574,410],[642,454],[620,510]],
  arm:'M374 335q21-13 35 2 15 16 4 36l-25 34-21 14-10-6 11-17-17 8-14-3 5-10 28-25 13-24Z',
  body:'M86 245q14-19 63-23l96-14q29-8 54 7 16 14 23 36 18 23 58 26 70-29 141-23 67 2 119 32 136 33 248-38-23 54-97 85-71 31-154 10-59 54-161 59-91 4-146-39-37-35-59-86-47 14-83 6-55 8-92-8-15-5-10-20Z',
}, fossil('M94 242q15-11 42-13l21 6-4 12-28 7-31-5Z')
  + fossil('M156 243l21-15 32-7 20 5-13 9 11 11-26 7-46-2Z')
  + fossil('M228 218l29-7 28 6 11 9-25 0-24 5-17-4Z')
  + verts([[312,250,.75,38],[335,267,.72,28],[360,279,.74,13],[397,282,.82,-9],
    [421,277,.81,-12],[445,272,.8,-8],[469,269,.82,-6],[493,267,.83],[517,269,.8,7],
    [541,271,.78,9],[567,277,.72,12],[607,286,.71,17],[648,305,.65,14]])
  + ribs([[404,294,38],[427,287,54],[451,282,56],[475,281,53]])
  + scapula(390,340,.76,9)+tracks([[392,342],[402,365],[379,389],[356,403]],teal,[10,8,6])
  + bone('M398 369l-15 19m-10 4-13 5m17-4-11 16m17-13-13 19',teal,4.5)
  + claw(347,400,1.21,-16,teal,true)
  + fossil('M369 407q-15 3-17 19 8-7 17-8l6-8Z',teal)
  + fossil('M367 413l-6 5 4 5 6-5-1-5Z',teal)
  + shaft([560,344],[546,375],9));

// OUM J.12144, von Huene (1923) and Walker (1964): hip, vertebrae and partial hind limbs.
const metri = pose({
  c:'#e6dfef',eye:[224,260],mouth:'M117 290q46 9 87-3',hips:[552,353],width:34,
  near:[[501,427],[568,474],[520,526]],far:[[553,419],[615,456],[601,510]],
  arm:'M354 353q21-14 35-4 11 8 4 24l-17 20-17 4-6-6 11-13-15 6-7-5 12-14Z',
  body:'M112 272q10-22 44-24l32-3 22-16q28-12 53 10 21 22 34 44 27 21 62 16 56-40 116-45 89-12 165 40 132 38 253 12-49 49-125 61-70 10-139-10-56 39-147 43-82 4-135-32-46-31-77-79-47 15-73 9-54 12-80-2-9-6-5-24Z',
}, verts([[395,306,.8,-18],[422,291,.87,-14],[450,280,.91,-8],[478,275,.91,-4],
  [519,276,.84,6],[544,282,.81,13],[570,290,.8,16],[600,301,.76,19],
  [630,310,.72,18],[653,319,.67,14],[675,325,.64,12],[695,329,.6,7],[713,331,.58,4],[730,333,.56,0]],gold,1.32)
  + hip(551,328,.86)+shaft([552,352],[501,427],13)+shaft([555,349],[553,415],11)
  + shaft([501,427],[545,458],8)+shaft([546,343],[517,378],8));

// Coria and Currie (2016), MCF-PVPH-411. The preserved small ungual is not the giant thumb claw.
const murus = pose({
  c:'#e6e7d1',eye:[264,250],mouth:'M84 274q74 7 166-5',hips:[550,360],width:29,
  near:[[489,425],[551,473],[506,526]],far:[[556,425],[611,477],[587,515]],
  arm:'M364 343q25-15 42 1 14 15-1 36l-20 15-15 14-13-4 7-14-20 8-11-4 5-10 29-24Z',
  body:'M81 266q7-20 50-24l107-18q41-8 63 15 12 12 22 34 17 20 49 23 53-37 125-34 67 1 145 36 111 33 243-12-41 52-114 70-58 12-136-6-65 40-150 44-87 5-145-32-40-25-71-80-48 14-96 6-53 10-83-5-11-4-9-17Z',
}, fossil('M256 231l17-3 22 14 4 19-11 13-12-4 5-17-12-9-12 7-8-9Z')
  + fossil('M296 256l16 9-6 19-18-2 5-13Z')
  + verts([[326,283,.75,38],[352,301,.78,17],[403,309,.85,-14],[427,300,.86,-10],
    [451,294,.86,-6],[478,290,.88],[503,291,.83,7],[530,295,.81,12],[552,301,.77,16],
    [575,308,.73,16],[615,318,.67,20],[640,328,.62,15]])
  + ribs([[405,322,38],[428,313,48],[451,307,53],[474,303,57],[497,304,51]])
  + hip(548,333,.88)+shaft([551,360],[528,389],9)
  + shaft([556,425],[611,477],10)+oval(610,480,7,4,teal,'stroke-width="3"')
  + claw(340,397,1.24,-27,'#e6e7d1')
  + fossil('M371 394q-7 0-14 5l-3 7 6 1 10-4 4-5Z',teal));

// Hendrickx et al., PVL 4061: jaws, isolated axial bones, hand pieces and one metatarsal.
const noas = pose({
  c:'#e8dfee',eye:[239,223,7],mouth:'M172 247q25 4 52-4',hips:[499,347],width:19,feet:22,
  near:[[449,416],[510,472],[474,526]],far:[[505,404],[565,455],[572,510]],
  arm:'M335 334q15-7 25 3 9 12 1 24l-12 16-11 3-5-5 8-9-13 5-6-6 14-13Z',
  body:'M158 242q5-23 37-27l23-4q15-15 37-10 24 7 29 32 10 42 37 63 29 22 67 13 50-22 97-22 43-2 96 29 152 29 284-37-28 42-110 71-82 29-173 12-44 24-98 26-69 3-119-21-64-27-109-99-32 9-52 2-30 6-45-5-7-8-5-23Z',
}, fossil('M176 240l17-13 22-5 15 9-6 9-24 6-22 1Z')
  + fossil('M254 231l11 3 3 20-10 8-4-7 5-9Z')
  + verts([[285,273,.65,45],[375,323,.69,1]])
  + bone('M287 277l18 16',gold,4)+bone('M347 357l-7 12',teal,5)
  + claw(334,369,.44,-15,teal,true)+shaft([509,475],[474,525],5));

// Novas et al. (2008), MPM-Pv 3457: postorbital, quadratojugal, atlas, tail and upper tibia.
const orko = pose({
  c:'#dfded4',eye:[233,256],mouth:'M116 280q55 6 104-3',hips:[525,358],width:31,
  near:[[478,432],[537,480],[503,526]],far:[[527,417],[586,466],[574,513]],
  arm:'M352 352q19-10 30 2 12 14 1 27l-21 20-17 1-4-6 11-10-13 6-6-5 14-14Z',
  body:'M107 269q11-23 51-26l48-6q18-18 39-13 29 7 46 34 18 32 44 40 36 11 73-8 53-25 112-20 53 6 109 43 121 28 264 15-59 45-129 50-92 6-145-16-61 34-139 39-82 7-141-32-44-30-73-87-45 13-73 8-53 7-79-4-8-5-7-17Z',
}, fossil('M245 247l12-11 16 12-7 9-10 1-4 17-11-3 5-15Z')
  + fossil('M257 278l14-14 10 1-4 12-12 7Z')
  + verts([[286,274,.62,36],[620,333,.79,20],[651,343,.71,14]])
  + bone('M609 341l4 11m15-7 5 14m15-9 6 12',gold,4)
  + shaft([479,432],[508,455],10));

// Samathi et al. (2019), SM-PW9B. Only preserved shins, one foot and hand are bright.
const phu = pose({
  c:'#dae8df',eye:[237,239],mouth:'M122 262q49 6 98-4',hips:[519,348],width:24,
  near:[[477,407],[545,469],[515,526]],far:[[535,403],[593,454],[598,513]],
  arm:'M349 332q22-11 36 5 12 12 2 27l-21 29-15 10-8-5 6-12-16 5-6-4 8-13 19-18Z',
  body:'M116 252q7-21 53-25l44-9q28-14 50 5 19 16 25 37 22 30 53 35 33 7 64-8 61-25 113-21 47 3 87 30 136 28 280-8-55 48-136 56-77 8-137-8-55 47-134 53-69 5-115-23-58-35-95-96-34 11-73 7-57 7-74-7-7-4-5-18Z',
}, verts([[449,289,.79,-12],[494,290,.72,1],[513,291,.76,4],[533,294,.73,9]])
  + shaft([535,403],[550,416],8)+shaft([580,443],[593,454],7)+shaft([477,407],[545,469],10)
  + shaft([545,469],[515,526],8)
  + bone('M517 524l-19 5m17-2-12 9m12-7-5 10m39-68-28 50',teal,4.5)
  + bone('M366 366l-12 13m14-7-11 17m15-17-10 22',teal,5)
  + claw(338,384,.56,-14,teal,true)+claw(352,390,.41,7,teal,true)
  + claw(360,396,.3,14,teal,true));

// PVL 4073 and the referred MACN-Pv-CH 895: the latter supplies the ilium and metatarsals.
const piat = pose({
  c:'#e9d8c8',eye:[222,250],mouth:'M105 276q53 12 102-4',hips:[548,365],width:39,
  near:[[486,435],[557,480],[513,526]],far:[[556,420],[604,464],[589,514]],
  arm:'M347 351q20-16 40-4 18 10 11 29l-19 18-32 12-13-6 9-9-17 0-7-6 10-9 27-10Z',
  body:'M98 262q2-26 37-37l55-7q30-14 58-3 31 17 45 50 18 31 51 35 38-4 68-24 55-26 127-15 58 7 106 40 124 52 247 34-58 42-143 32-61-5-111-21-61 53-151 61-89 8-150-33-44-29-71-86-41 19-86 14-48 10-76-5-14-6-6-35Z',
}, fossil('M114 261l25-20 42-9 16 13-12 12-23 10-48 1Z')
  + fossil('M205 225l23-11 27 7 12 10-13 6-28-7-15 7Z')
  + fossil('M121 281l23 2 21-3 12 6-11 7-29 0-14-4Z')
  + verts([[294,273,.78,35],[315,289,.77,26],[335,302,.76,15],[359,308,.8,-7],
    [384,302,.83,-18],[410,291,.86,-15],[437,282,.85,-10],[464,277,.89,-4],[493,277,.87],
    [522,279,.87,7],[550,283,.86,10],[574,289,.83,16],[619,308,.72,19],[642,320,.7,19]])
  + ribs([[391,312,37],[415,301,53],[436,295,62],[457,290,63],[481,292,58]])
  + scapula(371,353,.99,15)+tracks([[371,354],[387,375],[353,390]],teal,[12,9])
  + hip(545,333,.93)+shaft([544,351],[515,395],10)+shaft([564,352],[564,384],8)
  + tracks([[548,365],[486,435],[557,480],[513,526]],teal,[16,13,8])
  + tracks([[552,361],[556,420],[604,464]],teal,[13,9])
  + bone('M493 437l63 40m1-2-34 44',teal,4.5));

// Eudes-Deslongchamps (1838); Allain & Chure (2002). Casts and descriptions, no known skull.
const poek = pose({
  c:'#dbe5d5',eye:[238,252],mouth:'M111 273q66 9 111-4',hips:[562,350],width:32,
  near:[[510,419],[563,473],[519,526]],far:[[565,416],[632,459],[617,514]],
  arm:'M353 335q20-14 36 1 14 15 1 39l-37 34-33 21-17 3-7-6 13-10-15 4-7-6 12-10 30-15 33-32Z',
  body:'M104 260q13-22 50-23l63-13q23-11 47 1 23 13 35 43 26 25 62 21 58-31 129-34 76-6 137 25 134 48 265 56-59 35-138 26-82-5-126-28-54 52-147 65-89 10-148-30-45-31-63-83-45 11-86 5-50 8-73-7-11-7-7-24Z',
}, verts([[625,309,.73,20],[648,319,.7,20],[670,326,.68,17],[692,332,.66,15],
  [713,337,.63,12],[733,341,.6,10],[751,345,.58,9],[768,348,.55,6],
  [784,350,.52,4],[799,352,.46,1],[813,351,.41,-3],[825,350,.37,-4],[836,348,.33,-7]])
  + ribs([[399,294,38],[422,285,47],[448,280,60]])
  + bone('M408 367q21 5 44-4m-26 11q23 5 48-5m-26 10q25 4 52-10m-29 12q21 1 42-9',gold,5)
  + tracks([[375,343],[375,371],[336,403],[316,416]],teal,[10,9,7])
  + bone('M371 376l-32 24m-23 17-11 6m14-8-14 12',teal,4)
  + tracks([[563,351],[510,419],[563,473],[519,526]],teal,[13,10,7])
  + bone('M521 524l-20 6m17-3-10 9',teal,4));

// Santos-Cubedo et al. (2023), 8ANA-109 and the five tail vertebrae originally assigned.
const prota = pose({
  c:'#d8e6e7',eye:[257,262],mouth:'M82 290q42 8 77 1t82-9',hips:[553,369],width:29,
  near:[[500,433],[555,478],[511,526]],far:[[556,424],[611,468],[589,515]],
  arm:'M352 362q19-15 35-4 15 13-1 33l-22 25-19 5-5-6 14-15-17 8-9-5 14-14 16-12Z',
  body:'M71 280q0-17 19-21l34-1 15 8 65-15q22-18 54-20 28 0 39 20 18 36 55 47 43 3 77-17 53-25 112-18 57 8 115 45 119 46 238 24-55 51-129 48-65 4-128-18-55 45-153 49-81 3-132-30-48-30-78-86-43 15-91 8-60 12-95-4-20-4-17-19Z',
}, fossil('M145 282l13-12 34-13 30-6 12 7-4 10-20 4-13 10-23 8-20-1Z')
  + pit(202,268,7,4)
  + verts([[639,331,.84,20],[663,340,.77,18],[691,350,.74,15],
    [720,355,.67,8],[746,360,.63,5]],teal));

// Taquet & Welles (1977), MNHN 1920-7, a partial braincase with broad top and narrow base.
const piv = fossil('M237 322q15-30 56-41l58-7 24-25 64-9 40-25 63 11 32 22 63-3 32 27 41 12 23 33-9 23-21 8-3 33-31 17-42-4-29 23-33-3-25 31-46 5-39-23-34 12-42-23-7-34-42 3-31-22-44 0-21-26Z')
  + fossil('M246 321q54-26 109-23l50-24 75-11 61-28 39 23 53 5 38 22 40 12 12 22-31 10-57-13-64 8-37-11-65 12-63-10-60 14-58 7Z','#ffe39c')
  + fossil('M331 361q36-25 72-13l35 26 43 2 25-24 65-15 58 20 50-2 20 24-24 13-39-5-28 29-29-4-29 31-41 2-38-23-34 11-37-20-9-33-43 2Z','#e7a952')
  + pit(476,401,26,18)+pit(533,375,14,10)+pit(615,362,10,7)
  + line('M281 308q59-10 99-36m172 0 78 15 35 21m-294 64 30-8 21 15m94 46q23-16 34-40');

// Carr & Williamson (2004), smooth premaxillary tooth; the name-bearing tooth is lost.
const aubly = fossil('M379 460q-6-44 13-109 25-85 87-147 27-26 53-27 9 0 8 13-9 26-26 53-30 55-34 117-1 58 25 98-28 39-77 39-30-1-49-37Z')
  + fossil('M405 475q-9-39 4-104 21-108 109-184 14-14 21-8 3 5-1 16-10 24-24 48-30 55-34 117-1 58 25 98-23 31-56 37l-29-11Z','#e7a853')
  + line('M380 460q55 24 125-2M429 449q-4-86 35-157m-70 146q4-47 18-86');

// Leidy's Judith River teeth include both more curved and thicker front-jaw forms.
const dein = fossil('M250 468q-15-67 10-127 25-64 102-106 21-9 30-7-32 42-37 99l4 14-4 8 5 11-4 9 5 9-4 8 7 10-2 9 7 9-1 8 7 11 3 25-12 26q-62 13-111-6Z')
  + fossil('M249 458q53 17 129-8l-12 34q-62 13-111-6Z','#e7a952')
  + line('M279 445q0-94 75-163m-23 166q-10-49 3-90')
  + fossil('M463 498q-28-54 0-137 40-116 176-174 20-8 30-5-41 29-68 82l-2 12-7 8v9l-7 7 1 10-7 7 1 10-5 7 1 11-4 7 3 13-3 8 5 12-3 8 5 12-1 8 6 14 0 10 13 38-7 16q-63 24-127 7Z')
  + fossil('M507 506q-8-90 26-163 52-100 124-157l12-4q-39 29-68 82l-2 12-7 8v9l-7 7 1 10-7 7 1 10-5 7 1 11-4 7 3 13-3 8 5 12-3 8 5 12-1 8 6 14 0 10 13 38-7 16q-33 16-83 15Z','#e9b057')
  + line('M455 477q54 14 139-1M484 461q-1-84 59-165');

// Leidy's ANSP 9680: a broad, compressed crown without a recurved tip.
const diplo = fossil('M327 480l8-31 8-15-1-10 7-9v-13l8-9v-11l8-12v-12l8-12 1-12 8-10 1-12 8-9 2-14 9-10 3-12 9-10 2-11 11-13 2-11q21-29 49-51 32 20 52 54l4 14 10 10 3 12 11 12 1 13 11 10 2 15 10 10v12l10 11-1 13 9 12 1 12 9 12-2 11 9 13 8 38-22 11-41-2-35 9-43-7-46 7-45-8-41 3Z')
  + fossil('M327 480q64-13 139-8 86-7 157 2l-22 11-41-2-35 9-43-7-46 7-45-8-41 3Z','#e7a952')
  + line('M375 449q11-112 87-221M571 447q-21-122-74-217m-24 175q17-52 8-124');

// Osborn (1924), AMNH 6265. No jaw position or tyrannosaur identity is assumed.
const prodeino = fossil('M364 472l-7-37q6-69 55-141 42-62 121-95 28-11 51-11-51 39-73 87l-1 12-9 8v11l-8 8v13l-7 8 1 12-6 8 2 12-5 8 3 12-3 8 6 14-1 10 10 18 6 37-19 12-25-2-28 9-19-12-25 2Z')
  + fossil('M364 472l-7-37q52 21 131-2l5 4 6 37-19 12-25-2-28 9-19-12-25 2Z','#e7a952')
  + line('M386 432q13-98 101-173m-66 185q3-61 36-101m33 106-20 21-25 4');

// Galton & Sues (1983); Horner & Goodwin (2009), spiked squamosal and referred small dome.
const stygi = dash('M159 401q15-37 69-56l67-17q35-20 78-26 24-47 70-63 44-17 83-3 35 10 59 51l46 9 48 31q32 21 51 56 30 45 71 79l-9 46q-59-12-111-7-48 5-87 19-55-1-90-19-56-30-112-40-69-14-123-8-46 6-84-11-31-12-26-41Z','#e5dfed')
  + fossil('M373 302q20-43 70-63 43-17 82-4 32 11 52 45l-18 19-40 7-46-6-47 12Z')
  + line('M408 292q19-30 59-42 36-11 67 7')
  + fossil('M561 310l36-14 29 5q47-40 104-72-20 56-55 89 44-18 108-27-45 43-91 57 34 2 77 16-45 22-88 17l-19 8-22-17-30-1-14-22-24-8Z',teal)
  + line('M612 327q38-3 94-76m-57 98q54-7 108-44m-100 58q39 7 76 0',blue,3.2)
  + oval(471,356,45,34,'#ded6e5','stroke="#625971" stroke-width="4" stroke-dasharray="10 8"')
  + dot(467,355,11)+oval(462,351,3.3,3.3,'#fff8ea','stroke="none"')
  + line('M161 422q68 18 122-4 22-7 53-6',edge,4);

// Longrich et al. (2010), LSUMNS 20010: thick fused frontals/parietals, not a whole skull.
const tex = fossil('M210 405q9-37 48-60l44-23q40-83 114-115 63-28 131-18 72 11 113 63 20 25 26 73l41 35 25 42-16 25-37 9-22 26-42-7-20 18-39-9-30 13-40-9-32 13-38-14-35 7-29-17-41 3-27-16-31 1-22-16-21-2Z')
  + fossil('M210 405q27-26 69-29l54-8q51-11 95-21 60-15 118-13 77 2 140-9l41 35 25 42-16 25-37 9-22 26-42-7-20 18-39-9-30 13-40-9-32 13-38-14-35 7-29-17-41 3-27-16-31 1-22-16-21-2Z','#e7a952')
  + line('M286 354q32-19 68-80 35-50 97-69m14 250 3-55m35 60 7-67m38 65 10-69m35 64 13-69m31 64 15-69m27 58 15-54')
  + pit(352,411,7,3)+pit(377,419,5,3)+pit(399,396,4,3);

// Heckert (2005) and Irmis et al. (2007): a broad crown with a basal cingulum.
const krzy = fossil('M320 419q-18-15-17-36l14-12-4-16 15-10-2-18 18-10 0-19 21-12 4-18 24-8 8-20 22-4 11-20 21 1 14-15 21 5 15-14 18 5 7 18 21 5 4 22 18 8 1 21 16 9-2 22 16 14-3 18 12 17q-4 31-49 55l-53 18-20 41q-24 21-63 8l-21-16-18-33q-56-9-81-31Z')
  + fossil('M310 391q38 19 80 19 56-1 97-15 40-14 103-27l-6 23q-41 28-98 40-43 14-111 7-40-9-55-19Z','#e7a952')
  + line('M336 384q51 18 109 5 59-14 111-31M366 376q26-51 60-84m-8 88q44-58 62-120m-10 105q29-47 45-92')
  + [[340,404],[362,411],[384,415],[407,416],[430,411],[453,410],[477,404],[502,398],[527,391],[552,384]].map(([x,y])=>pit(x,y,5,3)).join('');

// Thulborn (1973), Pedrógão isolated teeth: pronounced middle cusp and crown grooves.
const alo = fossil('M282 444q-12-18-3-37l16-7 1-21 21-9 3-22 27-8 4-23 25-6 6-22 27-5 7-28 28-20q20-35 35-38 14 7 23 42l13 23 20 5 6 25 24 7 3 22 24 11 1 21 23 11-1 19 21 16q3 24-27 38-32 17-79 16l-23 35q-42 15-78-6l-13-30q-77 3-102-12Z')
  + fossil('M382 458q50 4 112-3l-23 35q-42 15-78-6Z','#e7a952')
  + line('M331 428q18-52 47-86m-8 97q30-77 69-116m-25 116q46-106 63-196m-12 196q24-77 39-142m1 142 31-102m8 101 21-59');

// Ginsburg (1964), MNHN LES9: right lower jaw fragment with three small crowns.
const fab = fossil('M193 367l31-19 55-4 45 12 63-17 55 7 67-8 60 12 60-9 44 11 43-4 31 17-14 20 11 22-28 16-52-7-67 15-66-8-69 12-78-7-73 4-60-16-22 3 4-22-25-14Z')
  + fossil('M282 354q-10-12-9-22l8-5-3-10 10-7 1-12 12-3 6-14 13 3 11-11 11 9 13 2 3 13 10 6-1 12 9 10q-2 15-18 27-39 13-76 2Z')
  + fossil('M426 345q-18-10-13-22l10-8-4-12 11-6 0-12 14-4 5-13 13 4 8-13 12 11 12-1 7 12 10 2-1 13 11 7-2 12 9 10q-4 13-18 20-49 13-84 0Z')
  + fossil('M571 350q-15-12-10-24l7-7-2-10 11-7 4-12 11-2 6-11 11 6 8-8 10 10 14 2 4 11 10 6-2 13 8 9q-8 18-27 21-33 9-63 3Z')
  + line('M305 344l-10-30m29 31 6-55m9 53 19-28m85 17-9-26m22 30 14-56m11 55 21-36m83 40-5-27m19 27 12-44m6 43 24-25M224 387q106 28 199 8 109-20 273-10');

// Sereno (2012), SAM-PK-1871: crushed left dentary preserving roots, not tall crowns.
const ger = fossil('M155 372l18-26 42-5 44 13 51-12 42 12q69-16 132-11 43-4 81-20l45-18 45 4 47-18 53 11 23 22-9 23 17 23-32 14-71-2-67 24-84 21-107 18-62-12-59 7-60-18-41-3-22-20-40-6-21-22Z')
  + fossil('M172 373q57-31 111-1 56 19 115 15 87-7 165-37l61-14 76-15 44 4 25 18-14 25-75 6-92 30-97 17-81 10-53-8-46 3-47-17-63-4Z','#e7a952')
  + fossil('M232 361q22-16 56-1l-6 31q-8 22-31 12-12-14-19-42Z','#fff0bd')
  + Array.from({length:8},(_,i)=>oval(326+i*47,364-i*i*.77,10-i*.15,10,'#fff0bd','stroke-width="2.4"')).join('')
  + line('M182 384l41 19 80 12 71 8m-7-79-7 27 14 13-12 26 13 18m126-84 16 17-7 21 11 13-6 25m86-100q24 3 45-2');

// Marsh (1878), YPM 1874: sample of the eleven centra; no invented neural arches.
const lao = fossil('M181 351q10-27 41-32l58 0 54-13 39 7q44 1 47 38l-3 41q-6 24-38 30l-53-1-51 15-45-1q-40 0-51-44Z')
  + oval(217,379,35,55,'#ebad53','stroke-width="4.5"')
  + line('M211 343q-25 21-15 49 9 26 30 20m30-53q70 3 133-16m-132 43q68 3 131-18m-136 41q79-4 139-21')
  + fossil('M441 301q20-26 55-24l47 15 35 2 33 19q31 15 27 47l-11 34q-17 19-48 13l-47-16-51 2-32-10q-23-22-17-52Z')
  + oval(472,334,36,54,'#e9ae58','stroke-width="4.5"')
  + line('M470 299q-22 11-23 33-2 28 22 36m40-47q54 11 106 24m-109 5q52 12 104 17')
  + fossil('M631 432l19-24 31-7 25 7 27-3 24 17 22 19-7 32-28 23-35-3-31 5-25-13-26-18Z')
  + line('M651 455q43 0 102 16m-84-44 15-12 19 19 32-5 21 13');

const drawings = {
  maip: ['d4-25','Maip',maip,['Spine and ribs','Shoulder, hip and foot']],
  marshosaurus: ['d4-25','Marshosaurus',marsh,['Top hip bone','Other hip pieces']],
  megaraptor: ['d4-25','Megaraptor',mega,['Snout, spine and ribs','Shoulder, arm, claw and hip']],
  metriacanthosaurus: ['d4-25','Metriacanthosaurus',metri,['Back and tail bones','Hip and leg bones']],
  murusraptor: ['d4-26','Murusraptor',murus,['Skull, spine and ribs','Hip, shin and small claw']],
  noasaurus: ['d4-26','Noasaurus',noas,['Skull and spine pieces','Finger claw and foot bone']],
  orkoraptor: ['d4-26','Orkoraptor',orko,['Skull, neck and tail','Part of a shin bone']],
  phuwiangvenator: ['d4-26','Phuwiangvenator',phu,['Spine bones','Hand, shin and foot bones']],
  piatnitzkysaurus: ['d4-26','Piatnitzkysaurus',piat,['Skull, spine and ribs','Shoulder, arm, hip and legs']],
  piveteausaurus: ['d4-26','Piveteausaurus',piv,['Part of the braincase'],'This bone held part of the brain.'],
  poekilopleuron: ['d4-26','Poekilopleuron',poek,['Tail bones and ribs','Arm, hand, leg and foot']],
  protathlitis: ['d4-26','Protathlitis',prota,['Upper jaw piece','Tail bones in the first study'],
    'The shape is a guess. The bones may not go together.'],
  aublysodon: ['d6-24','Aublysodon',aubly,['Smooth front tooth'],'This is a drawing of the lost tooth.'],
  deinodon: ['d6-24','Deinodon',dein,['Two teeth from the set'],'Teeth from the front and sides were different shapes.'],
  diplotomodon: ['d6-24','Diplotomodon',diplo,['Broad, flat tooth'],'The tooth does not curve back at the tip.'],
  prodeinodon: ['d6-24','Prodeinodon',prodeino,['One tooth from Mongolia'],'One tooth does not tell us which kind of dinosaur it was.'],
  stygimoloch: ['d6-26','Stygimoloch',stygi,['Small dome','Spikes at the back']],
  texacephale: ['d6-26','Texacephale',tex,['Thick skull dome'],'The dome alone does not show the whole face.'],
  krzyzanowskisaurus: ['d6-26','Krzyzanowskisaurus',krzy,['Tooth with a ridge at its base'],'This tooth may come from a cousin of crocodiles.'],
  alocodon: ['d6-26','Alocodon',alo,['Small tooth with a tall middle point'],'This tiny tooth is drawn much bigger.'],
  fabrosaurus: ['d6-26','Fabrosaurus',fab,['Lower jaw with three teeth'],'The piece is too small to show the whole face.'],
  geranosaurus: ['d6-26','Geranosaurus',ger,['Crushed jaw with tooth roots'],'A big root shows where a front tooth grew.'],
  laosaurus: ['d6-26','Laosaurus',lao,['Centers of three tail bones'],'These pieces do not show the tail’s full length.'],
};

const pictureFile = id => `images/topics/${id}-y.png`;

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir),'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:960,height:720}});
    for (const [id,[,name,art,keys,caption]] of Object.entries(drawings)) {
      if (!art.startsWith('<') || /NaN|undefined/.test(art)) throw new Error(`Invalid illustration: ${id}`);
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(name,art,keys,caption)}`);
      const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
        const {x,y,width,height} = node.getBBox();
        return x<55 || x+width>(nodes.length===4 && y>589 && x<490 ? 473 : 895) || y+height>660;
      }).map(node=>node.textContent));
      const artBox = await page.locator('#art').boundingBox();
      if (overflow.length || !artBox || artBox.x<55 || artBox.x+artBox.width>905
        || artBox.y<150 || artBox.y+artBox.height>550) {
        throw new Error(`Card content exceeds its area: ${id}: ${overflow.join('; ')} ${JSON.stringify(artBox)}`);
      }
      writeText(at(pictureFile(id)),await page.screenshot());
    }
    if (sheet) {
      const columns=5, gap=14, cell=300, rows=Math.ceil(Object.keys(drawings).length/columns);
      await page.setViewportSize({width:columns*cell+(columns+1)*gap,height:rows*cell*.75+(rows+1)*gap});
      await page.setContent(`<style>body{margin:${gap}px;background:white;display:grid;grid-template-columns:repeat(${columns},${cell}px);gap:${gap}px}img{display:block;width:${cell}px;height:${cell*.75}px}</style>`
        + Object.keys(drawings).map(id=>`<img alt="${id}" src="data:image/png;base64,${readFileSync(at(pictureFile(id))).toString('base64')}">`).join(''));
      await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      writeText(resolve(sheet),await page.screenshot());
    }
  } finally {
    await browser.close();
  }
}

function publish() {
  const updates = new Map();
  for (const [id,[batch,name,,keys]] of Object.entries(drawings)) {
    const src = pictureFile(id);
    if (!readFileSync(at(src)).length) throw new Error(`Empty illustration: ${id}`);
    const records = updates.get(batch) ?? [];
    records.push([id,{src,title:`${name} — ${keys.join('; ')}`,artist:'Wonder Patch',license:'CC BY 4.0',
      licenseUrl:'https://creativecommons.org/licenses/by/4.0/',source:'Made for Wonder Patch',kind:'drawing'}]);
    updates.set(batch,records);
  }
  for (const [batch,records] of updates) {
    const file = at('pipeline','pictures',`dinosaurs-${batch}.json`);
    const raw = readFileSync(file,'utf8');
    const current = JSON.parse(raw.replace(/^\uFEFF/,''));
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    let next = raw;
    for (const [id,record] of records) {
      if (JSON.stringify(current[id])===JSON.stringify(record)) continue;
      if (!current[id]?.none && current[id]?.src!==record.src) throw new Error(`Unexpected picture record: ${id}`);
      const old = new RegExp(`^( +)"${id}": \\{\\r?\\n[\\s\\S]*?^\\1\\}`,'m');
      if (!old.test(next)) throw new Error(`Could not locate formatted picture entry: ${id}`);
      next = next.replace(old,(_,indent)=>JSON.stringify({[id]:record},null,indent).slice(2,-2).split('\n').join(eol));
      current[id] = record;
    }
    if (JSON.stringify(JSON.parse(next.replace(/^\uFEFF/,'')))!==JSON.stringify(current)) {
      throw new Error(`Picture entry replacement changed unexpected data: ${batch}`);
    }
    if (next!==raw) writeText(file,next);
  }
}

const [mode,sheet] = process.argv.slice(2);
if (!mode) throw new Error('Usage: node scripts\\topic-art-y.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode==='--publish') publish();
else await render(mode,sheet);

