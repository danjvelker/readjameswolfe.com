// Raw material for movements. Which of these get used depends on the founder and the
// phenomenon they are fixated on (see sim/beliefs.js); nothing here fires on its own.
// Tenets change member behaviour through `fx` flags read by the decision code.
export const TENETS = {
  bask: { text: 'One must stand in the light, and often.', for: ['nuclear'], fx: { bask: 1 } },
  feed: { text: '{subject} is hungry, and must be fed by hand.', for: ['nuclear'], fx: { feed: 1 } },
  vigil: { text: 'Gather each day at the appointed hour.', for: '*', fx: {} },
  proselytise: { text: 'Everyone must be told. Everyone.', for: '*', want: 'sociability', fx: { preach: 1 } },
  labour: { text: 'Honest work is a form of prayer.', for: '*', want: 'diligence', fx: { work: 14 } },
  contempl: { text: 'Work distracts from contemplation.', for: '*', want: 'lazy', fx: { work: -14 } },
  founder: { text: '{founder} hears the truth first; the commander, second-hand.', for: '*', want: 'ambition', fx: { defy: 0.35 } },
  secrecy: { text: 'Speak of this only where the pipes are loud.', for: '*', want: 'suspicion', fx: { secret: 1 } },
  charity: { text: 'Share your berth, your bread and your bandages.', for: '*', want: 'kindness', fx: { kind: 1 } },
  tithe: { text: 'Offer up what you can. Offer up what others can, too.', for: '*', want: 'greed', fx: { tithe: 1 } },
  fast: { text: 'Hunger sharpens the inner eye.', for: ['astronomical', 'nuclear', 'supernatural', 'artifact', 'plant'], fx: { fast: 1 } },
  nightwatch: { text: 'Sleep is what the sky does to the inattentive.', for: ['astronomical'], fx: { sleepless: 1 } },
  feast: { text: '{subject} must be eaten daily, with witnesses.', for: ['dish'], fx: { feast: 1 } },
  handsoff: { text: '{subject} must never be repaired. It is exactly as broken as it means to be.', for: ['machine'], fx: { handsoff: 1 } },
  devotion: { text: '{subject} must be tended before all other things.', for: ['machine', 'plant'], fx: { devotion: 1 } },
  liberate: { text: '{subject} must be set free.', for: ['specimen'], fx: { liberate: 1 } },
  noHarvest: { text: 'The trays are a congregation. One does not harvest a congregation.', for: ['plant'], fx: { noHarvest: 1 } },
};

export const MOVEMENT_NAMES = {
  '*': ['The Communion of {s}', 'The {s} Fellowship', 'Witnesses of {s}', 'The Quiet Order of {s}', 'The First Assembly of {s}'],
  dish: ['The Table of {s}', 'The Second Helping', 'The Ladle Eternal'],
  machine: ['The Hum', 'The Congregation of {s}', 'Those Who Do Not Fix'],
  plant: ['The Rooted', 'Gardeners of {s}'],
  specimen: ['Friends of {s}', 'The Glass Womb Society'],
  nuclear: ['The Blue Communion', 'Children of the Core', 'The Half-Life'],
  astronomical: ['The Watchers at the Glass', 'The Lantern-Struck'],
  artifact: ['The Keepers of {s}', 'The Ungloved Hand'],
  person: ['The Friends of {s}', 'Disciples of {s}'],
  supernatural: ['The Open Door', 'The Thin-Wall Society'],
};
export const SCHISM_NAMES = ['The Reformed {s}', 'The True {s}', '{s} (Continuing)', 'The Aft-Deck Rite of {s}'];

