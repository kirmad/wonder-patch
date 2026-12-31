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
const patch = (d, fill) => path(d, fill, 'stroke="none"');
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

function bird({ fill, plumage, body, wing, quilting, face, mouth, hip, feet, w = 24 }, evidence) {
  return leg([[hip[0] + 8, hip[1] - 5], ...feet[1]], w - 4, '#dfd9e7') +
    dash(body, fill) + leg([hip, ...feet[0]], w, fill) + dash(wing, plumage) +
    line(quilting, edge, 3.5) + line(mouth, edge, 3.5) + evidence + eye(...face);
}

function skull(x,y,s,a) {
  return place(x,y,s,a,
    fossil('M-65 10Q-49-2-29-7Q-12-31 13-27Q37-25 46-9L48 7L30 19L15 17L-8 12L-48 21L-66 18Z') +
    hole(14,-9,12,10) + hole(-22,5,12,4) +
    fossil('M-62 24Q-36 29-8 19L28 21L37 15L36 24Q-10 38-59 31Z'));
}

function ribbon(points, fill = gold) {
  return points.map(([x,y,a=0,s=1]) => place(x,y,s,a,fossil('M-9-4L-4-4L0-9L4-8L6-4L10-2L9 4Q0 8-9 4Z',fill))).join('');
}

const shanag = bird({
  fill:'#e6dddd', plumage:'#d1c2d5', face:[238,271], hip:[527,359],
  body:'M119 291Q144 272 194 265Q207 239 234 242Q261 236 279 264Q293 287 318 303Q350 325 398 314Q469 281 542 306Q596 329 644 335Q764 348 891 293Q872 323 845 334L858 332Q829 352 795 359L809 356Q764 379 711 378L724 373Q663 389 599 373Q541 413 449 407Q378 407 331 376Q286 350 257 310Q230 313 201 311Q152 322 121 311Q110 303 119 291Z',
  wing:'M359 332Q394 320 423 343Q447 363 427 403Q404 438 362 450L373 434L346 451L356 432L332 448L342 427L314 440L322 424Q357 405 377 377Q361 355 359 332Z',
  quilting:'M413 353Q415 388 338 425M424 369Q416 405 360 431M665 350Q745 364 844 328',
  mouth:'M119 303Q154 308 179 300',
  feet:[[[483,425],[530,477],[491,526]],[[530,415],[579,468],[564,514]]],
}, fossil('M146 292L175 280L193 276L218 257L231 262L227 271L239 278L224 284L211 282L198 292L172 296L148 299Z') +
  hole(192,285,8,3) + hole(178,288,5,2) + hole(207,275,5,3) +
  fossil('M143 307L168 305L191 303L219 294L244 294L239 301L219 307L189 313L151 314Z',teal));

const sleeping =
  dash('M261 422Q211 370 259 310Q301 261 381 274Q449 227 536 259Q620 279 660 351Q678 387 721 397Q767 408 822 378Q811 409 777 429L796 426Q747 471 692 460L706 467Q647 474 610 440Q569 474 493 478Q410 472 352 471Q293 466 261 422Z','#e7dfd1') +
  dash('M360 307Q407 268 471 281Q505 285 526 315Q529 344 503 361Q480 377 446 391L450 382L421 400L425 388L399 402L403 389L376 402L382 389L355 396L363 383L336 386L349 370L322 365Q340 329 360 307Z','#d4c2b4') +
  dash('M343 383Q321 365 296 383Q272 396 277 422Q285 444 316 449L361 447Q378 443 374 430L353 419Q359 400 343 383Z','#e7dfd1') +
  dash('M534 367Q584 353 605 384Q613 411 579 435L524 450Q505 467 477 460L465 451L438 450L426 442Q442 430 469 431Q499 423 517 403Q522 380 534 367Z','#e7dfd1') +
  line('M296 411q9 8 18 2M389 332q38-19 76-20m-51 40q38-12 69-26M634 390q36 49 112 39',edge,4) +
  fossil('M294 429Q308 433 330 427L349 430L353 442L314 443L299 438Z') +
  bone('M398 318Q427 304 446 311L416 337L383 363M382 364l-18 15-18 12M379 365l-8 19-17 9',gold,7) +
  bone('M558 382L530 407L490 435L473 442M487 441l-24 8-16-3',teal,10) +
  ribbon([[626,366,52],[635,380,51],[646,394,43],[659,405,36],[673,414,26],[687,421,14],[701,425,5],[716,426,-7],[730,424,-11],[744,421,-18],[758,416,-22]],teal);

