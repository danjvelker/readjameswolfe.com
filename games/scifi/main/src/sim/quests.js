// Quests: long jobs with steps, choices and an ending. The rows are in data/quests.js, and nothing
// in here knows about any one of them. A quest leans on what is there already: flights home from a
// place, work that people pick up like any other, stores handed over, and the state of the ship.
import { QUESTS, QUEST, BOONS } from '../data/quests.js?v=6c415b09ab';
import { SCALE, ROOMS } from '../data/ship.js?v=6c415b09ab';
import { ROOM, EQUIP_SPOTS, lit, shut } from './map.js?v=6c415b09ab';
import { EQUIPMENT } from '../data/equipment.js?v=6c415b09ab';
import { skill, bestSkill } from './crew.js?v=6c415b09ab';
import { add, use, hurt, setHazard, CAPS } from './systems.js?v=6c415b09ab';
import { find, chartName } from './missions.js?v=6c415b09ab';
import { hasBoon } from './boons.js?v=6c415b09ab';
import { slacken } from './troubles.js?v=6c415b09ab';
import { systemOf, STAR_SYSTEM } from '../data/starsystem.js?v=6c415b09ab';
import { woe } from './settings.js?v=6c415b09ab';
import { GEAR } from '../data/gear.js?v=6c415b09ab';
import { RES_NAMES } from '../data/materials.js?v=6c415b09ab';
import { stow } from './stores.js?v=6c415b09ab';
import { outbreak, afflict, patients, illsOf } from './health.js?v=6c415b09ab';
import { inOrbit } from './orbit.js?v=6c415b09ab';
import { scanned } from './scans.js?v=6c415b09ab';
import { met, knows } from './digs.js?v=6c415b09ab';
import { ANCIENT_IDS, OLD_WORKS } from '../data/ancients.js?v=6c415b09ab';
import { clamp, chance, range, int, pick, shuffle, weighted, log, think, alive, byId, cap, dayOf, DAY } from './util.js?v=6c415b09ab';

const HOUR = 60;
export const MOST = 4; // under way at once, not counting anything urgent
const BOARD = 4, STANDS = 5 * DAY, REST = 6 * DAY, AGAIN = 20 * DAY; // offers at once, how long one stands, and how long before it comes round again
const QUIET = 1.5 * DAY; // nobody asks for anything until the ship has been running for a day and a half
export const questsState = () => ({ quests: [], questNext: 360 + QUIET + 0.5 * DAY, urgentNext: 360 + 7 * DAY, anomalyNext: 360 + 3.8 * DAY, questSeen: {}, told: {}, opened: false }); // told: how each part of the main story ended

// Filled in by sim/sagas.js, which knows how to make up somebody remarkable.
export const guests = { make: null };
export const guestOf = (q) => dataOf(q).guest || null;
export const dataOf = (q) => QUEST[q.kind];
export const stepOf = (q) => dataOf(q).steps[q.step] || null;
export const underway = (w) => w.quests.filter((q) => q.state === 'on');
export const offers = (w) => w.quests.filter((q) => q.state === 'offered');
export const finished = (w) => w.quests.filter((q) => q.state === 'done');
export const isUrgent = (q) => dataOf(q).kind === 'urgent';
export const isStory = (q) => dataOf(q).kind === 'story';
const LAYERS = ['story', 'urgent', 'anomaly']; // these come by themselves, and take up none of the places
export const byItself = (q) => LAYERS.includes(dataOf(q).kind);
export const canDrop = (q) => !isUrgent(q) && !isStory(q);
export const urgent = (w) => underway(w).find(isUrgent) || null;
// What wants a word from you: something to accept, or a choice.
export const waiting = (w) => w.quests.filter((q) => (q.state === 'offered' && !q.seen) || (q.state === 'on' && stepOf(q).t === 'choose'));
const plain = (s) => s.replace(/\*/g, ''); // *a ship’s name* is set in italics on the page, and nowhere else
export const words = (w, q, s) => s.replace(/\{who\}/g, q.name || byId(w, q.who).name);
const say = (w, q, s) => plain(words(w, q, s));
const CALLS = ['barter', 'envoy', 'saga', 'guest']; // these are asked for by somebody who is not aboard
export const giver = (w, q) => (CALLS.includes(dataOf(q).kind) ? null : byId(w, q.who)); // null when it is another ship that is asking

