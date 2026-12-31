import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const ochre = '#926741', shade = '#ebb05b', blue = '#387b86';
const inferred = 'Bright colors show fossils. Dashes show a possible shape.';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x,y,rx,ry,fill,attrs='') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const text = (x,y,t,size,weight) => `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${t}</text>`;
const dash = (d,c) => path(d,c,`stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d,c=gold) => path(d,c,'stroke-width="4.5"');
const line = (d,c=ochre,w=4) => path(d,'none',`stroke="${c}" stroke-width="${w}"`);
const place = (x,y,a,s,art) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;
const dot = (x,y,r=7) => oval(x,y,r,r,ink,'stroke="none"');
const hole = (x,y,rx,ry,c=ochre) => oval(x,y,rx,ry,c,'stroke-width="2.8"');
const bone = (d,c=gold,w=7) => line(d,ink,w+4)+line(d,c,w);
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');

function card(name, art, keys, caption = inferred) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720">
    <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
    <rect width="960" height="720" fill="url(#paper)"/>
    ${text(63,88,name,58,800)}${text(66,136,caption,28,540)}
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      ${oval(478,552,331,12,'#e8e0ef','stroke="none"')}<g id="art">${art}</g>
      <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
      ${keys.map((key,i)=>oval([100,492][i],624,11,11,[gold,teal][i],'stroke-width="3.5"')
        +text([123,515][i],633,key,keys.length===1?29:26,720)).join('')}
    </g></svg>`;
}

function leg([[x,y],[k,l],[a,b],[u,v]], w, fill) {
  return dash(`M${x-w} ${y-9}Q${k-w} ${l-21} ${k-11} ${l+5}L${a-7} ${b+5}L${u-9} ${v-4}
    Q${u-33} ${v-5} ${u-42} ${v+6}Q${u-47} ${v+13} ${u-33} ${v+12}L${u-8} ${v+8}
    Q${u-15} ${v+17} ${u-1} ${v+14}L${u+13} ${v+6}L${a+8} ${b}L${k+12} ${l}
    Q${x+w+18} ${y+19} ${x+w} ${y-3}Q${x+2} ${y-22} ${x-w} ${y-9}Z`,fill);
}

function bird(p, evidence) {
  return leg([[p.hip[0]+6,p.hip[1]-6],...p.far],20,'#dfd9e7')
    +dash(p.body,p.c)+leg([p.hip,...p.near],25,p.c)+dash(p.wing,p.plume)
    +line(p.feathers,edge,3.5)+line(p.mouth,edge,4)+evidence+dot(...p.eye);
}

function shaft([x,y],[u,v],w,c=teal,crest=0) {
  const n = Math.hypot(u-x,v-y);
  return place(x,y,Math.atan2(x-u,v-y)*180/Math.PI,1,fossil(`M${-w-crest} 6Q${-w} -10 ${w} -3
    Q${w+4} 5 ${w*.6} 13Q${w*.36} ${n*.5} ${w*.83} ${n-8}Q${w+4} ${n+9} ${-w} ${n+4}
    Q${-w-3} ${n-1} ${-w*.65} ${n-13}Q${-w*.26} ${n*.54} ${-w*.76} 18Z`,c));
}
const vert = (x,y,a,s,c=gold,tall=0) => place(x,y,a,s,
  fossil(`M-17 6l4-9 10-2 5-${9+tall} 7 1 2 ${10+tall} 8 7-4 8q-15 5-32-1Z`,c)+line('M-11 7q13 4 22-1',c===gold?ochre:blue,2.8));
const ribs = (pts,c=teal) => pts.map(([x,y,h])=>bone(`M${x} ${y}q-18 16 -3 ${h}`,c,5)).join('');
// Danison et al. (2024), OMNH 1123. No centrum; the spine and side projections are broken.
const brokenArch = place(482,354,-7,1.13,
  fossil('M-190-71q-10-18 0-35l15-13 31 4 24 21 21-9 23 5 28 17 16-25 10-30 32 3 18-8 18 15 5 27 18 16 24-12 26 0 15-17 32 6 26 23 9 31-7 24q-25 41-58 65l-12 21 6 25-9 28-24 21-27 4-34-14-23-9-5-28q-5-17-20-18-21-3-25 17l-4 29-33 14-31 4-26-17-17-27 4-33-14-26q-35-23-42-48l8-24Z')
  +fossil('M-170-99q40 10 63 42 18 19 45 12-17 27-47 16-45-20-61-70Zm213 51q55 6 98-48l28 12q-18 30-47 56-36 20-59 4Z',shade)
  +fossil('M-11-120q26 6 40-6-1 57-18 94-8 20-21 23-16-12-17-37 14-35 16-74Z',shade)
  +fossil('M-144 29q23-31 56-27 39 3 56 32-22 17-56 15-39 4-56-20Zm167 3q24-31 60-30 29-2 56 24-19 29-60 23-35-1-56-17Z','#ffe4a1')
  +line('M-161-25q12 11 21 27m23 61q-10 32-30 37m85-45q-19 12-23 41m144-41q17 12 21 37m33-36q8 25 24 33',ochre,4));

