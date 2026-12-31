import { createRequire } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3', far = '#e0d7e5';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x,y,rx,ry,fill,attrs='') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const text = (x,y,t,size,weight) => `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${t}</text>`;
const dash = (d,c) => path(d,c,`stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d,c=gold) => path(d,c,'stroke-width="4.5"');
const line = (d,c='#8a6442',w=4) => path(d,'none',`stroke="${c}" stroke-width="${w}"`);
const dot = (x,y,r=5,c=edge) => oval(x,y,r,r,c,'stroke="none"');
const place = (x,y,a,s,art) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;
const strokeBone = (d,c,w=8) => line(d,ink,w+4) + line(d,c,w);

function card(name, art, keys, caption = 'Bright colors show fossils. Dashes show a possible shape.') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
    <rect width="960" height="720" fill="url(#paper)"/>
    ${text(63,88,name,58,800)}${text(66,136,caption,28,540)}
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      ${oval(478,552,331,12,'#e8e0ef','stroke="none"')}${art}
      <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
      ${keys.map((key,i) => {
        const x = [100,492][i];
        return oval(x,624,11,11,[gold,teal][i],'stroke-width="3.5"') + text(x+23,633,key,keys.length===1 ? 29 : 26,720);
      }).join('')}
    </g></svg>`;
}

function leg([[x,y],[k,l],[a,b],[u,v]], w, c) {
  return dash(`M${x-w} ${y-9}Q${k-w-8} ${l-21} ${k-13} ${l+5}L${a-8} ${b+5}L${u-9} ${v-3}
    Q${u-33} ${v} ${u-39} ${v+10}Q${u-34} ${v+16} ${u-7} ${v+12}
    Q${u+15} ${v+14} ${u+16} ${v+4}L${a+8} ${b}L${k+14} ${l}
    Q${x+w+18} ${y+19} ${x+w} ${y-3}Q${x+2} ${y-22} ${x-w} ${y-9}Z`,c);
}

function arm([[x,y],[e,f],[u,v]], c, hand) {
  const fingers = hand === 'two' ? 'q-4 5-12 2l-10-9-2 8q-6 4-9-3l1-12'
    : hand === 'thumb' ? 'q-6 8-15 5l-16-8-1 8-11 3 1-14'
    : 'q-5 5-13 2l-13-6-6 5-7-2 8-15';
  return dash(`M${x-11} ${y-10}q19-7 29 8L${e+12} ${f}l${u-e} ${v-f}${fingers}
    L${e-10} ${f+3}Z`,c);
}

function bone([x,y],[u,v],w,c=gold) {
  const n = Math.hypot(u-x,v-y);
  return place(x,y,Math.atan2(x-u,v-y)*180/Math.PI,1,
    fossil(`M${-w} 4q${w} -10 ${2*w} -4q4 6 ${-w*.26} 15Q${w*.35} ${n*.5} ${w*.6} ${n-12}
      q${w*.65} 15 ${w*.4} 16q${-w} 7 ${-2*w} 0q-4-4 ${w*.35}-16Q${-w*.3} ${n*.5} ${-w*.7} 15q-4-5 ${-w*.3}-11Z`,c));
}

function vertebra(x,y,s,a,c,tall=0) {
  return place(x,y,a,s,fossil(`M-15 1l4-9 8-2 4 ${-7-tall} 7 1 2 ${11+tall} 5 5q6 8-3 12l-25 0q-8-3-2-14Z`,c)
    + line('M-11 5q10 5 22 0',c===teal ? '#347985' : '#a87643',2.7));
}
const row = (pts,c=gold) => pts.map(([x,y,s=.54,a=0,t=0])=>vertebra(x,y,s,a,c,t)).join('');

function hip([x,y],c=gold) {
  return place(x,y-16,6,.87,fossil('M-43-6q17-19 48-17l35 9 11 11-15 6-22-2-9 17-14-1-10-13-24 4Z',c)
    + line('M-28-7q30-10 62-2',c===teal ? '#347985' : '#a87643',3)
    + strokeBone('M-16 3l-17 31m42-29 20 30',c,6));
}

