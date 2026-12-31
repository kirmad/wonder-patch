import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { at, readJson, writeJson, writeText } from '../pipeline/lib.mjs';

const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const inferred = 'Bright colors show fossils. Dashes show a possible shape.';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const text = (x, y, value, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${value}</text>`;
const line = (d, stroke = '#926741', w = 4) => path(d, 'none', `stroke="${stroke}" stroke-width="${w}"`);
const dash = (d, fill) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d, fill = gold) => path(d, fill, 'stroke-width="4.5"');
const bone = (d, fill = gold, w = 8) => line(d, ink, w + 4) + line(d, fill, w);
const eye = (x, y, r = 5) => oval(x, y, r, r, ink, 'stroke="none"');
const hole = (x, y, rx, ry) => oval(x, y, rx, ry, '#fff3d8', 'stroke-width="2.5"');
const place = (x, y, s, a, art) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;

function card(name, art, keys, caption) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 960 720">
    <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
    <rect width="960" height="720" fill="url(#paper)"/>
    ${text(63, 88, name, 58, 800)}${text(66, 136, caption, 28, 540)}
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      ${oval(478, 552, 331, 12, '#e8e0ef', 'stroke="none"')}
      <g id="art">${art}</g>
      <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
      ${keys.map((key, i) => {
        const x = [100, 492][i];
        return oval(x, 624, 11, 11, [gold, teal][i], 'stroke-width="3.5"') +
          text(x + 23, 633, key, keys.length === 1 ? 29 : 26, 720);
      }).join('')}
    </g></svg>`;
}

function leg([[x,y],[k,l],[a,b],[u,v]], w, fill) {
  return dash(`M${x-w} ${y-9}Q${k-w} ${l-21} ${k-11} ${l+5}L${a-7} ${b+5}L${u-9} ${v-4}
    Q${u-33} ${v-5} ${u-42} ${v+6}Q${u-47} ${v+13} ${u-33} ${v+12}L${u-8} ${v+8}
    Q${u-15} ${v+17} ${u-1} ${v+14}L${u+13} ${v+6}L${a+8} ${b}L${k+12} ${l}
    Q${x+w+18} ${y+19} ${x+w} ${y-3}Q${x+2} ${y-22} ${x-w} ${y-9}Z`, fill);
}

function theropod({ face, body, mouth, arm, hip, near, far, fill, w = 27 }, evidence) {
  return leg([[hip[0] + 8, hip[1] - 7], ...far], w - 5, '#e2dbe7') +
    dash(body, fill) + leg([hip, ...near], w, fill) + dash(arm, fill) +
    evidence + line(mouth, edge, 4) + eye(...face);
}

const stub = 'M365 350Q384 344 395 358Q395 375 378 381L358 385L351 380L364 373L354 374L352 369L367 362Z';
const reach = 'M350 341Q370 333 384 346Q400 367 386 383L359 405L341 411L334 407L350 397L336 403L328 398L342 387L367 369Z';
const claws = 'M359 334Q381 331 393 354Q405 377 389 397L365 423Q353 439 329 439Q345 431 350 421Q331 437 316 428Q332 422 340 408Q323 420 310 413Q326 403 331 391L366 373Z';
const vertebrae = (points, fill = gold) => points.map(([x,y,a=0,s=1]) => place(x,y,s,a,
  fossil('M-9-3L-4-4L-2-10L3-9L5-4L10-2L9 4Q0 8-9 4Z',fill))).join('');
const hipBlade = (x,y,s,fill = gold) => place(x,y,s,0,
  fossil('M-59-11Q-42-19-8-18Q26-21 57-8L51 1L30 0L18 13L6 13Q1 1-14 5L-29 16L-45 12L-42 4L-59 1Z',fill));

const unquillo =
  fossil('M276 252L299 230L330 238L358 215L383 225L392 245L371 264Q420 298 467 327Q541 366 621 415L676 434Q696 441 694 456Q689 474 665 469L625 459Q597 460 580 443Q496 384 424 352Q358 314 318 292L293 294L276 277Z') +
  line('M299 259Q326 244 359 246M323 279Q401 334 469 360Q550 403 612 443M652 450q18 11 30 4');

