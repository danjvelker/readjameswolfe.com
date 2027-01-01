// Quests that take the whole ship somewhere, and quests for the peoples who live out there (data/colonies.js).
// They are written like the rest: see the top of data/quests.js. Two kinds of step are theirs:
//   look     find out about a `star` with the telescope
//   be       take the ship to a `star`, or into orbit round a planet, `at`
export const ERRANDS = [
  // --- other stars ---------------------------------------------------------------------------------
  { id: 'newborn', kind: 'voyage', far: 'crib', title: 'A star is born', from: 'science', room: 'observation',
    text: 'A smudge near the edge of the chart was dark last year, and is not now. {who} thinks that it is a star, and that it is about a day old, as stars go. Nobody has ever been on hand for one. {who} would like to be.',
    reward: 'A pinch of something very new, for the reactor.', takes: 'Five steps. It is a long way.', start: 'look',
    steps: {
      look: { t: 'look', star: 'crib', name: 'Turn the telescope on it', say: 'It takes a telescope and about two days, and then there will be somewhere to steer for.', done: 'It is a star. It has just opened one eye.', to: 'go' },
      go: { t: 'be', star: 'crib', name: 'Take the ship there', say: 'The whole ship has to go. Bring warm things, and something to read.', done: 'It fills the dome from side to side, and flickers. People have begun to whisper, without having been asked to.', to: 'blot' },
      blot: { t: 'fly', site: 'blot', n: 1, name: 'Collect what it was made from', say: 'The Blot is still sweeping it up. Somebody should get there first, with a jar.', done: 'The jar is warm. It hums, a little under the note that the star hums.', to: 'keep' },
      keep: { t: 'choose', name: 'Decide what it is for', say: 'There is one jar. It is fourteen hours old, and would fit in a pocket.', options: [
        { label: 'Put it in the reactor', hint: 'It would burn brighter, for good. It takes some careful work.', to: 'fit' },
        { label: 'Give it to Science', hint: 'They have promised to share, and have already taken it.', to: 'end:studied' },
        { label: 'Put it back', hint: 'It may be needed for something.', to: 'end:back' }] },
      fit: { t: 'work', room: 'reactor', dept: 'engineering', skills: ['Nuclear Physics', 'Nuclear Engineering', 'Ritualism'], n: 12, name: 'Introduce it to the reactor', say: 'One of them has to be told that it is not the only one. It is best done by an engineer and a priest together, and they have a form for it.', label: 'Feeding the reactor a star', to: 'end:bright' } },
    ends: {
      bright: { good: true, text: 'The reactor coughed, and then sang. It has not been so well for years.', gain: { boon: 'starseed', think: ['There is a piece of a new star in the reactor', 10, 72] } },
      studied: { good: true, text: 'There are to be four papers about it, and a fifth about who should have been named first on the other four.', gain: { points: { nuclear: 8, astro: 12, chem: 6 }, think: ['We were there when it was born', 8, 72] } },
      back: { good: true, text: 'They tipped it out of the airlock. It went straight home. That night the star was brighter, by about a jarful.', gain: { stress: -9, loyal: 4, authority: 4, think: ['We gave a star its breakfast', 12, 96] } } } },

  { id: 'appointment', kind: 'voyage', far: 'metronome', title: 'An appointment', from: 'command', room: 'bridge',
    text: 'There is an entry in the ship’s diary for this week, in a hand that nobody knows. It says “the Metronome, on the hour, do not be late”, and it was written before the ship was built. {who} has looked it up. There is such a place. It is a dead star that ticks.',
    reward: 'Whoever it is, they have gone to some trouble. Diamonds, perhaps.', takes: 'Five steps. It is a long way.', start: 'look',
    steps: {
      look: { t: 'look', star: 'metronome', name: 'Find the place', say: 'The telescope has to be left on it for a couple of days.', done: 'It turns once every second. It has been doing it for eleven million years, and has lost about a minute.', to: 'go' },
      go: { t: 'be', star: 'metronome', name: 'Keep the appointment', say: 'The diary did not say who should come, so everybody had better.', done: 'They arrived on the hour. Something on the radio said “thank you”, and gave a place.', to: 'tick' },
      tick: { t: 'fly', site: 'tick', n: 1, each: { res: { diamond: 4 } }, name: 'Go where it said', say: 'It is on Tick, near the town that the ooloth have cut out of the diamond. They know all about it, and will not say.', done: 'There was a door in the diamond with the ship’s name on it. Behind it was a clock, and it had stopped.', to: 'mend' },
      mend: { t: 'choose', name: 'Look at the clock', say: 'It is the size of a house, and older than the star. There is a key. There is also a good deal of platinum in it.', options: [
        { label: 'Mend it', hint: 'It needs wire, bearings and somebody patient.', cost: { wire: 15, bearing: 12 }, skills: ['Machining', 'Machine Communion', 'Mechanical Engineering'], hard: 0.05, to: 'end:going', or: 'again', ok: ['It took nine hours, and then it took one more, by itself.'], no: ['It ran for a minute and ten seconds, and stopped to think.'] },
        { label: 'Wind it up, and run', hint: 'It may be all that it wanted.', to: 'end:wound' },
        { label: 'Take the platinum', hint: 'Nobody would know but whoever wrote the entry.', to: 'end:stripped' }] },
      again: { t: 'work', room: 'workshop', dept: 'engineering', skills: ['Machining', 'Electronics', 'Fabrication'], n: 10, name: 'Make it a new wheel', say: 'One of the wheels has a tooth missing. It was pulled out, and not worn out.', label: 'Cutting a wheel for a clock', to: 'end:going' } },
    ends: {
      going: { good: true, text: 'It is going. Every clock aboard now agrees with every other, which has never happened before. In the diary there is a new entry, in the same hand, and it only says “good”.', gain: { boon: 'punctual', res: { diamond: 4 }, think: ['We were on time', 9, 72] } },
      wound: { good: true, text: 'They wound it, and shut the door, and did not stop until they were home. It was ticking when they left. It was also counting.', gain: { res: { diamond: 6 }, think: ['Something is counting, a long way off', -3, 48], points: { astro: 6 } } },
      stripped: { good: false, text: 'It came apart beautifully, and is worth a fortune. The entry has gone from the diary. So has the next page, and somebody’s birthday was on it.', gain: { res: { platinum: 14, silver: 10 }, stress: 5, think: ['We robbed a clock', -7, 96] } } } },

  { id: 'coil', kind: 'project', title: 'A better class of coil', from: 'engineering', room: 'engine',
    text: '{who} has been sitting next to the jump coils with a stethoscope. They leak, it seems. A lining of platinum, held on with diamond, would stop it, and the ship would go between the stars on a good deal less. The drawing is on the back of a menu.',
    reward: 'A jump costs less star fuel, for good.', takes: 'Three steps, and some very expensive metal.', start: 'stuff',
    steps: {
      stuff: { t: 'give', res: { platinum: 10, diamond: 5, wire: 30 }, name: 'Put the metal aside', say: 'Platinum and diamond are not found round every star. Traders have some, at a price, and so do probes, now and then.', done: 'It is all in one small box, and four people are sitting on it.', to: 'line' },
      line: { t: 'work', room: 'engine', dept: 'engineering', skills: ['Electrical Engineering', 'Metallurgy', 'Spellcraft'], n: 18, name: 'Line the coils', say: 'The metal keeps it in, and the words round the edge keep it from minding. Leave out either and it has to be done again.', label: 'Lining the jump coils', done: 'They shine. They no longer make the noise that nobody had mentioned.', to: 'test' },
      test: { t: 'hold', what: 'reactor', hours: 24, name: 'Run them up, slowly', say: 'The reactor has to be steady while they settle: a day of it, in all.', to: 'end:lined' } },
    ends: { lined: { good: true, text: 'They hold a charge for a week, and it used to be an afternoon. The menu has been framed.', gain: { boon: 'finecoil', think: ['The jump coils are the best there are', 8, 72], authority: 4 } } } },

  { id: 'longnap', kind: 'voyage', at: 'metronome', title: 'Do not wake the city', from: 'lifesupport', room: 'lifesupport', days: 9, early: true,
    text: 'Thirty-nine thousand Mycelians are asleep under the ice of the Snooze, and are not due to wake for years. {who} has been listening to their pumps, out of professional interest. One of them has stopped. It is the one for the air, and there is nobody down there awake to notice.',
    reward: 'A city. They will not know who to thank.', takes: 'Three steps, on tiptoe.', start: 'how',
    steps: {
      how: { t: 'choose', name: 'Decide how to go about it', say: 'The pump is in the middle of the town hall, and there are people asleep all round it.', options: [
        { label: 'Mend it in our socks', hint: 'One flight, with parts, and nobody is to sneeze.', to: 'parts' },
        { label: 'Ring the bell, and wake them', hint: 'They would mend it themselves. They would also be awake, with five years to go and nothing to eat.', to: 'fed' }] },
      parts: { t: 'give', res: { seal: 12, motor: 6, bearing: 8 }, name: 'Pack a new pump', say: 'Every piece of it wrapped in a towel.', done: 'It does not rattle. It has been shaken, to make certain.', to: 'quiet' },
      quiet: { t: 'fly', site: 'snooze', n: 1, name: 'Fit it, in the dark', say: 'In and out, and no talking. Somebody has drawn a picture of what each of them is to do.', done: 'It took six hours. Nobody spoke. Somebody down there turned over, and everybody stood still for eleven minutes.', to: 'end:asleep' },
      fed: { t: 'give', res: { food: 150, medical: 20 }, name: 'Send down breakfast', say: 'They have been rung. They are standing about in their nightclothes, asking what year it is.', to: 'end:awake' } },
    ends: {
      asleep: { good: true, text: 'The air is going round again. On the way out they passed a visitors’ book, and one of them signed it.', gain: { boon: 'tiptoe', think: ['We saved a city, and it never knew', 12, 96], authority: 5 } },
      awake: { good: true, text: 'They mended it in an hour, had an election while they were up, and went back to bed in instalments. The new mayor has sent a large box, and a small complaint.', gain: { res: { medical: 40, rare: 8 }, crates: 4, think: ['We woke a city, and it was worth it', 7, 60], authority: 4 } },
      late: { good: false, text: 'The bell was rung in the end, by somebody down there who had woken up short of breath. Not everybody did.', gain: { stress: 7, loyal: -3, think: ['We were near enough to have helped them', -12, 120] } } } },

  // --- between peoples --------------------------------------------------------------------------------
  { id: 'exchange', kind: 'envoy', at: 'theta', title: 'One for one', from: 'the Exchange, over Marrow', tone: 'plain', room: 'comms', again: true, early: true,
    text: 'It is the first of the month, and on the Exchange the orcs of Grindstone and the elves of Evenholt are due to hand one another’s prisoners back. Neither will use the other’s boats. They have asked for a ship that belongs to nobody, with seats.',
    reward: 'The thanks of two towns, which is rarer than platinum.', takes: 'Three steps.', start: 'go',
    steps: {
      go: { t: 'be', at: 'marrow', name: 'Take the ship to Marrow', say: 'They want to be able to see us from both towns. It is to do with trust.', done: 'Both towns have put out their lamps, so as to look at ours.', to: 'feed' },
      feed: { t: 'give', res: { food: 60, medical: 10 }, name: 'Get them fit to travel', say: 'There are sixty of them. They have not been badly treated, both sides say, and would we please not ask them.', done: 'They have eaten. They have all been sat down in the Loading Dock, on two benches, facing each other.', to: 'count' },
      count: { t: 'choose', name: 'The count is out by one', say: 'There are thirty elves and twenty-nine orcs. It has to be one for one. Everybody is looking at us.', options: [
        { label: 'Talk them round', hint: 'If it goes badly, somebody will reach for something.', skills: ['Diplomacy', 'De-escalation', 'Cultural Diplomacy'], hard: 0.05, to: 'end:even', or: 'end:scuffle', ok: ['It was put to them that the orc was larger. Both sides weighed it up, and agreed.'], no: ['It was put to them that it was only one. It turned out to be somebody’s brother.'] },
        { label: 'Pay for the odd one', hint: 'There is a tariff. It is quite reasonable, and that is the worst thing about it.', cost: { silver: 4 }, to: 'end:even' },
        { label: 'Keep the odd elf aboard', hint: 'They would be nobody’s prisoner here. Evenholt will be told that there was a mistake.', to: 'end:stayed' }] } },
    ends: {
      even: { good: true, text: 'They went home by opposite doors. One of each stopped, and shook hands, and will be in trouble for it.', gain: { authority: 5, loyal: 3, res: { titanium: 10, medical: 12 }, think: ['We took them home', 9, 72] } },
      scuffle: { good: null, text: 'There was a fight in the Loading Dock, with benches. In the end they all went home, and the count was even, because nobody could remember who had started it.', gain: { hurt: 2, res: { titanium: 6 }, think: ['They fought in our own dock', -5, 48] } },
      stayed: { good: true, text: 'The elf has been given a bunk and a job. They cried for a day, and then asked whether anybody had looked at the lettuces.', gain: { recruit: 'botanist', authority: -2, think: ['We did not send them back', 8, 72] } } } },

  { id: 'twinbough', kind: 'envoy', at: 'duet', title: 'Twinbough, or Twinbough', from: 'the postmistress at Halfway', tone: 'plain', room: 'comms', early: true,
    text: 'There are two cities called Twinbough on Twice-Told. One is in the trees and is full of elves, and the other is under it and is full of orcs. The postmistress at Halfway has eleven tons of letters addressed to one or the other, and if she gives one to the wrong side it is an act of war. She would like somebody to have a word.',
    reward: 'The post, and perhaps a few thousand lives.', takes: 'Three or four steps.', start: 'sort',
    steps: {
      sort: { t: 'work', room: 'comms', dept: 'flight', skills: ['Linguistics', 'Cryptography', 'Diplomacy'], n: 9, name: 'Sort the letters', say: 'The elves write on leaves, and the orcs on tin. That deals with about half.', label: 'Sorting the Twinbough post', done: 'They are in two heaps. One of the letters was from an orc to an elf. It has been put at the bottom, and nobody has read it aloud.', to: 'take' },
      take: { t: 'fly', site: 'twice', n: 1, name: 'Deliver both heaps on the same morning', say: 'At the same minute, if possible. Each side will be counting.', done: 'Both mayors came out for it in person, in armour, to sign.', to: 'word' },
      word: { t: 'choose', name: 'Have a word', say: 'They are in the same room, for the first time in eighty years. They have both brought a map, and it is the same map.', options: [
        { label: 'Suggest that one of them changes its name', hint: 'It is the sensible thing. They are not sensible people.', skills: ['Negotiation', 'Persuasion', 'Etiquette'], hard: 0.15, to: 'end:renamed', or: 'end:shelled', ok: ['The orcs will be called Twinbough, and so will the elves, but the elves will pronounce it properly.'], no: ['It was taken as an opening bid. Somebody threw a map.'] },
        { label: 'Show them the letter at the bottom', hint: 'It is private. It is also from one mayor’s daughter to the other mayor’s gardener, and is about roses.', to: 'end:roses' },
        { label: 'Say nothing, and leave quickly', hint: 'The post has been delivered. It is more than anybody else has managed.', to: 'end:posted' }] } },
    ends: {
      renamed: { good: true, text: 'There is a truce. It will last for as long as nobody says the name of either city out loud, and so it has been very quiet.', gain: { authority: 7, res: { medical: 25, garden: 30 }, think: ['We stopped a war, over the post', 11, 96] } },
      roses: { good: true, text: 'There was a long silence. Then the two of them asked, together, what was the matter with the roses. There is a shared garden now, half-way up the trunk, with a guard at each gate.', gain: { boon: 'roses', authority: 4, think: ['There is a garden between them', 12, 96] } },
      posted: { good: true, text: 'The shelling began again at four, as usual. They stopped for the second post.', gain: { res: { ore: 40, garden: 20 }, think: ['They had been waiting for those letters', 5, 48] } },
      shelled: { good: false, text: 'They were still arguing when somebody outside heard shouting and fired a gun. It went on for two days. The post office has been hit, and says that it is used to it.', gain: { craft: -12, stress: 4, think: ['We made it worse', -9, 72] } } } },

  { id: 'relief', kind: 'envoy', at: 'hearth', title: 'Nothing to declare', from: 'the relief ship *Nothing to Declare*', tone: 'plain', room: 'comms', days: 10, early: true,
    text: 'The *Nothing to Declare* has grain for Meltgate, on First Thaw, where the orcs have been under siege since the spring. Between it and them is the Ninth Anchorage, with six savrin warships in it. The relief ship is a converted ferry. It asks whether we are going that way, and whether we are wide.',
    reward: 'A town eats. The savrin may not forget it, or forgive it.', takes: 'Three steps.', start: 'grain',
    steps: {
      grain: { t: 'give', res: { food: 90 }, name: 'Add what we can spare', say: 'They have enough for a week. Meltgate has children in it, and a week is not very long.', done: 'It is stacked in the ferry as far as the ceiling. The crew are sleeping on it.', to: 'go' },
      go: { t: 'be', at: 'thaw', name: 'Go to First Thaw, with the ferry behind us', say: 'It will keep so close that it will look like a part of us. That is the plan. It is the whole of the plan.', done: 'They have been hailed by all six warships, one after another, in order of size.', to: 'guns' },
      guns: { t: 'choose', name: 'Answer the Ninth Anchorage', say: '“You have a boat behind you,” says the Anchorage. “What is in the boat?”', options: [
        { label: 'Invite them to dinner', hint: 'It is very hard for a savrin to fire on anybody that they have eaten with.', cost: { meals: 20, roast: 4 }, to: 'end:dined' },
        { label: '“What boat?”', hint: 'It will need a good liar. They can hear a heartbeat from across a room, but not over the radio.', skills: ['Deception', 'Persuasion', 'Performance'], hard: 0.05, to: 'end:through', or: 'end:fired', ok: ['There was a long pause. “We see no boat,” said the Anchorage. “Tell them to dim their lamps.”'], no: ['“That boat,” they said, and lit it up.'] },
        { label: 'Stand in the way', hint: 'The ferry gets through. We get what was meant for the ferry.', to: 'end:hit' }] } },
    ends: {
      dined: { good: true, text: 'Forty savrin came, and stayed for nine hours. They were all asleep by the time that the ferry went by. At least three of them had one eye open, and shut it.', gain: { authority: 6, loyal: 4, res: { silver: 8 }, think: ['We fed both sides', 12, 96] } },
      through: { good: true, text: 'Meltgate has bread. It has sent its thanks, and a cannon, because that is what it has.', gain: { authority: 5, res: { titanium: 24, copper: 20 }, think: ['We got the grain through', 10, 72] } },
      fired: { good: null, text: 'They fired twice, and apologised for the second. The ferry got down with half of its load, and our paint has gone on one side.', gain: { hull: -8, breaks: 2, res: { copper: 12 }, think: ['They fired on a ferry', -5, 48] } },
      hit: { good: true, text: 'They did not think that we would. The first shot was a warning, and so was the third. The second was a mistake. The ferry is down, and all of it was unloaded by dark.', gain: { hull: -14, hurt: 2, authority: 8, loyal: 6, res: { titanium: 20 }, think: ['We stood in front of it', 11, 96] } },
      late: { good: false, text: 'The ferry would not wait any longer, and went in by itself. Nobody has heard from it. Meltgate has stopped asking.', gain: { stress: 6, think: ['It went without us', -11, 96] } } } },

  { id: 'nine', kind: 'envoy', at: 'herald', title: 'Nine warships', from: 'the Third Opinion, over the Parade', tone: 'plain', room: 'comms', early: true,
    text: 'There are nine warships being built on the Slip, over the Anvil. Nobody will say who ordered them. The Ilyssans of the Third Opinion have asked very nicely, eleven times. They wonder whether a colony ship, which might be lost, or stupid, could go and have a look.',
    reward: 'Everybody within nine light years would like to know.', takes: 'Three steps, and some acting.', start: 'go',
    steps: {
      go: { t: 'be', at: 'anvil', name: 'Be lost, near the Anvil', say: 'Get into orbit there, and ask the way to somewhere that does not exist.', done: 'They have been very helpful. They have drawn a map. The ships are behind a curtain, and the curtain is four kilometres wide.', to: 'how' },
      how: { t: 'choose', name: 'Look behind the curtain', say: 'There is a yard full of orcs, a good many guns, and a canteen.', options: [
        { label: 'Send an engineer to admire the welding', hint: 'No orc alive could fail to show them round.', skills: ['Welding', 'Aerospace Engineering', 'Mechanical Engineering'], hard: 0, to: 'who', or: 'end:chased', ok: ['They were given a hat, and the full tour, and an argument about rivets.'], no: ['They praised the wrong weld.'] },
        { label: 'Count them from up here', hint: 'Nobody has to go anywhere. It is slow.', to: 'count' }] },
      count: { t: 'work', room: 'observation', dept: 'science', skills: ['Observation', 'Astronomy', 'Sensor Operation'], n: 9, name: 'Watch the yard', say: 'One ship is like another from the top. It is the paint that they want to know about.', label: 'Watching the Slip', done: 'There are nine, and each is a different colour. That was what gave it away.', to: 'who' },
      who: { t: 'choose', name: 'Decide whom to tell', say: 'They have been ordered by nine different peoples, each of them in secret, each of them because of the other eight. The yard had thought that everybody knew.', options: [
        { label: 'Tell everybody', hint: 'All at once, on an open channel. Nobody likes to be laughed at.', to: 'end:told' },
        { label: 'Tell only the Ilyssans', hint: 'It is what was asked for. They will use it for nine years, a little at a time.', to: 'end:quiet' },
        { label: 'Tell nobody, for a consideration', hint: 'The yard would be grateful. It has a great deal of metal.', to: 'end:paid' }] } },
    ends: {
      told: { good: true, text: 'There was an awful silence, and then nine cancelled orders. The yard is going to finish them as ferries. It is furious, and has the work for eleven years.', gain: { authority: 9, stress: -6, think: ['We told everybody, and nobody fought', 13, 120] } },
      quiet: { good: true, text: 'The Ilyssans said “ah”, all together, and poured the tea. There will be no war this year. They would not be drawn about next year.', gain: { boon: 'passage', authority: 4, think: ['We were useful to somebody clever', 7, 60] } },
      paid: { good: null, text: 'The metal came over by night. All nine ships were launched on the same morning, in nine directions, and everybody who looked up knew that somebody had known.', gain: { res: { titanium: 60, iron: 80, platinum: 6 }, loyal: -5, think: ['We were paid to keep quiet', -9, 96] } },
      chased: { good: null, text: 'They were thrown out, over a wall, with the hat. They had counted to nine by then, but did not see whose they were.', gain: { hurt: 1, authority: 2, think: ['Nine warships, and nobody knows whose', -4, 48] } } } },
];
