// Ailments: what people catch, break and burn, and what the medical bay does about it.
// An ailment is a plain object on a person: { id, sev, t }. It gets worse for a while, then better,
// passes to others in the same room if it is that sort, and gives way to treatment. Nothing in here
// kills anybody. Data in data/ailments.js.
import { AILMENTS } from '../data/ailments.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS, lit, stead } from './map.js?v=69adc47630';
import { bestSkill } from './crew.js?v=69adc47630';
import { factor } from './boons.js?v=69adc47630';
import { alive, chance, clamp, int, log, pick, range, think, weighted, DAY } from './util.js?v=69adc47630';
import { ROOMS } from '../data/ship.js?v=69adc47630';
import { woe } from './settings.js?v=69adc47630';

export const healthState = () => ({ cures: {}, sickNext: 360 + 4.5 * DAY, seenIll: {} });
export const illsOf = (c) => c.ills || [];
export const worst = (c) => illsOf(c).reduce((a, b) => (!a || b.sev > a.sev ? b : a), null);
export const FLOOR = 24; // health that no ailment will take anybody below
const IMMUNE = 30 * DAY;
export const known = (w, id) => (w.cures[id] || 0) >= 100;
const catchable = (w, c, id) => c.status === 'ok' && !illsOf(c).some((x) => x.id === id) && !(w.t - (c.had?.[id] ?? -1e9) < IMMUNE);

export function afflict(w, c, id, sev, how = '') {
  const d = AILMENTS[id]; if (!d || c.status === 'dead') return false; const old = illsOf(c).find((x) => x.id === id);
  if (old) { old.sev = clamp(old.sev + sev * 0.5, 0, 100); return true; } if (d.kind !== 'injury' && w.t - (c.had?.[id] ?? -1e9) < IMMUNE) return false;
  (c.ills ||= []).push({ id, sev: clamp(sev, 1, 100), t: w.t }); w.seenIll[id] ??= w.t; const first = d.kind === 'injury' || !alive(w).some((o) => o !== c && illsOf(o).some((x) => x.id === id));
  log(w, 'medical', `${c.name} ${d.sign}${how ? `, ${how}` : ''}.`, { chars: [c.id], room: c.room, sev: first ? 2 : 1, why: d.note, key: first ? null : 'ill' + id, cool: 360 }); return true;
}
// When somebody ought to be in bed, by the policy in force.
export const threshold = (w) => ({ own: 62, beds: 26, isolate: 12 })[w.policy.sick];
export const bedridden = (w, c) => (worst(c)?.sev || 0) > threshold(w);
// How well somebody works, 0.6 to 1.
export const vigour = (c) => 1 - 0.4 * (worst(c)?.sev || 0) / 100;
export const patients = (w) => alive(w).filter((c) => c.needs.health < 60 || (worst(c)?.sev || 0) > 18);
const inBed = (c) => c.act?.kind === 'patient' && c.act.phase === 'do';

export function healthHour(w) {
  const l = alive(w), spread = { own: 1, beds: 0.7, isolate: 0.35 }[w.policy.sick] * factor(w, 'catching');
  for (const c of l) {
    if (!c.ills?.length) continue; const bed = inBed(c);
    for (const x of c.ills) {
      const d = AILMENTS[x.id]; x.sev += ((w.t - x.t) / 60 < d.peak ? d.up : -d.heal * (bed ? 1.5 : 1)) / 24;
      if (x.sev <= 0) continue;
      const ache = d.ache * x.sev / 100 / 24; if (c.needs.health > FLOOR) c.needs.health = Math.max(FLOOR, c.needs.health - ache);
      if (d.weary) { c.psych.stress = clamp(c.psych.stress + d.weary * x.sev / 100, 0, 100); c.psych.fatigue = clamp(c.psych.fatigue + d.weary * x.sev / 100, 0, 100); }
      if (x.sev > 40) think(w, c, d.name, -5, 5);
      if (d.catching && x.sev > 14 && c.room) for (const o of l) if (o !== c && o.room === c.room && catchable(w, o, x.id) && chance(w, d.catching * 0.011 * spread * (known(w, x.id) ? 0.45 : 1) * (0.8 + w.rooms[c.room].dirt / 160))) afflict(w, o, x.id, range(w, 6, 14), x.id === 'voice' ? `and it is ${c.name}’s` : `caught from ${c.name}`);
    }
    const well = c.ills.filter((x) => x.sev <= 0); if (!well.length) continue; c.ills = c.ills.filter((x) => x.sev > 0);
    for (const x of well) (c.had ||= {})[x.id] = w.t; think(w, c, 'Well again', 5, 24); if (!c.ills.length) log(w, 'medical', `${c.name} is up and about again.`, { chars: [c.id], room: c.room, key: 'well' + c.id, cool: DAY });
  }
  source(w, l);
}
// Where it starts. Dirt and stale air bring the cough on sooner; everything else is luck.
function source(w, l) {
  const dirt = lit().reduce((s, r) => s + w.rooms[r.id].dirt, 0) / lit().length; if (dirt > 40 || w.res.oxygen < 75) w.sickNext -= 40;
  if (w.t < w.sickNext) return; w.sickNext = w.t + int(w, 7, 11) * DAY / woe(w); if (l.some((c) => illsOf(c).some((x) => AILMENTS[x.id].kind !== 'injury'))) return;
  const id = weighted(w, ['cough', 'gripes', 'voice', 'drowse'], (k) => ({ cough: 2 + dirt / 14, gripes: 2, voice: 1.4, drowse: 1 })[k]), pool = l.filter((c) => catchable(w, c, id)); if (!pool.length) return;
  const c = pick(w, pool), who = id === 'voice' ? pick(w, l.filter((o) => o !== c)) : null; afflict(w, c, id, range(w, 10, 18), who ? `and it is ${who.name}’s` : '');
}
export function outbreak(w, id, n, how = '') { let i = 0; for (const c of alive(w).filter((x) => catchable(w, x, id))) { if (i >= n) break; if (chance(w, 0.5)) { afflict(w, c, id, range(w, 14, 30), how); i++; } } return i; }

