// Ships that go by, and what they have to sell. See sim/trade.js for how a bargain is struck.
// What a unit of anything is worth, to somebody with no strong feelings about it.
export const WORTH = { fuel: 0.4, ore: 0.5, water: 0.12, food: 0.7, crops: 0.5, meals: 1.2, parts: 2, medical: 3, iron: 1, copper: 1.7, silicon: 1.7, titanium: 4.5, carbon: 1.2, rare: 8, wire: 2.4, circuit: 4.5, bearing: 2, seal: 2.2, plate: 4, motor: 6,
  greens: 0.8, nutri: 0.6, meat: 1.8, garden: 1.4, roast: 1.8, fine: 3, hydrogen: 0.8, lox: 1, nitrogen: 0.7, argon: 1.6, lithium: 2.2, gas: 1.1, salt: 1.2, tablet: 2, scrub: 2.2, feed: 1.4, foam: 2, silver: 7, xenon: 9, platinum: 15, diamond: 18, servo: 11, nerve: 8, muscle: 4, cell: 12, logic: 24, probe: 6, probe2: 14, probe3: 34,
  nickel: 2, aluminium: 1.8, tungsten: 9, uranium: 14, helium: 2, helium3: 16, neon: 5, boron: 6, phosphorus: 3, sulphur: 2, chlorine: 2, magnet: 16, alloy: 14, glass: 11, lens: 20, pin: 24 };

