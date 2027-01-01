// The Harvest Home: the large one, and a wheel, more or less. The star is in the middle by itself.
// Four long spokes cross the gap to a ring of rooms, with the Promenade round the outside of it, and
// the wings stand off from that on walkways, at least two each, so that nobody can be cut off by one
// bad day. Its plan is drawn by tools/wheel.js.
// See data/ship.js for how a layout is written; the shape of each room comes from the plan.
import { centre, size, hatches, walks, letters, plan, bells, outside, outlines, furniture } from './ship-large-plan.js?v=69adc47630';

// Where each wing's name is written, from the middle of the ship.
const wings = [
  ['Command', 0, -62, '#e0c35a'], ['Residential, starboard', 41, -42, '#f0a08c'], ['Hangar', 62, 0, '#8cc8e6'], ['Fabrication & life support', 49, 36, '#f2c48c'], ['Cargo', 32, 66, '#d9b98c'],
  ['Engines', -3, 56, '#f09a5c'], ['Residential, port', -43, 43, '#f0a08c'], ['Science', -57, -2, '#b79be6'], ['Magic & research', -46, -45, '#e79ad0'], ['Reactor', 0, 0, '#f3e9da'],
].map(([name, x, y, color]) => ({ name, x: centre.x + x, y: centre.y + y, color }));
const areas = {
  command: { name: 'the Command wing', rooms: ['bridge', 'ops', 'comms', 'observation', 'security', 'brig', 'armory'] }, science: { name: 'the Science wing', rooms: ['xenolab', 'genlab', 'vivarium', 'chemlab', 'astrometrics', 'physics', 'study3'] },
  arcana: { name: 'the Magic wing', rooms: ['thaumic', 'scrying', 'grimoire', 'crystal', 'wardforge', 'archive'] }, digs: { name: 'the Xenoarchaeology wing', rooms: ['xenoarch'] }, medical: { name: 'Medical', rooms: ['medbay', 'medlab'] },
  residential: { name: 'the starboard Residential wing', rooms: ['mess', 'kitchen', 'recreation', 'quartersA', 'quartersB', 'sanitation', 'study2'] }, residential2: { name: 'the port Residential wing', rooms: ['mess2', 'kitchen2', 'recreation2', 'quartersC', 'quartersD', 'sanitation2'] },
  middle: { name: 'the middle of the ship', rooms: ['common', 'study', 'washrooms'] }, lifesupport: { name: 'Life Support', rooms: ['hydroponics', 'hydroponics2', 'foodproc', 'water', 'air', 'waste'] },
  engineering: { name: 'Engineering', rooms: ['reactor', 'control', 'engine', 'storage'] }, fabrication: { name: 'the Fabrication wing', rooms: ['foundry', 'nanofab', 'workshop'] }, cargo: { name: 'Cargo', rooms: ['cargo', 'counting', 'freight'] }, hangar: { name: 'the Hangar wing', rooms: ['hangar', 'loading', 'robotics', 'androids'] },
};

