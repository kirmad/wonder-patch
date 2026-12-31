// Load after data.js (CRITTERS) and topics.js (PATCH_TOPICS).
// PATCH_TREE is the root node; its children are the six home cards.
// Node: { id, path, name, icon, description, children, pages, count, start, compare, links, levels, sources }.
// path is an array of ids, excluding the root. children hold nodes; pages hold only directly assigned pages.
// Page: { id, kind: 'animal' | 'topic', name, href, record }; count includes descendants.
// start is a suggested Page (normally a descendant, or a cross-link for a branch without pages); compare
// and links (cross-links) are arrays of destination paths.
// levels[0..2]: { what, spot, shared, surprise, wonder, words }; words maps term to definition.
// sources: array of [title, URL] pairs. Root also has unclassified: an array of unmatched pages.
// PATCH_TREE_FIND(id) is pure: it returns a fresh path array, or null if the page is unknown.
// Future dinosaur records: subject: 'dinosaurs', family: 'Tyrannosauridae' (or { id, name }).
(() => {
  const book = (name, page) => [name, `https://openstax.org/books/${page}`];
  const bio = (name, page) => book(name, `biology-2e/pages/${page}`);
  const sources = {
    life: bio('OpenStax Biology: Studying life', '1-2-themes-and-concepts-of-biology'),
    trees: bio('OpenStax Biology: Family trees of life', '20-1-organizing-life-on-earth'),
    animal: bio('OpenStax Biology: What makes an animal?', '27-1-features-of-the-animal-kingdom'),
    chord: bio('OpenStax Biology: Chordates', '29-1-chordates'),
    fish: bio('OpenStax Biology: Fishes', '29-2-fishes'),
    amphib: bio('OpenStax Biology: Amphibians', '29-3-amphibians'),
    reptile: bio('OpenStax Biology: Reptiles', '29-4-reptiles'),
    bird: bio('OpenStax Biology: Birds', '29-5-birds'),
    mammal: bio('OpenStax Biology: Mammals', '29-6-mammals'),
    inverts: bio('OpenStax Biology: Invertebrate groups', '28-chapter-summary'),
    arth: bio('OpenStax Biology: Arthropods', '28-6-superphylum-ecdysozoa-arthropods'),
    mollusk: bio('OpenStax Biology: Mollusks', '28-4-superphylum-lophotrochozoa-mollusks-and-annelids'),
    octopus: ['UNC Kier Lab: How octopus arms move', 'https://labs.bio.unc.edu/kier/research.html'],
    coral: bio('OpenStax Biology: Cnidarians', '28-2-phylum-cnidaria'),
    echino: bio('OpenStax Biology: Echinoderms', '28-7-superphylum-deuterostomia'),
    sponge: bio('OpenStax Biology: Sponges', '28-1-phylum-porifera'),
    plant: bio('OpenStax Biology: The plant kingdom', '25-1-early-plant-life'),
    growth: bio('OpenStax Biology: Plant development', '32-2-pollination-and-fertilization'),
    organs: bio('OpenStax Biology: Plant form', '30-1-the-plant-body'),
    transport: bio('OpenStax Biology: Plant transport', '30-5-transport-of-water-and-solutes-in-plants'),
    flower: bio('OpenStax Biology: Flowers and fruits', '32-1-reproductive-development-and-structure'),
    crops: ['UC Davis: How cotton fibers grow', 'https://labs.plb.ucdavis.edu/rost/cotton/reproduction/frdevel.html'],
    chemistry: book('OpenStax Chemistry: Matter and mixtures', 'chemistry-2e/pages/1-2-phases-and-classification-of-matter'),
    physics: book('OpenStax Physics: Motion and inertia', 'physics/pages/4-2-newtons-first-law-of-motion-inertia'),
    earth: ['USGS: How water moves around Earth', 'https://www.usgs.gov/water-science-school/water-cycle'],
    nasa: ['NASA: Exploring our solar system', 'https://science.nasa.gov/solar-system/'],
    moon: ['NASA: Moon facts', 'https://science.nasa.gov/moon/facts/'],
    fossil: ['Smithsonian: Deep Time', 'https://naturalhistory.si.edu/exhibits/david-h-koch-hall-fossils-deep-time'],
    dinos: ['Natural History Museum, London: What are dinosaurs?', 'https://www.nhm.ac.uk/discover/what-are-dinosaurs.html'],
    fossilClues: ['Natural History Museum, London: What is a fossil?', 'https://www.nhm.ac.uk/discover/what-is-a-fossil.html'],
    tech: ['CERN: The birth of the Web', 'https://home.cern/science/computing/birth-web'],
    body: book('OpenStax Anatomy: From cells to systems', 'anatomy-and-physiology-2e/pages/1-2-structural-organization-of-the-human-body'),
    bones: book('OpenStax Anatomy: Bone structure', 'anatomy-and-physiology-2e/pages/6-3-bone-structure'),
    sleep: ['NIH: Sleep stages and phases', 'https://www.nhlbi.nih.gov/health/sleep/stages-of-sleep'],
    hands: ['CDC: Clean hands', 'https://www.cdc.gov/clean-hands/about/index.html'],
    safety: ['U.S. Fire Administration: Home fire escape plans', 'https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/home-fire-escape-plans/'],
    feelings: ['American Academy of Pediatrics: Emotional development', 'https://www.healthychildren.org/English/ages-stages/preschool/Pages/Emotional-Development-in-Preschoolers.aspx'],
    history: ['Library of Congress: Reading primary sources', 'https://www.loc.gov/programs/teachers/getting-started-with-primary-sources/'],
    writing: ['Metropolitan Museum of Art: The origins of writing', 'https://www.metmuseum.org/essays/the-origins-of-writing'],
    people: ['NASA: Katherine Johnson biography', 'https://www.nasa.gov/centers-and-facilities/langley/katherine-johnson-biography/'],
    maps: ['USGS: Map scales', 'https://pubs.usgs.gov/fs/2002/0015/report.pdf'],
    culture: ['Smithsonian: Lunar New Year', 'https://asia-archive.si.edu/lunar-new-year-celebration/'],
    arts: ['Metropolitan Museum of Art: Woodcuts', 'https://www.metmuseum.org/essays/woodcut'],
    horse: ['Smithsonian Ocean: Horseshoe crabs', 'https://ocean.si.edu/ocean-life/invertebrates/horseshoe-crabs'],
    pill: ['University of Minnesota Extension: Sowbugs and pillbugs', 'https://extension.umn.edu/yard-and-garden-insects/sowbugs-and-pillbugs'],
    coralReef: ['NOAA: What are corals?', 'https://oceanservice.noaa.gov/facts/coral.html'],
    cats: ['San Diego Zoo Wildlife Alliance: Tiger', 'https://animals.sandiegozoo.org/animals/tiger'],
    bears: ['San Diego Zoo Wildlife Alliance: Polar bear', 'https://animals.sandiegozoo.org/animals/polar-bear'],
    rhino: ['San Diego Zoo Wildlife Alliance: Rhinoceros', 'https://animals.sandiegozoo.org/animals/rhinoceros'],
    wombat: ['Australian Museum: Common wombat', 'https://australian.museum/learn/animals/mammals/common-wombat/'],
    wolf: ['National Park Service: Wolves in Yellowstone', 'https://www.nps.gov/yell/learn/nature/wolves.htm'],
    dugong: ['Smithsonian Ocean: Sirenians', 'https://ocean.si.edu/ocean-life/marine-mammals/dugongs-and-manatees'],
    meerkat: ['San Diego Zoo Wildlife Alliance: Meerkat', 'https://animals.sandiegozoo.org/animals/meerkat'],
    platypus: ['Australian Museum: Platypus', 'https://australian.museum/learn/animals/mammals/platypus/'],
    domestic: ['Smithsonian Human Origins: Humans change the world', 'https://humanorigins.si.edu/human-characteristics/humans-change-world'],
    whales: ['NOAA Fisheries: Whales', 'https://www.fisheries.noaa.gov/whales'],
    humpback: ['NOAA Fisheries: Humpback whale', 'https://www.fisheries.noaa.gov/species/humpback-whale'],
    blue: ['NOAA Fisheries: Blue whale', 'https://www.fisheries.noaa.gov/species/blue-whale'],
    orca: ['NOAA Fisheries: Killer whale', 'https://www.fisheries.noaa.gov/species/killer-whale'],
    bottlenose: ['NOAA Fisheries: Common bottlenose dolphin', 'https://www.fisheries.noaa.gov/species/common-bottlenose-dolphin'],
    river: ['WWF: Amazon river dolphin', 'https://www.worldwildlife.org/species/amazon-river-dolphin'],
    porpoise: ['NOAA Fisheries: Harbor porpoise', 'https://www.fisheries.noaa.gov/species/harbor-porpoise'],
    porpoiseTeeth: ['Alaska Department of Fish and Game: Harbor porpoise teeth', 'https://www.wafwa.adfg.alaska.gov/index.cfm?adfg=harborporpoise.main'],
    sperm: ['NOAA Fisheries: Sperm whale', 'https://www.fisheries.noaa.gov/species/sperm-whale'],
    beaked: ['NOAA Fisheries: Cuvier’s beaked whale', 'https://www.fisheries.noaa.gov/species/cuviers-beaked-whale'],
    seals: ['NOAA Fisheries: Seals and sea lions', 'https://www.fisheries.noaa.gov/seals-sea-lions'],
    trueSeal: ['NOAA Fisheries: Harbor seal', 'https://www.fisheries.noaa.gov/species/harbor-seal'],
    furSeal: ['NOAA Fisheries: Northern fur seal', 'https://www.fisheries.noaa.gov/species/northern-fur-seal'],
    walrus: ['U.S. Fish and Wildlife Service: Pacific walrus', 'https://www.fws.gov/species/pacific-walrus-odobenus-rosmarus-divergens'],
    heart: ['NIH: How the heart beats', 'https://www.nhlbi.nih.gov/health/heart/heart-beats'],
    fern: ['Britannica: The tree fern', 'https://www.britannica.com/plant/tree-fern'],
    weather: ['National Park Service: Weathering and erosion', 'https://www.nps.gov/articles/000/weathering-erosion.htm']
  };

  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const profiles = [];
  function profile(path, name, icon, start, compare, refs, what, spot, shared, surprise, wonder, terms) {
    const copy = [what, spot, shared, surprise, wonder].map(line => line.split('|'));
    const words = terms.split('|').map(pair => {
      const at = pair.indexOf(':');
      return [pair.slice(0, at), pair.slice(at + 1)];
    });
    return {
      path: path ? path.split('/') : [], name, icon, start, compare: compare.split(' '),
      sources: refs.split(' ').map(key => sources[key]), description: copy[0][0],
      levels: copy[0].map((_, i) => ({
        what: copy[0][i], spot: copy[1][i], shared: copy[2][i], surprise: copy[3][i], wonder: copy[4][i],
        words: Object.fromEntries(words.slice(0, i + 2))
      }))
    };
  }
  const add = (...args) => profiles.push(profile(...args));

  add('', 'Wonder Patch', '🌱', 'monarch-butterfly', 'animals our-world', 'life history crops writing',
    'This is a place for your questions.|Wonder Patch is a collection of trails through nature, inventions, bodies and stories from many places.|Wonder Patch brings different ways of knowing together, from testing a physical explanation to interpreting something left behind by people.',
    'Pick a picture that makes you curious.|Open one trail, or jump to a different one when you notice a connection.|Try starting with a detail, such as a wing or a pot, and tracing it through several ideas.',
    'Each trail gives you clues to follow.|Every trail has questions you can investigate by looking closely or comparing examples.|Across these trails, evidence can be a measurement, a mark left behind, an object or someone’s recorded account.',
    'Some clothing starts with fuzz on a seed.|A cotton seed grows the fibers that people can turn into cloth, so one seed can lead you from plants to technology.|The same piece of evidence can answer different questions: a clay tablet can reveal both a material’s properties and which goods people recorded.',
    'What would you like to find out today?|Which two paths might help answer the same question?|What could you look for to tell two possible explanations apart?',
    'clue:A detail that can help answer a question.|compare:Look at things to see how they match or differ.|evidence:Information you can use to support or test an idea.|account:A record of what someone says or remembers.');

  add('animals', 'Animals', '🐾', 'monarch-butterfly', 'plants biology', 'animal inverts',
    'Animals eat other living things for food.|An animal gets energy by taking in food rather than making it from sunlight.|Animals are one major branch of multicellular life; even a sponge that looks like part of a rock belongs here.',
    'Look for wings, shells, or waving arms.|Some animals run, while others stay attached in one place and draw food from passing water.|Body structure, feeding and development together are more reliable clues than movement alone.',
    'All animals have many tiny cells.|Animals have many cells doing different jobs, such as sensing or taking in food.|Animal cells lack the rigid cell walls of plants. In most animals, specialized cells work together in tissues.',
    'A sponge is an animal, not a plant.|Sponges capture food as water passes through holes in the body.|Sponges have specialized feeding cells with beating flagella that help keep water moving.',
    'How might you spot an animal that stays still?|How might a stationary animal get food?|What kinds of evidence would show that a stationary organism is an animal rather than a plant?',
    'cell:A tiny unit that makes up living things.|sponge:An animal with openings that water flows through.|tissue:A group of cells working together.|flagellum:A slender part that can beat to move a cell or nearby water.');

  add('animals/vertebrates', 'Vertebrates', '🐟', 'golden-eagle', 'invertebrates body-systems', 'chord fish',
    'A vertebrate is an animal with a backbone.|Vertebrates include birds, mammals, reptiles, amphibians and several branches of fishes.|Vertebrates are a branch of chordates with a skull and, in most living groups, a column of vertebrae.',
    'Picture a row of bones down your back.|Imagine the row of small bones or blocks of cartilage along an animal’s back.|An X-ray or a preserved skeleton can reveal small repeated structures along the nerve cord.',
    'These animals carry their skeletons inside their bodies.|An inner skeleton supports the body and provides places for muscles to pull.|A vertebral column can support muscles and shield the spinal cord while allowing different amounts of flexion in different regions.',
    'A shark has no bones like yours.|A shark’s skeleton is mainly cartilage rather than bone.|Sharks can reinforce parts of the cartilaginous skeleton with mineral deposits, without making true bone.',
    'How can a back bend and still support you?|What would change if your back were one long bone?|How might the joints in a swimming vertebrate’s back differ from yours?',
    'backbone:A row of supporting parts down the back.|skeleton:The framework supporting a body.|cartilage:Firm, slightly bendy tissue in parts of a skeleton.|spinal cord:A bundle of nerves that carries messages between brain and body.');

  add('animals/invertebrates', 'Invertebrates', '🐚', 'common-octopus', 'vertebrates animals', 'inverts octopus',
    'Invertebrates are animals that lack a backbone.|An invertebrate animal may have a tough covering, a shell or a body that can squeeze through a tiny opening.|Invertebrate describes a broad collection of branches of the animal tree, not one branch with a single body plan.',
    'Watch for shells, feelers, and soft arms.|Look at what supports the animal, not whether it is large or small.|Compare a crab’s jointed outer skeleton with the muscular body of an octopus; neither has a spine.',
    'None of these animals has a backbone.|Some have hard parts, but none has a backbone running down its body.|There is no single replacement for a backbone: support can come from minerals, muscles, body fluids or a stiff outer skeleton.',
    'An octopus moves on eight bendy arms.|An octopus can stiffen part of an arm without using bones.|The muscles in an octopus arm can contract in different directions and change its shape while the arm’s volume stays nearly the same.',
    'Can something soft still hold its shape?|Which invertebrate shapes would be hard to make with bones?|What advantages might an external skeleton offer over a flexible body, and what would it cost?',
    'invertebrate:An animal with no backbone.|shell:A hard covering made by an animal.|body plan:The arrangement of the main parts of an animal.|volume:How much space something takes up.');

  add('animals/vertebrates/mammals', 'Mammals', '🦊', 'red-fox', 'birds reptiles', 'mammal platypus',
    'Mammal mothers make milk for their young.|Mammals include animals with fur, whales with tiny hairs and even a few kinds that lay eggs.|Mammals are a vertebrate lineage distinguished by milk-producing glands, hair at some stage of life and three middle-ear bones.',
    'Look for hair, even just a little.|Fur is a good clue on land; look for air-breathing and nursing in water.|Sparse hair, such as the short hairs on a young whale, can be easy to miss, so use more than one trait.',
    'Mammals have hair during part of life.|Unlike scales or feathers, mammal hair grows from a small pocket in the skin.|Hair can insulate, sense contact or grow into protective spines; it need not look like a thick coat.',
    'A duck-billed platypus lays eggs and makes milk.|After hatching from eggs, young platypuses drink milk from their mother.|The platypus produces milk without nipples: it emerges onto patches of skin for the young to drink.',
    'Why might an ocean mammal need less fur?|How might keeping warm in water differ from keeping warm in air?|Which mammal traits are useful for identifying a fossil if hair and milk do not fossilize?',
    'mammal:An animal from the group with hair and milk.|fur:A coat of animal hair.|insulate:Slow down heat moving in or out.|gland:A body part that makes and releases a substance.');

  add('animals/vertebrates/birds', 'Birds', '🪶', 'atlantic-puffin', 'reptiles dinosaurs-and-fossils', 'bird dinos',
    'Birds are the living animals with feathers.|Birds are feathered vertebrates, whether they fly, swim or run.|Living birds form a dinosaur branch, descended from small theropods rather than from the flying reptiles called pterosaurs.',
    'Look for feathers, wings, and a beak.|Flight is not a good test: some birds never fly, but they still wear feathers.|In fossils, impressions of feathers can be informative, though some extinct nonbird dinosaurs also had feathers.',
    'Birds hatch from eggs and grow feathers.|Feathers do more than help with flight: they can trap warmth, repel water and send signals.|Feathers are keratin structures that can differ across a bird’s body; insulating down and stiff flight feathers solve different problems.',
    'Penguins use their wings to swim underwater.|A penguin’s stiff, flattened wings push against water instead of air.|Underwater propulsion in penguins comes largely from the flippers; their feet can help steer.',
    'How could you tell two feathers apart?|Why might a penguin feather differ from a flying bird’s flight feather?|What evidence would help distinguish a feather used in flight from one used mainly for warmth?',
    'feather:A light structure growing from a bird’s skin.|beak:The hard outer part of a bird’s mouth.|down:Soft feathers that help trap warm air.|keratin:A tough substance in feathers, claws and hair.');

  add('animals/vertebrates/reptiles', 'Reptiles', '🦎', 'green-sea-turtle', 'amphibians birds', 'reptile',
    'Here you can meet turtles, snakes, and lizards.|This shelf explores nonbird reptiles, including crocodilians, turtles, lizards and snakes.|In modern evolutionary trees birds also fall within reptiles; this shelf treats the living nonbird groups separately.',
    'Look for scales or a turtle shell.|Dry scales are a useful clue, even on reptiles that spend much of their time in water.|Scales alone do not identify a reptile: fishes have scales too, but they differ in structure.',
    'These animals breathe air with their lungs.|Nonbird reptiles breathe air even when they live most of their lives in water.|Most living nonbird reptiles warm up chiefly from their surroundings and regulate temperature by behavior such as basking or finding shade.',
    'A turtle shell is part of its skeleton.|A turtle’s ribs help form its shell rather than lying underneath it.|The carapace integrates broadened ribs and other skeletal elements; the shell is not a removable covering.',
    'Where might a lizard warm up safely?|Why might a turtle leave the water to bask?|What benefits and constraints might follow when a shell incorporates the ribs?',
    'scale:A small covering that protects part of an animal.|bask:Rest where warmth can reach the body.|crocodilian:A crocodile, alligator or one of their close relatives.|carapace:The top part of a turtle shell.');

  add('animals/vertebrates/amphibians', 'Amphibians', '🐸', 'red-eyed-tree-frog', 'reptiles fish', 'amphib',
    'Frogs and salamanders belong to the amphibians.|Amphibians include frogs, salamanders and burrowing, often legless caecilians.|Living amphibians form three major groups whose habits range from fully aquatic to mostly terrestrial.',
    'Look for damp skin or wriggling tadpoles.|Moist skin and jelly-coated eggs are useful clues, but not every amphibian has free-swimming young.|Track changes in gills, limbs and tail through development rather than assuming every adult came from a familiar tadpole.',
    'Their skin can help take in oxygen.|Many amphibians exchange gases through thin, moist skin as well as other organs.|Thin, permeable skin allows gas exchange but also makes keeping water in the body a challenge in dry conditions.',
    'Some salamanders breathe without any lungs.|Lungless salamanders get oxygen chiefly through their skin and the lining of the mouth.|Gas exchange across wet tissue depends on diffusion; staying moist helps maintain a surface through which gases can pass.',
    'Why might a frog hide in damp leaves?|What would make a dry day hard for a lungless salamander?|How might climate affect which areas a lungless amphibian can live in?',
    'tadpole:A young frog or toad that usually lives in water.|gill:A body part that takes oxygen from water.|permeable:Allowing something to pass through.|diffusion:Movement of particles from where more are found to where fewer are found.');

  add('animals/vertebrates/fish', 'Fish', '🐠', 'clownfish', 'sharks-and-rays amphibians', 'fish',
    'Fish are backboned animals that live in water.|Fish include bony fishes as well as sharks, rays and some jawless fishes.|Fish is a useful everyday word for multiple aquatic vertebrate lineages; it does not name a single branch that excludes all land vertebrates.',
    'Look for fins working in the water.|Look for the openings where water passes over the gills rather than judging by shape alone.|Fin shape and placement give clues about how a fish propels and stabilizes itself in its habitat.',
    'Fish take oxygen from water using gills.|Gills bring flowing water close to blood so dissolved oxygen can enter the body.|In many fishes, blood and water move in opposite directions at the gills, keeping oxygen transfer effective along the exchange surface.',
    'Some fish can also gulp air for oxygen.|Lungfishes can take oxygen from air using lungs.|Lungfishes belong to the lobe-finned vertebrates, the same broad branch that includes the ancestors of vertebrates with limbs.',
    'What shape might help a fish swim fast?|How could you tell a whale from a fish if you only saw a fin?|What demand does water low in dissolved oxygen place on a fish’s respiratory system?',
    'fin:A body part used to move or steer in water.|gill:A body part that takes oxygen from water.|dissolved:Mixed into a liquid so that it cannot be seen separately.|exchange surface:A thin area where substances can cross between two places.');

  add('animals/vertebrates/fish/sharks-and-rays', 'Sharks and Rays', '🦈', 'whale-shark', 'fish whales-and-dolphins', 'fish',
    'Sharks and rays are fish with bendy skeletons.|Sharks and rays belong to a group of fishes with skeletons of cartilage rather than true bone.|Sharks, skates and rays are elasmobranchs, one branch of cartilaginous fishes.',
    'Look for several gill slits in a row.|Most sharks show gill slits on the sides; rays and skates have them underneath.|Broad pectoral fins merge into the body outline of many rays, though a flattened body alone does not rule out a shark.',
    'Their inner skeletons are mostly tough cartilage.|Their cartilaginous skeletons contain a flexible material that can be reinforced with minerals.|Cartilage with a mineralized outer layer can provide strength without the structure of bone.',
    'The biggest fish eats many tiny drifting animals.|The whale shark screens little animals from water rather than chasing large prey.|Whale sharks are filter feeders; their huge mouths can draw in water containing plankton and other small food.',
    'Why might a ray look flat from above?|Why might having gill slits underneath suit a ray’s body plan?|What would you compare to distinguish a flattened shark from a ray?',
    'cartilage:Firm, bendy tissue that can support a body.|plankton:Living things that drift with the water.|filter feeding:Collecting food by straining it out of water.|pectoral fin:One of the paired fins near the front of a fish.');

  add('animals/invertebrates/arthropods', 'Arthropods', '🦀', 'pill-bug', 'mollusks invertebrates', 'arth pill',
    'Arthropods have legs that bend at joints.|Arthropods include insects, spiders and their relatives, crustaceans and many-legged myriapods.|Arthropods have a segmented body, jointed appendages and an external cuticle strengthened with chitin.',
    'Look for a hard coat and hinged legs.|Check for plates joined by bends, including on the legs, claws or feelers.|Look at how body segments combine into regions; the pattern and kinds of appendages help distinguish different groups.',
    'A tough outer coat supports their bodies.|An exoskeleton gives muscles something to pull against and helps protect the body.|Animal movement depends on muscles pulling across flexible joints between stiffer areas of cuticle.',
    'To grow, they can shed their outer coats.|After an arthropod molts, the new covering can stretch before it hardens.|A molt trades protection for room to grow: the new cuticle is initially softer than the old one.',
    'Where can a hard coat bend easily?|What would you notice on a shed insect shell?|Why might a molting animal hide, even if its old skeleton was good armor?',
    'joint:A place where body parts meet and can move.|molt:Shed an old outer covering as the body grows.|exoskeleton:A supporting skeleton outside the body.|cuticle:The outer layer that makes up an arthropod’s covering.');

  add('animals/invertebrates/arthropods/insects', 'Insects', '🦋', 'monarch-butterfly', 'spiders-and-scorpions centipedes-and-millipedes', 'arth',
    'Adult insects have six legs and two feelers.|Insects are arthropods with three body regions: head, thorax and abdomen.|Adult insects generally bear three pairs of thoracic legs, though immature forms such as fly maggots can look quite different.',
    'Count six legs on a grown insect.|Check where the legs meet the body: all six start on the middle part, the thorax.|Adult insects also have one pair of antennae. Wings, when present, attach to the thorax.',
    'Their legs join the middle body part.|Most grown insects share the same three-part layout, whether they crawl, fly or skate on water.|Differences in mouthparts, legs and wings are variations on a shared body plan, not separate basic designs.',
    'A caterpillar can change into a butterfly.|During a butterfly’s life, a caterpillar changes into a pupa and then a winged adult.|In complete metamorphosis, larvae and adults can eat different foods, as when a monarch shifts from leaves to nectar.',
    'How many legs can you spot on an ant?|Why might a butterfly and its caterpillar need different foods?|How could you distinguish an adult insect from a small spider missing two legs?',
    'antenna:A feeler used to sense things nearby.|thorax:The middle region of an adult insect’s body.|pupa:The life stage between larva and adult in some insects.|metamorphosis:A large change in body form as an animal grows.');

  add('animals/invertebrates/arthropods/spiders-and-scorpions', 'Spiders and Scorpions', '🕷️', 'jumping-spider', 'insects crabs-and-relatives', 'arth horse',
    'Spiders and scorpions have eight walking legs.|Spiders and scorpions are arachnids; this shelf also includes their more distant cousins, horseshoe crabs.|These animals are chelicerates, a branch of arthropods with chelicerae instead of the jaws called mandibles.',
    'Look for feet, claws, or tiny mouth pincers.|Look for four pairs of walking legs on spiders and scorpions, and no antennae.|A horseshoe crab’s shell hides its many limbs. The first small paired appendages near the mouth are a better clue to its relatives than its shape.',
    'These relatives have no pair of feelers.|They share paired structures called chelicerae close to the mouth.|Chelicerae are modified for different tasks across the group: spider chelicerae bear fangs, while a horseshoe crab uses its small pincers to handle food.',
    'A horseshoe crab is not a true crab.|The horseshoe crab is more closely related to spiders and scorpions than to true crabs.|Despite its common name, the horseshoe crab lacks crustacean antennae and has the chelicerae characteristic of its branch.',
    'What might a horseshoe crab hide underneath?|Which body parts make better clues than the word crab?|Why might counting walking legs work for spiders and scorpions but not for their whole wider group?',
    'arachnid:The group that includes spiders, scorpions and ticks.|appendage:A part attached to the body, such as a leg.|chelicera:One of a pair of food-handling parts near the mouth.|chelicerate:An arthropod from the branch with chelicerae.');

  add('animals/invertebrates/arthropods/crabs-and-relatives', 'Crabs and Relatives', '🦞', 'pill-bug', 'spiders-and-scorpions insects', 'arth pill',
    'Crabs and their relatives come in many shapes.|This shelf covers crustaceans such as crabs, shrimp, krill, barnacles and pill bugs.|The crustaceans here include decapods, isopods, barnacles and other groups whose adult forms can look surprisingly different.',
    'Look for a hard coat and jointed legs.|Many have obvious feelers and legs; some, such as barnacles, hide their moving parts inside hard plates.|Many crustaceans have two pairs of antennae at some stage, even if these are not easy to pick out in the adult.',
    'These animals all have a jointed outer skeleton.|Because they have external skeletons, they must molt as they grow.|Crustacean appendages can specialize for feeding, swimming, walking or sensing, so the same basic arrangement serves different jobs.',
    'A garden pill bug is a crustacean.|Pill bugs live on land but need moist hiding places so their breathing structures do not dry out.|Pill bugs are land-dwelling isopods, retaining a need for moisture that helps explain why they often shelter under logs and stones.',
    'Why might pill bugs hide under damp logs?|Which similarities might you notice between a pill bug and a shrimp?|What would you look for in a barnacle larva to recognize it as a crustacean?',
    'crustacean:An arthropod from the groups that include crabs and shrimp.|molt:Shed an old outer covering as the body grows.|isopod:A group of crustaceans that includes pill bugs.|larva:A young animal whose body differs from the adult’s.');

  add('animals/invertebrates/arthropods/centipedes-and-millipedes', 'Centipedes and Millipedes', '🐛', 'giant-african-millipede', 'insects crabs-and-relatives', 'arth',
    'Centipedes and millipedes have many leg pairs.|Centipedes and millipedes are two groups of many-legged arthropods called myriapods.|Myriapods include predatory centipedes and mostly detritus-eating millipedes, along with several less familiar groups.',
    'Look for legs along the long body.|On most sections, centipedes have one leg pair, while millipedes have two pairs per visible double segment.|Centipedes often have flatter bodies and outward-pointing legs; compare the arrangement of leg pairs for a more reliable clue.',
    'They have rows of repeated body parts.|Their bodies have many segments behind a distinct head with antennae.|Repeated segments create a long body plan, but the segments are modified differently in the two groups.',
    'A millipede segment can carry four legs.|Two segments join to form most of the visible rings in a millipede’s trunk.|Most millipede trunk rings are diplosegments, which usually carry two pairs of legs; several rings near the head are exceptions.',
    'How do all those feet move together?|How could the leg arrangement help separate a centipede from a millipede?|How would you check whether one apparent ring represents one body segment or two?',
    'leg pair:Two legs that grow opposite each other.|segment:One of the repeating sections of a body.|myriapod:An arthropod from the many-legged group.|diplosegment:A visible millipede ring formed from two joined segments.');

  add('animals/invertebrates/mollusks', 'Mollusks', '🐙', 'common-octopus', 'arthropods jellyfish-anemones-and-corals', 'mollusk',
    'Mollusks have soft bodies, sometimes inside shells.|Clams, snails, slugs, squids and octopuses make up some of the best-known mollusk groups.|Mollusks share a body plan that typically includes a mantle, a muscular foot and a mass containing internal organs.',
    'Look for a soft foot or arms.|A snail glides on a muscular foot, while a clam can use its foot to dig.|The foot has been modified dramatically across mollusks: in cephalopods, it contributes to the arms and the funnel used for jet propulsion.',
    'Their bodies have a special layer called a mantle.|The mantle covers part of the body and can build a shell if the mollusk has one.|A fold of the mantle encloses a cavity that can house gills or other structures for gas exchange.',
    'An octopus is related to a garden snail.|An octopus and a snail modify similar body parts in very different ways.|Tracing corresponding structures, not overall shape, reveals what a shell-less octopus shares with a snail.',
    'What would a shell help you do?|What might an octopus gain by lacking a bulky shell?|Which body structures would you trace to connect a snail with an octopus?',
    'mantle:The layer of a mollusk’s body that can make a shell.|foot:A strong muscle a mollusk can use to move.|cephalopod:A mollusk from the group that includes squid and octopuses.|mantle cavity:A space inside a fold of the mantle.');

  add('animals/invertebrates/jellyfish-anemones-and-corals', 'Jellyfish, Anemones and Corals', '🪸', 'staghorn-coral', 'sponges mollusks', 'coral coralReef',
    'Jellies, anemones, and corals are related animals.|These animals are cnidarians, a group that includes anchored polyps, drifting jellies and groups of animals joined together.|Cnidarians share specialized stinging cells. A jellyfish’s umbrella-shaped form is one body plan; an anemone or coral polyp shows another.',
    'Look for tentacles waving near a mouth.|A jelly’s tentacles often trail below its bell, while an anemone’s point out from a central mouth.|Look at the living tissue of a coral, not just a bare skeleton: the rings of tentacles can be tiny.',
    'They have special cells that can sting.|Their stinging cells can fire tiny threads to catch food or defend the animal.|A cnidocyte contains a capsule that can evert a fine thread quickly when triggered.',
    'A single coral branch can hold many animals.|Many coral species grow as colonies of connected animals called polyps.|Reef-building coral polyps can deposit calcium carbonate beneath their tissue, adding skeleton as the colony grows.',
    'How could a coral catch food without chasing it?|What would tell you that a coral branch holds more than one animal?|How would you distinguish the living part of a coral colony from the structure it built?',
    'tentacle:A bendy body part often used to sense or catch food.|polyp:A tube-shaped animal form with a mouth and tentacles.|colony:A group of organisms living closely joined together.|cnidocyte:A specialized cell that fires a tiny thread.');

  add('animals/invertebrates/sea-stars-and-urchins', 'Sea Stars and Urchins', '⭐', 'sea-star', 'jellyfish-anemones-and-corals mollusks', 'echino',
    'Sea stars and urchins are ocean relatives.|Echinoderms include sea stars, urchins, brittle stars, sand dollars and sea cucumbers.|Echinoderms are marine invertebrates with a mineralized internal skeleton and a water vascular system.',
    'Look for arms or rows of tiny feet.|Many adult echinoderms have a pattern in five parts, even if the arms are short or absent.|A sea cucumber’s outline can hide the five-part organization; rows of tube feet offer a better clue.',
    'Their bodies have small hard pieces inside.|Most use fluid-driven tube feet for moving, holding on or gathering food.|The water vascular system moves fluid and works with muscles to control tube feet; the skeleton is made of small plates or pieces.',
    'A sea star can have more than five arms.|Five is common, but some kinds of sea stars grow many more arms.|The sunflower sea star can grow well over five arms, so five-part ancestry is not a rule for counting the arms of every adult.',
    'How could a sea star walk without knees?|Where would you look for tube feet on a sea star?|How might fluid-driven feet and an internal skeleton work together on a wave-washed rock?',
    'tube foot:A small, fluid-controlled limb of an echinoderm.|echinoderm:An ocean animal from the group that includes sea stars.|symmetry:A pattern of similar parts arranged around a line or center.|water vascular system:A network of channels that operates the tube feet.');

  add('animals/invertebrates/sponges', 'Sponges', '🫧', 'barrel-sponge', 'jellyfish-anemones-and-corals invertebrates', 'sponge',
    'Sponges are animals that filter their food.|Sponges live attached to surfaces and draw in water containing tiny food particles.|Sponges are poriferans: their bodies contain plumbing-like passages, but lack the organs found in many other animals.',
    'Look for tiny holes and larger openings.|A barrel sponge has a large opening at the top where water can leave.|The shapes vary, but the flow pattern is useful: many small entry pores feed a system of chambers with one or more larger exits.',
    'Water flows through many holes in them.|Feeding cells catch particles as water moves past them.|Collar cells have a ring of tiny projections that traps particles while a beating flagellum helps create water flow.',
    'A sponge can feed without a mouth.|Food is caught by cells inside the sponge, not swallowed through a mouth.|Sponges digest captured food inside individual cells, in contrast to animals with a digestive cavity.',
    'What might drift into a sponge today?|Why would a sponge need water to keep moving?|Where would you predict most food particles are trapped in a sponge’s water-carrying passages?',
    'pore:A small opening.|filter:Remove some things from water as it passes through.|collar cell:A sponge cell that moves water and catches food.|flagellum:A slender part that can beat to move nearby water.');

  const mammalPath = 'animals/vertebrates/mammals/';
  const mammalRows = [
    ['whales-and-dolphins', 'Whales and Dolphins', '🐋', 'humpback-whale', 'sharks-and-rays seals-and-sea-lions', 'whales humpback', 'Whales and dolphins are mammals that swim.|Look for a tail that moves up and down.|They surface to breathe air through blowholes.|Some humpbacks blow bubbles to gather fish.|Why might a whale swim with a partner?', 'blowhole:An opening a whale breathes through.|fluke:One half of a whale’s tail.'],
    ['whales-and-dolphins/ocean-dolphins', 'Ocean Dolphins', '🐬', 'orca', 'river-dolphins porpoises', 'bottlenose whales', 'Ocean dolphins are toothed whales of the seas.|Look for a curved fin above the water.|They breathe air and feed their young milk.|An orca belongs to the dolphin family.|What might dolphins hear beneath the waves?', 'dorsal fin:A fin on an animal’s back.|pod:A group of dolphins or whales.'],
    ['whales-and-dolphins/river-dolphins', 'River Dolphins', '🐬', 'amazon-river-dolphin', 'ocean-dolphins porpoises', 'river whales', 'River dolphins live mainly in fresh water.|Look for a long snout above the water.|These hunters can find food using echoes.|Some swim between trees when forests flood.|How could a dolphin find fish without seeing?', 'echo:A sound that bounces back.|flood:Water spreading over land that is normally dry.'],
    ['whales-and-dolphins/porpoises', 'Porpoises', '🐬', 'harbor-porpoise', 'ocean-dolphins river-dolphins', 'porpoise whales', 'Porpoises are small relatives of many dolphins.|Look for a rounded head without a beak.|They catch prey and surface for air.|Porpoise teeth are flat instead of pointy.|Could two animals look alike but eat differently?', 'prey:An animal hunted for food.|surface:Come up to the top of the water.'],
    ['whales-and-dolphins/baleen-whales', 'Baleen Whales', '🐋', 'blue-whale', 'toothed-whales beaked-whales', 'whales humpback', 'Baleen whales strain food from the sea.|Imagine fringes hanging from the upper mouth.|They feed using plates called baleen, not teeth.|A blue whale eats tiny animals called krill.|What could slip through the whale’s filter?', 'baleen:Fringed plates that hang inside some whales’ mouths.|krill:Small sea animals related to shrimp.'],
    ['whales-and-dolphins/toothed-whales', 'Toothed Whales', '🐳', 'sperm-whale', 'baleen-whales beaked-whales', 'sperm whales', 'These whales have teeth to catch food.|Compare a sperm whale and a beluga.|They sense nearby things by making clicks.|A sperm whale can hunt far beneath sunlight.|What could a click bouncing back tell you?', 'click:A short, sharp sound.|echolocation:Finding things by listening for returning sounds.'],
    ['whales-and-dolphins/beaked-whales', 'Beaked Whales', '🐳', 'bairds-beaked-whale', 'toothed-whales baleen-whales', 'beaked whales', 'Beaked whales spend long periods diving underwater.|Look for a slim snout and small fin.|They can hunt squid in deep water.|Some adults have only a few visible teeth.|What makes a deep diver hard to study?', 'snout:The part of a head that sticks forward.|dive:Move from the surface down into water.'],
    ['seals-and-sea-lions', 'Seals and Sea Lions', '🦭', 'harp-seal', 'whales-and-dolphins ocean-mammals', 'seals walrus', 'These mammals swim and rest out of water.|Look for four wide flippers and whiskers.|They breathe air and feed their young milk.|A walrus can rest floating in water.|How do flippers help on land and water?', 'flipper:A broad limb used for swimming.|whisker:A sensitive hair that helps feel things nearby.'],
    ['seals-and-sea-lions/true-seals', 'True Seals', '🦭', 'harbor-seal', 'fur-seals sea-lions-and-walrus', 'trueSeal seals', 'True seals have no ears sticking out.|Look for tiny earholes behind their eyes.|They cannot turn their back flippers underneath.|A true seal can scoot on its belly.|What helps a seal swim better than walk?', 'earhole:An opening leading to the inner parts of an ear.|scoot:Move with short pushes.'],
    ['seals-and-sea-lions/fur-seals', 'Fur Seals', '🦭', 'northern-fur-seal', 'true-seals sea-lions-and-walrus', 'furSeal seals', 'Fur seals are seals with thick underfur.|Look for a small ear flap sticking out.|They turn their back flippers under themselves.|Northern fur seals can spend months at sea.|When might thick fur be especially useful?', 'underfur:Short, fine hairs beneath longer hairs.|ear flap:The part of the outer ear that sticks out.'],
    ['seals-and-sea-lions/sea-lions-and-walrus', 'Sea Lions and Walrus', '🦭', 'california-sea-lion', 'fur-seals true-seals', 'seals walrus', 'These flippered mammals swim and haul out.|Look for ear flaps or long walrus tusks.|These swimmers can turn their hind flippers forward.|A walrus uses whiskers to find clams.|How could whiskers help in murky water?', 'tusk:A long tooth that sticks outside the mouth.|haul out:Leave the water to rest on land or ice.'],
    ['big-cats', 'Big Cats', '🐆', 'lion', 'forest-mammals bears', 'cats mammal', 'These cats are hunters with powerful bodies.|Look for whiskers, padded feet and strong teeth.|Their eyes face forward to judge distance.|Each tiger has its own stripe pattern.|Where would stripes make a tiger harder to see?', 'stripe:A long, narrow mark of a different color.|predator:An animal that hunts animals for food.'],
    ['bears', 'Bears', '🐻', 'brown-bear', 'big-cats forest-mammals', 'bears mammal', 'Bears are sturdy mammals with strong paws.|Look for rounded ears and a short tail.|Bears can walk with their heels down.|A polar bear has dark skin under its fur.|Why might white fur help near sea ice?', 'paw:An animal’s padded foot.|heel:The back part of a foot.'],
    ['grassland-giants', 'Grassland Giants', '🦏', 'white-rhinoceros', 'forest-mammals desert-mammals', 'rhino mammal', 'These large mammals often roam open ground.|Look for big bodies in grassy places.|Their size helps shape the land around them.|A rhino horn is not made of bone.|What could a heavy animal change by walking?', 'grassland:A place where grasses cover much of the ground.|graze:Feed on grass and other low plants.'],
    ['pouch-mammals', 'Pouch Mammals', '🦘', 'common-wombat', 'egg-laying-mammals mammals', 'wombat mammal', 'These mammals give birth to very tiny young.|Look for babies riding in a pouch.|Their young grow while drinking their mother’s milk.|A wombat’s pouch opens toward its back.|Why might that pouch stay cleaner while digging?', 'pouch:A pocket of skin that shelters some young mammals.|marsupial:A mammal whose tiny newborn continues growing attached to a teat.'],
    ['forest-mammals', 'Forest Mammals', '🦊', 'red-fox', 'grassland-giants big-cats', 'wolf mammal', 'These mammals can make homes near trees.|Look for tracks, climbing claws, or hiding places.|Forests offer these animals both food and shelter.|Some wolves hunt in wooded places and grasslands.|What might tracks show after a snowfall?', 'tracks:Marks left where feet passed.|shelter:A place that gives cover or protection.'],
    ['ocean-mammals', 'Ocean Mammals', '🌊', 'dugong', 'whales-and-dolphins seals-and-sea-lions', 'dugong seals', 'These mammals live in or near seawater.|Look for animals rising to breathe at the surface.|They rely on water to find their food.|Dugongs eat plants that grow beneath the sea.|How could you tell where a dugong ate?', 'surface:The top of a body of water.|seagrass:A flowering plant that grows underwater in the sea.'],
    ['desert-mammals', 'Desert Mammals', '🌵', 'meerkat', 'grassland-giants forest-mammals', 'meerkat mammal', 'These mammals make homes in dry places.|Look for shade or holes in the ground.|Their bodies or habits suit places with little rain.|A meerkat can watch while its neighbors eat.|Where would you hide from a hot sun?', 'burrow:A hole or tunnel used by an animal.|sentinel:An animal keeping watch for danger.'],
    ['egg-laying-mammals', 'Egg-Laying Mammals', '🥚', 'platypus', 'pouch-mammals mammals', 'platypus mammal', 'A few kinds of mammals lay eggs.|Look for a platypus or spiny echidna.|Their hatchlings drink milk after leaving the egg.|A platypus can sense tiny electric signals.|How might that sense help in muddy water?', 'hatch:Come out of an egg.|bill:The broad mouth part of a platypus.'],
    ['pets-and-farm-animals', 'Pets and Farm Animals', '🐕', 'dog', 'forest-mammals people-and-history', 'domestic mammal', 'People often care for these familiar mammals.|Compare their feet, coats, and ways of eating.|People have bred these animals over many generations.|Dogs and wolves share ancestors from long ago.|Why might people favor different traits in dogs?', 'breed:A group with traits passed down by parents.|trait:A feature of a living thing.']
  ];

  const otherRows = [
    ['plants', 'Plants', '🌿', 'plants-make-food', 'animals biology', 'plant organs', 'Plants are living things like ferns and trees.|Look for leaves, stems, roots, or small shoots.|Most plants use light to make sugars.|Ferns can start growing from tiny spores.|Why might a plant spread its leaves wide?', 'leaf:A plant part that often catches light.|spore:A tiny part that can grow into a new stage of a plant.'],
    ['plants/growing', 'Seeds and Growing', '🌱', 'seeds', 'plant-parts flowers-and-fruit', 'growth organs', 'A seed can grow into a plant.|Look for a little root breaking out first.|Young plants need water and the right conditions.|Some seeds wait years before they sprout.|Why might waiting help a seed grow later?', 'seed:A package containing a young plant and a protective coat.|sprout:Start to grow from a seed or plant part.'],
    ['plants/plant-parts', 'Plant Parts at Work', '🍃', 'plants-make-food', 'growing kinds-of-plants', 'organs plant', 'Plant parts carry out different jobs together.|Trace water from a root toward a leaf.|These pages show how plants use their parts.|Water vapor can leave through tiny leaf openings.|How might a plant save water on sunny days?', 'root:A part that anchors a plant and often takes in water.|vapor:Water in the form of a gas.'],
    ['plants/flowers-and-fruit', 'Flowers, Fruit and New Plants', '🌼', 'pollination', 'growing insects', 'flower growth', 'Plants can make new plants in several ways.|Look for pollen, fruit, seeds, or new shoots.|These pages show ways plants make new generations.|A fruit can grow where a flower was.|How might a seed travel past its parent?', 'pollen:Tiny grains that help a seed plant reproduce.|fruit:The part of a flowering plant that usually holds its seeds.'],
    ['plants/kinds-of-plants', 'Kinds of Plants', '🌵', 'ferns', 'plant-parts plants-and-people', 'plant organs', 'Plants come in many sizes and shapes.|Compare moss, a fern, and a tall tree.|Their parts help them live in different places.|A tree fern grows tall without making wood like oak.|What could help a plant live near seawater?', 'fern:A plant that makes spores instead of seeds.|moss:A small plant that lacks true roots.'],
    ['plants/plants-and-people', 'Plants and People', '🌾', 'cotton', 'kinds-of-plants technology', 'crops organs', 'People grow plants for many daily needs.|Look for plants in clothes, meals, and paper.|Each page follows a plant part people use.|Cotton fibers grow right from the seed coat.|Which plant part could help make a shirt?', 'fiber:A thin strand of material.|crop:A plant grown for food or other uses.'],
    ['science', 'Science', '🔎', 'shadows', 'our-world people-and-history', 'life physics', 'Science tests ideas about how things work.|Look for patterns you can check more than once.|These branches use clues to explain what happens.|An answer in science can raise new questions.|What could you check with a simple test?', 'pattern:Something that happens in a repeating or regular way.|test:Check what happens under chosen conditions.'],
    ['science/biology', 'Biology', '🔬', 'plants-make-food', 'chemistry animals', 'life trees', 'Biology is the study of living things.|Look at what grows, feeds, or changes over time.|These pages connect living things with their surroundings.|Life can fit inside just one tiny cell.|What might a leaf share with your skin?', 'cell:A tiny unit that makes up living things.|organism:One living thing.'],
    ['science/chemistry', 'Chemistry', '🧪', 'what-is-matter', 'physics biology', 'chemistry', 'Chemistry explores what things are made of.|Look for mixing, melting, or changing materials.|These pages trace how tiny particles behave.|Air is a mixture even though it looks empty.|Where might a solid hide in a liquid?', 'matter:Anything with mass that takes up space.|mixture:Two or more substances combined without joining chemically.'],
    ['science/physics', 'Physics', '🧲', 'pushes-and-pulls', 'chemistry technology', 'physics', 'Physics explores motion, forces, energy, and more.|Watch what moves, shines, warms, or makes sounds.|These pages show patterns we can measure.|Moving things can keep going without a push.|Why does a rolling ball slow down outside?', 'force:A push or a pull.|motion:A change in position.'],
    ['science/earth-science', 'Earth Science', '🪨', 'the-water-cycle', 'space dinosaurs-and-fossils', 'earth nasa', 'Earth science explores our changing home planet.|Look for clues in weather, water, and rocks.|These pages trace changes above and below ground.|Water can travel underground between grains of rock.|Where could a drop of rain go next?', 'erosion:The movement of worn material by water, wind, ice or gravity.|groundwater:Water in spaces and cracks below ground.'],
    ['science/space', 'Space', '🪐', 'the-moon', 'earth-science technology', 'nasa moon', 'Space is the region beyond Earth’s atmosphere.|Look for patterns in the Sun and Moon.|These pages explore worlds, light, and motion.|The Moon shines by reflecting light from the Sun.|Why does the Moon look different tomorrow night?', 'orbit:The path one object follows around another in space.|reflect:Send light back after it hits a surface.'],
    ['science/dinosaurs-and-fossils', 'Dinosaurs and Fossils', '🦴', 'what-was-a-dinosaur', 'birds earth-science', 'fossil dinos fossilClues', 'Fossils help us explore life long ago. Meet dinosaurs in groups and see how they differ.|Look for bones, shells, and tracks in rock.|Bones can show how dinosaurs were related.|Birds are the branch of dinosaurs still alive.|What could one footprint tell you about walking?', 'fossil:An old body part or mark left by life.|relative:A living thing with shared ancestors.'],
    ['science/technology', 'Technology', '⚙️', 'what-is-technology', 'physics history', 'tech physics', 'Technology includes tools people make to help.|Look for designs that make some job easier.|People test and improve tools as needs change.|The Web first helped scientists share their work.|What tool could make a daily job easier?', 'design:A plan for making something that does a job.|prototype:An early model used to try an idea.'],
    ['my-body-and-feelings', 'My Body and Feelings', '💛', 'the-heart', 'biology our-world', 'body feelings', 'Learn what your body and feelings do.|Notice what changes when you run or rest.|These pages help you understand and care for yourself.|Your heart keeps beating while you are asleep.|What changes when you stop after running?', 'body system:Parts working together to do a job in the body.|feeling:An emotion you experience.'],
    ['my-body-and-feelings/body-systems', 'Body Systems', '🫀', 'bones', 'biology food-rest-and-movement', 'body bones', 'Body systems are parts that do jobs together.|Trace what happens when you take a breath.|Each system changes or moves something you need.|Some bones make new blood cells inside them.|Which systems help when you climb a step?', 'organ:A body part that does particular jobs.|marrow:Soft material inside many bones.'],
    ['my-body-and-feelings/food-rest-and-movement', 'Food, Rest and Movement', '🍎', 'sleep-and-rest', 'body-systems daily-care', 'sleep body', 'Food, rest, and movement support growing bodies.|Notice how you feel after sleep or play.|These pages show ways your body meets its needs.|Your brain stays active while you sleep.|What signals tell you that you need rest?', 'nutrient:Part of food a body uses to work or grow.|sleep cycle:A repeating set of sleep stages.'],
    ['my-body-and-feelings/daily-care', 'Daily Care', '🫧', 'washing-hands', 'safety food-rest-and-movement', 'hands body', 'Small daily habits help care for bodies.|Look at what soap and clean water do.|These pages explain how ordinary habits protect us.|Germs can travel between hands and shared things.|When might clean hands help someone else?', 'germ:A tiny organism or virus that can cause illness.|habit:An action done regularly.'],
    ['my-body-and-feelings/safety', 'Safety and Trusted Help', '🛟', 'home-fire-safety', 'daily-care places-and-communities', 'safety', 'Safety means making plans that reduce harm.|Find out how trusted adults can help you.|These pages show how plans and helpers matter.|A fire plan can use two different exits.|Where could everyone meet after getting outside?', 'exit:A way out of a place.|meeting place:A spot where people agree to find each other.'],
    ['my-body-and-feelings/feelings', 'Feelings and Friendship', '🤝', 'naming-feelings', 'body-systems places-and-communities', 'feelings', 'Feelings help us notice what matters to us.|Look for clues in faces, voices, and actions.|These pages connect naming feelings with understanding people.|The same face can go with different feelings.|How could you check what someone else feels?', 'emotion:A feeling such as joy, sadness or worry.|clue:A detail that can help explain something.'],
    ['people-and-history', 'People and History', '📜', 'wedge-shaped-writing', 'our-world science', 'history writing', 'Explore people’s lives and how things changed.|Look at tools, pictures, buildings, and stories.|These pages connect people with places and times.|Some early writing kept track of goods.|What could a broken pot tell about someone?', 'record:Something that keeps information about what happened.|past:Time that has already happened.'],
    ['people-and-history/history', 'History', '🏺', 'between-two-rivers', 'people places-and-communities', 'history writing', 'History explores what people did long ago.|Look for clues in records and everyday objects.|These pages connect changes with choices people made.|Clay tablets once held lists of goods.|What would an old list leave out?', 'artifact:An object made or changed by people.|record:Something that keeps information about what happened.'],
    ['people-and-history/people', 'People', '🧑‍🎨', 'katherine-johnson', 'history arts-and-music', 'people history', 'Meet people who changed or explored their worlds.|Look for what each person noticed and tried.|Each story connects someone’s choices with their time.|Katherine Johnson checked numbers for an astronaut’s trip.|Who else might have helped make a discovery?', 'biography:The story of someone’s life.|contribution:Something someone adds to help a larger effort.'],
    ['our-world', 'Our World', '🌍', 'maps', 'people-and-history earth-science', 'maps culture arts', 'Explore how people live, travel, and create.|Look for maps, gatherings, music, and useful places.|These pages show ways people share a world.|Maps can show things we cannot see directly.|What would you put on a neighborhood map?', 'community:People connected by a place or something they share.|map:A picture showing where things are.'],
    ['our-world/places-and-communities', 'Places and Communities', '🗺️', 'maps', 'celebrations-and-cultures history', 'maps', 'Places are homes to many different communities.|Look for routes, landmarks, and places people share.|These pages explore how people get things done together.|Two maps can show the same place differently.|Who might need a different map from yours?', 'landmark:A place or object useful for finding your way.|scale:How far a distance on a map stands for in real life.'],
    ['our-world/celebrations-and-cultures', 'Celebrations and Cultures', '🏮', 'lunar-new-year', 'arts-and-music history', 'culture', 'Celebrations show what different groups remember or value.|Notice foods, words, lights, or times of year.|These pages look at customs people share and adapt.|Lunar New Year falls on different dates across years.|How might two families celebrate in different ways?', 'custom:A way of doing something shared by a group.|calendar:A system for keeping track of days and years.'],
    ['our-world/arts-and-music', 'Arts and Music', '🎨', 'rhythm', 'celebrations-and-cultures physics', 'arts', 'Artists share ideas with marks, sounds, and movement.|Look for patterns you can see or hear.|These pages explore how choices change what art does.|One carved block can make many prints.|How could you change a rhythm without losing it?', 'rhythm:A pattern of sounds or movements in time.|print:A picture made by transferring a mark onto a surface.']
  ];

  const depth = {
    'whales-and-dolphins': [
      'Cetaceans are air-breathing mammals that spend their lives in water.|Cetacea includes the baleen whales and the toothed whales; dolphins and porpoises belong inside the toothed branch.',
      'Watch how a whale moves its tail up and down, unlike most fish.|Horizontal flukes and blowholes at the top of the head are clues to cetacean anatomy and its aquatic adaptations.',
      'Whales and dolphins have flippers for steering and a strong tail for pushing through water.|A cetacean’s forelimb contains many of the same bones as your arm, even though its shape and function have changed.',
      'Some humpbacks blow a ring of bubbles that helps bunch up prey before they gulp it.|Bubble-net feeding often involves coordinated movements. Humpback populations differ in which hunting behaviors are common.',
      'Which body parts do you notice when a whale comes up to breathe?|How could researchers distinguish whales copying a feeding trick from whales discovering it independently?',
      'cetacean:A whale, dolphin or porpoise.|forelimb:One of the front limbs of a vertebrate.'
    ],
    'ocean-dolphins': [
      'Most members of the ocean dolphin family live in salt water, from coastal bays to the open sea.|Ocean dolphins are delphinids. Their family includes the big-bodied orca as well as relatively small dolphins.',
      'Many have a curved fin on the back, but the fin can be small or absent in some relatives.|Compare the shape of the head and fins and the pattern of markings. The common name alone is a poor identification tool.',
      'Ocean dolphins use clicks and returning echoes to learn about things around them.|Outgoing clicks and incoming echoes give dolphins information about nearby objects, while other calls can carry social information.',
      'The orca is the largest member of the ocean dolphin family.|Different orca populations favor different prey: some mainly eat fish, while others often hunt marine mammals.',
      'Why might a dolphin benefit from listening as well as looking?|How could you tell whether a call was used to navigate or to communicate with another dolphin?',
      'delphinid:A member of the ocean dolphin family.|population:Members of one kind living in the same area or group.'
    ],
    'river-dolphins': [
      'The river dolphins on this shelf belong to several groups of toothed whales associated with rivers.|River dolphin is a habitat-based label, not the name of a single family; separate cetacean lineages adapted to rivers.',
      'Compare the long jaws and small eyes, keeping in mind that river dolphin shapes vary.|In the Amazon species, a flexible neck helps the dolphin turn its head and maneuver around obstacles in flooded habitats.',
      'Clicks and echoes can help these dolphins find prey when water is cloudy.|Echolocation is especially useful where silt limits visibility, although visibility and the amount of clutter change with habitat.',
      'Amazon river dolphins may move into seasonally flooded forests to feed.|Flooded forest gives fish access to new habitat and can let predators such as Amazon dolphins follow them between trees.',
      'What would change for a dolphin when a flooded forest dried out again?|How could you test whether an animal’s clicks change between open channels and flooded forest?',
      'silt:Tiny grains that water can carry.|echolocation:Finding things by listening for returning sounds.'
    ],
    porpoises: [
      'Porpoises form their own family within the toothed whales.|Porpoises belong to Phocoenidae, a different family from ocean dolphins despite their broad outward resemblance.',
      'The harbor porpoise has a short rounded head and a small triangular fin on its back.|A triangular dorsal fin helps identify the harbor porpoise, but fin shape varies in the family; finless porpoises lack a true dorsal fin.',
      'Porpoises use special sounds and returning echoes to find prey.|Harbor porpoises emit narrow-band, high-frequency clicks. Underwater microphones can detect them even when the animals are hard to see.',
      'A porpoise has spade-shaped teeth rather than the cone-shaped teeth typical of dolphins.|A porpoise tooth is flattened from side to side; teeth can distinguish these families when body silhouettes are deceptively similar.',
      'If you saw only a fin, what else could you wait to notice?|What might cause a survey based on sightings alone to underestimate the number of harbor porpoises?',
      'dorsal fin:A fin on an animal’s back.|frequency:The number of times something vibrates in a given time.'
    ],
    'baleen-whales': [
      'Baleen whales feed by trapping prey from mouthfuls of sea water.|Living baleen whales belong to Mysticeti, a lineage that feeds with flexible plates growing from the upper jaw instead of adult teeth.',
      'Baleen looks like overlapping plates with frayed edges inside the mouth.|The plates hang in rows, and their fibrous fringes form a mat that blocks prey as water leaves the mouth.',
      'Some scoop up prey in a rush, while others skim steadily through prey-rich water.|Baleen structure and feeding methods vary together: a right whale swims with its mouth open, while a rorqual can engulf a large volume of water.',
      'A blue whale gets much of its food from small, shrimp-like krill despite its enormous size.|Dense patches can concentrate enough krill for a single gulp to bring in substantial food, even though each item is tiny.',
      'Why would widely scattered food be harder for a blue whale to collect?|How might you compare two feeding styles when prey occur in clumps instead of an even layer?',
      'skim:Move through or along a surface while gathering something.|keratin:A tough substance that helps make baleen, hair and nails.'
    ],
    'toothed-whales': [
      'Sperm whales, belugas and their relatives belong with dolphins and porpoises in the toothed whale group.|This shelf presents several toothed whales separately from the dolphin, porpoise and beaked whale shelves; all are odontocetes.',
      'Compare heads shaped like blocks, domes or blunt cones.|Toothed whales usually have a single outside blowhole. The air passages inside the head also play a part in making and directing sound.',
      'Clicks bounce off objects or prey and return as echoes.|Delays between clicks and echoes give information about distance, while other properties of the echo can help distinguish targets.',
      'A sperm whale can dive hundreds of meters to find prey such as squid.|A sperm whale’s feeding dives reach dark depths where seeing prey is difficult, making acoustic information particularly valuable.',
      'How would echoes from a near fish differ from those from a distant fish?|What would make a click recording good evidence of a feeding attempt rather than simple travel?',
      'odontocete:A member of the toothed whale branch.|acoustic:Having to do with sound.'
    ],
    'beaked-whales': [
      'Beaked whales form a family of toothed whales known for some very deep dives.|Beaked whales are ziphiids, many of which spend only brief periods at the surface between foraging dives.',
      'Look for a small fin far back on the body and a narrow beak on many species.|The location and shape of the few erupted teeth in adult males can separate some species whose bodies look alike.',
      'Beaked whales search underwater for squid and fish and can draw prey into the mouth using suction.|Many beaked whales have few functional teeth; suction feeding helps explain how they catch prey without tooth rows.',
      'In some species only the adult males have teeth that stick out through the gums.|In many ziphiids, the most conspicuous mature male teeth are associated with fighting rather than prey capture.',
      'If a whale leaves few clues at the surface, where else could scientists look?|What might a tag measuring time and depth reveal that an observer from a boat could not?',
      'suction:Drawing something in as pressure falls.|ziphiid:A whale belonging to the beaked whale family.'
    ],
    'seals-and-sea-lions': [
      'Seals, sea lions and walruses are pinnipeds, mammals that have flippers and spend much of their lives in water.|The three living pinniped families are true seals, eared seals and walruses. All have limbs adapted for swimming.',
      'Look for broad flippers, whiskers and a body that can rest on ice or a beach.|Compare what moves during swimming: eared seals mainly push with the front flippers, whereas true seals push chiefly with their hindquarters.',
      'They hunt mostly in water but typically rest or raise young on land or ice.|Water supports body weight during swimming; on land, each group’s limb and hip joints set limits on how it can move.',
      'A walrus can fill throat pouches with air that helps it stay afloat.|Inflatable throat pouches can support a walrus at the surface, even as it rests, without requiring it to keep swimming.',
      'Which body shape would work well on both slippery rocks and in water?|How could comparing swimming motions help separate kinds of pinnipeds that look alike at rest?',
      'pinniped:A mammal from the group containing seals, sea lions and walruses.|propulsion:Movement produced by a push.'
    ],
    'true-seals': [
      'True seals, including harbor and elephant seals, form a family that lacks projecting ear flaps.|True seals are phocids, with hind flippers that extend behind the body and do not rotate beneath it for walking.',
      'Look behind a seal’s eyes for small ear openings and watch how it moves on land.|In water, the side-to-side action of the rear body and hind flippers offers a stronger clue than whether it has spots.',
      'Their rear flippers provide much of the push as they swim.|True seals favor hind-body propulsion. On land they use forelimbs and waves of body movement because they cannot walk on all four flippers.',
      'A seal that moves awkwardly across land can turn and swim with ease in the water.|The same rear-facing limb arrangement that prevents four-limbed walking contributes to an efficient swimming stroke.',
      'How would a seal get up a sandy bank compared with a sea lion?|How could you use video frames to compare the way true seals and sea lions accelerate?',
      'phocid:A member of the true seal family.|hind flipper:One of the paired rear swimming limbs.'
    ],
    'fur-seals': [
      'Fur seals are eared seals related to sea lions and have a dense layer of short fur.|Fur seals and sea lions are both otariids. Dense underfur distinguishes the species called fur seals from the species usually called sea lions.',
      'Look for a small ear flap and long front flippers.|At a distance it can be hard to see the fur; compare the muzzle, flippers and overall shape with known species in that area.',
      'They swim using strong front flippers and can move on all four flippers ashore.|Otariids mainly use the front flippers to generate thrust and can rotate the rear flippers forward to support the body on land.',
      'Northern fur seals can migrate far from their breeding islands and spend months at sea.|Tracking shows that northern fur seals disperse across different parts of the North Pacific after breeding.',
      'Why might a mother fur seal need to return to land while nursing?|How could tracking reveal if age or season affects which feeding areas a fur seal uses?',
      'otariid:A member of the family containing fur seals and sea lions.|migrate:Move regularly between places at different times.'
    ],
    'sea-lions-and-walrus': [
      'This shelf brings together sea lions and walruses, which belong to distinct pinniped families.|Sea lions belong with fur seals in Otariidae; the walrus is the only living member of its separate family.',
      'Sea lions have small ear flaps. Adult walruses are easy to recognize by long tusks.|An outward ear flap signals an otariid. A walrus lacks ear flaps but its paired tusks and dense bristles are distinctive.',
      'Both can bring the rear limbs forward to move their weight on land or ice.|On solid ground the shared ability to bring hind limbs under the body contrasts with the fixed rearward position in true seals.',
      'A walrus uses sensitive whiskers to detect prey on the sea floor.|Walrus whiskers help locate prey buried in soft sediment. A walrus can use suction to draw the soft parts out of a clam.',
      'How would moving onto an ice floe differ from swimming to a beach?|Why might a walrus that searches in dark or cloudy water rely more on touch than on vision?',
      'sediment:Loose material that settles in water or on the ground.|vibrissa:A sensitive whisker; the plural is vibrissae.'
    ],
    'big-cats': [
      'This shelf includes powerful cats such as tigers, lions and leopards.|The everyday term big cat can include cats from different branches, so check evolutionary relationships rather than assuming size defines a family.',
      'Look for body markings, foot pads and whiskers suited to approaching prey quietly.|From a safe view or a photograph, compare rosettes, stripes or spots and the proportions of the head and limbs.',
      'Forward-facing eyes help cats judge distance, and sharp teeth help them feed on prey.|Overlapping visual fields aid depth perception; blade-shaped teeth help slice meat after a catch.',
      'Tiger stripes vary from one animal to another and can help identify individuals.|Researchers can match photos from camera traps using distinctive stripe arrangements instead of capturing tigers to identify them.',
      'When might stripes work better than plain color as camouflage?|What kind of photo would be most useful for recognizing a tiger that has passed before?',
      'camouflage:A feature that makes it harder to notice something.|camera trap:A camera that takes a picture when an animal passes.'
    ],
    bears: [
      'Bears make up a family of sturdy mammals with strong shoulders and clawed feet.|Ursids share a recognizable body plan, but their diets range from mostly plants in giant pandas to mostly animal prey in polar bears.',
      'Compare the rounded ears, short tail and large paws before looking at coat color.|A full-foot track can show five toes and a broad sole; coat color alone is unreliable for identifying some bear species.',
      'Bears can put the entire sole of the foot on the ground when they walk.|Bears are plantigrade: their heels and toes can both contact the ground, unlike animals that move on their toes or hooves.',
      'A polar bear’s pale coat hides dark skin underneath.|A polar bear’s hairs lack pigment; light scattered by its coat makes the whole animal look light.',
      'Why might spreading weight across a large paw matter on snow?|How would you separate the effects of body fat and fur on a polar bear’s heat loss?',
      'ursid:A member of the bear family.|plantigrade:Walking with the whole sole of the foot on the ground.'
    ],
    'grassland-giants': [
      'This shelf groups large mammals that use open or grassy habitats, not one close family of animals.|These species span multiple mammal lineages. Their size and habitats create useful comparisons, even where their ancestry differs.',
      'Look for signs of feeding, such as clipped grass or paths to water.|Compare mouth shapes and footprints; a broad grazing mouth and a pointed browsing lip can suggest different feeding habits.',
      'Large mammals can change plants by feeding on them and by pressing the ground with their weight.|Grazing alters which plants compete well; trampling and paths can move nutrients or change where water collects.',
      'A rhino’s horn is made mostly of keratin, the material in fingernails.|A rhino horn grows from the skin without the bony core found inside the horns of many hoofed mammals.',
      'What different marks might a grazer and a leaf eater leave behind?|What would you measure to see how a large grazer changes its habitat over a season?',
      'browse:Feed on leaves or twigs from a bush or tree.|keratin:A tough substance in structures such as hair and fingernails.'
    ],
    'pouch-mammals': [
      'Marsupials are mammals whose newborns develop for much of their early lives while attached to a teat.|Marsupials usually give birth after a relatively short pregnancy; a substantial part of development takes place during lactation.',
      'A pouch is a useful clue in a kangaroo or wombat, but not all marsupials have one.|Compare how the young are supported after birth: some species have enclosed pouches and others have less protective skin folds or no pouch.',
      'A very small newborn reaches its mother’s teat and stays there as it grows.|Early forelimb development helps a newborn reach the teat, even though much of the body is still immature.',
      'A wombat’s pouch opens toward its rear, away from the dirt its front feet dig up.|The rear-facing opening helps keep out soil during digging; pouch orientation differs among marsupials and reflects more than shared ancestry.',
      'What could make a pouch useful apart from carrying the baby?|How would you compare the way a digging marsupial and a hopping marsupial protect their young?',
      'teat:The part of a mother’s body through which young drink milk.|lactation:Production of milk to feed young.'
    ],
    'forest-mammals': [
      'Forests are useful habitat for these mammals, though some also live in open areas or near people.|Forest mammal is a habitat grouping, not a taxonomic family; different species use the canopy, tree trunks and ground in different ways.',
      'Look for tracks, feeding marks and used trails, rather than expecting to see the animal itself.|Tracks show the size and arrangement of feet, while the spacing of prints can suggest whether the animal walked, ran or hopped.',
      'In forests, animals can find prey, plants, hiding places or sheltered places to raise young.|An animal may use different layers of the forest through the year, switching as food and cover change.',
      'Wolves occupy open habitats as well as wooded ones; having a forest page does not limit where a species lives.|The distribution of gray wolves across different habitats shows why a habitat label is an introduction, not a complete description of a species’ range.',
      'How could tracks in snow tell you which way an animal went?|How would you tell whether fewer sightings mean fewer animals or just thicker cover?',
      'canopy:The upper layer formed by leaves and branches.|range:The area where a kind of animal lives.'
    ],
    'ocean-mammals': [
      'This shelf includes mammals such as dugongs and sea otters that live and feed in coastal waters.|These marine mammals are grouped here by habitat. Sirenians and sea otters belong to different evolutionary branches and have different diets.',
      'Watch how an animal comes up to breathe and where it spends its time feeding.|A dugong’s body and tail suit an entirely aquatic life. A sea otter has recognizable limbs and can use its front paws to hold food.',
      'Living in water changes how these mammals find food, move and keep warm.|Some marine mammals rely on insulating fat; sea otters instead depend heavily on dense fur and keeping it groomed.',
      'A dugong grazes on seagrass, which makes flowers even though it spends its life under water.|Dugong feeding can leave trails in seagrass beds. Those marks give researchers a way to detect grazing without seeing the dugong.',
      'How might you tell the difference between marks made by a grazer and a current?|How could a researcher separate damage by a storm from the regular pattern of a dugong’s feeding trails?',
      'sirenian:A mammal from the group containing dugongs and manatees.|groom:Clean and care for fur or another body covering.'
    ],
    'desert-mammals': [
      'These mammals live where rain is scarce, but not every desert is hot all the time.|This is a habitat grouping. Species can tolerate dry conditions through changes in behavior, body form or water use.',
      'Notice when an animal comes out and where it finds cover at midday.|Activity times can matter as much as body features: the same burrow can provide protection from both daytime heat and nighttime cold.',
      'These mammals need ways to stay within safe temperature and water limits.|Timing and location affect heat gain. Shade reduces incoming sunlight, and burrows can buffer short-term temperature swings.',
      'A meerkat on lookout can call to warn foraging group members of danger.|A sentinel can give feeding group members more time to react to predators; which animal is on watch can change.',
      'How might a shady spot feel different from a burrow?|How would you compare temperature changes at the ground surface and inside a burrow over a day?',
      'forage:Search for food.|buffer:Reduce the size or speed of a change.'
    ],
    'egg-laying-mammals': [
      'Monotremes, the platypus and echidnas, are the living mammals that lay eggs.|Monotremes form a lineage separate from marsupials and placental mammals. They retain egg laying but share milk production and hair with other mammals.',
      'A platypus has a broad bill and webbed feet, while an echidna is spiny and digs for food.|Their outward shapes differ so much that reproduction and anatomical evidence are more useful than a silhouette for recognizing their kinship.',
      'The young hatch from eggs and drink milk that is released onto their mother’s skin.|Monotremes have mammary glands but no nipples. The young take up milk from the skin or fur around the openings.',
      'A platypus uses its bill to pick up weak electric signals made by prey.|Receptors on the platypus bill detect small electrical changes as well as physical movement, useful when it shuts its eyes under water.',
      'What could a platypus notice in the dark that you could not?|How could you separate the effects of water movement and weak electric signals on where a platypus searches?',
      'monotreme:A mammal from the lineage that includes the platypus and echidnas.|receptor:A structure that detects a change, such as pressure or an electric signal.'
    ],
    'pets-and-farm-animals': [
      'These mammals include animals whose ancestors came to live with people over many generations.|Domestication involves inherited changes in a population over time; a tame individual wild animal is not necessarily domesticated.',
      'Compare differences in coats, size or behavior between animals with the same kind of ancestor.|Traits such as body size and coat can vary across breeds, but how an individual behaves also depends on its experience and surroundings.',
      'People have influenced which traits spread by giving some animals more chances to reproduce.|Selecting parents with a trait can increase its frequency in descendants, although not all differences between breeds arise from deliberate choices.',
      'Dogs are related to wolves from ancient populations, not descended from any one breed or modern pet.|Genetic evidence connects dogs to ancient wolf populations. Present-day dogs and wolves have also interbred in some places.',
      'What trait might matter to a person who needs help herding animals?|Why is watching a single animal not enough to work out how much of its behavior was inherited?',
      'domestication:Changes across generations as a population lives with people.|inherited:Passed from parent to offspring through genes.'
    ],
    plants: [
      'Land plants include mosses, ferns, trees and flowering herbs. Most catch sunlight and use it to make sugars.|Land plants trace their ancestry to green algae. Most retain chloroplasts, although some parasitic plants obtain their carbon from hosts instead.',
      'Some plant groups have leaves and roots; others use simpler structures to catch light and hold on to a surface.|Vascular plants have specialized water- and sugar-carrying tissues. Mosses lack the true roots and vascular tissues found in ferns and flowering plants.',
      'Although their forms differ, plants grow and reproduce through recognizable stages.|Land plants alternate between a stage that makes spores and a stage that makes reproductive cells. Which stage is conspicuous differs among groups.',
      'Fern spores grow into a separate small plant stage, rather than growing straight into a large fern.|A fern spore can grow into a tiny gametophyte. A new leafy fern can develop after fertilization on this stage.',
      'How might leaf size affect both light gathering and drying out?|What might explain why different stages of a fern thrive in different parts of the same habitat?',
      'chloroplast:A part of a cell where light energy can help make sugars.|gametophyte:A stage in a plant’s life that makes reproductive cells.'
    ],
    growing: [
      'Seeds contain an embryo that can resume growing when conditions are suitable.|Germination depends on signals and conditions such as water, oxygen and temperature; the necessary mix varies across plants.',
      'Many seeds swell as they take up water. In many kinds, the first visible shoot from the coat is a root.|Comparing time to root emergence can reveal different germination requirements, even for seeds that look alike.',
      'The new roots and leaves take over jobs the seed could not do on its own.|Before light-catching leaves supply enough sugars, seedlings draw on stored oils, proteins or carbohydrates in the seed.',
      'A seed may remain alive but not start growing for a surprisingly long time.|Dormancy keeps some viable seeds from germinating even when conditions seem suitable; changes such as prolonged cold can release it in certain species.',
      'What might happen to a seed that grew just before a long dry spell?|How would you design a fair comparison to tell if cold exposure changes the fraction of seeds that germinate?',
      'embryo:A very young living thing before it is born, hatches or sprouts.|dormancy:A period of little growth, even though the seed or plant is alive.'
    ],
    'plant-parts': [
      'Roots, stems and leaves make a connected system for moving materials and catching light.|In vascular plants, tissues in distinct organs cooperate. Xylem mainly carries water and minerals; phloem distributes sugars and other materials.',
      'Look for veins in a leaf and follow their pattern toward the stem.|A plant section can show repeated bundles of transport tissue, but seeing a bundle does not tell you the direction in which each substance moves.',
      'Roots often take up water; stems connect parts; leaves usually make sugars.|Water evaporating in leaves can pull up a connected column of water in xylem. Sugars can travel from a leaf toward a growing root or fruit through phloem.',
      'Tiny leaf openings let water vapor escape, and the plant can open and close them.|Stomata let carbon dioxide reach the cells that make sugars, but water vapor also escapes. Changes in the opening balance those competing needs.',
      'Why might a plant close its leaf openings when the soil is dry?|If a plant’s leaves stayed closed to the air all day, what would you predict for water loss and sugar production?',
      'xylem:Plant tissue that carries water and dissolved minerals.|stoma:A tiny leaf opening that can open and close; plural stomata.'
    ],
    'flowers-and-fruit': [
      'Many plants make seeds through flowers, and some can grow new plants from a piece such as a stem.|Flowering plants can reproduce through fertilization and seeds. Many can also reproduce without fertilization through vegetative growth.',
      'Follow what happens from a flower opening to a fruit growing, or check for a young plant forming on a runner.|Identify the pollen-producing parts and the part receiving pollen, then trace where the ovules and future seeds develop.',
      'These processes pass plant material on to a new generation.|Pollination moves pollen; fertilization happens later if reproductive cells join. A runner makes a new individual by a different route.',
      'Once a flower is pollinated and fertilized, parts of it can change into a fruit.|Usually a fruit develops from an ovary, but in some fruits other tissue contributes too. A strawberry’s juicy surface mostly comes from tissue beneath its ovaries.',
      'Which features might help a seed move by wind, water or animals?|What evidence would distinguish a seedling from a plant produced by a runner?',
      'pollination:Moving pollen to the structure where it can help seed formation.|vegetative growth:Plant growth from parts such as stems, roots or leaves rather than from seeds.'
    ],
    'kinds-of-plants': [
      'Mosses, ferns and trees show that plants can solve similar problems in different ways.|Some categories name an evolutionary lineage, while a term such as tree describes a form that arose in several lineages.',
      'Compare stiff stems, soft mats and the structures that make seeds or spores.|Reproductive structures can reveal relationships when similar climates favor similar shapes in unrelated plant groups.',
      'Plant features help them gather light, hold water and reproduce in different places.|Broad leaves can capture light in shade, while thickened tissues or narrow leaves may help in dry or salty habitats.',
      'A tree fern stands tall even though its trunk is not built like an oak’s wood.|Tree ferns can support a tall form with tough tissues and a root mantle rather than the layers of secondary wood typical of oaks.',
      'Which plant features might help in a place that floods often?|What would make two similar-looking plant forms evidence of shared ancestry rather than similar habitat pressures?',
      'vascular tissue:Tissue that transports water or other materials through a plant.|secondary growth:Growth that makes a stem or root thicker.'
    ],
    'plants-and-people': [
      'Plants give people food, fibers for fabric and materials such as wood and paper.|Crop products can come from various organs. A material’s structure tells us how to harvest, process and use it.',
      'Examine a meal or object and trace one ingredient back to the part of a plant it came from.|Compare cellulose fibers from seed coats, stems and wood. Fiber length and how fibers bind affect what they are useful for.',
      'People select, grow and process plants for particular qualities.|Crop varieties can differ in useful traits such as fiber length or grain yield. The choices that raise one benefit may trade off against another.',
      'A cotton fiber begins as a single cell growing outward from the seed coat.|Cotton fibers gain length as cells extend, then deposit cellulose in their walls. This thickening contributes to the strength of the fiber.',
      'Why would a cloth maker care about the length of a fiber?|What evidence could you use to decide which plant material makes the strongest paper under the same conditions?',
      'seed coat:The protective covering of a seed.|cellulose:A material in plant cell walls that helps make them strong.'
    ],
    science: [
      'Science uses observations, measurements and experiments to build and check explanations.|Different sciences use different methods, but evidence must be open to checking and explanations must be able to change as new evidence arrives.',
      'Look for a question with an answer you can check by collecting observations.|When an experiment is impractical, compare predictions against measurements collected under known conditions.',
      'These branches compare what an idea predicts with what happens.|Repeated measurements can reduce uncertainty, but they do not fix a mistake shared by every measurement.',
      'Rock layers can test a prediction even though no one can repeat the events that formed them.|Independent traces, such as ages or mineral types, can test a historical explanation without rerunning the event itself.',
      'What could you measure to find out what makes a shadow longer?|Which observations would tell two different explanations apart, and which could fit either one?',
      'prediction:What you expect to happen if an idea is right.|uncertainty:How much room there is for error or doubt.'
    ],
    biology: [
      'Biology studies living things, from cells inside a body to groups that share a habitat.|Biologists link events at different scales: a difference in a molecule can change how a cell works or affect an organism’s survival.',
      'Look for how a living thing gets materials or energy, grows and interacts with its surroundings.|Compare structure and function, such as the way different cell shapes suit transport, protection or movement.',
      'Living things use cells to carry out the processes needed for life.|Cell membranes separate inside from outside, and inherited information helps explain similarities and differences among organisms.',
      'One cell can carry out the jobs an entire organism needs to live.|Unicellular organisms can respond to changes and take in materials without tissues or organ systems. Those extra levels of organization belong to multicellular life.',
      'What jobs would a cell need to do if no other cells could help it?|When would measuring many cells at once hide differences that matter for the whole organism?',
      'membrane:A thin boundary around a cell or some of its parts.|unicellular:Made of just one cell.'
    ],
    chemistry: [
      'Chemistry asks which substances make up matter and how they can combine or change.|Chemists explain material properties by studying composition, particles and their interactions.',
      'Compare mixing with a change that makes a new substance, or follow how water changes form.|Mass and composition help distinguish chemical change from a phase change; an observation such as bubbles is not enough by itself.',
      'The same kinds of particles can behave differently when conditions change.|Particle motion and the attractions among particles help explain differences among solids, liquids and gases.',
      'Air is a mixture of gases, even though it usually looks clear.|The proportions of some gases in air vary with conditions. For example, the fraction of water vapor changes with humidity.',
      'How could you tell that a clear liquid still contains the salt you stirred into it?|What measurements would separate simple mixing from formation of a new compound?',
      'composition:What something is made of and how much of each part it contains.|phase:A form of a substance, such as solid, liquid or gas.'
    ],
    physics: [
      'Physics looks for rules that explain motion, light, sound, heat, electricity and other changes.|Physics uses quantities that can be compared across systems, such as speed, energy and the strength and direction of forces.',
      'Look for a way to measure changes, such as how far something moves in a second.|Choose a reference point and specify the direction. Two observers moving differently can report different speeds without disagreeing about the measurements.',
      'Forces and energy help explain changes in very different situations.|A net force changes velocity; energy can shift among forms without being lost from a closed system that does not exchange energy.',
        'If pushes and pulls balance, a moving object does not have to stop.|Inertia means an object keeps a constant velocity unless a net force acts. Rolling objects usually slow because drag and rolling resistance do act.',
      'How would a ball roll differently on carpet than on a smooth floor?|How could you distinguish air resistance from friction in an experiment about slowing down?',
      'friction:A force that resists surfaces moving past each other.|net force:The combined effect of all forces on something.'
    ],
    'earth-science': [
      'Earth science investigates the air, water and solid ground of our planet.|Earth scientists study connected systems: the atmosphere, water, ice, living organisms and the solid Earth.',
      'Look for short events, like a rainstorm, and long changes, like rock breaking down.|Compare observations at different timescales. One storm may reshape a riverbank, while many such events help shape an entire valley.',
      'Water, wind, ice and moving rock can all reshape places.|Changes in one system can feed into another. Clearing vegetation can increase runoff and change how much sediment reaches streams.',
      'Groundwater can fill and move through tiny connected holes in rock, not just through underground streams.|The storage of groundwater depends partly on available pore space; flow also depends on how well those spaces connect.',
      'What could happen to rain on bare ground that would not happen under a tree?|Which measurements could show that changes downstream came from altered runoff rather than from a change in rainfall?',
      'runoff:Water that flows over the land into lower places.|permeability:How easily a material lets a fluid pass through.'
    ],
    space: [
      'Space science explores the Moon, worlds beyond Earth, stars and the ways we observe them.|Astronomers infer properties of objects from light and motion, while spacecraft can also make measurements near or on a destination.',
      'Watch how a bright object moves or changes over several evenings.|A series of time-stamped observations can help separate the apparent motion caused by Earth’s rotation from changes due to an object’s orbit.',
      'Gravity and light give us ways to study even objects we cannot visit.|An orbit reveals the effect of gravity, while light from an object can reveal motion or temperature and sometimes its composition.',
      'The Moon looks bright because it reflects sunlight, even though its surface does not reflect much of the light it receives.|Half of the Moon is ordinarily sunlit. Moon phases show a changing fraction of that bright half from Earth, not a shadow cast by Earth.',
      'Where would you put a lamp and a ball to explain a Moon phase?|How would observations of the Moon at different times tell phases apart from a lunar eclipse?',
      'telescope:An instrument that gathers signals from distant objects.|eclipse:An event in which one object blocks light to or from another.'
    ],
    'dinosaurs-and-fossils': [
      'Fossils preserve clues to ancient life. Explore how scientists use them to recognize groups of dinosaurs, from horned dinosaurs to long-necked giants.|Paleontologists use preserved remains, traces and their geological context to reconstruct past life. The dinosaur shelves include both branches of the dinosaur tree and broader sets for comparing different branches.',
      'A tooth and a track give different clues. The tooth might suggest a diet, while a trail of tracks can show how its maker stepped.|Compare features such as hip joints, jaws and feet across skeletons. Pterosaurs and marine reptiles such as plesiosaurs are separate reptile groups, not dinosaur branches.',
      'The shapes of bones help tell which dinosaurs were related. A new find can change those ideas when older fossils are missing pieces.|Shared features can suggest common ancestry, but similarities can also evolve independently. Age and rock layers help constrain when a group lived, not by themselves how it was related.',
      'Birds belong to one branch of dinosaurs that survived the mass extinction at the end of the Cretaceous.|Feathers, motion-related anatomy and other fossils help connect modern birds to theropod ancestors; not all theropods had the same flight abilities.',
      'What part of a fossil would you compare to tell two dinosaur groups apart?|What could a trackway tell you that a skeleton could not, and what extra evidence might help identify its maker?',
      'trace fossil:A preserved mark of an activity, such as a footprint.|theropod:A dinosaur from the group that includes birds and their closest fossil relatives.'
    ],
    technology: [
      'Technology includes simple tools as well as complex systems such as computers and networks.|A technology combines materials, knowledge and practices to do a job under limits such as time, energy, cost or accessibility.',
      'Pick a tool and identify the problem it solves, the steps it uses and the people it works for.|Compare a tool against its design requirements and real use, including cases where people must work around its limitations.',
      'Designers test models, learn from what happens and try improvements.|Iteration can refine a product, but changing one property can worsen another. Evaluate competing requirements instead of treating every change as improvement.',
      'The Web began at CERN as a way to share information among scientists.|The Web used links and shared conventions to connect documents sitting on different computers; it is one service that uses the internet, not a second name for it.',
      'What could you change about a tool so more people could use it?|How would you decide if a simpler design serves more people better than one with many features?',
      'iteration:A round of testing and revising a design.|trade-off:A situation where gaining one benefit means giving up part of another.'
    ],
    'my-body-and-feelings': [
      'Your body has systems that keep you going, and feelings can help you notice what is happening in your life.|Body and feelings interact: signals from the nervous system, organs, and surroundings can all affect what you experience and do.',
      'Compare how your breathing, heartbeat or attention changes with movement and rest.|Notice that one body signal can have many explanations. A faster heartbeat may go with exercise, excitement or worry.',
      'The pages here show how different body parts, habits and trusted people can support you.|Body regulation involves interacting systems. Sleep, nutrition, movement and relationships can all affect daily functioning without acting in the same way.',
      'The heart has cells that normally set its rhythm without you having to think about each beat.|Specialized pacemaker cells generate a regular electrical signal. The nervous system can change the rate without having to start each beat.',
      'How might you tell whether you need a break, water or someone to talk to?|Why is a pulse reading alone not enough to tell whether someone has been exercising or feels anxious?',
      'pulse:The pressure wave you can feel as the heart pumps blood.|pacemaker cell:A cell that starts the heartbeat’s electrical rhythm.'
    ],
    'body-systems': [
      'Body systems are teams of organs and tissues that carry out jobs such as moving, sensing and breathing.|Body systems are a way of organizing functions. Many parts participate in more than one function, so the boundaries are not rigid.',
      'Follow a breath into the lungs and see how blood picks up oxygen for other parts of the body.|Trace where molecules move between systems, as oxygen crosses from lung air spaces into blood before reaching active tissues.',
      'Systems depend on each other: moving muscles need oxygen and nutrients carried in blood.|During exercise the nervous, respiratory and circulatory systems respond to changing demands. No single system performs the whole task.',
      'Some marrow inside bones produces blood cells, so the skeleton does more than support the body.|Red marrow contains cells that give rise to different blood cells, including oxygen-carrying red cells and several kinds of immune cells.',
      'Which parts of your body are working together while you take a breath?|How would you trace a molecule from the air to a moving leg muscle and name each system it passes through?',
      'circulation:The movement of blood around the body.|red marrow:Bone marrow in which many new blood cells are made.'
    ],
    'food-rest-and-movement': [
      'Food supplies materials and energy, movement uses them, and sleep helps the body and brain function.|Healthy routines support different processes: food provides nutrients, movement challenges tissues and sleep changes patterns of brain activity and recovery.',
      'Notice how energy or attention can change after a meal, after moving or after a night’s sleep.|Track patterns over time and avoid assuming that one change caused another when several things, such as activity and bedtime, changed together.',
      'These everyday needs interact. For example, the amount and timing of sleep can affect how alert you feel during play.|Sleep, food and movement follow daily patterns influenced by external cues and internal regulation; those two sources of timing need not match exactly.',
      'A sleeping brain is not switched off; its activity changes across stages.|REM and non-REM sleep differ in brain activity and muscle tone. Several cycles of stages typically occur during a night.',
      'What is one difference you notice between feeling sleepy and feeling hungry?|Which records would help you compare your usual sleep timing and alertness without judging from one unusual day?',
      'alertness:How ready you are to notice and respond to things.|REM sleep:A sleep stage named for its rapid eye movements.'
    ],
    'daily-care': [
      'Daily habits such as washing hands help remove materials that can spread illness.|Hygiene can interrupt routes of transmission. A protective habit works best when it matches how a particular hazard reaches someone.',
      'Think about what your hands touch before and after a wash.|Follow the chain of contacts among hands, surfaces and food to see where cleaning could interrupt a transfer.',
      'Many care habits look simple, but each changes something specific, such as what stays on your skin or teeth.|These routines use different mechanisms: tooth brushing helps remove plaque, and washing with soap helps loosen material from skin so water can carry it away.',
      'A surface can look clean even when germs too small to see have been left on it.|Visible dirt is not a reliable measure of whether a surface can transfer microbes; these two types of contamination can overlap but are not the same.',
      'Which thing that many people touch might pass germs between them?|How could you model transfer with a washable visible marker without claiming that it behaves exactly like a microbe?',
      'plaque:A sticky layer of microbes and other material on teeth.|transmission:The passing of something from one person or place to another.'
    ],
    safety: [
      'Safety includes thinking ahead and getting help from trusted people when you need it.|A safety plan reduces risk by combining prevention, a response and backup options, rather than depending on one person to solve everything.',
      'Look for the helpers and safe exits you could use in different situations.|Ask how a plan would work if a usual route, piece of equipment or person were unavailable.',
      'Practice and familiar instructions can make it easier to know what to do in an emergency.|Clear roles and short, practiced steps reduce the number of choices people have to make under stress. Plans should fit the people using them.',
      'A home fire escape plan can include more than one way out of a room because the first may be blocked.|A backup exit reduces dependence on one route; an agreed meeting point makes it easier for people to know who is safely outside.',
      'What would help a visitor understand where to meet outside?|How would you and a trusted adult check whether everyone in your home could follow the same escape plan?',
      'backup plan:Another way to act if the first plan cannot work.|prevention:Steps taken ahead of time to keep something from happening.'
    ],
    feelings: [
      'Naming a feeling can help you decide what to do or tell a trusted person what you need.|Feelings include bodily changes, thoughts and ways of responding. People can interpret and express similar experiences in different ways.',
      'Look at the situation as well as a person’s face or voice, and ask rather than guessing.|A facial expression, movement or silence can have several explanations. Context and what a person chooses to share are better clues together.',
      'Understanding feelings can help with taking turns, setting limits and solving problems with other people.|Recognizing an emotion is different from choosing a response. A strong feeling can be real without making every action that follows appropriate.',
      'A person may smile while nervous as well as when happy, so the smile alone does not tell you what they feel.|People learn different habits for showing emotion in different settings. Observers can misread expressions if they ignore that variation.',
      'What could you say to find out if a friend wants company or space?|How might changing the setting change what you infer from the same expression?',
      'context:The situation around a clue that helps explain it.|response:What someone does or says after something happens.'
    ],
    'people-and-history': [
      'People and History puts individual lives alongside changes in work, travel, art and rules.|History connects a person’s choices to networks, institutions and events, while also asking which perspectives were recorded or left out.',
      'Compare a written record, an object and a place to see what each can tell about people.|Ask who made each source, for whom and why. Those answers help explain both the source’s strengths and its limits.',
      'The stories here link what people did to opportunities and limits in their times.|An invention or change in rules may depend on many people, so it helps to trace who took part and who was affected.',
      'Some early writing in Mesopotamia recorded goods and amounts, rather than stories.|Administrative records reveal what institutions counted; they are evidence about work and exchange but offer an incomplete picture of daily life.',
      'What could you discover by comparing an object with a written story about it?|Whose experience would be hard to reconstruct if all you had were an institution’s records?',
      'perspective:How events look to someone in a particular position.|administrative record:Information kept for the work of running an organization.'
    ],
    history: [
      'Historians use evidence to ask how lives changed and why events happened when they did.|Historical explanations connect records to specific times and places; they can change when new sources are found or old sources are read in new ways.',
      'Look for traces such as tools, letters, maps and buildings, then ask who made them.|Determine what a source can support: an object can reveal wear, while writing can reveal claims or purposes that the object alone cannot.',
      'These histories join different clues rather than treating one record as the whole story.|Independent sources can strengthen an interpretation when they agree, or reveal differences in perspective when they do not.',
      'Clay tablets from early Mesopotamian towns can record barley and other goods issued to people.|Quantities and repeated entries can reveal habits of record keeping, but not necessarily how individual recipients experienced their work.',
      'What might you miss about a meal if all you found was its shopping list?|How would you choose another source to challenge or support what an old list implies?',
      'primary source:A record or object made at the time being studied, or by someone with direct experience.|corroborate:Check whether independent evidence supports the same account.'
    ],
    people: [
      'A biography explores how someone’s experiences and choices shaped what they did.|A biography connects an individual’s decisions with opportunities, collaborators and obstacles rather than crediting a whole change to one person.',
      'Look at what happened before an achievement and at who was working nearby.|Compare firsthand records, interviews and later accounts. Each may focus on a different contribution or tell the story with a different purpose.',
      'These stories show how skills, opportunities and other people mattered as well as individual choices.|Personal agency matters, but the resources available to someone and the institutions they work in can shape the outcome.',
      'Astronaut John Glenn asked Katherine Johnson to check a computer’s calculations before his orbital flight.|Johnson checked trajectory calculations against the electronic output. Independent verification mattered because an error could change whether the spacecraft returned as planned.',
      'Who would you interview to learn about something a person accomplished with a team?|What evidence could show that a collaborator’s contribution was important even if later accounts rarely mention them?',
      'collaborator:Someone who works with others on a shared task.|trajectory:The path followed by a moving object.'
    ],
    'our-world': [
      'Our World follows the places people share, the customs they keep and the art they make.|People organize spaces and express ideas through institutions, customs and artistic forms, which can change as people move or meet.',
      'Start with a map, a gathering or a work of art and ask who made or uses it.|Read each as a selective representation: a map leaves out detail, a celebration highlights some events, and an artwork depends on choices about form.',
      'Each branch shows how people share knowledge, places or ideas in different ways.|Communities have overlapping boundaries; the people who share a town may not all share the same language, traditions or artistic interests.',
      'A map can show a boundary or a route even when no line is painted on the ground.|Cartographers use symbols for things that may be invisible at ground level, such as elevation patterns and political boundaries.',
      'How could two people draw useful maps of the same place that look different?|What would you leave out of a map for a particular audience, and who might need that missing information?',
      'symbol:A mark or object that stands for something else.|representation:A way of showing something using a selected set of details.'
    ],
    'places-and-communities': [
      'This branch looks at landscapes, landmarks, how people get around and how communities organize shared services.|A place includes physical features and social arrangements. Transport, public services and local decisions influence who can reach what.',
      'Check the landmarks, routes and symbols on a map and decide what it is meant to help you do.|Compare a transport map with a street map: a useful schematic can show connections accurately while shortening or stretching physical distances.',
      'All these pages ask how people use the places and resources they share.|Scale changes what you can see. A continental map shows broad relationships, while a local map can reveal footpaths or barriers.',
      'Two maps can show the same city but give very different information.|Cartographers choose a scale and a symbol system for a purpose; the same location might be shown by a dot in one map and street detail in another.',
      'Which details would make a map useful for someone who uses a wheelchair?|What would you need to add to a map of nearby services to show which people can actually reach them?',
      'schematic:A simplified drawing that emphasizes how parts connect.|accessibility:How easily different people can use or reach something.'
    ],
    'celebrations-and-cultures': [
      'People celebrate to mark seasons, remember events, share beliefs or spend time with others.|A tradition can connect communities across places and generations without being practiced identically in each family.',
      'Look for repeated signals such as dates, foods, gathering places, songs or decorations.|Ask what a practice means to the people who do it, instead of guessing its meaning from a similar-looking practice elsewhere.',
      'These pages connect customs to the places, histories and people that give them meaning.|Migration and changing circumstances can lead communities to keep some elements of a tradition and adapt others.',
      'Lunar New Year moves on a January-to-December calendar because some traditions track months using the Moon.|Several Lunar New Year traditions use lunisolar calendars, which track lunar months but adjust to keep months aligned with the seasons.',
      'Which ways of marking a new beginning do you know?|How might moving to a new climate or country change how a community marks a seasonal celebration?',
      'tradition:A practice or story passed between people over time.|lunisolar calendar:A calendar whose months follow the Moon and that also stays aligned with the solar year.'
    ],
    'arts-and-music': [
      'Art and music can organize marks, sounds, movements and stories to express an idea or feeling.|Artists choose how to work with materials and constraints: a sound fades, a print can be repeated, and a movement changes as time passes.',
      'Look or listen for a pattern, then notice where it changes or disappears.|Compare repetitions, contrasts and pauses to recognize how an artist leads attention across a page or through a sequence.',
      'Artists and musicians choose materials and patterns to shape what others experience.|Medium affects what can be revised or repeated. The same idea may need different decisions in a drawing, performance or recording.',
      'Printing lets an artist make several pictures from one design cut into a block.|In a woodcut, raised areas take the ink; carved-away parts leave gaps. The resulting image reverses the pattern seen on the block.',
      'What would change if you kept a song’s beat but moved some of its sounds?|How could an artist use a limit, such as having only one printing block, to make differences among prints meaningful?',
      'medium:The material or form someone uses to make art.|woodcut:A print made from the raised areas of a carved block of wood.'
    ]
  };

  function compact([path, name, icon, start, compare, refs, copy, words]) {
    const lines = copy.split('|');
    const id = path.split('/').pop();
    const more = depth[id];
    const extra = {
      'ocean-dolphins': 'orca', porpoises: 'porpoiseTeeth', 'baleen-whales': 'blue',
      'kinds-of-plants': 'fern', 'plant-parts': 'transport', 'earth-science': 'weather', 'my-body-and-feelings': 'heart'
    }[id];
    return profile(path, name, icon, start, compare, extra ? `${refs} ${extra}` : refs,
      ...lines.map((line, i) => `${line}|${more[i]}`), `${words}|${more[5]}`);
  }
  for (const [path, ...row] of mammalRows) profiles.push(compact([mammalPath + path, ...row]));
  otherRows.forEach(row => profiles.push(compact(row)));

  function animalBranch(a) {
    const { group, sub, id } = a;
    if (group === 'whales') return [slug(sub || ''), 'whales-and-dolphins'];
    if (group === 'mammals') {
      const kind = slug(sub || '');
      return ['true-seals', 'fur-seals', 'sea-lions-and-walrus'].includes(kind) ? [kind, 'seals-and-sea-lions'] : [kind, 'mammals'];
    }
    if (group === 'sharks' || (group === 'fish' && sub === 'Rays')) return ['sharks-and-rays'];
    if (['fish', 'birds', 'reptiles', 'amphibians'].includes(group)) return [group];
    if (id === 'horseshoe-crab' || id === 'emperor-scorpion') return ['spiders-and-scorpions'];
    if (id === 'pill-bug') return ['crabs-and-relatives'];
    if (id === 'barrel-sponge') return ['sponges'];
    if (['staghorn-coral', 'brain-coral'].includes(id)) return ['jellyfish-anemones-and-corals'];
    if (['garden-centipede', 'giant-african-millipede'].includes(id)) return ['centipedes-and-millipedes'];
    const groups = {
      'Flying Insects': 'insects', Beetles: 'insects', 'Crawling Insects': 'insects', Insects: 'insects',
      Spiders: 'spiders-and-scorpions', Scorpions: 'spiders-and-scorpions', Chelicerates: 'spiders-and-scorpions',
      'Crabs and Lobsters': 'crabs-and-relatives', Crustaceans: 'crabs-and-relatives',
      Centipedes: 'centipedes-and-millipedes', Millipedes: 'centipedes-and-millipedes',
      'Octopus and Squid Family': 'mollusks', Clams: 'mollusks', 'Snails and Slugs': 'mollusks', Mollusks: 'mollusks',
      'Jellyfish and Anemones': 'jellyfish-anemones-and-corals', Corals: 'jellyfish-anemones-and-corals',
      'Stars and Urchins': 'sea-stars-and-urchins', Echinoderms: 'sea-stars-and-urchins', Sponges: 'sponges'
    };
    return ['sea-creatures', 'bugs'].includes(group) && Object.hasOwn(groups, sub) ? [groups[sub]] : [];
  }

  const shelfGroups = {
    'plants-from-seed': 'growing', 'plants-plant-fuel': 'plant-parts', 'plants-new-plants': 'flowers-and-fruit',
    'plants-plant-neighbors': 'kinds-of-plants', 'plants-plant-kinds': 'kinds-of-plants', 'plants-plant-profiles': 'kinds-of-plants', 'plants-plants-and-us': 'plants-and-people',
    'health-and-feelings-body-team': 'body-systems', 'health-and-feelings-food-and-movement': 'food-rest-and-movement',
    'health-and-feelings-clean-and-cared-for': 'daily-care', 'health-and-feelings-safe-places': 'safety',
    'health-and-feelings-feelings-and-friends': 'feelings'
  };
  const dinopath = 'science/dinosaurs-and-fossils';
  const dinosaurGuides = new Map();
  const dinoDirectory = (name, id) => [`Natural History Museum, London: ${name}`, `https://www.nhm.ac.uk/discover/dino-directory/${id}.html`];
  function dinosaurGuide(key, start, compare, refs, ...copy) {
    const id = `dinosaur-${key}`;
    const def = profile(`${dinopath}/${id}`, null, '🦕', start,
      `${compare.split(' ').map(key => `dinosaur-${key}`).join(' ')} dinosaurs-and-fossils`, 'dinos', ...copy);
    dinosaurGuides.set(id, { ...def, sources: [...refs, ...def.sources] });
  }

  dinosaurGuide('tyrannosaurs', 'tyrannosaurus', 'other-big-meat-eaters raptors-and-feathered-cousins', [
    dinoDirectory('Tyrannosaurus', 'tyrannosaurus'), dinoDirectory('Guanlong', 'guanlong'),
    ['Discover Geoscience: Tyrannosaur teeth', 'https://link.springer.com/article/10.1007/s44288-026-00454-0'],
    ['PNAS: A healed tyrannosaur bite', 'https://europepmc.org/articles/PMC3732924']
  ],
    'Tyrannosaurs were hunters, but not all were giants.|Tyrannosaurs include small early relatives like Guanlong as well as big hunters like Tyrannosaurus and Tarbosaurus.|This shelf spans Tyrannosauroidea, a branch of theropods that includes more than just the later tyrannosaurid family.',
    'Look for a big head on later giants.|Look for the deep skull and short arms of many giant tyrannosaurs. Earlier members could have longer arms and smaller heads.|Compare skull proportions and the small front teeth, which have a rounded outer face and flatter inner face in many tyrannosaurs. Short arms alone are not a good test.',
    'They walked on two legs and had sharp teeth.|Tyrannosaurs carried their weight on their hind legs and caught or cut food with toothed jaws.|Tyrannosaurs shared a two-legged theropod body plan, but the proportions of their limbs and the thickness of their teeth varied across species.',
    'One dinosaur survived a bite from Tyrannosaurus.|A duck-billed dinosaur lived long enough for bone to heal around a Tyrannosaurus tooth stuck in its tail.|Bone regrowth around an embedded Tyrannosaurus tooth documents a bite to a living hadrosaur. It does not tell us how often this hunter caught living prey.',
    'How can you tell that a bone healed?|Which marks might separate a bite that healed from damage that happened after death?|How would you check whether a tooth lodged in bone belonged to the same animal that made the wound?',
    'jaw:The part of a mouth that holds teeth.|heal:Grow new tissue after getting hurt.|hadrosaur:A duck-billed dinosaur.|proportion:The size of one part compared with another.');

  dinosaurGuide('horned-dinosaurs', 'triceratops', 'dome-heads plated-dinosaurs', [
    dinoDirectory('Triceratops', 'triceratops'), dinoDirectory('Psittacosaurus', 'psittacosaurus'),
    ['University of Bristol: Psittacosaurus tail bristles', 'https://research-information.bris.ac.uk/ws/portalfiles/portal/99863297/Psittacosaur_bristles_revision.pdf']
  ],
    'Triceratops and its relatives make up this group.|Ceratopsians range from smaller beaked dinosaurs such as Psittacosaurus to large, four-legged dinosaurs with horns and frills.|Ceratopsia is a wider branch than Ceratopsidae, the family that includes Triceratops and other large horned dinosaurs.',
    'Look for a curved beak or bony frill.|A parrot-like beak is a better starting clue than three horns. Some early relatives lacked the big horns and frill of Triceratops.|Look for the rostral bone at the tip of the upper jaw. In later ceratopsians, compare the frill and the position of any horns or bosses.',
    'A hard beak helped them bite off plants.|These relatives had a beak at the front of the mouth and teeth farther back that helped process food.|Ceratopsians shared a distinctive bony support for the upper beak, but their chewing teeth and head ornaments changed across the branch.',
    'One Psittacosaurus fossil even shows bristles along its tail.|One beautifully preserved Psittacosaurus has a row of stiff-looking bristles on its tail. We do not know what the bristles did.|Fossilized skin preserves bristles at the base of one Psittacosaurus tail. Their function and their evolutionary relationship to feathers remain uncertain.',
    'Why might a dinosaur grow a wide frill?|How might you tell whether a frill helped with defense, signaling or both?|What would a series of young and adult skulls add to a study of how frills were used?',
    'beak:A hard edge around the mouth.|frill:A bony fan behind the head.|bristle:A stiff strand sticking out of skin.|boss:A rounded mound of bone.');

  dinosaurGuide('plated-dinosaurs', 'stegosaurus', 'armored-dinosaurs horned-dinosaurs', [
    dinoDirectory('Stegosaurus', 'stegosaurus'), dinoDirectory('Kentrosaurus', 'kentrosaurus')
  ],
    'Stegosaurs were plant eaters with plates or spikes.|Stegosaurs were four-legged plant eaters with bony ornaments that varied from low plates to tall spikes.|Stegosaurs belong to the armored dinosaur branch Thyreophora, alongside but distinct from ankylosaurs.',
    'Follow the plates or spikes down the back.|Trace the row of ornaments from neck to tail. Kentrosaurus carried more long spikes than Stegosaurus did.|Stegosaurs typically had two rows of upright bony structures and a small head relative to the trunk. Compare the transition from plates to spikes along the body.',
    'These dinosaurs grew hard bones in their skin.|Their plates and spikes grew in the skin. They were not extensions of the backbone.|Plates and spikes were osteoderms, like the skin bones of other armored dinosaurs, but their shape and arrangement were distinctive.',
    'Stegosaurus plates stood up without joining the backbone.|Rock that held the plates in position helped scientists see that Stegosaurus held them upright, not flat along its back.|A specimen with plates preserved in place helped establish their upright arrangement. The reason for growing such large plates remains unsettled.',
    'How would flat plates change its outline?|Would two stegosaurs with differently shaped plates look alike from the front and side?|What fossil evidence might help distinguish a plate used for display from one that helped manage body heat?',
    'plate:A broad, flat piece of bone here.|spike:A hard part that ends in a point.|osteoderm:Bone that grows within the skin.|ornament:A noticeable feature such as a plate or crest.');

  dinosaurGuide('raptors-and-feathered-cousins', 'velociraptor', 'beaked-feathered-dinosaurs short-armed-feathered-dinosaurs tyrannosaurs', [
    dinoDirectory('Microraptor', 'microraptor'),
    dinoDirectory('Velociraptor', 'velociraptor')
  ],
    'Meet raptors and other close cousins of birds.|This shelf gathers dromaeosaurs such as Velociraptor and close relatives such as troodontids, not one formal family.|These dinosaurs represent several branches of Paraves, the broader group that also includes the bird lineage.',
    'Look for a curved claw on each foot.|Many members had an enlarged, curved claw on the second toe. Feathers are preserved on some members, but rarely become fossils.|An enlarged second-toe claw is especially conspicuous in dromaeosaurs. Skull, wrist and foot anatomy together help separate them from other paravians.',
    'They stood on two legs, like birds do.|Their skeletons have features in common with birds. Some fossils also show feathers with long shafts.|Preserved feathers and similarities in the skeleton show their close relationship to birds, but different species had different abilities in the air.',
    'Microraptor had long feathers on all four limbs.|Microraptor carried long feathers on its hind legs as well as its arms. How it moved through the air is still debated.|Microraptor had wing-like feather surfaces on all four limbs. Models can test different poses, but they cannot tell us exactly which it used.',
    'How might feathers on legs change a glide?|What would you change on a paper model to test what hind wings do?|What assumptions about mass and joint movement would affect a model of Microraptor in flight?',
    'claw:A hard, curved covering on a toe or finger.|glide:Move through the air without flapping.|feather shaft:The stiff middle of many feathers.|paravian:A dinosaur from the group containing birds and their closest fossil relatives.');

  dinosaurGuide('long-necked-giants', 'diplodocus', 'early-long-necks duck-bills-and-relatives', [
    ['Smithsonian: Diplodocus and Camarasaurus', 'https://www.smithsonianmag.com/smithsonian-institution/meet-toothy-spiky-scaly-stars-deep-time-180972271/'],
    ['Europe PMC: Growth in Europasaurus bones', 'https://europepmc.org/article/MED/16760975']
  ],
    'Sauropods were plant eaters with very long necks.|Sauropods include giants such as Diplodocus and Brachiosaurus, as well as smaller relatives that kept the same basic body shape.|Sauropoda includes multiple branches of four-legged sauropodomorphs, from relatively early forms to diplodocoids and titanosaurs.',
    'Look for four strong legs and a long neck.|A small head, a long neck and tail, and hefty legs are good clues. Some had higher shoulders than hips.|Compare weight-bearing limbs and neck vertebrae. A high-shouldered brachiosaur and a long-tailed diplodocid arrange the same basic parts quite differently.',
    'They carried their weight on four sturdy legs.|Despite differences in size and tooth shape, sauropods stood on four weight-bearing limbs and used long necks to reach plants.|Sauropods share a four-legged body plan, yet differences in skulls and teeth suggest they did not all harvest the same foods in the same way.',
    'Some Europasaurus bones came from surprisingly small adults.|Small Europasaurus skeletons were not all babies. Close study of their bones showed that even grown individuals stayed small.|Bone microstructure distinguishes mature Europasaurus from juveniles. Its slow growth supports an island dwarfing explanation, although the fossils do not record the exact pressures that favored it.',
    'How could a long neck help without walking?|What could you learn by comparing what two different neck shapes can reach?|How would you distinguish a dwarf sauropod from a juvenile of a giant species if you had only one limb bone?',
    'sauropod:A dinosaur with a long neck and four sturdy legs.|vertebra:One bone in a backbone.|mature:Fully grown or developed.|island dwarfing:The evolution of smaller bodies in some island populations.');

  dinosaurGuide('armored-dinosaurs', 'borealopelta', 'plated-dinosaurs horned-dinosaurs', [
    dinoDirectory('Ankylosaurus', 'ankylosaurus'),
    ['Smithsonian: The last meal of Borealopelta', 'https://www.smithsonianmag.com/smart-news/last-meal-mona-lisa-dinosaur-fossils-180975030/']
  ],
    'Ankylosaurs were plant eaters with low, armored bodies.|This shelf includes several ankylosaur branches: some had tail clubs, while others carried big shoulder spikes or other forms of armor.|Ankylosauria contains lineages with quite different armor patterns. The tail club of Ankylosaurus is not a feature of the whole branch.',
    'Look for a wide back covered in armor.|Start with the flattened body and many pieces of bony armor. Then check the shoulders and tail for distinctive shapes.|Compare the placement and shapes of osteoderms. A tail club can identify some ankylosaurids, but a club is not necessary to recognize an ankylosaur.',
    'Their skin held many hard pieces of bone.|Ankylosaurs walked on four legs and grew bones in their skin, rather than carrying one single shell.|Their osteoderms are comparable to those of stegosaurs, but ankylosaurs typically arranged many pieces into a broad cover over the body.',
    'Fossils show that Borealopelta ate ferns before it died.|Plant bits preserved inside one Borealopelta show that its final meal included lots of ferns.|Fern material dominates the preserved gut contents of Borealopelta. One individual’s meal is direct evidence of feeding, not a menu for the whole group.',
    'Where would armor need to bend during a step?|How might an animal stay flexible if its skin holds many pieces of bone?|How would you test whether plant remains found near a skeleton really came from its digestive tract?',
    'armor:A hard covering that helps protect an animal.|fern:A plant that makes spores instead of seeds.|tail club:A heavy lump of bone near the tail tip.|gut contents:Food or other material inside the digestive tract.');

  dinosaurGuide('other-big-meat-eaters', 'baryonyx', 'tyrannosaurs raptors-and-feathered-cousins other-theropods', [
    ['Natural History Museum, London: Baryonyx and spinosaurs', 'https://www.nhm.ac.uk/discover/how-did-baryonyx-change-what-we-knew-about-spinosaurs.html'],
    ['Smithsonian: Allosaurus in Deep Time', 'https://www.smithsonianmag.com/smithsonian-institution/meet-toothy-spiky-scaly-stars-deep-time-180972271/']
  ],
    'These big meat eaters came from different branches.|This shelf brings together large hunters such as Allosaurus, Carnotaurus and Baryonyx. They were not all close relatives.|Spinosaurs, allosauroids and abelisaurids represent distinct theropod lineages. This shelf groups them for comparison, not as a formal family.',
    'Check the shape of the snout and teeth.|Baryonyx had a long snout and pointed teeth. Compare that with the shorter, deeper skull of Carnotaurus.|Contrast the conical teeth and extended snout of a spinosaur with the blade-like teeth of many other large theropods. Similar size can hide very different jaws.',
    'They walked on two legs and ate animals.|These dinosaurs had two weight-bearing hind legs and jaws with teeth. The kinds of animals they ate could differ.|A two-legged stance and meat eating occur in these lineages, but their feeding structures differ. How much time spinosaurs spent hunting in water remains debated.',
    'A Baryonyx fossil still held scales from fish.|Fish scales near the ribs of Baryonyx are evidence that it ate fish. The same fossil also held bones from a plant-eating dinosaur.|The combination of fish remains and ornithopod bones near the gut region of Baryonyx is evidence of a broader diet than its long snout alone suggests.',
    'Which teeth might grip a slippery fish best?|How would you test whether smooth, pointed teeth grip differently from flat, sharp teeth?|What evidence would help separate occasional fish eating from a lifetime of hunting mainly in water?',
    'snout:The part of the face that sticks forward.|scale:A small piece of a fish’s skin covering.|conical:Shaped like a cone.|theropod:A dinosaur from the branch that includes birds and many extinct two-legged dinosaurs.');

  dinosaurGuide('duck-bills-and-relatives', 'maiasaura', 'other-plant-eating-dinosaurs horned-dinosaurs', [
    dinoDirectory('Iguanodon', 'iguanodon'), dinoDirectory('Edmontosaurus', 'edmontosaurus'),
    ['Museum of the Rockies: Montana’s state fossil', 'https://museumoftherockies.org/online-learning/stories-behind-the-objects-maiasaura-montanas-state-fossil'],
    ['Scientific Reports: Duck-bill tooth batteries', 'https://europepmc.org/articles/PMC5693932']
  ],
    'Duck-billed dinosaurs and their relatives munched on plants.|Hadrosaurs were the duck-bills. This shelf also includes Iguanodon and other plant eaters whose beaks were not quite so broad.|The shelf spans several ornithopod branches, including hadrosaurids and earlier relatives. A broad bill is a clue to many hadrosaurids, not the whole shelf.',
    'Look for a beak and rows of teeth.|Check the front of the mouth for a beak and look farther back for teeth. Only some duck-bills had a tall crest.|Compare beak width and the way the chewing teeth are packed. Derived hadrosaurids had especially elaborate batteries of tightly grouped teeth.',
    'They had teeth for breaking up tough plants.|Beaks cropped plants while teeth farther back broke them down. Members of the shelf varied in how their jaws worked.|The chewing surfaces of ornithopods show different ways of processing plants. Hadrosaur tooth batteries renewed their working surfaces as teeth wore down.',
    'Maiasaura is the state fossil of Montana.|Montana chose the duck-billed Maiasaura as its state fossil after schoolchildren helped make the case for it.|In 1985 Montana designated Maiasaura its state fossil, following work by a sixth-grade class. The choice highlights the place of fossil discoveries in local history.',
    'Why would a plant eater need replacement teeth?|What might happen to chewing if the worn teeth were never replaced?|How might tooth wear help distinguish repeated chewing from biting and swallowing plant pieces whole?',
    'bill:A beak, often a broad or flat one.|crop:Bite off part of a plant.|tooth battery:Many tightly packed teeth that work together.|ornithopod:A dinosaur from the branch including Iguanodon and the duck-bills.');

  dinosaurGuide('dome-heads', 'pachycephalosaurus', 'horned-dinosaurs other-plant-eating-dinosaurs', [
    dinoDirectory('Pachycephalosaurus', 'pachycephalosaurus'),
    ['PLOS ONE: Injury marks on fossil domes', 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0068620']
  ],
    'These dinosaurs are famous for their thick skulls.|Pachycephalosaurs were two-legged dinosaurs with thickened skull roofs. Not every skull had a tall dome.|Pachycephalosaurs and ceratopsians are generally grouped together in Marginocephalia, despite their very different skull shapes.',
    'Look for a rounded head with little bumps.|Compare the rounded roof and bony bumps on a Pachycephalosaurus skull. Other skulls from the group are flatter.|Look at the bones on the skull roof and along the back of the head. Dome height is not a reliable clue on its own because skull shape can change during growth.',
    'Their skulls had thick bone on top.|The bony cap was part of the skull itself, not a separate helmet. These dinosaurs walked on two legs.|Thickening of the skull roof distinguishes the group, but the thickness and arrangement of surrounding knobs vary among fossils.',
    'Some fossil domes have marks from old injuries.|Several domes have pits that show signs of damage during life. The scars do not tell us exactly how the injuries happened.|Some pits show changes consistent with healing or infection. They support the idea that the heads sometimes took blows, but do not establish that animals collided head-on.',
    'How could you tell how a dome cracked?|How would you check whether a dent formed during the animal’s life or after burial?|What pattern of injuries would you predict for head-on contact, and how could it differ from striking with the side of the head?',
    'dome:A rounded shape like an upside-down bowl.|skull:The bones that form the head.|skull roof:The bones over the top of the brain.|lesion:An area of damaged tissue.');

  dinosaurGuide('long-clawed-dinosaurs', 'therizinosaurus', 'short-armed-feathered-dinosaurs raptors-and-feathered-cousins', [
    ['University of Bristol: Testing dinosaur claw shapes', 'https://www.bristol.ac.uk/news/2023/february/dinosaur-claws-used-for-digging-and-display.html'],
    ['Proceedings B: How therizinosaur claws varied', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4024305/']
  ],
    'Many therizinosaurs ate plants and grew long hand claws.|Therizinosaurs were theropods with unusually large hand claws. Unlike many theropods, later members seem to have eaten mostly plants.|Therizinosaurs were a branch of coelurosaurian theropods. Teeth, jaws and body proportions support a shift toward plant eating, but diets are not equally well known across the group.',
    'Look for long claws on the front limbs.|In later therizinosaurs, look for large hand claws and a big body under a long neck. Early members were built more lightly.|Compare the length and curvature of the bony claw cores. Later forms often combined an enlarged trunk with an elongated neck and conspicuous claws.',
    'Their hand claws came in several different shapes.|Members had prominent hand claws, but a compact hook and a long narrow claw might not have worked the same way.|Enlarged hand claws recur throughout the group, but changes in their shape altered how they resisted loads. No single use need explain them all.',
    'Some Therizinosaurus claw bones were longer than your forearm.|In Therizinosaurus, the bone inside a hand claw could be longer than half a meter, before counting any outer covering.|Bony hand-claw cores in Therizinosaurus exceeded half a meter. Mechanical models can rule out some uses more readily than they can tell us what the animal actually did.',
    'What could you do with a long hook?|Would a long hook work better for pulling a branch or digging in hard soil?|How could you separate the effects of size and shape when testing two different therizinosaur claws?',
    'forelimb:An arm, wing, or front leg.|hook:A curved part that can catch or pull something.|claw core:The bone inside a claw.|load:A force pressing or pulling on a structure.');

  dinosaurGuide('beaked-feathered-dinosaurs', 'oviraptor', 'raptors-and-feathered-cousins ostrich-like-dinosaurs', [
    ['American Museum of Natural History: Feathers of Caudipteryx', 'https://www.amnh.org/exhibitions/dinosaurs-ancient-fossils/liaoning-diorama/figuring-out-feathers'],
    ['American Museum of Natural History: Citipati on its nest', 'https://www.amnh.org/explore/news-blogs/citipati-osmolskae-dinosaur'],
    ['PLOS ONE: The beaked dinosaur Anzu', 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0092022']
  ],
    'Oviraptor and its relatives were birdlike dinosaurs.|Oviraptorosaurs combined feathered bodies with short, often beaked faces. Some were small, while Gigantoraptor was much larger.|Oviraptorosauria covers short-skulled theropods from early forms such as Caudipteryx to later beaked lineages including caenagnathids and oviraptorids.',
    'Look for a short face with a beak.|Many had deep, short jaws and no teeth. A few early members still had teeth, and only some had a tall crest.|The short skull and specialized jaws are more informative than a crest alone. Look at which teeth are present and how the lower jaw is built.',
    'They walked on two legs and had feathers.|Feather fossils from some members show that these dinosaurs could have birdlike plumage without being able to fly.|Preserved feathers in early members include broad feathers with shafts. The diets of later beaked members remain hard to reconstruct from jaw shape alone.',
    'A Citipati fossil sits right above its eggs.|One Citipati was buried in a pose with its arms spread around a nest, much like a bird covering eggs.|A Citipati skeleton lies over a ring of eggs with its arms alongside the clutch. The pose supports brooding, but does not by itself show how the eggs were kept warm.',
    'How might wide arms help cover a nest?|Why might a dinosaur sit in the center of a ring of eggs?|What clues from egg position and burial would help distinguish a brooding adult from a body washed onto a nest?',
    'crest:A ridge or raised shape on the head.|nest:A place where eggs or young are sheltered.|brood:Stay over eggs to shelter or warm them.|clutch:A group of eggs laid during one nesting attempt.');

  dinosaurGuide('ostrich-like-dinosaurs', 'gallimimus', 'beaked-feathered-dinosaurs raptors-and-feathered-cousins', [
    dinoDirectory('Gallimimus', 'gallimimus'),
    ['Nature: The skeleton and diet of Deinocheirus', 'https://www.nature.com/articles/nature13874.pdf']
  ],
    'These dinosaurs looked like ostriches without being ostriches.|Ornithomimosaurs were two-legged dinosaurs. Many had the long legs and small heads that give them their ostrich-like look.|Ornithomimosauria includes lightly built running forms as well as more robust lineages such as deinocheirids. Their resemblance to ostriches does not make them ancestors of ostriches.',
    'Look for long legs and a small head.|A long neck and a toothless beak are useful clues for Gallimimus. Some early relatives had teeth.|Compare the length of the lower leg and foot, and the slender skull of a typical ornithomimid. Early branches may retain teeth and other members depart from the runner’s build.',
    'They balanced on their hind legs while walking.|Ornithomimosaurs shared a two-legged stance, but there was more than one body shape and likely more than one diet.|The basic bipedal skeleton hides considerable ecological variation. A toothless beak does not by itself tell us whether a species ate plants, insects or other foods.',
    'Fish scales turned up inside a Deinocheirus fossil.|A fossil of the bulky Deinocheirus held fish scales and bones along with swallowed stones.|Fish vertebrae and scales preserved among stomach stones document what one Deinocheirus ate. They do not establish how often it ate fish.',
    'How might long legs change how you run?|Why might a bulky animal and a slender runner move differently, even if both walk on two legs?|How would you combine limb measurements and trackways to test whether a slender dinosaur was a fast runner?',
    'hind leg:A leg at the back of the body.|stride:The distance covered in one step.|bipedal:Moving on two legs.|stomach stone:A swallowed stone kept in the digestive tract.');

  dinosaurGuide('other-theropods', 'coelophysis', 'first-dinosaurs other-big-meat-eaters raptors-and-feathered-cousins', [
    ['American Museum of Natural History: The Ghost Ranch bone bed', 'https://www.amnh.org/explore/news-blogs/happy-70th-coelophysis'],
    dinoDirectory('Dilophosaurus', 'dilophosaurus'), dinoDirectory('Compsognathus', 'compsognathus')
  ],
    'Here are meat eaters from several dinosaur branches.|Meet hunters from different times and branches, including slender Coelophysis, crested Dilophosaurus and much smaller Compsognathus.|This comparison shelf spans early theropod lineages and some later small-bodied forms. It is not a formal group with a single exclusive shared ancestor.',
    'Look for two long back legs and sharp teeth.|Compare hind legs, hand claws and teeth first. A head crest can tell you about a particular species, but most here lack one.|A bipedal skeleton and recurved teeth are useful first clues in these fossils. More precise identification depends on detailed skull and limb anatomy.',
    'They stood on two legs and ate animals.|These theropods shared a two-legged stance and teeth suited for animal food, even though they differed in size and build.|Many retain a typical predatory theropod body plan. Comparing their teeth and proportions helps distinguish traits related to feeding from traits shared through ancestry.',
    'Many Coelophysis skeletons were buried together at Ghost Ranch.|At one New Mexico site, many Coelophysis skeletons lay close together. They came from animals of several ages.|Ghost Ranch preserves numerous Coelophysis at different growth stages in one bone bed. Burial together does not prove that these animals hunted in packs.',
    'Why might many skeletons end up together?|What could move bodies into one place even if the animals did not live together?|How would you use the alignment and condition of skeletons to test whether flowing water concentrated them?',
    'bone bed:A layer of rock with many fossil bones.|predator:An animal that hunts other animals for food.|recurved:Curving backward.|growth stage:A phase in an animal’s development.');

  dinosaurGuide('early-long-necks', 'massospondylus', 'long-necked-giants first-dinosaurs plated-dinosaurs', [
    dinoDirectory('Aardonyx', 'aardonyx'), dinoDirectory('Plateosaurus', 'plateosaurus'),
    ['Royal Veterinary College: How Mussaurus grew and walked', 'https://www.rvc.ac.uk/research/research-centres-and-facilities/structure-and-motion/news/early-jurassic-dinosaur-shifted-from-four-legs-to-two-legs-as-it-grew-up']
  ],
    'These early long-necks were relatives of later giants.|Meet early sauropodomorphs such as Plateosaurus and Aardonyx. They were related to giant sauropods but did not all walk the same way.|These early branches of Sauropodomorpha illustrate differences in feeding and locomotion before and alongside the rise of giant, obligately four-legged sauropods.',
    'Look for a small head and long neck.|Compare the reach of the neck with the size of the head, then check the front limbs against the hind limbs.|A relatively small skull and elongated neck are useful clues. Forelimb proportions and joint surfaces can help test whether the front limbs bore weight.',
    'They had long tails and often ate plants.|Many had teeth useful for taking bites of leaves, but their bodies were not simply smaller copies of later sauropods.|Many early sauropodomorphs had leaf-shaped teeth and a neck suited to browsing. Differences in teeth and limbs caution against assuming identical diets or gaits.',
    'Fossils show tiny Mussaurus hatchlings and much bigger adults.|Mussaurus fossils include palm-sized hatchlings and adults that weighed about as much as a small car. Models suggest the way they walked changed as they grew.|Models of the growing Mussaurus skeleton suggest its center of mass shifted toward the hips. That supports a switch from four-legged hatchlings to two-legged adults, but the models must estimate soft tissues.',
    'What would help a baby balance while walking?|How might a growing tail change the way a young Mussaurus balances?|How could footprints test a change in posture inferred from skeletons at different ages?',
    'hatchling:An animal that has just left its egg.|balance:Stay steady without falling.|gait:The pattern of steps an animal uses.|center of mass:The point around which an object’s mass balances.');

  dinosaurGuide('first-dinosaurs', 'eoraptor', 'early-long-necks other-theropods', [
    ['Natural History Museum, London: Dinosaur origins', 'https://www.nhm.ac.uk/discover/where-did-dinosaurs-come-from.html'],
    ['FAPESP: The early sauropodomorph Buriolestes', 'https://bv.fapesp.br/pt/publicacao/157868/early-evolution-of-sauropodomorphs-anatomy-and-phylogenetic/']
  ],
    'Meet some of the oldest dinosaurs we know.|Eoraptor, Herrerasaurus and their neighbors lived early in dinosaur history, when many other kinds of reptiles also walked the land.|The shelf spans several early dinosaur lineages known from Late Triassic rocks. An early fossil marks a minimum age for its branch, not the moment the branch began.',
    'Look for long hind legs beneath the body.|Many of these dinosaurs were small and walked on two legs, but Herrerasaurus shows that some early ones were larger.|Inspect the hips and ankles for skeletal clues. Upright limbs help narrow the field, but they alone do not distinguish early dinosaurs from all close relatives.',
    'These dinosaurs lived during the late Triassic Period.|These finds come from the same broad slice of Earth’s past, but early dinosaurs already varied in size, teeth and likely diets.|Many early dinosaurs share upright hind limbs and a bipedal habit. They were already diverse when they appear in well-dated fossil assemblages.',
    'Buriolestes had sharp teeth despite its plant-eating relatives.|The cutting teeth of Buriolestes point to a diet of animals, even though the branch later produced huge plant eaters.|Tooth shape and the skeleton place a probable animal eater near the base of Sauropodomorpha. The earliest dinosaur fossils are sparse, so the first dinosaur’s habitat and diet remain uncertain.',
    'What would count as an even older clue?|Why might the oldest fossil we have be younger than the first dinosaur that lived?|What independent evidence would you need to show that a fragment belongs to a dinosaur and comes from older rock than other finds?',
    'Triassic:A time on Earth before the Jurassic.|hip:The place where a hind leg meets the body.|lineage:A branch of living things linked by descent.|assemblage:A set of fossils found in the same deposit.');

  dinosaurGuide('other-plant-eating-dinosaurs', 'oryctodromeus', 'duck-bills-and-relatives dome-heads horned-dinosaurs', [
    ['Proceedings B: A dinosaur found in a burrow', 'https://europepmc.org/article/PMC/PMC2176205'],
    dinoDirectory('Heterodontosaurus', 'heterodontosaurus'), dinoDirectory('Hypsilophodon', 'hypsilophodon')
  ],
    'These mostly small plant eaters had many shapes.|This shelf gathers several small-bodied ornithischian branches, including Heterodontosaurus and the burrow-dwelling Oryctodromeus.|The shelf compares lineages of ornithischians outside the better-known armored, horned and duck-billed groups. It is not a single formal family.',
    'Look for small bodies with long back legs.|Many were lightly built and walked on two legs. Look closely at the mouth: Heterodontosaurus even had tusk-like teeth.|Compare hind-limb proportions, jaw structure and teeth rather than trying to identify these animals by their small size. Distinct branches could look alike at a glance.',
    'Their mouth shapes give clues about eating plants.|Most had teeth suited for plant food, but an unusual tooth or beak does not reveal everything an animal ate.|Plant-processing teeth unite many examples as a useful comparison, not as an exclusive family trait. The diet of a particular species can still be uncertain without food remains.',
    'Oryctodromeus bones were found inside a fossil burrow.|An adult and two young Oryctodromeus were found together in a burrow that had filled with sediment.|The bones and sediment-filled tunnel are two independent lines of evidence. They support burrowing in Oryctodromeus, but do not establish that all its relatives dug burrows.',
    'What clues would show who dug a tunnel?|If bones turned up in a tunnel, how would you tell whether that animal dug it or just moved in?|How would you use tunnel shape, sediment layers and the size of the skeletons to distinguish a burrow from a crack filled later?',
    'burrow:A tunnel or hole used by an animal.|tusk:A long tooth that sticks out.|sediment:Loose material such as sand or mud.|ornithischian:A dinosaur from a major branch containing many plant eaters.');

  dinosaurGuide('short-armed-feathered-dinosaurs', 'linhenykus', 'long-clawed-dinosaurs raptors-and-feathered-cousins', [
    ['University of Bristol: Claws of alvarezsaurs', 'https://www.bristol.ac.uk/news/2023/february/dinosaur-claws-used-for-digging-and-display.html'],
    ['PNAS: The hand of Linhenykus', 'https://ivpp.cas.cn/sourcedb/zw/rck/yszj/202311/P020140314386792359707.pdf']
  ],
    'Many alvarezsaurs had small bodies and tiny arms.|Alvarezsaurs were birdlike theropods. Later members such as Mononykus had very short arms, unlike earlier forms with longer hands.|Alvarezsauroids ranged from early Jurassic forms with several usable fingers to highly specialized, small-bodied Late Cretaceous forms.',
    'Look for short arms with one large claw.|The later forms often had a stout claw and tiny outer fingers. Earlier Haplocheirus had a less specialized hand.|In later forms, look for a stout inner finger and shortened forelimb bones. The small outer digits may be reduced or lack finger bones altogether.',
    'They balanced on two slender back legs.|They were two-legged theropods related to other feathered dinosaurs. Their hand shapes changed across the branch.|Skull and limb traits tie these bipedal theropods together. Later species shared some forelimb specializations, but preserved feathers do not tell us what covered every species.',
    'Linhenykus had just one working finger on each hand.|Unlike relatives that still had tiny extra fingers, Linhenykus had bones for just one working finger on each hand.|Only the inner finger retains its finger bones in Linhenykus. Digging is plausible for some alvarezsaur hands, but exactly what this species did with its claw is unknown.',
    'What can one sturdy finger do by itself?|What would work differently if a hand had just one claw instead of several?|What signs of wear or muscle attachment might help test whether a claw repeatedly dug into hard material?',
    'finger:A movable part of a hand.|stout:Thick and sturdy.|digit:A finger or toe.|muscle attachment:A place where a muscle connects to bone through a tendon.');

  function topicBranch({ subject, group, family, familyName, science }) {
    if (subject === 'dinosaurs') {
      family ||= science?.family;
      const name = (typeof family === 'object' ? family?.name : familyName || family) || '';
      const key = slug((typeof family === 'object' ? family?.id : family) || name);
      return [key ? dinosaurFamily(`dinosaur-${key}`, name || key) : 'dinosaurs-and-fossils'];
    }
    if (subject === 'science') {
      const known = ['biology', 'chemistry', 'physics', 'earth-science', 'space', 'technology', 'dinosaurs-and-fossils']
        .find(id => group === id || group?.startsWith(`science-${id}`));
      if (known) return [known];
      const match = [
        [/matter|mix|molecul|atom|reaction|element|acid|polymers/, 'chemistry'],
        [/cells|evolution|microb|fung|habitat|food-web|genes|classification|ecosystem/, 'biology'],
        [/push|pull|energy|light|sound|machine|electric|gravity|magnet|pressure|heat|wave/, 'physics'],
        [/rock|weather|climat|plate|soil|water-cycle/, 'earth-science'],
        [/solar|galax|stars|planets|orbit|telescope/, 'space'],
        [/fossil|dino|deep-time/, 'dinosaurs-and-fossils'],
        [/robot|comput|coding|design|network/, 'technology']
      ].find(([pattern]) => pattern.test(group || ''));
      return [match?.[1] || 'science'];
    }
    if (subject === 'earth-and-space') return [/sun-neighbors|beyond-home|^space|solar|galax|telescop/.test(String(group).replace(/^earth-and-space-/, '')) ? 'space' : 'earth-science'];
    if (subject === 'plants' || subject === 'health-and-feelings') return [shelfGroups[group] || (subject === 'plants' ? 'plants' : 'my-body-and-feelings')];
    return [subject];
  }

  const nodes = new Map();
  function addNode(def) {
    const { path } = def;
    const id = path[path.length - 1] || 'home';
    const node = { ...def, id, children: [], pages: [], count: 0, links: [] };
    nodes.set(id, node);
    return node;
  }
  profiles.forEach(addNode);
  const root = nodes.get('home');
  root.unclassified = [];
  const lookup = new Map();

  function dinosaurFamily(id, title) {
    if (nodes.has(id)) return id;
    const guide = dinosaurGuides.get(id);
    if (guide) addNode({ ...guide, name: title });
    else addNode(profile(`${dinopath}/${id}`, title, '🦕', null, 'dinosaurs-and-fossils birds', 'dinos fossil',
      'These dinosaurs belong to one named family.|These dinosaur pages are grouped by their proposed family relationships.|A named dinosaur family is a hypothesis about ancestry based on comparisons of shared traits.',
      'Compare teeth, bones, and other fossil clues.|Look for features repeated in the fossils, even when species differ in size or shape.|Compare preserved traits across several members and an animal outside the family; note parts that are still unknown.',
      'Scientists group them by signs of kinship.|A family name points to shared ancestry, not necessarily the same food or way of walking.|Shared derived traits help distinguish a lineage from relatives that retained earlier versions of those features.',
      'One new fossil can change the family tree.|A skeleton with bones no one had seen before can change how a dinosaur is grouped.|When a new fossil preserves diagnostic features that were missing before, a new family tree may explain more evidence with fewer assumed changes.',
      'Which body parts would you compare first?|Which two fossils would you compare to test a suggested relationship?|How might you distinguish a trait inherited from an ancestor from a similar trait that evolved independently?',
      'family:A named group of related kinds of living things.|fossil:Preserved remains or traces of past life.|ancestry:Relationships through earlier generations.|derived trait:A feature that changed from an earlier form in a lineage.'));
    return id;
  }

  function place(record, kind, choices) {
    const page = { id: record.id, kind, name: record.name, href: `#/${kind}/${encodeURIComponent(record.id)}`, record };
    const node = choices.map(id => nodes.get(id)).find(Boolean);
    if (!node || node === root || lookup.has(page.id)) {
      root.unclassified.push(page);
      return;
    }
    node.pages.push(page);
    lookup.set(page.id, [node, page]);
  }
  for (const a of window.CRITTERS || []) place(a, 'animal', animalBranch(a));
  for (const t of window.PATCH_TOPICS || []) place(t, 'topic', topicBranch(t));
  for (const node of nodes.values()) {
    if (node === root) continue;
    const parent = node.path[node.path.length - 2] || 'home';
    nodes.get(parent).children.push(node);
  }
  const isUnder = (ancestor, child) => ancestor.path.every((id, i) => id === child.path[i]);
  const pathTo = id => nodes.get(id).path.slice();
  const alphabet = (a, b) => a.name.localeCompare(b.name, 'en');
  nodes.get('biology').links = ['animals', 'plants', 'body-systems'].map(pathTo);

  function finish(node) {
    node.pages.sort(alphabet);
    if (node.id === 'dinosaurs-and-fossils') node.children.sort(alphabet);
    node.children.forEach(finish);
    node.count = node.pages.length + node.children.reduce((n, child) => n + child.count, 0);
    const suggested = lookup.get(node.start);
    const extra = node.id === 'biology' ? lookup.get('plants-make-food') : null;
    node.start = suggested && isUnder(node, suggested[0]) ? suggested[1] :
      node.pages[0] || node.children.find(child => child.count)?.start || extra?.[1] || null;
    // Planned dinosaur shelves are not link targets until they have a live page.
    if (dinosaurGuides.has(node.id)) node.compare = node.compare.filter(id => nodes.has(id));
    node.compare = node.compare.map(pathTo);
  }
  finish(root);
  window.PATCH_TREE = root;
  window.PATCH_TREE_FIND = id => lookup.get(id)?.[0].path.slice() || null;
})();
