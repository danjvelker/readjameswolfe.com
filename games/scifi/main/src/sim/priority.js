// What comes first. The commander's list (`w.jobs`) is in order, and everything that takes work from it keeps to
// that order: the rooms people have been asked to see to, orders for the workshops, the bench, single flights, and
// the stores that are put aside for a long job. The top few are also done sooner than ordinary work: see tasks.js.
import { openJobs } from './jobs.js?v=6c415b09ab';
import { itemOf } from './queue.js?v=6c415b09ab';
import { sees, refOf, send, spare } from './attention.js?v=6c415b09ab';
import { log } from './util.js?v=6c415b09ab';
import { jobTitle } from './jobstate.js?v=6c415b09ab';

export const NEXT = 3, PULL = [24, 14, 7]; // how many at the top get more hands, and how much more urgent each is
const place = (w) => { const at = new Map(openJobs(w).map((j, i) => [j.kind + ':' + j.ref, i])); return (kind, ref) => at.get(`${kind}:${ref}`) ?? 999; };
const by = (l, f) => l.map((x, i) => [x, f(x), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]);
export function inOrder(w) {
  const p = place(w); w.eyes = by(w.eyes, (e) => p('attend', refOf(e))); w.bench = by(w.bench, (b) => p('gear', b.n)); w.sorties = by(w.sorties, (s) => p('flight', 's' + s.id));
  const mine = by(w.extra.filter((x) => !x.self), (x) => p('make', x.id)); let i = 0; w.extra = w.extra.map((x) => (x.self ? x : mine[i++])); // what they asked for themselves stays where it was
  if (w.restore) w.restore.active = by(w.restore.active, (a) => p('restore', a.id)); w.digs.works = by(w.digs.works, (a) => p('restore', a.id));
}
// Moves one of them to a place in the list, counting from the top.
export function reorder(w, id, to) {
  const open = openJobs(w), j = open.find((x) => x.id === id), from = open.indexOf(j); if (from < 0) return false; to = Math.max(0, Math.min(open.length - 1, Math.round(to))); if (to === from) return false;
  open.splice(from, 1); open.splice(to, 0, j); if (to < from) j.up = w.t; w.jobs = [...w.jobs.filter((x) => x.end), ...open]; inOrder(w);
  if (to === 0) log(w, 'command', `You have said what comes first: ${jobTitle(w, j).replace(/^[A-Z]/, (x) => x.toLowerCase())}.`, { sev: 1, why: 'People will leave ordinary work for it.' }); return true;
}
const about = { make: (j, t) => itemOf(t) === j.item, gear: (j, t) => t.type === 'craft' && t.target === 'g' + j.ref, restore: (j, t) => t.type === 'restore' && t.target === j.ref };
// Marks the work that the top of the list is waiting for.
export function pull(w, tasks) {
  const l = openJobs(w).filter((j) => about[j.kind] || j.kind === 'attend').slice(0, NEXT);
  l.forEach((j, i) => { const e = j.kind === 'attend' && w.eyes.find((x) => refOf(x) === j.ref); for (const k in tasks) { const t = tasks[k]; if (t.first == null && (e ? sees(e, t) : about[j.kind]?.(j, t))) { t.first = j.up ? i : null; t.urg = Math.min(100, t.urg + (j.up ? PULL[i] : PULL[i] / 3)); } } });
}
// Whatever else is on the list is not left lying for ever either: with nobody at it for a few hours, somebody is sent.
const IDLE = 180, WATCHED = 5;
export function nudge(w) { // every 5 minutes
  let sent = 0; const down = w.equip.filter((e) => e.broken && !e.gone).length > (w.restore ? 6 : 14); // with half of the machines out, those come first
  for (const j of openJobs(w).filter((x) => about[x.kind]).slice(0, WATCHED)) {
    const l = Object.values(w.tasks).filter((t) => about[j.kind](j, t)); if (l.some((t) => t.claims) || !l.length) { j.seen = w.t; continue; }
    const idle = w.t - Math.max(j.t, j.seen ?? j.t); if (sent || idle < (down ? IDLE * 3 : IDLE) || w.t % 30 > 4) continue; const t = l.sort((a, b) => b.urg - a.urg)[0], c = spare(w, t, idle / 60, true); if (c) { send(w, c, t, 'It is on your list, and nobody was at it'); j.seen = w.t; sent++; }
  }
}