// Pei et al. (2022), BNMNH-PV030. The two broad arches are immediately behind the neck.
const papilio = bird({
  c:'#dce7d8',plume:'#b9d0ba',hip:[535,353],eye:[231,251,7],
  body:'M150 274q9-17 36-23l21-18q24-15 52-6 18 8 29 28 25 42 64 50 29 6 69-9 72-23 136-3 32 10 74 31 117 27 247-35-11 25-49 49l22-4q-25 22-57 28l14 1q-29 23-77 20l10 4q-60 14-137-14-52 38-139 39-67 2-130-30-50-24-88-80-21 4-47-9-27 8-48-1-10-5-2-17Z',
  wing:'M375 330q16-15 41-8 37 14 36 44-3 40-41 68l6-21-26 29 4-20-22 23 5-20-25 15 8-18-26 11q10-23 34-43 17-14 6-60Z',
  feathers:'M409 341q18 31-55 79m68-72q19 28-43 74m47-65q11 25-31 65m245-80q94 22 188-16',
  mouth:'M151 280q29 7 60-7',near:[[487,413],[552,466],[506,524]],
  far:[[542,408],[611,464],[591,510]],
}, fossil('M162 270q15-12 37-16l21-20q20-8 40 3l14 20-11 17-27 11-15-5-30 5-28-7Z')
  +hole(231,252,13,11,'#ffe8a9')+hole(195,264,9,4)+line('M207 278q18-18 48-8')
  +fossil('M163 286q27 4 51-7l21 8-8 9-23-6-27 6Z')
  +[[282,271,43],[295,285,42],[310,299,29],[326,305,19],[343,313,10],[362,315,-3]]
    .map(([x,y,a])=>vert(x,y,a,.54)).join('')
  +[384,409].map((x,i)=>place(x,316-i*5,-9,.62,
    fossil('M-16-9q11-5 16 4 7-13 17-10l3 7-6 8 7 7-5 8-15-8-14 10-7-8 6-10Z')
    +line('M0-5v12',ochre,3))).join('')
  +bone('M366 334l43-17m-35 24 24 21-21 21-13 8',teal,6)
  +bone('M516 338l22-6 17 9m-25 1-14 30',teal,7)
  +shaft([535,353],[487,413],9)+shaft([487,414],[552,466],7)+shaft([552,468],[506,519],5)
  +bone('M505 520l-23 8m22-7-34 3m35-5-15-1',teal,4));

// Xu et al. (2012), IVPP V10597. The foot shaft is longer than the femur.
const philo = bird({
  c:'#e7deee',plume:'#cbb8da',hip:[541,350],eye:[237,229,6],
  body:'M149 242q15-13 48-16l23-17q35-15 59 15 14 20 22 44 25 46 69 53 26 3 63-16 77-30 139-1 55 34 105 37 100 11 193-14-14 19-39 30l17-3q-29 24-60 27l14 3q-52 18-86 7l13 7q-71 8-133-20-61 37-145 30-67-5-119-36-38-25-66-81-19 2-43-11-35 7-64-3-15-6-10-15Z',
  wing:'M382 333q16-12 42 2 20 10 27 27 2 34-23 51l-2-18-17 24-1-18-21 23 3-21-23 18 7-19-24 13q5-19 28-37 12-16 4-45Z',
  feathers:'M405 342q20 28-37 60m55-51q9 24-27 55m254-61q72 30 180 8',
  mouth:'M153 250q31 6 66-7',near:[[498,398],[553,452],[501,526]],
  far:[[530,402],[597,454],[582,511]],
}, shaft([541,350],[498,397],11,gold)+shaft([498,398],[553,452],8,gold,9)
  +bone('M501 402q23 29 48 45',gold,4)+shaft([553,453],[501,521],5)
  +line('M548 459l-45 61',blue,2.4)
  +bone('M501 524l-27 7-11-2m38-6-21 0-9-3m32 3-12 12-8 2',teal,4));

