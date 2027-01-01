// Flights. Shuttles and mining rigs leave the hangar, go somewhere on the star map,
// and come back with something the ship needs. The commander chooses where, and
// who if they like; otherwise the flight deck does. Some flights are on the rota, and go every few days. Left to themselves, they go to the nearest safe place when stores run low.
// A flight is a plain object on its craft: prep, out, there, back. Data in data/missions.js.
import { stir, posted } from './foe.js?v=6c415b09ab';
import { duty } from './duties.js?v=6c415b09ab';
import { SHIP, SCALE } from '../data/ship.js?v=6c415b09ab';
import { MODELS, TRIPS, ENCOUNTERS, KINDS, NEW_CREATURES, RETURNS, SAMARITANS } from '../data/missions.js?v=6c415b09ab';
import { STAR_SYSTEM, codeOf, placeById, systemOf, apart } from '../data/starsystem.js?v=6c415b09ab';
import { ARTIFACTS, PLANTS } from '../data/beliefs.js?v=6c415b09ab';
import { ROOM, shut, barred } from './map.js?v=6c415b09ab';
import { GEAR } from '../data/gear.js?v=6c415b09ab';
import { RES_NAMES } from '../data/materials.js?v=6c415b09ab';
import { FIRST_ROTA } from '../data/products.js?v=6c415b09ab';
import { supply } from './queue.js?v=6c415b09ab';
import { skill, gainXp } from './crew.js?v=6c415b09ab';
import { stow } from './stores.js?v=6c415b09ab';
import { afflict, worst } from './health.js?v=6c415b09ab';
import { plan as planTale, sceneById, autopack, overloaded, helps, guard } from './landings.js?v=6c415b09ab';
import { add, gain, use, hurt, die, CAPS } from './systems.js?v=6c415b09ab';
import { begin } from './activities.js?v=6c415b09ab';
import { notice, expose } from './phenomena.js?v=6c415b09ab';
import { apply } from './scenes.js?v=6c415b09ab';
import { factor } from './boons.js?v=6c415b09ab';
import { flightHome, sceneFor } from './quests.js?v=6c415b09ab';
import { visit, worked, depthAt } from './probes.js?v=6c415b09ab';
import { shipPos, legOf, holding, orbitFuel, orbitHours, canOrbit, inOrbit } from './orbit.js?v=6c415b09ab';
import { soulsAt } from '../data/colonies.js?v=6c415b09ab';
import { note as job, finish, jobOf, made } from './jobs.js?v=6c415b09ab';
import { clamp, chance, range, pick, log, think, remember, alive, byId, cap, DAY } from './util.js?v=6c415b09ab';

export const missionsState = (seed = 0) => ({ flights: 0, sorties: [], rota: FIRST_ROTA.map(([trip, every], i) => ({ trip, every, next: 600 + i * 420, last: null, why: null, told: 0 })), craft: ['shuttle', 'miner'].flatMap((type) => Array.from({ length: SHIP.craft[type] }, (_, i) => ({ type, no: i + 1, tag: `${MODELS[type].tag} ${i + 1}`, name: MODELS[type].names[i][Math.abs(seed) % 3] }))).map((c, i) => ({ id: i, ...c, cond: [84, 77, 70, 80, 66, 74, 88][i], flight: null })) });
// A wreck is in the hangar, and is not a craft yet. Where there is no mining rig, a shuttle does its work, slowly.
const whole = (c) => !c.wreck, does = (c, t) => whole(c) && (c.type === t.craft || (t.craft === 'miner' && !SHIP.craft.miner));
export const craftData = (c) => ({ ...MODELS[c.type], color: MODELS[c.type].colors[c.no - 1] });
const named = (id) => placeById(id).name;
// Mid-sentence, a place that begins with an article gives up its capital.
export const placeName = (id) => named(id).replace(/^The /, 'the ');
export const chartName = (id) => `${codeOf(id)}, ${placeName(id)}`; // as it is written on the chart, and as it is said
const both = (l) => { const n = l.map((x) => x.name); return n.length > 2 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n.join(' and '); };
export const tripById = (id) => TRIPS.find((t) => t.id === id);
const CLEAR = 35; // below this condition a craft stays in the hangar
const HOUR = 60;
const busy = (w, c) => w.craft.some((x) => x.flight?.who.includes(c.id)); // already getting ready for another one
const fresh = (w, c) => c.status === 'ok' && !busy(w, c) && c.needs.health > 55 && !((worst(c)?.sev || 0) > 30) && c.needs.rest > 25 && !(c.flown > w.t) && !c.act?.task?.emergency && !['patient', 'meltdown', 'sneak'].includes(c.act?.kind) && !w.scenes.some((s) => !s.result && (s.who.includes(c.id) || s.help?.who === c.id));
const OUT = { shuttle: 'All of the shuttles are out.', miner: 'All of the mining rigs are out.' };
// What keeps somebody from flying, if anything does.
export function grounded(w, c) {
  if (c.status === 'away' || busy(w, c)) return 'Already on a flight'; if (c.status !== 'ok') return 'Locked up'; if (c.needs.health <= 55 || (worst(c)?.sev || 0) > 30) return 'Not well enough'; if (c.flown > w.t) return 'Only just back from the last one'; if (c.needs.rest <= 25) return 'Too tired to fly';
  return fresh(w, c) ? null : 'In the middle of something';
}
const flying = (c) => Math.max(skill(c, 'Spacecraft Piloting'), skill(c, 'Mining Craft Operation') * 0.8);
const suited = (c, skills) => Math.max(...skills.map((k) => skill(c, k)));

