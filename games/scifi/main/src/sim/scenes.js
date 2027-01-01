// What is going on in the rooms right now. People get up to things, and rooms left empty
// get up to things by themselves, though at any moment most rooms are quiet. The rows are in
// data/scenes.js. A scene moves on every half hour or so, ends one of several ways, and
// touches the ordinary systems lightly. What needs somebody’s attention is in troubles.js.
import { SCENES } from '../data/scenes.js?v=69adc47630';
import { TROUBLES } from '../data/troubles.js?v=69adc47630';
import { STAR_SYSTEM } from '../data/starsystem.js?v=69adc47630';
import { ARTIFACTS, PLANTS } from '../data/beliefs.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { ROOM, baseOf, shut } from './map.js?v=69adc47630';
import { skill, gainXp } from './crew.js?v=69adc47630';
import { setHazard, hurt, die, use, add } from './systems.js?v=69adc47630';
import { begin } from './activities.js?v=69adc47630';
import { precedent } from './strain.js?v=69adc47630';
import { expose, notice } from './phenomena.js?v=69adc47630';
import { onShift, movementOf } from './decide.js?v=69adc47630';
import { wingAt, wingOf } from './wings.js?v=69adc47630';
import { arrest } from './security.js?v=69adc47630';
import { AREAS } from '../data/ship.js?v=69adc47630';
import { troubleOptions, interveneTrouble } from './troubles.js?v=69adc47630';
import { clamp, chance, int, pick, weighted, shuffle, log, think, alive, byId, lower, DAY } from './util.js?v=69adc47630';

const BY_ID = Object.fromEntries([...SCENES, ...TROUBLES].map((s) => [s.id, s]));
export const sceneData = (s) => BY_ID[s.kind];
export const scenesState = () => ({ scenes: [], sceneSeen: {}, before: {}, quiet: {}, kindAt: -9999 });
export const sceneIn = (w, room) => w.scenes.find((s) => s.room === room) || null;
export const sceneOf = (w, c) => w.scenes.find((s) => !s.result && s.who.includes(c.id)) || null;

// --- words ----------------------------------------------------------------
const FILL = /\{([a-z])\}/g;
export function fill(w, s, text) { return text.replace(FILL, (m, k) => { const i = 'abc'.indexOf(k); return i >= 0 ? byId(w, s.who[i])?.name ?? 'somebody' : s.v[k] ?? m; }); }
// The current step: { text, by } where `by` is whoever says it aloud.
export function sceneStep(w, s, i = s.step) {
  const raw = sceneData(s).steps[i], m = /^([abc]): /.exec(raw);
  return m ? { by: s.who['abc'.indexOf(m[1])], text: fill(w, s, raw.slice(3)) } : { by: null, text: fill(w, s, raw) };
}
export const sceneTitle = (w, s) => fill(w, s, sceneData(s).title);

