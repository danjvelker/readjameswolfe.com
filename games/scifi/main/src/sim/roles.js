// Who a piece of work belongs to. People may take an interest in anything, in their own time; but whoever is *sent*
// to something is somebody whose work it is.
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { INTERESTS } from '../data/interests.js?v=69adc47630';
import { ROOM } from './map.js?v=69adc47630';
import { alive } from './util.js?v=69adc47630';

// These are for one calling, and for nobody else.
export const STRICT = { clean: 'custodian', cook: 'cook' };
export const tidiers = (room) => ROOM[room].dept || 'logistics'; // whoever works in a room puts its things away
const calls = (c) => [...(OCCUPATIONS[c.occ].dept === c.dept ? [c.occ] : []), ...(c.fields || [])]; // somebody who has been moved leaves the old work behind
export function suits(c, t) {
  const l = calls(c); if (STRICT[t.type]) return l.includes(STRICT[t.type]); if (!t.dept || c.dept === t.dept) return true;
  return t.occ ? l.includes(t.occ) || l.includes(t.alt) || l.includes('engineer') : l.some((k) => OCCUPATIONS[k].dept === t.dept);
}
export const staffed = (w, t) => alive(w).some((c) => suits(c, t));
// Whether somebody may be sent. Where nobody aboard has the trade, whoever is handy will do; but never for STRICT work.
export const mayGo = (w, t) => { const any = STRICT[t.type] || staffed(w, t); return (c) => !any || suits(c, t); };
export const fond = (c, type) => c.interests.some((i) => INTERESTS[i.id].work === type);
