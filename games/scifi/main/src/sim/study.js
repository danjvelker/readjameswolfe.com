// The study rooms. People come to them in their own time to get better at something. They learn
// faster in company, and much faster with somebody in the room who already knows the subject.
import { OCCUPATIONS } from '../data/jobs.js?v=70777495eb';
import { INTERESTS } from '../data/interests.js?v=70777495eb';
import { ROOM, alike } from './map.js?v=70777495eb';
import { gainXp } from './crew.js?v=70777495eb';
import { factor } from './boons.js?v=70777495eb';
import { clamp, range, log, think } from './util.js?v=70777495eb';

export const STUDIES = () => (ROOM.study ? alike('study') : ['archive']); // without a study there is always the archive
export const RATE = 3; // how much faster than picking it up at work
const present = (w, c, room) => w.crew.filter((o) => o !== c && o.status === 'ok' && o.room === room && o.act?.phase === 'do' && o.act.kind !== 'sleep');
// Who is in the room, what that is worth, and who there knows the most.
export function company(w, c, subject, room) {
  const l = present(w, c, room), mine = c.skills[subject]; let teacher = null;
  for (const o of l) if (o.skills[subject] > mine + 2 && (!teacher || o.skills[subject] > teacher.skills[subject])) teacher = o;
  const same = l.filter((o) => o.act.subject === subject).length, bonus = teacher ? clamp((teacher.skills[subject] - mine) / 7, 0.3, 1.8) : 0;
  return { others: l.length, same, teacher, speed: 1 + 0.12 * Math.min(4, l.length) + 0.15 * Math.min(2, same) + bonus };
}
// What somebody would like to be better at: their own work, or whatever they care about.
export function subjectFor(w, c, room) {
  const l = {}; for (const s of OCCUPATIONS[c.occ].skills) l[s] = 6 + c.drives.ambition * 10; for (const i of c.interests) for (const s of INTERESTS[i.id].skills) l[s] = Math.max(l[s] || 0, 3 + i.level * 0.1);
  let best = null, top = 0; for (const s in l) { if (c.skills[s] >= 18 || c.skills[s] == null) continue; const v = l[s] * range(w, 0.6, 1.2) + (company(w, c, s, room).teacher ? 7 : 0) - c.skills[s] * 0.25 + (c.studied === s ? 4 : 0); if (v > top) { top = v; best = s; } } return best;
}
export function study(w, c, a) {
  const k = company(w, c, a.subject, a.room); a.speed = k.speed; a.teacher = k.teacher?.id ?? null; const was = Math.floor(c.skills[a.subject]);
  gainXp(c, a.subject, 1, RATE * factor(w, 'study') * k.speed * (0.5 + 0.5 * w.rooms[a.room].power));
  if (k.teacher) { const o = k.teacher; gainXp(o, 'Teaching', 1, 1.5); o.needs.fulfillment = clamp(o.needs.fulfillment + 0.05, 0, 100); o.rel[c.id].fam += 0.03; c.rel[o.id].fam += 0.03; c.rel[o.id].aff = clamp(c.rel[o.id].aff + 0.02, -100, 100); }
  if (Math.floor(c.skills[a.subject]) > was && was >= 4) { think(w, c, `Getting better at ${a.subject}`, 5, 36); log(w, 'work', `${c.name} has got noticeably better at ${a.subject}${k.teacher ? `, with help from ${k.teacher.name}` : ''}.`, { chars: k.teacher ? [c.id, k.teacher.id] : [c.id], room: a.room, key: 'learn' + c.id, cool: 2880, why: `Skill ${was + 1}. ${k.teacher ? `${k.teacher.name} is at ${Math.floor(k.teacher.skills[a.subject])}, and was in the room.` : 'By reading, mostly.'}` }); }
}
export const finished = (w, c, a) => { c.studied = a.subject; c.psych.boredom = clamp(c.psych.boredom - 6, 0, 100); gainXp(c, 'Concentration', 20); think(w, c, `Spent an hour on ${a.subject}`, 3, 14); };
