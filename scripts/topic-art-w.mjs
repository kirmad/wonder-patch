import { createRequire } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const ochre = '#edb657', cream = '#fff3d8', umber = '#8a6442', blue = '#347985';
const inferred = 'Bright colors show fossils. Dashes show a possible shape.';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x,y,rx,ry,fill,attrs='') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const text = (x,y,t,size,weight) => `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${t}</text>`;
const dash = (d,c) => path(d,c,`stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d,c=gold) => path(d,c,'stroke-width="4.5"');
const line = (d,c=umber,w=4) => path(d,'none',`stroke="${c}" stroke-width="${w}"`);
const place = (x,y,a,s,art) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;
const hole = (x,y,rx,ry) => oval(x,y,rx,ry,'#a27b57','stroke-width="2.8"');
const eye = (x,y,r) => oval(x,y,r,r,ink,'stroke="none"');
const dots = (points,c=umber) => points.map(([x,y,r=3])=>oval(x,y,r,r,c,'stroke="none"')).join('');
const strokeBone = (d,c,w=8) => line(d,ink,w+4) + line(d,c,w);

function card(name, art, keys, caption = inferred) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
    <rect width="960" height="720" fill="url(#paper)"/>
    ${text(63,88,name,58,800)}${text(66,136,caption,28,540)}
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      ${oval(478,552,331,12,'#e8e0ef','stroke="none"')}<g id="art">${art}</g>
      <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
      ${keys.map((key,i) => {
        const x = [100,492][i];
        return oval(x,624,11,11,[gold,teal][i],'stroke-width="3.5"') + text(x+23,633,key,keys.length===1 ? 29 : 26,720);
      }).join('')}
    </g></svg>`;
}

const leaf = fossil('M-28 35Q-36 22-52 14Q-65 7-57-2Q-73-12-63-22Q-72-35-60-42Q-65-55-50-57Q-48-69-35-66Q-32-79-18-75Q-12-88 0-80Q9-89 18-77Q32-81 35-67Q50-71 52-57Q67-59 64-45Q77-38 67-26Q78-15 63-7Q71 3 56 11Q42 19 31 34L23 64Q3 79-22 66Z')
  + fossil('M-28 35Q-1 46 31 34L23 64Q3 79-22 66Z',ochre)
  + line('M-17 31Q-32 9-53-8M-8 33Q-17-3-42-47M2 34Q5-9-4-65M12 33Q24 4 36-51M22 32Q40 10 58-13');
const zigzagCrown = fossil('M-38 37Q-58 21-61 8L-75-4L-68-17L-74-31L-60-41L-61-52L-47-59L-41-74L-26-76L-14-89L1-84L17-87L27-74L43-74L48-59L63-56L61-42L75-34L69-20L77-8L67 5Q58 20 37 34Q8 54-38 37Z',teal)
  +line('M-47 17l14-8 12 12 13-10 13 12 12-12 13 7 12-12 12 3',blue,8)
  +line('M-35 0Q-47-12-49-31M-13 2Q-21-18-23-62M8 2Q13-17 12-65M27 1Q40-18 43-49',blue,4);
const wornLeaf = fossil('M-36 38Q-45 23-63 13L-75-4L-70-14L-81-24L-75-38L-83-46L-71-62L-52-63L-39-76L-20-73L-10-84L9-82L19-74L34-76L49-63L65-61L69-47L80-41L76-27L84-18L73-3Q56 16 39 39L31 72Q-4 89-28 68Z')
  + fossil('M-36 38Q0 47 39 39L31 72Q-4 89-28 68Z',ochre)
  + line('M-25 34Q-43 12-69-8M-12 37Q-27 1-52-54M2 39Q9 3-6-72M17 38Q31 11 48-52M29 34Q49 11 69-9');
