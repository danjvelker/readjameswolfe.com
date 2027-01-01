// What the medical bay is for. A person’s ailments are plain objects in `c.ills`; see sim/health.js.
//   kind      injury, illness, or odd (illness of a sort that a doctor has to look up)
//   catching  how easily it passes between people in the same room, 0 to 1
//   up, peak, heal   how much worse it gets in a day, for how many hours, and then how fast it mends
//   ache      health lost in a day when it is at its worst. No ailment kills by itself.
//   skills    who can treat it. weary: stress and tiredness.
const A = (name, kind, catching, up, peak, heal, ache, skills, note, sign, x = {}) => ({ name, kind, catching, up, peak, heal, ache, skills, note, sign, ...x });
export const AILMENTS = {
  burn: A('Burns', 'injury', 0, 0, 0, 14, 14, ['Emergency Medicine', 'Medicine', 'Surgery'], 'From fires, steam, and panels that let go all at once. They need cleaning, dressing and a few days.', 'has been burned'),
  break: A('A broken bone', 'injury', 0, 0, 0, 9, 8, ['Surgery', 'Medicine', 'Anatomy'], 'Set it properly and it mends in days. Leave it and it mends in weeks, at an angle.', 'has broken something'),
  rays: A('Radiation sickness', 'injury', 0, 10, 24, 10, 22, ['Medicine', 'Pharmacology', 'Nuclear Physics'], 'It does nothing for an hour, which is the worst part. Medicine binds most of it.', 'has had too much light of the wrong kind'),
  cough: A('Vent cough', 'illness', 0.7, 26, 36, 22, 9, ['Medicine', 'Microbiology'], 'It lives in dirty ducts and stale air. Clean rooms are the best cure for the next person.', 'has started to cough'),
  marrow: A('Marrow fever', 'illness', 0.9, 34, 44, 18, 18, ['Xenomedicine', 'Medicine', 'Microbiology'], 'From the green planet. A high temperature, vivid dreams, and a strong wish to be planted.', 'has a fever, and earth under the nails', { weary: 0.5 }),
  glass: A('Glass pox', 'illness', 0.55, 20, 60, 14, 12, ['Xenomedicine', 'Medicine', 'Surgery'], 'Small clear spots, which chime. It is painful and rather pretty, and it comes in on other people’s crates.', 'has come out in small clear spots', { weary: 0.3 }),
  gripes: A('The gripes', 'illness', 0.5, 40, 20, 40, 10, ['Medicine', 'Pharmacology'], 'Bad food, or bad hands. Short, sharp, and no respecter of rank.', 'is indisposed'),
  voice: A('Borrowed voice', 'odd', 0.35, 18, 60, 16, 3, ['Linguistics', 'Medicine', 'Countermagic', 'Empathy'], 'The patient speaks perfectly well, in the voice of somebody else aboard. It passes from one to another, and the owner gets it back in the end.', 'is speaking in somebody else’s voice', { weary: 0.8 }),
  drowse: A('Long sleep', 'odd', 0, 16, 72, 20, 5, ['Restoration', 'Medicine', 'Astral Projection'], 'They get up, and work, and answer when spoken to, and are asleep. They describe the dream as being mostly corridors.', 'has not entirely woken up', { weary: 0.2 }),
};
export const ILL_KINDS = { injury: 'Injury', illness: 'Illness', odd: 'Uncommon illness' };
