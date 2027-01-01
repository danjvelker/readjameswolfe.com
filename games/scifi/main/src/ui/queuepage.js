// The tabs of every room that makes things (Tasks, Materials and so on), and Production, which is all of them at once.
// A queue has one-time orders at the top and loops under them. HTML only; no state lives here.
import { PRODUCTS, CHEMICALS, DISHES, DIETS, OWN_DISH, EVERY } from '../data/products.js?v=69adc47630';
import { RES_NAMES, costText, METALS } from '../data/materials.js?v=69adc47630';
import { GEAR, GEAR_KINDS } from '../data/gear.js?v=69adc47630';
import { TRIPS, KINDS } from '../data/missions.js?v=69adc47630';
import { SCALE } from '../data/ship.js?v=69adc47630';
import { WORK } from '../data/work.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS, baseOf, alike, barred } from '../sim/map.js?v=69adc47630';
import { madeIn, makers, placeOf, loopOf, lacking, plenty, below, shortOf, itemOf, MOST } from '../sim/queue.js?v=69adc47630';
import { tableOf, tired, ailing } from '../sim/table.js?v=69adc47630';
import { rates } from '../sim/forecast.js?v=69adc47630';
import { adviceFor, anyAdvice, balanced, settling } from '../sim/rebalance.js?v=69adc47630';
import { BENCH, faultOf } from '../sim/stores.js?v=69adc47630';
import { CAPS, equipName } from '../sim/systems.js?v=69adc47630';
import { flights, status, chartName, tripById } from '../sim/missions.js?v=69adc47630';
import { alive, cap, clock, dayOf, DAY } from '../sim/util.js?v=69adc47630';
import { rotaBox, craftRow, cargo } from './spacepage.js?v=69adc47630';
import { policy, meter, cmd } from './tradepage.js?v=69adc47630';
import { esc, tip } from './tips.js?v=69adc47630';
import { tabbed, allOf } from './tabs.js?v=69adc47630';
import { needs, sourceOf } from './links.js?v=69adc47630';
import { PROBES } from '../sim/probes.js?v=69adc47630';
import { icon, mark, nameFor } from './icons.js?v=69adc47630';
import { probesBox } from './spacepage.js?v=69adc47630';
import { STAR_SYSTEM, systemOf } from '../data/starsystem.js?v=69adc47630';
import { stillNeeds } from '../sim/androids.js?v=69adc47630';

const nameOf = (k) => PRODUCTS[k]?.name || CHEMICALS[k]?.name || METALS[k]?.name || cap(RES_NAMES[k]);
const list = (l) => l.map((k) => RES_NAMES[k]).join(' and '), costs = costText;
const often = (d) => (d < 1 ? 'twice a day' : d === 1 ? 'every day' : `every ${d} days`), chip = (d) => (d < 1 ? '½' : d);
const until = (w, t) => { const h = Math.max(1, Math.round((t - w.t) / 60)); return h < 36 ? `in ${h} ${h === 1 ? 'hour' : 'hours'}` : `on day ${dayOf(t)}, at ${clock(t)}`; };
const working = (w, k) => alive(w).filter((c) => c.act?.task && PRODUCTS[itemOf(c.act.task)] && itemOf(c.act.task) === k && c.act.phase === 'do').length;
// A bar with a mark on it, where the control line is.
export const lined = (w, k) => `<i class="meter lined" style="--v:${Math.min(100, w.res[k] / CAPS[k] * 100).toFixed(0)};--l:${((w.control[k] || 0) / CAPS[k] * 100).toFixed(0)};--c:${below(w, k) ? 'var(--gold)' : 'var(--teal)'}"></i>`;
const lots = (k) => PRODUCTS[k].lots.map((n) => Math.min(CAPS[k], Math.round(n * (SCALE > 1 ? 1.5 : 1) / 5) * 5)), once = (k, n, text = n) => `<button ${cmd('make', { item: k, n })}>${text}</button>`;
const step = (n) => (n > 60 ? 10 : n > 24 ? 5 : n > 11 ? 2 : 1);

