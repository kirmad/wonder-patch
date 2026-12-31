import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const label = (x, y, value, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" stroke="none" fill="${ink}">${value}</text>`;
const dash = (d, fill) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fine = d => path(d, 'none', `stroke="${edge}" stroke-width="3.6" stroke-dasharray="5 6"`);
const fossil = (d, fill = gold) => path(d, fill, 'stroke-width="4.5"');
const detail = (d, color = '#8a6442', w = 4) => path(d, 'none', `stroke="${color}" stroke-width="${w}"`);
const bone = (d, color, w) => path(d, 'none', `stroke-width="${w+4}"`) + detail(d, color, w);
const place = (x, y, angle, scale, art) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${art}</g>`;
const caption = 'Bright colors show fossils. Dashes show a possible shape.';

function card({ name, art, keys, note, silhouette }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient>
    <linearGradient id="opal" x1="0%" y1="0%" x2="100%" y2="80%">
      <stop stop-color="#c1f3ea"/><stop offset=".46" stop-color="#6ccbd3"/>
      <stop offset=".75" stop-color="#b7a9e3"/><stop offset="1" stop-color="#8ecddf"/>
    </linearGradient>
  </defs>
  <rect width="960" height="720" fill="url(#paper)"/>
  ${label(63, 88, name, 58, 800)}${label(66, 136, note ?? caption, 28, 540)}
  <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
    ${oval(480, 552, silhouette ? 331 : 266, 12, '#e8e0ef', 'stroke="none"')}${art}
    <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
    ${keys.map((key, i) => {
      const [text, color] = Array.isArray(key) ? key : [key, [gold, teal][i]];
      const x = [100, 492][i];
      return oval(x, 624, 11, 11, color, 'stroke-width="3.5"') + label(x+23, 633, text, keys.length === 1 ? 29 : 26, 720);
    }).join('')}
  </g></svg>`;
}

function post([x, y], [u, v], w, fill, [k = u, l = v-48] = []) {
  return dash(`M${x-w} ${y}Q${k-w} ${l-12} ${k-w*.57} ${l}
    Q${u-w*.57} ${v-22} ${u-w*.57} ${v-9}Q${u-w-12} ${v-5} ${u-w-12} ${v+8}
    Q${u-14} ${v+18} ${u+19} ${v+10}Q${u+24} ${v+8} ${u+w*.64} ${v-9}
    Q${u+w*.65} ${v-22} ${k+w*.62} ${l-1}Q${k+w+12} ${l-19} ${x+w} ${y}
    Q${x+6} ${y-22} ${x-w} ${y}Z`, fill);
}

function quad({ body, face, color, roots, feet, widths, knees = [] }, evidence) {
  const far = roots.map(([x, y], i) => post([x+20, y-11], [feet[i][0]+62, feet[i][1]-14], widths[i]-4, '#e1d9e6')).join('');
  const near = roots.map((root, i) => post(root, feet[i], widths[i], color, knees[i])).join('');
  return far + dash(body, color) + near + fine(face[2]) + oval(face[0], face[1], 5, 5, edge, 'stroke="none"') + evidence;
}

function biped(body, arm, face, legs, color, evidence) {
  function leg([[x,y],[k,l],[a,b],[u,v]], fill) {
    return dash(`M${x-26} ${y-7}Q${k-28} ${l-20} ${k-13} ${l+7}L${a-8} ${b+4}
      L${u-8} ${v-5}Q${u-36} ${v-1} ${u-42} ${v+10}Q${u-30} ${v+16} ${u-6} ${v+11}
      Q${u+17} ${v+14} ${u+17} ${v+3}L${a+8} ${b}L${k+13} ${l}
      Q${x+36} ${y+17} ${x+27} ${y-4}Q${x+7} ${y-23} ${x-26} ${y-7}Z`, fill);
  }
  return leg(legs[1], '#e0dae7') + dash(body, color) + leg(legs[0], color) + dash(arm, color)
    + fine(face[2]) + oval(face[0], face[1], 5, 5, edge, 'stroke="none"') + evidence;
}

