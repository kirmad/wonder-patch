import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const ochre = '#946040', blue = '#387b86', shade = '#edb657';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x,y,rx,ry,fill,attrs='') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const text = (x,y,t,size,weight) => `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${t}</text>`;
const dash = (d,c) => path(d,c,`stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d,c=gold) => path(d,c,'stroke-width="4.5"');
const line = (d,c=ochre,w=4) => path(d,'none',`stroke="${c}" stroke-width="${w}"`);
const place = (x,y,s,a,art) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;
const eye = (x,y,r=7) => oval(x,y,r,r,ink,'stroke="none"');
const pit = (x,y,rx,ry,c=ochre) => oval(x,y,rx,ry,c,'stroke-width="2"');
const repeat = (n,fn) => Array.from({ length:n },(_,i)=>fn(i)).join('');
const bone = (d,c=gold,w=6) => line(d,ink,w+4)+line(d,c,w);
const inferred = 'Bright colors show fossils. Dashes show a possible shape.';

function card(name, art, keys, caption = inferred) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720">
    <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
    <rect width="960" height="720" fill="url(#paper)"/>
    ${text(63,88,name,58,800)}${text(66,136,caption,28,540)}
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      ${oval(478,552,331,12,'#e8e0ef','stroke="none"')}<g id="art">${art}</g>
      <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
      ${keys.map((key,i)=>{
        const x = [100,492][i];
        return oval(x,624,11,11,[gold,teal][i],'stroke-width="3.5"')+text(x+23,633,key,keys.length===1?29:26,720);
      }).join('')}
    </g></svg>`;
}

const vert = (x,y,s=1,a=0,c=gold) => place(x,y,s,a,
  fossil('M-19 5l5-9 10-2 5-12 8 2 2 10 10 7-3 10q-22 7-37-6Z',c)
  +line('M-11 6q13 5 23 0',c===gold?ochre:blue,2.8));
const scap = (x,y,s=1,a=0,c=teal) => place(x,y,s,a,
  fossil('M-17 10q-8-8-3-19l17-3 37-26 18-5 10 4-7 10L18-3l-9 18-15 5Z',c)
  +line('M-11-5l17 5 40-32',c===teal?blue:ochre,3.5));
const hip = (x,y,s=1,c=teal) => place(x,y,s,0,
  fossil('M-48-4q22-16 49-17l40 3 12 10-11 9-27-3-11 15-12-1-5-9-24 4Z',c)
  +line('M-31-5q31-13 62-7',c===teal?blue:ochre,3));
const bumpShape = 'M-25 9q4-10 19-17l10-10q12 1 22 24-17 10-51 3Z';
const bump = (x,y,s,a,c,known=false) => place(x,y,s,a,known ?
  fossil(bumpShape,c)+line('M-18 7Q1 1 4-12',c===teal?blue:ochre,3) : dash(bumpShape,c));
function shaft([x,y],[u,v],w,c=teal) {
  const n = Math.hypot(u-x,v-y);
  return place(x,y,1,Math.atan2(x-u,v-y)*180/Math.PI,
    fossil(`M${-w} 4q${w} -12 ${2*w} -3Q${w*.36} ${n*.5} ${w*.78} ${n-9}
      q${w*.6} 10 ${w*.22} 13q${-w} 8 ${-2*w} 0q-3-4 2-15Q${-w*.36} ${n*.52} ${-w} 4Z`,c));
}
function leg([[x,y],[a,b],[u,v],[f,g]],w,c) {
  return dash(`M${x-w} ${y-9}Q${a-w} ${b-22} ${a-12} ${b+5}L${u-9} ${v+3}L${f-9} ${g-8}
    Q${f-29} ${g-7} ${f-32} ${g+3}Q${f-35} ${g+12} ${f-19} ${g+12}
    L${f+10} ${g+10}Q${f+17} ${g+6} ${f+13} ${g-2}L${u+10} ${v}L${a+14} ${b}
    Q${x+w+10} ${y+19} ${x+w} ${y-1}Q${x+2} ${y-21} ${x-w} ${y-9}Z`,c);
}
const foot = (x,y,c=teal) => bone(`M${x} ${y}l-18 4m15-1-15 7m18-7-9 10`,c,4);
function pose(p, evidence) {
  const back = p.back ?? [[532,379],[489,439],[537,479],[518,522]];
  const away = p.away ?? [[538,374],[539,431],[592,472],[581,510]];
  const front = p.front;
  return (front ? leg(front.map(([x,y],i)=>[x+(i?58:7),y-(i?12:5)]),18,'#e1dbe7') : '')
    +leg(away,p.w-5,'#e1dbe7')+dash(p.body,p.c)
    +(p.surface??'')+(front?leg(front,23,p.c):p.arm?dash(p.arm,p.c):'')
    +leg(back,p.w,p.c)+evidence+line(p.mouth,edge,3.8)+eye(...p.eye);
}