// --- what a line is doing ---------------------------------------------------------------------------
function stateOf(w, l) {
  const k = l.item, short = lacking(w, PRODUCTS[k].of), busy = working(w, k);
  if (l.left <= 0) return w.t >= l.next ? { text: 'There is plenty. It starts again when some has been used.' } : { text: `Next ${until(w, l.next)}.` };
  const todo = `${Math.max(0, Math.floor(l.n - l.left))} of ${l.n} made this time.`; if (short.length) return { text: `${todo} Waiting for ${needs(short)}.`, bad: true };
  return { text: `${todo} ${busy ? 'Somebody is at it now.' : 'Waiting for a pair of hands.'}${l.late >= 2 ? ' It is falling behind.' : ''}`, bad: l.late >= 2 };
}
function loopRow(w, l) {
  const k = l.item, d = PRODUCTS[k], s = stateOf(w, l), set = (n, every) => cmd('loop', { item: k, n, every }), by = step(l.n), soft = Object.keys(d.with);
  return `<details class="line" id="lp-${k}" data-k="lp-${k}"><summary>${icon(k)}<span><b>${esc(d.name)}</b><em>${l.n} ${often(l.every)}. <span class="${s.bad ? 'warn' : ''}">${s.text}</span></em></span><span class="${below(w, k) ? 'warn' : ''}">${Math.floor(w.res[k])}</span></summary>${lined(w, k)}
    <div class="often"><span>How many</span><button ${set(Math.max(1, l.n - by), l.every)} aria-label="Fewer">−</button><b>${l.n}</b><button ${set(Math.min(CAPS[k], l.n + by), l.every)} aria-label="More">+</button><button class="stop" ${set(0, 0)}>Stop</button></div>
    <div class="often"><span>Every</span>${EVERY.map((n) => `<button ${set(l.n, n)} aria-pressed="${l.every === n}" aria-label="${often(n)}">${chip(n)}</button>`).join('')}<span>days</span></div>
    <p class="sub">${cap(costs(d.of))}${costs(d.of) ? ' makes' : 'Makes'} about ${Math.round(d.n)}.${soft.length ? ` Better, and more of it, with ${soft.map((x) => (w.res[x] < d.with[x] ? `<b class="warn">${RES_NAMES[x]}</b>` : RES_NAMES[x])).join(', ')}.` : ''}${Object.keys(d.by).length ? ` Leaves some ${list(Object.keys(d.by))}.` : ''}</p>
    <div class="pair"><button data-a="chart:${k}">Show the graph</button></div></details>`;
}
const orderRow = (w, x) => { const short = lacking(w, PRODUCTS[x.item].of), made = Math.max(0, Math.floor(x.n - x.left)); return `<div class="row" data-k="o${x.id}">${icon(x.item)}<div><b>${x.n} ${esc(RES_NAMES[x.item])}</b><em>${made} made.${x.self ? ' They ordered this themselves.' : ''} ${short.length ? `<span class="warn">Waiting for ${needs(short)}.</span>` : working(w, x.item) ? 'Somebody is at it now.' : 'Next in line.'}</em>${meter(made / x.n * 100)}</div><button ${cmd('unmake', { id: x.id })}>Cancel</button></div>`; };
const benchRow = (w, b) => { const d = GEAR[b.id], lack = b.paid ? [] : lacking(w, d.make); return `<div class="row">${icon('gear')}<div><b>${esc(d.name)}</b><em>${lack.length ? `<span class="warn">Waiting for ${needs(lack)}.</span>` : `${Math.round(b.done / d.work * 100)}% done.`}</em>${meter(b.done / d.work * 100)}</div><button ${cmd('unbench', { n: b.n })}>Cancel</button></div>`; };
const ordersIn = (w, l) => w.extra.filter((x) => l.includes(x.item));