const sinus = bird({
  fill:'#dce7d7', plumage:'#c2d3bb', face:[242,254], hip:[530,361], w:25,
  body:'M151 270Q157 264 174 258Q186 248 200 255Q216 257 225 245Q240 226 261 233Q284 236 301 269Q315 301 358 313Q388 315 423 302Q477 284 534 304Q599 332 642 341Q756 360 882 338Q862 357 835 366L849 369Q816 386 784 385L794 389Q762 400 728 392L733 398Q661 400 598 376Q557 401 480 411Q396 423 345 375Q303 335 271 303Q237 303 214 295Q186 307 155 298Q141 290 151 270Z',
  wing:'M367 340Q403 329 435 354Q457 381 430 413Q407 438 368 446L380 430L355 443L365 425L337 437L349 419L326 425Q334 405 369 386Q383 373 367 340Z',
  quilting:'M426 356Q424 388 354 419M437 367Q434 398 373 427M657 365Q738 386 824 372',
  mouth:'M148 284Q172 293 207 280',
  feet:[[[485,426],[527,474],[485,528]],[[533,418],[573,466],[562,514]]],
}, fossil('M160 272Q180 258 193 259Q206 265 220 257L239 242L252 241L249 251L231 263L211 272L183 276L166 279Z') +
  fossil('M159 290L180 290L207 284L232 286L227 293L200 297L169 299Z') +
  fossil('M501 335Q534 316 565 331L583 344L560 351L543 343L531 350L514 348L501 348Z',teal) +
  bone('M539 349L486 424L525 470L488 522L466 532M487 525l-30 0M535 349l-9 36',teal,9) +
  ribbon([[590,347],[610,352],[630,356],[650,361],[670,364],[690,368],[710,371],[730,374],[750,375],[770,375],[790,375],[810,373],[830,370]].map(([x,y])=>[x,y,5,.9]),teal) +
  line('M625 368Q730 393 828 382','#48838a',6));

const tian = bird({
  fill:'#d7e3e7', plumage:'#bfcedf', face:[238,253], hip:[511,319], w:23,
  body:'M110 263Q127 247 170 243Q204 225 238 218Q269 218 290 245Q312 282 363 283Q415 251 486 264Q550 272 586 303Q718 326 891 286Q858 316 821 328L830 326Q799 344 758 348L770 343Q688 363 579 342Q537 385 468 385Q369 395 314 345Q281 307 263 290Q226 290 201 279Q161 293 118 283Q106 277 110 263Z',
  wing:'M353 303Q369 294 390 307Q413 321 411 348Q406 369 375 395L382 377L357 396L363 378L343 389L348 372L331 379Q343 353 366 340Q370 324 353 303Z',
  quilting:'M389 314Q397 339 349 372M401 326Q401 352 372 376M605 320Q718 343 839 312',
  mouth:'M110 274Q134 281 165 271',
  feet:[[[451,411],[517,457],[474,531]],[[507,402],[574,453],[550,523]]],
}, skull(220,263,1.22,-7) + bone('M384 311L404 334L374 351L357 365M349 308l10 11 13-9',gold,7) +
  bone('M516 322L453 408L515 457L475 524L446 537M475 525l-38 2M528 322l-12 43',teal,9) +
  ribbon([[301,284,34],[315,293,25],[332,300,17],[350,304,0],[373,302,-8],[397,296,-12],[421,291],[445,290],[469,291],[493,293],[518,297],[543,302],[567,309],[593,318],[620,322],[646,326],[672,330],[698,332],[724,332],[749,330],[775,326],[801,321],[827,314]].map(([x,y,a])=>[x,y,a,.82]),gold));