const flared = 'M-12 0Q-16-5-11-8Q-4-10 0-5Q6-10 11-7Q14-5 11 0Q7 17 10 34Q16 41 11 48Q7 52 1 48Q-9 53-13 47Q-16 42-10 35Q-5 16-12 0Z';
const limb = (x, y, angle, scale, color = gold) => place(x, y, angle, scale, fossil(flared, color));
const verts = {
  spine: 'M-15 2L-10-4-5-5-6-13 4-15 8-6 14-4 16 6Q9 12-15 9Z',
  slab: 'M-16 0l6-3 3-10 14-2 2 11 7 3v9q-17 6-32 0Z',
  neck: 'M-20 1l8-5h10l4-7 8-1 2 7 8 3v8q-21 6-40 1Z',
  fork: 'M-15 2l-5-4 6 1-3-7 11 4 6-3 2-7 6 1 1 8 7 3v9q-16 5-31 0Z',
};
const chain = (points, color = gold, type = 'spine') =>
  points.map(([x,y,s,a = 0]) => place(x, y, a, s, fossil(verts[type], color))).join('');
const sacrum = (x, y, ang, s, color = gold) => place(x, y, ang, s,
  fossil('M-42-5Q-33-14-23-8L-14-12-5-8 5-12 14-8 24-12 34-7 42-6 44 7 34 12 23 10 13 14 2 11-10 14-20 10-30 12-43 7Z', color)
  + detail('M-29-8l2 17m13-18l2 19M0-9l2 19m13-20l1 20m12-21l2 18', color === teal ? '#368087' : '#8a6442', 2.8));
const shoulderTip = (x, y, color) =>
  fossil(`M${x} ${y}q11-19 35-30l15-3 2 10q-29 12-37 25l-13 8Z`, color);

function serrations(points, teeth) {
  const [a,b,c] = points;
  const point = t => [0,1].map(i => (1-t)**2*a[i] + 2*t*(1-t)*b[i] + t*t*c[i]);
  return Array.from({ length: teeth }, (_, i) => {
    const t = i/teeth, [x,y] = point(t), [u,v] = point((i+1)/teeth), [m,n] = point((i+.5)/teeth);
    const len = Math.hypot(u-x,v-y);
    return `L${(m+(v-y)*4/len).toFixed(1)} ${(n-(u-x)*4/len).toFixed(1)}L${u.toFixed(1)} ${v.toFixed(1)}`;
  }).join('');
}

const batches = {};
function add(batch, id, name, title, art, keys, note, silhouette = false) {
  (batches[`dinosaurs-${batch}`] ??= []).push({ id, name, title, art, keys, note, silhouette });
}
const d5 = (...args) => add('d5-07', ...args);
const d6 = (...args) => add('d6-05', ...args);
const hunters = (...args) => add('d6-04', ...args);

// Ye et al. (2005), Vertebrata PalAsiatica 43:175: juvenile with forked anterior ends on some neck ribs.
d5('daanosaurus', 'Daanosaurus', 'Forked neck ribs on a young dinosaur', quad({
  color:'#e4ddee', roots:[[419,409],[605,393]], feet:[[408,528],[599,529]], widths:[23,29],
  face:[175,235,'M118 245q17 7 37 2'],
  body:'M119 230Q140 212 172 214Q192 214 210 235C299 224 278 322 390 346Q473 324 559 337Q623 343 673 379C745 424 831 405 894 365Q856 424 786 433Q711 446 648 419Q535 481 438 455Q334 446 283 357C247 282 232 257 185 257Q148 266 118 254Q105 244 119 230Z',
}, chain([[249,258,.52,38],[270,282,.58,54],[288,307,.61,52],[310,331,.64,39]], teal, 'neck')
  + bone('M254 275q10 13 27 24m-27-24l-8-1m8 1l-1-8M272 301q12 13 27 21m-27-21l-8-2m8 2l-2-8M294 325q14 11 31 17m-31-17l-8-2m8 2l-3-8', gold, 4.5)
  + chain([[402,363,.62,-6],[424,360,.65,-5],[448,357,.67,-4],[473,355,.7,-2],[498,355,.7,1],[522,356,.65,3]], teal, 'slab')),
['Forked neck ribs', 'Neck and back bones'], undefined, true);

