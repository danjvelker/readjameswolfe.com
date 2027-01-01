// The small craft, the places they can go, and what they meet there.
// See sim/missions.js for how a flight is flown.
import { MORE, LOOPS } from './veins.js?v=6c415b09ab';
// How many of each there are belongs to the ship (see data/ship-*.js). Shuttles are slow and roomy;
// rigs are quick, and hold less. `load` is how much room there is for people and their things on the way out
// (see data/gear.js). `speed` is against a shuttle's, `hold` is what one can carry home,
// and `colors` are painted on them and mark them on the star map, in order.
export const MODELS = {
  shuttle: { tag: 'Shuttle', plural: 'Shuttles', seats: 4, load: 10, fuel: 26, speed: 1, hold: 600, note: 'Slow and roomy. Seats four, and can land on nearly anything. It has a scoop, a galley and a smell.', colors: ['#c8553d', '#3f86b8', '#7a9a45', '#9a6ab8'],
    names: [['the Meridian', 'the Halcyon', 'the Constance'], ['the Evening Star', 'the Northern Light', 'the Perseverance'], ['the Wayfarer', 'the Kittiwake', 'the Clemency'], ['the Argosy', 'the Fair Wind', 'the Cormorant']] },
  miner: { tag: 'Mining rig', plural: 'Mining rigs', seats: 2, load: 5, fuel: 9, speed: 1.6, hold: 240, note: 'Quick, and small in the hold. Two seats, two arms and a drill.', colors: ['#d99a3a', '#7f9a5a', '#5aa0a0'],
    names: [['the Anvil', 'the Badger', 'the Ironmonger'], ['the Stonecutter', 'the Brimstone', 'the Tenacity'], ['the Hobnail', 'the Corundum', 'the Little Hammer']] },
};

// Each trip: site, kind, who may fly it, hours out (and back) at a shuttle's pace, hours there, risk 0 to 1,
// what it brings home at ordinary skill, the skills that matter besides flying, and a line.
// kinds: scoop (star fuel), mine (ore and ice), expedition (a landing party).
const S = [], trip = (site, kind, craft, out, there, risk, haul, skills, say, extra = {}) => S.push({ id: `${site}-${kind}`, site, kind, craft, out: Math.round(out / MODELS[craft].speed * 4) / 4, there, risk, haul, skills, say, ...extra });

