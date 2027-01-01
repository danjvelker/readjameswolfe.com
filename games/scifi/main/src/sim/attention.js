// The commander points at something, and says that it wants seeing to: a room, one machine in
// it, or one of the small craft. It is not an emergency: nobody runs. What there is to do is written down
// there and then (`list`), and it is over when everything on that list has been done once. Anything on it
// can be struck out. People who are free are sent to it, so that it does get done: one thing within
// hours, a whole room within a day or two. Only so much is on at once (`on`); the rest wait their turn, and
// whatever cannot be got on with for want of parts is passed over (`stuck`), and looked at again every few minutes.
import { ROOM, EQUIP_SPOTS, OUTSIDE, shut, outdoors, roomDistance } from './map.js?v=e953a77607';
import { equipName } from './systems.js?v=e953a77607';
import { buildTasks } from './tasks.js?v=e953a77607';
import { note, finish, made } from './jobs.js?v=e953a77607';
import { partsFor } from './stores.js?v=e953a77607';
import { isMachine, stepsOf } from './capacity.js?v=e953a77607';
import { bestSkill } from './crew.js?v=e953a77607';
import { DUTIES } from '../data/duties.js?v=e953a77607';
import { dutiesIn } from './duties.js?v=e953a77607';
import { mayGo, staffed, STRICT } from './roles.js?v=e953a77607';
import { OCCUPATIONS } from '../data/jobs.js?v=e953a77607';
import { begin } from './activities.js?v=e953a77607';
import { dueRound } from './reactor.js?v=e953a77607';
import { alive, log, clamp } from './util.js?v=e953a77607';

// A whole room is only seen to where it is below this, out of 100. One thing by itself is seen to whatever its state.
export const MARK = 60;
const DUTY = Object.fromEntries(Object.entries(DUTIES).map(([id, d]) => [d.work, id]));
const WATCH = { bridge: ['watch', 'bridge'], comms: ['listen', 'comms'], ops: ['coordinate', 'ops'] };
export const GAUGED = new Set(['monitor', 'watersample', 'watch', 'listen', 'coordinate', 'ward', 'shore', ...Object.keys(DUTY)]); // one for the whole ship, and not one to a room
// The hull is one thing, though the work on it moves from seam to seam: it is asked for by this, wherever the work is today.
export const HULL = { room: 'storage', task: 'shore:hull' }, SOUND = 90;
export const attentionState = () => ({ eyes: [] });
export const MOST = 3, HOURS = 12, LINE = 12, TURNS = 5; // rooms at once, how long a turn is, how many in the line, and how many turns each has
const ROOMY = 2, ENOUGH = MOST * ROOMY; // a room counts for two single things
// An eye is {room} by itself, or {room, only: 'fix'} for just the machines in it, or {room, only: 'do'} for just the rest;
// or with `equip`, `craft` or `task` (the key of one piece of work: see tasks.js) for one thing in that room.
const kindOf = (e) => (e.equip != null ? 'equip' : e.craft != null ? 'craft' : e.task != null ? 'task' : 'room');
export const refOf = (e) => (e.equip != null ? 'e' + e.equip : e.craft != null ? 'f' + e.craft : e.task != null ? 't' + e.task : 'r' + e.room + (e.only ? '/' + e.only : ''));
const same = (e, x) => refOf(e) === refOf(x);
const typeOf = (key) => key.slice(0, key.indexOf(':'));
// How to ask for one piece of work by itself, whatever it is. Emergencies are answered without being asked for.
export const askFor = (t) => (t.emergency ? null : ['repair', 'maintain', 'tend'].includes(t.type) ? { equip: t.equip } : t.type === 'refit' ? { craft: t.target } : t.type === 'shore' ? HULL : { room: t.room, task: t.key });
export const single = (e) => kindOf(e) !== 'room';
export const eyeOn = (w, what) => w.eyes.find((e) => same(e, what));
export const eyeName = (w, e) => (e.equip != null ? `${equipName(w, e.equip)}${EQUIP_SPOTS[e.equip].outside ? ', outside' : ` in the ${ROOM[e.room].name}`}` : e.craft != null ? w.craft[e.craft].name : e.task != null ? e.label : e.only ? `the ${e.only === 'fix' ? 'repairs' : 'jobs'} in the ${ROOM[e.room].name}` : `the ${ROOM[e.room].name}`);
const machines = (w, room) => ROOM[room].equip.filter((s) => isMachine(s.id)).map((s) => w.equip[s.id]);
const state = (q) => (q.broken ? 0 : q.cond);
// How well kept something is, out of 100. For a room: the machines in it, and the floor.
export function upkeep(w, e) {
  if (e.task != null) return LEVEL[typeOf(e.task)] ? LEVEL[typeOf(e.task)](w, {}, e) : 0; if (e.equip != null) return state(w.equip[e.equip]); if (e.craft != null) return w.craft[e.craft].cond;
  const m = machines(w, e.room), clean = 100 - (w.rooms[e.room].dirt + w.rooms[e.room].clutter) / 2; if (!m.length) return clean;
  return m.reduce((s, q) => s + state(q), 0) / m.length * 0.7 + clean * 0.3;
}

