// Who lives where. Every planet has a station that will trade (data/trade.js). These are the rest: the cities
// and towns on the ground, the holds dug into rock and ice, and what else is moored overhead. Nothing can be
// done with any of them yet, but the sky is not empty. The peoples keep to their own, mostly, and are at war
// more often than not.
//   G(planet, people, name, sort, how many, latitude and longitude or the name of a moon, what it is like)
//   O(planet, people, name, sort, hull, how many, what it is like)
import { SPECIES } from './species.js?v=e953a77607';
import { placeById, systemOf, SYSTEMS } from './starsystem.js?v=e953a77607';

export const SORTS = { city: 'City', town: 'Town', hold: 'Hold', fort: 'Fort', yard: 'Shipyard', court: 'Neutral ground', ark: 'Old ship, moored' };
// The colour of their lamps, and of the trails that their ships leave.
export const LAMPS = { human: '#ffe0a0', elf: '#b6f2cf', orc: '#ff9d63', mycelian: '#d9a8f0', savrin: '#ffc24f', ooloth: '#7fe6e0', ilyssan: '#93b4ff' };

const G = (at, people, name, sort, n, spot, note) => ({ at, people, name, sort, n, ...(typeof spot === 'string' ? { moon: spot } : { lat: spot[0], lon: spot[1] }), note });
const O = (at, people, name, sort, hull, n, note) => ({ at, people, name, sort, n, hull, orbit: true, note });
export const COLONIES = [
  // --- Theta ---------------------------------------------------------------------------------------
  G('marrow', 'human', 'Long Acre', 'city', 61000, [18, 40], 'Nine domes and a wall. The wall came after the first winter, and the gate in it shuts at dusk.'),
  G('marrow', 'orc', 'Grindstone', 'town', 24000, [-14, 78], 'A town in a quarry. The bells are for shifts and the horns are for raids. Learn the difference early.'),
  G('marrow', 'elf', 'Evenholt', 'town', 8200, [34, 96], 'Glass towers, grown and not built, on the only hill with a view. The view is of Grindstone. They have asked it to move.'),
  O('marrow', 'orc', 'Fort Redrivet', 'fort', 'foundry', 1900, 'It went up in eleven days, over one of their own towns, to keep the elves from looking down on it.'),
  O('marrow', 'ilyssan', 'the Exchange', 'court', 'crystal', 640, 'Prisoners are swapped here on the first of the month, one for one. In a good month they run out.'),
  G('cinder', 'orc', 'the Undershift', 'hold', 6400, [8, 200], 'Dug into the dark side to pay off a debt, by the grandparents of the people who are paying it.'),
  G('ossuary', 'mycelian', 'Softcellar', 'hold', 11000, [-22, 130], 'Nine kilometres down, where the last of the damp is. They say that the white ridges are only salt. They say it every time, and very politely.'),
  G('auntie', 'savrin', 'Pridefall', 'town', 15000, 'Gossip', 'Named after a battle that they lost. The children are taught it first, and then how to win.'),
  G('magistrate', 'ilyssan', 'the Quiet Court', 'town', 7300, 'Verdict', 'The last war was ended here, and so were the four before it. There is a fresh cloth on the table every morning, in case.'),
  G('quorum', 'human', 'Show of Hands', 'town', 19000, 'Motion', 'Everything is put to a vote, including who was rude at breakfast. They have voted to arm themselves.'),
  O('quorum', 'human', 'Toll Nine', 'fort', 'digging', 420, 'There is no Toll Eight. There is a gun, a chain, and a man called Patrick who will see what he can do.'),
  G('silence', 'ooloth', 'Deepwell', 'city', 93000, 'Whisper', 'A city hung upside down from the underside of the ice, over a sea with nothing at the bottom that anybody will discuss.'),
  // --- Sigma ---------------------------------------------------------------------------------------
  G('thaw', 'savrin', 'Firstpride', 'city', 48000, [10, 60], 'They came for the long grass. There was none, so they planted it, and now there is something in it.'),
  G('thaw', 'human', 'Dry Socks', 'town', 21000, [-20, 110], 'It has been moved uphill four times. The name is a hope, and not a boast.'),
  G('thaw', 'orc', 'Meltgate', 'town', 17000, [36, 150], 'They hold the only pass that is not under water, and they know it. So does everybody who has tried to take it.'),
  O('thaw', 'savrin', 'the Ninth Anchorage', 'fort', 'foundry', 2600, 'Six warships at a time lie here, asleep. They wake up all at once, like cats.'),
  G('husk', 'orc', 'Deepcut', 'hold', 12000, [-6, 190], 'Once a year the star puts out an arm, and everybody goes down another hundred metres. They have a song for it.'),
  G('kettle', 'orc', 'Lidgrip', 'hold', 3800, 'Lid', 'A salvage town. They are waiting for something down there to cool.'),
  G('bishop', 'ilyssan', 'Second Row', 'town', 5200, 'Pew', 'Both sides send their wounded here. They are put in alternate beds, and it has been known to work.'),
  G('winter', 'elf', 'Hoarhall', 'city', 36000, 'Mitten', 'Carved from one piece of ice, over six hundred years. It has started to drip, and nobody will be the first to say so.'),
  // --- Kappa ---------------------------------------------------------------------------------------
  G('twice', 'elf', 'Twinbough', 'city', 71000, [24, 50], 'A city in two trees. They lost the valley under it eighty years ago, and still set a place for it at dinner.'),
  G('twice', 'orc', 'Twinbough', 'city', 88000, [6, 74], 'They took the valley from the elves, and then they took the name. The post is a nightmare.'),
  G('twice', 'human', 'Halfway', 'town', 16000, [-16, 62], 'It stands exactly between the two Twinboughs, and sells boots to both of them.'),
  O('twice', 'elf', 'Highbough', 'fort', 'crystal', 1100, 'One tree, in a glass ball, with archers. It is not as funny when it turns to look at you.'),
  O('twice', 'orc', 'Higher Bough', 'fort', 'foundry', 2400, 'Four kilometres above the other one. Each of them goes up a little every year.'),
  G('pocket', 'savrin', 'Greenstreet', 'town', 9800, [12, 20], 'It is paved in copper. It was not meant as a boast, but there was nothing else to pave it with.'),
  G('harp', 'ooloth', 'Lowtide', 'town', 27000, 'Fret', 'The tide goes out at breakfast and takes the furniture with it. They find this restful.'),
  G('foundling', 'mycelian', 'Lastdamp', 'hold', 4100, [-10, 300], 'Refugees from the Low Garden, after the orcs had burned it. They have brought one wall of it with them, and water it.'),
  // --- Pi ------------------------------------------------------------------------------------------
  G('blanket', 'savrin', 'Allnap', 'city', 83000, [4, 88], 'The biggest pride in the near stars, in one heap, in the warm. Do not wake the sentries. There are four hundred of them.'),
  G('blanket', 'elf', 'Duskenhold', 'town', 22000, [30, 100], 'They came for the evening. They mean to stay until it is over.'),
  G('blanket', 'ooloth', 'Underquilt', 'town', 31000, [-26, 80], 'Under the black lake. There has been a feud with Allnap since a fishing party went wrong, for somebody.'),
  O('blanket', 'savrin', 'the Nightwatch', 'fort', 'digging', 900, 'Somebody has to stay awake. They take it in turns, and complain for a week beforehand.'),
  G('slipper', 'orc', 'Ninemile', 'city', 54000, [0, 92], 'The comfortable part of the planet is nine kilometres wide, and so is the town. The poor live at the edges: half of them too hot, and half too cold.'),
  G('bedpost', 'human', 'Tally', 'hold', 2900, [14, 240], 'A penal colony whose ships stopped coming. They have kept the walls, and the lock is on the inside now.'),
  // --- Omicron -------------------------------------------------------------------------------------
  G('locket', 'human', 'Looking-Glass', 'town', 13000, [16, 30], 'The ground is a mirror. Everybody is very well turned out, and nobody has been surprised for years.'),
  O('locket', 'human', 'Mirror Yard', 'yard', 'foundry', 3100, 'They build for whoever pays. Both halves of the last battle were launched here, in the same week.'),
  G('widow', 'ilyssan', 'the Long Table', 'town', 6100, 'Condolence', 'Treaties are written here, in ink made from the last one.'),
  O('widow', 'mycelian', 'the Slow Arrival', 'ark', 'ark', 700, 'A colony ship that got here four centuries late. The place that it was going to had been eaten by the star. They have not decided what to do.'),
  // --- Alpha ---------------------------------------------------------------------------------------
  G('anvil', 'orc', 'Skullweld', 'city', 134000, [-8, 210], 'The greatest orc city in nine systems. Most of the guns that you will ever be shown were made here, and it is all done by hand.'),
  O('anvil', 'orc', 'the Slip', 'yard', 'foundry', 7200, 'Nine warships, nearly finished. Nobody has said who they are for, and everybody has asked.'),
  G('parade', 'human', 'Firstfoot', 'town', 5400, [12, 40], 'The first people ever to settle here. There is a monument.'),
  G('parade', 'orc', 'Actually First', 'town', 6900, [-10, 66], 'The first people ever to settle here. The monument is bigger.'),
  G('parade', 'elf', 'Before', 'town', 1200, [30, 84], 'They do not claim to have been first. They only smile, and show you the date on the door.'),
  O('parade', 'ilyssan', 'the Third Opinion', 'court', 'crystal', 380, 'Sent to settle which of them was first. They have asked for another eleven years.'),
  G('trumpet', 'mycelian', 'Hushloam', 'hold', 18000, 'Mute', 'They farm in the dark, and speak by smell. It is the only quiet place for a hundred million kilometres.'),
  G('afterthought', 'elf', 'Sweetwater Hall', 'town', 3300, 'Postscript', 'An embassy to nobody. They were recalled two hundred years ago, and are still packing.'),
  // --- Upsilon -------------------------------------------------------------------------------------
  G('blot', 'human', 'the Sandpit', 'hold', 1300, [20, 70], 'Geologists, and the people who rob them. They have a football match at the end of each month.'),
  O('blot', 'savrin', 'the Cub Scout', 'fort', 'digging', 260, 'One small fort, one large flag. They have claimed the system for the pride, and hope that nobody asks how many of them there are.'),
  // --- Omega ---------------------------------------------------------------------------------------
  G('tick', 'ooloth', 'Facet', 'town', 4700, [0, 120], 'Cut into the diamond by people with no fingers. You can see every room from every other, and manners have had to keep up.'),
  G('snooze', 'mycelian', 'Long Nap', 'city', 39000, [-12, 200], 'They wake every nine years, hold elections, and go back to sleep. This is not a waking year. Please knock quietly.'),
  O('tock', 'human', 'the Last Minute', 'ark', 'wheel', 510, 'Pilgrims. They have worked out when everything ends, and would like to be near a clock.'),
  // --- Epsilon -------------------------------------------------------------------------------------
  G('parlour', 'elf', 'Caladrin', 'city', 412000, [26, 30], 'The oldest city that anybody still lives in. It has been sacked eleven times, and has kept a street as it was after each.'),
  G('parlour', 'savrin', 'Hearthrug', 'city', 156000, [-6, 64], 'They were let in as a guard for the elves, nine hundred years ago. Nobody has liked to ask when they are leaving.'),
  G('parlour', 'human', 'Doormat', 'city', 98000, [-28, 90], 'The elves gave it the name. The people who live there have kept it, and are building a very large door.'),
  O('parlour', 'elf', 'the Mantelpiece', 'fort', 'market', 5600, 'Everything on it is beautiful, and about a third of it is loaded.'),
  O('parlour', 'orc', 'the Tradesmen’s Entrance', 'town', 'digging', 14000, 'Orcs are not allowed on the ground. So they have built a town in the queue.'),
  G('scullery', 'ooloth', 'Lather', 'city', 221000, [-4, 150], 'They did the washing for the Parlour for two thousand years, and then there was a strike. It is now a republic.'),
  G('doorknob', 'orc', 'Brasswork', 'town', 33000, [10, 220], 'Every shell case on both sides of the last three wars has been through here twice.'),
  G('decanter', 'human', 'Corkscrew', 'hold', 2200, 'Stopper', 'Smugglers. They will tell you that it is a school. There is, in fairness, a school.'),
  // --- Nu ------------------------------------------------------------------------------------------
  G('candour', 'human', 'Porchlight', 'town', 2400, [-6, 84], 'They moved into the empty houses, one street at a time, and left a lamp on in each of the rest.'),
  G('candour', 'mycelian', 'Old Chairs', 'hold', 5100, [18, 110], 'They live under the floors. They say that they have spoken to whoever had the houses before, and that it was not a long conversation.'),
  G('nearly', 'savrin', 'Warmside', 'town', 8800, 'Closer', 'Exiles, from a pride that lost. They face the star in the evenings, and do not talk about it.'),
];
COLONIES.forEach((c, i) => { c.id = i; });

