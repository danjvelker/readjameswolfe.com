// Emergencies. Two sorts are kept well apart. A major one is dramatic, and gets worse by the minute: a fire, a
// breach, a leak, the reactor going out, something large and angry in a corridor. The game stops for those. A
// minor one can wait for somebody to notice, for six hours or so: see minorAlerts in status.js.
// And what a call does. Whoever is near drops what they are doing and goes, or gets out of bed and goes, and
// more are sent until there are enough. Coming quickly is rewarded, and not coming is paid for in machines.
//   a hazard is { type, sev, since }, and then: called (when you called), came (when the first person got there),
//   lost (machines it has broken), leapt (it has spread already, or came from somewhere that had)
import { RAIDERS } from '../data/foe.js?v=6c415b09ab';
import { ROOM, outdoors, roomDistance, unsealed, lit } from './map.js?v=6c415b09ab';
import { AREAS } from '../data/ship.js?v=6c415b09ab';
import { bestSkill } from './crew.js?v=6c415b09ab';
import { troubles, areaOf, slacken } from './troubles.js?v=6c415b09ab';
import { sceneTitle } from './scenes.js?v=6c415b09ab';
import { goneWrong, stageOf } from './androids.js?v=6c415b09ab';
import { equipName, setHazard, use } from './systems.js?v=6c415b09ab';
import { afflict } from './health.js?v=6c415b09ab';
import { isMachine } from './capacity.js?v=6c415b09ab';
import { send } from './attention.js?v=6c415b09ab';
import { alive, chance, clamp, log, pick, range, think } from './util.js?v=6c415b09ab';

export const GRACE = 90; // minutes: anything put out within this was dealt with promptly
const MAJOR = { fire: 'Fire', breach: 'Hull breach', toxin: 'Contamination' };
export const isMajor = (h) => !!h && !!MAJOR[h.type];
const at = (w, room) => alive(w).filter((c) => c.act?.task?.emergency && c.act.room === room);
const ago = (m) => (m < 60 ? `${Math.max(2, Math.round(m))} minutes` : `${Math.round(m / 60)} ${Math.round(m / 60) === 1 ? 'hour' : 'hours'}`);
export const answering = (w, room) => at(w, room).length;
// Everything that will not wait: { k, title, short, detail, room, call, go }, the worst first. `k` stays the same for as long as it lasts.
export function majors(w) {
  const out = [];
  for (const r of lit()) { const h = w.rooms[r.id].hazard; if (!isMajor(h)) continue; const n = at(w, r.id), here = n.filter((c) => c.act.phase === 'do').length, lost = h.lost ? ` ${h.lost} ${h.lost === 1 ? 'machine has' : 'machines have'} gone.` : '';
    out.push({ k: `h${r.id}:${h.since}`, rank: h.type === 'toxin' ? 2 : 1, title: `${MAJOR[h.type]}: ${r.name}`, short: MAJOR[h.type], detail: `${Math.round(h.sev)}% severe, for ${ago(w.t - h.since)}. ${here ? `${here} dealing with it.` : n.length ? `${n.length} on the way.` : 'Nobody is dealing with it yet.'}${lost}`, room: r.id, call: true }); }
  if (!w.reactor.online && w.reactor.out != null) out.push({ k: `reactor:${w.reactor.out}`, rank: 1, title: 'The reactor is out', short: 'Reactor out', detail: w.res.fuel > 0 ? 'The ship is running on batteries.' : 'There is no star fuel left.', room: 'reactor', call: false });
  for (const s of w.specimens) if (s.escaped && !s.gone && (s.hybrid || s.temper >= 0.8)) out.push({ k: `s${s.id}:${s.name}`, rank: 2, title: `Loose: ${s.name}`, short: 'Loose', detail: `It is dangerous. Last seen in the ${ROOM[s.room].name}.`, room: s.room, call: true });
  for (const h of goneWrong(w)) if (stageOf(h) === 2) out.push({ k: `a${h.id}`, rank: 2, title: `${h.name} is loose`, short: 'Android', detail: 'It is not itself, and somebody will be hurt.', room: h.room || 'androids', call: true });
  for (const s of troubles(w, 'red')) if (!s.help && !s.left) out.push({ k: `t${s.id}`, rank: 3, title: sceneTitle(w, s), short: areaOf(s) ? AREAS[areaOf(s)].name.replace(/^the /, '') : ROOM[s.room].name, detail: 'It will end badly if nobody goes.', room: s.room, event: s.id });
  const r = w.foe?.raid; if (r) out.push({ k: `foe:${r.t}${r.phase}`, rank: 0, title: `${r.phase === 'coming' ? 'Closing in' : r.phase === 'after' ? 'Following us' : 'Under fire'}: ${RAIDERS[r.kind].name}`, short: r.phase === 'coming' ? 'Raider coming' : 'Raider', detail: r.phase === 'coming' ? 'It has locked onto our signal. There is time for the shields, and to call everybody home.' : w.foe.up ? 'The shields are holding.' : 'The shields are down.', room: 'bridge', call: false });
  return out.sort((a, b) => a.rank - b.rank);
}