// Who would go. The flight deck fly, and landing parties take people who know the subject.
function party(w, t, type) {
  const crew = alive(w).filter((c) => fresh(w, c)), fly = crew.filter((c) => c.dept === 'flight').sort((a, b) => (type === 'miner' ? skill(b, 'Mining Craft Operation') - skill(a, 'Mining Craft Operation') : flying(b) - flying(a)));
  if (!fly.length) return null; const out = [fly[0]];
  if (t.kind === 'expedition') for (const c of crew.filter((x) => t.party.includes(x.dept) && !out.includes(x)).sort((a, b) => suited(b, t.skills) + b.drives.curiosity * 4 - suited(a, t.skills) - a.drives.curiosity * 4).slice(0, 2)) out.push(c);
  return t.kind === 'expedition' && out.length < 2 ? null : out;
}
// Everybody who could be put in a craft, the best hands first.
const hands = (type) => (type === 'miner' ? (c) => skill(c, 'Mining Craft Operation') : flying);
export const volunteers = (w, type) => { const f = hands(type); return alive(w).sort((a, b) => f(b) + (b.dept === 'flight') * 30 - f(a) - (a.dept === 'flight') * 30); };
export const handLevel = (c, type) => hands(type)(c);
// The crew that somebody has picked, and what is wrong with it.
function picked(w, t, type, who, gear) {
  const l = [...new Set(who)].map((id) => byId(w, id)).filter(Boolean).sort((a, b) => hands(type)(b) - hands(type)(a)), stuck = l.find((c) => grounded(w, c));
  return { l, why: !l.length ? 'Nobody has been chosen.' : l.length > MODELS[type].seats ? `There are only ${MODELS[type].seats} seats.` : stuck ? `${stuck.name} cannot go. ${grounded(w, stuck)}.` : t.kind === 'expedition' && l.length < 2 ? 'A landing party needs at least two people.' : overloaded(w, type, l, gear || []) };
}
// Worlds go round, and so does the ship. A flight to one that is on this side of the star costs less.
export const windowOf = (w, site) => 0.82 + 0.3 * apart(site, w.t / DAY, shipPos(w, w.t / DAY));
export const fuelFor = (t, w = null) => Math.round(MODELS[t.craft].fuel * (0.6 + (w ? legOf(w, t) : t.out) / 6) * (w ? factor(w, 'flights') * windowOf(w, t.site) : 1));
// Everything that could be flown to a place, and what stands in the way of it.
// With a `plan` of {craft, who, gear}, only what that craft and those people could do.
export function trips(w, site, plan = null) {
  const mine = plan && w.craft[plan.craft];
  return TRIPS.filter((t) => t.site === site && (!mine || does(mine, t))).map((t) => {
    const idle = mine ? (mine.flight ? null : mine) : w.craft.filter((c) => does(c, t) && !c.flight).sort((a, b) => b.cond - a.cond)[0], own = mine && picked(w, t, t.craft, plan.who, plan.gear), who = own ? own.l : idle && idle.cond >= CLEAR && party(w, t, t.craft), cost = fuelFor(t, w);
    const why = systemOf(site) !== STAR_SYSTEM ? `The ship has to be at ${systemOf(site).star.name.replace(/^The /, 'the ')}.` : w.jump ? 'The ship is between stars.' : holding(w) ? holding(w) : w.foe?.lock ? 'The ship is locked down.' : !idle ? (mine ? `${cap(mine.name)} is not here.` : OUT[SHIP.craft.miner ? t.craft : 'shuttle']) : idle.cond < CLEAR ? `${cap(idle.name)} needs an overhaul first.` : w.res.fuel < cost ? 'There is not enough star fuel to get there.'  : own ? own.why : !who ? 'Nobody suitable is rested and free just now.' : null;
    return { trip: t, craft: idle?.id ?? null, who: who ? who.map((c) => c.id) : [], gear: plan?.gear || (who ? autopack(w, t, t.craft, who.map((c) => c.id)) : []), cost, out: legOf(w, t), hours: legOf(w, t) * 2 + t.there, why };
  });
}
export const flights = (w) => w.craft.filter((c) => c.flight);
export const calls = (w) => flights(w).filter((c) => c.flight.ask && !c.flight.ask.done);
export const tripOf = (f) => (f.trip ? tripById(f.trip) : null);
// How far from the ship it is, 0 to 1, for the map. x is minutes since the last step.
export function along(w, c, x = 0) {
  const f = c.flight; if (!f || f.phase === 'prep') return 0; if (f.phase === 'there' || f.phase === 'lost') return 1;
  const k = clamp((w.t + x - f.t) / Math.max(1, f.until - f.t), 0, 1), e = k * k * (3 - 2 * k); return f.phase === 'out' ? e : 1 - e;
}
export function status(w, c) {
  const f = c.flight, at = f && placeName(f.site); if (!f) return c.wreck ? 'In the hangar, in pieces' : c.cond < CLEAR ? 'In the hangar, not fit to fly' : 'In the hangar';
  return { prep: `Getting ready to go to ${at}`, out: `On the way to ${at}`, there: f.kind === 'rescue' ? `Fetching ${w.craft[f.other].name}` : { scoop: `Scooping fuel at ${at}`, mine: `Working at ${at}`, expedition: `On the ground at ${at}` }[f.kind], back: `On the way home from ${at}`, lost: `Stranded at ${at}` }[f.phase];
}

// Somebody to fly it and, on a shuttle, somebody to be useful when it gets there.
export function suggest(w, craft) {
  const type = w.craft[craft].type, l = volunteers(w, type).filter((c) => !grounded(w, c)), fly = l.find((c) => c.dept === 'flight') || l[0], extra = type === 'shuttle' && l.find((c) => c !== fly && ['science', 'medical'].includes(c.dept));
  return [fly, extra].filter(Boolean).map((c) => c.id);
}
export function launch(w, id, site, kind, picks = null, self = false, gear = null) {
  if (picks) { const o = trips(w, site, { craft: id, who: picks, gear }).find((x) => x.trip.id === kind); if (!o || o.why) return false; return order(w, w.craft[id], o, site, self); }
  const o = trips(w, site).find((x) => x.trip.id === kind) || trips(w, site).find((x) => x.trip.kind === kind && !x.why); if (!o || o.why) return false; const c = w.craft[w.craft[id] && does(w.craft[id], o.trip) && !w.craft[id].flight && w.craft[id].cond >= CLEAR ? id : o.craft];
  return order(w, c, o, site, self);
}
let launching = null; // the single flight that is just now being sent
function order(w, c, o, site, self) {
  const j = launching && jobOf(w, 'flight', 's' + launching.id); if (j) j.ref = 'c' + c.id; else if (!self) job(w, 'flight', 'c' + c.id, { trip: o.trip.id });
  prepare(w, c, { trip: o.trip.id, kind: o.trip.kind, site, who: o.who, gear: o.gear, cost: o.cost, out: o.out, self });
  log(w, 'space', self === 'rota' ? `${cap(c.name)} is being made ready for ${placeName(site)}. It goes regularly.` : self ? `The flight deck is getting ${c.name} ready for ${placeName(site)}, without being asked.` : `You have ordered a flight to ${placeName(site)}. ${byId(w, o.who[0]).name} has gone to find the other glove.`, { chars: o.who, room: 'hangar', sev: self === 'rota' ? 1 : 2, why: self === 'rota' ? 'You asked for this one to be flown regularly.' : self ? 'Stores were running low, and they are allowed to use their judgement.' : o.trip.say });
  return true;
}
function prepare(w, c, f) {
  const air = supply(w, 'lox', f.who.length * 1.5, 'Flights out');
  c.flight = { gear: [], ...f, phase: 'prep', t: w.t, until: w.t + 120, haul: {}, yield: 0.8 + 0.2 * air, ask: null, tale: null, met: false, notes: [] };
  for (const g of c.flight.gear) stow(w, g, -1); // out of the lockers, and into the craft
  for (const x of f.who) board(w, byId(w, x), c);
}
function board(w, p, c) { begin(w, p, { kind: 'attend', label: `Suiting up for ${c.name}`, room: 'hangar', score: 80, payload: { mins: 200 } }); p.mind = { t: w.t, note: 'There is a flight to make', chosen: p.act.label, options: [] }; }
const note = (f, w, text) => { f.notes.push({ t: w.t, text }); if (f.notes.length > 6) f.notes.shift(); };
const crewOf = (w, f) => f.who.map((x) => byId(w, x)).filter((p) => p.status !== 'dead');
const say = (w, f, text) => text.replaceAll('{a}', byId(w, f.who[0]).name);

