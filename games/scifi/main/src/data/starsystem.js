// One plausible K-dwarf system, made up but obeying the usual rules. Masses and radii are in
// Earth units, distances in AU (moons: thousands of km). Whatever can be derived (gravity,
// period, temperature, Hill sphere...) is computed below, never typed in.
// `air` is [gas, percent]; `inside` runs from the surface inwards.
import { HEARTH, DUET } from './neighbours.js?v=6c415b09ab';
import { FARTHER } from './farther.js?v=6c415b09ab';
const M = (name, mass, radius, distance, note, o = {}) => ({ name, mass, radius, distance, note, group: 'major', albedo: 0.4, ...o });

const THETA = {
  id: 'theta', name: 'The Theta system', letter: 'Theta', catalogue: 'Theta Lanternae', at: [0, 0], sort: 'Orange dwarf', solar: 1, ship: 2.9,
  staples: { fuel: 'auntie-scoop', bucket: 'auntie-bucket', ore: 'rosary-mine', ice: 'clasp-mine' }, beltTint: { rosary: ['#8a6a58', '#b08a6a', '#c9a884'], crumbs: ['#8fa0b8', '#c4d0e0', '#6f7c94'] },
  star: { id: 'star', name: 'The Lantern', type: 'K1 V', mass: 0.82, radius: 0.78, temperature: 5150, ageGyr: 6.1, rotationDays: 31, metallicity: '+0.08 dex', tint: ['#fff3d0', '#ffcf86', '#f08a3c'], flares: ['the Green Flare', 'the Long Flare', 'the Lantern’s Wink'],
    note: 'An orange dwarf: smaller, cooler and calmer than the stars in old songs, and good for another twenty billion years. It flares now and then, and the crew take it personally.' },
  companion: { id: 'clerk', name: 'The Night Clerk', type: 'M5 V', mass: 0.14, radius: 0.17, temperature: 3050, au: 910, phase: 5.75,
    note: 'A red dwarf, bound to the Lantern but in no hurry about it. From the observation dome it is one dim red point. It has gone round about 200,000 times and has yet to come near.' },
  bodies: [
    { id: 'cinder', name: 'Tithe', kind: 'rocky', mass: 0.06, radius: 0.41, au: 0.11, ecc: 0.08, albedo: 0.09, phase: 0.3, dayHours: null, tilt: 0.1, surfaceK: 1010,
      look: { type: 'rock', c: ['#3a2a2c', '#5c4038', '#8a5a44', '#d97a45'] }, atmosphere: { pressureBar: 0, mix: 'none (sodium exosphere)' }, air: [], weather: 'None. On the day side the ground softens in the afternoon, which lasts for ever.',
      inside: ['Basalt crust, partly molten', 'Thin silicate mantle', 'Iron core, 71% of its radius'], note: 'A cinder that never turns its face away. One side is permanently noon and glows at the edges. The Lantern raises tides in it, and takes a little of it every year.', talk: 'The crew leave Tithe out when they count the planets. Nobody can say when that began.', moons: [] },
    { id: 'veil', name: 'Widow’s Veil', kind: 'rocky', mass: 0.78, radius: 0.92, au: 0.36, ecc: 0.01, albedo: 0.7, phase: 2.1, dayHours: -2210, tilt: 3, surfaceK: 748,
      look: { type: 'cloud', c: ['#b08a58', '#d3b380', '#ecd8ac', '#fff1d0'] }, atmosphere: { pressureBar: 71, mix: 'CO₂ 95%, N₂ 4%, SO₂' }, air: [['Carbon dioxide', 95.2], ['Nitrogen', 4.1], ['Sulphur dioxide', 0.5], ['Other', 0.2]], weather: 'Sulphuric cloud from pole to pole. It rains acid, and the rain boils away before it lands.',
      inside: ['Basalt plains', 'Silicate mantle, no moving plates', 'Iron core, liquid outside'], note: 'Lovely from here, and dreadful from anywhere nearer. A runaway greenhouse has made the ground hot enough to melt lead, beneath cloud that has not parted in a billion years.', talk: 'Two probes were sent. One of them is still transmitting. It should not be.', moons: [] },
    { id: 'marrow', name: 'Marrow', kind: 'rocky', mass: 1.38, radius: 1.12, au: 0.66, ecc: 0.03, albedo: 0.31, phase: 4.0, dayHours: 31.4, tilt: 19, surfaceK: 287,
      look: { type: 'living', c: ['#27566b', '#2f7f86', '#a8643f', '#d9b06a'], cap: '#eef4f4' }, atmosphere: { pressureBar: 1.4, mix: 'N₂ 82%, CO₂ 11%, Ar, trace O₂' }, air: [['Nitrogen', 82.4], ['Carbon dioxide', 11.1], ['Argon', 5.9], ['Water vapour', 0.5], ['Oxygen', 0.1]], weather: 'Proper weather: cloud, rain and wind, with dust in the autumn. You could stand in it for about four minutes.',
      inside: ['Crust with moving plates, and shallow seas', 'Silicate mantle', 'Iron core, with a good magnetic field'], note: 'The one everybody looks at. It has seas, seasons and a sky, inside the zone where water stays liquid. The air is not breathable, and something has been adding a little oxygen to it.', talk: 'This is what the colonists were promised. The word used in the brochure was “eventually”.',
      moons: [M('Knuckle', 0.0093, 0.25, 341, 'Large for its planet, and grey. It keeps Marrow’s axis steady and drags its seas about, twice a day.', { albedo: 0.13 }), M('Splinter', 2.2e-8, 0.004, 48, 'A captured asteroid, spiralling inwards. It has about eleven million years left, and is spending them quickly.', { group: 'irregular', albedo: 0.06 })] },
    { id: 'ossuary', name: 'Ossuary', kind: 'rocky', mass: 0.17, radius: 0.61, au: 1.08, ecc: 0.07, albedo: 0.22, phase: 5.2, dayHours: 22.7, tilt: 34, surfaceK: 204,
      look: { type: 'rock', c: ['#6d4a42', '#94685a', '#bd947a', '#e6d3bd'], cap: '#ffffff' }, atmosphere: { pressureBar: 0.03, mix: 'CO₂ 91%, N₂, Ar' }, air: [['Carbon dioxide', 91], ['Nitrogen', 5.6], ['Argon', 3.3], ['Other', 0.1]], weather: 'Thin wind, dry-ice frost, and dust storms that last a season.',
      inside: ['Dust over basalt, with buried ice', 'Cold silicate mantle', 'Small iron core, long since solid'], note: 'Dry, cold and quiet. It had rivers once, and has kept the beds. The pale ridges that gave it its name are salt. That is the official position.', talk: 'The survey photographs show ridges in rows. The Archivist has asked for better photographs, twice.', moons: [M('Urn', 0.00002, 0.035, 18, 'A lump, close in and always facing down. From the surface it rises in the west.', { group: 'inner', albedo: 0.08 })] },
    { id: 'clasp', name: 'The Clasp', kind: 'dwarf planet', mass: 0.00019, radius: 0.079, au: 2.31, ecc: 0.09, albedo: 0.1, phase: 0.45, dayHours: 8.6, tilt: 5, surfaceK: 146,
      look: { type: 'rock', c: ['#4c4648', '#6b6262', '#8e8480', '#e8ecf0'] }, atmosphere: { pressureBar: 0, mix: 'none (a trace of water vapour)' }, air: [], weather: 'None, except where sunlight reaches a bright patch of salt and it smokes a little.', inside: ['Dark clay and salt', 'Ice and rock, mixed', 'Rock'], note: 'The largest thing in the Broken Rosary, and round by a narrow margin. It holds about a third of the belt’s mass, and most of its dignity.', talk: 'The nearest world to the ship at present. Cargo have asked whether it belongs to anybody.', moons: [] },
    { id: 'auntie', name: 'Great-Aunt', kind: 'gas giant', mass: 410, radius: 11.4, au: 3.9, ecc: 0.04, albedo: 0.34, phase: 1.2, dayHours: 10.8, tilt: 6, surfaceK: 148,
      look: { type: 'bands', c: ['#8a4f3a', '#c08458', '#e6bf8a', '#f6e6c4'], spot: '#a8402f' }, atmosphere: { pressureBar: null, mix: 'H₂ 88%, He 11%, CH₄, NH₃' }, air: [['Hydrogen', 88], ['Helium', 11.2], ['Methane', 0.4], ['Ammonia', 0.3], ['Other', 0.1]], weather: 'Bands of ammonia cloud driven at 140 metres a second, and one red storm the size of Marrow. It has been there since anybody looked.',
      inside: ['Cloud, with no surface beneath it', 'Molecular hydrogen, thickening', 'Metallic hydrogen', 'A diffuse core, about 14 Earth masses'], note: 'The giant that arranges everybody else. Her gravity stopped a planet forming inside her orbit, which is why there is a belt there, and she still sweeps gaps in it.', talk: 'She is the brightest thing in the sky after the Lantern. People straighten their clothes when she rises.',
      moons: [M('Gossip', 0.016, 0.29, 460, 'Kneaded by tides until it melts. Four hundred volcanoes, and never quiet.', { albedo: 0.6 }), M('Tatler', 0.0082, 0.245, 730, 'Smooth ice over a deep, salt, lightless ocean. It goes round once for every two laps of Gossip.', { albedo: 0.65 }), M('Hush', 0.024, 0.41, 1159, 'Bigger than Tithe. Half rock and half ice, with its own small magnetic field. Two laps of Tatler to each of its own.'), M('Inheritance', 0.019, 0.38, 2050, 'So old and undisturbed that every crater it was ever given is still there.', { albedo: 0.18 })], small: { seed: 11, names: ['Doily', 'Thimble', 'Teaspoon', 'Second Cousin', 'Nephew', 'The Lodger', 'Black Sheep', 'Uninvited', 'Twice Removed'], inner: 3 } },
    { id: 'magistrate', name: 'The Magistrate', kind: 'gas giant', class: 'supermassive', mass: 2900, radius: 12.3, au: 11.2, ecc: 0.06, albedo: 0.29, phase: 2.75, dayHours: 9.1, tilt: 2, rings: 'faint', surfaceK: 262,
      look: { type: 'bands', c: ['#2c2140', '#5a3560', '#96506a', '#e08a5c'], spot: '#ffd48a' }, atmosphere: { pressureBar: null, mix: 'H₂ 86%, He 13%, H₂O, CH₄' }, air: [['Hydrogen', 86.1], ['Helium', 13.2], ['Water', 0.4], ['Methane', 0.2], ['Other', 0.1]], weather: 'Lightning you can see from here. It gives out hundreds of times more heat than the Lantern sends it, all of it left over from being made.',
      inside: ['Water cloud, thick and dark', 'Molecular hydrogen, a thin skin', 'Metallic hydrogen, nearly all of it', 'A dense core, at about 40,000 K'], note: 'Nine times the mass of the largest planet in the old catalogues, and hardly any wider: past a certain weight, a planet only gets denser. Nearly nine times this again, and it would have been a very small star.', talk: 'It has thirty-one moons, all of them named by a committee. The crew lower their voices while it is above the horizon.',
      moons: [M('Bailiff', 0.031, 0.34, 640, 'Volcanic, and yellow with sulphur. It sits in a belt of radiation that would stop a heart in an hour.', { albedo: 0.62 }), M('Writ', 0.044, 0.44, 1016, 'An ice shell nine kilometres thick, with a warm ocean under it. In resonance with Bailiff, two laps to one.', { albedo: 0.66 }), M('Perjury', 0.118, 0.57, 1613, 'The largest moon in the system, and a world in its own right. Orange haze, half as much air again as Marrow, and lakes of something that is not water.', { albedo: 0.22, air: 'N₂ 94%, CH₄ 6%, 2.1 bar' }), M('Alibi', 0.052, 0.49, 2900, 'One half bright and one half black. It is never seen from both sides in the same report.', { albedo: 0.35 }), M('Verdict', 0.027, 0.4, 5150, 'Dark, cratered and still. The edge of the regular family.', { albedo: 0.16 }), M('Precedent', 0.0031, 0.2, 8800, 'A small round iceball. Everything beyond it was captured.', { albedo: 0.5 })],
      small: { seed: 29, names: ['Clause', 'Docket', 'Exhibit A', 'Exhibit B', 'Footnote', 'Seal', 'Ribbon', 'Hearsay', 'Contempt', 'Affidavit', 'Objection', 'Leading Question', 'Subpoena', 'Loophole', 'Adjournment', 'Bad Character', 'The Juror', 'Lesser Charge', 'Mitigation', 'Appeal', 'Second Appeal', 'Vexatious', 'Costs', 'Struck Off', 'Absentia'], inner: 7 } },
    { id: 'quorum', name: 'Quorum', kind: 'gas giant', mass: 88, radius: 8.9, au: 25.6, ecc: 0.05, albedo: 0.36, phase: 3.9, dayHours: 11.6, tilt: 27, rings: 'broad', surfaceK: 71,
      look: { type: 'bands', c: ['#8d8052', '#bfae74', '#e2d3a0', '#f7efd2'], ring: ['#d8c79a', '#a8946a', '#efe4c2'] }, atmosphere: { pressureBar: null, mix: 'H₂ 93%, He 6%, CH₄' }, air: [['Hydrogen', 93], ['Helium', 6.4], ['Methane', 0.5], ['Other', 0.1]], weather: 'Soft bands under a thick haze. Every thirty years or so, one white storm goes all the way round and catches its own tail.',
      inside: ['Haze and ammonia cloud', 'Molecular hydrogen', 'A small region of metallic hydrogen', 'Rock and ice core, about 17 Earth masses'], note: 'The one with the rings. They are ice, from grains to boulders, a quarter of a million kilometres across and about as thick as the Mess Hall is wide. They are younger than fish.', talk: 'It would float in a bath, if the bath were big enough. There is a sheet of paper in the Common Area for people who want to argue about this.',
      moons: [M('Proxy', 0.0000135, 0.04, 238, 'A small white moon, covered in fresh snow from its own geysers.', { albedo: 0.92 }), M('Motion', 0.00011, 0.083, 295, 'Mostly ice. A canyon runs three quarters of the way round it.', { albedo: 0.75 }), M('Seconded', 0.0002, 0.09, 378, 'Follows Motion everywhere.', { albedo: 0.7 }), M('Abstainer', 0.021, 0.4, 1190, 'By itself, a long way out, with a thick nitrogen sky. It has never been in a photograph with the others.', { albedo: 0.24, air: 'N₂ 97%, CH₄ 3%, 1.2 bar' }), M('Any Other Business', 0.0003, 0.11, 3520, 'Black on the leading side, white behind.', { albedo: 0.3 })], small: { seed: 47, names: ['Apologies', 'Minutes', 'Agenda', 'Gavel', 'Deferred', 'Point of Order', 'Filibuster', 'Casting Vote', 'Lapsed Member'], inner: 4 } },
    { id: 'silence', name: 'Old Silence', kind: 'ice giant', mass: 15.6, radius: 3.95, au: 43.8, ecc: 0.02, albedo: 0.3, phase: 0.8, dayHours: -16.9, tilt: 98, rings: 'faint', surfaceK: 47,
      look: { type: 'haze', c: ['#2f6f8f', '#4d9db4', '#7cc4cf', '#b8e6e6'] }, atmosphere: { pressureBar: null, mix: 'H₂ 80%, He 18%, CH₄ 2%' }, air: [['Hydrogen', 80], ['Helium', 17.8], ['Methane', 2.1], ['Other', 0.1]], weather: 'The fastest winds in the system, at 580 metres a second, and nothing whatever for them to blow against.',
      inside: ['Methane haze', 'Hydrogen and helium', 'A hot, dense sea of water and ammonia', 'Rock core, about the mass of Marrow'], note: 'Tipped on its side, so that each pole has a night a hundred and sixty years long. Methane takes the red out of the light and leaves the blue.', talk: 'The comms officer points a dish at it once a week. There is never anything. It is always noted down.',
      moons: [M('Whisper', 0.0029, 0.2, 352, 'It orbits backwards, so it was captured. It has nitrogen geysers, and will be torn into rings in three billion years.', { retro: true, albedo: 0.76 })], small: { seed: 71, names: ['Pause', 'Ellipsis', 'Held Breath', 'Unsaid', 'Echo'], inner: 2 } },
    { id: 'crumb', name: 'The Last Crumb', kind: 'dwarf planet', mass: 0.0021, radius: 0.182, au: 57.4, ecc: 0.21, albedo: 0.63, phase: 5.0, dayHours: 141, tilt: 118, surfaceK: 36,
      look: { type: 'rock', c: ['#7a4e44', '#b0826a', '#e0c6ac', '#fdf4e6'] }, atmosphere: { pressureBar: 0.000008, mix: 'N₂, CH₄, CO' }, air: [['Nitrogen', 97], ['Methane', 2.5], ['Carbon monoxide', 0.5]], weather: 'Its air falls as snow each winter. Winter is the next hundred and eighty years.', inside: ['Nitrogen and methane frost', 'Water ice, hard as stone', 'Rock'], note: 'The largest of several thousand small frozen worlds beyond the last planet. From here the Lantern is just an unusually good star.', talk: 'Marked on the chart in pencil. Somebody has written “home?” beside it, and somebody else has rubbed that out.',
      moons: [M('Plate', 0.00019, 0.095, 18.4, 'Half the width of its planet. The two are locked face to face, and circle a point in empty space between them.', { albedo: 0.35 })] },
  ],
  belts: [
    { id: 'rosary', name: 'The Broken Rosary', innerAU: 1.9, outerAU: 2.45, massEarth: 0.0006, composition: 'Carbonaceous and silicate, about 6% metallic', gaps: [2.117, 2.217], note: 'What is left of a planet that Great-Aunt never allowed to form. It stops at both ends, and thins out at two places in between, wherever a rock’s year would keep time with hers.', talk: 'The asteroid pieces that hit the ship come from here. So does most of the metal in it.', count: 'About 900,000 wider than a kilometre' },
    { id: 'crumbs', name: 'The Tablecloth', innerAU: 50, outerAU: 68, massEarth: 0.04, composition: 'Water, methane and nitrogen ice, over rock', gaps: [], note: 'A wide, thin scatter of frozen leftovers. Comets start here. You could cross it from side to side and never know that it was there.', talk: 'Nobody aboard has been there. One person says they have. They are not asked about it.', count: 'About 60,000 wider than 100 kilometres' },
  ],
  comets: [{ id: 'beggar', name: 'The Beggar', kind: 'comet', mass: 1.4e-10, radius: 0.0008, au: 9.4, ecc: 0.76, phase: 1.7, albedo: 0.04, surfaceK: 172, dayHours: 13, tilt: 55, look: { type: 'comet', c: ['#454850', '#7a848c', '#c4dce4', '#ffffff'] }, atmosphere: { pressureBar: 0, mix: 'Steam, carbon dioxide and dust' }, air: [], weather: 'Steam, whenever it comes in close, and silence for the rest of the time.', inside: ['A black crust', 'Ice, dust and tar'], note: 'Five kilometres of ice, soot and patience. It fell in from the Tablecloth and has been doing the rounds of the big houses ever since.', talk: 'It comes in from the cold with its hat out. The crew wave.', moons: [] }],
};

