// What things mean, for the little notes that open when a word is tapped. One line each.
// Keys are 'kind:Name'. tests/data.test.js checks that every skill, trait, drive, need and
// interest has an entry.
const G = {}, put = (kind, rows) => { for (const l of rows.trim().split('\n')) { const i = l.indexOf(': '); G[`${kind}:${l.slice(0, i).trim()}`] = l.slice(i + 2).trim(); } };

put('skill', `
Astrophysics: How stars and their planets behave, and what they are about to do.
Nuclear Physics: What is happening inside the core, on paper.
Thermodynamics: Where the heat goes, and why it will not go anywhere else.
Mechanical Engineering: Making moving parts keep moving. Used on nearly every repair.
Electrical Engineering: Power, wiring, and which cable not to touch.
Robotics: Building machines that move, and stopping them.
Chemical Engineering: Chemistry by the tonne: water, waste and reagents.
Nuclear Engineering: Running the reactor by hand, without incident.
Aerospace Engineering: Hulls, seams, drives, and keeping the outside outside.
Life Support Engineering: Air you can breathe and water you can drink, every day.
Tactics: Winning the fight in front of you.
Strategy: Arranging not to need to.
Counterintelligence: Noticing who has been noticing things.
Logistics: The right crate in the right place, more often than not.
Navigation: Knowing where the ship is.
Astrogation: Knowing where the ship is among the stars, and where they will be.
FTL Navigation: Going faster than light, and arriving in one place. Hardly used in orbit.
Data Analysis: Finding the pattern, or admitting that there isn’t one.
Cryptography: Making messages unreadable, and the reverse.
Anomaly Analysis: Studying things that should not have happened.
Physics: How the universe behaves when it is watched.
Chemistry: What happens when things are mixed. Used in every lab.
Organic Chemistry: Chemistry with carbon in it: food, plastics, spirits, people.
Inorganic Chemistry: Chemistry with everything else in it. The xenochemists’ daily work.
Gaseous Chemistry: Keeping the air made of the right things.
Pharmacology: Turning reagents into medicine, and knowing the dose.
Microbiology: Very small living things, and what they are up to in the tanks.
Botany: Growing plants, and telling when they are sulking.
Zoology: Handling creatures, including ones that nobody has classified.
Anatomy: Knowing where everything is inside a person.
Geology: Reading rocks.
Exogeology: Reading rocks from somewhere else.
Metallurgy: Which metal, how hot, and why it cracked.
Medicine: Finding out what is wrong, and putting it right.
Surgery: Putting it right from the inside.
Xenomedicine: Medicine for people and creatures who are built differently.
Xenohistory: What other civilisations did, and how it ended.
Anthropology: Why groups of people do what they do.
Xenoarchaeology: Digging up other people’s objects, and guessing what they were for.
Linguistics: Languages: living, dead, and undecided.
Fabrication: Making parts from stock. How the ship gets its spares.
Welding: Joining metal so that it stays joined. Seals breaches.
Machining: Cutting metal to size, exactly.
Electronics: Small, delicate repairs.
Pistols: Accuracy with a sidearm.
Rifles: Accuracy at a distance.
Heavy Weapons: Using the big ones, indoors, against advice.
Marksmanship: Hitting what was aimed at, with anything.
Blades: Fighting with something sharp.
Infiltration: Being where one should not be.
Sleight of Hand: Moving small things without comment. Common among thieves and gamblers.
Acrobatics: Landing on one’s feet.
Stealth: Not being noticed.
Spacecraft Piloting: Flying the ship, or something smaller.
Mining Craft Operation: Working the salvage craft and the cargo arms.
EVA: Working outside in a suit. Hull work needs it.
Endurance: Carrying on when it hurts. Heavy lifting and long shifts.
Running: Getting there first.
Swimming: Rarely needed. Missed.
Survival: Staying alive with less than enough.
Astronomy: Watching the sky, and knowing what is new in it.
Emergency Medicine: Keeping somebody alive until a doctor arrives.
Reconnaissance: Finding out what is there before going in.
Security: Patrols, locks, and noticing the wrong sort of quiet.
Scavenging: Finding something useful in what others threw away.
Tracking: Following somebody, or something, by what it left behind.
Hunting: Tracking, with intent.
Sensor Operation: Reading the instruments on the bridge.
Appraisal: Knowing what a thing is worth.
Forensics: Working out what happened from what is left.
Investigation: Working out who did it. Makes a wrongful arrest less likely.
Observation: Noticing. Useful nearly everywhere.
Concentration: Doing one thing for a long time, properly.
Discipline: Doing it anyway. Makes people likelier to follow orders.
Mental Fortitude: Keeping hold of oneself when the walls are whispering.
Pain Tolerance: Working while hurt.
Meditation: Being still on purpose.
Intuition: Being right without knowing why.
Memory: Remembering, at length.
Lie Detection: Knowing that it wasn’t the ship that moved.
Leadership: Being followed. Wings tend to gather round whoever has it.
Persuasion: Changing minds. Cults and strikes are built on it.
Deception: Saying things that are not so, convincingly.
Intimidation: Winning an argument by standing closer.
Diplomacy: Finding a sentence that both sides can sign.
Performance: Holding a room.
Teaching: Making others better at something.
De-escalation: Ending a fight before it starts.
Animal Handling: Being trusted by creatures.
Interrogation: Asking until it is answered.
Trade: Getting a fair price, or better.
Entrepreneurship: Seeing a business in anything.
Management: Keeping other people’s work in order.
Negotiation: Agreeing on what each side gives up.
Etiquette: The right fork.
Cultural Diplomacy: Manners, between species.
Command: Giving orders that sound like orders.
Starship Command: Running a whole ship. The bridge crew’s trade.
Bartering: Swapping one thing for another, and coming away with the better one.
Empathy: Knowing how somebody feels. Calms people when they are close to breaking.
Spellcraft: Making magic do one thing, and then stop.
Ritualism: Doing it in the right order, with candles.
Warding: Drawing the lines that keep things out. The ship’s wards depend on it.
Barrier Weaving: Repairing the lines when something has leaned on them.
Enchantment: Putting magic into an object, where it will probably stay.
Divination: Asking about tomorrow. The answers are true but unhelpful.
Thaumic Detection: Feeling that there is magic in the room.
Countermagic: Making it stop. Used to banish manifestations.
Restoration: Healing by magic.
Biomancy: Persuading living things to grow differently.
Xenoalchemiosis: Changing one strange substance into another.
Astral Projection: Leaving the body, and finding it again.
Astral Combat: Fighting while out of it.
Magical Concealment: Not being there, although one is.
Summoning: Asking something to come. It is the leaving that takes skill.
Technomancy: Magic that machines understand.
Arcanotechnology: Machines that run on magic.
Etheric Chemistry: Chemistry with ingredients that are not entirely present.
Machine Communion: Listening to a machine until it says what is wrong.
Ship Attunement: Sensing the mood of the whole ship. It has one.
Cooking: Turning raw crops into something people look forward to.
Nanofabrication: Building things out of pieces too small to drop. They are dropped anyway.
Android Psychology: Knowing what an android thinks it was asked.
Crystal Tending: Growing something that listens, and minding what is said near it.`);

