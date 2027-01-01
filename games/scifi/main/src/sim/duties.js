// The gauges in data/duties.js: running down, being raised, and being asked about.
import { DUTIES } from '../data/duties.js?v=6c415b09ab';
import { WORK } from '../data/work.js?v=6c415b09ab';
import { ROOM, alike } from './map.js?v=6c415b09ab';
import { efficiency, setHazard } from './systems.js?v=6c415b09ab';
import { clamp, chance, range, log } from './util.js?v=6c415b09ab';

const IDS = Object.keys(DUTIES), BY_WORK = Object.fromEntries(IDS.map((id) => [DUTIES[id].work, id]));
export const dutiesState = () => ({ duties: Object.fromEntries(IDS.filter((id) => ROOM[DUTIES[id].room]).map((id) => [id, DUTIES[id].start])) });
export const dutyOf = (type) => BY_WORK[type];
export const dutiesIn = (roomId) => IDS.filter((id) => alike(DUTIES[id].room).includes(roomId) && (ROOM[roomId].id === DUTIES[id].room || ROOM[roomId].like === DUTIES[id].room));
// 0 to 1. A ship without the room neither gains nor loses by it.
export const duty = (w, id) => (w.duties[id] == null ? 0.5 : w.duties[id] / 100);
export function dutiesStep(w, dt) { for (const id in w.duties) w.duties[id] = Math.max(0, w.duties[id] - DUTIES[id].decay * dt); }
export function dutyTasks(w, add) {
  for (const id in w.duties) {
    const v = w.duties[id], d = DUTIES[id]; if (v > 68) continue;
    const l = alike(d.room), room = l[Math.floor(w.t / 480) % l.length];
    add(d.work, room, 14 + (d.urge || 0) + (68 - v) * 0.4, { why: `${d.name}: ${Math.round(v)}%.` });
  }
}
export function dutyDone(w, c, t, q, botched) {
  const id = BY_WORK[t.type], d = DUTIES[id], tag = { chars: [c.id], room: t.room };
  if (botched) {
    w.duties[id] = Math.max(0, w.duties[id] - 8); const [text, hazard, sev] = d.slip, say = text.replace(/\{a\}/g, c.name), bad = hazard && chance(w, 0.35);
    log(w, 'work', say, { ...tag, sev: bad ? 2 : 1, key: 'slip' + id, cool: 1440, why: `${WORK[t.type].label}, while thinking about something else.` }); if (bad) setHazard(w, t.room, hazard, range(w, sev * 0.8, sev * 1.3), `${{ breach: 'Pressure is falling', toxin: 'Something is loose', haunt: 'Something has turned over' }[hazard]} in the ${ROOM[t.room].name}.`, { why: say }); return;
  }
  const was = w.duties[id]; w.duties[id] = clamp(was + d.gain * q * (d.machine ? 0.4 + 0.6 * efficiency(w, d.room, d.machine) : 1), 0, 100);
  if (was < 90 && w.duties[id] >= 90) log(w, 'work', d.full, { ...tag, key: 'full' + id, cool: 5 * 1440, why: `${c.name} finished it off. ${d.does}` });
}
// Was somebody looking into the pool at the right moment? Uses up what they saw.
export function foreseen(w) { if (!(w.duties?.foresight >= 50)) return false; w.duties.foresight -= 45; return true; }
