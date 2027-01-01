// The ships there are to choose from, and whichever of them is in use. Bow at the top.
// A room is [id, name, department, power group, x, y, w, h, doors, power, floor, fit, props, description, shape, like].
// `doors`: [x, y, 'v' | 'h'] is the first tile of a two-tile doorway, in ship coordinates.
// `fit` (equipment the crew uses) and `props` (scenery) are "type x y" lists in room coordinates.
// Equipment is used from the tile below it, or above it if followed by "n".
// `shape`: 'round', or { cut: [nw, ne, se, sw] } to slice corners off. `like`: the id of the room
// that this one is another of. A second galley is like the kitchen: whatever is true there is true here.
// A ship may have a `plan` instead: rows of letters, one for each tile (see ship-large-plan.js).
// `outside` lists what is fixed to the hull, in ship coordinates, and `hatches` are the ways out to it.
// `ring` is a long curved passage, from one angle to another. `sealed` are the areas that begin behind a door.
// `late`: numbered after everything else aboard, so that a voyage from before the room was there keeps its count.
// `crew` changes how many of each job come aboard, and `craft` how many small craft there are.
import medium from './ship-medium.js?v=69adc47630';
import large from './ship-large.js?v=69adc47630';
import lantern from './ship-lantern.js?v=69adc47630';

export const SHIPS = { medium, large, lantern };
const FIELDS = ['id', 'name', 'dept', 'group', 'x', 'y', 'w', 'h', 'doors', 'power', 'floor', 'fit', 'props', 'desc', 'shape', 'like', 'late'];
const HOLDS = { ore: 200, crops: 160, food: 400, meals: 80, water: 1000, grey: 600, battery: 1000, fuel: 1000, parts: 200, medical: 100, waste: 500, iron: 150, copper: 100, silicon: 80, titanium: 60, carbon: 80, rare: 40, wire: 40, circuit: 40, bearing: 40, seal: 40, plate: 40, motor: 30,
  greens: 60, nutri: 60, meat: 40, garden: 30, roast: 30, fine: 24, hydrogen: 40, lox: 40, nitrogen: 40, argon: 40, lithium: 30, gas: 50, salt: 50, tablet: 50, scrub: 50, feed: 50, foam: 30, silver: 30, platinum: 24, diamond: 20, xenon: 16, servo: 20, nerve: 20, muscle: 20, cell: 8, logic: 8, probe: 12, probe2: 8, probe3: 6,
  nickel: 60, aluminium: 60, tungsten: 30, uranium: 24, helium: 40, helium3: 30, neon: 30, boron: 30, phosphorus: 30, sulphur: 40, chlorine: 40, magnet: 12, alloy: 16, glass: 16, lens: 10, pin: 10 };

// Everything here changes when another ship is chosen. Read it when it is needed, and keep no copies.
export let SHIP, MAP_W, MAP_H, HUB, CORRIDORS, WINGS, AREAS, BELLS, ROOMS, SCALE, CAPS, REACTOR_MAX, SOLAR;
// Called by sim/map.js, which has to rebuild the map at the same time. Use useShip() from there.
export function choose(id) {
  const s = SHIPS[id]; if (!s) throw new Error('There is no such ship');
  SHIP = s; MAP_W = s.w; MAP_H = s.h; HUB = s.hub; CORRIDORS = s.corridors; WINGS = s.wings; AREAS = s.areas; BELLS = s.bells;
  ROOMS = s.rooms.map((r) => Object.fromEntries(FIELDS.map((k, i) => [k, r[i] ?? null])));
  SCALE = s.scale || 1; // how much more of everything it holds and needs than the Marigold
  CAPS = { ...Object.fromEntries(Object.entries(HOLDS).map(([k, v]) => [k, Math.round(v * SCALE)])), oxygen: 100 }; REACTOR_MAX = s.reactor; SOLAR = s.solar;
}
choose('medium');

export const POWER_GROUPS = {
  lifesupport: 'Life support', food: 'Food & hydroponics', medical: 'Medical', engineering: 'Engineering',
  command: 'Command & security', science: 'Research', comfort: 'Quarters & leisure',
};
// What a wing is called on a sign.
export const wingName = (id) => { const n = AREAS[id].name.replace(/^the /, ''); return n[0].toUpperCase() + n.slice(1); };