// What sort of ship it is: how much it carries, how many hours it stays, how many different things it will
// buy besides what it came for, and whether it will take equipment.
export const CLASSES = {
  freighter: { name: 'Large trade ship', load: 1.3, stay: [44, 84], also: 6, gear: true },
  colony: { name: 'Colony ship', load: 1.1, stay: [60, 120], also: 5, gear: true },
  skiff: { name: 'Trade skiff', load: 0.7, stay: [26, 52], also: 3 },
  shuttle: { name: 'Small shuttle', load: 0.45, stay: [16, 32], also: 2 },
  station: { name: 'Station', load: 1, stay: null, also: 7, gear: true },
};
// sells: how much of each, from and to. gear: what they may have one or two of. wants: what they
// came for. greed: what they ask, on the whole, against what it is worth. says: when they answer.
// hull: what it looks like (data/hulls.js).
const T = (id, name, cls, hull, kind, greed, sells, gear, wants, says) => ({ id, name, cls, hull, kind, greed, sells, gear: gear ? gear.split(' ') : [], wants: wants.split(' '), says });
export const TRADERS = [
  T('offer', 'the *Reasonable Offer*', 'freighter', 'hauler', 'A general hauler', 1.1, { parts: [20, 60], copper: [10, 30], food: [40, 90], bearing: [6, 16], fuel: [80, 200], salt: [10, 30], gas: [8, 24], plate: [4, 12] }, 'ropes camp digkit', 'medical meals water', 'They will buy anything, and have. Mind the third crate. It is sold as seen, and nobody has.'),
  T('sprocket', 'the *Sprocket and Daughters*', 'skiff', 'twins', 'A tinkers’ boat', 1.1, { wire: [10, 24], circuit: [8, 20], motor: [5, 14], bearing: [10, 24], seal: [8, 20], servo: [2, 6], nerve: [2, 6] }, 'torch drone scanner', 'iron copper food', 'Four sisters and a workshop. Every piece has been tested, on one another.'),
  T('assay', 'the *Heavy Heart*', 'freighter', 'pincer', 'A miners’ co-operative', 1, { iron: [30, 70], copper: [16, 40], titanium: [8, 22], silicon: [14, 36], rare: [3, 9], ore: [40, 100], lithium: [6, 18], silver: [4, 12] }, 'sledge hardsuit', 'food meals roast fine lox', 'They have been eighteen months on rock and tinned beans. Speak slowly, and mention dinner.'),
  T('physic', 'the *Kind Regards*', 'shuttle', 'capsule', 'A travelling dispensary', 1.15, { medical: [20, 50], tablet: [12, 30], scrub: [12, 30], salt: [8, 20], carbon: [10, 24] }, 'aidkit samples', 'crops titanium circuit nutri', 'A very clean ship. They ask after everybody’s health, and write it down.'),
  T('pilgrim', 'the *Small Hours*', 'colony', 'wheel', 'A pilgrim ship', 0.95, { copper: [8, 20], silicon: [10, 26], food: [20, 50], rare: [2, 6], argon: [8, 20], xenon: [2, 5], silver: [2, 6] }, 'lantern translator', 'meals garden water salt medical', 'They are going to see something, and will know it when they do. They take prayers in part payment, but not many.'),
  T('surplus', 'the *Honourable Discharge*', 'freighter', 'barge', 'A dealer in army surplus', 1.2, { plate: [8, 22], parts: [20, 50], titanium: [6, 16], silver: [2, 6], motor: [3, 8], foam: [6, 16], lox: [8, 24] }, 'rifle stunner hardsuit fieldsuit nets', 'fuel circuit rare gas', 'There was a war, some way off. It has ended, and this is what was left over.'),
  T('garden', 'the *Second Helping*', 'colony', 'leaf', 'A farm with an engine', 1, { food: [80, 180], crops: [40, 90], greens: [20, 50], meat: [10, 26], carbon: [12, 30] }, 'camp samples nets', 'parts seal motor feed tablet', 'The whole ship is one field, with a farmhouse. Please wipe your feet before docking.'),
  T('quiet', 'a ship with no name', 'skiff', 'saucer', 'It has not said', 1.35, { rare: [5, 14], titanium: [10, 24], circuit: [10, 24], medical: [10, 30], xenon: [3, 8], servo: [2, 6] }, 'scanner lantern translator drone hardsuit', 'water crops meals', 'There was no greeting. A list of prices came up on every screen aboard at once, including the ones that are off.'),
  T('patience', 'the *Long Patience*', 'colony', 'ark', 'A colony ship, like us', 1, { crops: [20, 50], meals: [20, 50], medical: [10, 26], parts: [16, 40], salt: [10, 26], garden: [10, 24] }, 'camp aidkit', 'fuel plate circuit seal lithium', 'Nine hundred people, two centuries out, and one very old argument about curtains. They are so pleased to see somebody else.'),
  T('errand', 'the *Quick Errand*', 'shuttle', 'delta', 'A courier between errands', 1.05, { gas: [8, 20], lox: [10, 26], hydrogen: [10, 26], cell: [1, 3], probe2: [2, 5] }, 'ropes', 'meals fine medical', 'One pilot, one cat, and a parcel that neither of them will discuss. They have eleven minutes.'),
  T('margin', 'the *Thin Margin*', 'skiff', 'dart', 'A trader on her last chance', 0.9, { wire: [8, 20], seal: [6, 16], argon: [8, 20], nitrogen: [10, 26], feed: [10, 26], logic: [1, 2] }, 'torch', 'silver rare fine titanium', 'She laughs at all your jokes. The bank has a skiff of its own, and it is about a day behind.'),
  T('cousin', 'the *Somebody’s Cousin*', 'shuttle', 'tug', 'A shuttle, probably borrowed', 0.85, { copper: [8, 24], motor: [2, 6], silver: [2, 5], roast: [6, 16] }, 'stunner nets', 'food fuel parts', 'He can get you anything. He is parked at an angle, with the engine running, and would rather you did not write down the number.'),
];
// A station by every planet. Each lives off what is near it, and wants what is not.
// S(planet, name, what it is like, sells, wants)
const S = (at, name, theme, says) => ({ id: `at-${at}`, at, name, cls: 'station', ...THEMES[theme], says });
const THEMES = {
  forge: { hull: 'foundry', kind: 'A foundry', greed: 1.05, sells: { iron: [24, 60], copper: [12, 34], plate: [6, 16], silicon: [12, 30], wire: [8, 20], motor: [2, 7] }, gear: ['sledge', 'hardsuit'], wants: ['food', 'water', 'meals', 'lox'] },
  town: { hull: 'market', kind: 'A market', greed: 1.1, sells: { crops: [24, 60], food: [30, 70], medical: [8, 22], salt: [10, 26], seal: [6, 14], tablet: [8, 20], phosphorus: [3, 10], chlorine: [4, 12] }, gear: ['camp', 'aidkit', 'ropes'], wants: ['titanium', 'circuit', 'rare', 'fuel', 'fine'] },
  gas: { hull: 'bellows', kind: 'A scoop station', greed: 1, sells: { fuel: [70, 180], argon: [8, 24], hydrogen: [14, 36], nitrogen: [12, 30], xenon: [1, 4], gas: [8, 22], helium: [8, 24], neon: [3, 10] }, gear: ['lantern'], wants: ['meals', 'crops', 'parts', 'bearing', 'medical'] },
  ice: { hull: 'crystal', kind: 'An ice works', greed: 1, sells: { water: [80, 200], lox: [14, 40], nitrogen: [10, 28], lithium: [4, 14], scrub: [6, 18], boron: [2, 7] }, gear: ['fieldsuit', 'samples'], wants: ['fuel', 'motor', 'roast', 'garden', 'plate'] },
  rock: { hull: 'digging', kind: 'A miners’ post', greed: 0.95, sells: { ore: [40, 100], titanium: [4, 14], rare: [1, 5], silver: [2, 6], carbon: [8, 24], lithium: [4, 12], nickel: [6, 18], aluminium: [6, 18] }, gear: ['digkit', 'ropes'], wants: ['meals', 'greens', 'foam', 'wire', 'water'] },
};
export const STATIONS = [
  S('cinder', 'Tithe Barn', 'forge', 'They keep to the dark side, and move the whole station along every evening. They have never once been late.'), S('veil', 'Veil Halt', 'gas', 'It floats in the top of the cloud. Nobody has seen the ground, and nobody has asked to.'),
  S('marrow', 'Marrow Market', 'town', 'You can smell the bread from orbit. This is not possible, and they are proud of it.'), S('ossuary', 'the Reading Room', 'rock', 'Quiet, please. They dig up very old things, and most of them were asleep.'),
  S('clasp', 'Clasp Halt', 'rock', 'Eleven people and a lift. The lift is the one to talk to.'), S('auntie', 'Aunt’s Elbow', 'gas', 'Everybody who works here calls you dear. The prices are still the prices.'),
  S('magistrate', 'the Small Claims', 'gas', 'All sales are final, and are read aloud.'), S('quorum', 'Quorum Gate', 'town', 'They vote on each sale. It is quick, now that nobody is allowed to speak.'),
  S('silence', 'Still Water', 'ice', 'They nod. You nod. A price is written on a card, and turned to face you.'), S('crumb', 'the Last Shop', 'ice', 'There is one shelf, and a bell on the door. You are the first this year.'),
  S('husk', 'Cinderside', 'forge', 'Built from what was left over, on what was left over.'), S('kettle', 'the Whistle', 'forge', 'It goes off every ninety minutes. They stop talking, wait, and carry on from the same word.'),
  S('bishop', 'Low Vespers', 'gas', 'They sell by candlelight. It is a great deal of candlelight, and all of it is hydrogen.'), S('thaw', 'Firstwater', 'town', 'The oldest street here is nine years old. They have already put a plaque on it.'),
  S('winter', 'the Icehouse', 'ice', 'Everything is kept cold, the welcome included. It warms up if you stay.'), S('pocket', 'Small Change', 'rock', 'They count it twice, once for each sun.'),
  S('twice', 'Second Telling', 'town', 'Every story here has two endings, and every price has two prices. They will tell you which is true for a small sum.'), S('harp', 'the Tuning Peg', 'gas', 'The rings hum. The staff hum back. After a day so will you.'),
  S('chandelier', 'Candle End', 'ice', 'They cut the ice into lenses, and then sell you the shavings.'), S('foundling', 'the Doorstep', 'rock', 'Somebody left it here, they say, and never came back for it. They mean the planet.'),
  S('slipper', 'the Other One', 'forge', 'It is on the line between night and day. The front door is hot, and the back door is cold.'), S('blanket', 'Five More Minutes', 'town', 'It opens when they get up. They have been getting up since you arrived.'),
  S('bedpost', 'Notch Eleven', 'rock', 'They have carved the days into the wall. The wall is older than they are.'), S('bolster', 'the Pillow Fort', 'gas', 'You have to know the word. The word is “please”.'),
  S('locket', 'the Glassworks', 'forge', 'Everything is made of the planet, and you can see your face in all of it.'), S('widow', 'Visiting Hours', 'gas', 'Keep your voice down, and your hat off. The fuel is excellent.'),
  S('anvil', 'Shadeside', 'forge', 'Nobody has ever seen the front of it. The welders wear two masks.'), S('trumpet', 'Below the Bell', 'gas', 'THEY ARE USED TO THE NOISE. THEY WILL WRITE IT DOWN FOR YOU.'), S('parade', 'Early Doors', 'town', 'They came to be the first here. They are still putting the chairs out.'), S('afterthought', 'the Sugar Bowl', 'ice', 'It gets on your boots, your gloves and your teeth.'),
  S('rattle', 'Hard Hat', 'forge', 'It has been hit nineteen times this morning. They keep a tally, and a sweepstake.'), S('hiccup', 'Pardon Me', 'gas', 'They have stopped saying it. It is painted on the outside instead.'), S('blot', 'the Playpen', 'rock', 'It was built on the surface. It is now some way under it, and they are building up.'),
  S('tick', 'the Setting', 'rock', 'A station in the shape of a claw, holding a diamond. They will not sell you the diamond.'), S('tock', 'Quarter Past', 'gas', 'All deals are struck on the beat. If you miss it, wait for the next.'), S('snooze', 'Nine More', 'ice', 'Whisper. It is in the lease.'),
  S('doorknob', 'the Brass Shop', 'forge', 'They will polish anything you leave on the counter. Do not leave a pet.'), S('parlour', 'the Front Room', 'town', 'It is kept for visitors. You are visitors. They have been waiting for some time.'), S('scullery', 'Below Stairs', 'ice', 'They know everything that has ever been said on the Parlour, and will tell you while they dry.'), S('decanter', 'the Sideboard', 'gas', 'You are offered a small glass of something first. It is hydrogen.'),
  S('nearly', 'Very Nearly', 'gas', 'The sign says “Opening soon”. It has said so for sixty years. Go in anyway.'), S('candour', 'the Porch', 'town', 'They moved into the empty houses, and kept the chairs. In the evening they sit and look at the star, just in case.'),
];
// What is said when one comes into range.
export const PASSING = ['{ship} is passing, and has its lamps lit for business.', '{ship} has slowed down to look at us.', 'Comms has picked up {ship}, asking everybody in range whether they need anything.', '{ship} has come into orbit, and is putting out its signs.'];
// What cargo call the money they want before they let go of a crate.
export const TARIFFS = ['a landing fee', 'a handling charge', 'an import duty', 'a contribution to the Cargo Widows’ Fund', 'a tax on boxes over a certain size'];
