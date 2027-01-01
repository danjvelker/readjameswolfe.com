// Benefits that last, won in quests. `factor` is how much is left of something, or how much more
// of it there is, once everything that has been won is taken into account. Usually it is 1.
import { BOONS } from '../data/quests.js?v=da99e6ce42';
import { UPGRADES } from '../data/restore.js?v=da99e6ce42';

export const boonsState = () => ({ boons: [] });
export const hasBoon = (w, id) => w.boons.some((b) => b.id === id);
export function factor(w, on) { let k = 1; for (const b of w.boons) { const d = BOONS[b.id]; if (d.on === on) k *= d.by; } if (w.restore) for (const id of w.restore.built) if (UPGRADES[id]?.on === on) k *= UPGRADES[id].by; return k; }
