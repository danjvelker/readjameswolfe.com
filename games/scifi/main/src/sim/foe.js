// The OAH (data/foe.js), and what the bridge can do about them: shields, a scrambler, lasers and a lockdown. And the quiet
// watch, which is what the signal room does when it is not looking at another star.
// They take notice of us, from 0 to 100. It goes up by itself for as long as we stay, and faster with what we do, and
// where there are more of them. Keeping quiet at a safe planet in a system that is half theirs, it takes about a week. When it is nearly full, one of them comes. It fires now and then until it is shot down, given the slip, or bored.
// It is never more than a nuisance to a ship that puts its shields up and leaves. It is a good deal worse for one that cannot.
//   w.foe = { awake, notice, raid: { kind, hp, t, at, phase: coming | here | after, until, next, shots }, calm: no raid until then, beaten, seen: [kinds],
//     up: whether the shields are, charge: 0 to 100, scramble: until when, rest: when it can be done again, fire: whether the lasers are to, lock: lockdown, shot: for the picture }
//     call: what the bridge has called people for, and not had yet: see “the emergency buttons” below }
//   w.heard = { site: hours of listening }   w.sightNext
import { FOE, PRESENCE, DANGER, ARMS, RAIDERS, HYMNS, HITS, AWAKE, SIGHTS } from '../data/foe.js?v=69adc47630';
import { LENGTHS } from '../data/sizes.js?v=69adc47630';
import { STAR_SYSTEM, SYSTEMS, placesIn, placeById, systemOf } from '../data/starsystem.js?v=69adc47630';
import { RES_NAMES } from '../data/materials.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS, shut, lit, outdoors, roomDistance } from './map.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { add, gain, use, hurt, setHazard, equipName } from './systems.js?v=69adc47630';
import { working } from './capacity.js?v=69adc47630';
import { better, factor, extra } from './boons.js?v=69adc47630';
import { woe } from './settings.js?v=69adc47630';
import { riches } from './probes.js?v=69adc47630';
import { callHome, placeName } from './missions.js?v=69adc47630';
import { recall } from './digs.js?v=69adc47630';
import { send } from './attention.js?v=69adc47630';
import { bestSkill } from './crew.js?v=69adc47630';
import { engineWhy } from './engines.js?v=69adc47630';
import { notice, expose } from './phenomena.js?v=69adc47630';
import { setOrbit, canOrbit, canMove, orbitHours, orbitChecks, orbitName } from './orbit.js?v=69adc47630';
import { traderOf, plainly } from './trade.js?v=69adc47630';
import { isOut } from './outside.js?v=69adc47630';
import { alive, cap, chance, clamp, log, pick, range, show, think, DAY } from './util.js?v=69adc47630';

const HOUR = 60, NEED = 5, LEAST = 80, FLOOR = 22, LINGER = 0.62; // LINGER: how much they notice in an hour, of a ship that is only there
export const foeState = () => ({ foe: { awake: false, notice: 0, raid: null, calm: 0, beaten: 0, seen: [], up: false, charge: 100, scramble: 0, rest: 0, fire: true, lock: false, shot: 0, call: {} }, heard: {}, sightNext: 360 + 1.5 * DAY });
const post = (type) => EQUIP_SPOTS.find((s) => s.type === type), has = (w, type) => { const s = post(type); return !!s && !w.equip[s.id].off; };

// --- where they are ------------------------------------------------------------------------------------
export const presence = (id) => PRESENCE[id] || 0;
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
// The places in a system where one of them is always waiting. Where there are hardly any, it is only the furthest belt.
export function posts(w, sys = STAR_SYSTEM) {
  const p = presence(sys.id); if (!p) return []; const au = (b) => b.au ?? (b.innerAU ? (b.innerAU + b.outerAU) / 2 : 1), safe = new Set(Object.values(sys.staples).slice(0, p >= 80 ? 1 : p >= 70 ? 2 : 3).map((id) => placeOfTrip(sys, id)));
  const all = placesIn(sys).filter((b) => b.id !== sys.star.id), l = all.filter((b) => !safe.has(b.id)).sort((a, b) => au(b) - au(a)); if (p < 8) return sys.belts.slice().sort((a, b) => au(b) - au(a)).slice(0, 1).map((b) => b.id);
  return l.map((b, i) => [b.id, hash(b.id + w.seed) + i / l.length * 0.5]).sort((a, b) => a[1] - b[1]).slice(0, Math.max(1, Math.round(all.length * p / 100))).map(([id]) => id);
}
const placeOfTrip = (sys, id) => id.replace(/-(scoop|mine|bucket|ice)$/, '');
export const posted = (w, site) => { const s = systemOf(site); return !!s && w.foe.awake && posts(w, s).includes(site); };
// Whether we would know: a probe has looked for what is dangerous there, or we have been listening for long enough.
export const sure = (w, site) => (w.survey[site]?.depth ?? 0) >= 2 || heardAll(w, site);