export function missionsStep(w) { // every 5 minutes
  for (const c of w.craft) if (c.flight) step(w, c, c.flight);
  if (w.t % HOUR === 0) judgement(w);
}
const unpack = (w, f) => { for (const g of f.gear || []) stow(w, g); f.gear = []; };
function step(w, c, f) {
  const p = crewOf(w, f); if (!p.length) { f.phase === 'prep' ? (unpack(w, f), (c.flight = null)) : lost(w, c, f); return; }
  if (f.phase === 'prep') {
    if (w.foe?.lock) return scrub(w, c, f, 'The ship is locked down.');
    if (w.orbit.wait && f.kind !== 'rescue') return scrub(w, c, f, 'The ship is about to change orbit.');
    if (p.length < f.who.length || p.some((x) => x.status !== 'ok' || x.needs.health < 45)) return scrub(w, c, f, 'Somebody could not go after all.');
    const ready = p.every((x) => x.room === 'hangar' && x.act?.phase === 'do' && x.act.kind === 'attend');
    if (ready && w.t - f.t >= 30) { if (w.rooms.hangar.hazard || w.res.fuel < f.cost) return scrub(w, c, f, w.rooms.hangar.hazard ? 'The hangar is not safe.' : 'There is not enough fuel left.'); return depart(w, c, f, p); }
    if (w.t >= f.until) return scrub(w, c, f, 'They were never all in the hangar at the same time.');
    for (const x of p) if (x.act?.kind !== 'attend' && !x.act?.task?.emergency && (x.act?.kind !== 'eat' && x.act?.kind !== 'drink')) board(w, x, c); return;
  }
  for (const x of p) if (x.act?.kind !== 'away') seat(w, x, f); // whatever else happens, they are out there
  if (f.ask && !f.ask.done && w.t >= f.ask.until) choose(w, c.id, temper(w, f), true);
  if (f.tale && !f.tale.over && f.ask?.done && w.t >= f.ask.until) onward(w, c.id);
  if (f.phase === 'lost') { if (!f.sos && w.t - f.t >= ALONE) distress(w, c.id, true); if (!signalled(w, c, f) && w.t >= f.until && w.orbit.going?.fetch !== c.id && f.sos?.who == null) limp(w, c, f, p); return; }
  if (w.t < f.until || (f.ask && !f.ask.done) || (f.tale && !f.tale.over)) return;
  if (f.phase === 'out') { f.phase = 'there'; f.t = w.t; f.until = w.t + (f.kind === 'rescue' ? 1 : tripOf(f).there) * HOUR; note(f, w, `Arrived at ${placeName(f.site)}.`); if (f.kind === 'expedition') land(w, c, f); return; }
  if (f.phase === 'there') { if (!f.met && f.kind !== 'rescue') { f.met = true; if (chance(w, 0.72) && encounter(w, c, f)) return; } return gather(w, c, f, p); }
  if (f.phase === 'back') return home(w, c, f, p);
}
function scrub(w, c, f, why) { unpack(w, f); c.flight = null; const r = f.self === 'rota' && rotaFor(w, f.trip); if (r) { r.next = w.t + 2 * HOUR; r.why = why; } for (const x of crewOf(w, f)) if (x.act?.kind === 'attend') x.act = null; log(w, 'space', `The flight to ${placeName(f.site)} has been called off.`, { room: 'hangar', sev: 1, why }); again(w, c, f, why); }
// One that was asked for is tried again a few times before anybody gives up on it.
function again(w, c, f, why) {
  const j = jobOf(w, 'flight', 'c' + c.id); if (!j || f.self) return; j.tries = (j.tries || 0) + 1;
  if (j.tries < 4 && f.kind !== 'rescue' && f.trip && !w.orbit.wait && systemOf(f.site) === STAR_SYSTEM && w.sorties.length < 6) { const s = { id: w.nextId++, trip: f.trip, t: w.t, why }; w.sorties.push(s); j.ref = 's' + s.id; } else finish(w, 'flight', 'c' + c.id, 'failed', why);
}
function seat(w, x, f) { x.status = 'away'; x.room = null; x.talk = null; x.x = x.y = -9; x.trail = [{ x: -9, y: -9 }]; x.act = { kind: 'away', label: f.kind === 'rescue' ? 'Out on a rescue' : `Out at ${placeName(f.site)}`, room: null, phase: 'do', tx: -9, ty: -9, left: 1e6, total: 1e6, since: w.t, score: 0 }; }
function depart(w, c, f, p) {
  stir(w, 5); if (posted(w, f.site)) stir(w, 8);
  use(w, 'fuel', f.cost, 'Flights out'); w.flights++; f.phase = 'out'; f.t = f.began = w.t; f.until = w.t + (f.out || tripOf(f).out) * HOUR; for (const x of p) seat(w, x, f);
  for (const o of alive(w)) if (!f.who.includes(o.id)) for (const x of p) if (o.rel[x.id].tag === 'partner') think(w, o, `${x.name} is out there`, -5, 30);
  log(w, 'space', `${cap(c.name)} has left for ${placeName(f.site)} (${codeOf(f.site)}), with ${both(p)} aboard.`, { chars: f.who, room: 'hangar', sev: 2, why: f.kind === 'rescue' ? 'To bring somebody home.' : tripOf(f).say });
}