// --- starting -------------------------------------------------------------
const creature = (w) => w.specimens.filter((x) => !x.escaped && !x.gone);
const awake = (c) => c.act?.phase === 'do' && !c.act.task?.emergency && !['sleep', 'patient', 'sneak', 'meltdown', 'intervene', 'hide', 'ritual', 'attend'].includes(c.act.kind);
const mean = (l, f) => (l.length ? l.reduce((s, c) => s + f(c), 0) / l.length : 0);
function cast(w, d, room, up, down) {
  if (d.people === 0) return [];
  if (d.people === 'z') return down.length ? [pick(w, down)] : null;
  if (up.length < d.people) return null;
  for (let i = 0; i < 6; i++) {
    let p = shuffle(w, up);
    if (d.wing) p = p.filter((c) => wingOf(c) === d.wing);
    if (d.foreign) { const a = p.find((c) => wingOf(c) === d.foreign), b = p.find((c) => wingOf(c) !== d.foreign && c.dept !== 'command'); p = a && b ? [a, b] : []; }
    p = p.slice(0, d.people); if (p.length < d.people) return null;
    if (d.onduty && !p.every((c) => onShift(w, c) && c.act.kind === 'work')) continue;
    if (!d.if || d.if(w, room, p)) return p;
  }
  return null;
}
function start(w, room) {
  const here = alive(w).filter((c) => c.room === room && !sceneOf(w, c)), up = here.filter(awake), down = here.filter((c) => c.act?.kind === 'sleep' && c.act.phase === 'do');
  const list = [];
  for (const d of SCENES) {
    if (d.tone === 'risk' || d.tone === 'row') continue; // these need somebody: see troubles.js
    const own = d.rooms[0] !== '*', exact = d.rooms.includes(room); if (own && !exact && !d.rooms.includes(baseOf(room))) continue;
    if (d.people === 0 ? up.length || down.length : d.people === 'z' ? !down.length : up.length < d.people) continue;
    if (d.needsSpecimen && !creature(w).length) continue;
    if (d.people === 0 && d.if && !d.if(w, room, [])) continue;
    const ago = w.t - (w.sceneSeen[d.id] ?? -1e9);
    let k = (d.weight ?? 2.4) * (own && !exact ? 0.4 : 1) * (ago < DAY ? 0.05 : ago < 3 * DAY ? 0.35 : 1);
    list.push([d, k]);
  }
  while (list.length) {
    const e = weighted(w, list, (x) => x[1]), d = e[0], who = cast(w, d, room, up, down); if (!who) { list.splice(list.indexOf(e), 1); continue; }
    const sp = d.needsSpecimen ? pick(w, creature(w)) : null, v = { n: int(w, 3, 9), w: pick(w, STAR_SYSTEM.bodies).name, x: pick(w, ARTIFACTS) }; if (sp) v.s = sp.name;
    const s = { id: w.nextId++, kind: d.id, room, who: who.map((c) => c.id), v, t: w.t, at: w.t, step: 0, next: w.t + int(w, 26, 44), result: null }; if (sp) s.sp = sp.id;
    w.scenes.push(s); w.sceneSeen[d.id] = w.t; hold(w, s); return s;
  }
  return null;
}
// Whoever is in the middle of something finishes it before moving on.
function hold(w, s) {
  const [a, b] = s.who.map((id) => byId(w, id)), busy = s.who.map((id) => byId(w, id).act).filter((x) => x?.kind === 'work' && x.phase === 'do').map((x) => x.left);
  // Work does not wait for a story, so the story hurries up instead.
  if (busy.length) s.next = Math.min(s.next, w.t + Math.max(14, Math.min(...busy) / (sceneData(s).steps.length - s.step)));
  const span = s.next - w.t + 8;
  for (const c of [a, b, byId(w, s.who[2])]) { if (c?.act?.phase === 'do' && c.act.kind !== 'sleep' && c.act.left < span && c.needs.hunger > 12 && c.needs.thirst > 12) { c.act.total += span - c.act.left; c.act.left = span; } }
  if (b && !a.talk && !b.talk) { a.talk = { with: b.id, topic: 'what they are doing', until: s.next }; b.talk = { with: a.id, topic: 'what they are doing', until: s.next }; }
}

// --- going on -------------------------------------------------------------
const present = (w, s) => s.who.every((id) => { const c = byId(w, id); return c.status !== 'dead' && c.room === s.room && c.act?.phase === 'do' && !c.act.task?.emergency; });
export function scenesStep(w) { // every 5 minutes
  for (const s of w.scenes.filter((x) => !x.hot)) {
    if (w.rooms[s.room].hazard && !s.result) { finish(w, s, 'It was interrupted, by something worse.'); continue; }
    if (s.result) { const empty = !s.who.length, crowd = alive(w).some((c) => c.room === s.room); if (w.t >= s.next || (empty && crowd && w.t - s.at > 10)) { w.scenes.splice(w.scenes.indexOf(s), 1); w.quiet[s.room] = w.t + int(w, 60, 420); } continue; }
    if (!s.who.length && alive(w).some((c) => c.room === s.room && awake(c))) { finish(w, s, 'It stopped as soon as somebody came in.', 6); continue; }
    if (!present(w, s)) { finish(w, s, s.who.some((id) => byId(w, id).status === 'dead') ? 'It will not be finished now.' : `It broke off there. ${byId(w, s.who.find((id) => byId(w, id).room !== s.room) ?? s.who[0]).name} was needed elsewhere.`, 8); continue; }
    if (w.t < s.next) continue;
    if (s.step < sceneData(s).steps.length - 1) { s.step++; s.at = w.t; s.next = w.t + int(w, 26, 44); hold(w, s); } else resolve(w, s);
  }
  for (const r in ROOM) if (!shut(r) && !sceneIn(w, r) && !w.rooms[r].hazard && !((w.quiet[r] ??= w.t + int(w, 0, 360) - 90) > w.t)) start(w, r);
}
export function finish(w, s, text, linger = 22) {
  s.result = text; s.at = w.t; s.next = w.t + linger; const b = (w.before[s.room] ||= []);
  b.unshift({ t: w.t, title: sceneTitle(w, s), text }); if (b.length > 3) b.pop(); if (s.said && (!s.help || (!s.help.self && s.help.at == null))) log(w, 'command', text, { room: s.room, chars: s.who, sev: 1, mine: true, why: `${sceneTitle(w, s)}. You had a say in it.` });
}
// How likely each ending is: skill and calm help, strain hurts, and so does being hurried.
export const BAD = 0.32;
function odds(w, s) {
  const d = sceneData(s), p = s.who.map((id) => byId(w, id)), xp = d.ends.find((e) => e[2]?.xp)?.[2].xp[0];
  const sk = p.length ? Math.max(...p.map((c) => (xp ? skill(c, xp) : c.attrs.Intelligence * 0.6))) : 8, st = mean(p, (c) => c.psych.stress);
  const bad = BAD * clamp(1.6 - sk / 13, 0.5, 1.6) * (0.7 + st / 80) * (s.bad ?? 1) * (w.safetyUntil > w.t ? 0.5 : 1) * (w.labs.reckless > w.t ? 1.6 : 1);
  return d.ends.map((e) => Math.max(0.001, e[0] * (e[3] === 'bad' ? (d.tone === 'risk' || d.people === 0 ? bad : 1) : e[3] === 'good' ? (s.good ?? 1) : 1)));
}
function resolve(w, s) {
  const d = sceneData(s), k = odds(w, s), e = weighted(w, d.ends.map((x, i) => [x, k[i]]), (x) => x[1])[0]; s.ended = e[3] || 'so';
  finish(w, s, fill(w, s, e[1])); apply(w, s, e[2] || {});
}

