// Taking a derelict back. `w.sealed` is the parts of it that nobody can get into, `w.locked` what nobody
// can make or keep yet, and `w.restore` everything else about the job:
//   dark    0 to 100: how far the place has got away from everybody (see dark.js)
//   active  [{ id, stage, done, paid, wait, t }]   built, opened: ids, in the order that they were done
//   deeds   { id: when }                           sleepers: who is still in the drawers
// What there is to do is in data/restore.js. None of this exists on a ship that began whole, except that two sorts of
// work are the same on any ship, and are kept in `w.digs`: fitting out the Xenoarchaeology wing, and what comes of it.
import { note, finish, made } from './jobs.js?v=69adc47630';
import { WINGS_SHUT, WRECKS, UPGRADES, FROZEN, LOCKED, WITH_WING, DEEDS, DREADS, CARRIES } from '../data/restore.js?v=69adc47630';
import { BETTER, WAKES, BENCHED, kindsOf } from '../data/improvements.js?v=69adc47630';
import { WING as DIGS, OLD_WORKS, ANCIENTS, STEPS } from '../data/ancients.js?v=69adc47630';
import { openLab, knows } from './digs.js?v=69adc47630';
import { SHIP, AREAS } from '../data/ship.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { SPECIMENS, ARTIFACTS } from '../data/beliefs.js?v=69adc47630';
import { RES_NAMES } from '../data/materials.js?v=69adc47630';
import { PRODUCTS } from '../data/products.js?v=69adc47630';
import { TRADES, GRADES } from '../data/practice.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS, board, barred, shut, lit, unsealed, wingAt, walkable, roomDistance } from './map.js?v=69adc47630';
import { use, add, setHazard } from './systems.js?v=69adc47630';
import { replant } from './work.js?v=69adc47630';
import { stow } from './stores.js?v=69adc47630';
import { grade, bestAt } from './practice.js?v=69adc47630';
import { notice } from './phenomena.js?v=69adc47630';
import { woe } from './settings.js?v=69adc47630';
import { cap, chance, clamp, int, log, pick, range, show, think, alive, DAY } from './util.js?v=69adc47630';

const EYES_ = ['Scavenging', 'Mechanical Engineering', 'Electrical Engineering'], lower = (s) => s.replace(/^The /, 'the ');
export const PROJECTS = {};
for (const k in WINGS_SHUT) PROJECTS[k] = { id: k, kind: 'wing', ...WINGS_SHUT[k] };
for (const k in WRECKS) PROJECTS[k] = { id: k, kind: 'craft', room: 'hangar', ...WRECKS[k] };
for (const k in UPGRADES) PROJECTS[k] = { id: k, kind: 'upgrade', ...UPGRADES[k] };
const THAW = ['Life Support Engineering', 'Mechanical Engineering', 'Observation', 'Endurance'];
for (const k in FROZEN) PROJECTS['thaw-' + k] = { id: 'thaw-' + k, kind: 'thaw', room: k, needs: [], say: FROZEN[k].say, gives: ['One more room, just as it was left'], stages: [['Warm the door', 'A lamp on each hinge, and nobody is to lean on it.', 1, { parts: 4 }, THAW], ['Let it thaw', 'One degree an hour. Somebody has to sit there and mop.', 2, {}, THAW, { hands: 2 }]] };
PROJECTS.digs = { id: 'digs', kind: 'annex', ...DIGS }; for (const k in OLD_WORKS) PROJECTS[k] = { id: k, kind: 'ancient', ...OLD_WORKS[k] };
for (const k in BETTER) PROJECTS[k] = Object.defineProperties({ id: k, kind: 'better' }, Object.getOwnPropertyDescriptors(BETTER[k])); // some of them are in a different room on a different ship
export const ours = (id) => ['annex', 'ancient', 'better'].includes(PROJECTS[id].kind), works = (w) => [...(w.restore?.active || []), ...w.digs.works]; // everything that is under way
export const frozen = (w, id) => !!w.frozen?.includes(id);
export const nameOf = (w, id) => { const p = PROJECTS[id]; return p.kind === 'craft' ? cap(w.craft[p.craft].name) : p.kind === 'thaw' ? ROOM[p.room].name : p.name; };
export const titleOf = (w, id) => { const p = PROJECTS[id], n = lower(nameOf(w, id)); return p.kind === 'annex' ? `Fitting out the ${n.replace(/^x/, 'X')}` : p.kind === 'wing' ? `Opening ${/^the /.test(n) ? n : 'the ' + n}` : p.kind === 'craft' ? `Rebuilding ${n}` : p.kind === 'thaw' ? `Thawing the ${n}` : p.final ? n : n.replace(/^[A-Z]/, (x) => x.toLowerCase()); };

