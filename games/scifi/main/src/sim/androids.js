// Building an android, putting it to work, and what happens on the rare day that one goes wrong.
// The pieces and the words are in data/androids.js. How it walks, charges and is taught is in sim/hands.js.
import { woe } from './settings.js?v=6c415b09ab';
import { PIECES, POSTS, NEEDS_SENSE, STAGES, CURES } from '../data/androids.js?v=6c415b09ab';
import { PRODUCTS } from '../data/products.js?v=6c415b09ab';
import { ROOM, EQUIP_SPOTS, nextStep, roomIdAt, shut, unsealed } from './map.js?v=6c415b09ab';
import { EQUIPMENT } from '../data/equipment.js?v=6c415b09ab';
import { add, use, hurt, equipName, whereIs } from './systems.js?v=6c415b09ab';
import { batch, itemOf, lacking, setOrder } from './queue.js?v=6c415b09ab';
import { fit, partsFor, renew } from './stores.js?v=6c415b09ab';
import { mended } from './capacity.js?v=6c415b09ab';
import { quelled } from './alarms.js?v=6c415b09ab';
import { make, handsOf, roomFor } from './hands.js?v=6c415b09ab';
import { duty } from './duties.js?v=6c415b09ab';
import { alive, chance, clamp, log, pick, range, think, DAY } from './util.js?v=6c415b09ab';

export const androidsState = () => ({ project: { began: null, pace: 1, auto: true, pieces: {} } });
const LAB = 'androids', KEYS = Object.keys(PIECES);

// --- the project --------------------------------------------------------------------------------------
export const building = (w) => w.project.began != null;
export const canBegin = (w) => !!ROOM[LAB] && !shut(LAB) && !building(w) && handsOf(w, 'android').length < roomFor('android');
export const isDone = (w, k) => !!w.project.pieces[k]?.finished;
export const partDone = (w, k) => (isDone(w, k) ? 1 : clamp((w.project.pieces[k]?.done || 0) / PIECES[k].work, 0, 1));
export const isReady = (w, k) => !isDone(w, k) && (PIECES[k].after || []).every((x) => isDone(w, x));
const started = (w, k) => !!w.project.pieces[k];
export const missing = (w, k) => (started(w, k) ? [] : lacking(w, PIECES[k].of));
export const wholeDone = (w) => KEYS.reduce((s, k) => s + partDone(w, k) * PIECES[k].work, 0) / KEYS.reduce((s, k) => s + PIECES[k].work, 0);
// Pieces that could be worked on now: whatever has been begun first, and then in order.
const workable = (w) => KEYS.filter((k) => isReady(w, k) && !missing(w, k).length).sort((a, b) => started(w, b) - started(w, a));

// Everything that the unfinished pieces are still going to want: { part: how many }.
export function stillNeeds(w) {
  const out = {}; for (const k of KEYS) if (!started(w, k)) for (const p in PIECES[k].of) out[p] = (out[p] || 0) + PIECES[k].of[p]; return out;
}
// And what is short of that, down to the metals and gases that it is all made of.
export function shortfall(w) {
  const need = stillNeeds(w), out = {}; const want = (k, n) => {
    const had = Math.min(n, Math.max(0, w.res[k] - (out[k]?.used || 0))), gone = n - had; out[k] = { need: (out[k]?.need || 0) + n, used: (out[k]?.used || 0) + had, short: (out[k]?.short || 0) + gone };
    const d = PRODUCTS[k]; if (gone > 0.01 && d) for (const m in d.of) if (!['water', 'waste', 'crops'].includes(m)) want(m, d.of[m] * gone / d.n);
  };
  for (const k in need) want(k, need[k]); return out;
}
export const SCARCE = ['titanium', 'silver', 'xenon', 'rare', 'lithium']; // what none of the departments can make

