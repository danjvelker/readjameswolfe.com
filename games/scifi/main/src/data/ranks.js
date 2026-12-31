// How people grow. Everybody has a rarity, which they are born with, and a level, which they earn.
// Skills go from 0 to 20. The page shows them that way too, so a threshold of 4 is a fifth of the way.

// `pace`: how fast skills grow. `slots`: how many callings somebody can really make their own.
export const RARITIES = {
  common: { name: 'Common', color: '#a9a3ae', weight: 44, pace: 1, slots: 1, say: 'Good at one thing, once they have found it.' },
  uncommon: { name: 'Uncommon', color: '#5fc26c', weight: 29, pace: 1.3, slots: 2, say: 'Quicker than most, with room for a second calling.' },
  rare: { name: 'Rare', color: '#5b9cf2', weight: 16, pace: 1.7, slots: 3, say: 'Picks things up at a glance, and keeps them.' },
  epic: { name: 'Epic', color: '#b583f5', weight: 8, pace: 2.2, slots: 4, say: 'There is one of these on most ships. The rest of the ship knows who it is.' },
  legendary: { name: 'Legendary', color: '#f2bd3c', weight: 3, pace: 3, slots: 6, say: 'People will say that they once served with them, whether or not they did.' },
};
export const RARITY_IDS = Object.keys(RARITIES);

// Experience needed for the next level grows by the same step each time.
export const STEP = 450, TOP = 20;
// A calling: what somebody has to know before they can be called anything, and how seasoned they have
// to be. Exceptional people get there sooner.
export const ROLE = { skill: 4, level: 5, early: 3, own: 9 }; // `own`: past this, a calling takes up one of their places

// The young. They learn at `pace` until they are `until`, and after that like anybody else of their rarity.
// `ages` are their own people's years. `gifts` come faster still.
const l = (s) => s.split(', ');
export const YOUNG = { pace: 4, xp: 2.4, until: 5 };
export const TEENS = {
  human: { ages: [14, 17], all: 1.15, gifts: l('Spacecraft Piloting, Navigation, Reconnaissance, Mining Craft Operation'), boost: 1.4, bents: ['pilot', 'engineer', 'botanist', 'cook', 'lifetech', 'commsofficer'], say: 'Turns a hand to anything, and is happiest near a window.' },
  elf: { ages: [58, 84], all: 1.35, gifts: l('Botany, Biomancy, Warding, Ritualism, Restoration, Spellcraft, Ship Attunement'), boost: 1.6, bents: ['botanist', 'botanist', 'wardweaver', 'pharmacist', 'technomancer'], say: 'Quick at nearly everything. Plants lean towards them.' },
  orc: { ages: [12, 15], all: 1, gifts: l('Mechanical Engineering, Welding, Fabrication, Machining, Metallurgy, Electrical Engineering, Nuclear Engineering, Thermodynamics'), boost: 1.8, bents: ['engineer', 'hullmech', 'reactortech', 'machinist'], say: 'Took the lock off the door they came in by, and has mended it.' },
  mycelian: { ages: [16, 23], all: 1.05, gifts: l('Chemistry, Microbiology, Pharmacology, Organic Chemistry, Chemical Engineering, Medicine'), boost: 1.6, bents: ['pharmacist', 'reclaimer', 'lifetech', 'xenochemist'], say: 'Smells of rain. Knows what is in every bottle aboard.' },
  savrin: { ages: [12, 15], all: 1, gifts: l('Security, Observation, Animal Handling, Tracking, Cooking, Teaching, Zoology'), boost: 1.6, bents: ['cook', 'securityofficer', 'xenobiologist', 'dockhand'], say: 'Has never been alone in a room on purpose.' },
  ooloth: { ages: [7, 10], all: 1.1, gifts: l('Electronics, Life Support Engineering, Gaseous Chemistry, EVA, Sensor Operation, Surgery'), boost: 1.6, bents: ['lifetech', 'commsofficer', 'engineer', 'physician'], say: 'Came in through the pipes. Was very polite about it.' },
  ilyssan: { ages: [80, 112], all: 1.1, gifts: l('Diplomacy, Empathy, Medicine, Linguistics, Performance, Negotiation, Emergency Medicine'), boost: 1.6, bents: ['medic', 'commsofficer', 'quartermaster', 'archivist'], say: 'Already knows everybody’s name, and their mother’s.' },
};
// What a pair of young hands is worth to whoever is being followed about.
export const HELP = { speed: 1.5, waste: 0.65 };
