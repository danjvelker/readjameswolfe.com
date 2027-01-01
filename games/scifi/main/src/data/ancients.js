// Whoever lived out here before anybody. Four peoples, all of them gone, or as good as. Nobody aboard can speak to
// them: there is only what they left in the ground, and what can be made of it. See sim/digs.js for how it is done.

// The sorts of thing that are dug up. A heap of one sort is never enough by itself: names are no use without
// something for them to do. `after`: what has to have been worked out before one of these can be read at all.
export const TRACES = {
  noun: { name: 'Names', one: 'a name', note: 'Single words for things: a cup, a door. A hundred of them are still only a list.' },
  verb: { name: 'Doings', one: 'a word for doing something', after: 'words', note: 'Words for doing things. With these, a list of names begins to be a sentence.' },
  key: { name: 'Key stones', one: 'a key stone', after: 'words', note: 'The same thing said twice, in two sorts of writing. One of them is worth a shelf of anything else.' },
  life: { name: 'Everyday things', one: 'an everyday thing', note: 'Combs, toys and dinner. This is how they lived, when they were not being ancient.' },
  metal: { name: 'Metalwork', one: 'a piece of metalwork', note: 'What they could make, and how hot they could make it.' },
  machine: { name: 'Workings', one: 'part of a machine', after: 'language', note: 'Parts of something that did something. Without the words on them, nobody can say what.' },
};
export const TRACE_IDS = Object.keys(TRACES);

// What there is to be worked out about each of them. `needs`: how many of each sort have to have been read.
// `or`: another way to do it. `after`: what has to have been worked out first. `turns`: how long it then takes.
export const STEPS = {
  words: { name: 'A list of words', needs: { noun: 3 }, turns: 2 },
  grammar: { name: 'A whole sentence', needs: { verb: 2 }, after: ['words'], turns: 3 },
  language: { name: 'The language', needs: { key: 1 }, or: { noun: 6, verb: 4 }, after: ['grammar'], turns: 5 },
  ways: { name: 'How they lived', needs: { life: 3 }, turns: 3 },
  metal: { name: 'How they made things', needs: { metal: 3 }, after: ['words'], turns: 4 },
  machine: { name: 'What the machines were for', needs: { machine: 3 }, after: ['language'], turns: 5 },
  whole: { name: 'The whole of it', needs: {}, after: ['language', 'ways', 'metal', 'machine'], turns: 8 },
};
export const STEP_IDS = Object.keys(STEPS);