// Ősi et al. (2010), MTM V 2008.38.1. Medial view, including the two openings.
const pneumo = place(489,352,-18,.94,
  fossil('M-236-111q30-8 69 13 72 36 164 37 27-2 50-14 23-12 44-4 30 11 36 31 7 21-4 46-10 26 5 53 18 27 28 55 3 18-17 22l-49-6q-37-4-55-28-19-20-20-50l-3-31q-53-2-91-14-99-30-149-72-20-18-8-38Z')
  +fossil('M-218-90q91 54 194 53 43 1 61-11l-15 23q-64 11-134-11-73-20-106-54Z',shade)
  +line('M54-64q-10 26-39 61m108 96q-47-35-53-86')
  +hole(90,-46,11,10)+hole(86,-13,17,16,blue)
  +line('M94-7q-8 9-14 2',teal,3.5));

// Observer views show the flattened ridged face, not an invented root.
const parony = fossil('M374 492q-30-26-13-92 16-58 51-100 59-70 176-118-17 45-61 89-38 40-57 91-23 60-11 126l-25 15-37 1Z')
  +fossil('M374 492q-24-20-13-71 24-95 87-152 64-57 140-87-38 22-87 73-78 76-88 244l-16 5Z',shade)
  +line('M382 478q2-120 107-224m-91 234q12-119 109-225m-87 225q6-75 46-134m-30 133q-1-50 19-96',ochre,4.6);

// Currie, Rigby & Sloan (1990), CMN 343: lower jaw and small, finely serrated crowns.
const rich = fossil('M168 405q28-12 70-15l127-31 64-6 39-15 50 2 34-18 34 5 37-13 50 5 23-10 24 12-9 19 16 17-18 20-30 8q-164 23-306 66-77 23-174 26l-32-7-15-27 12-16Z')
  +fossil('M170 438q69 6 167-17 196-52 370-65l16 9-18 12-26 8q-154 20-306 66-92 26-174 26l-32-7-15-27Z',shade)
  +[[228,400,29],[270,392,28],[315,380,35],[364,367,37],[415,359,39],[469,346,36],[519,340,30],[568,330,29],[618,322,24]]
    .map(([x,y,h])=>fossil(`M${x-8} ${y}q0 ${-h*.54} 21 ${-h}q-10 ${h*.49} -5 ${h*.87}l-4 4Z`)).join('')
  +line('M175 418q87 2 198-32 162-44 316-49m-481 120q67-4 114-18')
  +place(777,264,7,.73,fossil('M-65 91q-14-29 0-72Q-38-65 65-119l-4 13-6 4 1 5-6 3 1 5-7 5 2 5-6 3 1 5-5 3 1 5-5 4 2 5-6 3 2 5-5 4 2 4-5 4 2 5-5 4 2 5-5 4 3 5-5 4 3 5-5 5 3 6-4 4 3 6-4 5 3 6-4 6 4 6-3 6 4 6-4 6 5 7-3 6 5 7q-23 17-55 13Z',teal)
    +line('M-65 76Q-45-36 43-96M-49 86Q-34 14 4-38',blue));

function quadLeg(x,y,f,g,c,w) {
  return dash(`M${x-w} ${y-11}q${w} -23 ${2*w} -12l-2 31 ${f-x+4} ${g-y-32}
    q22 13 14 20-17 10-53 4-10-2-7-9l11-14q4-27 ${x-f-10} ${y-g+32}Z`,c);
}
const bump = (x,y,a,s,c) => place(x,y,a,s,dash('M-23 9q4-11 18-16l8-10q13 1 23 24-22 8-49 2Z',c));
function quad(p,evidence) {
  const far = p.legs.map(([x,y,f,g,w])=>quadLeg(x+29,y-6,f+44,g-14,'#dfd9e7',w-5)).join('');
  return far+dash(p.body,p.c)+p.rows.map(args=>bump(...args,p.plates)).join('')
    +p.legs.map(args=>quadLeg(...args.slice(0,4),p.c,args[4])).join('')
    +evidence+line(p.mouth,edge,3.8)+dot(...p.eye);
}
function plate(x,y,a,s,fill=gold) {
  return place(x,y,a,s,fossil('M-33 8q4-12 18-15L5-19q10 2 18 13l12 12-10 8q-37 10-58-6Z',fill)
    +line('M-26 8Q-6 4 4-14',fill===teal?blue:ochre,3.2));
}
const rosette = (x,y,a,s) => place(x,y,a,s,
  repeat(8,i=>{const t=i*Math.PI/4;return oval(Math.cos(t)*30,Math.sin(t)*24,8+(i%2),6,shade,'stroke-width="2.7"');})
  +fossil('M-17-8q8-10 23-7 14 1 15 11 1 10-13 14-19 6-26-4-4-6 1-14Z')
  +line('M-12 1q8-7 22-5',ochre,2.8));