put('attribute', `
Intelligence: Quick thinking. Technical and tactical skills grow faster with it.
Knowledge: Learning. Sciences and medicine grow faster with it.
Physical: Strength, hands and stamina.
Mind: Attention, patience and nerve.
Charisma: Effect on other people.
Magic: Talent for things that ought not to work.`);

put('trait', `
Industrious: Works hard, watched or not.
Lazy: Will do it later. Later is a direction.
Curious: Goes and looks. Easily distracted by a strange room.
Cautious: Stays away from danger, and from most ideas.
Reckless: Runs towards it. Handy in a fire, and a reason for one.
Gregarious: Needs company, and finds it.
Introverted: Needs less company, and minds it more.
Loyal: Follows orders and forgives a lot.
Ambitious: Wants to be noticed. Hard on people in humble jobs.
Greedy: Takes a little more than their share, then a little more.
Compassionate: Helps others, even when it is not their job.
Stoic: Bears a great deal before showing it.
Cowardly: Hides from danger, and from arguments.
Brave: Goes in first.
Suspicious: Believes little, and nobody.
Trusting: Believes most things. Easily converted.
Perfectionist: Does it properly, and again.
Impulsive: Acts first. Likelier to snap, too.
Eccentric: Finds meaning in unusual places.
Obsessive: One interest, at the expense of all others.`);