// Amounts are written for the small ship. The large one has more, and is asked for more.
const scaled = (n) => (SCALE > 1 ? (n < 20 ? Math.round(n * 1.4) : Math.round(n * 1.4 / 5) * 5) : n);
export const price = (cost) => Object.fromEntries(Object.entries(cost || {}).map(([k, n]) => [k, scaled(n)]));
export const need = (s) => (s.t === 'work' ? Math.round(s.n * (SCALE > 1 ? 2.3 : 1.5)) : s.t === 'fly' || s.t === 'survey' ? s.n : s.t === 'hold' || s.t === 'wait' ? s.hours : 1);

// --- things to keep true ---------------------------------------------------------------------
const mean = (l, f) => l.reduce((s, x) => s + f(x), 0) / Math.max(1, l.length);
const broken = (w) => w.equip.filter((e) => e.broken).length;
const gravely = (w) => patients(w).filter((c) => illsOf(c).some((x) => x.sev > 35)).length;
// What only has to come about, however it does: [whether it has, how far along it is and how to say so, where to go].
const readAny = (w) => ANCIENT_IDS.some((of) => knows(w, of, 'words')), old = (w) => w.digs.built.filter((id) => OLD_WORKS[id]).length;
export const UNTIL = {
  digs: { ok: (w) => !w.unfit.length, now: () => [null, 'It has not been fitted out yet'], go: () => ['wing:digs', 'Show the wing'] },
  relics: { ok: (w) => w.digs.relics.length >= 4, now: (w) => [w.digs.relics.length / 4, `${w.digs.relics.length} of 4 on the shelves`], go: (w) => (w.digs.party ? [`ruins:${w.digs.party.at}`, 'See how the dig is going'] : ['tab:space', 'Open the star map']) },
  words: { ok: readAny, now: (w) => [null, met(w).length ? 'Nobody can read a word of it yet' : 'There is nothing to read yet'], go: () => ['finds:', 'See what has been found'] },
  oldwork: { ok: (w) => old(w) > 0, now: () => [null, 'Nothing of theirs has been built yet'], go: () => ['finds:', 'See what is understood'] },
};
// A quest that only makes sense once something else has happened.
const WHEN = { words: readAny };
export const HOLDS = {
  clean: { ok: (w) => mean(lit(), (r) => w.rooms[r.id].dirt) <= 32, now: (w) => `The rooms average ${Math.round(mean(lit(), (r) => w.rooms[r.id].dirt))}% dirt. It has to be 32% or less.` },
  sound: { ok: (w) => broken(w) <= Math.round(4 * SCALE), now: (w) => `${broken(w) || 'No'} ${broken(w) === 1 ? 'machine is' : 'machines are'} broken. No more than ${Math.round(4 * SCALE)} may be.` },
  calm: { ok: (w) => mean(alive(w), (c) => c.psych.stress) <= 42, now: (w) => `Stress averages ${Math.round(mean(alive(w), (c) => c.psych.stress))}%. It has to be 42% or less.` },
  air: { ok: (w) => w.res.oxygen >= 88, now: (w) => `The air is at ${Math.round(w.res.oxygen)}%. It has to be at 88% or more.` },
  well: { ok: (w) => gravely(w) <= Math.round(3 * SCALE), now: (w) => `${gravely(w) || 'No'} ${gravely(w) === 1 ? 'person is' : 'people are'} seriously ill. No more than ${Math.round(3 * SCALE)} may be.` },
  power: { ok: (w) => w.res.battery >= CAPS.battery * 0.35, now: (w) => `The batteries are at ${Math.round(w.res.battery / CAPS.battery * 100)}%. They have to be at 35% or more.` },
  wards: { ok: (w) => w.wards >= 55, now: (w) => `The wards are at ${Math.round(w.wards)}%. They have to be at 55% or more.` },
  reactor: { ok: (w) => w.reactor.online && w.reactor.stability >= 70, now: (w) => (w.reactor.online ? `The reactor is at ${Math.round(w.reactor.stability)}% stability. It has to be at 70% or more.` : 'The reactor is not running.') },
};