// --- the list ---------------------------------------------------------------------------------------
// One line of it is { k, does: { work: from }, did: [work], done, off }: a machine, or the floor, or whatever else
// is looked after there. `from` is how things stood when it was written down.
const LEVEL = {
  repair: (w, x) => (w.equip[x.equip].broken ? (w.equip[x.equip].mend || 0) * 99 : 100), maintain: (w, x) => state(w.equip[x.equip]), tend: (w, x) => w.equip[x.equip].health,
  clean: (w, x, e) => 100 - w.rooms[e.room].dirt, tidy: (w, x, e) => 100 - w.rooms[e.room].clutter, watch: (w) => w.attention.bridge, listen: (w) => w.attention.comms, coordinate: (w) => w.attention.ops, ward: (w) => w.wards, shore: (w) => w.hull,
  ...Object.fromEntries(Object.entries(DUTY).map(([t, id]) => [t, (w) => w.duties[id] ?? 100])), monitor: (w) => w.reactor.attention, watersample: (w) => w.attention.water, refit: (w, x, e) => w.craft[e.craft].cond,
};
const GOAL = { repair: () => 100, maintain: (n) => Math.min(88, n + 15), tend: (n) => Math.min(85, n + 15), clean: () => 78, tidy: () => 80, watch: () => 74, listen: () => 74, coordinate: () => 74, ward: () => 78, shore: () => SOUND, ...Object.fromEntries(Object.keys(DUTY).map((t) => [t, () => 66])), monitor: () => 78, watersample: () => 72, refit: () => 92 };
const line = (k, works, w, e, more = {}) => { const x = { k, ...more, does: {}, did: [] }; for (const t of works) x.does[t] = Math.round(scale(w, x, e, t)); return x; };
const scale = (w, x, e, t) => (LEVEL[t] ? LEVEL[t](w, x, e) : 0); // what has no gauge is done when it has been done once
// Machines outside that belong with a room: whoever sees to the one has to think of the others.
export const KIN = { reactor: 'radiator', engine: 'mainengine' };
export const kinOf = (room) => (KIN[room] ? OUTSIDE().filter((s) => s.type === KIN[room]) : []);
// Never finished, so there is no sense in asking for all of it. Each can still be asked for by itself.
const ENDLESS = new Set(['research', 'xenostudy', 'assay', 'decipher', 'relic', 'patrol', 'deskwatch', 'attune', 'rounds', 'quest', 'restore']);
const byItself = (t) => !t.emergency && !ENDLESS.has(t.type) && !GAUGED.has(t.type) && !['repair', 'maintain', 'tend', 'clean', 'tidy', 'refit'].includes(t.type);
function listOf(w, e) {
  if (e.task != null) return [line('job', [typeOf(e.task)], w, e, { key: e.task })];
  if (e.craft != null) return w.craft[e.craft].cond < 92 ? [line('craft', ['refit'], w, e)] : [];
  const one = (q, worn, sick) => { const t = q.broken ? ['repair'] : [...(q.cond < worn ? ['maintain'] : []), ...(q.health != null && EQUIP_SPOTS[q.id].type === 'tray' && q.health < sick ? ['tend'] : [])]; return t.length ? [line('e' + q.id, t, w, e, { equip: q.id })] : []; };
  if (e.equip != null) return one(w.equip[e.equip], 92, 80);
  const fix = e.only !== 'do', rest = e.only !== 'fix', l = machines(w, e.room).flatMap((q) => (fix ? one(q, MARK, rest ? MARK : 0) : !q.broken && EQUIP_SPOTS[q.id].type === 'tray' && q.health < MARK ? [line('e' + q.id, ['tend'], w, e, { equip: q.id })] : [])).sort((a, b) => !!b.does.repair - !!a.does.repair || (a.does.maintain ?? 100) - (b.does.maintain ?? 100));
  if (fix) for (const s of kinOf(e.room)) l.push(...one(w.equip[s.id], MARK, 0)); if (!rest) return l;
  if (e.only) for (const t of Object.values(w.tasks)) if (t.room === e.room && byItself(t)) l.push(line('j' + t.key, [t.type], w, e, { key: t.key, label: t.label }));
  if (e.room === (ROOM.control ? 'control' : 'reactor') && w.reactor.online && w.reactor.attention < MARK) l.push(line('dials', ['monitor'], w, e));
  if (e.room === 'water' && w.attention.water < MARK) l.push(line('mix', ['watersample'], w, e));
  for (const id of dutiesIn(e.room)) if (w.duties[id] < MARK) l.push(line('duty-' + id, [DUTIES[id].work], w, e));
  for (const k in WATCH) if (WATCH[k][1] === e.room && w.attention[k] < MARK) l.push(line(k, [WATCH[k][0]], w, e)); if (e.room === 'thaumic' && w.wards < MARK) l.push(line('wards', ['ward'], w, e));
  if (w.hull < MARK && Object.values(w.tasks).some((t) => t.type === 'shore' && t.room === e.room)) l.push(line('hull', ['shore'], w, e));
  if (100 - w.rooms[e.room].dirt < MARK) l.push(line('floor', ['clean'], w, e)); if (100 - w.rooms[e.room].clutter < MARK) l.push(line('things', ['tidy'], w, e)); return l;
}
const partDone = (w, e, x, t) => { if (x.did.includes(t)) return 1; const from = x.does[t], goal = GOAL[t] ? GOAL[t](from) : 100; return goal <= from ? 1 : clamp((scale(w, x, e, t) - from) / (goal - from), 0, 1); };
const openWork = (x) => (x.done || x.off ? [] : Object.keys(x.does).filter((t) => !x.did.includes(t)));
const matches = (e, x, t) => openWork(x).includes(t.type) && (x.key != null ? GAUGED.has(t.type) || t.key === x.key : x.equip != null ? t.equip === x.equip : t.type === 'refit' ? t.target === e.craft : GAUGED.has(t.type) || t.room === e.room);
// Whether a piece of work is on the list for something that somebody was asked to see to.
export const sees = (e, t) => e.list.some((x) => matches(e, x, t));
export const left = (e) => e.list.filter((x) => !x.done && !x.off);
export const todo = (w, e) => Object.values(w.tasks).filter((t) => sees(e, t));
export const helpers = (w, e) => alive(w).filter((c) => c.act?.task && sees(e, c.act.task));
const VERB = { repair: 'Repair', maintain: 'Service', tend: 'Tend the plants', clean: 'Clean', monitor: 'Watch', watersample: 'Balance', refit: 'Overhaul' }, NAMES = { floor: 'Clean the floor', things: 'Put things away', bridge: 'Keep the bridge watch', comms: 'Listen to the receivers', ops: 'Catch up on the paperwork', wards: 'Renew the wards', dials: 'Watch the dials', mix: 'Balance the air and water', hull: 'Repair the hull' };
const lineName = (w, e, x) => (x.equip != null ? `${equipName(w, x.equip)}${EQUIP_SPOTS[x.equip].outside ? ', outside' : ''}` : x.k.startsWith('duty-') ? DUTIES[x.k.slice(5)].name : x.k === 'craft' ? w.craft[e.craft].name : x.key != null ? x.label || e.label : NAMES[x.k]);
const sortOf = (x) => { const t = Object.keys(x.does); return t.some((k) => ['repair', 'maintain', 'refit'].includes(k)) ? 'fix' : t.some((k) => k === 'clean' || k === 'tidy') ? 'tidy' : ''; }; // mending, or cleaning up, or neither
// Every line of it, for whoever wants to look: { k, name, note, state, part, who }.
export function linesOf(w, e) {
  return e.list.map((x) => {
    const works = Object.keys(x.does), l = x.done || x.off ? [] : alive(w).filter((c) => c.act?.task && matches(e, x, c.act.task)), at = l.filter((c) => c.act.phase === 'do'), bot = !x.done && w.hands.some((h) => h.task && matches(e, x, h.task));
    let p = works.reduce((s, t) => s + partDone(w, e, x, t), 0) / works.length; for (const c of at) p += (1 - p) * 0.8 * clamp(1 - c.act.left / c.act.total, 0, 1) / (works.length * (x.does.repair != null ? steps(x) : 1));
    const short = openWork(x).includes('repair') && w.res.parts < partsFor(w, w.equip[x.equip]), works1 = openWork(x), lone = works1.length === 1 && STRICT[works1[0]] && !staffed(w, { type: works1[0] }) ? OCCUPATIONS[STRICT[works1[0]]].name.toLowerCase() : null, level = LEVEL[works[0]] ? Math.round(scale(w, x, e, works[0])) : null;
    return { k: x.k, sort: sortOf(x), name: lineName(w, e, x), note: x.equip != null || x.k === 'craft' ? openWork(x).map((t) => VERB[t]).join(', ') : '', part: x.done ? 1 : clamp(p, 0, 0.99), who: l.map((c) => c.id), state: x.done ? 'done' : x.off ? 'off' : at.length || bot ? 'busy' : l.length ? 'going' : short || lone ? 'stuck' : 'wait', lack: lone, level: x.equip != null && w.equip[x.equip].broken ? 0 : level, equip: x.equip ?? null };
  });
}
const steps = (x) => stepsOf(EQUIP_SPOTS[x.equip].type);
// How far along the whole of it is, 0 to 1. What has been struck out does not count.
export const shareOf = (w, e) => { const l = linesOf(w, e).filter((x) => x.state !== 'off'); return l.length ? l.reduce((s, x) => s + x.part, 0) / l.length : 1; };
// The work that has been asked for, by its key, with how many hours ago: for tasks.js.
export function pointed(w) {
  const m = new Map(); for (const e of w.eyes) if (e.on !== false) for (const x of e.list) for (const t of openWork(x)) {
    const key = x.key != null && !GAUGED.has(t) ? x.key : `${t}:${x.equip ?? (t === 'refit' ? e.craft : t === 'clean' || t === 'tidy' ? e.room : '')}`, was = m.get(key), h = (w.t - e.t) / 60; if (!was || h > was.h) m.set(key, { h, single: single(e) });
  } return (type, id = '') => m.get(`${type}:${id}`);
}