put('drive', `
Diligence: How hard they work when nobody is looking.
Curiosity: How easily something new pulls them away.
Sociability: How much they want company.
Caution: How strongly they avoid danger.
Obedience: How readily they follow orders and rules.
Ambition: How much they want to be recognised.
Greed: How likely they are to take more than their share.
Kindness: How likely they are to help.
Impulse: How often they act before thinking. High impulse means they snap sooner.
Credulity: How easily they find meaning in things. Cults grow on it.
Suspicion: How much they doubt other people.
Stoicism: How much strain they can carry before it shows.
Obsession: How completely one interest can take them over.`);

put('need', `
Hunger: Falls all day; meals restore it. At zero, people start to starve.
Thirst: Falls faster than hunger. A meal or a drink restores it.
Rest: Falls while awake. Below about 30 it adds to stress.
Company: Talking to people restores it. Sociable people need more.
Recreation: Fun. Evenings off, hobbies and anything interesting restore it.
Hygiene: Washing restores it. In a dirty ship people also mind the rooms.
Fulfilment: Whether their days feel worth something. Work they are good at, and hobbies, raise it.
Safety: Drops sharply in fires, fights and breaches, and recovers quickly.
Health: Injury and illness lower it. Below half, they belong in the Medical Bay.`);

put('mood', `
Morale: How they feel overall. It follows their needs, their stress and their recent memories.
Motivation: How willing they are to work. It follows morale and tiredness.
Loyalty: What they think of you. Loyal people obey; disloyal ones strike, plot and join things.
Stress: Pressure, from many small causes. Above their personal limit, they snap. The list below shows every cause.
Fatigue: Tiredness from work that a single night does not cure. Shorter shifts and rest days do.
Boredom: Rises when every day is the same. Bored people wander off, tamper with things and believe things.`);

put('res', `
Food: Stored food and hot meals together. The crew eat about 90 a day.
Water: Clean drinking water. Crops use most of it.
Air: How much oxygen is in it, where 100% is comfortable. Below 70% people suffer; below 35% they die.
Oxygen: How good the air is. Below 70% people suffer; below 35% they die.
Power: How much of what the ship wants the reactor is providing.
Fuel: Star fuel, burned by the reactor and the engines, about a hundred a day. The ramscoops gather a little. The rest has to be fetched.
Star fuel: Burned by the reactor and the engines, about a hundred a day. The shuttles scoop it from the star and the great planets, and comets have some in their ice.
Ore: Rock and metal from the mining rigs. It is smelted into parts.
Parts: Spare parts. Every repair uses some.
Meds: Medicine, made in the Medical Laboratory from reagents.
Waste: Rubbish and sewage, waiting to be reclaimed. Here, high is bad.
Hull: How sound the outer walls are. It wears down every day; the hull mechanics restore it. When it is low, seams give way.
Staple crops: Harvested and not yet pressed.
Vegetables: Picked, and still trying to be a plant. The Kitchen uses them as they are.
Pressed food: Pressed into bricks. It keeps, and is resented.
Nutrient paste: Grown in the vats. Everything a body needs, and nothing that a mouth does.
Vat meat: Meat that was never an animal. It has asked, and has been told.
Ordinary dinners: Cooked in the kitchen, for anybody who is not particular.
Garden dinners: Cooked without meat, for those who do not eat any.
Meat dinners: Meat, and more meat, for those who eat nothing else.
Fine dinners: The good plates. Everybody likes one, and they cure being tired of the food.
Clean water: Drinking water. Crops use most of it.
Used water: Waiting to be cleaned.
Batteries: What the ship runs on when the reactor stops.
Spare parts: Every repair uses some. The workshop makes more.
Medicine: Made in the Medical Laboratory from reagents.`);

