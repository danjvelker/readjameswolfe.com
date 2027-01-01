// What a probe finds, and what turns up on the star map for one to go and look at. See sim/probes.js.
// S(id, where, title, seen from the ship, what the probe finds, what comes of it)
// where: any, or a kind of place (rocky, giant, belt, comet, star). Effects: res {k: n}, crates, point (a laboratory),
// awe (a curiosity to talk about), stress, rich (another deposit), wards.
const S = (id, where, title, text, found, gain) => ({ id, where: where.split(' '), title, text, found, gain });
export const SIGNALS = [
  S('box', 'any', 'Something square', 'There is something square out there. Very few things are.', 'It is a crate, with a label. The label says “Yes, this one”. It has been towed in.', { crates: 9 }),
  S('beep', 'any', 'A beep', 'It beeps every eleven seconds. It has been answered, and now it beeps every ten.', 'A lifeboat, empty, with the kettle still warm. There was a good deal in the lockers.', { res: { medical: 14, food: 30, lox: 8 } }),
  S('glint', 'rocky belt', 'A glint', 'One of the dark parts is winking.', 'A seam of clean metal, lying open to the sky, as though somebody had unwrapped it.', { rich: true }),
  S('plume', 'rocky comet giant', 'A plume', 'Something is venting, a very long way up.', 'A fresh vent, and all of what comes out of it is worth having.', { rich: true }),
  S('lamps', 'rocky giant', 'Lamps', 'There are lights on the night side, in rows. They are not there on the photographs.', 'They went out as it came over. It has excellent pictures of the dark, and of one small sign, saying “Back soon”.', { awe: 'the Lamps on the Night Side', point: 'chem' }),
  S('knock', 'belt rocky', 'A knock', 'Something is tapping on a rock, from the inside.', 'It was a rig, left running by miners who went home eighty years ago. It has been very busy.', { res: { iron: 34, copper: 16, titanium: 6 } }),
  S('flock', 'giant belt comet', 'A flock', 'About four hundred small lights, moving together. They turn all at once, like starlings.', 'They let it fly with them for an hour. The film has been shown three times, by request.', { awe: 'the Flock', stress: -5 }),
  S('sail', 'any', 'A sail', 'It is as wide as a city and thinner than breath, and there is nobody holding the other end.', 'It is silver, in places, and it folds up very small.', { res: { silver: 12, wire: 8 } }),
  S('voice', 'giant star', 'A voice', 'It is reading out names, slowly, in alphabetical order. It has got to K.', 'A buoy, placed by a census. Everybody aboard is on the list. So is one more.', { awe: 'the Voice That Reads the List', point: 'bio' }),
  S('bottle', 'comet belt', 'A cold spot', 'There is a place in there that is colder than anything has a right to be.', 'A pocket of xenon, frozen as clear as glass. It has been brought home in a flask.', { res: { xenon: 6, argon: 12 } }),
  S('garden', 'rocky', 'Something green', 'Six square metres of it, in the middle of nowhere at all.', 'It is a vegetable patch, with a fence. The probe has been given a cabbage.', { res: { greens: 14, crops: 12 }, stress: -3 }),
  S('ring', 'star giant', 'A perfect circle', 'It is made of light, it is nine hundred kilometres across, and it is looking this way.', 'There was nothing there but a slight warmth. The wardstones have been humming ever since.', { wards: 22, awe: 'the Circle in the Light' }),
  S('post', 'any', 'A late delivery', 'It has been following us for some time. It has just caught up.', 'Spare parts, ordered under the last captain but two. There is postage to pay, but nobody to pay it to.', { res: { parts: 40, bearing: 8, seal: 6 } }),
  S('wreck', 'belt giant comet', 'Half a ship', 'It is the front half. It has its lights on.', 'The holds were in the front half. It has been a very good afternoon.', { crates: 7, res: { fuel: 90 } }),
];
// Said once each, when a probe gets where it was going.
export const ARRIVALS = ['The probe is down at {p}, and has sent back a very long list.', 'The probe has gone twice round {p}, and thinks well of it.', 'The probe has reached {p}. The first picture was of its own foot. The rest are better.', 'The probe has landed at {p}. It has said that it is not tired, and does not want fetching.', 'The probe has looked over most of {p}, and has made a map with crosses on it.'];