// Zhao et al. (2006), IVPP V12722: incomplete limbs; a raised bipedal pose is plausible.
const xuan = pose({
  c:'#dce7d5',w:25,eye:[244,268],mouth:'M144 309q13 10 34-4l49-9',
  arm:'M340 347q23-10 35 3l-9 28 6 14-6 9-11-6-6 7-9-11 7-20Z',
  body:'M136 304q0-17 16-23l32-10q24-38 67-39 27-4 51 2 13 12-9 35l-5 15q27 31 68 35 26 0 71-21 50-18 104-11 47 7 87 35 141 34 270-3-55 48-142 63-65 11-138-12-55 44-145 45-83 1-128-41-28-22-50-52-40 13-69 3-23 8-38-4l-11 6q-9-4-1-23Z',
}, fossil('M156 295l24-13 20-4 10 9-15 11-31 6Z')
  +fossil('M194 300l20-17 24-2 15-11 14 1-7 12-15 11-26 11Z')
  +fossil('M224 256l21-11 29 0 11 9-15 7-16-3-23 6Z')
  +fossil('M201 312q20 0 52-13l15 9-14 9-35 4Z')
  +vert(300,310,.49,32)+vert(318,322,.46,20)+vert(411,325,.52,-16)+vert(434,316,.55,-10)
  +vert(516,318,.53,7)+vert(537,322,.47,13)+vert(612,351,.51,22)
  +scap(351,349,.57,12)+shaft([348,351],[352,369],6)+bone('M531 350l-13 33',teal,6)
  +shaft([532,380],[489,439],11)+bone('M492 442l22 17m9 8 9 9m-2 8-9 27',teal,6));

// Son et al. (2022), MPC-D 100/553: partial frill, no neck vertebrae, one partial foot.
const yama = pose({
  c:'#dce4ed',w:22,eye:[225,245,8],mouth:'M118 291q12 8 31-4l59-9',
  back:[[515,361],[461,430],[522,474],[497,523]],away:[[521,356],[529,428],[589,466],[580,511]],
  arm:'M333 334q19-8 31 4l-4 27 11 12-6 8-9-4-7 6-11-13 5-17Z',
  body:'M110 282q1-19 19-26l29-9q23-30 59-36 34-6 70-1 15 8 0 24l-15 24q17 24 50 40 22 9 67-6 62-24 124-16 43 6 79 29 17 7 36 1 20-8 46-32 31-20 58-9 21 8 49 24 53 18 96 0-51 39-112 34l-77-2q-51 12-95 16-63 53-159 53-83-1-123-40-42-36-67-65-37 14-66 8-30 9-54-6l-13 10q-9-4-1-24Z',
}, fossil('M116 280q4-13 15-16l5 6-5 11-12 7Z')
  +fossil('M133 270l24-18 19 3 9 13-17 10-32 3Z')
  +fossil('M171 281l18-19 29-2 15 11 26-13 8 13-30 16-44 5Z')
  +fossil('M186 226l27-9 27 0 11 9-14 8-21-2-17 8Z')
  +fossil('M242 245l10-14 17-3 10-10 9 5-9 13-15 11-12 13Z')
  +fossil('M152 292q46-1 85-11l16 4-7 12-34 9-47-2Z')
  +repeat(8,i=>vert(384+i*19,321-18*Math.sin(i/8*Math.PI),.55,i-11))
  +repeat(4,i=>vert(585+i*23,329-4*i,.60-i*.045,i-17))
  +repeat(5,i=>place(674+i*21,317-i*.8,1,0,fossil(`M-8 1l5-7 5 ${-30+2*Math.abs(2-i)} 5-1 1 5-2 ${24-2*Math.abs(2-i)} 6 6-2 5-14 1Z`)))
  +repeat(2,i=>vert(792+i*23,315-i*3,.25-i*.04,-4))
  +hip(517,327,.64)+bone('M517 337l-18 34m24-34-6 30',teal)
  +shaft([344,344],[348,366],6)+bone('M348 363l12 14',teal,4)
  +shaft([515,361],[485,398],8)+shaft([521,358],[529,428],9)
  +shaft([529,428],[589,466],6)+bone('M536 434l47 33',teal,3.5)+foot(498,523));

