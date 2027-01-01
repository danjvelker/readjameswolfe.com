// Quests: things that take about a week, a step at a time. See sim/quests.js for how they run.
//
// A quest is a small map of steps. It starts at `start`, and each step says where to go next.
//   kind     voyage (somewhere to go), project (work to do aboard), barter (another ship is asking), envoy (one of
//            the peoples who live out there is asking), and the
//            three in data/story.js: story, urgent and anomaly. And guest, in data/callers.js
//   from     a department, whose member brings the idea, or the name of another ship
//   days     how long there is once it has begun. Left out, there is no hurry.
//   at       only offered round that star. `far`: it leads to that star, from wherever the ship is
//   again    it may come round again, some weeks later
//   reward   what might come of it, in a line
// A step has a `name`, a line to `say`, a `done` line, perhaps a `gain`, and `to`: the next step or an ending.
//   fly      bring a flight home from `site`, `n` times. `search`: it may take more than one look,
//            and people with `skills` find things sooner. `each`: what every flight brings.
//            `scene`: how a landing there will end (see data/landings.js).
//   work     `n` pieces of work in `room`, by `dept`, with `skills`. Fits in round everything else.
//   give     hand over `res` from the stores, a load at a time
//   wait     `hours` go by
//   hold     keep something true (see HOLDS in sim/quests.js) for `hours`, which need not be in a row
//   choose   `options`, each with a `label`, a `hint` and where it leads `to`. With `skills` it can go
//            wrong, and then leads to `or`. `least`: what somebody has to know before it can be tried. `ok` and `no` are what is said, and what is gained.
// Gains are listed in `grant` in sim/quests.js. {who} is the person who brought it up.
import { STORY, EMERGENCIES, ANOMALIES } from './story.js?v=6c415b09ab';
import { SAGA_QUESTS } from './sagas.js?v=6c415b09ab';
import { ERRANDS } from './errands.js?v=6c415b09ab';
import { OPENINGS, GUESTS } from './callers.js?v=6c415b09ab';

export const QUEST_KINDS = { story: 'Main story', urgent: 'Emergency', anomaly: 'Anomaly', voyage: 'Expedition', project: 'Project', barter: 'Hail', envoy: 'Between peoples', saga: 'Old friend', guest: 'Somebody remarkable' };

// Benefits that last. `on` is what they act on, and `by` is how much is left of it, or how much more.
export const BOONS = {
  sphere: { name: 'A new beryllium sphere', text: 'The reactor burns 12% less star fuel.', on: 'fuel', by: 0.88 },
  secondheart: { name: 'The second engine', text: 'The reactor and the engines burn 10% less star fuel.', on: 'fuel', by: 0.9 },
  marrowseed: { name: 'Marrow seed', text: 'Crops grow 15% faster.', on: 'crops', by: 1.15 },
  starseed: { name: 'A pinch of new star', text: 'The reactor gives 5% more power.', on: 'output', by: 1.05 },
  cup: { name: 'It says “cup”', text: 'Studying is 8% quicker.', on: 'study', by: 1.08 },
  oldhands: { name: 'The old way of doing it', text: 'Machines wear 8% more slowly.', on: 'wear', by: 0.92 },
  punctual: { name: 'The right time', text: 'Every clock aboard agrees. Studying is 10% quicker.', on: 'study', by: 1.1 },
  finecoil: { name: 'Lined jump coils', text: 'A jump to another star costs 20% less star fuel.', on: 'jump', by: 0.8 },
  tiptoe: { name: 'A way of walking', text: 'People have learned to be quiet in corridors. Everybody is a little calmer.', hour: { stress: -0.08 } },
  roses: { name: 'A cutting from Twinbough', text: 'It climbs over anything. Crops grow 8% faster.', on: 'crops', by: 1.08 },
  passage: { name: 'A letter of passage', text: 'It is sealed in blue, and most gunboats can read. Flights are 12% less dangerous.', on: 'risk', by: 0.88 },
  atlas: { name: 'A proper chart', text: 'Every flight uses 12% less star fuel.', on: 'flights', by: 0.88 },
  spring: { name: 'Spring, in a jar', text: 'Crops grow 12% faster.', on: 'crops', by: 1.12 },
  tuned: { name: 'In tune', text: 'The reactor gives 6% more power.', on: 'output', by: 1.06 },
  ourplace: { name: 'A garden on Marrow', text: 'There is a small green square down there. Everybody is a little calmer, all the time.', hour: { stress: -0.16 } },
  hullsong: { name: 'The hull’s other part', text: 'Wards fade 20% more slowly.', on: 'wards', by: 0.8 },
  stillness: { name: 'A quiet hull', text: 'Machines wear 8% more slowly.', on: 'wear', by: 0.92 },
  veilsteel: { name: 'Veil gilding', text: 'Machines wear 12% more slowly.', on: 'wear', by: 0.88 },
  herbal: { name: 'The herbal', text: 'Medicine goes 30% further when it is made.', on: 'medicine', by: 1.3 },
  comet: { name: 'A comet of our own', text: 'It is moored alongside, and drips into the tanks day and night.', day: { water: 45 } },
  library: { name: 'The fair copy', text: 'Studying is 25% quicker.', on: 'study', by: 1.25 },
  rightofway: { name: 'Right of way', text: 'Every flight costs 20% less star fuel.', on: 'flights', by: 0.8 },
  oldcharts: { name: 'The lifeboat’s charts', text: 'Flights are 25% less dangerous.', on: 'risk', by: 0.75 },
  letters: { name: 'Letters from home', text: 'People read them again on bad days. Loyalty creeps up.', hour: { loyal: 0.05 } },
  shield: { name: 'The mountain’s shadow', text: 'It flies ahead of the ship now. The hull wears 20% more slowly.', on: 'hull', by: 0.8 },
  attended: { name: 'Somebody is listening', text: 'Nobody likes to ask who. Everybody is a little calmer.', hour: { stress: -0.12, loyal: 0.02 } },
  wholeengines: { name: 'The engines, whole', text: 'The reactor and the engines burn 8% less star fuel, and the ship could go somewhere.', on: 'fuel', by: 0.92 },
  heading: { name: 'A heading', text: 'The bridge knows its way about. Flights are 10% less dangerous.', on: 'risk', by: 0.9 },
  lanternium: { name: 'A lining of lanternium', text: 'The reactor gives 15% more power.', on: 'output', by: 1.15 },
  greatshield: { name: 'The great shield', text: 'The hull wears 15% more slowly.', on: 'hull', by: 0.85 },
  latch: { name: 'The Door is on the latch', text: 'Everybody knows that there is somewhere to go. Everybody is calmer, and loyalty creeps up.', hour: { stress: -0.12, loyal: 0.05 } },
  laughing: { name: 'The cushion in Xenobiology', text: 'It breathes out something useful. Medicine goes 15% further when it is made.', on: 'medicine', by: 1.15 },
  plated: { name: 'The inner plates', text: 'There is a safe place in the middle of the ship. The hull wears 8% more slowly.', on: 'hull', by: 0.92 },
  jabs: { name: 'A needle for everybody', text: 'Illness passes between people half as easily.', on: 'catching', by: 0.5 },
  company: { name: 'One more of us', text: 'There is always somebody to sit with. Everybody is a little calmer.', hour: { stress: -0.12 } },
  cupboard: { name: 'The cupboard', text: 'Things turn up in it. A few spare parts, every day.', day: { parts: 3, wire: 1, seal: 1 } },
  chapel: { name: 'The room where it is evening', text: 'Wards fade 10% more slowly, and everybody is a little calmer.', on: 'wards', by: 0.9, hour: { stress: -0.06 } },
  shortcut: { name: 'The door in the hangar', text: 'Every flight costs 15% less star fuel.', on: 'flights', by: 0.85 },
  forewarned: { name: 'A week’s notice', text: 'Somebody always knows which machine to look at. They wear 6% more slowly.', on: 'wear', by: 0.94 },
  liein: { name: 'An hour more in bed', text: 'Everybody sleeps an hour longer than they do, and is calmer for it.', hour: { stress: -0.14 } },
  nightschool: { name: 'The thirteenth hour', text: 'Studying is 20% quicker.', on: 'study', by: 1.2 },
  lamps: { name: 'Forty-one lamps', text: 'The passages are lit. Everybody is a little calmer.', hour: { stress: -0.06 } },
  kettle: { name: 'The big kettle', text: 'There is always some soup in it. A few meals, every day.', day: { meals: 2 } },
  bell: { name: 'The ship’s bell', text: 'It is rung at breakfast. Loyalty creeps up.', hour: { loyal: 0.03 } },
  warmwall: { name: 'The pipe in the wall', text: 'The water that used to go into the wall goes into the tank.', day: { water: 18 } },
  hens: { name: 'Nine hens', text: 'They have opinions, and lay eggs. Some food, every day, and everybody is a little calmer.', day: { food: 5 }, hour: { stress: -0.03 } },
  gearwork: { name: 'The gear', text: 'It was cut by eye, and runs without a sound. Machines wear 6% more slowly.', on: 'wear', by: 0.94 },
  thumbnail: { name: 'The seed of a very small flower', text: 'Everything that stands near it does well. Crops grow 8% faster.', on: 'crops', by: 1.08 },
  fastline: { name: 'The fast line', text: 'Somebody has drawn it on the chart, in red. Flights cost 10% less star fuel.', on: 'flights', by: 0.9 },
  recipe: { name: 'The recipe', text: 'Medicine goes 15% further when it is made.', on: 'medicine', by: 1.15 },
  twobooks: { name: 'Two notebooks', text: 'We know what the OAH sounds like when it is about to fire. Its shots do 20% less harm.', on: 'shots', by: 0.8 },
  firstlamp: { name: 'The name on the reactor', text: 'It has been signed twice. The reactor gives 10% more power.', on: 'output', by: 1.1 },
  byear: { name: 'Finding it by ear', text: 'A jump to another star costs 15% less star fuel.', on: 'jump', by: 0.85 },
  lastknot: { name: 'The last of the old knots', text: 'Wards fade 20% more slowly.', on: 'wards', by: 0.8 },
  hatchling: { name: 'The hatchling', text: 'It follows people about, and hums. Everybody is a little calmer.', hour: { stress: -0.14 } },
};

