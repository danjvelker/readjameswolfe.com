// Trade and Sickbay: two pages about things that come and go. HTML only.
import { COMPONENTS, KITS, RES_NAMES } from '../data/materials.js?v=69adc47630';
import { GEAR } from '../data/gear.js?v=69adc47630';
import { CLASSES } from '../data/trade.js?v=69adc47630';
import { placeById } from '../data/starsystem.js?v=69adc47630';
import { AILMENTS, ILL_KINDS } from '../data/ailments.js?v=69adc47630';
import { POLICIES } from '../data/policies.js?v=69adc47630';
import { traderOf, goodsName, worthOf, asks, pays, against, takes, traders, traderBy, after, priceOf, offerOf, stockOf, ours, refuse, haggler, talkOdds, stuck } from '../sim/trade.js?v=69adc47630';
import { faultOf, kitOf } from '../sim/stores.js?v=69adc47630';
import { illsOf, worst, known, patients, beds, bedridden, severe } from '../sim/health.js?v=69adc47630';
import { alive, cap, clock, dayOf } from '../sim/util.js?v=69adc47630';
import { esc, tip, link } from './tips.js?v=69adc47630';
import { faceURL } from './sprites.js?v=69adc47630';
import { called } from './names.js?v=69adc47630';
import { icon, mark, tiles, nameFor, shipPic } from './icons.js?v=69adc47630';
import { below } from '../sim/queue.js?v=69adc47630';
import { CAPS } from '../sim/systems.js?v=69adc47630';

