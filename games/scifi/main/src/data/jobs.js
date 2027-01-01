export const DEPARTMENTS = {
  command: { name: 'Command', color: '#e0c35a' },
  engineering: { name: 'Engineering', color: '#e07b3c' },
  lifesupport: { name: 'Life Support', color: '#5bb0c9' },
  provisions: { name: 'Provisions', color: '#7fb356' },
  medical: { name: 'Medical', color: '#e9e4dc' },
  science: { name: 'Science', color: '#9a7bd0' },
  security: { name: 'Security', color: '#c8434b' },
  logistics: { name: 'Logistics', color: '#a98a68' },
  arcana: { name: 'Arcana', color: '#d078b4' },
  flight: { name: 'Flight Deck', color: '#8cc8e6' },
};

// `n` = how many in the starting roster; `lean` = interests this work tends to attract;
// `temper`: what the work does to people, or the people it attracts. Added to their drives.
// Jobs with n: 0 are not handed out at the start, but people can end up in them.
// `chore` completes “bored of …”; `menial` jobs leave ambitious people dreaming of better ones.
// `also`: where somebody with the job goes on a ship that has no such room.
export const OCCUPATIONS = {
  firstofficer: { name: 'First Officer', dept: 'command', n: 1, room: 'bridge', skills: ['Leadership', 'Command', 'Starship Command', 'Strategy'], chore: 'being in charge', lean: ['history', 'duelling'] },
  astrogator: { name: 'Astrogator', dept: 'command', n: 1, room: 'bridge', skills: ['Astrogation', 'Navigation', 'FTL Navigation', 'Sensor Operation'], chore: 'empty charts', lean: ['stars'] },
  commsofficer: { name: 'Comms Officer', dept: 'command', n: 1, room: 'comms', skills: ['Sensor Operation', 'Linguistics', 'Cryptography'], chore: 'listening to static', lean: ['conspiracy', 'music'] },
  administrator: { name: 'Administrator', dept: 'command', n: 0, room: 'ops', skills: ['Management', 'Data Analysis', 'Logistics', 'Etiquette'], chore: 'paperwork', lean: ['tidiness', 'trade'] },
  reactortech: { name: 'Reactor Mechanic', dept: 'engineering', n: 2, room: 'reactor', skills: ['Nuclear Engineering', 'Thermodynamics', 'Nuclear Physics', 'Mechanical Engineering'], chore: 'watching dials', lean: ['shipvoice', 'theology'], temper: { stoicism: 0.28, impulse: -0.2, credulity: 0.34, obsession: 0.12, suspicion: -0.1 } },
  hullmech: { name: 'Hull Mechanic', dept: 'engineering', n: 2, room: 'storage', skills: ['Welding', 'EVA', 'Metallurgy', 'Aerospace Engineering'], chore: 'tapping bulkheads', lean: ['stars', 'fitness', 'gambling'] },
  engineer: { name: 'Engineer', dept: 'engineering', n: 2, room: 'workshop', skills: ['Mechanical Engineering', 'Electrical Engineering', 'Welding', 'Electronics'], chore: 'fixing the same things', lean: ['machines', 'stars'] },
  machinist: { name: 'Machinist', dept: 'engineering', n: 0, room: 'workshop', skills: ['Machining', 'Fabrication', 'Metallurgy'], chore: 'making the same part', menial: true, lean: ['machines', 'brewing'] },
  roboticist: { name: 'Roboticist', dept: 'engineering', n: 0, room: 'robotics', also: 'androids', skills: ['Robotics', 'Mechanical Engineering', 'Electronics', 'Machine Communion'], chore: 'oiling knees', lean: ['machines', 'artifacts'], temper: { sociability: -0.1, curiosity: 0.12 } },
  androidtutor: { name: 'Android Tutor', dept: 'engineering', n: 0, room: 'androids', also: 'androids', skills: ['Android Psychology', 'Robotics', 'Teaching', 'Empathy'], chore: 'explaining spoons', lean: ['machines', 'poetry'], temper: { kindness: 0.16, stoicism: 0.1 } },
  nanotech: { name: 'Nanofabricator', dept: 'engineering', n: 0, room: 'nanofab', also: 'workshop', skills: ['Nanofabrication', 'Fabrication', 'Electronics'], chore: 'losing very small tools', lean: ['machines', 'tidiness'], temper: { obsession: 0.12 } },
  physicist: { name: 'Stellar Physicist', dept: 'science', n: 0, room: 'physics', also: 'genlab', skills: ['Astrophysics', 'Nuclear Physics', 'Physics', 'Data Analysis'], chore: 'feeding a very small star', lean: ['stars', 'machines'], temper: { ambition: 0.3, curiosity: 0.12, kindness: -0.08 } },
  lifetech: { name: 'Life Support Mechanic', dept: 'lifesupport', n: 2, room: 'water', skills: ['Life Support Engineering', 'Gaseous Chemistry', 'Mechanical Engineering', 'Chemical Engineering'], chore: 'testing water', lean: ['brewing', 'tidiness'] },
  reclaimer: { name: 'Waste Reclaimer', dept: 'lifesupport', n: 1, room: 'waste', skills: ['Chemical Engineering', 'Scavenging', 'Life Support Engineering'], chore: 'sorting waste', menial: true, lean: ['artifacts', 'theology'] },
  botanist: { name: 'Botanist', dept: 'provisions', n: 2, room: 'hydroponics', skills: ['Botany', 'Organic Chemistry', 'Microbiology'], chore: 'watching lettuce', lean: ['exoplants'] },
  foodmech: { name: 'Food Systems Mechanic', dept: 'provisions', n: 2, room: 'foodproc', skills: ['Mechanical Engineering', 'Organic Chemistry', 'Electronics', 'Botany'], chore: 'unblocking the press', lean: ['brewing', 'machines', 'exoplants'] },
  processor: { name: 'Food Processor', dept: 'provisions', n: 0, room: 'foodproc', skills: ['Organic Chemistry', 'Cooking'], chore: 'pressing protein', menial: true, lean: ['brewing', 'gambling'] },
  cook: { name: 'Cook', dept: 'provisions', n: 2, room: 'kitchen', skills: ['Cooking', 'Management'], chore: 'cooking for the whole ship', lean: ['cooking', 'theology'], temper: { stoicism: -0.26, impulse: 0.24, obsession: 0.18, caution: -0.1 } },
  physician: { name: 'Physician', dept: 'medical', n: 1, room: 'medbay', skills: ['Medicine', 'Surgery', 'Anatomy', 'Xenomedicine'], chore: 'an empty ward', lean: ['poetry', 'healing'], temper: { ambition: 0.22, kindness: -0.08 } },
  medic: { name: 'Medic', dept: 'medical', n: 1, room: 'medbay', skills: ['Emergency Medicine', 'Medicine', 'Empathy'], chore: 'an empty ward', lean: ['healing', 'fitness'], temper: { ambition: 0.12 } },
  pharmacist: { name: 'Pharmacologist', dept: 'medical', n: 1, room: 'medlab', skills: ['Pharmacology', 'Chemistry', 'Xenoalchemiosis'], chore: 'counting pills', lean: ['exoplants', 'healing'], temper: { ambition: 0.18, kindness: -0.06 } },
  xenobiologist: { name: 'Xenobiologist', dept: 'science', n: 2, room: 'xenolab', skills: ['Zoology', 'Xenomedicine', 'Microbiology'], chore: 'writing up specimens', lean: ['xenobiology'], temper: { ambition: 0.2, curiosity: 0.12, kindness: -0.08 } },
  xenochemist: { name: 'Xenochemist', dept: 'science', n: 1, room: 'genlab', skills: ['Inorganic Chemistry', 'Anomaly Analysis', 'Physics', 'Xenoalchemiosis'], chore: 'inconclusive results', lean: ['magic', 'brewing', 'stars'], temper: { ambition: 0.22, curiosity: 0.12, kindness: -0.08 } },
  researcher: { name: 'Astrophysicist', dept: 'science', n: 1, room: 'genlab', skills: ['Astrophysics', 'Physics', 'Astronomy', 'Anomaly Analysis', 'Data Analysis'], chore: 'waiting for stars', lean: ['stars', 'magic'], temper: { ambition: 0.34, caution: -0.1, kindness: -0.1 } },
  archivist: { name: 'Archivist', dept: 'science', n: 1, room: 'archive', skills: ['Xenohistory', 'Xenoarchaeology', 'Linguistics', 'Memory'], chore: 'dusty shelves', lean: ['history', 'artifacts'], temper: { ambition: 0.14, sociability: -0.08 } },
  xenoarchaeologist: { name: 'Xenoarchaeologist', dept: 'science', n: 0, room: 'xenoarch', also: 'archive', skills: ['Xenoarchaeology', 'Xenohistory', 'Linguistics', 'Observation'], chore: 'very small brushes', lean: ['history', 'artifacts'], temper: { curiosity: 0.16, obsession: 0.1, sociability: -0.06 } },
  securitychief: { name: 'Security Chief', dept: 'security', n: 1, room: 'security', skills: ['Security', 'Investigation', 'Command', 'De-escalation'], chore: 'quiet monitors', lean: ['conspiracy', 'duelling'] },
  securityofficer: { name: 'Security Officer', dept: 'security', n: 1, room: 'security', skills: ['Security', 'Observation', 'Intimidation', 'Pistols'], chore: 'walking in circles', lean: ['fitness', 'duelling', 'gambling'] },
  quartermaster: { name: 'Quartermaster', dept: 'logistics', n: 1, room: 'cargo', skills: ['Logistics', 'Appraisal', 'Trade'], chore: 'counting crates', lean: ['trade'], temper: { ambition: 0.14, suspicion: 0.12 } },
  dockhand: { name: 'Dockhand', dept: 'logistics', n: 2, room: 'loading', skills: ['Endurance', 'Logistics', 'EVA'], chore: 'lifting crates', menial: true, lean: ['fitness', 'gambling'], temper: { obedience: -0.18, kindness: -0.08, caution: -0.08 } },
  pilot: { name: 'Shuttle Pilot', dept: 'flight', n: 3, room: 'hangar', skills: ['Spacecraft Piloting', 'Navigation', 'Reconnaissance', 'Aerospace Engineering'], chore: 'polishing a windscreen', lean: ['stars', 'gambling'], temper: { impulse: 0.1, stoicism: 0.12, ambition: 0.08 } },
  prospector: { name: 'Prospector', dept: 'flight', n: 2, room: 'hangar', skills: ['Mining Craft Operation', 'Exogeology', 'Spacecraft Piloting', 'EVA'], chore: 'waiting for a rock', lean: ['stars', 'machines', 'fitness'], temper: { sociability: -0.12, stoicism: 0.12, greed: 0.12 } },
  custodian: { name: 'Janitor', dept: 'logistics', n: 2, room: 'sanitation', skills: ['Performance', 'Acrobatics', 'Concentration', 'Observation'], chore: 'being laughed at', lean: ['music', 'tidiness', 'cooking'], temper: { sociability: 0.3, kindness: 0.14, impulse: 0.24, caution: -0.16, stoicism: 0.08 } },
  // Not callings. An apprentice is young, and follows people about. A hand is anybody else who has not found their work yet.
  apprentice: { name: 'Apprentice', dept: 'logistics', n: 0, room: 'common', skills: ['Observation', 'Memory'], chore: 'holding the torch', lean: ['machines', 'stars', 'exoplants', 'music'], temper: { curiosity: 0.2, impulse: 0.1 } },
  hand: { name: 'General Hand', dept: 'logistics', n: 0, room: 'common', skills: ['Endurance', 'Observation'], chore: 'being sent for things', lean: ['gambling', 'fitness', 'machines'] },
  wardweaver: { name: 'Ward-Weaver', dept: 'arcana', n: 1, room: 'thaumic', skills: ['Warding', 'Barrier Weaving', 'Thaumic Detection', 'Ritualism'], chore: 'redrawing the same wards', lean: ['magic', 'theology'] },
  technomancer: { name: 'Technomancer', dept: 'arcana', n: 1, room: 'thaumic', skills: ['Technomancy', 'Machine Communion', 'Ship Attunement', 'Arcanotechnology'], chore: 'talking to pipes', lean: ['shipvoice'] },
};