// --- star fuel ---
trip('star', 'scoop', 'shuttle', 4, 3, 0.42, { fuel: 480, argon: 14, xenon: 2 }, ['Thermodynamics', 'Physics'], 'The richest fuel there is, straight off the top of a star. The paint will not survive.');
trip('auntie', 'scoop', 'shuttle', 2, 2, 0.16, { fuel: 370, argon: 9, xenon: 0.5 }, ['Gaseous Chemistry', 'Physics'], 'Thin stuff from the top of the clouds, but there is a great deal of it, and she does not seem to mind.');
trip('auntie', 'scoop', 'miner', 2, 3, 0.2, { fuel: 110 }, ['Gaseous Chemistry', 'Mining Craft Operation'], 'It can be done, with a bucket.', { id: 'auntie-bucket' });
trip('quorum', 'scoop', 'shuttle', 7, 3, 0.24, { fuel: 430, water: 110, argon: 12, xenon: 4 }, ['Gaseous Chemistry', 'Physics'], 'A long way, for good clean fuel and some ring ice on the way out.');
// --- rock and ice ---
trip('rosary', 'mine', 'miner', 1.5, 3, 0.18, { ore: 50, water: 35, copper: 9 }, ['Mining Craft Operation', 'Exogeology'], 'Rocks, within easy reach, and all of them moving.');
trip('clasp', 'mine', 'miner', 2, 3, 0.12, { ore: 32, water: 150, silicon: 12, lithium: 12 }, ['Mining Craft Operation', 'Exogeology'], 'Mostly ice and clay, on something large enough to stand on.');
trip('cinder', 'mine', 'miner', 4.5, 3, 0.46, { ore: 130, titanium: 16, silver: 5 }, ['Mining Craft Operation', 'Metallurgy'], 'Nearly solid metal, and soft on one side. Work the shadow, and do not be late.');
trip('crumb', 'mine', 'miner', 7, 4, 0.26, { fuel: 120, water: 90, carbon: 22 }, ['Mining Craft Operation', 'Survival'], 'Ancient ice that burns well in a reactor. It is the going there that takes it out of people.');
trip('crumbs', 'mine', 'miner', 7, 4, 0.32, { fuel: 150, water: 50, ore: 12, carbon: 22 }, ['Mining Craft Operation', 'Survival'], 'Comets, before they have made up their minds. Rich, dark and a very long way off.');
// --- landing parties ---
trip('marrow', 'expedition', 'shuttle', 3, 6, 0.32, { food: 50, crops: 34, medical: 8, carbon: 8 }, ['Survival', 'Botany', 'Zoology', 'Biomancy'], 'It has a sea, a sky and things growing. Not one of them has been introduced to us.', { finds: ['plant', 'creature'], party: ['science', 'medical', 'provisions'] });
trip('ossuary', 'expedition', 'shuttle', 3, 6, 0.28, { parts: 14, rare: 6, silver: 5, copper: 6 }, ['Xenoarchaeology', 'Exogeology', 'Survival'], 'Dry river beds, and ridges in rows. Somebody ought to look at the ridges.', { finds: ['artifact', 'artifact'], party: ['science', 'arcana'], point: 'chem' });
trip('veil', 'expedition', 'shuttle', 3.5, 4, 0.52, { medical: 24, ore: 30, titanium: 12 }, ['Chemical Engineering', 'Inorganic Chemistry', 'EVA'], 'Hot, crushing and corrosive. The chemistry is said to be extraordinary.', { finds: ['artifact'], party: ['science', 'engineering'], point: 'chem' });
trip('clasp', 'expedition', 'shuttle', 2, 3, 0.12, { ore: 24, water: 130, silicon: 12, lithium: 10 }, ['Geology', 'Exogeology', 'EVA'], 'A gentle first outing. There are caves in the ice, and an echo that is slightly early.', { finds: ['artifact'], party: ['science', 'logistics'] });
trip('magistrate', 'expedition', 'shuttle', 5.5, 5, 0.3, { fuel: 90, rare: 9, xenon: 4 }, ['Astronomy', 'Astrophysics', 'Diplomacy'], 'Thirty-one moons, and a planet that behaves as though it were being asked for a ruling.', { finds: ['sky', 'creature'], party: ['science', 'arcana', 'command'], point: 'bio' });
trip('silence', 'expedition', 'shuttle', 7, 3, 0.34, { fuel: 220, water: 90, rare: 4 }, ['Linguistics', 'Sensor Operation', 'Divination'], 'Once a week somebody points a dish at it, and hears nothing. It might be easier to ask in person.', { finds: ['sky', 'artifact'], party: ['command', 'arcana', 'science'] });
// --- round the Hearth ---
trip('hearth', 'scoop', 'shuttle', 4, 3, 0.44, { fuel: 540, argon: 16, xenon: 3 }, ['Thermodynamics', 'Physics'], 'The star has swollen until its edges are thinner than fog. It is a very large, very hot fog.');
trip('bishop', 'scoop', 'shuttle', 2, 2, 0.17, { fuel: 385, argon: 9, xenon: 1 }, ['Gaseous Chemistry', 'Physics'], 'It is boiling off into space by itself. All that anybody has to do is stand downwind.');
trip('bishop', 'scoop', 'miner', 2, 3, 0.2, { fuel: 115 }, ['Gaseous Chemistry', 'Mining Craft Operation'], 'With a bucket, as usual.', { id: 'bishop-bucket' });
trip('winter', 'scoop', 'shuttle', 7, 3, 0.24, { fuel: 410, water: 150, argon: 10, xenon: 4 }, ['Gaseous Chemistry', 'Physics'], 'Cold clean gas, and the best ice in a dozen light years on the way out.');
trip('ashes', 'mine', 'miner', 1.5, 3, 0.18, { ore: 56, copper: 7, titanium: 4, rare: 2 }, ['Mining Craft Operation', 'Exogeology'], 'Dry, dark, and good for metal. Everything in it has been baked twice.');
trip('meltwater', 'mine', 'miner', 2.5, 3, 0.14, { water: 160, lithium: 12, silicon: 12, ore: 20 }, ['Mining Craft Operation', 'Exogeology'], 'Snowballs, a long way out, all of them steaming. Take the ones that have not started yet.');
trip('husk', 'mine', 'miner', 4.5, 3, 0.48, { ore: 70, iron: 40, titanium: 15, silver: 3 }, ['Mining Craft Operation', 'Metallurgy'], 'The naked heart of a dead giant. Solid metal on one side, and liquid metal on the other.');
trip('candle', 'mine', 'miner', 3.5, 3, 0.26, { water: 185, carbon: 20, nitrogen: 14 }, ['Mining Craft Operation', 'Survival'], 'Match its speed, and mind the jets. It is nearly all ice, and none of it is still.');
trip('thaw', 'expedition', 'shuttle', 4, 6, 0.3, { food: 44, crops: 30, medical: 10, water: 70 }, ['Survival', 'Botany', 'Zoology', 'Swimming'], 'The first spring in eight billion years. Everything on it is new, and wants to see everything.', { finds: ['plant', 'creature'], party: ['science', 'medical', 'provisions'], point: 'bio' });
trip('kettle', 'expedition', 'shuttle', 3, 4, 0.5, { salt: 24, rare: 9, silicon: 22, medical: 10 }, ['Xenoarchaeology', 'Chemical Engineering', 'EVA'], 'The floor of a sea that is now a sky. Somebody has seen a wall down there.', { finds: ['artifact', 'artifact'], party: ['science', 'arcana'], point: 'chem' });
// --- round the Duet ---
trip('duet', 'scoop', 'shuttle', 4, 3, 0.46, { fuel: 500, argon: 20, xenon: 2 }, ['Thermodynamics', 'Physics'], 'There is a stream of fire between the two stars. Fly along it, not across.');
trip('harp', 'scoop', 'shuttle', 2, 2, 0.16, { fuel: 365, argon: 11, xenon: 1 }, ['Gaseous Chemistry', 'Physics'], 'Clean blue gas, and a hum in the headphones.');
trip('harp', 'scoop', 'miner', 2, 3, 0.2, { fuel: 110 }, ['Gaseous Chemistry', 'Mining Craft Operation'], 'It takes a bucket, a rope and a steady hand.', { id: 'harp-bucket' });
trip('harp', 'mine', 'miner', 2, 3, 0.13, { water: 150, lithium: 12, silicon: 14, ore: 28 }, ['Mining Craft Operation', 'Exogeology'], 'Ring ice, a bucketful at a time, out of the gaps where it will not be missed.', { id: 'harp-ice' });
trip('rosin', 'mine', 'miner', 1.5, 3, 0.18, { ore: 60, titanium: 6, copper: 8, water: 8 }, ['Mining Craft Operation', 'Exogeology'], 'One rock in three is metal all the way through. Bring the big magnet.');
trip('pocket', 'mine', 'miner', 4, 3, 0.38, { ore: 60, copper: 34, silver: 11 }, ['Mining Craft Operation', 'Metallurgy'], 'Green hills, and every bit of the green is copper. There are two suns, and no shade.');
trip('applause', 'mine', 'miner', 5.5, 4, 0.28, { water: 130, carbon: 24, nitrogen: 16, lithium: 10 }, ['Mining Craft Operation', 'Survival'], 'A long way out, among ice that never stops moving.');
trip('encore', 'mine', 'miner', 3.5, 3, 0.26, { water: 170, nitrogen: 22, lithium: 12, carbon: 12 }, ['Mining Craft Operation', 'Survival'], 'It will be round again. It is nearly all ice, and there is less of it every time.');
trip('chandelier', 'scoop', 'shuttle', 5.5, 3, 0.3, { fuel: 330, xenon: 5, argon: 14, carbon: 18 }, ['Gaseous Chemistry', 'Physics'], 'The high air is rich in xenon. Lower down it is raining diamonds, sideways.');
trip('twice', 'expedition', 'shuttle', 3, 6, 0.3, { food: 40, crops: 44, medical: 14, greens: 16 }, ['Survival', 'Botany', 'Zoology', 'Biomancy'], 'Pink woods and green water, and very nearly enough air. Everything there comes in pairs.', { finds: ['plant', 'creature'], party: ['science', 'medical', 'provisions'], point: 'bio' });
trip('foundling', 'expedition', 'shuttle', 7, 4, 0.36, { xenon: 7, rare: 8, nitrogen: 24, silver: 6 }, ['Xenoarchaeology', 'Survival', 'Linguistics', 'Divination'], 'It came from somewhere else. It would be polite to ask where.', { finds: ['artifact', 'sky', 'artifact'], party: ['science', 'arcana', 'command'], point: 'chem' });
// --- round the Night Light ---
trip('bolster', 'scoop', 'shuttle', 2, 2, 0.14, { fuel: 365, argon: 10, hydrogen: 14 }, ['Gaseous Chemistry', 'Physics'], 'Soft, brown and slow. The hardest part is staying awake.');
trip('bolster', 'scoop', 'miner', 2, 3, 0.18, { fuel: 112 }, ['Gaseous Chemistry', 'Mining Craft Operation'], 'A bucket will do. It is that sort of planet.', { id: 'bolster-bucket' });
trip('fluff', 'mine', 'miner', 1.5, 3, 0.18, { ore: 54, iron: 14, copper: 8, silicon: 8 }, ['Mining Craft Operation', 'Exogeology'], 'Rock, metal, and a great deal of dust. Shake everything before it comes indoors.');
trip('loft', 'mine', 'miner', 2.5, 3, 0.14, { water: 160, lithium: 12, carbon: 14 }, ['Mining Craft Operation', 'Exogeology'], 'Up the ladder and mind your head. It is all ice, once you have moved the rest.');
trip('sleepwalker', 'mine', 'miner', 3.5, 3, 0.24, { water: 170, carbon: 18, nitrogen: 16 }, ['Mining Craft Operation', 'Survival'], 'Quietly. Take what you want, and do not wake it.');
trip('slipper', 'mine', 'miner', 3.5, 3, 0.42, { ore: 74, iron: 40, titanium: 6 }, ['Mining Craft Operation', 'Metallurgy'], 'Work along the edge of the light, where it is comfortable, and do not wander.');
trip('blanket', 'expedition', 'shuttle', 3, 6, 0.26, { food: 34, crops: 38, medical: 18, carbon: 10 }, ['Survival', 'Botany', 'Biomancy', 'Zoology'], 'Black woods, warm wind, and an evening that never ends. Take an alarm.', { finds: ['plant', 'creature'], party: ['science', 'medical', 'provisions'], point: 'bio' });
// --- round the Pearl ---
trip('widow', 'scoop', 'shuttle', 2.5, 2, 0.18, { fuel: 385, argon: 12, xenon: 10 }, ['Gaseous Chemistry', 'Physics'], 'Dark, slow and very dignified. Wipe the scoop first.');
trip('widow', 'scoop', 'miner', 2.5, 3, 0.2, { fuel: 118 }, ['Gaseous Chemistry', 'Mining Craft Operation'], 'With a bucket. She has been told, and has said nothing.', { id: 'widow-bucket' });
trip('crockery', 'mine', 'miner', 1.5, 3, 0.2, { ore: 40, titanium: 20, platinum: 4, iron: 18, rare: 5 }, ['Mining Craft Operation', 'Exogeology'], 'The insides of three planets, already broken up. Bring gloves.');
trip('linen', 'mine', 'miner', 3, 3, 0.12, { water: 190, lithium: 14, nitrogen: 10 }, ['Mining Craft Operation', 'Exogeology'], 'The cleanest ice there is. It hardly needs to go through the filters.');
trip('mourner', 'mine', 'miner', 3.5, 3, 0.24, { water: 165, xenon: 7, nitrogen: 18 }, ['Mining Craft Operation', 'Survival'], 'It is late already, so it will not mind stopping.');
trip('locket', 'expedition', 'shuttle', 3, 5, 0.34, { silicon: 30, rare: 9, silver: 12, diamond: 6 }, ['Xenoarchaeology', 'Exogeology', 'Divination'], 'A whole world under glass. There are shapes in it, a long way down.', { finds: ['artifact', 'artifact'], party: ['science', 'arcana'], point: 'chem' });
// --- round the Herald ---
trip('herald', 'scoop', 'shuttle', 5, 3, 0.5, { fuel: 570, argon: 22, xenon: 4 }, ['Thermodynamics', 'Physics'], 'The best fuel anywhere, and far too much light. Go in backwards.');
trip('trumpet', 'scoop', 'shuttle', 2.5, 2, 0.22, { fuel: 420, argon: 12, hydrogen: 20 }, ['Gaseous Chemistry', 'Physics'], 'Heavy, golden and loud. Take the ear plugs.');
trip('trumpet', 'scoop', 'miner', 2.5, 3, 0.24, { fuel: 125 }, ['Gaseous Chemistry', 'Mining Craft Operation'], 'The bucket will want two people to lift it. It is a heavy sort of place.', { id: 'trumpet-bucket' });
trip('confetti', 'mine', 'miner', 1.5, 3, 0.22, { ore: 48, copper: 14, silicon: 16, silver: 4 }, ['Mining Craft Operation', 'Exogeology'], 'New metal, in every colour. It will be in the bunks for a month.');
trip('hush', 'mine', 'miner', 4, 3, 0.14, { water: 175, lithium: 14, carbon: 16 }, ['Mining Craft Operation', 'Survival'], 'A long way out, where it is quiet. Everybody asks to go.');
trip('anvil', 'mine', 'miner', 4, 3, 0.5, { iron: 80, titanium: 16, rare: 5 }, ['Mining Craft Operation', 'Metallurgy'], 'Bare metal, as bright as a mirror. Land at night, and be gone by morning.');
trip('messenger', 'mine', 'miner', 3.5, 3, 0.28, { water: 160, nitrogen: 22, xenon: 2 }, ['Mining Craft Operation', 'Survival'], 'It is in a hurry. Take some ice, and do not ask what it says.');
trip('parade', 'expedition', 'shuttle', 3.5, 6, 0.3, { water: 120, salt: 24, silicon: 20, copper: 12 }, ['Survival', 'Geology', 'Swimming', 'Exogeology'], 'A new sea, with nobody on the beach.', { finds: ['sky', 'artifact'], party: ['science', 'provisions', 'command'], point: 'chem' });
trip('afterthought', 'scoop', 'shuttle', 7, 3, 0.24, { fuel: 390, argon: 26, water: 90 }, ['Gaseous Chemistry', 'Physics'], 'Pink, sweet and a long way off. The ring ice is worth the trip.');
// --- round the Crib ---
trip('crib', 'scoop', 'shuttle', 4, 3, 0.48, { fuel: 520, hydrogen: 40, argon: 12 }, ['Thermodynamics', 'Physics'], 'Fire, still being poured. Listen for the breath before it cries.');
trip('hiccup', 'scoop', 'shuttle', 2, 2, 0.24, { fuel: 390, hydrogen: 26, argon: 18, xenon: 4 }, ['Gaseous Chemistry', 'Physics'], 'Wait for it. Wait for it. Now.');
trip('hiccup', 'scoop', 'miner', 2, 3, 0.26, { fuel: 122 }, ['Gaseous Chemistry', 'Mining Craft Operation'], 'Hold the bucket out, and look the other way.', { id: 'hiccup-bucket' });
trip('porridge', 'mine', 'miner', 1, 3, 0.26, { ore: 74, iron: 16, copper: 10, titanium: 14, platinum: 2 }, ['Mining Craft Operation', 'Exogeology'], 'It is so thick that you need only open the door. Mind the lumps.');
trip('porridge', 'mine', 'miner', 1, 3, 0.24, { water: 150, lithium: 13, carbon: 18, nitrogen: 8 }, ['Mining Craft Operation', 'Exogeology'], 'The same again, from the cold side of the bowl.', { id: 'porridge-ice' });
trip('bathwater', 'mine', 'miner', 4, 3, 0.22, { water: 186, nitrogen: 20, carbon: 22 }, ['Mining Craft Operation', 'Survival'], 'Ice, tar, and whatever has been left in it.');
trip('stork', 'mine', 'miner', 3.5, 3, 0.26, { water: 170, carbon: 16, medical: 6 }, ['Mining Craft Operation', 'Survival'], 'Catch it on the way in, while it is still carrying something.');
trip('rattle', 'mine', 'miner', 4, 2, 0.55, { iron: 56, titanium: 30, platinum: 7, rare: 9, silver: 10 }, ['Mining Craft Operation', 'Metallurgy'], 'A planet that is not finished. The metal has not sunk yet, and nothing else has settled either.');
trip('blot', 'expedition', 'shuttle', 3.5, 4, 0.24, { water: 110, carbon: 24, nitrogen: 20, rare: 8, diamond: 3 }, ['Geology', 'Exogeology', 'EVA'], 'It is small, it is growing, and it would like a visitor.', { finds: ['sky'], party: ['science', 'logistics'] });
// --- round the Metronome ---
trip('tock', 'scoop', 'shuttle', 2, 2, 0.2, { fuel: 360, argon: 18, xenon: 7 }, ['Gaseous Chemistry', 'Physics'], 'In on the tick, and out on the tock.');
trip('tock', 'scoop', 'miner', 2, 3, 0.22, { fuel: 110 }, ['Gaseous Chemistry', 'Mining Craft Operation'], 'A bucket, a rope, and somebody to count.', { id: 'tock-bucket' });
trip('springs', 'mine', 'miner', 1.5, 3, 0.26, { ore: 60, platinum: 9, silver: 14, rare: 8 }, ['Mining Craft Operation', 'Metallurgy'], 'Precious metals from the inside of a dead star. Let each piece unwind before you pack it.');
trip('arrears', 'mine', 'miner', 2.5, 3, 0.14, { water: 165, lithium: 14, carbon: 10 }, ['Mining Craft Operation', 'Exogeology'], 'Good hard ice. It is all owed to somebody, but they have not been in touch.');
trip('cuckoo', 'mine', 'miner', 3.5, 3, 0.26, { water: 170, nitrogen: 18, carbon: 14 }, ['Mining Craft Operation', 'Survival'], 'Be there on the hour. It will be.');
trip('tick', 'mine', 'miner', 3.5, 3, 0.46, { diamond: 11, carbon: 50, iron: 24, rare: 7 }, ['Mining Craft Operation', 'Metallurgy'], 'A diamond, with a little dirt on it. Duck every second and a third.');
trip('snooze', 'expedition', 'shuttle', 5.5, 5, 0.44, { rare: 10, xenon: 9, platinum: 5, circuit: 6 }, ['Xenoarchaeology', 'Linguistics', 'Survival', 'Divination'], 'Something under the ice has asked not to be woken for a while. It would be good to know what.', { finds: ['artifact', 'artifact', 'sky'], party: ['science', 'arcana', 'command'], point: 'chem' });
// --- round the Old Retainer ---
trip('decanter', 'scoop', 'shuttle', 2, 2, 0.14, { fuel: 375, argon: 12 }, ['Gaseous Chemistry', 'Physics'], 'From the top, where it is clear. Do not disturb the sediment.');
trip('decanter', 'scoop', 'miner', 2, 3, 0.18, { fuel: 114 }, ['Gaseous Chemistry', 'Mining Craft Operation'], 'The bucket has been polished for the occasion.', { id: 'decanter-bucket' });
trip('cutlery', 'mine', 'miner', 1.5, 3, 0.14, { iron: 30, copper: 12, silver: 3, ore: 24 }, ['Mining Craft Operation', 'Exogeology'], 'All of it is sorted already. Put it back in order when you have done.');
trip('cellar', 'mine', 'miner', 2.5, 3, 0.12, { water: 165, lithium: 13, silicon: 10 }, ['Mining Craft Operation', 'Exogeology'], 'The old ice is at the back. Take a lamp.');
trip('postman', 'mine', 'miner', 3.5, 3, 0.2, { water: 160, carbon: 16, nitrogen: 16 }, ['Mining Craft Operation', 'Survival'], 'Walk along with it for a bit. It will be glad of the company.');
trip('doorknob', 'mine', 'miner', 4, 3, 0.36, { copper: 46, iron: 36, silver: 3 }, ['Mining Craft Operation', 'Metallurgy'], 'Nearly solid metal, and nearly smooth. The difficulty is in holding on.');
trip('scullery', 'expedition', 'shuttle', 3, 5, 0.32, { salt: 40, medical: 16, nitrogen: 26, tablet: 6 }, ['Chemical Engineering', 'Inorganic Chemistry', 'Swimming'], 'A warm sea of soap. Everybody will come back cleaner than they have been for years.', { finds: ['creature'], party: ['science', 'medical'], point: 'chem' });
trip('parlour', 'expedition', 'shuttle', 2.5, 6, 0.16, { food: 60, crops: 44, greens: 24, medical: 10 }, ['Survival', 'Botany', 'Linguistics', 'Zoology'], 'You can breathe it. Wipe your feet.', { finds: ['plant', 'artifact'], party: ['science', 'provisions', 'command'], point: 'bio' });
// --- round the Almost ---
trip('almost', 'scoop', 'shuttle', 3, 3, 0.3, { fuel: 385, iron: 12, argon: 10 }, ['Thermodynamics', 'Gaseous Chemistry'], 'Right down into the top of a star that never lit. It is raining iron. Take a big umbrella.');
trip('nearly', 'scoop', 'miner', 2, 3, 0.18, { fuel: 112, xenon: 1 }, ['Gaseous Chemistry', 'Mining Craft Operation'], 'There is a bucket, and there is a planet. It nearly always works.', { id: 'nearly-bucket' });
trip('nearly', 'scoop', 'shuttle', 2, 3, 0.2, { fuel: 280, xenon: 14, argon: 18 }, ['Gaseous Chemistry', 'Physics'], 'Not much fuel in it, and more xenon than anywhere.');
trip('maybe', 'mine', 'miner', 1.5, 3, 0.18, { ore: 50, iron: 26, titanium: 14, platinum: 3 }, ['Mining Craft Operation', 'Exogeology'], 'Dark rock, with iron that has rained on it.');
trip('notyet', 'mine', 'miner', 2.5, 3, 0.14, { water: 160, lithium: 13, carbon: 14 }, ['Mining Craft Operation', 'Exogeology'], 'Ice that has never been warm. Handle it gently, and do not get its hopes up.');
trip('hopeful', 'mine', 'miner', 3.5, 3, 0.22, { water: 165, nitrogen: 20, carbon: 14 }, ['Mining Craft Operation', 'Survival'], 'It will be delighted.');
trip('candour', 'expedition', 'shuttle', 3, 5, 0.26, { rare: 9, silver: 12, platinum: 4, medical: 8, wire: 6 }, ['Xenoarchaeology', 'Linguistics', 'Survival'], 'Thousands of empty houses, with the doors open. Somebody ought to knock first.', { finds: ['artifact', 'artifact'], party: ['science', 'arcana', 'command'], point: 'bio' });
// --- the comets at home ---
trip('beggar', 'mine', 'miner', 3.5, 3, 0.26, { water: 175, carbon: 20, nitrogen: 14 }, ['Mining Craft Operation', 'Survival'], 'Soot and ice, moving fast. Come alongside, take what is offered, and say thank you.');
// The elements, and where they are: see data/veins.js.
for (const [id, l] of Object.entries(MORE)) { const t = S.find((x) => x.id === id); for (const k in l) t.haul[k] = (t.haul[k] || 0) + l[k]; }
for (const [site, kind, out, there, risk, haul, skills, say] of LOOPS) trip(site, kind, 'miner', out, there, risk, haul, skills, say, { loop: true });
export const TRIPS = S;
export const KINDS = { scoop: 'Scoop star fuel', mine: 'Mine', expedition: 'Land a party', rescue: 'Rescue' };

