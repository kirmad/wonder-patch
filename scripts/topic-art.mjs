import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ink = '#3b2549', sand = '#fffaf3', white = '#ffffff', lilac = '#ece3f3';
const sun = '#ffd569', coral = '#ff8f70', red = '#d9505e', green = '#8ed0b4';
const leaf = '#60b583', forest = '#1d7048', blue = '#bfe3f5', teal = '#67bad5';
const paper = '#fff0bf', kraft = '#edbb86', earth = '#d69d72', dirt = '#f2cead';
const width = 960, height = 720;

const path = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, r, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const ellipse = (x, y, rx, ry, fill, extra = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const group = (transform, children) => `<g transform="${transform}">${children}</g>`;
const move = (x, y, children, scale = 1) => group(`translate(${x} ${y}) scale(${scale})`, children);
const arrow = (x, y, color = ink, scale = 1, angle = 0) =>
  group(`translate(${x} ${y}) rotate(${angle}) scale(${scale})`,
    path('M-34 0H31M10-20L31 0 10 20', 'none', `stroke="${color}" stroke-width="12"`));
const art = children =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${rect(0, 0, width, height, 0, sand)}
  <g stroke="${ink}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">${children}</g></svg>`;

function strawberryRunners() {
  const leaflet = path('M0 0Q-39-16-37-52L-49-61L-36-71L-42-85L-24-89L-24-103L-8-101L0-116L10-102L26-105L26-89L43-86L37-72L49-61L37-51Q35-14 0 0Z', leaf)
    + path('M0-5V-84M0-39L-21-60M0-48L22-70', 'none', 'stroke-width="5"');
  const trifoliate = group('rotate(-52)', leaflet) + group('rotate(51)', leaflet) + leaflet;
  const roots = path('M0 0Q1 35-12 75T-19 142M-8 52Q-33 59-43 105M-3 31Q25 47 29 89M-17 100Q5 107 7 125M-30 79Q-51 83-58 96', 'none',
    `stroke="#805441" stroke-width="7"`);
  const berry = path('M-32 5Q-35-32 0-23Q35-32 37 2Q36 28 8 51Q2 56-8 50Q-30 28-32 5Z', red)
    + path('M0-24Q-17-40-29-25L-19-11-3-16 8-7 13-20 30-24Q16-38 0-24Z', green, 'stroke-width="5"')
    + path('M-13 6v3m29-6v3M4 23v3M-14 27v2', 'none', `stroke="${paper}" stroke-width="5"`);
  return art(
    path('M0 514Q130 492 260 508T500 511T720 499T960 513V720H0Z', dirt, 'stroke="none"')
    + path('M0 514Q130 492 260 508T500 511T720 499T960 513')
    + move(249, 506, roots, 1.12) + move(609, 502, roots, .88) + move(809, 502, roots, .65)
    + path('M249 499C366 416 503 508 609 490C684 468 738 489 809 491', 'none', `stroke="${ink}" stroke-width="19"`)
    + path('M249 499C366 416 503 508 609 490C684 468 738 489 809 491', 'none', `stroke="${green}" stroke-width="9"`)
    + path('M249 504Q236 363 225 284M249 504Q155 422 137 378M249 504Q300 424 324 379M249 504Q291 416 346 438', 'none', `stroke="${forest}" stroke-width="12"`)
    + move(225, 286, trifoliate, 1.65) + move(136, 378, trifoliate, .97)
    + move(324, 378, trifoliate, .94) + move(355, 437, berry, 1.06)
    + path('M609 493Q596 443 605 392M609 493Q579 448 543 441M809 494Q810 469 816 422', 'none', `stroke="${forest}" stroke-width="10"`)
    + move(541, 442, trifoliate, .49) + move(605, 392, trifoliate, .84) + move(816, 422, trifoliate, .66)
    + circle(609, 492, 9, green, 'stroke-width="4"') + circle(809, 492, 8, green, 'stroke-width="4"'));
}

function storedEnergy() {
  const wheel = circle(0, 0, 33, ink) + circle(0, 0, 14, lilac, 'stroke-width="5"');
  const car = path('M-16 0V-30Q-16-53 12-55L43-58L70-102Q76-113 96-113H160Q177-113 185-100L215-62L251-54Q276-48 276-21V0Z', coral)
    + path('M65-61L87-94H151Q162-94 168-85L188-61Z', blue, 'stroke-width="6"')
    + path('M126-94V-61M137-43H156', 'none', 'stroke-width="6"')
    + move(48, 0, wheel) + move(217, 0, wheel);
  return art(
    ellipse(468, 603, 417, 40, lilac, 'stroke="none"')
    + path('M75 594H887', 'none', `stroke="${ink}" stroke-width="10"`)
    + rect(133, 335, 214, 257, 12, kraft)
    + path('M143 393H319M143 454H319M143 517H319', 'none', 'stroke-width="5"')
    + path('M115 315H406L857 587L775 591L397 362H115Z', earth)
    + path('M115 315H406L857 587L798 589L398 344H115Z', sun)
    + move(127, 278, car)
    + arrow(584, 354, forest, 1.72, 31));
}

function keepingHeatInOrOut() {
  const cup = (bigIce) =>
    path('M-122-132L-96 128Q0 161 96 128L122-132Z', '#e7f6fb')
    + (bigIce
      ? path('M-108 18Q0 35 108 18L96 128Q0 161-96 128Z', teal, 'stroke-width="6"')
      : path('M-113-31Q0-14 113-31L96 128Q0 161-96 128Z', teal, 'stroke-width="6"'))
    + (bigIce
      ? group('translate(-6 48) rotate(-13)', rect(-57, -61, 114, 110, 17, '#eafaff')
        + path('M-32-37H12M-32-37V0', 'none', `stroke="${teal}" stroke-width="9"`))
      : group('translate(-5 -8) rotate(-13)', rect(-32, -31, 64, 59, 12, '#eafaff')
        + path('M-14-14H8', 'none', `stroke="${teal}" stroke-width="7"`)))
    + ellipse(0, -132, 122, 18, blue);
  return art(
    path('M76 576H884', 'none', `stroke="${lilac}" stroke-width="18"`)
    + move(266, 407, cup(false))
    + path('M575 257Q578 225 613 218Q696 201 788 216Q830 225 835 260L818 565Q707 603 593 565Z', sun)
    + move(704, 407, cup(true))
    + path('M574 258Q574 222 614 216Q700 202 787 215Q831 224 835 258L830 283Q711 270 578 286Z', sun)
    + path('M592 567L577 280L612 277L635 536Q701 554 771 536L797 277L831 280L817 565Q712 602 592 567Z', sun)
    + path('M601 248Q698 228 800 246M601 308L620 547M807 306L790 549M640 565l-3 17m25-13-2 17m24-15-1 16m24-15v16m24-17 1 16m22-19 2 17m21-21 2 17', 'none', `stroke="#b67739" stroke-width="6"`)
    + arrow(264, 174, '#a33a1c', 1.64, 90)
    + arrow(704, 146, '#a33a1c', .95, 90)
    + path('M479 218V568', 'none', `stroke="${lilac}" stroke-width="9" stroke-dasharray="14 22"`));
}

function crayon(color = coral) {
  return path('M-76-17H56L83 0L56 17H-76Q-81 17-81 11V-11Q-81-17-76-17Z', color)
    + path('M-59-17H48V17H-59Z', paper, 'stroke-width="5"')
    + path('M-44-13V13M34-13V13', 'none', 'stroke-width="5"');
}

function designTryImprove() {
  const book = (x, y, color) => move(x, y,
    path('M0 16L13 0H107L94 16V96H0Z', color)
    + path('M33 35H94V80H33Q22 58 33 35Z', paper, 'stroke-width="6"')
    + path('M38 52H87M38 65H87M0 16H94', 'none', 'stroke-width="4"'));
  const supports = x => book(x, 378, green) + book(x + 246, 378, blue);
  return art(
    rect(38, 225, 396, 295, 36, '#f9eee2', 'stroke="none"')
    + rect(526, 225, 396, 295, 36, '#edf6ed', 'stroke="none"')
    + supports(59) + supports(548)
    + path('M69 371H143Q163 371 174 405Q181 432 202 434H268Q290 432 297 405Q308 371 328 371H403V383H328Q316 383 308 409Q298 444 269 446H201Q172 444 163 409Q155 383 143 383H69Z', white)
    + move(235, 419, crayon(), .79)
    + path('M557 371L591 345V321H896V376L864 387H557Z', white)
    + path('M591 345H896', 'none', 'stroke-width="6"')
    + move(724, 351, crayon(), .79)
    + path('M557 371L578 355V371H896V390H557Z', '#d2c3e2')
    + arrow(480, 356, forest, .92));
}

function firstTryModels() {
  const tape = (x, y, angle) => group(`translate(${x} ${y}) rotate(${angle})`,
    path('M-42-16H39L34-7L43 0L35 8L41 16H-43L-37 8L-44 1L-36-8Z', paper, 'stroke-width="5"'));
  return art(
    ellipse(476, 521, 369, 64, lilac, 'stroke="none"')
    + path('M128 395L394 233L840 309L627 488Z', kraft)
    + path('M128 395L394 233L388 173L119 333Z', earth)
    + path('M394 233L840 309L843 251L388 173Z', '#f7d8ac')
    + path('M627 488L840 309L843 251L635 419Z', '#d59c71')
    + path('M128 395L627 488L635 419L119 333Z', '#f4c38d')
    + path('M141 377L610 465M652 450L821 309', 'none', `stroke="#a4654e" stroke-width="5" stroke-dasharray="5 13"`)
    + tape(155, 340, 66) + tape(405, 194, 31) + tape(810, 255, -30) + tape(619, 437, 85)
    + group('translate(506 360) rotate(8) scale(1.6)', crayon(red))
    + path('M424 281L443 310M478 285L496 317M533 296L550 324', 'none', `stroke="${forest}" stroke-width="9"`)
    + move(192, 530, ellipse(0, 19, 62, 47, kraft)
      + ellipse(0, 0, 62, 43, sun) + ellipse(0, 0, 31, 21, sand, 'stroke-width="6"')
      + path('M43 32Q71 29 106 45L93 70Q71 57 42 57Z', paper), .86));
}

function programs() {
  const step = (x, number, drawing) => move(x, 0,
    rect(-105, 176, 210, 299, 26, white)
    + circle(0, 227, 33, sun)
    + `<text x="0" y="243" text-anchor="middle" fill="${ink}" stroke="none" font-family="sans-serif" font-weight="bold" font-size="46">${number}</text>`
    + drawing);
  const ring = circle(0, 355, 59, blue, 'stroke-width="11"');
  return art(
    path('M415 510H545L559 582H401Z', lilac)
    + rect(329, 571, 302, 34, 15, lilac)
    + rect(79, 104, 802, 424, 43, '#d3cdf7')
    + rect(112, 137, 736, 358, 21, '#eaf6f3')
    + step(315, 1, ring)
    + arrow(480, 351, forest, 1.22)
    + step(645, 2, ring + circle(-23, 353, 10, ink) + circle(23, 353, 10, ink)));
}

function findingALocationBySatellite() {
  const satellite = (x, y, angle) => group(`translate(${x} ${y}) rotate(${angle})`,
    path('M-72-6H72V8H-72Z', lilac, 'stroke-width="5"')
    + rect(-89, -29, 59, 58, 5, teal, 'stroke-width="6"')
    + rect(30, -29, 59, 58, 5, teal, 'stroke-width="6"')
    + path('M-59-28V28M60-28V28M-87 0H-31M32 0H87', 'none', 'stroke-width="4"')
    + rect(-26, -36, 52, 72, 12, sun, 'stroke-width="6"')
    + path('M0 31V47M-29 40Q0 60 29 40Q24 70 0 70Q-24 70-29 40Z', white, 'stroke-width="6"'));
  const signal = d => path(d, 'none', `stroke="${forest}" stroke-width="11" stroke-dasharray="4 19"`);
  return art(
    signal('M184 257Q239 344 364 410') + signal('M387 198Q392 294 425 386')
    + signal('M574 198Q564 298 535 386') + signal('M777 261Q707 353 596 410')
    + satellite(153, 205, -31) + satellite(373, 137, -12)
    + satellite(586, 137, 11) + satellite(807, 205, 31)
    + path('M552 753Q613 669 625 577L632 513Q634 482 608 484Q587 485 577 516L560 570L513 602L416 566L400 511Q391 486 371 493Q347 500 356 523L375 609Q383 661 453 730Z', '#edb589')
    + rect(361, 387, 238, 280, 34, '#d3cdf7')
    + rect(380, 411, 200, 202, 15, '#d6edca', 'stroke-width="6"')
    + path('M389 473Q431 466 453 438L470 417M485 606Q498 559 552 539L575 533M389 565Q440 569 465 529T573 466', 'none',
      'stroke="#fffaf3" stroke-width="12"')
    + circle(486, 510, 34, white, 'stroke-width="5"') + circle(486, 510, 24, '#4b98cb', 'stroke-width="5"')
    + path('M461 640H499', 'none', 'stroke-width="7"')
    + path('M572 630Q582 579 601 553Q614 536 631 547Q645 555 638 581L624 634Q614 679 586 700', '#edb589')
    + path('M364 541Q375 529 386 544L405 579Q413 597 397 608Q383 615 373 601', '#edb589'));
}

function thingsAdultsKeepOutOfReach() {
  const bottle = (x, body, cap) => move(x, 0,
    path('M-24 294V248Q-24 234-12 228V212H12V228Q24 234 24 248V294Z', body, 'stroke-width="6"')
    + rect(-15, 201, 30, 19, 5, cap, 'stroke-width="6"'));
  const skin = '#b97756';
  return art(
    rect(54, 69, 853, 582, 55, '#f6eadc', 'stroke="none"')
    + rect(88, 536, 639, 100, 12, lilac)
    + path('M104 577H708M259 578V633M424 578V633M588 578V633', 'none', `stroke="#b29fc5" stroke-width="5"`)
    + rect(74, 525, 672, 38, 11, white)
    + rect(211, 117, 458, 239, 17, kraft)
    + rect(234, 141, 411, 190, 7, '#a37765')
    + bottle(469, lilac, '#d8b9de')
    + bottle(529, blue, teal)
    + path('M237 297H642V327H237Z', kraft, 'stroke-width="6"')
    + rect(226, 132, 209, 209, 10, teal)
    + rect(247, 154, 167, 165, 8, blue, 'stroke-width="5"')
    + path('M652 130L548 164Q541 167 541 177V300Q541 310 549 313L652 345Z', teal)
    + path('M628 160L566 181V296L628 316Z', blue, 'stroke-width="5"')
    + rect(372, 211, 52, 55, 10, paper, 'stroke-width="6"')
    + circle(398, 233, 7, ink, 'stroke="none"')
    + path('M398 234V248', 'none', 'stroke-width="7"')
    + path('M569 224V249', 'none', 'stroke-width="12"')
    + path('M858 557L717 441Q694 424 668 382L642 294L612 254Q604 243 592 250Q582 257 588 269L598 288L576 256Q567 245 556 252Q547 259 553 271L573 301L554 280Q545 270 535 277Q526 284 535 296L559 324L548 316Q537 310 529 318Q522 327 534 339L568 366Q585 382 615 379L630 411Q671 497 794 624Z', skin)
    + path('M598 288L613 308M573 301L590 322M559 324L574 338', 'none', 'stroke-width="5"')
    + path('M752 453Q706 467 684 507L807 642Q849 639 895 568Z', leaf)
    + path('M773 472Q729 488 706 531', 'none', 'stroke-width="7"'));
}

function wasteAndRecyclingWorkers() {
  const wheel = x => circle(x, 501, 46, ink) + circle(x, 501, 21, '#b6abc1', 'stroke-width="5"');
  const bin = (x, body, lid, contents) => move(x, 0,
    path('M-50 538H48L38 630H-39Z', body)
    + path('M-25 565L-21 608M0 565V608M25 565L21 608', 'none', 'stroke-width="5"')
    + contents
    + rect(-57, 529, 112, 20, 8, lid, 'stroke-width="6"')
    + circle(32, 630, 12, ink, 'stroke-width="4"'));
  const worker = (x, y, skin, vest, shirt, cap, bentArm) => move(x, y,
    path('M-43 153L-45 251H-9L1 188L13 251H48L44 153Z', '#585070')
    + path('M-44 240Q-66 241-69 262H-10L-9 242ZM14 241L12 262H70Q68 244 47 240Z', ink)
    + path('M-31 77Q-54 78-68 104L-91 152L-65 165L-42 129H44L57 155L82 142L68 106Q58 81 32 77Z', shirt)
    + path(bentArm
      ? 'M56 151L76 122L96 135L75 170Q64 185 51 176Q41 166 56 151Z'
      : 'M57 151L70 144Q79 143 85 154L91 171Q94 183 84 187Q69 192 62 177L54 161Z', green, 'stroke-width="6"')
    + path('M-87 143Q-99 147-104 163Q-109 175-98 182Q-85 189-77 175L-66 157Z', green, 'stroke-width="6"')
    + path('M-39 80L-18 75L0 102L20 75L40 82L49 170Q0 179-49 170Z', vest)
    + path('M-42 144Q1 151 43 144L46 158Q0 166-45 158Z', paper, 'stroke-width="4"')
    + path('M0 108V169', 'none', 'stroke-width="5"')
    + rect(-14, 57, 28, 29, 6, skin, 'stroke-width="6"')
    + circle(0, 29, 40, skin)
    + path('M-41 23Q-44-17-8-24Q25-30 39 4L55 14Q58 23 45 25Z', cap)
    + path('M-15 35v2m30-2v2M-10 51Q0 61 11 51', 'none', 'stroke-width="5"'));
  return art(
    rect(42, 100, 876, 514, 63, '#e8f4ed', 'stroke="none"')
    + path('M42 483H918V610Q918 644 885 644H75Q42 644 42 610Z', lilac, 'stroke="none"')
    + path('M55 560H309M663 560H901', 'none', `stroke="${white}" stroke-width="9"`)
    + path('M58 388H120M61 366H104', 'none', 'stroke="#c9e2d4" stroke-width="7"')
    + rect(94, 439, 744, 61, 14, '#81788e')
    + path('M105 451L142 295Q148 274 172 274H540Q564 274 564 298V452Z', leaf)
    + path('M126 393H548V450H110Z', '#509772', 'stroke-width="6"')
    + path('M187 310H516M183 345H516', 'none', 'stroke="#b3dfb9" stroke-width="9"')
    + path('M566 449V314Q566 296 585 296H672Q695 296 707 314L756 378L805 389Q830 396 830 419V461H566Z', sun)
    + path('M591 321H667Q680 321 690 333L726 380H591Z', blue, 'stroke-width="6"')
    + path('M661 323V377M600 401H627', 'none', 'stroke-width="6"')
    + rect(788, 419, 39, 22, 7, paper, 'stroke-width="6"')
    + wheel(216) + wheel(724)
    + worker(157, 358, '#9c5c43', coral, '#dceaf7', '#575279', false)
    + worker(802, 355, '#ecb68c', sun, '#6394ae', '#5b7290', true)
    + bin(362, '#9b95a8', '#736986',
      path('M-44 529Q-47 506-22 485L-30 470Q-32 461-21 463L-9 470L4 464Q15 460 12 471L5 485Q31 504 29 529Z', '#777084', 'stroke-width="6"'))
    + bin(522, teal, blue,
      group('translate(-17 515) rotate(-21)', rect(-21, -47, 44, 66, 4, white, 'stroke-width="6"'))
      + group('translate(22 512) rotate(14)', rect(-17, -30, 34, 47, 6, green, 'stroke-width="6"')
        + ellipse(0, -29, 17, 6, '#bfe6d4', 'stroke-width="5"'))));
}

function dinosaurFamilyTrees() {
  const longNeck = path('M28 149C70 127 99 111 131 107C154 104 175 109 186 98C200 84 201 58 213 40C221 28 235 26 249 31L266 36Q278 42 266 49L239 50C229 51 227 67 224 91Q219 117 207 134L203 166H212Q220 169 217 179H192L188 148L163 151L158 170H166Q173 174 169 183H144L138 156Q91 146 28 149Z', green)
    + circle(247, 39, 3.5, ink, 'stroke="none"');
  const tooth = path('M0 0L7 13L13 0Z', white, 'stroke-width="3"');
  const tyrannosaur = path('M18 132Q66 144 98 126Q124 107 155 111Q167 105 174 83L171 67Q170 51 189 47L240 46Q252 47 255 63L254 74L207 82L241 87Q250 93 242 101L200 106Q191 129 175 139L180 161H194Q207 165 201 177H163L154 158L144 152L133 173H146Q155 177 150 185H116Q110 181 113 170L127 146Q70 162 18 132Z', coral)
    + move(219, 74, tooth, .75) + move(235, 72, tooth, .75)
    + path('M177 125Q189 128 198 123L204 127M196 124L196 132', 'none', 'stroke-width="5"')
    + circle(200, 64, 4, ink, 'stroke="none"');
  const bird = path('M56 139L28 128L74 125Q97 87 143 102Q154 72 176 72Q195 73 205 90L224 97L203 107Q202 139 175 154Q157 165 118 156L52 151Z', blue)
    + path('M92 132Q110 111 150 121Q138 147 105 147Z', teal, 'stroke-width="5"')
    + path('M132 157L127 177H144M155 156L155 175H171', 'none', 'stroke-width="5"')
    + circle(183, 91, 4, ink, 'stroke="none"');
  return art(
    rect(42, 97, 269, 253, 38, '#e2f3e9', 'stroke="none"')
    + rect(345, 97, 566, 253, 38, '#f6e9f4', 'stroke="none"')
    + move(48, 114, longNeck, .93) + move(351, 112, tyrannosaur, .94)
    + move(648, 114, bird, .94)
    + path('M474 610V532Q474 500 442 500H209Q176 500 176 467V350M474 532Q474 500 506 500H596Q628 500 628 468V441',
      'none', `stroke="${ink}" stroke-width="25"`)
    + path('M176 350V467Q176 500 209 500H442Q474 500 474 532V610', 'none', `stroke="${leaf}" stroke-width="11"`)
    + path('M474 532Q474 500 506 500H596Q628 500 628 468V441M475 350V398Q475 429 506 429H603Q628 429 628 454Q628 429 653 429H752Q783 429 783 398V350',
      'none', `stroke="${ink}" stroke-width="25"`)
    + path('M628 468V441Q628 429 653 429H752Q783 429 783 398V350M628 454Q628 429 603 429H506Q475 429 475 398V350M628 468Q628 500 596 500H506Q474 500 474 532',
      'none', 'stroke="#b98acc" stroke-width="11"')
    + circle(176, 350, 14, green) + circle(475, 350, 14, lilac)
    + circle(783, 350, 14, lilac) + circle(474, 610, 19, sun));
}

function dinosaurBodyClues() {
  const print = path('M-11-5L-29-20Q-33-27-27-29Q-23-31-11-20L-5-14L-3-37Q-3-45 2-46Q8-45 8-38L8-13L26-27Q32-32 35-27Q38-22 33-17L18-1Q17 20 5 23Q-8 25-11-5Z',
    '#c78c61', 'stroke-width="4"');
  const bone = path('M28 113L111 20Q127-1 149 15Q159 22 158 36Q179 33 187 50Q198 70 180 85L102 172Z', kraft)
    + ellipse(63, 142, 49, 33, '#ffdfa8', 'transform="rotate(36 63 142)"')
    + ellipse(63, 142, 36, 23, 'none', 'transform="rotate(36 63 142)" stroke="#ac704d" stroke-width="5"')
    + ellipse(63, 142, 25, 15, 'none', 'transform="rotate(36 63 142)" stroke="#ac704d" stroke-width="5"')
    + ellipse(63, 142, 13, 7, '#ac704d', 'transform="rotate(36 63 142)" stroke="none"');
  return art(
    path('M0 460Q225 416 433 447T960 441V720H0Z', dirt, 'stroke="none"')
    + ellipse(596, 503, 242, 26, '#e8bb99', 'stroke="none"')
    + group('translate(395 191)',
      path('M124 161Q117 185 144 215L105 253Q94 262 78 263L63 263Q55 269 69 277H104L158 226Q168 218 164 202L154 163Z', '#8d85b0')
      + path('M-246 177C-137 187-58 176-12 148Q41 116 114 121Q166 127 203 94Q230 72 236 42Q244 12 271 14Q292 13 311 34L335 43Q342 48 332 54L281 53Q268 53 261 72C244 120 221 138 193 153Q160 177 117 180Q68 187 15 177C-69 200-173 201-246 177Z', '#b0a1ca')
      + path('M165 135Q211 120 232 87Q220 122 189 148Q156 172 114 172Q85 173 58 166', 'none', 'stroke="#e8d9ed" stroke-width="12"')
      + path('M95 156Q81 185 100 212L137 244L153 300L178 301Q188 304 184 312H145Q139 312 137 306L122 252L91 233Q67 214 66 188', '#b0a1ca')
      + path('M184 140L189 157L208 157Q218 158 211 168L186 179Q175 178 174 163', '#b0a1ca')
      + path('M204 161Q214 151 224 155Q221 167 211 168Z', paper, 'stroke-width="4"')
      + circle(274, 33, 5, ink, 'stroke="none"')
      + path('M311 45L315 46', 'none', 'stroke-width="4"'))
    + group('translate(399 600) rotate(52) scale(1.1)', print)
    + group('translate(533 590) rotate(64) scale(.9)', print)
    + group('translate(633 540) rotate(43) scale(.77)', print)
    + group('translate(737 534) rotate(56) scale(.65)', print)
    + circle(170, 528, 123, paper)
    + move(64, 434, bone, 1.10));
}

const label = (x, y, value, size = 30, weight = 700) =>
  `<text x="${x}" y="${y}" fill="${ink}" stroke="none" font-family="sans-serif" font-size="${size}" font-weight="${weight}">${value}</text>`;

function massExtinctions() {
  const events = [
    ['66', 'End-Cretaceous', blue],
    ['201', 'End-Triassic', green],
    ['252', 'End-Permian', sun],
    ['372–359', 'Late Devonian', dirt],
    ['444', 'End-Ordovician', lilac],
  ];
  return art(
    label(90, 85, 'Five mass extinctions', 51)
    + label(93, 135, 'When many kinds of life died out', 30, 400)
    + path('M75 589V226M58 244L75 226L92 244', 'none', `stroke="${forest}" stroke-width="9"`)
    + label(31, 204, 'Newer', 25) + label(34, 633, 'Older', 25)
    + events.map(([date, name, color], i) => {
      const y = 182 + 87 * i;
      return path(`M152 ${y + 3}Q225 ${y - 10} 306 ${y + 2}T518 ${y + 2}T723 ${y + 4}T897 ${y + 1}L916 ${y + 77}Q821 ${y + 89} 727 ${y + 80}T508 ${y + 81}T292 ${y + 78}T147 ${y + 80}Z`, color, 'stroke-width="5"')
        + label(174, y + 53, date, 36)
        + label(336, y + 52, 'million years ago', 26, 400)
        + label(582, y + 53, name, 30)
        + (date === '252' ? circle(883, y + 40, 12, red, 'stroke-width="4"') : '');
    }).join('')
    + circle(161, 655, 12, red, 'stroke-width="4"')
    + label(185, 666, 'The biggest loss', 30));
}

const fossilOutline = 'stroke="#6f617b" stroke-width="6" stroke-dasharray="12 9"';
const fossilKey = (title, first, second) =>
  label(75, 95, title, 52)
  + label(77, 145, 'Color marks fossil finds. Dashed lines show a possible shape.', 28, 400)
  + rect(77, 578, 806, 74, 24, white, 'stroke-width="4"')
  + circle(119, 615, 13, sun, 'stroke-width="4"') + label(145, 626, first, 30)
  + circle(478, 615, 13, teal, 'stroke-width="4"') + label(504, 626, second, 30);

function austrosaurus() {
  return art(
    ellipse(486, 533, 394, 25, lilac, 'stroke="none"')
    + path('M432 411L395 498H425L471 421M659 423L676 495L703 495L698 415', '#f4ede8', fossilOutline)
    + path('M104 229Q100 208 126 204L154 205Q176 208 191 231C240 299 302 334 381 345Q432 321 514 322Q597 320 673 351C743 381 813 393 887 379Q849 419 762 423L688 418Q684 456 679 522H635L624 453Q568 466 503 451L484 520H438L433 440Q368 429 349 399C248 377 189 319 151 246L121 248Q102 247 104 229Z',
      '#f4ede8', fossilOutline)
    + path('M421 351Q475 330 545 340', 'none', `stroke="${ink}" stroke-width="17"`)
    + path('M421 351Q475 330 545 340', 'none', `stroke="${sun}" stroke-width="10"`)
    + path('M447 355Q472 377 471 412M469 350Q498 375 499 418M493 349Q525 374 526 417M518 350Q549 378 550 408',
      'none', `stroke="${ink}" stroke-width="14"`)
    + path('M447 355Q472 377 471 412M469 350Q498 375 499 418M493 349Q525 374 526 417M518 350Q549 378 550 408',
      'none', `stroke="${teal}" stroke-width="8"`)
    + fossilKey('Austrosaurus', 'Backbone', 'Ribs'));
}

function bajadasaurus() {
  return art(
    ellipse(490, 534, 398, 25, lilac, 'stroke="none"')
    + path('M442 429L442 503H472L478 430M613 423L636 501H667L657 423', '#f4ede8', fossilOutline)
    + path('M104 285Q112 273 143 270Q162 255 185 264Q199 269 209 293C246 311 280 349 326 353Q365 337 413 334C473 311 557 327 609 348C691 379 784 385 878 353Q839 407 750 422Q700 433 654 423L631 522H587L580 451Q515 463 453 445L436 521H395L383 434C303 420 257 380 210 336Q186 314 168 313L131 322Q102 320 104 285Z',
      '#f4ede8', fossilOutline)
    + path('M118 293Q130 284 150 282Q167 268 184 275L196 288Q183 301 167 300L128 311L117 306Z', sun, 'stroke-width="5"')
    + path('M124 302L155 294M174 281L179 282', 'none', 'stroke-width="4"')
    + path('M219 321Q240 327 260 348L291 369', 'none', `stroke="${ink}" stroke-width="19"`)
    + path('M219 321Q240 327 260 348L291 369', 'none', `stroke="${teal}" stroke-width="12"`)
    + path('M259 348C251 304 230 248 193 197C231 217 264 275 276 348Z', '#aadceb', 'stroke-width="5"')
    + path('M268 358C267 313 252 258 216 212C251 232 283 290 286 365Z', teal, 'stroke-width="5"')
    + fossilKey('Bajadasaurus', 'Skull', 'Neck bones and spines'));
}

const fossilShape = d => path(d, '#f4ede8', fossilOutline);
const fossilMark = (d, color = sun, size = 9) =>
  path(d, 'none', `stroke-width="${size + 7}"`)
  + path(d, 'none', `stroke="${color}" stroke-width="${size}"`);

function dzharaonyx() {
  return art(
    ellipse(475, 540, 366, 22, lilac, 'stroke="none"')
    + fossilShape('M483 414Q455 439 466 474L489 500L456 515H505L518 500L499 457L532 419')
    + fossilShape('M124 333Q247 375 350 347Q392 326 456 328Q517 324 556 289L590 238Q607 199 648 213Q679 224 716 244Q729 256 711 266L661 265L632 281Q609 354 558 389L527 414Q518 436 477 438L426 474L405 519L434 528L442 539H373Q354 533 370 510L382 465L408 430Q372 418 353 394Q235 409 124 333Z')
    + fossilShape('M568 372Q580 386 568 411Q595 414 580 431L550 436Q541 427 549 409L543 391')
    + fossilMark('M554 383L556 411L572 419')
    + path('M567 418Q581 409 591 420Q591 432 570 430Z', sun, 'stroke-width="5"')
    + fossilMark('M297 365L309 364M321 363L334 361M348 357L361 352M377 348L391 344M423 343L440 343', teal, 6)
    + fossilMark('M466 394L448 423M396 490L383 518L408 529', teal, 7)
    + fossilKey('Dzharaonyx', 'Arm and claw', 'Other fossil bits'));
}

function kol() {
  return art(
    ellipse(480, 537, 384, 23, lilac, 'stroke="none"')
    + fossilShape('M495 380L557 442L564 504L550 510L533 513L531 521H589L604 508L598 435L552 378')
    + fossilShape('M109 250Q136 219 179 231Q210 239 223 271Q253 321 307 331Q381 302 478 321Q540 320 596 328Q700 328 865 267Q798 345 681 365Q617 378 558 383Q523 420 476 428L435 438L395 472L392 518L409 524H433L447 536H350L343 518L346 463L392 411Q346 417 304 400Q242 375 188 284L151 278L107 278Q95 266 109 250Z')
    + fossilShape('M315 386Q313 404 290 418L265 415L251 430L276 444Q316 442 346 410')
    + fossilMark('M360 475L358 514L382 526L414 530M371 477L369 513L394 522L421 522M369 501L365 518L388 531M359 514L351 521', sun, 5)
    + label(75, 95, 'Kol', 52)
    + label(77, 145, 'Color marks the fossil. Dashed lines show a guess.', 28, 400)
    + rect(77, 578, 806, 74, 24, white, 'stroke-width="4"')
    + circle(119, 615, 13, sun, 'stroke-width="4"') + label(145, 626, 'Only the right foot was found', 30));
}

function chuanqilong() {
  return art(
    ellipse(490, 530, 385, 24, lilac, 'stroke="none"')
    + fossilShape('M204 350Q152 357 87 328Q116 376 204 385')
    + path('M557 388L555 480L595 480L621 395M319 389L294 476L335 474L375 400', '#72a8a0')
    + path('M199 350Q251 338 302 314Q419 250 552 290Q613 305 654 352Q697 330 737 343L811 386Q841 406 810 430Q771 447 701 422L659 411L632 481L632 505H568L576 464L580 425Q492 452 414 430L399 500H334L341 477L336 418Q264 395 198 385Z', '#8ccbbb')
    + path('M635 343Q606 358 614 399L656 423Q647 396 665 358Z', sun)
    + path('M641 356Q628 378 632 404M650 361Q640 384 643 410', 'none', 'stroke-width="4"')
    + path('M772 374L811 386Q841 406 810 430Q791 437 770 434L787 409Z', '#317c77')
    + path('M701 364L741 355M719 421Q759 427 787 409', 'none', 'stroke-width="5"')
    + circle(741, 382, 8, ink, 'stroke="none"')
    + [[285,340,15],[328,325,20],[379,311,18],[427,301,17],[477,302,18],[524,309,21],[568,321,14],
      [347,363,13],[391,349,17],[439,343,15],[484,344,17],[532,353,16],[574,366,12],[421,391,11],[470,388,14],[517,392,13]]
      .map(([x,y,r]) => path(`M${x-r} ${y}q${r} ${-r*1.1} ${r*2} 0q${-r} ${r*.7} ${-r*2} 0Z`, '#569f8d', 'stroke-width="4"')).join('')
    + label(75, 96, 'Chuanqilong', 52)
    + label(78, 151, 'Bony armor wrapped partway around its neck.', 29, 400)
    + path('M85 613h44', 'none', fossilOutline)
    + label(146, 624, 'The very end of the tail was not found.', 29));
}

function kunbarrasaurus() {
  return art(
    ellipse(484, 531, 377, 23, lilac, 'stroke="none"')
    + fossilShape('M151 390Q126 370 134 342L157 312L264 293Q351 260 453 268Q555 275 616 323Q725 363 858 334Q829 386 725 410L611 410L603 510H554L546 463L531 434Q457 447 389 430L361 515H303L309 487L306 423Q264 413 232 396L203 411Z')
    + fossilShape('M297 403L254 483H299L343 419M593 407L644 483H688L648 410')
    + path('M134 342L157 312L225 303L251 324L246 372L205 402L149 390Q123 381 134 342Z', sun, 'stroke-width="6"')
    + path('M136 354Q156 345 174 358L169 376L139 381M147 381L198 386', 'none', 'stroke-width="5"')
    + circle(199, 338, 8, ink, 'stroke="none"')
    + path('M253 320Q242 340 251 377L279 395Q274 363 281 328L270 307Z', teal, 'stroke-width="6"')
    + path('M260 328L278 336M253 350L276 356M255 375L277 379', 'none', 'stroke-width="4"')
    + [[308,313],[348,298],[389,294],[431,294],[473,301],[515,312],[555,329],[599,347],[638,361],
      [310,351],[353,339],[399,334],[445,336],[489,343],[534,354],[581,370],[625,385],
      [326,387],[370,375],[415,373],[460,377],[507,385],[552,397]]
      .map(([x,y], i) => path(`M${x-13} ${y}q3-10 ${i%3+12} -13q10 3 14 12q-10 9 -${i%3+26} 1Z`, teal, 'stroke-width="4"')).join('')
    + fossilMark('M318 397L304 435L325 460M564 402L575 436M290 327Q394 313 514 327Q571 337 627 368', sun, 7)
    + fossilKey('Kunbarrasaurus', 'Skull and bones', 'Bony armor'));
}

function liaoningosaurus() {
  return art(
    ellipse(455, 521, 375, 24, lilac, 'stroke="none"')
    + path('M334 391L292 466L232 469L226 484L295 492L354 439M508 387L545 456L592 462L607 473L594 485L525 478L473 422', '#a979b8')
    + path('M138 323Q151 293 192 286L261 298Q349 251 449 274Q507 288 553 319Q714 374 852 312Q822 371 737 395Q661 416 556 397L515 418L467 449L484 484L534 488L551 501L536 512L464 514L431 452L436 425Q376 442 330 418L295 470L303 496L331 499L347 514L332 526L271 524L250 469L272 393Q248 375 217 368L154 372Q115 364 138 323Z', '#cda5d7')
    + path('M257 303L270 278L291 298L305 272L323 296L333 275L349 294L326 316L288 325Z', teal, 'stroke-width="5"')
    + path('M188 356L136 359Q118 343 142 323L167 317Z', '#f4c27e', 'stroke-width="6"')
    + circle(194, 319, 10, ink, 'stroke="none"')
    + path('M303 512l18 11m201-25 16 11M576 472l16 10M245 476l-13 9', 'none', 'stroke-width="5"')
    + label(75, 96, 'Liaoningosaurus', 52)
    + label(78, 151, 'A little dinosaur with sharp toes and neck armor.', 29, 400)
    + label(78, 620, 'The fossils we know are from young animals.', 29));
}

function bisticeratops() {
  return art(
    ellipse(472, 534, 378, 23, lilac, 'stroke="none"')
    + fossilShape('M417 381L407 496L448 496L456 394M630 397L647 493H686L674 393')
    + fossilShape('M132 367L167 336L197 319L254 310Q286 285 299 271L313 213Q355 202 394 239Q426 276 428 307Q492 271 574 290Q621 300 665 336Q753 366 863 325Q823 381 739 402L670 407L644 523H591L586 443Q511 457 463 425L451 523H391L394 414Q382 398 366 389L332 388L293 417L181 428L151 415Q127 401 132 367Z')
    + fossilShape('M217 327Q203 277 151 242Q212 244 249 280L270 307M269 311Q262 246 204 205Q282 213 312 275L314 301')
    + path('M159 364L179 344L224 331L262 303L301 293L330 307L348 333L324 360L295 379L275 368L245 389L199 398L154 389L148 377Z', sun, 'stroke-width="6"')
    + path('M306 300Q344 289 368 255L396 261Q413 286 414 320L385 337L339 353L330 332Z', teal, 'stroke-width="6"')
    + path('M259 339Q262 318 278 317Q300 322 296 340Q287 351 272 349Z', ink, 'stroke-width="4"')
    + path('M301 355L316 343M173 368L183 362M159 384Q191 378 218 373', 'none', 'stroke-width="5"')
    + fossilKey('Bisticeratops', 'Skull bones', 'Side of the frill'));
}

export const drawings = {
  'new-plants-from-plant-parts': strawberryRunners,
  'stored-energy': storedEnergy,
  'keeping-heat-in-or-out': keepingHeatInOrOut,
  'design-try-improve': designTryImprove,
  'first-try-models': firstTryModels,
  programs,
  'finding-a-location-by-satellite': findingALocationBySatellite,
  'things-adults-keep-out-of-reach': thingsAdultsKeepOutOfReach,
  'waste-and-recycling-workers': wasteAndRecyclingWorkers,
  'dinosaur-family-trees': dinosaurFamilyTrees,
  'how-dinosaur-bodies-worked': dinosaurBodyClues,
  'mass-extinctions': massExtinctions,
  austrosaurus,
  bajadasaurus,
  dzharaonyx,
  kol,
  chuanqilong,
  kunbarrasaurus,
  liaoningosaurus,
  bisticeratops,
};

async function render(playwrightDir, previewDir) {
  const require = createRequire(join(resolve(playwrightDir), 'package.json'));
  const { chromium } = require('playwright');
  const output = fileURLToPath(new URL('../images/topics/', import.meta.url));
  await mkdir(output, { recursive: true });
  if (previewDir) await mkdir(previewDir, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const [id, draw] of Object.entries(drawings)) {
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${draw()}`);
      await page.screenshot({ path: join(output, `${id}.png`) });
    }
    if (previewDir) {
      const previews = await Promise.all(Object.keys(drawings).map(async id =>
        `<img width="190" src="data:image/png;base64,${await readFile(join(output, `${id}.png`), 'base64')}">`));
      await page.setContent(`<style>body{margin:0}main{display:inline-grid;grid-template-columns:repeat(4,190px);gap:8px}img{display:block}</style>
        <main>${previews.join('')}</main>`);
      await page.locator('main').screenshot({ path: join(previewDir, 'thumbnails.png') });
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [playwrightDir, previewDir] = process.argv.slice(2);
  if (!playwrightDir) throw new Error('Usage: node scripts/topic-art.mjs <Playwright package directory> [preview directory]');
  await render(playwrightDir, previewDir);
}