// --- the medical laboratory ---------------------------------------------------------------------------
// The first time that anybody has something, nobody knows what works. A few hours with a microscope settle it.
export const puzzle = (w) => Object.keys(AILMENTS).find((id) => AILMENTS[id].kind !== 'injury' && !known(w, id) && alive(w).some((c) => illsOf(c).some((x) => x.id === id)));
// With no ward to go to, the sick lie in their own bunks, and the medic goes round.
export const sickbed = (c) => (stead('medbay') === 'medbay' ? 'medbay' : EQUIP_SPOTS[c.bed].room);
export function healthTasks(w, add) {
  const l = patients(w);
  for (const c of l) if (inBed(c)) { const x = worst(c), hurt = c.needs.health < 60; add('treat', sickbed(c), 58 + Math.max(60 - c.needs.health, (x?.sev || 0) * 0.5), { target: c.id, skills: x && x.sev > 18 ? [...new Set(['Medicine', ...AILMENTS[x.id].skills])] : undefined, label: `Treating ${c.name}`, why: `${x ? `${AILMENTS[x.id].name}. ` : ''}${hurt ? `Health ${Math.round(c.needs.health)}%.` : ''}`.trim() }); }
  if (!l.length && stead('medbay') === 'medbay') add('rounds', 'medbay', 18, { why: 'A quiet ward is a suspicious ward.' });
  const id = puzzle(w); if (id) add('culture', 'medlab', 48, { target: id, label: `Finding out about ${AILMENTS[id].name.toLowerCase()}`, why: `${Math.round(w.cures[id] || 0)}% understood. Treatment works far better once it is.` });
}
export function learn(w, c, id, q) {
  if (!AILMENTS[id] || known(w, id)) return; w.cures[id] = Math.min(100, (w.cures[id] || 0) + 21 * q);
  if (known(w, id)) { w.labs.med++; think(w, c, 'Found out what was making people ill', 9, 60); log(w, 'medical', `${c.name} knows how to treat ${AILMENTS[id].name.toLowerCase()} now.`, { chars: [c.id], room: 'medlab', sev: 2, fx: 'cheer', why: 'Patients will recover more than twice as fast, and it will not spread so easily. It is written down for next time.' }); }
}
// One treatment. `med` is 0 to 1: how much of the medicine it wanted there was.
export function treatIll(w, c, p, q, med) {
  for (const x of illsOf(p)) { const d = AILMENTS[x.id], right = bestSkill(c, d.skills) / 20; x.sev -= (6 + 20 * med) * q * (0.7 + 0.5 * right) * (d.kind === 'injury' ? 1 : known(w, x.id) ? 1.5 : 0.6); }
  if (p.ills) p.ills = p.ills.filter((x) => { if (x.sev > 0) return true; (p.had ||= {})[x.id] = w.t; return false; });
}
// Whoever was nearest when a panel let go.
export function shock(w, room, name, k) {
  const l = alive(w).filter((c) => c.room === room && c.status === 'ok'); if (!l.length || !chance(w, 0.75)) return; const c = pick(w, l), scald = k === 'seal';
  afflict(w, c, 'burn', range(w, 26, 56), scald ? `by steam from the ${name}` : `when the ${name} short-circuited`); c.needs.health = Math.max(Math.min(c.needs.health, FLOOR), c.needs.health - range(w, 6, 16));
}
export const beds = () => ROOM.medbay.equip.filter((e) => e.type === 'medbed').length;
export const severe = (sev) => (sev > 65 ? 'bad' : sev > 35 ? 'moderate' : sev > 12 ? 'mild' : 'nearly gone');