function orderBox(w, room, items, picked) {
  const l = ordersIn(w, items), bench = room === 'workshop' ? w.bench : [], k = items.includes(picked) ? picked : shortOf(w).find((x) => items.includes(x)) || items[0], full = w.extra.filter((x) => !x.self).length >= MOST, short = lacking(w, PRODUCTS[k].of);
  return `<h3>${mark('once')} ${tip('term:One-time task', 'One-time tasks')}</h3>${l.map((x) => orderRow(w, x)).join('')}${bench.map((b) => benchRow(w, b)).join('')}${l.length + bench.length ? '' : '<p class="sub">None. These are done first, and only once.</p>'}
  <div class="once"><label class="sub" for="once-item">Make some now</label><select id="once-item" data-f="once">${items.map((x) => `<option value="${x}"${x === k ? ' selected' : ''}>${esc(nameOf(x))} (${Math.floor(w.res[x])}${below(w, x) ? ', low' : ''})</option>`).join('')}</select><div class="often">${full ? '<span>That is as many tasks as they can keep track of.</span>' : lots(k).map((n) => once(k, n, `+${n}`)).join('')}</div>${short.length ? `<p class="warn">It will have to wait for ${needs(short)}. ${short.filter((x) => PRODUCTS[x]).map((x) => `<button ${cmd('make', { item: x, n: lots(x)[0] })}>Order ${lots(x)[0]} ${esc(RES_NAMES[x])}</button>`).join(' ')}</p>` : ''}</div>`;
}
// One small button, wherever something is made: grey while there is nothing to do.
export const hasBalance = (room) => balanced().includes(room);
export function rebalanceButton(w, room) {
  const busy = settling(w, room), n = busy ? 0 : anyAdvice(adviceFor(w, room)), name = busy ? 'Adjusting' : n ? 'Auto adjust' : 'Balanced';
  return `<button class="evens${n ? ' go' : ''}" ${cmd('rebalance', { room })} aria-label="${name}: ${esc(ROOM[room].name)}"${n ? '' : ' disabled'}>${mark('scales')}<span>${name}</span></button>`;
}
// What the loops would be if they were set to suit present use, and one button to do it.
const pace = (x) => (x ? `${x.n} ${often(x.every)}` : 'none');
function rebalanceBox(w, room) {
  const a = adviceFor(w, room), n = anyAdvice(a), line = (name, was, now, k) => `<div><span>${k ? icon(k) : ''} ${esc(name)}</span><span>${was} <b>→ ${now}</b></span></div>`;
  const rows = [...a.loops.map((x) => line(PRODUCTS[x.item].name, pace(x.was), x.was && x.was.n === x.n && x.was.every === x.every ? 'start now' : pace(x) + (x.soon ? ', from now' : ''), x.item)), ...a.flights.map((x) => line(cap(chartName(tripById(x.trip).site)), x.was ? often(x.was) : 'none', often(x.every))), a.trays ? line('Trays for vegetables', a.trays.was, a.trays.n) : ''].filter(Boolean), other = n || room === 'all' ? [] : balanced().filter((r) => r !== room && !(baseOf(room) === 'kitchen' && r === 'kitchen') && anyAdvice(adviceFor(w, r)));
  if (!n) return `<div class="advice calm"><p><b>In balance.</b> ${room === 'all' ? 'The tasks suit what is being used.' : 'This room suits what is being used.'}${other.length ? ' Others could do with a look:' : ''}</p>${other.length ? `<div class="sees">${other.map((r) => `<button class="see" data-a="queue:${r}">${esc(ROOM[r].name)}</button>`).join('')}</div>` : ''}</div>`;
  const shown = rows.slice(0, 4), rest = rows.slice(4);
  return `<div class="advice"><h3>${tip('term:Auto adjust', 'Recommended')}</h3><div class="facts">${shown.join('')}</div>${rest.length ? `<details id="more-${room}"><summary>${rest.length} more</summary><div class="facts">${rest.join('')}</div></details>` : ''}<button class="wide go" id="rebalance" ${cmd('rebalance', { room })}>${room === 'all' ? 'Rebalance everything' : 'Rebalance'}</button><p class="sub">From what has been used lately. It does not know your plans.</p></div>`;
}
// Everything that goes into what is made here.
function needsBox(w, items) {
  const use = [...new Set(items.flatMap((k) => [...Object.keys(PRODUCTS[k].of), ...Object.keys(PRODUCTS[k].with)]))]; if (!use.length) return '';
  return `<h3>What it uses</h3><div class="uses">${use.map((k) => `<button data-a="${sourceOf(k).go}" class="${below(w, k) ? 'low' : ''}">${icon(k)}<span>${esc(nameOf(k))}${w.control[k] != null ? lined(w, k) : ''}</span><b>${Math.floor(w.res[k])}</b></button>`).join('')}</div>`;
}