// Brusatte et al. (2010): right maxilla, roof, braincase and axis; the less certain tail bones are left uncolored.
const shao = theropod({
  fill:'#e4dccd', face:[241,245], hip:[522,338],
  body:'M122 254Q125 235 150 229L196 221Q234 204 263 218Q286 229 297 255Q320 291 357 291Q435 254 505 271Q560 277 615 309Q737 334 883 303Q835 350 737 361Q676 366 615 350Q558 386 476 390Q388 399 338 371Q298 349 271 301Q241 309 211 300Q163 312 127 292Q116 282 122 254Z',
  mouth:'M123 279Q175 288 209 276L240 272', arm:reach,
  near:[[467,415],[526,467],[488,528]], far:[[516,411],[570,461],[557,514]],
}, fossil('M135 262L150 241L194 231L213 238L204 251L219 267L207 277Q175 285 137 278Z') +
  line('M144 267q26 1 55-10','#926741',3) +
  fossil('M225 228Q251 218 269 227L280 244L270 258L255 261L256 281L247 284L241 257L254 247L247 233L224 239Z') +
  vertebrae([[295,271,44,1.14]],teal));

// Buffetaut et al. (1996): left pelvis, rear dorsals, sacrum and proximal caudals.
const siamotyrannus = theropod({
  fill:'#dce7d7', face:[231,253], hip:[528,347], w:33,
  body:'M112 272Q125 247 160 240L198 233Q222 215 256 233Q280 244 291 269Q303 286 339 303Q378 297 425 277Q494 257 555 286L627 317Q754 347 882 313Q837 365 734 373Q666 369 612 359Q551 407 462 403Q378 409 327 369L266 306Q233 315 202 305Q155 313 119 297Q105 290 112 272Z',
  mouth:'M114 285Q157 297 202 285', arm:reach,
  near:[[468,414],[523,469],[476,527]], far:[[517,414],[571,460],[556,516]],
}, vertebrae([[407,301,-16],[427,295,-12],[448,290,-8],[469,287],[490,287],
  ...Array.from({length:5},(_,i)=>[511+i*16,289+i*4,12,.8]),
  ...Array.from({length:13},(_,i)=>[591+i*13,311+Math.sin(i/10)*34,17-i,.65])],teal) +
  hipBlade(532,321,1.02) + line('M520 308l-4 20m16-22-4 19') +
  fossil('M512 333L524 335Q506 367 494 385L502 392L491 402L472 397L473 388L484 384Z') +
  fossil('M540 333L548 333Q549 354 526 385L516 387L518 378Q536 352 540 333Z'));

// The diagnostic neck bone is safer to show than a skeleton assembled from the mixed type lot.
const spino =
  fossil('M237 395Q232 359 260 341L307 325L333 300L363 305L399 292L420 266L448 261L461 281L501 298L554 302L575 280L614 280L650 293L673 309L652 327L669 350Q698 366 708 392Q720 422 702 444Q686 456 658 454Q589 436 536 443L476 455Q386 457 312 443Q270 460 248 443Q239 431 237 395Z') +
  oval(274,400,37,55,gold,'stroke-width="4.5"') +
  line('M259 375q22-18 38 8q9 23-5 43M324 387Q387 354 453 371Q533 392 644 363M322 417Q391 394 449 414Q528 438 653 403') +
  fossil('M553 301L576 281L614 280L651 293L668 307L647 311L617 306L587 311L565 317Z',teal) +
  hole(436,349,26,13);

// Kellermann et al. (2025): photographed and documented elements of the lost skeleton.
const tamery = theropod({
  fill:'#e7d7ba', face:[248,233], hip:[558,345], w:36,
  body:'M99 249Q101 227 129 221L166 212Q174 201 184 199Q196 199 202 208L222 207Q257 192 284 209Q308 223 312 255Q334 279 373 280Q454 249 525 258Q586 270 633 305Q751 330 898 285Q841 347 750 364Q685 369 626 351Q557 407 469 412Q394 412 346 385Q308 357 278 298Q241 311 209 296Q154 316 113 294Q95 283 99 249Z',
  mouth:'M102 277Q150 291 216 270L250 270', arm:reach,
  near:[[485,420],[545,469],[506,529]], far:[[540,416],[604,463],[578,516]],
}, fossil('M116 262L132 237L169 225L207 238L223 261L210 271Q174 283 118 274Z') +
  fossil('M137 227L166 218Q178 203 186 204Q195 204 200 215L226 213L235 222L208 233L193 226L167 229Z') +
  fossil('M254 220L273 220L288 230L293 248L281 260L264 250L270 236Z') +
  hole(173,249,13,6) +
  vertebrae([[317,270,42],[337,280,28],[357,290,16],[642,329,10]]) +
  bone('M439 302q22 8 27 31') +
  bone('M531 353l-20 38m38-36-21 37M558 348L487 418',teal,11) +
  bone('M565 344L542 412M490 421q18 15 34 27',teal,7));

