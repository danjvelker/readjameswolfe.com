// Read-only summaries for the interface and for the tools: the systems the ship cannot
// do without, and everything small that is currently wrong. Changes nothing.
import { isFest } from './festivals.js?v=70777495eb';
import { SCALE, SHIP } from '../data/ship.js?v=70777495eb';
import { EQUIPMENT } from '../data/equipment.js?v=70777495eb';
import { ROOM, EQUIP_SPOTS, OUTSIDE, baseOf, lit, shut } from './map.js?v=70777495eb';
import { equipName, TRAYS } from './systems.js?v=70777495eb';
import { goneWrong, stageOf } from './androids.js?v=70777495eb';
import { STAGES } from '../data/androids.js?v=70777495eb';
import { plates } from './table.js?v=70777495eb';
import { isMajor } from './alarms.js?v=70777495eb';
import { holding, trend } from './reactor.js?v=70777495eb';
import { wants } from './attention.js?v=70777495eb';
import { capacityOf } from './capacity.js?v=70777495eb';
import { rankMachine } from './triage.js?v=70777495eb';
import { alive, clamp, clock } from './util.js?v=70777495eb';

// On a ship that began without a mechanic of some sort, the engineers count.
const by = (occ) => (c) => c.occ === occ || c.fields?.includes(occ) || (!(SHIP.crew?.[occ] ?? 1) && c.occ === 'engineer');
const on = (w, f) => alive(w).filter((c) => c.status === 'ok' && f(c)).length;
const trays = (w) => TRAYS().map((e) => w.equip[e.id]);
// Everything else aboard is optional: useful or interesting, but nobody dies of its absence.
export const CORE = [
  { id: 'reactor', name: 'Reactor', wing: 'Engineering', room: 'reactor', who: by('reactortech'), job: 'reactor mechanics', vital: true, level: (w) => (w.reactor.online ? Math.min(w.reactor.stability, w.reactor.attention + 40) : 0) },
  { id: 'hull', name: 'Hull integrity', wing: 'Engineering', room: 'storage', who: by('hullmech'), job: 'hull mechanics', vital: true, level: (w) => w.hull - lit().filter((r) => w.rooms[r.id].hazard?.type === 'breach').length * 35 },
  { id: 'air', name: 'Water and air', wing: 'Life support', room: 'water', who: by('lifetech'), job: 'life support mechanics', vital: true, level: (w) => Math.min(w.res.oxygen, w.res.water / 3 / SCALE, w.attention.water + 40) },
  { id: 'crops', name: 'Food production', wing: 'Life support', room: 'hydroponics', who: by('foodmech'), job: 'food systems mechanics', vital: true, level: (w) => trays(w).reduce((s, t) => s + (t.broken ? 0 : t.health), 0) / trays(w).length - (ROOM.foodproc.equip.every((e) => w.equip[e.id].broken || !EQUIPMENT[e.type].machine) ? 40 : 0) },
  { id: 'upkeep', name: 'General repairs', wing: 'Engineering', room: 'workshop', who: (c) => c.occ === 'engineer' || c.occ === 'roboticist', job: 'engineers', level: (w) => 100 - w.equip.filter((e) => e.broken).length * 11 / SCALE - (w.res.parts < 15 ? 25 : 0) },
  { id: 'outside', name: 'Outside', wing: 'Hangar', room: 'hangar', who: by('hullmech'), job: 'hull mechanics', level: (w) => { const l = OUTSIDE(); return l.reduce((n, s) => n + (w.equip[s.id].broken ? 0 : Math.min(100, w.equip[s.id].cond + 25)), 0) / l.length; } },
  { id: 'food', name: 'Cooking', wing: 'Residential', room: 'kitchen', who: (c) => c.occ === 'cook', job: 'cooks', level: (w) => (plates(w) * 1.4 + w.res.food / 4) / SCALE },
  { id: 'clean', name: 'Cleaning', wing: 'Residential', room: 'sanitation', who: (c) => c.occ === 'custodian', job: 'janitors', level: (w) => 112 - lit().reduce((s, r) => s + w.rooms[r.id].dirt, 0) / lit().length * 1.6 },
  { id: 'medical', name: 'Medical bay', wing: 'Medical', room: 'medbay', who: (c) => c.dept === 'medical', job: 'medics', level: (w) => 100 - on(w, (c) => c.needs.health < 60) * 12 / SCALE - (w.res.medical < 10 ? 30 : 0) },
  { id: 'bridge', name: 'Bridge watch', wing: 'Command', room: 'bridge', who: (c) => c.dept === 'command', job: 'command crew', level: (w) => w.attention.bridge + 35 },
  { id: 'wards', name: 'Wards', wing: 'Research', room: 'thaumic', who: (c) => c.dept === 'arcana', job: 'arcanists', level: (w) => w.wards + 20 },
];
const VITAL_ROOMS = new Set([...CORE.map((c) => c.room), 'foodproc', 'waste', 'engine', 'mess']);
export const staffOf = (c) => `${c.staff} ${c.staff === 1 ? c.job.replace(/s$/, '') : c.job}`;
export const isCore = (room) => VITAL_ROOMS.has(baseOf(room));
export const coreStatus = (w) => CORE.filter((c) => !shut(c.room)).map((c) => ({ ...c, staff: on(w, c.who), level: clamp(c.level(w), 0, 100) }));