const ship = (s) => esc(s).replace(/\*([^*]+)\*/g, '<i>$1</i>');
export const cmd = (name, args) => `data-a='cmd:${name}:${JSON.stringify(args)}'`;
export const policy = (k, w, plain = false) => `<div class="field"><label for="pp-${k}">${POLICIES[k].name}</label><select id="pp-${k}" data-c="policy" data-args='${JSON.stringify({ key: k })}' data-k="value">${Object.entries(POLICIES[k].options).map(([v, n]) => `<option value="${v}"${w.policy[k] === v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>${plain ? '' : `<p class="sub">${POLICIES[k].help}</p>`}`;
export const meter = (v, c = 'var(--teal)') => `<i class="meter" style="--v:${Math.max(0, Math.min(100, v)).toFixed(0)};--c:${c}"></i>`;
const face = (c) => `<img class="face" width="12" height="16" alt="" src="${faceURL(c)}">`;

// --- trade -------------------------------------------------------------------------------------------
export const tradeCount = (w) => stuck(w).length;
const step = (n) => (n > 60 ? 10 : n > 14 ? 5 : 1);
const hoursTo = (w, t) => Math.max(1, Math.round((t - w.t) / 60)), left = (w, t) => { const h = hoursTo(w, t); return h < 48 ? `${h} h` : `${Math.round(h / 24)} days`; };
const need = (w, k) => k in w.res && below(w, k), worthNow = (v) => (v >= 10 ? Math.round(v) : v.toFixed(v < 1 ? 2 : 1)), few = (o) => Object.entries(o).filter(([, n]) => n > 0);
// One thing in a column. Its edge is green if the price is good for us, and red if it is not: dear is good
// when we are selling, and cheap is good when we are buying. The arrow says which way it differs.
const WAY = ['below what it usually goes for', 'about what it usually goes for', 'above what it usually goes for'];
function ware(w, side, k, n, max, price, hot) {
  const by = step(max), name = goodsName(k), way = against(price, k), good = side === 'want' ? -way : way, tone = good > 0 ? 'good' : good < 0 ? 'bad' : '', can = Math.min(max, side === 'want' ? max : ours(w, k));
  const say = `${side === 'want' ? 'Buy' : 'Sell'} ${by} ${name}. ${side === 'want' ? `They have ${max}` : `We have ${ours(w, k)}, and they would take ${max}`}. ${worthNow(price)} each, ${WAY[way + 1]}${hot ? '. We are short of it' : ''}`;
  return `<div class="ware ${tone}${n ? ' on' : ''}${can ? '' : ' none'}"><button class="add" data-a="barter:${side}:${k}:${by}" aria-label="${esc(say)}"${n < can ? '' : ' disabled'}>${icon(k)}<b>${esc(k.startsWith('g:') ? GEAR[k.slice(2)].name : cap(nameFor(k)))}</b><strong>${can}</strong><em>◆${worthNow(price)}${way ? `<i>${way > 0 ? '▲' : '▼'}</i>` : ''}</em>${hot ? '<u title="We are short of it"></u>' : ''}</button>${n ? `<div><button data-a="barter:${side}:${k}:-${by}" aria-label="Less ${esc(name)}">−</button><b>${n}</b><button data-a="barter:${side}:${k}:${by}" aria-label="More ${esc(name)}"${n < can ? '' : ' disabled'}>+</button></div>` : ''}</div>`;
}
const pan = (l) => few(l).map(([k, n]) => `<span>${icon(k)}<b>${n}</b></span>`).join('');
const stay = (w, s) => (s.at ? '<span>Always open</span>' : `<span>${mark('clock', 'Leaves in')} ${left(w, s.until)}</span>`), where = (s) => { const c = CLASSES[traderOf(s).cls].name; return s.at ? `${c} at ${called(placeById(s.at)).replace(/^The /, 'the ')}` : c; };
function barterView(w, s, b) {
  const d = traderOf(s), h = haggler(w), urge = (k) => need(w, k), goods = [...Object.keys(s.stock).filter((k) => s.stock[k] > 0), ...Object.keys(s.gear).filter((g) => s.gear[g] > 0).map((g) => 'g:' + g)].sort((x, y) => urge(y) - urge(x));
  const kit = Object.keys(w.gear).map((g) => 'g:' + g).filter((k) => ours(w, k) > 0 && takes(s, k) > 0), sell = (k) => ware(w, 'give', k, b.give[k] || 0, takes(s, k), pays(w, s, k), false);
  const mine = Object.keys(s.buys).filter((k) => takes(s, k) > 0).sort((x, y) => (ours(w, y) > 0) - (ours(w, x) > 0) || pays(w, s, y) / worthOf(y) - pays(w, s, x) / worthOf(x));
  const why = refuse(w, s, b.want, b.give), any = few(b.want).length + few(b.give).length > 0, rest = after(w, s, b.want, b.give), price = priceOf(w, s, b.want), offer = offerOf(w, s, b.give);
  return `<div class="crumbs"><button data-a="trader:">All traders</button><span class="purse" title="Credit">◆ ${Math.floor(w.trade.credit)}</span></div><div class="caller">${shipPic(d.hull)}<div><h1>${ship(cap(d.name))}</h1><span class="sub">${esc(where(s))}. ${esc(d.kind)}</span>${stay(w, s)}</div></div><p class="quote">${ship(d.says)}</p>
  ${any ? '' : b.none ? '<p class="sub">We are not short of anything here that we could pay for.</p>' : '<button class="wide" data-a="advise:">Pick what we need</button>'}<div class="market"><section><h3>${mark('get')} Buy</h3>${goods.map((k) => ware(w, 'want', k, b.want[k] || 0, stockOf(s, k), asks(w, s, k), need(w, k))).join('') || '<p class="sub">Nothing is left.</p>'}</section><section><h3>${mark('give')} Sell</h3>${mine.map(sell).join('') || '<p class="sub">They have all they want.</p>'}${kit.length ? `<details id="sell-kit"><summary>Equipment</summary>${kit.map(sell).join('')}</details>` : ''}</section></div>
  <div class="legend"><span><i class="edge good"></i>Good price for us</span><span><i class="edge bad"></i>Bad price for us</span><span><u></u>We are short of it</span></div>${h ? `<div class="going"><img class="face" width="12" height="16" alt="" src="${faceURL(h.c)}"><span>${link(w, h.c.name)} is doing the talking</span></div>` : ''}
  ${any ? `<div class="scales"><div class="pan get"><em>${mark('get')} ◆${Math.ceil(price)}</em>${pan(b.want)}</div><div class="pan give"><em>${mark('give')} ◆${Math.floor(offer)}</em>${pan(b.give)}</div><p class="tot ${rest < -0.05 ? 'neg' : ''}">${rest < -0.05 ? `◆ ${Math.ceil(-rest)} short` : `Leaves us with ◆ ${Math.floor(rest)}`}</p>${b.short && why ? '<p class="warn">There is not enough to spare.</p>' : ''}<div class="pair">${rest < -0.05 ? '<button class="go" data-a="cover:">Make up the price</button>' : `<button class="go" data-a="agree:"${why ? ' disabled' : ''}>Shake on it</button>`}<button data-a="barterclear:">Clear</button></div></div>` : ''}`;
}
function shipment(w, x) {
  const goods = tiles(few(x.goods), 'tight'), o = talkOdds(w, x), btn = (how, name, sub, off, right = '') => `<button class="choice small" ${cmd('shipment', { id: x.id, how })}${off ? ' disabled' : ''}>${right}<span><b>${esc(name)}</b><em>${esc(sub)}</em></span></button>`;
  const who = `<img class="face" width="12" height="16" alt="" src="${faceURL(o.who)}">`, pct = `<i>${Math.round(o.odds * 100)}%</i>`, talk = (how, name) => `<button class="choice small" ${cmd('shipment', { id: x.id, how })}>${who}<span><b>${esc(name)}</b><em>${esc(o.who.name)}</em></span>${pct}</button>`;
  const top = (m, text, v, tone = '') => `<div class="parcel ${tone}"><div class="trader-top"><b>${ship(cap(x.from))}</b><span>${mark(m)} ${text}</span></div>${goods}${v == null ? '' : meter(v)}</div>`;
  if (x.state === 'coming') return top('clock', `Here in ${left(w, x.due)}`, (w.t - x.t) / (x.due - x.t) * 100);
  if (x.state === 'docked') return `<button class="bare" data-a="room:loading">${top('people', 'Being brought in', x.done / x.need * 100)}</button>`;
  if (x.state === 'hidden' && !x.told) return top('tick', 'Cargo have it in hand');
  const force = btn('force', 'Have Security fetch it', 'It works. Cargo will not forgive it for days.');
  if (x.state === 'held') return `<article class="matter red"><div class="trader-top"><h2>Cargo want their duty</h2><span>${mark('clock')} ${left(w, x.until)}</span></div><div class="swap"><span>${mark('get')}</span>${goods}<span>${mark('give')}</span>${tiles(few(x.duty), 'tight')}</div>${btn('pay', 'Pay the duty', 'They hand everything over, and are encouraged.', Object.entries(x.duty).some(([k, n]) => w.res[k] < n))}${x.asked ? '' : talk('talk', 'Talk them out of it')}${force}</article>`;
  return `<article class="matter red"><h2>A shipment that nobody has seen</h2>${goods}<p class="sub">Cargo have offered to fill in a form.</p>${x.asked ? '' : talk('ask', 'Ask again, nicely')}${force}${btn('leave', 'Let it go', 'They will be pleased with themselves.')}</article>`;
}
// Somebody to trade with, hanging in the dark: a picture, a name, and how long they are staying.
function caller(w, x) {
  const d = traderOf(x), short = few(x.stock).some(([k]) => need(w, k));
  return `<button class="callers-one ${x.at ? 'fixed' : ''}" data-a="trader:${x.id}">${shipPic(d.hull)}<b>${ship(cap(d.name))}</b><em>${esc(where(x))}</em><span>${x.at ? 'Always open' : `${mark('clock', 'Leaves in')} ${left(w, x.until)}`}${short ? '<u title="Has something we are short of"></u>' : ''}</span></button>`;
}
export function tradeView(w, b) {
  const s = b && traderBy(w, b.id); if (s) return barterView(w, s, b);
  const m = w.trade, l = traders(w);
  return `${m.shipments.slice().sort((x, y) => stuck(w).includes(y) - stuck(w).includes(x)).map((x) => shipment(w, x)).join('')}<div class="chart-top"><h1>Trade</h1><span class="purse" title="Credit">◆ ${Math.floor(m.credit)}</span></div>
  <div class="berths${l.length ? '' : ' empty'}"${l.length ? '' : ` role="img" aria-label="${w.jump ? 'Nobody trades between the stars' : 'Nobody is here'}"`}>${l.map((x) => caller(w, x)).join('')}</div>${policy('trade', w, true)}`;
}

// For the page of a machine.
export function kitBox(w, x, type) {
  const f = x.broken && faultOf(x), n = f && w.res[f];
  return `<h3>Inside it</h3><div class="takes">${kitOf(type).map((k) => `<span class="${f === k ? 'short' : ''}">${icon(k)} ${esc(RES_NAMES[k])}</span>`).join('')}</div>${f ? `<p class="${n >= 1 ? '' : 'warn'}">${esc(COMPONENTS[f].fault)}. ${n >= 1 ? `There are ${Math.floor(n)} ${esc(RES_NAMES[f])} in store.` : `There are no ${esc(RES_NAMES[f])} in store. It can be made to do without, and will wear faster.`}</p>` : x.bodged ? `<p class="warn">It was last mended without the right component. It is wearing faster than it should, until somebody services it properly.</p>` : ''}<button class="wide" data-a="queue:workshop">Open the Workshop’s tasks</button>`;
}
export const KIT_USERS = (k) => Object.keys(KITS).filter((t) => KITS[t].includes(k));

// --- the sick ----------------------------------------------------------------------------------------
export const illCount = (w) => patients(w).filter((c) => (worst(c)?.sev || 0) > 35 || c.needs.health < 45).length;
const ills = (c) => illsOf(c).map((x) => `${AILMENTS[x.id].name}, ${severe(x.sev)}`).join('. ');
export const illBox = (w, c) => (illsOf(c).length ? `<h3>Not well</h3>${illsOf(c).map((x) => { const d = AILMENTS[x.id]; return `<div class="row"><div><b>${esc(d.name)}</b><em>${esc(cap(severe(x.sev)))}, since day ${dayOf(x.t)}. ${esc(d.note)}</em>${meter(x.sev, x.sev > 50 ? 'var(--coral)' : 'var(--gold)')}</div></div>`; }).join('')}<p class="sub">${bedridden(w, c) ? 'They ought to be in the Medical Bay.' : 'Not bad enough for bed.'} Working at ${Math.round((1 - 0.4 * worst(c).sev / 100) * 100)}% of their usual pace.</p>` : '');
export function healthView(w) {
  const l = alive(w).filter((c) => illsOf(c).length || c.needs.health < 60).sort((a, b) => (worst(b)?.sev || 0) + (100 - b.needs.health) / 2 - (worst(a)?.sev || 0) - (100 - a.needs.health) / 2), inBed = l.filter((c) => c.act?.kind === 'patient' && c.act.phase === 'do'), seen = Object.keys(w.seenIll), dirt = Object.values(w.rooms).reduce((s, r) => s + r.dirt, 0) / Object.keys(w.rooms).length;
  return `<h1>Health</h1><p>${l.length ? `${l.length} ${l.length === 1 ? 'person is' : 'people are'} hurt or ill. ${inBed.length} of ${beds()} beds are taken.` : `Everybody is well. All ${beds()} beds are made.`} There is ${Math.floor(w.res.medical)} medicine in store.</p>${dirt > 40 ? '<p class="warn">The ship is dirty, and the cough likes it that way.</p>' : ''}
  ${l.map((c) => `<button class="row live" data-k="p${c.id}" data-a="crew:${c.id}">${face(c)}<div>${esc(c.name)}<em>${esc(ills(c) || 'Hurt')}. ${inBed.includes(c) ? 'In bed' : bedridden(w, c) ? 'Ought to be in bed' : 'Up and about'}</em></div><span class="${c.needs.health < 45 ? 'warn' : ''}">${Math.round(c.needs.health)}%</span></button>`).join('')}
  <h3>Standing orders</h3>${policy('sick', w)}
  <h3>What Medical know</h3>${seen.length ? seen.map((id) => { const d = AILMENTS[id], n = Object.values(w.crew).filter((c) => c.status !== 'dead' && illsOf(c).some((x) => x.id === id)).length, ok = d.kind === 'injury' || known(w, id); return `<button class="row" data-a="book:ailments/${id}"><div><b>${esc(d.name)}</b><em>${esc(ILL_KINDS[d.kind])}. ${n ? `${n} at present. ` : ''}${ok ? 'They know how to treat it.' : `${Math.round(w.cures[id] || 0)}% understood. Somebody has to study it in the Medical Laboratory.`}</em>${ok ? '' : meter(w.cures[id] || 0)}</div></button>`; }).join('') : '<p class="sub">Nothing has come up yet. It will.</p>'}<button class="wide" data-a="room:medbay">Show the Medical Bay</button>`;
}