export function begin(w) {
  if (!canBegin(w)) return false; w.project = { began: w.t, pace: 1, auto: true, pieces: {} };
  log(w, 'command', 'Work has begun on an android.', { room: LAB, sev: 2, why: 'There are eight pieces to make, out of precision parts, and then it has to be put together and woken. It takes about two weeks, if it is kept at.' }); order(w); return true;
}
export function drop(w) {
  if (!building(w)) return false; for (const k in w.project.pieces) if (!w.project.pieces[k].finished) for (const p in PIECES[k].of) add(w, p, PIECES[k].of[p] * 0.5); // what can be got out again
  w.project = { ...androidsState().project }; w.extra = w.extra.filter((x) => !(x.self && PRODUCTS[x.item].fine)); log(w, 'command', 'The android on the bench has been put away unfinished.', { room: LAB, sev: 2, why: 'The finished pieces have been melted down. Half of what was in the others could be saved.' }); return true;
}
const onOrder = (w, k) => w.extra.filter((x) => x.item === k).reduce((s, x) => s + x.left, 0);
// Orders whatever is short, and whatever that is made of. The other departments see it on their queues.
export function order(w, self = true) {
  let any = false; const ask = (k, n) => { if (n > 0.001 && setOrder(w, k, Math.ceil(n), self)) any = true; }, need = stillNeeds(w);
  for (const k in need) { const d = PRODUCTS[k]; if (!d) continue; const n = need[k] - w.res[k] - onOrder(w, k); if (d.fine || (n > 0 && KEYS.some((p) => isReady(w, p) && missing(w, p).includes(k)))) ask(k, n); }
  for (const x of w.extra.filter((y) => PRODUCTS[y.item].fine)) { const d = PRODUCTS[x.item]; for (const m of lacking(w, d.of)) if (PRODUCTS[m] && !onOrder(w, m)) ask(m, d.of[m] * Math.max(1, Math.min(4, x.left / d.n)) - w.res[m] + 1); }
  return any;
}
export function projectTasks(w, addTask) {
  const p = w.project; if (!building(w) || !p.pace) return; const l = workable(w).slice(0, 2);
  for (const k of l) addTask('assemble', LAB, p.pace > 1 ? 66 : 52, { target: k, slots: p.pace > l.length ? 2 : 1, skills: k === 'waking' ? ['Android Psychology', 'Robotics', 'Teaching', 'Empathy'] : undefined, label: k === 'waking' ? 'Waking the android' : k === 'whole' ? 'Putting the android together' : `Making an android’s ${PIECES[k].name.toLowerCase()}`, why: `${Math.round(partDone(w, k) * 100)}% done. ${p.pace > 1 ? 'You asked for it to come first.' : 'It fits in round everything else.'}`, pointed: p.pace > 1 });
}
export function assemble(w, c, k, q, botched) {
  if (!building(w) || !isReady(w, k)) return; const d = PIECES[k], p = w.project.pieces;
  if (!p[k]) { if (missing(w, k).length) return; for (const m in d.of) use(w, m, d.of[m], 'Building an android'); p[k] = { done: 0, by: [] }; }
  const x = p[k]; if (c.name && !x.by.includes(c.name)) x.by.push(c.name); x.done = Math.max(0, x.done + (botched ? -0.6 : 0.85 * q));
  if (botched) log(w, 'work', `${c.name} has had to begin part of the ${d.name.toLowerCase()} again.`, { chars: c.psych ? [c.id] : [], room: LAB, key: 'redo', cool: DAY, why: 'It was a millimetre out. With an android, that is a limp, or an opinion.' });
  if (x.done < d.work) return; x.finished = w.t; if (c.psych) think(w, c, 'Made a part of somebody', 7, 40);
  if (k === 'waking') return wake(w, c);
  log(w, 'work', `The android’s ${k === 'whole' ? 'pieces have been put together' : `${d.name.toLowerCase()} is finished`}.`, { chars: c.psych ? [c.id] : [], room: LAB, sev: 2, why: k === 'whole' ? 'It is standing up by itself. Nobody has switched it on yet.' : `${KEYS.slice(0, 8).filter((y) => isDone(w, y)).length} of 8 pieces are done. ${d.note}` });
}
function wake(w, c) { const days = Math.max(1, Math.round((w.t - w.project.began) / DAY)); w.project = { ...androidsState().project }; make(w, 'android', c, days); for (const o of alive(w)) if (o.drives.curiosity > 0.6) think(w, o, 'There is somebody new aboard', 5, 48); }