// --- gains and losses -------------------------------------------------------------------------
const NAMES = RES_NAMES;
export const resName = (k) => NAMES[k];
const machinesIn = (w, ids) => ids.flatMap((id) => ROOM[id].equip).filter((e) => EQUIPMENT[e.type].machine).map((e) => w.equip[e.id]);
// Applies what a step or an ending brings, and returns it in words for the page.
export function grant(w, q, f = {}) {
  let pods = 0; const got = [], crew = alive(w), many = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  for (const k in f.res || {}) { const n = scaled(Math.abs(f.res[k])), was = w.res[k]; f.res[k] > 0 ? add(w, k, n, 'Quests') : use(w, k, n, 'Quests'); const d = Math.round(w.res[k] - was); if (d) got.push(`${d > 0 ? '+' : '−'}${Math.abs(d)} ${NAMES[k]}`); if (f.res[k] > 0 && k !== 'fuel' && k !== 'water' && n - d >= 5) pods += Math.round((n - d) / 5); } // what does not fit stays packed
  if (pods) { w.crates += pods; got.push(`+${pods} sealed pods, for want of room`); }
  if (f.crates) { w.crates += scaled(f.crates); got.push(`+${scaled(f.crates)} sealed pods`); }
  for (const g in f.gear || {}) { stow(w, g, f.gear[g]); got.push(`+${f.gear[g]} ${GEAR[g].name.toLowerCase()}`); }
  if (f.oxygen) { const was = w.res.oxygen; f.oxygen > 0 ? add(w, 'oxygen', f.oxygen, 'Quests') : use(w, 'oxygen', Math.min(-f.oxygen, Math.max(0, was - 42)), 'Quests'); got.push(`Air ${f.oxygen > 0 ? '+' : '−'}${Math.round(Math.abs(w.res.oxygen - was))}%`); }
  if (f.ill) { const n = outbreak(w, f.ill[0], Math.round(f.ill[1] * SCALE)); if (n) got.push(`${many(n, 'person is', 'people are')} ill`); }
  if (f.cure) { w.cures[f.cure] = 100; got.push('Medical know how to treat it now'); }
  if (f.rest) for (const c of crew) { c.needs.rest = clamp(c.needs.rest + f.rest, 0, 100); c.psych.fatigue = Math.max(0, c.psych.fatigue - f.rest); }
  if (f.clean) { for (const r of ROOMS) { const q = w.rooms[r.id]; q.dirt = Math.max(0, q.dirt - f.clean); q.clutter = Math.max(0, q.clutter - f.clean); } got.push('Every room has been cleaned'); }
  if (f.boon && !hasBoon(w, f.boon)) { w.boons.push({ id: f.boon, t: w.t }); got.push(`For good: ${BOONS[f.boon].name}. ${BOONS[f.boon].text}`); }
  if (f.think) for (const c of crew) think(w, c, ...f.think);
  if (f.stress) for (const c of crew) c.psych.stress = clamp(c.psych.stress + f.stress, 0, 100);
  if (f.loyal) for (const c of crew) c.psych.loyalty = clamp(c.psych.loyalty + f.loyal, 0, 100);
  if (f.authority) { w.authority = clamp(w.authority + f.authority, 0, 100); got.push(`${f.authority > 0 ? '+' : '−'}${Math.abs(f.authority)} authority`); }
  if (f.slack) slacken(w, f.slack);
  if (f.hull) { w.hull = clamp(w.hull + f.hull, 5, 100); got.push(`Hull ${f.hull > 0 ? '+' : '−'}${Math.abs(f.hull)}%`); }
  if (f.wards) { w.wards = clamp(w.wards + f.wards, 0, 100); got.push(`Wards +${f.wards}%`); }
  if (f.stability && w.reactor.online) w.reactor.stability = clamp(w.reactor.stability + f.stability, 0, 100);
  if (f.craft) { for (const c of w.craft) if (!c.flight) c.cond = clamp(c.cond + f.craft, 5, 100); got.push('The craft are as good as new'); }
  if (f.points) for (const k in f.points) w.labs[k] += f.points[k];
  if (f.trays) for (const e of w.equip) if (EQUIP_SPOTS[e.id].type === 'tray') { e.health = clamp(e.health + f.trays, 6, 100); if (f.trays < -50) e.growth = 0; }
  if (f.fix) { const l = w.equip.filter((e) => EQUIPMENT[EQUIP_SPOTS[e.id].type].machine).sort((a, b) => b.broken - a.broken || a.cond - b.cond).slice(0, f.fix); for (const e of l) { e.broken = false; e.cond = Math.max(e.cond, 90); } got.push(`${many(l.length, 'machine', 'machines')} mended`); }
  if (f.breaks) for (const e of shuffle(w, machinesIn(w, lit().map((r) => r.id)).filter((e) => !e.broken && !e.off)).slice(0, f.breaks)) { e.broken = true; e.cond = Math.min(e.cond, 12); e.faults++; }
  if (f.hurt) for (const c of shuffle(w, crew.filter((x) => x.status === 'ok')).slice(0, f.hurt)) hurt(w, c, Math.min(range(w, 12, 28), Math.max(0, c.needs.health - 8)), 'hurt when it went wrong');
  if (f.breaches) for (const r of shuffle(w, ['loading', 'cargo', 'observation', 'storage', 'archive', 'comms'])) { if (!f.breaches || shut(r) || w.rooms[r].hazard) continue; f = { ...f, breaches: f.breaches - 1 }; setHazard(w, r, 'breach', range(w, 30, 48), `The ${ROOM[r].name} has been holed.`, { fx: 'impact', why: plain(dataOf(q).title) + '. Nothing was done in time.' }); }
  for (const k of f.find || []) { const c = byId(w, q.who).status === 'dead' ? pick(w, crew) : byId(w, q.who); if (c) find(w, { site: stepSite(q) }, [c], k); }
  // Somebody who was helped would like to stay. If it is an old acquaintance, that is for sim/sagas.js.
  if (f.recruit === 'saga') { const x = w.sagas.list.find((y) => y.id === dataOf(q).saga); if (x) { x.step = 'done'; x.at = w.t + Math.round(range(w, 0.8, 1.6) * DAY); } } else if (f.recruit === 'guest') { if (q.guest) w.grateful = { t: w.t + Math.round(range(w, 0.2, 0.5) * DAY), title: plain(dataOf(q).title), occ: q.guest.occ, who: q.guest }; } else if (f.recruit) w.grateful = { t: w.t + Math.round(range(w, 0.4, 1) * DAY), title: plain(dataOf(q).title), occ: f.recruit };
  if (f.reactor) meltdown(w);
  return got;
}
const stepSite = (q) => { const l = Object.values(dataOf(q).steps).filter((s) => s.site), s = stepOf(q); return (s?.site || l[0]?.site || 'rosary'); };
// The worst thing that a quest can do. The ship can be brought back from it, with a day or two of
// work in the dark and most of the spare parts.
function meltdown(w) {
  Object.assign(w.reactor, { online: false, stability: 0, restart: -10 }); for (const e of machinesIn(w, ['reactor'])) { e.broken = true; e.cond = 0; e.faults++; }
  use(w, 'fuel', w.res.fuel * 0.5, 'Lost with the reactor'); w.hull = Math.max(8, w.hull - 24); w.rooms.reactor.dirt = 100;
  setHazard(w, 'reactor', 'fire', 70, 'The Reactor Room is on fire.', { fx: 'scram', why: 'The beryllium sphere came apart.' }); if (!w.rooms.engine.hazard) setHazard(w, 'engine', 'toxin', 60, 'There is something hot loose in the Engine Room.', { why: 'It came through the wall.' });
  for (const c of alive(w)) { if (['reactor', 'engine'].includes(c.room)) hurt(w, c, range(w, 40, 85), 'in the Reactor Room when it went'); c.psych.stress = clamp(c.psych.stress + 14, 0, 100); think(w, c, 'The reactor destroyed itself', -14, 96); }
}

