// How each of the tasks on the commander's list is getting on, for whoever wants to look. Changes nothing.
//   { state, text, short, who, part, lines, at }
// lines: what it is made up of, when that is more than one thing (see linesOf in attention.js).
// state: 'busy' (somebody is at it), 'going' (somebody is on the way), 'wait' (nobody yet), 'stuck' (passed over until
// something turns up), or how it ended. short: what it is waiting for. at: where to look, { room, equip, craft, site or wing }.
import { PRODUCTS } from '../data/products.js?v=e953a77607';
import { RES_NAMES } from '../data/materials.js?v=e953a77607';
import { GEAR } from '../data/gear.js?v=e953a77607';
import { KINDS } from '../data/missions.js?v=e953a77607';
import { ROOM, shut, barred } from './map.js?v=e953a77607';
import { lacking, placeOf, itemOf, able, MOST as ORDERS } from './queue.js?v=e953a77607';
import { linesOf, refOf, sees, shareOf, single, left, eyeOn, wants, MARK, HULL, SOUND } from './attention.js?v=e953a77607';
import { whyNot } from './relief.js?v=e953a77607';
import { equipName } from './systems.js?v=e953a77607';
import { PROJECTS, titleOf, stageOf, share, active, keyTo, gateOf } from './restore.js?v=e953a77607';
import { status, placeName, tripById, along } from './missions.js?v=e953a77607';
import { orbitName } from './orbit.js?v=e953a77607';
import { scanPart, scanHours } from './scans.js?v=e953a77607';
import { scanPart as tracePart, scanLeft as traceLeft, partyPart, partyLeft, partySays } from './digs.js?v=e953a77607';
import { SCANS } from '../data/ancients.js?v=e953a77607';
import { spoolLeft, spoolPart, stageOfJump } from './travel.js?v=e953a77607';
import { SYSTEMS } from '../data/starsystem.js?v=e953a77607';
import { alive, cap, clamp } from './util.js?v=e953a77607';