const vivid = bird({
  fill:'#e7ddd0', plumage:'#ddc8ab', face:[228,262], hip:[545,346], w:30,
  body:'M142 267Q162 249 192 245Q208 229 229 230Q261 224 278 251Q308 301 352 300Q390 293 432 271Q500 252 563 284Q618 312 655 316Q754 331 885 305Q872 326 846 338L855 342Q826 355 789 358L801 362Q717 381 628 355Q566 415 467 410Q394 413 339 379Q286 345 252 296Q215 301 189 291Q165 300 139 288Q130 280 142 267Z',
  wing:'M376 314Q395 307 420 323Q440 344 425 373Q409 396 385 407L390 391L367 410L371 394L349 402L355 388L337 392Q349 372 374 354Q377 339 376 314Z',
  quilting:'M413 326Q420 352 365 389M424 339Q422 367 390 392M670 337Q752 354 839 335',
  mouth:'M138 281Q158 286 183 275',
  feet:[[[492,421],[545,469],[507,524]],[[544,419],[602,469],[579,515]]],
}, ribbon([[285,275,45],[299,290,38],[316,303,28],[335,311,15],[355,313],[377,309,-16],[399,301,-15],[422,294,-10],[445,290],[469,289],[493,290],[517,294],[541,300],[565,308],[589,318],[613,327],[637,333],[661,338],[685,341],[709,344],[733,345],[757,345],[781,344],[805,340],[829,335],[851,329]]) +
  bone('M380 323L417 349L390 371L372 381M437 307q30 18 31 64m-11-67q29 17 34 68m-13-69q28 20 33 67M543 342L493 418L545 467L508 519L489 529M508 520l-31 2',gold,8) +
  fossil('M490 527Q473 523 463 533Q467 518 481 516L493 519Z',teal) +
  fossil('M372 381q-13-1-18 10q0-12 11-16l9-1Z',teal));

const xiao = bird({
  fill:'#ddd9ed', plumage:'#c4b8dc', face:[237,245,6], hip:[516,344], w:20,
  body:'M171 260Q183 245 200 244Q209 220 233 215Q264 210 284 235Q300 259 314 273Q356 310 391 300Q454 268 510 285Q559 295 596 319Q665 340 725 335Q778 329 870 298Q854 324 831 337L851 333Q821 355 789 364L811 359Q780 380 743 382L758 382Q690 404 602 370Q553 400 480 399Q399 405 343 366Q298 338 272 293Q246 297 224 283Q192 289 174 279Q157 273 171 260Z',
  wing:'M364 314Q392 294 441 307Q479 319 509 357Q536 394 571 431Q544 429 513 409L539 445Q512 443 475 417L496 458Q469 453 433 422L447 465Q423 454 398 415L402 453Q373 435 365 391Q350 356 364 314Z',
  quilting:'M392 335Q417 355 440 443M408 326Q445 349 484 439M427 326Q470 346 527 421M625 344Q716 373 820 339',
  mouth:'M170 271Q185 276 201 268',
  feet:[[[478,418],[523,469],[487,528]],[[523,411],[571,464],[556,514]]],
}, patch('M365 341Q377 334 389 341Q394 374 415 405L429 443Q395 421 385 393L398 433Q372 414 367 382Z','#a990ce') +
  fossil('M497 403Q517 410 528 431Q543 462 565 487Q543 487 525 468L548 505Q530 502 511 483Q513 497 524 514Q502 508 493 483Q482 456 487 430Z',teal) +
  line('M507 420Q517 460 551 481M499 435Q507 472 532 493','#438388',3.3) +
  skull(229,250,.7,-9) + bone('M374 321L417 348L444 368L457 379M519 354L479 415L521 468L488 523L469 531',gold,7) +
  ribbon([[284,270,42],[300,284,33],[317,294,25],[335,303,20],[355,308],[378,309],[402,302,-12],[424,299],[447,297],[470,297],[493,299],[515,302],[538,307],[560,315],[585,324]].map(([x,y,a])=>[x,y,a,.78]),gold));

const talos = bird({
  fill:'#d8e6e3', plumage:'#b8d5ca', face:[223,246], hip:[538,337], w:21,
  body:'M139 263Q154 248 181 246Q204 222 232 227Q260 228 277 259Q293 300 340 304Q366 306 414 283Q474 263 518 278Q572 290 615 315Q722 357 885 305Q867 326 833 346L854 339Q832 360 795 369L809 368Q762 397 696 382L705 388Q652 390 603 360Q546 397 471 398Q371 409 318 362Q272 326 249 290Q228 291 197 284Q168 295 141 284Q127 277 139 263Z',
  wing:'M345 327Q373 311 409 331Q444 353 421 396Q409 422 372 433L384 417L354 434L363 416L336 431L344 412L319 420L326 403Q356 382 362 366Q359 348 345 327Z',
  quilting:'M402 337Q414 364 341 410M415 352Q416 381 367 415M632 340Q742 379 833 344',
  mouth:'M136 275Q155 280 180 272',
  feet:[[[478,416],[526,466],[491,523]],[[535,415],[581,466],[560,515]]],
}, fossil('M526 331Q538 320 552 324L560 329L558 337L547 336L534 345L526 341Z') +
  bone('M534 342L515 369M508 449L525 466M524 469L492 519L481 526M493 522l-23-1M393 336l23 24',gold,9) +
  ribbon([[452,298,0,1.15],[480,296,0,.7],[545,301,7,.8],[590,316,17,.75],[614,327,16,.55]],gold) +
  fossil('M482 518q-8-4-16 0l-4 5 5 4 14-2q5-2 1-7Z',teal));