// Everything that can wait for a few hours. What cannot is in alarms.js.
export function minorAlerts(w) {
  const out = [], add = (k, rank, title, detail, room, call = false, more = {}) => out.push({ k, rank, title, detail, room, call, ...more }); // `of`: what its note is about. `level`: how it stands, out of 100
  for (const r of lit()) {
    const q = w.rooms[r.id], h = q.hazard, n = alive(w).filter((c) => c.room === r.id && c.act?.task?.emergency).length;
    if (h && !isMajor(h)) add('h' + r.id, 2, `Manifestation: ${r.name}`, `${Math.round(h.sev)}% severe, and fading by itself. ${n ? `${n} dealing with it.` : 'It upsets whoever is in there.'}`, r.id, true);
    if (q.dirt > 62) add('d' + r.id, 5, `Filthy: ${r.name}`, 'People who use it are getting stressed. It is for a janitor.', r.id, false, { level: 100 - q.dirt, matter: 1, task: `clean:${r.id}` });
    if (q.clutter > 66) add('t' + r.id, 5, `Cluttered: ${r.name}`, `Nobody can find anything, and work there is slower. It is for whoever works there.`, r.id, false, { level: 100 - q.clutter, matter: 1, task: `tidy:${r.id}` });
  }
  for (const s of w.specimens) if (s.escaped && !s.gone && !(s.hybrid || s.temper >= 0.8)) add('s' + s.id, 2, `Loose: ${s.name}`, `Last seen in the ${ROOM[s.room].name}.`, s.room, true);
  for (const h of goneWrong(w)) { const s = stageOf(h); if (s < 2) add('a' + h.id, [3, 2][s], `${h.name}: ${STAGES[s].name.toLowerCase()}`, STAGES[s].note, h.room || 'androids'); }
  if (w.party) add('party', 2, isFest(w) ? isFest(w).name : `Party: ${ROOM[w.party.room].name}`, isFest(w) ? `In the ${ROOM[w.party.room].name}, until ${clock(w.party.until)}.` : `Going since ${clock(w.party.t)}, and eating the stores.`, w.party.room, true);
  for (const v of w.violations) if (v.type === 'brawl' && !v.resolved && w.t - v.t < 60) add('v' + v.id, 1, `Fighting: ${ROOM[v.room]?.name || 'corridor'}`, `${w.crew[v.offender].name} is involved.`, v.room, true);
  if (w.hull < 60) add('hull', 3, 'The hull is wearing thin', `${Math.round(w.hull)}% sound. Below 55%, a seam may give way by itself. ${Object.values(w.tasks).some((t) => t.type === 'shore' && t.claims) ? 'Somebody is on it.' : 'It is for a hull mechanic.'}`, 'storage', false, { level: w.hull, matter: w.hull < 40 ? 3 : 2, task: 'shore:hull' });
  for (const c of coreStatus(w)) { if (!c.staff && w.restore && !c.vital) continue; else if (!c.staff) add('n' + c.id, 2, `No ${c.job}`, `${c.name} is a core system. Assign somebody.`, c.room); else if (c.level < 40 && !(c.id === 'hull' && w.hull < 60)) add('c' + c.id, 3, `${c.name} is failing`, c.id === 'reactor' ? `${trend(w)} ${holding(w).slice(0, 2).map((x) => x.text).join(' ')}` : `${staffOf(c)} fit for duty.`, c.room, false, { level: c.level, matter: c.vital && c.level < 20 ? 3 : c.vital ? 2 : 1, of: `core:${c.id}`, name: c.name, quiet: !wants(w, c.room).length }); }
  for (const e of w.equip) if (e.broken) { const s = EQUIP_SPOTS[e.id], t = Object.values(w.tasks).find((x) => x.type === 'repair' && x.equip === e.id); const c = capacityOf(w, s.type); add('e' + e.id, 4, `Broken: ${equipName(w, e.id)}`, `${s.outside ? 'Outside' : ROOM[s.room].name}. ${c && c.all > 1 ? `${c.what} is at ${c.level}%. ` : ''}${t?.claims ? 'Somebody is on it.' : 'Waiting for a mechanic.'}`, s.room, false, { level: (e.mend || 0) * 100, matter: rankMachine(w, e.id), of: `equip:${e.id}`, name: equipName(w, e.id), sway: c ? c.level : 50 }); }
  for (const e of w.equip.filter((x) => !x.broken && x.cond < 40 && isMachine(x) && !(EQUIP_SPOTS[x.id].room && !EQUIP_SPOTS[x.id].outside && shut(EQUIP_SPOTS[x.id].room))).sort((a, b) => a.cond - b.cond).slice(0, 6)) { const s = EQUIP_SPOTS[e.id]; add('e' + e.id, 6, `Worn: ${equipName(w, e.id)}`, `${s.outside ? 'Outside' : ROOM[s.room].name}. It may break at any time.`, s.room, false, { level: e.cond, matter: rankMachine(w, e.id), of: `equip:${e.id}`, name: equipName(w, e.id) }); }
  return out.sort((a, b) => (b.matter ?? 3) - (a.matter ?? 3) || a.rank - b.rank || (a.level ?? 0) - (b.level ?? 0) || (a.sway ?? 0) - (b.sway ?? 0)); // the worst first
}
export const isMachine = (e) => EQUIPMENT[EQUIP_SPOTS[e.id].type].machine;