// How each people stands with each other one, in general. Somebody aboard may think otherwise.
export const STATES = { war: 'At war', feud: 'A feud', truce: 'A truce', trade: 'Trade', pact: 'Allies' };
const TIES = {
  'elf orc': ['war', 'At war, on and off, for eleven hundred years. It is on. The elves say that it began with a forest, and the orcs that it began with an invoice.'],
  'ooloth savrin': ['feud', 'A fleet was drowned, or a sea was boiled, according to who is telling it. Neither will let the other’s ships go by without opening the gun ports.'],
  'mycelian orc': ['feud', 'The orcs burned the Low Garden. The Mycelians have never raised the matter. It is on the first page of everything that they print.'],
  'orc savrin': ['truce', 'They fought for nine years over one moon, and hold half of it each. There is a wall down the middle, a gate in the wall, and a very good market at the gate.'],
  'elf ooloth': ['truce', 'Signed by both, witnessed by the Ilyssans, and broken on alternate Thursdays.'],
  'elf human': ['truce', 'The elves have outlived three human empires, and bring them up at parties.'],
  'human orc': ['trade', 'They sell one another engines and guns. Each has been shot at with both.'],
  'human savrin': ['pact', 'A pride does not forget who fed it. It has cost the humans two wars that were none of their business.'],
  'human ooloth': ['trade', 'The humans have the air and the ooloth have the water. So far, nobody has needed both at once.'],
  'human mycelian': ['trade', 'Medicine one way and timber the other. Nobody has asked what the timber is for.'],
  'mycelian ooloth': ['pact', 'They share the wells, and have promised to drown anybody who spits in one.'],
  'elf ilyssan': ['pact', 'Old friends, which is to say that each has buried a great many of the other’s ambassadors.'],
  'ilyssan orc': ['truce', 'Children are exchanged every spring, and sent home in the autumn, fatter. Nobody has dared to begin a war in the summer since.'],
  'elf savrin': ['pact', 'The savrin guard elven cities, and have begun to wonder aloud what they are paid for.'],
};
export const tieOf = (a, b) => (a === b ? null : TIES[[a, b].sort().join(' ')] || ['trade', 'They have never fought. They live a long way apart, and both put it down to good manners.']);

