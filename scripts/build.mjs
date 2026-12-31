// Usage: node scripts\build.mjs [--offline] [--lead-only] [--approve <json file>] [--candidates <json file>] [--refresh-media] [--only <id,id>] [--content <dir>] [--out <dir>]
// Validates content\*.json, fetches freely licensed photos, videos and sounds, and writes
// <out>\data.js, <out>\images\ and <out>\media\. Manual choices live in <out>\scripts\media-overrides.json.
//   --offline        rebuild data.js from files already downloaded
//   --lead-only      only find the main photo of each animal
//   --approve        release exactly the extra photos and videos in this list, hold all others, then rebuild
//                    data.js without downloading. Entries need "id" and "file", as written by --candidates.
//   --candidates     write a list of all extra photos and videos that are on hold
// Extra photos and videos are always on hold until approved, because titles and descriptions do not
// always say that an animal is dead or hurt. Approvals are kept in <out>\scripts\media-approved.json.
// --hold is still accepted but no longer needed.
//   --refresh-media  search again, ignoring saved search results
//   --only           limit network work to these animals
// Work is done in passes: main photos, sounds and videos, with extra photos alongside. data.js is saved along the way.
// Content that is invalid is skipped with a warning, and the exit code is then 1.
// Search results are kept in <out>\scripts\.cache so a rejected file never needs another search.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKIPEDIA = 'https://en.wikipedia.org/w/api.php';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const WIKIDATA = 'https://www.wikidata.org/w/api.php';
const THUMB_WIDTH = 960;
const GALLERY_SIZE = 3;
const BATCH = 50;
const CHUNK = 16; // animals between saves
const CONCURRENCY = 2;
const MAX_ATTEMPTS = 6;
const MAX_BUSY = 5;
const MAX_WAIT_MS = 30 * 60_000;
const FILE_GAP_MS = { 'thumb.wikimedia.org': 1000, 'upload.wikimedia.org': 20_000 }; // faster downloads earn a ten-minute lockout
const MAX_PATIENCE_MS = 90 * 60_000;
const MAX_PHOTO = 8e6;
const MAX_VIDEO = 12e6;
const COMFORTABLE_VIDEO = 4e6;
const MAX_SOUND = 3e6;
const SITE_BUDGET = 600e6;
const SEARCH_VERSION = 3; // raise when the saved search data changes shape
const VIDEO_RULES = 2; // the same for videos only
const MEDIA_RULES = 1; // raise to choose media again with new rules

const GROUPS = ['fish', 'mammals', 'birds', 'reptiles', 'amphibians', 'bugs', 'sea-creatures', 'whales', 'sharks'];
const SECTIONS = ['body', 'habitat', 'food', 'life', 'fun'];
const DIETS = ['herbivore', 'carnivore', 'omnivore'];
const PLACES = [
  'North America', 'South America', 'Europe', 'Africa', 'Asia', 'Australia', 'Antarctica',
  'Arctic Ocean', 'Atlantic Ocean', 'Pacific Ocean', 'Indian Ocean', 'Southern Ocean',
];

const BAD_TITLE = /[|#<>[\]{}]/;
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// ---------- Content ----------

const lastGood = new Map();

// Returns the valid animals and a list of what was skipped.
function loadContent(dir) {
  const problems = [];
  const animals = [];
  const seen = new Map();
  let files = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.json')).sort();
  } catch (e) {
    problems.push(`Cannot read content folder ${dir}: ${e.message}`);
  }
  for (const file of files) {
    let data;
    try {
      data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8').replace(/^\uFEFF/, ''));
      if (!Array.isArray(data)) throw new Error('top level must be an array of animals');
      lastGood.set(file, data);
    } catch (e) {
      problems.push(`${file}: ${e.message}`);
      data = lastGood.get(file) ?? []; // probably being saved right now
    }
    data.forEach((animal, i) => {
      const label = `${file} [${i}${isText(animal?.id) ? ` ${animal.id}` : ''}]`;
      const errors = [];
      if (!isObject(animal)) errors.push('must be an object');
      else {
        validateAnimal(animal, (message) => errors.push(message));
        if (seen.has(animal.id)) errors.push(`duplicate id, already used in ${seen.get(animal.id)}`);
      }
      if (errors.length) problems.push(...errors.map((message) => `${label}: ${message}`));
      else {
        seen.set(animal.id, file);
        animals.push(animal);
      }
    });
  }
  return { animals, problems };
}

