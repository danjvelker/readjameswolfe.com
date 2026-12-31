// Trade. There is a station by every planet, and the nearest one is always open. Ships come by as well,
// and stay for a day or more. Each of them sells some things and buys others, at prices of its own:
// a thing may be dear at one and cheap at the next. What is over from a bargain is kept as credit (◆),
// which is good anywhere. What is sold leaves at once, and what was bought comes a few hours later, to
// Cargo, who have to bring it in. What becomes of it then depends on what sort of place Cargo has
// become. Data in data/trade.js.
//   w.trade.at: the planet whose station is nearest   w.trade.stations: { planet: trader }
//   a trader: { id, kind, stock, gear, buys: { thing: how many }, mkt: { thing: price against its worth } }
import { TRADERS, STATIONS, CLASSES, WORTH, PASSING, TARIFFS } from '../data/trade.js?v=70777495eb';
import { STAR_SYSTEM, placeOf } from '../data/starsystem.js?v=70777495eb';
import { shipPos } from './orbit.js?v=70777495eb';
import { GEAR } from '../data/gear.js?v=70777495eb';
import { METALS, COMPONENTS, RES_NAMES } from '../data/materials.js?v=70777495eb';
import { SCALE } from '../data/ship.js?v=70777495eb';
import { CAPS, add, use } from './systems.js?v=70777495eb';
import { bestSkill } from './crew.js?v=70777495eb';
import { shut, stead } from './map.js?v=70777495eb';
import { stage, leader, skim, wingMembers } from './wings.js?v=70777495eb';
import { stow, have } from './stores.js?v=70777495eb';
import { aimOf } from './queue.js?v=70777495eb';
import { PRODUCTS, CHEMICALS } from '../data/products.js?v=70777495eb';
import { afflict } from './health.js?v=70777495eb';
import { alive, cap, chance, clamp, clock, int, log, pick, range, think, DAY } from './util.js?v=70777495eb';

const HOUR = 60, MOST = 4, LEVEL = 0.12, HAGGLERS = ['Trade', 'Bartering', 'Negotiation', 'Appraisal'];
export const tradeState = () => ({ trade: { ships: [], shipments: [], next: 360 + 0.35 * DAY, at: null, stations: {}, credit: 30, kept: { res: {}, gear: {} }, deals: 0, last: {} } });
const KNOWN = Object.fromEntries([...TRADERS, ...STATIONS].map((t) => [t.id, t]));
export const traderOf = (s) => KNOWN[s.kind];
export const plainly = (s) => s.replace(/\*/g, '');
export const worthOf = (k) => (k.startsWith('g:') ? GEAR[k.slice(2)].value : WORTH[k]);
export const goodsName = (k) => (k.startsWith('g:') ? GEAR[k.slice(2)].name.toLowerCase() : RES_NAMES[k]);

// Whoever does the talking, and what it takes off the price.
export function haggler(w) { let b = null; for (const c of alive(w)) if (c.status === 'ok') { const n = bestSkill(c, HAGGLERS); if (!b || n > b.n) b = { c, n }; } return b; }
const tongue = (w) => (haggler(w)?.n || 0) * 0.011;
const rate = (s, k) => s.mkt[k] ?? (k.startsWith('g:') ? 0.6 : 1);
export const asks = (w, s, k) => worthOf(k) * Math.max(0.5, rate(s, k) - tongue(w) * 0.5); // what one costs
export const pays = (w, s, k) => worthOf(k) * (rate(s, k) + tongue(w) * 0.5); // what one is worth to them
// Against what it goes for everywhere: 1 is above, -1 is below, and 0 is about right.
export const against = (price, k) => (price > worthOf(k) * (1 + LEVEL) ? 1 : price < worthOf(k) * (1 - LEVEL) ? -1 : 0);
// How many more of something they would take.
export const takes = (s, k) => (k.startsWith('g:') ? (CLASSES[traderOf(s).cls].gear && !(s.gear[k.slice(2)] > 0) ? 2 : 0) : s.buys[k] || 0);
const sum = (l, f) => Object.entries(l || {}).reduce((t, [k, n]) => t + f(k) * n, 0);
export const priceOf = (w, s, want) => sum(want, (k) => asks(w, s, k));
export const offerOf = (w, s, give) => sum(give, (k) => pays(w, s, k));
export const stockOf = (s, k) => (k.startsWith('g:') ? s.gear[k.slice(2)] || 0 : s.stock[k] || 0);
export const ours = (w, k) => Math.floor(k.startsWith('g:') ? have(w, k.slice(2)) : w.res[k]);