// --- what one does -------------------------------------------------------------------------------------
export const canDo = (h, type) => h.sense >= (NEEDS_SENSE[type] || 0);
const EVERYTHING = Object.values(POSTS).flatMap((p) => p.does);
export const doesOf = (h) => (h.mad && stageOf(h) > 0 ? ['patrol'] : (h.post === 'any' ? EVERYTHING : POSTS[h.post].does).filter((k) => canDo(h, k)));
// Finishing a job. The simplest chores are in YIELDS, in sim/work.js, and are shared with the lifters.
export const JOBS = {
  ...Object.fromEntries(['make', 'fabricate', 'synth', 'vat', 'pharma', 'cook'].map((k) => [k, (w, h, t, q) => { batch(w, itemOf(t), clamp(q, 0.6, 1.3) * Math.max(0.3, w.rooms[t.room].power)); }])),
  maintain(w, h, t, q) { const e = w.equip[t.equip]; use(w, 'parts', 1.45 - 0.5 * duty(w, 'stores')); e.cond = Math.min(100, e.cond + 32 * q); e.faults = Math.max(0, e.faults - 1); renew(w, e); },
  repair(w, h, t, q) { const e = w.equip[t.equip]; if (!e.broken || w.res.parts < partsFor(w, e)) return; if (!mended(e, EQUIP_SPOTS[t.equip].type, q)) return; const right = fit(w, e, duty(w, 'stores')); e.cond = clamp((right ? 48 : 32) + 25 * q, 0, 100); log(w, 'work', `${h.name} repaired ${equipName(w, t.equip)}, ${whereIs(t.equip)}${right ? '' : ', after a fashion'}.`, { room: t.room }); },
  monitor(w, h, t, q) { w.reactor.attention = Math.min(100, w.reactor.attention + 30 * q); w.reactor.stability = Math.min(100, w.reactor.stability + 6 * q); },
  scoop(w, h, t, q) { add(w, 'fuel', 4.5 * q); add(w, 'water', 3 * q); add(w, 'argon', 0.3 * q); },
  watersample(w, h, t, q) { w.attention.water = Math.min(100, w.attention.water + 40 * q); },
  refit(w, h, t, q) { const f = w.craft.find((x) => x.id === t.target); if (f && !f.flight) f.cond = clamp(f.cond + (8 + 16 * use(w, 'parts', 3) / 3) * q, 5, 100); },
  patrol(w, h, t) { w.patrolled[t.room] = w.t; },
};
for (const k of ['firefight', 'seal', 'decon']) JOBS[k] = (w, h, t, q) => {
  const z = w.rooms[t.room].hazard; if (!z) return; z.sev -= 30 * q; h.cond = Math.max(5, h.cond - 3); if (z.hold) z.sev = Math.max(8, z.sev); if (z.sev > 0) return;
  w.rooms[t.room].hazard = null; quelled(w, t.room, z, h); log(w, 'ship', `${h.name} went into the ${ROOM[t.room].name} by itself, and ${{ fire: 'put out the fire', breach: 'sealed the breach', toxin: 'cleaned up what was in there' }[z.type] || 'dealt with it'}.`, { mine: !!z.called, room: t.room, sev: 2, why: 'It does not need to breathe, and nobody had to ask.' });
  for (const c of alive(w)) if (c.room === t.room) think(w, c, `${h.name} was not afraid`, 5, 30);
};

