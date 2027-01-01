# Wonder Patch

**Visit: https://wonderpatch.org**

An illustrated learning site for curious kids to explore by themselves: 503 animals and more than 2,000 topics in science, dinosaurs, plants, history, people, places, health, art and technology, in English and Spanish. It is a plain static site with no dependencies: HTML, CSS, JavaScript and local pictures.

The articles were written with AI, then checked against sources by a second AI pass. No subject expert, teacher or native Spanish speaker has reviewed them, so mistakes are possible. If you find one, please open an issue.

Wonder Patch is an independent project and is not affiliated with any commercial product.

## Run it

Open `index.html` in a browser. There is no server or install step.

## Features

- Five short chapters per animal, read aloud by the browser with adjustable speed
- Glossary words to tap for a simple meaning
- A three-question quiz for each animal, with a sticker for two or more right answers
- Games: guess who, matching pairs, word scramble, jigsaw, sorting, would you rather, jokes, and guess the sound once four animals have recordings
- A question of the day
- Big subjects beyond animals, such as science, history and health, with quizzes, stickers, printables and games
- A drawing studio: coloring, matching colors, join the dots, tracing, step-by-step and mirror drawing
- Spanish articles and quizzes, switched on each animal page. These are machine translations that no native speaker has reviewed. Edit `content-es`, then run `node scripts/spanish.mjs` to rebuild `data-es.js`
- Printable lesson plans, monthly calendar, thinking sheets, reading log, bookmarks and family letter
- A page for grown-ups with activity ideas, a full animal list and a way to hide pictures
- A tappable world map
- Printables to save as PDF: article, fact sheet, activity sheet, word search, quiz, fact cards, puppet and citation
- Search by name, group, place, diet or article text

## Add an animal

Add an object to the array in any `content/*.json` file. This shows the format, so replace the placeholder text with your own original writing:

```json
{
  "id": "red-panda",
  "name": "Red Panda",
  "group": "mammals",
  "sub": "Land Mammals",
  "emoji": "🐾",
  "wiki": "Red panda",
  "photo": "Optional Commons file name.jpg",
  "sections": {
    "body": ["A red panda has a long, bushy tail."],
    "habitat": ["One sentence per string."],
    "food": ["One sentence per string."],
    "life": ["One sentence per string."],
    "fun": ["One sentence per string."]
  },
  "size": "How big it is, with units",
  "sizeCompare": "about as long as a familiar object",
  "where": ["Asia"],
  "diet": "herbivore",
  "words": { "bushy": "thick and fluffy" },
  "quiz": [
    { "q": "Question 1?", "choices": ["A", "B", "C"], "answer": 0, "why": "Why A is right." },
    { "q": "Question 2?", "choices": ["A", "B", "C"], "answer": 1, "why": "Why B is right." },
    { "q": "Question 3?", "choices": ["A", "B", "C"], "answer": 2, "why": "Why C is right." }
  ]
}
```

| Field | Rules |
| --- | --- |
| `id` | Unique; lowercase letters, digits and single hyphens |
| `group` | `fish`, `mammals`, `birds`, `reptiles`, `amphibians`, `bugs` or `sea-creatures` |
| `sub` | Filter label within the group; reuse an existing one where it fits |
| `emoji` | Shown if there is no photo |
| `wiki` | English Wikipedia article title, used to find the lead photo |
| `photo` | Optional Wikimedia Commons file name, used instead of the lead photo |
| `sections` | All five chapters, each a nonempty list of text |
| `where` | One or more of: North America, South America, Europe, Africa, Asia, Australia, Antarctica, Arctic Ocean, Atlantic Ocean, Pacific Ocean, Indian Ocean, Southern Ocean |
| `diet` | `herbivore`, `carnivore` or `omnivore` |
| `words` | Glossary terms and meanings; each term must appear in the section text (use the singular form) |
| `quiz` | Exactly three questions, each with three different choices; `answer` is 0, 1 or 2 |

