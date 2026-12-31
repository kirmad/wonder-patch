import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ink = '#3b2549', sand = '#fffaf3', paper = '#f4ede8', lilac = '#ece3f3';
const sun = '#ffd569', teal = '#67bad5', blue = '#bfe3f5', white = '#fff';
const width = 960, height = 720;
const dash = 'stroke="#6f617b" stroke-width="6" stroke-dasharray="12 9"';
const path = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, r, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const ellipse = (x, y, rx, ry, fill) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="none"/>`;
const label = (x, y, text, size = 36, weight = 700, anchor = 'start') =>
  `<text x="${x}" y="${y}" fill="${ink}" stroke="none" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${text}</text>`;
const move = (x, y, body, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const shape = d => path(d, paper, dash);
const fossil = (d, color = sun) => path(d, color, 'stroke-width="5"');
const mark = (d, color = sun, w = 9) =>
  path(d, 'none', `stroke-width="${w + 7}"`) + path(d, 'none', `stroke="${color}" stroke-width="${w}"`);
const art = body => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${rect(0, 0, width, height, 0, sand, 'stroke="none"')}
  <g stroke="${ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;

function fossilCard(name, finds, body) {
  return art(label(70, 92, name, 54)
    + label(73, 143, 'Color shows fossil finds. Dashes show a possible shape.', 29, 500)
    + ellipse(480, 552, 385, 23, lilac)
    + body
    + rect(70, 596, 820, 73, 22, white, 'stroke-width="4"')
    + finds.map(([text, color, x = 110]) =>
      circle(x, 632, 11, color, 'stroke-width="4"') + label(x + 23, 643, text, 29)).join(''));
}

function calamosaurus() {
  const vertebra = fossil('M-24 -6L-14 -12L-10 -26Q-4 -30 1 -23L6 -13L21 -12L25 7L14 15H-15Q-25 12 -24 -6Z')
    + path('M-16 1Q-2 8 15 1', 'none', 'stroke-width="4"');
  return fossilCard('Calamosaurus', [['Two neck bones', sun]],
    shape('M460 396Q467 432 515 460L546 507L504 517L510 527H579L590 514L552 451L521 381')
    + shape('M117 269Q111 250 145 244L177 235Q208 226 225 242L236 269Q253 294 292 305L336 290Q439 267 520 303Q648 344 855 271Q824 319 749 344Q637 382 540 378Q514 420 460 425L415 467L430 530H449Q464 534 466 550H383L373 531L371 476Q359 453 388 413Q339 411 301 374Q256 370 226 335L194 283L149 286Q123 287 117 269Z')
    + shape('M302 361Q289 380 269 388L250 385L242 400L270 409Q306 407 332 383')
    + move(231, 292, vertebra, .8) + move(266, 317, vertebra, .8));
}

function dynamoterror() {
  return fossilCard('Dynamoterror', [['Top of skull', sun], ['Some other bones', teal, 424]],
    shape('M488 386Q498 420 533 443L553 498L522 509L520 524H594L599 504L571 439L550 379')
    + shape('M115 255Q104 228 136 217L216 202Q252 199 271 218L291 265Q308 281 354 288Q428 265 502 286Q666 328 864 258Q824 321 713 344Q620 362 539 355Q512 407 468 417L420 451L402 519L429 529L455 530Q466 536 468 551H360Q345 546 355 523L374 437L395 405Q359 397 340 380Q301 361 263 315Q226 296 154 298Q127 297 120 283Z')
    + shape('M339 371L321 399L296 399L285 411Q301 425 332 414L354 391')
    + fossil('M205 212L229 207Q254 207 265 223L268 236Q249 226 234 232L210 227Z')
    + mark('M411 316Q436 336 444 374M439 307Q466 331 471 360M494 326Q514 317 528 321M623 322L637 321M304 407L316 407M393 539L408 543M423 543L434 545', teal, 6));
}

const domeBody = (head) =>
  shape('M531 406Q546 440 585 461L623 510L594 520L595 532H652L664 518L629 447L594 397')
  + shape(`M${head}Q270 287 312 314Q354 328 405 310Q483 282 561 322Q682 359 860 307Q815 356 735 377Q642 400 572 388Q546 425 487 432L446 464L438 524L464 532Q475 539 475 551H392L379 531L387 462Q379 437 407 416Q345 426 309 389Q251 374 216 338L173 302L124 305Q103 301 104 279Q108 266 132 251Z`)
  + shape('M337 382Q322 405 298 415L279 414L274 427L300 436Q339 425 364 400');

function alaskacephale() {
  const bump = (x, y, r) => fossil(`M${x-r} ${y}l${r} ${-r} ${r} ${r-1} -${r/3} ${r} -${r*1.4} 0Z`, '#edbb86');
  const bone = fossil('M205 234Q227 226 241 249L259 272L251 288L228 295L204 272Z');
  const largerBone = fossil('M-51 -12Q-30 -40 2 -35L51 15L45 35L5 44L-37 25Z')
    + [[-32,-11],[-9,-15],[16,0],[40,17],[-21,12],[1,23],[24,31]]
      .map(([x,y]) => bump(x,y,7)).join('');
  return fossilCard('Alaskacephale', [['Bumpy bone at the back of its head', sun]],
    domeBody('132 251Q152 207 195 211Q231 213 249 254')
    + bone + bump(225,250,7) + bump(242,267,7) + bump(227,278,6)
    + path('M267 241Q298 220 335 222', 'none', 'stroke="#6f617b" stroke-width="4"')
    + circle(405, 221, 68, white, 'stroke-width="4"')
    + move(405, 217, largerBone)
    + label(491, 232, 'Two rows of bumps', 28));
}

function amtocephale() {
  return fossilCard('Amtocephale', [['Top of the bony dome', sun]],
    move(0, 4, domeBody('132 251Q154 195 207 197Q241 198 249 254'))
    + fossil('M138 249Q157 201 206 201Q230 201 241 219Q250 233 250 258L230 265Q197 248 179 252L154 258Z')
    + path('M158 240Q182 214 209 218', 'none', 'stroke="#a4632e" stroke-width="5"'));
}

function sphaerotholus() {
  const nodes = [[-34,-18],[-9,-22],[17,-16],[38,-7],[-29,1],[-7,-3],[18,4],[35,13],[-20,20],[4,18],[24,23]];
  const detail = fossil('M-54 -15Q-38 -35 -5 -36Q32 -32 51 -10L43 24Q16 43 -22 35Q-48 28 -54 -15Z')
    + nodes.map(([x, y]) => circle(x, y, 4.5, '#eaab75', 'stroke-width="3"')).join('');
  return fossilCard('Sphaerotholus', [['Bumpy bone at the back of its head', sun]],
    domeBody('132 251Q144 219 171 207Q224 183 251 249')
    + move(231, 257, detail, .42)
    + path('M263 242Q302 220 335 222', 'none', 'stroke="#6f617b" stroke-width="4"')
    + circle(405, 221, 68, white, 'stroke-width="4"')
    + move(405, 221, detail)
    + label(490, 218, 'Three rows in one kind', 29)
    + label(491, 251, 'Sphaerotholus triregnum', 22, 500));
}

function brontotholus() {
  return fossilCard('Brontotholus', [['Wide bony dome', sun]],
    domeBody('132 251Q142 203 194 196Q240 194 259 244')
    + fossil('M138 245Q147 209 190 201Q229 194 250 221L259 245L247 267Q212 250 173 253L151 260Z')
    + path('M274 235Q320 216 361 235', 'none', 'stroke="#6f617b" stroke-width="4"')
    + circle(436, 218, 57, white, 'stroke-width="4"')
    + fossil('M391 232Q403 206 423 190Q432 181 440 188Q464 202 482 230Q468 254 440 256Q412 256 391 232Z')
    + label(512, 226, 'Dome from above', 28));
}

const claw = (x, y, s = 1, color = sun) => move(x, y,
  fossil('M0 0Q30 9 36 35Q37 47 29 60Q25 35 5 26Q-5 15 0 0Z', color), s);

function lingyuanosaurus() {
  return fossilCard('Lingyuanosaurus', [['Claws and leg bones', sun], ['Some other bones', teal, 505]],
    shape('M496 430Q495 466 533 483L558 525L534 539H592L603 525L574 468L548 418')
    + shape('M108 345Q222 353 313 323Q383 299 465 321Q515 335 552 305Q605 271 634 228Q655 192 699 206L739 224Q754 241 740 250L681 251Q646 293 629 325Q608 366 568 393L547 419Q528 439 485 440L451 470L440 527L483 538L494 551H411Q396 548 402 529L407 467L429 429Q364 428 327 394Q216 407 108 345Z')
    + shape('M570 370Q568 404 610 422L634 409L649 419Q635 455 604 450Q557 438 541 402')
    + mark('M462 415L428 461M423 475L418 519', sun, 11)
    + claw(626, 415, .61) + claw(610, 427, .55)
    + mark('M337 348L360 334L391 338M381 352Q400 367 406 396M411 350Q434 367 438 391M466 406Q480 382 512 390L528 401M564 391L580 413M258 369l18-3M293 363l17-3M596 293l13-10', teal, 7));
}

function martharaptor() {
  return fossilCard('Martharaptor', [['Curved hand claws', sun], ['Some other bones', teal, 473]],
    shape('M385 424Q363 461 335 479L344 523L369 532L373 544H306L297 532L287 475L328 414')
    + shape('M844 363Q759 351 657 331Q587 307 519 319Q445 331 403 306Q344 274 314 222Q293 179 249 205L218 220Q203 231 214 246L255 244L280 251Q301 307 340 352Q369 385 415 402Q435 428 485 442L519 466L493 522L469 528L454 545H532L554 531L580 455Q576 433 553 414Q587 405 614 386Q728 403 844 363Z')
    + shape('M370 355Q355 390 309 407Q294 404 277 392L258 400Q269 432 307 440Q365 435 397 387')
    + `<g transform="translate(282 397) rotate(100)">${claw(0, 0, .8)}${claw(8, 17, .76)}</g>`
    + mark('M405 335Q478 348 476 372M361 381L342 408M493 429L507 443M528 468L518 497M508 529L488 535M604 360l22 3M645 366l15 3', teal, 7));
}

function caseosaurus() {
  const hip = fossil('M-67 1Q-60 -15 -33 -14Q-14 -16 1 -29Q24 -43 64 -37L72 -22Q61 -7 36 2L23 11L18 28L4 31L-5 16L-24 15L-37 26L-49 23L-46 13Z')
    + path('M-41 8Q-27 4 -7 -10L8 1L2 12', 'none', 'stroke="#a4632e" stroke-width="5"');
  return fossilCard('Caseosaurus', [['Right hip bone with a raised ridge', sun]],
    shape('M520 389Q530 424 558 448L597 499L568 519L567 532H625L640 517L627 493L590 443L594 381')
    + shape('M106 258Q120 242 152 244L195 227Q222 219 240 238L253 264Q272 293 315 305Q367 291 426 301Q500 309 565 328Q695 358 864 325Q810 368 726 385Q642 403 569 385Q538 429 480 434L447 472L433 526L461 535L469 549H397Q387 542 389 531L402 464L426 420Q362 422 315 389Q270 377 232 321L199 279L143 287Q111 286 106 258Z')
    + shape('M332 370Q327 398 299 412L280 412L267 426Q279 438 304 430Q343 414 360 391')
    + move(473, 367, hip, .9)
    + path('M484 324Q500 276 546 253', 'none', 'stroke="#6f617b" stroke-width="4"')
    + circle(611, 224, 74, white, 'stroke-width="4"')
    + move(610, 231, hip, .88)
    + label(704, 236, 'Hip bone', 28));
}

const runner = (head) =>
  shape('M427 415Q403 442 373 465L348 512L310 524L299 540H369L388 529L410 484L460 435')
  + shape(`M${head}Q621 300 580 338Q548 366 532 405Q511 434 469 438L442 472L457 522L497 532L512 551H424L412 536L392 477Q388 463 411 429Q367 421 324 397Q213 387 103 322Q220 343 345 326Q429 304 484 326Q519 338 548 310Q584 276 610 223`)
  + shape('M548 369Q539 401 555 418L591 432L601 447Q570 461 542 437Q523 422 516 402');

function aepyornithomimus() {
  return fossilCard('Aepyornithomimus', [['Left foot', sun], ['Ankle bones', teal, 405]],
    runner('610 223Q627 184 670 188Q699 190 726 211Q737 223 720 230L680 231L658 242')
    + mark('M427 509L433 535L466 542M431 525L443 534L485 544M431 532L443 546L473 548', sun, 5)
    + mark('M425 509L431 511', teal, 6)
    + path('M463 511Q541 450 643 453', 'none', 'stroke="#6f617b" stroke-width="4"')
    + circle(727, 447, 79, white, 'stroke-width="4"')
    + mark('M714 393l19-1', teal, 9)
    + mark('M713 408L707 451L673 470M724 409L725 452L725 493M734 408L743 451L781 487M707 446L690 450L685 442', sun, 7));
}

function dzharacursor() {
  return fossilCard('Dzharacursor', [['Young dinosaur’s thigh bone', sun], ['Other fossils', teal, 552]],
    shape('M429 397Q422 430 381 448L337 488L293 495L283 511H351L391 482L475 422')
    + shape('M111 358Q229 350 343 309Q410 292 473 309Q522 319 548 293Q581 263 598 222Q620 175 654 179Q682 181 714 197Q730 210 717 220L677 222L650 223Q623 290 591 332Q568 371 525 393Q506 416 468 424L435 454L455 524L499 532L516 550H426L416 541L382 457Q383 437 409 409Q367 407 328 387Q215 404 111 358Z')
    + shape('M558 354Q566 378 583 391L619 384L637 396Q625 422 579 416Q549 407 533 379')
    + mark('M454 389Q431 393 417 414L407 436', sun, 14)
    + mark('M706 204L714 207M652 189L666 189M602 252l11-13M290 364l17-4M318 357l18-5M355 347l19-5M367 338l23-6M468 379l22-5M557 384l22 17M597 403l18-6M411 463L433 519M444 534L475 541', teal, 6));
}

function kinnareemimus() {
  return fossilCard('Kinnareemimus', [['Middle foot bone', sun], ['Other fossil pieces', teal, 463]],
    move(0, 5, runner('610 223Q628 201 656 207L702 226Q716 238 701 244L666 243L655 249'))
    + fossil('M437 508L443 509L444 522L459 535L475 539L477 547L466 547L455 542L436 524Z')
    + mark('M421 462L429 494M477 549h11M469 406l24 13M293 367l14 2M322 370l13 3', teal, 7)
    + path('M475 524Q550 444 643 449', 'none', 'stroke="#6f617b" stroke-width="4"')
    + circle(722, 447, 80, white, 'stroke-width="4"')
    + fossil('M698 390Q711 382 720 390Q725 412 723 431Q724 452 739 474Q751 489 745 500Q732 509 722 500Q718 495 719 484Q715 459 708 440Q700 417 698 390Z'));
}

function mexidracon() {
  return fossilCard('Mexidracon', [['Long palm bones', sun], ['Other fossil pieces', teal, 431]],
    shape('M501 420Q524 458 557 478L592 523L568 537H631L643 521L602 462L563 405')
    + shape('M859 318Q732 341 612 308Q548 283 481 298Q428 312 396 290Q362 260 341 219Q326 180 285 187Q261 191 230 211Q220 225 238 233L274 229L293 238Q312 295 351 338Q389 389 451 422L411 464Q404 479 411 509L422 536L423 551H498L493 536L452 521L450 473L493 436Q558 423 601 374Q744 390 859 318Z')
    + shape('M381 352Q371 383 351 392L328 401Q300 425 267 459L223 488Q213 503 229 506L264 493L276 495Q301 485 316 466L351 438Q382 428 406 379')
    + mark('M338 420L287 465M349 424L300 475M340 436L312 474', sun, 7)
    + mark('M383 373L358 395M473 398L500 385L526 387M470 415L433 456M430 467L433 516M447 532L476 542M433 324l20-4M487 316l23-1M586 333l25 6M632 342l18 3M670 350l15 1', teal, 7));
}

function dataTables() {
  const cloud = path('M-46 13Q-58 -5 -43 -18Q-36 -25 -23 -25Q-15 -49 10 -45Q35 -43 38 -22Q60 -21 62 -3Q62 16 45 20H-31Q-42 20 -46 13Z', '#e8f4fb', 'stroke-width="6"');
  const sunny = circle(0, 0, 24, sun, 'stroke-width="6"')
    + path('M0 -44v9M0 35v9M-44 0h9M35 0h9M-31 -31l7 7m48 48 7 7m0-62-7 7m-48 48-7 7', 'none', 'stroke="#a45531" stroke-width="6"');
  const rain = move(0, -10, cloud, .86)
    + path('M-28 18l-6 13M1 20l-6 13M31 18l-6 13', 'none', 'stroke="#2675a4" stroke-width="7"');
  return art(
    label(480, 111, 'Our weather table', 56, 750, 'middle')
    + rect(141, 164, 694, 490, 34, lilac, 'stroke="none"')
    + rect(133, 153, 694, 490, 34, white)
    + path('M133 251V187Q133 153 167 153H793Q827 153 827 187V251Z', blue)
    + rect(139, 383, 682, 129, 0, '#fff6dd', 'stroke="none"')
    + path('M437 154V640M133 383H827M133 513H827')
    + label(284, 217, 'Day', 39, 750, 'middle')
    + label(630, 217, 'Weather', 39, 750, 'middle')
    + [['Monday', 'Sunny', sunny], ['Tuesday', 'Cloudy', move(0, 4, cloud, .9)], ['Wednesday', 'Rainy', rain]]
      .map(([day, weather, icon], i) => {
        const y = 316 + i * 130;
        return label(284, y + 13, day, 37, 700, 'middle')
          + move(540, y, icon) + label(611, y + 13, weather, 36, 650);
      }).join(''));
}

export const drawings = {
  calamosaurus, dynamoterror, alaskacephale, amtocephale, sphaerotholus, brontotholus,
  lingyuanosaurus, martharaptor, caseosaurus, aepyornithomimus, dzharacursor,
  kinnareemimus, mexidracon, 'data-tables': dataTables,
};

async function render(playwrightDir, ids) {
  const require = createRequire(join(resolve(playwrightDir), 'package.json'));
  const { chromium } = require('playwright');
  const output = fileURLToPath(new URL('../images/topics/', import.meta.url));
  await mkdir(output, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const id of ids.length ? ids : Object.keys(drawings)) {
      if (!Object.hasOwn(drawings, id)) throw new Error(`Unknown drawing: ${id}`);
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${drawings[id]()}`);
      await page.screenshot({ path: join(output, `${id}.png`) });
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [playwrightDir, ...ids] = process.argv.slice(2);
  if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-b.mjs <Playwright package directory> [topic IDs]');
  await render(playwrightDir, ids);
}
