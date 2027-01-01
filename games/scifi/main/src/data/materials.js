// What things are made of. Ore and salvage become metals, metals become components, and components
// mend machines. Everything here is kept in the stores (`w.res`) like food and water; how much
// there is room for is in data/ship.js, and how it is made is in sim/stores.js.

// So much of this and so much of that: { motor: 1 } is '1 motor'. Only 'gas' and the like stay as they are.
export const costText = (l) => Object.entries(l).map(([k, n]) => `${n} ${n === 1 ? RES_NAMES[k].replace(/(?<!a)s$/, '') : RES_NAMES[k]}`).join(', ');
// What every store is called in the middle of a sentence.
export const RES_NAMES = {
  fuel: 'star fuel', ore: 'ore', water: 'water', food: 'food', crops: 'crops', parts: 'spare parts', medical: 'medicine', meals: 'dinners',
  iron: 'iron', copper: 'copper', titanium: 'titanium', silicon: 'silicon', carbon: 'carbon', rare: 'rare earths', silver: 'silver', platinum: 'platinum', diamond: 'diamond', nickel: 'nickel', aluminium: 'aluminium', tungsten: 'tungsten', uranium: 'uranium',
  wire: 'wiring', circuit: 'circuits', bearing: 'bearings', seal: 'seals', plate: 'hull plate', motor: 'motors',
  servo: 'servos', nerve: 'nerve thread', muscle: 'muscle gel', cell: 'power cells', logic: 'logic cores', probe: 'scout probes', probe2: 'survey probes', probe3: 'deep probes', xenon: 'xenon', magnet: 'cold magnets', alloy: 'hot alloy', glass: 'bell glass', lens: 'laser rods', pin: 'heat pins',
  hydrogen: 'hydrogen', lox: 'bottled oxygen', nitrogen: 'nitrogen', argon: 'argon', helium: 'helium', helium3: 'helium-3', neon: 'neon', boron: 'boron', phosphorus: 'phosphorus', sulphur: 'sulphur', chlorine: 'chlorine', lithium: 'lithium', gas: 'stove gas', salt: 'salt', tablet: 'water tablets', scrub: 'air salts', feed: 'plant food', foam: 'fire foam',
  greens: 'vegetables', nutri: 'nutrient paste', meat: 'vat meat', garden: 'garden dinners', roast: 'meat dinners', fine: 'fine dinners', grey: 'used water', waste: 'waste', oxygen: 'air', battery: 'power',
};

// `from`: where to look for more of it. `ore`: how much comes out of one charge of the smelter.
export const METALS = {
  iron: { name: 'Iron', ore: 2, from: 'Any ore, once it is smelted.', note: 'With a little nickel in it, as it comes. Bearings, plate and motors begin here.' },
  copper: { name: 'Copper', ore: 0.9, from: 'Ore, and the nearest belt to any star.', note: 'Carries current. Nothing electrical can be made without it.' },
  silicon: { name: 'Silicon', ore: 0.9, from: 'Ore, and the clays of the Clasp.', note: 'Sand, taken seriously. Circuits are cut from it.' },
  titanium: { name: 'Titanium', ore: 0.2, from: 'Tithe and Widow’s Veil. Traders have some.', note: 'Light, and keeps its strength when it is hot. Hull plate and good suits need it.' },
  carbon: { name: 'Carbon', ore: 0, from: 'Reclaimed waste, comets, and the nearest belt to any star.', note: 'From tar, mostly. It becomes the rubber in the seals and the coat on the wires.' },
  rare: { name: 'Rare earths', ore: 0.2, from: 'Ossuary and the Magistrate’s moons. A trace in most ore.', note: 'Neodymium and its cousins. A pinch makes a magnet, and magnets make motors.' },
  silver: { name: 'Silver', ore: 0.05, from: 'Tithe and Ossuary, and the miners who trade. The least trace in most ore.', note: 'Nothing carries a small signal better. It goes into nerve thread, and behind the eyes of androids.' },
  nickel: { name: 'Nickel', ore: 0.25, from: 'Metal belts, and worlds close to their star. Tithe has a good deal. A trace in most ore.', note: 'It keeps iron company, and keeps it from rusting. With some of it in the melt, bearings come out of one batch half as many again. Hot alloy is mostly this.' },
  aluminium: { name: 'Aluminium', ore: 0.2, from: 'The pale dust of dry worlds, such as Ossuary.', note: 'Light, soft and everywhere, and very hard to talk out of a rock. Bell glass and laser rods need it, and a little makes spare parts go further.' },
  tungsten: { name: 'Tungsten', ore: 0, from: 'Round old swollen stars, and dead ones. Not here: try a red giant.', note: 'The last metal to melt. Old stars make it slowly, over a very low heat. Hot alloy cannot be made without it.' },
  uranium: { name: 'Uranium', ore: 0, from: 'Young blue stars, and pulsars. There is none worth having nearer.', note: 'Made in a moment, when something enormous was torn in half. It has been warm ever since. Heat pins are made from it.' },
  platinum: { name: 'Platinum', ore: 0, from: 'Dead stars and new ones, a long way out. Nowhere nearer.', note: 'Heavy, white, and above being impressed. A little on the contacts, and nerve thread and power cells go half as far again.' },
  diamond: { name: 'Diamond', ore: 0, from: 'The strange systems, a long way out: Tick is made of it.', note: 'Carbon that has been leaned on. It cuts anything, so servos, logic cores and deep probes come out of one batch half as many again.' },
};

