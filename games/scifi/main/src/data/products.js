// Everything that is made aboard, where, and out of what. One table for the workshop, the kitchens
// and the laboratories, so that every one of them can be run from the same kind of queue
// (see sim/queue.js). What each thing is for is in `CHEMICALS` and `DISHES` here, and in data/materials.js.
import { COMPONENTS } from './materials.js?v=6c415b09ab';

// Gases and elements that cannot be made aboard, and compounds that can. `short`: what is said when
// there is none left, and what comes of it.
export const CHEMICALS = {
  argon: { name: 'Argon', raw: true, from: 'The ramscoops, and scoop flights to the great planets.', use: 'Welding, smelting and hull plate.', note: 'It does nothing at all, very reliably. Hot metal is kept under it so that the air cannot get in.', short: 'Welds are coming out brittle. There is no argon left to keep the air off them.' },
  lithium: { name: 'Lithium', raw: true, from: 'Ice and clay from the Clasp, and a trace in most ore.', use: 'Air salts.', note: 'The lightest metal there is. It floats, and then it catches fire.', short: null },
  xenon: { name: 'Xenon', raw: true, from: 'The great planets and the Magistrate’s moons, a little at a time. A few traders have some.', use: 'Logic cores.', note: 'A rare gas, in both senses. It is heavy, glows blue, and is the only thing that a logic core will sit still in.', short: null },
  helium: { name: 'Helium', raw: true, from: 'The clouds of any great planet. Scoop flights to the nearest one bring some.', use: 'Cold magnets.', note: 'It will not freeze, whatever is done to it, so it is what other things are frozen in. Also, voices.', short: null },
  helium3: { name: 'Helium-3', raw: true, from: 'Stars that have only just lit, and ones that never quite did. A little round the Herald.', use: 'A cleaner fire in the reactor.', note: 'Helium with a piece missing. It burns without leaving anything behind, which is more than can be said for most of us.', short: null },
  neon: { name: 'Neon', raw: true, from: 'The great planets, a long way out from their stars.', use: 'Laser rods.', note: 'It does nothing until it is asked, and then it is a sign over a shop.', short: null },
  boron: { name: 'Boron', raw: true, from: 'Worlds near a star that flares, and the beds of dried-up lakes. Not here.', use: 'Bell glass.', note: 'No star makes it. It is what is chipped off other things on the way past. Glass with this in it does not mind being hit.', short: null },
  phosphorus: { name: 'Phosphorus', raw: true, from: 'Living worlds, and a little in comets.', use: 'Plant food: half as much again from one batch.', note: 'It is in every bone and every leaf, and glows when it is upset.', short: null },
  sulphur: { name: 'Sulphur', raw: true, from: 'Yellow clouds, such as those of Widow’s Veil, and volcanoes.', use: 'Seals: half as many again from one batch.', note: 'It makes rubber behave. Everybody knows when it has been opened.', short: null },
  chlorine: { name: 'Chlorine', raw: true, from: 'The salt of dry seas, as on Ossuary, and hot clouds.', use: 'Water tablets: half as many again from one batch.', note: 'Green, and not to be trusted. In very small amounts it is a swimming bath.', short: null },
  hydrogen: { name: 'Hydrogen', use: 'Stove gas and plant food.', note: 'Split out of water, with oxygen left over. It leaks through anything, including a promise.', short: null },
  lox: { name: 'Bottled oxygen', use: 'Every flight takes some. It is let into the air when the air runs thin.', note: 'Oxygen, cold enough to pour. It is pale blue, and nobody is to touch it again.', short: 'There is no bottled oxygen in store. Flights are coming home early, and there is nothing to fall back on if the air goes bad.' },
  nitrogen: { name: 'Nitrogen', use: 'Plant food and fire foam.', note: 'Four fifths of a breath, and the part that nobody thanks. It is drawn off the waste vats.', short: null },
  gas: { name: 'Stove gas', use: 'Every pot that is cooked.', note: 'Methane, from hydrogen and what is in the waste. The smell is added later, on purpose.', short: 'The stoves are out of gas. Dinner is being warmed up on a radiator.' },
  salt: { name: 'Salt', use: 'Cooking, medicine, and water tablets.', note: 'Boiled out of the last inch of the water tanks. The cooks have not asked, and have not been told.', short: 'There is no salt. Nobody noticed how much it had been doing.' },
  tablet: { name: 'Water tablets', use: 'The purifiers.', note: 'Chlorine, pressed into a disc. One of them will clean a cistern, or a reputation.', short: 'The purifiers have no tablets. They are slower, and the water has a taste, and a colour.' },
  scrub: { name: 'Air salts', use: 'The air processors.', note: 'Lithium hydroxide, in white grains. It takes the used-up part out of the air, and is used up itself.', short: 'The air processors are out of air salts. Everybody is yawning.' },
  feed: { name: 'Plant food', use: 'The trays, and the culture vats.', note: 'Ammonia and good intentions. The lettuce leans towards the bottle.', short: 'There is no plant food. The trays are growing slowly, and look at people.' },
  foam: { name: 'Fire foam', use: 'Fires.', note: 'Nitrogen in a stiff white lather. It has been used twice for birthdays.', short: 'There is no fire foam left. It is back to buckets.' },
};
export const RAWS = Object.keys(CHEMICALS).filter((k) => CHEMICALS[k].raw);