// --- the kitchen --------------------------------------------------------------------------------------
function tableBox(w) {
  const t = tableOf(w), row = (k) => { const need = t.need[k], got = t.makes[k], bad = need > got * 1.05 && w.res[k] < plenty(k) * 0.6; return `<tr><td>${DISHES[k].name.replace(' dinners', '')}</td><td>${Math.round(need)}</td><td class="${bad ? 'warn' : ''}">${Math.round(got)}</td><td class="${below(w, k) ? 'warn' : ''}">${Math.floor(w.res[k])}</td></tr>`; };
  const who = [[t.veg, 'eat no meat'], [t.meat, 'eat only meat'], [t.sick, 'are ill, and eat a third more'], [t.bored, 'are tired of plain dinners, and want a fine one']].filter(([n]) => n).map(([n, s]) => `${n} ${n === 1 ? s.replace(/^eat /, 'eats ').replace(/^are/, 'is').replace('and eat ', 'and eats ').replace('and want', 'and wants') : s}`);
  return `<h3>At the table</h3><p>${t.people} people to feed.${who.length ? ` ${esc(cap(who.join('. ')))}.` : ''}</p><div class="scrollx"><table class="plates"><tr><th>Dinners</th><th>Wanted a day</th><th>Tasks make</th><th>Ready</th></tr>${Object.keys(DISHES).map(row).join('')}</table></div>
  <details id="tb-who"><summary>Who wants what</summary>${alive(w).filter((c) => c.diet !== 'any' || ailing(c) || tired(c)).map((c) => `<button class="row" data-a="crew:${c.id}"><div>${esc(c.name)}<em>${esc([c.diet !== 'any' && `${DIETS[c.diet]}. ${DISHES[OWN_DISH[c.diet]].name}`, ailing(c) && 'Ill: larger helpings', tired(c) && 'Wants a fine dinner'].filter(Boolean).join('. '))}</em></div></button>`).join('') || '<p class="sub">Everybody will eat whatever there is.</p>'}</details>${policy('rations', w)}`;
}