// Keys may match the start of a longer word, so "predator" is found in "predators".
function containsTerm(text, term) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(term.trim())}`, 'iu').test(text);
}

// Our own artwork, used when there is no suitable free picture, or always with "prefer": true.
const OWN_ART = /-(art|outline)\.(svg|png|jpg)$/;

function loadIllustrations(file) {
  const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) : {};
  return Object.fromEntries(Object.entries(data).filter(([id, i]) => {
    const errors = [];
    validateIllustration(i, (message) => errors.push(message));
    for (const message of errors) console.warn(`WARNING: illustrations.json ${id}: ${message}`);
    return !errors.length;
  }));
}

function validateIllustration(i, err) {
  if (!isObject(i)) return err('"illustration" must be an object');
  if (!/^images\/[a-z0-9-]+-art\.(png|svg|jpg)$/.test(i.src)) err('illustration "src" must look like images/<id>-art.png, .svg or .jpg');
  if (i.outline != null && !/^images\/[a-z0-9-]+-outline\.(png|svg|jpg)$/.test(i.outline)) err('illustration "outline" must look like images/<id>-outline.svg');
  if (!isText(i.artist) || !isText(i.license)) err('illustration needs "artist" and "license"');
  if (!Array.isArray(i.basedOn ?? []) || !(i.basedOn ?? []).every((b) => isObject(b) && isText(b.title) && isText(b.artist) && isText(b.license))) {
    err('illustration "basedOn" must list title, artist and license for each reference');
  }
}

function validateAnimal(a, err) {
  if (a.illustration != null) validateIllustration(a.illustration, err);
  for (const key of ['id', 'name', 'sub', 'emoji', 'wiki', 'size', 'sizeCompare']) {
    if (!isText(a[key])) err(`"${key}" must be nonempty text`);
  }
  if (isText(a.id) && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.id)) {
    err('"id" may only use lowercase letters, digits and single hyphens');
  }
  if (isText(a.wiki) && BAD_TITLE.test(a.wiki)) err(`"wiki" is not a valid article title: ${a.wiki}`);
  if (a.photo != null && (!isText(a.photo) || BAD_TITLE.test(a.photo))) {
    err('"photo" must be a Commons file name');
  }
  if (!GROUPS.includes(a.group)) err(`unknown group ${JSON.stringify(a.group)}`);
  if (!DIETS.includes(a.diet)) err(`unknown diet ${JSON.stringify(a.diet)}`);

  if (!Array.isArray(a.where) || !a.where.length) err('"where" must be a nonempty list');
  else for (const w of a.where) if (!PLACES.includes(w)) err(`unknown "where" value ${JSON.stringify(w)}`);

  const text = [];
  if (!isObject(a.sections)) err('"sections" is missing');
  else {
    for (const s of SECTIONS) {
      const list = a.sections[s];
      if (!Array.isArray(list) || !list.length || !list.every(isText)) {
        err(`section "${s}" must be a nonempty list of nonempty text`);
      } else text.push(...list);
    }
  }

  if (!isObject(a.words)) err('"words" must be an object');
  else {
    const joined = text.join('\n');
    for (const [term, meaning] of Object.entries(a.words)) {
      if (!isText(meaning)) err(`glossary word "${term}" needs a meaning`);
      if (!isText(term) || !containsTerm(joined, term)) err(`glossary word "${term}" is not in the section text`);
    }
  }

  if (!Array.isArray(a.quiz) || a.quiz.length !== 3) err('"quiz" must have exactly 3 items');
  if (Array.isArray(a.quiz)) {
    a.quiz.forEach((q, i) => {
      const n = `quiz ${i + 1}`;
      if (!isObject(q)) return err(`${n} must be an object`);
      if (!isText(q.q)) err(`${n} needs question text "q"`);
      if (!isText(q.why)) err(`${n} needs an explanation "why"`);
      if (!Array.isArray(q.choices) || q.choices.length !== 3 || !q.choices.every(isText)) {
        err(`${n} must have exactly 3 nonempty choices`);
      } else if (new Set(q.choices).size !== 3) err(`${n} has duplicate choices`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 2) {
        err(`${n} answer must be an index 0, 1 or 2 (got ${JSON.stringify(q.answer)})`);
      }
    });
  }
}

// ---------- Manual overrides ----------

const fileTitle = (name) => {
  const bare = name.trim().replace(/^(file|image):/i, '').replaceAll('_', ' ').trim();
  return `File:${bare.charAt(0).toUpperCase()}${bare.slice(1)}`;
};
const displayTitle = (file) => file.replace(/^File:/, '').replace(/\.\w{2,5}$/, '');

function loadOverrides(file, errors) {
  if (!fs.existsSync(file)) return {};
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    errors.push(`media-overrides.json: ${e.message}`);
    return {};
  }
  if (!isObject(data)) {
    errors.push('media-overrides.json: top level must be an object');
    return {};
  }
  const result = {};
  for (const [id, o] of Object.entries(data)) {
    const err = (message) => errors.push(`media-overrides.json ${id}: ${message}`);
    const isFile = (v) => isText(v) && !BAD_TITLE.test(v);
    if (!isObject(o)) {
      err('must be an object');
      continue;
    }
    for (const key of Object.keys(o)) {
      if (!['photo', 'gallery', 'video', 'sound', 'reject', 'kind', 'illustration', 'note'].includes(key)) err(`unknown field "${key}"`);
    }
    if (o.photo != null && !isFile(o.photo)) err('"photo" must be a Commons file name or null');
    if (o.kind !== undefined && !['photo', 'drawing'].includes(o.kind)) err('"kind" must be photo or drawing');
    if (o.illustration != null) validateIllustration(o.illustration, err);
    for (const key of ['video', 'sound']) {
      if (o[key] != null && !isFile(o[key])) err(`"${key}" must be a Commons file name or null`);
    }
    for (const key of ['gallery', 'reject']) {
      if (o[key] !== undefined && !(Array.isArray(o[key]) && o[key].every(isFile))) err(`"${key}" must be a list of Commons file names`);
    }
    if (o.gallery?.length > GALLERY_SIZE) err(`"gallery" can have at most ${GALLERY_SIZE} files`);
    if (errors.length) continue;
    result[id] = {
      photo: o.photo && fileTitle(o.photo),
      noPhoto: o.photo === null,
      kind: o.kind,
      illustration: o.illustration,
      gallery: o.gallery?.map(fileTitle),
      video: o.video && fileTitle(o.video),
      sound: o.sound && fileTitle(o.sound),
      reject: (o.reject ?? []).map(fileTitle).sort(),
    };
    if (o.video === null) result[id].video = null;
    if (o.sound === null) result[id].sound = null;
  }
  return result;
}

// ---------- Network ----------

// Wikimedia allows clients without contact details about 10 API requests a minute per IP address.
// Set WIKIMEDIA_CONTACT to a real email address or project URL to use the higher limit.
const CONTACT = process.env.WIKIMEDIA_CONTACT?.trim();
const USER_AGENT = `WonderPatchBuild/2.0 (${CONTACT ? `${CONTACT}; ` : ''}static kids' animal encyclopedia; media build script) Node.js`;
const API_PER_MINUTE = CONTACT ? 120 : 9;

// Shared by all workers, so one rate-limit response slows everybody down.
// The API counts as one place; image servers have separate limits.
const pauseUntil = { api: 0 };
const apiTimes = [];
let apiQueue = Promise.resolve();

function apiTurn() {
  const turn = apiQueue.then(async () => {
    for (;;) {
      const now = Date.now();
      while (apiTimes.length && now - apiTimes[0] > 60_500) apiTimes.shift();
      const wait = Math.max(pauseUntil.api - now, apiTimes.length >= API_PER_MINUTE ? apiTimes[0] + 60_501 - now : 0);
      if (wait <= 0) break;
      await sleep(wait);
    }
    apiTimes.push(Date.now());
  });
  apiQueue = turn;
  return turn;
}

function retryAfterMs(value) {
  if (!value) return 0;
  const ms = /^\d+$/.test(value.trim()) ? Number(value) * 1000 : Date.parse(value) - Date.now();
  return Number.isFinite(ms) ? Math.max(0, ms) : 0;
}

function fatal(message) {
  return Object.assign(new Error(message), { fatal: true });
}

async function request(url, read, lane = new URL(url).host) {
  const deadline = Date.now() + MAX_PATIENCE_MS;
  let failures = 0;
  let limited = 0;
  let busy = 0;
  for (;;) {
    if (lane === 'api') await apiTurn();
    else {
      while (pauseUntil[lane] > Date.now()) await sleep(pauseUntil[lane] - Date.now());
      pauseUntil[lane] = Date.now() + (FILE_GAP_MS[lane] ?? 4000);
    }

    let problem;
    let rateLimited = false;
    let wait = 1000 * 2 ** failures + Math.random() * 500;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(180_000),
      });
      if (res.ok) return await read(res);
      await res.body?.cancel();
      const message = `HTTP ${res.status} from ${new URL(url).host}`;
      if (res.status !== 429 && res.status < 500) throw fatal(message);
      rateLimited = res.status === 429;
      const asked = retryAfterMs(res.headers.get('retry-after'));
      wait = asked ? asked + 50 + Math.random() * 100 : Math.max(5000, wait);
      if (wait > MAX_WAIT_MS) {
        throw Object.assign(new Error(`${message} (server asked to wait ${Math.round(wait / 1000)}s; try again later)`), { giveUp: true });
      }
      pauseUntil[lane] = Math.max(pauseUntil[lane] ?? 0, Date.now() + wait);
      problem = new Error(message);
    } catch (e) {
      problem = e.cause?.message ? new Error(`${e.message}: ${e.cause.message}`) : e;
    }
    if (problem.busy) {
      rateLimited = ++busy < MAX_BUSY;
      wait = 10_000 + Math.random() * 20_000;
    }
    // Rate limiting is expected on a shared connection, so it only counts against the deadline.
    if (problem.fatal || problem.giveUp || Date.now() > deadline || (!rateLimited && (problem.busy || ++failures >= MAX_ATTEMPTS))) throw problem;
    if (!rateLimited || limited++ % 5 === 0) console.log(`  waiting ${(wait / 1000).toFixed(1)}s: ${problem.message}`);
    await sleep(wait);
  }
}

function api(endpoint, params) {
  const url = `${endpoint}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`;
  return request(url, async (res) => {
    const json = await res.json();
    if (json.error) {
      const message = `API error ${json.error.code}: ${json.error.info}`;
      if (/too-busy/.test(json.error.code)) throw Object.assign(new Error(message), { busy: true });
      throw /ratelimited|maxlag|readonly|internal_api_error/.test(json.error.code) ? new Error(message) : fatal(message);
    }
    return json;
  }, 'api');
}

// Returns a Map from each requested title to its page, following normalisation and redirects.
async function queryTitles(endpoint, titles, params) {
  const result = new Map();
  for (let i = 0; i < titles.length; i += BATCH) {
    const batch = titles.slice(i, i + BATCH);
    const renamed = new Map();
    const pages = new Map();
    let cont = {};
    do {
      const data = await api(endpoint, { action: 'query', titles: batch.join('|'), redirects: '1', ...params, ...cont });
      for (const r of [...(data.query?.normalized ?? []), ...(data.query?.redirects ?? [])]) {
        if (r.from !== r.to) renamed.set(r.from, r.to);
      }
      for (const page of data.query?.pages ?? []) pages.set(page.title, { ...pages.get(page.title), ...page });
      cont = data.continue;
    } while (cont);

    for (const title of batch) {
      let t = title;
      for (let hops = 0; renamed.has(t) && hops < 10; hops++) t = renamed.get(t);
      result.set(title, pages.get(t));
    }
  }
  return result;
}

// ---------- Commons metadata ----------

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', copy: '©' };