// Something comes up. One in most flights. Each is
//   enc(id, where, title, text, [[choice, skills, base chance, [ok text, effects], [no text, effects]], …])
// where: sites or kinds. Effects: haul {res}, harm n (each person), cond n (the craft),
// late (hours), find, stranded, and anything in sim/scenes.js that acts on people. If nobody
// answers from the ship, whoever is flying decides, according to what they are like: the
// first choice is the careful one, and the last is the reckless one.
const E = [], enc = (id, where, title, text, picks) => E.push({ id, where: where.split(' '), title, text, picks });
enc('flare', 'star', 'The Lantern has cleared its throat', 'A loop of fire is coming up from below, quite slowly, because it is eleven thousand kilometres high. The scoop is half full.', [
  ['Leave with what you have', ['Spacecraft Piloting'], 0.85, ['{a} turned for home with half a tank and all of the wings.', { yield: 0.6 }], ['The edge of it went by. The windows have gone brown, and so has {a}.', { yield: 0.6, harm: 14, cond: -20 }]],
  ['Go under the arch', ['Spacecraft Piloting', 'Acrobatics'], 0.4, ['{a} flew under it. The scoop filled in nine seconds, and nobody on board will ever stop talking about it.', { yield: 1.7, fun: 40, awe: ['astronomical', 25] }], ['It was a narrower arch than it had looked.', { yield: 0.9, harm: 28, cond: -45 }]]]);
