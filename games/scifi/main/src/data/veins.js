// Where the elements are, and why. Everything here is added to the flights in data/missions.js and data/farther.js.
//
// Two rules hold round every star, and a test holds us to them:
//   The belt nearest to the star has iron, copper and carbon in it. Near in, it is too warm for ice, and what is left is
//   stone, nickel-iron and dark tarry rock. So spare parts and wire can be made wherever the ship happens to be.
//   The nearest of the great planets has star fuel, argon and helium at the top of its clouds.
// Everything else goes by how it was made:
//   helium, neon          the clouds of giants, the further out the more neon
//   helium-3              burned out of deuterium: stars that have only just lit, and ones that never quite did
//   sulphur, chlorine     clouds of hot worlds, dried-up seas, volcanoes
//   phosphorus            living worlds, and comets
//   boron                 chipped off heavier atoms by hard light: near stars that flare, and the salts of old lakes
//   nickel                metal belts, and the cores of broken planets
//   aluminium             the pale highlands of dry worlds
//   tungsten              cooked slowly inside old, swollen stars, and left behind when they die
//   uranium               made in a moment, when a star is torn apart. Found round the young giants and the dead
//   platinum, diamond     dead stars and new ones (as before)
export const MORE = {
  // the Lantern
  'cinder-mine': { nickel: 14, sulphur: 6 }, 'rosary-mine': { carbon: 7, nickel: 5 }, 'auntie-scoop': { helium: 10 }, 'quorum-scoop': { helium: 14, neon: 7 }, 'beggar-mine': { phosphorus: 5 },
  // the Hearth: a red giant
  'ashes-mine': { carbon: 7, tungsten: 4, nickel: 5 }, 'husk-mine': { tungsten: 9, nickel: 10 }, 'bishop-scoop': { helium: 12 }, 'winter-scoop': { neon: 9, helium: 10 },
  // the Duet: two suns
  'rosin-mine': { carbon: 6, nickel: 14, aluminium: 6 }, 'harp-scoop': { helium: 11 }, 'chandelier-scoop': { neon: 16, helium: 8 }, 'pocket-mine': { sulphur: 8 },
  // the Night Light: a red dwarf, which flares
  'fluff-mine': { carbon: 7, boron: 3 }, 'slipper-mine': { nickel: 16 }, 'bolster-scoop': { helium: 12 }, 'sleepwalker-mine': { phosphorus: 6 },
  // the Pearl: what is left of a star like ours
  'crockery-mine': { copper: 7, carbon: 7, tungsten: 7, nickel: 10 }, 'widow-scoop': { helium: 18, neon: 6 },
  // the Herald: young, blue, and in a hurry
  'confetti-mine': { carbon: 7, uranium: 2, nickel: 8 }, 'anvil-mine': { uranium: 6, nickel: 12 }, 'trumpet-scoop': { helium: 20 }, 'afterthought-scoop': { helium3: 4, neon: 10 },
  // the Crib: not finished yet
  'porridge-mine': { carbon: 9, aluminium: 10 }, 'crib-scoop': { helium3: 12, helium: 12 }, 'hiccup-scoop': { helium3: 5, helium: 12 }, 'rattle-mine': { aluminium: 16 },
  // the Metronome: what is left of a very large one
  'springs-mine': { copper: 7, carbon: 7, uranium: 12, tungsten: 7 }, 'tock-scoop': { helium: 10, neon: 6 },
  // the Old Retainer
  'cutlery-mine': { carbon: 8, nickel: 16 }, 'doorknob-mine': { nickel: 18 }, 'decanter-scoop': { helium: 11 }, 'postman-mine': { phosphorus: 6 },
  // the Almost: it never quite lit
  'maybe-mine': { copper: 7, carbon: 10, nickel: 12 }, 'almost-scoop': { helium3: 18, helium: 9 }, 'nearly-scoop': { helium: 14 },
};
const ROCK = ['Mining Craft Operation', 'Exogeology'], CLOUD = ['Gaseous Chemistry', 'Mining Craft Operation'];
// Flights that are only for these, and can go round and round. [site, kind, hours out, hours there, danger, haul, skills, say]
export const LOOPS = [
  ['veil', 'scoop', 3.5, 3, 0.3, { sulphur: 20, chlorine: 7 }, CLOUD, 'In at the top of the yellow clouds, and out again before the paint notices.'],
  ['marrow', 'mine', 3, 3, 0.16, { phosphorus: 16, carbon: 10, copper: 5 }, ROCK, 'Old grey beds by the sea. A very great many small things died to make them, and nobody has been rude about it.'],
  ['ossuary', 'mine', 3, 3, 0.16, { aluminium: 22, chlorine: 12, silicon: 10 }, ROCK, 'Pale dust off the highlands, and salt out of a dry sea. It gets into everything, which is the idea.'],
  ['magistrate', 'scoop', 5.5, 3, 0.22, { fuel: 80, helium: 24, neon: 9, xenon: 2 }, CLOUD, 'A quick dip in the upper clouds, at the far side from the storm. It is better not to be seen to be taking it.'],
  ['silence', 'scoop', 7, 3, 0.24, { fuel: 70, helium: 20, neon: 18 }, CLOUD, 'It is all neon from here down, and none of it is lit.'],
  ['kettle', 'mine', 3, 3, 0.34, { sulphur: 26, chlorine: 22, boron: 8 }, ROCK, 'The seas boiled off, and left the best of themselves in a crust.'],
  ['thaw', 'mine', 4, 3, 0.18, { phosphorus: 16, boron: 12, chlorine: 10 }, ROCK, 'A lake bed that has been let out of the ice, and has not been lived in yet.'],
  ['twice', 'mine', 3, 3, 0.16, { phosphorus: 15, boron: 10, aluminium: 12 }, ROCK, 'White flats, where a lake dries out twice a year. Both suns are involved.'],
  ['foundling', 'mine', 7, 3, 0.24, { aluminium: 20, rare: 7, tungsten: 3 }, ROCK, 'It came from somewhere else, and is made of somewhere else.'],
  ['bedpost', 'mine', 3, 3, 0.18, { boron: 20, aluminium: 18, chlorine: 12 }, ROCK, 'A small star with a temper has been shouting at this rock for five billion years. It has come out in boron.'],
  ['locket', 'mine', 3, 3, 0.26, { carbon: 30, aluminium: 14, tungsten: 5, platinum: 2 }, ROCK, 'The part of it that faced the star has been plated.'],
  ['parade', 'mine', 3.5, 3, 0.2, { aluminium: 26, uranium: 5, sulphur: 14 }, ROCK, 'New rock, still warm in the middle. The warm part is the uranium.'],
  ['snooze', 'mine', 5.5, 3, 0.34, { uranium: 12, tungsten: 10, nickel: 14 }, ROCK, 'Whatever fell here fell from the middle of something enormous. Do not sleep on it.'],
  ['parlour', 'mine', 2.5, 3, 0.12, { phosphorus: 16, carbon: 12, boron: 5 }, ROCK, 'The good soil goes down for miles. They have been asked to fill the hole in afterwards.'],
  ['scullery', 'mine', 3, 3, 0.2, { chlorine: 24, sulphur: 18, aluminium: 10 }, ROCK, 'It smells of bleach, and of something that the bleach was for.'],
  ['candour', 'mine', 3, 3, 0.18, { rare: 9, boron: 12, silver: 5 }, ROCK, 'Everything is lying about on the surface, with nothing to hide.'],
];