const at = {}; for (const c of COLONIES) (at[c.at] ||= []).push(c);
export const coloniesAt = (id) => at[id] || [];
export const peopleAt = (id) => [...new Set(coloniesAt(id).map((c) => c.people))];
export const soulsAt = (id) => coloniesAt(id).reduce((s, c) => s + c.n, 0);
// Two peoples on the same planet who are fighting, if there are any: [one, the other].
export function quarrelAt(id, states = ['war', 'feud']) { const l = peopleAt(id); for (const a of l) for (const b of l) if (a < b && states.includes(tieOf(a, b)[0])) return [a, b]; return null; }
// How many ships there are about a place. Anywhere with a station has one or two, and a great city has a great many.
export const trafficAt = (id) => { const b = placeById(id), n = soulsAt(id); return !b || b.kind === 'comet' || b.innerAU || !systemOf(id) ? 0 : n ? Math.min(20, Math.round(2 + Math.log10(n / 500) * 4.2 + coloniesAt(id).filter((c) => c.orbit).length * 2)) : 2; };
// Who lives round a star, the most of them first: [[people, how many], …].
export function livingRound(id) { const n = {}; for (const b of SYSTEMS[id].bodies) for (const c of coloniesAt(b.id)) n[c.people] = (n[c.people] || 0) + c.n; return Object.entries(n).sort((a, b) => b[1] - a[1]); }
export const souls = (n) => (n >= 10000 ? `${Math.round(n / 1000)},000` : n.toLocaleString('en-GB'));

