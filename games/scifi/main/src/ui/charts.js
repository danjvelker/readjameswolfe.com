// Graphs and charts for nerds. Every chart is a string of HTML: the lines are an SVG that
// stretches, and the words are ordinary text laid over it, so they stay sharp at any width.
// Moving over a chart reads it off (see `readout`), and every one has a table underneath.
import { REACTOR_MAX, SOLAR, CAPS } from '../sim/systems.js?v=70777495eb';
import { rates, outlook, stock, full, busyWith, partsOf, inUse, moving, STOCKS } from '../sim/forecast.js?v=70777495eb';
import { cap, clock, dayOf, DAY } from '../sim/util.js?v=70777495eb';
import { SCALE } from '../data/ship.js?v=70777495eb';
import { PRODUCTS, CHEMICALS, DISHES } from '../data/products.js?v=70777495eb';
import { COMPONENTS, METALS } from '../data/materials.js?v=70777495eb';
import { placeOf, loopOf, below } from '../sim/queue.js?v=70777495eb';
import { ROOM } from '../sim/map.js?v=70777495eb';
import { cmd } from './tradepage.js?v=70777495eb';
import { lined, givenBy, rebalanceButton, hasBalance } from './queuepage.js?v=70777495eb';
import { esc, link, maybe, tip } from './tips.js?v=70777495eb';
import { icon, mark, hasIcon } from './icons.js?v=70777495eb';
import { myPage } from './mygraph.js?v=70777495eb';

const lower = (s) => s[0].toLowerCase() + s.slice(1);

// Four colours that stay apart for colour-blind eyes on this background, always given out in this order.
// Green is what is made, red is what is used, and blue is the control line.
const HUE = ['#4fb06a', '#d8503c', '#5b8fe0', '#c08a1e'], LEVEL = '#cbb8d0', FLOOR = HUE[2];
// What each store is, where that is not already said in data/products.js or data/materials.js.
const ABOUT = {
  larder: ['Meals', 'Everything that can be eaten as it is: what is packed, and what is already on a plate.'],
  allfood: ['All food', 'Everything that can be eaten, and everything that will be.'], stuff: ['Food materials', 'What comes out of the trays and the vats, before anybody has cooked it.'],
  allparts: ['All parts', 'Everything that machines are mended with, or made of.'], plain: ['Plain parts', 'Metal, in the shapes that it is wanted in.'], works: ['Clever parts', 'Whatever turns, or thinks, or is sent out to look at things.'],
  allraw: ['All raw materials', 'Whatever parts and chemicals are made from.'], metal: ['Metals', 'Smelted from ore, or bought.'], rest: ['Other materials', 'Ore that has not been smelted yet, and what is left when it has been.'],
  allchem: ['All chemicals', 'What the chemists keep, and what they make of it.'], gases: ['Chemicals', 'As they come: mostly gases, in tanks, with labels.'], products: ['Chemical products', 'What chemicals are for: tablets, plant food, foam, and gas for the stoves.'], allfine: ['All precision parts', 'Made to order, and mostly for androids.'], water: ['Clean water', 'For drinking, washing, the trays and the chemists. Most of it goes round and comes back.'], fuel: ['Star fuel', 'Burned by the reactor, by the engines that hold the orbit, and by every flight.'],
  oxygen: ['Air', 'Kept up by the processors and the plants. It reads 100 when the ship is full of it.'], parts: ['Spare parts', 'Every repair needs some, and every service uses a few.'], medical: ['Medicine', 'Made from crops, in the Medical Laboratory.'], crops: ['Staple crops', 'Picked, but not yet pressed into food or medicine.'], greens: ['Vegetables', 'Straight from the trays to the Kitchen.'],
  food: ['Pressed food', 'Pressed and packed, waiting to be cooked.'], nutri: ['Nutrient paste', 'Grown in the vats. It goes into dinners, and into the vat meat.'], meat: ['Vat meat', 'Grown in the vats, from nutrient paste. It was never an animal, and does not wish to discuss it.'],
  battery: ['Batteries', 'Filled by spare power, and emptied when the reactor falls short.'], ore: ['Ore', 'Brought home by the mining rigs, and smelted as soon as it arrives.'], grey: ['Used water', 'On its way through the purifiers. Little of it is a good sign.'], waste: ['Waste', 'Less is better, though the vats and the chemists can use some. When the holds overflow, the ship gets dirty fast.'],
};
export const named = (k) => { const d = DISHES[k] || CHEMICALS[k] || COMPONENTS[k] || METALS[k] || PRODUCTS[k]; return ABOUT[k] || (d ? [d.name, `${d.note}${d.use ? ` Used for: ${lower(d.use)}` : ''}`] : null); };
// Every chart, by the tab it is under.
// The first of each is the whole shelf at once. `HALVES` are what it divides into: [id, name, the half at once, what is in it].
export const HALVES = {
  food: [['stuff', 'Materials', 'stuff', STOCKS.stuff], ['meals', 'Meals', 'larder', STOCKS.larder]], parts: [['plain', 'Plain', 'plain', STOCKS.plain], ['works', 'Clever', 'works', STOCKS.works]], raw: [['metal', 'Metals', 'metal', STOCKS.metal], ['rest', 'Other', 'rest', [...STOCKS.rest, 'waste']]],
  chem: [['gases', 'Chemicals', 'gases', STOCKS.gases], ['products', 'Products', 'products', STOCKS.products]], life: [['air', 'Air and water', null, ['oxygen', 'water', 'grey']], ['energy', 'Energy', null, ['fuel', 'battery', 'power']]],
};
const shelve = (k, all) => [all, ...HALVES[k].flatMap(([, , whole, l]) => [whole, ...l])].filter(Boolean);
export const SHELVES = {
  food: ['Food', shelve('food', 'allfood')], parts: ['Parts', shelve('parts', 'allparts')], raw: ['Raw', shelve('raw', 'allraw')], chem: ['Chemicals', shelve('chem', 'allchem')], fine: ['Precision', ['allfine', ...STOCKS.allfine]], life: ['Vitals', shelve('life', 'vitals')], ship: ['Ship', ['ship', 'broken', 'dirt']], crew: ['Crew', ['crew', 'crewsize']], mine: ['My graph', ['mine']],
};
export const shelfOf = (k) => Object.keys(SHELVES).find((g) => SHELVES[g][1].includes(k));
const g = (name, unit, note, series, top) => ({ name, unit, note, series, top });
export const GROUPS = {
  vitals: g('Vitals', '%', 'How full each of these is. People stop working when any of them reaches the bottom.', [['oxygen', 'Air', (h) => h.oxygen], ['water', 'Water', (h) => 100 * h.water / CAPS.water], ['fuel', 'Star fuel', (h) => 100 * h.fuel / CAPS.fuel], ['battery', 'Batteries', (h) => 100 * h.battery / CAPS.battery]], () => 100),
  power: g('Power', 'kW', 'What the ship makes, and what it wants. When the second line is above the first, the batteries cover the gap.', [['made', 'Made', (h) => h.output + h.solar], ['demand', 'Wanted', (h) => h.demand], ['solar', 'From sun and crystal', (h) => h.solar, HUE[3]]], () => REACTOR_MAX + SOLAR),
  crew: g('State of mind', '%', 'The average over everybody aboard.', [['morale', 'Morale'], ['stress', 'Stress'], ['loyalty', 'Loyalty'], ['boredom', 'Boredom']], () => 100),
  ship: g('State of the ship', '%', 'Each of these is out of a hundred, and none of them stays up by itself.', [['hull', 'Hull'], ['wards', 'Wards'], ['stability', 'Reactor stability'], ['standards', 'Standards', (h) => 100 - h.slack]], () => 100),
  broken: g('Broken machines', '', 'How many were out of order at once.', [['broken', 'Broken']]), dirt: g('Dirt', '%', 'The average over every room.', [['dirt', 'Dirt']], () => 100), crewsize: g('People aboard', '', 'Everybody, including those out on flights.', [['crew', 'People']]),
};
export const RANGES = [[2, '2 days'], [8, '8 days'], [30, 'Month']];
const AHEAD = { 2: 1.5, 8: 4, 30: 10 };