const foot =
  fossil('M385 220Q402 208 421 214L430 227Q420 295 423 339L431 452Q435 477 419 488Q404 498 391 484Q382 474 388 458Q397 412 394 351Z') +
  fossil('M433 250L444 232L456 242Q464 275 467 302Q477 355 483 416L501 469Q513 491 496 506Q473 522 449 506Q435 490 448 468Q448 409 444 357L433 299Z',teal) +
  fossil('M470 213Q493 199 523 213Q512 266 520 317Q523 397 544 458Q557 481 545 496Q522 519 499 497Q488 484 496 462Q490 429 482 371Q473 293 470 213Z',teal) +
  line('M408 242Q398 323 414 437M405 463q-7 12 4 18') +
  line('M450 278Q454 355 469 442m31-204q-9 85 15 194m-48 54q7-13 18 2m25-10q10-11 20 2','#438388');

const urbacodon =
  fossil('M192 344Q202 321 238 316Q351 315 441 308Q549 300 628 282L671 269L689 281L701 276L716 292L738 289L753 305L737 328L751 341L733 356Q629 376 552 400Q453 428 325 428Q238 438 194 415Q185 390 192 344Z') +
  line('M207 350Q295 349 358 340Q494 332 623 297L689 283M217 412Q314 425 441 405Q580 382 697 351') +
  [[228,334],[243,332],[260,332],[279,330],[300,329],[321,327],[344,325],[367,322],
    [394,319],[422,317],[451,313],[482,311],[517,305],[552,299],[589,292],[625,283]].map(([x,y],i) =>
    hole(x,y,5+i*.27,3+i*.15)).join('') +
  [[224,376,17],[253,378,21],[280,376,12],[310,372,26],[343,371,15],[380,366,24],
    [417,359,32],[456,354,18],[496,345,27],[542,337,36],[590,325,24],[639,316,32]].map(([x,y,h]) =>
    fossil(`M${x-7} ${y+8}q-3-${h*.67} 12-${h}q-3 ${h*.52} 8 ${h*.72}q-7 12-20 ${h*.28}Z`,teal)).join('');

const sacrum = (skew = 0) => fossil(`M-160 10L-146-12L-116-13L-106-22L-83-19L-74-39L-56-42L-46-20L-18-22L-8-45L13-46L22-22L48-23L61-${39+skew}L80-36L87-16L117-17L132-29L147-19L150-3L167 8L162 34L140 45Q108 37 74 42L47 37L21 45L-11 39L-41 47L-72 41L-101 47L-128 36L-154 40Z`) +
  line('M-144 19Q-102 5-78 20Q-52 29-34 18Q-8 8 20 22Q43 30 63 18Q86 7 110 20L148 16M-101-9l-3 23m57-29-3 29m69-29-2 31m65-25-3 22');

const variraptor = place(492,376,1.64,-9,sacrum(10)) +
  place(191,424,1.16,-8, fossil('M-83 10l10-39 24-3 9-30 20-5 7 32 19 8 29-10 15 17-11 15-2 36-36 11-30-8-28 4Z',teal) +
    line('M-68 4q23-17 44-1q31 12 52-6M-49 14q-6 11 2 17','#438388'));

function centrum(fill, profile = 'long') {
  const d = profile === 'short' ? 'M-72-9L-53-39Q-26-49 1-34L18-36L43-29L57-36L73-19Q83 24 61 43L36 38L17 44L-2 38Q-48 64-69 27Z'
    : 'M-100-8Q-89-44-57-40L-31-26Q9-19 39-35L63-31L81-41L99-21Q117 25 86 43L62 39L39 45Q5 34-28 47Q-60 61-88 45Q-107 27-100-8Z';
  return fossil(d,fill) + line(profile === 'short' ? 'M-49-34Q-18-9-42 41m38-23q24-9 53-4'
    : 'M-66-36Q-33-14-42 11Q-44 32-64 44M-20 23Q30 10 76 21',fill===teal?'#438388':'#926741');
}