// Ren et al., Osteology of Dashanpusaurus dongi: early macronarian, not a confirmed brachiosaurid.
d5('dashanpusaurus', 'Dashanpusaurus', 'Four ridges on an upper front leg bone', quad({
  color:'#d9e4d5', roots:[[416,361],[623,415]], feet:[[395,528],[615,529]], widths:[32,30],
  face:[247,201,'M190 213q19 8 45-1'],
  body:'M190 203Q189 177 224 173Q252 164 280 187Q297 203 300 225C342 222 364 275 407 285Q483 272 565 331Q613 363 674 394Q777 441 886 422Q827 464 747 450Q687 442 654 434Q558 483 451 428Q374 404 340 333Q311 264 265 227Q209 239 191 222Z',
}, place(415, 363, 8, 1, fossil('M-22-16Q-15-30 9-27L22-18Q14 5 13 23Q12 43 23 65Q26 77 17 84Q6 89-3 82Q-22 88-26 72Q-15 40-16 14Z')
  + detail('M-13 61l-4 13m12-14l-2 17m10-16l1 17m7-16l3 15', '#8a6442', 3.2))
  + chain([[416,308,.63,0],[442,309,.67,7],[469,313,.69,14],[496,322,.69,20],[523,334,.67,24],[550,348,.67,27],[575,362,.64,30]], teal, 'slab')
  + sacrum(621, 397, 20, .58, teal)),
['Upper front leg bone', 'Bones along the back'], undefined, true);

// Lü et al. (2008), Acta Geologica Sinica 82:17: fused rear dorsal centra; the inventory does not include cervical bones.
d5('eomamenchisaurus', 'Eomamenchisaurus', 'Two joined bones near the back of the spine', quad({
  color:'#d6e5ea', roots:[[515,421],[698,407]], feet:[[507,528],[700,530]], widths:[25,31],
  face:[142,257,'M91 263q18 5 40-1'],
  body:'M91 250Q104 236 140 237Q166 231 185 251C305 234 330 281 414 319Q475 359 512 361Q592 323 673 348Q731 364 766 408Q831 465 908 433Q883 475 829 471Q777 465 740 442Q674 481 555 463Q470 461 405 387C325 294 248 275 172 273Q117 289 91 273Q84 260 91 250Z',
}, chain([[528,377,.62,-12],[552,370,.64,-10],[577,364,.66,-4],[605,363,.72,1]], gold, 'slab')
  + fossil('M625 367l7-6 3-9 9 2 2 8 9 0 4-10 8 1 4 11 10 5 0 10q-26-1-43 4l-13-5Z')
  + detail('M651 364l1 13','#8a6442',2.8)
  + limb(698, 407, -3, 1.24, teal) + bone('M701 475L704 513', teal, 12)),
['Back bones, two joined', 'Thigh and shin bones'], undefined, true);

// Alifanov & Averianov (2003), JVP 23:358: the left femur retains a partial S curve.
d5('ferganasaurus', 'Ferganasaurus', 'A curved thigh bone and tail bones', quad({
  color:'#e9dcc8', roots:[[348,411],[564,410]], feet:[[338,529],[577,529]], widths:[26,31],
  face:[148,354,'M91 360q15 9 46 2'],
  body:'M91 349Q104 330 147 332Q174 333 186 347Q255 339 315 356Q414 312 538 344Q602 362 640 389C722 426 792 437 901 409Q847 461 744 454Q681 450 620 429Q524 485 372 456Q281 447 241 408Q205 374 169 373Q118 384 94 373Q83 362 91 349Z',
}, fossil('M553 401q17-10 29-3l1 13q-19 16-16 31q2 13 19 24q9 7 6 16q-6 9-23 5q-5-10-17-23q-15-17-7-35l-1-18Z')
  + detail('M553 421q-10 23 9 43l12 15','#8a6442',3)
  + sacrum(551, 377, 10, .57, teal)
  + chain(Array.from({ length:13 }, (_,i) => [604+i*13,397+i*3.1-i*i*.07,.51-i*.021,17-i]),teal)),
['Curved thigh bone', 'Hip and tail bones'], undefined, true);

// Wang et al. (2019), doi:10.3969/j.issn.1004-5589.2019.03.001: one right femur.
d5('fushanosaurus', 'Fushanosaurus', 'One huge right thigh bone',
  place(466, 359, -22, 1, fossil('M-72-103Q-88-145-58-157Q-19-170 24-147Q52-133 51-106Q45-83 40-58Q34-38 30-10Q28 40 42 79Q61 118 63 139Q62 156 37 163Q14 172 0 153Q-15 166-38 159Q-68 150-63 127Q-43 76-43 35Q-52 18-51 1Q-50-14-40-29Q-42-73-72-103Z')
    + detail('M-67-124Q-37-141-8-126Q15-114 23-98M42-115Q19-61 16 8Q12 63 29 107M-43-7Q-34-18-29-12Q-22 4-41 22M-43 132Q-26 114-11 124Q1 133 0 153M11 130Q27 115 45 131')),
  ['Right thigh bone with a raised bump'], 'This was the only bone found. It was about 1.8 meters long.');