// What one load of each comes to, when there is a deposit of it to be worked, and what sort of place it is found in.
export const LOADS = { fuel: 130, water: 110, argon: 20, xenon: 6, nitrogen: 24, hydrogen: 26, iron: 40, copper: 26, silicon: 24, titanium: 11, rare: 6, silver: 7, platinum: 6, diamond: 5, lithium: 14, carbon: 24, ore: 60, salt: 24, medical: 14, crops: 36, nickel: 22, aluminium: 22, tungsten: 7, uranium: 6, helium: 22, helium3: 8, neon: 12, boron: 12, phosphorus: 14, sulphur: 18, chlorine: 18 };
export const FOUND_IN = {
  rocky: ['iron', 'copper', 'silicon', 'titanium', 'rare', 'silver', 'nickel', 'aluminium', 'sulphur', 'chlorine'], living: ['crops', 'medical', 'copper', 'silicon', 'rare', 'phosphorus'], giant: ['fuel', 'argon', 'xenon', 'nitrogen', 'hydrogen', 'helium', 'neon'],
  belt: ['iron', 'copper', 'titanium', 'silver', 'rare', 'ore', 'nickel', 'carbon'], ice: ['water', 'lithium', 'carbon', 'nitrogen'], comet: ['water', 'nitrogen', 'carbon', 'lithium', 'xenon', 'phosphorus'], star: ['fuel', 'argon', 'xenon', 'helium'],
};

// The good seams, far down: what a survey probe or a deep one finds, by the sort of place.
export const PRIZES = {
  rocky: ['titanium', 'rare', 'silver'], living: ['medical', 'rare', 'silver'], giant: ['xenon', 'argon', 'fuel'], belt: ['titanium', 'silver', 'rare'], ice: ['lithium', 'xenon', 'water'], comet: ['xenon', 'lithium', 'water'], star: ['xenon', 'fuel', 'argon'],
};
// And in the strange systems, a long way out, one of these is always among them.
export const FAR_PRIZES = ['platinum', 'diamond'];
// When it is not the first probe to go there.
export const DOWN = ['The second look at {p} was longer than the first, and the pictures have been passed round.', 'The probe has gone further into {p} than anything has before, and has sent back a sound.', 'The new probe has met the old one at {p}. They have divided the work between them.', 'The probe has been under {p}, and has drawn a very careful map of the dark.'];
// What is right at the bottom of a place, once, for a probe that goes all the way. The same effects as a signal.
const X = (id, where, title, found, gain) => ({ id, where: where.split(' '), title, found, gain });
export const SECRETS = [
  X('stair', 'rocky living', 'A staircase', 'It goes down for nine kilometres, and has been swept. There was a parcel on every landing.', { crates: 14, awe: 'the Swept Staircase' }),
  X('library', 'rocky ice', 'A shut library', 'Every shelf is full, and every book is the same book. The last page is different in each.', { point: 'bio', res: { silver: 14, rare: 8 }, awe: 'the Library of One Book' }),
  X('heart', 'giant star', 'Something with a pulse', 'It beats once in eleven hours. The probe held its hand for a while, and was given something.', { res: { xenon: 9, argon: 24 }, stress: -6, awe: 'the Slow Heart' }),
  X('fleet', 'belt comet', 'A fleet, parked', 'Forty ships, nose to tail, with the keys in them. None of them is larger than a shoe.', { res: { titanium: 26, circuit: 14, motor: 10 }, awe: 'the Parked Fleet' }),
  X('sea', 'ice living comet', 'A warm sea', 'It has a floor, and the floor has streets. Nobody was in. They had left the lights on, and a good deal of medicine.', { res: { medical: 34, lithium: 20 }, point: 'chem', stress: -4 }),
  X('lock', 'giant rocky belt star', 'The other side of a door', 'It is one of our doors. It opened from the inside, and the wardstones all rang at once.', { wards: 40, crates: 10, awe: 'the Door on the Wrong Side' }),
];