// Bohlin (1953); Arbour (2014). Low oval back plates; distinct hip rosettes.
const sauroplites = quad({
  c:'#e5dfcc',plates:'#f0e8d5',eye:[172,401],mouth:'M107 428q20 5 43-4',
  body:'M103 418q8-20 42-27 32-9 60 2 39-10 64-38 45-56 115-72 87-27 169-6 71 21 115 64 78 54 206 39-47 43-120 51-68 8-121-16-66 44-157 49-111 8-193-26-37-20-78-19-39 17-78 9-23-1-24-10Z',
  legs:[[293,413,280,523,27],[604,405,601,525,33]],
  rows:[[249,373,-38,.82],[273,351,-35,.9],[307,321,-25,.92],[344,299,-18,.89],[381,286,-14,.84],[421,278,-2,.84],
    [311,366,-29,.84],[355,347,-24,.85],[399,333,-13,.86],[442,323,-4,.88]],
}, [[363,309,-16,.75],[421,295,-7,.83],[479,292,2,.84],[358,376,-20,.8],[420,353,-12,.88],[473,346,-1,.77]]
  .map(args=>plate(...args,teal)).join('')
  +[[536,312,-5,.75],[585,325,11,.83],[626,345,22,.65],[532,355,0,.69],[581,365,10,.76],[622,379,17,.63]]
    .map(args=>rosette(...args)).join(''));

// Tumanova (1983), PIN N 3779/2. A low skull and two six-piece neck half rings.
const shamo = dash('M126 393q13-31 48-47 34-29 81-40 41-22 86-17 50-14 86-4l55 23q56-17 101-32 67-20 143-9 55 7 96 53l12 51-40 46-58 22q-75 13-149-8-52-15-91-7l-58 16q-69 44-171 35-70-7-118-39-37-12-21-39Z','#e3e6d8')
  +fossil('M141 399q10-21 51-36 23-24 59-35l46-21 52 1 44-8q31 2 54 15l18 16q24 2 31 15 6 15-6 23l-25 4 9 17-18 21-36 9-41-7-55 12-85 18-75-4q-32-6-23-40Z')
  +fossil('M152 421q23 7 41-4l69-2 87-10 67-19 38-5 13 15-23 21-43-4-99 24-64 13-54-5Z',shade)
  +hole(368,352,23,18,'#ffe8a9')+hole(190,390,15,8)+dot(365,351,7)
  +line('M145 415q25 10 65-3 36 4 65-8m-38-43q40 5 75-22m96 3q15-15 37-13m-158 61 37-15')
  +[0,1].map(row=>repeat(6,i=>{
    const x=480+row*104+Math.sin(i/5*Math.PI*.69)*74, y=307-row*14+i*23;
    return place(x,y,-41+i*13,.98,fossil('M-20-14q22-13 37-2l5 19-16 13-23-3-8-14Z',teal)
      +line('M-14 2q14 3 22-12',blue,3));
  })).join('');

// Wang et al. (2020); Zheng et al. (2021), ZJZ-183. Affinity is disputed.
const sinank = place(479,365,-9,1.02,
  fossil('M-253-29l24-11 21 5 28-13 48 1q60 5 108-22 54-22 117-30l67-10 36 14 19 27 29 9 1 24-17 14 12 16-24 21-31 2-25 21q-65 35-104 11l-31-16-21-25-23 9-23 24-27-4-8-25-24-8q-77 8-123-15l-32-12-22-20 6-15Z')
  +fossil('M-243-17q111 47 201 11 25 9 33 30l-23 24-27-4-8-25-24-8q-77 8-123-15l-32-12Z',shade)
  +line('M-211-23q91 31 190-11 74-35 163-47m-137 97q60 36 135-2 46-27 73-30m-211 3q18-25 54-24m-155 19q32-2 57-14'));