Then build with a current Node.js LTS release:

```sh
node scripts/build.mjs
```

The build checks the content, downloads any missing photos with accepted free licences, and writes `images/`, `images/credits.json` and `data.js`. Existing photos are reused. Read any warnings, check that each new photo shows the right animal, and commit the generated files with your content. Do not edit `data.js` by hand.

## Publish topics

Run `node scripts/topics.mjs` to publish checked topics, their pictures, and translations. The home page only downloads the topic catalog (`topics.js`). Article, translation, and search data load from `topics-data/` when needed, including when opening `index.html` directly. Commit `topics.js` and its generated `topics-data/` files together; do not edit them by hand. `node scripts/topic-assets.mjs` checks the current set of files. The publisher retains superseded parts for at least a day so open local tabs can finish loading; GitHub Pages publishes only the current parts.

## Reading levels 2 and 3

The levels pipeline covers the animal collection and the base topic wave in `pipeline/topics.json`. It writes batches under `levels/` and independently checks them against sources and the corresponding Level 1 pages. To run or rebuild only the 12-page trial:

```powershell
node pipeline\levels.mjs --only trial --limit 2 --workers 2 --dry
node pipeline\levels.mjs --only trial --limit 2 --workers 2
node pipeline\levels.mjs validate trial-animals check
node pipeline\levels.mjs validate trial-topics check
node scripts\levels.mjs
```

The runner can filter by group, subject, batch, `animals`, or `topics` using `--only`. A group or subject filter excludes the mixed trial batches. `pipeline/PAUSE` prevents new jobs from starting in both pipelines. Use `node pipeline/panel.mjs` or `node pipeline/dashboard.mjs` to watch progress. The publisher only includes batches with matching check reports. Commit the batch JSON, check reports, and generated `levels-index.js` and `levels-data/` files. `PATCH_LEVELS` lists available levels by ID, and `PATCH_LEVELS_FILES` maps each ID to its lazy-loaded file key.

## Publish an update

```sh
node scripts/publish.mjs ../wonder-patch --message "What changed"
```

This copies the finished site to a separate git folder, rebuilds and checks it there, then commits and pushes. Work in progress, old designs, and photos and videos still waiting for approval are left out.

## Search engines

The app keeps its pages behind `#`, which search engines ignore. When the site is deployed, `scripts/seo.mjs` also writes a plain page for every article, family, game, drawing activity and printable, plus `sitemap.xml`, `robots.txt` and `404.html`. New topics get a page automatically. A new game or printable needs a short description in `scripts/seo-words.mjs`; the deploy stops with a reminder if one is missing. To see the result locally, copy the site files to a folder and run `node scripts/seo.mjs <folder>`.

## Deploy to GitHub Pages

1. Push the project to the `main` branch of a GitHub repository.
2. In **Settings → Pages**, set **Source** to **GitHub Actions** and enter the site's own domain.
3. In **Settings → Secrets and variables → Actions → Variables**, add `SITE_DOMAIN` with that domain. Until it exists, the workflow checks the site but does not put it online.
4. Run the **Deploy to GitHub Pages** workflow from the Actions tab, or push again.

The [workflow](.github/workflows/pages.yml) checks the committed content, photos and `data.js` without downloading photos, then publishes only the site files. If it reports that `data.js` is out of date, run the build and commit the result.

## Privacy

Wonder Patch has no accounts, analytics or tracking. Stickers, reading speed, hidden pictures and the question of the day vote are saved in the browser's `localStorage` and are not sent anywhere by the site. Photos are served with the site; the Photo credits page links to outside websites.

Read-aloud uses the browser's speech feature. Some browser voices use an online speech service, which may receive the text being read. The site's host, such as GitHub Pages, may also log visits.

## Licences

- Code: [MIT](LICENSE)
- Original article text: [CC BY 4.0](LICENSE-CONTENT.md)
- Photos: individual licences, listed in [images/credits.json](images/credits.json) and on the Photo credits page