// --- what is heard from them -------------------------------------------------------------------------
// One of these comes in over the radio now and then. {a} and {b} are two places near by.
// `when`: how those who live there stand with one another; left out, it takes only {a}.
const N = (when, text, why) => ({ when, text, why });
export const NEWS = [
  N('war', 'There has been shelling between {a} and {b} since the morning. Both have said that they are winning.', 'It is a long way off. It lit up the side of the planet.'),
  N('war', '{a} and {b} have stopped for the harvest. They will go on again on Tuesday.', 'This is thought to be civilised.'),
  N('war', 'A relief ship has got through to {a}. {b} had promised not to see it, and has complained that it was very large.', ''),
  N('war', '{a} has sent back eleven prisoners from {b}, with a bill for their breakfasts.', ''),
  N('war', 'The guns at {a} have been firing for six hours. It is somebody’s birthday. {b} did not know that, and fired back.', 'Four hurt, and a cake.'),
  N('feud', 'A boat from {a} has been found adrift, with nobody in it. {b} has sent flowers.', 'This is being taken as a confession.'),
  N('feud', '{a} has closed its docks to anybody from {b}, and to anybody who has ever had lunch there.', ''),
  N('feud', 'A wedding between {a} and {b} has been called off, and so has the armistice that went with it.', ''),
  N('truce', '{a} and {b} have signed another truce. It is the same one as last time, with the date changed.', ''),
  N('truce', 'A patrol from {a} got lost, and was given supper at {b}. Both governments have denied it.', 'They have asked for the recipe.'),
  N('trade', '{a} has sold {b} forty thousand boots. They are all left boots. The right ones are being auctioned.', ''),
  N('trade', 'There is a convoy going from {a} to {b}: nine haulers, and two gunboats to see that there are still nine.', 'You can see their lamps.'),
  N('trade', 'The price of pumps has gone up at {a}. {b} says that this is nothing to do with what happened to the pumps.', ''),
  N('trade', '{a} has bought nine guns from {b}, and asked for them to be wrapped.', 'It is not known who they are for.'),
  N('trade', 'A shaman from {a} and a boilermaker from {b} have built an engine together. It works. Each says that it was the other’s half that was difficult.', ''),
  N('trade', 'Somebody at {a} has been selling {b} its own water.', 'It is good water. They have signed for another year.'),
  N('truce', '{a} has asked {b} for its dead back. They were sent the same afternoon, washed, and with their boots on.', 'Nobody fired at anybody until the morning.'),
  N('truce', 'There was nearly a war between {a} and {b} last night. It was a weather balloon.', 'Both sides would like it back.'),
  N('truce', 'The line between {a} and {b} has been painted again, a little to the left.', ''),
  N('pact', '{b} has sent {a} three shiploads of grain, and an invoice marked “friendship”.', ''),
  N('pact', 'Soldiers from {b} have been seen at {a}. They are said to be on holiday. They brought their own trench.', ''),
  N('', 'They are mourning a ship at {a}. It was eleven years late, and somebody has now gone and found it.', 'Every lamp there is out for the night.'),
  N('', '{a} has hanged its governor in effigy. The governor came to watch, and asked for a better hat.', ''),
  N('', 'Pirates have been at {a}. They took the pumps, and left a note to say which shop to buy them back from.', ''),
  N('', '{a} has put up a new wall. It faces inwards, and nobody there will say why.', ''),
  N('', 'There is a fever at {a}. Ships are being asked to hail from a long way off, and to shout.', ''),
  N('', 'The wardmakers and the engineers of {a} have finished their new lift. It runs on steam and one very old promise.', 'It goes up. They are working on the rest.'),
  N('', '{a} is counting its people again. It is either a census or a levy, and everybody under thirty has gone fishing.', ''),
  N('', 'The dead of {a} have voted, as is their right. It has gone to a recount.', ''),
  N('', 'They are singing at {a}. It comes over every channel, and there is no way to turn it down.', 'Nobody has looked very hard for one.'),
];