// How much of one place is theirs, so that the average over the whole system is what the system says. Nobody knows until they have looked.
export function share(w, site) {
  const s = systemOf(site), p = s ? presence(s.id) : 0; if (!p) return 0; const all = placesIn(s).filter((b) => b.id !== s.star.id), l = posts(w, s), low = (id) => Math.min(38, p * (0.1 + 0.18 * hash(id + 'q' + w.seed)));
  if (!l.includes(site)) return Math.round(low(site)); const rest = all.reduce((n, b) => n + (l.includes(b.id) ? 0 : low(b.id)), 0); return Math.round(clamp((p * all.length - rest) / l.length + (hash(site + 'q' + w.seed) - 0.5) * 4, 45, 99));
}
export const danger = (p) => DANGER.find(([n]) => p < n);
// What a ship ought to have before it goes there: a line for the list in travel.js, or null.
export function armsWhy(w, to) {
  const p = presence(to); if (!w.foe.awake || p < ARMS.shields) return null; const want = p >= ARMS.lasers ? 'lasers' : 'shields', have = want === 'lasers' ? hasLasers(w) : hasShields(w);
  return { key: 'arms', ok: have, text: have ? `${p}% of it belongs to the OAH. We have ${want}` : `${p}% of it belongs to the OAH. ${want === 'lasers' ? 'We would have to fight our way in, and there are no lasers' : 'Nobody should go without shields, and there are none'}`, go: have ? null : `improve:${want}` };
}

// --- being noticed --------------------------------------------------------------------------------------
export const scrambled = (w) => w.t < w.foe.scramble;
export function stir(w, n) { const F = w.foe, p = presence(w.system); if (!F.awake || !p) return; F.notice = clamp(F.notice + n * p / 100 * better(w, 'quiet') * (scrambled(w) ? 0.2 : 1), 0, 100); }
export const NOTICED = [[25, 'They have not noticed us'], [50, 'One of them has looked up'], [75, 'They know that somebody is here'], [90, 'They are looking for us'], [101, 'They have our signal']];
export const noticed = (w) => NOTICED.find(([n]) => w.foe.notice < n)[1];
// A voyage that begins on the derelict is left alone until it has found its feet.
// It is told about them as soon as it has looked at somewhere that they have.
const ready = (w) => !w.restore || w.visited.length >= 4 || w.scan?.known.some((id) => presence(id) >= 14);
export function wake(w) { const F = w.foe; if (F.awake || !ready(w)) return; F.awake = true; if (w.restore) { F.calm = w.t + 1.5 * DAY; log(w, 'command', AWAKE, { room: 'bridge', sev: 3, why: 'How many of them there are at any star is shown with the rest of what is known about it. The shields can be seen to on the bridge, under Upgrades.' }); } }

// --- the shields ------------------------------------------------------------------------------------------
export const hasShields = (w) => has(w, 'shieldpost'), hasLasers = (w) => has(w, 'gunnery');
export const shieldWhy = (w) => (!hasShields(w) ? 'The shield station has never been finished. See Upgrades, on the bridge.' : !working(w, 'shieldpost') ? 'The shield station is broken.' : w.rooms.bridge.power < 0.4 ? 'There is no power on the bridge.' : !w.foe.up && w.foe.charge < 8 ? 'The shields are empty, and have to fill.' : null);
export const shieldHours = (w) => LENGTHS.shields * better(w, 'shields') * w.foe.charge / 100;
export function shields(w, up, self = null) {
  const F = w.foe; if (up === F.up || (up && shieldWhy(w))) return false; F.up = up;
  log(w, 'command', up ? 'The shields are up.' : 'The shields are down.', { room: 'bridge', sev: up ? 2 : 1, why: up ? `${self || 'You gave the word.'} They will hold for about ${Math.max(1, Math.round(shieldHours(w)))} ${Math.round(shieldHours(w)) <= 1 ? 'hour' : 'hours'}.` : self || 'You gave the word.' }); return true;
}
// --- the scrambler ---------------------------------------------------------------------------------------
export const scrambleHours = (w) => LENGTHS.scramble * better(w, 'scramble');
export const scrambleWhy = (w) => (scrambled(w) ? 'It is running now.' : w.t < w.foe.rest ? `It is cooling down, and wants ${Math.ceil((w.foe.rest - w.t) / HOUR)} more ${Math.ceil((w.foe.rest - w.t) / HOUR) === 1 ? 'hour' : 'hours'}.` : !EQUIP_SPOTS.some((s) => s.type === 'sensor' && s.room === 'bridge' && !w.equip[s.id].broken) ? 'The sensor array on the bridge is broken.' : w.rooms.bridge.power < 0.4 ? 'There is no power on the bridge.' : w.res.battery < 30 ? 'The batteries are too low.' : null);
export function scramble(w, self = null) {
  if (scrambleWhy(w)) return false; const F = w.foe; use(w, 'battery', 30, 'The scrambler'); F.scramble = w.t + scrambleHours(w) * HOUR; F.rest = F.scramble + 4 * HOUR;
  log(w, 'command', 'Their scanners are being scrambled.', { room: 'bridge', sev: 2, why: `${self || 'Every channel that they use is full of a song about a goat.'} It lasts for about ${Math.round(scrambleHours(w))} hours. If we move now, they cannot follow.` }); return true;
}
export function fire(w, on) { w.foe.fire = !!on; return true; }