// Díez Díaz et al. (2021), ORBi 2268/260497: sacrum is the type; the hourglass humerus is referred.
d5('garrigatitan', 'Garrigatitan', 'Joined hip vertebrae and a possible upper front leg bone', quad({
  color:'#e9d8de', roots:[[394,399],[659,418]], feet:[[381,526],[666,529]], widths:[35,40],
  face:[235,247,'M167 253q24 5 45-1'],
  body:'M169 236Q185 213 222 214Q255 215 270 243Q315 247 344 303Q365 333 393 329C467 302 570 313 653 345Q720 368 753 407Q819 450 898 422Q870 467 802 461Q758 457 721 440Q611 504 449 478Q346 463 304 380Q266 294 230 265Q191 276 165 260Q153 251 169 236Z',
}, sacrum(645, 383, 13, .92)
  + place(391,400,9,1.15,fossil('M-21-9Q-14-22 5-20Q20-19 22-7Q13 10 11 25Q9 40 21 55Q26 68 13 73Q4 77-3 72Q-23 78-24 64Q-15 42-14 27Q-13 11-21-9Z',teal))),
['Joined bones by the hips', 'Possible front leg bone'], undefined, true);

// Foster et al. (2026), NMMNH Bulletin 102: original forelimb and newer teeth, dorsal and caudal finds.
d6('dystrophaeus', 'Dystrophaeus', 'Shoulder, foreleg and backbone finds', quad({
  color:'#dbdded', roots:[[435,408],[610,405]], feet:[[424,528],[612,529]], widths:[26,29],
  face:[184,210,'M113 220q18 6 43-2'],
  body:'M111 206Q130 187 163 186Q189 179 215 196Q228 204 239 226C297 235 337 228 366 286Q412 370 451 352Q534 321 605 351Q671 375 718 414C790 470 871 468 897 409Q898 469 845 484Q792 496 713 449Q670 425 648 427Q574 481 468 461Q388 453 349 372C302 283 290 280 215 233Q151 248 116 231Q103 220 111 206Z',
}, shoulderTip(430,405,gold) + bone('M428 465Q420 487 423 516M437 488l-3 25M432 522l-12 12m17-11-8 10m12-10-3 9', gold, 7)
  + chain([[461,374,.62,-8],[485,370,.65,-6],[508,368,.67,0],[533,370,.65,7],[665,405,.59,22],[688,418,.53,28]],teal)),
['Shoulder and front leg', 'Back and tail bones'], undefined, true);

// Upchurch et al. (2021), doi:10.1080/02724634.2021.1994414: only the cervicodorsal vertebra belongs here.
d6('hudiesaurus', 'Hudiesaurus', 'One broad neck-base bone with a split top',
  fossil('M228 307L253 289Q278 295 311 293L361 276L398 280L402 235Q401 216 421 202L453 197Q461 217 480 232Q501 221 509 200L543 205Q570 219 565 248L562 281L601 277L645 295L684 289L728 311L707 349L657 364L595 362L562 383Q590 408 581 445Q576 488 530 511Q481 532 434 512Q382 491 379 453Q373 413 400 383L362 364L301 368L257 345Z')
    + detail('M268 311Q334 310 378 341Q404 351 425 379M697 313Q624 312 578 344Q552 355 535 379M426 220Q433 261 422 291Q415 316 435 342M544 220Q532 265 541 292Q553 314 528 342M480 243L479 318')
    + fossil('M435 354Q445 321 479 321Q516 324 526 354Q486 366 435 354Z','#fff6e3')
    + fossil('M401 439Q418 396 475 399Q536 394 560 439Q566 472 531 492Q487 516 437 495Q401 478 401 439Z','#f4b65b')
    + detail('M419 442Q439 418 479 419Q520 416 545 442M424 471Q471 504 533 473'),
  ['One backbone bone with a split top'], 'Probably from the base of a very long neck.');