// finds: for each sort, [what it is when it comes out of the ground, what it turned out to be].
// learn: what is said when each thing has been worked out. meet: a very old person, still there.
export const ANCIENTS = {
  dozen: { name: 'The Dozen', color: '#e6b85c', say: 'They counted in twelves. Everything that they left is in sets, with one missing.', about: 'Makers of very small, very exact things. They had twelve of everything, and a word for the thirteenth that was never said indoors.',
    finds: {
      noun: [['A brass tag, with one sign on it', '“Key”'], ['A brass tag, bent', '“Left hand”'], ['A disc with one sign, worn smooth', '“Breakfast”'], ['A tag on a wire', '“Spare”'], ['A tag, still on its hook', '“Wednesday”, or something very like it'], ['A tag in a box of its own', '“Mother”'], ['A tag with a hole burnt in it', '“Kettle”']],
      verb: [['A row of tags on one wire', '“to wind”'], ['A plate from beside a door', '“to wait your turn”'], ['A plate with a small hammer on it', '“to hit it again”'], ['A strip of brass, folded twice', '“to put back where you found it”'], ['A lid with writing inside', '“to apologise”']],
      key: [['A plate with the same notice on it twice', 'Fire regulations, in tags and in knots'], ['A ledger, with two sorts of writing', 'One debt, as each side remembered it']],
      life: [['Eleven cups', 'A set of twelve. Somebody left with one'], ['A game with twelve sides and no board', 'It takes eleven players, and one to keep quiet'], ['A very small chair', 'For a clock to sit on'], ['A calendar with a page cut out', 'They all have the same page cut out'], ['A comb with twelve teeth', 'They had twelve of something to comb']],
      metal: [['A hinge that weighs nothing', 'It weighs something on the twelfth swing'], ['A nail that has not rusted', 'It rusts, and then thinks better of it'], ['A spring, still wound', 'It has been pushing for nine thousand years'], ['A bar with a seam down the middle', 'It was broken, and mended itself'], ['A button', 'It is the hardest thing aboard']],
      machine: [['A wheel inside a wheel', 'The other eleven go round this one'], ['A box that ticks when it is lonely', 'It was a part of something larger'], ['A rack of very small bells', 'They ring before a thing breaks, and not after'], ['Half of an escapement', 'It lets out one twelfth of whatever is behind it'], ['A crank with no machine', 'The machine is the crank']],
    },
    learn: {
      words: 'Seven tags have been put in order. They are labels, for a cupboard that was eleven metres high.',
      grammar: 'One whole sentence can be read. It says: “Whoever has the twelfth cup, put it back.”',
      language: 'They can be read. Most of what they wrote down was numbers, and most of the rest was about whose turn it was.',
      ways: 'They lived in houses of twelve. When there was a thirteenth, everybody was very polite, and the house was pulled down.',
      metal: 'The metal is put together out of twelve thin skins. If one of them is cut, the other eleven grow over it.',
      machine: 'Eleven small wheels turn one, and the one turns the eleven. It should not go at all. It has been going since before there were people.',
      whole: 'They knew what the thirteenth was. It was the way out. They were ashamed of it, and in the end they all used it.',
    },
    meet: { title: 'Somebody is winding a clock', text: 'There is a light on, at the bottom of the dig. An old person made of brass and string is sitting on a very small chair, winding a clock. They hold up eleven fingers to {a}, and wait.',
      picks: [
        ['Hold up one finger', ['Xenohistory', 'Anthropology', 'Diplomacy'], 0.5, ['They look at it for a long time. Then they get up, and put something in {a}’s hand, and close the hand.', { relic: 'key' }], ['It was the wrong finger. They turn the chair round, and go on winding.', { stress: 3 }]],
        ['Help to wind the clock', ['Mechanical Engineering', 'Machine Communion', 'Electronics'], 0.6, ['It takes an hour. They say one word at every turn, and {a} has written them all down. Nobody can read any of it.', { relic: 'verb' }], ['The spring slips, and {a} is hit on the thumb. They pat the thumb, and say something kind, probably.', { hurt: 8 }]],
        ['Leave them to it', [], 1, ['They do not look up. In the morning there is no light, and the clock has stopped.', { calm: 3 }]],
      ] } },

  under: { name: 'The Downward', color: '#6fc3b0', say: 'They built downwards. The front door is always at the top, and the attic is the deepest room.', about: 'Diggers, and mapmakers. All of their maps are drawn from below, and in most of them the sky is marked as a hazard.',
    finds: {
      noun: [['A shard with one scratched sign', '“Floor”'], ['A shard, from the rim of a bowl', '“Salt”'], ['A tile with one sign pressed in it', '“Uncle”'], ['A shard with a thumbprint', '“Rope”'], ['A pebble with a sign on it', '“Up”. It is used as a swear word'], ['A tile, glazed on the wrong side', '“Ceiling”, which was the same word as “table”'], ['A shard with a hole for a string', '“Lamp”']],
      verb: [['A tile with an arrow on it', '“to go down”'], ['A long tile, in two pieces', '“to go further down”'], ['A tile from the top of a stair', '“to shut it behind you”'], ['A strip of clay with five signs', '“to dig with a friend”'], ['A tile found under another tile', '“to hide from the weather”']],
      key: [['A slab, written on both sides', 'A treaty: theirs on the bottom, and somebody else’s on the top'], ['A map, with two sets of names', 'One is for going down, and one is for coming back']],
      life: [['A lamp for holding in the mouth', 'They had nowhere else to put it'], ['A bowl with a lid on the bottom', 'They ate from underneath'], ['A door, used as a headstone', 'They used their dead as doors, so that somebody would always be in'], ['A doll with no eyes', 'It has very good ears'], ['A rope with names tied in it', 'A family, going back four hundred knots']],
      metal: [['A spade that is still sharp', 'It has been sharpened by the ground'], ['A prop, as thin as a finger', 'It was holding up a street'], ['A bracket that leans the wrong way', 'It gets stronger as it is sat on'], ['A rivet the size of a loaf', 'It was put in from the far side'], ['A grey plate that is always cold', 'The heat goes down through it, and does not come back']],
      machine: [['A bell with a stone for a tongue', 'It rings when something hollow is under it'], ['A weight that hangs sideways', 'It points to the nearest hole'], ['A wheel with sand in it', 'It knows how far down it is'], ['A plate that hums at walls', 'It is polite. It asks them what is behind'], ['A winch with no rope', 'It pulled something other than rope']],
    },
    learn: {
      words: 'Six shards make a list. It is either a shopping list or a prayer, and there is salt on it.',
      grammar: 'One whole sentence can be read. It says: “Mind the sky.”',
      language: 'They can be read, if the page is held over the head. They had nineteen words for a debt, and none for a gift.',
      ways: 'They buried their tools, and used their dead as doors. Nobody was ever shut out, and nobody was ever alone.',
      metal: 'It is pressed, and not poured. The weight of a hill was let down on it for a year, by somebody with a rope and a great deal of patience.',
      machine: 'All of it is for listening to the ground. They could hear a cupboard through nine miles of rock, and knew what was in it.',
      whole: 'They were not hiding. There was something at the bottom that they were fond of, and every street goes a little nearer to it.',
    },
    meet: { title: 'Somebody is knocking, from underneath', text: 'The floor of the dig has been tapped on, three times. A slab goes back, and somebody very old and very pale looks out, with a lamp in their mouth. They look at the sky, and then at {a}, with great pity.',
      picks: [
        ['Offer to come down', ['Survival', 'Endurance', 'Anthropology'], 0.55, ['{a} is shown a room with one chair, one bowl and nine hundred doors. They are sent back up with something wrapped in cloth, and a pat on the head.', { relic: 'key' }], ['The stair is not made for knees. {a} is helped back up by somebody four times their age.', { hurt: 10 }]],
        ['Give them a hat', ['Empathy', 'Diplomacy', 'Negotiation'], 0.65, ['They put it on at once, and cry a little. They give {a} what they had in their own pocket, and shut the slab.', { relic: 'life' }], ['They put it in the lamp. It burns well. They seem to think that this is what it was for.', { calm: 1 }]],
        ['Knock three times, and go', [], 1, ['There is a pause. Then there are three knocks, further down, and then three more, further still. It goes on all night.', { calm: 3 }]],
      ] } },

  large: { name: 'The Large', color: '#e08a68', say: 'Everything is four times the size that it ought to be, and has been chewed.', about: 'Nobody is sure how large. What everybody took for temples are cots. What everybody took for the people were the children.',
    finds: {
      noun: [['A block with one sign on it', '“Dog”'], ['A block, chewed at one corner', '“Moon”'], ['A bead as big as a head, with a sign', '“No”'], ['A tablet with one huge sign', '“Bath”'], ['A block, painted once', '“Mine”'], ['A flat stone with a wobbly sign', 'A name. It is spelt three ways on the same stone'], ['A block from the bottom of a heap', '“Spoon”']],
      verb: [['A wall with a wobbly line along it', '“to run”'], ['Two blocks that fit together', '“to share”. They had to be prised apart'], ['A tablet with a very large full stop', '“to go to sleep”'], ['A slab with a handprint across the words', '“to not touch”'], ['A block with a picture on the back', '“to grow”']],
      key: [['A stone book, with pictures', 'One word to a page, and a picture of it. It is the best find of the century, and it is about a duck'], ['A nursery wall, in two alphabets', 'One for small hands, and one for very large ones']],
      life: [['A spoon, two metres long', 'For a very large child'], ['A rattle with a boulder in it', 'It still works. Nobody has enjoyed that'], ['A blanket pin the size of an anchor', 'The blanket was the field'], ['A tooth under a slab', 'There is a coin with it'], ['A stone animal on wheels', 'It is a dog, or perhaps a moon']],
      metal: [['A piece of a cot rail', 'It bends if it is hit, and not if it is leaned on'], ['A bell with teeth marks', 'The teeth came off worse'], ['A wheel, soft to the touch', 'It is softer the faster something comes at it'], ['A cup handle, the size of a door', 'It has never been hot'], ['A hook for hanging something from the sky', 'The sky is where it was hung']],
      machine: [['A wheel that hums a tune', 'It is the third verse of something'], ['A lamp that is afraid of the dark', 'It gets brighter when somebody near it is frightened'], ['A tap as tall as a house', 'It gives as much as is wanted, and then says a word'], ['A stone that rocks by itself', 'It stops when whoever is on it is asleep'], ['A very large button', 'Somebody has pressed it. Nothing has happened yet']],
    },
    learn: {
      words: 'The blocks spell things, if they are stacked in the right order and then knocked over.',
      grammar: 'One whole sentence can be read. It says: “Put it down, it is asleep.”',
      language: 'They can be read. It is all in very large letters, and is mostly about animals. Two people have had to leave the room.',
      ways: 'There were never any ruins of their parents. There are only nurseries, on nine worlds, all tidy, and all expecting somebody to be back by supper.',
      metal: 'It was made to be dropped. It is soft where it is hit hard, and hard where it is held, and nobody was ever hurt by it.',
      machine: 'All of them are for looking after somebody. They water things, and warm things, and hum, and do not need to be asked.',
      whole: 'The parents went to see about a noise. They were only going to be a minute. By the clock on the nursery wall, it has been eleven seconds.',
    },
    meet: { title: 'Something is looking over the hill', text: 'What everybody took for the hill has moved. It has a face, and the face is very young, and about the size of the landing field. It picks {a} up between two fingers, and holds them up to the light.',
      picks: [
        ['Sing to it', ['Performance', 'Empathy', 'Animal Handling'], 0.5, ['It knows the tune. It puts {a} down, very gently, and gives them its second best block.', { relic: 'noun' }], ['It sings back. Everybody can hear again by the evening.', { stress: 5 }]],
        ['Stand very still, and be a doll', ['Mental Fortitude', 'Endurance', 'Discipline'], 0.6, ['{a} is put to bed on a shelf, beside some other things. When it has gone to sleep they climb down, and do not go empty-handed.', { relic: 'machine' }], ['It has decided that {a} needs a bath.', { hurt: 6, stress: 4 }]],
        ['Point at the sky, and wave', [], 1, ['It looks up for a long time. It waves. It was still waving when the boat was too high to see it.', { calm: 4 }]],
      ] } },

  leavers: { name: 'The Leavers', color: '#b3aef2', say: 'There is never anything in the rooms. The floor has been swept, and there is a note.', about: 'They knew that they were leaving, and they did the washing-up first. Nobody has found out where they went, and the notes only say that it is not far.',
    finds: {
      noun: [['A glass slip with one mark', '“Home”. It has been crossed out'], ['A glass slip, from a drawer', '“String”'], ['A glass slip, in an envelope of lead', '“Key”'], ['A slip with a neat corner cut off', '“Everybody”'], ['A slip, turned to face the wall', '“Sorry”'], ['A slip that was under a doormat', '“Milk”'], ['A slip with a very small mark', '“Cat”. Wherever they went, the cat went too']],
      verb: [['A pane with one line on it', '“to sweep”'], ['A pane, polished on one side', '“to turn off at the wall”'], ['A pane hung by a door', '“to go first”'], ['A pane, folded like a letter', '“to follow on after”'], ['A pane with no marks at all', '“to have gone”']],
      key: [['A note, in glass and in paint', 'Instructions for whoever lives here next. They hoped that we would read one of them'], ['A window with the same line across it twice', 'Inside, it is written for them. Outside, it is for us']],
      life: [['A broom, hung up', 'It had been washed'], ['A cup, upside down, on a cloth', 'It was still a little damp'], ['A list with everything ticked', 'The last thing on it is the list'], ['A pair of slippers by a wall', 'They point at the wall'], ['A folded cloth', 'There is a corner turned down, for whoever is next']],
      metal: [['A frame with no glass in it', 'There is glass in it. It is very clean'], ['A handle on a blank wall', 'It is not for the wall'], ['A hinge that opens both ways at once', 'It is a great help to know which side you are on'], ['A latch, as thin as paper', 'Nothing gets past it: not air, not light, not draughts'], ['A curl of silver from a lock', 'It was the lock']],
      machine: [['A small thing, with bristles', 'It has done the floor while nobody was looking'], ['A bell-push', 'Somewhere, it has rung'], ['A lamp that goes out as you leave', 'It was always the last thing they did'], ['A frame that is colder on one side', 'The other side of it is somewhere else'], ['A box of very even dust', 'It is where it all went']],
    },
    learn: {
      words: 'The slips are labels from a row of hooks. There was a hook for everybody, and every hook is empty.',
      grammar: 'One whole sentence can be read. It says: “Please leave it as you would wish to find it.”',
      language: 'They can be read. They wrote nothing but notes to one another, and the notes are all kind.',
      ways: 'It took them eleven years to leave. Ten of those were cleaning.',
      metal: 'It is less a metal than an edge. It is where one thing stops, with the thing itself taken away.',
      machine: 'There was one machine in every room. It did the floors, saw to the lamps, and held the door.',
      whole: 'They are not gone. They are in the next room, and have been holding the door for us for eight thousand years. It was thought rude to call out.',
    },
    meet: { title: 'Somebody has stayed behind', text: 'A tall, thin person with a broom is standing in the last room, with a hand on a door that is not there. They look at {a}’s boots, and then at the floor, and sigh. Then they say something, very slowly and clearly. Nobody understands a word of it.',
      picks: [
        ['Take your boots off', ['Empathy', 'Etiquette', 'Diplomacy'], 0.6, ['They nod. They hand {a} a pane of glass, and say the same thing again, and touch it as they speak.', { relic: 'key' }], ['They nod, and hand {a} the broom. It is a large room.', { stress: 3 }]],
        ['Go through the door that is not there', ['Anomaly Analysis', 'Astral Projection', 'Reconnaissance'], 0.4, ['It is a very ordinary kitchen. Everybody in it looks round. {a} is given a cup of something, and shown out, and cannot remember the way.', { relic: 'life' }], ['It is a wall. They are very nice about it.', { hurt: 7 }]],
        ['Say sorry, and go out backwards', [], 1, ['They sweep up after {a}, all the way to the boat. When it lifts they are standing with one hand up, and the door is shut.', { calm: 3 }]],
      ] } },
};
export const ANCIENT_IDS = Object.keys(ANCIENTS);

