// The bridge: what it can do about the OAH, and who is at which station. And the quiet watch, which is in the signal room.
// HTML only; no state lives here. See sim/foe.js.
import { ears, contacts, presence, noticed, shieldWhy, shieldHours, hasShields, hasLasers, scrambled, scrambleWhy, scrambleHours, fleeWhy, away, abroad, posted, sure, heardPart, answered, braceWhy, nearest, share, danger, gleam, nextHeard } from '../sim/foe.js?v=69adc47630';
import { FOE, RAIDERS } from '../data/foe.js?v=69adc47630';
import { STAR_SYSTEM as SYS, SYSTEMS, placeById, placeOf, systemOf } from '../data/starsystem.js?v=69adc47630';
import { ROOM } from '../sim/map.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { working } from '../sim/capacity.js?v=69adc47630';
import { scanPart } from '../sim/scans.js?v=69adc47630';
import { shipPos, orbitName } from '../sim/orbit.js?v=69adc47630';
import { wantsOf } from '../sim/restore.js?v=69adc47630';
import { engineWhy } from '../sim/engines.js?v=69adc47630';
import { placeName } from '../sim/missions.js?v=69adc47630';
import { alive, cap } from '../sim/util.js?v=69adc47630';
import { esc, tip } from './tips.js?v=69adc47630';
import { icon, mark, fromSpace, nameFor } from './icons.js?v=69adc47630';
import { cmd, meter } from './tradepage.js?v=69adc47630';
import { called, starCalled } from './names.js?v=69adc47630';
import { picks } from './tabs.js?v=69adc47630';
import { faceURL } from './sprites.js?v=69adc47630';

const hrs = (h) => `${h < 1 ? Math.max(1, Math.round(h * 60)) : Math.round(h)}\u00a0${h < 1 ? 'min' : 'h'}`, FOE_RED = '#ff6b5e', BLUE = '#7fd4ff';
const order = (act, more = {}) => cmd('bridge', { act, ...more });
// One thing that the bridge can do: a button with what it is, how it stands, and how much is left of it.
const lever = (name, state, go, { on = false, off = '', v = null, c = BLUE, pic } = {}) => `<button class="lever${on ? ' on' : ''}" style="--c:${c}" ${go}${off ? ' disabled' : ''} aria-pressed="${on}">${mark(pic)}<b>${name}</b><em>${esc(state)}</em>${v == null ? '' : `<i style="--v:${Math.round(v)}"></i>`}</button>`;

// How much of somewhere is theirs, and the same colours for it everywhere. `guess`: nobody has looked at this place, and it is only the average.
export const oah = (p, guess = false, text = '') => { const d = danger(p); return `<b class="oah ${d[1]}${guess ? ' guess' : ''}" title="${guess ? 'The average for this star. Nobody has looked at this place yet.' : `${d[2]}.`}">${guess ? '~' : ''}${p}% OAH${text}</b>`; };
// Under the name of a place: the figure, and the same again as a line, so that it can be seen without being read.
export const oahLine = (html) => { const p = +/(\d+)%/.exec(html)?.[1]; return html ? `<div class="oah-line">${html}<i style="--v:${p};--c:${oahColour(p)}"></i></div>` : ''; };
export const oahAt = (w, id) => { const s = w.foe.awake && systemOf(id); return !s ? '' : s.star.id === id || s.id === id ? oah(presence(s.id)) : sure(w, id) ? oah(share(w, id)) : oah(presence(s.id), true); };
const OAH = { low: '#7fdc9a', some: '#f5b83d', high: '#ff7f32', dire: '#ff4b4b' };
export const oahColour = (p) => OAH[danger(p)[1]];
export const oahStar = (w, id) => (w.foe.awake ? oah(presence(id)) : '');