const tallLeaf = fossil('M-32 45Q-54 34-62 19L-70 4L-66-8L-75-19L-67-29L-69-40L-58-49L-58-60L-44-67L-43-78L-28-85L-24-97L-9-100L-2-111L17-106L27-96L38-96L41-83L53-81L54-68L65-65L64-52L75-46L70-34L80-26L74-15L81-7L72 4L76 13Q64 35 37 47L30 91Q8 105-22 93Z')
  + fossil('M-32 45Q1 56 37 47L30 91Q8 105-22 93Z',ochre)
  + fossil('M-9-100L-2-111L17-106L27-96L38-96L41-83L53-81L54-68Q31-76 15-65Q-3-69-9-100Z','#ffe6a6')
  + line('M-22 42Q-50 21-59-30M-7 46Q-31 6-39-66M9 47Q23 7 15-59M25 46Q45 26 62-13');
const root = fossil('M-11-17Q-2-24 10-15L9 9L5 34Q0 44-5 34Z',ochre);
const fragmentTooth = fossil('M-16 22Q-27 9-25-7L-23-18L-13-20L-8-26L4-23L9-26L20-19L27-10Q28 11 17 21Z')
  + line('M-10 15L-13-12M3 16L7-10',umber,2.8);
const plate = fossil('M-113 42Q-121 20-95-4Q-62-46-28-48Q-7-54 18-77Q40-60 59-41Q84-27 105-7Q130 16 107 37Q65 68 14 69Q-61 75-113 42Z')
  + fossil('M-113 42Q-79 57-29 52Q49 55 107 26L107 37Q65 68 14 69Q-61 75-113 42Z',ochre)
  + line('M-94 28Q-45 24-6-17Q15-41 18-67M-6-17Q23 2 79 12');
const ovalPlate = fossil('M-108 19Q-111-6-73-35Q-41-62 1-52Q28-70 53-52Q104-42 111-10Q122 28 85 48Q43 70-11 63Q-86 67-108 19Z')
  + fossil('M-108 19Q-76 44-10 43Q58 45 111 10Q108 34 85 48Q43 70-11 63Q-86 67-108 19Z',ochre)
  + line('M-89 12Q-54 9-12-23Q9-35 28-49M-12-23Q19 2 77 9');

function vertebra(x,y,a,s,c=gold) {
  return place(x,y,a,s,fossil('M-95 37Q-108 16-85-5L-65-12L-59-43L-34-55L-12-38L-3-82L24-89L37-57L31-33L67-39L91-21L83-7L63-2Q86 13 94 37Q99 65 76 71Q55 78 15 66Q-20 60-62 72Q-92 72-95 37Z',c)
    + oval(-72,35,23,34,c,'stroke-width="4"')
    + line('M-77 12q18-7 22 18q2 21-13 31M-40 24Q9 8 66 20M-39 47Q10 35 72 47',c===teal?blue:umber));
}

const armorBump = 'M-24 11Q-22-2-5-12Q7-22 16-10L25 7Q12 15-24 11Z';
const armorRows = (pts,c) => pts.map(([x,y,a,s])=>place(x,y,a,s,dash(armorBump,c))).join('');
const quadLeg = (x,y,foot,ground,fill) => dash(`M${x-21} ${y}Q${x-8} ${y-26} ${x+25} ${y-14}
  Q${x+39} ${y-6} ${x+27} ${y+19}L${foot+23} ${ground-20}Q${foot+38} ${ground-4} ${foot+24} ${ground+4}
  Q${foot+1} ${ground+9} ${foot-29} ${ground+5}Q${foot-39} ${ground} ${foot-26} ${ground-10}
  L${foot-14} ${ground-22}Q${x-18} ${y+35} ${x-21} ${y}Z`,fill);
