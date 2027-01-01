// The queues. Every room that makes things has one, with two sorts of line in it: loops, which come
// round again every so many days (`w.queue`), and one-time orders, which are done first and then
// leave (`w.extra`). The crew take their work from here. What is made of what is in data/products.js.
import { PRODUCTS, CHEMICALS, CONTROL, HELD, EVERY, MISHAPS } from '../data/products.js?v=69adc47630';
import { RES_NAMES } from '../data/materials.js?v=69adc47630';
import { WORK } from '../data/work.js?v=69adc47630';
import { SCALE } from '../data/ship.js?v=69adc47630';
import { ROOM, alike, baseOf, shut, barred } from './map.js?v=69adc47630';
import { add, use, CAPS } from './systems.js?v=69adc47630';
import { factor, better, yields } from './boons.js?v=69adc47630';
import { woe } from './settings.js?v=69adc47630';
import { afflict } from './health.js?v=69adc47630';
import { note, finish, made } from './jobs.js?v=69adc47630';
import { cap, chance, clamp, log, pick, range, DAY } from './util.js?v=69adc47630';

const ITEMS = Object.keys(PRODUCTS);
const scaled = (k, v) => Math.max(1, Math.round(v * (k === 'oxygen' ? 1 : SCALE)));
// The first turn of each loop is put off by a little more than the last, so that they do not all come at once.
export const queueState = () => ({
  control: Object.fromEntries(Object.keys(CONTROL).map((k) => [k, scaled(k, CONTROL[k])])), extra: [],
  queue: ITEMS.filter((k) => PRODUCTS[k].loop).map((k, i) => { const [n, every] = PRODUCTS[k].loop; return { item: k, n: scaled(k, n), every, next: 360 + Math.round((i * 0.37 % 1) * Math.min(every, 1.5) * 12) * 60, last: null, left: 0, late: 0 }; }),
});

// --- where ------------------------------------------------------------------------------------------
const PLACE = { chem: () => (ROOM.chemlab ? 'chemlab' : shut('genlab') ? 'waste' : 'genlab'), bio: () => 'xenolab', nanofab: () => (ROOM.nanofab ? 'nanofab' : 'workshop') };
export const placeOf = (item) => { const at = PRODUCTS[item].at; return PLACE[at] ? PLACE[at]() : at; };
// Whether there is anywhere to make it, and anybody has worked out how.
export const able = (item) => !barred(item) && !shut(placeOf(item));
// What is made in a room. Two kitchens work from one list.
export const madeIn = (room) => { const l = ITEMS.filter((k) => placeOf(k) === room && able(k)); return l.length || baseOf(room) !== 'kitchen' ? l : madeIn('kitchen'); };
export const makers = () => [...new Set(ITEMS.filter(able).map(placeOf))];

// --- what is wanted ----------------------------------------------------------------------------------
export const lacking = (w, of) => Object.keys(of).filter((k) => w.res[k] < of[k]);
export const loopOf = (w, item) => w.queue.find((l) => l.item === item);
export const plenty = (k) => CAPS[k] * HELD;
export const below = (w, k) => w.control[k] != null && !barred(k) && !(PRODUCTS[k] && shut(placeOf(k))) && w.res[k] < w.control[k];
// Everything under its control line, the worst first. Meals that nobody here wants are not missed.
export const shortOf = (w) => Object.keys(w.control).filter((k) => below(w, k)).sort((a, b) => w.res[a] / w.control[a] - w.res[b] / w.control[b]);
// What is worth holding on to, when somebody offers to buy it.
export const aimOf = (w, k) => Math.min(CAPS[k] * 0.7, (w.control[k] || 0) * 2.2);

export function setLoop(w, item, n, every) {
  if (!PRODUCTS[item] || (every && !able(item))) return false; const l = loopOf(w, item);
  if (!every) { w.queue = w.queue.filter((x) => x !== l); return !!l; }
  n = clamp(Math.round(n), 1, CAPS[item]); if (!EVERY.includes(every) || !(n > 0)) return false;
  if (!l) w.queue.push({ item, n, every, next: w.t, last: null, left: 0, late: 0 });
  else { l.next = Math.max(w.t, l.next + (every - l.every) * DAY); l.left = l.left > 0 ? Math.max(1, l.left + n - l.n) : 0; l.n = n; l.every = every; }
  return true;
}
export const MOST = 12; // one-time orders in all, not counting what the crew have ordered for themselves
export function setOrder(w, item, n, self = false) {
  n = clamp(Math.round(n), 1, 400); if (!PRODUCTS[item] || !able(item) || !(n > 0)) return false; const old = w.extra.find((x) => x.item === item && x.self === self);
  if (old) { old.n += n; old.left += n; if (!self) note(w, 'make', old.id, { item, n: old.n }); return true; }
  if (!self && w.extra.filter((x) => !x.self).length >= MOST) return false;
  w.extra.push({ id: w.nextId++, item, n, left: n, t: w.t, self }); if (!self) note(w, 'make', w.extra.at(-1).id, { item, n }); return true;
}
export function dropOrder(w, id) { finish(w, 'make', id, 'dropped'); const n = w.extra.length; w.extra = w.extra.filter((x) => x.id !== id); return w.extra.length < n; }
export function setControl(w, k, v) { if (w.control[k] == null || !Number.isFinite(v)) return false; w.control[k] = clamp(Math.round(v), 0, CAPS[k]); return true; }