const tarasco =
  fossil('M376 238Q393 222 432 227Q455 230 467 252L494 266L503 292L487 304L479 322Q496 366 557 439L581 459L565 468L567 481L542 496L529 486L510 494L497 477Q448 418 417 360Q399 328 397 311L379 302L388 281L369 266Z') +
  line('M386 255Q419 244 450 261L468 278M415 300Q449 314 468 352Q497 406 540 454M445 304l32-15M520 471l15 9 33-13');

// Porfiri et al. (2018): two spine runs, rib pieces, and parts of the hip.
const trata = theropod({
  fill:'#dce6e5', face:[236,235], hip:[527,340], w:26,
  body:'M112 248Q136 231 177 229L216 220Q240 205 269 219Q289 231 298 255Q317 288 357 290Q420 262 480 265Q557 261 620 306Q746 331 889 298Q834 346 749 360Q684 367 614 346Q557 395 473 395Q405 399 345 373Q304 341 272 282Q250 290 214 279Q164 295 120 279Q107 275 112 248Z',
  mouth:'M113 267Q158 277 212 261', arm:claws,
  near:[[469,416],[530,467],[480,527]], far:[[515,413],[578,461],[559,517]],
}, vertebrae([[394,295,-14],[411,290,-12],[428,287,-9],[445,284,-4],[462,283],
  [495,283],[513,283],[531,285,5],[549,289,8],[567,293,11],[585,299,14],[603,305,20]]) +
  bone('M424 298q23 11 29 35m-2-39q23 10 28 36') +
  hipBlade(538,316,.87,teal) + bone('M511 371l-9 15-12 4M554 336l-13 21',teal,9));

// Averianov et al. (2025): the type and the older maxilla referred at genus level.
const ulugh =
  place(338,360,1,0,fossil('M-184 34L-162 5L-129-6L-116-38L-82-48L-62-66L-39-63L-33-85L-10-98L8-85L25-87L44-62L67-66L80-50L98-53L110-33L136-32L132-15L157 0L147 18L165 35L147 49Q88 55 48 68Q-22 85-85 65L-146 61L-181 52Z') +
  line('M-161 33Q-110 27-76 36Q-26 48 8 36Q75 14 130 21M-131 0Q-61-7-22-39L18-59M-46 46l6 17m32-20 6 19m28-23 8 13m25-20 9 13')) +
  place(680,395,.82,8,fossil('M-140 28L-116 0L-88-4L-66-24L-30-24L-20-46L11-55L36-43L56-46L66-30L96-30L127-13L120 8L137 28L121 43Q58 46 15 64L-37 58L-76 65L-129 57Z',teal) +
  line('M-112 29Q-54 18-20 30Q39 29 98 5M-53 45l4 14m38-17 5 14m38-22 5 12','#438388'));

// Bonaparte (1991) and Brissón Egli et al. (2016): lower legs and feet, not the head.
const velo = theropod({
  fill:'#dce8d4', face:[232,221], hip:[508,323], w:17,
  body:'M154 242Q166 224 210 220Q231 200 253 207Q272 213 278 235Q300 277 328 282Q348 291 386 279Q443 257 503 274Q559 282 600 309Q736 336 873 274Q840 329 739 352Q667 369 599 340Q553 367 486 372Q416 377 354 352Q296 328 259 260Q218 271 158 260Q147 254 154 242Z',
  mouth:'M153 250Q175 256 210 244', arm:'M354 305Q366 296 379 305Q398 320 383 339L354 357L339 357L354 346L342 351L336 346L364 324Z',
  near:[[440,408],[505,460],[478,525]], far:[[496,385],[575,433],[570,512]],
}, bone('M442 410L505 459M497 387l16 13M517 404l57 28',gold,9) +
  bone('M504 464L478 525M574 438l-4 72M478 525l-29 7',teal,12) +
  bone('M498 465L468 524M511 467l-23 56M569 511l-25 6M478 528l-18 12m28-17-17 0',teal,3.2));

