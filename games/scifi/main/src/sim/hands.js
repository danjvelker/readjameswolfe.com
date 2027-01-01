// Androids and lifters. They take ordinary chores off the list by themselves, go home to charge,
// wear out, and need somebody to look after them. An android can also be taught.
import { better } from './boons.js?v=69adc47630';
import { HANDS, MUDDLES, REMARKS, LIKES, DISLIKES } from '../data/hands.js?v=69adc47630';
import { SHIP } from '../data/ship.js?v=69adc47630';
import { WORK } from '../data/work.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS, roomDistance, nextStep, roomIdAt, wingAt, idx } from './map.js?v=69adc47630';
import { use, blame } from './systems.js?v=69adc47630';
import { YIELDS, CAUSE } from './work.js?v=69adc47630';
import { JOBS, projectTasks, madTasks, assemble, subdue, soothe, doesOf, isLoose, rampage } from './androids.js?v=69adc47630';
import { clamp, chance, pick, range, log, think, alive, MIN } from './util.js?v=69adc47630';

const KINDS = Object.keys(HANDS).filter(Boolean), berths = (kind) => (ROOM[HANDS[kind].home]?.equip || []).filter((e) => e.type === HANDS[kind].berth);
export const roomFor = (kind) => berths(kind).length;
export const wanted = (w, kind) => ({ none: 0, few: Math.min(1, roomFor(kind)), all: roomFor(kind) })[kind === 'android' ? 'all' : w.policy.hands]; // androids are built one at a time, when you ask: see sim/androids.js
export const handsOf = (w, kind) => w.hands.filter((h) => h.kind === kind);
export const skillOf = (h) => (h.kind === 'android' ? 3 + h.sense * 0.09 : 7) * (h.cond < 30 ? 0.6 : 1);
export const handsState = () => ({ hands: [], building: { lifter: 0 } });

export function make(w, kind, by, days) {
  const d = HANDS[kind], n = w.hands.filter((h) => h.kind === kind).length, spot = berths(kind)[n]; if (!spot) return null;
  const h = { id: w.hands.length, kind, name: d.names[n % d.names.length], trail: [], berth: spot.id, x: spot.use.x, y: spot.use.y, room: spot.room, cond: 90, charge: 60 + n * 10, sense: kind === 'android' ? 25 : 0, state: 'home', task: null, left: 0, done: 0, made: w.t, ...(kind === 'android' ? { post: 'any', off: false, care: false, mad: null } : {}) }; w.hands.push(h);
  if (by) { log(w, 'work', `${by.name} has switched on ${kind === 'android' ? 'a new android' : 'a new lifter'}. Its name is ${h.name}.`, { chars: by.psych ? [by.id] : [], room: h.room, sev: kind === 'android' ? 3 : 2, fx: 'wake', why: kind === 'android' ? `It took ${days} days, and half of the ship had a hand in it. It never sleeps, eats or sulks. It cannot do the harder jobs until it has been taught.` : `It took ${d.parts} spare parts and a good deal of patience. It will carry and unpack until it is told to stop.` }); if (by.psych) think(w, by, `Switched on ${h.name}`, 9, 72); }
  return h;
}
// A ship that has lifters leaves port with one, and with one elderly android. On the Marigold there is an empty laboratory.
export function firstHands(w) { if (ROOM.robotics) for (const kind of KINDS) if (roomFor(kind)) make(w, kind); }