// --- the emergency buttons: one line each, and always in the same order ---
const who = (w, ...l) => l.filter((k) => w.foe.call[k]).map((k) => answered(w, k)).filter(Boolean), running = (w, ...l) => { const c = who(w, ...l); return c.length ? `${c.map((x) => x.name.split(' ')[0]).join(' and ')} ${c.length > 1 ? 'are' : 'is'} ${c.every((x) => x.act.phase === 'do') ? 'there' : 'running in'}` : 'Somebody is being sent'; };
const sos = (k, c, pic, name, state, go, { on = false, off = false } = {}) => `<button id="sos-${k}" class="sos${on ? ' on' : ''}" style="--c:${c}" ${go}${off ? ' disabled' : ''} aria-pressed="${on}">${mark(pic)}<b>${name}</b><em>${esc(state)}</em></button>`;
export function sosBox(w) {
  const F = w.foe, C = F.call, out = away(w), n = abroad(w), no = braceWhy(w), calling = C.shields || C.scramble, set = F.up && !!scrambleWhy(w), fno = fleeWhy(w), g = w.orbit.going || w.orbit.wait, to = C.jump?.to || g?.to, dead = engineWhy(w, 'relight'), split = picks.drophop === 'yes' && !to && !fno;
  const hopTo = (kind, name) => { const h = nearest(w, kind); return `<button id="hop-${kind}" ${order('hop', { to: kind })}${h ? '' : ' disabled'}><b>${name}</b><em>${h ? `${esc(cap(orbitName(h.id)))}, ${hrs(h.hours)}` : kind === 'unknown' ? 'Everywhere has been looked at' : 'Nowhere else is known to be safe'}</em></button>`; };
  return `<div class="soses" role="group" aria-label="Emergency orders">
    ${sos('lock', '#ff5a4e', 'lock', 'Lockdown', F.lock ? (out ? `${out} still out` : 'Shut. Tap to lift') : 'Nobody in or out', order('lock', { on: !F.lock }), { on: F.lock })}
    ${sos('brace', '#57b6ff', 'shield', 'Shields up and scramble', calling ? running(w, 'shields', 'scramble') : F.up ? `Up, for ${hrs(shieldHours(w))}` : no ? no.replace(/\. See.*$|\.$/, '') : 'Ready', order('brace', { on: !(calling || set) }), { on: !!(calling || F.up), off: !calling && (F.up ? set && !!F.raid : !!no) })}
    ${split ? `<div class="sos split" style="--c:#b48cff">${hopTo('unknown', 'Jump to unknown')}${hopTo('safe', 'Jump to known safest')}</div>` : sos('hop', '#b48cff', 'ship', 'Jump to nearest', C.jump ? running(w, 'jump') : w.orbit.wait ? `Waiting for ${out}` : w.orbit.going ? `To ${orbitName(to)}, ${hrs((w.orbit.going.until - w.t) / 60)}` : dead ? 'The engines are inoperable' : fno ? fno.split('. ')[0].replace(/\.$/, '') : 'Choose where', C.jump || w.orbit.wait ? order('unhop') : dead ? 'data-a="improve:relight"' : 'data-a="pick:drophop/yes"', { on: !!to, off: !!w.orbit.going || (!to && !!fno && !dead) })}
    ${sos('home', '#6fd39b', 'nav-ship', 'Return all to hangar', n ? `${n} out` : out ? `${out} on the way` : 'Everybody is in', order('recall'), { on: !!C.home && !!out, off: !n })}</div>`;
}