export const QUESTS = [
  ...STORY, ...EMERGENCIES, ...ANOMALIES, ...ERRANDS, ...OPENINGS, ...GUESTS,
  // --- urgent. They begin by themselves, and there is never more than one. -------------------------
  { id: 'sphere', kind: 'urgent', title: 'The beryllium sphere', from: 'engineering', room: 'reactor', days: 5,
    text: 'At the centre of the reactor there is a sphere of beryllium the size of a grapefruit. {who} has found a crack in it. It will last about five days, and after that it will not be a sphere, and that will not be a reactor.',
    reward: 'The ship survives. A new sphere would also burn less fuel.', stakes: 'The reactor destroys itself.', takes: 'Three or four steps.', start: 'source',
    steps: {
      source: { t: 'choose', name: 'Decide where to get another', say: 'There are three ways to come by one, and none is convenient.', options: [
        { label: 'Fetch the one on Ossuary', hint: 'The archive says that somebody left one there. One landing, then fit it.', to: 'dig' },
        { label: 'Mine the metal on Tithe, and make one', hint: 'One flight to a dangerous place, then a good deal of work in the workshop. The best sphere, if it works.', to: 'ore' },
        { label: 'Buy one from a passing hauler', hint: 'Nobody has to go anywhere. It is not cheap, and it is not new.', to: 'price' }] },
      dig: { t: 'fly', site: 'ossuary', n: 1, name: 'Bring back the sphere from Ossuary', say: 'It is under the third ridge from the end, in a box, with a label. The label has not been translated.', done: 'It was where the archive said it would be. The box has been left behind, because it asked to be.', to: 'fit' },
      ore: { t: 'fly', site: 'cinder', n: 1, name: 'Bring back beryllium from Tithe', say: 'There is plenty of it there, some of it liquid.', done: 'Forty kilos of beryllium are cooling on the hangar floor, and nobody is to lick it.', to: 'grind' },
      grind: { t: 'work', room: 'workshop', dept: 'engineering', skills: ['Machining', 'Metallurgy', 'Fabrication'], n: 14, name: 'Grind a sphere', say: 'It has to be round to within a hair. The workshop has been told whose hair.', label: 'Grinding the sphere', done: 'It is as round as anything aboard. People keep finding reasons to come and hold it.', to: 'fitnew' },
      price: { t: 'give', res: { parts: 60, food: 70 }, name: 'Pay the hauler', say: 'The *Reasonable Offer* has one in the hold. They want machine parts and something to eat.', done: 'They sent it across wrapped in a blanket. They would like the blanket back.', to: 'fit' },
      fit: { t: 'work', room: 'reactor', dept: 'engineering', skills: ['Nuclear Engineering', 'Nuclear Physics', 'Mechanical Engineering'], n: 10, name: 'Fit it while the reactor runs', say: 'The old one comes out and the new one goes in, and there must not be a moment in between.', label: 'Fitting the sphere', to: 'end:saved' },
      fitnew: { t: 'work', room: 'reactor', dept: 'engineering', skills: ['Nuclear Engineering', 'Nuclear Physics', 'Mechanical Engineering'], n: 10, name: 'Fit it while the reactor runs', say: 'The old one comes out and the new one goes in, and there must not be a moment in between.', label: 'Fitting the sphere', to: 'end:better' } },
    ends: {
      saved: { good: true, text: 'The new sphere is in. The reactor has changed its note slightly, and the old sphere is a paperweight in Engineering.', gain: { stability: 40, think: ['The reactor is safe', 9, 72], authority: 6 } },
      better: { good: true, text: 'The sphere they made is better than the one it replaced. The reactor runs so quietly that three people have been down to see whether it is on.', gain: { stability: 40, boon: 'sphere', think: ['We made the heart of the ship', 12, 96], authority: 8 } },
      late: { good: false, text: 'The sphere came apart in the small hours. So did most of what was round it.', gain: { reactor: true } } } },
  { id: 'mould', kind: 'urgent', title: 'The blue mould', from: 'provisions', room: 'hydroponics', days: 6,
    text: 'There is a blue mould in the hydroponics trays. {who} thought it was pretty, and then came back an hour later. At this rate it will have every plant aboard in six days.',
    reward: 'The crops survive.', stakes: 'Every plant aboard dies.', takes: 'Three steps.', start: 'name',
    steps: {
      name: { t: 'work', room: 'genlab', dept: 'science', skills: ['Microbiology', 'Chemistry', 'Botany'], n: 7, name: 'Find out what it is', say: 'It has to have a weakness. Everything does, if it is asked in the right way.', label: 'Studying the blue mould', done: 'It is a mould that eats moulds, and it has run out. It dislikes copper, darkness and being sung to.', to: 'cure' },
      cure: { t: 'choose', name: 'Choose a cure', say: 'There are three things it dislikes, and time for one of them.', options: [
        { label: 'Dose the trays with copper', hint: 'Certain, and slow. Costs parts, and somebody has to paint every leaf.', cost: { parts: 25 }, to: 'paint' },
        { label: 'Turn off the lights and burn the worst', hint: 'Quick and certain. A good part of the crop goes with it.', to: 'end:burnt', ok: ['Hydroponics was dark for a night, and something in there complained about it.'] },
        { label: 'Sing to it', hint: 'Free, and quick if it works. If not, there is still the copper.', skills: ['Ritualism', 'Performance', 'Biomancy'], hard: 0.1, to: 'end:sung', or: 'paint', ok: ['It listened to two verses and withdrew.'], no: ['It appears to have enjoyed it. There is more of it now.'] }] },
      paint: { t: 'work', room: 'hydroponics', dept: 'provisions', skills: ['Botany', 'Chemistry'], n: 10, name: 'Treat every tray', say: 'Both sides of every leaf, with a small brush.', label: 'Painting leaves with copper', to: 'end:clean' } },
    ends: {
      clean: { good: true, text: 'The mould has gone. The lettuces are faintly metallic, and rather handsome.', gain: { trays: 25, think: ['The crops were saved', 7, 60] } },
      sung: { good: true, text: 'The mould has moved into one jar, by itself, and has been given a shelf. The trays have never looked better.', gain: { trays: 45, find: ['plant'], think: ['The crops were saved', 9, 72] } },
      burnt: { good: true, text: 'The mould is gone and so is a good part of dinner. What is left is healthy.', gain: { trays: -35, res: { crops: -30 }, think: ['The smell of burnt lettuce', -3, 36] } },
      late: { good: false, text: 'The mould has reached the last tray. Everything in Hydroponics is a beautiful, even blue.', gain: { trays: -90, res: { crops: -160 }, think: ['Everything green has died', -11, 96], stress: 7 } } } },
  { id: 'mountain', kind: 'urgent', title: 'A rock with our name on it', from: 'command', room: 'bridge', days: 6,
    text: '{who} has done the sum four times. A mountain from the Broken Rosary will arrive in six days, in the place where the ship will be. It is not going very fast. It does not need to.',
    reward: 'The ship survives. A mountain could be useful, if it were asked properly.', stakes: 'It hits the ship, in several places.', takes: 'Two or three steps.', start: 'how',
    steps: {
      how: { t: 'choose', name: 'Decide what to do about it', say: 'Either it moves or the ship does.', options: [
        { label: 'Move the ship', hint: 'It takes a great deal of star fuel, and nobody leaves the ship.', to: 'burn' },
        { label: 'Break it up', hint: 'Two flights to the Rosary with charges, and the metal comes home.', to: 'charges' },
        { label: 'Take charge of it', hint: 'Two flights to fit motors to it, then steer it by hand. If it works, it can go ahead of the ship and take the knocks.', cost: { parts: 40 }, to: 'motors' }] },
      burn: { t: 'give', res: { fuel: 230 }, name: 'Put fuel aside for the burn', say: 'It can be saved up over a few days. Whatever is put aside is no use to the reactor.', done: 'The ship moved six kilometres to the left. Several people fell out of bed.', to: 'end:moved' },
      charges: { t: 'fly', site: 'rosary', n: 2, each: { res: { ore: 25 } }, name: 'Set charges on it', say: 'Two trips: one for each end of it.', done: 'It came apart without a sound, as everything does out there.', to: 'end:broken' },
      motors: { t: 'fly', site: 'rosary', n: 2, name: 'Fit motors to it', say: 'One flight for each side, or it will only go round.', done: 'It has motors, and a rope, and somebody has painted a face on it.', to: 'steer' },
      steer: { t: 'work', room: 'bridge', dept: 'command', skills: ['Astrogation', 'Navigation', 'Spacecraft Piloting'], n: 8, name: 'Steer it from the bridge', say: 'It answers about a minute late, like an uncle.', label: 'Steering the mountain', to: 'end:tamed' } },
    ends: {
      moved: { good: true, text: 'The mountain went by a kilometre off, turning slowly. Everybody who could get to a window waved.', gain: { think: ['We watched it go by', 7, 60], authority: 5 } },
      broken: { good: true, text: 'What was a mountain is now gravel, some of it on the hangar floor.', gain: { res: { ore: 40 }, think: ['We blew up a mountain', 10, 72], authority: 6 } },
      tamed: { good: true, text: 'The mountain has taken up its place ahead of the ship. It has been given a name and a small light.', gain: { boon: 'shield', think: ['We have a mountain', 12, 96], authority: 8 } },
      late: { good: false, text: 'It was exactly where the sum said that it would be.', gain: { breaches: 3, hull: -26, breaks: 5, stress: 8, think: ['A mountain hit the ship', -9, 72] } } } },

  // --- other ships -------------------------------------------------------------------------------
  { id: 'toll', kind: 'barter', title: 'A toll', from: 'the *Unquestionable Authority*', tone: 'hostile', room: 'comms', days: 7, again: true, early: true,
    text: 'A large grey ship has stopped alongside and announced that this is its orbit. There is a toll for using it: star fuel, and an apology. There seem to be guns. They have been painted on.',
    reward: 'Peace and quiet, or the pleasure of saying no.', takes: 'One step, or two.', start: 'answer',
    steps: {
      answer: { t: 'choose', name: 'Answer them', say: 'They have asked for a reply in triplicate.', options: [
        { label: 'Pay the toll', hint: 'It goes in instalments. They give receipts.', to: 'pay' },
        { label: 'Dispute the figure', hint: 'They may turn out to be more lonely than they are grey.', skills: ['Negotiation', 'Diplomacy', 'Lie Detection'], hard: 0.05, to: 'swap', or: 'pay', ok: ['After an hour they admitted that they have no fuel gauge, no orbit and no toll. They would like some dinner.'], no: ['The figure stands. They have underlined it.'] },
        { label: 'Refuse', hint: 'They will be very cross.', to: 'end:refused' }] },
      pay: { t: 'give', res: { fuel: 110 }, name: 'Pay the toll', say: 'They have sent across a hose and a form.', to: 'end:paid' },
      swap: { t: 'give', res: { meals: 25, garden: 10 }, name: 'Send them dinner', say: 'There are eleven of them over there, and they have been eating the paint.', to: 'end:fed' } },
    ends: {
      paid: { good: true, text: 'The *Unquestionable Authority* has withdrawn, leaving a receipt four metres long and a crate of confiscated goods that it no longer has room for.', gain: { res: { parts: 45, medical: 12 }, authority: -3 } },
      fed: { good: true, text: 'They ate everything, cried a little, and mended two machines on the way out. They have promised to be less grey.', gain: { res: { parts: 60 }, fix: 4, think: ['We made friends of them', 8, 60], authority: 4 } },
      refused: { good: null, text: 'They were very cross. They circled the ship for an hour playing a recording of a siren, and then went away to write about it.', gain: { authority: 4, stress: 2, think: ['They had painted-on guns', 4, 36] } },
      late: { good: null, text: 'They waited for an answer, and then waited pointedly, and then left. The toll has been marked as unpaid.', gain: { stress: 2 } } } },
  { id: 'soup', kind: 'barter', title: 'Your soup or your life', from: 'the *Polite Knife*', tone: 'hostile', room: 'kitchen', days: 6, again: true,
    text: 'Pirates. They have matched speed, run up a flag, and demanded all the soup aboard. When asked about valuables they said that they had plenty of those.',
    reward: 'Pirates have plenty of valuables.', takes: 'One step, or two.', start: 'answer',
    steps: {
      answer: { t: 'choose', name: 'Answer the pirates', say: 'They have given a deadline, and then asked whether it was convenient.', options: [
        { label: 'Hand over the soup', hint: 'A lot of dinners. They can go across as they are cooked.', to: 'ladle' },
        { label: 'Send somebody to recite to them', hint: 'Pirates are said to be sentimental.', skills: ['Performance', 'Persuasion', 'Deception'], hard: 0.05, to: 'end:poem', or: 'ladle', ok: ['It was the one about the lighthouse. The whole crew of pirates had to sit down.'], no: ['There was a silence, and then somebody asked again about the soup.'] },
        { label: 'Tell them there is no soup', hint: 'They cannot do anything about it. They will be hurt.', to: 'end:none' }] },
      ladle: { t: 'give', res: { meals: 45 }, name: 'Hand over the soup', say: 'They have sent their own spoons.', to: 'end:soup' } },
    ends: {
      soup: { good: true, text: 'The pirates have sent back the bowls, washed, with something valuable in each.', gain: { crates: 14, res: { parts: 30 }, think: ['We were robbed by nice people', 6, 48] } },
      poem: { good: true, text: 'They have given up piracy until at least the weekend, and left their takings behind.', gain: { crates: 18, find: ['artifact'], think: ['We talked them out of it', 9, 60], authority: 4 } },
      none: { good: null, text: 'They have written to say that they are not angry. A copy has gone to every ship within a light year, and the kitchen has been given one star.', gain: { stress: 2, think: ['One star', -3, 48] } },
      late: { good: null, text: 'The pirates ran out of patience, and then out of biscuits, and went home.', gain: {} } } },
  { id: 'mercy', kind: 'barter', title: 'The nursery ship', from: 'the *Patience of Small Hours*', tone: 'kind', room: 'medbay', days: 8, early: true,
    text: 'A nursery ship is passing with four thousand sleeping infants, nine nurses and a cough going round. They have asked, very quietly, for medicine. They have nothing to pay with but what they know.',
    reward: 'Nine nurses know a great deal.', takes: 'Two steps, one of them a flight.', start: 'boxes',
    steps: {
      boxes: { t: 'give', res: { medical: 34, tablet: 20 }, name: 'Put medicine aside for them', say: 'It can be made up a box at a time. Think about what the sick bay needs too.', done: 'The boxes are packed. Somebody has drawn a face on each of them.', gain: { think: ['We are helping somebody', 6, 60] }, to: 'meet' },
      meet: { t: 'fly', site: 'clasp', n: 1, name: 'Meet them at the Clasp', say: 'They cannot stop, but they can go slowly past the Clasp. Any flight there will do.', done: 'The boxes went across hand to hand. Nobody spoke above a whisper.', to: 'end:met' } },
    ends: {
      met: { good: true, text: 'The cough has stopped. The nurses have sent a book in nine different hands, with everything they know in it.', gain: { boon: 'herbal', recruit: 'medic', think: ['Four thousand children', 10, 96], loyal: 4 } },
      late: { good: false, text: 'The *Patience of Small Hours* has gone on without it. They thanked the ship for its time.', gain: { think: ['We were too slow to help', -6, 72] } } } },
  { id: 'inspection', kind: 'barter', title: 'A visit from the Committee', from: 'the *Committee of Visiting*', tone: 'kind', room: 'ops', days: 9,
    text: 'The Committee of Visiting goes from ship to ship, looking under things. It has prizes. It will come aboard when the place is fit to be seen, and it will know.',
    reward: 'There are prizes, and they are good ones.', takes: 'Three steps.', start: 'clean',
    steps: {
      clean: { t: 'hold', what: 'clean', hours: 40, name: 'Keep the ship clean', say: 'The whole ship, for forty hours in all. Raising the priority of Logistics will help, and so will having the worst rooms seen to.', done: 'The ship is fit to be seen. A corridor has turned out to be a different colour.', gain: { slack: -8, think: ['The place looks nice', 5, 48] }, to: 'cakes' },
      cakes: { t: 'work', room: 'kitchen', dept: 'provisions', skills: ['Cooking', 'Etiquette'], n: 7, name: 'Bake for the visitors', say: 'There are nine of them, and they do not all eat the same things, or in the same direction.', label: 'Baking for the Committee', done: 'There are nine cakes. One of them has to be served upside down.', to: 'tea' },
      tea: { t: 'choose', name: 'Receive the Committee', say: 'They are at the airlock, in gloves. Somebody has to show them round.', options: [
        { label: 'Give them the full tour', hint: 'Everything, including the drains.', skills: ['Etiquette', 'Cultural Diplomacy', 'Management'], hard: 0, to: 'end:first', or: 'end:second', ok: ['They ran a glove along the drains, looked at it, and nodded.'], no: ['They asked what the smell was, and somebody told them.'] },
        { label: 'Keep them in the Mess Hall, and keep the cake coming', hint: 'Safe. They will be happy, and they will not see enough for the first prize.', to: 'end:second' }] } },
    ends: {
      first: { good: true, text: 'First prize: a silver bucket, and everything that was in it.', gain: { crates: 16, res: { parts: 50, medical: 20 }, slack: -20, authority: 10, think: ['First prize', 12, 120] } },
      second: { good: true, text: 'A highly commended rosette, and a hamper.', gain: { res: { food: 90, medical: 8 }, slack: -10, authority: 5, think: ['Highly commended', 6, 72] } },
      late: { good: null, text: 'The Committee has gone on to the next ship. It left a card, and the card says “Oh dear”.', gain: { slack: 5 } } } },
  { id: 'wager', kind: 'barter', title: 'A small wager', from: 'the *Second Opinion*', tone: 'rude', room: 'engine', days: 8, again: true,
    text: 'The *Second Opinion* has been looking at the ship through a telescope, and laughing. It bets that nobody aboard can keep that heap in working order for three days. It has suggested a stake.',
    reward: 'Four times the stake, and the last laugh.', takes: 'Two steps.', start: 'stake',
    steps: {
      stake: { t: 'give', res: { parts: 25 }, name: 'Put up the stake', say: 'Machine parts, held in a net between the two ships where everybody can see them.', done: 'The stake is in the net. Somebody over there waved.', to: 'keep' },
      keep: { t: 'hold', what: 'sound', hours: 60, name: 'Keep the machines running', say: 'Hardly anything broken, for sixty hours in all. They are watching through the telescope.', to: 'end:won' } },
    ends: {
      won: { good: true, text: 'The net has been pulled in. The *Second Opinion* says that it was only ever joking, and has asked who does the engines.', gain: { res: { parts: 100 }, authority: 5, think: ['We won a bet', 9, 72] } },
      late: { good: false, text: 'They have taken the net home. The laughing went on for some time after the radio had been switched off.', gain: { think: ['They laughed at us', -4, 48] } } } },
  { id: 'fog', kind: 'barter', title: 'A distinguished passenger', from: 'the Embassy of Great-Aunt', tone: 'kind', room: 'common', days: 12,
    text: 'An ambassador wishes to see how people live. It is about two cubic metres of warm fog from the upper clouds of Great-Aunt, and it would like to be collected, shown round, and taken seriously.',
    reward: 'Great-Aunt has a great deal of fuel, and a long memory.', takes: 'Four steps.', start: 'room',
    steps: {
      room: { t: 'work', room: 'common', dept: 'lifesupport', skills: ['Life Support Engineering', 'Gaseous Chemistry', 'Cultural Diplomacy'], n: 7, name: 'Get the Common Room ready', say: 'It needs to be warm, and still, with nothing in it that sucks.', label: 'Making the room fit for a fog', done: 'The Common Room is now somewhere that a cloud could relax.', to: 'fetch' },
      fetch: { t: 'fly', site: 'auntie', n: 1, name: 'Collect the ambassador', say: 'Any flight to Great-Aunt will do. It will know which one is for it.', done: 'The ambassador came aboard in a jar, for form’s sake, and has been let out.', gain: { think: ['There is a fog in the Common Room', 5, 72] }, to: 'stay' },
      stay: { t: 'hold', what: 'calm', hours: 48, name: 'Give it a good impression', say: 'It feels what people feel. Keep the crew fairly calm for two days in all.', done: 'The ambassador has turned a pleasant pink.', to: 'bye' },
      bye: { t: 'choose', name: 'Say goodbye properly', say: 'It is condensing on the door, which means that it would like to go home.', options: [
        { label: 'Ask for fuel', hint: 'It is what everybody else asks for.', to: 'end:fuel' },
        { label: 'Ask for nothing', hint: 'It may be moved. It may only be damp.', skills: ['Empathy', 'Etiquette', 'Diplomacy'], hard: 0.05, to: 'end:friend', or: 'end:damp', ok: ['It hung in the doorway for a long moment, and rained slightly.'], no: ['It waited to be asked for something, and then left, puzzled.'] }] } },
    ends: {
      fuel: { good: true, text: 'A long grey tongue of cloud reached up out of Great-Aunt and filled the tanks. The hatch has been polished.', gain: { res: { fuel: 420 } } },
      friend: { good: true, text: 'Great-Aunt has let it be known that the ship is a friend of the family. Everything that flies out there will be waved through.', gain: { boon: 'rightofway', res: { fuel: 120 }, think: ['A cloud was fond of us', 8, 96] } },
      damp: { good: null, text: 'The ambassador has gone home. The Common Room is still a little damp.', gain: { res: { water: 60 } } },
      late: { good: false, text: 'The ambassador has made other arrangements, and evaporated.', gain: { authority: -3 } } } },
  { id: 'post', kind: 'barter', title: 'Three hundred years of post', from: 'the mail packet *Eventually*', tone: 'kind', room: 'loading', days: 12,
    text: 'The mail packet *Eventually* has caught up. It has been following the ship since before it left. There are eleven sacks for people aboard, or for their grandparents, and there is postage to pay.',
    reward: 'Letters from home.', takes: 'Three steps.', start: 'postage',
    steps: {
      postage: { t: 'give', res: { parts: 30, salt: 20 }, name: 'Pay the postage', say: 'Three hundred years of it, less a discount for patience.', done: 'The postage is paid. There is a stamp for it, and it is beautiful.', to: 'collect' },
      collect: { t: 'fly', site: 'crumb', n: 1, name: 'Collect the sacks from the Last Crumb', say: 'The packet will not come any further in. It says that the inner system is all traffic.', done: 'Eleven sacks are in the hangar, and people have started to sit near them.', to: 'sort' },
      sort: { t: 'work', room: 'loading', dept: 'logistics', skills: ['Logistics', 'Linguistics', 'Memory'], n: 9, name: 'Sort the post', say: 'Half of it is addressed to people who are dead, and all of it is addressed in handwriting.', label: 'Sorting the post', done: 'It is sorted. There are four letters for {who}, and one for the ship.', to: 'read' },
      read: { t: 'choose', name: 'Decide about the bad news', say: 'Some of it is bad. Some of it is three hundred years too late to be bad. The sorters would like to know what to do.', options: [
        { label: 'Hand out everything', hint: 'It is theirs. A few people will have a hard week.', to: 'end:all' },
        { label: 'Hold back the worst', hint: 'Kinder, until it comes out.', skills: ['Empathy', 'Deception', 'Lie Detection'], hard: 0.1, to: 'end:kept', or: 'end:found', ok: ['There is a locked drawer in Operations now, and one person who knows what is in it.'], no: ['It took about a day.'] }] } },
    ends: {
      all: { good: true, text: 'The ship was very quiet for an evening. Then somebody laughed at something their great-grandmother had written, and read it out.', gain: { boon: 'letters', stress: 3, think: ['A letter from home', 9, 168], loyal: 5 } },
      kept: { good: true, text: 'Everybody has a letter, and all of them are happy ones. One or two people have remarked on it.', gain: { boon: 'letters', stress: -5, think: ['A letter from home', 9, 168] } },
      found: { good: null, text: 'People have their letters, including the ones from the drawer. They would like to know what else there is in drawers.', gain: { boon: 'letters', authority: -10, loyal: -4, think: ['They hid our letters', -6, 72] } },
      late: { good: false, text: 'The *Eventually* has marked the sacks “not known at this address”, and turned round.', gain: { think: ['There was post for us', -6, 72] } } } },

  // --- somewhere to go ---------------------------------------------------------------------------
  { id: 'garden', kind: 'voyage', title: 'A garden under another sky', from: 'provisions', room: 'hydroponics', early: true,
    text: 'Nobody aboard has ever planted anything that did not have a lid on it. {who} would like to put a few rows of beans into the ground on Marrow, and see what the ground says.',
    reward: 'Seed that grows faster, or somewhere to think about.', takes: 'Four steps, over a week or so.', start: 'sow',
    steps: {
      sow: { t: 'fly', site: 'marrow', n: 1, name: 'Plant a few rows on Marrow', say: 'A landing party, a spade, and a tray of beans.', done: 'Four rows of beans are in the ground, with a string round them and a small sign.', gain: { think: ['We have planted something down there', 6, 72] }, to: 'grow' },
      grow: { t: 'wait', hours: 72, name: 'Leave it alone', say: 'Three days. {who} has asked twice whether anybody can see it from the dome.', done: 'By now either there are beans or there are not.', to: 'look' },
      look: { t: 'fly', site: 'marrow', n: 1, name: 'Go back and look', say: 'Take a basket, to be hopeful.', done: 'The beans are four metres tall and leaning towards the sea. They have pods, and the pods are warm.', to: 'which' },
      which: { t: 'choose', name: 'Decide what to do with it', say: 'Whatever is in that soil has got into the beans, and they like it.', options: [
        { label: 'Bring the seed home', hint: 'It will take some work to get it into the trays. Crops would grow faster for good.', to: 'graft' },
        { label: 'Leave it as a garden', hint: 'Nobody will eat it. Everybody will know that it is there.', to: 'end:left' }] },
      graft: { t: 'work', room: 'hydroponics', dept: 'provisions', skills: ['Botany', 'Biomancy', 'Microbiology'], n: 14, name: 'Bring the new seed on', say: 'It has to be persuaded to stop at the ceiling.', label: 'Raising Marrow beans', to: 'end:seed' } },
    ends: {
      seed: { good: true, text: 'The new seed is in every tray. It grows while people are looking at it, and stops when they mention it.', gain: { boon: 'marrowseed', res: { food: 60 }, trays: 20 } },
      left: { good: true, text: 'There is a gate now, though there is no fence. People ask to be on the Marrow flights so that they can shut it.', gain: { boon: 'ourplace', think: ['There is a garden down there', 10, 120], loyal: 4 } } } },
  { id: 'atlas', kind: 'voyage', title: 'The map is mostly blank', from: 'flight', room: 'hangar', early: true,
    text: 'The chart on the bridge has eleven worlds on it, and beside eight of them it says “?”. {who} has counted. There is a rack of probes in the hangar, and a telephone directory’s worth of sky, and {who} would like to introduce them to one another.',
    reward: 'Flights that use less star fuel.', takes: 'Two steps. It needs three probes.', start: 'look',
    steps: {
      look: { t: 'survey', n: 3, name: 'Send probes to three places', say: 'Any three will do. Tap a world on the star map and throw something at it.', done: 'Three sets of pictures have come in. Somebody has already drawn a moustache on one.', to: 'draw' },
      draw: { t: 'work', room: 'observation', dept: 'science', skills: ['Astronomy', 'Navigation', 'Astrogation'], n: 7, name: 'Draw it up properly', say: 'With currents, and shallows, and a sea serpent in the corner.', label: 'Drawing the chart', to: 'end:drawn' } },
    ends: { drawn: { good: true, text: 'It is a very fine chart. The pilots have found nine short cuts on it, and one place that they have agreed to go round.', gain: { boon: 'atlas', authority: 3, think: ['We know where we are', 6, 60] } } } },
  { id: 'shards', kind: 'project', title: 'A drawer of broken cups', from: 'science', room: 'archive', early: true,
    text: 'There is a drawer in the archive with a cup in it. It is in nine pieces, it is forty thousand years old, and it has a word on the bottom. {who} has looked at the word every day since coming aboard, and would like to know what it is. One word is no use. There would have to be others.',
    reward: 'Everybody studies a little quicker.', takes: 'Three steps, in your own time. It needs the Xenoarchaeology wing.', start: 'wing',
    steps: {
      wing: { t: 'until', what: 'digs', name: 'Fit out the Xenoarchaeology wing', say: 'It has a door, and behind the door there is a good deal of nothing. It wants shelves, a sink and somebody who minds.', done: 'The wing is open. The cup was the first thing to be put in it, in the middle of the longest shelf.', to: 'dig' },
      dig: { t: 'until', what: 'relics', name: 'Bring four old things aboard', say: 'Find a world where somebody used to live, scan the ground, and send people down with spades.', done: 'There are four things beside the cup. It looks less embarrassed.', to: 'read' },
      read: { t: 'until', what: 'words', name: 'Learn what anything is called', say: 'Three names, out of the same people’s mouths, and somebody to sit with them. Any of the peoples will do.', to: 'end:read' } },
    ends: { read: { good: true, text: 'It says “cup”. {who} laughed for some time, and then had to go and sit down.', gain: { boon: 'cup', authority: 3, think: ['It says “cup”', 9, 90] } } } },
  { id: 'theirs', kind: 'project', when: 'words', title: 'As they would have done it', from: 'engineering', room: 'workshop',
    text: '{who} has been reading the labels in the Xenoarchaeology wing, and has come back with a question. If those people were so clever, why are we still doing it our way? It was not meant as a rude question. There was a drawing with it.',
    reward: 'Machines that wear more slowly.', takes: 'Two steps. It needs a good deal of digging first.', start: 'build',
    steps: {
      build: { t: 'until', what: 'oldwork', name: 'Build something of theirs', say: 'Understand how they worked metal, or what their machines were for, and then build it into the ship.', done: 'It works. Nobody is entirely sure how it knows when to stop, but it stops.', to: 'teach' },
      teach: { t: 'work', room: 'workshop', dept: 'engineering', skills: ['Mechanical Engineering', 'Metallurgy', 'Xenoarchaeology'], n: 8, name: 'Teach everybody else', say: 'With the thing itself on the bench, and a rule that nobody is to lick it.', label: 'Explaining how the ancients did it', to: 'end:taught' } },
    ends: { taught: { good: true, text: 'The mechanics have begun to hold their spanners differently. It looks wrong, and things stay mended.', gain: { boon: 'oldhands', authority: 4, think: ['We are doing it the old way', 7, 72] } } } },
  { id: 'springjar', kind: 'voyage', far: 'hearth', title: 'Spring, in a jar', from: 'provisions', room: 'hydroponics',
    text: 'Three light years off there is a red giant called the Hearth, and round it a world that was ice until last week, by its own reckoning. Everything there grows as though it were late. {who} has looked at our lettuce, which grows as though it were Sunday, and has asked whether the ship could go and fetch some of that.',
    reward: 'Crops that grow faster.', takes: 'Three steps, round another star. It takes a jump there, and star fuel for it.', start: 'thaw',
    steps: {
      thaw: { t: 'fly', site: 'thaw', n: 1, scene: 'l-nursery', name: 'Land on First Thaw', say: 'The ship has to be at the Hearth. Then send a party down with a jar.', done: 'They have a jar of it. It has already pushed the lid off twice.', to: 'ice' },
      ice: { t: 'fly', site: 'meltwater', n: 1, name: 'Bring ice from the Meltwater', say: 'It will not drink anything from the taps. It wants the ice that it grew up with.', done: 'It has drunk the lot, and gone up a pot size.', to: 'plant' },
      plant: { t: 'work', room: 'hydroponics', dept: 'provisions', skills: ['Botany', 'Biomancy'], n: 9, name: 'Introduce it to the lettuce', say: 'A little at a time. It is excitable.', label: 'Bringing on the spring', to: 'end:spring' } },
    ends: { spring: { good: true, text: 'Every tray came into flower on the same morning. The whole ship smells of rain. The lettuce has been told that there is no hurry, and does not believe it.', gain: { boon: 'spring', res: { crops: 60 }, stress: -8, think: ['It smells like spring', 10, 96] } } } },
  { id: 'tuning', kind: 'voyage', far: 'duet', title: 'The note', from: 'engineering', room: 'engine',
    text: 'The reactor hums a note, and it is slightly flat. {who} has always known this. There is a planet with rings, round the pair of stars called the Duet, that hums the same note and gets it right. {who} would like to take the ship there, and hold the one up to the other.',
    reward: 'A reactor that gives more power.', takes: 'Three steps, round another star. It takes a jump there, and star fuel for it.', start: 'listen',
    steps: {
      listen: { t: 'fly', site: 'harp', n: 2, name: 'Fly to the Harp twice', say: 'The ship has to be at the Duet. Any flight will do, as long as somebody leaves the radio on.', done: 'There are two recordings. They are the same, except that on the second one somebody is humming along.', to: 'steady' },
      steady: { t: 'hold', what: 'reactor', hours: 30, name: 'Keep the reactor steady', say: 'It cannot learn a tune while it is being shouted at.', done: 'It has been listening. It went very quiet at the difficult part.', to: 'tune' },
      tune: { t: 'work', room: 'reactor', dept: 'engineering', skills: ['Nuclear Engineering', 'Machine Communion', 'Ship Attunement'], n: 10, name: 'Tune it', say: 'With a very small spanner.', label: 'Tuning the reactor', to: 'end:tuned' } },
    ends: { tuned: { good: true, text: 'It is in tune. Nobody had noticed that it was not, and everybody has slept properly for the first time in years.', gain: { boon: 'tuned', stability: 30, stress: -5, think: ['The ship is in tune', 8, 96] } } } },
  { id: 'comet', kind: 'voyage', title: 'Catch a comet', from: 'lifesupport', room: 'water',
    text: '{who} has been reading about ships in the old days, which kept a comet on a rope and never ran out of water. There are several thousand comets out past the last planet. Nobody seems to be using them.',
    reward: 'Water every day, for good.', takes: 'Four steps, over a week or more.', start: 'fuel',
    steps: {
      fuel: { t: 'give', res: { fuel: 130, parts: 20, lox: 24 }, name: 'Get a motor and fuel ready', say: 'A comet has to be told to come. That takes a motor, and the motor takes fuel.', done: 'The motor is ready. It has been tested in the hangar, and the hangar has been repainted.', to: 'catch' },
      catch: { t: 'fly', site: 'crumbs', n: 1, search: true, skills: ['Mining Craft Operation', 'Astronomy', 'Survival'], name: 'Choose one, and fit the motor', say: 'It should be small, clean and unattached. The first one may not suit.', miss: 'That one turned out to be mostly soot. They have marked a better one.', done: 'They have picked a good one, about the size of a village hall. It is on its way.', to: 'fall' },
      fall: { t: 'wait', hours: 84, name: 'Wait for it to arrive', say: 'It is falling inwards, gently, with its motor on. It has grown a small tail.', done: 'There is a comet outside. It has been asked to wait.', gain: { find: ['sky'] }, to: 'moor' },
      moor: { t: 'work', room: 'engine', dept: 'engineering', skills: ['EVA', 'Mechanical Engineering', 'Aerospace Engineering'], n: 14, name: 'Moor it alongside', say: 'Ropes, a hose, and a great deal of tact.', label: 'Mooring the comet', to: 'end:moored' } },
    ends: { moored: { good: true, text: 'The comet is on a rope. A hose runs from it to the tanks, and it drips.', gain: { boon: 'comet', res: { water: 250 }, think: ['We have a comet', 9, 96] } } } },
  { id: 'gilding', kind: 'voyage', title: 'Rain that gilds', from: 'science', room: 'genlab',
    text: 'It rains metal in the high country of the Widow’s Veil. {who} thinks that anything left out in it would come back with a skin that never wears. The trick is to go there, and then to come back.',
    reward: 'Machines that wear out more slowly, for good.', takes: 'Three steps, two of them dangerous.', start: 'out',
    steps: {
      out: { t: 'fly', site: 'veil', n: 1, name: 'Leave plates out in the rain', say: 'It is hot enough down there to melt lead. They should not stay to watch.', done: 'Twelve plates are lying in the rain on a mountain, and everybody is back.', to: 'rain' },
      rain: { t: 'wait', hours: 48, name: 'Let it rain', say: 'Two days should do it. The forecast is for metal.', done: 'It has rained.', to: 'in' },
      in: { t: 'fly', site: 'veil', n: 1, name: 'Fetch them in', say: 'They will be heavier than they were.', done: 'Eleven plates came back, bright as mirrors. The twelfth had been moved.', gain: { points: { chem: 2 } }, to: 'use' },
      use: { t: 'choose', name: 'Decide what to do with it', say: 'There is enough of it to do one thing properly.', options: [
        { label: 'Copy it for the machines', hint: 'A long job in the workshop. Everything aboard would wear more slowly.', to: 'copy' },
        { label: 'Put it straight on the craft and the hull', hint: 'No more work. They would be as good as new, for now.', to: 'end:plated' }] },
      copy: { t: 'work', room: 'workshop', dept: 'engineering', skills: ['Metallurgy', 'Inorganic Chemistry', 'Enchantment'], n: 16, name: 'Learn to make it', say: 'It comes off on the tools, which are now very good tools.', label: 'Gilding machine parts', to: 'end:gilt' } },
    ends: {
      gilt: { good: true, text: 'The bearings have been done, and the pumps, and one spoon. None of them will ever need doing again.', gain: { boon: 'veilsteel', fix: 6 } },
      plated: { good: true, text: 'The hull shines. It can be seen from Marrow, if there is anybody there to see it.', gain: { hull: 30, craft: 60, think: ['The ship is shining', 7, 72] } } } },
  { id: 'lifeboat', kind: 'voyage', title: 'The lifeboat that was here before us', from: 'command', room: 'comms',
    text: '{who} has picked up a distress call from the Broken Rosary. It gives this ship’s name, and it is about four hundred years old. The ship has only just arrived.',
    reward: 'An answer, and possibly charts.', takes: 'Four or five steps, with a choice.', start: 'find',
    steps: {
      find: { t: 'fly', site: 'rosary', n: 1, search: true, skills: ['Sensor Operation', 'Scavenging', 'Mining Craft Operation'], name: 'Find the lifeboat', say: 'There are a hundred thousand rocks out there, and one of them is not a rock.', miss: 'It was a rock. The signal is a little stronger, though.', done: 'It is one of the ship’s own lifeboats. The ship has all of its lifeboats. They have counted.', gain: { find: ['artifact'] }, to: 'log' },
      log: { t: 'work', room: 'archive', dept: 'science', skills: ['Cryptography', 'Data Analysis', 'Xenohistory'], n: 12, name: 'Read its log', say: 'The log is written in a cipher that somebody aboard uses for shopping lists.', label: 'Reading the lifeboat’s log', done: 'It is the log of four people who left this ship in a hurry, forty years from now. They wrote down why.', to: 'tell' },
      tell: { t: 'choose', name: 'Decide who should know', say: 'It is all quite avoidable, if everybody is told. It is also quite frightening.', options: [
        { label: 'Read it out to everybody', hint: 'They will not like it, and they will not forget that you told them.', to: 'chart', ok: ['The Mess Hall was full, and nobody ate.', { stress: 6, loyal: 7 }] },
        { label: 'Seal it, and say that it was a rock', hint: 'Calmer. It has to stay sealed.', skills: ['Deception', 'Counterintelligence', 'Discipline'], hard: 0.05, to: 'chart', or: 'chart', ok: ['It was a rock. Everybody agrees that it was a rock.', { authority: 4 }], no: ['Nobody believes that it was a rock.', { authority: -8, stress: 5 }] },
        { label: 'Burn it unread', hint: 'Then it cannot happen. That is not how it works, but it feels as though it is.', to: 'end:burnt' }] },
      chart: { t: 'fly', site: 'magistrate', n: 1, name: 'Follow the last entry', say: 'The last page gives a place, among the moons of the Magistrate, and says “sorry about the mess”.', done: 'There was a second lifeboat, empty and very tidy. The charts were on the table.', to: 'end:charts' } },
    ends: {
      charts: { good: true, text: 'The charts show every rock, shoal and current in the system, including two that have not happened yet. In the margin somebody has written “turn left here”.', gain: { boon: 'oldcharts', crates: 10, think: ['We know how it goes', 6, 96] } },
      burnt: { good: null, text: 'It burned green. {who} says that one of the names on it was easy to read.', gain: { stress: -3, authority: -2, think: ['Something was in that log', -3, 72] } } } },
  { id: 'wreck', kind: 'voyage', title: 'The wreck in the rings', from: 'logistics', room: 'cargo', days: 9, early: true,
    text: 'A cargo ship called the *Generous Margin* broke up in Quorum’s rings, a long time ago. {who} has worked out that what is left will fall into the planet in nine days. Every flight that gets there first can fill its hold.',
    reward: 'Parts and sealed pods from each flight, up to three of them.', takes: 'Up to three flights. Any are worth having.', start: 'strip',
    steps: { strip: { t: 'fly', site: 'quorum', n: 3, each: { res: { parts: 42 }, crates: 7 }, name: 'Strip the wreck', say: 'It is a long way, but the hold comes back full. Each flight counts by itself.', to: 'end:all' } },
    ends: {
      all: { good: true, text: 'The wreck is empty. The last flight brought back the ship’s bell, and it has been hung in Cargo.', gain: { find: ['artifact'], think: ['We picked it clean', 8, 72] } },
      late: { good: null, text: 'What was left of the *Generous Margin* went down into Quorum this morning, in a long bright line.', gain: { think: ['It was beautiful, going down', 3, 36] } } } },
  { id: 'summons', kind: 'voyage', title: 'A summons', from: 'security', room: 'ops',
    text: 'A summons has arrived from the direction of the Magistrate. It is addressed to the ship, and accuses it of orbiting without due care. {who} says that planets do not send letters. The letter mentions {who} by name.',
    reward: 'Right of way among the planets, if the case is won.', takes: 'Three steps, with a choice.', start: 'case',
    steps: {
      case: { t: 'work', room: 'ops', dept: 'command', skills: ['Management', 'Logistics', 'Investigation'], n: 10, name: 'Prepare a defence', say: 'Nobody aboard is a lawyer. Several people have opinions.', label: 'Preparing the defence', done: 'There is a defence. It is in a folder, and the folder is quite thick.', to: 'go' },
      go: { t: 'fly', site: 'magistrate', n: 1, name: 'Appear before the Magistrate', say: 'Wear something respectable. It weighs two thousand eight hundred Earths, and it will notice.', done: 'The landing party stood on a small moon in their best clothes and waited to be called.', to: 'plea' },
      plea: { t: 'choose', name: 'Enter a plea', say: 'The whole sky has turned to look.', options: [
        { label: 'Not guilty', hint: 'Argue it properly. It might be won.', skills: ['Diplomacy', 'Persuasion', 'Leadership'], hard: 0.1, to: 'end:won', or: 'end:fined', ok: ['The storm on the equator stopped for a moment, which is thought to be a nod.'], no: ['There was a long rumble, with a figure in it.'] },
        { label: 'Guilty, and very sorry', hint: 'There will be a fine, and that will be the end of it.', to: 'end:fined' },
        { label: 'Bring a claim against the planet', hint: 'It has been pulling at the ship for weeks. Nobody has ever tried this.', skills: ['Deception', 'Astrophysics', 'Intimidation'], hard: 0.25, to: 'end:sued', or: 'end:fined', ok: ['The rumbling stopped entirely.'], no: ['Something laughed, in the infrared.'] }] } },
    ends: {
      won: { good: true, text: 'Case dismissed. From now on the ship has right of way, and gravity has been asked to be reasonable.', gain: { boon: 'rightofway', authority: 6, think: ['We won our case', 9, 72] } },
      sued: { good: true, text: 'The Magistrate has settled. It has given right of way, and a cloud of excellent fuel, and would rather that nobody mentioned it.', gain: { boon: 'rightofway', res: { fuel: 380 }, authority: 10, think: ['We sued a planet', 13, 120] } },
      fined: { good: null, text: 'There is a fine. It was taken out of the tanks on the way home, to the exact gram.', gain: { res: { fuel: -90 }, authority: -2, points: { bio: 1 } } } } },
  { id: 'silence', kind: 'voyage', title: 'Somebody is not answering', from: 'arcana', room: 'comms',
    text: 'Every week somebody points a dish at Old Silence and hears nothing. {who} has compared the recordings. It is not the same nothing each time.',
    reward: 'Company, of a kind.', takes: 'Four steps.', start: 'listen',
    steps: {
      listen: { t: 'work', room: 'comms', dept: 'command', skills: ['Sensor Operation', 'Linguistics', 'Divination'], n: 10, name: 'Listen to it properly', say: 'Take turns with the headphones. Write down whatever is not there.', label: 'Listening to nothing', done: 'There are forty pages of it. Read quickly, they have a rhythm.', to: 'visit' },
      visit: { t: 'fly', site: 'silence', n: 1, name: 'Go and stand in it', say: 'The night on the north side is a hundred and sixty years long. There is no need to stay for all of it.', done: 'They stood on the ice with their radios off, and came back speaking softly.', gain: { find: ['sky'] }, to: 'say' },
      say: { t: 'choose', name: 'Decide what to say', say: 'Everybody who went is sure of one thing: it is waiting for somebody else to begin.', options: [
        { label: 'Say hello', hint: 'In words, from the dome, out loud.', skills: ['Linguistics', 'Empathy', 'Astral Projection'], hard: 0.05, to: 'end:hello', or: 'end:nothing', ok: ['Nothing answered. It answered at once, and warmly.'], no: ['It is possible that somebody coughed.'] },
        { label: 'Say nothing back', hint: 'It takes practice. Keep the wards up while it is done.', to: 'quiet' }] },
      quiet: { t: 'hold', what: 'wards', hours: 36, name: 'Keep the wards up, and keep quiet', say: 'Good wards for a day and a half in all, so that it knows where the ship stops.', done: 'For a second and a half nobody aboard made any noise at all.', to: 'end:hello' } },
    ends: {
      hello: { good: true, text: 'The recordings are different now. There is still nothing on them, but it is a nothing with somebody in it.', gain: { boon: 'attended', wards: 30, think: ['It knows we are here', 7, 96] } },
      nothing: { good: null, text: 'Silence. {who} thinks that it was embarrassed.', gain: { points: { bio: 1 }, think: ['We talked to nobody', -2, 36] } } } },

  // --- work to do aboard ---------------------------------------------------------------------------
  { id: 'note', kind: 'project', title: 'The note in the hull', from: 'arcana', room: 'thaumic', early: true,
    text: 'The hull has started to hum. It is a low note, a little flat, and it is loudest where nobody is standing. {who} would like to find out what it wants, before the crew begin to hum along.',
    reward: 'Stronger wards or steadier machines, depending on what is done about it.', takes: 'Three steps, with a choice.', start: 'chart',
    steps: {
      chart: { t: 'work', room: 'thaumic', dept: 'arcana', skills: ['Thaumic Detection', 'Ship Attunement', 'Divination'], n: 8, name: 'Follow it round the ship', say: 'With a tuning fork, a bucket of water, and a map.', label: 'Following the note', done: 'It goes all the way round and comes back a semitone lower. It is the bottom half of something.', to: 'way' },
      way: { t: 'choose', name: 'Decide what to do about it', say: 'It is waiting for the other half, or else it is a loose plate. Both can be true.', options: [
        { label: 'Give it the other half', hint: 'Long practice in the chamber. The wards would be the stronger for it.', to: 'sing' },
        { label: 'Find the loose plate, and tighten it', hint: 'Long work in the workshop. Everything aboard would shake less.', to: 'tighten' }] },
      sing: { t: 'work', room: 'thaumic', dept: 'arcana', skills: ['Ritualism', 'Performance', 'Warding'], n: 14, name: 'Learn the upper part', say: 'The Circle practises after dinner. Two people have been asked to mime.', label: 'Singing to the hull', to: 'end:sung' },
      tighten: { t: 'work', room: 'workshop', dept: 'engineering', skills: ['Mechanical Engineering', 'Welding', 'Machining'], n: 14, name: 'Brace the hull', say: 'It turned out to be eleven loose plates, in a chord.', label: 'Bracing the hull', to: 'end:still' } },
    ends: {
      sung: { good: true, text: 'The two halves met at about four in the morning. The lights went up slightly, and stayed up.', gain: { boon: 'hullsong', wards: 35, think: ['The ship is in tune', 8, 96] } },
      still: { good: true, text: 'It has stopped. People had grown so used to it that several of them woke up.', gain: { boon: 'stillness', fix: 5, hull: 10 } } } },
  { id: 'library', kind: 'project', title: 'A fair copy', from: 'science', room: 'archive', early: true,
    text: 'The archive is rotting. {who} found a history of the ship that now consists mainly of a smell. All of it could be copied out by hand, if somebody were willing to begin at A.',
    reward: 'A better library. People learn faster in it.', takes: 'One long job in three parts. There is no hurry.', start: 'a',
    steps: {
      a: { t: 'work', room: 'archive', dept: 'science', skills: ['Memory', 'Linguistics', 'Xenohistory'], n: 11, name: 'Copy A to H', say: 'Accounts, Agriculture, Alarming Noises, Alchemy.', label: 'Copying out the archive', done: 'A to H is done. There was a recipe under F that nobody had seen for two hundred years.', gain: { res: { food: 30 }, think: ['They found the old recipes', 5, 60] }, to: 'b' },
      b: { t: 'work', room: 'archive', dept: 'science', skills: ['Memory', 'Linguistics', 'Xenohistory'], n: 11, name: 'Copy I to R', say: 'Ice, Incidents, Kites, Law, Lost Property.', label: 'Copying out the archive', done: 'I to R is done. Lost Property gave directions, and they were right.', gain: { crates: 8, points: { chem: 1 } }, to: 'c' },
      c: { t: 'work', room: 'archive', dept: 'science', skills: ['Memory', 'Linguistics', 'Xenohistory'], n: 11, name: 'Copy S to Z', say: 'Songs, Soup, Structural Failure, Things We Do Not Discuss.', label: 'Copying out the archive', to: 'end:done' } },
    ends: { done: { good: true, text: 'The fair copy is finished, and has been bound in an old curtain. The last page says “see A”.', gain: { boon: 'library', think: ['The library is mended', 7, 96] } } } },
  { id: 'egg', kind: 'project', title: 'The egg in the loading dock', from: 'logistics', room: 'loading', early: true,
    text: 'There was an egg in the last crate. It is the size of an armchair, it is warm, and it was not on the manifest. {who} has put a blanket over it, and says that it leans towards people who are talking.',
    reward: 'It depends what is in it.', takes: 'Three or four steps, with a choice.', start: 'warm',
    steps: {
      warm: { t: 'hold', what: 'power', hours: 48, name: 'Keep it warm', say: 'It is plugged in. Keep the batteries reasonably full for two days in all.', done: 'It has begun to tap from the inside, politely, and to wait for an answer.', to: 'what' },
      what: { t: 'choose', name: 'Decide about the egg', say: 'It will hatch by the end of the week. There are three schools of thought.', options: [
        { label: 'Hatch it, and bring it up', hint: 'Work for the Xenobiology Laboratory. It might be a friend.', to: 'raise' },
        { label: 'Take it to Marrow, and let it go', hint: 'One flight. It would have a sea.', to: 'release' },
        { label: 'Ask the kitchen', hint: 'A very great many omelettes. Not everybody would forgive it.', to: 'end:eaten' }] },
      raise: { t: 'work', room: 'xenolab', dept: 'science', skills: ['Zoology', 'Animal Handling', 'Empathy'], n: 12, name: 'Bring it up', say: 'It has hatched. It has six legs, no eyes, and a preference.', label: 'Bringing up the hatchling', to: 'end:raised' },
      release: { t: 'fly', site: 'marrow', n: 1, name: 'Take it down to Marrow', say: 'It should go in the back, with the blanket.', to: 'end:free' } },
    ends: {
      raised: { good: true, text: 'It has the run of the ship. It cannot see, but it always knows who has had a bad day, and goes and sits on them.', gain: { boon: 'hatchling', points: { bio: 2 }, think: ['The hatchling sat on me', 9, 96] } },
      free: { good: true, text: 'It hatched on the beach, walked into the water and came back twice to be sure. Something has been leaving fish on the landing ground.', gain: { res: { food: 130 }, find: ['creature'], think: ['We let it go', 8, 96] } },
      eaten: { good: null, text: 'It made a hundred and ten breakfasts. Some people had two. Some people have stopped speaking to the kitchen.', gain: { res: { meals: 40, food: 110 }, stress: 4, loyal: -3, think: ['It was tapping', -7, 96] } } } },
  { id: 'engine', kind: 'project', title: 'The second engine', from: 'engineering', room: 'engine',
    text: 'There is a second engine behind the first. It is on the plans, under a note that says “not yet”. {who} has oiled the door, and would like to know whether it is yet.',
    reward: 'An engine that needs less fuel.', takes: 'Four steps. It takes a lot of parts.', start: 'parts',
    steps: {
      parts: { t: 'give', res: { parts: 70, ore: 40 }, name: 'Put parts and ore aside', say: 'A little at a time will do. It has waited for a hundred and ninety years.', done: 'Everything on the list has been found, apart from one item that nobody can pronounce.', to: 'build' },
      build: { t: 'work', room: 'engine', dept: 'engineering', skills: ['Aerospace Engineering', 'Mechanical Engineering', 'Machine Communion'], n: 18, name: 'Put it back together', say: 'It was taken apart by somebody careful, who numbered the pieces and then hid the list.', label: 'Rebuilding the second engine', done: 'It is all there. It is warm to the touch, though nobody has lit it.', gain: { think: ['The second engine is ready', 5, 48] }, to: 'light' },
      light: { t: 'choose', name: 'Light it', say: 'The note on the plans still says “not yet”. The ink is wet.', options: [
        { label: 'Light it now', hint: 'It will work, or it will make a mess of the engine room.', skills: ['Aerospace Engineering', 'Nuclear Physics', 'Machine Communion'], hard: 0, to: 'end:lit', or: 'mend', ok: ['It started on the first pull.'], no: ['It coughed, and four machines were thrown across the room.', { breaks: 4, hurt: 1 }] },
        { label: 'Ask it first', hint: 'Keep the reactor steady for two days in all, and let it make up its mind.', to: 'steady' }] },
      mend: { t: 'work', room: 'engine', dept: 'engineering', skills: ['Mechanical Engineering', 'Welding'], n: 8, name: 'Clear up, and try again', say: 'It is thought to have been nervous.', label: 'Mending the second engine', to: 'end:lit' },
      steady: { t: 'hold', what: 'reactor', hours: 48, name: 'Keep the reactor steady', say: 'It is listening to the first engine, to hear whether it is happy here.', done: 'It lit itself at breakfast.', to: 'end:lit' } },
    ends: { lit: { good: true, text: 'The second engine is running, very quietly, next to the first. The note on the plans now says “good”.', gain: { boon: 'secondheart', authority: 4, think: ['It was yet', 8, 72] } } } },
];
export const QUEST = Object.fromEntries([...QUESTS, ...SAGA_QUESTS].map((q) => [q.id, q]));
