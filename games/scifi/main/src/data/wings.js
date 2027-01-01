// Three parts of the ship grow into places of their own. Cargo has the stores, a microwave and
// a door that locks, and is always on its way to being a kingdom. The scientists, medics
// included, do not want independence: they want to be right, and to be left out of dinner.
// The people who do the magic want neither. They are quiet, odd and no trouble at all, and
// what they are looking after is a great deal of trouble (see `circle` in sim/wings.js).
// `insular`: pride gained per hour, before their circumstances are counted. Two people make a culture, and one does not.
const stages = (...l) => l.map(([at, name, note]) => ({ at, name, note }));
export const WING = {
  cargo: { name: 'Cargo', people: 'the cargo crew', depts: ['logistics'], not: ['custodian', 'apprentice', 'hand'], rooms: ['cargo', 'loading'], start: 22, insular: 0.19, ceiling: 100, titles: ['the King of Cargo', 'the Queen of the Crates', 'the Laird of the Loading Dock', 'the Baron of Pod Two', 'the Boss'],
    about: 'They have the stores, their own food and a microwave, and they know it. Left alone, they will always work toward a kingdom.',
    stages: stages([0, 'Part of the crew', 'They unload things, and go to dinner with everybody else.'], [26, 'Eats by itself', 'They have stopped coming to the mess. There is a microwave down there.'], [46, 'Has laws', 'There is somebody who decides things, and it is not you. A share of everything stays below.'], [66, 'Holds a border', 'Visitors are asked their business. Things have started to go missing from other people’s stores.'], [84, 'A kingdom', 'They describe the rest of the ship as “abroad”, and trade with it when it suits them.']),
    customs: ['Everyone takes their break sitting on the same pod, in order of seniority.', 'Forms addressed to “Logistics” are returned unopened. It is Cargo, with a capital letter, or it is nothing.', 'Anything that crosses the yellow line belongs to Cargo until it is asked for politely.', 'One pod in ten is set aside, and is not discussed.', 'There is a flag. It used to be a tarpaulin.'] },
  science: { name: 'Science', people: 'the scientists', depts: ['science', 'medical'], rooms: ['genlab', 'xenolab', 'archive', 'medlab', 'medbay'], start: 27, insular: 0.13, ceiling: 88, titles: ['the Chair', 'the Dean', 'the Professor'],
    about: 'They mostly keep to other scientists, compete bitterly with them, and are sure that they could do your job as well.',
    stages: stages([0, 'Colleagues', 'They will explain what they are doing, if you ask.'], [26, 'A clique', 'They sit together, and stop talking when you come in.'], [46, 'A closed shop', 'You may ask a question if you have the right letters after your name.'], [66, 'An academy', 'Laypeople are a hazard, and are labelled as one.'], [84, 'A priesthood', 'They no longer argue with outsiders. They correct them.']),
    customs: ['They introduce each other by number of publications.', 'The word “layperson” is now used in front of laypeople.', 'Meals are seated by discipline. There is no seat for “other”.', 'The labs have a knock. It changes weekly, and is a prime number.', 'They have voted to stop explaining things.'] },
  arcana: { name: 'The Circle', people: 'the people who do the magic', depts: ['arcana'], rooms: ['thaumic', 'scrying', 'grimoire', 'crystal', 'wardforge'], start: 12, insular: 0.05, ceiling: 50, titles: ['the Eldest', 'the One Who Holds the Chalk', 'Aunt'],
    about: 'Eccentric, soft-spoken and mostly harmless. They want nothing from you, and are the easiest people aboard to get along with. What they keep shut is another matter, so it is worth asking now and then how it is going.',
    stages: stages([0, 'A few quiet people', 'They say hello. They sometimes say it before you come in.'], [22, 'Keeps odd hours', 'They have breakfast at sunset, and there is no sunset. Nobody is put out by it.'], [40, 'Has a language of its own', 'It has eleven tenses. Two of them have not been needed yet.'], [70, 'Behind a drawn curtain', 'They are perfectly polite, through the curtain.'], [88, 'Somewhere else entirely', 'They are aboard, in most of the ways that matter.']),
    customs: ['They thank the door.', 'An empty chair is set at every meeting. It is not always empty.', 'Nobody in there says “tomorrow” without touching wood, and the ship has had to find them some wood.', 'All the clocks in their rooms are right, and none of them agree.', 'They keep a list of words that the pipes do not like.'] },
};
// What they get up to. None of it does any harm.
export const QUIRKS = ['{a} has asked for eleven spoons, and brought back twelve.', '{a} has been walking backwards since breakfast, and says that it is nothing to worry about.', 'Somebody has drawn a small chalk door on the floor by the stores. It has a chalk mat in front of it.', '{a} apologised to a pipe. The knocking stopped.', '{a} left a saucer of milk in the corridor. There is no cat. The milk is gone.', 'Every candle in the chamber went out at once. {a} said “Bless you”, and lit them again.', '{a} has knitted a scarf for the reactor. It is very long, and it seems to have helped.', '{a} would like everybody to avoid the number nine until dinner.', '{a} has been teaching the houseplants to count. The fern is ahead.', '{a} returned a borrowed book. Nobody had missed it yet, because nobody had lent it yet.'];
// What they say when the thing they keep shut is no longer quite shut: at 40, 65 and 85.
export const OMENS = [[40, 'The chalk in the chamber will not stay where it is put. {a} has started writing down the time every hour.'], [65, 'There is a draught in the Thaumic Chamber, and it is coming from the middle of the room. {a} says that it is under control, and did not laugh.'], [85, 'Nobody in the Circle is joking any more. {a} has asked, in passing, how quickly people could leave that end of the ship.']];
// The three houses of science, which agree only about everybody else.
export const SIDES = { bio: { name: 'xenobiology', occs: ['xenobiologist'], room: 'xenolab' }, chem: { name: 'xenochemistry', occs: ['xenochemist', 'researcher'], room: 'genlab' }, med: { name: 'medicine', occs: ['physician', 'medic', 'pharmacist'], room: 'medlab' } };