// --- moving through one ------------------------------------------------------------------------
function note(w, q, name, text, got = []) { q.log.push({ t: w.t, name, text: text ? words(w, q, text) : '', got }); }
function enter(w, q, to) {
  if (to.startsWith('end:')) return finish(w, q, to.slice(4));
  Object.assign(q, { step: to, n: 0, tries: 0, got: {}, at: w.t, next: 0, auto: false });
}
function advance(w, q, more = '') {
  const s = stepOf(q), d = dataOf(q), got = grant(w, q, s.gain); note(w, q, s.name, s.done || '', got);
  if (!s.to.startsWith('end:')) log(w, 'command', `${plain(d.title)}: ${say(w, q, s.done || s.name)}`, { room: s.room || d.room, sev: 2, why: `Next: ${plain(d.steps[s.to].name)}.${more}` });
  enter(w, q, s.to);
}
function finish(w, q, id) {
  const d = dataOf(q), e = d.ends[id]; q.state = 'done'; q.closed = w.t; q.end = id; q.good = e.good; q.gained = grant(w, q, e.gain); w.questSeen[q.kind] = w.t; q.step = null; delete q.guest;
  if (d.kind === 'story') { w.told[d.id] = id; stories(w); } if (d.kind === 'anomaly') w.anomalyNext = w.t + range(w, 3, 6) * DAY;
  log(w, 'command', `${plain(d.title)}. ${say(w, q, e.text)}`, { room: d.room, sev: 3, why: q.gained.length ? q.gained.join('. ') + '.' : e.good === false ? 'There was not enough time, or it was not used.' : '' });
  if (d.kind === 'urgent') w.urgentNext = w.t + int(w, 7, 12) * DAY / woe(w); w.questNext = Math.min(w.questNext, w.t + range(w, 0.4, 1.1) * DAY);
  if (w.quests.length > 60) w.quests.splice(w.quests.findIndex((x) => x.state === 'done' && !isStory(x)), 1);
}

