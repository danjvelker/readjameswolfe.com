// Benefits that last, won in quests. `factor` is how much is left of something, or how much more
// of it there is, once everything that has been won is taken into account. Usually it is 1.
import { BOONS } from '../data/quests.js?v=e953a77607';
import { UPGRADES } from '../data/restore.js?v=e953a77607';
import { OLD_WORKS } from '../data/ancients.js?v=e953a77607';

export const boonsState = () => ({ boons: [] });
export const hasBoon = (w, id) => w.boons.some((b) => b.id === id);
export function factor(w, on) { let k = 1; for (const b of w.boons) { const d = BOONS[b.id]; if (d.on === on) k *= d.by; } if (w.restore) for (const id of w.restore.built) if (UPGRADES[id]?.on === on) k *= UPGRADES[id].by; if (w.digs) for (const id of w.digs.built) for (const o of [OLD_WORKS[id], OLD_WORKS[id]?.also]) if (o?.on === on) k *= o.by; return k; }