function bonesLeg([h,k,a,u], c, {w=11, thigh=true, shin=true, foot=true}={}) {
  const pair = shin ? bone(k,a,w*.68,c) : '';
  return (thigh ? bone(h,k,w,c) : '') + pair
    + (foot ? strokeBone(`M${a[0]} ${a[1]}l${u[0]-a[0]} ${u[1]-a[1]+4}m-2 0-21 4m22-4-11 8`,c,5) : '');
}

function bonesArm([s,e,h],c,{hand=false}={}) {
  return bone(s,e,7,c) + bone(e,h,5,c)
    + (hand ? strokeBone(`M${h[0]} ${h[1]}l-7 9m8-9-1 12`,c,4) : '');
}

const skull = (x,y,s,a=0,c=gold) => place(x,y,a,s,
  fossil('M-66 5l9-17 34-6 22-16 35 2 21 15 5 21-16 21-27 3-28-8-41 2Z',c)
  + fossil('M-58 24l42-2 32 8 36-9-7 13-29 6-29-5-37-1Z',c)
  + oval(22,-9,14,10,'#8b664e','stroke-width="2.4"') + line('M-48 5l29-4 16 7'));

function animal(p, evidence) {
  const [x,y] = p.hip, h1 = [x-5,y], h2 = [x+7,y-5];
  const near = [h1,...p.feet[0]], off = [h2,...p.feet[1]];
  const arms = p.arms;
  const w = p.w;
  const art = place(p.x??0,p.y??0,0,p.s??1,
    arm(arms[1],far,p.hand) + leg(off,w-6,far) + dash(p.body,p.c) + arm(arms[0],p.c,p.hand)
    + leg(near,w,p.c) + line(p.mouth,edge,3.6) + dot(...p.eye)
    + evidence({near,off,arms,center:p.hip}));
  return p.right ? `<g transform="translate(${width} 0) scale(-1 1)">${art}</g>` : art;
}

function longneck({head:[x,y], hip:[h,j], c, feet, tail=[910,343], hand='thumb', shoulders=0, w=31, ...size}) {
  const [t,z] = tail, sx=h-213, sy=j+13+shoulders;
  const body = `M${x} ${y+16}q6-18 27-20 29-13 48 1
    C${x+116} ${y+2} ${sx-66} ${j-49} ${sx} ${j-39}
    C${sx+79} ${j-57} ${h-43} ${j-70} ${h+13} ${j-48}
    C${h+119} ${j-24} ${t-81} ${z+34} ${t} ${z}
    C${t-49} ${z+58} ${h+142} ${j+69} ${h+91} ${j+37}
    C${h+47} ${j+112} ${h-98} ${j+116} ${sx-32} ${j+39}
    C${sx-85} ${j-22} ${x+98} ${y+42} ${x+61} ${y+34}
    Q${x+32} ${y+45} ${x+8} ${y+34}Q${x-5} ${y+30} ${x} ${y+16}Z`;
  return {body,c,hip:[h,j],eye:[x+53,y+12],mouth:`M${x+2} ${y+25}q21 5 44-3`,feet,w,hand,
    arms:[[[sx,sy],[sx-5,sy+51],[sx-35,sy+75]],[[sx+35,sy-17],[sx+32,sy+35],[sx+10,sy+55]]],...size};
}

