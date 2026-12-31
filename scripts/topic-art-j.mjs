import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { at, readJson, writeJson, writeText } from '../pipeline/lib.mjs';

const width = 960, height = 720;
const ink = '#322b43', edge = '#625971', gold = '#ffcf67', teal = '#6ccbd3';
const path = (d, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`;
const oval = (x, y, rx, ry, fill, attrs = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
const label = (x, y, value, size, weight) =>
  `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" stroke="none">${value}</text>`;
const dash = (d, fill) => path(d, fill, `stroke="${edge}" stroke-width="5" stroke-dasharray="13 9"`);
const fine = d => path(d, 'none', `stroke="${edge}" stroke-width="3.8" stroke-dasharray="5 6"`);
const fossil = (d, color = gold) => path(d, color, 'stroke-width="4.5"');
const bone = (d, color, w) => path(d, 'none', `stroke-width="${w+5}"`)
  + path(d, 'none', `stroke="${color}" stroke-width="${w}"`);
const detail = d => path(d, 'none', 'stroke="#8a6442" stroke-width="4"');
const hole = (x, y, rx, ry) => oval(x, y, rx, ry, '#fff7e6', 'stroke-width="2.4"');
const eye = (x, y) => oval(x, y, 5, 5, edge, 'stroke="none"');

function card(title, art, keys, caption = 'Bright colors show fossils. Dashes show a possible shape.') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#f6f0f7"/></linearGradient></defs>
    <rect width="960" height="720" fill="url(#paper)"/>
    ${label(63, 88, title, 58, 800)}${label(66, 136, caption, 28, 540)}
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      ${oval(478, 552, 331, 12, '#e8e0ef', 'stroke="none"')}${art}
      <rect x="64" y="589" width="832" height="71" rx="25" fill="white" stroke-width="4"/>
      ${keys.map((key, i) => {
        const x = [100, 492][i];
        return oval(x, 624, 11, 11, [gold, teal][i], 'stroke-width="3.5"') + label(x+23, 633, key, keys.length === 1 ? 29 : 26, 720);
      }).join('')}
    </g></svg>`;
}

function leg([[x,y],[k,l],[a,b],[u,v]], w, fill) {
  return dash(`M${x-w} ${y-9}Q${k-w} ${l-21} ${k-11} ${l+5}L${a-7} ${b+5}L${u-9} ${v-3}
    Q${u-33} ${v} ${u-39} ${v+10}Q${u-34} ${v+16} ${u-7} ${v+12}
    Q${u+15} ${v+14} ${u+16} ${v+4}L${a+7} ${b}L${k+12} ${l}
    Q${x+w+18} ${y+19} ${x+w} ${y-3}Q${x+2} ${y-22} ${x-w} ${y-9}Z`, fill);
}

function biped({ trunk, joints, far, arm, markings, face, color, w }, evidence) {
  return leg(far, w-3, '#e2dce9') + dash(trunk, color) + leg(joints, w, color)
    + dash(arm, color) + fine(markings) + evidence + eye(...face);
}

const xeno = biped({
  color:'#dbd9e8', w:24, face:[246,285],
  trunk:'M134 299Q155 280 194 280Q207 251 237 248Q263 248 278 270Q300 299 325 316Q356 332 392 320Q464 286 543 307Q591 319 631 337Q750 366 883 324Q848 356 816 365L824 352Q799 373 765 380L776 367Q743 390 704 391L718 380Q668 397 613 383Q544 423 454 412Q328 419 268 330Q229 322 194 333Q151 341 127 328Q121 315 134 299Z',
  joints:[[534,361],[480,424],[524,470],[500,530]], far:[[543,355],[526,424],[568,468],[557,520]],
  arm:'M362 341Q405 346 422 376Q412 412 371 445L347 454L358 438L332 452L344 433L321 443L330 426Q358 405 370 377Q358 363 362 341Z',
  markings:'M133 319Q155 326 193 316M389 373Q385 410 349 433M400 379Q392 412 365 432M625 357Q707 385 827 348',
}, fossil('M195 280Q207 258 222 255L230 253L237 254L245 253Q260 256 268 271L274 282L264 286L260 279L250 275L241 274Q221 275 205 287Z')
  + detail('M210 275l8-5 5 2 5-5 5 2 6-3 6 3m3-7 9 4'));

const laten = biped({
  color:'#d9e4db', w:28, face:[243,254],
  trunk:'M153 264Q175 249 206 247Q220 225 251 225Q276 228 292 260Q315 305 367 315Q427 282 492 279Q572 272 635 319Q732 354 883 302Q848 338 805 350L814 337Q777 362 740 364L751 352Q711 373 676 369L688 360Q656 369 612 364Q547 409 455 416Q334 410 273 301Q241 288 206 290Q168 300 147 286Q141 277 153 264Z',
  joints:[[548,348],[489,418],[537,470],[512,531]], far:[[556,346],[543,410],[584,457],[573,520]],
  arm:'M363 324Q397 323 420 353Q430 380 404 417L377 441L354 452L366 433L339 449L347 432L323 443L334 425L310 435L323 413Q371 375 375 360Z',
  markings:'M150 280Q172 288 207 277M396 353Q399 389 343 424M407 365Q400 399 359 430M416 378Q407 410 379 428M644 340Q723 363 831 328',
}, fossil('M207 247Q223 231 248 232L264 237L268 245L253 245L244 240L225 249L215 253Z')
  + bone('M422 317Q451 334 453 376M443 309Q475 330 478 377M466 303Q501 327 506 368', gold, 7)
  + fossil('M509 323Q541 305 577 321L588 331L578 342L555 336L546 345L526 340L509 345Z', teal)
  + bone('M551 341Q552 356 564 372M375 339L406 367M407 375L382 400M413 377L389 401M379 405L365 416L350 421', teal, 7));

const mega = biped({
  color:'#e6ded0', w:21, face:[237,242],
  trunk:'M133 252Q160 239 199 228Q233 216 264 227Q284 236 286 260Q281 292 307 314Q334 335 376 328Q440 300 485 305Q544 309 603 339Q719 367 885 356Q810 382 714 380Q643 380 590 371Q529 406 462 403Q360 410 310 371Q258 340 248 282Q209 287 171 280Q140 281 128 269Q124 260 133 252Z',
  joints:[[514,363],[463,427],[521,473],[485,528]], far:[[525,359],[507,413],[563,463],[551,521]],
  arm:'M353 346Q379 340 390 355L404 385Q391 411 361 426L345 431L338 429L326 429L322 423L317 419L326 412L328 404L369 386L360 367Z',
  markings:'M131 267Q156 274 185 264M320 419l27-14M327 424l26-13',
}, fossil('M144 254Q185 241 203 234Q234 222 260 233L274 247L264 256L230 252L204 264L155 266Z')
  + hole(237,242,12,9) + hole(198,252,13,4) + hole(159,255,4,2)
  + fossil('M143 272Q171 276 210 267L261 255L259 264Q200 283 153 277Z')
  + bone('M364 351L388 382L363 400L347 408', gold, 5)
  + fossil('M353 400q9 2 5 11l-12 16q-4 5-8 1q-2-3 2-9l-11 9q-5 1-6-3q-1-3 4-7l-8 3q-6 1-5-4l16-10l-5 0q-5-1-2-5l13-4q6-1 8 4Z')
  + bone('M514 364L466 422M467 431L519 471M518 480L491 523L470 536M490 524L460 531', teal, 9)
  + Array.from({ length: 18 }, (_, i) => {
    const x = 541 + i*21 - i*i*.16, y = 342 + 25*Math.sin(i/17*2);
    return fossil(`M${x-7} ${y-3}l6 0 1-4 3 1 2 4 5 2-2 5-14-1Z`, teal);
  }).join(''));

const shuang = biped({
  color:'#e7d9d7', w:34, face:[280,252],
  trunk:'M135 258Q149 239 182 232L236 221Q250 199 289 200Q310 204 321 229Q341 246 342 274Q335 313 383 323Q450 284 527 295Q589 301 640 337Q745 373 884 365Q826 397 724 395Q660 393 605 373Q536 435 432 425Q347 416 307 350Q281 319 272 297Q233 305 201 295Q161 305 136 291Q122 281 135 258Z',
  joints:[[548,372],[487,429],[546,481],[512,529]], far:[[558,368],[544,426],[600,474],[575,520]],
  arm:'M368 353Q407 348 426 377Q427 399 412 419L383 437Q365 442 348 438L344 432L360 423L342 426L338 419L369 402L384 382Q366 371 368 353Z',
  markings:'M131 280Q158 284 179 277Q215 284 251 275M253 222Q268 207 306 212',
}, fossil('M139 264L154 253L169 250L175 257L190 261L222 254L246 244L255 232L268 229L288 230L308 231L320 246L322 266L313 277L290 278L280 271L262 274L245 277L238 268Q207 285 186 277L175 272L140 276Z')
  + hole(280,252,16,12) + hole(242,259,12,5)
  + fossil('M136 284Q158 286 179 280L193 284L198 292Q155 301 137 291Z')
  + fossil('M253 281L276 277L292 280L285 291L264 294L254 289Z')
  + fossil('M253 235L254 227L265 223L275 225L285 221L298 223L307 223L309 232Q278 228 253 235Z', teal)
  + fossil('M261 218L268 213L278 215L288 211L300 214L307 212L314 220Q287 216 261 222Z', teal));

function tooth(front, tip, rear, base, frontTeeth, rearTeeth, engraving) {
  return fossil(`M${base}${front}${frontTeeth}${tip}${rearTeeth}${rear}Z`) + detail(engraving);
}

const drawings = {
  xenovenator: ['d6-02', 'Xenovenator', 'Low, rough skull dome', xeno, ['Low, rough skull dome']],
  elopteryx: ['d6-02', 'Elopteryx', 'Upper end of a thigh bone',
    fossil('M291 309Q277 277 309 251Q344 225 386 248L429 285Q462 284 486 319L527 358Q572 386 632 407L651 433L637 455L640 478L614 496Q548 485 491 458Q437 439 397 395Q369 363 343 347Q308 349 291 309Z')
    + detail('M303 299Q328 270 372 286Q397 299 411 326M374 337Q420 336 447 373Q486 422 600 446M445 310Q458 335 478 344M613 419l-4 24 13 20'),
    ['Upper end of a thigh bone'], 'This piece came from the end nearest the hip.'],
  latenivenatrix: ['d6-02', 'Latenivenatrix', 'Skull, ribs, hip and arm bones', laten,
    ['Skull roof and ribs', 'Hip and arm bones']],
  bradycneme: ['d6-02', 'Bradycneme', 'The ankle end of a lower leg bone',
    fossil('M391 231l36 12 29-12 32 15 35-10q-10 60 7 116l25 60q16 41-8 68q-25 22-56 6q-16-12-22-36q-14 30-39 33q-35 3-49-24q-13-26 7-65q25-70 3-163Z')
    + detail('M422 267q24 59 6 123m66-122q-2 81 24 134m-83 43q1-44 32-50q26 11 35 53m-102-3q8-31 31-33m93-5q17 12 19 33'),
    ['Right lower leg, near the ankle'], 'One broken lower leg bone gave this animal its name.'],
  koparion: ['d6-02', 'Koparion', 'A tiny tooth with bumps on two edges',
    tooth('Q302 411 355 352Q389 312 430 285',
      'Q602 216 624 212Q603 240 578 271',
      'Q484 417 509 459L501 487Q405 517 313 483Q326 465 310 459',
      '310 459',
      'l7 0 2-8 8 0 3-8 7 1 3-7 8 1 3-7 8 1 3-7 8 1 3-7 8 2 3-7 8 2 3-7 8 2 3-6 8 2 3-6 8 2 3-6 8 2 3-6 8 3 3-6 8 2',
      'l-12 2 4 11-15 2 4 12-16 2 5 13-17 2 5 13-18 2 5 14-18 2 6 14-18 2 6 14-17 2 6 13-16 2 6 13-17 2 6 13-16 2 7 12',
      'M341 449Q393 361 526 298M349 479Q414 493 479 470'),
    ['Small bumps on two edges'], 'This tooth was about 2 millimeters tall. It’s drawn much bigger.'],
  phaedrolosaurus: ['d6-02', 'Phaedrolosaurus', 'One thick tooth with a rough edge',
    tooth('Q344 378 378 323Q422 248 506 207Q551 185 593 185',
      'Q578 218 563 249',
      'Q475 421 502 481Q477 506 437 510Q381 520 344 487',
      '344 487', '',
      'l-6 1 1 6-7 2 1 6-7 2 1 6-7 2 1 6-7 2 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6-7 3 1 6',
      'M374 466Q418 438 443 380Q482 291 538 240M375 490Q423 509 477 488'),
    ['Thick tooth with a rough edge'], 'One tooth about 3 centimeters long was found.'],
  dornraptor: ['d6-02', 'Dornraptor', 'Two bones joined at the right knee',
    fossil('M328 224l27 8 24-6 25 15 25 3q13 42 52 67q25 17 22 42q-2 19-25 26q-24 4-45-16q-11 12-31 7q-37-12-49-53q-9-48-25-93Z')
    + fossil('M406 369q13 8 29-4q21 17 44 13l23-11q12 46 46 80q29 27 60 49l-11 22-27 1-14 16q-75-38-111-96q-13-23-27-31q-25-18-52-24q8-28 40-15Z', teal)
    + detail('M367 259q15 53 44 69m21-28q42 23 33 47')
    + path('M417 395q30-1 53 37q40 58 97 82', 'none', 'stroke="#368087" stroke-width="4"'),
    ['End of the thigh bone', 'Top of the shin bone'], 'These two bones fit together at the right knee.'],
  megapnosaurus: ['d6-03', 'Megapnosaurus', 'A slim hunter with four fingers',
    mega, ['Skull and four fingers', 'Leg and tail bones']],
  yaverlandia: ['d6-03', 'Yaverlandia', 'Two small bumps on the skull roof',
    fossil('M250 368l19-54 33-16q47-66 113-56q39 2 64 37q21-34 54-36q67-4 111 57l41 18 27 49-23 17 1 47-42 14-31 36-67 2-26 22-41-14-40 10-23-24-57 5-31-36-42-9 2-45Z')
    + detail('M291 347q70-49 142-29q25 8 44 28q39-43 96-28q48 8 86 36M317 400q68 24 105 58m120 7q59-49 122-45m-185-49q10 34-2 74')
    + [[349,340],[377,324],[406,346],[341,374],[391,371],[432,367],[412,405],[356,414],[459,427],
      [509,365],[549,338],[579,345],[614,363],[542,391],[572,397],[608,389],[632,404],[520,431],[558,437]]
      .map(([x,y],i) => oval(x,y,i%3+2,1.8,'#8a6442','stroke="none"')).join(''),
    ['Skull roof with two small bumps'], 'Two skull roof pieces were found. This shows one of them.'],
  shuangbaisaurus: ['d6-03', 'Shuangbaisaurus', 'Two partly preserved crests above the eyes',
    shuang, ['Skull and jaw pieces', 'Parts of two eye crests']],
  chienkosaurus: ['d6-03', 'Chienkosaurus', 'One dinosaur tooth',
    fossil('M365 500Q358 451 389 386Q438 287 575 216Q550 262 536 307Q516 362 500 426Q491 466 486 489Q427 521 365 500Z')
    + detail('M391 481Q412 387 496 297M386 499Q434 501 467 486'),
    ['One dinosaur tooth'], 'The other three teeth came from a crocodile relative.'],
  dandakosaurus: ['d6-03', 'Dandakosaurus', 'A notched piece of hip bone',
    fossil('M250 290Q285 234 359 229Q398 226 446 251Q485 285 517 327Q557 375 623 411L658 435L663 461L633 475L608 501Q544 478 478 431Q435 402 400 372Q377 348 348 369Q332 384 327 406L285 395L261 371L271 339L243 320Z')
    + detail('M273 290Q329 250 387 263Q450 283 493 338Q548 400 629 447M351 347q27-14 62 9q49 47 92 72m137 12-21 17 4 15'),
    ['Hip bone with a notch'], 'This piece cannot show how long the dinosaur was.'],
  embasaurus: ['d6-03', 'Embasaurus', 'Pieces of two backbone bones',
    fossil('M215 340Q224 310 256 302L274 302L289 316L311 312L325 322Q349 321 377 309L400 315L421 307L431 320L427 332L441 345L442 379Q443 416 417 435L385 426Q345 415 298 436L277 425Q245 444 226 411Q209 384 215 340Z')
    + detail('M252 305Q280 326 275 377Q273 413 254 426m-15-91q-15 29-6 58m61-17q52-18 107-8m-7-39q22 12 19 37')
    + fossil('M503 326Q515 285 556 278L575 276L586 290L610 286L628 304Q651 307 683 292L715 277L740 284L754 303L751 314L762 327Q768 346 765 367Q763 421 736 450L711 456Q660 430 606 458L576 474Q532 479 512 434Q491 390 503 326Z', teal)
    + path('M552 283Q583 309 577 364Q570 426 543 456m-23-117q-16 45 7 83m70-56q54-20 111-14m-6-44q28 20 21 57', 'none', 'stroke="#368087" stroke-width="4"'),
    ['Smaller backbone piece', 'Larger backbone piece'], 'Only these two pieces of backbone have been found.'],
};

async function render(playwrightDir, sheet) {
  const { chromium } = createRequire(join(resolve(playwrightDir), 'package.json'))('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const [id, [, name, , art, keys, caption]] of Object.entries(drawings)) {
      await page.setContent(`<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${card(name, art, keys, caption)}`);
      const overflow = await page.locator('text').evaluateAll(nodes => nodes.filter(node => {
        const { x, y, width, height } = node.getBBox();
        return x < 55 || x+width > (nodes.length === 4 && y > 589 && x < 490 ? 473 : 895) || y+height > 660;
      }).map(node => node.textContent));
      if (overflow.length) throw new Error(`Text exceeds its card area: ${id}: ${overflow.join('; ')}`);
      writeText(at('images', 'topics', `${id}-j.png`), await page.screenshot());
    }
    if (sheet) {
      await page.setViewportSize({ width: 1284, height: 978 });
      await page.setContent(`<style>body{margin:12px;background:white;display:grid;grid-template-columns:repeat(4, 306px);gap:12px}img{display:block;width:306px;height:auto}</style>` +
        Object.keys(drawings).map(id => `<img src="data:image/png;base64,${readFileSync(at('images', 'topics', `${id}-j.png`)).toString('base64')}">`).join(''));
      await page.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      writeFileSync(sheet, await page.screenshot());
    }
  } finally {
    await browser.close();
  }
}

function publish() {
  for (const suffix of new Set(Object.values(drawings).map(([batch]) => batch))) {
    const updates = Object.entries(drawings).filter(([, [batch]]) => batch === suffix).map(([id, [, name, title]]) => {
      const src = `images/topics/${id}-j.png`;
      readFileSync(at('images', 'topics', `${id}-j.png`));
      return [id, { src, title: `${name} — ${title}`, artist: 'Wonder Patch', license: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'Made for Wonder Patch', kind: 'drawing' }];
    });
    const file = at('pipeline', 'pictures', `dinosaurs-${suffix}.json`);
    const current = readJson(file);
    for (const [id, record] of updates) {
      if (!current?.[id]?.none && current?.[id]?.src !== record.src) throw new Error(`Unexpected picture record: ${id}`);
      current[id] = record;
    }
    writeJson(file, current);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [playwrightDir, sheet] = process.argv.slice(2);
  if (!playwrightDir) throw new Error('Usage: node scripts\\topic-art-j.mjs <Playwright package directory> [sheet PNG] | --publish');
  if (playwrightDir === '--publish') publish();
  else await render(playwrightDir, sheet);
}
