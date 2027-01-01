// Materials, components, and the workshop. Ore is smelted into metals (see `smelt` in sim/work.js),
// metals are made into components (see sim/queue.js for how much, and when), and a machine
// that has failed wants the component that failed in it. Without one it can be made to do, for a while.
import { COMPONENTS, KITS } from '../data/materials.js?v=69adc47630';
import { GEAR } from '../data/gear.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { EQUIP_SPOTS } from './map.js?v=69adc47630';
import { add, use, CAPS } from './systems.js?v=69adc47630';
import { duty } from './duties.js?v=69adc47630';
import { lacking } from './queue.js?v=69adc47630';
import { note, finish, made } from './jobs.js?v=69adc47630';
import { chance, log, pick, think } from './util.js?v=69adc47630';

export const storesState = () => ({ gear: {}, bench: [] });
export const STARTING = { probe: 4, probe2: 1, probe3: 0, iron: 34, copper: 20, silicon: 18, titanium: 7, carbon: 16, rare: 7, wire: 11, circuit: 10, bearing: 9, seal: 10, plate: 7, motor: 7,
  greens: 26, nutri: 28, meat: 16, garden: 10, roast: 10, fine: 8, hydrogen: 20, lox: 22, nitrogen: 20, argon: 20, lithium: 16, gas: 26, salt: 26, tablet: 26, scrub: 26, feed: 26, foam: 14, silver: 2, platinum: 0, diamond: 0, xenon: 1, servo: 0, nerve: 0, muscle: 0, cell: 0, logic: 0,
  nickel: 4, aluminium: 4, tungsten: 0, uranium: 0, helium: 4, helium3: 0, neon: 0, boron: 0, phosphorus: 2, sulphur: 3, chlorine: 3, magnet: 0, alloy: 0, glass: 0, lens: 0, pin: 0 };
// What came aboard with 0.3, for voyages that are older than that.
export const NEWER = ['nickel', 'aluminium', 'tungsten', 'uranium', 'helium', 'helium3', 'neon', 'boron', 'phosphorus', 'sulphur', 'chlorine', 'magnet', 'alloy', 'glass', 'lens', 'pin'];

// --- what is in a machine --------------------------------------------------------------------------
export const kitOf = (type) => KITS[type] || ['bearing'];
// The likeliest thing to go is likeliest to have gone.
export const wornPart = (w, type) => { const k = kitOf(type); return chance(w, 0.5) ? k[0] : pick(w, k); };
export const faultOf = (e) => e.fault || kitOf(EQUIP_SPOTS[e.id].type)[0];
export const fitting = (type) => (EQUIPMENT[type].w * EQUIPMENT[type].h >= 4 ? 2 : 1); // large machines take two
export const faultText = (e) => COMPONENTS[faultOf(e)].fault;
// Mends a machine. True if it was done with the right thing.
export function fit(w, e, thrifty) {
  const k = faultOf(e), n = fitting(EQUIP_SPOTS[e.id].type), right = w.res[k] >= n; if (right) use(w, k, n);
  use(w, 'parts', (right ? 2.4 : 4.8) * (1 - 0.34 * thrifty)); e.broken = false; e.fault = null; e.bodged = !right; return right;
}
export const partsFor = (w, e) => (w.res[faultOf(e)] >= fitting(EQUIP_SPOTS[e.id].type) ? 1.6 : 3.2) * (w.restore ? 0.7 : 1);
// A service now and then turns up something that ought to be changed.
export function renew(w, e) {
  const type = EQUIP_SPOTS[e.id].type, k = kitOf(type)[0]; if (!(e.bodged || chance(w, 0.2)) || w.res[k] < 1) return;
  use(w, k, 1); e.cond = Math.min(100, e.cond + 8); e.bodged = false;
}

// --- equipment -----------------------------------------------------------------------------------------
// Equipment is only ever made to order, on the same bench as the components.
export function storeTasks(w, add) {
  const b = w.bench.find((x) => x.paid || !lacking(w, GEAR[x.id].make).length); if (b) add('craft', 'workshop', 56, { target: 'g' + b.n, label: `Making a ${GEAR[b.id].name.toLowerCase()}`, why: `${Math.round(b.done / GEAR[b.id].work * 100)}% done. You asked for it.` });
}
export const have = (w, id) => w.gear[id] || 0;
export function stow(w, id, n = 1) { w.gear[id] = Math.max(0, have(w, id) + n); if (!w.gear[id]) delete w.gear[id]; }
export const BENCH = 5;
export function order(w, id) { if (!GEAR[id] || w.bench.length >= BENCH) return false; w.bench.push({ n: w.nextId++, id, done: 0, paid: false }); note(w, 'gear', w.bench.at(-1).n, { item: id }); return true; }
// What went into it comes back, if it has been started.
export function cancel(w, n) { const b = w.bench.find((x) => x.n === n); if (!b) return false; finish(w, 'gear', n, 'dropped'); if (b.paid) for (const k in GEAR[b.id].make) add(w, k, GEAR[b.id].make[k]); w.bench = w.bench.filter((x) => x !== b); return true; }
export function craft(w, c, t, q, botched) {
  const b = w.bench.find((x) => 'g' + x.n === t.target); if (!b) return; const d = GEAR[b.id];
  if (!b.paid) { if (lacking(w, d.make).length) return; for (const k in d.make) use(w, k, d.make[k]); b.paid = true; }
  b.done += botched ? 0.2 : q * 0.9 * (0.9 + 0.2 * duty(w, 'stores')); if (b.done < d.work) return;
  w.bench = w.bench.filter((x) => x !== b); stow(w, b.id); finish(w, 'gear', b.n); made(w, t.room, { text: `+1 ${d.name.toLowerCase()}`, mine: true }); think(w, c, `Made a ${d.name.toLowerCase()}`, 7, 36);
  log(w, 'work', `${c.name} has finished a ${d.name.toLowerCase()}. It is in the hangar lockers.`, { chars: [c.id], room: t.room, sev: 2, why: d.note });
}