const trini = {
  c:'#d8e6da', hip:[534,351], eye:[235,286], mouth:'M140 302q29 7 59-3', w:23,right:true,
  body:'M138 290q9-17 46-18 30-17 56-11 25 5 43 31 27 39 70 46 32 1 68-19 69-34 130-19 42 12 93 40 125 57 250 9-44 45-115 58-76 16-152-19-54 40-123 46-100 6-159-36-36-25-98-77-36 9-68 2-26 1-41-7Z',
  feet:[[[497,419],[532,477],[499,521]],[[527,418],[581,476],[572,510]]],
  arms:[[[350,365],[369,405],[341,427]],[[382,358],[402,392],[380,414]]],
};
const valdo = {
  c:'#e8dec5',hip:[539,343],eye:[200,258],mouth:'M115 281q34 7 61-4',w:25,
  body:'M114 271q17-17 52-16 29-20 54-13 27 7 44 38 31 44 73 50 40 3 76-22 59-39 122-24 46 8 103 41 114 65 271 38-59 38-128 43-82 8-155-26-55 38-118 47-91 6-157-23-55-28-103-88-22-22-47-27-31 12-76 2-23-6-11-20Z',
  feet:[[[502,410],[541,467],[509,525]],[[556,418],[598,471],[580,511]]],
  arms:[[[340,359],[364,396],[331,421]],[[375,352],[389,386],[370,406]]],
};
const yung = {
  c:'#d5e5e6',hip:[590,352],eye:[256,276],mouth:'M103 301q39 8 87-1',w:36,
  body:'M102 284q17-16 72-16 24-7 50-18 32-13 60 6 19 14 46 48 36 32 79 17 65-34 132-32 77-2 133 37 109 70 241 29-38 40-111 61-81 22-151-13-54 53-145 56-95 5-157-49-56-52-108-86-54 9-132-6-22-6-9-34Z',
  feet:[[[545,429],[577,479],[549,524]],[[592,430],[624,479],[606,510]]],
  arms:[[[371,377],[387,427],[358,476]],[[408,367],[425,410],[404,453]]],
};

const aristo = longneck({head:[145,204],hip:[567,358],c:'#eadcc9',tail:[906,325],
  feet:[[[525,436],[560,480],[537,526]],[[570,433],[614,475],[598,509]]]});
const gypo = longneck({head:[137,239],hip:[567,354],c:'#dce7d1',tail:[906,365],s:.94,x:24,y:28,w:29,right:true,
  feet:[[[527,426],[565,479],[543,527]],[[568,428],[615,468],[605,510]]]});
const panty = longneck({head:[139,203],hip:[563,354],c:'#e2dced',tail:[915,300],s:.86,x:58,y:70,w:27,
  feet:[[[517,426],[548,480],[524,527]],[[573,425],[620,475],[598,513]]]});
const drom = longneck({head:[110,263],hip:[575,352],c:'#d7e5e6',tail:[906,322],w:27,right:true,
  feet:[[[525,430],[553,479],[526,526]],[[588,425],[622,469],[612,511]]]});
const gress = longneck({head:[120,217],hip:[600,361],c:'#e8dccb',tail:[922,353],w:34,
  feet:[[[548,440],[583,486],[550,525]],[[604,438],[645,474],[625,514]]]});
const gry = longneck({head:[117,192],hip:[584,344],c:'#d9e7de',tail:[911,372],w:32,right:true,
  feet:[[[534,424],[564,478],[539,526]],[[588,418],[640,469],[612,511]]]});
const pachy = longneck({head:[106,228],hip:[605,351],c:'#dcdfee',tail:[926,306],w:36,
  feet:[[[573,429],[610,476],[577,527]],[[603,429],[648,476],[637,513]]]});
const chile = {
  c:'#d6e7db', hip:[566,350], eye:[214,270], mouth:'M157 294q27 4 53-5', w:32, hand:'two',
  body:'M152 284q14-19 40-18 23-22 50-14 23 7 30 28 21 44 75 53 38-5 77-27 66-32 120-18 62 16 122 44 113 50 241 13-45 43-132 53-77 9-141-17-54 61-133 62-82 3-157-40-46-28-100-94-46 5-68-3-34-3-24-22Z',
  feet:[[[519,424],[550,472],[523,524]],[[566,426],[618,476],[599,512]]],
  arms:[[[345,360],[366,394],[341,422]],[[381,353],[403,386],[385,411]]],
};