// Yang et al. (2013), GSDM 00021. The shield is a partial patch of irregular fused plates.
const tao = quad({
  c:'#d8e6e7',plates:'#e7eff2',eye:[163,414],mouth:'M105 439q24 4 40-5',
  body:'M97 431q6-19 37-26 40-13 64 2 36-8 56-37 56-55 120-68 104-24 182-6 58 12 102 51 93 39 225 13-29 38-93 58-76 24-153 4-53 49-152 55-88 6-173-14-51-14-76-33-23 3-41 15-48 16-81 5-21-3-17-19Z',
  legs:[[281,420,262,527,26],[600,414,607,526,30]],
  rows:[[265,354,-44,1.14],[313,329,-32,1.2],[367,308,-23,1.09],[421,297,-12,.98],[472,292,-3,.87],
    [301,378,-28,.85],[347,358,-18,.8],[392,345,-11,.87],[435,333,-9,.74],[333,404,-24,.65]],
}, fossil('M488 336l19-10 14-17 28 1 14-9 23 2 12 11 24 0 12 14 26 6 6 14-14 12-16-2-15 18-25-5-10 13-24-9-19 7-19-12-22 0-6-16-13-5Z')
  +[[523,334,-17,.36],[553,321,-8,.42],[592,325,12,.59],[626,343,14,.4],[543,356,-9,.5],[585,354,4,.3],[612,368,8,.3]].map(args=>plate(...args,shade)).join('')
  +[ [569,335],[519,349],[564,365],[634,352],[605,339],[576,315],[552,340] ].map(([x,y])=>hole(x,y,4,3,'#ffe0a3')).join('')
  +fossil('M543 413q9-24 37-26l38 5 31-8 6 10-8 12-31 2-11 11-19-6-28 11Z',teal)
  +line('M554 411q16-19 36-13 15 5 40-2',blue,3.6)
  +ribs([[418,357,63],[450,352,70],[481,354,59]])+vert(720,402,4,.68,teal));

// Parsons & Parsons (2009), MOR 1073. The front of the snout and lower jaw are inferred.
const tatanka = quad({
  c:'#e8d9da',plates:'#f3e5e5',eye:[201,366],mouth:'M94 423q27 12 71 0',
  body:'M93 412q4-24 29-30 20-34 55-48 38-14 65 6l40 16q41-46 97-60 90-20 166-6 63 10 116 56 63 65 200 86-58 21-133 8-58-7-99-34-62 48-151 54-117 8-198-30-33-16-64-14-40 26-93 26-30 0-30-30Z',
  legs:[[310,416,301,526,29],[598,398,588,522,36]],
  rows:[[297,342,-42,.79],[346,316,-22,.91],[398,299,-14,.91],[449,289,-4,.89],[502,290,3,.94],[556,301,13,.87],[607,322,23,.87],
    [379,354,-13,.92],[428,340,-9,.89],[482,333,3,.75],[535,339,9,.82],[579,354,18,.73]],
}, fossil('M125 402l8-23 19-14q17-27 41-31l20 1 11-8 11 7 16 0 7 11 15 7-6 19-15 18-28 4-23 10-28-8-25 16Z')
  +fossil('M226 335l11-12 15 6 8 17 8 4-2 12-11 8-9-14Z',shade)
  +hole(200,368,15,13,'#ffe7a9')+line('M136 393q25 1 49-12m26-36q17-5 33 10')
  +place(343,352,-28,.78,fossil('M-49 10q7-14 21-19L1-35q11 1 19 20L42 3 30 19q-38 18-79-9Z',teal)
    +line('M-39 9Q0 3 3-28m-22 45q24 3 48-5',blue))
  +ribs([[401,365,62],[433,358,68]]));

// Dong (1993), IVPP V10614. No preserved tail tip, so no club is drawn.
const tianchi = quad({
  c:'#dce5d3',plates:'#e9efdf',eye:[170,390],mouth:'M114 413q22 6 52-5',
  body:'M110 407q6-14 35-22 24-16 55-10 26 4 53-10 81-60 153-66 82-11 148 11 47 18 89 47 103 41 236 25-72 44-163 46-48-1-94-18-69 36-157 37-102 3-189-28-40-14-75 3-21 10-57 6-29-4-34-21Z',
  legs:[[291,400,269,520,21],[577,399,582,524,28]],
  rows:[[255,353,-27,.55],[281,335,-20,.67],[319,319,-19,.66],[354,307,-13,.63],[391,299,-8,.72],[432,295,0,.67],
    [469,298,9,.73],[507,305,10,.64],[544,317,15,.63],[581,334,22,.6],[609,351,23,.6],
    [300,381,-22,.68],[341,363,-12,.68],[391,351,-10,.67],[446,346,1,.73],[498,352,11,.7],[542,370,18,.69]],
}, fossil('M142 393l15-8 16-8 10 3-6 8-19 6-13 9Z')
  +fossil('M179 401l11-14 14 3 4 7-11 9-14 3Z')
  +repeat(5,i=>vert(206+i*15,403-i*6,-23,.38))
  +repeat(6,i=>vert(284+i*24,375-i*7,-15,.49))
  +repeat(7,i=>vert(426+i*15,333+i*.85,5,.43))
  +repeat(3,i=>vert(631+i*21,382+i*5,10,.46))
  +[[319,344,-22,.43],[363,331,-18,.49],[413,319,-10,.5],[464,317,3,.47],[517,328,12,.44],[561,347,18,.44]].map(args=>plate(...args,teal)).join('')
  +shaft([288,416],[278,453],7)+shaft([577,417],[567,451],8)+shaft([579,466],[583,502],6));

