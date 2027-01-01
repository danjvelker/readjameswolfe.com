// How much something matters, so that a list can be read from the top. 3: people die if it is left. 2: the ship
// does something with it, and will miss it. 1: it makes things easier, or nicer, and can wait.
// It is worked out from what is really at stake at the moment: a broken pump is only urgent if the reactor needs it.
import { MATTERS } from '../data/compendium.js?v=da99e6ce42';
import { SCALE } from '../data/ship.js?v=da99e6ce42';
import { EQUIP_SPOTS } from './map.js?v=da99e6ce42';
import { capacity } from './capacity.js?v=da99e6ce42';
import { unwell, drain, BLIND } from './reactor.js?v=da99e6ce42';

export const RANKS = { 3: 'urgent', 2: 'important', 1: 'can wait' };
export const weightOf = (type) => MATTERS[type] || 1;
const airLow = (w) => w.res.oxygen < 60, dry = (w) => w.res.water < 80 * SCALE;
// A machine that is broken, or worn.
export function rankMachine(w, id) {
  const e = w.equip[id], type = EQUIP_SPOTS[id].type, n = weightOf(type); if (!e.broken) return Math.max(1, Math.min(2, n) - (e.cond > 40 ? 1 : 0));
  if (n < 3) return n; if (unwell(w, e)) return 3;
  if (type === 'atmos' || type === 'purifier') return airLow(w) && type === 'atmos' || dry(w) && type === 'purifier' || capacity(w, type) < 0.15 ? 3 : 2;
  return 2;
}
const SOLID = new Set(['monitor', 'watersample', 'shore', 'scoop', 'cook', 'process', 'harvest', 'tend', 'reclaim', 'smelt', 'fabricate', 'make', 'pharma', 'treat', 'culture', 'watch', 'ward', 'refit', 'restore', 'receive', 'suitcheck', 'armscheck', 'quest']);
export function rankTask(w, t) {
  if (t.crisis || t.type === 'respond' || t.type === 'restart') return 3;
  if (t.emergency) return t.type === 'banish' ? 2 : 3; // manifestations upset people, and fade by themselves
  if (t.type === 'repair' || t.type === 'maintain') return rankMachine(w, t.equip);
  if (t.type === 'monitor') return w.reactor.attention < BLIND && drain(w) > 0 ? 3 : 2;
  if (t.type === 'watersample') return airLow(w) || dry(w) ? 3 : 2;
  if (t.type === 'shore') return w.hull < 40 ? 3 : 2;
  if (t.type === 'treat') return w.crew[t.target]?.needs.health < 30 ? 3 : 2;
  return SOLID.has(t.type) ? 2 : 1;
}
