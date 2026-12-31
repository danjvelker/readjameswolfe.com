// The complete skill catalogue. Skills are identified by their display name.
const list = (s) => s.split(',').map((x) => x.trim());

export const ATTRIBUTES = ['Intelligence', 'Knowledge', 'Physical', 'Mind', 'Charisma', 'Magic'];

export const SKILL_CATALOGUE = {
  Intelligence: list('Astrophysics, Nuclear Physics, Thermodynamics, Mechanical Engineering, Electrical Engineering, Robotics, Chemical Engineering, Nuclear Engineering, Aerospace Engineering, Life Support Engineering, Tactics, Strategy, Counterintelligence, Logistics, Navigation, Astrogation, FTL Navigation, Data Analysis, Cryptography, Anomaly Analysis'),
  Knowledge: list('Physics, Chemistry, Organic Chemistry, Inorganic Chemistry, Gaseous Chemistry, Pharmacology, Microbiology, Botany, Zoology, Anatomy, Geology, Exogeology, Metallurgy, Medicine, Surgery, Xenomedicine, Xenohistory, Anthropology, Xenoarchaeology, Linguistics'),
  Physical: list('Fabrication, Welding, Machining, Electronics, Pistols, Rifles, Heavy Weapons, Marksmanship, Blades, Infiltration, Sleight of Hand, Acrobatics, Stealth, Spacecraft Piloting, Mining Craft Operation, EVA, Endurance, Running, Swimming, Survival'),
  Mind: list('Astronomy, Emergency Medicine, Reconnaissance, Security, Scavenging, Tracking, Hunting, Sensor Operation, Appraisal, Forensics, Investigation, Observation, Concentration, Discipline, Mental Fortitude, Pain Tolerance, Meditation, Intuition, Memory, Lie Detection'),
  Charisma: list('Leadership, Persuasion, Deception, Intimidation, Diplomacy, Performance, Teaching, De-escalation, Animal Handling, Interrogation, Trade, Entrepreneurship, Management, Negotiation, Etiquette, Cultural Diplomacy, Command, Starship Command, Bartering, Empathy'),
  Magic: list('Spellcraft, Ritualism, Warding, Barrier Weaving, Enchantment, Divination, Thaumic Detection, Countermagic, Restoration, Biomancy, Xenoalchemiosis, Astral Projection, Astral Combat, Magical Concealment, Summoning, Technomancy, Arcanotechnology, Etheric Chemistry, Machine Communion, Ship Attunement'),
};

// Skills the design refers to that are not in the 120-skill catalogue.
// Kept separate so the catalogue above stays exactly as specified.
export const SUPPLEMENTARY_SKILLS = { Knowledge: ['Cooking'], Intelligence: ['Nanofabrication'], Mind: ['Android Psychology'], Magic: ['Crystal Tending'] };

export const SKILL_ATTRIBUTE = {};
for (const src of [SKILL_CATALOGUE, SUPPLEMENTARY_SKILLS]) {
  for (const [attr, names] of Object.entries(src)) for (const n of names) SKILL_ATTRIBUTE[n] = attr;
}
export const ALL_SKILLS = Object.keys(SKILL_ATTRIBUTE);
export const MAX_SKILL = 20;