export function handTasks(w, add) {
  projectTasks(w, add); madTasks(w, add);
  for (const kind of KINDS) {
    const d = HANDS[kind], l = handsOf(w, kind); if (!roomFor(kind)) continue;
    if (kind !== 'android' && l.length < wanted(w, kind) && (w.building[kind] > 0 || w.res.parts > d.parts + 70)) add('assemble', d.home, 26, { target: kind, slots: 2, label: d.build, why: `${Math.round(w.building[kind] * 100)}% done. There is room for ${roomFor(kind)} ${d.plural}, and there ${l.length === 1 ? 'is' : 'are'} ${l.length || 'none'}.` });
    for (const h of l) if (h.state === 'home') {
      if (h.cond < 75) add('tune', d.home, 20 + (75 - h.cond) * 0.8, { target: h.id, label: `Servicing ${h.name}`, why: `Condition ${Math.round(h.cond)}%.` });
      else if (kind === 'android' && h.care && h.mad) add('teach', d.home, 62, { target: h.id, label: `Talking to ${h.name}`, why: 'It is not itself, and is being brought back.' });
      else if (kind === 'android' && h.sense < 92 && !h.off) add('teach', d.home, 36 + (92 - h.sense) * 0.12, { target: h.id, label: `Teaching ${h.name}`, why: `Sense ${Math.round(h.sense)}%.` });
    }
  }
}
export function handWork(w, c, t, q, botched) {
  if (t.type === 'subdue') return subdue(w, c, w.hands[t.target], q, botched);
  if (t.type === 'assemble' && !HANDS[t.target]) return assemble(w, c, t.target, q, botched);
  if (t.type === 'assemble') {
    const d = HANDS[t.target]; if (handsOf(w, t.target).length >= wanted(w, t.target)) return; if (!w.building[t.target] && use(w, 'parts', d.parts) < d.parts * 0.8) return;
    w.building[t.target] = Math.max(0.02, w.building[t.target] + (botched ? -0.1 : 0.035 * q)); if (w.building[t.target] >= 1) { w.building[t.target] = 0; make(w, t.target, c); } return;
  }
  const h = w.hands[t.target]; if (!h) return;
  if (t.type === 'tune') { if (botched) { h.cond = Math.max(5, h.cond - 10); log(w, 'work', `${c.name} has put one of ${h.name}’s arms on backwards.`, { chars: [c.id], room: t.room, key: 'arm' + h.id, cool: 2880 }); return; } h.cond = Math.min(100, h.cond + 38 * q); use(w, 'parts', 1.5); }
  else if (h.mad && h.care) soothe(w, c, h, botched ? 0.3 : q); else { const was = h.sense; h.sense = clamp(h.sense + (botched ? -4 : 8 * q), 0, 100); if (was < 60 && h.sense >= 60) log(w, 'odd', `${h.name} has stopped waiting to be told. ${c.name} is rather proud.`, { chars: [c.id], room: t.room, sev: 2, why: 'It makes fewer mistakes now. It has also begun to ask things.' }); }
}