// --- calling people -------------------------------------------------------------------------------------
const NO = new Set(['patient', 'detained', 'away', 'intervene', 'sneak', 'meltdown']);
const fit = (c) => c.status === 'ok' && c.act && !c.young && !NO.has(c.act.kind) && !c.act.task?.emergency && c.needs.health > 45 && !outdoors(c.x, c.y);
export function muster(w, room) {
  const t = Object.values(w.tasks).filter((x) => x.emergency && x.room === room && x.claims < x.slots).sort((a, b) => b.urg - a.urg)[0]; if (!t) return;
  const want = Math.min(t.slots, t.type === 'respond' ? 2 : w.restore ? 3 : 4); let n = want - at(w, room).length; if (n <= 0) return;
  const rate = (c) => roomDistance(c.x, c.y, room) * -0.5 + bestSkill(c, t.skills || []) * 1.2 - c.drives.caution * 12 + c.needs.health * 0.08 - (c.act.kind === 'sleep' ? 14 : 0) - (c.act.task?.crisis ? 30 : 0);
  for (const c of alive(w).filter(fit).map((x) => [x, rate(x)]).sort((a, b) => b[1] - a[1]).map((x) => x[0])) { if (n-- <= 0) break; if (c.act.kind === 'sleep') think(w, c, 'Dragged out of bed', -4, 10); c.after = null; send(w, c, t, 'You called an emergency'); }
}
export function alarmsStep(w) { // every 5 minutes
  w.reactor.out = w.reactor.online ? null : w.reactor.out === null ? w.t : w.reactor.out; // undefined until it has once been lit
  for (const c of w.calls) { const h = w.rooms[c.room].hazard; if (h || w.specimens.some((s) => s.escaped && !s.gone && s.room === c.room)) { if (h) h.called ??= c.t; c.until = Math.max(c.until, w.t + 10); } }
  w.calls = w.calls.filter((c) => c.until > w.t); for (const c of w.calls) muster(w, c.room);
  for (const r of lit()) { const h = w.rooms[r.id].hazard; if (h && h.came == null && alive(w).some((c) => c.room === r.id && c.act?.task?.emergency && c.act.phase === 'do')) h.came = w.t; }
}

