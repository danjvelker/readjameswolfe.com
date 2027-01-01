// What can be done about each trouble and each risky scene: who is sent, to do what, and what it takes. The
// text finishes the sentence “Send somebody to ...”, and says plainly what they will do. One to a line:
//   kind: what they will do [Skill, Skill] {store n}
// The kinds are in WAYS, in data/troubles.js: they give the temperament that helps, the lines for how it went, and the skills if none are
// listed. `clown` needs a janitor, and works far more often than it should. {a} {b} {c} are the people in it,
// {s} the creature, {x} the relic.
const TEXT = `
= customs
deal: agree a fair duty on one box of filters [Negotiation, Bartering]
talk: ask {a} what the forms are really about [Empathy, Diplomacy]
order: fill in the form properly, in triplicate [Management, Logistics]
clown: declare forty rubber ducks, one at a time
= embargo
deal: swap some spare parts for the salt [Bartering, Trade] {parts 5}
talk: ask Cargo what the kitchen did to offend them [Diplomacy, De-escalation]
order: go through the stores list with them, and get the salt released [Logistics, Management]
bluff: arrive as the ambassador of the North [Deception, Etiquette]
clown: smuggle the salt out in their trousers
= raid
look: check the trolley against the stores list [Investigation, Logistics]
order: take the trolley back, and lock the shelves [Management, Command]
stare: stand in the doorway until the trolley is empty
deal: buy the things back before they leave [Bartering, Negotiation] {parts 5}
guard: search the trolleys
= microwave
talk: hear both sides about the fish [Diplomacy, De-escalation]
fix: strip the microwave down and get the smell out [Electronics, Electrical Engineering]
friend: take {a} for a walk until the fish is forgotten
clown: give the fish a state funeral
= king
talk: ask {a} what Cargo wants, crown or no crown [Diplomacy, Negotiation]
order: thank the king, and hand out the afternoon’s work [Leadership, Management]
bluff: bring a very grand letter of recognition [Deception, Etiquette]
rite: perform the coronation properly, so that it can be over [Ritualism]
clown: turn up as the rival king
= speeding
fix: cut the forklift’s power from the charging point [Electrical Engineering, Mechanical Engineering]
rescue: jump on and pull the key out [Acrobatics, Endurance]
watch: walk ahead with a flag, and keep the aisle clear [Observation, Logistics]
order: take {a} off the forklift, and off the rota [Command, Leadership]
clown: challenge {a} to a race, on a mop
= ticking
fix: open the box and take out whatever is ticking [Electronics, Electrical Engineering]
rescue: carry it to the airlock, quickly [Endurance, Running]
look: work out what it is before anybody touches it [Investigation, Forensics]
magic: put a ward round it, and let it go off inside [Barrier Weaving, Warding]
guard: clear the bay, and arrest the seller
= overreach
fix: put the core back to the settings in the manual [Nuclear Engineering, Thermodynamics]
science: go through the paper with {a}, and find the mistake in it [Nuclear Physics, Physics]
order: send {a} back to their own laboratory [Command, Leadership]
magic: ask the core which of them it would rather have [Machine Communion, Technomancy]
= overwater
science: test the flask before any of it goes near the inlet [Chemistry, Chemical Engineering]
fix: shut the inlet, and flush the pipe [Life Support Engineering, Mechanical Engineering]
talk: persuade {a} to try it on one bucket first [Diplomacy, Persuasion]
order: remind {a} whose water plant it is [Command, Management]
= unqualified
heal: dress the hand themselves, in the corridor [Emergency Medicine, Medicine] {medical 2}
talk: remind {a} what the bay is for [Empathy, De-escalation]
order: put up one queue, for everybody [Management, Leadership]
friend: sit with {b} while they wait
= mob
talk: get one person from each side to sit at a table [De-escalation, Diplomacy]
science: explain the work through the door, in short words [Teaching, Linguistics]
order: send the corridor back to work, and open the door [Leadership, Command]
guard: take away the pipe, and stand at the door
clown: queue for the tour, with a ticket and an ice cream
= peer
science: repeat the experiment, and settle who is right [Chemistry, Data Analysis]
talk: get each of them to say one good thing about the paper [Diplomacy, De-escalation]
order: move {b}’s samples to a locked fridge [Management, Logistics]
friend: take {b} out for a drink before they reach the samples
= sabotage
science: test every jar, and put the right labels back [Chemistry, Zoology]
look: go through the laboratory book, and find what else was moved [Investigation, Forensics]
talk: ask {a} what the other laboratory did to them [Empathy, De-escalation]
guard: catch {a} in the act
= trial
heal: give {b} something to bring them round [Medicine, Emergency Medicine] {medical 2}
science: work out what was in the syringe, and make the antidote [Pharmacology, Organic Chemistry]
look: read {b} the form that they signed, slowly [Investigation, Lie Detection]
magic: call {b}’s hearing back out of the colours [Restoration, Biomancy]
= seminar
talk: get {a} to take one question from the back [Diplomacy, Etiquette]
science: explain the subject to {c} beforehand [Teaching]
friend: sit at the back with {c}
clown: take notes, out loud, with sound effects
= soupvoice
friend: sit {a} down, and take the spoon
heal: check {a} for a fever, and get them some sleep [Medicine, Empathy] {medical 2}
cook: take over the pot, and finish the soup [Cooking]
science: find out what has got into the soup [Microbiology, Organic Chemistry]
clown: argue with the soup on {a}’s side
= cleaver
talk: talk {a} into putting the cleaver down [De-escalation, Empathy]
cook: make the dish again, less dry [Cooking] {food 6}
stare: stand between the two of them
rescue: get {b} out through the back of the cold store [Acrobatics, Endurance]
clown: eat the whole plate, in one, with tears of joy
= beige
cook: bring back one proper dinner, with pepper in it [Cooking] {food 6}
friend: get {a} to say what happened to Thursday
talk: ask {a} how long they have been this tired [Empathy, De-escalation]
clown: hold a colourful protest, with a pepper
= knives
look: find the tenth knife [Investigation, Observation]
talk: talk {a} into unlocking the door [De-escalation, Persuasion]
rescue: go in through the vent, and turn off the stove [Acrobatics, Endurance]
fix: take the door off its hinges [Mechanical Engineering, Machining]
= pantrylight
friend: sit on the floor with {a}, and share the spoon
talk: ask {a} what they are really hungry for [Empathy, De-escalation]
heal: walk {a} to the medical bay [Medicine, Emergency Medicine] {medical 2}
cook: make {a} a proper meal, at a table [Cooking] {food 6}
= queue
cook: make one more plate [Cooking] {food 6}
talk: work out who was first, fern and all [Diplomacy, De-escalation]
order: hand out numbers [Management, Leadership]
clown: juggle the plate, so that nobody can be sure who has it
= vigil
heal: get {a} away from the core, and check the dose [Emergency Medicine, Medicine] {medical 2}
talk: talk {a} into putting the glove back on [De-escalation, Empathy]
rite: finish the vigil with {a}, and lead them out [Ritualism, Meditation]
fix: lower the rods until the core is dull [Nuclear Engineering, Thermodynamics]
friend: stand next to {a}, and take the bare hand
= hymn
fix: set the valves back by the gauge [Thermodynamics, Mechanical Engineering]
magic: find the note that the coolant wants [Machine Communion, Ship Attunement]
science: work out the resonance, and damp it [Physics, Nuclear Physics]
clown: join in, half a tone out
= offering
look: test the shelf for radiation, and then the sandwich [Nuclear Physics, Sensor Operation]
rite: move the shelf behind the line, with some ceremony [Ritualism]
talk: agree what may be offered, and what may not [Diplomacy, Negotiation]
clown: eat the offering
= seam
fix: weld a plate over the seam [Welding, Metallurgy]
rescue: go outside, and seal it from the other side [EVA, Endurance]
magic: weave a barrier across the gap [Barrier Weaving, Warding]
science: spray the seam with argon foam, and freeze it shut [Gaseous Chemistry, Chemical Engineering]
= filters
fix: strip the filter banks, and scrub them [Life Support Engineering, Mechanical Engineering]
science: find what kills it, and gas it [Microbiology, Gaseous Chemistry]
rescue: crawl in with a bucket, and pull it out by hand [Endurance, Acrobatics]
magic: persuade it to grow somewhere else [Biomancy, Spellcraft]
= rot
science: cut a sample, and find the right spray [Botany, Microbiology]
fix: pull the bad trays, and burn them [Life Support Engineering, Mechanical Engineering]
magic: breathe some life back into the row [Biomancy, Restoration]
rite: say sorry to the first leaf [Ritualism, Meditation]
= wiring
fix: cut the power, and rewire the panel [Electrical Engineering, Electronics]
rescue: open the wall and put it out with a blanket [Endurance, Acrobatics]
magic: ask the ship which wire it is [Machine Communion, Technomancy]
science: flood the wall with argon, so that nothing can burn [Gaseous Chemistry, Chemistry]
= fallingasleep
watch: take over the dials [Observation, Concentration]
fix: bring the needle back by hand [Nuclear Engineering, Thermodynamics, Life Support Engineering]
friend: wake {a} gently, and walk them to bed
clown: wake {a} up, with a horn
= airlock
rescue: go out on a line, and bring {a} in [EVA, Endurance]
talk: keep {a} talking on the radio [De-escalation, Empathy]
friend: get on the radio, and say something that only a friend would know
fix: fly a tug round behind them [Spacecraft Piloting, Robotics]
= press2
fix: cut the power to the press [Electrical Engineering, Mechanical Engineering]
rescue: pull {a} clear, sleeve or no sleeve [Endurance, Acrobatics]
heal: free the arm, and see to it [Emergency Medicine, Medicine] {medical 2}
magic: ask the press to let go [Machine Communion, Technomancy]
= siege
friend: sit on the other side of the mattress
talk: go through the list with {a}, and agree with some of it [Empathy, De-escalation]
fix: take the door off, quietly [Mechanical Engineering, Machining]
clown: slide funny drawings under the door
= rumour
order: call everybody together, and tell them what is known [Leadership, Command]
look: find out who said it first [Investigation, Lie Detection]
science: show them the course on the chart [Navigation, Astronomy]
bluff: spread a much better rumour [Deception, Persuasion]
clown: arrive with luggage, dressed as the destination
= duel
talk: find out what the insult was, and get an apology for it [De-escalation, Diplomacy]
order: referee it, with wooden swords [Leadership, Blades]
friend: be {a}’s second, and lose the blades
guard: take the blades away
clown: swap the blades for breadsticks
= ghostbed
rite: tuck it in properly, and say goodnight [Ritualism, Meditation]
science: fill the bunk with argon, which it cannot abide [Gaseous Chemistry, Chemistry]
look: find out who used to sleep there [Investigation, Xenohistory]
friend: lead {a} away from the bed
= circle2
magic: close the gap in the chalk, and send it home [Warding, Countermagic, Ritualism]
science: pump argon into the room until it lets go [Gaseous Chemistry, Chemistry]
rescue: pull {b} out by the collar [Endurance, Acrobatics]
bluff: answer its question, with a lie [Deception]
clown: bore it with riddles
= restless
beast: sit with {s} until it eats [Animal Handling, Zoology]
heal: examine {s}, from outside the glass [Xenomedicine, Medicine] {medical 2}
science: work out what it ate where it came from [Zoology, Microbiology]
fix: put a stronger lid on [Mechanical Engineering, Welding]
= fever
heal: put {a} to bed, and treat the cough [Medicine, Emergency Medicine] {medical 2}
science: grow a sample, and find out what it is [Microbiology, Pharmacology]
order: keep everybody from that table apart for a day [Management, Leadership]
magic: draw the fever out [Restoration, Biomancy]
= fivequeens
look: count the queens, in front of everybody [Investigation, Observation]
deal: buy {b}’s things back for them [Bartering, Negotiation] {parts 5}
talk: persuade {a} to give back everything but the hat [Persuasion, Diplomacy]
clown: play {a} for the lot, with a deck of their own
= patrolman
talk: calm {a} down, and let {b} go [De-escalation, Diplomacy]
order: relieve {a} for the day [Command, Leadership]
heal: say, as a medical fact, that it is a bad knee [Medicine, Anatomy]
friend: stand next to {b} until it is over
clown: walk past, extremely suspiciously
= mutter
talk: ask {a} what they would like to be asked [Empathy, Diplomacy]
deal: buy the wall, string and all [Negotiation, Bartering] {parts 5}
look: find out how much of it is true [Investigation, Lie Detection]
friend: help {a} take the wall down
= homesick
friend: wait at the window with {a}
talk: ask them all about where they are from [Empathy, De-escalation]
rite: hold a proper goodbye to the old place [Ritualism, Meditation]
order: give everybody at the window a part in the evening’s work [Leadership, Management]
clown: unpack the bags, and wear everything in them
= shaking
fix: bring the port drive back into step [Mechanical Engineering, Aerospace Engineering]
science: find the frequency, and cancel it out [Physics, Thermodynamics]
magic: feed the drive bottled starlight, until it is happy [Arcanotechnology, Technomancy, Spellcraft]
watch: call out the gauges while the others tighten the bolts [Observation, Concentration]
= notspeaking
talk: get both rooms to one table [Diplomacy, De-escalation]
order: go through both bills, and cancel them [Management, Logistics]
deal: buy each side its own set of spanners [Bartering, Trade] {parts 5}
clown: move the tape a metre a day, until nobody has a corridor
= greenfog
science: work out what it is, and what turns it back into a liquid [Chemistry, Inorganic Chemistry]
fix: shut the vents, and pump the wing out [Life Support Engineering, Mechanical Engineering]
heal: treat {b}, who has breathed it [Medicine, Emergency Medicine] {medical 2}
magic: ask it to gather itself up again [Etheric Chemistry, Countermagic]
= prize
talk: get them to share the prize [Diplomacy, De-escalation]
look: find out who announced it [Investigation, Lie Detection]
order: say that the prize has been put off for a year [Leadership, Management]
clown: win it
= lockout
deal: go through the list of demands, line by line [Negotiation, Bartering] {parts 5}
fix: cut the doors open from the outside [Welding, Mechanical Engineering]
talk: talk to {b} through the gap, about the first page only [De-escalation, Diplomacy]
guard: break it up
clown: get them laughing, from inside a delivery crate
= stocktake
order: give everybody a shelf, and a list [Logistics, Management]
look: find out what the extra pod is [Appraisal, Investigation]
talk: ask them to explain the system, and write it down [Empathy, Diplomacy]
clown: put everything back in order of colour
= knife
friend: sit down next to {a}, and ask
talk: get {a} to say what {b} did [De-escalation, Empathy]
stare: stand by {b}’s bunk all night
look: find out why, before bedtime [Investigation, Observation]
guard: take {a}, and the knife, to the brig
= murderer
look: go over the chart, and over the evidence [Investigation, Forensics]
watch: follow {a}, at a distance [Observation, Stealth]
stare: walk {b} home instead
talk: get {a} to say it out loud [Interrogation, Lie Detection]
guard: arrest {a}
= loudnight
fix: find what is really rattling [Mechanical Engineering, Life Support Engineering]
heal: look up the snorer’s nose [Medicine, Anatomy]
talk: get the two rooms to swap the worst of them [Diplomacy, Negotiation]
clown: conduct the snoring, as an orchestra
= overgrown
science: find a spray that it does not like [Botany, Organic Chemistry]
rescue: climb up, and cut {b} down [Endurance, Acrobatics]
magic: talk it back into its tray [Biomancy, Animal Handling]
fix: turn off its lamps, and its water [Life Support Engineering, Electrical Engineering]
= thinair
fix: find the valve, and open it [Life Support Engineering, Mechanical Engineering]
science: test the air, room by room [Gaseous Chemistry, Chemistry]
heal: get oxygen to whoever is on the floor [Emergency Medicine, Medicine] {medical 2}
rescue: drag the two of them out [Endurance, EVA]
= wrongway
fix: take the helm, and turn the ship by hand [Navigation, Spacecraft Piloting, Starship Command]
science: work out where these stars are [Astronomy, Astrophysics, Astrogation]
magic: ask the ship where it thinks that it is going [Ship Attunement, Machine Communion]
look: find out who asked the helm so nicely [Investigation, Data Analysis]
= memoranda
order: approve every form at once [Management, Command]
fix: unplug the printer [Electronics, Electrical Engineering]
talk: ask what {a} is afraid will happen without the forms [Empathy, Diplomacy]
clown: fold every form into a duck
= ward9
heal: treat the rash, and everybody who has it [Medicine, Emergency Medicine] {medical 2}
science: find out what it is, under a microscope [Microbiology, Xenomedicine]
order: keep the bay shut, and pass the soup in [Leadership, Management]
magic: draw the map out through the skin [Restoration, Countermagic]
= fuelline
fix: clamp the fuel line [Aerospace Engineering, Mechanical Engineering]
science: cover the puddle in argon, so that it cannot burn [Gaseous Chemistry, Chemistry]
rescue: shovel it into a drum, and run [Endurance, Running]
magic: turn the glow back into plain starlight [Etheric Chemistry, Spellcraft, Technomancy]
= noseart
talk: get them to agree on a hat [Diplomacy, De-escalation]
fix: sand it off, and start from grey [Fabrication, Machining]
friend: ask {a} about the aunt
clown: paint a third one
= blueflask
science: cool the flask, and work out what is in it [Chemistry, Inorganic Chemistry]
fix: put it in the fume cupboard, and shut the glass [Chemical Engineering, Mechanical Engineering]
watch: call out how far it has walked [Observation, Concentration]
magic: ask it to settle [Etheric Chemistry, Countermagic]
= volatile
science: stop the reaction, with something cold [Chemistry, Thermodynamics]
fix: cut the power to the burner [Electrical Engineering, Electronics]
order: make {a} wear the goggles [Management, Leadership]
= twoliquids
science: look it up, and pour it in the right order [Chemistry, Inorganic Chemistry]
talk: get both of them to put the jugs down [De-escalation, Diplomacy]
watch: stand by with a bucket of sand [Observation, Concentration]
clown: drink something clear, and pretend
= swapped
look: find out who moved the scales [Investigation, Observation]
order: chalk an outline round the place where they live [Management, Logistics]
talk: let each of them say it once, and no more [De-escalation, Diplomacy]
clown: weigh everybody in the room
= cellwatch
beast: keep {s} calm while the clamps go back on [Animal Handling, Zoology]
fix: bolt the vessel shut [Mechanical Engineering, Machining]
science: say what {s} does when it is let out [Zoology, Microbiology]
clown: distract {s}, with a puppet
= comb
beast: brush {s} themselves, and let both of them watch [Animal Handling, Zoology]
order: write the rota again, in ink [Management, Logistics]
talk: ask why it matters so much to them [Empathy, De-escalation]
clown: ask to be brushed
= spoonorgod
science: date the thing, and look for soup [Xenoarchaeology, Appraisal]
talk: get them to write both on the label [Diplomacy, De-escalation]
magic: hold it, and see whether anybody answers [Divination, Thaumic Detection]
clown: eat custard with it
= artifactwarm
science: find out what {x} is made of [Xenoarchaeology, Appraisal]
magic: draw off whatever is making it warm [Countermagic, Thaumic Detection]
order: make {a} put the gloves on [Management, Leadership]
= silence
order: give each of them a different corner [Management, Leadership]
talk: agree what counts as a noise [Diplomacy, De-escalation]
friend: take {b} somewhere they can read aloud
clown: be quiet, as loudly as possible
= smallcircle
magic: close the circle before anything comes through [Warding, Countermagic]
science: blow argon across it, which stops the button [Gaseous Chemistry, Chemistry]
watch: hold the light, and count the turns [Observation, Concentration]
= tonic
heal: keep a finger on {a}’s pulse [Medicine, Emergency Medicine] {medical 2}
science: check the recipe, before the second spoonful [Pharmacology, Organic Chemistry]
watch: write down everything that {a} says [Observation, Memory]
clown: ask for a double
= sauce
cook: take a turn at stirring [Cooking]
fix: rig up a motor and a whisk [Mechanical Engineering, Electronics]
science: stop it splitting, with a pinch of something [Organic Chemistry, Chemistry]
clown: ask if it is ready
= knifework
fix: put a new edge on the knife [Machining, Metallurgy]
talk: get {b} to say sorry, and mean it [Diplomacy, De-escalation]
deal: find {b} a crowbar of their own [Bartering, Trade] {parts 5}
clown: open the next crate with a spoon
= seatwar
talk: ask {a} what is special about the seat [Empathy, De-escalation]
order: put names on the chairs [Management, Leadership]
fix: build another chair exactly like it [Fabrication, Machining]
clown: sit on both of them
= crossbreed
science: check what the two of them are likely to have [Botany, Microbiology]
watch: stay by the tray overnight [Observation, Concentration]
magic: bless the couple [Biomancy, Ritualism]
= press
fix: turn the press off at the wall, and clear it [Mechanical Engineering, Electrical Engineering]
rescue: hold {a} by the belt [Endurance, Acrobatics]
magic: ask the press what it wants [Machine Communion, Technomancy]
= valve
look: find the old plans, and see what it does [Investigation, Data Analysis]
fix: trace the pipe, before it is turned any further [Life Support Engineering, Mechanical Engineering]
science: test what comes out of it [Chemistry, Chemical Engineering]
clown: turn it all the way, both ways
= vatsing
fix: clear the pump under the vat [Life Support Engineering, Mechanical Engineering]
science: find out what is fermenting [Microbiology, Chemical Engineering]
magic: find out what it wants to be sung [Machine Communion, Ship Attunement]
clown: sing the other part
= spanner
look: find out whose name is under the grease [Investigation, Observation]
fix: make a second spanner just like it [Machining, Metallurgy]
talk: agree on odd days and even days [Negotiation, Diplomacy]
clown: borrow it from both of them
= robot
fix: find the off switch [Robotics, Electronics]
magic: introduce themselves, politely [Machine Communion, Technomancy]
look: read what it was built for [Data Analysis, Investigation]
clown: teach it to dance
= gauge
fix: trim the reactor until the needle comes back [Nuclear Engineering, Thermodynamics]
science: work out what the needle is measuring [Nuclear Physics, Physics]
watch: sit with the needle until morning [Observation, Concentration]
magic: ask the core if it is feeling all right [Machine Communion, Technomancy]
= bolt
fix: take the housing apart again, and find where it goes [Mechanical Engineering, Aerospace Engineering]
look: check it against the drawing [Data Analysis, Observation]
magic: hold up the bolt, and ask the engine [Machine Communion, Technomancy]
clown: put it somewhere it will be found in a year
= toll
deal: pay the toll, in biscuits [Bartering, Negotiation]
talk: ask {a} what the yellow line is for [Diplomacy, De-escalation]
order: say who may cross, and when, and put it on the wall [Management, Command]
clown: cross the line, on tiptoe, forty times
= courseargue
science: take a sighting, and work it out from the stars [Navigation, Astronomy, Astrogation]
talk: get both of them to show their working [Diplomacy, De-escalation]
order: decide on one and a half degrees [Command, Leadership]
= schedule
order: write the rota again, fairly [Management, Logistics]
talk: ask {b} what is wrong with mornings [Empathy, De-escalation]
deal: find somebody who likes the early shift [Negotiation, Bartering]
clown: do the early shift, in a nightcap
= cheat
look: work out where the ball was [Observation, Physics]
talk: get them to play that shot again [Diplomacy, De-escalation]
fix: level the table [Mechanical Engineering, Machining]
clown: swallow the ball, or seem to
= socks
look: find out whose socks they are [Investigation, Observation]
fix: mend the heater, so that things dry [Mechanical Engineering, Electrical Engineering]
talk: agree where wet things go [Diplomacy, De-escalation]
clown: do a puppet show, with the socks
= grudge
talk: sit them down, and go back to how it began [De-escalation, Empathy]
friend: take {a} aside, and hear the whole thing
order: put them on different shifts for a week [Management, Leadership]
clown: act out the old argument, playing both parts
= readaloud
magic: read the page backwards, and shut the book [Countermagic, Warding]
look: find out what the next line says, before it is said [Linguistics, Investigation]
science: put the lamp out, and the book in a jar of argon [Gaseous Chemistry, Chemistry]
= orepour
fix: drain some off, before it spills [Metallurgy, Mechanical Engineering]
order: take the bucket away from {b} [Management, Leadership]
science: work out how much it will really hold [Physics, Metallurgy]
rescue: hold the crucible steady while it is poured [Endurance, Pain Tolerance]
`;
export const ANSWERS = {};
let on = null;
for (const line of TEXT.trim().split('\n')) {
  if (line.startsWith('= ')) { ANSWERS[on = line.slice(2)] = []; continue; }
  const m = line.match(/^(\w+): ([^[{]*(?:\{[abcsx]\}[^[{]*)*)(?:\[([^\]]+)\])?\s*(?:\{(\w+) (\d+)\})?$/); if (!m) throw new Error(`An answer that cannot be read: ${line}`);
  ANSWERS[on].push({ kind: m[1], do: m[2].trim(), ...(m[3] ? { skills: m[3].split(', ') } : {}), ...(m[4] ? { cost: { [m[4]]: +m[5] } } : {}) });
}
