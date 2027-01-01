// What a machine is for: in general, or one of them in particular. Consoles all look alike, and no two do the same thing.
import { MACHINE_DOES } from '../data/compendium.js?v=e953a77607';
import { CONSOLES, PLACED } from '../data/consoles.js?v=e953a77607';
import { ROOM, EQUIP_SPOTS, baseOf } from '../sim/map.js?v=e953a77607';

const anywhere = (type) => MACHINE_DOES[type] || 'It has a job, and does it.';
export function machineNote(type, id = null) {
  if (id == null || EQUIP_SPOTS[id].outside) return anywhere(type); const at = EQUIP_SPOTS[id].room, of = (d) => d?.[at] || d?.[baseOf(at)];
  if (type === 'console') { const l = of(CONSOLES); return l ? l[ROOM[at].equip.filter((e) => e.type === type).indexOf(EQUIP_SPOTS[id]) % l.length] : anywhere(type); }
  return of(PLACED[type]) || anywhere(type);
}