// --- what they run into -------------------------------------------------------
function encounter(w, c, f) {
  const l = ENCOUNTERS.filter((e) => (e.where.includes(f.site) || e.where.includes(f.kind)) && !(w.sceneSeen['e:' + e.id] > w.t - 12 * DAY)); if (!l.length) return false;
  const own = l.filter((e) => e.where.includes(f.site)), e = pick(w, own.length && chance(w, 0.6) ? own : l); w.sceneSeen['e:' + e.id] = w.t;
  f.ask = { id: e.id, t: w.t, until: w.t + 150, done: false }; note(f, w, say(w, f, e.text)); log(w, 'space', `${byId(w, f.who[0]).name} has called in from ${placeName(f.site)}. ${e.title}.`, { chars: f.who, sev: 2, why: say(w, f, e.text) }); return true;
}
// A landing party. Four scenes, one after another: see sim/landings.js.
function land(w, c, f) {
  f.met = true; const l = planTale(w, f.site, sceneFor(w, f.site)); f.tale = { plan: l, n: 0, of: l.length, log: [], over: false, began: w.t };
  log(w, 'space', `${byId(w, f.who[0]).name} and the others are down at ${placeName(f.site)}.`, { chars: f.who, sev: 2, why: w.policy.landing === 'own' ? 'They have been told to use their judgement.' : 'They will do what you tell them for as long as you are listening.' }); scene(w, c, f);
}
function scene(w, c, f) {
  const e = sceneById(f.tale.plan.shift()); if (!e) { f.tale.over = true; return; } f.tale.n++; w.sceneSeen['e:' + e.id] = w.t;
  f.ask = { id: e.id, tale: true, t: w.t, until: w.t + (w.policy.landing === 'own' || f.self ? 40 : 90), done: false }; note(f, w, `${e.title}.`);
}
// The last one has been settled. On to the next, or back to work.
export function onward(w, id) { const c = w.craft[id], f = c?.flight; if (!f?.tale || f.tale.over || !f.ask?.done || f.phase === 'lost') return; if (f.tale.plan.length) scene(w, c, f); else f.tale.over = true; }
// Enough is enough. What has been found so far is theirs.
export function turnBack(w, id) { const c = w.craft[id], f = c?.flight; if (!f?.tale || f.tale.over) return; const left = f.tale.plan.length + (f.ask?.done ? 0 : 1); f.tale.plan = []; f.tale.over = true; if (f.ask) f.ask.done = true; f.yield *= 1 - left * 0.1; note(f, w, 'They have turned back.'); log(w, 'command', `You have told the party at ${placeName(f.site)} to pack up.`, { chars: f.who, sev: 1, why: 'They keep what they have. Nobody has argued.' }); }
export const telling = (w) => w.craft.filter((c) => c.flight?.tale && !c.flight.tale.over && c.flight.phase === 'there');
export const askOf = (f) => (f.ask ? sceneById(f.ask.id) : null);
// An item in the right hands makes a good deal of difference.
const aided = (p, f, skills) => [...new Set(f.gear || [])].map((g) => ({ g, v: helps(p, g, skills) })).filter((x) => x.v).sort((a, b) => b.v - a.v).slice(0, 2);
const oddsOf = (w, c, f, o) => { const best = Math.max(...crewOf(w, f).map((x) => suited(x, o[1]))); return clamp(o[2] + (best - 7) * 0.028 + (f.tale ? -0.07 : (c.cond - 60) * 0.0015) + aided(crewOf(w, f), f, o[1]).reduce((s, x) => s + x.v, 0), 0.08, 0.96); };
export const askOptions = (w, c) => { const f = c.flight, e = askOf(f); return e.picks.map((o, i) => { const l = crewOf(w, f), best = l.flatMap((x) => o[1].map((k) => [x, k, skill(x, k)])).sort((a, b) => b[2] - a[2])[0]; return { i, label: o[0], odds: oddsOf(w, c, f, o), who: best[0].id, skill: best[1], level: best[2], with: aided(l, f, o[1]).map((x) => x.g), needs: o[5] || null, why: o[5] && !(f.gear || []).includes(o[5]) ? `They did not bring the ${GEAR[o[5]].name.toLowerCase()}.` : null }; }); };
export const askText = (w, f) => say(w, f, askOf(f).text);
// Left to decide for themselves, careful people do the careful thing.
function temper(w, f) { const can = askOf(f).picks.map((o, i) => i).filter((i) => { const g = askOf(f).picks[i][5]; return !g || f.gear.includes(g); }), p = byId(w, f.who[0]), n = can.length, bold = 0.35 + p.drives.curiosity * 0.4 + p.drives.impulse * 0.4 - p.drives.caution * 0.8; return can[clamp(Math.floor((bold + range(w, -0.2, 0.2)) * n), 0, n - 1)]; }
export function choose(w, id, i, self = false) {
  const c = w.craft[id], f = c?.flight, e = f && askOf(f), o = e?.picks[i]; if (!o || f.ask.done || (o[5] && !f.gear.includes(o[5]))) return;
  const ok = chance(w, oddsOf(w, c, f, o)), [text, fx] = ok ? o[3] : o[4]; f.ask.done = true; f.ask.choice = o[0]; f.ask.ok = ok; f.ask.result = say(w, f, text); note(f, w, f.ask.result);
  log(w, 'space', f.ask.result, { chars: f.who, sev: 2, why: `${e.title}, at ${placeName(f.site)}. ${self ? 'They decided for themselves' : 'You told them'}: ${o[0].charAt(0).toLowerCase() + o[0].slice(1)}.` }); if (!self) w.authority = clamp(w.authority + (f.ask.tale ? 0.5 : 1), 0, 100);
  for (const x of crewOf(w, f)) gainXp(x, o[1].reduce((a, k) => (skill(x, k) > skill(x, a) ? k : a)), 90, 1.5);
  const got = tell(w, c, f, fx); if (!f.ask.tale) return;
  const t = f.tale; t.log.push({ title: e.title, text: say(w, f, e.text), choice: o[0], ok, result: f.ask.result, got }); if (fx.to) t.plan.unshift(fx.to), t.of++; f.ask.until = w.t + 20;
  if (f.phase === 'lost') t.over = true;
}
function tell(w, c, f, fx) {
  const p = crewOf(w, f), { haul, harm, hit, cond, late, yield: y, find, stranded, sickParty, ill, gear, lose, to, ...rest } = fx, soft = 1 - guard(p, f.gear || []) * 0.8, got = [], any = (l) => pick(w, l);
  if (haul) for (const k in haul) got.push(`+${Math.round(haul[k])} ${RES_NAMES[k]}`); if (y) got.push(y > 1 ? 'More in the hold' : 'Less in the hold'); if (find) got.push({ artifact: 'An artifact', plant: 'A strange plant', creature: 'Something alive', sky: 'A sight' }[find]);
  if (hit) { const x = any(p), n = Math.min(hit * range(w, 0.7, 1.2) * soft, Math.max(0, x.needs.health - 10)); hurt(w, x, n, `hurt at ${placeName(f.site)}`); got.push(`${x.name} is hurt`); if (hit >= 20 && chance(w, 0.35 * soft)) afflict(w, x, 'break', range(w, 25, 45), `at ${placeName(f.site)}`); }
  if (harm > 0) got.push('Everybody is hurt'); if (harm < 0) got.push('Everybody feels better'); if (late) got.push(late > 0 ? 'It took longer' : 'It saved time'); if (cond) got.push(cond > 0 ? `${cap(c.name)} is mended` : `${cap(c.name)} is damaged`);
  if (ill) { const x = any(p), kept = ['burn', 'break'].includes(ill) ? soft : f.gear?.includes('samples') ? 0.4 : 1; if (chance(w, kept) && afflict(w, x, ill, range(w, 22, 42), `at ${placeName(f.site)}`)) got.push(`${x.name} is ill`); }
  if (gear) { (f.gear ||= []).push(gear); got.push(`Found: ${GEAR[gear].name.toLowerCase()}`); }
  if (lose) { const l = f.gear || [], g = lose === true ? l.length && any(l) : l.includes(lose) && lose; if (g) { l.splice(l.indexOf(g), 1); got.push(`Lost: ${GEAR[g].name.toLowerCase()}`); } }
  if (rest.stress) got.push(rest.stress > 0 ? 'They are shaken' : 'They are rested'); if (rest.wards) got.push(`Wards ${rest.wards > 0 ? '+' : '−'}${Math.abs(rest.wards)}%`); if (rest.point) got.push('Something for the laboratories');
  if (y) f.yield *= y; if (haul) for (const k in haul) f.haul[k] = (f.haul[k] || 0) + haul[k]; if (cond) c.cond = clamp(c.cond + cond, 5, 100); if (late) f.until = Math.max(w.t, f.until) + late * HOUR; if (find) (f.finds ||= []).push(find);
  if (harm) for (const x of p) harm > 0 ? hurt(w, x, Math.min(harm * range(w, 0.6, 1.2) * soft, Math.max(0, x.needs.health - 10)), `hurt at ${placeName(f.site)}`) : (x.needs.health = Math.min(100, x.needs.health - harm));
  if (sickParty) for (const x of p) { hurt(w, x, Math.min(14, Math.max(0, x.needs.health - 15)), 'eating something they had been asked not to'); think(w, x, 'Worth it', 6, 40); }
  if (Object.keys(rest).length) apply(w, { who: p.map((x) => x.id), room: 'hangar', v: {}, kind: 'preflight' }, rest);
  if (stranded) { strand(w, c, f); got.push('Stranded'); }
  return got;
}