const plain = (n, k) => `${n} ${n === 1 ? RES_NAMES[k].replace(/(?<!a)s$/, '') : RES_NAMES[k]}`;
export const andList = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '');
// What it is, in a few words. Kept short, since it is a line in a list.
export function jobTitle(w, j) {
  if (j.kind === 'make') return `Make ${plain(j.n, j.item)}`;
  if (j.kind === 'gear') return `Make a ${GEAR[j.item].name.toLowerCase()}`;
  if (j.kind === 'attend' && j.task != null) return j.label || 'A piece of work'; if (j.kind === 'attend' && j.only) return `${ROOM[j.room].name}: ${j.only === 'fix' ? 'repairs' : 'jobs'}`;
  if (j.kind === 'attend') return j.equip != null ? `${j.broken ? 'Repair' : 'Service'} ${equipName(w, j.equip)}` : j.craft != null ? `Overhaul ${w.craft[j.craft].name}` : `See to the ${ROOM[j.room].name}`;
  if (j.kind === 'flight') { const t = tripById(j.trip); return `${KINDS[t.kind]}: ${cap(placeName(t.site))}`; }
  if (j.kind === 'probe') return `Probe ${placeName(j.site)}`;
  if (j.kind === 'scan') return `Scan ${SYSTEMS[j.star].name.replace(/^The /, 'the ')}`;
  if (j.kind === 'jump') return `Jump to ${SYSTEMS[j.star].star.name.replace(/^The /, 'the ')}`;
  if (j.kind === 'orbit' && j.fetch != null) return `Fetch ${w.craft[j.fetch].name}`; if (j.kind === 'orbit') return `Move to ${orbitName(j.to)}`;
  if (j.kind === 'trace') return `${SCANS[j.k].short} of ${placeName(j.site)}`; if (j.kind === 'dig') return `Dig on ${placeName(j.site)}`;
  return cap(titleOf(w, j.ref));
}
const whereOf = (w, j) => {
  if (j.kind === 'make') return { room: placeOf(j.item) }; if (j.kind === 'gear') return { room: 'workshop' };
  if (j.kind === 'attend') return j.equip != null ? { equip: j.equip } : j.craft != null ? { craft: j.craft } : { room: j.room };
  if (j.kind === 'flight') { const id = j.ref[0] === 'c' ? +j.ref.slice(1) : null, f = id != null && w.craft[id].flight; return f && f.phase !== 'prep' ? { flying: id } : id != null ? { craft: id } : { room: 'hangar' }; }
  if (j.kind === 'probe') return { site: j.site }; if (j.kind === 'trace' || j.kind === 'dig') return { site: j.site, ruins: true }; if (j.kind === 'scan' || j.kind === 'jump') return { star: j.star }; if (j.kind === 'orbit') return { site: j.to === 'star' ? 'ship' : j.to };
  const p = PROJECTS[j.ref]; return p.kind === 'wing' || p.kind === 'annex' ? { wing: j.ref } : p.kind === 'craft' ? { craft: p.craft } : { room: p.room };
};
// Everybody at it, and everybody on the way to it, people and machines.
function hands(w, mine) {
  const l = alive(w).filter((c) => c.act?.task && mine(c.act.task)), at = l.filter((c) => c.act.phase === 'do'), robots = w.hands.filter((h) => h.task && mine(h.task));
  return { who: l.map((c) => c.id), at: at.length + robots.length, coming: l.length - at.length, first: (at[0] || l[0])?.name.split(' ')[0] || robots[0]?.name };
}
const NOBODY = (w, since) => { const h = Math.floor((w.t - since) / 60); return h < 3 ? 'Waiting for a pair of hands.' : `Nobody has been free for it yet. It has been ${h} hours.`; };
function people(w, h, since) {
  return h.at ? { state: 'busy', text: h.at > 1 ? `${h.at} are at it now.` : `${h.first} is at it now.` } : h.coming ? { state: 'going', text: `${h.first} is on the way.` } : { state: 'wait', text: NOBODY(w, since) };
}
export function jobState(w, j) {
  const base = { short: [], who: [], part: null, lines: [], at: whereOf(w, j) };
  if (j.end) return { ...base, state: j.end, text: j.note || (j.end === 'done' ? 'Done.' : 'It could not be done.'), part: j.end === 'done' ? 1 : null };
  const say = (h, part, since = j.t) => ({ ...base, who: h.who, part, ...people(w, h, since) });
  if (j.kind === 'make') {
    const x = w.extra.find((q) => q.id === j.ref); if (!x) return { ...base, state: 'wait', text: '' }; const d = PRODUCTS[j.item], n = Math.max(0, Math.floor(x.n - x.left)), short = lacking(w, d.of), h = hands(w, (t) => t.type === d.work && itemOf(t) === j.item), so = n ? `${n} of ${x.n} made. ` : '';
    if (!h.who.length && !able(j.item)) return { ...base, state: 'stuck', text: 'There is nowhere to make it.' };
    if (!h.who.length && short.length) return { ...base, state: 'stuck', short, part: n / x.n, text: `${so}Waiting for ${andList(short.map((k) => RES_NAMES[k]))}.` };
    const r = say(h, n / x.n); return { ...r, text: so + r.text };
  }
  if (j.kind === 'gear') {
    const b = w.bench.find((q) => q.n === j.ref); if (!b) return { ...base, state: 'wait', text: '' }; const d = GEAR[b.id], short = b.paid ? [] : lacking(w, d.make), h = hands(w, (t) => t.type === 'craft' && t.target === 'g' + b.n);
    if (short.length && !h.who.length) return { ...base, state: 'stuck', short, text: `Waiting for ${andList(short.map((k) => RES_NAMES[k]))}.` }; const next = w.bench.indexOf(b) > 0 && !h.who.length; return next ? { ...base, state: 'wait', part: b.done / d.work, text: 'There is something else on the bench before it.' } : say(h, b.done / d.work);
  }
  if (j.kind === 'attend') {
    const e = w.eyes.find((q) => refOf(q) === j.ref); if (!e) return { ...base, state: 'wait', text: '' };
    const lines = linesOf(w, e), n = left(e).length, all = lines.filter((x) => x.state !== 'off').length, h = hands(w, (t) => sees(e, t)), so = all > 1 ? `${all - n} of ${all} done. ` : '', part = shareOf(w, e), more = { part, lines: single(e) ? [] : lines };
    if (e.stuck) return { ...base, ...more, state: 'stuck', short: lines.some((x) => x.lack) ? [] : ['parts'], text: `${so}${lines.find((x) => x.lack) ? `It needs a ${lines.find((x) => x.lack).lack}, and there is none aboard. Give somebody the job, or cross it out.` : 'Waiting for spare parts.'}` }; if (e.on === false && !h.who.length) return { ...base, ...more, state: 'wait', text: `${so}It is in line, after the others.` };
    const r = say(h, part); return { ...r, ...more, text: so + r.text };
  }
  if (j.kind === 'flight') {
    const t = tripById(j.trip); if (j.ref[0] === 's') { const s = w.sorties.find((q) => 's' + q.id === j.ref); return { ...base, state: s?.why ? 'stuck' : 'wait', text: s?.why || 'Leaving as soon as it can.', short: s?.why && /fuel/i.test(s.why) ? ['fuel'] : [] }; }
    const c = w.craft[+j.ref.slice(1)], f = c.flight; if (!f) return { ...base, state: 'wait', text: '' }; const h = Math.max(1, Math.round((f.until - w.t) / 60)), out = f.out || t.out, all = out * 2 + t.there, k = f.phase === 'out' ? along(w, c) * out : f.phase === 'back' ? all - along(w, c) * out : out;
    return { ...base, who: f.who, state: f.phase === 'prep' ? 'going' : f.phase === 'lost' ? 'stuck' : 'busy', part: f.phase === 'prep' ? 0 : clamp(k / all, 0, 1), text: `${status(w, c)}.${['out', 'back'].includes(f.phase) ? ` ${h} ${h === 1 ? 'hour' : 'hours'} to go.` : ''}` };
  }
  if (j.kind === 'probe') { const p = w.probes.find((q) => q.id === j.ref); if (!p) return { ...base, state: 'wait', text: '' }; const h = Math.max(1, Math.round((p.until - w.t) / 60)); return { ...base, state: 'busy', part: (w.t - p.t) / (p.until - p.t), text: `On its way. ${h} ${h === 1 ? 'hour' : 'hours'} to go.` }; }
  if (j.kind === 'scan') { const h = scanHours(w, j.star), part = scanPart(w, j.star); return w.scan.why ? { ...base, state: 'stuck', part, text: `${w.scan.why}.` } : { ...base, state: 'busy', part, text: `The telescope is on it. ${h} ${h === 1 ? 'hour' : 'hours'} to go.` }; }
  if (j.kind === 'jump') { const h = spoolLeft(w), s = w.spool; return !s ? { ...base, state: 'wait', text: '' } : s.why ? { ...base, state: 'stuck', part: spoolPart(w), text: `${s.why}.` } : { ...base, state: 'busy', part: spoolPart(w), text: `${stageOfJump(w).name}. ${h} ${h === 1 ? 'hour' : 'hours'} to go.` }; }
  if (j.kind === 'orbit') { const g = w.orbit.going; if (!g) return { ...base, state: 'stuck', text: 'Waiting for every craft to come home.' }; const h = Math.max(1, Math.round((g.until - w.t) / 60)); return { ...base, state: 'busy', part: (w.t - g.t) / (g.until - g.t), text: `Under way. ${h} ${h === 1 ? 'hour' : 'hours'} to go.` }; }
  if (j.kind === 'trace') { const h = traceLeft(w); return { ...base, state: 'busy', part: tracePart(w), text: `${SCANS[j.k].name}. ${h} ${h === 1 ? 'hour' : 'hours'} to go.` }; }
  if (j.kind === 'dig') { const p = w.digs.party; if (!p) return { ...base, state: 'wait', text: '' }; const h = Math.max(1, Math.round(partyLeft(w))); return { ...base, who: p.who, state: p.phase === 'meet' ? 'stuck' : 'busy', part: partyPart(w), text: p.phase === 'meet' ? 'They have met somebody, and want to know what to do.' : `${partySays(w)}. About ${h} ${h === 1 ? 'hour' : 'hours'} to go.` }; }
  const a = active(w, j.ref); if (!a) return { ...base, state: 'wait', text: '' }; const s = stageOf(a), h = hands(w, (t) => t.type === 'restore' && t.target === j.ref), of = `${s.name}. `;
  if (a.rest) return { ...base, state: 'wait', part: share(a), text: `${of}Left for now.` };
  if (a.wait) return { ...base, state: 'stuck', part: share(a), text: of + a.wait, short: Object.keys(s.cost).filter((k) => s.cost[k] - (a.got?.[k] || 0) > 0.01) };
  const r = say(h, share(a), w.t); return { ...r, text: of + r.text };
}
// In the commander's own order (see priority.js), and after that whatever is over, the latest first.
export const away = (j) => !j.end && (j.kind === 'probe' || j.kind === 'trace' || j.kind === 'dig' || j.kind === 'scan' || j.kind === 'jump' || j.kind === 'orbit' || (j.kind === 'flight' && j.ref[0] !== 's')); // already gone: nobody can hurry it
export const jobList = (w) => w.jobs.filter((j) => j.end !== 'dropped').map((j) => ({ j, title: jobTitle(w, j), ...jobState(w, j) })).sort((a, b) => !!a.j.end - !!b.j.end || (a.j.end ? b.j.at - a.j.at || a.j.id - b.j.id : 0));