// --- everybody home -----------------------------------------------------------------------------------------
export const abroad = (w) => w.craft.filter((c) => c.flight && !['lost', 'back'].includes(c.flight.phase)).length + (w.digs.party && w.digs.party.phase !== 'back' ? 1 : 0);
export const away = (w) => w.craft.filter((c) => c.flight).length + (w.digs.party ? 1 : 0);
export function recallAll(w) {
  const n = abroad(w); if (n) call(w, 'home'); for (const c of w.craft) if (c.flight) callHome(w, c, 'Everybody has been called home.'); recall(w); for (const c of alive(w)) if (isOut(c) && c.act?.task) c.act = null;
  if (n) log(w, 'command', `Everybody has been called home. ${n} ${n === 1 ? 'craft is' : 'craft are'} on the way.`, { room: 'hangar', sev: 2, why: 'They drop whatever they were doing, and come back faster than they went out.' }); return n > 0;
}
export function lockdown(w, on) {
  const F = w.foe; if (!!on === F.lock) return false; F.lock = !!on; if (on) { call(w, 'lock'); recallAll(w); } else for (const c of alive(w)) if (c.drives.curiosity > 0.6) think(w, c, 'The doors are open again', 4, 16);
  log(w, 'command', on ? 'Lockdown. Everybody is to come home, and nobody is to leave.' : 'The lockdown is over. People may come and go.', { room: 'bridge', sev: on ? 3 : 2, why: on ? 'The red lamps on the bridge stay lit until you lift it.' : 'The red lamps are out.' }); return true;
}

// --- running away ------------------------------------------------------------------------------------------
// The nearest places to go, the safest first: [{ id, hours, known, bad }].
// The usual orbit, a long way out from everything, is always known, and there is never one of them in it.
export function havens(w) {
  return [...(canMove(w, 'star') ? [{ id: 'star', hours: orbitHours(w, 'star'), known: true, bad: false }] : []), ...[...STAR_SYSTEM.bodies, ...STAR_SYSTEM.comets].filter((b) => canOrbit(b.id) && canMove(w, b.id)).map((b) => ({ id: b.id, hours: orbitHours(w, b.id), known: sure(w, b.id), bad: sure(w, b.id) && posted(w, b.id) }))].sort((a, b) => a.bad - b.bad || b.known - a.known || a.hours - b.hours);
}
export const fleeWhy = (w) => (w.jump ? 'We are between stars.' : w.orbit.going ? 'We are going already.' : w.spool ? 'The ship is getting ready to jump.' : !havens(w).length ? orbitChecks(w, 'star').find((c) => !c.ok && !c.soft)?.text || 'There is nowhere to go.' : null);
export function flee(w, to = null) {
  const l = havens(w), h = l.find((x) => x.id === to) || l[0]; if (fleeWhy(w) || !h) return false; shields(w, true); scramble(w); recallAll(w); return setOrbit(w, h.id);
}