// Arbour, Currie & Badamgarav (2014), MPC D-100/1388. The beak and lower jaw are not preserved.
const zara = dash('M128 405q7-32 42-47 49-15 90-51 69-59 154-60 55 0 105 16l155-93q8 36-25 93-12 17-8 37 12 12 24 34l47 42-32 26 9 51q-34 10-79-15-69 37-169 41-139 4-231-49-56 11-86-6-13-7 4-19Z','#e6dde9')
  +fossil('M222 393q30-14 54-43 49-54 111-77 61-22 116-3l43-9 85-54q25-15 42-36-1 50-38 101l-11 19q19 23 17 51l48 50q-26 2-42-1l-9 36q-29-15-48-41-49 34-100 37-64 5-98-11l-74 5-26-10-34 13-17-11Z')
  +fossil('M539 280q68-56 134-109-7 29-25 46-45 42-92 70Z','#ffe6a7')
  +fossil('M550 300q29-15 82-76-12 39-39 63l29-12q-18 37-45 50Z',shade)
  +fossil('M576 363q21-5 64-21l49 50q-25 5-42-1l-9 36q-34-17-62-64Z',shade)
  +line('M585 372q17 20 32 24m-7-143 20-15m-26 29 27-15m-22 26 17-9m-39 36 13-10',ochre,4)
  +hole(453,333,35,27,'#ffe6a7')+dot(445,332,11)
  +[[494,303,13,10],[523,301,12,9],[543,315,11,10],[512,325,15,10],[497,347,11,10],[526,350,10,11],
    [557,338,12,9],[550,362,9,9],[519,373,12,10],[493,382,10,7],[544,388,9,6],[570,352,8,6],[566,376,7,6]].map(([x,y,w,h],i)=>
      fossil(`M${x-w} ${y-3}l${w*.7} ${-h} ${w} 3 ${w*.5} ${h} ${-w*.65} ${h} ${-w} 0Z`,i%3===0?shade:'#ffe4a3')).join('')
  +line('M129 411q51 15 95-6m29-13q37-8 76-43m-3 39q35-10 62-29m-30-52q39-20 80-19',edge,4);

// Thulborn (1973) and Rauhut (2001): G1 lower tooth with a damaged crown.
const phyllodon = place(481,362,-10,1.54,
  fossil('M-49 90q-20-12-26-46l-9-22 5-19 9-13 3-18 11 11 4-33 13 16 4-37 11 15 4-33 11 12 7-27 12 2 7-9 13 13 2 20 10-12 10 17-1 21 11-6 6 17-4 16 10-4 7 23-3 24 7 21q-2 43-25 56-33 15-73 9Z')
  +fossil('M-49 90q-14-11-20-23 52 21 129-9-5 24-22 34-33 15-73 9Z',shade)
  +line('M-53 55q-9-20-4-48m14 51q-1-25 9-45m14 37q2-51 16-92m29 81q16-29 14-49m15 52q11-23 9-38',ochre,3.2));

// Kurzanov & Tumanova (1978); Parish & Barrett (2004), PIN 3780/2.
const amto = place(470,368,-7,1.17,
  fossil('M-224-27l29-15 31 2 18-21 41-3 40-27 45 9 31-13 30 7 31-11 48 20 25-4 35 21 18 4 10 23 26 10-13 21 20 16-24 18 2 19-35 7-19 18-30-5-20 30-37-3-11-14-33 1-36-21-31 8-23-24-43 5-13-21-42-8-9-18-26-14Z')
  +fossil('M-194 8q35-33 111-39 51 0 103 10 58 11 115-9l61 10 32 34-12 9-1 19-35 7-19 18-30-5-20 30-37-3-11-14-33 1-36-21-31 8-23-24-43 5-13-21-42-8-9-18Z',shade)
  +fossil('M-32 33Q10 16 47 30q24 9 30 24 2 25-26 39-25 13-55 0-30-8-30-36Z')
  +path('M-66 12q21-31 59-34 44-7 73 16 18 14 9 29-23 6-48-3-38-12-66 6Z',ochre,'stroke-width="3.4"')
  +hole(-105,5,19,10)+hole(116,21,15,9)+hole(145,4,9,6)
  +line('M-179-9q63-26 143-40 43-7 104-4m-216 71q28 21 64 16m177 23q13-16 45-18M-16 51q38-18 73 4'));