// --- offers ------------------------------------------------------------------------------------
export function open(w, d) {
  const l = alive(w).filter((c) => c.status === 'ok'), who = pick(w, l.filter((c) => c.dept === d.from).length ? l.filter((c) => c.dept === d.from) : l); if (!who) return null;
  const q = { id: w.nextId++, kind: d.id, state: 'offered', t: w.t, until: w.t + STANDS, who: who.id, step: d.start, n: 0, tries: 0, got: {}, at: w.t, next: 0, auto: false, push: 1, log: [], end: null, seen: false }; w.quests.push(q);
  if (d.guest && guests.make) { q.guest = guests.make(w, d.guest); q.name = q.guest.name; } return q;
}
const free = (w, d) => { const l = w.quests.filter((q) => q.kind === d.id); if (l.some((q) => q.state !== 'done')) return false; return l.length ? !!d.again && w.t - w.questSeen[d.id] > AGAIN : !(w.questSeen[d.id] && w.t - w.questSeen[d.id] < REST); };
// Nobody asks for something that is round another star, unless going there is the point of it (`far`).
const near = (w, d) => (d.far ? w.t > 7 * DAY : false) || !d.far && Object.values(d.steps).every((s) => !(s.site || s.at) || systemOf(s.site || s.at) === STAR_SYSTEM);
// Nor for anything in a room that nobody can get into.
const reachable = (d) => !shut(d.room) && Object.values(d.steps).every((s) => !shut(s.room)), here = (w, d) => reachable(d) && near(w, d) && (!d.when || WHEN[d.when](w));
export function offer(w, kinds = ['voyage', 'project', 'barter', 'envoy', 'guest'], quiet = false, only = null) {
  const on = w.quests.filter((q) => q.state !== 'done').map((q) => dataOf(q).kind), l = QUESTS.filter((d) => kinds.includes(d.kind) && (!only || only(d)) && free(w, d) && !(d.guest && guestSoon(w)) && (w.settings.timers || !d.days) && here(w, d) && (!d.at || d.at === w.system) && (w.t > 360 + 2.5 * DAY || d.early || LAYERS.includes(d.kind))); if (!l.length) return null;
  const d = weighted(w, l, (x) => (w.questSeen[x.id] ? 0.3 : 1) * (on.includes(x.kind) ? 1 : 3) * (x.guest ? 2.2 : 1)), q = open(w, d); if (!q) return null;
  if (d.kind === 'anomaly') { begin(w, q); q.seen = false; log(w, 'odd', `${plain(d.title)}. ${say(w, q, d.text)}`, { chars: [q.who], room: d.room, sev: 3, why: 'There is no hurry, and no harm in it that anybody can see. It is under Command, in Quests.' }); } else if (d.kind === 'urgent') { begin(w, q); if (d.open) grant(w, q, d.open); log(w, 'command', `${plain(d.title)}. ${say(w, q, d.text)}`, { chars: [q.who], room: d.room, sev: 3, why: `${plain(d.stakes)} There are ${d.days} days. It is under Command, in Quests.` }); } else if (!quiet) log(w, 'command', CALLS.includes(d.kind) ? `A hail from ${plain(d.from)}. ${say(w, q, d.text)}` : `${byId(w, q.who).name} has an idea. ${say(w, q, d.text)}`, { chars: CALLS.includes(d.kind) ? [] : [q.who], room: d.room, sev: 2, why: 'It is under Command, in Quests.' });
  return q;
}
// Remarkable people are spaced out: one at a time, and some days between them.
const guestSoon = (w) => w.t < 360 + 3.5 * DAY || w.quests.some((q) => guestOf(q) && (q.state !== 'done' || w.t - q.closed < 4 * DAY));
// The first morning: two things to do, of different sorts, and it is a different two every voyage.
function opening(w) { w.opened = true; const q = offer(w, ['project', 'voyage'], false, (d) => d.opening); if (q) offer(w, ['barter'], false, (d) => d.opening); }
// The main story moves by itself: each part begins once those before it are finished.
const ready = (w, d) => d.kind === 'story' && reachable(d) && !w.quests.some((q) => q.kind === d.id) && w.t >= 360 + Math.max(QUIET, (d.begins || 0) * DAY) && (d.after || []).every((k) => w.told[k]);
function stories(w) {
  for (const d of QUESTS.filter((x) => ready(w, x))) { const q = open(w, d); if (!q) return; begin(w, q); q.seen = false; log(w, 'command', `${plain(d.title)}. ${say(w, q, d.text)}`, { chars: [q.who], room: d.room, sev: 3, why: `Part of the main story. ${d.takes} It is under Command, in Quests.` }); }
}
export const dropTimed = (w) => { w.quests = w.quests.filter((q) => q.state !== 'offered' || !dataOf(q).days); };
export const STORIES = () => QUESTS.filter((d) => d.kind === 'story');
function begin(w, q) { const d = dataOf(q); Object.assign(q, { state: 'on', t: w.t, at: w.t, seen: true, push: d.kind === 'urgent' ? 2 : 1, until: d.days ? w.t + d.days * DAY : null }); }
export const room = (w) => MOST - underway(w).filter((q) => !byItself(q)).length;