put('term', `
Triage: Urgent means that people die if it is left. Important means that the ship does something with it, and will miss it. Can wait means just that: it makes life easier, or nicer.
Task colours: Blue-grey is mending, by mechanics. Lilac is cleaning and tidying, by janitors and whoever works there. Everything else has no colour of its own.
Quest: A long job with steps, choices and an ending. Take on up to four at once. Some need a flight, some need work or stores, and some need the ship kept in good order. Urgent ones begin by themselves, and end badly if they are left.
Lasting benefit: Something won in a quest that goes on working for the rest of the voyage.
Main story: Where the ship was going, and what has to be put right before it can. Each part begins by itself when those before it are finished. Nothing in it has a time limit.
Emergency: Something that will go badly wrong in about a week. It starts by itself, takes several steps to put right, and does a little harm every hour until then.
Anomaly: Something odd, with no danger in it and nothing in particular to be won. How it turns out depends on who is aboard, and on what they are good at.
Loop task: Something done over and over: so many dinners every so many days, or a flight every three. The ship begins with loop tasks for everything it ordinarily needs. One waits while the stores are nearly full.
One-time task: Something done once, before any of the loop tasks. It leaves the list when it is finished.
Auto adjust: Sets the loop tasks of a room to suit what has been used lately, what is wanted at dinner, and whatever has fallen low. It cannot see quests, trades or your plans coming. Stock up for those yourself.
Android: A machine in the shape of a person, built by the roboticists. It never sleeps or eats, has no moods and no culture, and charges every few days. It learns as it works. Very rarely, one begins to think too much.
Precision parts: Servos, nerve thread, muscle gel, power cells and logic cores, for building androids. They are slow and dear to make, out of ordinary parts and rare materials, and only ever made to order.
Control line: How little of something is too little. A store that falls is nothing to worry about while it is above its line. You can move the line, under Data. On a graph it is the blue one.
Jump coils: What takes the ship from one star to another. The ship keeps still for some hours while the course is plotted and the coils are charged. The hangar, the probes and the telescope are locked until it goes, and nobody goes outside.
Long-range scan: A telescope is turned to another star, and left for a day or two. Then we know what sort of star it is, how many planets it has, and what can be had there, though not on which of them.
Signs of habitation: Somebody used to live here. A probe sees the corners: nothing in nature has that many.
Ruin scan: A long look at the ground, to find somewhere worth digging. Each kind goes deeper and takes longer than the one before, and any of them can be done again.
Dig site: A place where there are old things under the ground. It has a few layers, and is finished when they have all been dug.
Key stone: The same thing said in several ways, one of which can be guessed at. With a few names and doings beside it, it opens up a whole language.
Breakthrough: What comes of having enough different things by the same people, and somebody to sit with them.
Ancients: Peoples who were here before anybody. Four are known of. A very few of them are still about, and nobody can talk to them.
Distress signal: A stranded craft can call for help on every channel. Whoever is passing may hear it, and may come. A few of them want something for it.
Probe: A small machine that goes to look at one place, and stays there. Scouts see what is on top, survey probes find the good seams, and deep probes find everything. Each goes a little further down than the last.
Resources: What a place is made of, and the first few deposits. Any probe will find this out.
Dangers: How bad it gets, and what others have run into there. Flights to a place where nobody has looked for these are more dangerous.
Deep seams: Rich deposits a long way down, with nearly twice as much in each load. It takes a survey probe or a deep one to find them.
Secrets: Whatever is right at the bottom of a place. Only a deep probe gets there, and only once.
In orbit: Where the ship is. Out by the star, everything is in reach. Round a planet, that place is half an hour away and its neighbours are nearer, but the far side of the system is further. Moving takes star fuel.
Deposit: A rich patch of one thing. A flight to that place works it, and brings that home on top of the usual load. Tap one to choose which. Each is good for a few flights.
Signal: Something out there that nobody can explain. It lasts for a few days. Send a probe or a flight to find out what it is.
Component: Wiring, circuits, bearings, seals, plate and motors. A broken machine wants the one that failed. Without it the machine can be made to run, but it will wear out half as fast again.
Equipment: Suits, tools, instruments and weapons for landing parties. Each helps with certain skills, and helps more than twice as much if somebody who goes is trained in one of them.
Load: How much people and equipment a craft has room for on the way out. Take fewer people, and there is room for more things. It has nothing to do with what comes home.
Tariff: What Cargo sometimes ask for before they will hand over a shipment. It can be paid, argued down or ignored. The more independent they are, the likelier it becomes.
Omens: How far the thing that the Circle keeps shut has worked loose. It creeps up by itself, faster when the wards are low or the Circle are tired, unhappy or badly treated. At a hundred, it opens.
Strangeness: How far the Circle have wandered from everybody else’s habits. It does no harm by itself.
Names on the chart: One word for the system, here Theta. Stars take capitals (Theta A), worlds take small letters from b, counting outwards, and moons take Roman numerals: Theta d II. Settings can show the names that people use.
Charge: How much is left in the battery. It goes home when this is low.
Condition: How well it is holding together. Below a fifth, it stays where it is until somebody mends it.
Sense: How much an android understands of what it is doing. It is taught, and never quite finished.
Arms and nets: The better this is kept, the more often a loose creature is caught, and the fewer officers get hurt breaking up a fight.
Stores in order: When the shelves are in order, repairs and servicing use up to a third fewer spare parts. When they are not, people take whatever is nearest.
Suits and airlocks: Suits that have been looked over are quicker to put on, and fewer people slip off the line outside.
The books: When the books are kept up, people know which pods to open first, and each one gives up to a third more.
Compounds: Soap, plant feed and solvents, sent all over the ship. A good stock makes cleaning quicker and brings sick plants round sooner.
Beam studies: What is learned here is used to trim the reactor. It gives up to a twentieth more power from the same fuel.
Star charts: With fresh charts, flights come to less harm, and bring a little more back.
Nanopaste: A grey paste that mends things from the inside. Each repair aboard uses some, and lasts longer for it.
Small worlds: The creatures’ food, light and weather are worked out here. When it is done well they are calmer, and less inclined to leave.
Foresight: Fill it past half, and the next fire, leak or breach is seen before it comes. People are ready, and it does much less harm. That uses it up.
Copied texts: The books have to be copied before they change their minds. With good copies, each renewal of the wards goes further.
Crystal growth: A healthy lattice soaks up something from the air and gives it back as power: up to 60 kW, from nowhere that anybody can name.
Ward plates: Wards that are backed with good plates fade up to a third more slowly.
The dark: How far the station has got away from everybody. It creeps up, faster while wings are shut and machines are broken. In the dark things fail sooner and people are easily frightened. Finishing work drives it back.
Practice: Hours spent on one kind of work. Every so many of them somebody is a grade better at it: quicker, and with fewer mistakes. There are six grades, and a master has done more than two hundred hours.
Rarity: What somebody was born with: common, uncommon, rare, epic or legendary. The rarer they are, the faster every skill grows, and the more callings they can make their own. It never changes.
Level: What somebody has earned, by doing things. Each level sharpens whatever they have done most of since the last one. At level 5 they can have a calling. The most gifted can have one at 3.
Calling: What somebody is called, and where they work. It takes a skill of 4 or more, out of 20, in the first thing that the job needs. Until then they lend a hand wherever there is something to do.
Apprentice: The young follow people about, and learn whatever they are doing, about four times as fast as anybody else, until level 5. The one being followed works half as fast again, and wastes less.
The OAH: The Orion Automaton Hegemony. Machines, and a great many of them, who pray to another machine. They call it Mother, and it lives a long way down, on the deepest worlds they have. They hate everything that is alive, and do not talk. The percentage says how much of a place is theirs. For a star it is the average: at 57%, about half the planets are safe. The more of it there is, and the longer we stay and the more we do, the sooner they notice. Quiet, at a safe planet, it takes days.
Running away: Put the shields up, scramble their scanners, and go. “Jump to nearest”, on the bridge, plots the course and goes as soon as everybody is in. Without the scrambler they can follow. Somewhere that has not been looked at may have more of them in it.
Lockdown: Everybody who is out comes home, and nobody goes out again until it is lifted. The red lamps on the ship are lit for as long as it lasts.
Quiet watch: What the Signal Room does when it is not looking at another star: it listens, and marks whatever goes by. Comets, ships, and worse. While a scan is running nobody is listening, and the ship knows only what can be seen out of the window.
Inoperable: A machine that does not run. It is not broken, and does no harm. Its own page says what it needs before it will, and where to get that.
Upgrade: Something better for every machine of one kind, all at once. Some do more work, some look after themselves, and some let new things be made, which other upgrades want. Early ones are made of what is to hand. Late ones want other stars, and a bench.
Emergency orders: The coloured buttons on the bridge. Nobody has to be in the captain’s chair. The right people drop what they are doing, or are got out of bed, and run.
Outside: Panels, radiators, dishes, masts, thrusters and plating are fixed to the hull. Somebody has to put a suit on, leave by the hatch in the hangar or by a small airlock, and go along a line to reach them. It takes a while.
Power: How much of the electricity this room wants is reaching it.
Cleanliness: Dirt and scuffs, from being walked on. It is for the janitors. Very dirty rooms wear people down, and wear out machines.
Tidiness: What has been left about. Whoever works in the room puts it away. Above 60% clutter, work there is slower.
Stability: How steady the reactor is. Heat, unwatched dials and a broken core bring it down. At nothing, the reactor stops.
Supervision: How lately somebody has watched the dials. It runs down in about a day, and under 25% there is little to spare if anything else goes wrong.
Wards: Magical lines that keep things outside the ship. When they are weak, something comes in.
Attunement: How well the arcanists and the ship understand each other. High attunement makes machines wear more slowly.
Bridge watch: Whether anybody is looking where the ship is. Without it, debris arrives unannounced.
Core system: One of ten things the ship cannot do without. The first four keep everyone alive.
Snapping: When stress passes somebody’s limit they do something rash: a tantrum, theft, arson, a breakdown. The limit depends on their nature.
Stress limit: How much stress they can carry before they snap. Stoic people have a high limit, and impulsive people a low one.
Interests: What they do with a free evening. An obsession will also pull them away from work.
Movement: A group of people who believe the same thing. Fan clubs become cults, and cults make demands.
Fascination: How far something has got hold of somebody. Fascinated people talk about it, and it spreads.
Independence: How far the cargo crew have got toward a kingdom of their own. It always climbs, faster when they are neglected.
Arrogance: How far above everybody else the scientists believe they are. It climbs when they keep to themselves.
Rivalry: Xenobiology, xenochemistry and medicine compete for results. When it runs high, they stop being careful and start on each other.
Authority: How far the crew believe that somebody is in charge. Orders spend it, stepping in earns it, and otherwise it settles by itself, lower when standards are poor. When it is low, everyone is more stressed and more goes wrong.
Standards: How carefully things are done when nobody is looking. Never stepping in lets them slip. Then stores are wasted, work is avoided and machines wear faster.
Working to rule: Doing exactly what the job description says, slowly.
On shift: Each person works one shift a day, with a break in the middle, and has dinner and an evening after it.
Precedent: What you have decided before. The crew remember, and behave accordingly, until it fades.
Department priority: Raising a department makes its own people keener on its work. It does not make them less tired.
Curiosity: Something odd that people have noticed. Some of them gather followers.
Condition: Machines wear out as they run. Servicing restores them; at a low condition they may break.
AU: The distance from the old Earth to its sun, about 150 million kilometres.
Earth masses: How much matter there is, compared with the old Earth.
Earth radii: Half the width, compared with the old Earth.
Density: Mass for its size. Rock is about 3 to 5, ice about 1, water exactly 1.
Gravity: The pull at the surface, or at the cloud tops. One g is what the ship’s floor provides.
Escape velocity: How fast something must go to leave and not fall back.
Eccentricity: How stretched the orbit is. Zero is a circle.
Year: One trip round the star, in ship days.
Day: One turn on its axis. A minus sign means that it turns backwards.
Axial tilt: How far it leans. Tilt is what makes seasons.
Albedo: How much light it throws back. Fresh snow is about 0.9, soot about 0.05.
Equilibrium temperature: How warm it would be from starlight alone, without air to hold the heat.
Hill sphere: The space in which a planet’s pull beats the star’s. Moons have to stay well inside it.
Roche limit: Closer than this, tides pull a loose moon apart. Rings live inside it.
Resonance: When one orbit takes exactly two or three times as long as another, small pulls add up. It holds some moons in place, and clears gaps in belts.
Retrograde: Going round backwards. It nearly always means the moon was captured.
Habitable zone: The range of distances at which water could stay liquid on a planet with a suitable sky. Shaded green on the map.
Major moon: Large enough to be round, and formed together with its planet.
Inner moon: A small shard close to the planet. Many of them keep rings in order.
Irregular moon: A captured asteroid or comet on a distant, tilted orbit.
Supermassive planet: A gas giant several times heavier than the usual kind. It is hardly wider, because the extra weight crushes it.
Solar flux: How much starlight arrives, compared with the old Earth.
Spectral type: A star’s colour and heat. K is orange, and M is red and faint.
Luminosity: How much light the star gives, compared with Earth’s sun.`);