// Rivera-Sylva et al. (2016, 2017), CPC 274: the brow and nose horns are not known.
const yeh = pose({
  c:'#e8dbc6',w:36,eye:[245,326,8],mouth:'M98 390q23 12 50-2l40-12',
  front:[[398,402],[396,449],[386,492],[385,522]],
  back:[[635,392],[619,453],[640,488],[627,523]],away:[[642,387],[669,444],[693,479],[691,510]],
  body:'M90 384q0-23 26-35l29-8q12-28 47-32 18-11 37-11 15-29 52-44 52-27 98-14 31 9 23 36l-25 42q29-7 77-30 85-30 172-9 51 14 95 56 70 43 160 42-38 39-103 42-60 1-110-18-58 51-154 57-105 5-173-39-37-24-68-59-37 39-79 56l-43-7q-37 25-70 13l-15 8q-11-8-6-26Z',
  surface:dash('M160 336q-15-19-11-35 15 12 31 27Z','#f4ead7')
    +dash('M230 308q-8-28-34-49 44 6 58 39Z','#f4ead7')
    +dash('M252 305q0-30-19-50 35 13 45 44Z','#e3d2bb'),
}, fossil('M262 311q19-29 58-44l23-6 14 5 25-5 10 12q-2 22-26 47-21 26-57 51l-19-5 7-19-20-9Z')
  +line('M280 320q41-8 89-45m-51 68q28-17 49-41',ochre,4)
  +fossil('M330 292q0-14 13-18 12-3 16 7l-8 9-12 7Z',shade)
  +fossil('M313 263l14-8 12-3 8 5-8 6-14 3Z')
  +fossil('M127 365l23-11 13 3-10 14-17 5Zm27 24l22-9 16 2-5 8-22 5Z')
  +scap(395,400,.92,-9)+bone('M626 375q-29 1-51 13',teal,9)+shaft([633,393],[619,453],15)
  +fossil('M507 317l11-8 9 6 1 9-21 1Z'));

// Xu et al. (2010), ZCDM V0015: four-footed pose inferred from related leptoceratopsids.
const zhuch = pose({
  c:'#e6dfcb',w:29,eye:[246,309,8],mouth:'M109 354q17 6 37-3l44-6',
  front:[[370,403],[366,447],[354,486],[351,522]],
  back:[[595,386],[561,450],[601,486],[586,522]],away:[[600,381],[606,444],[651,480],[649,510]],
  body:'M101 350q-1-20 23-30l31-6q21-36 55-42 30-12 58-9l46-3q18 6 11 21l-22 33q22 12 47 14 25 0 62-19 83-38 162-21 43 10 82 45 122 43 226 18-39 49-113 63-67 6-126-18-48 49-133 55-97 6-161-42-40-31-66-34-39 36-89 35-53 0-84-14l-12 7q-12-8-3-21Z',
}, fossil('M140 352l17-20 22-12 19 2 12 8-16 9-23 13Z')
  +fossil('M147 363q49-9 87-24l32-11 5 14-16 14-12 22q-27 25-65 16l-23-10Z')
  +line('M166 367q35-2 73-19m-67 36q34 9 65-15')
  +fossil('M217 332l19-13 13-2 11 8-16 9-18 5Z')
  +repeat(5,i=>vert(292+i*14,327+4*i,.47,25-i*4,teal))
  +repeat(9,i=>vert(366+i*17,348-i*3.7,.54,-12,teal))
  +repeat(5,i=>bone(`M${398+i*19} ${354-i*4}q-15 22 ${-6+i*2} ${39+i}`,teal,4.5)));

// Rich et al. (2014), NMV P186385: broken elbow end, flattened shaft and broad distal end.
const serend = place(477,358,1.12,-18,
  fossil('M-47-137l18-13 19 9 14-6 17 13-4 19-15 11q-2 39 5 73 7 42 27 90 15 29 20 52l-9 24-23 8-29-5-25-14q-10-13-3-38 8-48-2-90l-22-59-9-34 10-26Z')
  +fossil('M-35 111q37 6 79-19l10 19-9 24-23 8-29-5-25-14Z',shade)
  +line('M-50-103q15 14 52-10M-37-66q18-18 30-19M-21-58q-4 73 33 156m-29 22q28 12 51-5'));

// Ryan et al. (2012), TMP 95.12.6: partial left dentary, rounded teeth and ventral point.
const unesco = fossil('M213 361l29-17 28 3 33-12 37 2 29-10 36 3 30-12 35 4 30-8 36 3 27-12 24 2 32 13 38-3 37 14 35-3 22 17-16 19 16 18-20 19-27 4q-69 23-135 35-57 10-91 43l-24-3-20-21q-80-1-151-22-32-4-69-13l-15-22 10-17Z')
  +fossil('M230 395q88 25 200 29 133 0 296-57l13 15-20 19-27 4q-69 23-135 35-57 10-91 43l-24-3-20-21q-80-1-151-22l-69-13-15-22Z',shade)
  +[0,1,2,3,4,5,6].map(i=>{
    const x=302+i*46,y=355-i*3;
    return fossil(`M${x-15} ${y}q-4-22 14-27 20-4 23 13 4 14-9 22-18 7-28-8Z`,'#ffe8a9')
      +line(`M${x+4} ${y+7}q-5-11-3-22`,ochre,2.8);
  }).join('')
  +line('M219 383q84 20 188 14 131-2 260-39m-391 52q112 26 218 16');