const veter =
  fossil('M231 369Q234 342 267 326L321 307L346 290L380 294L414 280L421 259L449 243L476 247L490 279L527 280L554 300L598 282L635 291L630 312L671 329Q714 325 726 349Q745 395 725 436Q714 456 681 453Q611 432 551 447Q493 460 430 447Q346 431 281 459Q240 465 228 427Q221 393 231 369Z') +
  oval(269,399,42,59,gold,'stroke-width="4.5"') +
  line('M256 372q25-15 37 9q11 24-5 50M327 388Q393 363 452 372Q576 397 668 370M328 418Q393 393 453 405Q562 423 657 396') +
  bone('M321 336Q370 323 446 287M325 350Q379 340 459 301',teal,8);

// Ibiricu et al. (2021): two partial front back bones and the right hind limb.
const xeno = theropod({
  fill:'#e5dcee', face:[224,220], hip:[537,339], w:28,
  body:'M141 225Q151 205 184 200L211 200Q244 192 266 210Q281 226 280 251Q302 289 349 292Q408 265 479 269Q550 266 620 308Q762 343 882 312Q827 362 748 368Q679 373 609 348Q554 396 466 398Q385 401 334 373Q299 347 254 278Q217 285 182 273L149 270Q132 261 141 225Z',
  mouth:'M140 252Q173 263 210 252', arm:stub,
  near:[[472,414],[528,458],[491,526]], far:[[527,405],[579,457],[563,515]],
}, vertebrae([[365,305,-14,1.2],[389,297,-12,1.2]]) +
  bone('M537 343L473 413L527 457L492 525M485 419q15 13 34 33M491 526l-32 9M491 525l-26 2',teal,9) +
  fossil('M516 446Q527 447 537 456L533 466L525 472L513 461Z',teal));

// Zou et al. (2025): near-complete skull and jaw, ten neck bones and the first back bone.
const yuan = theropod({
  fill:'#e9ded0', face:[251,229,6], hip:[530,341],
  body:'M113 241Q130 221 173 214L203 212Q234 196 265 211Q289 224 297 251Q318 278 362 286Q420 254 494 268Q563 271 621 311Q748 335 885 302Q842 344 772 358Q694 376 615 350Q559 397 481 398Q405 406 348 376Q311 352 268 281Q246 289 211 282Q155 300 121 283Q103 277 113 241Z',
  mouth:'M113 267Q161 281 219 263L262 266', arm:reach,
  near:[[464,411],[525,461],[478,526]], far:[[523,410],[579,458],[566,514]],
}, fossil('M120 249L139 230L179 223L201 220L212 222L229 211L247 212L263 218L270 238L282 245L272 260L250 259L233 248L208 260L166 271L125 266Z') +
  fossil('M124 274Q159 281 201 269L234 261L263 266L274 262L271 275Q209 293 159 287L129 283Z') +
  hole(251,229,11,9) + hole(207,237,14,7) + hole(158,238,8,4) +
  vertebrae([[279,249,48,.6],[285,258,46,.65],[292,267,38,.75],[301,275,36,.76],[311,282,27,.79],
    [322,286,22,.8],[334,291,17,.8],[347,294,10,.85],[360,294,-5,.87],[374,291,-12,.89],[389,286,-15,.92]],teal));

// Buffetaut (2025): the fused sacral elements and the knee-end crest are securely identified.
const genu = theropod({
  fill:'#e6e7d4', face:[220,234], hip:[515,343], w:25,
  body:'M144 232Q155 207 193 210L218 207Q246 207 265 228Q281 254 279 269Q304 297 350 300Q420 270 490 277Q550 277 616 316Q761 347 878 313Q814 372 723 377Q665 379 604 354Q548 396 475 404Q395 405 337 376Q295 342 250 280Q220 286 178 280L147 275Q136 262 144 232Z',
  mouth:'M141 256Q169 266 199 254', arm:stub,
  near:[[459,412],[515,463],[472,526]], far:[[505,411],[567,459],[550,515]],
}, vertebrae(Array.from({length:6},(_,i)=>[467+i*16,296+i*.7,0,.75])) +
  bone('M463 292q29-7 89 4',gold,7) + hipBlade(514,324,.7) + bone('M500 334l-9 18') +
  bone('M516 348L460 411M501 486l-20 32',teal,10) +
  fossil('M449 397Q454 392 466 399L472 407L491 418L483 430L470 424L457 413L446 412Z',teal) +
  bone('M472 416l15 16',teal,6));