const vectiraptor =
  place(318,342,1.12,-4,
    fossil('M-125 7L-101-15L-73-14L-55-41L-32-53L-18-116L18-121L25-75L36-48L68-38L104-47L122-27L96-13L62-10L52 7L76 23L73 41L56 52L24 45L-7 54L-38 50L-60 33L-102 28Z') +
    line('M-47 34Q-25-4-25-39m44-59 8 61 48 13M-4-29L45 22 17 42') + hole(-22,25,19,10) + hole(17,31,9,6)) +
  place(598,326,1.01,8,
    fossil('M-105 23L-85-12L-60-16L-40-48L-11-46L-2-113L25-102L28-62L53-36L90-40L109-26L90-10L63-8L44 14L64 27L58 49L28 53L3 45L-27 56L-51 49L-74 55Z') +
    line('M-44 28L-25-26M11-83l21 54 41 4M16-12l25 29') + hole(1,29,18,8)) +
  place(486,466,1.55,0,
    fossil('M-126-8l17-19 23 4 20-12 26 6 22-12 29 9 23-8 25 10 27-6 17 11 22 3 8 19-17 18-21-4-21 7-31-6-21 9-34-5-25 7-26-8-27 5-28-10Z',teal) +
    line('M-88-22l4 26m56-32 6 34m57-35 5 35M-102-6Q-30 5 8-7Q53 3 109-8','#438388'));

const ypu =
  fossil('M189 368Q218 352 256 346L311 335L367 319L384 299L409 301L438 280L470 280L495 265L511 273L550 259L587 267L644 243L674 256L697 252L722 270L716 291L733 303L702 318Q643 322 582 337Q547 351 511 352Q445 357 393 371Q346 385 294 383L211 391L193 386Z') +
  line('M224 373Q303 359 345 358Q402 352 464 332Q550 319 607 297Q647 285 701 282M470 297Q528 281 572 278') +
  [[390,368,43],[478,354,55],[574,339,49]].map(([x,y,h]) =>
    fossil(`M${x} ${y}q-4 ${h*.46} 22 ${h}q5-${h*.58} 13-${h*.94}q-13-7-35-3Z`) +
    line(`M${x+11} ${y+6}q-2 12 11 ${h*.65}m8-${h*.66}q-6 14-7 ${h*.38}`,'#926741',2.8)).join('') +
  fossil('M290 443Q384 433 473 417L520 417L542 404L567 405L587 396L612 404L639 398L661 415L648 443Q615 444 576 455Q511 473 458 477Q369 484 297 466L273 455Z',teal) +
  line('M296 451Q377 458 454 449Q539 441 633 421M449 465Q533 461 601 441','#438388');

const zapsalis =
  fossil('M391 491Q364 466 376 414Q391 349 425 291Q467 224 550 193Q548 211 538 230l-8 4 3 8-8 4 2 8-8 4 2 8-8 5 3 7-8 5 3 8-8 4 3 8-7 5 3 8-7 5 4 8-7 5 4 8-6 4 4 8-6 4 4 8-5 5 5 7-5 6 5 6-4 6 5 5-3 7 6 5-3 6 6 5-3 6 6 5-2 7 7 5-2 6 6 4Q501 482 486 498Q440 519 391 491Z') +
  line('M395 467Q403 376 472 282Q500 244 535 212M416 479Q432 371 493 284M440 486Q450 388 492 320M464 484Q478 423 482 392M396 490Q435 506 475 492');

const oxalaia =
  fossil('M183 355Q191 315 241 302Q291 291 333 313Q365 327 418 322L509 306L535 318L564 309L589 323L576 344L594 354L572 372L530 383Q454 394 412 411Q367 418 325 406Q283 432 232 429Q185 421 183 385Z') +
  line('M200 351Q242 321 287 329Q328 338 349 351Q393 359 439 343L553 331M210 404Q265 411 313 389Q355 397 387 387L527 363') +
  [220,249,283,318,351,387,422].map((x,i)=>hole(x,395-i*3,i===2?18:8+i%2*4,i===2?13:5+i%2*2)).join('') +
  fossil('M271 390q3-16 11-27q5 14 2 27Zm15-1q2-15 10-28q6 15 1 26Z',teal) +
  fossil('M612 347L627 333L650 333L677 319L707 323L732 306L752 313L768 302L787 315L780 333L795 348L777 363Q734 376 693 373L662 383L637 371L615 376Z') +
  line('M633 355Q687 351 731 335L774 329M660 369Q703 358 755 352');

