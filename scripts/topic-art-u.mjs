import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { at, writeText } from '../pipeline/lib.mjs';

const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const far = '#ded5e3', ochre = '#946040', blue = '#387b86';
const inferred = 'Bright colors show fossils. Dashes show a possible shape.';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const text = (x, y, value, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${value}</text>`;
const line = (d, stroke = ochre, width = 4) => path(d, 'none', `stroke="${stroke}" stroke-width="${width}"`);
const dash = (d, fill = 'none') => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fossil = (d, fill = gold) => path(d, fill, 'stroke-width="4.5"');
const bone = (d, fill = gold, w = 8) => line(d, ink, w + 4) + line(d, fill, w);
const place = (x, y, scale, angle, art) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${art}</g>`;
const dot = (x, y, r = 5) => oval(x, y, r, r, ink, 'stroke="none"');
const hollow = (x, y, rx, ry, c = '#a66a43') => oval(x, y, rx, ry, c, 'stroke-width="2"');

function card(name, art, keys, caption = inferred) {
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
        return oval(x, 624, 11, 11, [gold, teal][i], 'stroke-width="3.5"')
          + text(x + 23, 633, key, keys.length === 1 ? 29 : 26, 720);
      }).join('')}
    </g></svg>`;
}

function leg([x, y, k, l, u, v, top, ankle], c, toes = 0) {
  return dash(`M${x-top} ${y}Q${x-top-6} ${y+25} ${k-top*.65} ${l}
    Q${u-ankle} ${v-28} ${u-ankle} ${v-10}q${-26-toes} 9 ${-26-toes} 18q8 11 ${ankle+22+toes} 7q${ankle+12} 4 ${ankle+10} -9
    L${u+ankle} ${v-13}Q${u+ankle+4} ${v-43} ${k+top*.62} ${l}
    Q${x+top+12} ${y+24} ${x+top} ${y}Q${x} ${y-18} ${x-top} ${y}Z`, c);
}

function pose({ body, rim, c, eye, mouth, back, front, stride = 59, arm, toes = 0 }, evidence) {
  const other = (p, lift) => p.map((v, i) =>
    i === 0 ? v + 5 : i === 2 || i === 4 ? v + stride : i === 5 ? v - lift : i === 6 ? v - 4 : v);
  return (front ? leg(other(front, 13), far) : arm ? dash(arm[0], far) : '')
    + leg(other(back, front ? 13 : 10), far, toes)
    + (rim ? path(body, c, 'stroke="none"') + dash(rim) : dash(body, c))
    + (front ? leg(front, c) : arm ? dash(arm[1], c) : '')
    + leg(back, c, toes) + evidence + line(mouth, edge, 3.6) + dot(...eye);
}

function longBone(x, y, endX, endY, w, c = teal) {
  const n = Math.hypot(endX - x, endY - y);
  return place(x, y, 1, Math.atan2(x - endX, endY - y) * 180 / Math.PI,
    fossil(`M${-w} 4q${w} -12 ${2*w} -3q4 ${n*.15} ${-w*.22} ${n*.3}
    Q${w*.27} ${n*.54} ${w*.6} ${n*.78}q${w*.34} ${n*.1} ${w*.15} ${n*.22}
    q${-w*.65} 5 ${-w*1.44} 0Q${-w*.85} ${n*.89} ${-w*.52} ${n*.78}
    Q${-w*.33} ${n*.55} ${-w*.68} ${n*.28}Q${-w-4} 13 ${-w} 4Z`, c));
}

function vertebra(x, y, s, a = 0, tall = 0, c = gold) {
  return place(x, y, s, a, fossil(`M-15 0l5-7 8-2 4 ${-8-tall} 7 1 3 ${13+tall} 5 4q6 8-3 13l-26 0q-7-4-3-14Z`, c)
    + line('M-11 5q12 5 23 0', c === teal ? blue : ochre, 2));
}
const row = (pts, c = gold) => pts.map(([x, y, s, a, tall]) => vertebra(x, y, s, a, tall, c)).join('');
const run = (n, x, y, dx, dy, s, ds, angle, c) => row(Array.from({ length: n }, (_, i) =>
  [x + i*dx, y + i*dy, s + i*ds, angle]), c);
const hip = (x, y, s, c = teal) => place(x, y, s, 0,
  fossil('M-46-7l11-13q21 2 43-8l33 4 22 12-12 10-23 1-14 13-13-3-8-12-21 7-17 1Z', c)
  + line('M-32-8q30-4 51-11l29 3', c === teal ? blue : ochre, 3));
const ribs = (x, y, n, c, step = 19, l = 45) => Array.from({ length: n }, (_, i) =>
  bone(`M${x+i*step} ${y-i%3*3}q-17 10 ${-10+i*2} ${l-i%3*6}`, c, 5)).join('');
const slots = (n, x, y, step, curve, rx = 6, ry = 4, c) => Array.from({ length: n }, (_, i) =>
  hollow(x + i*step, y + curve(i), rx, ry, c)).join('');

const loph = {
  c:'#d8e6da', eye:[240,269], mouth:'M97 300q36 7 83 0',
  body:'M96 281Q112 266 158 269Q178 244 198 248Q213 252 219 257Q244 247 267 262Q292 282 316 307Q354 337 403 323Q492 289 560 302Q614 307 670 338Q783 380 899 330Q853 383 764 391Q709 398 658 376Q613 433 503 446Q423 459 354 426Q309 401 266 343Q245 317 220 311Q140 325 98 308Q86 301 96 281Z',
  front:[380,384,372,454,355,524,21,10], back:[584,370,542,445,565,524,35,16],
};
const lurd = {
  c:'#eee0c8', eye:[191,263], mouth:'M94 286q34 7 66 0',
  body:'M91 274Q105 252 173 248Q207 238 233 258Q260 279 299 302Q327 317 369 297Q457 249 566 279Q625 291 686 341Q774 400 895 364Q850 413 775 422Q734 428 677 402Q652 467 549 489Q432 512 346 472Q312 453 289 399Q254 337 216 301Q145 321 99 305Q83 299 91 274Z',
  front:[356,413,347,467,327,523,35,18], back:[593,411,558,467,568,524,47,25], stride:70,
};
const macro = {
  c:'#dce7d4', eye:[170,245], mouth:'M100 267q26 5 53 0',
  body:'M93 255Q116 239 140 237Q169 221 194 233Q212 238 229 256Q283 303 361 319Q407 330 449 313Q524 283 589 302Q624 316 672 342Q780 399 903 350Q867 395 781 408Q713 417 648 385Q614 422 530 432Q460 441 408 417Q342 393 289 348Q239 301 195 279Q151 294 105 279Q86 271 93 255Z',
  arm:['M423 357q21-5 32 11l-12 30 23 13-5 9-17 1-26-15 9-22Z','M398 357q20-8 34 10l-12 35 21 15-8 11-15-2-22-15 8-28Z'],
  back:[567,358,518,437,549,526,29,12], stride:60, toes:4,
};
const moreBody = 'M97 283Q110 263 163 263Q196 246 221 250Q265 243 290 272Q322 321 366 323Q389 322 411 311L607 310Q648 309 690 342Q783 397 896 329Q855 391 771 405Q718 415 656 385Q594 449 501 450Q406 459 345 412Q294 373 250 321Q228 312 199 313Q137 328 99 307Q89 301 97 283Z';
const more = {
  c:'#e8decf', eye:[236,272], mouth:'M98 297q40 8 82-1', body:moreBody,
  rim:moreBody.replace('L607 310', 'M607 310').slice(0, -1),
  front:[377,386,372,457,357,524,22,12], back:[586,369,546,436,567,524,36,18],
};
const morro = {
  c:'#d9e6e7', eye:[167,238], mouth:'M105 253q28 6 48 1',
  body:'M102 245Q113 228 146 229Q165 217 185 225Q206 234 218 256Q246 298 297 304Q353 313 399 288Q466 258 516 277Q552 290 604 320Q737 369 893 312Q834 365 739 378Q661 392 587 355Q544 390 464 397Q372 406 312 378Q253 349 198 269Q176 280 141 272L110 270Q96 267 102 245Z',
  arm:['M345 329q15-4 26 10l-6 22 15 12-7 7-15-7-10-9 3-16Z','M320 334q14-6 23 9l-9 29 22 13-7 9-14-4-22-13 5-21Z'],
  back:[497,332,437,416,472,525,21,9], stride:65, toes:11,
};
const nan = {
  c:'#e1e7d2', eye:[235,288], mouth:'M105 318q38 8 80 0',
  body:'M102 299Q118 283 175 283Q204 277 231 264Q259 262 282 282Q311 318 345 337Q375 355 422 336Q510 305 587 318Q638 323 688 355Q799 408 891 377Q834 428 752 428Q704 429 652 395Q603 447 527 464Q427 484 361 439Q309 405 266 351Q241 331 207 331Q139 342 106 326Q93 321 102 299Z',
  front:[388,394,381,453,365,523,17,9], back:[590,384,547,448,568,524,33,15],
};
const nanyang = {
  c:'#dadfea', eye:[209,249], mouth:'M111 273q26 8 63 0',
  body:'M109 257Q134 241 167 241Q187 226 219 232Q243 237 260 258Q304 315 353 314Q405 318 457 290Q531 266 604 299Q669 331 733 334Q828 340 897 293Q855 353 771 367Q704 382 629 350Q579 402 493 424Q403 442 344 395Q293 366 243 297Q220 281 189 284Q145 296 114 282Q100 278 109 257Z',
  front:[367,361,361,431,348,523,18,10], back:[570,345,524,434,550,524,30,15], stride:60,
};
const noto = {
  c:'#e7e5d1', eye:[233,231], mouth:'M164 251q23 6 46-2',
  body:'M161 241Q172 222 207 219Q231 207 252 215Q273 223 284 246Q305 285 343 294Q386 303 425 286Q481 262 535 288Q579 312 626 335Q771 384 889 340Q812 394 738 397Q665 405 604 368Q550 412 486 408Q395 416 340 376Q292 338 260 266Q219 278 173 267Q152 261 161 241Z',
  arm:['M359 328q17-4 24 10l-4 25 18 12-7 8-15-3-19-14 3-19Z','M339 323q18-5 27 12l-11 25 17 14-6 11-14-4-20-18 7-21Z'],
  back:[503,335,455,422,486,524,20,8], stride:55,
};
const oblito = {
  c:'#e8decd', eye:[206,259], mouth:'M109 286q36 7 62 1',
  body:'M105 274Q121 252 162 253Q183 238 209 240Q249 238 273 267Q309 317 355 322Q403 326 450 301Q518 275 578 294Q618 310 662 338Q755 386 893 331Q839 389 763 400Q699 414 633 379Q580 439 502 448Q424 463 354 424Q296 392 248 324Q226 302 200 304Q139 311 111 300Q98 292 105 274Z',
  front:[369,377,346,449,331,524,20,12], back:[554,365,508,438,527,524,37,17], stride:78,
};
const paludo = {
  c:'#d9e6d8', eye:[231,276], mouth:'M96 310q36 8 82 0',
  body:'M93 293Q106 275 144 276Q178 276 210 254Q248 245 277 269Q305 304 340 324Q378 347 416 326Q496 295 560 304Q625 310 676 348Q786 400 894 347Q840 411 755 417Q696 421 652 389Q594 448 516 458Q429 476 353 434Q314 410 257 344Q240 324 215 322Q147 342 102 326Q86 320 93 293Z',
  front:[382,389,375,455,358,523,24,13], back:[579,370,535,441,556,523,35,16], stride:65,
};
const para = {
  c:'#d9e5e6', eye:[255,269], mouth:'M91 300q43 9 92 0',
  body:'M88 281Q105 260 150 262Q183 260 214 246Q251 235 276 250Q309 277 334 305Q371 339 411 324Q493 292 571 299Q633 309 685 339Q794 379 891 325Q835 389 762 402Q708 408 656 383Q596 451 495 460Q412 465 350 423Q312 397 266 339Q244 317 213 314Q145 334 98 319Q80 310 88 281Z',
  front:[388,381,385,452,371,524,22,12], back:[586,370,548,448,573,524,36,16], stride:60,
};

// The fragment-only cards do not add missing jaw tips, teeth, or skull outlines.
const mather = () =>
  fossil('M146 320L170 288Q214 264 268 266L302 235Q330 221 352 239L391 272Q439 270 481 295L526 305L545 331L524 357Q420 382 326 370L240 356L174 352Z')
  + fossil('M156 328Q239 325 308 344Q428 356 539 326L526 354Q442 386 334 372L246 361L172 355Z','#e7ad56')
  + line('M168 314Q231 290 281 295L325 255Q346 248 363 267M304 324Q399 350 497 326')
  + slots(8, 189, 345, 43, i => 17*Math.sin(i/8*Math.PI), 9, 4)
  + place(648, 369, 1, -12,
    fossil('M-39-55Q-20-74 22-61L44-49L39-20L28 21L11 39L9 76L-4 84L-13 40L-35 24L-49-8Z',teal)
    + fossil('M-39-55Q-20-74 22-61L44-49L39-20L28 21L11 39L-13 40L-35 24L-49-8Z','#9bdee1')
    + [-28,-16,-4,8,20,32].map((x,i) => line(`M${x} ${-51-i%2*6}q-8 38 ${Math.round(-x*.75)} ${79-i%3*4}`,blue,3)).join(''))
  + place(784, 401, .77, 14,
    fossil('M-29-58L-10-67L14-61L36-46L45-24L38 8L15 38L7 85L-10 73L-14 40L-35 19L-46-16Z',teal)
    + fossil('M-29-58L-10-67L14-61L36-46L45-24L38 8L15 38L-14 40L-35 19L-46-16Z','#9bdee1')
    + line('M-9-56Q-13-13 1 35M-27-45Q-30-4-11 27M14-51Q27-10 12 32',blue,3.5));

const minq = () =>
  fossil('M141 330Q191 304 242 299L285 250L317 244L366 280L428 292L480 318L493 343Q439 378 364 367Q313 350 255 358L161 352Z')
  + fossil('M150 336Q238 345 291 337Q327 334 364 352Q416 366 487 335L490 347Q417 382 361 368Q317 350 259 359L159 352Z','#e7ad56')
  + line('M201 326Q278 315 302 267M325 314Q379 327 436 319')
  + slots(12, 182, 346, 24, i => -3*Math.sin(i*.75)+i*.7, 5, 3)
  + fossil('M164 435q26-17 65-15l106-9 90 3q26-11 43-38l24-6 9 19-17 32 13 26-38 14-102 11-132-7-53-14Z')
  + line('M192 446q120 15 252-7m-30-15q29-13 53-39')
  + fossil('M610 323q28-37 68-32l33 6 25-9 34 18 11 32-17 22 14 21-18 26-45 2-15 21-46-6-10-20-34-14-11-36Z',teal)
  + line('M617 340q29-24 59-19l25 13 42-19m-116 55 34 13 33-13 23 8 43-12',blue)
  + hollow(706,382,14,10,'#438590');

const obeli = () =>
  fossil('M269 282l31-6 34 9q90 18 181 3l49-15 15-32 18-20 42 12 12 30-22 37-7 48 38 46-33 39-67 22-103-4-95-15-82-18-10-31 12-30-16-28 16-23Z')
  + fossil('M283 300q142 36 272-2l24-25 37-8-13 35-50 30q-106 24-239-5l-39-12Z','#e7ad56')
  + slots(8, 311, 309, 32, i => 11*Math.sin(i/7*Math.PI), 10, 6)
  + line('M300 367q144 36 273-4m-262 35q107 40 263 15l40-19m-43-80q13-39 47-68');

const owen = () =>
  fossil('M214 356Q259 346 295 330Q353 298 444 296Q545 286 637 309L676 292L723 297L749 323L730 348L755 371L738 403L655 427L541 448L411 439L332 414L266 397L228 378Z')
  + fossil('M225 367Q291 370 343 340Q430 310 510 323L609 331L675 316L713 319L720 334Q662 363 590 367Q510 349 433 353Q334 367 267 386Z','#e7ad56')
  + Array.from({length:13}, (_, i) => place(318 + i*25, 343 - 27*Math.sin(i/12*Math.PI), .63, -13+i*1.5,
    fossil('M-15 7L-15-11L-9-22L0-28L9-23L16-11L13 7L0 13Z','#ffe6a7') + line('M0-22v28m-7-22 1 18m13-18-1 18',ochre,2.6))).join('')
  + line('M282 389Q386 365 455 386Q580 412 723 356M380 410Q505 460 676 398');

const parei = () =>
  fossil('M179 398Q204 381 229 349L262 304L285 265L318 253L346 271L345 302L381 321Q463 329 518 308L596 277L652 247L682 239L709 250L734 231L757 229L770 249L791 250L797 277L784 304L791 325L775 358L755 378L724 388L705 377L681 390Q583 369 496 369L407 385L358 397L332 431L296 469L266 453L258 422L221 423L193 414Z')
  + fossil('M237 379L279 334L321 300Q355 327 382 333L337 358L309 406L288 420L263 412L268 392Z','#e3a751')
  + path('M279 379L313 334L348 327Q337 346 316 357L297 395L280 400Z','#99704f','stroke-width="3"')
  + line('M188 401Q244 409 270 389m92-44q83 17 171-22Q673 266 745 255m-204 94q127-12 215-28m-340 13 10 13-7 10 7 12-5 13m-114 36-20 32');

const portell = () =>
  fossil('M156 402Q182 407 215 395L273 357Q310 327 370 326L506 317L592 318Q625 307 644 275L658 233L692 219L727 231L733 262L710 300Q691 332 701 364L746 388L778 395L801 413L777 434L708 446L590 447L435 442L300 434L206 440L170 429Z')
  + fossil('M222 399L282 363Q316 338 371 337L521 328L592 330Q636 325 657 288L680 251L702 247Q687 297 663 328L613 357L511 365L372 371Q286 377 222 409Z','#e8ad55')
  + slots(16, 321, 354, 18, i => -i*.7, 5.5, 3.4)
  + hollow(510,386,29,13,'#956145')
  + line('M486 391q25 10 47-3m-211 18q105 13 230 13 95 2 156-12M639 373q-54 30-109 24');

const vayu = () =>
  place(474, 335, 1, 70,
    fossil('M-55-198Q-32-216-5-203L11-211L36-193L47-173L29-150Q13-125 12-90L9 59Q12 113 34 158L37 184L19 197L-22 197L-41 180L-37 151Q-20 106-19 61L-24-88Q-27-132-48-160L-62-178Z')
    + line('M-46-182Q-15-179 17-193m-44 35q23 48 19 117l7 124q3 48 22 88m-50 1q16-29 20-50')
    + fossil('M-40 186Q-32 164-29 140L-22 109L-6 104L8 111L14 147L31 169L45 177L44 199L25 217L-24 219L-47 211L-52 198Z',teal)
    + line('M-15 176q14 5 31 1m-41 21q18 7 38 1',blue,5)
    + line('M-19 120q-6 15-5 30',blue,3));

const shuang = () =>
  fossil('M170 319Q194 286 239 281L329 284L400 269L440 274L480 232L515 222L549 245L582 285L652 300L720 299L748 319L734 339Q648 365 546 355L434 360L341 349L257 351L185 341Z')
  + fossil('M170 319Q194 286 239 281L329 284L359 280L345 302L306 310L266 306L230 324L197 333L181 331Z','#efb559')
  + slots(18, 350, 340, 21, i => 6*Math.sin(i/4), 5, 3)
  + line('M359 327L420 308L468 278L503 247m17 29q42 37 142 39')
  + fossil('M188 429l36-14 66 4 143-12 115-10q37-14 64-46l28 6 7 34-13 21 41 13-27 27-119 20-140 11-116-4-58-18-29-17Z',teal)
  + line('M218 440Q304 453 409 430L544 425Q603 420 625 379M290 462Q450 469 602 440',blue)
  + slots(19, 278, 437, 17, i => -.8*i, 4, 2.6, '#3b818d');

const siam = () =>
  fossil('M179 426Q220 389 266 370L341 330L414 264L462 222L488 221L543 272L611 327L701 378L761 406L773 427L743 451L644 469L514 470L402 478L308 471L212 458L183 445Z')
  + fossil('M192 432Q278 411 381 427Q485 439 593 423Q675 412 758 415L768 429Q702 463 599 463L515 469L403 478L300 466L214 458Z','#eab056')
  + line('M229 418Q322 380 412 342Q488 311 555 351L714 407M407 334L469 251L487 245L568 322')
  + slots(25, 232, 449, 21, i => 13*Math.sin(i/24*Math.PI)-i*.56, 5.6, 3.7);

const siri = () => dash('M133 342Q153 299 253 296Q298 287 350 255Q428 207 512 215Q589 222 635 270Q686 298 770 349Q810 377 808 445Q767 408 722 401Q677 400 624 433Q576 467 508 462Q449 447 385 430Q321 412 276 422Q198 434 148 407Q124 391 133 342Z','#e2e7d7')
  + fossil('M149 350Q164 331 217 326L263 327L289 338L280 359L218 368L174 366Z')
  + fossil('M256 356L295 328L334 322L369 294L399 301L445 339L488 347L491 362L441 376L377 373L314 381L261 373Z')
  + fossil('M181 388Q250 386 298 384L379 380Q439 374 462 352L484 351L487 379L481 400L442 415L350 421L260 415L202 409Z')
  + fossil('M433 266q28-23 53-23l14-11 54 9 24 18 15 31-15 29-31 3-16 22-29-11-5-25-37 3-25-20Z',teal)
  + line('M446 260q57-32 115-9m-66 15q34-8 65 5m2 20q-24 10-32 37',blue)
  + hollow(547,299,12,8,'#3b818d')
  + line('M142 375q43 19 116 11l112-7',edge,4) + dot(438,296,6);

function yunyang() {
  const body = 'M106 254Q121 232 163 228L215 218Q250 204 277 220Q295 232 304 261Q333 298 367 300Q432 264 494 267Q555 267 615 310Q747 345 894 302Q851 351 768 368Q683 382 603 348Q560 399 472 400Q411 410 348 380Q315 356 265 295Q238 302 210 292Q145 307 116 288Q99 281 106 254Z';
  const hipAt = [529, 346], c = '#e5dccc';
  const limb = ([[x,y],[k,l],[a,b],[u,v]], w, fill) => dash(
    `M${x-w} ${y-9}Q${k-w} ${l-21} ${k-11} ${l+5}L${a-7} ${b+5}L${u-9} ${v-4}
     Q${u-33} ${v-5} ${u-42} ${v+6}Q${u-47} ${v+13} ${u-33} ${v+12}L${u-8} ${v+8}
     Q${u-15} ${v+17} ${u-1} ${v+14}L${u+13} ${v+6}L${a+8} ${b}L${k+12} ${l}
     Q${x+w+18} ${y+19} ${x+w} ${y-3}Q${x+2} ${y-22} ${x-w} ${y-9}Z`, fill);
  const forks = [[321,284,.58,37],[344,296,.63,24],[366,301,.67,5],[390,296,.74,-9],[414,290,.76,-9]].map(
    ([x,y,s,a]) => place(x,y,s,a, fossil('M-14 0l7-8 2-9-11-12 5-5 14 12 11-15 7 3-10 19 2 13 4 7-6 8-25-1Z')
       + line('M-10 4q12 5 22 0',ochre,2.5))).join('');
  return limb([[hipAt[0]+5,hipAt[1]-5],[522,408],[578,458],[561,514]],24,far)
    + dash(body,c)
    + limb([hipAt,[472,413],[527,466],[488,527]],29,c)
    + dash('M351 339Q369 334 381 349Q390 368 376 385L350 406L332 409L330 402L350 389L335 397L327 391L343 379L361 363Z',c)
    + line('M109 278Q158 289 211 274L253 274',edge,4) + dot(256,241)
    + row([[289,266,.53,53],[305,276,.56,41],[438,284,.72,-9],[464,281,.71],[490,282,.68,5],[515,285,.67,7]])
    + forks + ribs(389,310,4,teal,25,40)
    + bone('M620 341l-7 18-13 11m44-20-7 14-9 9',teal,6);
}

const drawings = {
  // Gates & Lamb (2021), FMNH P27383 and AUMP 2295.
  lophorhothon: ['d4-20','Lophorhothon',['Nose and skull pieces','Spine, hip and leg bones'],() => pose(loph,
    fossil('M171 278q9-17 21-21l11 1 15 10-13 10-18 3Z') + fossil('M219 275l13-8 18 2 12 10-5 11-19-4-13 8-9-7Z')
    + fossil('M153 292l41-8 16-9 14 3-8 15-21 7-39 1Z')
    + row([[278,309,.50,38],[299,322,.51,34],[321,333,.49,21],[426,342,.59,-13],[451,335,.64,-10],[478,327,.64,-6],[504,326,.64],[531,327,.64,5],[556,330,.61,7]],teal)
    + run(10,628,347,19,3,.56,-.025,9,teal) + hip(584,356,.92)
    + longBone(581,375,546,444,13) + longBone(546,448,565,507,9))],
  // Taquet & Russell (1999), MNHN GDF 1700.
  lurdusaurus: ['d4-20','Lurdusaurus',['Skull and spine bones','Hip, leg and thumb bones'],() => pose(lurd,
    fossil('M150 276l17-9 17-11 12 6 6 9-19 9-21 5Z') + fossil('M193 279l19-13 9 7-7 14-17 4Z')
    + row([[234,291,.62,45],[250,308,.63,43],[267,324,.66,39],[287,339,.67,31],[310,350,.69,16],[337,351,.72,-7],[370,342,.76,-14],[402,327,.82,-16],[432,319,.84,-11],[463,311,.85,-4],[493,310,.87],[524,312,.86,3],[554,317,.80,10],[584,326,.74,16],[614,338,.68,19],[642,353,.64,20],[668,366,.58,18]])
    + ribs(398,351,6,gold,25,64) + hip(594,392,1.12)
    + fossil('M341 396q17-18 53-31l16-2 3 11-29 16-31 26Z',teal)
    + longBone(356,411,344,465,19) + longBone(345,467,329,509,15)
    + fossil('M328 506q-12 17-36 22 22 10 41-6l5-12Z',teal)
    + longBone(596,415,558,467,23) + longBone(558,472,570,517,17))],
  // Rozadilla et al. (2020), MUCPv-32: no skull or limb shafts.
  macrogryphosaurus: ['d4-20','Macrogryphosaurus',['Neck, back and tail bones','Ribs, chest plates and hip'],() => pose(macro,
    row([[214,263,.47,33],[231,275,.51,36],[248,288,.53,38],[266,301,.55,34],[286,313,.56,30],[306,324,.57,24],[328,333,.58,20],[351,341,.59,12],[374,344,.60,3],[397,343,.61,-6]])
    + row([[418,340,.59,-12],[438,334,.60,-14],[459,328,.62,-11],[480,323,.64,-8],[502,319,.64,-5],[523,317,.66],[545,318,.65,5],[567,324,.64,12],[590,330,.63,13],[612,337,.60,14]])
    + run(8,635,344,18,4,.54,-.035,13)
    + ribs(424,349,5,teal,19,44)
    + fossil('M415 365q14-8 37-2l13 7-7 7-34 4-12-6Z',teal)
    + fossil('M450 383q22-12 49-4l8 8-18 7-37-1Z',teal)
    + fossil('M490 367q20-8 41-3l9 7-11 7-35 0Z',teal)
    + fossil('M503 400q15-8 39-5l9 6-11 9-32 1Z',teal)
    + hip(563,346,.75) + bone('M567 352l-20 38m32-33 20 27',teal,6))],
  // Godefroit et al. (2017), MMS/VBN-02-102 and referred isolated teeth.
  matheronodon: ['d4-20','Matheronodon',['Part of the upper jaw','Two of the big teeth'],mather,'It had very large teeth with raised lines.'],
  // Longrich et al. (2024), MHNM.KHG.1395.
  minqaria: ['d4-20','Minqaria',['Upper and lower jaw bones','Bones around the brain'],minq,'Joined bones show this was a small adult.'],
  // Gasulla et al. (2015), CMP-MS-03: the dorsal silhouette is deliberately open.
  morelladon: ['d4-21','Morelladon',['Tall back bones','Hip and shin bones'],() => pose(more,
    row([[405,338,.73,-11,51],[436,332,.78,-8,69],[470,325,.84,-3,81],[506,322,.89,1,90],[545,320,.88,5,80],[583,324,.80,7,68]])
    + ribs(409,350,4,gold,25,54) + hip(585,354,1.02)
    + bone('M566 369l-27 34m52-31 31 34',teal,7) + longBone(547,439,565,512,11)),
    'Tall back bones. We do not know the shape above them.'],
  // Rozadilla et al. (2016), MACN-Pv 197: separate ends of the right thigh/shin and foot parts.
  morrosaurus: ['d4-21','Morrosaurus',['Thigh and shin pieces','Long foot bones'],() => pose(morro,
    fossil('M482 339q13-13 25-3l-4 14-12 7-7 17-12-4 7-14Z')
    + fossil('M439 393l11-9 10 8-10 11-5 18-14-1-3-11Z')
    + fossil('M435 423l15-3 7 14 3 15-12 4-8-13Z')
    + fossil('M451 474l10-3 7 16 3 11-12 5-5-9Z')
    + bone('M465 500l-3 11-11 9m19-17-8 21m-13 1-13 4',teal,6))],
  // Mo et al. (2007), NHMG 8142: maxilla, dentary, single cervical, limb and ischium.
  nanningosaurus: ['d4-21','Nanningosaurus',['Upper and lower jaw bones','Neck, hip and leg bones'],() => pose(nan,
    fossil('M145 306l39-6 24-25 10-4 10 23 29 8-8 10-40 6-53 1Z')
    + fossil('M143 323l44-4 32 2 18-9 5 8-16 15-56 3-27-5Z')
    + line('M168 316q30-3 52-11',ochre,2.5)
    + vertebra(307,325,.57,29,0,teal)
    + bone('M585 382q13 21 40 40l15 9 4 8-13 0-21-14-29-31',teal,7)
    + longBone(390,395,380,450,7)
    + longBone(590,387,547,449,15) + longBone(550,454,568,512,10))],
  // Xu et al. (2000), IVPP V 11821: partial spine and tail, limbs and ischium.
  nanyangosaurus: ['d4-21','Nanyangosaurus',['Back and tail bones','Arm, hand and leg bones'],() => pose(nanyang,
    row([[433,320,.60,-14],[456,311,.63,-12],[480,304,.65,-7],[505,301,.65],[531,303,.65,4],[556,309,.64,9],[580,315,.63,12],[602,323,.6,18]])
    + run(13,631,336,17,1.35,.57,-.026,8)
    + longBone(369,364,360,428,9) + longBone(361,433,352,495,6)
    + bone('M351 501l-9 17-10 8m22-24-5 23m8-22 1 18',teal,4.3)
    + longBone(569,354,525,431,13) + longBone(528,438,548,504,8))],
  // Ibiricu et al. (2014), UNPSJB-PV 942.
  notohypsilophodon: ['d4-21','Notohypsilophodon',['Spine and rib pieces','Arm and leg bones'],() => pose(noto,
    row([[286,274,.46,37],[303,287,.46,30],[321,301,.45,23],[340,310,.43,13],[401,315,.53,-12],[423,307,.52,-9],[445,301,.54,-7],[468,297,.55],[491,298,.56,4],[513,303,.55,11],[534,307,.54,15],[622,351,.42,14],[641,355,.40,12],[658,358,.38,11],[675,360,.36,9]])
    + ribs(409,330,4,gold,19,34)
    + longBone(345,330,339,356,5) + longBone(340,359,359,375,4)
    + longBone(499,342,457,421,9) + longBone(456,424,482,503,6)
    + bone('M460 429l26 72m-3 13-11 10m13-8-5 13',teal,4))],
  // Czepiński & Madzia (2025), MDE D30.
  obelignathus: ['d4-21','Obelignathus',['One thick lower jaw piece'],obeli,'The front of this thick jaw bone is missing.'],
  // Sánchez-Fenollosa et al. (2023), MAP-8290–8299 with associated tooth and claw.
  oblitosaurus: ['d4-22','Oblitosaurus',['A tooth and thumb claw','Back leg and foot bones'],() => pose(oblito,
    place(182,285,.42,9,fossil('M-10 7l-3-16 5-8 7-3 11 6 5 11-5 10-6 8-9-1Z') + line('M0-12l-1 18',ochre,2))
    + fossil('M332 508q-8 16-31 22 20 11 36-10l2-9Z')
    + longBone(553,370,508,438,16) + longBone(510,442,526,500,12)
    + bone('M517 448l17 55m-7 1-8 15-20 10m30-24-1 17-10 10m14-27 5 17-7 8',teal,6))],
  // Galton (2009), NHMUK PV R2998.
  owenodon: ['d4-22','Owenodon',['Part of the lower jaw'],owen,'Some teeth are still in this jaw.'],
  // Sacamoto et al. (2026), NHMUK PV R 16396.
  paludohadros: ['d4-22','Paludohadros',['Skull and lower jaw bones','Tail, hip and limb bones'],() => pose(paludo,
    fossil('M108 291q22-9 51-8l42-4 8 8-24 11-58 8-18-5Z') +
    fossil('M193 273l34-12 27 4 18 14-10 12-28-7-25 5Z') +
    fossil('M112 308l44-3 37-12 30 6 22-7 7 12-31 17-52 3-52-6Z')
    + row([[649,361,.55,18],[671,373,.51,18],[694,382,.46,13]],teal)
    + fossil('M369 370q9-18 40-27l13-1 3 8-24 14-28 21Z',teal) + longBone(383,389,375,450,12)
    + longBone(375,457,360,508,7) + bone('M361 510l-10 13m8-12-3 13',teal,5)
    + bone('M583 370q-6 20 29 48l15 3',teal,7)
    + longBone(577,379,536,440,15) + longBone(539,447,552,497,9)
    + bone('M553 501l-8 20m11-20-4 21m8-20-2 19',teal,4.5))],
  // Prieto-Márquez et al. (2006), Prieto-Márquez & Wagner (2009), Serrano et al. (2021).
  pararhabdodon: ['d4-22','Pararhabdodon',['Upper jaw bone','Spine, ribs and limb bones'],() => pose(para,
    fossil('M146 285l38-8 30-3 12-14 15-2 13 8-7 14 14 11-13 10-52 6-47-6Z')
    + line('M155 296q51 4 91-7m-10-23-9 14',ochre,2.8)
    + vertebra(309,302,.61,41,0,teal)
    + row([[419,346,.62,-12],[444,338,.66,-12],[470,330,.69,-8],[496,326,.67,-3],[522,326,.65,4]],teal)
    + ribs(434,356,4,teal,20,46)
    + fossil('M374 367q10-15 40-26l18-1 2 9-25 13-28 21Z',teal) + longBone(390,382,385,448,13)
    + longBone(586,377,549,444,15) + longBone(550,454,561,483,9)
    + bone('M555 453q3 26 17 52',teal,4.5))],
  // Párraga & Prieto-Márquez (2019), a single scapula.
  pareisactus: ['d4-22','Pareisactus',['One shoulder blade'],parei,'This shoulder blade has a deep hollow.'],
  // Santos-Cubedo et al. (2021), MQ98-II-1 in inner view.
  portellsaurus: ['d4-22','Portellsaurus',['One lower jaw bone'],portell,'Look for the oval hollow below the tooth spaces.'],
  // Samathi et al. (2019), SM-NB A1-2. Tentatively referred pieces are omitted.
  vayuraptor: ['d5-19','Vayuraptor',['Long shin bone','Joined ankle bones'],vayu,'Two grooves cross the bone at the ankle.'],
  // Dai et al. (2020), CLGRP V0031: the forks are across the tops of select spines.
  yunyangosaurus: ['d5-19','Yunyangosaurus',['Neck and back bones','Ribs and bones under the tail'],yunyang],
  // You et al. (2003), LPM 0165 and referred LPM 0166.
  shuangmiaosaurus: ['d5-19','Shuangmiaosaurus',['Upper jaw pieces','Lower jaw bone'],shuang,'These bones came from the left side of the head.'],
  // Buffetaut & Suteethorn (2011), PRC-4. The referred tooth and braincase are omitted.
  siamodon: ['d5-19','Siamodon',['One upper jaw bone'],siam,'The upper jaw bone looks like a triangle.'],
  // Shibata et al. (2015), NRRU3001-166 and referred jaw and cranial material.
  sirindhorna: ['d5-19','Sirindhorna',['Upper and lower jaw bones','Bones around the brain'],siri],
};

const pictureFile = id => `images/topics/${id}-u.png`;

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
    for (const [id, [, name, keys, draw, caption]] of Object.entries(drawings)) {
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(name, draw(), keys, caption)}`);
      const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
        const { x, y, width, height } = node.getBBox();
        return x < 55 || x + width > (nodes.length === 4 && y > 589 && x < 490 ? 473 : 895) || y + height > 660;
      }).map(node => node.textContent));
      const fits = await page.locator('#art').evaluate(node => {
        const { x, y, width, height } = node.getBBox();
        return x > 54 && x + width < 910 && y > 158 && y + height < 565;
      });
      if (overflow.length || !fits) throw new Error(`Artwork or text outside card area: ${id}: ${overflow.join('; ')}`);
      writeText(at(pictureFile(id)), await page.screenshot());
    }
    if (sheet) {
      const columns = 5, gap = 14, cell = 300, rows = Math.ceil(Object.keys(drawings).length / columns);
      await page.setViewportSize({ width: columns * cell + (columns + 1) * gap, height: rows * cell * .75 + (rows + 1) * gap });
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
    const updates = Object.entries(drawings).filter(([, [suffix]]) => suffix === batch).map(([id, [, name, keys]]) => {
      const src = pictureFile(id);
      if (!readFileSync(at(src)).length) throw new Error(`Empty image: ${id}`);
      return [id, { src, title: `${name} — ${keys.join('; ')}`, artist: 'Wonder Patch', license: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'Made for Wonder Patch', kind: 'drawing' }];
    });
    const file = at('pipeline', 'pictures', `dinosaurs-${batch}.json`);
    const raw = readFileSync(file, 'utf8');
    const current = JSON.parse(raw.replace(/^\uFEFF/, ''));
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    let next = raw;
    for (const [id, record] of updates) {
      if (current[id]?.src === record.src) continue;
      if (!current[id]?.none) throw new Error(`Unexpected picture record: ${id}`);
      const entry = new RegExp(`^( +)"${id}": \\{\\r?\\n[\\s\\S]*?^\\1\\}`, 'm');
      if (!entry.test(next)) throw new Error(`Could not locate formatted picture entry: ${id}`);
      next = next.replace(entry, (_, indent) =>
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
if (!mode) throw new Error('Usage: node scripts\\topic-art-u.mjs <Playwright package directory> [sheet PNG] | --publish');
if (mode === '--publish') publish();
else await render(mode, sheet);