// Everybody there is to trade with: the station first, and then the ships.
export const stationOf = (w) => (w.jump ? null : w.trade.stations[w.trade.at] || null);
export const traders = (w) => shut('comms') ? [] : [stationOf(w), ...w.trade.ships].filter(Boolean);
export const traderBy = (w, id) => traders(w).find((s) => s.id === id);

// What somebody has, what they would buy, and what they think it is worth.
function furnish(w, d, load) {
  const c = CLASSES[d.cls], s = { id: w.nextId++, kind: d.id, t: w.t, hailed: false, dealt: false, stock: {}, gear: {}, buys: {}, mkt: {} }, big = SCALE > 1 ? 1.4 : 1;
  for (const k in d.sells) if (d.cls === 'station' || chance(w, 0.8)) { s.stock[k] = Math.max(1, Math.round(range(w, ...d.sells[k]) * load * big)); s.mkt[k] = d.greed * range(w, 0.72, 1.35); }
  const others = Object.keys(WORTH).filter((k) => !(k in d.sells) && !d.wants.includes(k)); for (const k of d.wants) s.mkt[k] = range(w, 0.85, 1.42);
  for (let i = 0; i < c.also && others.length; i++) { const k = others.splice(int(w, 0, others.length - 1), 1)[0]; s.mkt[k] = range(w, 0.55, 1.2); }
  for (const k in s.mkt) if (!(k in d.sells)) s.buys[k] = room(w, d, k, load * big);
  for (const g of d.gear) if (chance(w, 0.6)) { s.gear[g] = 1; s.mkt['g:' + g] = d.greed * range(w, 0.85, 1.3); } return s;
}
// They will take about this much of a thing: a good many of what is cheap, and a few of what is dear.
const room = (w, d, k, load) => Math.max(2, Math.round(range(w, 34, 70) * (d.wants.includes(k) ? 1.5 : 0.8) * load / Math.max(0.8, WORTH[k])));
// Which planet is nearest today. It has to be a good deal nearer before anybody changes over.
function moor(w) {
  if (w.orbit.going) return; const m = w.trade, day = w.t / 1440, me = shipPos(w, day), far = (b) => { const p = placeOf(b, day); return Math.hypot(p.x - me.x, p.y - me.y); }, l = STAR_SYSTEM.bodies.filter((b) => KNOWN['at-' + b.id]), best = l.reduce((a, b) => (far(b) < far(a) ? b : a)), was = l.find((b) => b.id === m.at);
  if (was && (was === best || far(best) > far(was) * 0.88)) return; m.at = best.id; const d = KNOWN['at-' + best.id], old = m.stations[best.id]; if (!old) m.stations[best.id] = { ...furnish(w, d, 1), at: best.id, seen: w.t };
  if (was) log(w, 'space', `${cap(plainly(d.name))}, at ${best.name.replace(/^The /, 'the ')}, is the nearest station now.`, { room: 'comms', sev: 1, why: 'The planets have moved, and so have we.' });
}
// Their shelves fill and empty by themselves, a little every six hours, and prices wander.
const REST = 6 * HOUR;
function restock(w, s) {
  const d = traderOf(s), big = SCALE > 1 ? 1.4 : 1, n = Math.min(40, Math.floor((w.t - s.seen) / REST)); if (n < 1) return; s.seen += n * REST; if (w.t - s.seen >= REST) s.seen = w.t;
  for (let i = 0; i < n; i++) for (const k in s.mkt) {
    if (k.startsWith('g:')) { if (!s.gear[k.slice(2)] && d.gear.includes(k.slice(2)) && chance(w, 0.03)) { s.gear[k.slice(2)] = 1; s.mkt[k] = d.greed * range(w, 0.85, 1.3); } continue; } const sells = k in d.sells, usual = sells ? d.greed : d.wants.includes(k) ? 1.2 : 0.9;
    s.mkt[k] = clamp(s.mkt[k] + (usual - s.mkt[k]) * 0.05 + range(w, -0.05, 0.05), 0.5, 1.7);
    if (sells) { const mid = (d.sells[k][0] + d.sells[k][1]) / 2 * big; s.stock[k] = Math.max(0, Math.round((s.stock[k] || 0) + (mid - (s.stock[k] || 0)) * 0.08 + range(w, -0.4, 0.4))); } else s.buys[k] = Math.round((s.buys[k] || 0) + (Math.max(3, 52 * (d.wants.includes(k) ? 1.5 : 0.8) * big / Math.max(0.8, WORTH[k])) - (s.buys[k] || 0)) * 0.12);
  }
}
// A voyage from before there were stations.
export function outfit(w) { const m = w.trade; m.stations ??= {}; m.at ??= null; m.credit ??= 30; if (m.ships.some((s) => !s.mkt)) { m.ships = []; m.next = Math.min(m.next, w.t + 2 * HOUR); } if (!w.jump && !m.stations[m.at]) moor(w); }