const minmiBody = {
  fill:'#dce7d5', bumps:'#e8eedf',
  outline:'M112 426Q123 403 157 395Q190 381 222 392Q247 383 272 359Q319 317 390 297Q457 276 535 287Q620 295 674 349Q745 406 876 409Q810 447 708 432Q666 424 637 412Q561 468 437 474Q349 477 277 444Q237 427 205 439Q160 453 122 447Q105 443 112 426Z',
  near:[[306,415,295,526],[606,397,613,529]], far:[[348,417,346,507],[660,400,680,510]],
  eye:[181,405,6], mouth:'M114 437Q139 444 166 431',
  armor:[[279,352,-38,.7],[326,323,-29,.78],[383,300,-18,.9],[445,285,-6,.92],[511,287,8,.86],[577,300,20,.82],[640,330,32,.74],
    [311,366,-29,.72],[365,344,-20,.83],[425,330,-10,.89],[490,328,3,.94],[554,336,11,.86],[615,356,20,.78],
    [332,396,-20,.62],[381,378,-11,.69],[440,368,-5,.75],[500,370,6,.76],[560,381,14,.71]],
};
const zhejiangBody = {
  fill:'#d8e5e8', bumps:'#e7edef',
  outline:'M101 418Q105 400 143 392Q168 381 200 388Q220 394 247 380Q309 327 383 302Q460 274 547 288Q617 297 674 345Q739 389 864 374Q837 410 757 425Q685 436 636 415Q572 462 435 468Q343 470 258 434Q234 420 200 429Q156 442 116 438Q101 435 101 418Z',
  near:[[279,414,265,529],[581,393,574,529]], far:[[322,416,319,506],[629,385,647,507]],
  eye:[160,398,6], mouth:'M102 427Q126 435 151 423',
  armor:[[259,369,-33,.7],[310,331,-31,.82],[373,304,-16,.99],[443,283,-7,1],[513,284,7,1],[580,297,19,.88],[640,324,27,.68],
    [287,382,-26,.67],[344,355,-19,.87],[403,334,-13,.9],[467,324,-2,.94],[530,329,10,.85],[592,346,20,.8],
    [332,395,-19,.63],[387,382,-12,.72],[449,370,0,.75],[512,374,8,.73]],
};
function armored(p,evidence) {
  return p.far.map(leg=>quadLeg(...leg,'#e1dbe7')).join('')+dash(p.outline,p.fill)
    +armorRows(p.armor,p.bumps)+p.near.map(leg=>quadLeg(...leg,p.fill)).join('')
    +line(p.mouth,edge,3.8)+eye(...p.eye)+evidence;
}
const smallBackBone = (x,y,a,s,c=gold) => place(x,y,a,s,
  fossil('M-14-3l7-4 2-10 6-3 4 10 9 4 2 9-7 5-17 0-8-4Z',c)
  +line('M-9 2q11 3 19-1',c===teal?blue:umber,2.5));
function limbBone(x,y,u,v,w,c) {
  const n = Math.hypot(u-x,v-y);
  return place(x,y,Math.atan2(x-u,v-y)*180/Math.PI,1,
    fossil(`M${-w} 4q${w} -10 ${2*w} -4q4 6 ${-w*.26} 15Q${w*.35} ${n*.5} ${w*.6} ${n-12}
      q${w*.65} 15 ${w*.4} 16q${-w} 7 ${-2*w} 0q-4-4 ${w*.35}-16Q${-w*.3} ${n*.5} ${-w*.7} 15q-4-5 ${-w*.3}-11Z`,c));
}