// Yu et al. (2020), IGM 100/3652: the five tubercles sit on the rear lower jaw.
const beg = dash('M174 406q-8-25 20-46l66-23q44-58 118-77 51-13 120-6 63-15 137-24l47 10q21 11 12 35-7 43-47 79 16 21 62 49l44 35q-47 2-92 30-76 40-147 2-63 30-157 8l-64-14q-44 15-86-10l-44-2-16 10q-8-13 6-36Z','#e1e8da')
  +fossil('M214 377l29-16 32-7 23-22 33 4 22 20-12 17-53 20-62 8-13-10Z')
  +fossil('M288 397l20-19 49-15 29-33 28 5 15 25-20 24-42 20-45 7Z')
  +fossil('M353 304l33-25 49-14 51 3 15 14-19 13-33-3-24 16-49 6Z')
  +fossil('M403 397l18-23 24-10 26 15 32-4 18 15-13 20-45 13-42-7Z')
  +fossil('M230 421q79 2 127-24l35 8-10 22q-17 29-60 29l-66-13Z')
  +fossil('M360 436q40-25 106-20l45-16 31 10-12 26-44 22-62 9-63-10Z')
  +repeat(5,i=>oval(394+i*26,440-i*2.6,7,6,shade,'stroke-width="2.8"'))
  +line('M242 434q49 18 93 8m87-41q36-6 50-18',ochre,4)
  +line('M174 426q21 10 52-6l72-7',edge,4)+eye(446,335,11);

function armored(p,evidence) {
  const rows = [[271,363,.63,-36],[313,335,.76,-29],[364,311,.85,-17],[419,293,.92,-9],
    [475,286,.98,-1],[534,293,.94,9],[590,307,.83,19],[642,329,.70,28],
    [315,371,.61,-28],[358,350,.71,-19],[410,335,.75,-12],[461,326,.77,-3],
    [514,326,.82,5],[567,335,.73,13],[617,352,.65,19],
    [338,403,.59,-19],[387,387,.69,-14],[438,376,.73,-5],[491,372,.73,4],[547,379,.66,10]];
  const base = {
    c:p.c,w:37,eye:[161,406,6],mouth:'M99 434q24 6 52-7',
    front:[[299,418],[295,453],[292,488],[287,522]],
    back:[[609,404],[588,452],[611,486],[609,523]],
    away:[[620,399],[633,442],[663,479],[669,510]],
    body:'M96 428q4-21 36-31 37-16 75-4l36-14q50-61 123-79 91-25 179-9 79 15 130 71 86 60 209 40-38 38-118 43-57 3-110-20-59 45-164 53-106 7-185-27-46-20-82-25-31 21-60 17-23 10-53 3-18-3-16-18Z',
    ...p,
  };
  return pose({...base,surface:rows.filter((_,i)=>!p.omit?.includes(i)).map(args=>bump(...args,p.rows)).join('')}, evidence);
}

// Burns & Sullivan (2011), SMP VP-1930: armor by the shoulder, not an inferred tail club.
const ahshi = armored({c:'#dce6d7',rows:'#edf0e5',omit:[8,9,10,15,16]},
  scap(312,414,1.22,1,gold)
  +fossil('M311 407l17-17 25-10-3 9-20 17-12 11Z',shade)
  +shaft([301,418],[295,453],10,gold)+fossil('M287 452l10-5 6 3-3 14-10 6-4-8Z')
  +vert(369,333,.54,-12)+vert(393,326,.47,-10)+vert(426,321,.45,-3)
  +[[317,367,.62,-24],[359,348,.69,-18],[405,344,.63,-10],[341,398,.63,-15],[386,390,.65,-10]]
    .map(args=>bump(...args,teal,true)).join('')
  +[[330,375],[348,367],[372,359],[382,361],[396,356],[417,352],[355,407],[373,398],[398,399]]
    .map(([x,y])=>pit(x,y,3.6,2.5,teal)).join(''));