// --- the emergency buttons ---------------------------------------------------------------------------------
// Each is one order to the whole ship. Nobody has to be in the chair. The people who are right for it drop what they are doing, or
// get out of bed, and run: one to a post, and everybody else stays where they are. When somebody gets there, it happens. Nobody has
// to be told twice: once the shields are up they are kept up, and whoever is at them can ask for an engineer.
//   w.foe.call = { shields: { t }, scramble: { t }, jump: { t, to }, home: { t }, lock: { t } }
const SLOW = 30; // minutes. If nobody has got there by then, somebody who is nearer does it with one hand, badly
const first = (...l) => { for (const t of l) { const s = EQUIP_SPOTS.find((e) => e.type === t && e.room === 'bridge'); if (s) return s; } return null; };
const CALLS = {
  shields: { at: () => first('shieldpost'), label: 'To the shields', why: 'You have called for the shields.', skills: ['Electrical Engineering', 'Physics', 'Starship Command', 'Electronics'] },
  scramble: { at: () => first('gunnery', 'sensor'), label: 'To the scrambler, and the guns', why: 'You have called for a scramble.', skills: ['Sensor Operation', 'Security', 'Electronics', 'Starship Command'] },
  jump: { at: () => first('helmpost', 'helm'), label: 'To the thrusters', why: 'You have called for a jump.', skills: ['Astrogation', 'Aerospace Engineering', 'Navigation', 'Starship Command'] },
  home: { room: 'hangar', label: 'Seeing everybody in', why: 'You have called everybody home.', skills: ['Logistics', 'EVA', 'Aerospace Engineering'] },
  lock: { room: 'loading', label: 'Seeing that the doors are shut', why: 'You have called a lockdown.', skills: ['Security', 'EVA', 'Discipline'] },
};
const roomOf = (k) => (CALLS[k].at ? 'bridge' : !shut(CALLS[k].room) ? CALLS[k].room : 'hangar'), keyOf = (k) => `station:${CALLS[k].at ? CALLS[k].at()?.type : k}`;
// What there is to run to, for the list of tasks: [{ room, target, label, why, skills, spot }].
export const urgent = (w) => Object.keys(w.foe?.call || {}).filter((k) => CALLS[k] && (!CALLS[k].at || CALLS[k].at())).map((k) => ({ room: roomOf(k), target: CALLS[k].at ? CALLS[k].at().type : k, label: CALLS[k].label, why: CALLS[k].why, skills: CALLS[k].skills, spot: CALLS[k].at?.().use || null }));
// Who has gone to see to it, if anybody has.
export const answered = (w, k) => alive(w).find((c) => c.act?.taskKey === keyOf(k)) || null;
const there = (w, k) => answered(w, k)?.act.phase === 'do', NOT = new Set(['patient', 'detained', 'away', 'intervene', 'sneak', 'meltdown']);
const may = (c) => c.status === 'ok' && c.act && !c.young && !NOT.has(c.act.kind) && !c.act.task?.emergency && !(c.act.task?.type === 'station') && c.needs.health > 40 && !outdoors(c.x, c.y);
// The best of them for it: how good they are, and then how far away. Anybody who is asleep is got up.
function summon(w, t, why) {
  if (!t || t.claims >= t.slots) return null; const rate = (c) => bestSkill(c, t.skills || []) * 1.3 - roomDistance(c.x, c.y, t.room) * 0.35 + (c.dept === t.dept ? 5 : 0) - (c.act.kind === 'sleep' ? 5 : 0) - (c.act.task?.crisis ? 40 : 0);
  const c = alive(w).filter(may).sort((a, b) => rate(b) - rate(a))[0]; if (!c) return null; if (c.act.kind === 'sleep') think(w, c, 'Dragged out of bed', -4, 10); c.after = null; send(w, c, t, why); return c;
}
function call(w, k, more = {}) { w.foe.call[k] = { t: w.t, ...more }; }
export function callOut(w) { for (const k of Object.keys(w.foe.call)) { const t = w.tasks[keyOf(k)]; if (t && !answered(w, k)) summon(w, t, CALLS[k].why); } }
// Shields up and scramble, in one go.
export function brace(w, on = true) {
  const F = w.foe; if (!on) { const was = F.up || F.call.shields || F.call.scramble; delete F.call.shields; delete F.call.scramble; if (F.up) shields(w, false); return !!was; }
  const s = !F.up && !shieldWhy(w), c = !scrambleWhy(w); if (!s && !c) return false; if (s) call(w, 'shields'); if (c) call(w, 'scramble');
  log(w, 'command', s ? 'All hands: shields up, and scramble.' : 'All hands: scramble.', { room: 'bridge', sev: 2, why: 'Whoever is best at it has been sent running to the bridge.' }); return true;
}
export const braceWhy = (w) => { const s = w.foe.up ? 'up' : shieldWhy(w), c = scrambleWhy(w); return s && c ? (s === 'up' ? c : s) : null; };
// Jump to nearest: the nearest place that nobody has looked at, or the nearest that is known to be safe. { id, hours }, or null.
export const nearest = (w, kind) => havens(w).filter((h) => (kind === 'unknown' ? !h.known : h.known && !h.bad)).sort((a, b) => a.hours - b.hours)[0] || null;
export function hop(w, kind) {
  const h = nearest(w, kind); if (fleeWhy(w) || !h) return false; call(w, 'jump', { to: h.id }); if (w.foe.raid) brace(w); recallAll(w);
  log(w, 'command', `All hands: we are going to ${orbitName(h.id)}.`, { room: 'bridge', sev: 2, why: `${kind === 'unknown' ? 'Nobody knows what is there.' : 'It is the nearest place that we know to be safe.'} The course plots itself. We go as soon as there is somebody at the thrusters, and everybody is aboard.` }); return true;
}
export function unhop(w) { if (!w.foe.call.jump && !w.orbit.wait) return false; delete w.foe.call.jump; setOrbit(w, null); return true; }
function callsStep(w) {
  const F = w.foe, C = F.call; for (const k in C) {
    const late = w.t - C[k].t >= SLOW, ready = there(w, k) || late;
    if (k === 'shields') { if (F.up || (shieldWhy(w) && !/empty|broken/.test(shieldWhy(w))) || w.t - C[k].t > 4 * HOUR) delete C[k]; else if (ready && !shieldWhy(w)) { const c = answered(w, k); shields(w, true, c?.act.phase === 'do' ? `${c.name} got there first, and did it.` : 'Nobody had got there yet, so it was done from the next chair, with one hand.'); delete C[k]; } }
    else if (k === 'scramble') { if (scrambled(w) || scrambleWhy(w)) delete C[k]; else if (ready) { const c = answered(w, k); scramble(w, c?.act.phase === 'do' ? `${c.name} is doing it, and is enjoying it.` : null); delete C[k]; } }
    else if (k === 'jump') { if (w.orbit.going || w.orbit.wait || w.jump || w.spool) delete C[k]; else if (ready || extra(w, 'pilot')) { const to = C[k].to; delete C[k]; if (!setOrbit(w, to)) log(w, 'command', 'The ship has not moved.', { room: 'bridge', sev: 2, why: orbitChecks(w, to).find((c) => !c.ok && !c.soft)?.text || 'It is there already.' }); } }
    else if (k === 'home') { if (!away(w)) delete C[k]; } else if (w.t - C[k].t > 40) delete C[k];
  }
  callOut(w); // anybody who could not go has somebody sent in their place
  for (const t of ['shieldpost', F.raid?.phase === 'here' && 'gunnery']) { const k = t && w.tasks[`station:${t}`]; if (k && (F.up || F.raid) && !alive(w).some((c) => c.act?.taskKey === k.key)) summon(w, k, 'Somebody has to be at it for as long as it is wanted.'); } // and they are relieved, when they have had enough
  // Whoever is at the shields can see what is wrong before anybody else can, and has a microphone.
  const op = (F.up || F.raid) && alive(w).find((c) => c.act?.phase === 'do' && ['shieldpost', 'gunnery'].includes(c.act.task?.target)); if (!op || w.t < (F.asked || 0)) return;
  const bad = EQUIP_SPOTS.filter((s) => (['shieldpost', 'gunnery', 'sensor'].includes(s.type) && s.room === 'bridge') || ['coolant', 'core', 'greatcore'].includes(s.type)).map((s) => w.equip[s.id]).filter((e) => !e.off && (e.broken || e.cond < 45)).sort((a, b) => b.broken - a.broken || a.cond - b.cond);
  for (const e of bad) { const t = w.tasks[`repair:${e.id}`] || w.tasks[`maintain:${e.id}`]; if (!t || t.claims) continue; const c = summon(w, t, `${op.name} called for an engineer`); if (!c) return; F.asked = w.t + 25; log(w, 'command', `${op.name} has called for ${c.name}, from the bridge: the ${equipName(w, e.id)} ${e.broken ? 'has gone' : 'is going'}.`, { chars: [op.id, c.id], room: 'bridge', sev: 2, why: 'They did not wait to be asked.' }); return; }
}