export const REVELATIONS = {
  nuclear: ['It is a small sun, and somebody has put it in a cupboard.', 'The blue is not a colour. It is an invitation.', 'It has been burning since before we were counted.', 'I felt it look through me, and find nothing wrong.'],
  astronomical: ['The Lantern is an eye, and it has begun to blink.', 'The planets are arranging themselves into a sentence.', 'The light left there before we were born, and it was already addressed to us.'],
  specimen: ['It did a little turn when it saw me.', 'It knows my footsteps.', 'It is only frightening until it hiccups.', 'I have drawn it eleven times now.'],
  artifact: ['It was not made. It was remembered.', 'It is a key, and the ship is the lock.', 'It hums the same note as my teeth.'],
  plant: ['It leans toward those who are forgiven.', 'It has a root in every room.', 'It flowers only for the truthful.'],
  dish: ['No recipe explains it.', 'After the second bowl I understood my mother.', 'Hunger was the question. This is the answer.'],
  machine: ['It is not malfunctioning. It is speaking.', 'It breaks on purpose, to be held.', 'The rhythm is a language older than bolts.'],
  person: ['They carry a stillness the ship leans toward.', 'I have never seen them cast a doubt.', 'They were sent. They just have not been told.'],
  supernatural: ['The walls are thinner than the manual admits.', 'Someone has been standing behind the universe.', 'It opened. It did not entirely close.'],
};

export const DISHES = {
  adj: ['Smoked', 'Ninefold', 'Weeping', 'Slow', 'Blue', 'Forbidden', 'Second-Shift', 'Orphan’s', 'Fermented', 'Trembling', 'Reactor-Warmed', 'Honest'],
  noun: ['Beet Stew', 'Algae Dumplings', 'Protein Loaf', 'Moss Curry', 'Noodle Brick', 'Root Porridge', 'Kelp Pie', 'Mushroom Custard', 'Bean Reduction', 'Onion Accord'],
};
export const PLANTS = { adj: ['Whispering', 'Left-Handed', 'Pallid', 'Counting', 'Midnight', 'Breathing', 'Obliging'], noun: ['Tomato', 'Gourd', 'Lettuce', 'Bean', 'Fern', 'Radish', 'Cabbage'] };
export const ARTIFACTS = ['the Sleeping Abacus', 'a Door Without a Wall', 'the Warm Coin', 'the Unfinished Statue', 'a Bell That Rings Inward', 'the Salt Mirror', 'Somebody Else’s Crown', 'the Patient Knife', 'the Listening Jar', 'a Map of This Room'];
export const SPECIMENS = [
  { name: 'Mister Button', desc: 'a hovering, seven-eyed ribbon that hums lullabies', temper: 0.3 },
  { name: 'Specimen Eleven', desc: 'a translucent slab that rearranges itself when unobserved', temper: 0.6 },
  { name: 'The Duchess', desc: 'a feathered tripod with a legal bearing and a poor temper', temper: 0.9 },
];
export const NUCLEAR = ['the Blue Light in the Core', 'the Little Sun', 'the Glow Under the Floor', 'the Warmth Behind the Glass'];
// Which kinds of wonder turn into worship. Creatures are loved, not worshipped.
export const CULT = { nuclear: 1.3, astronomical: 1.6, supernatural: 0.6, machine: 0.4, artifact: 0.35, person: 0.35, dish: 0.3, plant: 0.1, specimen: 0 };
export const HYBRIDS = [
  { name: 'Sir Teeth', desc: 'a ribbon with a great many opinions and most of them teeth', temper: 1 },
  { name: 'the Soft Mistake', desc: 'a warm, wet slab that is much faster than it should be', temper: 0.95 },
  { name: 'Junior', desc: 'a feathered thing with nine legs and somebody’s laugh', temper: 1 },
];
export const GRAFTS = [
  { name: 'a third arm', skill: 'Fabrication' }, { name: 'an extra eye', skill: 'Observation' }, { name: 'gills', skill: 'Endurance' }, { name: 'a second, smaller heart', skill: 'Running' }, { name: 'a prehensile tail', skill: 'Acrobatics' },
];
export const MANIFESTATIONS = ['a corridor that was not there yesterday', 'a choir with no singers', 'a second, politer shadow', 'cold rain falling upward', 'everyone’s childhood kitchen, briefly', 'a door that knocks back'];
