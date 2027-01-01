// Why the reactor is as it is: how fast its stability is moving, and everything that is holding it back, each with
// the thing to see to. Some of it is not in the Reactor Room at all: the radiators are outside.
import { EQUIP_SPOTS, ROOM, OUTSIDE } from './map.js?v=6c415b09ab';
import { equipName, CAPS } from './systems.js?v=6c415b09ab';
import { soundness } from './outside.js?v=6c415b09ab';
import { clamp, log } from './util.js?v=6c415b09ab';
import { better, strong } from './boons.js?v=6c415b09ab';

export const WATCHED = 80, BLIND = 25; // points of supervision lost in a day, and where it begins to matter
export const coreOf = (w) => w.equip[ROOM.reactor.equip.find((e) => e.type === 'core' || e.type === 'greatcore').id];
export const pumps = () => ROOM.reactor.equip.filter((e) => e.type === 'coolant');
export const cooling = (w) => { const l = pumps(); return l.filter((e) => !w.equip[e.id].broken).length / l.length * strong(w, 'coolant') * (0.6 + 0.4 * soundness(w, 'radiator')); };
// Whether mending this machine is what the reactor is waiting for.
export const unwell = (w, e) => { const type = EQUIP_SPOTS[e.id].type; return e.broken && (['core', 'greatcore'].includes(type) || (cooling(w) < 0.8 && (type === 'coolant' || type === 'radiator'))); };
// Points of stability lost in a day. Below nothing, it mends itself.
export const drain = (w) => { const cool = cooling(w); return (cool < 0.8 ? (1 - cool) * 260 : 0) + (w.reactor.attention < BLIND ? 60 : 0) + (coreOf(w).broken ? 220 : 0) - 70; };
// [{ k, text, bad, equip?, room? }], the worst first. `bad`: it is costing stability, and not only power.
export function holding(w) {
  const x = w.reactor, core = coreOf(w), out = [], cool = cooling(w), hot = cool < 0.8, down = pumps().filter((e) => w.equip[e.id].broken), fins = soundness(w, 'radiator'), spot = EQUIP_SPOTS[core.id];
  if (!x.online) out.push({ k: 'off', bad: true, room: 'reactor', text: w.res.fuel <= 0 ? 'It has stopped, because there is no star fuel.' : 'It has stopped. Somebody has to light it again.' });
  if (core.broken) out.push({ k: 'core', bad: true, equip: core.id, text: `The ${equipName(w, spot.id)} is broken. It gives less than half of its power, and is very unsteady.` });
  if (down.length) out.push({ k: 'pumps', bad: hot, equip: down[0].id, text: `${down.length} of ${pumps().length} coolant pumps ${down.length === 1 ? 'is' : 'are'} broken, so it runs hot.` });
  if (fins < 0.9) { const s = OUTSIDE().filter((q) => q.type === 'radiator').map((q) => w.equip[q.id]).sort((a, b) => (a.broken ? 0 : a.cond) - (b.broken ? 0 : b.cond))[0]; out.push({ k: 'fins', bad: hot, equip: s.id, text: `The radiators, outside, shed only ${Math.round(fins * 100)}% of the heat that they should.` }); }
  if (x.online && x.attention < BLIND) out.push({ k: 'dials', bad: drain(w) > 0, room: ROOM.control ? 'control' : 'reactor', text: `Nobody has watched the dials for a while. Supervision is at ${Math.round(x.attention)}%. ${x.attention < 10 ? 'It gives a seventh less power, and under' : 'Under'} ${BLIND}% there is little to spare if anything else goes wrong.` });
  if (!core.broken && core.cond < 60) out.push({ k: 'worn', bad: false, equip: core.id, text: `The ${equipName(w, spot.id)} is worn, at ${Math.round(core.cond)}%. It is steady, but gives less power.` });
  if (x.online && w.res.fuel < CAPS.fuel * 0.08) out.push({ k: 'fuel', bad: false, room: 'engine', text: 'Star fuel is nearly gone. When it is, the reactor stops.' });
  return out.sort((a, b) => b.bad - a.bad);
}
// Where its stability is going, in words.
export function trend(w) {
  if (!w.reactor.online) return 'It is off, and the ship is on batteries.'; const d = drain(w), n = Math.round(Math.abs(d)), s = Math.round(clamp(w.reactor.stability, 0, 100));
  return d > 0 ? `Stability is falling by about ${n} a day. At this rate it stops in ${s / d < 1 ? `${Math.max(1, Math.round(s / d * 24))} hours` : `${(s / d).toFixed(1)} days`}.` : s >= 99 ? 'It is steady.' : `Stability is rising by about ${n} a day.`;
}

// --- looking in on it, by the clock ----------------------------------------------------------------------
// The one piece of looking after the ship that can be made regular: every so many hours somebody is sent, whatever
// else they were doing. Somebody who finds something wrong says so, and it goes on the commander's list.
export const ROUNDS = { 0: 'No, leave it to them', 6: 'Every 6 hours', 8: 'Every 8 hours', 12: 'Every 12 hours', 24: 'Once a day' }, ADVISED = 12;
export const roundsState = () => ({ rounds: { every: ADVISED, next: ADVISED * 60, last: null, by: null } });
export const dueRound = (w) => w.rounds.every > 0 && w.reactor.online && w.t >= w.rounds.next;
export function setRounds(w, every) { every = +every; if (!(every in ROUNDS)) return false; w.rounds.every = every; w.rounds.next = Math.max(w.t, (w.rounds.last ?? w.t - every * 60) + every * 60); return true; }
// Somebody has been through the dials, whether or not it was time.
export function checked(w, c) {
  const r = w.rounds; r.last = w.t; r.by = c?.id ?? null; r.next = w.t + r.every * 60 * better(w, 'rounds'); if (!w.reactor.online || drain(w) <= 0) return;
  const x = holding(w).find((y) => y.bad && y.equip != null); if (x) log(w, 'ship', `${c?.name || 'Somebody'} has checked the reactor. ${x.text}`, { chars: c ? [c.id] : [], room: 'reactor', sev: 3, mine: true, key: 'rounds', cool: 360, why: trend(w) });
}