// Whatever they are made of has to be something that we can make, or keep. Some of that waits for a part of the derelict to be put
// right, and some of it, on any ship, for a bench in the workshop.
const benchOf = (r) => Object.keys(BETTER).find((k) => BETTER[k].unlock?.includes(r)), inside = (r) => [r, ...Object.keys(PRODUCTS[r]?.fine ? PRODUCTS[r].of : {})];
for (const k in { ...OLD_WORKS, ...BETTER }) {
  const all = [...new Set(PROJECTS[k].stages.flatMap((s) => Object.keys(s[3])).flatMap(inside))], had = PROJECTS[k].needs;
  PROJECTS[k].needs = [...had, ...[...new Set(all.filter((r) => BENCHED.includes(r)).map(benchOf))].filter((u) => u !== k && !had.some(([, x]) => x === u)).map((u) => ['bench', u]), ...[...new Set(all.filter((r) => LOCKED.includes(r)).map((r) => Object.keys(UPGRADES).find((u) => UPGRADES[u].unlock?.includes(r))))].map((u) => ['built', u])];
}

// Which piece of work would let something be made, or kept: { id, wing }, or null.
export const keyTo = (item) => { const id = Object.keys(WITH_WING).find((k) => WITH_WING[k].includes(item)) || Object.keys(PROJECTS).find((k) => PROJECTS[k].unlock?.includes(item)); return id ? PROJECTS[id] : null; };
export const restoreState = () => (SHIP.restore ? { sealed: SHIP.sealed.slice(), locked: [...LOCKED, ...BENCHED], restore: { engines: true, feeds: true, dark: 46, active: [], built: [], opened: [], deeds: {}, sleepers: [], dreadNext: 360 + 7 * 60, won: null } } : { locked: [...BENCHED] });

// The first morning. Hardly anything works, and there is hardly anything to mend it with.
const FIRST = { crops: 14, food: 120, meals: 14, water: 420, grey: 60, battery: 420, fuel: 330, parts: 68, medical: 12, waste: 70, oxygen: 88, iron: 34, copper: 20, silicon: 14, titanium: 0, carbon: 14, rare: 5, silver: 0, platinum: 0, diamond: 0, wire: 9, circuit: 6, bearing: 8, seal: 9, plate: 2, motor: 4, probe: 1, probe2: 0, probe3: 0, greens: 10, nutri: 8, meat: 4, garden: 4, roast: 0, fine: 0, hydrogen: 0, lox: 14, nitrogen: 0, argon: 0, xenon: 0, lithium: 10, gas: 5, salt: 12, tablet: 12, scrub: 12, feed: 6, foam: 4, nickel: 0, aluminium: 0, helium: 0, phosphorus: 0, sulphur: 0, chlorine: 0 };
const TIRED = { core: 40, coolant: 46, purifier: 44, atmos: 46, ramscoop: 34, press: 40, stove: 42, helm: 44, mainengine: 62 };
export function settleIn(w) {
  for (const k in FIRST) w.res[k] = FIRST[k];
  w.crates = 0; w.hull = 78; w.wards = 44; w.reactor.stability = 66; w.reactor.attention = 45; for (const k in w.attention) w.attention[k] = 30;
  const seen = {};
  for (const s of EQUIP_SPOTS) {
    const e = w.equip[s.id]; if (!EQUIPMENT[s.type].machine || e.off) continue; const n = (seen[s.type] = (seen[s.type] || 0) + 1);
    if (!s.outside && shut(s.room)) { e.cond = 100; continue; } // nobody is counting those yet
    e.cond = clamp((TIRED[s.type] || 44) + range(w, -10, 14), 12, 70); if (s.type === 'tray') { e.health = range(w, 30, 62); e.growth = range(w, 5, 70); }
    // One of everything that there are two of, and a good many of the rest.
    if (['coolant', 'purifier', 'atmos', 'press', 'stove', 'drive', 'lathe'].includes(s.type) ? n === 2 : s.type === 'tray' ? n % 3 === 0 : s.type !== 'core' && s.type !== 'mainengine' && chance(w, 0.2)) { e.broken = true; e.cond = Math.min(e.cond, 14); e.faults = 1; }
  }
  for (const r of lit()) { w.rooms[r.id].dirt = range(w, 24, 62); w.rooms[r.id].clutter = 20 + (r.id.length * 11) % 35; }
  w.craft.forEach((c, i) => { c.cond = i ? 5 : 71; if (i) c.wreck = true; });
  w.rota = [{ trip: 'rosary-mine', every: 3, next: 900, last: null, why: null, told: 0 }, { trip: 'auntie-scoop', every: 3, next: 900 + 1.5 * DAY, last: null, why: null, told: 0 }];
  Object.assign(w.deptPriority, { engineering: 2, flight: 1 }); for (const c of w.crew) { c.psych.stress = clamp(c.psych.stress + 8, 0, 60); think(w, c, 'We are really going to live here', c.drives.curiosity > 0.5 ? 5 : -5, 60); }
  log(w, 'command', 'You have opened the door of the Cold Lantern, and there was air behind it.', { sev: 3, room: 'hangar', why: 'Ten wings are shut. Half of what is left is broken. Mend the pumps, and the air, and start the engines: nothing else can be begun until they run. Then choose a door. It is all under Command, in Station, and the Tech tree shows what leads to what.' });
}