// --- going wrong ----------------------------------------------------------------------------------------
const PER_DAY = 0.0012; // in ordinary condition: about once in two or three years, for each android
export const stageOf = (h) => (h.mad ? STAGES.findLastIndex((s) => h.mad.level >= s.from) : -1);
export const isLoose = (h) => stageOf(h) === 2 && !h.off;
export const goneWrong = (w) => w.hands.filter((h) => h.mad && !(h.off && h.mad.level < 70));
const tell = (w, h, sev, text, why) => log(w, 'odd', text.replaceAll('{h}', h.name).replaceAll('{r}', h.room ? ROOM[h.room].name : 'corridor'), { room: h.room || LAB, sev, why });
export function sicken(w, h) { h.mad = { level: 4, t: w.t, told: w.t }; tell(w, h, 2, pick(w, STAGES[0].signs), 'It is very rare, and nobody knows why it happens. It is only the beginning of it. Tap the android, and choose what to do.'); }
export function madnessHour(w) {
  for (const h of w.hands) {
    if (h.kind !== 'android' || h.off) continue;
    if (!h.mad) { if (w.t - h.made > 4 * DAY && chance(w, PER_DAY / 24 * woe(w) * (h.cond < 35 ? 4 : 1) * (h.sense > 80 ? 1.5 : 1))) sicken(w, h); continue; }
    const was = stageOf(h); h.mad.level = clamp(h.mad.level + (h.care && h.state === 'home' ? 0.1 : 0.85), 1, 100); const now = stageOf(h);
    if (now > was) { h.mad.told = w.t; if (now === 2) { h.care = false; h.task = null; h.state = 'loose'; } tell(w, h, 3, pick(w, STAGES[now].signs), `${STAGES[now].note}${now < 2 ? ' It can still be kept home, cleared or switched off.' : ''}`); }
    else if (now < 2 && w.t - h.mad.told > 0.8 * DAY && chance(w, 0.12)) { h.mad.told = w.t; tell(w, h, 2, pick(w, STAGES[now].signs), STAGES[now].note); }
    if (now === 1 && h.state !== 'home') for (const c of alive(w)) if (c.room === h.room && chance(w, 0.25)) { think(w, c, 'A machine was looking at them', -6, 30); c.psych.stress = clamp(c.psych.stress + 2, 0, 100); }
  }
}
// Loose: it goes from room to room, and takes things to pieces.
export function rampage(w, h) {
  if (h.x === h.tx && h.y === h.ty || h.tx == null || chance(w, 0.02)) {
    if (h.room && chance(w, 0.4)) { const l = ROOM[h.room].equip.map((e) => w.equip[e.id]).filter((e) => EQUIPMENT[EQUIP_SPOTS[e.id].type].machine && !e.broken && !e.off && EQUIP_SPOTS[e.id].type !== 'core'); w.rooms[h.room].dirt = clamp(w.rooms[h.room].dirt + 14, 0, 100); if (l.length && chance(w, 0.5)) { const e = pick(w, l); e.cond = Math.max(0, e.cond - range(w, 15, 45)); if (e.cond < 12) e.broken = true; log(w, 'ship', `${h.name} has opened the ${equipName(w, e.id)}, to see whether the voice is in there.`, { room: h.room, sev: 2, key: 'loose' + h.id, cool: 180 }); } }
    const f = pick(w, ROOM[pick(w, unsealed(Object.keys(ROOM)))].free); h.tx = f.x; h.ty = f.y;
  }
  for (let i = 0; i < 3; i++) { const n = nextStep(h.x, h.y, h.tx, h.ty, i % 2); if (!n) break; h.x = n.x; h.y = n.y; h.trail.push(n); } h.room = roomIdAt(h.x, h.y); h.cond = Math.max(1, h.cond - 0.02);
  for (const c of alive(w)) if (h.room && c.room === h.room) { c.needs.safety = Math.max(0, c.needs.safety - 6); if (c.status === 'ok' && chance(w, 0.006)) hurt(w, c, Math.min(range(w, 6, 18), Math.max(0, c.needs.health - 10)), `pushed through a door by ${h.name}`); }
}
export function madTasks(w, addTask) { for (const h of w.hands) if (isLoose(h) && h.room) addTask('subdue', h.room, 90, { target: h.id, slots: 3, label: `Stopping ${h.name}`, why: 'It is loose, and it is not itself.' }); }
export function subdue(w, c, h, q, botched) {
  if (!h || !isLoose(h)) return;
  if (!botched && chance(w, 0.25 + q * 0.3)) { h.off = true; h.mad.level = 40; h.state = 'back'; h.task = null; const b = EQUIP_SPOTS[h.berth]; h.tx = b.use.x; h.ty = b.use.y; h.cond = Math.max(8, h.cond - 30); think(w, c, `Switched off ${h.name}, and it said thank you`, -3, 48); log(w, 'security', `${c.name} has got to the switch at the back of ${h.name}’s neck.`, { chars: [c.id], room: c.room, sev: 3, why: 'It is being walked back to its cradle, switched off. It is as well to clear its memory, or to have it talked to, before anybody switches it on again.' }); }
  else { hurt(w, c, range(w, 5, 18), `thrown across a room by ${h.name}`); }
}
// Talked to, by whoever teaches it. True when it is over.
export function soothe(w, c, h, q) {
  h.mad.level -= 13 * q; if (h.mad.level > 0) return false; h.mad = null; h.care = false; think(w, c, `Brought ${h.name} back`, 10, 72);
  log(w, 'odd', `${h.name} is itself again. It has asked ${c.name} what day it is, and whether it said anything.`, { chars: [c.id], room: LAB, sev: 3, fx: 'cheer', why: 'It took a good deal of sitting with it. It remembers most of it.' }); return true;
}
// What the commander may do about one: { act: post | rest | wipe | off, post }.
export function direct(w, { id, act, post }) {
  const h = w.hands[+id]; if (!h || h.kind !== 'android') return false;
  if (act === 'post' && POSTS[post]) { h.post = post; if (h.task && !doesOf(h).includes(h.task.type)) h.task = { ...h.task, key: 'none' }; return true; }
  if (isLoose(h) || !CURES[act]) return false;
  if (act === 'rest') { h.care = !h.care; return true; }
  if (act === 'off') { h.off = !h.off; log(w, 'command', `${h.name} has been switched ${h.off ? 'off' : 'on again'}.`, { room: h.room || LAB, sev: 2 }); return true; }
  h.mad = null; h.care = false; h.sense = 20; log(w, 'command', `${h.name}’s memory has been cleared. It has introduced itself to everybody again.`, { room: h.room || LAB, sev: 2, why: 'It is well, and it does not know anybody.' }); for (const c of alive(w)) if (c.drives.kindness > 0.6 && chance(w, 0.5)) think(w, c, `${h.name} did not know them`, -4, 48); return true;
}
