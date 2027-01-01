// The first quests of a voyage, and the remarkable people who turn up with a job in hand. Both are written like
// the rest: see the top of data/quests.js. Nearly all of them go the same way: something is asked for, it has to be
// found or made, and there is something at the end of it.
//   opening   it may be one of the two that are on the board on the first morning. Only rooms that are open at the start
//   guest     { rarity, species, occ, also }: who is asking. {who} is their name. An ending with `recruit: 'guest'` means
//             that they would like to stay (see sim/quests.js and sim/hires.js)
export const OPENINGS = [
  { id: 'lamps', kind: 'project', title: 'Forty-one lamps', from: 'engineering', room: 'common', early: true, opening: true,
    text: 'There are forty-one lamps in the passages that nobody has ever seen lit. {who} has looked inside one. There is nothing wrong with it. It was never connected.',
    reward: 'Light in the passages. Everybody would be a little calmer, for good.', takes: 'Two steps, and some wire.', start: 'wire',
    steps: {
      wire: { t: 'give', res: { wire: 20, circuit: 5 }, name: 'Put the wire by', say: 'Wire is drawn from copper in the Workshop. It can go a coil at a time.', done: 'It is all on one drum, with a label that says “lamps” and then, in other hands, “please”.', to: 'hang' },
      hang: { t: 'work', room: 'common', dept: 'engineering', skills: ['Electrical Engineering', 'Electronics'], n: 9, name: 'Connect them', say: 'They all meet behind a panel in the common room. It has been painted over four times.', label: 'Connecting the lamps', to: 'end:lit' } },
    ends: { lit: { good: true, text: 'They came on one after another, all the way down. People went for a walk, to see where it went.', gain: { boon: 'lamps', res: { parts: 12 }, authority: 3, think: ['The passages are lit', 8, 72] } } } },

  { id: 'kettle', kind: 'project', title: 'The big kettle', from: 'provisions', room: 'kitchen', early: true, opening: true,
    text: 'Behind the ovens, {who} has found a kettle that would hold a small person. It has a crack, and no lid. It was made so that the whole ship could have soup at once, and it has not been used since there was a whole ship.',
    reward: 'A great deal of soup, and the kettle.', takes: 'Two steps, and some copper.', start: 'metal',
    steps: {
      metal: { t: 'give', res: { copper: 20, seal: 6, plate: 2 }, name: 'Find it some copper and a lid', say: 'The crack wants copper, the rim wants seals, and the lid will have to be a hull plate.', done: 'The plate has “this way up” on it. It is being ignored.', to: 'mend' },
      mend: { t: 'work', room: 'kitchen', dept: 'engineering', skills: ['Welding', 'Metallurgy', 'Cooking'], n: 8, name: 'Mend the kettle', say: 'It has to be done from the inside, by somebody who does not mind the echo.', label: 'Mending the big kettle', to: 'end:soup' } },
    ends: { soup: { good: true, text: 'It took four hours to boil. The same soup was had by everybody, at the same time, and nobody complained of it until the morning.', gain: { boon: 'kettle', res: { meals: 30 }, think: ['Soup, out of the big kettle', 9, 60] } } } },

  { id: 'bell', kind: 'project', title: 'The ship has no bell', from: 'command', room: 'bridge', early: true, opening: true,
    text: 'There is a hook on the bridge, and a brass plate under it that says “BELL”. {who} has asked everybody, and nobody has ever seen one. It is felt that a ship ought to have a bell.',
    reward: 'A bell. Loyalty would creep up, for good.', takes: 'Two steps, and some metal.', start: 'metal',
    steps: {
      metal: { t: 'give', res: { copper: 24, iron: 14 }, name: 'Put the metal by', say: 'It ought to be bronze. It is going to be whatever there is.', done: 'Somebody has thrown in a spoon, for luck.', to: 'cast' },
      cast: { t: 'work', room: 'workshop', dept: 'engineering', skills: ['Metallurgy', 'Fabrication', 'Machining'], n: 9, name: 'Cast the bell', say: 'It is poured once. If it has a bubble in it, it will sound like a bucket for ever.', label: 'Casting the ship’s bell', to: 'end:rung' } },
    ends: { rung: { good: true, text: 'It does sound a little like a bucket. It is a good bucket. Everybody stopped what they were doing, and then pretended that they had not.', gain: { boon: 'bell', authority: 5, think: ['The ship has a bell', 8, 72] } } } },

  { id: 'warmwall', kind: 'project', title: 'The warm wall', from: 'lifesupport', room: 'waste', early: true, opening: true,
    text: '{who} has noticed that one wall in Waste Reclamation is always warm, and that it drips. There is a pipe behind it, and it has been leaking good water into the wall for as long as there has been a wall.',
    reward: 'Some clean water every day, for good.', takes: 'Two steps, and a good many seals.', start: 'seals',
    steps: {
      seals: { t: 'give', res: { seal: 12, parts: 15, bearing: 3 }, name: 'Put the fittings by', say: 'Every joint in it wants a new seal, and it was built by somebody who was fond of joints.', done: 'They are in a bucket. The bucket is under the drip.', to: 'pipe' },
      pipe: { t: 'work', room: 'waste', dept: 'lifesupport', skills: ['Life Support Engineering', 'Welding', 'Mechanical Engineering'], n: 9, name: 'Take down the wall', say: 'And then put it up again, which is the part that gets forgotten.', label: 'Mending the pipe in the wall', to: 'end:dry' } },
    ends: { dry: { good: true, text: 'The wall is cold. The moss that lived on it has been given a saucer.', gain: { boon: 'warmwall', res: { water: 120 }, think: ['They found where the water was going', 6, 60] } } } },

  { id: 'hens', kind: 'barter', title: 'Nine hens', from: 'the *Small Mercies*', tone: 'kind', room: 'hydroponics', early: true, opening: true,
    text: 'A farm boat is going by, and has nine hens that do not get on with the other hens. They would like to see them go to a good home. They are short of iron for the axle, and of something for the crew to eat that is not eggs.',
    reward: 'Nine hens, and what comes out of them.', takes: 'One step.', start: 'trade',
    steps: { trade: { t: 'give', res: { iron: 20, garden: 8, food: 25 }, name: 'Send across iron and vegetables', say: 'They will wait. They are in no hurry, and neither are the hens.', to: 'end:hens' } },
    ends: { hens: { good: true, text: 'The hens have come aboard, in single file. One of them has taken over the chair by the trays, and it has been decided not to argue.', gain: { boon: 'hens', think: ['There are hens', 11, 96] } } } },

  { id: 'scrapbarge', kind: 'barter', title: 'Any old iron', from: 'the *Waste Not*', tone: 'plain', room: 'hangar', early: true, opening: true,
    text: 'A scrap barge has slowed down to look. It has a hold full of things that were expensive once, and no wire to tie them down with. It would like wire and bearings. It would leave the things that fall off anyway.',
    reward: 'Titanium, a servo or two, and some of everything.', takes: 'One step.', start: 'trade',
    steps: { trade: { t: 'give', res: { wire: 16, bearing: 10 }, name: 'Make them wire and bearings', say: 'The Workshop can make both, out of copper and iron. The barge is playing a tune while it waits.', to: 'end:swapped' } },
    ends: { swapped: { good: true, text: 'The barge has tied everything down. What did not fit has been left in the hangar, in order of size.', gain: { res: { titanium: 14, servo: 2, magnet: 1, parts: 40 }, crates: 6, think: ['A very good swap', 6, 48] } } } },

  { id: 'postboat', kind: 'barter', title: 'The post is late', from: 'the post boat *Second Attempt*', tone: 'kind', room: 'hangar', early: true, opening: true,
    text: 'The post boat has run out of star fuel a little way off, with eleven years of letters in it. Some of them are for people aboard. It would not feel right about handing them over before it had been paid for the fuel, or rather before it had paid for it. It is a little confused.',
    reward: 'Eleven years of letters, and some parcels that nobody has claimed.', takes: 'One step.', start: 'fuel',
    steps: { fuel: { t: 'give', res: { fuel: 60, motor: 2, meals: 6 }, name: 'Send them fuel, a motor and dinner', say: 'It can go across a can at a time. They have sent a receipt for each can, by post.', to: 'end:post' } },
    ends: { post: { good: true, text: 'There were letters for nearly everybody. One was from a shop, about a kettle. It has been read aloud twice.', gain: { crates: 12, loyal: 4, stress: -5, res: { lens: 1 }, think: ['There was a letter', 12, 96] } } } },

  { id: 'boat', kind: 'voyage', title: 'The second-best shuttle', from: 'flight', room: 'hangar', early: true, opening: true,
    text: '{who} says that there is half a shuttle in the inner belt, and that it is the good half. It went out for iron, sixty years ago, and the crew walked home, which is a thing that is still talked about. It only wants a motor, and somebody to sit in it.',
    reward: 'A hold that was full of iron when it was left, and the parts of a shuttle.', takes: 'Two steps, one of them a flight.', start: 'motor',
    steps: {
      motor: { t: 'give', res: { motor: 3, bearing: 6, wire: 6 }, name: 'Make it a motor', say: 'Everything in the list can be made in the Workshop.', done: 'It has been tried on a bench. The bench has been brought back.', to: 'fetch' },
      fetch: { t: 'fly', site: 'rosary', n: 1, name: 'Go and get it', say: 'Any flight to the belt will do.', done: 'It started the first time. It would like it known that there was never anything wrong with it.', to: 'end:home' } },
    ends: { home: { good: true, text: 'It came in backwards, and very slowly, to applause. There was a sandwich in it. It has gone to Science.', gain: { craft: 30, res: { iron: 40, titanium: 8, parts: 35, servo: 1 }, think: ['The old shuttle came home', 8, 60] } } } },
];