enc('choir', 'star scoop', 'Something is singing on the radio', 'It is on every channel. It is in tune, and it is getting closer. The fuel gauge has begun to go up by itself.', [
  ['Turn the radio off', ['Discipline', 'Mental Fortitude'], 0.8, ['{a} turned it off. It went on for a while anyway, from the direction of the sink.', {}], ['{a} turned it off, and then, a bit later, on again.', { late: 2, awe: ['astronomical', 25] }]],
  ['Sing back', ['Performance', 'Linguistics'], 0.42, ['It liked that. It has left something in the tanks.', { yield: 1.5, awe: ['astronomical', 35], fun: 20 }], ['It joined in. {a} no longer knows which of them was {a}.', { stress: 30, awe: ['astronomical', 40] }]]]);
enc('whale', 'auntie quorum bishop harp winter', 'A shape in the clouds', 'There is something down there, about the size of the ship, keeping pace. It rolls over. It has a great many small neat windows, or eyes.', [
  ['Give it room', ['Spacecraft Piloting', 'Reconnaissance'], 0.85, ['It went by underneath, for eleven minutes.', { awe: ['astronomical', 16] }], ['It took the room, and also some of the scoop.', { yield: 0.5, cond: -14 }]],
  ['Follow it down', ['Spacecraft Piloting', 'Animal Handling'], 0.45, ['It led the way to a place where the fuel comes up warm. Then it waited, politely, until they had finished.', { yield: 1.8, fun: 25, awe: ['astronomical', 30] }], ['It went down a good deal further than they could.', { cond: -40, harm: 14, yield: 0.7 }]]]);