// Naish & Martill (2001), Dinosaurs of the Isle of Wight: 52 mm broad crown on an 85 mm tooth.
d6('oplosaurus', 'Oplosaurus', 'One wide pointed tooth with its root',
  place(478, 353, 14, 1, fossil('M-59 24Q-104-1-99-46Q-89-103-36-150Q-9-180 8-184Q33-163 60-124Q95-79 93-48Q96-14 50 21L44 107Q43 141 26 151Q0 164-37 147Q-51 140-53 117Z')
    + fossil('M-59 24Q-42 37-3 37Q30 34 50 21L44 107Q43 141 26 151Q0 164-37 147Q-51 140-53 117Z','#efb160')
    + detail('M-69-30Q-51-101 3-164M-46 6Q2-45 8-156M23 15Q52-25 46-75M56-10Q74-26 76-49M-26 57Q-15 90-19 131M22 56Q26 93 13 131')),
  ['Wide crown and root'], 'One tooth was found. It was about 8.5 centimeters long.');

// Seeley's type material as restricted to NHMUK PV R28632: tall dorsal centrum, no tall neural spine.
d6('ornithopsis', 'Ornithopsis', 'A tall backbone piece with an air hollow',
  fossil('M322 275Q352 236 404 231L433 242L461 228L487 237L515 227L547 243L572 233L606 255L613 283Q668 296 676 341Q687 396 645 440Q616 472 574 467Q550 468 527 483L479 507L448 493L428 472Q366 480 322 449Q272 413 283 358Q291 313 322 275Z')
    + fossil('M576 270Q623 272 650 309Q677 355 649 405Q626 446 575 457Q596 420 594 376Q592 315 576 270Z','#efb25e')
    + fossil('M339 355Q371 332 404 312Q444 287 533 286L553 303Q545 354 518 384Q458 402 379 406Q349 402 337 384Z','#bc8b63')
    + detail('M356 379Q440 380 520 308M328 429Q369 453 431 446Q476 466 527 451M460 480Q485 478 528 458M610 294Q659 344 620 410'),
  ['Backbone piece with a hollow'], 'Air spaces and a ridge remained in this back bone.');

// Carballido et al. (2015); Mannion et al. (2017): spine-only specimen; exact build and clade placement are uncertain.
d6('padillasaurus', 'Padillasaurus', 'Backbone bones through the start of the tail', quad({
  color:'#eadfcf', roots:[[464,356],[643,415]], feet:[[446,528],[640,529]], widths:[28,28],
  face:[364,191,'M319 201q18 5 40-2'],
  body:'M320 184Q340 166 371 168Q398 170 412 196C448 207 448 267 477 278Q563 302 612 361Q663 389 730 406Q814 424 899 386Q863 438 781 451Q726 454 685 440Q615 482 534 449Q456 426 424 349C402 302 393 231 373 210Q344 217 318 208Q306 197 320 184Z',
}, chain([[574,371,.69,27],[596,383,.65,25]],gold,'slab')
  + sacrum(637,404,21,.58)
  + chain(Array.from({ length:8 }, (_,i) => [672+i*17,416+i*3.9-i*i*.2,.62-i*.044,21-i*2]),teal,'fork')),
['Back and hip bones', 'Tail bones with forked sides'], undefined, true);

// Upchurch et al. (2007), doi:10.1017/S0016756806003062: left dentary with curved front and lateral ridge.
d6('chinshakiangosaurus', 'Chinshakiangosaurus', 'Curved lower jaw with preserved teeth', quad({
  color:'#e7dfc7', roots:[[362,419],[567,393]], feet:[[347,528],[563,529]], widths:[22,32],
  knees:[[353,477],[541,465]], face:[163,314,'M96 328q29 8 59 2'],
  body:'M93 316Q107 300 137 295Q165 287 191 303Q211 314 218 332Q276 336 332 354Q387 333 457 326Q543 317 602 355Q662 387 704 404C765 427 833 433 904 455Q825 449 748 451Q657 447 601 416Q509 471 389 455Q321 451 267 405Q220 371 180 345Q144 356 103 346Q85 339 93 316Z',
}, fossil('M98 326Q111 338 149 335L185 325L193 333L183 341Q126 359 101 346Q94 338 98 326Z')
  + detail('M102 337Q126 347 179 334','#8a6442',2.6)
  + fossil('M105 332l1-8 6-1 3 10m21 3l2-7 6-1 3 7')
  + shoulderTip(358,418,teal) + chain([[273,367,.61,22],[432,351,.65,-6],[456,347,.64,-3],[614,394,.65,24]],teal)
  + limb(560,400,19,.97,teal)),
['Curved lower jaw', 'Shoulder, spine and leg'], undefined, true);