// Gianechini et al. (2021): no postcranium and only one internal lower jaw bone.
const llu = theropod({
  fill:'#e6d8cb', face:[225,222,7], hip:[531,346], w:31,
  body:'M151 221Q164 196 195 196Q234 187 259 209Q281 226 279 249Q305 277 347 290Q419 257 488 270Q554 273 624 306Q758 330 893 296Q839 352 750 363Q674 373 617 349Q546 403 477 405Q393 411 334 383Q290 352 246 283Q212 291 182 281Q149 281 143 262Q137 242 151 221Z',
  mouth:'M143 258Q174 270 216 257L244 257', arm:stub,
  near:[[472,416],[530,465],[492,527]], far:[[524,410],[583,461],[573,518]],
}, fossil('M151 251L159 224L181 213L207 218L213 241L200 251L209 259L182 264L153 257Z') +
  fossil('M174 206Q197 194 224 199L241 204L238 215L211 214L202 219L176 215Z') +
  fossil('M201 214L215 218L214 232L206 247L197 246L204 228L198 223Z') +
  fossil('M191 253L214 246L232 250L239 230L248 232L244 251L251 259L244 269L229 260L197 266Z') +
  fossil('M233 203L251 204L263 216L268 232L257 247L247 246L251 229L243 220L234 217Z',teal) +
  hole(255,224,4,3));

// Chokchaloemwong et al. (2019): composite of the type and referred individuals.
const siam = theropod({
  fill:'#dce3eb', face:[264,232,6], hip:[540,337], w:32,
  body:'M98 251Q103 229 136 225L184 217Q229 194 261 210Q290 216 300 239Q321 269 363 280Q427 258 492 261Q553 265 620 301Q755 330 899 285Q854 337 767 356Q683 373 619 345Q566 396 487 400Q392 410 337 375Q298 347 270 290Q232 302 200 291Q148 307 107 289Q93 282 98 251Z',
  mouth:'M98 276Q148 291 207 268L260 268', arm:reach,
  near:[[477,413],[535,462],[496,527]], far:[[526,404],[584,454],[569,511]],
}, fossil('M107 252L124 237L138 235L141 259L130 273L108 270Z') +
  fossil('M137 256L148 232L179 224L201 222L214 237L205 254L218 265L196 271L143 280Z') +
  hole(179,239,13,5) + fossil('M214 257L229 245L256 248L276 239L281 247L263 259L222 263Z') +
  fossil('M218 271L276 263L278 274L265 285L224 289L214 283Z') +
  [[243,280],[252,278],[261,276],[270,274]].map(([x,y])=>hole(x,y,2.7,2)).join('') +
  vertebrae([[302,253,44,1.05],[317,266,35,.83],[331,275,24,.86],[458,277,-5],[480,279],[502,282,9],
    [700,334,6]],teal) +
  bone('M543 340l-23 38M514 446l17 13M493 527l-19 4',teal,9) +
  fossil('M352 399q-10-1-17 9q1-11 12-16l7-1Z',teal));

// Cerroni et al. (2020): maxilla and four teeth, neck ribs, vertebrae and partial pubis.
const tralka = theropod({
  fill:'#e7dacd', face:[221,226], hip:[511,337], w:24,
  body:'M141 229Q153 210 184 209L205 208Q229 195 254 213Q276 227 275 255Q303 280 338 289Q400 266 467 268Q543 266 613 309Q748 342 889 298Q838 354 743 368Q679 375 603 348Q550 389 467 399Q391 401 331 371Q291 350 245 277Q210 286 179 277Q152 277 139 265Q130 251 141 229Z',
  mouth:'M136 252Q159 259 176 254M206 249l29-1', arm:stub,
  near:[[461,415],[519,463],[476,528]], far:[[498,409],[557,458],[547,517]],
}, fossil('M147 246L159 220L181 215L198 221L205 234L222 237L219 247L202 255L153 257Z') +
  [158,171,185,200].map((x,i)=>fossil(`M${x} ${252-i}l8-1q-1 8-6 12l-2-6Z`)).join('') +
  line('M163 236l10-3m7 3 11-5m4 6 7-3','#926741',3) +
  vertebrae([[421,290,-7],[489,289,5],[510,292,8],[531,297,8],[597,317,17],[619,322,14]],teal) +
  bone('M288 271q17 19 42 27m-30-22q14 16 37 20M508 346l-26 32',teal,7));