// --- the clock ----------------------------------------------------------------------------------------
export function queueStep(w, famine) {
  for (const l of w.queue) {
    if (!able(l.item)) continue;
    if (l.left > 0 && w.res[l.item] >= CAPS[l.item] * 0.97) l.left = 0;
    if (w.t < l.next) continue;
    if (w.res[l.item] >= plenty(l.item)) { l.left = 0; continue; } // it waits until there is room, and then goes at once
    l.late = l.left > l.n * 0.25 ? l.late + 1 : 0; l.left = l.n; l.last = w.t; l.next = w.t - l.next > DAY ? w.t + l.every * DAY : Math.max(l.next + l.every * DAY, w.t + l.every * DAY / 2);
  }
  // Some things nobody waits to be told about.
  for (const k of ITEMS) {
    if (!able(k)) continue;
    const vital = PRODUCTS[k].vital, starving = famine && (k === 'meals' || k === 'food'); if (!starving && (w.policy.reorder === 'word' || (w.policy.reorder === 'vital' && !vital))) continue;
    if (w.res[k] >= w.control[k] * (starving ? 1 : w.policy.reorder === 'all' ? 0.8 : 0.5) || w.extra.some((x) => x.item === k)) continue;
    setOrder(w, k, w.control[k], true); log(w, 'work', `${ROOM[placeOf(k)].name} has put in an order of its own for ${RES_NAMES[k]}.`, { room: placeOf(k), key: 'own' + k, cool: 2 * DAY, why: `There were ${Math.floor(w.res[k])} left, and nobody had said anything.` });
  }
}
export const labelFor = (k) => (PRODUCTS[k].work === 'cook' ? `Cooking ${RES_NAMES[k]}` : PRODUCTS[k].work === 'process' ? WORK.process.label : `Making ${RES_NAMES[k]}`);
export function queueTasks(w, addTask, famine) {
  const busy = new Set(), done = new Set(), put = (k, urg, why, slots) => {
    done.add(k); const d = PRODUCTS[k], place = placeOf(k), crisis = famine && (k === 'food' || k === 'meals');
    for (const r of place === 'kitchen' ? alike('kitchen') : [place]) addTask(d.work, r, urg, { target: r === place ? k : `${k}@${r}`, slots, skills: d.skills, crisis, label: labelFor(k), why });
  };
  w.extra.forEach((x, i) => { if (done.has(x.item) || lacking(w, PRODUCTS[x.item].of).length) return; busy.add(placeOf(x.item)); const fine = PRODUCTS[x.item].fine && x.self; put(x.item, (fine ? (w.project.pace > 1 ? 60 : 48) : 66) - Math.min(6, i), `${Math.max(0, Math.floor(x.n - x.left))} of ${x.n} made. ${x.self ? (fine ? 'It is for the android.' : 'They ran low, and ordered it themselves.') : 'You asked for it.'}`, 2); });
  // What is under its line is wanted more, and more again if it was passed over last time round.
  for (const l of w.queue) {
    const k = l.item, d = PRODUCTS[k]; if (l.left <= 0 || !able(k) || done.has(k) || lacking(w, d.of).length) continue;
    const n = w.res[k], low = clamp(1 - n / Math.max(1, w.control[k]), 0, 1);
    put(k, 26 + (1 - Math.min(1, n / plenty(k))) * 14 + low * (d.vital ? 44 : 30) + (low > 0 ? 5 + Math.min(3, l.late) * 5 : 0) - (busy.has(placeOf(k)) ? 12 : 0), `${Math.floor(n)} in store. ${Math.ceil(l.left)} still to make this time round.`, d.slots || (l.left > d.n * 4 ? 2 : 1));
  }
}