// --- rooms that grow, and rooms that never stop -----------------------------------------------------
function traysTabs(w, room) {
  const rooms = alike('hydroponics'), all = EQUIP_SPOTS.filter((s) => s.type === 'tray').map((s) => w.equip[s.id]), n = w.leafy, group = (leaf) => all.filter((e) => e.leaf === leaf).sort((a, b) => b.growth - a.growth), about = (e) => (e.broken ? 'broken' : e.growth >= 90 ? 'ripe' : `about ${Math.max(1, Math.round((90 - e.growth) / 92 * 24))} hours`);
  const part = (leaf, k) => { const l = group(leaf); return `<h3>${leaf ? 'Vegetables' : 'Staple crops'}</h3><p class="sub">${leaf ? 'For the Kitchen, as they are.' : 'Pressed into food, or made into medicine.'} ${Math.floor(w.res[k])} in store.</p>${lined(w, k)}<div class="uses">${l.map((e) => `<button data-a="equip:${e.id}" class="${e.broken || e.health < 40 ? 'low' : ''}"><span>${esc(equipName(w, e.id))}</span><b>${about(e)}</b></button>`).join('') || '<p class="sub">None at the moment.</p>'}</div>`; };
  return [['queue', 'Trays', () => `${rebalanceBox(w, room)}<p class="sub">Each tray is picked and sown again by itself. This is what goes in next.</p><div class="often"><span>Trays for vegetables</span><button ${cmd('leafy', { n: n - 1 })}${n < 1 ? ' disabled' : ''} aria-label="Fewer">−</button><b>${n}</b><button ${cmd('leafy', { n: n + 1 })}${n >= all.length ? ' disabled' : ''} aria-label="More">+</button><span>of ${all.length}${rooms.length > 1 ? ', in both rooms' : ''}</span></div>`], ['greens', 'Vegetables', () => part(true, 'greens')], ['crops', 'Crops', () => part(false, 'crops')]];
}
const ALWAYS = {
  waste: { cause: 'Reclaiming waste', what: 'Waste is turned back into water, spare parts and carbon, whenever there is enough of it to be worth starting the vats.', out: ['water', 'parts', 'carbon'] },
  foundry: { cause: 'Smelting ore', what: 'Ore is smelted as soon as it comes in. It gives spare parts and metals.', out: ['parts', ...Object.keys(METALS).filter((k) => METALS[k].ore), 'lithium'] },
  engine: { cause: 'The ramscoops', what: 'The scoops are cleared whenever they fill up. They give a trickle of star fuel, and a little ice and argon.', out: ['fuel', 'water', 'argon'] },
  water: { cause: 'The purifiers', what: 'The purifiers never stop. They want tablets, and the air processors want air salts. Both are made by the chemists.', out: ['water'], use: ['tablet', 'scrub'] },
};
ALWAYS.air = ALWAYS.water;
function alwaysTab(w, room) {
  const a = ALWAYS[room]; return `<h3>All the time</h3><p>${a.what}</p>${a.out.map((k) => { const v = rates(w, k).causes.find((x) => x.why === a.cause)?.v || 0; return `<button class="row" data-a="chart:${k}"><div>${esc(nameOf(k))}<em>${Math.floor(w.res[k])} in store</em></div><span class="${v > 0 ? 'pos' : ''}">${v >= 0.05 ? `+${v < 10 ? v.toFixed(1) : Math.round(v)} a day` : 'none today'}</span></button>`; }).join('')}
  ${a.use ? `<h3>What it uses</h3><div class="uses">${a.use.map((k) => `<button data-a="chart:${k}" class="${below(w, k) ? 'low' : ''}">${icon(k)}<span>${esc(nameOf(k))}${w.control[k] != null ? lined(w, k) : ''}</span><b>${Math.floor(w.res[k])}</b></button>`).join('')}</div><button class="wide" data-a="queue:${placeOf(a.use[0])}">Open the chemists’ tasks</button>` : ''}`;
}
function hangarTabs(w, picked) {
  const out = flights(w), here = TRIPS.filter((x) => systemOf(x.site) === STAR_SYSTEM), t = here.some((x) => x.id === picked) ? picked : STAR_SYSTEM.staples.fuel, byKind = Object.keys(KINDS).map((k) => [KINDS[k], here.filter((x) => x.kind === k)]).filter(([, l]) => l.length);
  return [['queue', 'Tasks', () => `${out.length ? `<h3>Out now</h3>${out.map((c) => craftRow(w, c, true)).join('')}` : ''}<h3>${mark('once')} ${tip('term:One-time task', 'One-time tasks')}</h3>${w.sorties.map((s) => `<div class="row" data-k="s${s.id}"><div><b>${KINDS[tripById(s.trip).kind]}: ${esc(cap(chartName(tripById(s.trip).site)))}</b><em>${esc(s.why || 'Leaving as soon as it can.')}</em></div><button ${cmd('unsortie', { id: s.id })}>Cancel</button></div>`).join('') || '<p class="sub">None waiting. These flights leave first, and go once.</p>'}
  <div class="once"><label class="sub" for="once-trip">Send somebody</label><select id="once-trip" data-f="trip">${byKind.map(([n, l]) => `<optgroup label="${n}">${l.map((x) => `<option value="${x.id}"${x.id === t ? ' selected' : ''}>${esc(cap(chartName(x.site)))}${x.craft === 'miner' ? ', by rig' : ''}. ${x.out * 2 + x.there} hours</option>`).join('')}</optgroup>`).join('')}</select>${cargo(tripById(t), true)}<div class="pair"><button class="go" ${cmd('sortie', { trip: t })}${w.sorties.length >= 6 ? ' disabled' : ''}>Go when you can</button><button data-a="body:${tripById(t).site}">Choose the crew</button></div></div>
  ${rebalanceBox(w, 'hangar')}${rotaBox(w)}<button class="wide" data-a="body:list">Choose another on the star map</button>`], ['probes', 'Probes', () => probesBox(w), w.signals.length ? 'yellow' : '']];
}

