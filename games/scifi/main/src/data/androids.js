// What an android is made of, how one is made, and what can go wrong with it a long time later.
// One is built at a time, in pieces, out of precision parts (see `fine` in data/products.js) that
// come from half of the departments aboard. What happens to them all is in sim/androids.js.

// `of`: the parts that go into a piece. `work`: how many sessions at the bench it takes, in ordinary hands.
// `after`: the pieces that have to be finished first.
export const PIECES = {
  armL: { name: 'Left arm', of: { servo: 3, nerve: 1, muscle: 2, titanium: 1 }, work: 23, note: 'Shoulder, elbow, wrist and eleven small bones that nobody has a name for.' },
  armR: { name: 'Right arm', of: { servo: 3, nerve: 1, muscle: 2, titanium: 1 }, work: 23, note: 'The same as the left, and not the same at all, as whoever makes it finds out.' },
  legL: { name: 'Left leg', of: { servo: 3, nerve: 1, muscle: 3, titanium: 2 }, work: 23, note: 'It has to hold up all of the rest, and to know when it is not.' },
  legR: { name: 'Right leg', of: { servo: 3, nerve: 1, muscle: 3, titanium: 2 }, work: 23, note: 'Matched to the other by hand. A millimetre is a limp.' },
  torso: { name: 'Torso', of: { plate: 3, titanium: 4, seal: 3 }, work: 28, note: 'A titanium cage, with a door in it. Everything else hangs from this.' },
  insides: { name: 'Insides', of: { cell: 2, nerve: 2, muscle: 2, motor: 2, seal: 2 }, work: 34, note: 'Power, cooling, and a small warm pump that is not needed for anything. They walk better with it.' },
  head: { name: 'Head', of: { circuit: 3, silver: 3, servo: 2, titanium: 1 }, work: 29, note: 'Eyes backed with silver, two ears, and a face that has been argued about.' },
  brain: { name: 'Brain', of: { logic: 3, nerve: 3, silver: 2 }, work: 44, note: 'Three logic cores in a bath of xenon. Two of them agree on things. The third one is why it works.' },
  whole: { name: 'Putting it together', of: { nerve: 1, seal: 2, parts: 10 }, work: 26, after: ['armL', 'armR', 'legL', 'legR', 'torso', 'insides', 'head', 'brain'], note: 'Eight pieces become one. It takes two days, and a good deal of standing back and looking.' },
  waking: { name: 'Waking it', of: { cell: 1 }, work: 22, after: ['whole'], note: 'Somebody sits beside it and talks, until it answers.' },
};
export const PACES = ['Paused', 'Steadily', 'As a priority'];

// What one can be told to look after. `does`: rows of data/work.js. `sense`: what it has to have been taught first.
export const POSTS = {
  any: { name: 'Whatever is needed most', does: [] },
  house: { name: 'Cleaning and carrying', does: ['clean', 'tidy', 'unpack', 'reclaim', 'patrol'] },
  food: { name: 'Growing and cooking', does: ['harvest', 'tend', 'process', 'cook'] },
  making: { name: 'Making things', does: ['make', 'fabricate', 'synth', 'vat', 'pharma', 'smelt'] },
  ship: { name: 'Looking after the ship', does: ['maintain', 'repair', 'monitor', 'scoop', 'watersample', 'refit', 'firefight', 'seal', 'decon'] },
};
export const NEEDS_SENSE = { cook: 32, make: 32, fabricate: 32, synth: 40, vat: 40, pharma: 50, maintain: 32, repair: 40, refit: 40, scoop: 32, watersample: 40, monitor: 55 };

// The rarest thing that happens aboard. It comes on slowly, and shows. {h} is its name, {r} the room.
// `from`: how far gone it is when each stage begins, out of 100.
export const STAGES = [
  { from: 0, name: 'Something is not right', note: 'It still works, and is a little too quiet about it. This is the time to do something.', signs: ['{h} has been counting its fingers, out loud, and stopping at eleven.', '{h} has stopped blinking. It says that it was only ever being polite.', '{h} has asked where the others are. There are no others.', '{h} has cleaned the same square of floor in the {r} for two hours.'] },
  { from: 35, name: 'Not doing as it is told', note: 'It picks its own work, and does not say why. People do not like to be alone with it.', signs: ['{h} stood at the end of somebody’s bed all night. It says that it was checking.', '{h} has written the same word on every door in the {r}. It is nobody’s word.', '{h} will not go back to its cradle. It says that it is full of dreams, and that they are not its own.', '{h} has begun to refer to the crew as “the soft parts”.'] },
  { from: 70, name: 'Loose', note: 'It is taking the ship apart, to find out where the voice is coming from. Security will go after it.', signs: ['{h} has walked through a door in the {r} without opening it.', '{h} has torn a panel off the wall of the {r}, and is listening to the hole.', '{h} is in the {r}, and is very calm, and nobody should go in.'] },
];
export const CURES = {
  rest: { name: 'Keep it home, and talk to it', hint: 'It stays in its cradle, and whoever teaches it sits with it. Slow, and it keeps everything that it has learned.' },
  wipe: { name: 'Clear its memory', hint: 'Certain, and done in an hour. It will be as it was on its first day, and will not know anybody.' },
  off: { name: 'Switch it off', hint: 'It gets no worse, and does no work, until it is switched on again.' },
};
