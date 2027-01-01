// Where the stores are heading. The figures come from what has really been coming in and going
// out over the last day (see tally in systems.js), and from the flights that are out or on the
// rota. Read-only: nothing here changes the world, and nothing here is certain.
import { PRODUCTS } from '../data/products.js?v=69adc47630';
import { DISH_IDS } from './table.js?v=69adc47630';
import { itemOf } from './queue.js?v=69adc47630';
import { CAPS, SAMPLE } from './systems.js?v=69adc47630';
import { tripById, tripOf, fuelFor, placeName } from './missions.js?v=69adc47630';
import { legOf } from './orbit.js?v=69adc47630';
import { barred } from './map.js?v=69adc47630';
import { alive, cap, clamp, DAY } from './util.js?v=69adc47630';

// Some things are easier to follow together: a brick of protein becomes a dinner and is still food.
// The rest are whole shelves, and halves of shelves, for whoever only wants to know whether there is more or less.
const STUFF = ['crops', 'greens', 'nutri', 'meat'], PLAIN = ['parts', 'wire', 'bearing', 'seal', 'plate'], WORKS = ['circuit', 'motor', 'probe', 'probe2', 'probe3'], METAL = ['iron', 'copper', 'titanium', 'rare', 'silver', 'nickel', 'aluminium', 'tungsten', 'uranium', 'platinum', 'diamond'], REST = ['ore', 'silicon', 'carbon'], GASES = ['hydrogen', 'lox', 'nitrogen', 'argon', 'helium', 'helium3', 'neon', 'xenon', 'lithium', 'boron', 'phosphorus', 'sulphur', 'chlorine'], MADE = ['gas', 'salt', 'tablet', 'scrub', 'feed', 'foam', 'medical'], FINE = ['servo', 'nerve', 'muscle', 'cell', 'logic', 'magnet', 'alloy', 'glass', 'lens', 'pin'];
export const STOCKS = { larder: ['food', ...DISH_IDS], allfood: [...STUFF, 'food', ...DISH_IDS], stuff: STUFF, allparts: [...PLAIN, ...WORKS, ...FINE], plain: PLAIN, works: WORKS, allraw: [...METAL, ...REST, ...GASES, ...MADE], metal: METAL, rest: REST, allchem: [...GASES, ...MADE], gases: GASES, products: MADE, allfine: FINE };
// What nobody makes, uses or has asked for is left out of those, so that it does not drag them down. The
// commander can say otherwise (w.data.show), and there are things that nobody ever leaves out.
const ALWAYS = new Set(['oxygen', 'water', 'fuel', 'battery', 'grey', 'waste', 'food', 'meals', 'parts', 'medical']), LONG = 3 * DAY;
export function moving(w, k) {
  if (ALWAYS.has(k) || w.extra.some((x) => x.item === k)) return true; if (barred(k)) return false; let n = 0; for (const f of [...w.flows, w.ledger]) if (!f.t || f.t > w.t - LONG) for (const c in f[k] || {}) n += Math.abs(f[k][c]);
  return n >= 0.9 || (w.t < 360 + DAY && w.res[k] >= 1);
}
export const inUse = (w, k) => w.data?.show?.[k] ?? moving(w, k);
const partsOf = (k, w) => { const l = STOCKS[k]; if (!l) return [k]; if (!w || k === 'larder') return l; const on = l.filter((x) => inUse(w, x)); return on.length ? on : l; };
export { partsOf };
export const stock = (w, k) => partsOf(k, w).reduce((s, r) => s + w.res[r], 0);
export const full = (k, w) => partsOf(k, w).reduce((s, r) => s + CAPS[r], 0);
const FLIGHTS = new Set(['Flights out', 'Flights home', 'Changing orbit', 'Going to another star']);

// What comes in and goes out in a day, by cause, largest first. Flights are left out: they come in
// lumps, and are counted one at a time below. `known` is how much of a day the figures rest on.
export function rates(w, k, days = 1) {
  const n = Math.round(days * DAY / SAMPLE), l = [...w.flows.slice(-n), { t: w.t, ...w.ledger }], from = Math.max(360, w.t - (n * SAMPLE + (w.t % SAMPLE))), known = (w.t - from) / DAY, sum = {}, flown = {}, all = partsOf(k, w);
  if (known > 0) for (const f of l) for (const r of all) for (const c in f[r] || {}) { if (f.t <= from && f !== l.at(-1)) continue; const o = FLIGHTS.has(c) ? flown : sum; o[c] = (o[c] || 0) + f[r][c] / known; }
  const list = (o) => Object.entries(o).map(([why, v]) => ({ why, v })).filter((x) => Math.abs(x.v) >= 0.05).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), causes = list(sum), total = (f) => causes.reduce((s, x) => s + f(x.v), 0);
  return { causes, flown: list(flown), in: total((v) => Math.max(0, v)), out: total((v) => Math.max(0, -v)), net: total((v) => v), known };
}