// --- one of them ------------------------------------------------------------------------------------------
// `soon`: it is here already. `near`: it is close by, and there is less than an hour.
export function raid(w, soon = false, near = false) {
  const F = w.foe, p = presence(w.system), l = Object.keys(RAIDERS).filter((k) => p >= RAIDERS[k].from), kind = l[Math.min(l.length - 1, Math.floor(range(w, 0, l.length) * 0.99))], seen = !soon && ears(w).on, d = RAIDERS[kind]; if (F.raid) return;
  F.raid = { kind, hp: d.hp, t: w.t, at: w.orbit.at, phase: seen ? 'coming' : 'here', until: w.t + (seen ? Math.round(Math.min(near ? 90 : 11 * HOUR, (near ? range(w, 35, 60) : ears(w).room === 'comms' ? range(w, 240, 390) : range(w, 110, 190)) * better(w, 'early'))) : 0), next: 0, shots: 0 }; F.notice = Math.max(F.notice, 88); F.calm = w.t + range(w, 2.5, 5) * DAY;
  if (seen) log(w, 'command', `Something has locked onto our signal, and is closing in. It is ${d.name}, of the OAH, and it will be here in about ${F.raid.until - w.t < 75 ? `${Math.round((F.raid.until - w.t) / 5) * 5} minutes` : `${Math.round((F.raid.until - w.t) / 60)} hours`}.`, { room: ears(w).room || 'bridge', sev: 3, why: near ? 'It was sitting there with its lamps out. There is time for the shields.' : 'The quiet watch heard it. There is time to call everybody home, and to go.' }); else here(w, soon ? 'It was waiting here.' : `Nobody heard it coming. ${ears(w).why}`);
}
function here(w, why) {
  const F = w.foe, r = F.raid, d = RAIDERS[r.kind]; Object.assign(r, { phase: 'here', until: w.t + Math.round(range(w, 6, 9) * HOUR), next: w.t + 14, came: w.t, at: w.orbit.at }); if (!F.seen.includes(r.kind)) F.seen.push(r.kind);
  log(w, 'command', `${cap(d.name)} of the OAH is here. ${pick(w, HYMNS)}`, { room: 'bridge', sev: 3, fx: 'impact', why: `${why} ${d.say}` }); for (const c of alive(w)) { c.needs.safety = Math.max(0, c.needs.safety - 14 * c.drives.caution); think(w, c, 'They have found us', -7, 20); }
  if (better(w, 'watch') < 1 && !F.up && !shieldWhy(w)) shields(w, true, 'The quiet cabinet did it by itself, and has apologised for not asking.');
}
function gone(w, text, why, sev = 2) { w.foe.raid = null; log(w, 'command', text, { room: 'bridge', sev, why }); }
const manned = (w, type) => alive(w).some((c) => c.act?.phase === 'do' && c.act.task?.target === type);
function shoot(w) {
  const F = w.foe, r = F.raid, d = RAIDERS[r.kind]; r.shots++; F.shot = w.t; r.next = w.t + Math.round(d.every * range(w, 0.8, 1.3));
  if (extra(w, 'minds')) scramble(w, 'The quiet cabinet did it. It has left a note.');
  if (F.up) { const s = w.equip[post('shieldpost').id]; s.cond = Math.max(4, s.cond - d.bite * range(w, 0.15, 0.6)); if (s.cond < 30 && chance(w, 0.25)) { s.broken = true; s.down = w.t; s.faults++; } F.charge = Math.max(0, F.charge - d.bite * factor(w, 'shots') * (manned(w, 'shieldpost') ? 0.35 : 0.6) / better(w, 'shields')); return; }
  const held = w.hull <= FLOOR; if (held) return gone(w, `${cap(d.name)} has stopped, and has gone away.`, 'It thinks that we are dead. Nobody is to do anything to change its mind.', 3);
  w.hull = Math.max(FLOOR - 4, w.hull - d.bite * factor(w, 'shots') * range(w, 0.7, 1.2)); const rooms = lit().filter((x) => x.id !== 'bridge'), at = pick(w, rooms).id; show(w, 'fault', at);
  if (chance(w, 0.3)) { const l = ROOM[at].equip.filter((s) => EQUIPMENT[s.type].machine && !w.equip[s.id].broken && !w.equip[s.id].off && !/core/.test(s.type)); if (l.length) { const e = w.equip[pick(w, l).id]; e.broken = true; e.cond = Math.min(e.cond, 14); e.down = w.t; e.faults++; } }
  if (chance(w, 0.1 * woe(w)) && !w.rooms[at].hazard) setHazard(w, at, 'breach', range(w, 16, 30), `A shot has gone through the ${ROOM[at].name}.`, { fx: 'impact', why: 'The shields were not up.' });
  else log(w, 'ship', `We have been hit, near the ${ROOM[at].name}. ${pick(w, HITS)}`, { room: at, sev: 2, fx: 'impact', why: `The hull is ${Math.round(w.hull)}% sound. The shields were not up.` });
  for (const c of alive(w)) if (c.room === at) { if (chance(w, 0.25)) hurt(w, c, Math.min(range(w, 5, 18), Math.max(0, c.needs.health - 20)), 'knocked down when we were hit'); } else c.psych.stress = clamp(c.psych.stress + 1, 0, 100);
}
function battle(w) {
  const F = w.foe, r = F.raid; if (!r) return; const d = RAIDERS[r.kind];
  if (w.jump) { F.raid = null; F.notice = 0; return; }
  if (r.phase === 'coming') { if (w.orbit.going || (w.orbit.at || null) !== (r.at || null)) { F.notice *= 0.6; return gone(w, `${cap(d.name)} has got to where we were. We were not there.`, 'It is going round and round, looking under things.', 2); } if (w.t >= r.until) here(w, 'It was heard on the way, and it came all the same.'); return; }
  if (r.phase === 'after') {
    if (scrambled(w)) { F.notice *= 0.4; return gone(w, `We have given ${d.name.replace(/^a /, 'the ')} the slip.`, 'It has gone off after an echo, singing.', 3); }
    if (w.orbit.going) return; if (!r.due) { r.due = w.t + Math.round(range(w, 25, 60)); return; } if (w.t >= r.due) { delete r.due; here(w, 'It followed us. Scrambled, it could not have.'); } return;
  }
  if (w.orbit.going) { if (w.t >= r.next && r.shots < 99) { shoot(w); if (!F.raid) return; } r.phase = 'after'; return; } // one for the road
  if (w.t >= r.next) shoot(w); if (!F.raid) return;
  // Somebody will have the sense to put the shields up, if you are not there to say so.
  if (!F.up && w.t - r.came > 24 && !shieldWhy(w)) shields(w, true, 'Nobody had said to, so the bridge did it by itself.');
  if (F.fire && hasLasers(w) && working(w, 'gunnery') && w.rooms.bridge.power > 0.4) {
    r.hp -= 2 * better(w, 'guns') * (manned(w, 'gunnery') ? 1.3 : 0.8) * range(w, 0.7, 1.3); use(w, 'battery', 2, 'The lasers'); F.lit = w.t;
    if (r.hp <= 0) { F.beaten++; F.notice = 20; const got = []; for (const k in d.gives) { gain(w, k, d.gives[k]); got.push(`${d.gives[k]} ${RES_NAMES[k]}`); } for (const c of alive(w)) think(w, c, 'We saw one of them off', c.drives.violence > 0.5 ? 12 : 5, 60); return gone(w, `${cap(d.name)} has come apart. It was singing until the end.`, `There was some good metal in it: ${got.join(', ')}. Nobody aboard feels the way that they thought they would.`, 3); }
  }
  if (w.t >= r.until) { F.notice = 40; gone(w, `${cap(d.name)} has gone.`, 'It has decided that we are somebody else’s job. It may be back.', 3); }
}