export function raidCard(w) {
  const r = w.foe.raid; if (!r) return ''; const d = RAIDERS[r.kind], left = Math.max(0, r.until - w.t) / 60;
  return `<article class="matter red foe"><h2>${esc(cap(d.name))}</h2><p>${r.phase === 'coming' ? `It will be here in about ${hrs(left)}.` : r.phase === 'after' ? 'It is coming after us. Scramble their scanners, and it will lose the way.' : esc(d.say)}</p>${hasLasers(w) && r.phase === 'here' ? meter(r.hp / d.hp * 100, FOE_RED) : ''}</article>`;
}
export function bridgeTab(w) {
  const F = w.foe, p = presence(w.system), no = shieldWhy(w), sno = scrambleWhy(w);
  const shieldState = F.up ? `Up, for ${hrs(shieldHours(w))} more` : !hasShields(w) ? 'Never finished' : no ? no.replace(/\.$/, '') : `Down. ${hrs(shieldHours(w))} in them`;
  const levers = `<div class="levers">
    ${lever('Shields', shieldState, hasShields(w) ? order('shields', { on: !F.up }) : 'data-a="improve:shields"', { on: F.up, off: hasShields(w) && !F.up && no, v: hasShields(w) ? F.charge : null, pic: 'shield' })}
    ${lever('Scramble', scrambled(w) ? `${hrs((F.scramble - w.t) / 60)} left` : w.t < F.rest ? `Ready in ${hrs((F.rest - w.t) / 60)}` : sno ? sno.replace(/\.$/, '') : `Their scanners, for ${hrs(scrambleHours(w))}`, order('scramble'), { on: scrambled(w), off: !!sno, v: scrambled(w) ? (F.scramble - w.t) / (scrambleHours(w) * 60) * 100 : null, c: '#c9a2ff', pic: 'signal' })}
    ${lever('Lasers', !hasLasers(w) ? 'Never built' : !F.fire ? 'Holding fire' : F.raid?.phase === 'here' ? 'Firing' : 'Ready', hasLasers(w) ? order('fire', { on: !F.fire }) : 'data-a="improve:lasers"', { on: hasLasers(w) && F.fire, c: '#ff9a7a', pic: 'star' })}</div>`;
  const at = ['captain', 'helmpost', 'jumpdeck', 'shieldpost', 'gunnery'].map((t) => [t, ROOM.bridge.equip.find((e) => e.type === t)]).filter(([, e]) => e);
  const row = ([t, e]) => { const x = w.equip[e.id], c = alive(w).find((q) => q.act?.phase === 'do' && (q.act.task?.target === t || q.act.task?.equip === e.id)); return `<button class="row live" data-a="equip:${e.id}"><div>${esc(EQUIPMENT[t].name)}<em>${esc(c ? `${c.name}, ${c.act.label.toLowerCase()}` : (x.off && wantsOf(w, e.id)) || POSTS[t](w))}</em></div>${c ? `<img class="face" width="12" height="16" alt="" src="${faceURL(c)}">` : ''}<span class="${x.broken ? 'warn' : ''}">${x.off ? 'inoperable' : x.broken ? 'broken' : Math.round(x.cond) + '%'}</span></button>`; };
  return `${F.awake && p ? `<div class="heed"><div><b>${esc(noticed(w))}</b><span>${tip('term:The OAH', 'Who?')} ${oah(p)}</span></div>${meter(F.notice, oahColour(F.notice * 0.9))}</div>` : ''}${levers}<h3>Stations</h3>${at.map(row).join('')}`;
}
const POSTS = {
  captain: () => 'Yours, whenever you want it', helmpost: (w) => (w.orbit.going ? 'We are moving. Nobody is at it yet' : working(w, 'helmpost') ? 'Nothing to steer at present' : 'The engines can manage without it, slowly'), jumpdeck: (w) => (w.spool ? 'The count is running' : 'Nowhere to work out the way to'),
  shieldpost: (w) => (hasShields(w) ? (w.foe.up ? 'Up, and wanting somebody' : 'Waiting to be asked') : 'It wants finishing. See Upgrades'), gunnery: (w) => (hasLasers(w) ? 'Waiting, and hoping not' : 'It wants a gun. See Upgrades'),
};
// The button in the hangar. It does one thing, once, and says so.
export const recallButton = (w) => { const n = abroad(w); return n || w.foe.lock ? `<button class="wide recall" ${order('recall')}${n ? '' : ' disabled'}>${n ? `Emergency: call all craft home (${n} out)` : 'Lockdown: nothing may leave'}</button>` : ''; };

