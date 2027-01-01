// Equipment that people take with them when they leave the ship. Some came aboard with the crew.
// The rest has to be made in the workshop, bought, found, or given.
//   load    how much room it takes in a craft. A person takes 2 (see PERSON), and MODELS says how much there is.
//   skills  what it helps with, and what somebody has to know to use it properly
//   guard   how much of any harm it keeps off its wearer. Suits are worn; one each.
//   haul    how much more comes home
//   make    what it takes in the workshop, and `work` how long. value: what a trader thinks of it.
const G = (name, kind, load, skills, value, make, work, note, x = {}) => ({ name, kind, load, skills, value, make, work, note, ...x });
export const PERSON = 2;
export const TRAINED = 6; // enough of a skill to be called trained in it
export const GEAR_KINDS = { suit: 'Suits', tool: 'Tools', instrument: 'Instruments', weapon: 'Weapons', aid: 'Supplies' };
export const GEAR = {
  fieldsuit: G('Field suit', 'suit', 0.5, ['Survival', 'Endurance'], 40, { seal: 4, wire: 2, parts: 8 }, 4, 'Warm, tough and full of pockets. Keeps out weather, most dust and some teeth.', { guard: 0.3 }),
  hardsuit: G('Pressure suit', 'suit', 1, ['EVA'], 95, { seal: 6, plate: 4, motor: 2, circuit: 2, titanium: 4 }, 8, 'Built for places that would like to crush you. Heavy, slow, and worth it.', { guard: 0.55 }),
  torch: G('Cutting torch', 'tool', 1, ['Welding', 'Mechanical Engineering'], 45, { seal: 2, bearing: 2, titanium: 2, parts: 6 }, 4, 'Opens doors that nobody has a key to, and shuts the ones that should be.'),
  digkit: G('Dig kit', 'tool', 1, ['Xenoarchaeology', 'Geology', 'Exogeology'], 40, { plate: 2, parts: 10 }, 3, 'Trowels, brushes, string and small flags. Everything needed to be careful with.'),
  ropes: G('Climbing gear', 'tool', 1, ['Acrobatics', 'Endurance'], 30, { bearing: 3, parts: 8 }, 3, 'Two hundred metres of rope, and things that hold on to rock by themselves.'),
  sledge: G('Powered sledge', 'tool', 2, ['Logistics', 'Endurance'], 70, { motor: 3, bearing: 4, plate: 2, wire: 2 }, 6, 'Carries what people cannot. It has to be told when to stop.', { haul: 0.35 }),
  drone: G('Survey drone', 'instrument', 1, ['Reconnaissance', 'Robotics', 'Observation'], 85, { motor: 3, circuit: 4, wire: 2 }, 6, 'Goes and looks first. It is braver than anybody, having no idea.'),
  scanner: G('Deep scanner', 'instrument', 1, ['Sensor Operation', 'Anomaly Analysis', 'Physics'], 80, { circuit: 5, wire: 3, rare: 1 }, 6, 'Sees through rock, metal, and to some extent excuses.'),
  samples: G('Sample case', 'instrument', 0.5, ['Botany', 'Zoology', 'Microbiology', 'Inorganic Chemistry'], 35, { seal: 4, parts: 4 }, 3, 'Forty jars with good lids. What is in the jars stays in the jars, and nobody comes home with a cough.', { clean: true }),
  translator: G('Translator', 'instrument', 0.5, ['Linguistics', 'Diplomacy', 'Etiquette', 'Cryptography'], 90, { circuit: 6, wire: 2, rare: 1 }, 7, 'Knows four hundred languages, and guesses the rest from tone of voice.'),
  lantern: G('Ward lantern', 'instrument', 0.5, ['Warding', 'Thaumic Detection', 'Divination', 'Mental Fortitude'], 65, { copper: 4, wire: 2, silicon: 4 }, 5, 'A small flame that things without names prefer not to stand near.'),
  stunner: G('Stun pistol', 'weapon', 0.5, ['Pistols', 'Security'], 35, { circuit: 2, wire: 2, parts: 4 }, 3, 'For arguments with animals, and for ending other kinds early.'),
  rifle: G('Long rifle', 'weapon', 1, ['Rifles', 'Marksmanship', 'Hunting'], 60, { plate: 2, bearing: 3, titanium: 1 }, 5, 'Accurate over a great distance, which is the best place to be when it is needed.'),
  nets: G('Nets and darts', 'weapon', 1, ['Animal Handling', 'Hunting', 'Zoology'], 35, { wire: 2, parts: 8 }, 3, 'For anything that ought to be brought home alive and is not of the same opinion.'),
  aidkit: G('Field hospital', 'aid', 1, ['Emergency Medicine', 'Medicine', 'Surgery'], 60, { circuit: 1, seal: 2, medical: 12 }, 3, 'A table, a lamp, and a person with steady hands, if you remember to bring one.', { mends: true }),
  camp: G('Camp and stores', 'aid', 1, ['Survival', 'Scavenging', 'Cooking'], 30, { seal: 2, food: 20, parts: 4 }, 2, 'A tent, a stove, and food for a day longer than anybody means to stay.'),
};
// What was already aboard, in lockers.
export const ISSUED = { fieldsuit: 2, torch: 1, samples: 1, stunner: 1, camp: 1 };