// [id, name, department, power group, power, floor, description, like]
const rooms = [
  ['bridge', 'Bridge', 'command', 'command', 56, 'command', 'Large enough that people at the two ends of it have different weather.'],
  ['ops', 'Operations Center', 'command', 'command', 32, 'command', 'Schedules, manifests, and a chart of who has which chart.'],
  ['security', 'Security Office', 'security', 'command', 24, 'steel', 'Two walls of monitors, and still only one good chair.'],
  ['brig', 'Brig', 'security', 'command', 14, 'concrete', 'Four bunks. It was thought that a larger ship would need a larger one.'],
  ['comms', 'Communications Room', 'command', 'command', 24, 'command', 'Listens to twice as much of nothing.'],
  ['armory', 'Armory', 'security', 'command', 8, 'steel', 'Counted twice a day, by two people, who do not always agree.'],
  ['observation', 'Observation Deck', null, 'comfort', 8, 'glass', 'The largest window aboard. Nobody has found a curtain for it.'],
  ['medbay', 'Medical Bay', 'medical', 'medical', 46, 'med', 'Seven beds, clean sheets and a second opinion.'],
  ['medlab', 'Medical Laboratory', 'medical', 'medical', 30, 'lab', 'Smells of mint, consequences and somebody’s lunch.'],
  ['hydroponics', 'Hydroponics Bay', 'provisions', 'food', 106, 'moss', 'Green light, wet air, the sound of a great deal of growing.'],
  ['hydroponics2', 'Orchard Deck', 'provisions', 'food', 56, 'moss', 'Fruit, in principle. The trees are thinking about it.', 'hydroponics'],
  ['control', 'Reactor Control', 'engineering', 'engineering', 26, 'hazard', 'Forty dials, a kettle, and a window with the star on the other side of the gap.', 'reactor'],
  ['reactor', 'Reactor Room', 'engineering', 'engineering', 40, 'hazard', 'A captive star, no longer all that small.'],
  ['washrooms', 'Central Washrooms', 'logistics', 'comfort', 22, 'bath', 'A pond, some ferns and six showers. People come here to think, and then to wash.', 'sanitation'],
  ['common', 'Common Area', null, 'comfort', 18, 'parquet', 'Where opinions go to breed, with a larger tree.'],
  ['study', 'Study Hall', null, 'comfort', 10, 'wood', 'Desks, lamps and a blackboard with somebody’s good idea on it. People learn faster in here in company, and faster still beside somebody who knows.'],
  ['study2', 'Reading Room', null, 'comfort', 4, 'carpet', 'One desk, two chairs. Whoever gets here first has won something.', 'study'],
  ['study3', 'Reading Nook', null, 'comfort', 4, 'wood', 'A cupboard, until somebody put a lamp in it.', 'study'],
  ['mess', 'Mess Hall', 'provisions', 'food', 20, 'diner', 'The true seat of government.'],
  ['kitchen', 'Kitchen', 'provisions', 'food', 36, 'kitchen', 'Hot, loud, and convinced that it is the good one.'],
  ['recreation', 'Recreation Room', null, 'comfort', 26, 'carpet', 'All of the dice are here. Nobody trusts it.'],
  ['sanitation', 'Sanitation Facilities', 'logistics', 'comfort', 24, 'bath', 'Hot water on even-numbered days.'],
  ['quartersA', 'Crew Quarters A', null, 'comfort', 18, 'quarters', 'Twenty bunks, nearest to breakfast.'],
  ['quartersB', 'Crew Quarters B', null, 'comfort', 18, 'quarters', 'Twenty bunks, and a feud about the thermostat.'],
  ['hangar', 'Hangar', 'flight', 'engineering', 44, 'apron', 'Four shuttles, three mining rigs, and enough floor to taxi across.'],
  ['robotics', 'Heavy Robotics', 'engineering', 'engineering', 46, 'grate', 'Lifters, loaders and hydraulic things. Stand behind the line. That line.', 'workshop'],
  ['androids', 'Android Facility', 'engineering', 'engineering', 44, 'lab', 'Four cradles, for people who were built on a Tuesday and are doing their best.', 'workshop'],
  ['loading', 'Loading Dock', 'logistics', 'engineering', 20, 'cargo', 'Three doors now. Nobody leans on any of them.'],
  ['water', 'Water Treatment', 'lifesupport', 'lifesupport', 74, 'grate', 'Water, endlessly second-hand.'],
  ['air', 'Air Plant', 'lifesupport', 'lifesupport', 66, 'grate', 'Breathes out so that everybody else can breathe in.', 'water'],
  ['foodproc', 'Food Processing', 'provisions', 'food', 40, 'kitchen', 'Turns plants into food, and food into rectangles, on an industrial scale.'],
  ['workshop', 'Engineering Workshop', 'engineering', 'engineering', 50, 'grate', 'If it is broken, it is here. There is a queue.'],
  ['foundry', 'Parts Foundry', 'engineering', 'engineering', 60, 'hazard', 'Rocks go in at one end. Useful shapes come out at the other, still arguing.', 'workshop'],
  ['nanofab', 'Nanofabrication', 'engineering', 'engineering', 70, 'lab', 'Tools too small to see, making tools too small to lose. They have been lost.', 'workshop'],
  ['engine', 'Engine Room', 'engineering', 'engineering', 56, 'hazard', 'Four drives, and room to walk between them, and a chord that only the arcanists can name.'],
  ['cargo', 'Cargo Bay', 'logistics', 'engineering', 14, 'cargo', 'Colonists’ belongings, to the ceiling. It has its own echo, and its own microwave.'],
  ['counting', 'Counting House', 'logistics', 'engineering', 10, 'carpet', 'Where the cargo is written down, by somebody who would prefer it to stay that way.'],
  ['freight', 'Freight Dock', 'logistics', 'engineering', 16, 'cargo', 'A second loading dock. The cargo people wanted their own front door.', 'loading'],
  ['storage', 'Maintenance Storage', 'engineering', 'engineering', 6, 'steel', 'Dim, private, and large enough to lose somebody in.'],
  ['waste', 'Waste Processing', 'lifesupport', 'lifesupport', 60, 'grate', 'Nothing is lost aboard. That is the problem, and there is more of it.'],
  ['mess2', 'Small Mess', 'provisions', 'food', 14, 'diner', 'Quieter than the other one, which is the whole of its appeal.', 'mess'],
  ['kitchen2', 'Galley', 'provisions', 'food', 28, 'kitchen', 'Smaller, tidier, and convinced that it is the good one.', 'kitchen'],
  ['recreation2', 'Lower Games Room', null, 'comfort', 22, 'carpet', 'Has all of the good chairs. Nobody will say how it came by them.', 'recreation'],
  ['sanitation2', 'Aft Showers', 'logistics', 'comfort', 18, 'bath', 'Hot water on the other days.', 'sanitation'],
  ['quartersC', 'Crew Quarters C', null, 'comfort', 18, 'quarters', 'Twenty bunks. The snoring here has been recorded, and released.', 'quartersA'],
  ['quartersD', 'Crew Quarters D', null, 'comfort', 20, 'quarters', 'Some of these bunks are spare. They are always made, and nobody knows by whom.', 'quartersB'],
  ['genlab', 'General Laboratory', 'science', 'science', 38, 'lab', 'For work that does not fit in the other laboratories, or is not welcome in them.'],
  ['chemlab', 'Etherochemistry Laboratory', 'science', 'science', 38, 'lab', 'Chemistry with ingredients that are not entirely present. The jars are labelled on both sides.', 'genlab'],
  ['vivarium', 'Vivarium', 'science', 'science', 34, 'moss', 'Small worlds, behind glass. The insides are warm, damp and mostly asleep.', 'xenolab'],
  ['physics', 'Astrophysics Laboratory', 'science', 'science', 70, 'hazard', 'A very small star is kept going in a ring, for company and for comparison. The lights dim when it is fed.', 'genlab'],
  ['astrometrics', 'Astrometrics', 'science', 'science', 34, 'glass', 'Works out where everything is. It is usually somewhere else by then.', 'genlab'],
  ['xenolab', 'Xenobiology Laboratory', 'science', 'science', 44, 'lab', 'Things live here. There is one vessel more than anybody asked for.'],
  ['archive', 'Research Archive', 'science', 'science', 20, 'wood', 'All of the notes, and a second copy of the ones that people disagree with.'],
  ['xenoarch', 'Xenoarchaeology', 'science', 'science', 42, 'concrete', 'Things that somebody made, a long time ago, for reasons. They are cleaned here, weighed here, and occasionally apologised to.', 'archive'],
  ['grimoire', 'Grimoire Vault', 'arcana', 'science', 10, 'wood', 'Books that are kept shut, for the good of everybody else’s books.', 'thaumic'],
  ['thaumic', 'Thaumic Chamber', 'arcana', 'science', 26, 'runestone', 'Keeps the Outside outside. There is more outside here than there used to be.'],
  ['scrying', 'Scrying Chamber', 'arcana', 'science', 14, 'runestone', 'A shallow pool that reflects a different ceiling.', 'thaumic'],
  ['crystal', 'Crystal Gallery', 'arcana', 'science', 16, 'runestone', 'They grow toward whoever talks to them, which is why there is a rota.', 'thaumic'],
  ['wardforge', 'Ward Forge', 'arcana', 'science', 24, 'runestone', 'Where wards are hammered flat, and sometimes back into shape.', 'thaumic'],
].map(([id, name, dept, group, power, floor, desc, like = null]) => {
  const c = letters[id], [doors, fit, props] = furniture[id], ys = plan.flatMap((r, y) => (r.includes(c) ? [y] : [])), y = ys[0], h = ys.at(-1) - y + 1;
  const x = Math.min(...ys.map((i) => plan[i].indexOf(c))), w = Math.max(...ys.map((i) => plan[i].lastIndexOf(c))) - x + 1;
  return [id, name, dept, group, x, y, w, h, doors, power, floor, fit, props, desc, { plan: c }, like];
});