// What a room gives, and what its work is called in the accounts: { item: cause }.
const BY_WORK = { make: 'Making components', fabricate: 'Making spare parts', synth: 'Chemistry', vat: 'The vats', pharma: 'Making medicine', process: WORK.process.label, cook: 'Cooking' };
export function givenBy(room) {
  const all = (l, why) => Object.fromEntries(l.map((k) => [k, why])); if (room === 'hangar') return all(['fuel', 'water', 'ore', 'argon', 'lithium'], 'Flights home'); if (baseOf(room) === 'hydroponics') return all(['greens', 'crops'], 'Harvests');
  const items = madeIn(room).filter((k) => !PRODUCTS[k].fine); return items.length ? Object.fromEntries(items.map((k) => [k, BY_WORK[PRODUCTS[k].work]])) : ALWAYS[room] ? all(ALWAYS[room].out, ALWAYS[room].cause) : {};
}
// --- the pages ----------------------------------------------------------------------------------------
export const hasQueue = (room) => room === 'hangar' || baseOf(room) === 'hydroponics' || !!ALWAYS[room] || madeIn(room).length > 0;
export const queueCount = (w, room) => (room === 'hangar' ? w.sorties.length : ordersIn(w, madeIn(room)).length + (room === 'workshop' ? w.bench.length : 0));
// Everything that belongs to the making of things, as tabs of the room: [[key, label, html], …].
export const queueTab = (w, room, picks) => allOf(queueTabs(w, room, picks));
export function queueTabs(w, room, picks) {
  if (!hasQueue(room)) return []; if (room === 'hangar') return hangarTabs(w, picks.trip); if (baseOf(room) === 'hydroponics') return traysTabs(w, room);
  const all = madeIn(room), items = all.filter((k) => !PRODUCTS[k].fine), fine = all.filter((k) => PRODUCTS[k].fine); if (!all.length) return [['queue', 'Work', () => alwaysTab(w, room)]];
  const loops = w.queue.filter((l) => items.includes(l.item)).sort((a, b) => (b.left > 0) - (a.left > 0) || a.next - b.next), idle = items.filter((k) => !loopOf(w, k)), kitchens = alike('kitchen');
  const wanted = fine.filter((k) => !barred(k) && (PROBES.includes(k) || ROOM.androids));
  return [['queue', 'Tasks', () => `${baseOf(room) === 'kitchen' && kitchens.length > 1 ? `<p class="sub">The ${esc(ROOM[kitchens[0]].name)} and the ${esc(ROOM[kitchens[1]].name)} share these.</p>` : ''}${orderBox(w, room, all, picks.item)}
  <h3>${mark('loop')} ${tip('term:Loop task', 'Loop tasks')}</h3>${rebalanceBox(w, room)}${loops.map((l) => loopRow(w, l)).join('') || '<p class="sub">Nothing is made regularly here.</p>'}
  ${idle.length ? `<h3>Not made regularly</h3>${idle.map((k) => `<div class="row">${icon(k)}<div>${esc(nameOf(k))}<em>${Math.floor(w.res[k])} in store</em></div><button ${cmd('loop', { item: k, n: Math.max(1, Math.round((PRODUCTS[k].loop?.[0] || PRODUCTS[k].n) * SCALE)), every: PRODUCTS[k].loop?.[1] || 2 })}>Loop it</button></div>`).join('')}` : ''}`],
  ['uses', 'Materials', () => `${wanted.length ? fineBox(w, wanted) : ''}${needsBox(w, all)}`], baseOf(room) === 'kitchen' && ['table', 'At the table', () => tableBox(w)], room === 'workshop' && ['gear', 'Equipment', () => gearBox(w)]];
}
// Precision parts: made to order, for the roboticists, and never on a loop.
function fineBox(w, items) {
  const want = stillNeeds(w), full = w.extra.filter((x) => !x.self).length >= MOST;
  return `<h3>${tip('term:Precision parts', 'Precision parts')}</h3>${items.map((k) => { const d = PRODUCTS[k], o = w.extra.filter((x) => x.item === k).reduce((n, x) => n + x.left, 0), short = lacking(w, d.of); return `<div class="part"><div class="row">${icon(k)}<div><b>${esc(d.name)}</b><em>${[want[k] && `The android wants ${want[k]} more`, o && `${Math.ceil(o)} being made`].filter(Boolean).join('. ') || esc(d.note)}</em></div><span>${Math.floor(w.res[k])}</span></div><div class="often"><span class="takes">${Object.keys(d.of).map((x) => `<span class="${short.includes(x) ? 'short' : ''}">${icon(x)}${d.of[x]}</span>`).join('')}<span class="hush">${esc(costs(d.of))}</span></span>${full ? '<span>Too many tasks already</span>' : d.lots.map((n) => `<button ${cmd('make', { item: k, n })} aria-label="Make ${n}">+${n}</button>`).join('')}</div>${Object.keys(d.rich).map((m) => `<p class="sub">${icon(m)} Half as many again with ${RES_NAMES[m]}${w.res[m] >= d.rich[m] ? '. There is some' : ''}.</p>`).join('')}${short.length ? `<p class="warn">Short of ${needs(short)}.</p>` : ''}</div>`; }).join('')}`;
}
const gearBox = (w) => { const full = w.bench.length >= BENCH; return `<h3>${tip('term:Equipment', 'Equipment')}</h3><p class="sub">Made once, and put in the hangar lockers.</p>${Object.entries(GEAR_KINDS).map(([k, n]) => `<details id="mk-${k}"><summary>${esc(n)}</summary>${Object.entries(GEAR).filter(([, d]) => d.kind === k).map(([g, d]) => { const lack = lacking(w, d.make); return `<div class="row"><div>${esc(d.name)}<em>${esc(d.note)} Takes ${esc(costs(d.make))}.${lack.length ? ` <span class="warn">Short of ${needs(lack)}.</span>` : ''}</em></div><button ${cmd('bench', { id: g })}${full ? ' disabled' : ''}>Make</button></div>`; }).join('')}</details>`).join('')}`; };

