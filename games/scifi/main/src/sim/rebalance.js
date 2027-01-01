// What the loops ought to be, going by what is being used at present. It is only ever advice: nothing
// changes until the commander asks for it. It looks at ordinary use, at what is wanted at dinner, at
// what other loops are going to need, and at whatever has fallen low. It knows nothing about quests,
// trades or plans, so stocking up for those is still up to the commander.
import { PRODUCTS, EVERY as DAYS } from '../data/products.js?v=69adc47630';
import { METALS } from '../data/materials.js?v=69adc47630';
import { WORK } from '../data/work.js?v=69adc47630';
import { baseOf } from './map.js?v=69adc47630';
import { madeIn, makers, loopOf, setLoop, labelFor, placeOf } from './queue.js?v=69adc47630';
import { tableOf } from './table.js?v=69adc47630';
import { rates } from './forecast.js?v=69adc47630';
import { EVERY as FLIGHT_DAYS, setRota, rotaFor, fuelFor, tripById } from './missions.js?v=69adc47630';
import { CAPS } from './systems.js?v=69adc47630';
import { DAY } from './util.js?v=69adc47630';
import { STAR_SYSTEM } from '../data/starsystem.js?v=69adc47630';

const ONCE = new Set(['Mishaps', 'Quests', 'Trade', 'Parties', 'Put aside by cargo', 'Cargo pods', 'The cupboard', 'Building an android']); // things that happened, and need not happen again
const MAKING = new Set(['Cooking', WORK.process.label, ...Object.keys(PRODUCTS).map(labelFor)]); // counted from the loops instead
const SPARE = 1.12, CATCH_UP = 3; // a little over, and how many days to take over filling a gap
const ITEMS = Object.keys(PRODUCTS).filter((k) => !PRODUCTS[k].fine); // precision parts are only ever made to order

// What everybody and everything but the other loops gets through in a day.
function habits(w) {
  const table = tableOf(w).need, seen = {};
  return (k) => (seen[k] ??= (() => { const of = (days) => rates(w, k, days).causes.filter((x) => x.v < 0 && !ONCE.has(x.why) && !MAKING.has(x.why)).reduce((s, x) => s - x.v, 0), out = Math.max(of(3), (of(1) + of(3) * 2) / 3), flown = rates(w, k, 3).flown.filter((x) => x.v < 0).reduce((s, x) => s - x.v, 0); return Math.max(out + (k === 'fuel' ? 0 : flown), table[k] || 0); })());
}
// A room has only so many hands. What there is plenty of is eased off, to leave them free for what is short.
const heaped = (w, k) => (w.control[k] ? Math.max(0, w.res[k] - Math.max(w.control[k] * 2.9, 6)) / 6 : 0);
const gap = (w, k) => Math.max(0, Math.min(CAPS[k] * 0.6, (w.control[k] || 0) * 2.2) - w.res[k] - w.extra.filter((x) => x.item === k).reduce((s, x) => s + x.left, 0)) / CATCH_UP;
const takes = (d, k) => ((d.of[k] || 0) + (d.with[k] || 0) + (d.rich[k] || 0)) / d.n;
// How much of something is wanted in a day, if the loops were as `plan` says: { item: how many a day }.
const wanted = (w, use, plan, k) => { const day = (use(k) + ITEMS.reduce((s, p) => s + takes(PRODUCTS[p], k) * plan[p], 0)) * SPARE; return day + gap(w, k) - Math.min(day * 0.4, heaped(w, k)); };

// The new pace of every loop in `items`. What a thing is made of depends on what is made of it, so it goes round a few times.
function paces(w, items) {
  const use = habits(w), plan = Object.fromEntries(ITEMS.map((k) => { const l = loopOf(w, k); return [k, l ? l.n / l.every : 0]; }));
  for (let i = 0; i < 5; i++) for (const k of items) plan[k] = wanted(w, use, plan, k);
  return { use, plan };
}
// [{ item, n, every, was, soon }] for one or more rooms: only what is worth changing.
export function advise(w, items) {
  const { plan } = paces(w, items), out = [], pressed = new Set(items.filter((k) => w.res[k] < w.control[k]).map(placeOf));
  for (const k of items) {
    if (PRODUCTS[k].fine) continue; const l = loopOf(w, k), low = w.res[k] < w.control[k]; let every = l?.every || PRODUCTS[k].loop?.[1] || 2; const days = DAYS.filter((d) => d <= every).reverse();
    if (!l && plan[k] < 0.3) continue;
    every = days.find((d) => plan[k] * d <= CAPS[k] * 0.55) || days.at(-1);
    const n = Math.min(CAPS[k], Math.max(1, Math.ceil(plan[k] * every), Math.round((w.control[k] || 0) * 0.4))), now = l ? l.n / l.every : 0, next = n / every, soon = low && !!l && l.left <= 0 && l.next > w.t + 60;
    const more = next > now * 1.2 && n - (l?.n || 0) * (every / (l?.every || every)) >= 1, less = next < now * (pressed.has(placeOf(k)) ? 0.85 : 0.65); if (more || less || soon) out.push({ item: k, n: more || less ? n : l.n, every: more || less ? every : l.every, was: l ? { n: l.n, every: l.every } : null, soon });
  }
  return out;
}

// The loops as they would be once some advice had been taken.
const taken = (w, loops) => Object.fromEntries(ITEMS.map((k) => { const l = loops.find((x) => x.item === k) || loopOf(w, k); return [k, l ? l.n / l.every : 0]; }));