// Dong (1997), IVPP V11117 (1–2): front tooth 7 mm, cheek tooth 3.7 mm.
const siluo = place(360,351,-12,1.18,
  fossil('M-33 122q-12-20-6-58l8-40-7-24q-4-20 11-61 14-40 45-64l13-8 9 7-2 26q-3 35-10 55L19-13 9 14 7 60q-4 44-20 64Z')
  +fossil('M-31 24q18 2 40-10L7 60q-4 44-20 64l-20-2q-12-20-6-58Z',shade)
  +line('M-22 6Q-4-53 28-113m-39 124Q12-23 25-60m-53 103q-9 37-1 65'))
  +place(596,390,14,1.18,
    fossil('M-29 45l-8-14-13-8-4-15-13-7 4-12-4-14 14-7 5-14 12-4 12-13 14 2 11-15 16 9 15 0 5 14 17 6-4 13 12 11-7 13 9 10q-8 17-35 29l-8 22-23 5Z',teal)
    +line('M-28 39q-14-27-23-57m34 54q5-33 20-89m1 93q17-42 30-65m-13 61q22-15 28-30',blue,3.7));

// Thulborn (1973): one of the crowns; the enlarged basal denticles flank smaller ones.
const trim = place(481,365,4,1.8,
  fossil('M-60 53q-13-4-18-14L-104 4l27 7-3-24 11 1 0-14 12 1 2-14 13-1 4-14 13-2L-9-89l14-9 15 11 9 22 12 6 2 14 13 1 2 14 12 1 1 14 13 1-2 17 22-14-13 39q-9 13-27 23-27 14-52 14-39 0-72-12Z')
  +fossil('M-60 53q31 2 68 2 44-6 78-27-9 13-17 19-29 18-57 18-39 0-72-12Z',shade)
  +line('M-81 24q18 18 42 22m88-1q21-7 34-29M-9-70q10-12 17-10','#a67749',3));

// Allain et al. (2014), NHMUK PV R181. Anterior cervical fragment, no complete neck.
const theco = place(484,355,-10,1.39,
  fossil('M-127 85q-15-26-14-58l-14-24 7-28 13-18 4-23 24-24 32-20 19 6 16-3 25 13 21-2 19 11 29 1 21 15 23 0 15 12 16-4 14 22-9 22 14 24-13 21 7 21-15 23-24-6-22 11-31 1-40 17-34-3-26 9-23-12-21 6Z')
  +fossil('M-127 85q-12-20-11-51l16-21q34-5 76 7l15 18-6 37-26 20-34-3-26 9Z',shade)
  +fossil('M-131-40q26-32 72-52l24 21-15 21q-39-13-65 17Z','#ffe7a5')
  +path('M-117 9q-9-18 1-36 13-16 36-10 18 7 19 24 3 11-9 27-24-5-47-5Z','#fff3d8','stroke-width="4.2"')
  +hole(-31,-25,11,8)+hole(38,42,15,7)
  +line('M-29 44q35-18 66-22 37-4 68-24m-124 73q54-16 109-19m-159-98q29-2 57 16 39 23 73 12',ochre,4.2));

// Allain et al. (2014), NHMUK PV R2559. Three damaged left metatarsals.
const valdo = place(480,346,-26,.86,
  fossil('M-100-165l18 4 14-8 19 14-9 38q-20 65-15 127 0 37 15 78l14 22-10 19-18-3-10 9-22-5-11-22q11-23 12-53 2-44-5-99-9-60 8-121Z')
  +fossil('M-42-157l18-11 13 9 19-8 15 18-7 26q-8 36-7 78-1 76 12 162l-6 21-20-5-15 13-17-5-6-25q12-69 8-127-1-66-9-114Z')
  +fossil('M26-150l17-10 13 12 19-6 16 11-5 33q-19 52-14 111 3 47 13 77l17 25-12 16-22 1-15 10-18-14-10-20q12-53 6-104-4-53-14-88Z')
  +line('M-91-144q-17 94 3 196m5 12q6 38 21 46m42-246q2 46 5 91 8 91 2 158m62-239q-12 56-6 115 8 88 20 111'
    +'m-143-15q9-13 21-10m44 16q12-14 26-10m46-15q15-12 25-9'));