// Lü et al. (2007), Arbour & Currie (2016), and Yang et al. (2017): no confirmed club.
const cricht = armored({c:'#eadbc9',rows:'#f3e6d3',eye:[170,407],mouth:'M99 435q26 6 47-5',
  body:'M95 426q3-25 43-34 42-16 73-1 22 10 46-18 47-51 111-73 87-27 178-9 74 16 126 60 76 49 211 49-42 38-128 43-65 1-119-24-68 44-157 48-106 7-190-18-57-22-81-18-29 19-64 16-29 7-47-4-7-6-2-17Z'},
  fossil('M114 418q9-17 42-26 19-7 32-2l12 11 20-9 9-15q14 11 10 28l-19 14 6 5q-11 18-31 18l-18-5q-35 6-62-2Z')
  +fossil('M154 421q18-13 34-4l22-9 8-17q9 6 8 19l-6 15-14 11-29 5Z',shade)
  +line('M119 424q14-14 31-15l13-10m-27 25 18-7',ochre,3.6)
  +scap(303,416,.91,1)+shaft([300,418],[296,454],12)
  +shaft([608,404],[588,452],16)+shaft([588,454],[610,487],9));

// Chen et al. (2013), DYM F0136: fused pelvic armor, ribs, ilium, femur and toe bones.
const dong = armored({c:'#dbe6ea',rows:'#e9eff1',omit:[5,6,7,12,13,14,19],
  body:'M97 425q7-21 35-30 32-14 61-6 30 7 62-20 47-48 121-67 104-26 194-6 67 15 117 63 88 48 197 41-57 43-132 42-58-2-112-23-52 53-159 58-113 4-187-35-32-20-69-21-49 33-111 24-21-4-17-20Z'},
  fossil('M505 335q17-19 34-22l16-18 21 1 12-7 22 9 18 2 13 12 22 9 3 14 18 15-14 15-18-2-15 16-32-4-14 7-19-14-23 2-8-10-22-1-13-12-16-2Z')
  +[[534,335,.43,-15],[565,321,.54,-11],[603,319,.59,4],[636,332,.52,14],[660,349,.36,14],
    [559,352,.45,-10],[591,347,.55,0],[625,355,.53,15]].map(args=>bump(...args,shade,true)).join('')
  +[[546,324],[551,341],[582,326],[575,338],[611,342],[621,326],[640,348],[648,357],[605,367],[575,362]]
    .map(([x,y])=>pit(x,y,3.8,3.2,'#ffe4a3')).join('')
  +hip(598,396,.77)+shaft([609,407],[588,452],16)+foot(605,516)
  +repeat(4,i=>vert(466+i*22,366+i*3,.53,5,teal))
  +repeat(3,i=>bone(`M${477+i*20} ${378+i*2}q-17 20-7 ${30+i*3}`,teal,5)));

// Galton (1980) and Pereda-Suberbiola et al. (2005), MG 3: trunk armor and partial autopodium.
const draco = armored({c:'#e5dfed',rows:'#ede8f4',omit:[2,3,4,5,8,9,10,11,12,15,16,17,18],
  body:'M98 422q7-18 36-26 34-12 67-5 24 4 56-18 58-49 124-72 84-21 165-9 68 10 116 53 89 55 223 39-40 43-122 53-69 2-112-21-66 54-162 57-97 6-174-28-54-21-83-25-34 25-66 21-31 9-54 0-18-4-14-19Z'},
  [[313,366,.63,-22],[353,348,.74,-20],[395,334,.77,-14],[439,326,.75,-10],[481,326,.73,3],[525,330,.70,6]]
    .map(args=>bump(...args,gold,true)).join('')
  +repeat(5,i=>place(347+i*29,412-9*Math.sin(i/4*Math.PI),.92,i*4-15,
    fossil('M-24 4q7-11 26-11l18 3 11 9q-22 11-55 4Z')+line('M-14 6q18 1 36-2',ochre,3)))
  +repeat(7,i=>vert(350+i*23,377-17*Math.sin(i/7*Math.PI),.55,-10+i*2,teal))
  +repeat(6,i=>bone(`M${353+i*24} ${384-14*Math.sin(i/7*Math.PI)}q-10 15 ${-3+i} 26`,teal,4.3))
  +foot(286,520));

// Cope (1872), AMNH 4000: sacrum, ilia, vertebrae and ribs; all head ornament is conjectural.
const agath = pose({c:'#e5e6d2',w:41,eye:[232,333],mouth:'M94 402q29 8 60-3',
  front:[[392,411],[383,457],[374,491],[367,521]],
  back:[[632,387],[603,447],[637,483],[631,522]],away:[[638,382],[655,446],[695,478],[688,510]],
  body:'M87 393q-1-22 25-34l34-17q19-34 57-41 21-15 49-19 35-52 110-56 35 1 43 24 8 24-31 62 40 1 84-25 72-35 150-13 47 10 84 56 92 72 190 64-57 48-124 39-57-4-113-30-47 55-144 62-110 4-177-45-30-29-64-41-33 37-90 40-50 10-72-11l-14 8q-10-5 3-23Z',
  surface:dash('M149 343q-18-15-19-33 19 8 33 22Z','#f1f0e4')
    +dash('M211 305q-9-23-25-37 27 3 46 26Z','#f1f0e4')},
  hip(628,365,1.10)+bone('M623 375q-8 22-27 42m33-41 9 21',teal,7)
  +repeat(11,i=>vert(435+i*22,335-15*Math.sin(i/10*Math.PI)+i*.35,.65,i-12))
  +repeat(5,i=>bone(`M${442+i*23} ${346-i*2}q-21 29 ${-4+i*1.4} ${48+i*3}`,gold,6))
  +vert(692,376,.55,19)+vert(722,392,.5,20));