const source = (k) => CHEMICALS[k]?.from || METALS[k]?.from || { ore: 'The mining rigs.', fuel: 'Scoop flights.', water: 'Ice from the Clasp and the Rosary.', oxygen: 'The air processors.', battery: 'Spare power.', crops: 'The trays.', greens: 'The trays.' }[k] || '';
const roomFor = { fuel: 'hangar', water: 'hangar', ore: 'hangar', crops: 'hydroponics', greens: 'hydroponics', oxygen: 'water', argon: 'hangar', lithium: 'hangar' };
export function productionView(w) {
  const short = shortOf(w), gear = Object.keys(w.gear), need = {}; for (const e of w.equip) if (e.broken) { const k = faultOf(e); need[k] = (need[k] || 0) + 1; } const bodged = w.equip.filter((e) => e.bodged).length;
  const place = (r) => { const items = madeIn(r), loops = w.queue.filter((l) => items.includes(l.item)), wait = [...new Set([...loops.filter((l) => l.left > 0), ...ordersIn(w, items)].flatMap((l) => lacking(w, PRODUCTS[l.item].of)))], n = queueCount(w, r), low = items.filter((k) => below(w, k)); return `<button class="row live" data-a="queue:${r}"><div><b>${esc(ROOM[r].name)}</b><em>${loops.length} loop ${loops.length === 1 ? 'task' : 'tasks'}${n ? `, ${n} one-time` : ''}. ${wait.length ? `<span class="warn">Waiting for ${needs(wait)}.</span>` : low.length ? `Low: ${esc(low.map((k) => RES_NAMES[k]).join(', '))}.` : 'Keeping up.'}</em></div><span>›</span></button>`; };
  const simple = (r, text) => `<button class="row live" data-a="queue:${r}"><div><b>${esc(ROOM[r].name)}</b><em>${text}</em></div><span>›</span></button>`;
  return tabbed('production', [['short', 'Running low', () => `
  ${bodged ? `<p class="warn">${bodged} ${bodged === 1 ? 'machine has' : 'machines have'} been mended without the right component, and ${bodged === 1 ? 'is' : 'are'} wearing faster.</p>` : ''}
  <h3>${tip('term:Control line', 'Under the control line')}</h3>${short.map((k) => { const x = w.extra.find((y) => y.item === k), n = PRODUCTS[k] && lots(k)[0]; return `<div class="row">${icon(k)}<button class="plain" data-a="chart:${k}"><b>${esc(nameOf(k))}</b>${lined(w, k)}<em>${Math.floor(w.res[k])} of ${w.control[k]}.${need[k] ? ` ${need[k]} broken ${need[k] === 1 ? 'machine wants' : 'machines want'} them.` : ''} ${x ? 'Being made.' : PRODUCTS[k] ? '' : esc(source(k))}</em></button>${PRODUCTS[k] ? `<button ${cmd('make', { item: k, n })}${x ? ' disabled' : ''}>Make ${n}</button>` : roomFor[k] ? `<button data-a="queue:${roomFor[k]}">See to it</button>` : ''}</div>`; }).join('') || '<p class="ok">Nothing. The tasks are keeping up.</p>'}
  ${policy('reorder', w)}`],
  ['balance', 'Balance', () => rebalanceBox(w, 'all')],
  ['rooms', 'Rooms', () => `
  <h3>Where things are made</h3>${makers().map(place).join('')}${simple('hydroponics', `${w.leafy} of ${w.equip.filter((e) => 'leaf' in e).length} trays for vegetables.`)}${simple('hangar', `${w.rota.length} regular ${w.rota.length === 1 ? 'flight' : 'flights'}${w.sorties.length ? `, ${w.sorties.length} waiting to go once` : ''}.`)}
  <button class="row live" data-a="roomtab:reactor/room"><div><b>${esc(ROOM.reactor.name)}</b><em>${w.rounds.every ? `Checked every ${w.rounds.every} hours.` : 'Not checked regularly.'}</em></div><span>›</span></button>
  <button class="wide" data-a="tab:charts">Open the data</button>`],
  ['gear', 'Equipment', () => `<h3>${tip('term:Equipment', 'Equipment')} in the lockers</h3>${gear.map((g) => `<div class="row"><div>${esc(GEAR[g].name)}<em>${esc(GEAR[g].note)} Helps with ${esc(GEAR[g].skills.join(', ').toLowerCase())}.</em></div><span>${w.gear[g]}</span></div>`).join('') || '<p class="sub">The lockers are empty.</p>'}<button class="wide" data-a="roomtab:workshop/gear">Have some made</button>`]], 'inner');
}
