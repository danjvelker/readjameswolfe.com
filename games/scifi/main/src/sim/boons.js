// Benefits that last, won in quests. `factor` is how much is left of something, or how much more
// of it there is, once everything that has been won is taken into account. Usually it is 1.
import { BOONS } from '../data/quests.js?v=69adc47630';
import { UPGRADES } from '../data/restore.js?v=69adc47630';
import { OLD_WORKS } from '../data/ancients.js?v=69adc47630';
import { BETTER, kindsOf } from '../data/improvements.js?v=69adc47630';

export const boonsState = () => ({ boons: [] });
export const hasBoon = (w, id) => w.boons.some((b) => b.id === id);
export function factor(w, on) { let k = 1; for (const b of w.boons) { const d = BOONS[b.id]; if (d.on === on) k *= d.by; } if (w.restore) for (const id of w.restore.built) if (UPGRADES[id]?.on === on) k *= UPGRADES[id].by; if (w.digs) for (const id of w.digs.built) for (const o of [OLD_WORKS[id], OLD_WORKS[id]?.also]) if (o?.on === on) k *= o.by; if (w.digs) for (const id of w.digs.built) if (BETTER[id]) { const d = BETTER[id]; if (d.on === on) k *= d.by; for (const o of d.also || []) if (o.on === on) k *= o.by; } return k; }
// For the upgrades that do something of their own: the product of it, or the sum.
export const better = (w, k) => (w.digs?.built || []).reduce((n, id) => n * (typeof BETTER[id]?.[k] === 'number' ? BETTER[id][k] : 1), 1);
export const extra = (w, k) => (w.digs?.built || []).reduce((n, id) => n + (BETTER[id]?.[k] || 0), 0);
// For the ones that are about a kind of machine, or a kind of work. This is asked for every machine, every few minutes, so it is
// worked out once for each list of what has been built: { strong, lasts, pace, yields: products; self, room, drips: sums }.
const NONE = { strong: {}, lasts: {}, self: {}, room: {}, pace: {}, yields: {}, drips: {} }, kept = new WeakMap();
function sums(w) {
  const l = w.digs?.built; if (!l?.length) return NONE; const was = kept.get(l); if (was?.n === l.length) return was;
  const o = { n: l.length, strong: {}, lasts: {}, self: {}, room: {}, pace: {}, yields: {}, drips: {} }, times = (m, k, v) => { m[k] = (m[k] || 1) * v; }, plus = (m, k, v) => { m[k] = (m[k] || 0) + v; };
  for (const id of l) {
    const d = BETTER[id]; if (!d) continue; for (const t of kindsOf(d)) { if (d.strong) times(o.strong, t, d.strong); if (d.lasts) times(o.lasts, t, d.lasts); if (d.self) plus(o.self, t, d.self); } if (d.selfroom) plus(o.room, d.selfroom, 10);
    for (const k in d.pace || {}) times(o.pace, k, d.pace[k]); for (const k in d.yields || {}) times(o.yields, k, d.yields[k]); for (const k in d.drips || {}) plus(o.drips, k, d.drips[k]);
  }
  kept.set(l, o); return o;
}
export const strong = (w, type) => sums(w).strong[type] || 1, lasts = (w, type) => sums(w).lasts[type] || 1, quick = (w, work) => sums(w).pace[work] || 1, yields = (w, k) => sums(w).yields[k] || 1, drips = (w) => sums(w).drips;
// Points of condition in a day that a machine puts back by itself.
export const selfmade = (w, s) => (sums(w).self[s.type] || 0) + (s.outside ? 0 : sums(w).room[s.room] || 0);