const beta =
  fossil('M271 262Q308 238 348 256L378 278Q396 280 426 271L450 284L460 306Q478 340 522 364Q589 404 681 423L665 476Q604 479 545 450Q505 430 461 406Q424 390 388 388Q359 397 342 374Q326 352 305 344Q260 337 252 309Q245 279 271 262Z') +
  line('M266 299Q288 269 330 277Q363 288 385 313M371 350Q404 368 439 362Q475 386 529 414Q592 448 671 447M422 294Q430 320 452 334M655 432l-10 37m-13-42-10 37');

const coel =
  place(242,398,1.07,-8,centrum(gold,'long') +
    fossil('M-73-22L-42-42L-57-76L-14-65L21-82L51-65L75-71L62-40L87-25L56-19L31-28L0-17L-34-24Z') +
    line('M-46-64Q-19-50 13-54L48-63M-37-37Q8-47 50-37')) +
  place(490,398,1.03,7,centrum(gold,'long') +
    fossil('M-78-24L-59-41L-26-49L-13-65L9-57L30-63L44-50L74-49L87-33L58-24L28-28L-15-23L-44-29Z') +
    line('M-48-36Q-19-43 19-46Q36-49 53-40')) +
  place(743,401,1.04,-6,fossil('M-84 10L-79-11L-51-23L-42-58L-17-61L-12-101L14-113L31-100L30-69L50-50L80-43L91-22L73-8L53-11L40 17L15 27L-8 14L-35 29L-55 13Z') +
    line('M-63 2L-32-10L-24-36L-4-55M10-87l-7 37 45 12M4 13l22-22 28-15'));

const comp =
  fossil('M306 338L332 300L381 279L398 252L429 260L454 248L482 266L516 259L544 279L573 270L616 294L646 279L683 291L697 324L680 342L651 338L623 350L640 380L626 424L603 445L553 450Q515 442 470 454Q424 470 380 453Q350 447 338 421L324 419L313 388Z') +
  fossil('M257 334Q276 316 304 328Q340 339 349 371Q351 395 330 421Q301 447 274 427Q246 408 245 379Q236 352 257 334Z',teal) +
  line('M254 367Q274 337 303 354Q324 373 307 410M272 422q35 9 58-19','#438388') +
  hole(465,392,44,22) + hole(562,359,17,11) +
  line('M370 326Q395 314 442 330L488 354L593 293M487 353L534 338L583 340M462 431Q527 418 600 428M550 365Q564 376 580 364');

const dip = place(378,380,1.73,-5,centrum(gold,'long') +
  fossil('M-87-21L-78-41L-45-49L-31-76L-23-105L7-115L24-96L30-58L53-48L81-59L101-45L101-28L78-21L50-23L33-14L1-20L-23-15L-51-25Z') +
  line('M-64-30L-30-44L-9-90M18-64Q27-44 59-35L82-41M-35-27Q-22-41-4-42')) +
  place(690,434,1.02,10,centrum(gold,'short') +
    fossil('M-54-29L-45-44L-26-46L-16-75L4-81L14-67L18-47L38-40L55-46L67-34L51-22L25-26L8-20L-15-27L-33-20Z') +
    line('M-33-36L-5-60L15-38L41-32'));

const orn =
  place(333,402,1.66,6,centrum(gold) +
    fossil('M-92-18L-91-40L-60-49L-39-55L-26-85L3-96L19-86L29-56L52-56L78-66L103-49L104-35L78-27L49-36L29-17L-5-20L-38-16L-63-25Z') +
    line('M-24-67l-10 26-40 12M3-73L16-41 50-45 78-52M19-42L8-28')) +
  place(680,409,1.43,-9,centrum(teal) +
    fossil('M-83-16L-74-42L-52-46L-31-43L-14-70L7-70L24-48L50-47L71-54L89-40L76-27L46-31L21-16L-8-24L-40-16L-64-25Z',teal) +
    line('M-61-32L-25-31L-7-56M11-50L25-34L62-41','#438388'));