export const GUESTS = [
  // --- epic ------------------------------------------------------------------------------------------
  { id: 'gear', kind: 'guest', guest: { rarity: 'epic', species: 'orc', occ: 'machinist', also: ['engineer', 'hullmech'] }, title: 'A bet about a gear', from: 'the *Close Tolerance*', tone: 'plain', room: 'workshop', early: true,
    text: '{who} can cut a gear by eye. They have said so in front of people, and money has changed hands. They have hands like shovels and the best lathe for a light year, and no metal to put in it. They would like to borrow some, and a corner of the Workshop.',
    reward: 'The gear. Somebody who can cut a gear by eye.', takes: 'Two steps.', start: 'metal',
    steps: {
      metal: { t: 'give', res: { nickel: 12, iron: 25, bearing: 6 }, name: 'Find them good metal', say: 'It has to have nickel in it. They can smell if it has not.', done: 'They have tapped every piece of it, and put one back.', to: 'cut' },
      cut: { t: 'work', room: 'workshop', dept: 'engineering', skills: ['Machining', 'Fabrication', 'Metallurgy'], n: 10, name: 'Hold the other end', say: 'It is the size of a table. They have asked for quiet, and for somebody to hold the other end.', label: 'Holding the other end of a gear', to: 'end:true' } },
    ends: { true: { good: true, text: 'It has two hundred and eleven teeth. It was measured, in front of witnesses, and it was out by less than the ruler. {who} has given the winnings to the witnesses.', gain: { boon: 'gearwork', recruit: 'guest', think: ['We saw somebody cut a gear by eye', 9, 72] } } } },

  { id: 'nothinggrows', kind: 'guest', guest: { rarity: 'epic', species: 'elf', occ: 'botanist', also: ['pharmacist', 'foodmech'] }, title: 'It has never flowered', from: 'the *Long Wait*', tone: 'kind', room: 'hydroponics', early: true,
    text: '{who} is two hundred and nine, and has spent ninety of it on one plant. It has never flowered. They have tried everything except feeding it properly, because phosphorus is dear and they are not. They have asked if it could stand in your light for a while.',
    reward: 'A cutting, if there is ever anything to cut.', takes: 'Three steps.', start: 'feed',
    steps: {
      feed: { t: 'give', res: { phosphorus: 14, nitrogen: 12, water: 90 }, name: 'Feed it properly', say: 'Phosphorus comes out of old sea beds, and comets. Marrow has a good deal of it.', done: 'It has put out a leaf. {who} had to go and sit in the corridor.', to: 'light' },
      light: { t: 'wait', hours: 48, name: 'Leave it in the light', say: 'Two days. Nobody is to talk to it about flowering.', done: 'There is a bud. Nobody has talked to it about the bud.', to: 'sit' },
      sit: { t: 'work', room: 'hydroponics', dept: 'provisions', skills: ['Botany', 'Biomancy', 'Empathy'], n: 7, name: 'Sit up with it', say: 'It ought not to be alone for this.', label: 'Sitting up with a plant', to: 'end:flower' } },
    ends: { flower: { good: true, text: 'It was white, and about the size of a thumbnail, and it lasted for twenty minutes. {who} said that it was quite all right, and that they had only wanted to know.', gain: { boon: 'thumbnail', recruit: 'guest', think: ['It flowered', 12, 96] } } } },

  { id: 'inspector', kind: 'guest', guest: { rarity: 'epic', species: 'savrin', occ: 'cook', also: ['quartermaster', 'xenobiologist'] }, title: 'Dinner for one', from: 'the restaurant ship *Reservation Only*', tone: 'plain', room: 'kitchen', early: true,
    text: '{who} had the best table for six light years, until the critic came and did not finish. The critic is coming back. {who} has a menu and a knife, and nothing at all to put between them.',
    reward: 'A review. What is left over. The cook, perhaps.', takes: 'Two steps.', start: 'larder',
    steps: {
      larder: { t: 'give', res: { garden: 26, meat: 12, salt: 14 }, name: 'Fill the larder', say: 'Vegetables out of real soil, something that was once an opinion, and salt.', done: 'They smelled each carrot, and thanked most of them.', to: 'cook' },
      cook: { t: 'work', room: 'kitchen', dept: 'provisions', skills: ['Cooking', 'Chemistry', 'Management'], n: 8, name: 'Help with the nine courses', say: 'There is a course which is only a smell. It takes two people.', label: 'Cooking for a critic', to: 'end:plate' } },
    ends: { plate: { good: true, text: 'The critic finished. Then the critic asked, in a small voice, if there was any more of the smell.', gain: { res: { fine: 14, meals: 20 }, recruit: 'guest', think: ['We had what was left of the nine courses', 12, 72] } } } },

  { id: 'fastest', kind: 'guest', guest: { rarity: 'epic', species: 'human', occ: 'pilot', also: ['prospector', 'astrogator'] }, title: 'The fastest way round', from: 'the racing yacht *Overdraft*', tone: 'plain', room: 'hangar', early: true,
    text: '{who} holds the record for going round this star, and has just been told that somebody else does now, by four seconds. They mean to do something about it. The yacht wants lighter cells and a good deal of fuel. They have an overdraft, and it is the yacht.',
    reward: 'Half of the prize. What they know about going fast.', takes: 'Two steps.', start: 'cells',
    steps: {
      cells: { t: 'give', res: { lithium: 14, aluminium: 18, fuel: 90 }, name: 'Lighten the yacht', say: 'Lithium for the cells and aluminium for the frame. The pale dust off a dry moon is full of it.', done: 'They have taken out the seat as well. And the door.', to: 'race' },
      race: { t: 'wait', hours: 20, name: 'Listen for them', say: 'They have left the radio on. It is mostly singing.', to: 'end:record' } },
    ends: { record: { good: true, text: 'Nine seconds. They came in with no fuel, no door and the other record holder, who had broken down on the way and been given a lift.', gain: { boon: 'fastline', crates: 10, recruit: 'guest', think: ['We watched them go round', 9, 60] } } } },

  { id: 'fortydoses', kind: 'guest', guest: { rarity: 'epic', species: 'mycelian', occ: 'pharmacist', also: ['medic', 'xenochemist'] }, title: 'Forty doses', from: 'the ferry *Very Nearly There*', tone: 'kind', room: 'kitchen',
    text: 'There are forty people on a ferry, and they have all gone slightly blue. {who} is one of the passengers. They know exactly what it is, and what would put it right. They have a saucepan, and have asked if anybody has any chlorine.',
    reward: 'The recipe. Forty people who are the right colour.', takes: 'Two steps.', start: 'salts',
    steps: {
      salts: { t: 'give', res: { chlorine: 14, phosphorus: 8, medical: 10 }, name: 'Find what goes in the saucepan', say: 'Chlorine comes off dried-up seas, and out of the clouds of hot worlds.', done: '{who} has labelled it all, in three alphabets, one of which is smells.', to: 'brew' },
      brew: { t: 'work', room: 'kitchen', dept: 'medical', skills: ['Pharmacology', 'Chemistry', 'Cooking'], n: 7, name: 'Boil it up', say: 'It has to be stirred for eleven hours, in one direction.', label: 'Stirring forty doses', to: 'end:pink' } },
    ends: { pink: { good: true, text: 'Thirty-nine of them are pink again. The fortieth turns out to have always been blue, and has been very nice about it.', gain: { boon: 'recipe', recruit: 'guest', authority: 4, think: ['Forty people are the right colour', 9, 72] } } } },

  { id: 'quietbox', kind: 'guest', guest: { rarity: 'epic', species: 'ooloth', occ: 'roboticist', also: ['engineer', 'technomancer'] }, title: 'A box that will not stop praying', from: 'the salvage tug *Finders*', tone: 'plain', room: 'workshop',
    text: '{who} has cut something out of a wreck that belonged to the OAH. It is a box, and it prays. It has been praying at them for a month. They think that it could be taught to do sums instead, with a new set of contacts and somewhere quiet to work.',
    reward: 'A mind, in a box, with no beliefs.', takes: 'Two steps.', start: 'contacts',
    steps: {
      contacts: { t: 'give', res: { silver: 12, silicon: 18, circuit: 10 }, name: 'Make it new contacts', say: 'Silver does not corrode, and has no opinions.', done: 'Nobody has wanted to sit next to it. {who} has all eight arms round it.', to: 'teach' },
      teach: { t: 'work', room: 'workshop', dept: 'engineering', skills: ['Electronics', 'Machine Communion', 'Teaching'], n: 11, name: 'Teach it to count', say: 'It gets as far as one, and then wants to talk about it.', label: 'Teaching a box to count', to: 'end:sums' } },
    ends: { sums: { good: true, text: 'It got to two. There was a long silence. It has not prayed since, and it has asked what comes after nine.', gain: { res: { logic: 3, lens: 2 }, recruit: 'guest', think: ['The box has stopped praying', 7, 60] } } } },

  { id: 'lapsed', kind: 'guest', guest: { rarity: 'epic', species: 'savrin', occ: 'securitychief', also: ['securityofficer', 'pilot'] }, title: 'Somebody who got away', from: 'a shuttle with no name', tone: 'plain', room: 'hangar',
    text: '{who} was held by the OAH for two years, and walked out. They have never said how. They know what its ships sound like when they are about to fire, and where not to be. The shuttle has holes in it. They would like to stop being in it.',
    reward: 'What they know. The OAH would find the ship harder to hit.', takes: 'Two steps.', start: 'holes',
    steps: {
      holes: { t: 'give', res: { plate: 8, tungsten: 5, seal: 10 }, name: 'Patch the shuttle', say: 'Tungsten for the edges, where it was hottest. Old stars have it, and dead ones.', done: 'They counted the plates as they went on. They count most things.', to: 'tell' },
      tell: { t: 'work', room: 'bridge', dept: 'command', skills: ['Tactics', 'Observation', 'Empathy'], n: 8, name: 'Listen to them', say: 'It comes out a little at a time. Somebody should have a pencil, and somebody should have a biscuit.', label: 'Writing it all down', to: 'end:told' } },
    ends: { told: { good: true, text: 'It filled two notebooks. At the end {who} asked if there was a room with a door that they could lock from the inside, and then did not lock it.', gain: { boon: 'twobooks', recruit: 'guest', think: ['We know what they sound like now', 6, 72] } } } },

  // --- legendary -------------------------------------------------------------------------------------
  { id: 'firstlamp', kind: 'guest', guest: { rarity: 'legendary', species: 'orc', occ: 'reactortech', also: ['engineer', 'physicist', 'machinist', 'hullmech'] }, title: 'Who lit the first one', from: 'the *Banked Fire*', tone: 'kind', room: 'reactor',
    text: 'There is a plate on every reactor in the sky, and the same name is on all of them. It is {who}. They are very old, and are going round saying goodbye to the ones that still run. They have put an ear to the hull of this one, and said “Oh dear”.',
    reward: 'It would run better than it did when it was new. They may not want to leave it.', takes: 'Three steps, and some things that are hard to find.', start: 'heart',
    steps: {
      heart: { t: 'give', res: { uranium: 10, boron: 10, magnet: 3 }, name: 'Find it what it has been missing', say: 'Uranium from a young blue star or a dead one, boron from somewhere with a temper, and magnets.', done: '{who} has laid it all out on a handkerchief, and is telling the reactor what each thing is.', to: 'open' },
      open: { t: 'work', room: 'reactor', dept: 'engineering', skills: ['Nuclear Engineering', 'Nuclear Physics', 'Thermodynamics'], n: 14, name: 'Be their hands', say: 'Theirs shake. They have asked for somebody else’s, and will say where to put them.', label: 'Rebuilding the heart of the reactor', done: 'There was a pencil in there. {who} had been wondering where that was.', to: 'listen' },
      listen: { t: 'hold', what: 'reactor', hours: 18, name: 'Let it settle', say: 'Most of a day, running steadily. They are going to sit with it.', to: 'end:well' } },
    ends: { well: { good: true, text: 'It makes no sound at all. {who} has taken the ear away, and said that there are two hundred others, and that they can wait.', gain: { boon: 'firstlamp', recruit: 'guest', authority: 5, think: ['They wrote their name on our reactor again', 12, 96] } } } },

  { id: 'wrongcentury', kind: 'guest', guest: { rarity: 'legendary', species: 'human', occ: 'archivist', also: ['xenoarchaeologist', 'researcher', 'commsofficer', 'administrator'] }, title: 'The wrong century', from: 'a very old lifeboat', tone: 'kind', room: 'hangar',
    text: 'The lifeboat has been out here for three hundred years, and {who} has just woken up in it. They wrote every book that was ever written about the builders of these ships. They would like to know what has happened since. They would also like some breakfast, and their glasses, which did not last.',
    reward: 'They remember things that nobody has written down.', takes: 'Two steps.', start: 'glasses',
    steps: {
      glasses: { t: 'give', res: { glass: 2, silver: 6, meals: 10 }, name: 'Make them a pair of glasses', say: 'Two lenses, out of good thick glass, and three hundred years of breakfast.', done: 'They put them on, and looked at everybody in turn, and said that we had not changed at all.', to: 'tell' },
      tell: { t: 'choose', name: 'Tell them what they have missed', say: 'They have a pencil ready. It is hard to know where to begin.', options: [
        { label: 'Tell them all of it', hint: 'The bad parts too. They will want to know who won.', to: 'end:all' },
        { label: 'Begin with the good parts', hint: 'There are some. Somebody will have to think of them.', to: 'end:good' }] } },
    ends: {
      all: { good: true, text: 'It took all night. {who} wrote it down without a word, and then tore out the last page, and asked if they might help to write a better one.', gain: { points: { astro: 10, chem: 8 }, recruit: 'guest', think: ['We told them everything', 8, 72] } },
      good: { good: true, text: 'The hens came up, and the post, and a bell. {who} laughed until they had to take the glasses off. Then they asked about the rest, and it was easier.', gain: { stress: -6, loyal: 4, recruit: 'guest', think: ['It has not all been bad', 11, 96] } } } },

  { id: 'nochart', kind: 'guest', guest: { rarity: 'legendary', species: 'ilyssan', occ: 'astrogator', also: ['pilot', 'researcher', 'firstofficer', 'commsofficer'] }, title: 'The one who will not use a chart', from: 'the *By Ear*', tone: 'plain', room: 'bridge',
    text: '{who} has been to every star there is, and has never looked at a chart. They hear them, they say. Lately they cannot hear the Hearth. They would like somebody to look, and then to go and see, because they do not want to be the only one who knows.',
    reward: 'They would show the ship how it is done. A jump would cost less, for good.', takes: 'Three steps. The whole ship has to go.', start: 'look',
    steps: {
      look: { t: 'look', star: 'hearth', name: 'Turn the telescope on the Hearth', say: 'It takes a day or two. {who} has asked not to be told until you are sure.', done: 'It is there. It is only very large, and very low. {who} breathed out.', to: 'go' },
      go: { t: 'be', star: 'hearth', name: 'Take them to it', say: 'They will follow along behind. They say that our engines are flat.', done: 'They stood at the glass for an hour. It had not gone. It was humming, too low for most people.', to: 'fork' },
      fork: { t: 'give', res: { nickel: 16, silver: 10, neon: 6 }, name: 'Make a tuning fork', say: 'A large one, for the bridge. Then everybody could hear it.', to: 'end:heard' } },
    ends: { heard: { good: true, text: '{who} struck it once. Everybody on the bridge turned their heads the same way. That, they said, is how you find it.', gain: { boon: 'byear', recruit: 'guest', think: ['We heard a star', 12, 96] } } } },

  { id: 'lastward', kind: 'guest', guest: { rarity: 'legendary', species: 'elf', occ: 'wardweaver', also: ['technomancer', 'archivist', 'medic', 'botanist'] }, title: 'The last of the old knots', from: 'the *Selvedge*', tone: 'kind', room: 'common',
    text: '{who} tied the wards on the first ships, and there is one knot that they never taught to anybody. It was never the right time. They are going to tie it once more, somewhere, and somebody may watch. They only ask for the thread: silver, with a light inside it.',
    reward: 'The knot. The one who ties it.', takes: 'Two steps.', start: 'thread',
    steps: {
      thread: { t: 'give', res: { silver: 16, neon: 10, glass: 4 }, name: 'Make the thread', say: 'Silver, drawn fine, and glass as thin as a hair with neon in it. The neon is a long way out, in cold clouds.', done: 'It is two kilometres long, and would fit in an egg.', to: 'tie' },
      tie: { t: 'work', room: 'common', dept: 'arcana', skills: ['Warding', 'Barrier Weaving', 'Ritualism'], n: 10, name: 'Watch how it is done', say: 'They will do it slowly. They will do it once.', label: 'Learning the last knot', to: 'end:tied' } },
    ends: { tied: { good: true, text: 'Eleven people watched, and no two of them saw the same thing. Put together, it was the knot. {who} undid it, and said: now you.', gain: { boon: 'lastknot', wards: 40, recruit: 'guest', think: ['We know the last knot', 10, 96] } } } },
];