function stripHtml(html) {
  return String(html ?? '')
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<(\w+)[^>]*display:\s*none[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(br|\/p|\/div|\/li|\/tr)\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, code) => {
      if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? whole;
      const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function isFreeLicense(name) {
  return /^(public domain|pd\b|cc0\b|cc[ -]by([ -]sa)?([ -]\d|$))/i.test(name) && !/\b(nc|nd)\b/i.test(name);
}

// Flickr Commons institutions use "No restrictions" for works with no known copyright.
const INSTITUTION = /flickr'?s? '?the commons|internet archive|biodiversity heritage|librar(y|ies)|museum|archives?|noaa|national oceanic|university|institut|smithsonian|society/i;

function isFree(c) {
  return isFreeLicense(c.license)
    || (/^(no restrictions|no known copyright restrictions)$/i.test(c.license) && INSTITUTION.test([c.artist, ...c.categories].join('\n')));
}

function webUrl(value) {
  const url = String(value ?? '').trim().replace(/^\/\//, 'https://').replace(/^http:/i, 'https:');
  return /^https:\/\//i.test(url) ? url : null;
}

function licenseLink(name, url) {
  const known = webUrl(url);
  if (known) return known;
  const cc = /^cc[ -](by(?:[ -]sa)?)[ -](\d\.\d)/i.exec(name);
  if (cc) return `https://creativecommons.org/licenses/${cc[1].toLowerCase().replace(' ', '-')}/${cc[2]}`;
  return /^cc0/i.test(name) ? 'https://creativecommons.org/publicdomain/zero/1.0/' : null;
}

const FILE_INFO = {
  prop: 'videoinfo',
  viprop: 'extmetadata|url|mime|size|derivatives',
  viurlwidth: String(THUMB_WIDTH),
  viextmetadatalanguage: 'en',
  viextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Credit|Attribution|ImageDescription|Categories|Assessments|Restrictions',
};

function compactFile(page) {
  const v = page?.videoinfo?.[0];
  if (!v) return null;
  const meta = (key) => stripHtml(v.extmetadata?.[key]?.value);
  const license = meta('LicenseShortName');
  return {
    file: page.title,
    mime: v.mime,
    width: v.width,
    height: v.height,
    duration: v.duration ?? null,
    size: v.size,
    url: v.url,
    thumb: v.thumburl ?? null,
    source: webUrl(v.descriptionurl),
    license,
    licenseUrl: licenseLink(license, meta('LicenseUrl')),
    artist: meta('Artist') || meta('Credit') || 'Unknown',
    attribution: meta('Attribution') || null,
    description: meta('ImageDescription').slice(0, 1200),
    categories: meta('Categories').split('|').map((c) => c.trim()).filter(Boolean),
    assessments: meta('Assessments'),
    restrictions: meta('Restrictions'),
    versions: (v.derivatives ?? []).map((d) => ({
      url: d.src, type: d.type, key: d.transcodekey ?? '', height: d.height, bandwidth: d.bandwidth,
    })),
  };
}

const searchFiles = (search, maxPages) => listFiles({ generator: 'search', gsrnamespace: '6', gsrlimit: String(BATCH), gsrsearch: search }, maxPages);
const categoryFiles = (name, maxPages) => listFiles({ generator: 'categorymembers', gcmtitle: `Category:${name}`, gcmtype: 'file', gcmlimit: String(BATCH) }, maxPages);

async function listFiles(source, maxPages = 1) {
  const pages = new Map();
  let cont = {};
  let data;
  do {
    data = await api(COMMONS, {
      action: 'query', ...source, ...FILE_INFO, ...cont,
    });
    for (const p of data.query?.pages ?? []) pages.set(p.title, { ...pages.get(p.title), ...p });
    cont = data.continue;
    if (data.batchcomplete) maxPages--;
  } while (cont && maxPages > 0);
  return [...pages.values()].sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).map(compactFile).filter(Boolean);
}

// ---------- Choosing media ----------

const anyWord = (words) => new RegExp(`(?<![\\p{L}\\p{N}])(${words.replace(/\s+/g, '')})(?![\\p{L}\\p{N}])`.replaceAll('_', '[ _-]?'), 'iu');

// Checked against the title, description and categories.
const DENY_ANYWHERE = anyWord(`
  maps?|distribution|(sub)?populations?|insektenkasten|aangespoelde?|varad[oa]s?|encalhad[oa]s?|échouée?s?|muert[oa]s?|mort[oea]s?|gestrandete?r?|beifang|
  skulls?|skelet\\w*|bones?|fossils?|stamps?|coins?|banknotes?|museums?|museo|specimens?|taxiderm\\w*|
  stuffed|preserved|pinned|diagrams?|cartoons?|logos?|coat_of_arms|heraldry|statues?|sculptures?|figurines?|toys?|plush|costumes?|
  in_art|mosaics?|graffiti|murals?|dead|carcass\\w*|corpses?|cadavers?|stranded|strandings?|beached|washed_(up|ashore)|
  road_?kill\\w*|hunt(ed|ers?|ing)|troph(y|ies)|whaling|whalers?|harpoon\\w*|fishing|fisherm[ae]n|fishery|fisheries|anglers?|
  angling|caught|bycatch|markets?|fishmonger\\w*|seafood|cuisine|cooked|cooking|dish(es)?|recipes?|sushi|sashimi|fillets?|
  meat|restaurants?|slaughter\\w*|butcher(ed|ing|y)|dissect\\w*|anatom\\w*|necropsy|autopsy|surg(ery|ical)|veterinar\\w*|
  mating|copulat\\w*|sexual_(behaviou?r|activity)|penis|genital\\w*|intercourse|predation|preying|kill(s|ed|ing)?|carrion|devour\\w*|
  blood|bloody|wound\\w*|injur\\w*|parasit\\w*|diseased?|tumou?rs?|dying|death|x_?rays?|radiograph\\w*|ct_scan|
  microscop\\w*|histolog\\w*|karyotype|fa?eces|droppings|dung|scat|foot_?prints?|paw_?prints?|cages?|circus|chained|
  hooked|trapped|baits?|selfies?|ai_generated|photomontages?|collages?|extinct|euthan\\w*|amputat\\w*|cannibal\\w*`);

const DENY_ART = anyWord(`
  drawings?|illustrations?|illustrated|paintings?|engravings?|lithograph\\w*|woodcuts?|sketch\\w*|watercolou?rs?|
  svg|artists?_impressions?|life_restorations?|reconstructions?|digital_art|line_art|plates?`);

// Descriptions mention these harmlessly, so only the title and categories count.
const DENY_LABEL = anyWord(`
  people|persons?|m[ae]n|wom[ae]n|girls?|boys?|child|children|tourists?|scuba_divers?|divers?|handlers?|keepers?|trainers?|
  hands?|holding|food|jaws?|teeth|tooth|dentition|denticles?|eggs?|signs?|monuments?|buildings?|ships?|boats?|aircraft|submarines?|vehicles?|cars?|
  bottles?|books?|posters?|flags?|shirts?|fashion|furs?|leather|ivory|empty_shells?|shells_of|prey|carcase|eaten|exoskeletons?|
  size_comparisons?|sea_?world\\w*|marineland\\w*|dolphin_shows?|shows?|performances?|sizes?|comparisons?|range|exuviae?|moulted|molted|embryos?|aberrations?|deform\\w*`);

const DENY_EATING = anyWord('eating|feeding|feeds|hunts?|catch(es|ing)?|attack(s|ed|ing)?|fight(s|ing)?');
const DENY_TALK = anyWord(`
  lectures?|interviews?|speech|speeches|talks?|talking|presentations?|webinars?|news|podcasts?|documentar(y|ies)|narrat\\w*|
  explain(s|ed|ing)?|conference|symposium|trailers?|songs?|music|musical|anthem|remix|animations?|animated|simulation`);
const DENY_SPOKEN = anyWord(`
  pronunciations?|pronounc\\w*|spoken|lingua_libre|ll_q\\d+|audiobook|wikipedia_articles?|dictionary|wiktionary|phrases?|
  words?|vocabulary|phonetic\\w*|ipa|language_\\w+|speakers?`);
const LANGUAGE_CODE = /^File:([a-z]{2,3}|[A-Z][a-z]{1,2})(-[a-z]{2,3})?-/;

const HOUSEKEEPING = /^(pages (with|using)|files? |media (with|from|needing|contributed|supported)|images (from|with|by)|flickr|cc[- ]|gfdl|license|self-published|uploaded|photographs (taken|by)|photos? (by|from)|taken with|quality images? (by|missing)|featured pictures? (by|supported)|valued images? (by|sorted|supported)|pictures of the day|commons |inaturalist|xeno-canto|artworks|works |creator|videos? (from|by|uploaded)|public domain|pd[- ]|items with|structured data|rated |extracted)/i;

const labelText = (c) => [displayTitle(c.file).replaceAll(/[_-]/g, ' '), ...c.categories.filter((k) => !HOUSEKEEPING.test(k))].join('\n');
const hasName = (text, name) => new RegExp(`(?<![\\p{L}])${escapeRegExp(name)}(?![\\p{L}])`, 'iu').test(text);

// "art" allows drawings, for animals that nobody has photographed.
function denyReason(c, { kind = 'photo', diet, art = false } = {}) {
  const label = labelText(c);
  const found = DENY_ANYWHERE.exec(`${label}\n${c.description}`) ?? DENY_LABEL.exec(label)
    ?? (art ? null : DENY_ART.exec(`${label}\n${c.description}`) ?? (c.mime === 'image/svg+xml' ? ['svg', 'drawing'] : null))
    ?? (diet !== 'herbivore' ? DENY_EATING.exec(label) : null)
    ?? (kind !== 'photo' ? DENY_TALK.exec(`${label}\n${c.description}`) : null)
    ?? (kind === 'sound' ? DENY_SPOKEN.exec(`${label}\n${c.description}`) : null);
  if (found) return `mentions "${found[1]}"`;
  if (kind === 'sound' && LANGUAGE_CODE.test(c.file)) return 'looks like a spoken word';
  return null;
}

const DRAWN_BY = /\bby (muller|müller) and henle\b|FMIB|artworks|\bplate \d/i;

function pictureKind(c) {
  const text = `${displayTitle(c.file)}\n${c.categories.join('\n')}\n${c.description ?? ''}`;
  return c.mime === 'image/svg+xml' || DENY_ART.test(text) || DRAWN_BY.test(text) ? 'drawing' : 'photo';
}

// A file counts as this species only if its categories or title name it.
function speciesEvidence(c, taxon) {
  const title = displayTitle(c.file).replaceAll(/[_-]/g, ' ');
  const inCategory = taxon.scientific.some((s) => c.categories.some((k) => hasName(k, s) && !k.includes('(')));
  const inTitle = taxon.scientific.some((s) => s.includes(' ') && hasName(title, s));
  const common = taxon.common.some((n) => n.includes(' ') && hasName(title, n));
  if (c.wikidata) return 30;
  if (inCategory) return 10 + (inTitle || common ? 6 : 0);
  if (inTitle) return 8;
  if (common) return taxon.scientific.some((s) => hasName(c.description, s)) ? 6 : 4;
  // "Sounds of lions" is how Commons files clips of animals with one-word names.
  return taxon.common.some((n) => c.categories.some((k) => new RegExp(`^(sounds?|audio files|videos?) of ${escapeRegExp(n)}s?$`, 'i').test(k))) ? 5 : 0;
}

const isAllowed = (c, reject) => !reject.includes(c.file) && isFree(c);

function usable(c, animal, taxon, reject, kind) {
  return isAllowed(c, reject) && !c.restrictions
    && speciesEvidence(c, taxon) > 0 && !denyReason(c, { kind, diet: animal.diet });
}

function qualityScore(c, taxon, rank) {
  const a = c.assessments.toLowerCase();
  return speciesEvidence(c, taxon) - rank * 0.25
    + (/featured|potd/.test(a) ? 22 : 0) + (/quality/.test(a) ? 16 : 0) + (/valued/.test(a) ? 8 : 0);
}

const VIEWS = [
  /\b(head|face|portrait|close ?up|eyes?|macro)\b/i,
  /\b(cubs?|calf|calves|pups?|chicks?|juveniles?|joey|baby|babies|young|kits?|foal|hatchling|tadpoles?|caterpillars?|larvae?)\b/i,
  /\b(fly|flying|flight|jump\w*|breach\w*|running|swim\w*|walking|climb\w*)\b/i,
  /\b(herd|pair|group|school|flock|colony|pride|family|swarm)\b/i,
];
const viewOf = (c) => VIEWS.findIndex((v) => v.test(labelText(c)));
const titleTokens = (c) => new Set(displayTitle(c.file).toLowerCase().match(/\p{L}{3,}/gu) ?? []);

function similarity(a, b) {
  const x = titleTokens(a);
  const y = titleTokens(b);
  const shared = [...x].filter((t) => y.has(t)).length;
  return shared / Math.max(1, x.size + y.size - shared);
}

function photoScore(c, taxon, rank, chosen) {
  const ratio = c.width / c.height;
  let score = qualityScore(c, taxon, rank) + (c.width >= 1600 ? 3 : 0) + (ratio >= 1.15 && ratio <= 1.85 ? 4 : 0);
  for (const other of chosen) {
    if (other.artist === c.artist) score -= similarity(other, c) > 0.6 ? 25 : 10;
    if (viewOf(other) === viewOf(c)) score -= 5;
  }
  return score;
}

const isPhotoFile = (c, minWidth = 800) => /^image\/(jpeg|png|webp)$/.test(c.mime) && c.width >= minWidth && c.height >= minWidth * 0.6
  && c.width / c.height > 0.55 && c.width / c.height < 2.4;

function* photoPicks(cands, chosen, taxon) {
  const pool = cands.map((c, rank) => ({ c, rank })).filter(({ c }) => !chosen.some((o) => o.file === c.file));
  while (pool.length) {
    let best = 0;
    let bestScore = -Infinity;
    pool.forEach(({ c, rank }, i) => {
      const score = photoScore(c, taxon, rank, chosen);
      if (score > bestScore) [best, bestScore] = [i, score];
    });
    yield pool.splice(best, 1)[0].c;
  }
}

const bytesOf = (bandwidth, duration) => (bandwidth && duration ? (bandwidth * duration) / 8 : null);

// Smallest sensible Wikimedia versions first choice; big 480p files fall back to 360p.
function videoVersions(c) {
  const at = (key) => c.versions.find((v) => v.key.startsWith(key) && /webm/.test(v.type));
  const list = [];
  const p480 = at('480p');
  const p360 = at('360p');
  const size480 = p480 && bytesOf(p480.bandwidth, c.duration);
  if (p480 && size480 && size480 <= COMFORTABLE_VIDEO) list.push([p480, '480p']);
  if (p360) list.push([p360, '360p']);
  const result = list.map(([v, name]) => ({
    url: v.url, estimate: bytesOf(v.bandwidth, c.duration), changes: `Transcoded to ${name} WebM by Wikimedia Commons`,
  }));
  if (c.mime === 'video/webm' && Math.min(c.width, c.height) <= 480) result.push({ url: c.url, estimate: c.size, changes: 'Unchanged' });
  return result.filter((v) => !v.estimate || v.estimate <= MAX_VIDEO * 1.3);
}

function soundVersions(c) {
  const result = [];
  if (c.mime === 'audio/mpeg') result.push({ url: c.url, estimate: c.size, changes: 'Unchanged' });
  const mp3 = c.versions.find((v) => /mpeg|mp3/.test(`${v.type} ${v.key}`));
  if (mp3) result.push({ url: mp3.url, estimate: bytesOf(mp3.bandwidth, c.duration), changes: 'Transcoded to MP3 by Wikimedia Commons' });
  if (/ogg/.test(c.mime)) result.push({ url: c.url, estimate: c.size, changes: 'Unchanged' });
  return result.filter((v) => !v.estimate || v.estimate <= MAX_SOUND * 1.3);
}

function rankClips(cands, taxon, kind) {
  const [low, high] = kind === 'video' ? [5, 90] : [2, 60];
  const versions = kind === 'video' ? videoVersions : soundVersions;
  return cands
    .filter((c) => (kind === 'video' ? c.duration >= low && c.duration <= high && speciesEvidence(c, taxon) > 4 : c.duration >= 1 && c.duration <= 180) && versions(c).length)
    .map((c, rank) => {
      const outside = c.duration < low ? (low - c.duration) * 4 : Math.max(0, c.duration - high) / 6;
      const weight = (versions(c)[0].estimate ?? 0) / 1e6;
      return { c, score: qualityScore(c, taxon, rank) - outside - weight * 1.5 };
    })
    .sort((a, b) => b.score - a.score)
    .map(({ c }) => c);
}

// ---------- Downloads ----------

function sniff(buf) {
  const ascii = buf.toString('latin1', 0, 12);
  if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return ['image', 'jpg', 'image/jpeg'];
  if (buf.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return ['image', 'png', 'image/png'];
  if (/^GIF8[79]a/.test(ascii)) return ['image', 'gif', 'image/gif'];
  if (ascii.startsWith('RIFF') && ascii.endsWith('WEBP')) return ['image', 'webp', 'image/webp'];
  if (buf.subarray(0, 4).equals(Buffer.from('1a45dfa3', 'hex'))) return ['video', 'webm', 'video/webm'];
  if (ascii.startsWith('OggS')) return ['sound', 'ogg', 'audio/ogg'];
  if (ascii.startsWith('ID3') || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return ['sound', 'mp3', 'audio/mpeg'];
  return [null];
}

function download(url, kind, limit) {
  return request(url, async (res) => {
    const tooBig = (n) => fatal(`file is ${(n / 1e6).toFixed(1)} MB, over the ${limit / 1e6} MB limit`);
    const declared = Number(res.headers.get('content-length'));
    if (declared > limit) {
      await res.body?.cancel();
      throw tooBig(declared);
    }
    const type = res.headers.get('content-type') ?? '';
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length) throw new Error('empty download');
    if (buf.length > limit) throw tooBig(buf.length);
    const [found, ext, mime] = sniff(buf);
    if (found !== kind || !/^(image|video|audio|application\/ogg)/.test(type)) {
      throw fatal(`download is not a usable ${kind} (${type || 'no type'})`);
    }
    return { buf, ext, mime };
  });
}

function writeAtomic(file, data) {
  const partial = `${file}.partial`;
  fs.writeFileSync(partial, data);
  // Windows refuses to replace a file while another program is reading it.
  for (let tries = 1; ; tries++) {
    try {
      return fs.renameSync(partial, file);
    } catch (e) {
      if (tries === 20 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    }
  }
}

function readJson(file, what) {
  if (!fs.existsSync(file)) return {};
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (isObject(data)) return data;
  } catch { /* reported below */ }
  console.warn(`WARNING: ${file} is not readable; fetching ${what} again`);
  return {};
}

const own = (object, key) => (Object.hasOwn(object, key) ? object[key] : undefined);

function fileSize(out, src) {
  const stat = src && fs.statSync(path.join(out, src), { throwIfNoEntry: false });
  return stat?.isFile() ? stat.size : 0;
}

// Attribution wording required by the author replaces the plain name, which is kept as "creator".
function credit(c, changes) {
  const custom = c.attribution && c.attribution !== c.artist;
  return {
    artist: c.attribution || c.artist,
    ...(custom && { creator: c.artist }),
    license: c.license,
    licenseUrl: c.licenseUrl,
    source: c.source,
    title: displayTitle(c.file),
    changes,
  };
}

const photoChanges = (c) => (c.width > THUMB_WIDTH ? `Resized to ${THUMB_WIDTH} pixels wide` : 'Unchanged');

// ---------- Media pipeline ----------

const isAudio = (c) => /^audio\/|ogg/.test(c.mime) && !c.width && !/\.og[vm]$/i.test(c.file);

class Media {
  constructor({ out, overrides, warn }) {
    Object.assign(this, { out, overrides, warn, illustrations: {}, searching: new Map() });
    this.photoFile = path.join(out, 'images', 'credits.json');
    this.mediaFile = path.join(out, 'media', 'credits.json');
    this.photos = readJson(this.photoFile, 'photos');
    this.media = readJson(this.mediaFile, 'media');
    this.cacheDir = path.join(out, 'scripts', '.cache');
    this.fileStore = path.join(this.cacheDir, '_files.json');
    this.info = readJson(this.fileStore, 'file details');
  }

  prepare() {
    fs.mkdirSync(this.cacheDir, { recursive: true });
    fs.writeFileSync(path.join(this.cacheDir, '.gitignore'), '*\n');
    fs.mkdirSync(path.join(this.out, 'media'), { recursive: true });
  }

  // Two builds at once would overwrite each other's credits and share one download allowance.
  lock() {
    const file = path.join(this.cacheDir, 'build.lock');
    const other = Number(fs.existsSync(file) && fs.readFileSync(file, 'utf8'));
    if (other) {
      let running = true;
      try {
        process.kill(other, 0);
      } catch (e) {
        running = e.code === 'EPERM';
      }
      if (running) throw new Error(`another build is running (process ${other}); if not, delete ${file}`);
    }
    fs.writeFileSync(file, String(process.pid));
    process.on('exit', () => fs.rmSync(file, { force: true }));
  }

  forget(animals) {
    this.info = {};
    fs.rmSync(this.fileStore, { force: true });
    for (const a of animals) {
      fs.rmSync(this.cachePath(a), { force: true });
      if (this.media[a.id]) for (const part of Object.values(this.media[a.id])) part.key = null;
      if (this.photos[a.id]) delete this.photos[a.id].flags;
    }
  }

  savePhotos() {
    writeAtomic(this.photoFile, `${JSON.stringify(this.photos, null, 2)}\n`);
  }

  saveMedia() {
    writeAtomic(this.mediaFile, `${JSON.stringify(this.media, null, 1)}\n`);
  }

  override(a) {
    return own(this.overrides, a.id) ?? { reject: [] };
  }

  wantedPhoto(a) {
    return this.override(a).photo ?? a.photo ?? null;
  }

  illustration(a) {
    const i = this.override(a).illustration ?? a.illustration ?? own(this.illustrations, a.id);
    return i && fileSize(this.out, i.src) ? i : null;
  }

  preferred(a) {
    return this.illustration(a)?.prefer === true;
  }

  // What the site shows as the main picture.
  lead(a) {
    const c = this.preferred(a) ? null : this.photo(a) ?? this.earlierPhoto(a);
    if (c) return { ...published(c), ...((this.override(a).kind ?? c.kind) === 'drawing' && { kind: 'drawing' }) };
    const i = this.illustration(a);
    if (!i) return null;
    const { src, outline, artist, license, licenseUrl = null, source = null, title, basedOn = [] } = i;
    return { src, ...(outline && fileSize(this.out, outline) && { outline }), artist, license, licenseUrl, source, title, kind: 'illustration', basedOn };
  }

  // Our own artwork is listed in the credits beside the photos.
  creditIllustrations(animals) {
    let changed = false;
    for (const a of animals) {
      const picture = this.lead(a);
      const old = own(this.photos, a.id);
      if (picture?.kind === 'illustration' && JSON.stringify(old) !== JSON.stringify(picture)) {
        if (old?.src && !OWN_ART.test(old.src)) fs.rmSync(path.join(this.out, old.src), { force: true });
        this.photos[a.id] = picture;
        changed = true;
      } else if (!picture && old?.kind === 'illustration') {
        delete this.photos[a.id];
        changed = true;
      }
    }
    if (changed) this.savePhotos();
  }

  // Keeps the old picture on the site until its replacement has been downloaded.
  earlierPhoto(a) {
    const o = this.override(a);
    const c = own(this.photos, a.id);
    const usableNow = c?.src && c.kind !== 'illustration' && c.wiki === a.wiki && !o.noPhoto && !o.reject.includes(c.file) && !this.isDone(a, 'lead');
    return usableNow && fileSize(this.out, c.src) ? c : null;
  }

  photo(a) {
    if (this.override(a).noPhoto) return null;
    const c = own(this.photos, a.id);
    if (!c?.src || c.kind === 'illustration' || c.wiki !== a.wiki || (c.photo ?? null) !== this.wantedPhoto(a)) return null;
    if (this.override(a).reject.includes(c.file)) return null;
    return fileSize(this.out, c.src) ? c : null;
  }

  item(a, kind) {
    const usableItem = (i) => i && !this.override(a).reject.includes(i.file) && fileSize(this.out, i.src) > 0;
    const part = own(this.media, a.id)?.[kind];
    if (kind === 'gallery') return (part?.items ?? []).filter(usableItem);
    return usableItem(part?.item) ? part.item : null;
  }

  // Deletes files and credits of animals that are no longer in the content.
  prune(animals) {
    const ids = new Set(animals.map((a) => a.id));
    const gone = [...new Set([...Object.keys(this.photos), ...Object.keys(this.media)])].filter((id) => !ids.has(id));
    for (const id of gone) {
      const m = this.media[id] ?? {};
      const items = [this.photos[id], ...(m.gallery?.items ?? []), m.video?.item, m.sound?.item].filter(Boolean);
      delete this.photos[id];
      delete this.media[id];
      this.savePhotos();
      this.saveMedia();
      for (const src of items.flatMap((i) => [i.src, i.poster])) if (src && !OWN_ART.test(src)) fs.rmSync(path.join(this.out, src), { force: true });
      fs.rmSync(path.join(this.cacheDir, `${id}.json`), { force: true });
      console.log(`Removed media of "${id}", which is no longer in the content`);
    }
  }

  // The deploy workflow copies whole folders, so files on hold must stay out of the repository too.
  ignoreHeld(visible) {
    const held = { images: [], media: [] };
    for (const [id, m] of Object.entries(this.media)) {
      for (const i of [...(m.gallery?.items ?? []), m.video?.item].filter(Boolean)) {
        if (visible({ id })(i)) continue;
        for (const src of [i.src, i.poster]) if (src) held[src.split('/')[0]].push(src.split('/')[1]);
      }
    }
    for (const [dir, names] of Object.entries(held)) {
      if (!fs.existsSync(path.join(this.out, dir))) continue;
      const lines = ['# Written by scripts/build.mjs: extra photos and videos that nobody has approved yet', ...names.sort().map((n) => `/${n}`)];
      const file = path.join(this.out, dir, '.gitignore');
      const text = `${lines.join('\n')}\n`;
      if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) writeAtomic(file, text);
    }
  }

  // Everything that affects a choice, so a change triggers a new one.
  key(a, kind) {
    const o = this.override(a);
    const wanted = kind === 'lead' || kind === 'gallery' ? this.wantedPhoto(a) : null;
    const manual = o[kind] === undefined ? 'auto' : o[kind];
    return createHash('sha256').update(JSON.stringify([kind === 'video' ? VIDEO_RULES : MEDIA_RULES, a.wiki, wanted, manual, o.reject, ...(o.noPhoto ? ['none'] : [])])).digest('hex').slice(0, 16);
  }

  isDone(a, kind) {
    if (kind === 'lead' && this.preferred(a)) return true;
    const part = own(this.media, a.id)?.[kind];
    const settled = part?.key === this.key(a, kind) && !part.retry;
    if (kind === 'lead') return this.photo(a) ? Boolean(this.photo(a).flags && this.photo(a).kind) : settled;
    if (!settled) return false;
    return (kind === 'gallery' ? part.items : [part.item]).every((i) => !i || fileSize(this.out, i.src));
  }

  setPart(a, kind, value) {
    this.media[a.id] = { ...own(this.media, a.id), [kind]: value };
    this.saveMedia();
  }

  cachePath(a) {
    return path.join(this.cacheDir, `${a.id}.json`);
  }

  cached(a) {
    const c = readJson(this.cachePath(a), 'search results');
    return c.wiki === a.wiki && c.version === SEARCH_VERSION ? c : null;
  }

  saveCache(a, taxon) {
    writeAtomic(this.cachePath(a), JSON.stringify(taxon));
  }

  // Does one kind of work for a small group of animals, sharing API requests between them.
  async update(animals, kind) {
    if (!animals.length) return;
    await this.findTaxa(animals.filter((a) => !this.cached(a)));
    await this.findNamedFiles(animals);
    if (kind === 'sound' || kind === 'video') await this.findClips(animals, kind);

    const step = { lead: 'updateLead', gallery: 'updateGallery', video: 'updateClip', sound: 'updateClip' }[kind];
    const queue = [...animals];
    const worker = async () => {
      for (let a; (a = queue.shift()); ) {
        try {
          console.log(`  ${kind} ${a.id}: ${await this[step](a, kind)}`);
        } catch (e) {
          this.warn(a, `${kind} not updated: ${e.message}`);
        }
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  }

  // Shares lookups between all waiting animals and puts files from the busiest server last.
  async planLeads(animals) {
    await this.findTaxa(animals.filter((a) => !this.cached(a)));
    await this.findNamedFiles(animals);
    const rank = (a) => {
      const c = this.info[this.wantedPhoto(a) ? fileTitle(this.wantedPhoto(a)) : this.cached(a)?.lead];
      return (this.wantedPhoto(a) ? 0 : 2) + (c?.thumb && new URL(c.thumb).host.startsWith('upload') ? 3 : 0) + (c ? 0 : 4);
    };
    return [...animals].sort((x, y) => rank(x) - rank(y));
  }

  async findTaxa(animals) {
    for (let start = 0; start < animals.length; start += BATCH) {
      const group = animals.slice(start, start + BATCH);
      try {
        await this.findTaxaBatch(group);
      } catch (e) {
        for (const a of group) this.warn(a, `species lookup failed: ${e.message}`);
      }
    }
  }

  async findTaxaBatch(animals) {
    console.log(`Looking up ${animals.length} species...`);
    const pages = await queryTitles(WIKIPEDIA, [...new Set(animals.map((a) => a.wiki))], {
      prop: 'pageimages|pageprops', piprop: 'name|thumbnail', pithumbsize: String(THUMB_WIDTH), pilimit: String(BATCH), ppprop: 'wikibase_item',
    });
    const ids = [...new Set([...pages.values()].map((p) => p?.pageprops?.wikibase_item).filter(Boolean))];
    const entities = ids.length ? (await api(WIKIDATA, { action: 'wbgetentities', props: 'claims', ids: ids.join('|') })).entities ?? {} : {};

    for (const a of animals) {
      const page = pages.get(a.wiki);
      if (!page || page.missing || page.invalid) this.warn(a, `Wikipedia article "${a.wiki}" not found`);
      const claims = entities[page?.pageprops?.wikibase_item]?.claims ?? {};
      const values = (p) => (claims[p] ?? [])
        .filter((c) => c.rank !== 'deprecated')
        .sort((x, y) => (y.rank === 'preferred') - (x.rank === 'preferred'))
        .map((c) => c.mainsnak.datavalue?.value)
        .filter(isText);
      const scientific = [...new Set([...values('P225'), ...values('P373'), ...values('P935')])].filter((s) => !BAD_TITLE.test(s));
      this.saveCache(a, {
        version: SEARCH_VERSION,
        wiki: a.wiki,
        category: values('P373')[0] ?? null,
        lead: page?.pageimage ? fileTitle(page.pageimage) : null,
        scientific: scientific.length ? scientific : [a.wiki],
        common: [...new Set([a.name, page?.title ?? a.wiki])],
        named: [...values('P18').slice(0, 2), ...values('P10').slice(0, 2), ...values('P51').slice(0, 3)].map(fileTitle),
      });
    }
  }

  // Looks up the exact files named by Wikipedia, Wikidata, the content and the overrides.
  async findNamedFiles(animals) {
    const wanted = new Set();
    for (const a of animals) {
      const o = this.override(a);
      const taxon = this.cached(a);
      for (const name of [this.wantedPhoto(a), own(this.photos, a.id)?.file, ...(o.gallery ?? []), o.video, o.sound, taxon?.lead, ...(taxon?.named ?? [])]) {
        if (name) wanted.add(fileTitle(name));
      }
    }
    const unknown = [...wanted].filter((t) => !Object.hasOwn(this.info, t));
    for (let i = 0; i < unknown.length; i += BATCH) {
      const batch = unknown.slice(i, i + BATCH);
      try {
        const pages = await queryTitles(COMMONS, batch, FILE_INFO);
        for (const t of batch) this.info[t] = compactFile(pages.get(t));
        writeAtomic(this.fileStore, JSON.stringify(this.info));
      } catch (e) {
        console.warn(`WARNING: file lookup failed: ${e.message}`);
      }
    }
  }

  // Commons keeps clips in the species category or in ones like "Audio files of Panthera leo" and
  // "Sounds of lions". Asking for those by name avoids the search service, which is often overloaded.
  async findClips(animals, kind) {
    const waiting = animals.filter((a) => this.cached(a) && !this.cached(a)[kind]);
    if (!waiting.length) return;
    const heads = kind === 'sound' ? ['Audio files of', 'Sounds of'] : ['Videos of'];
    const wanted = new Map(waiting.map((a) => {
      const { scientific, common } = this.cached(a);
      const names = [scientific[0], ...common.map((n) => (n === n.toUpperCase() ? n : `${n.charAt(0).toLowerCase()}${n.slice(1)}s`))];
      return [a, [...new Set(heads.flatMap((h) => names.map((n) => `Category:${h} ${n}`)))]];
    }));
    let pages;
    try {
      pages = await queryTitles(COMMONS, [...new Set([...wanted.values()].flat())], { prop: 'categoryinfo' });
    } catch (e) {
      for (const a of waiting) this.warn(a, `${kind} lookup failed: ${e.message}`);
      return;
    }
    for (const a of waiting) {
      try {
        await this.imageSearch(a);
        const found = new Map((this.cached(a).clips ?? []).map((c) => [c.file, c]));
        for (const title of wanted.get(a)) {
          if (!pages.get(title)?.categoryinfo?.files) continue;
          for (const c of await categoryFiles(title.replace('Category:', ''), 2)) found.set(c.file, c);
        }
        const taxon = this.cached(a);
        taxon[kind] = [...found.values()].filter((c) => speciesEvidence(c, taxon) > 0);
        this.saveCache(a, taxon);
      } catch (e) {
        this.warn(a, `${kind} lookup failed: ${e.message}`);
      }
    }
  }

  taxon(a) {
    const taxon = this.cached(a);
    if (!taxon) throw new Error('no species details yet');
    return taxon;
  }

  named(taxon) {
    return taxon.named.map((t) => this.info[t]).filter(Boolean).map((c) => ({ ...c, wikidata: true }));
  }

  // The species' own category is the best evidence; search only fills in when it holds too little.
  imageSearch(a) {
    if (!this.searching.has(a.id)) {
      this.searching.set(a.id, this.findImages(a).finally(() => this.searching.delete(a.id)));
    }
    return this.searching.get(a.id);
  }

  async findImages(a) {
    const taxon = this.taxon(a);
    const extra = this.named(taxon).filter((c) => /^image\//.test(c.mime));
    const merge = (...lists) => [...new Map(lists.flat().reverse().map((c) => [c.file, c])).values()].reverse();
    if (!taxon.images) {
      const names = [...new Set(taxon.scientific.slice(0, 2))];
      const members = taxon.category ? await categoryFiles(taxon.category, 2) : [];
      const inCategory = members.filter((c) => /^image\//.test(c.mime));
      taxon.clips = members.filter((c) => !/^image\//.test(c.mime));
      const { reject } = this.override(a);
      const good = inCategory.filter((c) => isPhotoFile(c) && usable(c, a, taxon, reject, 'photo')).length;
      let found = [];
      if (good < 8) {
        try {
          found = await searchFiles(`${names.map((s) => `"${s}"`).join(' OR ')} filetype:bitmap`);
        } catch (e) {
          if (!good) throw e;
        }
      }
      taxon.images = merge(found, inCategory);
      this.saveCache(a, { ...this.cached(a), images: taxon.images, clips: taxon.clips });
    }
    return merge(extra, taxon.images);
  }

  async attempt(a, c, state, work) {
    try {
      return await work();
    } catch (e) {
      if (!e.fatal) state.retry = true;
      console.log(`  ${a.id}: skipped "${c.file}": ${e.message}`);
      return null;
    }
  }

  // Manual choices are trusted for subject, but never for licence.
  manual(a, names, kind) {
    return names.flatMap((name) => {
      const c = this.info[name];
      if (c && isFree(c)) return [c];
      if (c === undefined) throw new Error(`no details yet for "${name}"`);
      this.warn(a, `override ${kind} "${name}" ${c ? `has a licence that is not accepted: ${c.license}` : 'was not found'}`);
      return [];
    });
  }

  async updateLead(a) {
    const state = {};
    const wanted = this.wantedPhoto(a);
    const { reject } = this.override(a);
    const flagsOf = (c) => [denyReason(c, { diet: a.diet })].filter(Boolean);
    const record = (c, src, extra) => ({ src, wiki: a.wiki, photo: wanted, file: c.file, kind: pictureKind(c), ...credit(c, photoChanges(c)), ...extra });

    const current = this.photo(a);
    if (current) {
      const c = this.info[current.file];
      this.photos[a.id] = c && isFree(c)
        ? record(c, current.src, { flags: flagsOf(c), ...(current.auto && { auto: true }) })
        : { ...current, kind: current.kind ?? 'photo', flags: c === null ? ['is no longer on Commons'] : [] };
      this.savePhotos();
      return 'already here';
    }

    if (this.override(a).noPhoto) {
      this.setPart(a, 'lead', { key: this.key(a, 'lead'), problem: 'no suitable free picture was found in review' });
      return 'none, by review';
    }

    const taxon = this.taxon(a);
    const store = async (c, extra) => {
      const got = await this.attempt(a, c, state, () => download(c.thumb ?? c.url, 'image', MAX_PHOTO));
      if (!got) return false;
      const src = `images/${a.id}.${got.ext}`;
      const old = own(this.photos, a.id)?.src;
      if (old) {
        delete this.photos[a.id];
        this.savePhotos();
      }
      writeAtomic(path.join(this.out, src), got.buf);
      this.photos[a.id] = record(c, src, { flags: flagsOf(c), ...extra });
      this.savePhotos();
      if (old && old !== src && !OWN_ART.test(old)) fs.rmSync(path.join(this.out, old), { force: true });
      return true;
    };

    let problem = 'the Wikipedia article has no free lead image';
    let fallback = null;
    for (const name of new Set([wanted, taxon.lead].filter(Boolean).map(fileTitle))) {
      const c = this.info[name];
      if (c === undefined) throw new Error(`no details yet for "${name}"`);
      if (reject.includes(name)) problem = `"${name}" was rejected`;
      else if (!c) problem = `"${name}" was not found on Wikimedia Commons`;
      else if (!isFree(c)) problem = `"${name}" has a licence that is not accepted: ${c.license || 'unknown'}`;
      else if (!c.mime.startsWith('image/')) problem = `"${name}" is not an image`;
      else {
        const reason = denyReason(c, { diet: a.diet });
        if (!reason || (wanted && name === fileTitle(wanted))) {
          if (await store(c)) return `"${name}"`;
          problem = 'lead photo download failed';
          continue;
        }
        problem = `"${name}" ${reason}`;
        // Art, or a photo whose description merely mentions a blocked word, is better than nothing.
        if (!denyReason({ ...c, description: '' }, { diet: a.diet, art: true })) fallback = c;
      }
      if (wanted && name === fileTitle(wanted)) this.warn(a, problem);
    }

    const all = (await this.imageSearch(a)).filter((c) => isPhotoFile(c, 400));
    for (const c of photoPicks(all.filter((p) => usable(p, a, taxon, reject, 'photo')), [], taxon)) {
      if (await store(c, { auto: true })) return `"${c.file}" because ${problem}`;
    }
    const art = all.filter((c) => isAllowed(c, reject) && speciesEvidence(c, taxon) > 0 && !denyReason(c, { diet: a.diet, art: true }));
    for (const c of [fallback, ...photoPicks(art, [], taxon)].filter(Boolean)) {
      if (await store(c, { auto: true })) return `"${c.file}" as a last resort because ${problem}`;
    }
    this.setPart(a, 'lead', { key: this.key(a, 'lead'), problem, ...state });
    this.warn(a, `no usable photo: ${problem}`);
    return 'none';
  }

  async updateGallery(a) {
    const state = {};
    const taxon = this.taxon(a);
    const o = this.override(a);
    const lead = this.photo(a);
    const chosen = lead ? [this.info[lead.file] ?? { file: lead.file, artist: lead.artist, categories: [] }] : [];
    const list = o.gallery ? this.manual(a, o.gallery, 'gallery photo')
      : photoPicks((await this.imageSearch(a)).filter((c) => isPhotoFile(c) && usable(c, a, taxon, o.reject, 'photo')), chosen, taxon);

    const previous = new Map(this.item(a, 'gallery').map((i) => [i.file, i]));
    const items = [];
    const files = [];
    for (const c of list) {
      if (items.length === GALLERY_SIZE) break;
      const old = previous.get(c.file);
      const got = await this.attempt(a, c, state, async () => (old
        ? { buf: fs.readFileSync(path.join(this.out, old.src)), ext: path.extname(old.src).slice(1) }
        : download(c.thumb ?? c.url, 'image', MAX_PHOTO)));
      if (!got) continue;
      const src = `images/${a.id}-${items.length + 2}.${got.ext}`;
      files.push([src, got.buf]);
      items.push({ src, file: c.file, ...credit(c, photoChanges(c)) });
      chosen.push(c);
    }
    this.replaceFiles(a, 'gallery', files);
    this.setPart(a, 'gallery', { key: this.key(a, 'gallery'), items, ...state });
    return `${items.length} extra photo(s)`;
  }

  async updateClip(a, kind) {
    const state = {};
    const taxon = this.taxon(a);
    const o = this.override(a);
    const versions = kind === 'video' ? videoVersions : soundVersions;
    let list = [];
    if (o[kind]) list = this.manual(a, [o[kind]], kind);
    else if (o[kind] === undefined) {
      if (!taxon[kind]) throw new Error('no search results yet');
      const named = this.named(taxon);
      const all = [...named, ...[...taxon[kind], ...(taxon.clips ?? [])].filter((c) => !named.some((n) => n.file === c.file))];
      list = rankClips(all.filter((c) => (kind === 'video' ? videoVersions(c).length : isAudio(c)) && usable(c, a, taxon, o.reject, kind)), taxon, kind);
    }

    const current = this.item(a, kind);
    let item = null;
    for (const c of list.slice(0, 6)) {
      if (current?.file === c.file) {
        item = { ...current, ...credit(c, current.changes) };
        break;
      }
      for (const v of versions(c)) {
        item = await this.attempt(a, c, state, async () => {
          const poster = kind === 'video' && c.thumb ? await download(c.thumb, 'image', MAX_PHOTO) : null;
          const got = await download(v.url, kind, kind === 'video' ? MAX_VIDEO : MAX_SOUND);
          const src = `media/${a.id}.${got.ext}`;
          const base = { src, mime: got.mime };
          if (kind === 'video') base.poster = poster ? `media/${a.id}-poster.${poster.ext}` : null;
          this.replaceFiles(a, kind, [[src, got.buf], ...(poster ? [[base.poster, poster.buf]] : [])]);
          return { ...base, duration: Math.round(c.duration * 10) / 10, file: c.file, ...credit(c, v.changes) };
        });
        if (item) break;
      }
      if (item) break;
    }
    if (!item) this.replaceFiles(a, kind, []);
    this.setPart(a, kind, { key: this.key(a, kind), item, ...state });
    return item ? `"${item.file}"` : 'none';
  }

  // The old credits go first, so a crash can never leave a file with the wrong credit.
  replaceFiles(a, kind, files) {
    const part = own(this.media, a.id)?.[kind];
    const old = (part?.items ?? [part?.item]).filter(Boolean).flatMap((i) => [i.src, i.poster]).filter(Boolean);
    if (old.length) this.setPart(a, kind, undefined);
    for (const src of old) if (!files.some(([f]) => f === src)) fs.rmSync(path.join(this.out, src), { force: true });
    for (const [src, buf] of files) writeAtomic(path.join(this.out, src), buf);
  }
}

// ---------- Main ----------

function scriptSafeJson(value) {
  return JSON.stringify(value, null, 1).replace(
    /[<>&\u2028\u2029]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

function published(item) {
  if (!item) return null;
  const { src, mime, poster, duration, artist, creator, license, licenseUrl, source, title, changes } = item;
  return { src, mime, poster, duration, artist, creator, license, licenseUrl, source, title, changes };
}

function printTotals(out, critters) {
  const totals = { photos: [0, 0], gallery: [0, 0], videos: [0, 0], posters: [0, 0], sounds: [0, 0] };
  const count = (kind, src) => {
    if (!src) return;
    const size = fileSize(out, src);
    totals[kind][0]++;
    totals[kind][1] += size;
    if (size > 100e6) console.warn(`WARNING: ${src} is over GitHub's 100 MB file limit`);
  };
  for (const a of critters) {
    count('photos', a.photo?.src);
    for (const g of a.gallery) count('gallery', g.src);
    count('videos', a.video?.src);
    count('posters', a.video?.poster);
    count('sounds', a.sound?.src);
  }
  const mb = (n) => `${(n / 1e6).toFixed(1)} MB`;
  const total = Object.values(totals).reduce((sum, [, size]) => sum + size, 0);
  for (const [kind, [n, size]] of Object.entries(totals)) console.log(`  ${kind.padEnd(8)} ${String(n).padStart(4)}  ${mb(size)}`);
  console.log(`  total media ${mb(total)}`);
  if (total > SITE_BUDGET) console.warn(`WARNING: media is over the ${mb(SITE_BUDGET)} target`);

  console.log(`\n${'group'.padEnd(14)}animals photo gallery sound video`);
  for (const group of GROUPS) {
    const list = critters.filter((a) => a.group === group);
    if (!list.length) continue;
    const cells = [list.length, ...['photo', 'gallery', 'sound', 'video'].map((k) => list.filter((a) => (k === 'gallery' ? a.gallery.length : a[k])).length)];
    console.log(group.padEnd(14) + cells.map((n, i) => String(n).padStart([7, 6, 8, 6, 6][i])).join(''));
  }
}

const approvalKey = (id, file) => `${id}\n${file}`;

function readApprovals(file) {
  const list = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  if (!Array.isArray(list) || !list.every((e) => isObject(e) && isText(e.id) && isText(e.file))) {
    throw new Error(`${file} must be a list of objects with "id" and "file"`);
  }
  return list.map(({ id, file: name }) => ({ id, file: name }));
}

async function main() {
  const { values } = parseArgs({
    options: {
      content: { type: 'string' },
      out: { type: 'string' },
      only: { type: 'string' },
      offline: { type: 'boolean' },
      'lead-only': { type: 'boolean' },
      'refresh-media': { type: 'boolean' },
      hold: { type: 'boolean' },
      approve: { type: 'string' },
      candidates: { type: 'string' },
    },
  });
  const contentDir = path.resolve(values.content ?? path.join(ROOT, 'content'));
  const out = path.resolve(values.out ?? ROOT);

  const overrideErrors = [];
  const overrides = loadOverrides(path.join(out, 'scripts', 'media-overrides.json'), overrideErrors);
  if (overrideErrors.length) {
    console.error(`Nothing was written:\n  - ${overrideErrors.join('\n  - ')}`);
    process.exitCode = 1;
    return;
  }

  fs.mkdirSync(path.join(out, 'images'), { recursive: true });
  const reported = new Set();
  let problems = [];
  // Writers may still be adding files, so this runs again and again during a long build.
  const scan = () => {
    const result = loadContent(contentDir);
    problems = result.problems;
    for (const p of problems) if (!reported.has(p)) console.warn(`SKIPPED: ${p}`);
    for (const p of problems) reported.add(p);
    return result.animals;
  };

  const reasons = new Map();
  const warn = (a, message) => {
    reasons.set(a.id, message);
    console.warn(`WARNING: ${a.id}: ${message}`);
  };
  const media = new Media({ out, overrides, warn });
  // Picks up review decisions made while a long build is running.
  const reloadOverrides = () => {
    try {
      media.illustrations = loadIllustrations(path.join(out, 'scripts', 'illustrations.json'));
    } catch (e) {
      console.warn(`WARNING: illustrations.json: ${e.message}`);
    }
    const errors = [];
    const latest = loadOverrides(path.join(out, 'scripts', 'media-overrides.json'), errors);
    if (!errors.length) media.overrides = latest;
  };

  const approvedFile = path.join(out, 'scripts', 'media-approved.json');
  let approved = new Set();
  const loadApproved = () => {
    const list = fs.existsSync(approvedFile) ? readApprovals(approvedFile) : [];
    approved = new Set(list.map(({ id, file }) => approvalKey(id, file)));
  };
  if (values.approve) {
    const list = readApprovals(path.resolve(values.approve));
    const known = new Set(scan().flatMap((a) => [...media.item(a, 'gallery'), media.item(a, 'video')].filter(Boolean).map((i) => approvalKey(a.id, i.file))));
    const unknown = list.filter(({ id, file }) => !known.has(approvalKey(id, file)));
    if (unknown.length) {
      console.error(`Nothing was approved. These are not downloaded extra photos or videos:\n${unknown.map((e) => `  - ${e.id}: ${e.file}`).join('\n')}`);
      process.exitCode = 1;
      return;
    }
    const unique = [...new Map(list.map((e) => [approvalKey(e.id, e.file), e])).values()];
    writeAtomic(approvedFile, `${JSON.stringify(unique, null, 1)}\n`);
    console.log(`Approved ${unique.length} file(s); every other extra photo and video is on hold`);
  }
  loadApproved();
  const visible = (a) => (i) => i && approved.has(approvalKey(a.id, i.file));

  let critters = [];
  const publish = () => {
    const animals = scan();
    if (!animals.length) return;
    reloadOverrides();
    loadApproved();
    media.creditIllustrations(animals);
    media.ignoreHeld(visible);
    critters = animals.map((a) => ({
      ...a,
      photo: media.lead(a),
      gallery: media.item(a, 'gallery').filter(visible(a)).map(published),
      video: published([media.item(a, 'video')].find(visible(a))),
      sound: published(media.item(a, 'sound')),
    }));
    writeAtomic(path.join(out, 'data.js'), `window.CRITTERS = ${scriptSafeJson(critters)};\n`);
  };

  const only = values.only?.split(',').map((s) => s.trim());
  const selected = () => {
    reloadOverrides();
    return scan().filter((a) => !only || only.includes(a.id));
  };
  if (!values.offline && !values.approve && !values.candidates) {
    media.prepare();
    media.lock();
    const everyone = scan();
    if (!problems.length && everyone.length) media.prune(everyone);
    if (values['refresh-media']) media.forget(selected());

    const work = async (kind) => {
      const tried = new Set();
      const next = async (k, seen, filter = () => true) => {
        let group = selected().filter((a) => !seen.has(a.id) && filter(a) && !media.isDone(a, k));
        if (k === 'lead' && group.length) group = await media.planLeads(group);
        group = group.slice(0, CHUNK);
        for (const a of group) seen.add(a.id);
        return group;
      };
      const newLeads = async () => {
        for (let group; (group = await next('lead', leadTried, (a) => !media.photo(a))).length; ) {
          await media.update(group, 'lead');
          publish();
        }
      };
      const leadTried = new Set();
      if (kind !== 'gallery') await newLeads();
      for (let group; (group = await next(kind, kind === 'lead' ? leadTried : tried)).length; ) {
        console.log(`\n${kind}: ${group.length} animal(s), ${new Date().toLocaleTimeString()}`);
        await media.update(group, kind);
        publish();
        if (kind !== 'gallery') await newLeads();
      }
    };
    const inOrder = async (kinds) => {
      for (const kind of kinds) await work(kind);
    };
    // Extra photos come from a different server than sounds and videos, so neither has to wait for the other.
    if (values['lead-only']) await work('lead');
    else await Promise.all([inOrder(['lead', 'sound', 'video']), inOrder(['gallery'])]);
  }

  publish();
  if (values.candidates) {
    const list = scan().flatMap((a) => [
      ...media.item(a, 'gallery').map((i) => ['gallery', i]),
      ...[media.item(a, 'video')].filter(Boolean).map((i) => ['video', i]),
    ].filter(([, i]) => !visible(a)(i)).map(([kind, i]) => ({
      id: a.id, name: a.name, group: a.group, kind, file: i.file, src: i.src,
      path: path.join(out, i.src), poster: i.poster ? path.join(out, i.poster) : null,
      title: i.title, license: i.license, licenseUrl: i.licenseUrl, artist: i.artist, source: i.source,
      duration: i.duration ?? null, bytes: fileSize(out, i.src),
    })));
    const target = path.resolve(values.candidates);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    writeAtomic(target, `${JSON.stringify(list, null, 1)}\n`);
    console.log(`Listed ${list.length} files on hold in ${target}`);
  }
  if (!critters.length) {
    console.error('No valid animals found; data.js was not changed');
    process.exitCode = 1;
    return;
  }
  for (const id of Object.keys(media.overrides)) {
    if (!critters.some((a) => a.id === id)) console.warn(`WARNING: media-overrides.json: no animal has the id "${id}"`);
  }
  for (const a of critters) {
    for (const flag of media.photo(a)?.flags ?? []) console.warn(`CHECK: ${a.id}: lead photo ${flag} ("${media.photo(a).file}")`);
  }
  const missing = critters.filter((a) => !a.photo);
  console.log(`\nWrote ${path.join(out, 'data.js')}`);
  const kinds = (k) => critters.filter((a) => a.photo?.kind === k).length;
  console.log(`Animals: ${critters.length} | pictures: ${critters.length - missing.length} (${kinds('drawing')} drawings, ${kinds('illustration')} own illustrations) | missing: ${missing.length}`);
  for (const a of missing) console.log(`  - ${a.id} (${a.name}): ${own(media.media, a.id)?.lead?.problem ?? reasons.get(a.id) ?? 'no photo yet'}`);
  printTotals(out, critters);
  if (problems.length) {
    console.error(`\n${problems.length} content problem(s); these entries were left out:\n  - ${problems.join('\n  - ')}`);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(`Build failed: ${e.stack}`);
  process.exitCode = 1;
});