// The small moons follow two patterns. Inner ones are shards that share the plane of the
// planet's equator, outside the distance at which they would be pulled apart. Irregular ones
// were captured: far out, tilted, stretched, and more often than not going backwards.
const EARTH_KM = 6371, STAR_EARTHS = 332946, AU_KM = 1.496e8, YEAR = 365.25;
export const massOf = (star) => star.mass + (star.pair?.mass || 0); // what a planet goes round: one star, or both
export const hill = (b, star = STAR_SYSTEM.star) => b.au * (1 - b.ecc) * Math.cbrt(b.mass / (3 * massOf(star) * STAR_EARTHS)) * AU_KM / 1000; // thousands of km
export const roche = (b) => 1.26 * b.radius * EARTH_KM / 1000 * Math.cbrt((5.51 * b.mass / b.radius ** 3) / 0.9) ; // for solid ice, thousands of km
const INNER = ['A shard, shaped like a potato and held together mostly by habit.', 'It keeps the edge of the ring tidy.', 'Dark red, and hit by everything that misses its neighbours.', 'Two pieces, resting against one another.'], OUTER = ['A captured asteroid, dark as soot.', 'One of a family: several pieces of something that broke up long ago.', 'It came in from the outer belt and never got out again.', 'So far out that the star nearly has it back.', 'Tumbling, with no particular day.'];
const scatter = (sys) => { for (const b of sys.bodies) if (b.small) {
  let s = b.small.seed; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, n = b.small.names.length, r0 = Math.max(roche(b) * 1.06, b.radius * EARTH_KM / 1000 * 1.45), r1 = Math.min(...b.moons.map((m) => m.distance)) * 0.86, H = hill(b, sys.star);
  b.small.names.forEach((name, i) => {
    const inner = i < b.small.inner, k = inner ? i / Math.max(1, b.small.inner - 1) : (i - b.small.inner) / Math.max(1, n - b.small.inner - 1), radius = inner ? 0.002 + rnd() * 0.011 : 0.0004 + rnd() ** 3 * 0.012, retro = !inner && rnd() < 0.35 + k * 0.4;
    b.moons.push({ name, group: inner ? 'inner' : 'irregular', radius, mass: +(radius ** 3 * (inner ? 0.17 : 0.3)).toPrecision(2), distance: Math.round(inner ? r0 + (r1 - r0) * k * 0.92 : H * (0.05 + 0.27 * k + rnd() * 0.03)), ecc: inner ? 0 : +(0.12 + rnd() * 0.3).toFixed(2), incl: inner ? 0 : Math.round(retro ? 140 + rnd() * 30 : 18 + rnd() * 30), retro, albedo: inner ? 0.3 : 0.05, note: (inner ? INNER : OUTER)[Math.floor(rnd() * (inner ? 4 : 5))] });
  });
  b.moons.sort((x, y) => x.distance - y.distance);
} };