// --- flights -------------------------------------------------------------------------------------------
const ORE = 12; // the figures for metals in data/materials.js are for this much ore
const brings = (t, k) => (t.haul[k] || 0) + (METALS[k]?.ore ? (t.haul.ore || 0) * METALS[k].ore / ORE : 0);
const STAPLE = ['fuel', 'water', 'iron', 'copper', 'silicon', 'argon', 'lithium'], first = (k) => { const s = STAR_SYSTEM.staples; return { fuel: s.fuel, argon: s.fuel, lithium: s.ice }[k] || s.ore; };
const ROOMY = 1.3; // a flight is only put off if there would still be this much more than enough
export function adviseFlights(w, plan = taken(w, [])) {
  if (w.jump || rates(w, 'fuel', 3).known <= 0.5) return [];
  const use = habits(w), rota = w.rota.map((r) => ({ id: r.trip, every: r.every, was: r.every, t: tripById(r.trip) })), low = (k) => w.res[k] < w.control[k];
  for (const k of STAPLE) { const id = first(k); if (low(k) && !rota.some((x) => brings(x.t, k) || x.id === id)) rota.push({ id, every: FLIGHT_DAYS.at(-1), was: 0, t: tripById(id) }); }
  const needs = Object.fromEntries(STAPLE.map((k) => { const back = rates(w, k, 3).causes.filter((x) => x.v > 0 && !ONCE.has(x.why) && !(METALS[k] && x.why === WORK.smelt.label)).reduce((s, x) => s + x.v, 0); return [k, wanted(w, use, plan, k) - back]; }));
  // How many times over the rota covers what is wanted, if one flight went every `days`.
  const cover = (x, days) => { const at = (y) => (y === x ? days : y.every), sum = (f) => rota.reduce((s, y) => s + f(y) / at(y), 0); return Math.min(...STAPLE.filter((k) => brings(x.t, k)).map((k) => { const n = needs[k] + (k === 'fuel' ? sum((y) => fuelFor(y.t, w)) : 0); return n > 0 ? sum((y) => brings(y.t, k)) / n : 99; })); };
  for (let i = 0, moved = true; moved && i < 6; i++) {
    moved = false;
    for (const x of rota) {
      const best = (enough) => FLIGHT_DAYS.filter((d) => cover(x, d) >= enough).at(-1); let to = x.every;
      if (cover(x, x.every) < 1) to = Math.min(x.every, best(1) || FLIGHT_DAYS[0]); else if (!i && !STAPLE.some((k) => brings(x.t, k) && low(k))) to = Math.max(x.every, best(ROOMY) || 0);
      if (to !== x.every) { x.every = to; moved = true; }
    }
  }
  return rota.filter((x) => x.every !== x.was).map((x) => ({ trip: x.id, every: x.every, was: x.was }));
}

// --- the trays -----------------------------------------------------------------------------------------
const PICKED = { greens: 9, crops: 13 }; // what one tray gives, as in work.js
export function adviseTrays(w, plan = taken(w, [])) {
  const trays = w.equip.filter((e) => 'leaf' in e).length, grown = (k) => rates(w, k, 3).causes.find((x) => x.why === 'Harvests')?.v || 0; if (rates(w, 'greens', 3).known < 0.9 || !trays) return null;
  const use = habits(w), each = Math.max(0.15, (grown('greens') / PICKED.greens + grown('crops') / PICKED.crops) / trays), of = (k) => wanted(w, use, plan, k) / (each * PICKED[k]);
  // If there is not enough for both, each goes short by the same share.
  const leaf = of('greens'), crop = of('crops'), want = leaf + crop > trays ? trays * leaf / (leaf + crop) : leaf, n = Math.max(1, Math.min(trays - 1, Math.ceil(want - 0.3)));
  return want > w.leafy + 0.4 || want < w.leafy - 1.6 ? (n === w.leafy ? null : { n, was: w.leafy }) : null;
}

// --- one room, or all of them ----------------------------------------------------------------------------
export function adviceFor(w, room) {
  const all = room === 'all', loops = all ? advise(w, ITEMS) : room === 'hangar' ? [] : advise(w, madeIn(room)), plan = taken(w, loops);
  return { loops, flights: all || room === 'hangar' ? adviseFlights(w, plan) : [], trays: all || baseOf(room) === 'hydroponics' ? adviseTrays(w, plan) : null };
}
export const anyAdvice = (a) => a.loops.length + a.flights.length + (a.trays ? 1 : 0);
export const balanced = () => [...makers(), 'hydroponics', 'hangar'];
// Does what the advice says. Returns how many things changed. One-time orders are left alone.
// A room that has just been set to rights takes a few hours to get into its stride.
const SETTLE = 180;
export const settling = (w, room) => { const t = w.tuned || {}; return w.t < Math.max(t[room] || 0, t.all || 0); };
export function rebalance(w, room) {
  const a = adviceFor(w, room); if (anyAdvice(a)) { (w.tuned ||= {})[room] = w.t + SETTLE; (w.noting ||= {})[room] = w.t; }
  for (const x of a.loops) { setLoop(w, x.item, x.n, x.every); const l = loopOf(w, x.item); if (x.soon) l.next = Math.min(l.next, w.t); }
  for (const x of a.flights) { const had = rotaFor(w, x.trip); setRota(w, x.trip, x.every); if (!had) rotaFor(w, x.trip).next = w.t; else rotaFor(w, x.trip).next = Math.min(rotaFor(w, x.trip).next, w.t + x.every * DAY); }
  if (a.trays) w.leafy = a.trays.n; return anyAdvice(a);
}