enc('vein', 'mine', 'A better rock', 'The next rock along is glittering. It is also spinning, about once every four seconds.', [
  ['Stay with this one', ['Mining Craft Operation'], 0.95, ['This one was perfectly all right.', {}], ['This one ran out, and the other one had gone by then.', { yield: 0.7 }]],
  ['Match the spin and take it', ['Mining Craft Operation', 'Spacecraft Piloting'], 0.45, ['{a} matched it, landed on it, and came home with most of it.', { yield: 1.8, fun: 20 }], ['{a} matched it for nearly the whole of one turn.', { cond: -35, harm: 16, yield: 0.8 }]]]);
enc('door', 'mine clasp crumb candle encore beggar', 'There is a door in it', 'It is an ordinary door, in an asteroid. There is a mat.', [
  ['Leave it alone', ['Discipline'], 0.95, ['{a} left it alone, and mentions it at every meal.', { stress: 4 }], ['{a} left it alone. It has turned up again on the next rock.', { stress: 10 }]],
  ['Drill round it, and bring the door', ['Mining Craft Operation', 'Appraisal'], 0.6, ['It is a good door. It is leaning on the wall of the hangar, and nobody has opened it yet.', { find: 'artifact', haul: { ore: 15 } }], ['It came away. Whatever it had been holding shut came away as well.', { find: 'artifact', wards: -30, cond: -10 }]],
  ['Knock', ['Etiquette', 'Diplomacy', 'Deception'], 0.4, ['Somebody had been in there for some time, and was glad of the company. They would not come out, but they sent a cake.', { haul: { food: 25, parts: 15 }, fun: 25 }], ['It was opened. {a} was looked at. It was closed again.', { stress: 26, awe: ['supernatural', 30] }]]]);