export const fmt = (v) => (Math.abs(v) >= 10000 ? `${(v / 1000).toFixed(1)}K` : Math.abs(v) >= 10 || Number.isInteger(v) ? Math.round(v).toLocaleString('en-GB') : v.toFixed(1)), signed = (v) => (Math.abs(v) < 0.05 ? '0' : (v > 0 ? '+' : '−') + fmt(Math.abs(v)));
export const nice = (v) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, v))); return [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= v) || v; };
const when = (t) => `Day ${dayOf(t)}, ${clock(Math.round(t / 2) * 2)}`, hours = (m) => (m < 2 * DAY ? `${Math.max(1, Math.round(m / 60))} hours` : `${(m / DAY).toFixed(1)} days`);
export const thin = (l, n) => { const k = Math.ceil(l.length / n); return k < 2 ? l : l.filter((x, i) => (l.length - 1 - i) % k === 0); };

// --- drawing ---------------------------------------------------------------
const plots = new Map(); // what each chart on the page is showing, for reading it off
// series: [{ name, hue, pts: [[t, v]], ahead: [[t, v]] }]; marks: [{ t, v, text }]; rules: [{ v, name }]
export function plot(id, { series, t0, t1, top, now = null, marks = [], rules = [], unit = '', small = false, tags = false }) {
  const X = (t) => ((t - t0) / (t1 - t0)) * 1000, Y = (v) => 100 - (Math.max(0, Math.min(top, v)) / top) * 100, path = (l) => l.map(([t, v]) => `${X(t).toFixed(1)},${Y(v).toFixed(2)}`).join(' '), one = series.length === 1;
  plots.set(id, { t0, t1, top, now, unit, series: series.map((s) => ({ name: s.name, hue: s.hue, pts: [...s.pts, ...(s.ahead || []).slice(1)] })) });
  const days = (t1 - t0) / DAY, step = [0.25, 0.5, 1, 2, 5, 10].find((k) => days / k <= (small ? 3 : 6)) * DAY, ticks = []; for (let t = Math.ceil(t0 / step) * step; t < t1; t += step) if (X(t) > 20 && X(t) < 960) ticks.push(t);
  const levels = small ? [0, top] : [0, 0.25, 0.5, 0.75, 1].map((k) => k * top);
  const svg = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${levels.map((v) => `<path class="grid" d="M0 ${Y(v)}H1000"/>`).join('')}${now != null && now < t1 ? `<path class="now" d="M${X(now).toFixed(1)} 0V100"/>` : ''}
    ${one && series[0].pts.length > 1 ? `<polygon points="${X(series[0].pts[0][0])},100 ${path(series[0].pts)} ${X(series[0].pts.at(-1)[0])},100" fill="${series[0].hue}" opacity=".12"/>` : ''}${rules.map((r) => `${r.under ? `<rect class="under" x="0" width="1000" y="${Y(r.v).toFixed(2)}" height="${(100 - Y(r.v)).toFixed(2)}"/>` : ''}<path class="rule"${r.hue ? ` style="stroke:${r.hue}"` : ''} d="M0 ${Y(r.v).toFixed(2)}H1000"/>`).join('')}
    ${series.map((s) => `<polyline points="${path(s.pts)}" stroke="${s.hue}"/>${s.ahead ? `<polyline class="ahead" points="${path(s.ahead)}" stroke="${s.hue}"/>` : ''}`).join('')}<path class="cross" d="M-9 0V100"/></svg>`;
  return `<div class="plot${small ? ' small' : ''}" data-plot="${id}"><div class="ys">${levels.map((v) => `<span style="top:${Y(v)}%">${fmt(v)}</span>`).join('')}</div><div class="area">${svg}
    ${tags ? spread(series.map((s) => ({ s, v: s.pts.at(-1)?.[1] ?? 0 })), Y).map(({ s, v, y }) => `<span class="tag" style="top:${y}%"><i style="background:${s.hue}"></i>${esc(s.name.replace(/ (here|home)$/, ''))} <b>${fmt(v)}</b></span>`).join('') : ''}${small ? '' : rules.map((r) => `<span class="rulename" style="top:${Y(r.v)}%">${esc(r.name)}</span>`).join('')}${small ? '' : marks.map((m) => `<i class="mark" style="left:${X(m.t) / 10}%;top:${Y(m.v)}%;--c:${series[0].hue}"></i>`).join('')}${!small && now != null && now < t1 ? `<span class="nowname${X(now) > 700 ? ' left' : ''}" style="left:${X(now) / 10}%">now</span>` : ''}<div class="read" hidden></div></div>
    <div class="xs">${ticks.map((t) => `<span style="left:${X(t) / 10}%">${step < DAY && t % DAY ? clock(t) : `Day ${dayOf(t)}`}</span>`).join('')}</div></div>`;
}
// Names at the ends of the lines, kept apart when the lines are close.
const spread = (l, Y) => { const o = l.map((x) => ({ ...x, y: Math.max(6, Math.min(94, Y(x.v))) })).sort((a, b) => a.y - b.y); for (let i = 1; i < o.length; i++) if (o[i].y - o[i - 1].y < 15) { const m = (o[i].y + o[i - 1].y) / 2, c = Math.max(8, Math.min(86, m - 7.5)); o[i - 1].y = c; o[i].y = c + 15; } return o; };
const legend = (series) => (series.length < 2 ? '' : `<div class="legend">${series.map((s) => `<span><i style="background:${s.hue}"></i>${esc(s.name)} <b>${fmt(s.pts.at(-1)?.[1] ?? 0)}</b></span>`).join('')}</div>`);
// Reads a chart off at the pointer: a line down it, and every figure at that moment.
export function readout(el, x) {
  const p = plots.get(el.dataset.plot), area = el.querySelector('.area'), box = el.querySelector('.read'), line = el.querySelector('.cross'); if (!p || !area) return;
  if (x == null) { box.hidden = true; line.setAttribute('d', 'M-9 0V100'); return; }
  const r = area.getBoundingClientRect(), t = p.t0 + Math.max(0, Math.min(1, (x - r.left) / r.width)) * (p.t1 - p.t0), near = (l) => l.reduce((b, q) => (Math.abs(q[0] - t) < Math.abs(b[0] - t) ? q : b), l[0]), at = p.series.find((s) => s.pts.length)?.pts; if (!at) return;
  const [T] = near(at), k = (T - p.t0) / (p.t1 - p.t0), row = (hue, v, n) => { const d = document.createElement('div'), i = document.createElement('i'), b = document.createElement('b'), s = document.createElement('span'); i.style.background = hue; b.textContent = v; s.textContent = n; d.append(i, b, s); return d; };
  line.setAttribute('d', `M${(k * 1000).toFixed(1)} 0V100`); const head = document.createElement('em'); head.textContent = when(T) + (p.now != null && T > p.now ? ', expected' : ''); box.replaceChildren(head, ...p.series.filter((s) => s.pts.length).map((s) => row(s.hue, near(s.pts)[2] ?? fmt(near(s.pts)[1]) + (p.unit === '%' ? '%' : p.unit ? ' ' + p.unit : ''), s.name)));
  box.hidden = false; const w = box.offsetWidth; box.style.left = `${Math.max(0, Math.min(r.width - w, k * r.width > r.width / 2 ? k * r.width - w - 10 : k * r.width + 10))}px`;
}

// --- one store ----------------------------------------------------------------
export const past = (w, days) => w.history.filter((h) => h.t >= w.t - days * DAY), parts = (w, k) => partsOf(k, w), level = (h, k, w) => parts(w, k).reduce((s, r) => s + (h[r] || 0), 0);
function storeSeries(w, k, days) {
  const o = outlook(w, k, AHEAD[days]), h = thin(past(w, days), 180), pts = [...h.map((x) => [x.t, level(x, k, w)]), [w.t, stock(w, k)]], sure = o.rates.known >= 0.2;
  return { o, sure, t0: Math.min(pts[0][0], w.t - DAY * 0.5), t1: sure ? w.t + AHEAD[days] * DAY : w.t, series: [{ name: 'In store', hue: LEVEL, pts, ahead: sure ? thin(o.points, 120).map((p) => [p.t, p.v]) : null }] };
}
// Where the control line of something is. All food together has none of its own, so it borrows one.
const lineOf = (w, k) => (k === 'larder' ? 60 * SCALE : w.control[k]);
// How it is doing, in a few words: [text, good or bad or neither]. Only being under the line is bad.
export function standing(w, k, o = outlook(w, k, 3)) {
  const v = stock(w, k), line = lineOf(w, k), flat = Math.abs(o.net) < o.top * 0.01 || o.rates.known < 0.2, up = o.net > 0;
  if (k === 'waste') return v > o.top * 0.7 ? ['Nearly full', 'neg'] : [flat ? 'Steady' : up ? 'Rising' : 'Falling', ''];
  if (line != null && v < line) return [flat || !up ? 'Below the line' : 'Below the line, and rising', 'neg'];
  if (flat) return ['Steady', '']; if (up) return ['Rising', 'pos']; if (line == null) return ['Falling', ''];
  const left = (v - line) / -o.net; return left < 3 ? [`Falling. At the line in ${hours(left * DAY)}`, 'soon'] : ['Falling, but well above the line', ''];
}
const outcome = (w, k, o) => (k === 'waste' ? (o.filled != null ? `The holds will be full in ${hours(o.filled - w.t)}.` : 'It is being kept under control.') : o.empty != null ? `At this rate it runs out in ${hours(o.empty - w.t)}.` : lineOf(w, k) && stock(w, k) >= lineOf(w, k) && o.points.some((p) => p.v < lineOf(w, k)) ? `At this rate it is under the line in ${hours(o.points.find((p) => p.v < lineOf(w, k)).t - w.t)}.` : o.filled != null && o.net > o.top * 0.01 ? `At this rate it is full in ${hours(o.filled - w.t)}.` : o.net < -o.top * 0.01 ? 'It is going down, but it will not run out in the time shown.' : 'It will hold.');
const table = (head, rows) => `<details id="figures"><summary>Show the figures</summary><div class="scrollx"><table><tr>${head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((x) => `<td>${esc(String(x))}</td>`).join('')}</tr>`).join('')}</table></div></details>`;
const bars = (list, total) => { const most = Math.max(...list.map((x) => Math.abs(x.v)), 0.1); return list.map((x) => `<div class="flow"><span>${esc(x.why)}</span><i><b style="width:${(100 * Math.abs(x.v) / most).toFixed(1)}%;background:${x.v > 0 ? HUE[0] : HUE[1]}"></b></i><span>${signed(x.v)}</span></div>`).join('') + (list.length ? `<div class="flow sum"><span>Altogether</span><i></i><span>${signed(total)}</span></div>` : '<p class="sub">Nothing.</p>'); };

// What came in and what went out, as so many a day. Each point is the day before it, because a cook
// or a flight brings a lot at once and then nothing.
// When several things are counted as one, turning one of them into another is neither coming in nor going out.
const net = (w, k, x) => { const o = {}; for (const q of parts(w, k)) for (const y in x[q] || {}) o[y] = (o[y] || 0) + x[q][y]; return o; };
export function tidesOf(w, k, days, why = null) {
  const each = w.flows.map((x) => { const n = net(w, k, x); let up = 0, down = 0; for (const y in n) { const v = n[y]; if (v > 0) { if (!why || y === why) up += v; } else down -= v; } return { t: x.t, up, down }; }), n = 12, l = [];
  for (let i = 1; i < each.length; i++) { const from = Math.max(0, i - n + 1), part = each.slice(from, i + 1), f = 12 / part.length; if (part.length >= 3) l.push({ t: each[i].t, up: part.reduce((s, x) => s + x.up, 0) * f, down: part.reduce((s, x) => s + x.down, 0) * f }); }
  return l.filter((x) => x.t >= w.t - days * DAY);
}
function ratePlot(w, k, days, id, why = null, word = 'Made') {
  const l = tidesOf(w, k, days, why), t1 = w.t, t0 = Math.min(l[0]?.t ?? w.t, w.t - DAY * 0.5); if (l.length < 2) return '<p class="sub plot-wait">Made and used: in a few hours there will be something to show.</p>';
  const top = nice(Math.max(1, ...l.flatMap((x) => [x.up, x.down])) * 1.08);
  return plot(id, { series: [{ name: word, hue: HUE[0], pts: l.map((x) => [x.t, x.up]) }, { name: 'Used', hue: HUE[1], pts: l.map((x) => [x.t, x.down]) }], t0, t1, top, unit: 'a day', tags: true });
}
// The two together: how fast, and then how much.
const pairOf = (w, k, days, id, why, word) => `<div class="twin"><div class="legend"><span><i style="background:${HUE[0]}"></i>${word || 'Made'} a day</span><span><i style="background:${HUE[1]}"></i>Used a day</span></div>${ratePlot(w, k, days, id + '-rate', why, word)}<div class="legend"><span><i style="background:${LEVEL}"></i>In store</span>${lineOf(w, k) ? `<span><i class="dash" style="--c:${FLOOR}"></i>${tip('term:Control line', 'Control line')}</span>` : ''}</div>${storePlot(w, k, days, id)}</div>`;

function storePage(w, k, days) {
  const c = storeSeries(w, k, days), { o } = c, r = o.rates, vals = c.series[0].pts.map((p) => p[1]), top = full(k, w), busy = busyWith(w, k), ins = r.causes.filter((x) => x.v > 0), outs = r.causes.filter((x) => x.v < 0);
  const f = w.flows.slice(-Math.min(48, days * 12)), sums = f.map((x) => { const n = net(w, k, x); let up = 0, down = 0; for (const y in n) { const v = n[y]; v > 0 ? (up += v) : (down -= v); } return { t: x.t, up, down }; });
  const line = w.control[k], by = !line ? 1 : line >= 100 ? 25 : line >= 30 ? 5 : line >= 10 ? 2 : 1, d = PRODUCTS[k], l = d && loopOf(w, k), order = d && w.extra.find((x) => x.item === k), lot = d && (d.fine ? d.lots[0] : Math.min(CAPS[k], Math.round(d.lots[0] * (SCALE > 1 ? 1.5 : 1) / 5) * 5));
  return `${line == null ? '' : `<div class="often"><span>${tip('term:Control line', 'Control line')}</span><button ${cmd('control', { k, v: line - by })} aria-label="Lower the line">−</button><b>${line}</b><button ${cmd('control', { k, v: line + by })} aria-label="Raise the line">+</button><span>Below this, worry.</span></div>`}
  ${d ? `<div class="made"><p>${l ? `The ${esc(ROOM[placeOf(k)].name)} makes ${l.n} ${l.every < 1 ? 'twice a day' : l.every === 1 ? 'every day' : `every ${l.every} days`}.` : `The ${esc(ROOM[placeOf(k)].name)} ${d.fine ? 'makes it when somebody asks.' : 'can make it, but does not do so regularly.'}`}${order ? ` ${Math.ceil(order.left)} more being made.` : ''}</p><div class="pair"><button data-a="${d.fine ? `roomtab:${placeOf(k)}/uses` : `queue:${placeOf(k)}`}">Open the tasks</button><button ${cmd('make', { item: k, n: lot })}>Make ${lot} now</button></div></div>` : MADE[k] ? `<div class="made"><p>${esc(MADE[k][1])}</p><div class="pair"><button data-a="queue:${MADE[k][0]}">Open the tasks</button></div></div>` : ''}
  <div class="stats"><div><span>In store</span><b>${fmt(stock(w, k))}</b><em>of ${fmt(top)}</em></div><div><span>Each day</span><b class="${Math.abs(o.net) < top * 0.01 || k === 'waste' ? '' : o.net > 0 ? 'pos' : standing(w, k)[1]}">${c.sure ? signed(o.net) : '–'}</b><em>flights included</em></div><div><span>Lowest and highest</span><b>${fmt(Math.min(...vals))}–${fmt(Math.max(...vals))}</b><em>in the time shown</em></div></div>
  <p>${c.sure ? `<b>${outcome(w, k, o)}</b> The dashed line is what to expect if everybody goes on as they are: what came in and went out over the last ${r.known >= 0.95 ? 'day' : hours(r.known * DAY)}, and any flights that are out or that go regularly.` : 'It is too soon to say where this is going. Come back in a few hours.'}</p>
  ${o.due.length ? `<h3>Flights to come</h3>${o.due.slice(0, 8).map((x) => `<div class="row"><div>${link(w, x.text)}<em>${when(x.t)}</em></div><span class="${x.v > 0 ? 'pos' : 'neg'}">${signed(x.v)}</span></div>`).join('')}` : ''}
  <div class="cols"><div><h3>Coming in, each day</h3>${bars(ins, r.in)}</div><div><h3>Going out, each day</h3>${bars(outs, -r.out)}</div></div>
  ${r.flown.length ? `<p class="sub">Flights in the last day: ${r.flown.map((x) => `${x.why.toLowerCase()} ${signed(x.v)}`).join(', ')}.</p>` : ''}
  <h3>At work on it now</h3>${busy.length ? busy.map((b) => `<div class="row"><div>${esc(b.label)}</div><span>${b.n} ${b.who.length === b.n ? (b.n === 1 ? 'person' : 'people') : 'at it'}</span></div>`).join('') : '<p class="sub">Nobody, at the moment.</p>'}
  ${table(['When', 'In store', 'In', 'Out'], thin(past(w, days), 40).reverse().map((h) => { const s = sums.find((x) => x.t === h.t); return [when(h.t), fmt(level(h, k, w)), s ? fmt(s.up) : '', s ? fmt(s.down) : '']; }))}`;
}
// Things that are not made in a room with a list, and where to look instead.
const MADE = { crops: ['hydroponics', 'Grown in the trays.'], greens: ['hydroponics', 'Grown in the trays that are set aside for vegetables.'], fuel: ['hangar', 'Brought in by scoop flights, with a trickle from the ramscoops.'], ore: ['hangar', 'Brought in by the mining rigs.'], argon: ['hangar', 'Brought in by scoop flights, and caught by the ramscoops.'], lithium: ['hangar', 'Brought in from the Clasp, with a trace from most ore.'], xenon: ['hangar', 'Brought in by a few of the longer scoop flights. Now and then a trader has some.'], platinum: ['hangar', 'Brought home from the strange systems, a long way out. There is none nearer.'], diamond: ['hangar', 'Brought home from the strange systems, a long way out. There is none nearer.'], water: ['hangar', 'Cleaned by the purifiers, and topped up with ice from the rigs.'], ...Object.fromEntries(['iron', 'copper', 'silicon', 'titanium', 'rare', 'silver'].map((k) => [k, ['hangar', 'Smelted from ore as soon as it arrives. More ore means more of this.']])) };
// The room whose tasks decide how much of something there is.
const roomOf = (k) => { const r = PRODUCTS[k] ? (PRODUCTS[k].fine ? null : placeOf(k)) : MADE[k]?.[0]; return r && hasBalance(r) ? r : null; };
function storePlot(w, k, days, id = 'main') {
  const c = storeSeries(w, k, days), { o } = c, top = full(k, w), line = lineOf(w, k); let high = nice(Math.max(...c.series[0].pts.map((p) => p[1]), ...(c.series[0].ahead || []).map((p) => p[1]), (line || 0) * 2, 5)); if (high > top * 0.6 && !STOCKS[k]) high = top;
  return plot(id, { ...c, top: high, now: w.t, unit: '', rules: k === 'waste' ? [{ v: top * 0.76, name: 'Overflows here' }].filter((r) => r.v < high) : line ? [{ v: line, name: `Control line: ${fmt(line)}`, under: true, hue: FLOOR }] : [], marks: c.sure ? o.due.filter((x) => x.v > 0 && x.t < c.t1).map((x) => ({ t: x.t, v: o.points.find((p) => p.t >= x.t)?.v ?? 0 })) : [] });
}

// --- everything else ------------------------------------------------------------
function groupSeries(w, k, days) {
  const d = GROUPS[k], h = thin(past(w, days), 180), series = d.series.map(([id, name, f, hue], i) => ({ name, hue: hue || HUE[k === 'power' ? i : k === 'vitals' ? [2, 0, 3, 1][i] : [0, 1, 3, 2][i]], pts: h.map((x) => [x.t, f ? f(x) : x[id]]) })), most = Math.max(1, ...series.flatMap((s) => s.pts.map((p) => p[1])));
  return { series, t0: h[0].t, t1: Math.max(h[0].t + DAY * 0.5, h.at(-1).t), top: k === 'crewsize' ? nice(most) : d.top?.() || nice(Math.max(4, most)), unit: d.unit };
}
function groupPage(w, k, days) {
  const c = groupSeries(w, k, days), mean = (s) => s.pts.reduce((n, p) => n + p[1], 0) / s.pts.length;
  return `<div class="scrollx"><table><tr><th></th><th>Now</th><th>Lowest</th><th>Average</th><th>Highest</th></tr>${c.series.map((s) => { const v = s.pts.map((p) => p[1]); return `<tr><td>${maybe('term', s.name)}</td><td>${fmt(v.at(-1))}</td><td>${fmt(Math.min(...v))}</td><td>${fmt(mean(s))}</td><td>${fmt(Math.max(...v))}</td></tr>`; }).join('')}</table></div>
  ${table(['When', ...c.series.map((s) => s.name)], thin(c.series[0].pts.map((p, i) => [when(p[0]), ...c.series.map((s) => fmt(s.pts[i][1]))]), 40).reverse())}`;
}

// --- one room --------------------------------------------------------------------
// Only what this room makes. Small, on a tab of the room, or over the whole screen.
export const roomPick = (w, room, k) => { const l = Object.keys(givenBy(room)); return l.includes(k) ? k : l[0]; }; // never moves by itself
export function roomGraph(w, room, picked, days, big = false) {
  const by = givenBy(room), k = roomPick(w, room, picked), id = big ? 'big' : 'room', span = big ? days : 2, st = standing(w, k), why = by[k];
  const made = (x) => { const r = rates(w, x); return [...r.causes, ...r.flown].filter((y) => y.why === by[x] && y.v > 0).reduce((s, y) => s + y.v, 0); }, used = (x) => { const r = rates(w, x); return r.out + r.flown.filter((y) => y.v < 0).reduce((s, y) => s - y.v, 0); };
  const word = room === 'hangar' ? 'Brought home' : 'Made here';
  const picks = `<div class="picks">${Object.keys(by).map((x) => { const [text, tone] = standing(w, x), m = made(x), u = used(x); return `<button id="${id}-${x}" class="${tone === 'neg' ? 'low' : ''}" data-a="graph:${x}" aria-pressed="${x === k}"><span>${icon(x)} ${esc(named(x)[0])}</span><b>${fmt(w.res[x])}</b><em><span class="up">+${fmt(m)}</span> <span class="down">−${fmt(u)}</span> a day</em><em class="${tone}">${text}</em>${w.control[x] != null ? lined(w, x) : ''}</button>`; }).join('')}</div>`;
  const top = `<div class="chart-top"><h${big ? 1 : 2}>${icon(k)} ${esc(named(k)[0])}</h${big ? 1 : 2}><span class="net ${st[1]}">${st[0]}</span></div>`;
  if (!big) return `${top}<div class="mini">${pairOf(w, k, span, id, why, word)}</div><button class="wide" data-a="big:${room}">⤢ Full screen</button>${picks}`;
  return `<div class="head"><div><span class="sub">${esc(ROOM[room].name)}</span>${top}</div><button id="big-close" data-a="big:" aria-label="Close the graph">✕</button></div>${pairOf(w, k, span, id, why, word)}
  <div class="tabs range" role="group" aria-label="How far back">${RANGES.map(([n, t]) => `<button id="bg-${n}" data-a="range:${n}" aria-pressed="${n === days}">${t}</button>`).join('')}</div>${picks}<div class="pair"><button data-a="queue:${room}">Open the tasks</button><button data-a="chart:${k}">Everything about it</button></div>`;
}

// --- the page --------------------------------------------------------------------
// Whatever was chosen stays chosen. The chart is at the top. Under it is a tab for each shelf, then the shelf
// as a whole or half of it, then what is in it, and then the details of whichever one is showing.
export const firstOn = (shelf) => SHELVES[shelf][1][0];
const halfOf = (shelf, k) => HALVES[shelf]?.find(([, , whole, l]) => whole === k || l.includes(k));
// Whether there is more or less than there was, in one sentence, and how much longer it would last.
function verdict(w, k) {
  const r = rates(w, k), o = outlook(w, k, 4), v = stock(w, k); if (r.known < 0.2) return 'It is too soon to say whether there is more coming in than going out.';
  const flat = Math.abs(o.net) < Math.max(0.6, v * 0.012), out = r.out + r.flown.filter((x) => x.v < 0).reduce((s, x) => s - x.v, 0), last = out > 0.5 ? v / out : null;
  return `<b class="${flat ? '' : o.net > 0 ? 'pos' : 'soon'}">${flat ? 'About as much is coming in as going out.' : o.net > 0 ? `More is coming in than going out: ${signed(o.net)} a day.` : `More is going out than coming in: ${signed(o.net)} a day.`}</b>${last != null && last < 40 ? ` What there is would last ${hours(last * DAY)} by itself.` : ''}`;
}
export function chartsView(w, id, days, more = '') {
  if (!shelfOf(id)) id = firstOn('food'); const shelf = shelfOf(id), d = GROUPS[id], whole = !!STOCKS[id], mine = id === 'mine'; plots.clear();
  const range = `<div class="tabs range" role="group" aria-label="How far back">${RANGES.map(([n, t]) => `<button id="rg-${n}" data-a="range:${n}" aria-pressed="${n === days}">${t}</button>`).join('')}</div>`;
  const shelves = `<div class="tabs scrolls shelf-tabs" role="group" aria-label="Which charts">${Object.entries(SHELVES).map(([k, [n]]) => `<button id="sh-${k}" data-a="shelf:${k}" aria-pressed="${k === shelf}">${n}</button>`).join('')}</div>`;
  if (mine) return myPage(w, days, shelves, range);
  const [name, note] = d ? [d.name, d.note] : named(id), st = d ? null : standing(w, id), halves = HALVES[shelf], half = halfOf(shelf, id), shown = (k) => GROUPS[k] || STOCKS[k] || k === id || inUse(w, k);
  const pick = (k) => { if (GROUPS[k]) return `<button id="pk-${k}" data-a="chart:${k}" aria-pressed="${k === id}"><span>${esc(GROUPS[k].name)}</span></button>`; const o = outlook(w, k, 3), [text, tone] = standing(w, k, o), flat = Math.abs(o.net) < o.top * 0.01 || o.rates.known < 0.2; return `<button id="pk-${k}" class="${tone === 'neg' ? 'low' : ''}" data-a="chart:${k}" aria-pressed="${k === id}"><span>${hasIcon(k) ? icon(k) + ' ' : ''}${esc(named(k)[0])}</span><b>${fmt(stock(w, k))}</b><em class="${tone}">${flat ? '' : o.net > 0 ? '▲ ' : '▼ '}${text.replace(/, but well.*|\..*/, '')}</em>${w.control[k] != null ? lined(w, k) : ''}</button>`; };
  const chart = d ? (() => { const c = groupSeries(w, id, days); return plot('main', c) + legend(c.series); })() : pairOf(w, id, days, 'main'), at = d ? null : roomOf(id);
  const all = half ? half[3] : halves ? halves.flatMap((h) => h[3]) : SHELVES[shelf][1].slice(1), cards = half ? [half[2], ...half[3]].filter(Boolean) : halves && shelf !== 'life' ? halves.map((h) => h[2]) : SHELVES[shelf][1], off = all.filter((k) => !shown(k));
  const low = !half && halves ? all.filter((k) => shown(k) && !GROUPS[k] && w.control[k] != null && w.res[k] < w.control[k]) : [];
  const two = halves ? `<div class="tabs inner scrolls" role="group" aria-label="${esc(SHELVES[shelf][0])}"><button id="hf-all" data-a="chart:${firstOn(shelf)}" aria-pressed="${!half}">All</button>${halves.map((h) => `<button id="hf-${h[0]}" data-a="chart:${h[2] || h[3][0]}" aria-pressed="${h === half}">${h[1]}</button>`).join('')}</div>` : '';
  // What is left out, and a way to have it back; and, on anything's own page, a way to leave it out.
  const set = w.data?.show?.[id], one = !d && !whole && shelf !== 'life' && id !== 'waste' ? `<div class="asides"><span>${inUse(w, id) ? 'Counted with the rest.' : moving(w, id) ? 'Left out, because you said so.' : 'Left out: nobody is making it or using it.'}</span><button ${cmd('showing', { k: id, on: !inUse(w, id) })}>${inUse(w, id) ? 'Leave it out' : 'Count it'}</button>${set != null ? `<button ${cmd('showing', { k: id, on: null })}>Decide for me</button>` : ''}</div>` : '';
  const gone = off.length ? `<details id="left-out" class="left-out"><summary>Left out: ${off.length}</summary><p class="sub">Nobody is making these or using them, or you have put them aside.</p><div class="chips">${off.map((k) => `<button data-a="chart:${k}">${hasIcon(k) ? icon(k) + ' ' : ''}${esc(named(k)[0])}</button>`).join('')}</div></details>` : '';
  return `<div class="chart-top${at ? ' stick' : ''}"><h1>${!d && hasIcon(id) ? icon(id) + ' ' : ''}${esc(name)}</h1>${at ? rebalanceButton(w, at) : st ? `<span class="net ${st[1]}">${st[0]}</span>` : ''}</div><p class="sub">${at ? `<span class="net ${st[1]}">${st[0]}.</span> ` : ''}${esc(cap(note))}</p>${whole ? `<p class="verdict">${verdict(w, id)}</p>` : ''}${chart}
  ${more}${shelves}${two}${low.length ? `<div class="chips lows"><span>Under the line:</span>${low.map((k) => `<button class="low" data-a="chart:${k}">${hasIcon(k) ? icon(k) + ' ' : ''}${esc(named(k)[0])}</button>`).join('')}</div>` : ''}
  <div class="picks">${cards.filter(shown).map(pick).join('')}</div>${gone}${range}${one}${d ? groupPage(w, id, days) : storePage(w, id, days)}`;
}