// What the commander can do about either. Everything that works also hurts somebody.
export const CURBS = {
  cargo: {
    dine: { label: 'Have them all to dinner', hint: 'Costs 25 food. Brings them a little closer to everybody else.', cost: { food: 25 } },
    audit: { label: 'Count everything in Cargo', hint: 'Brings back what they have put aside. They will feel searched.' },
    scatter: { label: 'Break up the crew', hint: 'Moves their leader to another department. It works, and nobody down there will forgive you for days.' },
    crown: { label: 'Recognise their kingdom', hint: 'They run themselves, pay you a tribute, and keep the rest.' },
  },
  science: {
    mix: { label: 'Seat them with everybody else', hint: 'A compulsory dinner. They will hate it, and it will help.' },
    mop: { label: 'Put them on cleaning duty', hint: 'Clean floors, delighted crew, and some very wounded scientists.' },
    share: { label: 'One project for all three labs', hint: 'If somebody can hold it together, the rivalry cools. If not, it does not.' },
    fund: { label: 'Give them what they ask for', hint: 'Costs 25 parts. More results, more rivalry, bigger heads.', cost: { parts: 25 } },
  },
  arcana: {
    tea: { label: 'Have tea, and ask how it is going', hint: 'Costs 4 food. They will tell you, and it helps to have said it.', cost: { food: 4 } },
    redraw: { label: 'Have every circle drawn again', hint: 'Costs 10 parts, for silver. Makes most of it safe.', cost: { parts: 10 } },
    hours: { label: 'Ask them to keep normal hours', hint: 'They become less strange. The work was at night for a reason.' },
    letbe: { label: 'Let them get on with it', hint: 'Happy people and strong wards. Nobody will be checking.' },
  },
};
// What a kingdom gets up to, about once a day, once it has laws.
export const DECREES = [
  { text: 'Cargo has declared a holiday. It is not on your calendar.', fun: 12 }, { text: 'Cargo has changed its clocks. It is now twenty minutes earlier down there than it is in the corridor.', stress: -3 },
  { text: 'Cargo has published its first law. It is about trolleys, and it is longer than you would think.', pride: 2 }, { text: 'Cargo has appointed an ambassador to the mess hall.', aff: 2 },
  { text: 'Cargo is issuing its own money. It is made from pod seals, and the exchange rate is insulting.', parts: -6 }, { text: 'A second flag has gone up in Cargo, for weekends.', pride: 1 }, { text: 'Cargo has held an election. The King won, by one vote, which was the King’s.', pride: 3 },
  { text: 'There is singing from Cargo. It has verses about you.', stress: -4, authority: -2 }, { text: 'Cargo has annexed a stretch of corridor, as far as the second light.', pride: 3 },
];
// The people the ship dies without. They have no culture to speak of, but they can count.
export const VITAL = {
  reactor: { people: 'the reactor mechanics', place: 'the reactor room', occs: ['reactortech'], rooms: ['reactor', 'engine'], vital: 'the lights' },
  air: { people: 'the life support crew', place: 'life support', depts: ['lifesupport'], rooms: ['water', 'waste'], vital: 'the air' },
  food: { people: 'the food crew', place: 'the farm', depts: ['provisions'], rooms: ['hydroponics', 'foodproc', 'kitchen'], vital: 'dinner' },
  hull: { people: 'the hull gang', place: 'the workshop', occs: ['hullmech', 'engineer'], rooms: ['storage', 'workshop'], vital: 'the walls' },
};
export const WANTS = [
  { id: 'table', ask: 'the first sitting at dinner, and the best of it', label: 'Give them the first sitting', hint: 'Costs 45 food. Other people will notice.', cost: { food: 45 }, jealous: true },
  { id: 'lounge', ask: 'a place of their own to sit, with proper chairs', label: 'Build them somewhere to sit', hint: 'Costs 24 parts.', cost: { parts: 24 } },
  { id: 'rest', ask: 'a long weekend, whatever a weekend is out here', label: 'Give them two days off', hint: 'Nobody will be minding the machines.', rest: true },
  { id: 'seat', ask: 'a seat at your table when decisions are made', label: 'Give their leader a seat', hint: 'Costs you authority, and other crews may want one.', authority: -12, spread: true },
];