// Only the preserved part of each tooth is drawn.
const ortho =
  fossil('M363 465Q366 429 397 383Q428 340 465 295Q478 276 488 253L506 256L516 272L537 267L556 282L579 279L587 293L615 291L600 316L589 324L592 330L583 335L581 345L574 350L573 359L565 364L564 373L555 380L554 388L548 394L545 404L537 410L536 419L529 425L526 434L518 442L513 453L496 477L469 474L452 489L421 480L391 485Z') +
  line('M382 454Q414 382 468 321Q486 300 498 276M415 464Q444 393 499 332Q517 314 527 290M453 462Q498 407 522 359');

const wakino =
  fossil('M342 457Q345 418 361 389L368 384L368 376L375 370L376 361L384 356L386 347L393 343L395 335L403 330L405 323L413 318L416 311L423 306L427 297L437 294L442 285L452 283L460 275L472 275L483 262L505 264L517 248L532 259L552 255L560 277L576 288L565 302L563 312L553 320L552 328L544 335L544 344Q528 368 518 400Q508 425 508 453Q470 478 421 480Q373 483 342 457Z') +
  line('M361 452Q379 398 426 342Q452 311 490 286M384 462Q417 397 475 335Q495 314 519 298M419 461Q447 397 503 348M456 458Q471 415 497 381M371 466q63 17 117-11');

// Craterosaurus preserves the arch, not the cylindrical centrum or a plate.
const crater =
  fossil('M268 413Q268 391 296 379L327 373L350 346L357 316L380 302L409 305L431 322Q457 351 486 350Q511 349 539 320L553 291L585 291L610 308L612 337L631 349L673 357L702 379L691 410L669 422L640 422L618 439L598 436Q570 452 552 473L532 478L517 465L504 479L481 484L460 469L437 479L411 463L395 469L378 449L347 444L326 454L293 443Z') +
  line('M300 402Q342 410 377 373Q406 345 429 361Q457 386 490 383Q532 378 558 354Q573 340 600 350Q626 378 668 375M359 430Q396 406 426 411Q464 440 501 422Q548 402 574 388Q608 375 630 397M460 451q31 12 65-10');

// Yadagiri and Ayyasami's plate interpretation is disputed; show the reported shape only.
const dravido =
  fossil('M283 483Q303 449 335 429Q367 405 404 376Q445 336 470 298L501 251L521 230L538 237L543 261L554 276L557 304L571 318L573 345Q582 385 595 403L622 419L648 418L669 438L688 459L674 481Q646 500 601 502Q542 503 497 498Q444 493 401 506Q341 523 294 509Z') +
  line('M321 483Q373 467 418 430Q464 391 502 312M386 489Q447 455 481 410Q530 344 528 285M462 484Q528 457 548 370M313 500Q360 503 403 492Q444 481 486 485Q576 499 655 476');