const crist =
  leg([[558,365],[559,416],[610,462],[598,513]],28,'#e1d9e7') +
  dash('M95 300Q111 275 152 269Q171 265 208 272L266 265Q281 248 306 248Q329 250 344 278Q357 304 392 320Q431 295 482 278Q534 270 570 288Q626 309 665 338Q763 373 888 344Q860 367 789 382Q718 392 652 369Q588 424 507 421Q430 423 383 386Q350 365 318 321Q296 325 270 313Q232 319 204 312Q163 326 113 324Q93 319 95 300Z','#e7dcd1') +
  leg([[549,371],[494,425],[549,470],[509,528]],33,'#e7dcd1') +
  dash('M397 339Q416 331 440 346L458 370Q444 400 410 417L393 428L382 427L389 415L374 424L363 420L371 407L353 411Q355 400 367 395L411 369Z','#e7dcd1') +
  line('M97 309Q133 315 170 304M400 414l18-14',edge,3.8) +
  fossil('M102 302Q115 286 148 280Q176 269 197 280L210 276L229 281L246 275L264 278L255 288L228 298L208 302L191 296Q168 304 151 306L113 309Z') +
  fossil('M104 316Q138 320 172 310L194 309L196 318Q145 331 110 323Z') +
  fossil('M135 279L153 273L166 269L191 272L196 275Q171 275 149 282Z') +
  ribbon([[448,313, -17,1.15],[475,304,-9,1.15],[502,300,0,1.15],[530,301,7,1.15]],teal) + eye(310,276);

const ptero =
  fossil('M291 357L331 332L343 296L375 290L399 277L428 290L460 283L486 306L532 301L575 276L619 274L663 290L683 314L663 339L626 348L599 338L560 351L524 352L509 384L526 425L505 445L468 446L427 438L377 457Q337 467 315 448Q281 414 291 357Z') +
  line('M314 356Q340 337 372 342Q400 367 389 405Q382 434 359 446M324 377q-12 24 8 48M409 418Q456 400 503 417M396 312L433 323L474 319L507 337M523 332Q579 326 631 301');

const szech =
  place(496,355,1,-9,fossil('M-112 139Q-121 74-82 5Q-37-75 62-133Q104-154 142-144Q119-129 111-111l-8 4 1 7-9 5 1 7-9 5 0 7-8 4 0 7-9 5 1 7-9 5 0 7-8 5 0 7-8 5 1 7-8 5 1 7-8 4 2 7-8 5 2 7-7 5 2 7-7 5 3 7-7 5 3 7-6 6 3 7Q5 77-6 108L-2 130L-34 143L-49 136L-74 149Z') +
    line('M-84 125Q-83 75-36 7Q18-73 107-130M-70 119Q-37 70 3 23M-99 135l24-4 24 6 25-8')) +
  place(307,410,.95,13,fossil('M-51 72L-58 43Q-38-19 23-61L43-53L48-33L41-25L45-17L37-9L40-1L32 5L35 13L27 20L30 28L22 35L24 47L17 65L-4 68L-22 78Z') +
    line('M-39 58Q-27 4 25-42M-40 69l19-5 16 3')) +
  place(663,440,.95,-10,fossil('M-41 54L-47 21L-29-19L-13-35L3-29L21-40L38-25L35-13L41-5L34 2L38 8L32 15L35 24L28 31L31 44L13 57L-3 52L-22 61Z') +
    line('M-31 45Q-17 2 15-24M-23 51l20-7 16 4'));

const dolicho =
  fossil('M340 281Q348 249 383 237Q423 226 448 245L472 239L492 256L483 282L465 303Q480 340 521 374Q560 407 607 433L634 439L652 462L637 476L638 490L612 505L594 493L573 496L559 478Q499 447 453 397Q427 366 402 350L372 353L377 330L349 320L355 302Z') +
  line('M360 280Q385 254 419 258Q448 258 466 270M373 315Q406 315 426 333Q469 393 546 441M440 297Q456 336 492 362Q538 407 604 449M573 465l18-9 20 13 24-2');