// --- what it costs, and what it earns ---------------------------------------------------------------------
const wreck = (w, id, why) => { const e = w.equip[id], was = e.broken; e.broken = true; e.cond = Math.min(e.cond, 12); delete e.mend; if (!was) { e.down = w.t; e.faults++; } return !was; };
export function ruin(w, room, n) { let k = 0; for (const s of ROOM[room].equip.filter((x) => isMachine(x.id) && !w.equip[x.id].broken && !w.equip[x.id].off).sort((a, b) => w.equip[a.id].cond - w.equip[b.id].cond)) { if (k >= n) break; wreck(w, s.id); k++; } const h = w.rooms[room].hazard; if (h) h.lost = (h.lost || 0) + k; return k; }
// Every five minutes that one of them goes on. At first nothing is lost that will not mend. On a station with nine people aboard, there is more time.
export function fester(w, room) {
  const q = w.rooms[room], h = q.hazard, age = w.t - h.since, r = ROOM[room]; if (!isMajor(h) || h.hold) return;
  if (h.type === 'fire') {
    q.dirt = clamp(q.dirt + 1.6, 0, 100);
    if (age > (w.restore ? 75 : 40) && (h.lost || 0) < (w.restore ? 2 : 4)) { const l = r.equip.filter((x) => isMachine(x.id) && !w.equip[x.id].broken && !w.equip[x.id].off && (w.equip[x.id].cond < 24 || chance(w, h.sev / 100 * 0.045))).slice(0, 1); for (const s of l) if (wreck(w, s.id)) { h.lost = (h.lost || 0) + 1; log(w, 'ship', `The fire in the ${r.name} has got into ${equipName(w, s.id)}.`, { room, sev: 3, why: `It has been burning for ${ago(age)}.` }); } }
    if (age > (w.restore ? 180 : 100) && !h.leapt && chance(w, w.restore ? 0.025 : 0.05)) {
      const near = unsealed(Object.keys(ROOM)).filter((x) => x !== room && !w.rooms[x].hazard).map((x) => [x, Math.hypot(ROOM[x].x + ROOM[x].w / 2 - r.x - r.w / 2, ROOM[x].y + ROOM[x].h / 2 - r.y - r.h / 2)]).sort((a, b) => a[1] - b[1])[0]; h.leapt = true;
      if (near && near[1] < 34) { setHazard(w, near[0], 'fire', 16, `The fire in the ${r.name} has reached the ${ROOM[near[0]].name}.`, { why: `It was left to burn for ${ago(age)}.` }); if (w.rooms[near[0]].hazard) w.rooms[near[0]].hazard.leapt = true; }
    }
  } else if (h.type === 'toxin' && age > 150 && chance(w, 0.05)) { use(w, 'water', 8, 'Contamination'); const l = alive(w).filter((c) => c.status === 'ok'); if (l.length) afflict(w, pick(w, l), 'gripes', range(w, 10, 20), 'from the water'); log(w, 'medical', `Whatever is leaking in the ${r.name} has got into the pipes.`, { room, sev: 2, key: 'pipes', cool: 360, why: 'Nobody has cleaned it up.' }); }
}
// It is over. `by`: whoever finished it, if anybody did.
export function quelled(w, room, h, by = null) {
  if (h.type === 'haunt') return; const took = w.t - h.since, lost = h.lost || 0, r = ROOM[room], name = MAJOR[h.type].toLowerCase();
  if (by && took <= GRACE) {
    if (h.called) slacken(w, -4); for (const c of alive(w)) if (c.status === 'ok') { think(w, c, h.called ? 'Somebody was paying attention' : 'It was out before I heard about it', h.called ? 5 : 2, 24); if (h.called) c.psych.loyalty = Math.min(100, c.psych.loyalty + 1.5); }
    if (h.called) { w.authority = clamp(w.authority + 6, 0, 100); log(w, 'command', `The ${name} in the ${r.name} was over in ${ago(took)}. ${lost ? 'It could have been a great deal worse.' : 'Nothing was lost.'}`, { room, sev: 2, why: 'You called, and people came. They will come quicker next time, and think better of you.' }); }
  } else if (took > GRACE * 2 || lost) {
    slacken(w, 3); for (const c of alive(w)) if (c.status === 'ok' && c.act?.kind !== 'sleep') think(w, c, 'It was left to get worse', -4, 30);
    log(w, 'ship', `The ${name} in the ${r.name} went on for ${ago(took)}. ${lost ? `It has cost ${lost} ${lost === 1 ? 'machine' : 'machines'}, and the room is filthy.` : 'The room is filthy, and everything in it has aged.'}`, { room, sev: 2, why: 'The sooner anybody goes, the less there is to put right.' });
  }
}
// A machine that is mended the same morning has not had time to take anything with it.
export const fresh = (w, e) => e.down != null && w.t - e.down < 360;