// --- choices ----------------------------------------------------------------------------------
const fit = (c) => c.status === 'ok' && c.needs.health > 35;
// Everything that could be answered now, who would do it, and what stands in the way.
export function choices(w, q) {
  const s = stepOf(q); if (s?.t !== 'choose') return [];
  return s.options.map((o, i) => {
    let e = null; if (o.skills) for (const c of alive(w)) if (fit(c)) for (const k of o.skills) if (!e || skill(c, k) > e.level) e = { who: c.id, skill: k, level: skill(c, k) };
    const lacks = o.least && (!e || e.level < o.least) ? `Nobody aboard knows enough ${(e ? [e.skill] : o.skills)[0]}. It would take ${o.least} of 20.` : null;
    const cost = price(o.cost), short = Object.keys(cost).find((k) => w.res[k] < cost[k]);
    return { i, label: o.label, hint: o.hint, cost, ...e, odds: o.skills ? clamp(0.32 + (e?.level || 0) * 0.036 - (o.hard || 0), 0.1, 0.95) : null, why: lacks || (short ? `There is not enough ${NAMES[short]}.` : o.skills && !e ? 'There is nobody fit to do it.' : null) };
  });
}

// --- what the player can do -------------------------------------------------------------------
export function act(w, { id, act: what, i, level }) {
  const q = w.quests.find((x) => x.id === +id); if (!q || q.state === 'done') return; const d = dataOf(q), s = stepOf(q);
  if (what === 'seen') q.seen = true;
  else if (what === 'accept' && q.state === 'offered' && room(w) > 0) { begin(w, q); log(w, 'command', `You have taken on ${plain(d.title).replace(/^(A|The) /, (m) => m.toLowerCase())}.`, { sev: 2, room: d.room, why: `First: ${plain(s.name)}.` }); }
  else if (what === 'decline' && q.state === 'offered') { w.questSeen[q.kind] = w.t; w.quests = w.quests.filter((x) => x !== q); log(w, 'command', `You have turned down ${plain(d.title).replace(/^(A|The) /, (m) => m.toLowerCase())}.`, { why: CALLS.includes(d.kind) ? 'They have taken it well enough.' : 'It may come up again.' }); }
  else if (q.state !== 'on') return;
  else if (what === 'drop' && canDrop(q)) { if (d.kind === 'anomaly') w.anomalyNext = w.t + 3 * DAY; q.state = 'done'; q.closed = w.t; q.end = 'dropped'; q.good = null; q.gained = []; q.step = null; delete q.guest; w.questSeen[q.kind] = w.t; log(w, 'command', `You have given up on ${plain(d.title).replace(/^(A|The) /, (m) => m.toLowerCase())}.`, { sev: 2, why: 'What has been handed over is not coming back.' }); }
  else if (what === 'push') q.push = clamp(Math.round(+level) || 0, 0, 2);
  else if (what === 'give' && s.t === 'give') hand(w, q, s);
  else if (what === 'auto') q.auto = !q.auto;
  else if (what === 'choose' && s.t === 'choose') decide(w, q, s, +i);
}
// Stores go a load at a time, a fifth of the whole, and it takes half a day to pack the next one.
const LOADS = 5, PACK = 12 * HOUR;
export const load = (w, q, s) => { const p = price(s.res), left = owed(q, s); return Object.fromEntries(Object.keys(p).map((k) => [k, Math.max(0, Math.min(left[k], Math.ceil(p[k] / LOADS), Math.floor(w.res[k])))]).filter(([, n]) => n > 0)); };
// Loads that go by themselves leave this much behind.
const KEEP = { fuel: 280, food: 160, meals: 12, parts: 25, medical: 12, ore: 0 };
const spare = (w, l) => Object.entries(l).every(([k, n]) => w.res[k] - n >= (k in KEEP ? KEEP[k] * SCALE : w.control[k] || 0));
export const owed = (q, s) => { const p = price(s.res); return Object.fromEntries(Object.keys(p).map((k) => [k, p[k] - (q.got[k] || 0)])); };
function hand(w, q, s) {
  if (w.t < q.next) return; const l = load(w, q, s); if (!Object.keys(l).length) return;
  for (const k in l) q.got[k] = (q.got[k] || 0) + use(w, k, l[k], 'Quests'); q.next = w.t + PACK;
  if (Object.values(owed(q, s)).every((x) => x < 0.5)) advance(w, q);
}
function decide(w, q, s, i) {
  const c = choices(w, q)[i], o = s.options[i]; if (!o || c.why) return;
  for (const k in c.cost) use(w, k, c.cost[k], 'Quests');
  const well = c.odds == null || chance(w, c.odds), [text, gain] = (well ? o.ok : o.no) || [''], got = grant(w, q, gain), to = well ? o.to : o.or;
  note(w, q, s.name, `You chose: ${o.label.charAt(0).toLowerCase() + o.label.slice(1)}.${c.who != null ? ` ${byId(w, c.who).name} did it${well ? '' : ', and it did not work'}.` : ''} ${text}`, got);
  if (c.who != null) { const p = byId(w, c.who); p.psych.motivation = clamp(p.psych.motivation + (well ? 10 : -4), 0, 100); if (well) w.authority = clamp(w.authority + 1, 0, 100); }
  log(w, 'command', `${plain(dataOf(q).title)}: ${text ? say(w, q, text) : `you have chosen to ${o.label.charAt(0).toLowerCase() + plain(o.label).slice(1)}.`}`, { chars: c.who != null ? [c.who] : [], room: dataOf(q).room, sev: 2 });
  enter(w, q, to);
}

