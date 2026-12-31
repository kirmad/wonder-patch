import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const ochre = '#946040', blue = '#387b86';
const inferred = 'Bright colors show fossils. Dashes show a possible shape.';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x,y,rx,ry,fill,attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const text = (x,y,value,size,weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${value}</text>`;
const line = (d,c = ochre,w = 4) => path(d,'none',`stroke="${c}" stroke-width="${w}"`);
const dash = (d,c) => path(d,c,`stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d,c = gold) => path(d,c,'stroke-width="4.5"');
const bone = (d,c = gold,w = 8) => line(d,ink,w+4)+line(d,c,w);
const dot = (x,y,r = 5) => oval(x,y,r,r,ink,'stroke="none"');
const pit = (x,y,rx,ry,c = ochre) => oval(x,y,rx,ry,c,'stroke-width="1.8"');
const place = (x,y,s,a,art) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;

function card(name, art, keys, caption = inferred) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720">
    <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
    <rect width="960" height="720" fill="url(#paper)"/>
    ${text(63,88,name,58,800)}${text(66,136,caption,28,540)}
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      ${oval(478,552,331,12,'#e8e0ef','stroke="none"')}
      <g id="art">${art}</g>
      <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
      ${keys.map((key,i) => {
        const x = [100,492][i];
        return oval(x,624,11,11,[gold,teal][i],'stroke-width="3.5"')
          + text(x+23,633,key,keys.length === 1 ? 29 : 26,720);
      }).join('')}
    </g></svg>`;
}

function leg([[x,y],[k,l],[a,b],[u,v]], w, fill, foot = 30) {
  return dash(`M${x-w} ${y-9}Q${k-w} ${l-18} ${k-10} ${l+5}L${a-8} ${b+5}L${u-9} ${v-5}
    Q${u-foot} ${v-4} ${u-foot-5} ${v+6}Q${u-foot-8} ${v+13} ${u-20} ${v+12}L${u-5} ${v+8}
    Q${u-10} ${v+16} ${u+4} ${v+13}L${u+13} ${v+6}L${a+9} ${b}L${k+12} ${l}
    Q${x+w+13} ${y+19} ${x+w} ${y-3}Q${x+2} ${y-22} ${x-w} ${y-9}Z`,fill);
}
function pose({ body, eye, mouth, hips, near, far, width = 28, feet, arm = '', front, c }, art) {
  const rear = [hips,...near];
  const other = [[hips[0]+5,hips[1]-5],...far];
  const fore = front && [front,[front[0]-8,front[1]+44],[front[0]-18,493],[front[0]-25,525]];
  const away = fore?.map(([x,y],i) => [x+(i ? 57 : 7),y-(i ? 11 : 5)]);
  return (away ? leg(away,14,'#e2dbe7',20) : '')
    + leg(other,width-5,'#e2dbe7',feet)
    + dash(body,c)
    + (fore ? leg(fore,18,c,20) : arm ? dash(arm,c) : '')
    + leg(rear,width,c,feet) + art + line(mouth,edge,3.6) + dot(...eye);
}

function shaft([x,y],[a,b],w,c = teal) {
  const n = Math.hypot(a-x,b-y);
  return place(x,y,1,Math.atan2(x-a,b-y)*180/Math.PI,
    fossil(`M${-w} 4q${w} -11 ${2*w} -3Q${w*.64} ${n*.32} ${w*.49} ${n*.55}
      Q${w*.48} ${n*.75} ${w*.78} ${n*.94}Q${w} ${n+7} ${-w*.8} ${n+1}
      Q${-w*.4} ${n*.73} ${-w*.5} ${n*.46}Q${-w*.72} ${n*.22} ${-w} 4Z`,c));
}
const tracks = (pts,c,width) => pts.slice(1).map((pt,i) => shaft(pts[i],pt,width[i],c)).join('');
const vertebrae = (pts,c = gold) => pts.map(([x,y,s = 1,a = 0]) => place(x,y,s,a,
  fossil('M-17 3l6-8 7-1 4-11 7 1 2 11 9 5-1 10q-15 7-33 0Z',c)
  + line('M-11 5q12 5 23 0',c === teal ? blue : ochre,2))).join('');
const chain = (n,x,y,dx,dy,s,c) => vertebrae(Array.from({length:n},(_,i) =>
  [x+i*dx,y+i*dy,s,Math.atan2(dy,dx)*180/Math.PI]),c);
const hip = (x,y,s,c = teal) => place(x,y,s,0,
  fossil('M-51-8l10-13q25 3 45-6l32 3 21 12-9 10-23 2-11 14-14-3-8-12-21 7-18 2Z',c)
  + line('M-34-10q30-4 51-11l22 3',c === teal ? blue : ochre,3));
const scapula = (x,y,s,a,c = teal) => place(x,y,s,a,
  fossil('M-9 9L-23 0l1-13 17-3 32-34q9-9 21-8l2 10-38 40 0 13Z',c)
  + line('M-11-5L40-47',c === teal ? blue : ochre,2.7));
const toes = (x,y,c = teal,n = 3) => Array.from({length:n},(_,i) =>
  bone(`M${x+i*4} ${y+i*3-4}q-12 0 ${-23-i*4} ${5+i*2}`,c,4.5)).join('');
const ribs = (x,y,n,c = gold) => Array.from({length:n},(_,i) =>
  bone(`M${x+i*20} ${y-i*1.5}q-14 15 ${-3+i} ${38-i*2}`,c,5)).join('');
const stub = 'M349 348q16-12 29-1q10 11-5 21l-18 6-5-5 8-7-11 5-7-5 13-8Z';
const birdArm = 'M359 334q14-9 23 2q6 11-5 21l-16 11-12-1 2-5 9-8-13 7-5-5 17-13Z';
const midArm = 'M344 338q20-10 32 5q9 15-12 32l-12 13-13 3-5-5 13-10-13 6-7-5 9-12 13-12Z';
const plantArm = 'M344 327q17-9 32 6l-9 24 12 12-5 7-9-3-3 5-19-14 7-20Z';

// Averianov et al. (2024), KOKM 5542. Foot length is in the raised part above the toes.
const kiya = pose({
  c:'#d9e7d9',eye:[239,218],mouth:'M172 236q23 6 48-2',hips:[516,338],width:21,feet:32,
  near:[[464,404],[519,470],[491,526]],far:[[528,398],[587,457],[580,517]],arm:birdArm,
  body:'M163 233q8-18 30-20l31-6q21-16 43-2q15 10 19 39q7 41 40 58q31 15 82-9q53-24 114-11q44 9 77 31q142 29 279-21q-58 50-142 62q-80 10-134-5q-61 42-148 40q-84 2-130-34q-54-33-78-103q-40 12-73 2q-20-4-10-21Z',
}, vertebrae([[330,319,.9,30]])+bone('M331 323l35 13',gold,5)
  + scapula(368,342,.67,14,gold)+shaft([369,344],[361,359],6,gold)
  + chain(4,749,341,22,-5,.48,gold)
  + tracks([[518,343],[528,398],[587,457],[580,517]],teal,[8,7,6])
  + tracks([[516,339],[464,404],[519,470],[491,526]],teal,[11,10,7])
  + bone('M475 410L522 466M520 473l-21 48',teal,3.5)+toes(491,526)+toes(580,517,teal,2));

// Pol et al. (2024), MPEF-PV 10826: cranial pieces, axial column, pelvis, hind limbs.
const kole = pose({
  c:'#e8d9bf',eye:[222,257],mouth:'M115 282q39 7 74-2l42-4',hips:[552,356],width:37,
  near:[[490,421],[550,470],[505,527]],far:[[552,421],[608,461],[586,514]],arm:stub,
  body:'M111 273q-2-31 24-44l44-6q33-15 70 0q31 12 37 49q13 21 50 29q43-23 88-31q80-20 152 6q40 16 73 35q132 37 247-16q-42 62-131 78q-68 11-117-14q-59 57-161 56q-98 4-151-42q-38-29-61-75q-30 12-66 4q-44 13-87-6q-11-8-11-23Z',
}, fossil('M124 271l9-22 37-13 26 11-15 10 9 16-25 7-39-4Z')
  + fossil('M203 236q25-15 57 2l10 12-17 5-18-9-30 2Z')
  + fossil('M150 238q16-12 32-13l15 4-9 7-21 4-18 4Z')
  + vertebrae([[389,304,.8,-17],[411,298,.84,-15],[434,292,.85,-10],[458,286,.87,-5],[482,284,.9],[508,286,.9,5],[533,290,.85,9],[558,295,.84,12],[583,302,.8,16],[607,311,.76,20],[635,321,.69,21],[657,330,.64,20],[678,336,.62,10]])
  + hip(546,321,1.08)+bone('M541 334q-8 29-29 52m53-52-23 36',teal,8)
  + tracks([[556,355],[552,421],[608,461],[586,514]],teal,[12,9,7])
  + tracks([[551,355],[490,421],[550,470],[505,527]],teal,[16,12,9])+toes(505,527)+toes(586,514,teal,2));

// Iori et al. (2021), MPMA 27-0001/02. Fans are extensions of the first tail bones.
const kur = pose({
  c:'#dbe5d4',eye:[190,274],mouth:'M104 300q39 8 70-3l38-4',hips:[536,373],width:34,arm:'M341 362q16-12 25 0q9 11-7 20l-20 7-9-6 11-8-12 3-4-5Z',
  near:[[479,435],[535,477],[499,527]],far:[[535,435],[591,473],[572,517]],
  body:'M103 290q0-28 23-40l39-3q33-18 62-4q30 14 36 47q25 35 66 36q42-24 86-35q67-12 139 9q50 16 91 42q143 25 244-24q-43 47-128 62q-72 13-133-4q-56 54-144 63q-96 6-151-37q-51-40-77-95q-27 18-72 13q-60 12-80-6q-8-7-1-24Z',
}, hip(528,345,.87,teal)+bone('M545 354q-4 31-27 68m34-65-31 62',teal,8)
  + [[589,349,1,-10],[620,360,.9,-8],[657,370,.8,-3]].map(([x,y,s,a]) => place(x,y,s,a,
    fossil('M-16 5l5-9 12 1 13-17q9-7 19-5l3 10-9 8-12-2-4 10 8 7-4 9-25-1Z')
    +line('M3 4l24-22',ochre,3))).join(''));

// Mohabey et al. (2024): original series, with the uncertain dentary left uncolored.
const lae = pose({
  c:'#e5dfed',eye:[210,239],mouth:'M141 257q19 6 50-5',hips:[495,345],width:21,feet:29,
  near:[[446,420],[504,477],[473,527]],far:[[499,403],[564,460],[555,514]],arm:'M343 338q14-11 24 0q12 12 4 24l-22 19-12-1 3-6 15-14-17 11-5-5 17-15Z',
  body:'M135 251q15-18 48-20q30-19 55-4q18 11 29 43q15 37 53 44q35 1 69-14q44-23 98-17q53 6 111 42q141 33 286-6q-51 42-137 50q-83 7-153-11q-56 27-125 37q-67 6-115-23q-62-23-107-100q-26 13-54 6l-48-6q-18-5-10-21Z',
}, vertebrae([[263,275,.9,46],[284,298,.87,37],[309,316,.78,26],[374,322,.83,-12]]));

// Coria et al. (2020), MLL-PV-005 and MLL-PV-007: skull, vertebrae, ribs, ilium.
const lajas = pose({
  c:'#d8e4e7',eye:[251,247],mouth:'M105 276q66 9 129-6',hips:[540,356],width:26,arm:midArm,
  near:[[479,420],[543,474],[497,526]],far:[[538,414],[598,462],[578,515]],
  body:'M104 260q13-22 63-25l62-16q37-8 59 19q15 23 24 40q21 23 58 26q49-31 106-32q76-6 145 36q46 24 107 27q84 4 165-37q-38 49-116 61q-80 14-148-8q-59 44-153 47q-83 4-129-35q-42-30-66-76q-54 13-83 7q-41 10-86-6q-16-6-8-28Z',
}, fossil('M111 268q12-16 26-19l1-9 18-3 9 11-8 17-15 8-30 4Z')
  + fossil('M163 266l13-20 34-13 18 8-10 13 12 12-21 9-47 1Z')
  + fossil('M120 281q35 2 81-6l23 3-20 10-39 4-41-2Z')
  + vertebrae([[302,272,.78,42],[321,289,.76,35],[341,303,.78,23],[362,313,.81,13],[389,309,.81,-14],[414,300,.82,-16],[438,295,.84,-11],[463,289,.82,-8],[492,287,.79],[516,290,.8,4],[566,303,.76,13],[641,338,.68,17],[671,345,.63,14]],teal)
  + bone('M331 295l-7 5 7 0 21 19m-2-13-6 5 8 0 29 16',teal,5)+ribs(401,318,3,teal)
  + hip(540,328,.88,teal));

// Li et al. (2009), QW 200701: no bones from the juvenile paratype are overlaid.
const lesh = pose({
  c:'#e7dcca',eye:[244,244],mouth:'M100 267q60 10 122-2',hips:[565,347],width:35,
  near:[[499,423],[561,470],[518,527]],far:[[567,425],[625,464],[603,516]],
  arm:'M347 340q20-12 31 1q16 15-6 37l-30 24-15 1 4-7 12-11-17 8-7-4 13-13 26-19Z',
  body:'M99 255q10-29 48-32l73-12q43-11 68 22q14 19 24 43q20 14 56 14q73-35 152-31q69 6 120 39q111 47 252 4q-43 49-132 65q-70 10-118-13q-74 43-160 44q-93 2-147-38q-38-31-65-75q-41 9-79 1q-49 12-86-9q-10-6-6-22Z',
}, fossil('M207 222q37-12 60 7l15 15-4 18-16 4-8-16-15-5-32-5Z')
  + fossil('M131 258l14-17 33-6 15 8 9 13-28 12-44-2Z')
  + fossil('M195 278l31-6 29 1 14 5-12 7-31-1-23 5Z')
  + line('M265 232l9 14-3 11',ochre,3)
  + vertebrae([[305,265,.8,43],[323,279,.76,32],[341,288,.75,19],[358,294,.77,9],[376,298,.76,0],[397,295,.84,-14],[421,288,.84,-12],[445,282,.82,-8],[468,278,.83,-3],[492,277,.86],[517,279,.89,4],[541,283,.85,9],[564,288,.82,10],[587,296,.76,15],[609,305,.76,19],[637,317,.74,22],[659,325,.7,19]])
  + hip(559,316,.95)+tracks([[564,347],[499,423],[561,470],[518,526]],teal,[16,12,10])
  + toes(518,526)
  + bone('M343 381l-13 13m18-8-11 13',teal,4.5));

// Escaso et al. (2014), SHN(JJS)-170. Only the top of the left femur is preserved.
const eous = pose({
  c:'#d8e6da',eye:[194,248],mouth:'M125 266q29 5 51-3',hips:[488,345],width:22,feet:25,arm:plantArm,
  near:[[442,419],[502,479],[473,527]],far:[[492,410],[562,467],[551,516]],
  body:'M122 255q12-16 50-18q15-13 37-7q21 5 35 30q27 37 71 44q35 6 69-9q49-27 98-15q46 9 92 38q153 33 307-12q-61 43-148 56q-85 14-165-4q-69 30-127 31q-53 1-103-26q-51-30-103-91q-26 13-52 5q-43 3-57-5q-12-5-4-17Z',
}, hip(491,320,.8,gold)+chain(9,547,327,15,3,.49,gold)
  + shaft([490,346],[492,409],10)+shaft([488,346],[473,367],9)
  + tracks([[442,419],[502,479],[473,527]],teal,[10,7])
  + bone('M448 423l55 50',teal,3.2)+toes(473,527)+oval(468,518,5.2,3.5,teal,'stroke-width="3"'));

// Forster et al. (2022), AM 6150 and the juvenile bonebed.
const iyu = pose({
  c:'#e8dec9',eye:[231,254,7],mouth:'M163 286q24 5 50-3',hips:[520,376],width:24,feet:22,
  near:[[479,446],[534,486],[505,527]],far:[[524,441],[585,481],[571,516]],arm:'M355 391q14-9 27 3l-4 26 16 11-5 8-15-5-17-13 7-14Z',
  body:'M153 275q5-24 34-31q24-27 54-20q30 6 49 37q15 26 38 40q34 24 73 13q58-23 112-12q49 10 84 42q126 38 257-6q-42 46-123 60q-77 15-135-10q-58 43-127 43q-85 0-136-45q-54-44-84-83q-37 17-76 5q-26-6-20-33Z',
}, fossil('M180 269l18-12 19 1 10 10-15 11-20 2-15-7Z')
  + fossil('M239 238l21 3 15 14-7 9-12-7-18-1Z')
  + vertebrae([[295,284,.58,38],[325,310,.63,24],[408,332,.67,-8],[439,326,.65,-5],[475,326,.66],[510,330,.68,10]])
  + ribs(415,343,3,gold)+scapula(365,379,.65,14,gold)
  + hip(519,351,.72)+tracks([[520,376],[479,446],[534,486]],teal,[12,9])
  + tracks([[521,376],[524,441],[585,481]],teal,[9,7]));

// Coria et al. (2012), MPHN-Pv-01. No cranial bones are known.
const lapa = pose({
  c:'#e0ded0',eye:[228,281],mouth:'M93 310q51 9 101 0',hips:[585,390],width:38,feet:25,front:[378,398],
  near:[[537,454],[560,490],[545,526]],far:[[583,449],[621,483],[612,514]],
  body:'M91 296q8-20 51-20q35 1 62-16q28-15 54-3q22 12 41 41q33 39 70 43q37 4 76-18q65-39 137-29q55 6 107 42q105 52 209 16q-41 52-120 67q-64 11-123-15q-52 54-142 64q-96 16-157-23q-42-25-68-71q-24-38-58-52q-30 10-63 5q-51 8-72-8q-8-7-4-23Z',
}, vertebrae([[270,302,.7,41],[288,319,.71,38],[307,335,.72,31],[328,346,.76,20],[350,352,.76,9],[405,350,.79,-12],[431,341,.79,-18],[455,329,.8,-17],[483,320,.82,-9],[531,316,.76],[562,318,.73,9],[621,334,.73,18],[647,347,.7,22],[723,382,.61,16]])
  + scapula(373,398,1.08,10)+pit(302,330,4,2)
  + shaft([584,391],[557,430],15,teal)+bone('M357 521l-12 4',teal,7)
  + fossil('M533 522l-15 0-11 5q-1 7 10 6l16-2Z',teal)+line('M514 528l14-3',blue,2));

// Fuentes Vidarte et al. (2016), MNS holotype: wide wrist, hand and robust thumb spike.
const magna = pose({
  c:'#e8decb',eye:[218,264],mouth:'M104 287q40 9 86 2',hips:[593,390],width:46,feet:29,front:[383,396],
  near:[[542,459],[565,492],[554,526]],far:[[598,451],[635,482],[626,515]],
  body:'M98 278q8-24 52-28q35-20 72-13q31 3 54 31q31 47 69 54q43 6 88-22q79-42 159-20q58 13 100 48q95 53 208 16q-38 58-117 76q-65 12-124-15q-36 54-121 75q-92 22-166-11q-56-22-90-80q-26-48-69-76q-59 10-98-5q-22-7-17-30Z',
}, fossil('M111 274l21-10 28-6 9 8-11 10-41 5Z')
  + fossil('M163 271l25-6 19-15 16 0 13 12-15 12-27 10-29-4Z')
  + fossil('M142 294q31 0 60-7l14 3-8 10-29 4-34-4Z')
  + vertebrae([[304,310,.8,33],[440,332,.78,-15],[461,322,.87,-14],[486,316,.87,-8],[514,313,.81,1],[560,316,.8,12],[586,322,.82,15],[611,330,.78,21],[657,346,.76,23],[678,356,.72,21],[698,364,.68,19],[718,372,.62,17],[737,378,.6,12],[756,383,.57,7]])
  + ribs(446,346,5,gold)+scapula(381,397,1.14,11)
  + tracks([[384,397],[375,440],[365,490]],teal,[14,11])
  + fossil('M353 488q14-8 27 0l3 15-8 9-24-3-6-11Z',teal)
  + bone('M354 502l-13 17m24-15-10 23m19-21-7 22m13-23-1 16',teal,7)
  + fossil('M353 507l-15 10-11-1 11-20 7-4Z',teal)
  + hip(583,354,.8)+shaft([590,391],[564,427],17)+shaft([547,463],[561,482],9)
  + bone('M563 503l-9 17m2-19-8 16',teal,4.5));

// Cruz et al. (2019), MAU-Pv-CO-596: only the front half of the skeleton is represented.
const mahu = pose({
  c:'#d9e5e6',eye:[207,236],mouth:'M137 258q24 5 47-2',hips:[499,347],width:25,feet:24,
  near:[[449,416],[512,474],[484,527]],far:[[506,415],[573,465],[558,516]],
  arm:'M343 338q20-12 37 1q16 15 6 39l-20 22-18 5-4-6 12-11-15 7-5-6 15-12q16-12 0-27Z',
  body:'M132 246q11-18 47-17q19-17 43-10q24 8 38 38q21 35 60 46q38 8 72-6q53-26 98-19q55 7 104 37q144 38 293-11q-64 54-151 61q-78 9-143-15q-51 42-123 43q-86 7-135-25q-58-34-101-97q-42 11-65 3q-40 3-42-11q-4-8 5-17Z',
}, vertebrae([[264,278,.66,39],[282,294,.69,33],[302,307,.72,22],[322,315,.74,12],[344,319,.75,2],[367,318,.76,-6],[392,312,.78,-14],[416,305,.79,-12],[440,299,.79,-9],[463,296,.76,-2]])
  + scapula(357,348,.9,17)
  + fossil('M350 344q13-9 21 1q14 14 13 25q-2 12-15 14l-8-5q10-13 5-21q-4-5-15-4Z',teal)
  + shaft([368,378],[349,398],6)+bone('M351 397l-9 5',teal,4));

// Austrian material only; the proposed reassignment concerns the Hungarian species.
const moch = pose({
  c:'#e6deed',eye:[245,254],mouth:'M158 272q30 7 67-2',hips:[507,361],width:33,feet:25,arm:'M349 348q19-10 34 4l-6 30 23 16-6 9-13-4-22-17 3-18Z',
  near:[[461,438],[512,485],[476,527]],far:[[509,423],[574,472],[550,516]],
  body:'M150 260q13-21 47-23q27-20 54-11q30 10 40 39q21 34 54 41q35 6 72-9q66-24 124-8q35 12 75 39q132 42 271 6q-46 46-126 63q-79 13-151-13q-66 44-142 37q-66-4-102-25q-61-31-112-110q-31 13-60 5q-42 3-52-10q-7-7 8-21Z',
}, fossil('M173 272q31 0 58-10l13 2 2 7-15 8-31 4-23-3Z')
  + scapula(358,361,.77,18,teal)+shaft([369,373],[366,386],5)+bone('M388 396l7 5',teal,4)
  + tracks([[507,361],[461,438],[512,485]],teal,[14,11]));

// Tsogtbaatar et al. (2014), MPC-D 100/745 and referred distal lower leg and foot.
const plesio = pose({
  c:'#d9e6d3',eye:[232,266],mouth:'M95 296q39 6 76-4l45-4',hips:[593,377],width:40,feet:28,front:[377,386],
  near:[[548,448],[574,488],[555,527]],far:[[595,443],[636,480],[622,514]],
  body:'M90 279q12-23 48-22q29 5 51-13q31-16 67-7q29 10 43 42q28 41 62 49q39 9 82-15q54-40 134-30q56 5 107 40q101 47 215 10q-37 53-116 73q-66 13-123-16q-58 65-145 73q-98 12-155-24q-44-21-79-78q-30-49-67-50q-26 10-63 3q-38 4-57-10q-11-10-4-25Z',
}, fossil('M98 280q14-17 41-16l43 3 17-12 10 9-9 17-32 9-45 0-25-3Z')
  + fossil('M177 283l31-14 9 6 15 0 13 9-10 14-44-4-19-5Z')
  + fossil('M104 298q27-2 52 2l49-6 31 1 6 8-19 8-61 0-44-4Z')
  + fossil('M209 252l16-10 9 2 9-3 12 5 16 12-8 8-15-7-19-2-17 4Z')
  + vertebrae([[280,269,.66,43],[294,287,.68,39],[310,304,.71,32]],gold)
  + bone('M358 499l-7 20m13-18-6 21m12-18-4 17m11-16-3 12',teal,4)
  + shaft([568,481],[574,488],7)+shaft([574,489],[555,526],8)+toes(555,526));

// Lopatin & Averianov (2020), PIN 5751/1. There is no secure skull or trunk from this specimen.
const riab = pose({
  c:'#dce2e9',eye:[221,251],mouth:'M110 276q33 7 86-1',hips:[567,359],width:34,feet:23,front:[370,368],
  near:[[516,428],[575,478],[549,526]],far:[[581,419],[631,466],[611,515]],
  body:'M105 269q15-23 50-24q26 1 48-14q29-13 55 1q19 12 37 42q32 40 69 42q36 3 72-17q55-35 129-25q48 6 110 41q108 47 219 2q-62 61-139 70q-59 10-111-14q-59 52-135 68q-89 15-153-21q-41-27-68-78q-23-43-62-46q-35 7-65 1q-22 6-48-7q-15-9-8-21Z',
}, shaft([567,359],[516,429],16,gold)
  + line('M511 420q11-3 19 7l-8 5',ochre,3)
  + tracks([[516,432],[575,477],[549,527]],teal,[12,9])
  + bone('M527 434l50 39m-8 8-25 41',teal,4)+oval(575,478,10,6,teal,'stroke-width="3"')
  + bone('M551 525l-15 4',teal,5));

// Ibiricu et al. (2019), UNPSJB-PV 1054. The knee and feet are uncolored.
const sekt = pose({
  c:'#e7e5d1',eye:[217,238],mouth:'M120 263q31 6 66-2',hips:[523,358],width:29,feet:22,
  near:[[467,427],[526,481],[497,526]],far:[[535,417],[594,468],[580,517]],arm:'M345 345q19-13 34 1q12 14 0 30l-17 21-16 3-6-7 13-11-13 6-6-5 16-16Z',
  body:'M116 252q13-22 54-23q25-15 50-11q29 4 46 32q35 44 70 54q39 10 79-11q56-27 111-14q53 8 105 36q140 34 259-10q-54 54-145 66q-74 10-125-14q-60 58-148 55q-83 1-132-35q-47-34-99-103q-47 16-94 6q-36-4-31-28Z',
}, vertebrae([[402,323,.78,-15],[424,315,.84,-14],[447,308,.86,-10],[473,303,.85,-4],[515,306,.86,7],[539,312,.85,12],[563,318,.84,15],[623,343,.68,13]],gold)
  + ribs(416,339,3,gold)+hip(522,335,.76)+shaft([521,359],[500,383],12,teal)
  + fossil('M350 346q13-11 26 1l4 11-9 2-4 14-12 9-7-4 6-12-2-12Z',teal));

// Sereno & Brusatte (2008), MNN GAD1. Later work excludes the rest of the original material.
const krypt = fossil('M213 412l9-39q5-24 35-39l35-22 14-46q17-27 54-30l34 6 14 21 22 4 30 23-5 15 34 15 38-3 44 17 47 9 29-6 15 18-14 13 18 12-17 15 11 11-20 11q-50-6-104 4q-69 16-127 14q-114-8-175-1Z')
  + fossil('M218 407q68-9 137 0q75 12 134-1q73-17 144-17l-4 11 21 6-14 15q-78 1-150 15q-75 13-134 3q-61-7-115 0Z','#edaf55')
  + line('M245 379q49-31 73-53l19-54q25-15 52-3m14 36q28 7 39 28q61 27 122 20m-300 44q47-13 93-5q103 14 217-16',ochre,3.5)
  + Array.from({length:23},(_,i) => {
    const x = 259+(i%12)*29+(i>=12?12:0), y = 381-(i%12)*1.4-(i>=12?21:0)+Math.sin(i*2)*7;
    return pit(x,y,2.4+(i%3),2)+line(`M${x+6} ${y-3}q${i%2 ? 6 : 3} -3 9 -7`,ochre,2.5);
  }).join('')
  + Array.from({length:11},(_,i) => pit(254+i*34,425+Math.sin(i*.42)*8,5.2,2.7)).join('');

// Matley (1923) and Chakravarti (1935) reported scutes and plates from a mixed fossil deposit.
const lameta = dash('M221 384q11-21 45-33l68-23q35-20 77-26l76-5q31 4 47 21q21 13 55 19l64 16q31 15 35 36q4 24-26 46q-32 18-86 24q-89 17-185 4q-77-7-126-29q-45-17-44-50Z',gold)
  + line('M244 385q35-23 92-26q70-13 112-37q44 32 106 35q71 4 109 29M246 414q96 33 205 30q127 1 214-37',ochre,4)
  + Array.from({length:16},(_,i) => pit(283+i*22,404+Math.sin(i*.8)*9,2.4+(i%3),2.5)).join('');

// Xu et al. (2016), IVPP V 20251, with two wear surfaces at the back tooth positions.
const datong = fossil('M151 391q44-17 88-31q36-13 86-12l195 3q29-5 54-28q28-29 48-75l33-17 25 11 4 23q-20 52-41 82l8 25 20 16-12 32-31 17-58-4q-97 39-211 33q-97-2-169-25l-32-19Z')
  + fossil('M203 383q74-37 143-31l176 1q46-11 83-39l5 19q-21 38-73 51q-51 9-124 5l-110-3q-55-1-100 6Z','#edaf55')
  + Array.from({length:18},(_,i) => {
    const x=251+i*18, y=374-(i>14?(i-14)*3:Math.sin(i*.26)*9);
    return oval(x,y,7,8,'#fff0bd','stroke-width="2"')
      + (i > 5 ? oval(x+1,y+10,6,4,'#fff0bd','stroke-width="2"') : '')
      + (i%4===2 ? line(`M${x+1} ${y-6}l-2 11m5-10-2 8`,ochre,1.7) : '');
  }).join('')
  + line('M168 405q75 12 156 22q116 20 215-9q55-13 89-53m-5-51q21-24 33-55');

// Sues & Averianov (2009), skull roof of USNM 538191 and referred mouth bones.
const lev = dash('M140 367q12-28 62-38q51-6 90-25q43-28 98-43q62-19 133-36q16-9 25-13q17-1 28 9l2 27q31 15 61 58q33 26 70 34q63 17 90 68l22 46q-59-25-117-18q-51 5-97 25q-87 35-162-2q-62-23-127-28q-87-4-146-11q-37-5-40-24q-4-13 8-29Z','#dce7d4')
  + fossil('M333 341l25-19 36-10 39-37 30 4 18 13 36 13-4 22-19 20-41-2q-51 23-109 14Z')
  + fossil('M206 398q58-13 112-12l110 1 28 1 27 11-16 19q-66 17-152 5l-77-6-41-11Z')
  + fossil('M419 270q29-13 66-22l31-6 32-23 20 6 2 25 28 21-8 21-28 3-5 26-23 8-38-13-15-22-31-5Z',teal)
  + line('M432 273q53-13 90-19l30-22m-19 45q37-8 55 7m-78 15 8 15',blue,4)
  + line('M144 392q27 7 59 4',edge,3.6)+dot(436,306,7);

// Wang et al. (2022), FS-20-007 and FS-20-008.
const napai = fossil('M184 309q-17-9-10-25q41-10 96-28q49-17 104-13q76 10 141 2q62-5 121 20l30 21-18 16-33 1q-30-5-54 11l-25 26-36-1q-26-24-56-20q-34 5-62 37l-43 19-8-12 7-47q2-14-10-15q-11-1-15 14l-12 63-18 1-10-17q-3-39 14-75q-48 32-103 22Z')
  + line('M197 293q52 1 93-22q44-16 88-12q111 13 215 11m-183 31q19-17 58-9l49 25')
  + fossil('M504 391l11-23 25-9 17 7 21-9 26 11 4 16-40 10-23 17q34 24 66 40q61 25 112 37l-2 16-18 0-8 11q-64-8-127-35l-55-30-37-24-13-15Z',teal)
  + line('M524 409q70 51 176 83m-170-99 39-13',blue);

// McDonald (2011), USNM 4753: show a low iliac blade and a sample of its tail bones.
const osma = fossil('M157 349q29-16 68-32l78-24q44-13 96-12q82 2 136-4q63-4 124 14l74 23 18 18-18 19q-45 12-86 14l-55 8-34 20-37-3-19-27q-46-9-92 2l-43 24-25-10-7-25q-46 11-79 8l-65 12Z')
  + line('M176 350q72-20 158-37q85-8 188 0q96-13 204 17m-321 28q59-29 115-13m82 10 70-14')
  + vertebrae([[330,449,1.47,-8],[418,459,1.65,5],[513,466,1.48,9],[602,459,1.32,-7]],teal);

// Godefroit et al. (2005), IMM 2002-BYGB-1 in outer view, with visible lateral openings.
const pen = fossil('M140 400q42-14 83-16l129-1 136-4q57 0 85-15q29-16 57-55l15-8 29 13 0 21q-12 35-27 62l14 10 42 12 24 18-24 13-71 2-81-4-347 1q-49-3-71-16Z')
  + line('M151 412q72-9 138-9l257-3q65-13 88-47l20-32m-487 106q83 13 165 3l200 1q45-5 80-28')
  + Array.from({length:20},(_,i) => pit(201+i*19,418-2*Math.sin(i/3)+5*Math.sin(i*2.7),3+(i%3)*.7,2.7)).join('');

// Wang et al. (2015), right ilium and ischium. The posterior blade is short.
const zuo = fossil('M220 322l17-23 31-8 8-14 37 7q44-3 94-6q46-7 89 0q36 2 69 17l49 14 16 17-17 17-50 6-25 5-21 12-21-2-19-22q-47-2-85 14l-30 19-29-4-12-25q-35-3-71 12l-31-8 3-14Z')
  + line('M257 312q76-15 150-13l96-4q57 5 101 27m-246 30q53-24 102-25')
  + fossil('M416 412l26-33 34-1 15 14 27-4 12 15-12 17-21 13q23 29 56 42l89 37 3 11-13 9-22-9-9 4-80-31q-47-14-81-49l-37-21Z',teal)
  + line('M449 427q41 49 154 83m-150-91q6-18 29-24',blue);

const drawings = {
  kiyacursor: ['d4-24','Kiyacursor',kiya,['Neck, shoulder and tail','Long leg and foot bones']],
  koleken: ['d4-24','Koleken',kole,['Skull and spine bones','Hip, leg and foot bones']],
  kryptops: ['d4-24','Kryptops',krypt,['Part of the left upper jaw'],'Tiny pits and grooves mark this bone.'],
  kurupi: ['d4-24','Kurupi',kur,['Three tail bones','Pieces of the hip']],
  laevisuchus: ['d4-24','Laevisuchus',lae,['Neck and back bones']],
  lajasvenator: ['d4-24','Lajasvenator',lajas,['Snout and jaw pieces','Spine, ribs and hip bone']],
  lametasaurus: ['d4-24','Lametasaurus',lameta,['One possible armor plate'],'The plate is lost. This is a possible shape.'],
  leshansaurus: ['d4-24','Leshansaurus',lesh,['Skull, jaw and spine bones','Hip, leg and hand bones']],
  datonglong: ['d5-22','Datonglong',datong,['Right lower jaw with teeth'],'Two teeth worked together in each back slot.'],
  eousdryosaurus: ['d5-22','Eousdryosaurus',eous,['Hip and tail bones','Leg and foot bones']],
  iyuku: ['d5-22','Iyuku',iyu,['Skull, spine and shoulder','Hip and back leg bones']],
  lapampasaurus: ['d5-22','Lapampasaurus',lapa,['Neck, back and tail bones','Shoulder, leg and toe']],
  levnesovia: ['d5-22','Levnesovia',lev,['Upper and lower jaw bones','Skull roof and ridge']],
  magnamanus: ['d5-23','Magnamanus',magna,['Jaw, spine and rib bones','Shoulder, limbs and hip']],
  mahuidacursor: ['d5-23','Mahuidacursor',mahu,['Neck and back bones','Shoulder and arm bones']],
  mochlodon: ['d5-23','Mochlodon',moch,['Part of the lower jaw','Shoulder, arm and leg']],
  napaisaurus: ['d5-23','Napaisaurus',napai,['Top hip bone','Lower hip bone'],'The top bone has a deep U-shaped notch.'],
  osmakasaurus: ['d5-23','Osmakasaurus',osma,['One hip bone','Some of the tail bones'],'The hip bone is long and low.'],
  penelopognathus: ['d5-23','Penelopognathus',pen,['Right lower jaw bone'],'About twenty small holes dot the jaw.'],
  plesiohadros: ['d5-23','Plesiohadros',plesio,['Skull, jaw and neck bones','Hand, ankle and foot bones']],
  riabininohadros: ['d5-24','Riabininohadros',riab,['Thigh bone','Shin, ankle and foot bones']],
  sektensaurus: ['d5-24','Sektensaurus',sekt,['Spine and rib bones','Arm, hip and thigh pieces']],
  zuoyunlong: ['d5-24','Zuoyunlong',zuo,['Top hip bone','Lower hip bone'],'The back of the top hip bone is very short.'],
};

const pictureFile = id => `images/topics/${id}-x.png`;

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
    for (const [id,[,name,art,keys,caption]] of Object.entries(drawings)) {
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(name,art,keys,caption)}`);
      const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
        const { x,y,width,height } = node.getBBox();
        return x < 55 || x+width > (nodes.length === 4 && y > 589 && x < 490 ? 473 : 895) || y+height > 660;
      }).map(node => node.textContent));
      const fits = await page.locator('#art').evaluate(node => {
        const { x,y,width,height } = node.getBBox();
        return x > 54 && x+width < 910 && y > 158 && y+height < 565;
      });
      if (overflow.length || !fits) throw new Error(`Artwork or text outside card area: ${id}: ${overflow.join('; ')}`);
      writeText(at(pictureFile(id)), await page.screenshot());
    }
    if (sheet) {
      const columns = 5, gap = 14, cell = 300, rows = Math.ceil(Object.keys(drawings).length/columns);
      await page.setViewportSize({ width: columns*cell+(columns+1)*gap, height: rows*cell*.75+(rows+1)*gap });
      await page.setContent(`<style>body{margin:${gap}px;background:white;display:grid;grid-template-columns:repeat(${columns},${cell}px);gap:${gap}px}img{display:block;width:${cell}px;height:${cell*.75}px}</style>`
        + Object.keys(drawings).map(id => `<img alt="${id}" src="data:image/png;base64,${readFileSync(at(pictureFile(id))).toString('base64')}">`).join(''));
      await page.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      writeText(resolve(sheet), await page.screenshot());
    }
  } finally {
    await browser.close();
  }
}