// --- the quiet watch ----------------------------------------------------------------------------------------
// What is listening: the signal room, or a much smaller set on the bridge. Never while the telescope is busy with another star.
export function ears(w) {
  if (w.jump) return { on: false, why: 'There is nothing to hear between stars.' };
  if (w.scan.on && !w.scan.why) return { on: false, busy: true, why: `The signal room is helping to look at ${SYSTEMS[w.scan.on].name.replace(/^The /, 'the ')}. Until that is done, nobody can say what is round the corner.` };
  const comms = ROOM.comms && !shut('comms') && w.rooms.comms.power > 0.3 && ROOM.comms.equip.some((s) => s.type === 'transmitter' && !w.equip[s.id].broken);
  if (comms) return { on: true, room: 'comms', rate: (w.attention.comms > 20 ? 1 : 0.5) * better(w, 'scan'), why: 'The signal room is listening to everything that is near us.' };
  const b = EQUIP_SPOTS.some((s) => s.type === 'sensor' && s.room === 'bridge' && !w.equip[s.id].broken) && w.rooms.bridge.power > 0.3;
  return b ? { on: true, room: 'bridge', rate: 0.5, why: shut('comms') ? 'The signal room is shut. The small set on the bridge is making do.' : 'The signal room is out of order. The small set on the bridge is making do.' } : { on: false, why: 'There is nothing aboard that can listen.' };
}
export const heardAll = (w, site) => (w.heard[site] || 0) >= NEED;
export const heardPart = (w, site) => clamp((w.heard[site] || 0) / NEED, 0, 1);
// What can be told about a place from here, before anything has been sent: the one thing that there is most of.
export const gleam = (w, site) => (heardAll(w, site) ? riches(site)[0] || null : null);
export const nextHeard = (w) => { const at = w.orbit.at && placeById(w.orbit.at), au = (b) => b.au ?? (b.innerAU ? (b.innerAU + b.outerAU) / 2 : 0), me = at ? au(at) : STAR_SYSTEM.ship; return placesIn().filter((b) => !heardAll(w, b.id)).sort((a, b) => Math.abs(au(a) - me) - Math.abs(au(b) - me))[0] || null; };
function listenHour(w) {
  const e = ears(w); if (!e.on) return; const b = nextHeard(w);
  if (b) {
    w.heard[b.id] = Math.min(NEED, (w.heard[b.id] || 0) + e.rate);
    if (heardAll(w, b.id)) { const r = gleam(w, b.id), bad = posted(w, b.id); if (bad || (r && !w.survey[b.id])) log(w, 'space', bad ? `There is singing at ${placeName(b.id)}. One of the OAH is waiting there.` : `We have been listening to ${placeName(b.id)}. There is ${RES_NAMES[r.res].replace('water', 'ice')} there.`, { room: e.room, sev: bad ? 2 : 1, why: bad ? 'It is marked on the star map. It would be as well to go somewhere else.' : 'Light comes back from it in the right colours. A probe would find out the rest.' }); }
  }
  if (w.t >= w.sightNext) {
    w.sightNext = w.t + range(w, 2, 4) * DAY; const [text, why, g] = pick(w, SIGHTS); for (const k in g.res || {}) add(w, k, g.res[k], 'Found'); if (g.stress) for (const c of alive(w)) c.psych.stress = clamp(c.psych.stress + g.stress, 0, 100);
    if (g.awe) { const p = notice(w, 'astronomical', g.awe, 'observation', { strange: 1, desc: text, why, quiet: true }); if (p) for (const c of alive(w)) if (c.room === 'observation' || c.room === 'bridge' || c.room === 'comms') expose(w, c, p, 14, 'They saw it go by'); }
    log(w, 'space', text, { room: e.room, sev: 1, why });
  }
}
// Everything near us that we know about, nearest first: [{ kind, name, note, go, bad }]. Empty, and why, if nobody is listening.
export function contacts(w) {
  const e = ears(w), out = [], F = w.foe; if (F.raid && (F.raid.phase === 'here' || e.on)) out.push({ kind: 'foe', bad: true, name: cap(RAIDERS[F.raid.kind].name), note: F.raid.phase === 'here' ? 'Here, and firing' : F.raid.phase === 'after' ? 'Following us' : `Coming. ${Math.max(1, Math.round((F.raid.until - w.t) / 6) / 10)} hours` }); if (!e.on) return out;
  for (const s of w.trade.ships) out.push({ kind: 'ship', name: cap(plainly(traderOf(s).name)), note: 'Near by, and willing to trade', go: `trade:${s.id}` });
  for (const c of w.craft) if (c.flight && c.flight.phase !== 'prep') out.push({ kind: 'ours', at: c.flight.site, name: cap(c.name), note: `One of ours, at ${placeName(c.flight.site)}`, go: `craft:${c.id}` });
  for (const s of w.signals) out.push({ kind: 'signal', at: s.site, name: 'Something odd', note: `At ${placeName(s.site)}`, go: `body:${s.site}` });
  for (const id of w.foe.awake ? posts(w) : []) if (sure(w, id)) out.push({ kind: 'foe', at: id, bad: true, name: 'One of the OAH', note: `Waiting at ${placeName(id)}`, go: `body:${id}` });
  for (const c of STAR_SYSTEM.comets) out.push({ kind: 'comet', at: c.id, name: c.name, note: 'A comet, going round', go: `body:${c.id}` }); return out;
}