// Marsh (1888), USNM 2411: two brow-horn cores and the knob at the back of the skull.
const horn = (c=gold) => fossil('M-77 117q-5-23 22-54 30-38 47-77 21-44 31-93 8 12 10 40 4 61-12 111-11 35-27 61-23 30-58 23Z',c)
  +line('M-55 104q32-33 50-76 22-43 29-95m-62 183q27-18 37-44',c===gold?ochre:blue,3.4);
const ceratops = place(341,361,1.20,-20,horn())
  +place(542,344,1.06,17,horn())
  +place(711,456,1.01,-9,fossil('M-55 0l10-17 19-4 10-13q13 6 27 3l29 13 14 14-9 24-18 13-30 5-27-6-11-15Z',teal)
    +line('M-29 9q7-21 32-23 26 0 36 16m-54 19q26 12 42-1',blue,3.3));

// Nessov (1995), CCMGE 495/12457: left maxilla, missing the front process.
const kul = fossil('M199 343l29-19 25 3 26-20 29 0 32-39 35-8 31 9 33 19 29 2 32 23 45 1 31 19 33-3 36 15 30 7 38 23q11 12-7 24-29 25-62 31-92 23-201 18-129 5-224-27l-31-11 14-15-18-18 12-17Z')
  +fossil('M209 391q129 29 235 19 144-3 253-36l19 12-10 18q-33 25-86 33-77 17-185 12-126 3-221-27l-27-11Z',shade)
  +repeat(8,i=>pit(264+i*49,410+12*Math.sin(i/7*Math.PI)-i*2,12,5))
  +line('M225 364q63-4 101-26l36-44m14 10q26-10 54 9 21 16 59 19m-79 35q99 5 238-12m-378 30q51 13 92 15');

// Bohlin (1953): the type dentary, not the more complete skeleton now called Graciliceratops.
const micro = place(478,379,1.13,-12,
  fossil('M-215-33l28-10 25 3 29-16 35 4 26-9 26 7 37-10 34 8 29-5 24 10 25-4 29 14 24-1 34 14-7 17 14 16-19 13 11 21-21 13-36-9q-90 16-176 9-78-6-142-24l-13-16 10-18-9-13Z')
  +fossil('M-208 3q112 27 214 18 97-8 171-22l14 13-13 9 11 21-21 13-36-9q-90 16-176 9-78-6-142-24l-13-16Z',shade)
  +repeat(7,i=>pit(-155+i*45,-25+2*Math.sin(i),10,4.3))
  +[-112,-24,64].map((x,i)=>fossil(`M${x-8} -24l3-19 11 ${-5+i} 7 10-3 15Z`,'#ffe8a9')).join('')
  +line('M-170 9q105 32 237 21m30-7 50-12'));

// Cope (1876) and Hatcher et al. (1907): isolated ceratopsian teeth with differing wear.
const tooth = (worn, c) => fossil(worn ?
  'M-48-58l19-16 16 2 14-8 18 9 14-1 17 15 11 24-13 37-28 20-6 39-15 11-18-13-5-37-26-20-9-27Z' :
  'M-55-13l2-15 10-7-1-14 14-8 2-12 13-2 6-14 12-1 9 14 13 3 5 14 14 6 1 14 10 12-5 18-12 12-19 12-6 36-10 17-13-4-7-16-3-31-19-12-11-17Z',c)
  +line('M-4 23Q9-12 0-65m-16 86-18-39m50 37 23-43',c===gold?ochre:blue,5)
  +(worn?fossil('M-48-58l19-16 16 2 14-8 18 9 14-1 17 15-18 11-29-6-25 4Z','#ffeab5'):'');
const dys = place(351,374,1.61,-14,tooth(true,gold))+place(611,374,1.49,15,tooth(false,gold));