// Every system is known by one word: this one is Theta, and others may be Alpha or Centauri. The
// stars in it take capitals (Theta A, Theta B), the worlds small letters from b, in order from the
// star (Theta d), their moons Roman numerals, nearest first (Theta d II), and the belts say where they
// are. The names that the crew use are kept beside them.
export function roman(n) { let s = ''; for (const [v, r] of [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v; } return s; }
export function designate(sys) {
  sys.star.code = `${sys.letter} A`; if (sys.companion) sys.companion.code = `${sys.letter} B`; if (sys.star.pair) { sys.star.code = `${sys.letter} A and B`; }
  sys.bodies.slice().sort((a, b) => a.au - b.au).forEach((b, i) => { b.letter = String.fromCharCode(98 + i); b.code = `${sys.letter} ${b.letter}`; b.moons.slice().sort((x, y) => x.distance - y.distance).forEach((m, j) => { m.numeral = roman(j + 1); m.code = `${b.code} ${m.numeral}`; }); });
  (sys.comets || []).forEach((b, i) => { b.code = `${sys.letter} C/${i + 1}`; });
  sys.belts.slice().sort((a, b) => a.innerAU - b.innerAU).forEach((b, i, l) => { b.code = `${sys.letter} ${l.length < 2 ? 'belt' : i ? (i < l.length - 1 ? 'middle belt' : 'outer belt') : 'inner belt'}`; });
  return sys;
}
// All of the systems, and whichever of them the ship is in. Read STAR_SYSTEM when it is needed, and keep
// no copies: useSystem() replaces it. Every place has an id of its own, whichever system it is in.
export const SYSTEMS = { theta: THETA, hearth: HEARTH, duet: DUET, ...Object.fromEntries(FARTHER.map((s) => [s.id, s])) };
export let STAR_SYSTEM = THETA;
export function useSystem(id = 'theta') { if (STAR_SYSTEM.id !== id) STAR_SYSTEM = SYSTEMS[id]; }
for (const k in SYSTEMS) { scatter(SYSTEMS[k]); designate(SYSTEMS[k]); }
export const placesIn = (s = STAR_SYSTEM) => [s.star, ...s.bodies, ...s.comets, ...s.belts];
const HOME_OF = {}; for (const k in SYSTEMS) { for (const b of placesIn(SYSTEMS[k])) HOME_OF[b.id] = [SYSTEMS[k], b]; } HOME_OF.clerk = [THETA, THETA.companion];
export const systemOf = (id) => HOME_OF[id]?.[0] || null;
export const placeById = (id) => HOME_OF[id]?.[1] || null;
export const codeOf = (id) => placeById(id)?.code;
export const lightYears = (a, b) => Math.hypot(SYSTEMS[a].at[0] - SYSTEMS[b].at[0], SYSTEMS[a].at[1] - SYSTEMS[b].at[1]);

export function derive(b, star = STAR_SYSTEM.star) {
  const lum = starLuminosity(star), mass = massOf(star);
  const g = b.mass / b.radius ** 2;
  return {
    gravityG: g, gravityMS2: g * 9.81, escapeKmS: 11.19 * Math.sqrt(b.mass / b.radius), densityGcc: 5.51 * b.mass / b.radius ** 3,
    periodDays: b.au ? YEAR * Math.sqrt(b.au ** 3 / mass) : null, speedKmS: b.au ? 29.78 * Math.sqrt(mass / b.au) : null, sunlight: b.au ? lum / b.au ** 2 : null,
    equilibriumK: b.au ? 278.5 * lum ** 0.25 * (1 - b.albedo) ** 0.25 / Math.sqrt(b.au) : null,
  };
}
export const moonPeriod = (b, m) => 27.32 * Math.sqrt((m.distance / 384.4) ** 3 / (b.mass + m.mass)); // days
export function starLuminosity(s = STAR_SYSTEM.star) { return s.radius ** 2 * (s.temperature / 5772) ** 4 + (s.pair ? starLuminosity(s.pair) : 0); }
export const habitable = () => { const l = Math.sqrt(starLuminosity()); return [0.95 * l, 1.67 * l]; };

// The chart runs fast. Real years are hours, months or centuries of play, so each period is
// squeezed: Tithe goes round in about a minute at 1×, and Old Silence in a little over half
// an hour. The order and the shapes of the orbits stay right; the pages give the
// true figures. Everything that depends on where things are uses these same positions.
const FAST = 0.067, SQUEEZE = 0.4, trueYear = (au) => YEAR * Math.sqrt(au ** 3 / massOf(STAR_SYSTEM.star));
export const chartPeriod = (au) => FAST * (trueYear(au) / trueYear(0.11)) ** SQUEEZE; // ship days
export const chartMoon = (b, m) => 0.045 * (moonPeriod(b, m) / 2) ** SQUEEZE;
// Position around the star on `day`, in AU: a proper ellipse, with the star at one focus.
export function position(au, phase, day, ecc = 0) {
  const p = chartPeriod(au), a = phase + (2 * Math.PI * day) / p;
  if (!ecc) return { x: au * Math.cos(a), y: au * Math.sin(a) };
  let e = a; for (let i = 0; i < 6; i++) e -= (e - ecc * Math.sin(e) - a) / (1 - ecc * Math.cos(e));
  return { x: au * (Math.cos(e) - ecc), y: au * Math.sqrt(1 - ecc * ecc) * Math.sin(e) };
}
export const placeOf = (b, day) => position(b.au, b.phase, day, b.ecc);
export const shipAt = (day) => position(STAR_SYSTEM.ship, 0, day);
// Bearing of a body in the ship's sky, radians.
export function bearing(body, day) {
  const s = shipAt(day), p = placeOf(body, day);
  return Math.atan2(p.y - s.y, p.x - s.x);
}
// How far a place is from the ship at `s` just now, from 0 (as near as it ever comes) to 1 (right round the
// other side). Belts and the star itself are always about the same. It makes a flight cheaper or dearer.
export function apart(id, day, s = shipAt(day)) {
  const b = placeById(id); if (!b?.au || b === STAR_SYSTEM.star) return 0.5; const p = placeOf(b, day), r = Math.hypot(p.x, p.y), o = Math.hypot(s.x, s.y), d = Math.hypot(p.x - s.x, p.y - s.y);
  return b.ecc > 0.5 ? Math.min(1, d / (b.au * (1 + b.ecc))) : (d - Math.abs(r - o)) / (2 * Math.min(r, o));
}