const drawings = {
  unquillosaurus: ['d5-15', 'Unquillosaurus', unquillo, ['One long hip bone'], 'This hip bone probably pointed backward.'],
  shaochilong: ['d5-15', 'Shaochilong', shao, ['Upper jaw and skull pieces', 'One neck bone']],
  siamotyrannus: ['d5-15', 'Siamotyrannus', siamotyrannus, ['Hip bones', 'Back and tail bones']],
  spinostropheus: ['d5-16', 'Spinostropheus', spino, ['One neck bone', 'Flat bump on the bone'], 'This neck bone helped give Spinostropheus its name.'],
  tameryraptor: ['d5-16', 'Tameryraptor', tamery, ['Skull, spine and rib pieces', 'Hip and leg bones']],
  tarascosaurus: ['d5-16', 'Tarascosaurus', tarasco, ['Hip end of a thigh bone'], 'Only the upper part of this thigh bone survived.'],
  tratayenia: ['d5-16', 'Tratayenia', trata, ['Spine and rib pieces', 'Hip bones']],
  ulughbegsaurus: ['d5-17', 'Ulughbegsaurus', ulugh, ['Upper jaw piece', 'Piece from older rocks'], 'Both pieces come from the upper jaw.'],
  velocisaurus: ['d5-17', 'Velocisaurus', velo, ['Lower leg bones', 'Foot bones']],
  veterupristisaurus: ['d5-17', 'Veterupristisaurus', veter, ['One tail bone', 'Two ridges'], 'This bone comes from the middle of the tail.'],
  xenotarsosaurus: ['d5-17', 'Xenotarsosaurus', xeno, ['Two back bone pieces', 'Right leg and joined ankle']],
  yuanmouraptor: ['d5-18', 'Yuanmouraptor', yuan, ['Skull and lower jaw', 'Neck and first back bone']],
  genusaurus: ['d5-18', 'Genusaurus', genu, ['Bones near the hip', 'Thigh, knee and foot bones']],
  llukalkan: ['d5-18', 'Llukalkan', llu, ['Skull pieces', 'Part of the braincase']],
  siamraptor: ['d5-18', 'Siamraptor', siam, ['Skull and lower jaw pieces', 'Spine, hip and limbs']],
  tralkasaurus: ['d5-18', 'Tralkasaurus', tralka, ['Upper jaw with four teeth', 'Spine, rib and hip pieces']],
  orthogoniosaurus: ['d6-15', 'Orthogoniosaurus', ortho, ['Tooth piece with one straight edge'], 'This tooth piece is drawn much bigger.'],
  wakinosaurus: ['d6-15', 'Wakinosaurus', wakino, ['Broken tooth with tiny points'], 'The tip of this tooth is missing.'],
  craterosaurus: ['d6-15', 'Craterosaurus', crater, ['Top part of one back bone'], 'This bone did not tell us what the plates looked like.'],
  dravidosaurus: ['d6-15', 'Dravidosaurus', dravido, ['Piece that might be a plate'], 'Scientists disagree about what animal left this fossil.'],
};

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
    for (const [id, [, name, art, keys, caption = inferred]] of Object.entries(drawings)) {
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(name, art, keys, caption)}`);
      const bad = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
        const { x, y, width, height } = node.getBBox();
        return x < 55 || x + width > (nodes.length === 4 && y > 589 && x < 490 ? 473 : 895) || y + height > 660;
      }).map(node => node.textContent));
      const bounds = await page.locator('#art').evaluate(node => {
        const { x, y, width, height } = node.getBBox();
        return x > 54 && x + width < 910 && y > 158 && y + height < 565;
      });
      if (bad.length || !bounds) throw new Error(`Artwork or text outside card area: ${id}: ${bad.join('; ')}`);
      writeText(at('images', 'topics', `${id}-s.png`), await page.screenshot());
    }
    if (sheet) {
      const columns = 5, gap = 12, cell = 306, rows = Math.ceil(Object.keys(drawings).length / columns);
      await page.setViewportSize({ width: columns * cell + (columns + 1) * gap, height: rows * Math.ceil(cell * .75) + (rows + 1) * gap });
      await page.setContent(`<style>body{margin:${gap}px;background:white;display:grid;grid-template-columns:repeat(${columns},${cell}px);gap:${gap}px}img{display:block;width:${cell}px}</style>` +
        Object.keys(drawings).map(id => `<img alt="${id}" src="data:image/png;base64,${readFileSync(at('images', 'topics', `${id}-s.png`)).toString('base64')}">`).join(''));
      await page.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      writeText(resolve(sheet), await page.screenshot());
    }
  } finally {
    await browser.close();
  }
}

function publish() {
  for (const batch of new Set(Object.values(drawings).map(([batch]) => batch))) {
    const updates = Object.entries(drawings).filter(([, [suffix]]) => suffix === batch).map(([id, [, name, , keys]]) => {
      const src = `images/topics/${id}-s.png`;
      if (!readFileSync(at('images', 'topics', `${id}-s.png`)).length) throw new Error(`Empty image: ${id}`);
      return [id, { src, title: `${name} — ${keys.join('; ')}`, artist: 'Wonder Patch', license: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'Made for Wonder Patch', kind: 'drawing' }];
    });
    const file = at('pipeline', 'pictures', `dinosaurs-${batch}.json`);
    const current = readJson(file);
    for (const [id, record] of updates) {
      if (!current?.[id]?.none && current?.[id]?.src !== record.src) throw new Error(`Unexpected picture record: ${id}`);
      current[id] = record;
    }
    writeJson(file, current);
  }
}

const [playwrightDir, sheet] = process.argv.slice(2);
if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-s.mjs <Playwright package directory> [sheet PNG] | --publish');
if (playwrightDir === '--publish') publish();
else await render(playwrightDir, sheet);