const goTo = (h, p, state) => { h.tx = p.x; h.ty = p.y; h.state = state; };
function choose(w, h) {
  const does = h.kind === 'android' ? doesOf(h) : HANDS[h.kind].does; let best = null, top = -1e9;
  for (const k in w.tasks) { const t = w.tasks[k]; if (!does.includes(t.type) || t.claims >= t.slots || t.outside) continue; const v = t.urg - roomDistance(h.x, h.y, t.room) * 0.15 + (t.pointed ? 20 : 0); if (v > top) { top = v; best = t; } }
  if (!best) return; best.claims++; h.task = { key: best.key, type: best.type, room: best.room, equip: best.equip, target: best.target, label: best.label };
  const spots = best.equip != null ? [EQUIP_SPOTS[best.equip].use] : ROOM[best.room].free; goTo(h, pick(w, spots), 'going');
}
function finish(w, h) {
  const t = h.task, room = ROOM[t.room], q = clamp(0.6 + skillOf(h) / 14, 0.6, 1.4); h.task = null; h.done++;
  { const was = blame(CAUSE[t.type] || WORK[t.type]?.label || null); if (h.kind === 'android' && JOBS[t.type]) JOBS[t.type](w, h, t, q); else YIELDS[t.type]?.(w, t, q); blame(was); }
  const d = HANDS[h.kind], here = alive(w).filter((c) => c.status === 'ok' && c.room === t.room && c.act?.kind !== 'sleep');
  if (chance(w, h.kind === 'android' ? 0.09 * (1 - h.sense / 100) : 0.03)) log(w, 'odd', pick(w, MUDDLES[h.kind]).replace('{h}', h.name).replace('{r}', room.name), { room: t.room, key: 'muddle' + h.id, cool: 1440, why: `${h.name} is ${h.kind === 'android' ? `at ${Math.round(h.sense)}% sense, and can be taught` : 'a lifter, and does not think about it'}.` });
  else if (here.length && h.kind === 'android' && h.sense >= 55 && chance(w, 0.12)) { const c = pick(w, here); log(w, 'odd', pick(w, REMARKS).replace('{h}', h.name).replaceAll('{a}', c.name), { chars: [c.id], room: t.room, key: 'remark', cool: 1440, why: `${h.name} has been taught for ${Math.round(h.sense)}% of what there is.` }); }
  for (const c of here) if (chance(w, 0.12)) { if (c.drives.curiosity > 0.55 || c.drives.kindness > 0.65) think(w, c, pick(w, LIKES), 3, 14); else if (c.drives.suspicion > 0.6) think(w, c, pick(w, DISLIKES), -3, 14); }
}
// What a day takes out of each. An android goes about four days between one charge and the next.
const USE = { android: { work: 0.03, walk: 0.024, fill: 0.25, wear: 0.012 }, lifter: { work: 0.3, walk: 0.12, fill: 0.75, wear: 0.022 } };
export function handsStep(w) {
  for (const h of w.hands) {
    h.trail = [{ x: h.x, y: h.y }]; const home = EQUIP_SPOTS[h.berth], u = USE[h.kind], allowed = h.kind === 'android' ? !h.off && !h.care : handsOf(w, h.kind).indexOf(h) < wanted(w, h.kind);
    if (h.kind === 'android' && isLoose(h)) { rampage(w, h); continue; } if (h.state === 'loose') goTo(h, home.use, 'back');
    if (h.task && !allowed) { h.task = null; goTo(h, home.use, 'back'); }
    if (h.state === 'home') { h.charge = Math.min(100, h.charge + u.fill * better(w, 'rest') * w.rooms[home.room].power); if (h.charge >= 95 && h.cond > (h.kind === 'android' ? 70 : 20) && allowed && w.t % 10 === 0) choose(w, h); continue; }
    if (h.state === 'going' || h.state === 'back') {
      let pace = 3 + (SHIP.walks && wingAt.has(idx(h.x, h.y)) ? 2 : 0); while (pace--) { const n = nextStep(h.x, h.y, h.tx, h.ty, (h.id + h.y) % 2); if (!n) break; h.x = n.x; h.y = n.y; h.trail.push(n); } h.room = roomIdAt(h.x, h.y); h.charge = Math.max(0, h.charge - u.walk);
      if (h.x === h.tx && h.y === h.ty) { if (h.state === 'back') h.state = 'home'; else { h.state = 'work'; h.left = Math.round(WORK[h.task.type].mins * range(w, 1, 1.4)); } } continue;
    }
    h.left -= MIN; h.charge = Math.max(0, h.charge - u.work); h.cond = Math.max(0, h.cond - u.wear);
    if (!w.tasks[h.task.key]) { h.task = null; } else if (h.left <= 0) finish(w, h); else continue;
    if (allowed && h.charge > (h.kind === 'android' ? 8 : 18) && h.cond > (h.kind === 'android' ? 45 : 20)) choose(w, h); if (!h.task) goTo(h, home.use, 'back');
  }
}
export const doingNow = (h) => (h.mad && h.state === 'loose' ? 'Loose, and not itself' : h.off ? (h.state === 'home' ? 'Switched off' : 'Being walked home, switched off') : h.care && h.state === 'home' ? 'Kept home, and talked to' : h.state === 'home' ? (h.cond <= 20 ? 'Waiting to be mended' : h.charge < 95 ? 'Charging' : 'Waiting for something to do') : h.state === 'back' ? 'Going home to charge' : `${h.state === 'going' ? 'On the way to: ' : ''}${h.task?.label || ''}`);