function tail45() {
  return Array.from({length:45},(_,i)=>{
    const x=588+i*6.58, t=i/44;
    const y=344+39*Math.sin(t*Math.PI*.86);
    const h=4+11*(1-t);
    return path(`M${x} ${y}l2-3 2 ${-h+3} 1.5 1-1 ${h-4} 1.2 3-1.3 4-4.2 0Z`,teal,'stroke="#39727c" stroke-width="1.2"');
  }).join('');
}

const drawings = {
  // Bandeira et al. (2024), NHM-PV R.3424: distal half of a left femur.
  tietasaura:['d5-20','Tietasaura','Knee end of the left thigh bone',['Knee end of one thigh bone'],()=>
    place(479,351,19,1,fossil('M-58-121l26 9 23-17 28 9 25-9 15 16q-8 37 5 75 12 32 35 61 28 41 0 83-25 35-70 28L2 110l-25 30q-49 12-74-17-27-28-12-67 20-46 37-83 17-37 14-94Z')
      + fossil('M-104 71q27-50 68-27 18 12 38 66l-25 30q-49 12-74-17-22-22-7-52Zm118 11q20-55 67-40 36 23 18 64-25 35-70 28L2 110Z','#edb657')
      + line('M-35-96q4 60-23 106m80-103Q13-36 53 18m-81 42Q-61 48-85 77m126-15q29-19 47 7')),
    'Only the knee end of its thigh bone is known.'],
  // Coria et al. (2013), MLP-III-1-1: scapulacoracoid, vertebrae, pelvis and hind limb.
  trinisaura:['d5-20','Trinisaura','Pointed shoulder, partial spine, hip and hind leg',['Shoulder and hip','Spine and hind leg'],()=>
    animal(trini,({near,center})=>hip(center)+fossil('M348 360q12-15 38-19l26-9-7 13-25 9-15 16-13 3Z')
      +row([[419,346],[443,336,.55,-10],[466,331,.55,-9],[597,352,.47,17],[622,361,.43,16]],teal)
      +bonesLeg(near,teal,{w:9}))],
  // Barrett (2016), IWCMS 2013.175: rear trunk, pelvis, tail and both hind limbs.
  valdosaurus:['d5-20','Valdosaurus','Nearly complete tail, hips and both hind legs',['Hip and hind legs','Long row of tail bones'],()=>
    animal(valdo,({near,off,center})=>bonesLeg(off,gold,{w:9,foot:false})+hip(center)+bonesLeg(near,gold,{foot:false})
      +row([[438,326],[461,316],[484,312],[507,311],[530,314],[553,319]],teal)+tail45())],
  // Wang et al. (2013), SXMG V 00001: no snout, no complete leg.
  yunganglong:['d5-21','Yunganglong','Rear of skull, spine and broken hind leg bones',['Back of the skull','Spine, hip and leg pieces'],()=>
    animal(yung,({near,off})=>fossil('M248 271l14-9 14 4 10 12 3 13-11 4-6 13-11-2-1-9-11-1-7-11Z')
      +line('M253 281q11-6 22 5')
      +row([[328,334,.56,23],[355,348,.56,10],[497,324,.53],[656,347,.57,19],[712,370,.45,12]],teal)
      +strokeBone('M574 384l-17 17m32-17-18 22',teal,6)
      +bone([556,403],near[1],10,teal)+bone(off[1],[605,451],8,teal)+bone([568,463],near[2],7,teal))],
  // Ruiz-Omeñaca et al. (2007), NHMUK PV R 1993; the tentatively referred tibia is omitted.
  callovosaurus:['d5-21','Callovosaurus','Nearly complete left thigh bone',['One left thigh bone'],()=>
    place(480,358,8,1,fossil('M-272-55q7-22 47-27 25-26 58-19 30 9 29 30 55-1 88 20 29 10 73 6l11-39 28-8 15 28-8 18q65 14 141 1 46-15 72 14 18 22 4 44-11 16-46 20-86-12-162-6L-24 2q-61-10-119-14-73 28-112 5-28-13-17-48Z')
      +fossil('M-272-55q9-21 47-27 28 11 52 42l30 28q-73 28-112 5-28-13-17-48Z','#edb657')
      +line('M-253-57q23-11 50 3m29-11q55 6 112 26m-41 14q105 0 180 17 80 18 152 5m30-29q20 15 5 30')),
    'This thigh bone is about 28 centimeters long.'],
  // Prieto-Márquez & Sellés (2023), MCD-8734: left fourth metatarsal.
  calvarius:['d5-21','Calvarius','Long slender fourth metatarsal',['One long foot bone'],()=>
    place(478,372,-15,1,fossil('M-275-31l35-14q26-3 52 14 77 14 185 8 127 1 190-10 36-12 64-7l21 17 7 29-12 18-39 5-33-16q-75-4-148-1L-105 5l-80-3-40 13-35-8-20-18Z')
      +fossil('M-275-31l35-14q24-4 52 14l-11 20-26 26-35-8-20-18Z','#edb657')
      +line('M-255-28q27-7 47 6m30 0q157 17 337 4m38-8q37-8 57 3m-59 16 40 3')),
    'This thin foot bone is about 15 centimeters long.'],
  // Van Hoepen (1920), TM 130: squashed skeleton with jaws, trunk, tail and both feet.
  aristosaurus:['d6-19','Aristosaurus','Jaw pieces, spine and both hind legs',['Jaws and spine','Hind legs and feet'],()=>
    animal(aristo,({near,off})=>fossil('M151 227l26-6 26 0-3 8-26 4-17 0Z')+fossil('M163 239l24-2 21-6-8 10-23 4Z')
      +row([[263,234,.48,24],[280,246,.5,25],[297,260,.48,28],[414,340,.55,-14],[437,333,.57,-12],[461,326,.57,-12],
        [485,323,.58],[511,322,.58],[535,324,.56],[560,329,.56,7],[611,352,.5,13],[632,359,.48,12],[653,365,.45,12],[673,371,.43,11]])
      +bonesLeg(off,teal,{w:9})+bonesLeg(near,teal))],
  // Broom (1911), G. capensis: selected dorsal and caudal vertebrae, ribs, right leg.
  gyposaurus:['d6-19','Gyposaurus','Ribs, spine and most of the right hind leg',['Spine and ribs','Right hind leg'],()=>
    animal(gypo,({near})=>row([[406,335,.52,-12],[429,329,.54,-11],[451,324,.55,-8],[474,321,.55,-5],[497,321],[522,324],[634,355,.5,23],[655,364,.46,20],[677,373,.43,17]])
      +[420,443,468,492].map((x,i)=>strokeBone(`M${x} ${346-i*4}q-15 19 -4 ${42+i*5}`,gold,6)).join('')
      +bonesLeg(near,teal,{w:10}))],
  // Galton & Kermack (2010), NHMUK PV RUP 24: juvenile skull, neck, shoulders, partial humeri.
  pantydraco:['d6-19','Pantydraco','Juvenile skull, neck and upper arm pieces',['Skull and neck','Shoulder and arm pieces'],()=>
    animal(panty,({arms})=>skull(181,225,.55,-7)
      +row([[229,232,.35,10],[245,237,.36,18],[261,245,.4,28],[278,254,.41,30],[294,267,.43,29],[311,280,.44,23],
        [330,291,.44,14],[349,300,.46,10],[370,305,.45,5],[391,308,.45,0]])
      +fossil('M329 359l14-19 27-7 7 7-8 19-22 13Z',teal)+bone(arms[0][0],[347,386],7,teal)
      +bone(arms[1][0],[381,369],6,teal))],
  // Seeley (1898): name-bearing serrated tooth, not an assigned animal shape.
  picrodon:['d6-19','Picrodon','A small pointed tooth with fine serrations',['One pointed tooth'],()=>
    fossil('M389 483l-7-19 8-10-5-12 10-9-4-11 12-9-3-12 12-8-4-11 15-8-3-12 14-7-1-13 15-6 2-13 17-5 2-12 16-3 4-12 15-1q22-12 51-16-26 30-38 71-17 61-9 109l-18 22-32 13-42 0Z')
    +line('M396 473q64 14 98-28m-73 9q28-92 103-152m-74 144q22-72 45-96m-13 80q-1-21 10-54'),
    'This tiny tooth is drawn much bigger.'],
  // Van Hoepen (1920): partial pelvis, proximal tail, right lower leg and foot.
  dromicosaurus:['d6-19','Dromicosaurus','Hips, front of the tail and lower right leg',['Hip and tail bones','Shin and foot bones'],()=>
    animal(drom,({near})=>strokeBone('M556 352q-7 15-35 43m45-37 43 28',gold,9)
      +row([[620,350,.48,16],[640,358,.48,14],[660,363,.46,10],[679,366,.43,6],[698,367,.43],[716,368,.4]])
      +bonesLeg(near,teal,{thigh:false,w:10})
      +strokeBone('M527 432l31 44',teal,4))],
  // Cooper (1980) selected NHMUK PV R 1625, an incomplete right femur, as the lectotype.
  euskelosaurus:['d6-19','Euskelosaurus','Large broken right thigh bone',['Part of the right thigh bone'],()=>
    place(475,357,-15,1,fossil('M-237-47q10-29 52-39 38-7 64 16 27 12 82 15L19-66l28-29 28 6 1 32q35 16 82 25l51 0 23 16-7 21 15 15-23 28-43 0-21-15q-86-1-143-15l-99-9-49 12-79-7q-29-19-20-61Z')
      +fossil('M-237-47q10-29 52-39 38-7 64 16-17 20-15 43l14 22-15 16-79-7q-29-15-21-51Z','#edb657')
      +line('M-224-37q27-26 67-18m38 6q87 16 146-13l20-22m-154 65q94-16 166 11 70 24 144 18m-83-44q34 16 79 17')),
    'This is the big thigh bone that anchors the name.'],
  // G. ingens Swiss type series, NMB BM: four tail vertebrae, partial sacrum and shins.
  gresslyosaurus:['d6-19','Gresslyosaurus','Four tail bones and lower leg bones',['Four bones from the tail','Lower legs and feet'],()=>
    animal(gress,({near,off})=>row([[650,356,.61,13],[675,364,.57,13],[698,369,.53,12],[720,375,.5,12]])
      +bonesLeg(off,teal,{w:12,thigh:false,foot:false})+bonesLeg(near,teal,{w:12,thigh:false}))],
  // Broom (1911), SAM 3357–59: trunk, pelvis, hind limbs and distinctive hands.
  gryponyx:['d6-20','Gryponyx','Hands with hooked thumb claws, hip and leg bones',['Hands and thumb claws','Spine, hip and legs'],()=>
    animal(gry,({near,off,arms,center})=>hip(center,teal)+bonesLeg(off,teal,{w:9,foot:false})+bonesLeg(near,teal)
      +row([[417,321,.52,-11],[438,315,.54,-11],[460,310,.58,-10],[482,305,.57,-4],[507,305,.59],[532,309,.55,6]],teal)
      +arms.map(([,,[x,y]])=>strokeBone(`M${x+7} ${y-8}l-7 8-9 5m12-7-3 12`,gold,6)
        +place(x-10,y+3,67,.64,fossil('M-8-13q18-1 25 14 4 14-9 28 3-17-16-26Z'))).join(''))],
  // Seeley (1894), AM 455: tibia and fibula, tarsals and portions of the foot.
  hortalotarsus:['d6-20','Hortalotarsus','Lower back leg with ankle and toe bones',['Two lower leg bones','Ankle and toe bones'],()=>
    place(466,354,28,1,bone([-47,-153],[-43,66],25)+bone([-8,-144],[-7,54],11)
      +fossil('M-64 71l16-10 19 5 6 18-20 12-24-8Z',teal)+fossil('M-22 67l15-9 18 9 1 13-13 8-21-5Z',teal)
      +bone([-48,92],[-62,136],11,teal)+bone([-26,95],[-26,157],10,teal)+bone([-3,89],[5,132],8,teal)
      +bone([-63,140],[-75,163],8,teal)+bone([-25,160],[-26,180],8,teal)),
    'Part of one back leg survived.'],
  // Evans & Milner (1989), CUP 2037: small skull and associated vertebra.
  fulengia:['d6-20','Fulengia','Tiny skull, jaws and a backbone piece',['Small skull and jaws','One backbone piece'],()=>
    place(468,345,-8,1,fossil('M-250 29l18-47 59-22 45-10 50-35 87-14 85 11 53 32 30 64-23 36-56 19-45-3-25-26-42 10-81-9-64 17-73-1Z')
      +fossil('M-245 65l77-3 62-18 92 20 72-12 52 2 41-21-16 43-72 23-83 3-68-16-64 7-71-5Z','#edb657')
      +fossil('M-30-24q35-41 82-15 44 37 14 61-55 24-96-11Z','#8c6750')
      +fossil('M-204-6q34-24 75-19l-13 15-43 19Z','#8c6750')
      +line('M-111-42l38-24 62-13m111 15 35 31m-337 104q63 4 105-10m77 14 62 6'))
      +vertebra(734,447,1.7,18,teal,4),
    'The skull fossil is just under four centimeters long.'],
  // NHMUK R1626: proximal left tibia, originally mistaken for a distal femur.
  orosaurus:['d6-20','Orosaurus','Broad knee end of the left shin bone',['Top of one shin bone'],()=>
    place(476,370,-32,1,fossil('M-143-88q28-37 69-41l49 7q44-27 87-11 47 17 72 57l-6 29-48 26-24 42 5 55-13 30-24 5-20 19-23-10-20 12-27-23-24-3 3-50-11-45-40-43Z')
      +fossil('M-143-88q28-37 69-41l49 7q44-27 87-11 47 17 72 57l-39 32-61 8-42-16-61 7-54-15Z','#edb657')
      +line('M-112-86q31-24 68-17l21 10 38-13q41-8 78 15M-54-34q37 44 34 121M44-24Q23 39 33 93')),
    'The broad end was near the knee.'],
  // Regalado Fernández et al. (2023), GPIT-PV-30790: both arms and neck/back series.
  pachysauriscus:['d6-20','Pachysauriscus','Both arms, shoulders and parts of the spine',['Neck and back bones','Shoulder and arm bones'],()=>
    animal(pachy,({arms})=>row([[227,258,.47,16],[247,267,.48,27],[266,280,.5,27],[287,295,.52,22],[311,307,.52,17],
      [439,326,.6,-7],[463,320,.62,-7],[488,316,.65,-5],[514,313,.63],[539,313,.62]])
      +fossil('M370 367l6-20 30-16 23-5 5 10-27 14-15 19Z',teal)
      +bonesArm(arms[1],teal)+bonesArm(arms[0],teal))],
  // Barrett & Xu (2012), IVPP V40: damaged rostrum, including the front of the left maxilla.
  pachysuchus:['d6-20','Pachysuchus','Broken front of the upper snout',['Part of the snout'],()=>
    fossil('M209 386l25-40 65-32 22-33 52-6 36-53 51 18 19 40 43 13 46 40 56 15 26 29 65-5 35 22-19 22-49-3-35 22-65-5-52 14-115-6-60 14-70-12-67-21Z')
    +fossil('M216 392l68 9 66-20 89-12 91 33 66 0 59-13 76 12 16 9-16 6-49-3-35 22-65-5-52 14-115-6-60 14-70-12-67-21Z','#edb657')
    +fossil('M313 340l33-22 61-14 40 12-15 25-54 15-50-1Z','#a37352')
    +line('M353 305l54-29 27-35m42 77 47 13 37 33m-292 29q40-10 55-23')
    +Array.from({length:9},(_,i)=>oval(392+i*31,422-9*Math.cos(i*.45),7,4,'#a2704c','stroke-width="2"')).join(''),
    'Only a damaged part of the snout is known.'],
  // Novas et al. (2015), SNGM-1935 and referred material: two working fingers and sturdy hind limbs.
  chilesaurus:['d6-20','Chilesaurus','Small skull, two-fingered hands and sturdy legs',['Skull, spine and ribs','Hip, arms and legs'],()=>
    animal(chile,({near,arms,center})=>skull(202,284,.57,-8)
      +row([[259,302,.43,20],[277,316,.43,28],[294,330,.45,22],[315,340,.5,16],[338,346,.52,0],
        [389,336,.53,-13],[412,326,.54,-12],[435,319,.59,-8],[460,314,.59,-7],[486,312,.6],[512,313,.6,8],
        [538,319,.58,13],[612,343,.47,14],[633,350,.45,17]])
      +[411,437,463,488].map((x,i)=>strokeBone(`M${x} ${343-i*5}q-18 24 1 ${53+i*3}`,gold,6)).join('')
      +hip(center,teal)+strokeBone('M554 373q1 24 29 45',teal,7)
      +bonesArm(arms[0],teal,{hand:true})+bonesLeg(near,teal,{w:12}))],
  // Seeley (1882), NHMUK R291: natural sacral neural canal cast with adhering bone.
  thecospondylus:['d6-20','Thecospondylus','Natural cast from inside the backbone near the hips',['Rock cast','Bone still on the cast'],()=>
    fossil('M163 399q12-39 56-51l48 11 45-27 44 7 54-26 50 4 47-21 50 9 61-18 47 11 46-8 58 13 27 25-8 29-32 16-59-6-39 18-59-9-47 25-59-9-44 21-48-6-47 20-48-8-54 13-55-13-27-21Z')
    +fossil('M175 406q84-5 139-29 59 4 94-25 53 8 99-20 56 5 111-17 67 9 111-11l38 6 22 17-8 29-32 16-59-6-39 18-59-9-47 25-59-9-44 21-48-6-47 20-48-8-54 13-55-13Z','#edb657')
    +line('M270 364q-19 23 3 50m89-70q-17 25 8 45m84-67q-11 24 10 46m94-59q-17 22 11 46m96-54q-12 18 12 40')
    +fossil('M309 385l28-18 22 6 29-13 35 0 10 11-25 11-38 9-22 13-27-3Z',teal)
    +line('M331 389l24-9 36-7','#347985',3),
    'Rock filled a space inside the backbone.'],
};

const pictureFile = id => `images/topics/${id}-v.png`;

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir),'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width,height}});
    for (const [id,[,name,,keys,draw,caption]] of Object.entries(drawings)) {
      const art = draw();
      if (!art.startsWith('<') || /NaN|undefined/.test(art)) throw new Error(`Invalid illustration: ${id}`);
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(name,art,keys,caption)}`);
      const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
        const {x,y,width,height} = node.getBBox();
        return x<55 || x+width>(nodes.length===4 && y>589 && x<490 ? 473 : 895) || y+height>660;
      }).map(node=>node.textContent));
      if (overflow.length) throw new Error(`Text exceeds its card area: ${id}: ${overflow.join('; ')}`);
      writeText(at(pictureFile(id)),await page.screenshot());
    }
    if (sheet) {
      await page.setViewportSize({width:1584,height:1215});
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
if (!mode) throw new Error('Usage: node scripts\\topic-art-v.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode==='--publish') publish();
else await render(mode,sheet);