export default {
  // Added in 0.3, and numbered after everything else, so that older voyages go on as they were.
  more: { bridge: 'shieldpost 3 12, helmpost 3 8, jumpdeck 10 8, gunnery 10 12, watcher 1 0', reactor: 'burner 12 0', engine: 'trimmer 1 0', workshop: 'tooler 0 9 n', medbay: 'autodoc 9 20 n', hydroponics: 'sunlamp 6 8', comms: 'deepear 5 1', hangar: 'rail 14 45 n', water: 'sieve 3 0', common: 'organ 1 20 n' },
  id: 'large', name: 'The Harvest Home', ...size, hub: centre, walks, plan, outlines, hatches, outside, corridors: [], wings, areas, bells, rooms,
  about: 'A wheel with a star at the hub, and open space between the rings. A ring of rooms goes round the star, and the wings stand off from that on long walkways: two to live in, one each for command, craft, making things, engines, science and magic, and one for the cargo people, who asked to be left alone. There is more of everything, including things to go wrong.',
  scale: 1.7, reactor: 2560, solar: 330, craft: { shuttle: 4, miner: 3 },
  crew: { administrator: 1, reactortech: 3, hullmech: 4, engineer: 6, machinist: 2, roboticist: 2, androidtutor: 1, nanotech: 1, physicist: 1, lifetech: 3, reclaimer: 2, botanist: 3, foodmech: 3, cook: 4, physician: 2, medic: 2, xenochemist: 2, researcher: 3, securityofficer: 3, dockhand: 3, pilot: 4, prospector: 3, custodian: 5, wardweaver: 2, technomancer: 2 },
};