// Benson (2009), doi:10.1111/j.1475-4983.2009.00884.x: depict the name-bearing hip bone, not a reconstruction.
hunters('iliosuchus', 'Iliosuchus', 'Small hip bone with a ridge over the leg joint',
  fossil('M244 347L253 293Q270 267 321 264Q405 248 466 251Q561 254 618 284Q657 307 703 309L721 329Q719 350 700 365Q662 387 606 385L592 424L557 442L520 424Q505 390 480 384Q437 380 411 413L385 460Q350 475 324 459L317 428L333 391Q310 372 286 385L260 379Z')
    + detail('M275 301Q365 275 461 280Q571 280 629 320Q663 344 699 330M364 439Q388 371 443 361Q488 352 519 380M488 355Q492 329 521 303M499 357Q509 330 534 312M579 385Q569 405 557 418M277 343Q310 330 342 345'),
  ['Hip bone with a ridge'], 'This hip bone was about 9 centimeters long.');

// Molnar & Pledge (1980), Memoirs of the Queensland Museum 20:89: the shin preserves an ankle impression.
hunters('kakuru', 'Kakuru', 'Slender opal shin bone with an ankle impression',
  place(480, 363, 34, 1, fossil('M-42-144L-24-164L-3-153L13-165L34-154L42-131L26-111Q10-69 11-27Q10 35 25 86L42 123L37 146L18 163L-8 157L-29 167L-49 151L-46 121Q-25 73-25 26Q-27-48-36-88L-47-114Z','url(#opal)')
    + detail('M-22-125Q-8-74-8-18Q-7 54-19 88M16-117Q1-77 0-28M-30 128L-4 44Q0 34 8 45Q6 91 25 131Q2 151-30 128Z','#427b88')
    + detail('M-31-80l9 5 5-6 7 9 9-5 10 5m-32 106l7-6 6 8 11-5 12 3m-43 71l8-5 8 8m28-8l15 5','#4d6985',3)
    + detail('M-32-137l15-8m3 208l2 19M23 145l11-12','#e6fff2',5)),
  [['Opal shin bone',teal]], 'The shin still shows where an ankle bone fit.');

// Buffetaut (2012): MB R 1084 is a thick crown, ridged and serrated on both margins. Its relatives are disputed.
hunters('ostafrikasaurus', 'Ostafrikasaurus', 'A ridged tooth with points on both edges',
  fossil('M348 478L338 449'
    + serrations([[338,449],[392,266],[547,207]],35)
    + 'Q567 200 580 207Q585 214 581 225'
    + serrations([[581,225],[511,363],[516,476]],31)
    + 'L507 491L484 484L469 498L448 489L433 497L406 484L382 492Z')
    + detail('M365 465Q420 326 526 244M394 464Q437 331 537 247M425 472Q452 361 521 287M458 476Q477 379 513 316M483 474Q498 399 510 359')
    + detail('M417 365l8-10m4 9l8-10m5 9l8-11m-65 87l7-12m57-16l7-13m-9 47l5-12','#af7849',3),
  ['One tooth with ridges and tiny points'], 'Tiny points line both edges of this tooth.');

// Young (1942), doi:10.1111/j.1755-6724.1942.mp223-4016.x: narrow, slightly curved pieces with smooth edges.
hunters('sinocoelurus', 'Sinocoelurus', 'Four smooth-edged tooth pieces',
  place(277,368,-10,.92,fossil('M-35 111Q-48 38-22-32Q-4-86 39-124Q16-75 7-25Q-6 38 13 103L1 116L-14 109L-23 119Z')
    + detail('M-27 96Q-36 11 12-73'))
  + place(405,361,6,1,fossil('M-17 108Q-34 74-31 31Q-30-45 19-114L35-118L26-101L35-98Q2-46 5 25Q9 63 26 101L10 112L-1 104Z')
    + detail('M-12 89Q-32 14 8-66'))
  + place(540,372,5,.9,fossil('M-25 86Q-40 13-9-67Q14-113 46-135Q21-88 12-32Q2 17 10 85L-8 94L-15 86Z')
    + detail('M-19 67Q-24-12 17-92'))
  + place(670,385,19,.78,fossil('M-25 101L-36 91Q-38 39-27-17Q-20-64 4-99L23-109L28-99Q2-60-1-10Q-4 42 13 94L-1 106L-11 101Z')
    + detail('M-22 81Q-32 8-4-65')),
  ['Four tooth pieces with smooth edges'], 'A dinosaur or a sea reptile may have had these teeth.');