// --- getting stuck, and being fetched ---------------------------------------------
function strand(w, c, f) {
  f.phase = 'lost'; f.t = w.t; f.until = w.t + 60 * HOUR; note(f, w, 'The engine will not start.'); f.sos = null;
  log(w, 'space', `${cap(c.name)} is stranded at ${placeName(f.site)}, with ${both(crewOf(w, f))} aboard. They have air for about two and a half days.`, { chars: f.who, room: 'hangar', sev: 3, why: 'Another craft can fetch them, the ship can go and get them, or they can call for help and see who comes.' });
}
export const stranded = (w) => w.craft.filter((c) => c.flight?.phase === 'lost');
export function rescuers(w, lost) {
  const t = tripOf(lost.flight), r = w.craft.filter((c) => whole(c) && !c.flight && c.cond >= 25).sort((a, b) => b.cond - a.cond)[0], hours = Math.max(1, Math.round((lost.flight.out || t.out) * 0.8 * MODELS[t.craft].speed / MODELS[r?.type || 'shuttle'].speed)), who = r && alive(w).filter((c) => c.status === 'ok' && !busy(w, c) && c.needs.health > 45).sort((a, b) => flying(b) + (b.dept === 'flight') * 6 - flying(a) - (a.dept === 'flight') * 6)[0];
  return { craft: r, who, hours, cost: 14, why: !r ? 'There is nothing left that flies.' : w.res.fuel < 14 ? 'There is no fuel to go with.' : null };
}
export function rescue(w, id, self = false) {
  const lost = w.craft[id]; if (lost?.flight?.phase !== 'lost' || w.craft.some((c) => c.flight?.other === id)) return false; const o = rescuers(w, lost); if (o.why || !o.who) return false;
  prepare(w, o.craft, { trip: lost.flight.trip, kind: 'rescue', site: lost.flight.site, other: id, out: o.hours, who: [o.who.id], cost: o.cost, self }); o.craft.flight.met = true;
  log(w, 'space', `${o.who.name} is taking ${o.craft.name} to fetch ${lost.name}.`, { chars: [o.who.id], room: 'hangar', sev: 2, why: self ? 'Nobody on the flight deck was going to wait to be asked.' : 'You sent them.' }); return true;
}
// The ship can go and get them itself. It takes whoever it is aboard, with everything in the hold. A belt is not somewhere that
// it can stay, so it goes alongside and comes back. Anybody else who is out is waited for first.
export function fetching(w, c) {
  const at = c.flight?.site, stay = canOrbit(at), near = inOrbit(w, at), cost = near ? 0 : Math.round(orbitFuel(w, at) * (stay ? 1 : 1.3)), hours = near ? 1 : Math.round(orbitHours(w, at) * (stay ? 1 : 1.5)), n = w.craft.filter((x) => x !== c && x.flight && x.flight.phase !== 'lost').length + (w.digs?.party ? 1 : 0);
  return { stay, cost, hours, going: w.orbit.going?.fetch === c.id, why: w.jump ? 'The ship is between stars.' : w.spool ? 'The ship is getting ready to jump.' : w.orbit.going || w.orbit.wait ? 'The ship is moving already.' : n ? 'Somebody else is out, and would be left behind.' : w.res.fuel < cost ? 'There is not enough star fuel to go.' : !w.reactor.online && !near ? 'The reactor is not running.' : null };
}
export function fetch(w, id) {
  const c = w.craft[id]; if (c?.flight?.phase !== 'lost') return false; const o = fetching(w, c), at = c.flight.site; if (o.why || o.going) return false; use(w, 'fuel', o.cost, 'Fetching somebody'); w.trade.at = null;
  const to = o.stay ? at : w.orbit.at || 'star'; w.orbit = { at: w.orbit.at, going: { to, from: w.orbit.at, t: w.t, until: w.t + o.hours * HOUR, fetch: id }, wait: null }; job(w, 'orbit', 0, { to, fetch: id }); note(c.flight, w, 'The ship is coming for them.');
  log(w, 'command', `The ship is going to fetch ${c.name}, from ${placeName(at)}.`, { chars: c.flight.who, room: 'bridge', sev: 2, why: `It takes about ${o.hours} ${o.hours === 1 ? 'hour' : 'hours'}${o.cost ? `, and has taken ${o.cost} star fuel` : ''}. Nobody need go outside.` }); return true;
}
// Called home, from wherever they have got to. They keep what they have, and hurry. A craft that is stranded cannot come.
export function callHome(w, c, why) {
  const f = c.flight; if (!f || f.phase === 'lost' || f.phase === 'back') return false; if (f.phase === 'prep') { scrub(w, c, f, why); return true; }
  const full = (f.out || tripOf(f)?.out || 2) * HOUR, far = f.phase === 'out' ? Math.min(full, w.t - f.t) : full; if (f.ask) f.ask.done = true; if (f.tale) { f.tale.plan = []; f.tale.over = true; }
  Object.assign(f, { phase: 'back', t: w.t, until: w.t + Math.max(10, Math.round(far * 0.7)) }); note(f, w, why); return true;
}
// The ship has arrived somewhere. Anything of ours that is stranded there is lifted straight into the hangar.
export function winch(w, at, id = null) {
  for (const c of w.craft) { const f = c.flight; if (f?.phase !== 'lost' || !(c.id === id || f.site === at)) continue; const p = crewOf(w, f); if (!p.length) { lost(w, c, f); continue; }
    for (const x of p) { think(w, x, 'The whole ship came for us', 20, 120); x.psych.loyalty = clamp(x.psych.loyalty + 8, 0, 100); } for (const x of w.craft) if (x.flight?.other === c.id) Object.assign(x.flight, { phase: 'back', t: w.t, until: w.t + HOUR });
    log(w, 'space', `${cap(c.name)} has been lifted out of the sky with a long hook, and put back in the hangar.`, { chars: f.who, room: 'hangar', sev: 3, fx: 'cheer', mine: true, why: 'The ship went for them itself.' }); home(w, c, f, p); }
}
// Or they can call for help. They do it by themselves if nobody has done anything for them by then. Where there are more people about, somebody hears it sooner.
const ALONE = 8 * HOUR;
export const heard = (w, c) => { const n = soulsAt(c.flight.site); return n > 1e5 ? 0.16 : n ? 0.11 : 0.065; }; // each hour
export function distress(w, id, self = false) {
  const c = w.craft[id], f = c?.flight; if (f?.phase !== 'lost' || f.sos) return false; f.sos = { t: w.t, next: w.t + HOUR, who: null, until: null }; note(f, w, 'They are calling for help, on every channel that there is.');
  log(w, 'space', `${cap(c.name)} is sending out a distress signal.`, { chars: f.who, room: 'comms', sev: 2, why: self ? 'Nobody had come, so they turned it on themselves.' : 'You told them to. Anybody who is passing may hear it, and some of them will stop.' }); return true;
}
function signalled(w, c, f) {
  const s = f.sos; if (!s || s.who != null && w.t < s.until) return false;
  if (s.who == null) { if (w.t < s.next) return false; s.next = w.t + HOUR; if (!chance(w, heard(w, c))) return false; s.who = Math.floor(range(w, 0, SAMARITANS.length)); s.t = w.t; s.until = w.t + Math.round(range(w, 2, 7)) * HOUR; const a = SAMARITANS[s.who]; note(f, w, `They have been heard, by ${a.who}.`); log(w, 'space', `Somebody has answered ${c.name}: ${a.who}.`, { chars: f.who, room: 'comms', sev: 2, why: `They will be there in about ${Math.round((s.until - w.t) / HOUR)} hours.` }); return true; }
  const a = SAMARITANS[s.who]; if (a.fee) for (const k in f.haul) f.haul[k] *= 1 - a.fee; c.cond = Math.max(c.cond, 30); Object.assign(f, { phase: 'back', t: w.t, until: w.t + (f.out || tripOf(f).out) * HOUR, sos: null }); for (const x of crewOf(w, f)) think(w, x, 'A stranger stopped to help', 14, 90); for (const x of w.craft) if (x.flight?.other === c.id && x.flight.phase !== 'back') Object.assign(x.flight, { phase: 'back', t: w.t, until: f.until });
  note(f, w, a.say); log(w, 'space', `${cap(c.name)} has been found by ${a.who}, and is on the way home. ${a.say}`, { chars: f.who, room: 'hangar', sev: 3, fx: 'cheer', mine: true, why: 'They heard the distress signal.' }); return true;
}
// Nobody came, so they come home by themselves, or most of them do.
function limp(w, c, f, p) {
  for (const x of p) { if (chance(w, 0.22)) { x.room = null; die(w, x, `out at ${placeName(f.site)}, waiting for somebody to come`); } else { x.needs.health = Math.min(x.needs.health, 22); think(w, x, 'Nobody came for us', -20, 160); } }
  c.cond = Math.min(c.cond, 12); if (!crewOf(w, f).length) return lost(w, c, f);
  f.phase = 'back'; f.t = w.t; f.until = w.t + (f.out || tripOf(f).out) * 2 * HOUR; f.haul = {}; log(w, 'space', `${cap(c.name)} is moving. They have got it going with a belt and a great deal of bad language, and are on the way home.`, { chars: f.who, sev: 3, why: 'Nobody was sent, and they stopped waiting.' });
}
function lost(w, c, f) { finish(w, 'flight', 'c' + c.id, 'failed', 'It came home with nobody in it.'); log(w, 'space', `${cap(c.name)} came home on its autopilot, with nobody in it.`, { room: 'hangar', sev: 3, why: `It had been to ${placeName(f.site)}.` }); c.flight = null; c.cond = Math.min(c.cond, 10); }