// Molnar (1980), QM F10329: only three paravertebrae were preserved, beside the rear dorsals.
const minmiArt = armored(minmiBody,
  Array.from({length:11},(_,i)=>smallBackBone(336+i*19,347-25*Math.sin(i/10*Math.PI),-20+i*4,.55)).join('')
  + [[488,342],[507,348],[526,354]].map(([x,y])=>place(x,y,11,.55,
    fossil('M-11-5L5-13L8-4L24-1L24 4L7 5L-14 5Z'))).join('')
  + [0,1,2,3,4,5,6].map(i=>{
    const x=345+i*28, y=351-21*Math.sin(i/8*Math.PI);
    return strokeBone(`M${x} ${y}q-17 21 -4 ${40+8*Math.sin(i/8*Math.PI)}`,gold,5);
  }).join('')
  + [[372,449],[393,455],[416,459],[438,460],[461,461],[483,460],[506,455],[528,452],[550,447]]
    .map(([x,y],i)=>oval(x,y,7,4+(i%2),teal,'stroke-width="2"')).join('')
  + strokeBone('M615 510l-3 12m0 0-15 5m15-5 5 5m-4-6 9 2',teal,5));

// Lü et al. (2007), ZNHM M8718: eight sacral and fourteen tail vertebrae.
const zhejiangArt = armored(zhejiangBody,
  fossil('M546 390Q559 373 586 365L626 371L642 381L635 389L603 383L589 387L578 401L560 401L554 394Z')
  +line('M555 387q25-15 65-9')
  +strokeBone('M582 396l-25 29m33-29 12 29',gold,7)
  + Array.from({length:8},(_,i)=>smallBackBone(543+i*9,361+i*.35,5,.35)).join('')
  + Array.from({length:14},(_,i)=>smallBackBone(622+i*13,377+23*Math.sin(i/13*Math.PI*.84),22-i*2,.58-i*.021)).join('')
  +limbBone(631,390,625,440,8,teal)+limbBone(625,443,650,492,6,teal)
  +strokeBone('M649 492l-20 10m19-8-8 11m10-12 1 10',teal,5)
  +limbBone(580,406,563,459,11,teal)+limbBone(564,462,577,512,7,teal)
  +line('M572 467l12 36',blue,3)+strokeBone('M576 514l-22 9m20-7-10 12m13-13 1 11',teal,6));

const stygivenatorArt =
  dash('M194 382Q209 341 266 324L357 316Q416 281 484 279Q538 249 614 270Q661 278 693 320Q698 353 720 368Q748 386 767 414Q718 445 690 479Q644 509 571 512Q540 503 509 469Q431 475 346 465Q257 478 205 455Q181 432 194 382Z','#e7ddd1')
  + fossil('M233 368L258 347L301 331L336 338L359 323L391 323L420 339L409 355L425 369L421 392L398 411Q338 432 252 424L234 411Z')
  + fossil('M280 328Q322 318 359 315L399 299L446 286L479 288L494 302L467 312L441 317L418 332L389 316L359 329L333 341L305 340Z')
  + fossil('M455 287L486 277L520 266L563 267L578 279L559 299L525 300L514 309L479 306L489 298Z',teal)
  + fossil('M576 275L607 274L627 287L616 301L589 298L566 308L552 301Z',teal)
  + fossil('M212 443Q239 437 269 441L308 440L337 433L370 437L408 428L436 437L431 452Q392 462 337 461Q246 469 214 455Z')
  + fossil('M438 446L463 434L497 436L533 428L551 435L538 451L501 460L469 460L441 455Z',teal)
  + oval(550,360,34,27,'#e2d1c5','stroke="#625971" stroke-width="4" stroke-dasharray="9 8"')
  + oval(546,362,10,11,ink,'stroke="none"')+oval(543,359,3.2,3.2,cream,'stroke="none"')
  + fossil('M262 424L276 425L270 436L265 437ZM290 424L303 423L298 434L292 435ZM320 420L332 418L329 431L323 431Z')
  + hole(269,359,12,6)+line('M194 429Q267 445 323 435Q378 428 417 424Q450 436 493 426',edge,4.4)
  +line('M251 401Q315 411 390 386M294 351Q328 349 345 341M269 452Q318 457 354 447');