// Hatcher et al. (1907), AMNH FR 3950: fragmentary horn, centra and limb shafts.
const poly = place(317,350,1.19,-12,
  fossil('M-93 65q-3-15 13-33l37-34q24-27 58-82l18 4 8 18 19 7-4 17 14 13-7 22-14 5-18 31-33 31q-47 24-95 11Z')
  +line('M-76 60q32-18 64-55 29-34 42-62M-56 71q44-16 79-57m-10 44 31-30'))
  +place(576,341,.97,10,
    fossil('M-59-11q1-28 33-33l40 6 12-10 27 13 9 18-8 16 11 25-16 21-31 3-28-12q-37 17-48-6Z',teal)
    +oval(-35,4,23,40,teal,'stroke-width="4"')+line('M-42-21q23-8 25 21 2 22-18 29M-8-15q24-10 48 8',blue,3.5))
  +place(620,440,.97,-11,
    fossil('M-92-16l21-12 28 8q43-6 73-1l26-8 14 11 18 1 8 14-17 20-31 3q-58-5-112 8l-24-11 8-12Z',teal)
    +line('M-68-9q49 7 129-7M-64 14q53-13 119-6',blue,3.2));

// Barsbold et al. (2000), GIN 100/119: the tail fan and feathered silhouette are inferred.
const nom = pose({
  c:'#e6dfeb',w:27,eye:[261,219,8],mouth:'M189 254q19 4 46-12',
  back:[[530,351],[477,424],[527,473],[503,520]],away:[[535,346],[539,418],[592,465],[582,507]],
  arm:'M370 345q26-12 45 2 4 11-11 24l-13 17-18 10-17 2 9-12-17 5 12-14-19 7 15-16-19 4 17-20Z',
  body:'M181 250q1-20 21-29l24-8q17-34 47-32 28 3 37 27 7 40 27 62 26 32 66 35 44-31 97-31 62 0 107 37 20 18 61 18l37-11q15 6 10 17-15 18-45 20-40 16-74 18-47 46-109 47-76 1-121-43-32-33-50-82-12-28-31-47-36 15-60 9l-13 11q-12-7-5-16Z',
  surface:dash('M692 326q20-43 40-83 14-14 20 4l-12 56q26-40 47-63 19-13 18 8l-29 55 54-44q24-8 17 13l-48 46 48-20q20-1 9 15-62 44-137 39l-28-11Z','#eddccf')
    +line('M715 336q23-28 31-82m-24 86q39-29 74-88m-70 94q52-9 110-74m-101 75q57-4 113-37',edge,2.2),
}, repeat(8,i=>vert(307+i*14,249+i*9.4,.49,39-i*2))
  +repeat(7,i=>vert(427+i*18,316-16*Math.sin(i/7*Math.PI),.55,3))
  +repeat(8,i=>vert(562+i*17,320+18*Math.sin(i/8*Math.PI),.47-i*.018,i-7))
  +fossil('M686 339l9-9 10 0 9-6 9 1 8-5 16 1-15 12-11 2-10 8-19 4Z')
  +line('M696 332l4 10m5-12 4 10m5-14 4 8m5-8 4 6',ochre,2.1)
  +repeat(4,i=>bone(`M${437+i*20} ${326-i*2}q-19 20 ${-3+i} ${38+i*2}`,gold,5))
  +hip(531,324,.81)+bone('M531 333l-10 41m21-40-2 40',teal,6)
  +shaft([530,351],[477,424],13)+shaft([477,427],[527,473],10)+bone('M485 429l44 41',teal,4)
  +shaft([539,418],[592,465],8)+bone('M546 421l48 42',teal,3.5));