export function tradeStep(w) {
  const m = w.trade; if (shut('comms')) return; // nobody can hear us, and we cannot hear them
  if (!w.jump) { if (w.t % HOUR === 0 || !m.at || !m.stations[m.at]) moor(w); const s = stationOf(w); if (s) restock(w, s); }
  if (w.t >= m.next) { m.next = w.t + range(w, 0.45, 1.15) * DAY * (w.attention.comms > 30 ? 1 : 1.4); if (m.ships.length < MOST && !w.jump) arrive(w); }
  for (const s of m.ships.slice()) if (w.t >= s.until) { m.ships = m.ships.filter((x) => x !== s); log(w, 'space', `${cap(plainly(traderOf(s).name))} has gone on its way.`, { room: 'comms', key: 'gone' + s.id, cool: 60, why: s.dealt ? 'They were pleased with their bargain.' : 'Nobody bought anything.' }); }
  for (const x of m.shipments.slice()) {
    if (x.state === 'coming' && w.t >= x.due) { x.state = 'docked'; x.t = w.t; log(w, 'work', `The shipment from ${plainly(x.from)} is at the Loading Dock.`, { room: 'loading', sev: 1, why: 'Cargo have to bring it in and unpack it.' }); }
    else if (x.state === 'held' && w.t >= x.until) release(w, x, 0.6, `Cargo have let the shipment from ${plainly(x.from)} go. It is a good deal smaller than it was.`, 'Nobody answered them about the duty, so they took it in goods.');
    else if (x.state === 'hidden' && !x.told && w.t - x.t > 5 * HOUR) { x.told = true; log(w, 'work', `The shipment from ${plainly(x.from)} ought to have come in by now. Cargo say that they have not seen it.`, { room: 'cargo', sev: 2, why: 'There is a crate-shaped space on the Loading Dock. It is under Command, in Trade.' }); }
    else if (x.state === 'hidden' && w.t >= x.until) { keepIt(w, x.goods); m.shipments = m.shipments.filter((y) => y !== x); }
  }
}
function arrive(w) {
  const m = w.trade, d = pick(w, TRADERS.filter((t) => !m.ships.some((s) => s.kind === t.id) && !(w.t - (m.last[t.id] ?? -1e9) < 5 * DAY))); if (!d) return; m.last[d.id] = w.t;
  const c = CLASSES[d.cls], s = furnish(w, d, c.load); s.until = w.t + int(w, ...c.stay) * HOUR; m.ships.push(s);
  log(w, 'space', cap(plainly(pick(w, PASSING).replace('{ship}', d.name))), { room: 'comms', sev: 2, why: `${c.name}. ${d.kind}. It can be hailed under Command, in Trade, until ${clock(s.until - s.until % 2)}.` });
  if (w.policy.trade === 'own') { const o = suggest(w, s); if (o) deal(w, s.id, o.want, o.give, true); }
}
export function hail(w, id) { const s = traderBy(w, id); if (!s || s.hailed) return; s.hailed = true; const h = haggler(w); log(w, 'command', `You have hailed ${plainly(traderOf(s).name)}. ${traderOf(s).says}`, { room: 'comms', sev: 1, chars: h ? [h.c.id] : [] }); }