// Flights that are already going to happen: what each will cost or bring, and when.
export function arrivals(w, k, days) {
  const end = w.t + days * DAY, out = [], want = partsOf(k, w), of = (haul) => want.reduce((s, r) => s + (haul?.[r] || 0), 0), put = (t, v, text) => { if (t <= end && Math.abs(v) >= 1) out.push({ t, v, text }); };
  const there = (t, out = legOf(w, t)) => (out * 2 + t.there) * 60, fuel = want.includes('fuel');
  for (const c of w.craft) {
    const f = c.flight, t = f && tripOf(f); if (!f || f.phase === 'lost' || !t || f.kind === 'rescue') continue;
    const way = f.out || t.out, left = { prep: 60 + there(t, way), out: f.until - w.t + (t.there + way) * 60, there: f.until - w.t + way * 60, back: f.until - w.t }[f.phase]; if (f.phase === 'prep' && fuel) put(w.t + 60, -f.cost, `${cap(c.name)} leaves for ${placeName(f.site)}`);
    put(w.t + Math.max(5, left), f.phase === 'back' ? of(f.haul) : of(t.haul) * 0.9, `${cap(c.name)} is due back from ${placeName(f.site)}`);
  }
  for (const r of w.rota) { const t = tripById(r.trip); for (let at = Math.max(r.next, w.t + 60), n = 0; at < end && n < 20; at += r.every * DAY, n++) { if (fuel) put(at + 60, -fuelFor(t, w), `Regular flight: leaves for ${placeName(t.site)}`); put(at + 60 + there(t), of(t.haul) * 0.9, `Regular flight: back from ${placeName(t.site)}`); } }
  return out.sort((a, b) => a.t - b.t);
}

// The next few days, if everybody goes on as they are: [{t, v}], every two hours.
export function outlook(w, k, days = 4) {
  const r = rates(w, k), due = arrivals(w, k, days), top = full(k, w), points = [{ t: w.t, v: stock(w, k) }]; let v = points[0].v, i = 0, empty = null, filled = null;
  for (let t = w.t + SAMPLE; t <= w.t + days * DAY; t += SAMPLE) {
    v += r.net * SAMPLE / DAY; for (; i < due.length && due[i].t <= t; i++) v += due[i].v; v = clamp(v, 0, top);
    if (v <= 0 && empty == null) empty = t; if (v >= top && filled == null) filled = t; points.push({ t, v });
  }
  const lumps = due.reduce((s, x) => s + x.v, 0) / days; return { points, due, rates: r, empty, filled, net: r.net + lumps, top };
}
// Up, down or steady, for a small arrow: anything under a hundredth of a full store in a day is steady.
export function trend(w, k) { const o = outlook(w, k, 3); return o.rates.known < 0.15 ? 0 : Math.abs(o.net) < o.top * 0.01 ? 0 : Math.sign(o.net); }

// Who is at work on it this minute, and at what.
const MAKES = { harvest: ['crops', 'greens'], reclaim: ['water', 'parts', 'waste', 'carbon'], scoop: ['fuel', 'water', 'argon'], smelt: ['parts', 'ore', 'iron', 'copper', 'silicon', 'titanium', 'rare', 'silver', 'lithium', 'argon'], watersample: ['water', 'oxygen', 'grey'], unpack: ['parts', 'medical', 'food', 'larder'], tend: ['crops'], monitor: ['fuel', 'battery'], repair: ['parts'], maintain: ['parts'], shore: ['parts', 'argon'], receive: ['parts', 'food'] };
// Making something is work on what it is made of, as well.
const touches = (t, k) => { const d = PRODUCTS[itemOf(t)]; return d ? itemOf(t) === k || k in d.of || k in d.with || k in d.by || (STOCKS[k]?.includes(itemOf(t))) || (k === 'larder' && (d.at === 'kitchen' || itemOf(t) === 'food')) : !!MAKES[t.type]?.includes(k); };
export function busyWith(w, k) {
  const n = {}; for (const c of alive(w)) { const t = c.act?.task; if (t && touches(t, k)) (n[t.label] ||= []).push(c.id); }
  for (const h of w.hands) { const t = h.task; if (t && touches(t, k)) (n[t.label] ||= []).push(-1); }
  return Object.entries(n).map(([label, who]) => ({ label, n: who.length, who: who.filter((x) => x >= 0) })).sort((a, b) => b.n - a.n);
}