// --- what can be begun ------------------------------------------------------------------------------
export const active = (w, id) => works(w).find((a) => a.id === id);
export const done = (w, id) => (id === 'digs' ? !w.unfit.length : ours(id) ? w.digs.built.includes(id) : !!w.restore && (w.restore.built.includes(id) || w.restore.opened.includes(id)));
// What puts an inoperable machine to work, and what it still wants: in a line, for a list or a tooltip.
export const wakerOf = (w, type) => WAKES[type] || (w.restore && Object.keys(UPGRADES).find((k) => UPGRADES[k].wakes === type)) || null;
export function wantsOf(w, id) {
  const e = w.equip[id], k = e?.off && wakerOf(w, EQUIP_SPOTS[id].type); if (!k) return ''; const a = active(w, k); if (a) return `Being put to work, ${Math.round(share(a) * 100)}%.${a.wait ? ` ${a.wait}` : ''}`;
  const all = {}; for (const s of PROJECTS[k].stages) for (const r in s[3]) all[r] = (all[r] || 0) + s[3][r]; const no = needsOf(w, k).find((n) => !n.ok);
  return `${no ? `${no.text} Then it` : 'It'} needs ${Object.entries(all).map(([r, n]) => `${n} ${RES_NAMES[r]}`).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`;
}
const met = { learned: (w, of, k) => knows(w, of, k), open: (w, k) => !w.sealed?.includes(k), built: (w, k) => done(w, k), bench: (w, k) => done(w, k) || !BETTER[k].unlock.some(barred), wings: (w, n) => w.restore.opened.length >= n, crew: (w, n) => alive(w).length >= n, grade: (w, k, n) => { const c = bestAt(w, k); return !!c && grade(c.prac[k] || 0) >= n; } };
const first = (w, k) => (PROJECTS[k].kind === 'craft' ? `${nameOf(w, k)} comes first.` : `“${PROJECTS[k].name}” comes first.`), SAID = { bench: first, learned: (w, of, k) => `First, of ${lower(ANCIENTS[of].name)}: ${STEPS[k].name.toLowerCase()}.`, open: (w, k) => `The ${WINGS_SHUT[k].name.replace(/^The /, '')} has to be open.`, built: first, wings: (w, n) => `${n === 10 ? 'All ten wings have' : n === 1 ? 'One wing has' : `${n} wings have`} to be open.`, crew: (w, n) => `There have to be ${n} people aboard.`, grade: (w, k, n) => `Somebody has to be ${GRADES[n][0] === 'Expert' ? 'an expert' : GRADES[n][0].toLowerCase()} at it: ${lower(TRADES[k].name).replace(/^[A-Z]/, (x) => x.toLowerCase())}.` };
// [{ text, ok }]
export function needsOf(w, id) {
  const l = PROJECTS[id].needs.filter(([k, ...a]) => w.restore || !(['open', 'wings'].includes(k) || (k === 'built' && !BETTER[a[0]]))).map(([k, ...a]) => ({ text: SAID[k](w, ...a), ok: met[k](w, ...a), go: ['built', 'bench', 'open'].includes(k) ? a[0] : null })).concat(asleep(w, id), load(w, id));
  return cold(w, id) ? [{ text: first(w, 'relight'), ok: false, go: 'relight' }, ...l.filter((n) => n.go !== 'relight')] : l;
}
// On the derelict nothing at all is begun before the engines run.
const cold = (w, id) => !!w.restore && id !== 'relight' && PROJECTS[id].kind !== 'thaw' && !done(w, 'relight');
// Every wing that is open has to be lit, and the reactor can only carry so many. One that is being opened counts already.
export const carries = (w) => w.restore.built.reduce((n, k) => Math.max(n, UPGRADES[k]?.carries || 0), CARRIES);
export const carried = (w) => w.restore.opened.length + w.restore.active.filter((a) => PROJECTS[a.id].kind === 'wing').length;
export const nextFeed = (w) => Object.keys(UPGRADES).find((k) => UPGRADES[k].carries > carries(w)) || null;
function load(w, id) {
  if (!w.restore || PROJECTS[id].kind !== 'wing' || done(w, id) || active(w, id)) return []; const n = carries(w), up = nextFeed(w); if (!up) return []; const ok = carried(w) < n;
  return [{ text: ok ? `The reactor can carry ${n} wings, and has ${carried(w)}.` : `The reactor can only carry ${n} wings. ${first(w, up)}`, ok, go: up }];
}
// A voyage from before 0.31 opened as many as it liked, and keeps them.
export function feedsOn(w) { const R = w.restore; if (!R || R.feeds) return; R.feeds = true; for (const k in UPGRADES) if (UPGRADES[k].carries && carries(w) < carried(w)) R.built.push(k); }
// Nothing can be made better until it runs at all.
function asleep(w, id) { const p = PROJECTS[id]; if (p.kind !== 'better' || p.wakes) return []; const l = EQUIP_SPOTS.filter((s) => kindsOf(p).includes(s.type)), k = l.length && l.every((s) => w.equip[s.id].off) && wakerOf(w, l[0].type); return k && k !== id && !p.needs.some(([, x]) => x === k) ? [{ text: first(w, k), ok: false, go: k }] : []; }
export const room = (w, kind) => (kind === 'annex' ? 1 : ['ancient', 'better'].includes(kind) ? 2 - w.digs.works.filter((a) => PROJECTS[a.id].kind === kind).length : (kind === 'wing' ? 1 + (w.restore.opened.includes('security') ? 1 : 0) : 2) - w.restore.active.filter((a) => PROJECTS[a.id].kind !== 'thaw' && (PROJECTS[a.id].kind === 'wing') === (kind === 'wing')).length);
export const whyNot = (w, id) => (!w.restore && !ours(id) ? 'There is nothing like that to be done here.' : p_kind(id) === 'better' && !ROOM[PROJECTS[id].room] ? 'There is no room for that on this ship.' : done(w, id) ? 'It is done.' : active(w, id) ? 'It has been begun.' : PROJECTS[id].kind === 'thaw' ? (frozen(w, PROJECTS[id].room) ? null : 'It is not frozen.') : needsOf(w, id).find((n) => !n.ok)?.text || (PROJECTS[id].room && frozen(w, PROJECTS[id].room) ? `The ${ROOM[PROJECTS[id].room].name} is still frozen shut.` : ['ancient', 'better'].includes(PROJECTS[id].kind) && shut(PROJECTS[id].room) ? `The ${ROOM[PROJECTS[id].room].name} is shut.` : room(w, PROJECTS[id].kind) < 1 ? (PROJECTS[id].kind === 'wing' ? 'There are only hands for one door at a time.' : 'Two jobs like this are being done already.') : null));
export const startable = (w) => Object.keys(PROJECTS).filter((id) => !whyNot(w, id));
export function start(w, id) {
  if (!PROJECTS[id] || whyNot(w, id)) return false; (ours(id) ? w.digs.works : w.restore.active).push({ id, stage: 0, done: 0, paid: false, wait: null, t: w.t }); note(w, 'restore', id);
  log(w, 'command', `You have given the word: ${titleOf(w, id)}.`, { room: PROJECTS[id].room || null, sev: 2, why: PROJECTS[id].say }); return true;
}
// It can be left, and gone back to. What has been done stays done.
export function pause(w, id) { const a = PROJECTS[id] && active(w, id); if (!a) return false; a.rest = !a.rest; a.wait = null; log(w, 'command', `${cap(titleOf(w, id))}: ${a.rest ? 'left for now' : 'begun again'}.`, { sev: 1 }); return true; }