// Buffetaut et al. (1991), N. Jb. Geol. Paläont. 180:329: distal caudal, not a complete tail.
hunters('teinurosaurus', 'Teinurosaurus', 'One long bone from near the tail tip',
  place(479,378,-13,1,fossil('M-242-32Q-225-56-188-57L-179-74L-149-85L-104-78L-120-63L-84-58Q-26-55 40-48L92-51L103-43L137-49L171-45Q203-56 230-38Q249-20 247 3Q245 33 222 41Q202 48 165 38Q69 27 3 35Q-68 38-159 48Q-188 63-219 53Q-243 47-252 30Q-267 1-242-32Z')
    + fossil('M-238-30Q-210-53-189-38Q-171-23-174 4Q-171 31-192 46Q-221 58-242 30Q-260 3-238-30Z','#f4b65b')
    + detail('M-232-17Q-202-31-193-8Q-188 13-203 30M-167-28Q-100-12-27-19Q68-23 156-2Q183 4 200 1M-159 17Q-67 4 5 8Q62 8 132 18M217-30Q201-16 205 1Q211 19 227 24')),
  ['One bone from near the tail tip'], 'One long, narrow bone survived from near the end of the tail.');

// Woodward (1910), BMNH R3717: the opalized centrum has concave ends, not a preserved neural spine.
hunters('walgettosuchus', 'Walgettosuchus', 'An opal tail-bone piece with inward-curved ends',
  place(480,377,12,1,fossil('M-223-55Q-213-85-176-99Q-150-108-125-94L-110-100L-86-79Q-51-72-9-76Q44-77 81-89L103-102L116-90L146-99L164-91Q198-100 218-73Q204-44 209-12Q208 23 229 58Q214 86 178 98Q154 106 124 98Q51 72-10 73Q-71 72-123 93Q-165 111-202 95Q-235 81-242 52Q-221 27-219-1Q-214-28-223-55Z','url(#opal)')
    + fossil('M-223-55Q-195-84-162-78Q-120-70-108-34Q-94 4-116 49Q-135 88-172 94Q-217 94-242 52Q-217 26-219-9Q-219-35-223-55Z','#79cad7')
    + fossil('M-200-46Q-171-66-146-50Q-120-33-126 5Q-133 51-161 66Q-187 79-206 54Q-186 27-183-6Q-185-26-200-46Z','#619fae')
    + detail('M-90-43Q8-21 98-52M-90 40Q7 17 103 43M165-71Q145-24 153 19Q162 61 186 78M185-62Q173-25 184 9Q190 36 201 49','#47798b')
    + detail('M-82-63l59 8m46 112q40 2 65 8m-225 4q-14 15-35 14','#defff5',5)),
  [['Opal tail-bone piece',teal]], 'The ends of this piece from the tail curve inward.');

// Rauhut & Hungerbühler (2000): the femora are the reliable material from the original mixed lot.
hunters('halticosaurus', 'Halticosaurus', 'Two broken thigh bones',
  place(355,373,-25,1,fossil('M-52-96Q-48-127-18-143Q3-154 25-138L43-119L43-95L27-77Q21-47 20-26Q20 11 33 50L26 68L11 62-2 79-14 67-33 76-43 56Q-36 22-38-11Q-41-42-49-67Z')
    + detail('M-37-107Q-13-129 16-118Q28-110 30-97M-19-80Q-8-49-12-18Q-15 11-4 47M15 52l12-5'))
  + place(589,377,-23,1,fossil('M-42-87l17-14 17 9 12-12 18 10 15-6Q23-72 23-38Q24 1 36 37Q50 73 37 92L16 104L-7 100L-23 108Q-48 99-53 77Q-42 45-39 6Q-36-40-42-87Z',teal)
    + detail('M-22-72Q-9-33-15 15Q-22 53-18 83M19 48Q34 73 18 91M-41 79Q-31 69-22 75','#368087')),
  ['One thigh piece', 'Another thigh piece'], 'Some bones found nearby came from other kinds of animals.');