// --- the world getting on with it ----------------------------------------------------------------
// Work for the task list. Pushed hard, it takes two people at a time, and they may come from
// anywhere. Otherwise it fits in round everything else, and nags a little more every day.
export function questTasks(w, addTask) {
  for (const q of underway(w)) { const s = stepOf(q); if (s.t !== 'work' || !q.push) continue; const hard = q.push > 1; addTask('quest', s.room, hard ? 66 : Math.min(72, 44 + (w.t - q.at) / DAY * 7), { target: 'q' + q.id, dept: s.dept, skills: s.skills, slots: hard ? 2 : 1, label: s.label, why: `${plain(dataOf(q).title)}. ${Math.round(q.n / need(s) * 100)}% done.`, pointed: hard }); }
}
export function questWork(w, c, t, q, botched) {
  const x = w.quests.find((y) => 'q' + y.id === t.target), s = x?.state === 'on' && stepOf(x); if (!s || s.t !== 'work' || s.room !== t.room) return;
  x.n += botched ? 0.2 : q * 0.85; x.hands = [...new Set([...(x.hands || []), c.id])].slice(-12); think(w, c, 'Working on something that matters', 4, 16); if (x.n >= need(s)) { x.n = need(s); advance(w, x, ` ${c.name} finished it.`); }
}
// A flight has come home, having done what it went for.
export function flightHome(w, craft, f, p) {
  for (const q of underway(w)) {
    const s = stepOf(q); if (s.t !== 'fly' || s.site !== f.site) continue;
    if (s.search && !chance(w, clamp(0.4 + Math.max(...p.map((x) => bestSkill(x, s.skills))) * 0.03 + q.tries * 0.3, 0, 1))) { q.tries++; note(w, q, s.name, s.miss); log(w, 'command', `${plain(dataOf(q).title)}: ${say(w, q, s.miss)}`, { chars: f.who, room: 'hangar', sev: 2, why: 'The next look is likelier to find it.' }); continue; }
    q.n++; const got = grant(w, q, s.each); if (got.length) note(w, q, `Flight ${q.n} of ${s.n}`, '', got);
    if (q.n >= s.n) advance(w, q, ` ${cap(craft.name)} brought it home.`); else log(w, 'command', `${plain(dataOf(q).title)}: ${q.n} of ${s.n} flights are home.`, { room: 'hangar', sev: 2 });
  }
}
// A probe has finished looking at somewhere.
export function surveyed(w) { for (const q of underway(w)) { const s = stepOf(q); if (s.t === 'survey' && ++q.n >= s.n) advance(w, q); } }
export const flightOut = (w, q) => { const s = stepOf(q); return s?.t === 'fly' ? w.craft.find((c) => c.flight && c.flight.site === s.site && c.flight.kind !== 'rescue') || null : null; };
export const sceneFor = (w, site) => { for (const q of underway(w)) { const s = stepOf(q); if (s.t === 'fly' && s.site === site && s.scene) return s.scene; } return null; };
// Places that a quest is waiting to hear from.
export const wanted = (w, site) => underway(w).filter((q) => { const s = stepOf(q); return s.t === 'fly' && s.site === site; });