const drawings = {
  acanthopholis:[21,'Acanthopholis','Pointed spike and ridged armor plate',['Spike and armor plate'],
    place(354,345,-13,1.09,fossil('M-173 86Q-181 65-146 45Q-82 16-38-11Q30-57 103-106Q103-80 78-47Q50-4 23 33L-10 68Q-64 111-147 104Z')
      +fossil('M-173 86Q-136 82-92 70Q-28 46 23 33L-10 68Q-64 111-147 104Z',ochre)
      +line('M-152 71Q-35 35 83-83M-110 80q45-8 70-20'))
    +place(639,409,14,1.13,plate),'The fossils do not show where the spike sat.'],
  bienosaurus:[21,'Bienosaurus','Broken right lower jaw with tooth roots',['Lower jaw and tooth roots'],
    fossil('M202 344L235 323L270 321L291 329L333 322L362 329L399 321L427 328L471 318L500 328L542 320L576 329L620 316L655 327L683 315L706 333L733 343L722 365L737 384L716 409L728 424L690 436L650 430Q586 439 496 433Q394 441 319 427L278 428L253 416L217 422L206 401L178 392L186 362Z')
    +[1,2,3,5,6,8,9].map(i=>place(244+i*35,350+4*Math.sin(i*.6),10-i,.6,root)).join('')
    +[7,10].map(i=>place(244+i*35,341,-4,.29,leaf)).join('')
    +place(629,343,-5,.48,fragmentTooth)
    +[0,4,12].map(i=>hole(244+i*35,347,8,4)).join('')
    +line('M207 377Q265 398 326 401Q481 426 693 385M275 419Q377 434 531 422M471 320l-9 19 14 19-17 25 11 18-13 34'),
    'Most of the teeth survive only as roots.'],
  crichtonsaurus:[21,'Crichtonsaurus','Left lower jaw piece with three teeth',['Lower jaw with three teeth'],
    fossil('M218 391L235 364L260 371L300 354L344 361L389 348L430 358L476 346L524 357L568 352L613 366L660 355L704 372L724 390L711 411L719 427L679 446Q589 444 494 462Q405 471 311 448L263 449L221 432L229 413Z')
    +place(458,342,-3,.8,leaf)
    +fossil('M242 400Q306 404 362 392Q423 386 471 394Q570 377 642 393L698 392L711 411L719 427L679 446Q589 444 494 462Q405 471 311 448L263 449L221 432Z',ochre)
    +place(348,380,-9,1,fragmentTooth)+place(566,375,8,.86,fragmentTooth)
    +line('M270 421Q371 445 489 426Q590 414 674 419')+dots([[283,409],[303,414],[320,418],[630,409],[650,409]]),
    'Three teeth survived in this lower jaw piece.'],
  cryptosaurus:[21,'Cryptosaurus','Thick right thigh bone with damaged ends',['Part of the right thigh bone'],
    place(475,362,-13,1.04,fossil('M-248-11L-253-29L-231-53L-209-49L-188-61L-164-54L-151-31Q-111-31-72-40L-25-67L1-60L3-39Q89-47 154-48L180-62L200-57L215-67L237-57L229-41L253-24L245-4L261 17L247 37L228 33L213 54L186 49L167 33Q59 33-44 45Q-117 38-159 47L-186 61L-213 58L-227 46L-247 45L-243 26L-258 12Z')
      +fossil('M169 33L189 11Q205-5 229 4L245-4L261 17L247 37L228 33L213 54L186 49Z',ochre)
      +line('M-231-28Q-207-31-176-11M-151-15Q-39-37 85-30Q136-29 178-41M-174 27Q-79 21 5 22Q97 16 164 13M186-8q20-15 44-7')),
    'This thigh bone is the only known fossil.'],
  hierosaurus:[21,'Hierosaurus','Low oval and pointed keeled armor plates',['Bony plates from the skin'],
    place(300,385,-15,1.39,ovalPlate)+place(630,354,13,1.39,plate),
    'The armor was found in rock from an ancient sea.'],
  minmi:[21,'Minmi','Back bones, bony rods, ribs, belly armor and partial foot',['Back bones, rods and ribs','Belly armor and foot'],minmiArt],
  palaeoscincus:[22,'Palaeoscincus','One worn leaf-shaped tooth with fanlike ridges',['Worn tooth with fanlike ridges'],
    place(477,352,-12,1.82,wornLeaf),'This tiny tooth is drawn much bigger.'],
  priconodon:[22,'Priconodon','Large saw-edged tooth with a worn tip',['Worn tooth with sawlike edges'],
    place(470,363,12,1.57,tallLeaf),'This tooth is drawn much bigger.'],
  tatisaurus:[22,'Tatisaurus','Left lower jaw and worn teeth with a dipping tooth row',['Lower jaw and worn teeth'],
    fossil('M201 394L224 382L257 381L294 362L323 361L371 339L412 330L460 318L505 320L547 309L589 321L628 313L649 330L680 320L707 337L695 356L725 373L713 396L722 413L681 433L641 426Q568 444 486 439L383 461Q326 463 282 450L251 459L226 445L199 447L208 427L188 413Z')
    +[0,1,2,3,4,5,6,7,8].map(i=>place(247+i*47,388-63*Math.sin(i/11*Math.PI/2),i-14,.52+i*.028,fragmentTooth)).join('')
    +line('M210 405Q282 408 352 373Q447 333 583 339L679 340M240 431Q310 445 380 428Q462 410 540 409')
    +dots([[277,415],[302,411],[330,401],[361,390],[391,381],[426,374],[457,368],[494,365]]),
    'The tooth row dips near the broken front.'],
  zhejiangosaurus:[22,'Zhejiangosaurus','Hips, both hind legs and part of the tail',['Hips and tail bones','Both back legs'],zhejiangArt],
  brachypodosaurus:[22,'Brachypodosaurus','Flat single bone with raised crests',['One flat bone with ridges'],
    place(476,370,-16,1.05,fossil('M-246-31L-228-43L-199-44Q-171-28-148-29L-113-39Q-64-70-8-80Q76-96 121-56L137-30Q168-20 203-38L225-34L239-21L242 0L229 19L207 25Q161 12 124 27Q74 55 40 55L-15 39Q-94 32-149 18L-205 31L-231 25L-246 10L-241-5Z')
      +fossil('M-153-25Q-81-35-1-67Q44-80 89-69L122-53Q35-49-31-20Q-101-1-153-25Z',ochre)
      +line('M-226-22Q-195-26-164-11M-150 4Q-81 9-17 11Q48 37 112 12M135-11Q181 1 219-13')),
    'It might be an upper arm bone.'],
  heishansaurus:[22,'Heishansaurus','Cast of one back vertebra',['Cast of one back bone'],
    place(480,371,10,1.6,fossil('M-109 24Q-123 1-104-23Q-94-37-74-34L-48-44L-37-64L-21-62L-9-103L10-114L32-103L40-74L29-48L73-56L103-43L109-28L88-18L60-17L51 4Q76 15 91 29Q110 51 89 70Q72 85 48 73Q8 63-41 76Q-90 91-109 64Z')
      +oval(-82,28,31,45,ochre,'stroke-width="4"')
      +line('M-92 1q25-15 37 19q7 27-14 42M-39 24Q9 11 56 26M-42 47Q23 33 75 49M2-91Q25-79 17-53M54-37q21-12 38-7')),
    'A copy of this back bone still exists.'],
  maleevus:[22,'Maleevus','Two upper jaw pieces with a zigzag ridge on the teeth',['Upper jaw pieces','Zigzag on a tooth'],
    place(277,340,-12,1.08,fossil('M-147 18L-113-6L-90-19L-69-53L-34-65L-2-95L25-83L43-56L67-43L92-37L107-16L138-5L154 18L144 37Q67 54 9 50Q-84 73-147 43Z')
      +hole(-30,-22,25,13)+line('M-124 19Q-62 18-17 1Q39 0 125 20M-108 34Q6 38 124 26')
      +[-85,-50,-15,20,55,90].map((x,i)=>place(x,45-(i*.7),180,.22,leaf)).join(''))
    +place(548,412,12,.85,fossil('M-109 14L-82-4L-60-35L-23-48L-2-76L33-72L48-46L76-35L89-16L121-5L136 20L126 42Q67 54 17 48Q-40 62-107 44Z')
      +line('M-91 31Q-3 22 37 34Q79 35 110 24')
      +[-67,-32,4,48,83].map(x=>place(x,48,180,.22,leaf)).join(''))
    +place(752,345,13,.9,zigzagCrown),
    'One tooth is drawn bigger to show its zigzag.'],
  peishansaurus:[23,'Peishansaurus','Small right lower jaw piece with four sockets and a loose tooth',['Lower jaw piece','Loose tooth'],
    place(401,365,-7,1.1,fossil('M-188 29Q-178-2-142-24L-100-34L-61-31L-25-42L9-39L46-51L80-45L110-55L145-39L171-30L164-12L185 0L171 23L182 44L152 63L98 56Q29 72-48 64Q-124 71-172 55Z')
      +[-92,-34,30,96].map((x,i)=>hole(x,-20-i*5,16,8)).join('')
      +line('M-167 37Q-114 46-32 42Q59 47 142 31M-138 13Q-107 0-66 7'))
    +place(718,357,17,.64,fossil('M-22 31Q-54 20-55-4L-46-21L-32-24L-22-42L-7-46L4-58L18-48L30-42L47-23L54-7Q45 17 24 32L18 60L-13 62Z',teal)
      +line('M-15 31Q-16 0-26-26M0 31Q7 2 7-42M17 33Q28 13 34-16',blue)),
    'The jaw piece had spaces for four teeth.'],
  priodontognathus:[23,'Priodontognathus','Partial upper jaw with replacement teeth',['Upper jaw','Teeth inside the jaw'],
    fossil('M157 410L187 378L235 360L267 337L310 321L341 297L393 306L441 288L500 302L555 292L599 311L656 309L677 329L717 339L731 360L761 366L775 389L754 409L765 425L725 445Q655 438 578 451Q455 464 348 451L276 460L225 452L175 453L183 435Z')
    +line('M182 410Q275 386 356 369Q463 349 569 357Q667 353 742 382M255 438Q418 410 602 421Q666 420 731 411')
    +Array.from({length:10},(_,i)=>hole(243+i*49,435-11*Math.sin(i*.43),9,4)).join('')
    +[0,1,2,3,4].map(i=>place(306+i*79,393-13*Math.sin(i*.7),180-i*3,.29,
      fossil('M-28 29L-39 15L-53 11L-51-2L-64-14L-53-28L-46-45L-25-52L-12-69L7-61L20-65L32-47L51-43L54-28L65-18L53-3L50 12L30 22L20 40L-16 44Z',teal)
      +line('M-16 31Q-29 8-43-18M1 34Q1 4 0-48M18 31Q36 5 43-22',blue,5))).join(''),
    'New teeth were still inside this upper jaw.'],
  rhadinosaurus:[23,'Rhadinosaurus','Two slender fibulae from the lower legs',['Two slender lower leg bones'],
    place(365,361,-26,1.21,fossil('M-30-125Q-15-142 2-138L16-128L26-128L33-113L23-94Q13-48 14 4Q17 55 35 101L29 120L13 127L0 124L-9 130L-29 118L-33 103Q-14 49-17-4Q-17-57-29-97Z')
      +line('M-15-119Q0-103 1-75L0-13Q-4 50 17 110M-16 112Q-1 118 19 113'))
    +place(574,369,-15,1.16,fossil('M-31-122L-17-133L1-129L16-134L31-120L34-103Q17-76 11-29Q6 32 22 92L31 109L22 124L8 125L-2 136L-22 129L-31 108Q-18 55-19 12Q-16-54-30-95Z')
      +line('M-19-113Q-3-101-5-57Q-9 18-6 53L7 116M-16 111Q-9 117 7 118')),
    'These bones may belong to Struthiosaurus.'],
  stegosaurides:[23,'Stegosaurides','Broken base of a possible skin spike and two back bones',['Base of a possible spike','Two back bones'],
    place(298,395,-8,1.34,fossil('M-119 17Q-106-8-64-28L-34-65L-9-71L11-56L37-68L54-45L76-39L85-9L119 9L115 29Q56 58 1 58Q-78 68-119 17Z')
      +fossil('M-119 17Q-78 43-5 38Q61 35 119 9L115 29Q56 58 1 58Q-78 68-119 17Z',ochre)
      +hole(-50,-3,24,12)+hole(38,-8,21,13)+line('M-19 29Q9-15 11-52'))
    +vertebra(553,330,-14,.84,teal)+vertebra(710,423,16,.91,teal),
    'The broken base does not show the spike’s height.'],
  taveirosaurus:[23,'Taveirosaurus','Low tooth with a row of cusps and a straight base ridge',['Tooth with little bumps in a row'],
    place(482,378,-6,1.27,fossil('M-172 36L-169 15Q-152-9-130-14Q-119-47-94-37Q-83-34-71-21Q-52-76-21-78Q3-79 25-32Q38-27 47-22Q62-47 81-42Q100-41 114-15Q139-8 157 11L174 31L158 49L93 54L79 62L56 60L43 57L-39 55L-61 65L-86 62L-92 54L-150 52Z')
      +fossil('M-168 35Q-49 44 53 38L172 30L158 49L93 54L79 62L56 60L43 57L-39 55L-61 65L-86 62L-92 54L-150 52Z',ochre)
      +line('M-146 27L149 24M-111-9q13 11 21 26m64-73q-3 35 9 60M72-25L64 9')),
    'This tiny tooth may be from an ancient mammal.'],
  stygivenator:[23,'Stygivenator','Partial tyrannosaur skull with snout and jaws',['Snout and jaw pieces','Skull roof and jaw piece'],stygivenatorArt],
};