// What would be left to our credit after a bargain, and what is wrong with it, or null.
export const after = (w, s, want, give) => w.trade.credit + offerOf(w, s, give) - priceOf(w, s, want);
export function refuse(w, s, want, give) {
  const w1 = Object.entries(want || {}).filter(([, n]) => n > 0), g1 = Object.entries(give || {}).filter(([, n]) => n > 0); if (!w1.length && !g1.length) return 'Choose something to buy or sell.';
  if (w1.some(([k, n]) => n > stockOf(s, k))) return 'They do not have that much.'; if (g1.some(([k, n]) => !(k in WORTH || k.startsWith('g:')) || n > ours(w, k))) return 'We do not have that much.';
  if (g1.some(([k, n]) => n > takes(s, k))) return 'They do not want that much.'; return after(w, s, want, give) < -0.05 ? 'We cannot pay for it.' : null;
}
const whole = (l) => Object.fromEntries(Object.entries(l || {}).map(([k, n]) => [k, Math.floor(+n) || 0]).filter(([k, n]) => n > 0 && (k in WORTH || GEAR[k.slice(2)])));
export function deal(w, id, want, give, self = false) {
  const s = traderBy(w, id); want = whole(want); give = whole(give); if (!s || refuse(w, s, want, give)) return false;
  for (const k in give) k.startsWith('g:') ? stow(w, k.slice(2), -give[k]) : use(w, k, give[k], 'Trade');
  for (const k in want) k.startsWith('g:') ? (s.gear[k.slice(2)] -= want[k]) : (s.stock[k] -= want[k]);
  const left = after(w, s, want, give), offer = offerOf(w, s, give), price = priceOf(w, s, want), any = Object.keys(want).length > 0; w.trade.credit = Math.max(0, Math.round(left * 10) / 10);
  // The more of a thing they have been sold, the less they will give for the next of it; and the other way about.
  for (const k in give) if (k.startsWith('g:')) { s.gear[k.slice(2)] = (s.gear[k.slice(2)] || 0) + give[k]; s.mkt[k] = 1.1; } else { s.mkt[k] = Math.max(0.5, s.mkt[k] * (1 - 0.2 * give[k] / s.buys[k])); s.buys[k] -= give[k]; }
  for (const k in want) if (k.startsWith('g:')) s.mkt[k] = 0.6; else s.mkt[k] = Math.min(1.7, s.mkt[k] * (1 + 0.2 * want[k] / (want[k] + s.stock[k])));
  s.dealt = s.hailed = true; w.trade.deals++; const due = w.t + int(w, 3, 7) * HOUR, from = plainly(traderOf(s).name), who = self ? 'Comms have' : 'You have', h = haggler(w), chars = h ? [h.c.id] : [];
  if (any) w.trade.shipments.push({ id: w.nextId++, from: traderOf(s).name, goods: want, state: 'coming', due, t: w.t, done: 0, need: clamp(sum(want, worthOf) / 45, 1, 5) });
  if (h) think(w, h.c, 'Drove a bargain', 5, 24);
  const paid = Object.keys(give).length ? list(give) : `◆${Math.round(price)}`;
  log(w, 'command', any ? `${who} bought ${list(want)} from ${from}, for ${paid}.` : `${who} sold ${paid} to ${from}, for ◆${Math.round(offer)}.`, { room: 'comms', sev: 2, chars, why: `${any ? `It should reach the Loading Dock by about ${clock(due)}. ` : ''}We have ◆${Math.floor(w.trade.credit)} of credit.` }); return true;
}
export const list = (l) => { const x = Object.entries(l).map(([k, n]) => `${n} ${goodsName(k)}`); return x.length > 1 ? `${x.slice(0, -1).join(', ')} and ${x.at(-1)}` : x[0] || 'nothing'; };

// A bargain that would do: whatever is shortest, for whatever there is most of.
const FLOORS = { fuel: 0.6, food: 0.72, crops: 0.6, water: 0.75, meals: 0.75, parts: 0.7, medical: 0.7, ore: 0.35 };
export function spareOf(w, k) { const keep = k in PRODUCTS && !(k in FLOORS) || k === 'argon' || k === 'lithium' ? aimOf(w, k) : k in METALS ? CAPS[k] * 0.45 : CAPS[k] * (FLOORS[k] ?? 0.6); return Math.max(0, Math.floor(w.res[k] - keep)); }
// Makes up the price of what has been chosen: with credit first, and then with what can be spared and
// fetches the most. Null if it cannot.
export function cover(w, s, want, give = {}) {
  const out = { ...give }; let left = -after(w, s, want, out);
  const pool = Object.keys(s.buys).filter((k) => !want[k]).map((k) => ({ k, n: Math.min(takes(s, k), spareOf(w, k)) - (out[k] || 0), v: pays(w, s, k) })).filter((x) => x.n > 0).sort((a, b) => b.v / WORTH[b.k] - a.v / WORTH[a.k]);
  for (const x of pool) { if (left <= 0) break; const n = Math.min(x.n, Math.ceil(left / x.v)); out[x.k] = (out[x.k] || 0) + n; left -= n * x.v; }
  return left <= 0.05 ? out : null;
}
// How well supplied we are with something: under one is not well enough.
const supplied = (w, k) => w.res[k] / Math.max(1, k in COMPONENTS || k in CHEMICALS ? aimOf(w, k) : CAPS[k] * 0.5), top = (w, k) => (k in COMPONENTS || k in CHEMICALS ? aimOf(w, k) : CAPS[k] * 0.3);
export function suggest(w, s) {
  const want = {}, keys = [...Object.keys(COMPONENTS), ...Object.keys(METALS), ...Object.keys(CHEMICALS), 'medical', 'parts', 'food', 'fuel'].filter((k) => s.stock[k] > 0).map((k) => ({ k, full: supplied(w, k) })).filter((x) => x.full < 0.7).sort((a, b) => a.full - b.full); let best = null;
  for (const { k, full } of keys.slice(0, 4)) { want[k] = Math.min(s.stock[k], Math.max(1, Math.round((1 - full) * top(w, k)))); let g = cover(w, s, want); while (!g && want[k] > 1) { want[k] = Math.floor(want[k] / 2); g = cover(w, s, want); } if (g) best = { want: { ...want }, give: g }; else delete want[k]; }
  return best;
}