// On a ship that was finished before she left, the shields work from the start.
export function fitted(w) { if (w.restore || w.digs.built.includes('shields')) return; w.digs.built.push('shields'); const s = post('shieldpost'); if (s) Object.assign(w.equip[s.id], { off: false, cond: 100 }); }

// --- the clock --------------------------------------------------------------------------------------------
export function arrived(w, first) { const F = w.foe; wake(w); const p = presence(w.system); Object.assign(F, { notice: 0, raid: null, call: {}, calm: Math.max(F.calm, w.t + (p >= ARMS.lasers ? 0.5 : 1.5) * DAY) }); if (first && F.awake && p >= 8) log(w, 'command', `${p}% of this system belongs to the OAH.`, { room: 'bridge', sev: 2, why: 'They do not know that we are here. Flights, probes and moving about will all help them to find out.' }); stir(w, 8); }
// Going somewhere else throws them off a little. Going to where one of them is does not.
export const moved = (w, to) => { w.foe.notice *= 0.75; stir(w, 6); if (!w.foe.raid && w.foe.awake && posted(w, to) && chance(w, 0.75)) raid(w, false, true); };
export function foeStep(w) { // every 5 minutes or so
  const F = w.foe; wake(w);
  if (F.up) { F.charge = Math.max(0, F.charge - (F.raid ? 100 : 60) / (LENGTHS.shields * 13.5) / better(w, 'shields')); use(w, 'battery', 1.2, 'The shields'); const out = F.charge <= 0 ? 'They had nothing left.' : !working(w, 'shieldpost') ? 'The shield station has broken down.' : w.rooms.bridge.power < 0.4 ? 'There is no power on the bridge.' : null; if (out) shields(w, false, out); else if (!F.raid && F.charge < 20) shields(w, false, 'There is nobody to keep out at present, and a little has been kept back in case.'); }
  else if (w.reactor.online && hasShields(w)) F.charge = Math.min(100, F.charge + 100 / (9 * 12) * better(w, 'shields'));
  callsStep(w); battle(w);
}
export function foeHour(w) {
  listenHour(w); const F = w.foe, p = presence(w.system); if (!F.awake || w.jump) return; const was = F.notice; stir(w, (posted(w, w.orbit.at) ? 7 : LINGER) * (0.5 + woe(w) / 2));
  if (was < 55 && F.notice >= 55 && !F.raid && ears(w).on) log(w, 'command', 'One of them has turned round, a long way off, and is listening for us.', { room: ears(w).room, sev: 2, key: 'turned', cool: 2 * DAY, why: 'It does not know where we are yet. If we stay for another few days, it will. Going somewhere else would throw it off.' });
  if (F.raid || w.t < F.calm || F.notice < LEAST) return; if (chance(w, 0.03 + (F.notice - LEAST) / 20 * 0.3)) raid(w);
}
export { FOE, RAIDERS };