// --- asking -------------------------------------------------------------------------------------------
const blocked = (w, x) => { const t = openWork(x); return t.length > 0 && t.every((k) => (k === 'repair' ? w.res.parts < partsFor(w, w.equip[x.equip]) : k === 'refit' ? w.res.parts < 3 : STRICT[k] ? !staffed(w, { type: k }) : false)); };
export const stuckOn = (w, e) => { const l = left(e); return l.length > 0 && l.every((x) => blocked(w, x)); };
function turns(w) {
  let n = 0; for (const e of w.eyes) { const was = e.on, k = single(e) ? 1 : ROOMY; e.stuck = stuckOn(w, e); e.on = !e.stuck && n + k <= ENOUGH; if (e.on) { n += k; if (was === false) { e.until = Math.max(e.until, w.t + HOURS * 60); e.began = w.t; } } }
}
export function attend(w, { room, equip, craft, only, task }) {
  const x = equip != null ? { room: EQUIP_SPOTS[equip]?.room, equip: +equip } : craft != null ? { room: 'hangar', craft: +craft } : task != null ? { room, task, label: task === HULL.task ? 'Repairing the hull' : w.tasks[task]?.label } : only === 'fix' || only === 'do' ? { room, only } : { room };
  if (!ROOM[x.room] || shut(x.room) || w.craft[x.craft]?.wreck || (x.equip != null && !isMachine(x.equip)) || (x.craft != null && !w.craft[x.craft])) return false;
  const on = eyeOn(w, x), name = eyeName(w, on || x);
  if (task === HULL.task) { if (!on && w.hull >= SOUND) return false; } else if (x.task != null && !on && (w.tasks[task]?.room !== room || !askFor(w.tasks[task]))) return false;
  if (on) { w.eyes = w.eyes.filter((e) => e !== on); finish(w, 'attend', refOf(on), 'dropped'); turns(w); log(w, 'command', x.task != null ? `${name}: you have told people not to hurry.` : `You have told people not to worry about ${name}.`, { room: x.room, sev: 1 }); buildTasks(w); return true; }
  if (w.eyes.length >= LINE || (x.craft != null && w.craft[x.craft].flight)) return false;
  const e = { ...x, t: w.t, began: w.t, until: w.t + HOURS * 60, was: Math.round(upkeep(w, x)), list: [] }; e.list = listOf(w, e);
  w.eyes.push(e); note(w, 'attend', refOf(x), { ...x, broken: x.equip != null && !!w.equip[x.equip].broken, sort: x.only === 'fix' || single(x) && x.task == null ? 'fix' : e.list.length && e.list.every((q) => sortOf(q) === 'tidy') ? 'tidy' : '' }); turns(w); const n = e.list.length;
  log(w, 'command', x.task != null ? `${name}: you have asked for somebody to be sent.` : `You have asked for ${name} to be seen to.${single(e) || !n ? '' : ` There ${n === 1 ? 'is one thing' : `are ${n} things`} to do.`}`, { room: x.room, sev: 2, why: 'It is not an emergency. Whoever is free will be sent to it.' }); buildTasks(w); return true;
}
// Strikes one line out, or puts it back.
export function strike(w, ref, k) {
  const e = w.eyes.find((x) => refOf(x) === ref), x = e?.list.find((q) => q.k === k); if (!x || x.done) return false; x.off = !x.off || undefined; if (!x.off) delete x.off;
  if (!left(e).length) { w.eyes = w.eyes.filter((q) => q !== e); const n = e.list.filter((q) => q.done).length; finish(w, 'attend', ref, n ? 'done' : 'dropped', n ? `${n} of ${e.list.length} done, and the rest crossed out.` : ''); }
  turns(w); buildTasks(w); return true;
}