// --- and then it has to get past Cargo ---------------------------------------------------------------
export function tradeTasks(w, addTask) { for (const x of w.trade.shipments) if (x.state === 'docked') addTask('receive', stead('loading'), 34 + (w.t - x.t) / HOUR * 2, { target: 's' + x.id, slots: 2, label: 'Bringing in a shipment', why: `From ${plainly(x.from)}.` }); }
export function receive(w, c, t, q) {
  const x = w.trade.shipments.find((y) => 's' + y.id === t.target); if (!x || x.state !== 'docked') return; x.done += q; if (x.done < x.need) return;
  const s = stage(w, 'cargo'), g = w.wings.cargo, boss = leader(w, 'cargo'), chars = boss ? [boss.id] : [c.id];
  if (chance(w, 0.06)) afflict(w, c, 'glass', range(w, 10, 18), 'from somebody else’s crate');
  if (s >= 3 && !g.free && chance(w, 0.6)) {
    const size = sum(x.goods, worthOf) * (0.12 + s * 0.04), fee = chance(w, 0.5) ? 'food' : 'parts', n = Math.max(4, Math.round(size / WORTH[fee])); Object.assign(x, { state: 'held', until: w.t + 2 * DAY, duty: { [fee]: n }, call: pick(w, TARIFFS) });
    return log(w, 'work', `${boss ? boss.name : 'Cargo'} would like ${x.call} on the shipment from ${plainly(x.from)}: ${n} ${goodsName(fee)}. Until then it is staying where it is.`, { chars, room: 'cargo', sev: 3, why: 'They consider the Loading Dock to be a border. It is under Command, in Trade.' });
  }
  if (s >= 2 && !g.free && chance(w, 0.4)) { Object.assign(x, { state: 'hidden', t: w.t, until: w.t + 5 * DAY, told: false }); return; } // nobody says a word
  const item = Object.keys(x.goods).find((k) => k.startsWith('g:')); let gone = '';
  if (item && s >= 1 && chance(w, 0.12 * s)) { keepIt(w, { [item]: 1 }); x.goods[item]--; if (!x.goods[item]) delete x.goods[item]; gone = ` There was no ${goodsName(item)} in it, Cargo say.`; }
  release(w, x, skim(w, 'cargo'), `${c.name} has brought in the shipment from ${plainly(x.from)}.`, gone, [c.id]);
}
const keepIt = (w, goods) => { const k = w.trade.kept; for (const g in goods) if (g.startsWith('g:')) k.gear[g.slice(2)] = (k.gear[g.slice(2)] || 0) + goods[g]; else k.res[g] = (k.res[g] || 0) + goods[g]; };
function release(w, x, share, text, why = '', chars = []) {
  const kept = {}, got = {}; let pods = 0; for (const k in x.goods) { if (k.startsWith('g:')) { stow(w, k.slice(2), x.goods[k]); got[k] = x.goods[k]; continue; } const n = Math.max(1, Math.round(x.goods[k] * share)), was = w.res[k]; add(w, k, n, 'Trade'); const in1 = w.res[k] - was; if (n - in1 >= 5) pods += Math.round((n - in1) / 5); got[k] = n; if (x.goods[k] - n > 0) kept[k] = x.goods[k] - n; }
  w.crates += pods; keepIt(w, kept); w.trade.shipments = w.trade.shipments.filter((y) => y !== x); const lost = Object.keys(kept).length;
  log(w, 'work', text, { chars, room: 'cargo', sev: 2, why: `${cap(list(got))}.${lost ? ' It is a little short.' : ''}${pods ? ` What there was no room for is in ${pods} sealed pods.` : ''} ${why}`.trim() });
}
// What can be done about one that has stuck. {id, how: pay, talk, force, ask, search or leave}
export const talkOdds = (w, x) => { const b = alive(w).filter((c) => c.status === 'ok').reduce((m, c) => { const n = bestSkill(c, ['Negotiation', 'Diplomacy', 'Persuasion']); return !m || n > m.n ? { c, n } : m; }, null); return { who: b.c, level: b.n, odds: clamp((x.state === 'held' ? 0.3 : 0.24) + b.n * 0.03 + w.authority * 0.0015 - stage(w, 'cargo') * 0.04, 0.08, 0.92) }; };
export function settle(w, id, how) {
  const x = w.trade.shipments.find((y) => y.id === id), g = w.wings.cargo; if (!x || !['held', 'hidden'].includes(x.state)) return; const from = plainly(x.from), pride = (n) => { g.pride = clamp(g.pride + n, 0, 100); }, mood = (label, v, h, loyal) => { for (const c of wingMembers(w, 'cargo')) { think(w, c, label, v, h); c.psych.loyalty = clamp(c.psych.loyalty + loyal, 0, 100); } };
  if (how === 'pay' && x.state === 'held') { for (const k in x.duty) if (w.res[k] < x.duty[k]) return; for (const k in x.duty) use(w, k, x.duty[k], 'Duty paid to cargo'); pride(5); mood('They paid the duty', 6, 48, 2); w.authority = clamp(w.authority - 3, 0, 100); return release(w, x, 1, `The duty has been paid, and the shipment from ${from} has been handed over with a receipt.`, 'They will remember that it worked.'); }
  if ((how === 'talk' && x.state === 'held') || (how === 'ask' && x.state === 'hidden')) {
    if (x.asked) return; x.asked = true; const o = talkOdds(w, x), ok = chance(w, o.odds); if (ok) { pride(-3); w.authority = clamp(w.authority + 2, 0, 100); return release(w, x, 1, x.state === 'held' ? `${o.who.name} has talked Cargo out of the duty.` : `${o.who.name} asked again, nicely. The shipment from ${from} has been found behind another one.`, 'Nobody has lost any face.', [o.who.id]); }
    log(w, 'command', x.state === 'held' ? `${o.who.name} came back with a longer form, and no shipment.` : `${o.who.name} asked Cargo about the shipment. Cargo have asked ${o.who.name} about it.`, { chars: [o.who.id], room: 'cargo', sev: 2 }); return;
  }
  if (how === 'force') { pride(-6); g.sore = w.t + 3 * DAY; mood('They came with batons', -9, 96, -7); w.authority = clamp(w.authority + 3, 0, 100); for (const c of wingMembers(w, 'cargo')) c.psych.stress = clamp(c.psych.stress + 6, 0, 100); return release(w, x, 1, `Security have fetched the shipment from ${from} out of Cargo.`, 'It was all there. Nobody down there is speaking to anybody up here.'); }
  if (how === 'leave') { keepIt(w, x.goods); pride(4); mood('Finders, keepers', 5, 48, 1); w.trade.shipments = w.trade.shipments.filter((y) => y !== x); log(w, 'command', `You have written off the shipment from ${from}.`, { sev: 1, room: 'cargo', why: 'An audit of Cargo might turn it up one day.' }); }
}
// An audit turns up whatever they have kept. Returns it in words.
export function turnOut(w) { const k = w.trade.kept, l = { ...k.res, ...Object.fromEntries(Object.entries(k.gear).map(([g, n]) => ['g:' + g, n])) }; for (const r in k.res) add(w, r, k.res[r], 'Found in Cargo'); for (const g in k.gear) stow(w, g, k.gear[g]); w.trade.kept = { res: {}, gear: {} }; return Object.keys(l).length ? list(Object.fromEntries(Object.entries(l).map(([a, n]) => [a, Math.round(n)]).filter(([, n]) => n))) : ''; }
export const stuck = (w) => w.trade.shipments.filter((x) => x.state === 'held' || (x.state === 'hidden' && x.told));
