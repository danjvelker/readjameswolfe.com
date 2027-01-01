// How to play, a page at a time: [key, label, [paragraphs]]. The paragraphs are HTML.
export const HELP = [
  ['start', 'First steps', [
    'The game is meant to be played at 1×. A day lasts about a quarter of an hour. Zoom in, and watch.',
    'Nobody takes direct orders about where to stand. You assign people to departments, set priorities and policies, and decide who may go where. The crew work a shift, break in the middle, eat dinner, have an evening and go to bed, unless something gets into them.',
    'Four things keep everyone alive: the reactor, the hull, water and air, and food. Each has its own two or three mechanics. Watch them most closely: they get bored and tired like anybody else, and they know what they are worth.',
    'Somebody checks the reactor every 12 hours. You can have it done more often or less, or not at all, in the Reactor Room. If whoever goes finds something wrong, you are told.',
    'Tap a person to see what they are doing and why. Rows of tabs can be slid sideways: the last one, Mind, shows every option they considered. Any underlined word can be tapped for an explanation.',
    'From far away, a tap picks a room. Zoom in to pick people.',
    'Keys: space to pause, 1 to 4 for speed, Escape to close.',
  ]],
  ['derelict', 'The Cold Lantern', [
    'This one begins as a wreck. Nine people have the middle of a very large station, and ten wings are shut. They are dark, and there is no air in any of them. Now and then a room inside one turns out to be sealed still, and frozen, with everything in it just as it was left. Open <b>Command</b>, and then <b>Station</b>: everything that can be opened, rebuilt or built is there, and so is what it needs.',
    'Start with the pumps, the air and the food. Half of what is there is broken, and there is little to mend it with. Nothing else can be begun until the main engines have been started, in the Engine Room. Then choose a door. The reactor can only carry two wings to begin with, and its own upgrades make it four, seven and ten. One wing can be worked on at a time, and two other jobs beside it. Stores are put aside for each stage as they come in, and you can leave a job and come back to it.',
    '<b>The dark</b> creeps up by itself. The more of it there is, the faster machines fail and the more people are frightened. Mending what is broken slows it down. Finishing a stage of anything drives it back.',
    'Nobody comes unless you let them. People turn up from time to time, and somebody always wants to know what you think. More hands mean more mouths. Look at the spare bunks first.',
    'Titanium, silver, argon and xenon cannot be had at the beginning. Each has something that has to be built first, in a room that may still be shut.',
  ]],
  ['tree', 'The tech tree', [
    'Open <b>Command</b>, and then <b>Tech tree</b>, to see everything that can be upgraded, opened or put in, and what has to come first. It is not a choice: in the end you can have all of it. Early things are at the top and late ones at the bottom. Drag it about to look round.',
    'Gold can be begun now, and green is done. Tap anything to see what it does, what it waits for and where it leads. Nothing is begun there: the button goes to where it is done. <b>What next?</b> goes from one thing that can be begun to another.',
  ]],
  ['glow', 'What needs you', [
    'Some rooms have a slow glow round them, and sometimes there is one outline round a whole wing. <b>Yellow</b> is something small: tap the room and send somebody, or leave it, and it will pass. <b>Red</b> is rare and serious, and will not pass. When something like a fire begins, time stops and a sign flashes in the corner: press it to go there, and call an emergency. Green means that somebody is on the way, and blue is a room that you asked to be seen to. Everything of this kind is also listed under Interventions, behind the warning sign. Buttons use the same two colours: a yellow one has something in it worth a look, and a red one wants you now.',
    'You do not have to step in. But a commander who never does will find the ship’s standards slipping: stores wasted, work avoided, machines wearing out. The rest of the ship makes up for it for a while. Stepping in puts it right again, even when it does not work.',
    'If a room is falling into disrepair, tap it. The grey button with the wrench lists what wants mending there, and the blue one with the eye lists what wants doing. Ask for all of it, or for one thing. One machine, or one of the craft, can also be tapped by itself, if you zoom in. One thing takes a few hours. A room is a list, which can take a day or two: cross out whatever does not matter to you.',
  ]],
  ['making', 'Making things', [
    'Nearly everything aboard is made by loop tasks: dinners, wiring, salt, tablets for the water. They run by themselves. When something is used faster than usual, tap the room that makes it, and open <b>Tasks</b>. A one-time task makes more of something once. <b>Auto adjust</b> sets the loop tasks to suit what is being used. <b>Graph</b> shows how that is going: green is what is made, red is what is used. <b>Data</b> shows everything that is used up. Each has a control line, and only below it is there any need to worry.',
    'Machines are mended with wiring, circuits, bearings and so on. The workshop makes them from metals. Metals come from mining, landings and from <b>Trade</b>. The nearest station is always open, and ships come by.',
    'In Trade, a green edge is a good price for us and a red one is a bad price. What you sell for more than you spend is kept as credit (◆).',
  ]],
  ['robots', 'Androids', [
    'The roboticists can build an <b>android</b>. Tap their laboratory, and open <b>Project</b>. It takes about two weeks of steady work, precision parts from half of the ship, and titanium, silver and xenon, which have to be found. Once it is awake it works day and night, and never complains. Now and then, very rarely, one begins to go wrong. It shows, and there is time to do something.',
  ]],
  ['flights', 'Flights', [
    'To send out a shuttle or a mining rig, tap it in the hangar, press <b>Plan a flight</b>, choose who goes, and then choose where. Shuttles are slow, seat four and carry a lot. Rigs are fast, seat two and carry less. Or open Space, choose a place and let the flight deck pick the crew, or have the flight go every few days. The solar panels keep the lights on, but the reactor and engines burn star fuel, and the workshop and the smelter want ore. Landing parties bring back stranger things. The flight deck will go out by themselves if stores run very low, unless you tell them not to, under Policies.',
    'When a landing party arrives, everything stops and their story begins. The figure beside each choice is its chance of working. It depends on who is there and on what they brought, so choose both with some care in the hangar. You can also leave them to it.',
    'If an engine will not start, there are three ways to get people back. Send another craft. Take the whole ship to them, which costs star fuel but nobody has to go outside. Or have them send a <b>distress signal</b>, and see who comes: somebody usually does, and sooner where more people live. They send it by themselves after eight hours. All of it is on the page of the craft.',
  ]],
  ['ruins', 'Digging', [
    'On a good many worlds somebody used to live, and does not any more. A probe finds the signs of it. If there are any, the planet has a tab called <b>Ruins</b>.',
    'Before anything else, the <b>Xenoarchaeology wing</b> has to be fitted out, and somebody has to devote themselves to it. Tap the dark room to begin. The people with the strongest leaning that way are listed under Devoted.',
    'Then scan the ground. There are three scans, each slower and better than the last, and any of them can be done again. When one finds a place to dig, choose two to four people and send them down. They need nothing else. A place has a few layers: have one of them dug, or all.',
    'What they bring back goes on the shelves, under <b>Finds</b>. Nothing tells you much by itself. Names and doings of the same people, put side by side, begin to make sense. A key stone says one thing in several ways, and opens up the language. Then the metalwork and the machines can be understood, and some of it can be built into the ship.',
    'Very rarely, one of them is still there. Nobody can talk to them.',
  ]],
  ['tasks', 'Your tasks', [
    'Whatever you ask for goes on one list. The small button at the <b>top right</b> says how many are done, and opens it. A bright line has somebody on it. A yellow one cannot be done yet, and says what it is waiting for. It is passed over, and tried again every few minutes. Tap a line to go there.',
    'The list is in order. Drag anything up or down by the dots on its left. People leave ordinary work for whatever is at the top.',
    'Work that comes round by itself, such as the loop tasks of a room, is not on the list. When something is made, it shows over the room for a moment, if you are near enough to see it.',
  ]],
  ['space', 'Space and probes', [
    'Nobody knows what most places hold until somebody has looked. Send a <b>probe</b>: tap a place in Space, and press the probe. The workshop makes more. It finds what is there, and marks the <b>deposits</b>. Tap one, and the next flight there will work it.',
    'There are four things to find out about each place, one under another: resources, dangers, deep seams and secrets. A <b>scout</b> finds one at a time, as far as the second. A <b>survey probe</b> gets to the deep seams, and only a <b>deep probe</b> gets to the bottom.',
    'A green pulse on the map is a <b>signal</b>. It lasts for a few days, and something comes of it if a probe or a flight gets there.',
    'Places move. A flight costs less star fuel when a place is near, and the bar on its page shows when that is.',
    'The ship itself can move. Press <b>Orbit</b> on the page of a planet, and it goes into orbit there, for about 50 star fuel. That place is then half an hour away, and its station is always open. Near the star, scooping star fuel is quicker. Everybody has to be home first.',
    'We are not alone. The lamps on the dark side of a planet are towns, and the lights going round it are ships. Tap <b>People</b>, on its page, to see who lives there, what is moored overhead and whom they are fighting. Their stations will trade. Otherwise they keep to themselves, apart from the radio.',
    'Zoom out past the edge of the system to see the stars near by, and drag to move about among them. Nothing is known of most of them. Tap one, and press <b>Scan this system</b>: the telescope is left on it for a day or two, and then you know what is there. It costs nothing, and does one star at a time.', 'Once a star has been scanned, the whole ship can go to it, for a good deal of star fuel, once everybody is aboard. It takes most of a day, and nothing can fly until it is over.',
  ]],
  ['hard', 'Settings', [
    'Under Settings you can make supplies last longer, disasters rarer and tempers longer, or the other way about, whenever you like. Without quest timers, only quests that have no time limit turn up.',
    'The music can be turned down or off there too.',
  ]],
  ['data', 'The graphs', [
    'Each tab under <b>Data</b> begins with everything of that kind at once: is there more coming in than going out? Below that is everything in it. The second row of tabs is for a part of it, such as only the materials or only the meals.',
    'Whatever nobody makes or uses is faint in the list, and is not counted with the rest. On its own page you can count it anyway, or leave out something that is counted.',
    '<b>Custom</b> is yours, and there are three graphs in it. Put up to six things on each, of any kind: star fuel, all food, silver, morale. Each line is a share of its own highest point, so that they can be seen together, or each can have a graph to itself.',
  ]],
  ['growing', 'Growing up', [
    'Everybody has a <b>rarity</b>, which they were born with, and a <b>level</b>, which they earn. Grey is common, green uncommon, blue rare, purple epic and gold legendary. The rarer somebody is, the faster they learn, and the more callings they can make their own.',
    'Nobody has a calling until they know enough about something, usually at level 5. Until then they lend a hand. They settle into something by themselves, and you can change it under <b>Job</b> on their page.',
    'Teenagers begin with almost nothing, and learn at a tremendous rate until level 5. They follow people about to do it. You can say whom. The work goes faster with somebody to pass the spanners.',
    'People turn up in all sorts of ways, a few in the first two weeks and then one every few days. Saying no is always safe for them: there is a shuttle, a station, or a friend with a spare bunk.',
    'Some people are worth remembering. If somebody who is clearly remarkable asks for a small kindness, and you can spare it, you may hear from them again.',
  ]],
  ['people', 'People', [
    'People get better at whatever they do a lot of. Their Skills tab has a bar for each kind of work. A practised hand is quicker and makes fewer mistakes, so moving somebody has a price.',
    'Look at the Stress tab of the alerts page now and then, and spend something on it: a festival, a rest day, shorter shifts, better food. Each costs you work or stores. Anybody can be helped once a day from their own Stress tab, and you can help as many people as the ship can afford.',
    'Two groups have ideas of their own. The cargo crew are always working toward a kingdom, and the scientists do not think much of anybody else. See Cultures, under Crew.',
  ]],
  ['more', 'And the rest', [
    'Quests are under Command as well. The main story moves at its own pace and never runs out of time. An emergency does. Some quests need the whole ship to go somewhere, or the telescope to be turned on a star.',
    'The compendium, in this menu, explains every people, room, job, skill, world and machine, and how orbits work.',
  ]],
];