const drawings = {
  saurophaganax:['d4-28','Saurophaganax',brokenArch,['Part of one back bone'],'This piece may come from a long-necked dinosaur.'],
  papiliovenator:['d4-28','Papiliovenator',papilio,['Skull and spine bones','Arm, hip and leg bones']],
  paronychodon:['d4-28','Paronychodon',parony,['Curved tooth with ridges'],'This tiny tooth is drawn much bigger.'],
  philovenator:['d4-28','Philovenator',philo,['Thigh and shin bones','Long foot bones']],
  pneumatoraptor:['d4-28','Pneumatoraptor',pneumo,['Left shoulder bones'],'The larger hole leads to a hollow space.'],
  richardoestesia:['d4-29','Richardoestesia',rich,['Lower jaw with teeth','Tiny bumps on a tooth'],'One tooth is drawn bigger to show its edge.'],
  sauroplites:['d5-28','Sauroplites',sauroplites,['Rings of hip armor','Long back plates']],
  shamosaurus:['d5-28','Shamosaurus',shamo,['Low skull and jaw','Two neck armor bands']],
  sinankylosaurus:['d5-28','Sinankylosaurus',sinank,['Most of the right hip bone'],'This bone does not tell us if it wore armor.'],
  taohelong:['d5-28','Taohelong',tao,['Bony shield over the hips','Hip, ribs and tail bone']],
  tatankacephalus:['d5-28','Tatankacephalus',tatanka,['Rounded skull','Cone-shaped armor and ribs']],
  tianchisaurus:['d5-28','Tianchisaurus',tianchi,['Skull, spine and leg pieces','Armor plates']],
  zaraapelta:['d5-28','Zaraapelta',zara,['Horned skull with bony tiles']],
  phyllodon:['d6-27','Phyllodon',phyllodon,['Tiny broken tooth'],'This little tooth came from the lower jaw.'],
  amtosaurus:['d6-27','Amtosaurus',amto,['Part of the braincase'],'This piece held part of the brain.'],
  siluosaurus:['d6-27','Siluosaurus',siluo,['Front tooth','Cheek tooth'],'Both teeth are drawn much bigger.'],
  trimucrodon:['d6-27','Trimucrodon',trim,['Tooth with two big points'],'Two points near the base are bigger than the others.'],
  thecocoelurus:['d6-27','Thecocoelurus',theco,['Front of one neck bone'],'The rest of this neck bone is missing.'],
  valdoraptor:['d6-27','Valdoraptor',valdo,['Three long bones from the left foot'],'Both ends of the fossil are damaged.'],
};

const image = id => `images/topics/${id}-last.png`;

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir),'package.json'))('playwright');
  const browser = await chromium.launch({ downloadsPath: at('images','topics') });
  try {
    const page = await browser.newPage({viewport:{width:960,height:720}});
    for (const [id,[,name,art,keys,caption]] of Object.entries(drawings)) {
      await page.setContent('<style>body{margin:0}</style>'+card(name,art,keys,caption));
      const overflow = await page.locator('svg text').evaluateAll(els=>els.filter(el=>{
        const b=el.getBBox(), limit=el.getAttribute('y')==='633' && el.getAttribute('x')==='123' && els.length===4 ? 475 : 878;
        return b.x+b.width>limit;
      }).map(el=>el.textContent));
      const box = await page.locator('#art').boundingBox();
      if (overflow.length || !box || box.x<55 || box.x+box.width>905 || box.y<150 || box.y+box.height>550)
        throw new Error(`Artwork or text outside card: ${id} ${overflow.join('; ')} ${JSON.stringify(box)}`);
      writeText(at(image(id)),await page.screenshot());
    }
    if (sheet) {
      const cell=300, gap=14, columns=5, rows=Math.ceil(Object.keys(drawings).length/columns);
      await page.setViewportSize({width:columns*(cell+gap)+gap,height:rows*(cell*.75+gap)+gap});
      await page.setContent(`<style>body{margin:0;padding:${gap}px;background:white;display:grid;gap:${gap}px;grid-template-columns:repeat(${columns},${cell}px)}img{width:${cell}px;height:${cell*.75}px}</style>`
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
if (!mode) throw new Error('Usage: node scripts\\topic-art-last.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode==='--publish') publish();
else await render(mode,sheet);