put('tone', `
work: Ordinary work, seen close up.
play: Somebody enjoying themselves.
odd: Something peculiar, and probably harmless.
still: Nobody is here. Something is happening anyway.
row: People falling out. Most of it passes.
risk: Something that might go wrong.`);

put('phenomenon', `
astronomical: Something seen in the sky. Some people take it as a sign.
nuclear: Something about the reactor’s light. The likeliest thing aboard to gather a cult.
specimen: A creature from the xenobiology lab. People grow attached to it. They do not worship it.
artifact: An object from a dead civilisation. It has opinions, or seems to.
plant: Something grown in hydroponics that should not have been.
dish: A meal that people cannot stop talking about.
machine: A machine that seems to be listening.
person: Somebody the others have begun to watch.
supernatural: Something that came through where the wards were thin.`);

put('interest', `
Cooking: Spends evenings in the kitchen. Some of it can be eaten.
Stargazing: Spends evenings in the observation dome. Prone to noticing signs.
Theology: Thinks about what it is all for, and asks others.
Strange Plants: Grows things nobody asked for.
Old Machines: Mends things for pleasure, usually in the workshop.
Alien Life: Visits the creatures. Knows their names, and suspects they know theirs.
Artifacts: Handles things from dead civilisations, sometimes without gloves.
Music: Plays in public. It is not always asked for.
Gambling: Wins and loses things. Sometimes other people’s.
Poetry: Writes it. Reads it aloud.
Dead Civilisations: Reads about how it all ended, last time.
Illicit Brewing: Makes spirits in a cupboard. Popular, and against the rules.
Physical Culture: Lifts things that did not need lifting.
Duelling: Practises with blades. Mostly with mops.
Magical Theory: Draws small circles to see what happens.
The Ship’s Voice: Listens to the ship. Says that it answers.
Conspiracies: Has worked out what is really going on.
Cleanliness: Tidies for pleasure. A treasure on a dirty ship.
Private Enterprise: Buys and sells aboard. Prices vary.
Folk Medicine: Offers remedies. Some of them work.`);

