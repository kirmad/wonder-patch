// Words for the pages people search for: games, drawing and printables. Used by scripts/seo.mjs.
// Keep these honest and written for visitors, not stuffed with keywords.

export const GAMES = {
  'guess-who': { title: 'Guess the Animal: free picture game for kids', how: ['Look closely at a zoomed-in animal photo.', 'Pick the name you think is right.', 'See the whole photo, then read about the animal or play another.'], learn: 'Looking carefully at patterns, skin, feathers and fur.' },
  pairs: { title: 'Animal memory match game for kids', how: ['Turn over two patches.', 'Match each animal photo with its name.', 'Keep going until every pair is found.'], learn: 'Memory, and matching animal names to pictures.' },
  scramble: { title: 'Animal word scramble game for kids', how: ['Look at the animal and its muddled letters.', 'Tap the letters in order to spell its name.', 'Meet the animal when you solve it.'], learn: 'Spelling and animal names.' },
  jigsaw: { title: 'Animal jigsaw puzzles for kids', how: ['Tap two pieces to swap them, or drag one onto another.', 'Keep swapping until the photo is fixed.', 'Find out which animal you put back together.'], learn: 'Spotting shapes, and careful looking.' },
  sort: { title: 'Animal sorting game for kids', how: ['Look at the animal.', 'Choose the basket it belongs in.', 'Find out why it goes there.'], learn: 'Animal groups, food and homes.' },
  sounds: { title: 'Animal sounds guessing game for kids', how: ['Play the sound and listen closely.', 'Choose the animal you think made it.', 'Play it again as many times as you like.'], learn: 'Listening, and how animals talk to each other.' },
  'would-you-rather': { title: 'Would you rather: animal questions for kids', how: ['Read the two choices.', 'Pick the one you like best. There is no wrong answer.', 'Tell someone why you chose it.'], learn: 'Talking about ideas and giving reasons.' },
  jokes: { title: 'Animal jokes for kids', how: ['Read the start of the joke.', 'Guess the funny ending.', 'Tap to see if you were right.'], learn: 'Wordplay, and making people laugh.' },
  'word-lanterns': { title: 'Vocabulary game for kids', how: ['Shine a light on a word.', 'Choose what it means in the article.', 'Collect new words as you go.'], learn: 'New words, in the sentence where they belong.' },
  'mailroom-trays': { title: 'Subject sorting game for kids', how: ['Read the article card.', 'Deliver it to the subject tray where it belongs.', 'Empty the whole mailbag.'], learn: 'How topics fit into science, history, art and more.' },
  'sentence-press': { title: 'Build a sentence game for kids', how: ['Look at the mixed-up word tiles.', 'Put them in order to print a real sentence.', 'Read it aloud when it works.'], learn: 'Word order, capital letters and periods.' },
  'clue-repair': { title: 'Find the mistake: fact game for kids', how: ['Read the notes on the noticeboard.', 'One answer got swapped. Find it.', 'Put the right fact back.'], learn: 'Reading closely and checking facts.' },
  'shelf-stray': { title: 'Odd one out game for kids', how: ['Read the name on the shelf.', 'Find the article that was filed somewhere else.', 'Send it home.'], learn: 'Grouping things that go together.' },
  'picture-pockets': { title: 'Science and history memory game for kids', how: ['Open a picture pocket and a name pocket.', 'Remember what you saw.', 'Match every picture with its name.'], learn: 'Memory, and naming new things.' },
  'question-stepping-stones': { title: 'Quiz game for kids: science, history and more', how: ['Pick a subject.', 'Answer one question on each stepping stone.', 'Cross to the other side.'], learn: 'Remembering facts from many subjects.' },
  'shape-spool': { title: 'Shape patterns game for kids', how: ['Look at the pattern of shapes.', 'Work out what comes next.', 'Count how the pattern grows.'], learn: 'Patterns, counting and early math.' }
};

export const DRAW = {
  color: { title: 'Online coloring pages for kids', text: 'Color a picture on the screen with taps or a brush, or print it and use crayons.' },
  'copy-color': { title: 'Color matching activity for kids', text: 'Look at the little picture and try to match its colors, or choose your own.' },
  dots: { title: 'Connect the dots for kids', text: 'Join the numbers in order, by tapping or dragging, and watch a picture appear.' },
  trace: { title: 'Tracing pictures for kids', text: 'Follow the arrows along the dotted lines. Good practice for steady hands.' },
  steps: { title: 'How to draw: easy step-by-step drawing for kids', text: 'Follow one bold line at a time and draw the picture on your own paper.' },
  mirror: { title: 'Symmetry drawing for kids', text: 'Half the picture is done. Draw the other side as if you were looking in a mirror.' },
  letters: { title: 'Letter and number tracing for kids', text: 'Choose a letter or number, start at the big dot and follow each arrow.' },
  free: { title: 'Free drawing for kids', text: 'A blank page with brushes, stamps and colors for making your own art.' }
};

export const PRINT = {
  words: { slug: 'word-searches', name: 'Word searches', title: 'Free printable word searches for kids', text: 'Find the hidden words about an animal, a dinosaur or a science topic. Every word search comes with an answer page.' },
  quiz: { slug: 'quizzes', name: 'Paper quizzes', title: 'Free printable quizzes for kids, with answers', text: 'Three short questions to answer after reading, with an answer key that prints separately.' },
  activity: { slug: 'activity-sheets', name: 'Activity sheets', title: 'Free printable activity sheets for kids', text: 'Draw it, finish the facts and write about what you learned, all on one sheet.' },
  cards: { slug: 'fact-cards', name: 'Fact cards', title: 'Free printable fact cards for kids', text: 'Cut, fold and collect pocket-sized cards full of facts.' },
  puppet: { slug: 'animal-puppets', name: 'Animal stick puppets', title: 'Free printable animal puppets', text: 'Print an animal, cut it out, add a stick and tell its story.', only: 'animal' },
  onepage: { slug: 'fact-sheets', name: 'One-page fact sheets', title: 'Free printable fact sheets for kids', text: 'The best bits of an article on a single page. Handy for reports, folders and bedtime.' },
  article: { slug: 'reading-passages', name: 'Articles to print', title: 'Free printable nonfiction reading passages for kids', text: 'Short nonfiction articles with facts and new words, ready to read on paper.' },
  'try-it': { slug: 'try-it-sheets', name: 'Try-it sheets', title: 'Free printable try-it activities for kids', text: 'One small thing to try for each topic, with space to draw or write what you notice.', only: 'topic' }
};

export const TEACH = {
  lessons: 'Free animal lesson plans for young learners',
  calendar: 'Free printable animal calendar for kids',
  organizers: 'Free printable graphic organizers for animal reports',
  'reading-log': 'Free printable reading log for kids',
  bookmarks: 'Free printable bookmarks to color',
  letter: 'Letter to families'
};