// `of`: what one batch takes. `n`: how many a batch makes, in ordinary hands. `nano`: the large
// ship makes these in Nanofabrication. `fault`: what is said when one fails in a machine.
export const COMPONENTS = {
  wire: { name: 'Wiring', n: 5, of: { copper: 3, carbon: 1 }, skills: ['Electrical Engineering', 'Electronics'], burns: 0.34, fault: 'Its wiring has shorted', note: 'Drawn copper in a carbon coat. Consoles, panels and anything that glows.' },
  circuit: { name: 'Circuits', n: 4, of: { silicon: 3, copper: 1, rare: 0.5 }, skills: ['Electronics', 'Nanofabrication'], nano: true, burns: 0.22, fault: 'A circuit board has burned out', note: 'The thinking part of a machine, such as it is.' },
  bearing: { name: 'Bearings', n: 5, of: { iron: 4 }, skills: ['Machining', 'Fabrication'], burns: 0, fault: 'A bearing has seized', note: 'Hard round things that let other things go round.' },
  seal: { name: 'Seals', n: 5, of: { carbon: 2, silicon: 1 }, skills: ['Chemical Engineering', 'Fabrication'], burns: 0.12, scalds: true, fault: 'A seal has gone', note: 'Gaskets and rings. They keep the air, the water and the heat where they belong.' },
  plate: { name: 'Hull plate', n: 4, of: { iron: 4, titanium: 1 }, skills: ['Metallurgy', 'Welding'], burns: 0, fault: 'A plate has cracked', note: 'Rolled steel with titanium in it, for casings, for heat shields and for the hull itself.' },
  motor: { name: 'Motors', n: 3, of: { iron: 2, copper: 2, rare: 0.5 }, skills: ['Mechanical Engineering', 'Electrical Engineering'], nano: true, burns: 0.1, fault: 'A motor has burned out', note: 'Coils and magnets. Every pump, door and arm aboard has one in it somewhere.' },
};

// What is likely to go in each kind of machine, the likeliest first.
const K = (s) => s.split(' ');
export const KITS = {
  shieldpost: K('circuit wire'), helmpost: K('circuit wire bearing'), jumpdeck: K('circuit wire'), gunnery: K('circuit wire motor'), watcher: K('circuit wire'), burner: K('seal plate'), trimmer: K('bearing seal'), tooler: K('bearing motor'), autodoc: K('circuit motor'), sunlamp: K('wire seal'), deepear: K('circuit wire'), rail: K('wire bearing'), sieve: K('seal motor'), organ: K('wire seal'),
  helm: K('circuit wire'), console: K('circuit wire'), sensor: K('circuit wire'), transmitter: K('circuit wire'), core: K('seal plate circuit'), greatcore: K('seal plate circuit'), coolant: K('motor bearing seal'), drive: K('motor seal wire'), ramscoop: K('bearing motor'),
  lathe: K('bearing motor'), tray: K('seal wire'), press: K('bearing motor'), stove: K('wire circuit'), purifier: K('seal motor'), atmos: K('motor seal'), reclaimer: K('seal bearing'), scanner: K('circuit wire'), synth: K('circuit seal'), analyser: K('circuit wire'),
  containment: K('seal circuit'), shower: K('seal'), loader: K('motor bearing'), airlock: K('seal motor'), telescope: K('bearing circuit'), wardstone: K('wire plate'), smelter: K('plate seal'), fuelpump: K('seal motor'),
  habitat: K('seal motor'), ring: K('wire circuit'), scrypool: K('seal'), lattice: K('wire'), runeforge: K('plate bearing'), stamper: K('bearing seal'), nanoforge: K('circuit wire'), cradle: K('wire circuit'), arm: K('motor bearing'), chargepoint: K('wire'), assayer: K('circuit wire'), crucible: K('plate seal'), sifter: K('bearing motor'),
  solar: K('wire circuit'), radiator: K('seal plate'), dish: K('motor circuit'), mast: K('circuit wire'), thruster: K('seal motor'), mainengine: K('seal plate motor'), plating: K('plate'),
};
