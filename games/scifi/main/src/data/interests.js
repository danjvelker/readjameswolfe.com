// Personal interests. `work` means pursuing it does real (unassigned) ship work.
// `awe` lists the phenomenon types this interest makes a person susceptible to.
export const INTERESTS = {
  cooking: { label: 'Cooking', rooms: ['kitchen'], skills: ['Cooking'], work: 'cook', awe: ['dish'], doing: ['improvising in the kitchen', 'perfecting a stew nobody ordered', 'arguing with a saucepan'] },
  stars: { label: 'Stargazing', rooms: ['observation'], skills: ['Astronomy', 'Observation'], awe: ['astronomical', 'nuclear'], doing: ['watching the stars', 'sketching constellations', 'naming stars after coworkers'] },
  theology: { label: 'Theology', rooms: ['archive', 'observation', 'thaumic'], skills: ['Meditation', 'Ritualism'], awe: ['nuclear', 'astronomical', 'supernatural', 'artifact', 'person', 'dish', 'machine'], doing: ['contemplating the divine', 'annotating scripture', 'composing a small heresy'] },
  exoplants: { label: 'Strange Plants', rooms: ['hydroponics'], skills: ['Botany', 'Biomancy'], awe: ['plant'], experiment: 'plant', doing: ['talking to the plants', 'cross-breeding something inadvisable', 'playing music to a seedling'] },
  machines: { label: 'Old Machines', rooms: ['workshop', 'engine', 'storage'], skills: ['Mechanical Engineering', 'Machining'], work: 'fabricate', awe: ['machine'], doing: ['tinkering with a relic motor', 'building a device of unclear purpose'] },
  xenobiology: { label: 'Alien Life', rooms: ['xenolab'], skills: ['Zoology', 'Xenomedicine'], awe: ['specimen'], experiment: 'specimen', doing: ['staring at the specimens', 'reading aloud to a specimen'] },
  artifacts: { label: 'Artifacts', rooms: ['archive', 'cargo'], skills: ['Xenoarchaeology', 'Appraisal'], awe: ['artifact'], experiment: 'artifact', doing: ['handling an artifact without gloves', 'cataloguing relics by mood'] },
  music: { label: 'Music', rooms: ['recreation', 'common'], skills: ['Performance'], awe: ['person', 'machine'], perform: true, doing: ['playing a nine-string lute badly', 'rehearsing a drone opera'] },
  gambling: { label: 'Gambling', rooms: ['recreation'], skills: ['Sleight of Hand', 'Deception'], awe: ['supernatural'], doing: ['running a dice game', 'losing at cards with dignity'] },
  poetry: { label: 'Poetry', rooms: ['common', 'observation'], skills: ['Performance', 'Linguistics'], awe: ['astronomical', 'person'], perform: true, doing: ['reciting verse', 'searching for a rhyme for "bulkhead"'] },
  history: { label: 'Dead Civilisations', rooms: ['archive'], skills: ['Xenohistory', 'Anthropology'], awe: ['artifact'], doing: ['reading about dead empires', 'reconstructing an extinct etiquette'] },
  brewing: { label: 'Illicit Brewing', rooms: ['storage', 'foodproc'], skills: ['Organic Chemistry', 'Cooking'], awe: ['dish', 'plant'], brew: true, doing: ['tending a hidden still', 'sampling something from a coolant jug'] },
  fitness: { label: 'Physical Culture', rooms: ['recreation', 'cargo'], skills: ['Endurance', 'Acrobatics'], awe: ['person'], doing: ['lifting cargo for fun', 'running laps'] },
  duelling: { label: 'Duelling', rooms: ['armory', 'recreation'], skills: ['Blades', 'Discipline'], awe: ['person'], doing: ['practising bladework', 'fencing with a mop'] },
  magic: { label: 'Magical Theory', rooms: ['thaumic'], skills: ['Spellcraft', 'Thaumic Detection'], awe: ['supernatural', 'nuclear', 'artifact'], experiment: 'supernatural', doing: ['drawing chalk circles', 'attempting a minor summoning'] },
  shipvoice: { label: 'The Ship’s Voice', rooms: ['engine', 'reactor', 'ops'], skills: ['Machine Communion', 'Ship Attunement'], awe: ['machine', 'nuclear', 'supernatural'], experiment: 'machine', doing: ['listening to the hull', 'whispering to a coolant line'] },
  conspiracy: { label: 'Conspiracies', rooms: ['comms', 'archive', 'cargo'], skills: ['Cryptography', 'Investigation'], awe: ['astronomical', 'nuclear', 'artifact', 'supernatural'], snoop: true, doing: ['connecting pins with string', 'decoding the lunch menu'] },
  tidiness: { label: 'Cleanliness', rooms: ['sanitation', 'common', 'mess'], skills: ['Concentration', 'Discipline'], work: 'clean', awe: [], doing: ['alphabetising the mops', 'polishing a perfectly clean table'] },
  trade: { label: 'Private Enterprise', rooms: ['common', 'cargo'], skills: ['Trade', 'Bartering'], awe: [], doing: ['selling shares in a sandwich', 'negotiating bunk futures'] },
  healing: { label: 'Folk Medicine', rooms: ['medlab', 'medbay'], skills: ['Pharmacology', 'Restoration'], work: 'pharma', awe: ['person', 'plant'], doing: ['mixing a questionable tonic', 'reading pulses uninvited'] },
};

// Who gets which interests, beyond chance: occupations lean toward these.
export const INTEREST_IDS = Object.keys(INTERESTS);