function publish() {
  for (const batch of new Set(Object.values(drawings).map(([batch]) => batch))) {
    const updates = Object.entries(drawings).filter(([, [suffix]]) => suffix === batch).map(([id, [,name,,keys]]) => {
      const src = pictureFile(id);
      if (!readFileSync(at(src)).length) throw new Error(`Empty image: ${id}`);
      return [id,{ src, title: `${name} — ${keys.join('; ')}`, artist: 'Wonder Patch', license: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'Made for Wonder Patch', kind: 'drawing' }];
    });
    const file = at('pipeline','pictures',`dinosaurs-${batch}.json`);
    const raw = readFileSync(file,'utf8');
    const current = JSON.parse(raw.replace(/^\uFEFF/,''));
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    let next = raw;
    for (const [id,record] of updates) {
      if (current[id]?.src === record.src) continue;
      if (!current[id]?.none) throw new Error(`Unexpected picture record: ${id}`);
      const entry = new RegExp(`^( +)"${id}": \\{\\r?\\n[\\s\\S]*?^\\1\\}`, 'm');
      if (!entry.test(next)) throw new Error(`Could not locate formatted picture entry: ${id}`);
      next = next.replace(entry, (_,indent) => JSON.stringify({ [id]: record }, null, indent).slice(2,-2).split('\n').join(eol));
      current[id] = record;
    }
    if (JSON.stringify(JSON.parse(next.replace(/^\uFEFF/,''))) !== JSON.stringify(current)) {
      throw new Error(`Picture entry replacement changed unexpected data: ${batch}`);
    }
    if (next !== raw) writeText(file,next);
  }
}

const [mode,sheet] = process.argv.slice(2);
if (!mode) throw new Error('Usage: node scripts\\topic-art-x.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode === '--publish') publish();
else await render(mode,sheet);