// --- the work ----------------------------------------------------------------------------------------
export const stageOf = (a) => { const [name, say, n, cost, skills, more = {}] = PROJECTS[a.id].stages[a.stage]; return { name, say, n, cost, skills, ...more }; };
export const totalOf = (id) => PROJECTS[id].stages.reduce((s, x) => s + x[2], 0);
export const share = (a) => (PROJECTS[a.id].stages.slice(0, a.stage).reduce((s, x) => s + x[2], 0) + Math.min(a.done, stageOf(a).n)) / totalOf(a.id);
export const wingPower = (id) => AREAS[id].rooms.reduce((s, r) => s + ROOM[r].power, 0);
export const spare = (w) => Math.round((w.reactor.power || 0) - w.reactor.demand);
// What a stage is waiting for, if it is waiting for anything. It never takes the last of what keeps people alive.
const KEEP = { oxygen: 72, water: 90, fuel: 120, food: 40, parts: 18, battery: 60 };
// What there is of it is put to one side as it comes in, so that nobody makes a kettle out of it first.
export const owed = (a, s = stageOf(a)) => Object.keys(s.cost).map((k) => [k, s.cost[k] - (a.got?.[k] || 0)]).filter(([, n]) => n > 0.01);
const p_kind = (id) => PROJECTS[id].kind;
function waiting(w, a, s) {
  a.got ||= {}; for (const [k, n] of owed(a, s)) { const have = Math.min(n, w.res[k] - (KEEP[k] || 0)); if (have > 0) a.got[k] = (a.got[k] || 0) + use(w, k, have, p_kind(a.id) === 'better' ? 'Upgrades' : ours(a.id) ? 'Xenoarchaeology' : 'Putting the station right'); }
  const lack = owed(a, s); if (lack.length) return `Waiting for ${lack.map(([k, n]) => `${Math.ceil(n)} more ${RES_NAMES[k]}`).join(' and ')}.`;
  if (s.power && spare(w) < wingPower(a.id) * 0.8) return `Waiting for the reactor: it has ${Math.max(0, spare(w))} to spare, and this wants ${wingPower(a.id)}.`;
  return null;
}
// The tile in front of a shut door, and the nearest room to it.
export function gateOf(id) {
  const byDoor = (r) => { for (const d of ROOM[r].doors) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (walkable(d.x + dx, d.y + dy)) return { x: d.x + dx, y: d.y + dy }; return null; };
  if (PROJECTS[id].kind === 'thaw') return byDoor(PROJECTS[id].room);
  for (const [i, wing] of wingAt) if (wing === id) { const W = SHIP.w, x = i % W, y = (i - x) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (walkable(x + dx, y + dy)) return { x: x + dx, y: y + dy }; }
  return PROJECTS[id].kind === 'annex' ? byDoor(AREAS[id].rooms[0]) : null; // it may have no passage of its own
}
const nearestRoom = (s) => lit().map((r) => r.id).reduce((a, b) => (roomDistance(s.x, s.y, b) < roomDistance(s.x, s.y, a) ? b : a));
// What can always be had, slowly, when there is nothing: the dead machines behind the panels.
const STRIP = { iron: [14, 5], copper: [10, 3.5], carbon: [8, 2.5], silicon: [8, 2], wire: [4, 1.5], seal: [4, 1.5], bearing: [3, 1], parts: [14, 4] };
export function restoreTasks(w, addTask) {
  const bare = !w.restore ? [] : Object.keys(STRIP).filter((k) => w.res[k] < STRIP[k][0]);
  if (bare.length) addTask('restore', 'storage', 34 + bare.length * 4, { target: 'strip', skills: EYES_, label: 'Stripping dead machines', why: `There is hardly any ${bare.slice(0, 3).map((k) => RES_NAMES[k]).join(', or ')} left, and the walls are full of it.` });
  for (const a of works(w)) {
    if (a.rest) continue; const p = PROJECTS[a.id], s = stageOf(a);
    if (!a.paid) { a.wait = waiting(w, a, s); if (a.wait) continue; a.paid = true; }
    const door = ['wing', 'thaw', 'annex'].includes(p.kind), spot = door ? gateOf(a.id) : null; if (door && !spot) continue;
    if (p.kind === 'craft' && w.rooms.hangar.hazard) continue;
    addTask('restore', spot ? nearestRoom(spot) : p.room, p.kind === 'wing' ? 58 : a.id === 'relight' ? 70 : 48, { target: a.id, slots: s.hands || (p.kind === 'wing' ? 2 : 1), skills: s.skills, spot, ...(p.kind === 'ancient' ? { dept: 'science' } : p.kind === 'better' ? { dept: 'engineering' } : {}), label: `${s.name}: ${lower(nameOf(w, a.id))}`, why: `${s.say} ${Math.round(Math.min(1, a.done / s.n) * 100)}% done.` });
  }
}
export function restoreWork(w, c, t, q, botched) {
  if (t.target === 'strip') { for (const k in STRIP) if (w.res[k] < STRIP[k][0]) add(w, k, STRIP[k][1] * (botched ? 0.3 : q), 'Stripped from dead machines'); return; }
  const a = active(w, t.target); if (!a || a.rest) return; const s = stageOf(a);
  if (botched) { log(w, 'work', `${c.name} has set the work back an hour or two: ${lower(nameOf(w, a.id))}.`, { chars: [c.id], room: t.room, sev: 1, key: 'back' + a.id, cool: DAY / 2, why: s.name }); if (s.suit) c.needs.health = Math.max(12, c.needs.health - range(w, 6, 16)); return; }
  a.done += q * 0.9; think(w, c, 'We are getting somewhere', 4, 14); if (s.suit && chance(w, 0.05)) { c.needs.safety = Math.max(0, c.needs.safety - 30); c.needs.health = Math.max(12, c.needs.health - range(w, 3, 9)); }
  if (a.done < s.n) return; const p = PROJECTS[a.id]; a.stage++; a.done = 0; a.paid = false; a.got = {}; ease(w, 0.8);
  if (a.stage < p.stages.length) { made(w, t.room, { text: 'Stage done', mine: true }); show(w, 'cheer', t.room, { who: c.id }); return log(w, 'work', `${cap(titleOf(w, a.id))}: “${s.name}” is done. ${c.name} had the last of it.`, { chars: [c.id], room: t.room, sev: 2, why: `Next: ${stageOf(a).name.toLowerCase()}. ${stageOf(a).say}` }); }
  if (ours(a.id)) w.digs.works = w.digs.works.filter((x) => x !== a); else w.restore.active = w.restore.active.filter((x) => x !== a); complete(w, a.id, c);
}