// Where somebody lived, once: who, and how likely each of them is, how much there is, and how it can be told from up here.
// Everywhere else with ground to stand on, nobody ever did.
export const LIVED = {
  cinder: { of: { dozen: 3 }, rich: 0.8, sign: 'There is a straight line on the dark side, twelve kilometres long. Cinders do not do that.' },
  veil: { of: { leavers: 3, under: 1 }, rich: 0.8, sign: 'Under the cloud there is a patch of ground with no dust on it at all.' },
  marrow: { of: { large: 3, leavers: 1 }, rich: 1, sign: 'Some of the hills are the same hill.' },
  ossuary: { of: { under: 4, dozen: 1 }, rich: 1.2, sign: 'The white ridges have doorways in them. The doorways are all at the top.' },
  kettle: { of: { under: 2, dozen: 2 }, rich: 0.9, sign: 'Something on the sea bed is still in rows.' },
  thaw: { of: { large: 2, under: 2 }, rich: 1, sign: 'The ice has drawn back from a wall, and the wall goes on under the rest of it.' },
  pocket: { of: { dozen: 4 }, rich: 1.1, sign: 'The green is copper, and somebody brought it here. There are twelve heaps.' },
  twice: { of: { leavers: 2, large: 2 }, rich: 1, sign: 'There are gaps in the forest where no tree will stand. They are the shape of rooms.' },
  foundling: { of: { large: 3 }, rich: 1.1, sign: 'It was put into this orbit. There is a handle.' },
  slipper: { of: { leavers: 3 }, rich: 0.8, sign: 'The edge of the dark is a little too neat.' },
  blanket: { of: { leavers: 2, under: 1 }, rich: 0.9, sign: 'From above, the black woods have corners.' },
  bedpost: { of: { large: 4 }, rich: 1.3, sign: 'The long scratches are a height chart.' },
  locket: { of: { leavers: 3, dozen: 2 }, rich: 1.2, sign: 'Something has been polished that does not need to be.' },
  tick: { of: { dozen: 4 }, rich: 1.3, sign: 'The facets are numbered.' },
  snooze: { of: { under: 4 }, rich: 1.3, sign: 'The warm place under the ice has a street going down to it.' },
  doorknob: { of: { dozen: 3, leavers: 1 }, rich: 1, sign: 'One of the craters is a keyhole. It is probably only shaped like one.' },
  parlour: { of: { leavers: 2, large: 1, under: 1 }, rich: 1, sign: 'The oldest city has an older one for a cellar, and that one has a cellar too.' },
  scullery: { of: { large: 3, leavers: 1 }, rich: 1, sign: 'There is a plug at the bottom of the sea.' },
  candour: { of: { leavers: 4 }, rich: 1.3, sign: 'The low round houses were here before anybody that we know of. Somebody has wiped the doorsteps.' },
};