enc('claim', 'mine', 'Somebody has been here already', 'There is a hole, very square, and a line of little flags. They are not our flags. The hole is full of refined metal, stacked by size.', [
  ['Put a flag of our own next to it', ['Diplomacy', 'Etiquette'], 0.85, ['By the time {a} left, somebody had straightened it.', { awe: ['supernatural', 8] }], ['By the time {a} left, it had been taken down, and folded.', { stress: 5 }]],
  ['Leave something in exchange', ['Bartering', 'Trade'], 0.6, ['{a} left a flask, two gloves and a signed photograph. The stack was a good deal lower afterwards, and nobody minded.', { haul: { parts: 35 } }], ['They kept the photograph and gave back the flask.', { fun: 8 }]],
  ['Take it', ['Stealth', 'Scavenging'], 0.5, ['It was all in the hold in ten minutes.', { haul: { parts: 60 }, fun: 10 }], ['It was in the hold for ten minutes. Then it was not, and neither was the drill.', { yield: 0.4, cond: -25, stress: 15 }]]]);
enc('leak', 'mine scoop expedition', 'A small hiss', 'There is a small hiss. It is coming from the inside of the outside.', [
  ['Come straight home', ['Spacecraft Piloting', 'EVA'], 0.9, ['They came home with their fingers over it.', { yield: 0.55, late: -1 }], ['It was a long way to hold a finger still.', { yield: 0.55, harm: 12 }]],
  ['Go outside and patch it', ['EVA', 'Welding', 'Aerospace Engineering'], 0.62, ['{a} patched it with a lunch tin. It is now the strongest part of the hull.', { cond: 4, xp: ['EVA', 200] }], ['{a} patched it, and then had to be patched.', { harm: 22, cond: -15 }]]]);