const pictureFile = id => `images/topics/${id}-w.png`;

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir),'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width,height}});
    for (const [id,[,name,,keys,art,caption]] of Object.entries(drawings)) {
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
      await page.setViewportSize({width:1584,height:970});
      await page.setContent('<style>body{margin:14px;background:white;display:grid;grid-template-columns:repeat(5,300px);gap:14px}img{display:block;width:300px;height:225px}</style>'
        +Object.keys(drawings).map(id=>`<img alt="${id}" src="data:image/png;base64,${readFileSync(at(pictureFile(id))).toString('base64')}">`).join(''));
      await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      writeText(resolve(sheet),await page.screenshot());
    }
  } finally {
    await browser.close();
  }
}

function publish() {
  const updates = new Map();
  for (const [id,[batch,name,title]] of Object.entries(drawings)) {
    const src = pictureFile(id);
    if (!statSync(at(src)).size) throw new Error(`Empty illustration: ${src}`);
    const records = updates.get(batch) ?? [];
    records.push([id,{src,title:`${name} — ${title}`,artist:'Wonder Patch',license:'CC BY 4.0',
      licenseUrl:'https://creativecommons.org/licenses/by/4.0/',source:'Made for Wonder Patch',kind:'drawing'}]);
    updates.set(batch,records);
  }
  for (const [batch,records] of updates) {
    const file = at('pipeline','pictures',`dinosaurs-d6-${batch}.json`);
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
if (!mode) throw new Error('Usage: node scripts\\topic-art-w.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode==='--publish') publish();
else await render(mode,sheet);