// Scans for what is under the ground. One after another to begin with, and any of them again after that.
export const SCANS = [
  { name: 'A long shadow scan', say: 'Early and late, when the light is low, even a buried wall throws a shadow.', hours: 4, odds: 0.5, short: 'Shadows' },
  { name: 'Ground radar', say: 'It goes down a few metres, and comes back with the shape of whatever it met.', hours: 7, odds: 0.7, short: 'Radar' },
  { name: 'A deep echo', say: 'One loud noise, and then a long time listening.', hours: 11, odds: 0.85, short: 'Echo' },
];
// Places to dig. `weigh`: what is likely to be in them. `deep`: which scan it takes to see one.
export const PLACES = {
  midden: { name: 'Rubbish heap', say: 'The best place to find out about anybody.', deep: 0, weigh: { noun: 5, life: 5, metal: 2, verb: 1 } },
  house: { name: 'House', say: 'Four rooms and a step.', deep: 0, weigh: { life: 5, noun: 3, verb: 3, metal: 1 } },
  works: { name: 'Workshop', say: 'There is a great deal of slag, and one good bench.', deep: 1, weigh: { metal: 6, machine: 3, noun: 2, verb: 2 } },
  school: { name: 'Schoolroom', say: 'There is writing on everything, up to about the height of an elbow.', deep: 1, weigh: { verb: 6, noun: 4, key: 1.6, life: 2 } },
  tomb: { name: 'Tomb', say: 'Shut from the inside.', deep: 2, weigh: { key: 2, life: 3, metal: 4, verb: 3 } },
  engine: { name: 'Engine hall', say: 'Very large, very quiet, and not quite cold.', deep: 2, weigh: { machine: 8, metal: 3, verb: 2, key: 1.2 } },
};
export const PLACE_IDS = Object.keys(PLACES);