// What comes out of the kitchen. Everybody can eat an ordinary dinner. Some would rather not.
export const DISHES = {
  meals: { name: 'Ordinary dinners', note: 'A bit of everything, in one pot. It has meat in it, and vegetables, and an opinion.' },
  garden: { name: 'Garden dinners', note: 'No meat, and nothing that has been near it. For those who do not eat anybody.' },
  roast: { name: 'Meat dinners', note: 'Meat, with more meat. For those who regard a lettuce as a warning.' },
  fine: { name: 'Fine dinners', note: 'The good plates come out. It takes twice the trouble, suits everybody, and is what people want when they are tired of everything else.' },
};
export const DIETS = { any: 'Eats anything', veg: 'Eats no meat', meat: 'Eats only meat' };
export const OWN_DISH = { veg: 'garden', meat: 'roast' };

// Where things are made. `room` is worked out for each ship in sim/queue.js.
export const STATIONS = {
  workshop: 'Workshop', nanofab: 'Nanofabrication', chem: 'Chemistry', bio: 'Biology', medlab: 'Medicine', foodproc: 'Pressing', kitchen: 'Kitchen',
};

// at: the station. work: its row in data/work.js. n: how much one batch comes to, in ordinary hands.
// of: what a batch cannot be made without. with: what makes it better, or go further, if there is any.
// rich: what makes a good many more of them, if there is any. Nobody misses it if there is not.
// by: what is left over, and kept. loop: [how much, every how many days], to begin with, on the small ship.
// fine: precision work, done to order for the roboticists. lots: how many can be asked for at once. vital: people will not wait to be told.
const P = (at, work, name, n, of, loop, x = {}) => ({ at, work, name, n, of, with: {}, rich: {}, by: {}, loop, lots: [10, 25, 50], ...x });
const FINE = { fine: true, lots: [2, 4, 8] }, PART = { lots: [5, 10, 20] }, LOOPS = { wire: [7, 2], circuit: [6, 2], bearing: [6, 2], seal: [9, 2], plate: [4, 3], motor: [6, 3] };
export const PRODUCTS = {
  ...Object.fromEntries(Object.entries(COMPONENTS).map(([k, d]) => [k, P(d.nano ? 'nanofab' : 'workshop', 'make', d.name, d.n, d.of, LOOPS[k], { ...PART, skills: d.skills, with: k === 'plate' ? { argon: 1 } : {}, rich: { bearing: { nickel: 0.5 }, seal: { sulphur: 0.5 } }[k] || {} })])),
  parts: P('workshop', 'fabricate', 'Spare parts', 9, { waste: 5 }, [40, 1], { lots: [20, 50, 100], slots: 2, vital: true, rich: { aluminium: 0.5 } }),
  // chemistry
  hydrogen: P('chem', 'synth', CHEMICALS.hydrogen.name, 8, { water: 7 }, [12, 1], { by: { lox: 2 } }),
  lox: P('chem', 'synth', CHEMICALS.lox.name, 8, { water: 8 }, [8, 2], { by: { hydrogen: 3 } }),
  nitrogen: P('chem', 'synth', CHEMICALS.nitrogen.name, 8, { waste: 6 }, [8, 1]),
  gas: P('chem', 'synth', CHEMICALS.gas.name, 9, { hydrogen: 5, waste: 3 }, [9, 1]),
  salt: P('chem', 'synth', CHEMICALS.salt.name, 9, { water: 5 }, [12, 1]),
  tablet: P('chem', 'synth', CHEMICALS.tablet.name, 8, { salt: 4 }, [12, 2], { vital: true, rich: { chlorine: 0.5 } }),
  scrub: P('chem', 'synth', CHEMICALS.scrub.name, 9, { lithium: 2, water: 4 }, [12, 2], { vital: true }),
  feed: P('chem', 'synth', CHEMICALS.feed.name, 9, { nitrogen: 5, hydrogen: 2 }, [14, 2], { rich: { phosphorus: 0.5 } }),
  foam: P('chem', 'synth', CHEMICALS.foam.name, 6, { nitrogen: 3, salt: 1 }, [9, 3]),
  // biology
  nutri: P('bio', 'vat', 'Nutrient paste', 12, { water: 5 }, [25, 1], { with: { feed: 1 } }),
  meat: P('bio', 'vat', 'Vat meat', 7, { nutri: 4.5 }, [16, 1], { with: { salt: 0.3 } }),
  medical: P('medlab', 'pharma', 'Medicine', 2.3, { crops: 6 }, [8, 1], { with: { salt: 0.5 }, vital: true }),
  // precision parts, for the robotics laboratory. There are no loops for these: they are made when they are wanted
  servo: P('workshop', 'make', 'Servos', 1.6, { motor: 1, bearing: 1, titanium: 1 }, null, { ...FINE, rich: { diamond: 0.4 }, skills: ['Machining', 'Robotics', 'Mechanical Engineering'], note: 'A motor the size of a thumb, and strong enough to break one. Every joint has two.' }),
  nerve: P('nanofab', 'make', 'Nerve thread', 1.5, { silver: 1, wire: 2 }, null, { ...FINE, rich: { platinum: 0.4 }, skills: ['Nanofabrication', 'Electronics'], note: 'Silver, drawn finer than hair, in a jacket. It lets an arm know where it is.' }),
  muscle: P('bio', 'vat', 'Muscle gel', 2, { nutri: 5, salt: 2, lithium: 1 }, null, { ...FINE, note: 'Grown in the vats, and set with lithium. It pulls when it is told to, and twitches when it is not.' }),
  cell: P('chem', 'synth', 'Power cells', 0.8, { lithium: 4, copper: 3, seal: 1 }, null, { ...FINE, rich: { platinum: 0.5 }, note: 'Four days of work in a box that can be lifted with one hand. Do not drop the box.' }),
  logic: P('nanofab', 'make', 'Logic cores', 0.7, { circuit: 3, silicon: 3, rare: 1, xenon: 1 }, null, { ...FINE, rich: { diamond: 0.5 }, skills: ['Nanofabrication', 'Electronics'], note: 'As much thinking as a cat does, in a cube. It takes three to make somebody.' }),
  // for the larger improvements (data/improvements.js), and for the stations on the bridge. Nothing that keeps the ship going needs one.
  magnet: P('nanofab', 'make', 'Cold magnets', 1.6, { rare: 2, copper: 3, helium: 4 }, null, { ...FINE, skills: ['Nanofabrication', 'Electrical Engineering', 'Physics'], note: 'A ring of wire, kept so cold that it forgets to stop. It holds very hot things without touching them.' }),
  alloy: P('workshop', 'make', 'Hot alloy', 2, { nickel: 5, titanium: 1, tungsten: 2 }, null, { ...FINE, with: { argon: 1 }, skills: ['Metallurgy', 'Welding', 'Fabrication'], note: 'For the places where anything else would run down the wall.' }),
  glass: P('workshop', 'make', 'Bell glass', 2, { silicon: 4, aluminium: 3, boron: 2 }, null, { ...FINE, skills: ['Fabrication', 'Chemical Engineering', 'Machining'], note: 'Clear, thick, and very hard to offend. It rings when it is hit, and that is all that it does.' }),
  lens: P('nanofab', 'make', 'Laser rods', 1.3, { aluminium: 4, rare: 1, neon: 3 }, null, { ...FINE, rich: { diamond: 0.4 }, skills: ['Nanofabrication', 'Electronics', 'Physics'], note: 'A red stick of something very like ruby, with a light at one end and a worse one at the other.' }),
  pin: P('chem', 'synth', 'Heat pins', 1.5, { uranium: 3, nickel: 2, carbon: 3 }, null, { ...FINE, note: 'Warm to the hand, for about ninety years. Nobody is to keep one in bed.' }),
  // for the hangar: made to order, and thrown at a planet
  probe: P('workshop', 'make', 'Scout probes', 1.1, { wire: 2, seal: 1, parts: 3 }, null, { ...FINE, lots: [1, 2, 4], level: 1, skills: ['Robotics', 'Electronics', 'Mechanical Engineering'], note: 'A camera, a lamp and a long wire, in a tin. It sees what is lying about on top, and what is likely to bite.' }),
  probe2: P('workshop', 'make', 'Survey probes', 1.1, { circuit: 1, motor: 1, seal: 1 }, null, { ...FINE, lots: [1, 2, 4], level: 2, skills: ['Robotics', 'Electronics', 'Mechanical Engineering'], note: 'It has legs, and a drill, and patience. It finds the good seams, a long way down.' }),
  probe3: P('workshop', 'make', 'Deep probes', 1, { circuit: 2, motor: 1, titanium: 2, xenon: 1 }, null, { ...FINE, rich: { diamond: 0.6 }, lots: [1, 2, 3], level: 3, skills: ['Robotics', 'Electronics', 'Mechanical Engineering'], note: 'It goes in at one side, and is in no hurry to come out. Nothing stays hidden from it, though some things ask it to be discreet.' }),
  // food
  food: P('foodproc', 'process', 'Pressed food', 14.7, { crops: 14 }, [90, 1], { lots: [30, 60, 120], slots: 2, vital: true }),
  meals: P('kitchen', 'cook', DISHES.meals.name, 15.5, { food: 10 }, [34, 0.5], { with: { nutri: 2.5, greens: 2.5, meat: 1, salt: 0.6, gas: 1 }, lots: [15, 30, 60], slots: 2, vital: true }),
  garden: P('kitchen', 'cook', DISHES.garden.name, 12, { greens: 7 }, [14, 1], { with: { nutri: 4, salt: 0.6, gas: 1 } }),
  roast: P('kitchen', 'cook', DISHES.roast.name, 12, { meat: 7 }, [12, 1], { with: { food: 3, salt: 0.6, gas: 1 } }),
  fine: P('kitchen', 'cook', DISHES.fine.name, 10, { food: 5, greens: 3, meat: 3 }, [12, 2], { with: { salt: 1, gas: 2 }, lots: [10, 20, 40] }),
};
export const EVERY = [0.5, 1, 2, 3, 5, 7]; // how many days between one turn of a loop and the next
export const HELD = 0.85; // a loop waits while the stores are fuller than this

