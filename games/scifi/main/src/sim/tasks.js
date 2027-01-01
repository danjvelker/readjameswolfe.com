// Work is never created by the player. Every few minutes the state of the ship is
// read and turned into a list of things that plainly need doing. Tasks are plain
// objects with a stable key, so crew can hold on to one while the list is rebuilt.
import { WORK } from '../data/work.js?v=6c415b09ab';
import { SCALE, SHIP } from '../data/ship.js?v=6c415b09ab';
import { EQUIPMENT } from '../data/equipment.js?v=6c415b09ab';
import { OCCUPATIONS } from '../data/jobs.js?v=6c415b09ab';
import { EQUIP_SPOTS, ROOM, alike, baseOf, shut, lit, unsealed } from './map.js?v=6c415b09ab';
import { restoreTasks } from './restore.js?v=6c415b09ab';
import { digTasks } from './digs.js?v=6c415b09ab';
import { equipName, CAPS } from './systems.js?v=6c415b09ab';
import { clamp } from './util.js?v=6c415b09ab';
import { urgent } from './foe.js?v=6c415b09ab';
import { duty, dutyTasks } from './duties.js?v=6c415b09ab';
import { handTasks } from './hands.js?v=6c415b09ab';
import { questTasks } from './quests.js?v=6c415b09ab';
import { storeTasks } from './stores.js?v=6c415b09ab';
import { queueStep, queueTasks } from './queue.js?v=6c415b09ab';
import { larder } from './table.js?v=6c415b09ab';
import { healthTasks } from './health.js?v=6c415b09ab';
import { tradeTasks } from './trade.js?v=6c415b09ab';
import { pull } from './priority.js?v=6c415b09ab';
import { pointed, GAUGED } from './attention.js?v=6c415b09ab';
import { tidiers } from './roles.js?v=6c415b09ab';
import { drain, dueRound, unwell } from './reactor.js?v=6c415b09ab';
import { weightOf } from './triage.js?v=6c415b09ab';
import { places, repairMins, repairSlots, stepsOf } from './capacity.js?v=6c415b09ab';

// Who looks after the machines in each room. Everywhere else belongs to the engineers,
// who also step in when a specialist cannot.
const KEEPERS = { robotics: 'roboticist', androids: 'roboticist', nanofab: 'nanotech',  reactor: 'reactortech', engine: 'reactortech', water: 'lifetech', waste: 'lifetech', hydroponics: 'foodmech', foodproc: 'foodmech', kitchen: 'foodmech' };
export const keeperOf = (room) => (SHIP.crew?.[KEEPERS[room]] ?? 1 ? KEEPERS[room] || KEEPERS[baseOf(room)] || 'engineer' : 'engineer');
const whole = (occ) => (SHIP.crew?.[occ] ?? 1 ? occ : 'engineer');
export const hullOcc = () => whole('hullmech'); // on a ship that began without one, the engineers do it
const turn = (w, id) => { const l = alike(id); return l[Math.floor(w.t / 240) % l.length]; }; // several rooms for one job: each in its turn
const smeltery = () => (ROOM.foundry && !shut('foundry') ? 'foundry' : 'hangar');
const SEAMS = ['loading', 'observation', 'engine', 'comms', 'cargo', 'bridge', 'archive', 'quartersB', 'xenolab', 'storage'];

// Work that is never finished, so there is no sense in counting how long it has been waiting.
const PATIENT = new Set(['research', 'xenostudy', 'assay', 'decipher', 'relic', 'patrol', 'deskwatch', 'attune', 'rounds']);

// The console where the figures for a room are kept.
export const deskFor = (w, room) => [room, 'ops', 'bridge'].filter((r) => ROOM[r] && !shut(r)).flatMap((r) => ROOM[r].equip.filter((e) => e.type === 'console')).sort((a, b) => w.equip[a.id].broken - w.equip[b.id].broken)[0] || null;