// --- what it all comes to -----------------------------------------------------------------------------
// The wing has to be fitted out before anything. After that, each of these is a thing of theirs that can be made to
// work in some part of the ship. They are projects, like those in data/restore.js.
const DIG = ['Xenoarchaeology', 'Mechanical Engineering', 'Scavenging'], MAKE = ['Metallurgy', 'Fabrication', 'Machining'], OLD = ['Xenoarchaeology', 'Anomaly Analysis', 'Machine Communion'], PIPES = ['Life Support Engineering', 'Welding', 'Mechanical Engineering'];
export const WING = { name: 'Xenoarchaeology wing', say: 'It was built with the rest of the ship, for somebody who was going to come and did not. There are crates in the passage, addressed to them.',
  gives: ['Scans for ruins, on any world where somebody once lived', 'Digging parties', 'Somewhere to keep what they find, and to work it out'], needs: [['open', 'cargo'], ['built', 'feed1']],
  stages: [['Move the crates', 'They are labelled “This Way Up”, on every side.', 2, {}, ['Endurance', 'Logistics', 'Scavenging'], { hands: 3 }], ['Run the pipes', 'Air in, dust out. There is going to be a great deal of dust.', 3, { parts: 8, iron: 8 }, PIPES, { hands: 2 }], ['Put up the shelves', 'Nobody knows how big the things will be. They have been made adjustable.', 3, { iron: 10, wire: 3 }, DIG, { hands: 3 }]] };