// --- effects --------------------------------------------------------------
export function apply(w, s, f) {
  const p = s.who.map((id) => byId(w, id)), [a, b] = p, r = w.rooms[s.room], room = ROOM[s.room], all = (g) => p.forEach(g), sp = s.sp != null && w.specimens[s.sp];
  const machines = () => room.equip.map((e) => w.equip[e.id]).filter((e, i) => EQUIPMENT[room.equip[i].type].machine && !e.broken && !e.off);
  if (f.fun) all((c) => { c.needs.recreation = clamp(c.needs.recreation + f.fun * 0.6, 0, 100); c.psych.boredom = clamp(c.psych.boredom - f.fun * 0.45, 0, 100); });
  if (f.stress) all((c) => { c.psych.stress = clamp(c.psych.stress + f.stress, 0, 100); });
  if (f.rest) all((c) => { c.needs.rest = clamp(c.needs.rest + f.rest, 0, 100); });
  if (f.food) all((c) => { c.needs.hunger = clamp(c.needs.hunger + 15, 0, 100); });
  if (f.fulfil) all((c) => { c.needs.fulfillment = clamp(c.needs.fulfillment + f.fulfil, 0, 100); });
  if (f.loyal) all((c) => { c.psych.loyalty = clamp(c.psych.loyalty + f.loyal, 0, 100); });
  if (f.aff) for (const x of p) for (const y of p) if (x !== y) { const q = x.rel[y.id]; q.aff = clamp(q.aff + f.aff, -100, 100); q.fam = Math.min(100, q.fam + 4); }
  if (f.mood) think(w, a, ...f.mood); if (f.moodB) think(w, b, ...f.moodB);
  if (f.hurt) hurt(w, a, Math.min(f.hurt, Math.max(0, a.needs.health - 8)), 'hurt doing something inadvisable');
  if (f.xp) gainXp(a, f.xp[0], f.xp[1], 2);
  if (f.teach) { const k = Object.keys(a.skills).sort((x, y) => (a.skills[y] - b.skills[y]) - (a.skills[x] - b.skills[x]))[0]; gainXp(b, k, 200, 2); }
  if (f.dirt) r.dirt = clamp(r.dirt + f.dirt, 0, 100);
  if (f.res) for (const k in f.res) f.res[k] > 0 ? add(w, k, f.res[k]) : use(w, k, -f.res[k]);
  if (f.wear) { const m = machines(); if (m.length) { const e = pick(w, m); e.cond = Math.max(4, e.cond - f.wear); } }
  if (f.fix) { const m = machines().sort((x, y) => x.cond - y.cond)[0]; if (m) m.cond = Math.min(100, m.cond + f.fix); }
  if (f.grow) for (const e of machines().slice(0, 4)) if (e.health != null) { e.health = clamp(e.health + f.grow, 5, 100); }
  if (f.hull) w.hull = clamp(w.hull + f.hull, 0, 100);
  if (f.wards) w.wards = clamp(w.wards + f.wards, 0, 100);
  if (f.reactor && w.reactor.online) { w.reactor.stability = clamp(w.reactor.stability + f.reactor, 4, 100); if (f.reactor > 0) w.reactor.attention = clamp(w.reactor.attention + f.reactor, 0, 100); }
  if (f.attn) w.attention[f.attn[0]] = clamp((w.attention[f.attn[0]] || 0) + f.attn[1], 0, 100);
  if (f.calm && sp) sp.agitation = clamp(sp.agitation - f.calm, 0, 100);
  if (f.free && sp && !sp.escaped) { sp.escaped = true; sp.agitation = 40; log(w, 'odd', `${sp.name} is out. ${a.name} only wanted a better look.`, { chars: [a.id], room: s.room, sev: 3, why: 'Two clamps would have been enough.' }); }
  if (f.pride) { const k = wingAt(s.room); if (k) w.wings[k].pride = clamp(w.wings[k].pride + f.pride * 0.4, 0, 100); }
  if (f.heat) w.labs.heat = clamp(w.labs.heat + f.heat, 0, 100);
  if (f.point) { w.labs[f.point]++; w.labs.heat = clamp(w.labs.heat + 1.5, 0, 100); }
  if (f.awe) all((c) => { const q = f.awe[0] === 'specimen' && sp ? w.phenomena.find((x) => x.creature === sp.id) : w.phenomena.filter((x) => x.type === f.awe[0]).sort((x, y) => (c.awe[y.id] || 0) - (c.awe[x.id] || 0) || y.fame - x.fame)[0]; if (q) expose(w, c, q, f.awe[1], `Something small happened in the ${room.name}`); });
  if (f.plant) { const n = `the ${pick(w, PLANTS.adj)} ${pick(w, PLANTS.noun)}`; notice(w, 'plant', n, s.room, { quiet: true, strange: 1 }); }
  if (f.conv && b) { const m = movementOf(w, a); if (m) b.conv[m.id] = clamp((b.conv[m.id] || 0) + f.conv, 0, 100); }
  if (f.log) log(w, 'ship', f.log, { chars: s.who, room: s.room, sev: 2, why: a ? `${a.name} was doing something at the time.` : '' });
  if (f.oxygen) w.res.oxygen = clamp(w.res.oxygen + f.oxygen, 30, 100);
  if (f.hoard) for (const k in f.hoard) w.wings.cargo.hoard[k] = Math.min(200, w.wings.cargo.hoard[k] + f.hoard[k]);
  if (f.authority) w.authority = clamp(w.authority + f.authority, 0, 100);
  // Things that happen to everybody.
  if (f.ship || f.crew || f.gloom) for (const c of alive(w)) { c.psych.stress = clamp(c.psych.stress + (f.ship || 0) * 0.45, 0, 100); c.psych.loyalty = clamp(c.psych.loyalty + (f.crew || 0) * 0.5, 0, 100); if (f.gloom) think(w, c, f.gloom[0], f.gloom[1] * 0.55, f.gloom[2] * 0.6); }
  const wound = (c, n, how) => c && c.status !== 'dead' && hurt(w, c, Math.min(n, Math.max(0, c.needs.health - 6)), how);
  if (f.maim) wound(a, f.maim, 'badly hurt, with nobody there to help'); if (f.maimB) wound(b, f.maimB, 'badly hurt, with nobody there to help'); if (f.hurtB) wound(b, f.hurtB, 'hurt, and not looked after');
  if (f.sick) for (const c of shuffle(w, alive(w)).slice(0, f.sick)) { wound(c, int(w, 7, 16), 'taken ill'); think(w, c, 'Too ill to think', -7, 36); }
  if (f.breaks) for (const m of shuffle(w, f.breaks > 1 && sceneData(s)?.area ? AREAS[sceneData(s).area].rooms.flatMap((id) => ROOM[id].equip.filter((e) => EQUIPMENT[e.type].machine).map((e) => w.equip[e.id])).filter((e) => !e.broken && !e.off) : machines()).slice(0, f.breaks)) { m.broken = true; m.cond = Math.min(m.cond, 12); m.faults++; }
  if (f.low) a.low = { until: w.t + f.low[1] * 60, why: f.low[0] };
  if (f.snap && a.status === 'ok') begin(w, a, { kind: 'meltdown', label: 'Throwing things', room: s.room, score: 99, payload: {} });
  if (f.feud) for (let i = 0; i < f.feud; i++) { const [x, y] = shuffle(w, alive(w)); if (!y) break; for (const [m, n] of [[x, y], [y, x]]) { m.rel[n.id].aff = clamp(m.rel[n.id].aff - 28, -100, 100); m.rel[n.id].fam = Math.min(100, m.rel[n.id].fam + 10); } }
  if (f.harsh) precedent(w, 'harsh', 'brute', 'Security used the stick, and nobody stopped it.', 3, 14);
  if (f.cult) { const q = w.phenomena.filter((x) => x.type === f.cult).sort((x, y) => y.fame - x.fame)[0]; if (q) { q.fame += 12; for (const c of alive(w)) expose(w, c, q, c === a ? 45 : p.includes(c) ? 25 : 5, 'They heard what happened at the core'); if (f.convert) for (const m of w.movements) if (!m.ended && m.subject === q.id) for (const c of p) c.conv[m.id] = clamp((c.conv[m.id] || 0) + 45, 0, 100); } }
  if (f.craft) for (const c of w.craft) if (!c.flight) c.cond = clamp(c.cond + f.craft, 5, 100);
  if (f.kill && b.status !== 'dead') { w.killer = a.id; die(w, b, 'murdered in the night'); }
  if (f.jail) { const cop = alive(w).find((c) => c.dept === 'security' && c.status === 'ok' && c !== a) || alive(w).find((c) => c.status === 'ok' && c !== a); if (cop && a.status === 'ok') arrest(w, cop, a, 'murder', 'the murder aboard'); w.killer = null; }
  if (f.hazards) for (const [r2, type, sev, text] of f.hazards) setHazard(w, r2, type, sev, text, { chars: s.who, why: `${sceneTitle(w, s)}. Nobody was sent.` });
  if (f.hazard && w.t > 360 + 720) setHazard(w, s.room, f.hazard[0], f.hazard[1], f.hazard[2], { chars: s.who, why: a ? `${p.map((c) => c.name).join(' and ')}: ${lower(sceneTitle(w, s))}. ${s.help ? 'Help had been offered, and it was the wrong help.' : 'Nobody was sent.'}` : 'It had been left running, with nobody there.' });
}