// de Lapparent (1960), pp. 36–38: sturdy dorsal and caudal vertebrae and the proximal left tibia.
hunters('inosaurus', 'Inosaurus', 'Sturdy backbone bones and the top of a shin', biped(
  'M111 272Q133 247 178 239Q213 216 254 231Q281 247 287 270Q294 301 336 323Q366 336 394 322Q456 298 521 304Q588 309 631 341Q756 383 893 339Q836 397 737 403Q664 407 603 380Q524 426 454 416Q379 423 323 390Q279 356 247 307Q214 297 178 306Q128 316 107 293Q99 283 111 272Z',
  'M355 352Q385 342 405 363Q416 379 399 398L373 421L345 435L333 432L341 421L324 428L317 425L333 407L366 382Z',
  [228,254,'M108 288Q140 300 180 283Q203 289 223 280'],
  [[[546,361],[488,427],[528,477],[506,528]],[[553,356],[543,420],[585,466],[568,519]]],
  '#d8e4de',
  chain([[402,337,.8,-7],[432,329,.82,-8],[463,323,.85,-4],[493,323,.85,0],[523,326,.82,7]],gold,'slab')
  + chain([[641,362,.62,14],[665,371,.6,13],[689,378,.54,9]],gold,'slab')
  + place(490,432,-44,.53,fossil('M-17-11Q-6-21 10-17L20-10L13 5L8 30L0 34L-7 29L-15 33L-13 9Z',teal))),
['Some backbone bones', 'Top of a shin bone'], undefined, true);

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    const images = [];
    for (const drawing of Object.values(batches).flat()) {
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(drawing)}`);
      const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter((node,i) => {
        const { x, y, width, height } = node.getBBox();
        return x < 55 || x+width > (nodes.length === 4 && i === 2 ? 473 : 895) || y+height > 660;
      }).map(node => node.textContent));
      if (overflow.length) throw new Error(`Text exceeds its card area: ${drawing.id}: ${overflow.join('; ')}`);
      const image = await page.screenshot();
      writeText(at('images', 'topics', `${drawing.id}-l.png`), image);
      if (sheet) images.push(`<img src="data:image/png;base64,${image.toString('base64')}">`);
    }
    if (sheet) {
      await page.setViewportSize({ width: 1584, height: 974 });
      await page.setContent('<style>body{margin:14px;background:white;display:grid;grid-template-columns:repeat(5,300px);gap:14px}img{display:block;width:300px;height:auto}</style>' + images.join(''));
      await page.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      writeText(resolve(sheet), await page.screenshot());
    }
  } finally {
    await browser.close();
  }
}

function installPictures() {
  for (const [batch, drawings] of Object.entries(batches)) {
    const updates = drawings.map(({ id, name, title }) => {
      const src = `images/topics/${id}-l.png`;
      if (!readFileSync(at('images', 'topics', `${id}-l.png`)).subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))) {
        throw new Error(`Expected a PNG illustration: ${src}`);
      }
      return [id, { src, title: `${name} — ${title}`, artist: 'Wonder Patch', license: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'Made for Wonder Patch', kind: 'drawing' }];
    });
    const file = at('pipeline', 'pictures', `${batch}.json`);
    const raw = readFileSync(file, 'utf8');
    const current = JSON.parse(raw.replace(/^\uFEFF/, ''));
    let changed = false;
    for (const [id, record] of updates) {
      if (current[id]?.src === record.src) continue;
      if (!current[id]?.none) throw new Error(`Unexpected picture record: ${id}; leaving ${batch} alone`);
      current[id] = record;
      changed = true;
    }
    if (changed) {
      const indent = raw.match(/\r?\n([ \t]+)"/)?.[1] ?? ' ';
      const next = (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(current, null, indent) + (raw.endsWith('\n') ? '\n' : '');
      writeText(file, raw.includes('\r\n') ? next.replace(/\n/g, '\r\n') : next);
    }
  }
}

const [mode, sheet] = process.argv.slice(2);
if (!mode) throw new Error('Usage: node scripts\\topic-art-l.mjs <Playwright package directory> [sheet PNG] | --apply');
if (mode === '--apply') installPictures();
else await render(mode, sheet);