// --- the work, and the way back --------------------------------------------------
function gather(w, c, f, p) {
  f.phase = 'back'; f.t = w.t; f.until = w.t + (f.out || tripOf(f).out) * HOUR;
  if (f.kind === 'rescue') { const o = w.craft[f.other], g = o.flight; if (g?.phase === 'lost') { g.phase = 'back'; g.t = w.t; g.until = f.until; g.haul = Object.fromEntries(Object.entries(g.haul).map(([k, v]) => [k, v * 0.5])); for (const x of crewOf(w, g)) { think(w, x, 'They came for us', 16, 90); for (const y of p) x.rel[y.id].aff = clamp(x.rel[y.id].aff + 30, -100, 100); } note(f, w, `${cap(o.name)} is under tow.`); } return; }
  f.did = true; const t = tripOf(f), seam = worked(w, f.site), blind = depthAt(w, f.site) < 2; visit(w, f.site); // nobody had looked first
  if (f.gear.includes('aidkit')) for (const x of p) { x.needs.health = Math.max(x.needs.health, Math.min(78, x.needs.health + 14)); for (const y of x.ills || []) if (['burn', 'break'].includes(y.id)) y.sev *= 0.6; }
  if (f.site === 'marrow' && chance(w, f.gear.includes('samples') ? 0.05 : 0.22)) afflict(w, pick(w, p), 'marrow', range(w, 8, 16), 'on the way home'); // good lids make good neighbours
  const q = clamp(0.55 + Math.max(...p.map((x) => suited(x, t.skills))) / 18, 0.6, 1.5) * (0.75 + c.cond / 350) * f.yield * (0.95 + 0.1 * duty(w, 'charts')) * (1 + 0.08 * Math.max(0, p.length - (t.kind === 'expedition' ? 3 : 1))) * (1 + f.gear.reduce((s, g) => s + (GEAR[g].haul || 0) + helps(p, g, t.skills) * 0.5, 0)); // and many hands, well equipped
  for (const k in t.haul) f.haul[k] = (f.haul[k] || 0) + t.haul[k] * q * range(w, 0.8, 1.2);
  if (seam) { f.haul[seam.res] = (f.haul[seam.res] || 0) + seam.n * q; note(f, w, `They worked the ${WORDS[seam.res]} while they were there.`); }
  for (const k of t.finds || []) if (chance(w, 0.3)) (f.finds ||= []).push(k);
  for (const x of p) { for (const k of t.skills) gainXp(x, k, 150, 1.5); gainXp(x, 'Spacecraft Piloting', 120, 1.5); }
  // Something goes wrong or it does not: good hands and a sound craft make most of the difference.
  const risk = t.risk * (posted(w, f.site) ? 1.3 : 1) * (blind ? 1.3 : 1) * factor(w, 'risk') * (1.35 - flying(p[0]) / 20) * (1.35 - c.cond / 160) * (1.2 - 0.4 * duty(w, 'charts')); c.cond = clamp(c.cond - range(w, 6, 13) - t.risk * 14, 5, 100);
  if (chance(w, risk * 0.8)) { const x = pick(w, p); hurt(w, x, Math.min(range(w, 10, 34) * (1 - guard(p, f.gear)), Math.max(0, x.needs.health - 10)), `hurt at ${placeName(f.site)}`); c.cond = clamp(c.cond - range(w, 5, 22), 5, 100); note(f, w, `${x.name} has been hurt, but not badly enough to stop talking about it.`); if (chance(w, risk * 0.4)) return strand(w, c, f); }
}
const WORDS = { ...RES_NAMES, water: 'ice', parts: 'useful parts' };
export const haulText = (h) => Object.entries(h).filter(([, v]) => v >= 1).map(([k, v]) => `${Math.round(v)} ${WORDS[k]}`).join(', ');
function home(w, c, f, p) {
  const free = ROOM.hangar.free; unpack(w, f); c.flight = null; let i = 0;
  for (const x of p) { const s = pick(w, free); Object.assign(x, { status: 'ok', room: 'hangar', x: s.x, y: s.y, trail: [{ x: s.x, y: s.y }], act: null, flown: w.t + 7 * HOUR }); x.psych.boredom = clamp(x.psych.boredom - 60, 0, 100); x.psych.stress = clamp(x.psych.stress - 8, 0, 100); x.needs.rest = Math.min(x.needs.rest, 45 - i++); think(w, x, 'Went outside', 12, 90); remember(w, x, `Flew to ${placeName(f.site)}.`, 8); for (const y of p) if (x !== y) { x.rel[y.id].aff = clamp(x.rel[y.id].aff + 10, -100, 100); x.rel[y.id].fam = Math.min(100, x.rel[y.id].fam + 25); } }
  // Only so much fits.
  const hold = MODELS[c.type].hold, all = Object.values(f.haul).reduce((s, v) => s + v, 0), full = all > hold; if (full) for (const k in f.haul) f.haul[k] *= hold / all;
  const got = []; for (const k in f.haul) { const n = Math.min(f.haul[k], CAPS[k] - w.res[k]); (barred(k) ? gain : add)(w, k, f.haul[k], 'Flights home'); if (n < f.haul[k] - 1) got.push(k); }
  const t = tripOf(f); if (t.point && f.kind === 'expedition') w.labs[t.point]++;
  for (const k of f.finds || []) find(w, f, p, k);
  if (f.kind !== 'rescue' && t.out >= 3) for (const o of alive(w)) think(w, o, `Heard about ${placeName(f.site)}`, 3, 30);
  const text = haulText(f.haul); for (const k in f.haul) made(w, 'hangar', { k, n: f.haul[k], mine: !f.self }); finish(w, 'flight', 'c' + c.id, 'done', text ? `Brought ${text}.` : ''); log(w, 'space', `${say(w, f, pick(w, RETURNS))} ${f.kind === 'rescue' ? 'Everybody who went out has come back.' : text ? `In the hold: ${text}.` : 'The hold is empty.'}`, { chars: f.who, room: 'hangar', sev: 3, why: `${KINDS[f.kind]}: ${cap(placeName(f.site))}.${got.length ? ' There was no room to store all of it.' : ''}${full ? ' The hold was full to the hatch.' : ''}` });
  c.last = { site: f.site, kind: f.kind, t: w.t, text }; if (f.did) flightHome(w, c, f, p);
}
export function find(w, f, p, k) {
  const a = p[0], at = placeName(f.site), why = `Brought back from ${at}.`; let x = null;
  if (k === 'artifact') { const n = pick(w, ARTIFACTS); if (w.phenomena.some((q) => q.name === n)) return add(w, 'parts', 10); x = notice(w, 'artifact', n, 'archive', { strange: range(w, 1, 1.9), desc: `${a.name} has brought back ${n} from ${at}. It was heavier on the way home.`, why }); }
  else if (k === 'plant') x = notice(w, 'plant', `the ${pick(w, PLANTS.adj)} ${pick(w, PLANTS.noun)}`, 'hydroponics', { strange: range(w, 0.9, 1.7), desc: `Something from ${at} has been planted in Hydroponics. It has already introduced itself to the lettuce.`, why });
  else if (k === 'sky') x = notice(w, 'astronomical', `the Night at ${at}`, 'observation', { strange: 1.3, desc: `Those who went to ${at} have stopped trying to describe it, and have started humming it instead.`, why });
  else if (k === 'creature') {
    if (shut('xenolab')) return add(w, 'crops', 8);
    const d = pick(w, NEW_CREATURES.filter((s) => !w.specimens.some((q) => q.name === s.name))); if (!d) return; const u = ROOM.xenolab.equip[w.specimens.length % 3].use, id = w.specimens.length;
    w.specimens.push({ id, ...d, agitation: 45, escaped: false, room: 'xenolab', x: u.x, y: u.y, tx: u.x, ty: u.y }); x = notice(w, 'specimen', d.name, 'xenolab', { creature: id, desc: d.desc, quiet: true }); w.labs.bio++;
    log(w, 'odd', `There is a new specimen in Xenobiology: ${d.name}, ${d.desc}.`, { chars: [a.id], room: 'xenolab', sev: 2, why });
  }
  if (x) for (const c of p) expose(w, c, x, 24, 'They were there');
}