// It is easiest to drive back when there is a lot of it, and it never leaves altogether while there are doors shut.
const ease = (w, n) => { if (!w.restore) return; const R = w.restore, least = w.sealed.length * 3; if (R.dark > least) R.dark = Math.max(least, R.dark - n * (0.6 + R.dark / 125)); };

// --- done ---------------------------------------------------------------------------------------------
const cheer = (w, label, v, hours, calm) => { for (const o of alive(w)) { think(w, o, label, v, hours); o.psych.stress = clamp(o.psych.stress - calm, 0, 100); } };
const unlock = (w, l) => { if (l?.length && w.locked) w.locked = w.locked.filter((k) => !l.includes(k)); };
const rouse = (w, p) => { if (p.wakes) for (const s of EQUIP_SPOTS) if (s.type === p.wakes && w.equip[s.id].off) Object.assign(w.equip[s.id], { off: false, cond: 92, broken: false, faults: 0 }); };
export function complete(w, id, c = null) {
  const p = PROJECTS[id], R = w.restore, chars = c ? [c.id] : []; finish(w, 'restore', id); if (p.room && p.kind !== 'thaw') made(w, p.room, { text: p.kind === 'craft' ? 'It flies!' : 'Built!', mine: true, ...(p.kind === 'craft' ? { craft: p.craft } : {}) });
  if (p.kind === 'annex') { ease(w, 3); cheer(w, 'There is somewhere for old things now', 7, 60, 3); return openLab(w, c); }
  if (p.kind === 'ancient') { w.digs.built.push(id); ease(w, 3); cheer(w, 'Something very old is working again', 10, 72, 4); return log(w, 'work', `${cap(lower(p.name))}: it works, in the ${ROOM[p.room].name}. It was made by ${lower(ANCIENTS[p.of].name)}, and by us.`, { chars, room: p.room, sev: 3, fx: 'cheer', mine: true, why: p.gives.join('. ') + '.' }); }
  if (p.kind === 'better') { w.digs.built.push(id); rouse(w, p); unlock(w, p.unlock); board(w); ease(w, 3); cheer(w, 'The ship is better than it was', 8, 60, 3); return log(w, 'work', `${cap(lower(p.name))}: it works, in the ${ROOM[p.room].name}.`, { chars, room: p.room, sev: 3, fx: 'cheer', mine: true, why: p.gives.join('. ') + '.' }); }
  if (p.kind === 'wing') return openWing(w, id, c); if (p.kind === 'thaw') return openRoom(w, p.room, c);
  R.built.push(id); rouse(w, p); unlock(w, p.unlock); ease(w, p.kind === 'craft' ? 5 : 3);
  if (p.kind === 'craft') { const f = w.craft[p.craft]; delete f.wreck; f.cond = 78; cheer(w, `${cap(f.name)} flies`, 12, 72, 6); log(w, 'space', `${cap(f.name)} has been round the station, and has come back in one piece.`, { chars, room: 'hangar', sev: 3, fx: 'cheer', why: p.gives.join('. ') + '.' }); }
  else if (p.final) { R.won = w.t; R.dark = 0; cheer(w, 'We lit the great lamp', 30, 400, 40); for (const o of alive(w)) o.psych.loyalty = clamp(o.psych.loyalty + 25, 0, 100); log(w, 'command', 'The great lamp is lit. It can be seen from every world round this star, and from some that are round others. The radio has not stopped since.', { chars, room: 'bridge', sev: 3, fx: 'cheer', why: `It took ${Math.ceil((w.t - 360) / DAY)} days. There were nine of you at the beginning, and there are ${alive(w).length} now. Nobody can remember who it was that said it could not be done.` }); }
  else { cheer(w, 'We built something', 7, 40, 3); log(w, 'work', `${cap(lower(p.name))} is finished, in the ${ROOM[p.room].name}.`, { chars, room: p.room, sev: 3, fx: 'cheer', why: p.gives.join('. ') + '.' }); }
  board(w);
}
function openRoom(w, id, c) {
  if (!frozen(w, id)) return; const f = FROZEN[id]; w.frozen = w.frozen.filter((x) => x !== id); board(w); w.rooms[id].dirt = 12; w.patrolled[id] = w.t; ease(w, 2); settleStaff(w);
  const got = apply(w, f.gain); made(w, id, { text: 'Thawed!', mine: true }); cheer(w, 'We got another room back', 7, 48, 3);
  log(w, 'command', `The ${ROOM[id].name} has thawed. ${f.end}`, { chars: c ? [c.id] : [], room: id, sev: 3, fx: 'cheer', why: got.length ? got.join('. ') + '.' : 'It is just as it was left.' });
}
// Whoever has been making do somewhere else goes to where they ought to be.
const settleStaff = (w) => { for (const o of w.crew) { const r = OCCUPATIONS[o.occ].room; if (o.area !== r && o.stood === r && !shut(r)) { o.area = r; delete o.stood; } } };
export function openWing(w, id, c = null) {
  if (!w.sealed.includes(id)) return; const R = w.restore, p = WINGS_SHUT[id], rooms = AREAS[id].rooms, was = new Set(w.crew.filter((o) => shut(OCCUPATIONS[o.occ].room)).map((o) => o.id));
  w.sealed = w.sealed.filter((x) => x !== id);
  // One of the rooms may have been shut up before the air went, and be frozen solid.
  const cold = rooms.length > 1 ? rooms.filter((r) => FROZEN[r]) : [], ice = cold.length && (w.frozen === undefined || chance(w, 0.6)) ? pick(w, cold) : null; w.frozen = (w.frozen || []).concat(ice || []);
  R.opened.push(id); unlock(w, WITH_WING[id]); board(w); ease(w, 6); for (const k in SCRAP) add(w, k, SCRAP[k], 'What was lying about');
  for (const r of rooms) {
    Object.assign(w.rooms[r], { dirt: range(w, 45, 75), clutter: 55, hazard: null, power: 1 }); w.patrolled[r] = w.t; if (r === ice) { w.rooms[r].dirt = 5; for (const s of ROOM[r].equip) if (EQUIPMENT[s.type].machine && !w.equip[s.id].off) w.equip[s.id].cond = range(w, 62, 84); continue; }
    for (const s of ROOM[r].equip) { const e = w.equip[s.id]; if (!EQUIPMENT[s.type].machine || e.off) continue; e.cond = range(w, 26, 58); e.broken = s.type !== 'containment' && chance(w, 0.34); e.faults = e.broken ? 1 : 0; if (e.broken) e.cond = Math.min(e.cond, 14); if (s.type === 'tray') { e.health = 45; e.growth = 0; replant(w, e); } }
  }
  // Whoever has been making do somewhere else can go to where they ought to be.
  for (const o of w.crew) if (was.has(o.id)) { if (shut(OCCUPATIONS[o.occ].room)) o.stood = OCCUPATIONS[o.occ].room; else o.area = OCCUPATIONS[o.occ].room; }
  ARRIVE[id]?.(w); cheer(w, `The ${p.name.replace(/^The /, '')} is ours`, 14, 96, 9);
  const last = !w.sealed.length;
  log(w, 'command', `${cap(lower(p.name).replace(/^(?!the )/, 'the '))} is open. The lights came on one after another, all the way down.${ice ? ` The ${ROOM[ice].name} is still sealed, and frozen solid.` : ''}${last ? ' There are no more doors.' : ''}`, { chars: c ? [c.id] : [], room: rooms[0], sev: 3, fx: 'cheer', why: p.gives.join('. ') + '.' });
  w.followups.push({ kind: 'behind', at: w.t + 50, data: { wing: id, room: rooms[0] } });
}
const SCRAP = { iron: 22, copper: 10, carbon: 8, silicon: 6, wire: 5, parts: 8, bearing: 2 }; // nobody clears a wing out and finds nothing
const ARRIVE = {
  science(w) {
    w.specimens = SPECIMENS.map((s, i) => { const q = ROOM.xenolab.equip[i].use; return { id: i, ...s, agitation: 45, escaped: false, room: 'xenolab', x: q.x, y: q.y, tx: q.x, ty: q.y, trail: [{ x: q.x, y: q.y }] }; });
    for (const s of w.specimens) notice(w, 'specimen', s.name, 'xenolab', { creature: s.id, desc: s.desc, quiet: true }); notice(w, 'artifact', pick(w, ARTIFACTS), 'archive', { quiet: true });
  },
  cargo(w) { w.crates += 40; }, signals(w) { w.trade.next = w.t + 6 * 60; w.hires.next = Math.min(w.hires.next, w.t + 0.7 * DAY); },
  security(w) { stow(w, 'stunner', 2); stow(w, 'rifle', 1); stow(w, 'hardsuit', 1); }, arcana(w) { w.wards = clamp(w.wards + 30, 0, 100); },
  sleep(w) { w.restore.sleepers.push(1, 2, 3, 4, 5, 6); },
};
// Small, plain consequences: for what is found behind doors, and for deeds. Says what they were.
export function apply(w, g = {}) {
  const got = []; if (g.asleep) { for (let i = 0; i < g.asleep; i++) w.restore.sleepers.push(1); if (w.hires) w.hires.next = Math.min(w.hires.next, w.t + 8 * 60); got.push('Somebody who can be woken'); } for (const k in g.res || {}) { const n = w.res[k]; add(w, k, g.res[k], 'Found'); if (w.res[k] > n) got.push(`+${Math.round(w.res[k] - n)} ${RES_NAMES[k]}`); }
  for (const k in g.gear || {}) { stow(w, k, g.gear[k]); got.push('Something for the lockers'); } if (g.dark) { if (g.dark < 0) ease(w, -g.dark * 0.6); else w.restore.dark = Math.min(100, w.restore.dark + g.dark); got.push(`The dark ${g.dark < 0 ? 'draws back' : 'comes closer'}`); }
  if (g.stress || g.loyal) for (const c of alive(w)) { c.psych.stress = clamp(c.psych.stress + (g.stress || 0), 0, 100); c.psych.loyalty = clamp(c.psych.loyalty + (g.loyal || 0), 0, 100); } if (g.stress) got.push(g.stress > 0 ? 'People are shaken' : 'People feel better'); if (g.loyal > 0) got.push('People trust you more');
  if (g.haunt && !shut(g.haunt)) setHazard(w, g.haunt, 'haunt', 40, `Something in the ${ROOM[g.haunt].name} did not want to be shut in.`, {}); return got;
}