// The control line of everything: below this, something is not as it should be. On the small ship. It can be moved.
export const CONTROL = {
  food: 90, meals: 16, garden: 4, roast: 4, fine: 2, crops: 8, greens: 6, nutri: 10, meat: 5,
  parts: 35, wire: 4, circuit: 4, bearing: 4, seal: 4, plate: 3, motor: 3, iron: 12, copper: 8, silicon: 7, titanium: 2, carbon: 5, rare: 2,
  hydrogen: 6, lox: 8, nitrogen: 6, argon: 5, lithium: 4, gas: 7, salt: 7, tablet: 7, scrub: 7, feed: 7, foam: 4, medical: 15,
  water: 250, oxygen: 75, fuel: 250, battery: 300,
};

// The regular flights that the ship begins with: [trip, every how many days].
export const FIRST_ROTA = [['auntie-scoop', 3], ['rosary-mine', 3], ['clasp-mine', 3]];

// Things that go wrong with one store and not another. [what, how much of it goes, what is said, why]
export const MISHAPS = [
  ['hydrogen', 0.6, 'A valve was left open in the night, and most of the hydrogen has gone wherever hydrogen goes.', 'It gets out through solid steel if nobody is looking.'],
  ['gas', 0.55, 'The kitchen left a stove on for nine hours, to keep it company.', 'The stove gas is a good deal lower than it was.'],
  ['salt', 0.6, 'Somebody has used the salt to melt a frozen hatch. It worked beautifully.', 'It was the right idea, and all of the salt.'],
  ['tablet', 0.55, 'Two people have been playing draughts with the water tablets, and the board got wet.', 'It was a close game.'],
  ['scrub', 0.55, 'A whole tub of air salts was left with the lid off, and spent the day cleaning one cupboard.', 'The air in there is superb.'],
  ['feed', 0.6, 'The plant food has been knocked into one tray. There is a great deal of one lettuce.', 'It is not to be spoken to until it calms down.'],
  ['lox', 0.5, 'An oxygen bottle has emptied itself across the laboratory. It took a door with it.', 'The seal was older than it looked.'],
  ['greens', 0.6, 'Something small has been at the vegetables. It ate the middles, and left the outsides standing.', 'The bite marks have been measured, and nobody likes the answer.'],
  ['nutri', 0.6, 'The nutrient paste has turned. It was off-white, and now it is on-white.', 'A vat was not covered. It has been covered now.'],
  ['meat', 0.7, 'A vat of meat had developed a pulse, and has been let go with a warning.', 'It is best not to let it get that far.'],
  ['meals', 0.6, 'A crew of eleven miners stopped by to ask the way, and stayed to dinner.', 'They left a very good knife, and no dinner.'],
  ['roast', 0.7, 'Somebody has had four of the meat dinners. They say it was research.', 'No paper is expected.'],
  ['wire', 0.5, 'Half a drum of wire has been used to hang up washing.', 'It is a very neat line.'],
  ['bearing', 0.5, 'A crate of bearings was dropped at the top of the ramp.', 'Most of them have been found. People keep finding the rest.'],
  ['seal', 0.5, 'A box of seals had perished. They came apart like biscuits.', 'It was at the back, and older than some of the crew.'],
  ['argon', 0.5, 'The argon bottle has been used for party voices, by somebody who had read about the other gas.', 'It makes the voice lower. They sounded very serious about it.'],
  ['copper', 0.4, 'Some of the copper has become a still.', 'Nobody will say where it is, but several people know what time it opens.'],
];