// --- the quiet watch ------------------------------------------------------------------------------------------
const HUE = { foe: FOE_RED, ship: '#ffd68a', ours: '#8ff0c8', signal: '#8ff0c8', comet: '#bfe4ff' };
function sonar(w, l, on) {
  const day = w.t / 1440, me = shipPos(w, day), seen = {}, at = (id) => { const b = id && placeById(id); if (!b) return null; if (b.innerAU) { const a = b.innerAU * 7, r = (b.innerAU + b.outerAU) / 2; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; } return b.au ? placeOf(b, day) : { x: 0, y: 0 }; };
  const spot = (id, i) => { const p = at(id), dx = p ? p.x - me.x : Math.cos(i * 2.4) * 0.03, dy = p ? p.y - me.y : Math.sin(i * 2.4) * 0.03, d = Math.hypot(dx, dy) || 0.001, r = 14 + Math.min(80, Math.log1p(d * 6) * 21); return [100 + dx / d * r, 100 + dy / d * r]; };
  const worlds = [...SYS.bodies, ...SYS.belts].map((b) => { const [x, y] = spot(b.id, 0), v = heardPart(w, b.id); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#9fb8c9" opacity="${(0.2 + v * 0.6).toFixed(2)}"/>`; }).join('');
  const dots = l.map((c, i) => { let [x, y] = spot(c.at, i); const k = `${x | 0},${y | 0}`; seen[k] = (seen[k] || 0) + 1; x += (seen[k] - 1) * 6; return `<circle class="blip" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${c.kind === 'foe' ? 4 : 3}" fill="${HUE[c.kind]}"/>`; }).join('');
  return `<svg class="sonar${on ? '' : ' blind'}" viewBox="0 0 200 200" role="img" aria-label="${on ? `${l.length} things near us` : 'Nothing can be seen'}">${[30, 60, 92].map((r) => `<circle cx="100" cy="100" r="${r}" fill="none" stroke="currentColor" opacity=".3"/>`).join('')}<path d="M100 8v184M8 100h184" stroke="currentColor" opacity=".14"/>${on ? `<path class="sweep" d="M100 100 100 8A92 92 0 0 1 165 35Z" fill="currentColor" opacity=".16"/>${worlds}` : ''}${dots}<path d="M100 94l4.500 10h-9Z" fill="#fff"/></svg>`;
}
export function watchTab(w) {
  const e = ears(w), l = contacts(w), b = e.on && nextHeard(w), s = w.scan.on;
  return `<div class="watching" role="group" aria-label="What the signal room is doing"><button ${s ? cmd('scanStop', {}) : 'disabled'} aria-pressed="${e.on}">${mark('signal')}<b>Listening</b><em>To what is near us</em></button><button data-a="spaceview:cluster" aria-pressed="${!!e.busy}">${mark('eye')}<b>Looking away</b><em>${s ? `${Math.round(scanPart(w, s) * 100)}% of ${esc(starCalled(placeSys(s)))}` : 'At another star'}</em></button></div>
  ${sonar(w, l, e.on)}<p class="${e.on ? 'sub' : 'warn'}">${esc(e.why)}</p>${b ? `<div class="row"><div>${esc(called(b))}<em>Being listened to</em></div><span>${Math.round(heardPart(w, b.id) * 100)}%</span></div>` : ''}
  ${l.length ? `<h3>Near us</h3>${l.map((c) => `<${c.go ? `button data-a="${c.go}"` : 'div'} class="row"><i class="dot" style="--c:${HUE[c.kind]}"></i><div>${esc(c.name)}<em>${esc(c.note)}</em></div></${c.go ? 'button' : 'div'}>`).join('')}` : ''}`;
}
const placeSys = (id) => SYSTEMS[id];
// For the page of a place: whether one of them is waiting there, and what has been heard from here.
export const foeLine = (w, id) => (sure(w, id) && posted(w, id) ? `<p class="danger">${mark('bang')} One of ${esc(FOE.short)} is waiting here.</p>` : '');
export const heardRiches = (w, id) => { const r = gleam(w, id), v = heardPart(w, id); return r ? `<span>${icon(fromSpace(r.res))}<em>${esc(cap(nameFor(fromSpace(r.res))))}</em></span>` : `<span>${v ? `${Math.round(v * 100)}%` : '?'}</span>`; };
