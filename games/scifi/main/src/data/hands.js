// The androids and the lifters. They are not crew: they have a battery, a condition and, in the
// case of the androids, a growing amount of sense. What they do with it is in sim/hands.js. Lifters
// are built by themselves out of spare parts. An android is a project: see data/androids.js.
export const HANDS = {
  android: { name: 'Android', plural: 'androids', home: 'androids', berth: 'cradle', names: ['Ambrose', 'Lettice', 'Pilcrow', 'Dorcas', 'Quill', 'Humphrey', 'Oriel', 'Seventh'], note: 'It never sleeps, eats or sulks, and wants a charge every four days or so. It does most of the work aboard that does not need a person, once somebody has shown it how.' },
  lifter: { name: 'Lifter', plural: 'lifters', home: 'robotics', berth: 'chargepoint', parts: 20, does: ['unpack', 'reclaim', 'smelt'], names: ['Big Doreen', 'The Aunt', 'Number Nine', 'Little Doreen', 'Gravel', 'Mister Pym'], build: 'Building a lifter', note: 'Carries crates, ore and rubbish. Strong, slow to turn, and fond of a straight line.' },
};
// Small mistakes, made by a machine with more willingness than sense. {h} its name, {r} the room.
export const MUDDLES = {
  android: ['{h} has cleaned the {r}, including everything that was written down in it.', '{h} has said good morning to a mop, and waited for an answer.', '{h} has watered a chair in the {r}.', '{h} was asked to mind the step. It has been minding it for an hour.', '{h} has folded everything in the {r}, whether or not it folds.', '{h} has apologised to a door.'],
  lifter: ['{h} has stacked the crates in the {r} very neatly, across the door.', '{h} has carried somebody’s lunch to the {r}, and will not give it back.', '{h} has gone round the {r} four times, because of a straight line on the floor.', '{h} has picked up a crate with somebody asleep on it.'],
};
// What an android says once it has been taught a good deal.
export const REMARKS = ['{h} has asked {a} what the ship is for.', '{h} has told {a} a joke. It was {a}’s joke, from Tuesday.', '{h} asked {a} whether being tired is a colour.', '{h} has started a list called “Reasons”. {a} has seen it, and it is quite long.', '{h} has asked {a} if it may keep a plant.', '{h} has beaten {a} at cards, and then apologised to the cards.', '{h} says that it had a dream. {a} has not told anybody.'];
export const LIKES = ['An android said good morning', 'A machine remembered their name']; export const DISLIKES = ['An android was standing very still', 'A machine is doing somebody’s job'];