// --- deeds --------------------------------------------------------------------------------------------
const flying = (w) => w.craft.filter((c) => !c.wreck).length, days = (w) => (w.t - 360) / DAY;
const OK = {
  steady: (w) => !w.equip.some((e) => e.broken), firstlight: (w) => w.restore.opened.length >= 1, hands: (w) => alive(w).length >= 12, week: (w) => days(w) >= 7, handy: (w) => alive(w).some((c) => Object.values(c.prac).some((h) => grade(h) >= 4)), wings: (w) => flying(w) >= 2,
  greymetal: (w) => w.res.titanium >= 3, half: (w) => w.restore.opened.length >= 5, town: (w) => alive(w).length >= 20, bright: (w) => w.restore.dark < 20, month: (w) => days(w) >= 30, whole: (w) => !w.sealed.length,
};
export const deedsLeft = (w) => Object.keys(DEEDS).filter((k) => !w.restore.deeds[k]);

// --- the dark ----------------------------------------------------------------------------------------
// It gains on everybody a little every hour: faster while more of the place is shut, and faster still
// when machines are left broken. Every few hours, something comes of it.
export const creep = (w) => (w.restore.won ? -4 : 1 + 2.2 * w.sealed.length / 10 + Math.min(2.4, w.equip.filter((e) => e.broken).length * 0.1) - (w.sealed.length ? 0 : 1.8)) * (woe(w) * 0.5 + 0.5);
function dread(w) {
  const R = w.restore, d = R.dark; R.dreadNext = w.t + Math.round(range(w, 7, 15) * 60 * (1.5 - d / 100) / woe(w));
  const l = DREADS.filter((x) => d >= x.k && (x.by !== 'door' || w.sealed.length) && R.last !== x.text); if (!l.length) return; const x = pick(w, l); R.last = x.text;
  const wing = w.sealed.length ? pick(w, w.sealed) : null, r = x.room || x.breach ? pick(w, unsealed(Object.keys(ROOM)).filter((k) => !w.rooms[k].hazard && k !== 'common')) : null, gate = x.by === 'door' ? gateOf(wing) : null, at = r || (gate && nearestRoom(gate)) || 'common';
  const text = x.text.replace('{wing}', wing ? lower(WINGS_SHUT[wing].name).replace(/^the /, '') : '').replace('{room}', r ? ROOM[r].name : ''); show(w, 'fault', at);
  if (x.fire) setHazard(w, r, 'fire', 16, text, { why: x.why }); else if (x.breach) setHazard(w, r, 'breach', 26, text, { why: x.why }); else log(w, 'odd', text, { room: at, sev: 2, why: x.why });
  if (x.wear) for (const s of ROOM[r].equip) if (EQUIPMENT[s.type].machine && !w.equip[s.id].off) w.equip[s.id].cond = Math.max(4, w.equip[s.id].cond - x.wear); if (x.dirt) w.rooms[r].dirt = clamp(w.rooms[r].dirt + x.dirt, 0, 100); if (x.air) use(w, 'oxygen', x.air, 'The dark part of the ring'); if (x.power) use(w, 'battery', x.power, 'Something on the other side'); if (x.hull) w.hull = Math.max(8, w.hull - x.hull);
  for (const c of alive(w)) if (c.status === 'ok') { const near = c.room === at ? 1.8 : 1; c.needs.safety = Math.max(0, c.needs.safety - x.fear * near * (0.6 + c.drives.caution)); c.psych.stress = clamp(c.psych.stress + x.fear * 0.35 * near * (1.2 - c.drives.stoicism), 0, 100); }
}
export function restoreHour(w) {
  const R = w.restore; R.dark = clamp(R.dark + creep(w) / 24, 0, 100);
  if (w.t >= R.dreadNext && !w.jump) dread(w);
  if (R.dark >= 80) log(w, 'command', 'It is very dark aboard, and people have stopped going anywhere by themselves.', { sev: 3, key: 'black', cool: 1.5 * DAY, why: 'Machines are failing faster than they can be mended. Mend what is broken, and finish something: every stage that is done pushes it back.' });
  add(w, 'fuel', 26 / 24, 'The old funnel'); add(w, 'water', 9 / 24, 'Frost, off the outside'); // it was built to look after itself, once
  const drip = R.built.reduce((s, k) => s + (PROJECTS[k].drip || 0), 0); if (drip) add(w, 'water', drip / 24, 'The dew catcher');
  const calm = R.built.reduce((s, k) => s + (PROJECTS[k].calm || 0), 0); if (calm) for (const c of alive(w)) c.psych.stress = Math.max(0, c.psych.stress - calm);
  for (const k of deedsLeft(w)) if (OK[k](w)) { R.deeds[k] = w.t; const got = apply(w, DEEDS[k].gain); log(w, 'command', `${DEEDS[k].name}. ${DEEDS[k].say.replace(/\.$/, '')}: done.`, { sev: 3, why: got.join('. ') + '.' }); }
}