// Why something that was asked for has not been taken on at all, or null.
export function refused(w, name, a) {
  if (name === 'make') {
    if (barred(a.item)) { const p = keyTo(a.item); return { text: `Nobody aboard can make ${RES_NAMES[a.item]} yet.${p ? ` It takes ${p.kind === 'wing' ? `the ${p.name.replace(/^The /, '')}` : p.name.replace(/^[A-Z]/, (x) => x.toLowerCase())}.` : ''}`, go: p?.id }; }
    if (shut(placeOf(a.item))) return { text: 'The room for that is still shut.' }; if (w.extra.filter((x) => !x.self).length >= ORDERS) return { text: 'That is as many orders as they can keep track of.' };
  }
  if (name === 'relief') { const text = whyNot(w, w.crew[a.id], a.kind); if (text) return { text }; }
  if (name === 'attend' && a.task === HULL.task && !eyeOn(w, a) && w.hull >= SOUND) return { text: 'The hull is sound.' };
  if (name === 'attend' && a.room && a.task == null && !eyeOn(w, a) && !shut(a.room) && !wants(w, a.room, a.only).length) return { text: a.only === 'do' ? `Nothing in the ${ROOM[a.room].name} needs doing.` : `Nothing in the ${ROOM[a.room].name} is under ${MARK}%. If one thing in it bothers you, tap that.` };
  return null;
}