const drawings = {
  xuanhuaceratops:['d5-26','Xuanhuaceratops',xuan,['Skull and spine pieces','Shoulder and leg pieces']],
  yamaceratops:['d5-26','Yamaceratops',yama,['Skull and spine bones','Hip, arm and leg bones']],
  yehuecauhceratops:['d5-26','Yehuecauhceratops',yeh,['Frill and jaw pieces','Shoulder, hip and thigh']],
  zhuchengceratops:['d5-26','Zhuchengceratops',zhuch,['Jaw and cheek pieces','Spine and rib bones']],
  serendipaceratops:['d5-26','Serendipaceratops',serend,['One left forearm bone'],'The end near the elbow is broken.'],
  unescoceratops:['d5-26','Unescoceratops',unesco,['Lower jaw with rounded teeth'],'This piece does not show the whole head.'],
  beg:['d5-26','Beg',beg,['Skull and lower jaw bones']],
  ahshislepelta:['d5-26','Ahshislepelta',ahshi,['Shoulder, arm and spine','Armor plates']],
  crichtonpelta:['d5-27','Crichtonpelta',cricht,['Skull and cheek horn','Shoulder and leg bones']],
  dongyangopelta:['d5-27','Dongyangopelta',dong,['Bony shield over the hips','Hip, leg and spine bones']],
  dracopelta:['d5-27','Dracopelta',draco,['Armor plates','Spine, ribs and toes']],
  agathaumas:['d6-25','Agathaumas',agath,['Spine and ribs','Hip bones']],
  ceratops:['d6-25','Ceratops',ceratops,['Two horn cores','Back of the skull'],'Horn cores are the bones inside horns.'],
  kulceratops:['d6-25','Kulceratops',kul,['Part of the left upper jaw'],'The front of this jawbone is broken off.'],
  microceratus:['d6-25','Microceratus',micro,['Part of the lower jaw'],'This piece does not show the whole head.'],
  dysganus:['d6-25','Dysganus',dys,['Loose teeth with ridges'],'These little teeth are drawn much bigger.'],
  polyonax:['d6-25','Polyonax',poly,['Piece of a horn bone','Back and limb pieces'],'These pieces do not show the whole dinosaur.'],
  nomingia:['d6-25','Nomingia',nom,['Spine, ribs and tail tip','Hip and leg bones']],
};
const image = id => `images/topics/${id}-z.png`;

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir),'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:960,height:720}});
    for (const [id,[,name,art,keys,caption]] of Object.entries(drawings)) {
      if (!art.startsWith('<') || /NaN|undefined/.test(art)) throw new Error(`Invalid artwork: ${id}`);
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(name,art,keys,caption)}`);
      const overflow = await page.locator('text').evaluateAll(nodes=>nodes.filter(node=>{
        const {x,y,width,height} = node.getBBox();
        return x<55 || x+width>(nodes.length===4 && y>589 && x<490 ? 473 : 895) || y+height>660;
      }).map(node=>node.textContent));
      const box = await page.locator('#art').boundingBox();
      if (overflow.length || !box || box.x<55 || box.x+box.width>905 || box.y<150 || box.y+box.height>550)
        throw new Error(`Artwork or text outside card: ${id} ${overflow.join('; ')} ${JSON.stringify(box)}`);
      writeText(at(image(id)),await page.screenshot());
    }
    if (sheet) {
      const columns=5, gap=14, cell=300, rows=Math.ceil(Object.keys(drawings).length/columns);
      await page.setViewportSize({width:columns*cell+(columns+1)*gap,height:rows*cell*.75+(rows+1)*gap});
      await page.setContent(`<style>body{margin:${gap}px;background:white;display:grid;grid-template-columns:repeat(${columns},${cell}px);gap:${gap}px}img{display:block;width:${cell}px;height:${cell*.75}px}</style>`
        +Object.keys(drawings).map(id=>`<img alt="${id}" src="data:image/png;base64,${readFileSync(at(image(id))).toString('base64')}">`).join(''));
      await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      writeText(resolve(sheet),await page.screenshot());
    }
  } finally {
    await browser.close();
  }
}

function publish() {
  for (const batch of new Set(Object.values(drawings).map(([batch])=>batch))) {
    const records = Object.entries(drawings).filter(([, [suffix]])=>suffix===batch).map(([id,[,name,,keys]])=>{
      const src=image(id);
      if (!readFileSync(at(src)).length) throw new Error(`Empty artwork: ${src}`);
      return [id,{src,title:`${name} — ${keys.join('; ')}`,artist:'Wonder Patch',license:'CC BY 4.0',
        licenseUrl:'https://creativecommons.org/licenses/by/4.0/',source:'Made for Wonder Patch',kind:'drawing'}];
    });
    const file=at('pipeline','pictures',`dinosaurs-${batch}.json`);
    const raw=readFileSync(file,'utf8'), eol=raw.includes('\r\n')?'\r\n':'\n';
    const current=JSON.parse(raw.replace(/^\uFEFF/,''));
    let next=raw;
    for (const [id,record] of records) {
      if (JSON.stringify(current[id])===JSON.stringify(record)) continue;
      if (!current[id]?.none) throw new Error(`Unexpected picture record: ${id}`);
      const entry=new RegExp(`^( +)"${id}": \\{\\r?\\n[\\s\\S]*?^\\1\\}`,'m');
      if (!entry.test(next)) throw new Error(`Could not find picture record: ${id}`);
      next=next.replace(entry,(_,indent)=>JSON.stringify({[id]:record},null,indent).slice(2,-2).split('\n').join(eol));
      current[id]=record;
    }
    if (JSON.stringify(JSON.parse(next.replace(/^\uFEFF/,'')))!==JSON.stringify(current))
      throw new Error(`Changed unexpected picture records: ${batch}`);
    if (next!==raw) {
      if (readFileSync(file,'utf8')!==raw) throw new Error(`Concurrent picture update: retry --publish (${batch})`);
      writeText(file,next);
    }
  }
}

const [mode,sheet]=process.argv.slice(2);
if (!mode) throw new Error('Usage: node scripts\\topic-art-z.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode==='--publish') publish();
else await render(mode,sheet);
