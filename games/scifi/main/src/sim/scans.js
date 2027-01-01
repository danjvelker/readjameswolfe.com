// Looking at another star from a long way off. It takes a telescope, a day or two, and nothing else: it is
// set going, and left. When it is done we know what sort of star it is, how many planets there are and of
// what sorts, and what can be had there, though not on which of them: that is what probes are for. Nobody
// can steer for a star that has not been looked at.
//   w.scan = { on: which star, or null, part: { star: hours of looking so far }, need: { star: hours }, known: [stars], why: what it is waiting for }
import { SYSTEMS, lightYears, placesIn } from '../data/starsystem.js?v=69adc47630';
import { LOADS } from '../data/signals.js?v=69adc47630';
import { PRESENCE } from '../data/foe.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS, shut } from './map.js?v=69adc47630';
import { note, finish } from './jobs.js?v=69adc47630';
import { riches } from './probes.js?v=69adc47630';
import { soundness } from './outside.js?v=69adc47630';
import { better } from './boons.js?v=69adc47630';
import { alive, clamp, log, think } from './util.js?v=69adc47630';

const HOUR = 60;
export const scanState = () => ({ scan: { on: null, part: {}, need: {}, known: ['theta'], why: null } });
export const scanned = (w, id) => w.scan.known.includes(id);
const short = (id) => SYSTEMS[id].name.replace(/^The /, 'the '), called = (id) => SYSTEMS[id].star.name.replace(/^The /, 'the ');

// The glass: every telescope aboard, wherever it is. The long dish listens to the same place, if there is one.
export const glasses = (w) => EQUIP_SPOTS.filter((s) => s.type === 'telescope').map((s) => ({ id: s.id, room: s.room, shut: shut(s.room), ok: !shut(s.room) && !w.equip[s.id].broken && w.rooms[s.room].power > 0.3 }));
export const homeOfGlass = () => EQUIP_SPOTS.find((s) => s.type === 'telescope')?.room || 'observation';
// How fast it goes. One telescope is enough; a second, and the dish, make it quicker.
export const scanRate = (w) => { const n = glasses(w).filter((x) => x.ok).length; return n ? better(w, 'scan') * (1 + (n > 1 ? 0.15 : 0) + (ROOM.comms && !shut('comms') && soundness(w, 'dish') > 0.4 ? 0.15 : 0)) : 0; };
const looking = (w, id) => Math.round(clamp(28 + 3.2 * lightYears(w.jump?.to || w.system, id), 34, 48));
export const scanHours = (w, id) => Math.max(1, Math.ceil(((w.scan.need[id] || looking(w, id)) - (w.scan.part[id] || 0)) / Math.max(1, scanRate(w))));
export const scanPart = (w, id) => (scanned(w, id) ? 1 : clamp((w.scan.part[id] || 0) / (w.scan.need[id] || looking(w, id)), 0, 0.99));
// What is needed first: { text, ok, room, equip }.
export function facility(w) {
  if (w.spool) return { ok: false, room: 'bridge', text: 'The telescope is held still until the ship has jumped' };
  const l = glasses(w), room = ROOM[homeOfGlass()].name; if (l.some((x) => x.ok)) return { ok: true, room: l.find((x) => x.ok).room, text: `The telescope in the ${ROOM[l.find((x) => x.ok).room].name} is ready` };
  if (w.frozen?.includes(homeOfGlass())) return { ok: false, room: homeOfGlass(), text: `The ${room} is frozen, and the telescope is in it` }; if (l.every((x) => x.shut)) return { ok: false, room: homeOfGlass(), text: `It takes a telescope, and the ${room} is still shut` };
  const dark = l.find((x) => !x.shut && !w.equip[x.id].broken); return dark ? { ok: false, room: dark.room, text: `There is no power in the ${ROOM[dark.room].name}` } : { ok: false, room: l.find((x) => !x.shut).room, equip: l.find((x) => !x.shut).id, text: 'The telescope is broken' };
}
export const scanWhy = (w, id) => (!SYSTEMS[id] ? 'There is nothing there.' : scanned(w, id) ? 'It has been looked at already.' : w.scan.on === id ? 'It is being looked at.' : !facility(w).ok ? `${facility(w).text}.` : null);
export function startScan(w, id) {
  if (scanWhy(w, id)) return false; const S = w.scan; if (S.on) finish(w, 'scan', S.on, 'dropped'); S.need[id] ||= looking(w, id); S.on = id; S.why = null; note(w, 'scan', id, { star: id });
  log(w, 'space', `The telescope has been turned towards ${short(id)}.`, { room: facility(w).room, sev: 1, why: `It has to be left to look for about ${scanHours(w, id)} hours. Nobody need stand there.` }); return true;
}
// What has been seen so far is kept.
export function stopScan(w) { const S = w.scan; if (!S.on) return false; finish(w, 'scan', S.on, 'dropped'); S.on = null; S.why = null; return true; }
export function learn(w, id) { if (!scanned(w, id)) w.scan.known.push(id); delete w.scan.part[id]; delete w.scan.need[id]; if (w.scan.on === id) w.scan.on = null; }
export function scanStep(w, minutes = 5) {
  const S = w.scan, id = S.on; if (!id) return; if (scanned(w, id)) { learn(w, id); finish(w, 'scan', id); return; }
  const f = facility(w); S.why = f.ok ? null : f.text; if (!f.ok) return; S.part[id] = (S.part[id] || 0) + (minutes / HOUR) * scanRate(w); if (S.part[id] < S.need[id]) return;
  learn(w, id); finish(w, 'scan', id, 'done', `${SYSTEMS[id].sort}, with ${counted(SYSTEMS[id].bodies.length, 'planet')}.`);
  log(w, 'space', `The long look at ${short(id)} is finished. It is ${called(id)}: ${/^[AEIOU]/.test(SYSTEMS[id].sort) ? 'an' : 'a'} ${SYSTEMS[id].sort.toLowerCase()}, with ${counted(SYSTEMS[id].bodies.length, 'planet')}.`, { room: f.room, sev: 3, why: 'A course could be plotted now. What is on each of the planets will still want a probe.' });
  for (const c of alive(w)) if (c.drives.curiosity > 0.5) think(w, c, 'There is somewhere new to go', 6, 48);
}
const counted = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;
// What is known of a system from here: how many of each sort of planet, and what can be had there.
const SORTS = [['gas giant', 'Gas giant'], ['ice giant', 'Ice giant'], ['living', 'Living world'], ['rocky', 'Rocky planet'], ['dwarf planet', 'Dwarf planet']];
export function outline(id) {
  const s = SYSTEMS[id], n = {}, best = {}; for (const b of s.bodies) { const k = b.look.type === 'living' ? 'living' : b.kind; n[k] = (n[k] || 0) + 1; }
  for (const b of placesIn(s)) for (const { res, level } of riches(b.id)) if (LOADS[res]) best[res] = Math.max(best[res] || 0, level);
  return { foe: PRESENCE[id] || 0, sort: s.sort, planets: SORTS.filter(([k]) => n[k]).map(([k, name]) => ({ k, name, n: n[k] })), belts: s.belts.length, comets: s.comets.length, stuff: Object.entries(best).map(([res, level]) => ({ res, level })).sort((a, b) => b.level - a.level || (a.res < b.res ? -1 : 1)) };
}