enc('drift', 'mine expedition scoop', 'The engine has stopped to think', 'All of the lights are on, and none of them mean anything. Something behind the panel is ticking.', [
  ['Read the manual, from page one', ['Aerospace Engineering', 'Concentration'], 0.75, ['It was on page two hundred and six.', { late: 2 }], ['There was no page two hundred and six.', { stranded: true }]],
  ['Hit it', ['Endurance', 'Machine Communion', 'Intuition'], 0.55, ['It started at once, and has been very polite since.', { fun: 10 }], ['It has stopped ticking. That was the clock that kept them alive.', { stranded: true, cond: -15 }]]]);
enc('village', 'marrow', 'Smoke', 'There is a line of smoke behind the next hill. It is straight, which smoke is not, and it stops at the same height each time.', [
  ['Watch from the hill', ['Reconnaissance', 'Stealth', 'Anthropology'], 0.8, ['There were about thirty of them, sitting in a ring, being taught something. They all looked up at once, and waved.', { awe: ['astronomical', 15], point: 'bio' }], ['They were not the only ones watching from that hill.', { stress: 16, harm: 8 }]],
  ['Walk in with a present', ['Diplomacy', 'Linguistics', 'Cultural Diplomacy'], 0.5, ['The present was a spoon. They had been missing one for eleven thousand years. The party came back with more food than they could carry.', { haul: { food: 90, medical: 15 }, fun: 30 }], ['The present was a spoon. It was the wrong end of a spoon.', { harm: 24, stress: 12, yield: 0.5 }]]]);
enc('fruit', 'marrow', 'It smells of home', 'There is an orchard. The rows are not quite straight. The fruit is a different colour on the side that you are not looking at.', [
  ['Take samples, in gloves', ['Botany', 'Microbiology'], 0.85, ['Six samples, six labels, and nobody licked anything.', { point: 'bio', haul: { crops: 20 } }], ['Five samples came back. {a} has a slightly guilty look, and blue teeth.', { sickParty: true }]],
  ['Fill the hold', ['Survival', 'Botany'], 0.55, ['It is delicious. It tastes of something different to each person, and it is always somebody’s kitchen.', { yield: 1.8, find: 'plant' }], ['Half of the hold turned out to be asleep. It has woken up.', { find: 'creature', yield: 0.8, harm: 10 }]]]);
enc('ridges', 'ossuary', 'The ridges', 'They are in rows. They are not salt. Each of them has a small number on it, and there is one that is the right length for {a}.', [
  ['Write down the numbers', ['Cryptography', 'Data Analysis', 'Xenohistory'], 0.75, ['They are dates. Most of them have not happened yet.', { point: 'chem', awe: ['artifact', 22] }], ['They were different on the way back.', { stress: 16, awe: ['artifact', 18] }]],
  ['Dig one up', ['Xenoarchaeology', 'Endurance'], 0.5, ['There was nobody in it. There was a very nice set of tools, laid out in case.', { find: 'artifact', haul: { parts: 30 } }], ['There was somebody in it. They were very decent about it.', { find: 'artifact', stress: 28, wards: -20 }]],
  ['Lie down in it, to see', ['Mental Fortitude', 'Astral Projection'], 0.35, ['It was extremely comfortable. {a} has come back calmer than anybody has a right to be.', { stress: -60, awe: ['supernatural', 35] }], ['It took two hours and a rope to get {a} out, and {a} had to be talked into it.', { stress: 30, late: 2.5, awe: ['supernatural', 40] }]]]);
enc('probe', 'veil', 'The old probe', 'It is standing in the road, still transmitting. It has been repaired, quite recently, by somebody with no thumbs.', [
  ['Copy down the message', ['Sensor Operation', 'Cryptography'], 0.75, ['It is a weather report. It is very accurate, and it is for tomorrow.', { point: 'chem', attn: ['comms', 40] }], ['It is a weather report. It has begun to include the names of the crew.', { stress: 18, awe: ['machine', 20] }]],
  ['Bring it home', ['Endurance', 'Robotics', 'Electronics'], 0.5, ['It weighs as much as a piano. It is in the workshop, and seems pleased.', { find: 'artifact', haul: { parts: 30 } }], ['It did not want to go. It was stronger than it looked, and much hotter.', { harm: 26, cond: -20 }]]]);