// --- the making ----------------------------------------------------------------------------------------
export const itemOf = (t) => String(t.target).split('@')[0];
// One batch: takes what it needs, and gives back how much came of it. `made` is on top of that.
export function batch(w, k, q, room = null) {
  const d = PRODUCTS[k]; if (!d || lacking(w, d.of).length) return 0;
  const why = labelFor(k).replace(/^Cooking .*/, 'Cooking'); for (const m in d.of) use(w, m, d.of[m], why);
  let had = 0, all = 0; for (const m in d.with) { all++; had += use(w, m, d.with[m], why) / d.with[m]; }
  let more = 1; for (const m in d.rich) if (w.res[m] >= d.rich[m]) { use(w, m, d.rich[m], why); more += 0.5; }
  const good = all ? had / all : 1, n = d.n * q * more * (d.at === 'workshop' ? better(w, 'makes') : 1) * yields(w, d.at) * yields(w, k) * (0.72 + 0.28 * good); for (const m in d.by) if (!barred(m)) add(w, m, d.by[m] * q); // what nobody can keep yet goes over the side
  const mine = w.extra.some((x) => x.item === k && !x.self); add(w, k, n); made(w, room && ROOM[room] ? room : placeOf(k), { k, n, mine }); credit(w, k, n); return good;
}
// Counts what has been made against whatever asked for it. One-time orders come first.
export function credit(w, k, n) {
  for (const x of w.extra.filter((y) => y.item === k)) {
    const take = Math.min(n, x.left); x.left -= take; n -= take; if (x.left > 0.5) return;
    w.extra = w.extra.filter((y) => y !== x); if (!x.self) finish(w, 'make', x.id); if (!x.self) log(w, 'work', `The ${x.n} ${RES_NAMES[k]} that you asked for ${x.n === 1 ? 'is' : 'are'} ready.`, { room: placeOf(k), sev: 2, why: 'It was a one-time order, and has left the queue.' });
  }
  const l = loopOf(w, k); if (l && n > 0) l.left = Math.max(0, l.left - n < 0.5 ? 0 : l.left - n);
}
const SLIPS = {
  make: ['has made a batch of {n} that nobody can explain. It has gone in the bin.', 'burn', 'at the bench'], fabricate: ['has made nine of something. Nobody can say what they are for.', 'burn', 'at the lathe'],
  synth: ['was making {n}, and has made a smell. The windows do not open.', 'burn', 'in the laboratory'], vat: ['left the lid off a vat of {n}. It has a skin on it, and the skin has a grain.', 'gripes', 'from something in the vats'], pharma: ['has made medicine of a different colour from the last lot. It has been labelled anyway.', null],
};
export function produce(w, c, t, q, botched) {
  const k = PRODUCTS[itemOf(t)] ? itemOf(t) : { fabricate: 'parts', pharma: 'medical' }[t.type], d = PRODUCTS[k]; if (!d || lacking(w, d.of).length) return;
  if (botched) {
    for (const m in d.of) use(w, m, d.of[m] * 0.7); const [text, ill, how] = SLIPS[d.work] || SLIPS.make;
    log(w, 'work', `${c.name} ${text.replace('{n}', RES_NAMES[k])}`, { chars: [c.id], room: t.room, key: 'spoilt' + d.work, cool: DAY }); if (ill && chance(w, 0.3)) afflict(w, c, ill, range(w, 14, 32), how); return;
  }
  batch(w, k, q * Math.max(0.3, w.rooms[t.room].power) * (k === 'medical' ? factor(w, 'medicine') : 1), t.room);
}

// --- being used up -------------------------------------------------------------------------------------
// Takes some of a supply that something works better with. Returns how much of the need was met, 0 to 1.
export function supply(w, k, n, why) {
  if (!(n > 0)) return 1; const got = use(w, k, n, why) / n;
  if (got < 0.5 && CHEMICALS[k]?.short && w.t > 420) log(w, 'ship', CHEMICALS[k].short, { room: PRODUCTS[k] ? placeOf(k) : 'cargo', sev: 2, key: 'short' + k, cool: 3 * DAY, why: PRODUCTS[k] && !able(k) ? 'There is nowhere to make any, yet. Something will have to be opened, or built.' : PRODUCTS[k] ? `${cap(RES_NAMES[k])} can be ordered at any time, on the Queue page of the ${ROOM[placeOf(k)].name}.` : `It comes from: ${CHEMICALS[k].from.toLowerCase()}` });
  return got;
}
// Now and then one store takes a knock, and the others do not. That is what one-time orders are for.
export function mishapsHour(w) {
  if (w.t < 1.5 * DAY || !chance(w, woe(w) / 84)) return; const [k, part, text, why] = pick(w, MISHAPS.filter((m) => !barred(m[0]) && w.res[m[0]] > (w.control[m[0]] || 1))) || []; if (!k) return;
  use(w, k, w.res[k] * part, 'Mishaps'); log(w, 'ship', text, { room: PRODUCTS[k] ? placeOf(k) : 'cargo', sev: 2, why: `${why} There ${Math.floor(w.res[k]) === 1 ? 'is' : 'are'} ${Math.floor(w.res[k])} ${RES_NAMES[k]} left.` });
}