const work = (of, step, room, name, say, give, effect, stages) => ({ of, step, room, name, say, gives: [give], needs: [['learned', of, step]], ...effect, stages });
export const OLD_WORKS = {
  skins: work('dozen', 'metal', 'workshop', 'Twelve skins', 'A plating of their metal, for anything that moves. If it is cut, it grows over.', 'Machines mend a little by themselves, all the time', { mend: 0.05 }, [['Roll the skins', 'Eleven is easy. The twelfth takes as long as the rest.', 5, { iron: 20, titanium: 4 }, MAKE], ['Go round with them', 'Every machine aboard is to have some, however it feels about it.', 5, { parts: 10 }, OLD, { hands: 2 }]]),
  wheels: work('dozen', 'machine', 'reactor', 'The eleven wheels', 'Eleven small wheels, and the one that they turn. It wants somewhere warm.', 'The reactor gives 14% more power', { on: 'output', by: 1.14 }, [['Cut the wheels', 'They have to be exactly alike, except for one.', 5, { copper: 16, bearing: 4 }, MAKE], ['Set them going', 'Nobody pushed it. It was only put down.', 4, { wire: 6 }, OLD]]),
  thirteenth: work('dozen', 'whole', 'engine', 'The thirteenth', 'The one that they never mentioned. It is a coil, and it goes round the outside of all the others.', 'A jump to another star costs 35% less star fuel', { on: 'jump', by: 0.65 }, [['Wind it', 'Twelve turns, and then another one, with the door shut.', 7, { copper: 24, silver: 3 }, MAKE, { hands: 2 }], ['Say so out loud', 'The count has to go up to thirteen. Somebody has to want to.', 5, { circuit: 4 }, OLD]]),
  coldplate: work('under', 'metal', 'storage', 'Pressed plate', 'It is made by sitting on it, more or less, for a long time.', 'The hull wears 25% more slowly', { on: 'hull', by: 0.75 }, [['Press it', 'With the largest weight aboard, and everybody’s boxes.', 6, { iron: 26, carbon: 8 }, MAKE, { hands: 2 }], ['Line the hull', 'From the inside. They never saw the sense in going out.', 5, { seal: 5 }, PIPES, { hands: 2 }]]),
  groundear: work('under', 'machine', 'xenoarch', 'The ground ear', 'A bell, a weight and a stone. It can hear a cupboard through nine miles of rock.', 'Scans for ruins take half as long, and find more', { ear: true }, [['Hang the bell', 'It must not touch anything, including the air, if that can be managed.', 4, { copper: 12 }, OLD], ['Teach it about planets', 'It was used to being inside one.', 4, { circuit: 3, wire: 4 }, OLD]]),
  deepstep: work('under', 'whole', 'hangar', 'The long stair', 'They knew how to go down without falling. It works for shuttles.', 'Every flight costs 22% less star fuel, and is 20% less dangerous', { on: 'flights', by: 0.78, also: { on: 'risk', by: 0.8 } }, [['Cut the steps', 'They are not in anything. They are only cut.', 7, { titanium: 6, iron: 16 }, OLD, { hands: 2 }], ['Walk down it once', 'Somebody has to be first. They had a word for that too.', 4, {}, ['Xenoarchaeology', 'Spacecraft Piloting', 'Mental Fortitude']]]),
  cotrail: work('large', 'metal', 'hangar', 'Cot rail', 'It is soft when it is hit, and it has been chewed by worse than asteroids.', 'Flights are 30% less dangerous', { on: 'risk', by: 0.7 }, [['Soften it', 'By asking. It is not clear why this works.', 5, { iron: 16, titanium: 3 }, MAKE], ['Put it round the craft', 'They look very safe, and rather silly.', 4, { parts: 8 }, DIG, { hands: 2 }]]),
  watering: work('large', 'machine', 'hydroponics', 'The very large tap', 'It gives each thing as much as it wants, and then says a word. The word is “bath”.', 'Crops grow 25% faster', { on: 'crops', by: 1.25 }, [['Get it through the door', 'In the end, the door was moved.', 5, { parts: 10 }, DIG, { hands: 3 }], ['Turn it on', 'A quarter of a turn. No more than that.', 4, { copper: 10, seal: 4 }, PIPES]]),
  nightlight: work('large', 'whole', 'common', 'The night light', 'It gets brighter when somebody near it is frightened. It was made for somebody much larger, and there is plenty to go round.', 'Everybody is calmer, all the time', { calm: 0.26 }, [['Find the switch', 'It does not have one. It has a tune.', 6, {}, OLD], ['Hang it in the middle', 'High up, where everybody can see it, and it can see everybody.', 5, { wire: 8, silicon: 8 }, DIG, { hands: 2 }]]),
  latch: work('leavers', 'metal', 'water', 'Paper latches', 'Nothing gets past one: not air, not light, not draughts.', 'Water and air are cleaned 25% faster', { on: 'air', by: 1.25 }, [['Cut them', 'They are as thin as paper, and have to be cut from the far side.', 5, { silver: 2, silicon: 10 }, MAKE], ['Hang one in every duct', 'They cannot be seen, and have to be counted.', 4, { seal: 4 }, PIPES, { hands: 2 }]]),
  bristles: work('leavers', 'machine', 'sanitation', 'The small thing with bristles', 'It does the floor while nobody is looking. There turn out to be several of it.', 'Every room is swept and tidied, a little, all the time', { sweep: 1.1 }, [['Ask it nicely', 'Somebody left it a note. In the morning, the note had been filed.', 5, {}, OLD], ['Look away', 'Everybody has to, all at once. It takes some organising.', 4, { parts: 6 }, ['Xenoarchaeology', 'Management', 'Logistics']]]),
  nextroom: work('leavers', 'whole', 'archive', 'A door on the latch', 'There is a door in the archive now, and somebody on the other side of it who likes things to be explained properly.', 'Studying is 35% quicker', { on: 'study', by: 1.35 }, [['Put up the frame', 'It is a very ordinary frame. It was cold on one side before it was up.', 7, { titanium: 4, silver: 2 }, OLD], ['Wipe your feet', 'Everybody. Properly.', 4, {}, OLD]]),
};
export const workFor = (of, step) => Object.keys(OLD_WORKS).find((k) => OLD_WORKS[k].of === of && OLD_WORKS[k].step === step) || null;
