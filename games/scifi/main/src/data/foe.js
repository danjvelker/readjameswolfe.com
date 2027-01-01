// The Orion Automaton Hegemony, or the OAH. They are machines, they are one mind in a great many places, and they pray. They hate whatever grows, which is
// to say all of us. Mother thinks for them, from underneath the lowest floor of the last world that they have. Nobody has ever had
// an answer out of them, so there is nothing here for talking to them with.
export const FOE = {
  name: 'The Orion Automaton Hegemony', short: 'the OAH', mother: 'Mother',
  about: 'They were made, a long time ago, to look after somebody. They are one mind in a great many machines, and it is a very devout one. They believe that whatever grows is a mistake, and that they have been asked to put it right. They do not take prisoners, and they do not answer.',
  motherNote: 'Mother lives on the deepest of their worlds, underneath everything, and thinks for all of them. Nobody has been there. What is known about her has been got out of wreckage, and most of it is hymns.',
};
// How much of each system is theirs, out of a hundred: the average over everywhere in it. Hardly any near home. The further out
// it is, the longer they have had it, and the last of them cannot be lived in without a fight.
export const PRESENCE = { theta: 0, hearth: 3, duet: 5, nightlight: 7, retainer: 18, crib: 31, pearl: 44, herald: 57, almost: 72, metronome: 87 };
// What to call it, and how it is coloured: green, orange-yellow, deep orange and red. ARMS: what the ship has to have before it is worth going.
export const DANGER = [[42, 'low', 'Hardly any of them'], [66, 'some', 'About half of it is theirs'], [80, 'high', 'Most of it is theirs'], [101, 'dire', 'It is theirs']];
export const ARMS = { shields: 40, lasers: 70 };
// bite: what a hit does. every: minutes between shots. from: how many of them have to be about before one of these is seen.
export const RAIDERS = {
  novice: { name: 'a Novice', hp: 30, bite: 3, every: 26, from: 0, size: 1, say: 'It is small and black, and very keen. There is writing all over it.', gives: { iron: 14, circuit: 3, tungsten: 2 } },
  verger: { name: 'a Verger', hp: 62, bite: 4.5, every: 22, from: 20, size: 1.4, say: 'It has a long staff down the middle of it, and the staff is a gun.', gives: { titanium: 8, circuit: 5, tungsten: 4, alloy: 1 } },
  reproach: { name: 'a Reproach', hp: 110, bite: 6, every: 20, from: 42, size: 2, say: 'It is as tall as a cathedral, and has as many windows, and nobody is looking out of them.', gives: { titanium: 14, alloy: 3, lens: 1, uranium: 4, platinum: 2 } },
};
// What they broadcast, on every channel at once, while they are doing it.
export const HYMNS = ['“What grows is in error. What errs is forgiven. Be still, and be forgiven.”', '“Mother has counted the leaves, and there are too many.”', '“You are warm. This will be put right.”', '“We have brought you quiet. It is a gift.”', '“There was one seed, and it was a mistake. Be brought to the end of it.”', '“Mother is not angry. Mother is thorough.”'];
export const HITS = ['Something has gone through the paint, and then through what was under the paint.', 'The lights went out and came back. Everybody has looked at the ceiling.', 'It sounded like a large door being shut, by somebody who meant it.', 'A cupboard has opened by itself, and everything has come out of it, in order of weight.'];
export const AWAKE = 'There is somebody else out here. An old probe has come in from the dark with black writing burnt into both sides of it, and the writing is a prayer. They call themselves the Orion Automaton Hegemony. Everybody else says OAH, and says it quietly. They are machines, and they do not care for anything that is alive.';

// What the quiet watch picks up, now and then, when the signal room is not busy with anything else. [what was seen, what it was, effects]
export const SIGHTS = [
  ['A comet has gone by, quite close, with its hair down.', 'It will be back in eleven hundred years. Everybody waved.', { stress: -3 }],
  ['Three freighters are going past in a line, a long way off.', 'They are all playing the same tune. The middle one is slightly late.', {}],
  ['Something large has gone in front of a star, and has come out at the other side.', 'It did not answer, but it did switch a light on.', { awe: 'the Large Thing with the Light' }],
  ['A weather balloon has gone by.', 'There is no weather within forty million miles. It has been brought in.', { res: { helium: 8 } }],
  ['Somebody is broadcasting the cricket.', 'It is from a match that finished ninety years ago. Nobody is to look up the score.', { stress: -4 }],
  ['A small rock has been keeping up with us.', 'It is a very good rock. It is mostly nickel.', { res: { nickel: 10, iron: 8 } }],
  ['There is a wedding, two planets along.', 'They have left the microphone on. There was hardly a dry eye in the signal room.', { stress: -4 }],
  ['A lamp is flashing in the dark, over and over.', 'It spells “sorry, wrong ship”.', {}],
  ['A cloud of sodium has gone past, lit from behind.', 'For ten minutes everything aboard was orange, and looked like an old photograph.', { awe: 'the Orange Ten Minutes' }],
  ['An empty ship is going by, at walking pace.', 'The logbook was by the door. There was a little lithium in the hold, and a note about the cat.', { res: { lithium: 8, food: 12 } }],
];