// Where the ship itself has to be, or what has to have been looked at.
export const reached = (w, s) => (s.t === 'look' ? scanned(w, s.star) : s.at ? inOrbit(w, s.at) : !w.jump && w.system === s.star);
const WARN = [3 * DAY, DAY];
export function questsStep(w) {
  for (const q of w.quests.slice()) {
    if (q.state === 'offered') { if (w.t >= q.until) { w.questSeen[q.kind] = w.t; w.quests = w.quests.filter((x) => x !== q); log(w, 'command', `Nobody has said anything more about ${plain(dataOf(q).title).replace(/^(A|The) /, (m) => m.toLowerCase())}.`, { why: 'It was left on the board for five days. It may come up again.' }); } continue; }
    if (q.state !== 'on') continue; const s = stepOf(q);
    if (((s.t === 'look' || s.t === 'be') && reached(w, s)) || (s.t === 'until' && UNTIL[s.what].ok(w))) { advance(w, q); continue; }
    if (s.t === 'wait' && (q.n = Math.min(s.hours, (w.t - q.at) / HOUR)) >= s.hours) { advance(w, q); continue; }
    if (s.t === 'give' && q.auto && w.t >= q.next && spare(w, load(w, q, s))) { hand(w, q, s); if (q.state !== 'on' || stepOf(q) !== s) continue; }
    // Whoever is already on the way home with it is waited for.
    if (q.until && w.t >= q.until && !['there', 'back'].includes(flightOut(w, q)?.flight.phase)) { finish(w, q, 'late'); continue; }
    if (q.until && isUrgent(q)) for (const left of WARN) if (q.until - w.t <= left && q.until - w.t > left - 10) log(w, 'command', `${plain(dataOf(q).title)}: ${left > DAY ? 'three days' : 'one day'} left. ${plain(s.name)}.`, { room: dataOf(q).room, sev: 3, key: `quest${q.id}-${left}`, cool: DAY, why: plain(dataOf(q).stakes) });
  }
  if (w.jump) return; if (!w.opened && w.t >= 360 + (w.restore ? 0.4 * DAY : QUIET + 30)) opening(w); stories(w);
  if (w.t >= w.anomalyNext) { w.anomalyNext = w.t + range(w, 3, 5) * DAY; if (!underway(w).some((q) => dataOf(q).kind === 'anomaly')) offer(w, ['anomaly']); }
  if (w.t >= w.questNext) { w.questNext = w.t + (w.t < 360 + 3 * DAY ? range(w, 0.4, 0.7) : range(w, 1.5, 2.6)) * DAY; if (offers(w).length < BOARD) offer(w); }
  if (w.t >= w.urgentNext) { w.urgentNext = w.t + int(w, 8, 13) * DAY / woe(w); if (!urgent(w) && w.reactor.online) offer(w, ['urgent']); }
}
export function questsHour(w) {
  for (const q of underway(w)) { const s = stepOf(q); if (s.t === 'hold' && HOLDS[s.what].ok(w) && ++q.n >= s.hours) advance(w, q); }
  for (const q of underway(w)) { const m = dataOf(q).meanwhile; if (!m) continue; if (m.oxygen) use(w, 'oxygen', Math.max(0, Math.min(-m.oxygen, w.res.oxygen - 64)), plain(dataOf(q).title)); for (const c of alive(w)) { if (m.stress) c.psych.stress = clamp(c.psych.stress + m.stress, 0, 100); if (m.rays && ['observation', 'bridge', 'hydroponics', 'engine', 'hangar'].includes(c.room) && chance(w, m.rays)) afflict(w, c, 'rays', range(w, 10, 24), 'near a window'); } }
  for (const b of w.boons) { const d = BOONS[b.id]; if (d.day) for (const k in d.day) add(w, k, d.day[k] * SCALE / 24, d.name); if (d.hour) for (const c of alive(w)) { c.psych.stress = clamp(c.psych.stress + (d.hour.stress || 0), 0, 100); c.psych.loyalty = clamp(c.psych.loyalty + (d.hour.loyal || 0), 0, 100); } }
}
export const due = (q) => (q.until ? `Day ${dayOf(q.until)}` : null);
export const chartOf = (s) => chartName(s.site);
