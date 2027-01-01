// Who eats what. Most people eat whatever there is. Some eat no meat and some eat nothing else, the
// sick eat more, and anybody who has had the same dinner all week starts to look at the good plates.
import { OWN_DISH, DISHES } from '../data/products.js?v=6c415b09ab';
import { loopOf } from './queue.js?v=6c415b09ab';
import { use, CAPS } from './systems.js?v=6c415b09ab';
import { worst } from './health.js?v=6c415b09ab';
import { usage } from './settings.js?v=6c415b09ab';
import { alive, chance } from './util.js?v=6c415b09ab';

export const DISH_IDS = Object.keys(DISHES);
export const plates = (w) => DISH_IDS.reduce((s, k) => s + w.res[k], 0);
export const larder = (w) => w.res.food + plates(w);
const LEAN = { elf: [0.26, 0.02], mycelian: [0.34, 0], orc: [0.02, 0.28], savrin: [0.04, 0.2] };
export function dietFor(w, species) { const [veg, meat] = LEAN[species] || [0.1, 0.07]; return chance(w, veg) ? 'veg' : chance(w, meat / (1 - veg)) ? 'meat' : 'any'; }

// `c.dull` counts plain dinners since the last good one. The greedy are the first to mind.
export const tired = (c) => (c.dull || 0) >= 13 - c.drives.greed * 6;
const BETWEEN = 12; // plain dinners, on average, before somebody wants a fine one
export const ailing = (c) => (worst(c)?.sev || 0) > 20;
export const PORTION = { tight: 0.62, normal: 1, generous: 1.4 };
export const portionOf = (w, c) => PORTION[w.policy.rations] * (ailing(c) ? 1.35 : 1);
// Puts a plate in front of somebody. {k, suits}, or null if there is nothing hot.
export function serve(w, c, n) {
  const own = OWN_DISH[c.diet], list = [...(tired(c) || (own && w.res[own] < n) ? ['fine'] : []), ...(own ? [own] : []), 'meals', ...DISH_IDS], k = list.find((x) => w.res[x] >= n); if (!k) return null;
  use(w, k, n); return { k, suits: !own || k === own || k === 'fine' };
}
// The loops that the kitchen begins with are cut to fit whoever has come aboard.
export function setTable(w) { const { need } = tableOf(w); for (const k in need) { const l = loopOf(w, k); if (l && need[k]) l.n = Math.min(CAPS[k], Math.ceil(need[k] * l.every * 1.12)); } }
// The view from the kitchen: how many there are to feed, and whether the loops will do it.
export function tableOf(w) {
  const l = alive(w).filter((c) => c.status !== 'away'), n = (f) => l.filter(f).length, veg = n((c) => c.diet === 'veg'), meat = n((c) => c.diet === 'meat'), sick = n(ailing), bored = n(tired), each = 2.2 * usage(w) * PORTION[w.policy.rations], size = (f) => l.filter(f).reduce((s, c) => s + (ailing(c) ? 1.35 : 1), 0) * each;
  const need = { meals: size((c) => !OWN_DISH[c.diet]), garden: size((c) => c.diet === 'veg'), roast: size((c) => c.diet === 'meat'), fine: l.length * each / BETWEEN }, makes = Object.fromEntries(DISH_IDS.map((k) => { const x = loopOf(w, k); return [k, x ? x.n / x.every : 0]; }));
  return { people: l.length, veg, meat, sick, bored, need, makes };
}