// --- sending people -----------------------------------------------------------------------------------
const BUSY = new Set(['sleep', 'patient', 'hide', 'detained', 'intervene', 'away', 'sneak', 'liberate', 'whim', 'eat', 'drink', 'meltdown', 'ritual']);
const able = (w, c) => c.status === 'ok' && c.act && !BUSY.has(c.act.kind) && !c.act.task?.emergency && !c.act.task?.crisis && !c.act.task?.pointed && !c.after && !outdoors(c.x, c.y) && !(c.low?.until > w.t) && c.needs.health > 48 && c.needs.hunger > 20 && c.needs.thirst > 20 && c.needs.rest > 12;
export function send(w, c, t, why) {
  const was = c.act?.label; begin(w, c, { kind: 'work', label: t.label, room: t.room, score: 80, payload: { taskKey: t.key, task: { ...t } } }); t.claims++;
  c.mind = { t: w.t, note: why, chosen: t.label, options: [{ label: t.label, kind: 'work', room: t.room, score: 80, parts: [[why, 80]] }, ...(was ? [{ label: was, kind: 'idle', room: c.room, score: 0, parts: [] }] : [])] };
}
// Whoever is free, near, and good enough at it. The longer it has waited, the less good they have to be.
// `gentle`: nobody is taken from work that keeps the ship going.
const VITAL_WORK = new Set(['repair', 'maintain', 'cook', 'treat', 'watersample', 'process', 'restart', 'subdue', 'tend']);
export function spare(w, t, hours, gentle = false) {
  const may = mayGo(w, t); let best = null, top = -1e9; for (const c of alive(w)) {
    if (!may(c)) continue;
    if (gentle && c.act?.kind === 'work' && (VITAL_WORK.has(c.act.task.type) || c.act.task.urg >= t.urg)) continue; if (!able(w, c) || (c.young && t.type !== 'clean')) continue; const sk = bestSkill(c, t.skills || []); if (t.type !== 'clean' && sk < (hours > 5 ? 2 : 4)) continue;
    const v = sk * 2.2 - roomDistance(c.x, c.y, t.room) * 0.12 + (c.act.kind !== 'work' ? 8 : -c.act.task.urg * 0.14 - (c.act.phase === 'do' ? 5 : 0)) + (c.dept === t.dept ? 6 : 0) - c.psych.fatigue * 0.08; if (v > top) { top = v; best = c; }
  } return best;
}
function detail(w, e) {
  const l = todo(w, e).filter((t) => !t.claims && !(t.type === 'repair' && w.res.parts < partsFor(w, w.equip[t.equip]))).sort((a, b) => b.urg - a.urg); if (!l.length) return;
  const want = e.task === HULL.task ? 2 : single(e) ? 1 : Math.min(w.restore ? 2 : 3, l.length), hours = (w.t - e.began) / 60; let n = want - helpers(w, e).length;
  for (const t of l) {
    if (n <= 0) return; const best = spare(w, t, hours); if (best) { send(w, best, t, 'You asked for this to be seen to'); n--; }
  }
}
export function attentionStep(w) { // every 5 minutes, after the work has been listed
  turns(w);
  for (const e of [...w.eyes]) {
    const drop = () => { w.eyes = w.eyes.filter((x) => x !== e); }; if (e.craft != null && w.craft[e.craft].flight) { drop(); finish(w, 'attend', refOf(e), 'failed', 'It has gone out on a flight.'); continue; } // it has gone
    for (const x of e.list) if (!x.done) {
      if (x.key != null && !LEVEL[typeOf(x.key)] && !w.tasks[x.key]) { x.done = x.gone = true; delete x.off; continue; } // it no longer wants doing
      if (x.equip != null && w.equip[x.equip].broken && x.does.repair == null) { x.does = { repair: 0 }; x.did = []; } // it could not wait
      for (const t in x.does) if (!x.did.includes(t) && partDone(w, e, x, t) >= 1) x.did.push(t); if (x.did.length === Object.keys(x.does).length) { x.done = true; delete x.off; }
    }
    if (!single(e) && e.only !== 'do') for (const q of machines(w, e.room)) if (q.broken && !e.list.some((x) => x.equip === q.id && !x.done)) { e.list = e.list.filter((x) => x.equip !== q.id); e.list.unshift(line('e' + q.id, ['repair'], w, e, { equip: q.id })); } // something else has gone in the meantime
    const l = left(e); if (l.length && e.on) { if (w.t - e.began >= 10) detail(w, e); if (w.t < e.until) continue; if ((e.goes = (e.goes || 1) + 1) <= TURNS) { e.until = w.t + HOURS * 60; continue; } } else if (l.length) continue;
    drop(); const now = Math.round(upkeep(w, e)), name = eyeName(w, e), Name = name.replace(/^./, (q) => q.toUpperCase()), hours = Math.max(1, Math.round((w.t - e.t) / 60)), took = `It took ${hours} ${hours === 1 ? 'hour' : 'hours'}.`;
    if (e.task != null) { const gone = e.list[0]?.gone; log(w, 'work', `${Name}: ${l.length ? 'nobody could be found for it.' : gone ? 'it no longer needed doing.' : 'done.'}`, { room: e.room, sev: 1, why: l.length ? 'Nobody with the skill was free.' : 'You asked for it.' }); finish(w, 'attend', refOf(e), l.length ? 'failed' : 'done', l.length ? 'Nobody with the skill was free.' : gone ? 'It no longer needed doing.' : took); if (!l.length) made(w, e.room, { text: 'Seen to', mine: true }); }
    else if (!l.length) { log(w, 'work', `${Name} has been seen to. ${now > e.was + 4 ? `It is in better order than it was: ${e.was}% before, and ${now}% now.` : e.list.length ? took : 'There was nothing much wrong with it.'}`, { room: e.room, sev: 2, why: 'Everybody has gone back to what they were doing.' }); finish(w, 'attend', refOf(e), 'done', e.list.length ? `${e.was}% before, and ${now}% now. ${took}` : 'There was nothing much wrong with it.'); made(w, e.room, { text: 'Seen to', mine: true, ...(e.equip != null ? { equip: e.equip } : {}), ...(e.craft != null ? { craft: e.craft } : {}) }); if (e.list.length) w.authority = clamp(w.authority + 1, 0, 100); }
    else { const n = `${l.length} ${l.length === 1 ? 'thing' : 'things'}`; log(w, 'work', `People have stopped fussing over ${name}, with ${n} still to do.`, { room: e.room, sev: 2, why: `They gave it ${HOURS * TURNS} hours. Nobody with the skill for the rest of it was free.` }); finish(w, 'attend', refOf(e), 'failed', `${n} left. Nobody with the skill was free.`); }
    for (const c of alive(w)) if (c.act?.task?.pointed && c.act.phase === 'travel' && sees(e, c.act.task)) c.act = null;
  }
}
// The reactor is checked by the clock (see reactor.js): when it is time, somebody is sent, as if they had been asked.
export function roundsStep(w) { // every 5 minutes
  if (!dueRound(w)) return; const t = Object.values(w.tasks).find((x) => x.type === 'monitor'); if (!t || t.claims) return;
  const c = spare(w, t, (w.t - w.rounds.next) / 60 + 3, w.t - w.rounds.next < 60); if (c) send(w, c, t, 'It is time the reactor was checked');
}
// What a room would be seen to for, if anybody asked.
export const wants = (w, room, only) => listOf(w, { room, only });
// A piece of work has been finished by somebody: anything that was waiting for it to be done once has had it.
export function worked(w, t) { for (const e of w.eyes) for (const x of e.list) if (x.key === t.key && !x.done && !LEVEL[t.type]) { x.did = Object.keys(x.does); x.done = true; delete x.off; } }
// Voyages from before 0.281 have no lists.
export const listsOn = (w) => { for (const e of w.eyes) { e.began ??= e.t; e.list ??= listOf(w, e); delete e.looked; } };