// --- the rota: flights that go every few days without being asked for again ---------------
export const EVERY = [2, 3, 5, 7];
export const rotaFor = (w, id) => w.rota.find((r) => r.trip === id);
// Every how many days, or 0 to stop. A new one goes as soon as it can.
export function setRota(w, id, days) {
  const t = tripById(id), r = rotaFor(w, id); if (!t || (days && systemOf(t.site) !== STAR_SYSTEM) || (days && !EVERY.includes(days))) return false;
  if (!days) w.rota = w.rota.filter((x) => x !== r); else if (r) { r.next += (days - r.every) * DAY; r.every = days; r.next = Math.max(w.t, r.next); } else w.rota.push({ trip: id, every: days, next: w.t, last: null, why: null, told: 0 });
  return true;
}
const KEEP = 0.88; // no sense in fetching what there is no room for
// A single flight that goes as soon as there is a craft and somebody to fly it, ahead of the rota.
export function setSortie(w, id, drop = false) {
  if (drop) { const n = w.sorties.length; finish(w, 'flight', 's' + id, 'dropped'); w.sorties = w.sorties.filter((s) => s.id !== id); return w.sorties.length < n; }
  if (!tripById(id) || systemOf(tripById(id).site) !== STAR_SYSTEM || w.sorties.length >= 6) return false; w.sorties.push({ id: w.nextId++, trip: id, t: w.t, why: null }); job(w, 'flight', 's' + w.sorties.at(-1).id, { trip: id }); return true;
}
function rotaHour(w) {
  const held = new Set();
  for (const s of w.sorties.slice()) {
    const t = tripById(s.trip), o = trips(w, t.site).find((x) => x.trip === t); s.why = held.has(t.craft) ? 'There is another flight before it.' : w.rooms.hangar.hazard ? 'The hangar is not safe.' : o.why;
    launching = s; const gone = !s.why && launch(w, o.craft, t.site, s.trip); launching = null; if (gone) w.sorties = w.sorties.filter((x) => x !== s); else held.add(t.craft);
  }
  for (const r of w.rota) {
    if (w.t < r.next) continue; const t = tripById(r.trip); if (held.has(t.craft)) { r.why = 'A flight that you asked for goes first.'; continue; } const main = Object.keys(t.haul).sort((a, b) => t.haul[b] - t.haul[a])[0], o = trips(w, t.site).find((x) => x.trip === t);
    if (flights(w).some((c) => c.flight.trip === r.trip)) { r.why = 'The last one is not back yet.'; continue; }
    if (t.kind !== 'expedition' && w.res[main] > CAPS[main] * KEEP) { r.why = `There is no room for more ${WORDS[main]}.`; continue; }
    r.why = w.rooms.hangar.hazard ? 'The hangar is not safe.' : o.why;
    if (!r.why && launch(w, o.craft, t.site, r.trip, null, 'rota')) { r.last = w.t; r.next = w.t + r.every * DAY; r.told = 0; } else if (r.why && w.t - r.next > 10 * HOUR && !r.told) { r.told = w.t; log(w, 'space', `The regular flight to ${placeName(t.site)} is late.`, { room: 'hangar', sev: 2, why: r.why }); }
  }
}

// --- left to themselves -------------------------------------------------------------
function judgement(w) {
  for (const c of stranded(w)) if (w.t - c.flight.t > 4 * HOUR) rescue(w, c.id, true); // nobody waits for permission for this
  if (w.jump) return; if (w.t >= 420) rotaHour(w);
  if (w.policy.flight !== 'own' || w.rooms.hangar.hazard || w.t < 720) return;
  const out = (k) => flights(w).some((c) => tripOf(c.flight)?.haul[k]), R = w.res, go = (id) => { const t = tripById(id), o = trips(w, t.site).find((x) => x.trip === t); return o && !o.why && w.craft[o.craft].cond > 45 && launch(w, o.craft, t.site, id, null, true); };
  const { fuel, bucket, ore, ice } = STAR_SYSTEM.staples;
  if (R.fuel < 330 * SCALE && !out('fuel')) go(fuel) || (R.fuel < 200 * SCALE && go(bucket));
  else if ((R.parts + R.ore * 0.7 < 50 * SCALE || R.iron + R.ore * 0.25 < 8 * SCALE || R.copper + R.ore * 0.13 < 5 * SCALE) && !out('ore')) go(ore); else if (R.water < 220 * SCALE && !out('water')) go(ice);
}