enc('ruling', 'magistrate', 'It has asked a question', 'There is a storm on the planet in the shape of a hook. It opened when they came into orbit, and it has not closed. It would seem to be waiting for an answer.', [
  ['Say nothing, and take readings', ['Astronomy', 'Physics'], 0.85, ['It waited an hour, and then closed, in what felt like disappointment.', { point: 'bio' }], ['It took their silence as an answer.', { stress: 14, cond: -18 }]],
  ['Plead guilty', ['Diplomacy', 'Deception', 'Persuasion'], 0.5, ['They were let off with a warning. The warning was very beautiful, and has cured {a}’s knee.', { harm: -40, awe: ['astronomical', 40], stress: -20 }], ['They were given something to think about, and two hours to think about it.', { late: 2, stress: 24, awe: ['astronomical', 40] }]]]);
enc('answer', 'silence', 'Nothing, but closer', 'They have reached it. It is entirely quiet. {a} says that it is the kind of quiet you get when a whole room has just stopped talking about you.', [
  ['Leave a recorder running', ['Sensor Operation', 'Data Analysis'], 0.8, ['There is nothing on it. There are nine hours of nothing, and then somebody says “sorry”.', { awe: ['astronomical', 25], attn: ['comms', 40] }], ['The recorder came back empty. It had not been empty before.', { stress: 10 }]],
  ['Say hello', ['Linguistics', 'Etiquette', 'Divination'], 0.4, ['It said hello.', { awe: ['astronomical', 60], fun: 30, find: 'artifact' }], ['It has gone on saying nothing, but now it is following them home.', { wards: -35, stress: 20, awe: ['supernatural', 35] }]]]);
enc('echo', 'clasp', 'The echo', '{a} shouted “hello” into the ice. The echo came back, and then {a} remembered having shouted.', [
  ['Take the ice, and go', ['Geology', 'Discipline'], 0.9, ['It was good ice. In the hold it can be heard, faintly, saying goodbye.', {}], ['They were thanked for the ice before they had chosen which.', { stress: 10 }]],
  ['Ask it something useful', ['Divination', 'Investigation'], 0.5, ['It answered. {a} has written down the answer, and is waiting for somebody to ask.', { point: 'chem', awe: ['supernatural', 20], fun: 14 }], ['It said “don’t”. It has not said what.', { stress: 20 }]]]);
enc('stowaway', 'expedition rosary', 'One more than there should be', 'The seats are all full. There is also somebody standing. They have a ticket.', [
  ['Check the ticket', ['Investigation', 'Lie Detection'], 0.7, ['It was for a different ship, a long time ago. They were very embarrassed, and got off.', { awe: ['supernatural', 14] }], ['The ticket was in order. It was {a}’s that was not.', { stress: 24, late: 1.5 }]],
  ['Offer them your seat', ['Etiquette', 'Empathy'], 0.6, ['They sat down, sighed, and were gone. The seat is still warm, and the fuel gauge reads full.', { haul: { fuel: 60 }, awe: ['supernatural', 20] }], ['They have taken the seat. They have been in it ever since, and are asking when lunch is.', { harm: 8, stress: 14 }]]]);
export const ENCOUNTERS = E;

// What comes home in the hold, besides the hold.
export const NEW_CREATURES = [
  { name: 'Hopeful', desc: 'a warm grey animal with a hand at each end', temper: 0.3 }, { name: 'The Lodger', desc: 'something flat, that is always under whichever crate you lifted last', temper: 0.5 },
  { name: 'Aunt Pin', desc: 'a hedgehog, broadly, with a voice like a cello', temper: 0.45 }, { name: 'Number Two', desc: 'a glass eel that lives in the air, and is afraid of doors', temper: 0.65 }, { name: 'Tuesday', desc: 'a large soft moth, which brings rain', temper: 0.35 },
];
// Whoever hears a distress signal and goes to look. {who} is what they were in, {c} the craft that was stranded. `fee`: how
// much of the hold they want for it. Most of them want nothing at all.
export const SAMARITANS = [
  { who: 'an old ice hauler', say: 'They had the right belt in a drawer. They always have, and nobody has ever needed it before.' },
  { who: 'a family in a houseboat', say: 'They towed it half of the way, and would not hear of leaving before everybody had eaten.' },
  { who: 'a travelling dentist', say: 'The engine had an abscess. It has been seen to, and is to avoid sugar.' },
  { who: 'two warships on opposite sides', say: 'They stopped fighting for an hour to hold the torch. Then they apologised, and went on.' },
  { who: 'a salvage crew', say: 'They were a little disappointed to find anybody aboard, but they have mended it. They have kept something for their trouble.', fee: 0.4 },
  { who: 'a school trip', say: 'Forty children have now seen the inside of an engine. One of them fixed it.' },
  { who: 'somebody who would not give a name', say: 'They hit it once, in the right place. They would like it known that they were never there.' },
  { who: 'a tax collector', say: 'The engine has been mended, and the hold has been assessed.', fee: 0.3 },
];
export const RETURNS = ['{a} is home, and smells of somewhere else.', '{a} came in too fast, stopped exactly on the line, and has asked whether anybody saw.', 'The bay door let {a} in, thought about it, and closed.', '{a} is back. The craft is ticking, and so, very slightly, is {a}.'];