export function buildTasks(w, opening = false) { // `opening`: a voyage has just been opened, and no time has gone by
  const out = {}, R = w.res;
  const add = (type, room, urg, o = {}) => {
    if (shut(room)) return;
    const d = WORK[type], key = `${type}:${o.equip ?? o.target ?? room}`;
    if (o.out && (w.spool || w.foe?.lock || w.foe?.raid)) return; // nobody goes outside while the coils are charging
    out[key] = { key, type, room, urg: clamp(Math.round(urg), 0, 100), dept: o.dept || d.dept, skills: o.skills || d.skills, mins: (o.mins || d.mins) + (o.out ? Math.round(18 - 12 * duty(w, 'suits')) : 0), slots: places(w, type, room, o.slots || 1), label: o.label || d.label, why: o.why || '', occ: o.occ || null, alt: o.alt || null, called: !!o.called, pointed: !!o.pointed, cage: !!o.cage, equip: o.equip ?? null, target: o.target ?? null, emergency: !!d.emergency || !!o.emergency, crisis: !!o.crisis, danger: o.out ? 12 : d.danger || 0, ...(o.out ? { outside: true } : {}), ...(o.spot ? { spot: o.spot } : {}) };
  };
  const low = (res, target) => clamp(1 - R[res] / (res === 'oxygen' ? target : target * SCALE), 0, 1) * 100;

  // A crisis is work that anyone can see will kill everybody if it isn't done.
  const famine = larder(w) < 45 * SCALE, choking = R.oxygen < 60, parched = R.water < 80 * SCALE;

  const ask = pointed(w); // what you have asked people to see to: see attention.js
  const idle = new Set(w.jump || w.orbit.going || w.orbit.wait ? [] : ['mainengine', 'drive']); // these only matter to somebody who is going somewhere
  for (const s of EQUIP_SPOTS) {
    const type = EQUIPMENT[s.type]; if (!type.machine) continue;
    if (w.equip[s.id].off) continue; const out = !!s.outside, e = w.equip[s.id], room = ROOM[s.room], vital = ['core', 'greatcore', 'coolant', 'purifier', 'atmos', 'containment'].includes(s.type);
    const least = ask('maintain', s.id) ? Math.max(e.cond + 1, 88) : idle.has(s.type) ? 48 : out ? 60 : 68, occ = out ? hullOcc() : keeperOf(s.room), alt = out ? 'hullmech' : KEEPERS[s.room] || KEEPERS[baseOf(s.room)] || null, dept = OCCUPATIONS[occ].dept;
    const name = equipName(w, s.id);
    const first = !w.reactor.online && ['core', 'greatcore', 'coolant'].includes(s.type); // before it is lit again, or it only trips
    if (e.broken) add('repair', s.room, first ? 104 : unwell(w, e) ? 100 : vital ? 90 : idle.has(s.type) ? 40 : weightOf(s.type) > 1 ? 58 : 50, { equip: s.id, out, dept, occ, alt, crisis: first || (s.type === 'atmos' && choking) || (s.type === 'purifier' && parched), cage: s.type === 'containment', skills: type.skills, label: `Repairing ${name}${out ? ', outside' : ''}`, mins: repairMins(s.type), slots: repairSlots(s.type), why: `It is broken.${e.mend ? ` The work on it is ${Math.round(e.mend * 100)}% done.` : stepsOf(s.type) > 1 ? ' It is a long job.' : ''} ${occ === 'engineer' ? 'An engineer' : `A ${OCCUPATIONS[occ].name.toLowerCase()}`} has been called.` });
    else if (e.cond < least) add('maintain', s.room, Math.min(40, (least - e.cond) * 1.2) + (vital ? 22 : 6), { equip: s.id, out, dept, occ, alt, skills: type.skills, label: `Servicing ${name}${out ? ', outside' : ''}`, why: `Condition ${Math.round(e.cond)}%.` });
    if (s.type === 'tray' && e.growth >= 90) add('harvest', s.room, 35 + low(e.leaf ? 'greens' : 'crops', e.leaf ? 25 : 60) * 0.3 + low('food', 200) * 0.3, { equip: s.id, crisis: famine, label: `Harvesting ${name}`, why: e.leaf ? 'The vegetables are ready.' : 'The crop is ripe.' });
    if (s.type === 'tray' && !(e.growth >= 90 && !ask('tend', s.id)) && (e.health < 60 || ask('tend', s.id))) add('tend', s.room, Math.max(0, 60 - e.health) + 15, { equip: s.id, label: `Tending ${name}`, why: `Plant health ${Math.round(e.health)}%.` });
  }

  const x = w.reactor;
  if (!x.online && R.fuel > 0) { const ready = drain(w) <= 0; add('restart', 'reactor', ready ? 100 : 70, { slots: ready ? 3 : 1, crisis: true, why: ready ? 'The reactor is offline.' : 'The reactor is offline, and would soon stop again unless it is mended first.' }); }
  else if (x.attention < 82 || ask('monitor') || dueRound(w)) add('monitor', ROOM.control ? 'control' : 'reactor', Math.max(dueRound(w) ? 82 : 0, 20 + (82 - x.attention) * 0.85), { why: `Last properly watched some time ago (${Math.round(x.attention)}%).` });
  if (w.hull < 92) { const l = unsealed(SEAMS), room = l[Math.floor(w.t / 480) % l.length]; add('shore', room, 24 + (92 - w.hull) * 0.9, { occ: hullOcc(), alt: 'hullmech', slots: w.hull < 60 || ask('shore') ? 2 : 1, label: `${w.hull < 75 ? 'Patching' : 'Checking'} the hull by the ${ROOM[room].name}`, why: `Hull integrity ${Math.round(w.hull)}%.` }); }
  if (R.fuel < 900 * SCALE) add('scoop', 'engine', (w.restore && R.fuel < 260 * SCALE ? 34 : 12) + low('fuel', 600) * 0.6, { crisis: R.fuel < (w.restore ? 90 : 40) * SCALE, why: `Fuel at ${Math.round((R.fuel / CAPS.fuel) * 100)}%.` });
  if (R.ore >= 8 && (R.parts < CAPS.parts - 10 || R.copper < CAPS.copper * 0.6)) add('smelt', smeltery(), 24 + low('parts', 110) * 0.7, { why: `${Math.round(R.ore)} units of ore ${smeltery() === 'foundry' ? 'waiting for the foundry' : 'on the hangar floor'}.` });
  for (const c of w.craft) if (!c.flight && !c.wreck && c.cond < (ask('refit', c.id) ? 95 : 80)) add('refit', 'hangar', 18 + ((ask('refit', c.id) ? 95 : 80) - c.cond) * 0.8, { target: c.id, label: `Overhauling ${c.name}`, why: `Condition ${Math.round(c.cond)}%.` });
  if (R.waste > 55 * SCALE) add('reclaim', 'waste', 8 + (R.waste / CAPS.waste) * 90, { slots: 2, why: `Waste holds ${Math.round((R.waste / CAPS.waste) * 100)}% full.` });
  if (w.attention.water < 75 || ask('watersample')) add('watersample', turn(w, 'water'), 14 + (75 - w.attention.water) * 0.6 + low('oxygen', 85) * 0.5, { why: 'The mix drifts without attention.' });
  // The stations on the bridge want somebody at them only while there is something for them to do.
  const at = (type, label, why, urg) => { const s = ROOM.bridge.equip.find((e) => e.type === type); if (s && !w.equip[s.id].broken && !w.equip[s.id].off) add('station', 'bridge', urg, { target: type, skills: EQUIPMENT[type].skills, label, why, spot: s.use }); }, F = w.foe;
  if (F?.up || F?.raid) at('shieldpost', 'At the shields', 'They hold for longer with somebody at them.', 92); if (F?.raid?.phase === 'here' && F.fire) at('gunnery', 'At the lasers', 'They hit more with somebody at them.', 92);
  if (w.orbit.going) at('helmpost', 'Steering', 'The ship is changing orbit.', 56); if (w.spool) at('jumpdeck', 'Working out the jump', 'The ship is getting ready to go to another star.', 60);
  for (const u of urgent(w)) add('station', u.room, 100, { ...u, emergency: true });
  if (w.attention.bridge < 80) add('watch', 'bridge', 15 + (80 - w.attention.bridge) * 0.45, { slots: 2, why: 'Somebody ought to be looking out of the window.' });
  if (w.attention.comms < 80) add('listen', 'comms', 12 + (80 - w.attention.comms) * 0.3, { why: 'The receivers are unattended.' });
  if (w.attention.ops < 80) add('coordinate', 'ops', 14 + (80 - w.attention.ops) * 0.35, { why: 'Paperwork accumulates.' });
  if (!shut('genlab')) for (const r of alike('genlab')) add('research', r, r === 'genlab' ? 22 : 21, { slots: 2, why: 'There is always another experiment.' });
  if (!shut('xenolab')) for (const r of alike('xenolab')) add('xenostudy', r, r === 'xenolab' ? 24 : 22, { slots: 2, why: 'The specimens are not going to understand themselves.' });
  if (!shut('xenoarch') && (w.digs.relics.length || w.finds.alloys + w.finds.pasts + w.finds.progress > 0)) add('assay', 'xenoarch', 30, { slots: 2, why: 'There are crates of it, and none of it is labelled.' });
  if (w.phenomena.some((p) => p.type === 'artifact')) add('relic', turn(w, 'archive'), 22, { why: 'An artifact remains unexplained.' });
  if (w.crates > 0) add('unpack', 'cargo', 16 + low('parts', 60) * 0.3, { slots: 2, why: `${w.crates} pods still sealed.` });
  if (w.wards < 85 && !shut('thaumic')) add('ward', turn(w, 'thaumic'), 15 + (85 - w.wards) * 0.8, { why: `Wards at ${Math.round(w.wards)}%.` });
  if (w.attune < 75) add('attune', 'engine', 14 + (75 - w.attune) * 0.3, { why: 'The ship likes to be listened to.' });
  add('deskwatch', 'security', 20, { why: 'Someone should watch the monitors.' });

  // New tasks have to be written down, at a console in the room, or else in the nearest place that keeps such things.
  for (const k in w.noting || {}) { const at = deskFor(w, k); if (at) add('note', at.room, 34, { target: k, spot: at.use, dept: k === 'all' ? null : ROOM[k].dept, label: `Noting the new figures for ${k === 'all' ? 'every room' : `the ${ROOM[k].name}`}`, why: `At ${equipName(w, at.id)}. Until then, work goes by the old ones, a tenth slower.` }); }

  if (!opening) queueStep(w, famine); queueTasks(w, add, famine); healthTasks(w, add); storeTasks(w, add); tradeTasks(w, add);

  dutyTasks(w, add); handTasks(w, add); questTasks(w, add); restoreTasks(w, add); digTasks(w, add);
  const called = new Set(w.calls.filter((c) => c.until > w.t).map((c) => c.room));
  const rounds = !w.restore || w.crew.some((c) => c.dept === 'security' && c.status === 'ok'); // nobody has the time, otherwise
  for (const r of lit()) {
    const q = w.rooms[r.id];
    if (q.dirt > (ask('clean', r.id) ? 1 : 35)) add('clean', r.id, Math.max(8, (q.dirt - 25) * 0.8), { label: `Cleaning the ${r.name}`, why: `It is ${q.dirt > 70 ? 'filthy' : q.dirt > 35 ? 'getting grubby' : 'nearly clean'}.` });
    if (q.clutter > (ask('tidy', r.id) ? 1 : 40)) add('tidy', r.id, Math.max(6, (q.clutter - 30) * 0.6), { dept: tidiers(r.id), label: `Tidying the ${r.name}`, why: `Things have been left about (${Math.round(q.clutter)}%).` });
    const since = (w.t - (w.patrolled[r.id] || 0)) / 60;
    if (since > 7 && rounds) add('patrol', r.id, 14 + Math.min(26, since * 0.9), { label: `Patrolling the ${r.name}`, why: `Not checked for ${Math.round(since)} hours.` });
    if (q.hazard) {
      const t = { fire: 'firefight', toxin: 'decon', breach: 'seal', haunt: 'banish' }[q.hazard.type];
      add(t, r.id, 80 + q.hazard.sev * 0.2, { slots: called.has(r.id) ? 8 : 4, called: called.has(r.id), label: `${WORK[t].label} in the ${r.name}`, why: 'It is an emergency.' });
    }
  }
  for (const r of called) if (!shut(r) && !w.rooms[r].hazard) add('respond', r, 90, { slots: 3, called: true, label: `Answering your call to the ${ROOM[r].name}`, why: 'You called an emergency there.' });
  for (const s of w.specimens) if (s.escaped && !s.gone) add('capture', s.room, 88, { target: 's' + s.id, slots: called.has(s.room) ? 6 : 3, called: called.has(s.room), label: `Recapturing ${s.name}`, why: 'It is loose.' });
  for (const k in out) { const t = out[k], a = ask(t.type, GAUGED.has(t.type) ? '' : t.equip ?? t.target ?? t.room); t.claims = 0; if (a) { t.pointed = true; t.asked = a.h; t.urg = Math.min(100, t.urg + 18 + Math.min(24, a.h * (a.single ? 4 : 2))); } }
  // Nothing is left for ever: the longer a piece of work has waited, the harder it is to walk past.
  const waits = {}; for (const k in out) { const t = out[k]; if (PATIENT.has(t.type)) continue; waits[k] = w.waits?.[k] ?? w.t; t.waited = (w.t - waits[k]) / 60; if (t.waited > 8 && !t.crisis && !(t.type === 'maintain' && R.parts < (w.control.parts || 0))) { t.late = Math.min(30, (t.waited - 8) * 0.9); t.urg = Math.max(t.urg, Math.min(96, t.urg + t.late)); } }
  pull(w, out);
  for (const c of w.crew) if (c.act?.taskKey && out[c.act.taskKey]) out[c.act.taskKey].claims++;
  for (const h of w.hands) if (h.task && out[h.task.key]) out[h.task.key].claims++;
  for (const k in waits) if (out[k].claims) waits[k] = w.t; w.waits = waits; w.tasks = out;
}
