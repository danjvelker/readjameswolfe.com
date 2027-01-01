// What the ship can still do with the machines that are working. Most things aboard are there two or
// three times over: with one stove out of three gone people still cook, on the two that are left.
// Everything here is worked out from the condition of the machines, and changes nothing.
import { EQUIPMENT } from '../data/equipment.js?v=6c415b09ab';
import { EQUIP_SPOTS, shut } from './map.js?v=6c415b09ab';
import { clamp } from './util.js?v=6c415b09ab';
import { strong, quick } from './boons.js?v=6c415b09ab';

// machine: the work that is done with it, and what to call that.
export const POWERS = {
  stove: { work: ['cook'], what: 'Cooking' }, press: { work: ['process'], what: 'Pressing food' }, lathe: { work: ['fabricate', 'make', 'craft'], what: 'Making parts' },
  reclaimer: { work: ['reclaim'], what: 'Reclaiming waste' }, smelter: { work: ['smelt'], what: 'Smelting' }, synth: { work: ['pharma'], what: 'Making medicine' }, scanner: { work: ['treat'], what: 'Treating people' },
  ramscoop: { work: ['scoop'], what: 'Gathering fuel' }, loader: { work: ['unpack', 'receive'], what: 'Moving cargo' }, transmitter: { work: ['listen'], what: 'Listening' }, telescope: { what: 'Looking out' },
  mainengine: { what: 'Speed on a journey' }, drive: { what: 'Fuel used well on a journey' }, coolant: { what: 'Cooling the reactor' }, purifier: { what: 'Cleaning water' }, atmos: { what: 'Making air' }, tray: { what: 'Growing food' }, wardstone: { what: 'Holding the wards' },
  helmpost: { what: 'Steering between planets' }, jumpdeck: { what: 'Working out a jump' }, shieldpost: { what: 'Holding the shields' }, gunnery: { what: 'Aiming' },
  thruster: { what: 'Holding the orbit cheaply' }, solar: { what: 'Solar power' }, radiator: { what: 'Shedding heat' }, plating: { what: 'Shielding the hull' }, dish: { what: 'Hearing signals' }, mast: { what: 'Seeing trouble coming' },
};
const NEEDS = {}; for (const k in POWERS) for (const t of POWERS[k].work || []) NEEDS[t] = k;
export const machineFor = (work) => NEEDS[work] || null;
// Every one of a kind that the ship can get at. In one room only, if `room` is given.
export const allOf = (type, room = null) => EQUIP_SPOTS.filter((s) => s.type === type && (room ? s.room === room : s.outside || !shut(s.room)));
// 0 to 1, or more than that with upgrades. Worn machines do a little less; anything above two thirds is as good as new.
export function capacity(w, type, room = null) {
  const l = allOf(type, room); if (!l.length) return 1;
  return l.reduce((n, s) => { const e = w.equip[s.id]; return n + (e.broken ? 0 : clamp(0.35 + e.cond / 100, 0, 1)); }, 0) / l.length * strong(w, type);
}
export const working = (w, type, room = null) => allOf(type, room).filter((s) => !w.equip[s.id].broken).length;
// How fast a job goes in a room. With nothing left that works it is done by hand, very slowly.
export function pace(w, work, room) { const k = NEEDS[work]; const f = unnoted(w, room) * quick(w, work); return !k || !allOf(k, room).length ? f : f * (w.restore ? 0.65 + 0.35 * capacity(w, k, room) : 0.3 + 0.7 * capacity(w, k, room)); }
// Tasks have been changed, and nobody has put it on a console yet: people are still going by the old figures.
const unnoted = (w, room) => (w.noting && (w.noting[room] || w.noting.all) ? 0.9 : 1);
// Watching and reckoning is done at a console. With some of those in the room broken, it goes less well.
const SEATED = new Set(['monitor', 'watch', 'listen', 'coordinate', 'deskwatch', 'scoop', 'watersample', 'collide', 'charting', 'ledger']);
export function desks(w, work, room) { if (!SEATED.has(work)) return 1; const l = allOf('console', room); return l.length ? 0.8 + 0.2 * working(w, 'console', room) / l.length : 1; }
// How many people can be at it at once: one to a machine, and always at least one.
export function places(w, work, room, slots) { const k = NEEDS[work]; if (!k) return slots; const all = allOf(k, room).length; return all ? Math.max(1, Math.min(slots, working(w, k, room))) : slots; }
// The main engines push, so they are what sets how long a journey takes: up to twice as long, with none of them running.
export const slower = (w, hours) => Math.round(hours / (0.5 + 0.5 * capacity(w, 'mainengine')));
// The drive coils feed star fuel to them. Worn ones spill it: up to a third more is used.
export const thirstier = (w, fuel) => fuel * Math.max(0.8, 1.33 - 0.33 * capacity(w, 'drive'));
// The machines of one kind that still work carry the load of those that do not, and wear faster for it.
export const strain = (w) => { const m = {}, by = w.restore ? 0.2 : 0.3; return (type) => (m[type] ??= 1 + by * (1 - working(w, type) / Math.max(1, allOf(type).length))); };
export function capacityOf(w, type) {
  const p = POWERS[type], all = allOf(type).length; if (!p || !all) return null;
  const n = working(w, type), level = Math.round(capacity(w, type) * 100); return { what: p.what, n, all, level, text: `${n} of ${all} working` };
}
// Large repairs are done a step at a time, and several people can be at one of them.
export const STEPS = { core: 5, greatcore: 6, drive: 4, mainengine: 2, ring: 4, nanoforge: 3, purifier: 2, atmos: 2, reclaimer: 2, smelter: 2, containment: 2, crucible: 2 };
export const stepsOf = (type) => STEPS[type] || 1;
export const repairSlots = (type) => (stepsOf(type) > 3 ? 3 : stepsOf(type));
export const repairMins = (type) => (stepsOf(type) > 1 ? 28 : 40);
// One more step done. True when it was the last.
export function mended(e, type, q) { const n = stepsOf(type); if (n === 1) return true; e.mend = (e.mend || 0) + clamp(0.7 + 0.3 * q, 0.8, 1.25) / n; if (e.mend < 0.97) return false; delete e.mend; return true; }
export const isMachine = (id) => !!EQUIPMENT[EQUIP_SPOTS[id]?.type]?.machine;