const drawings = {
  // Evidence follows each type description or revision; the pale silhouettes are not fossil maps of uncertain referrals.
  shanag: ['d5-13', 'Shanag', shanag, ['Upper jaw', 'Lower jaw'], inferred],
  sinornithoides: ['d5-13', 'Sinornithoides', sleeping, ['Jaw and arm bones', 'Leg and tail bones'], inferred],
  sinusonasus: ['d5-13', 'Sinusonasus', sinus, ['Wavy snout and jaw', 'Hip, leg and tail bones'], inferred],
  tianyuraptor: ['d5-13', 'Tianyuraptor', tian, ['Skull, short arms and spine', 'Long hind leg'], inferred],
  tochisaurus: ['d5-13', 'Tochisaurus', foot, ['Narrow foot bone', 'Other long foot bones'], 'These long bones come from the left foot.'],
  urbacodon: ['d5-13', 'Urbacodon', urbacodon, ['Lower jaw', 'New teeth inside'], 'Scans show new teeth growing inside a lower jaw.'],
  variraptor: ['d5-13', 'Variraptor', variraptor, ['Five joined hip-area bones', 'Last back bone'], 'These backbone bones joined near the hips.'],
  vectiraptor: ['d5-14', 'Vectiraptor', vectiraptor, ['Two back bones', 'Joined hip-area bones'], 'Some bones had pockets that held air.'],
  vividavenatrix: ['d5-14', 'Vividavenatrix', vivid, ['Body and limb bones', 'Outer claw coverings'], inferred],
  xiaotingia: ['d5-14', 'Xiaotingia', xiao, ['Skull, spine and limbs', 'Long leg feathers'], inferred],
  ypupiara: ['d5-14', 'Ypupiara', ypu, ['Upper jaw with three teeth', 'Lower jaw piece'], 'The teeth had small grooves.'],
  zapsalis: ['d5-14', 'Zapsalis', zapsalis, ['Tooth with ridges'], 'This little tooth is drawn much bigger.'],
  talos: ['d5-14', 'Talos', talos, ['Hip, limb and tail bones', 'Toe bone that began to heal'], inferred],
  oxalaia: ['d6-13', 'Oxalaia', oxalaia, ['Upper jaw pieces', 'Two spare teeth'], 'The small piece may come from Oxalaia too.'],
  betasuchus: ['d6-13', 'Betasuchus', beta, ['Hip end of a thigh bone'], 'A saw cut the bone while workers cut the chalk.'],
  coeluroides: ['d6-13', 'Coeluroides', coel, ['Three tail bone pieces'], 'Two bones and part of another came from the tail.'],
  compsosuchus: ['d6-13', 'Compsosuchus', comp, ['Second neck bone', 'Joined piece from neck'], 'This bone sat just below the first neck bone.'],
  cristatusaurus: ['d6-13', 'Cristatusaurus', crist, ['Narrow snout and jaw', 'Back bones'], inferred],
  dryptosauroides: ['d6-13', 'Dryptosauroides', dip, ['Two of the tail bones'], 'Six bones from near the base of its tail gave it its name.'],
  ornithomimoides: ['d6-13', 'Ornithomimoides', orn, ['Bone from the bigger set', 'Bone from the smaller set'], 'Two sets of tail bones got the same name.'],
  pterospondylus: ['d6-14', 'Pterospondylus', ptero, ['Part of one back bone'], 'This piece turned up inside a turtle shell.'],
  szechuanosaurus: ['d6-14', 'Szechuanosaurus', szech, ['Tooth and broken pieces'], 'Loose teeth gave this dinosaur its name.'],
  dolichosuchus: ['d6-14', 'Dolichosuchus', dolicho, ['One lower leg bone'], 'A ridge sticks out near the knee end.'],
};

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
    for (const [id, [, name, art, keys, caption]] of Object.entries(drawings)) {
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
      writeText(at('images', 'topics', `${id}-r.png`), await page.screenshot());
    }
    if (sheet) {
      const columns = 5, gap = 12, cell = 306, rows = Math.ceil(Object.keys(drawings).length / columns);
      await page.setViewportSize({ width: columns * cell + (columns + 1) * gap, height: rows * Math.ceil(cell * .75) + (rows + 1) * gap });
      await page.setContent(`<style>body{margin:${gap}px;background:white;display:grid;grid-template-columns:repeat(${columns},${cell}px);gap:${gap}px}img{display:block;width:${cell}px}</style>` +
        Object.keys(drawings).map(id => `<img alt="${id}" src="data:image/png;base64,${readFileSync(at('images', 'topics', `${id}-r.png`)).toString('base64')}">`).join(''));
      await page.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      writeText(resolve(sheet), await page.screenshot());
    }
  } finally {
    await browser.close();
  }
}

function publish() {
  for (const batch of new Set(Object.values(drawings).map(([batch]) => batch))) {
    const entries = Object.entries(drawings).filter(([, [suffix]]) => suffix === batch);
    const updates = entries.map(([id, [, name, , keys]]) => {
      const src = `images/topics/${id}-r.png`;
      if (!readFileSync(at('images', 'topics', `${id}-r.png`)).length) throw new Error(`Empty image: ${id}`);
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
if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-r.mjs <Playwright package directory> [sheet PNG] | --publish');
if (playwrightDir === '--publish') publish();
else await render(playwrightDir, sheet);