// --- putting a word in ----------------------------------------------------
const helper = (w, s, skills) => { let best = null; for (const c of alive(w)) if (c.status === 'ok' && c.needs.health > 40 && !s.who.includes(c.id) && !['sleep', 'patient', 'attend'].includes(c.act?.kind) && !c.act?.task?.emergency && !sceneOf(w, c)) { const v = Math.max(...skills.map((k) => skill(c, k))) - (c.room === s.room ? -3 : 0); if (!best || v > best.v) best = { c, v }; } return best?.c; };
export function sceneOptions(w, s) {
  if (s.hot) return troubleOptions(w, s); if (s.result || s.said) return [];
  const d = sceneData(s), o = [];
  if (!s.who.length) { const e = helper(w, s, ['Investigation', 'Observation', 'Intuition']); if (e) o.push({ key: 'look', label: `Send ${e.name} to have a look`, hint: 'It may be nothing.', who: e.id }); } else if (d.people !== 'z') {
    if (w.t - w.kindAt > 180) o.push({ key: 'kind', label: 'Send them a kind word', hint: 'Lifts their spirits. It means less if you do it often.' });
    if (d.tone !== 'work' && s.who.some((id) => onShift(w, byId(w, id)))) o.push({ key: 'stop', label: 'Tell them to get back to work', hint: 'They will, without enthusiasm.' });
  }
  return o;
}
export function interveneScene(w, id, key) {
  const s = w.scenes.find((x) => x.id === +id); if (s?.hot) return interveneTrouble(w, s, key);
  const o = s && sceneOptions(w, s).find((x) => x.key === key); if (!o) return;
  const p = s.who.map((x) => byId(w, x)), e = o.who != null && byId(w, o.who); s.said = o.label;
  if (e) { begin(w, e, { kind: 'attend', label: 'Having a look', room: s.room, score: 60, payload: {} }); e.mind = { t: w.t, note: 'You asked them to', chosen: e.act.label, options: [] }; s.bad = 0; }
  if (key === 'stop') { for (const c of p) { think(w, c, 'Told to stop', -4, 18); c.psych.boredom = clamp(c.psych.boredom + 6, 0, 100); } w.authority = clamp(w.authority - 1, 0, 100); finish(w, s, 'You had a word. They have gone back to work, and are doing it at you.'); }
  if (key === 'kind') { w.kindAt = w.t; for (const c of p) { think(w, c, 'A kind word from the commander', 6, 30); c.psych.loyalty = clamp(c.psych.loyalty + 1.5, 0, 100); c.psych.stress = clamp(c.psych.stress - 3, 0, 100); } }
}