export const GLOSSARY = G;
export const PRESSURE = {
  'Standards are slipping': 'Nothing has been put right for a while, and it shows in small ways everywhere. Stepping in now and then mends it.',
  'Nobody is in charge': 'Things have been going wrong, and nobody has been sent. Step in more often, and it fades.', 'A scientist took over my job': 'Somebody clever and unqualified has been at the controls.', 'Talked down to by a scientist': 'It was the slow voice that did it.', 'Things get dealt with here': 'Trouble has been met by somebody, lately.',
  'Life in close quarters': 'Everyone aboard carries this. It never goes away, and by itself it does no harm.', 'Needs a proper break': 'It has been days since the whole ship stopped working. A festival or a rest day resets it for everybody.', 'Tired from work': 'Fatigue has built up. Shorter shifts, or a day off, will bring it down.', 'Annoyed by same food': 'The same dish too many times. A second cook brings variety.', 'Disgusted by the mess': 'The rooms they use are dirty. Custodians, under Logistics, clean them.', 'Hungry and short-tempered': 'They have been missing meals, or there are none.', 'Needs proper sleep': 'They are not sleeping enough. Night work and noise do this.', 'Lonely, needs company': 'They have not talked to anybody for a while.', 'No time for fun': 'Work and sleep, and nothing between.', 'Feels grimy': 'They have not washed.', 'Work feels pointless': 'Nothing they do seems to matter. Work they are good at helps, and so do hobbies.', 'Frightened by recent danger': 'Something happened near them. It passes.', 'In pain, needs treatment': 'They are injured, and belong in the Medical Bay.', 'Covering for absent colleagues': 'Part of their department is off, hurt or in the brig, and they are doing the difference.', 'Dreams of better work': 'An ambitious person in a humble job. A transfer would help.', 'Something is loose aboard': 'A creature has not been caught yet.', 'Distracted by cult': 'They belong to something, and it asks a lot of them.', 'Afraid of the brig': 'You have been harsh lately. They remember.', 'Trusts the commander': 'You have been lenient lately. They remember that as well.', 'Good things lately': 'Pleasant memories, which hold some of the strain back.', 'Got it out of their system': 'They snapped recently, and feel better for it.', 'Generally miserable': 'Low morale, which feeds on itself.', 'Resents being arrested': 'They have been in the brig. It fades slowly.',
};
