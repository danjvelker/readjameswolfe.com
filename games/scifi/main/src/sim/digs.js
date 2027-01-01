// Xenoarchaeology: who used to live out here, and what they left. It goes round and round:
//   1. from orbit, or near it, the ground is scanned for somewhere to dig. Only where somebody once lived;
//   2. a few people go down in a small boat, dig for a day or so, and bring back what they find;
//   3. it is read, one thing at a time, in the Xenoarchaeology room. A heap of one sort of thing is no use by
//      itself (see STEPS in data/ancients.js), so the reading stops until something of another sort turns up;
//   4. and when enough has been worked out, something of theirs can be built into the ship (see restore.js).
// None of it can be done before the wing has been fitted out (`w.unfit`), or without somebody who knows how.
//   w.digs = { works, built: projects under way and finished, sites: [{ id, at, of, sort, left, layers, t, dug }],
//     scan: { at, k, t, part, need } or null, looks: { place: { n: how far through the three scans, f: how many were no use in a row, worn } },
//     party: { site, who, phase: out, dig, meet or back, t, until, out, hours, stay, got, log, left } or null,
//     relics: [{ id, of, kind, i, at, t, read: 0 to 1 }], known: { people: [steps] }, now: { 'people/step': 0 to 1 },
//     met: { people: what came of it }, meetNext, focus: which people to work on, or null, no, trips }
import { ANCIENTS, ANCIENT_IDS, LIVED, OLD_WORKS, PLACES, PLACE_IDS, SCANS, STEPS, STEP_IDS, TRACES, TRACE_IDS } from '../data/ancients.js?v=6c415b09ab';
import { BETTER } from '../data/improvements.js?v=6c415b09ab';
import { AREAS } from '../data/ship.js?v=6c415b09ab';
import { OCCUPATIONS } from '../data/jobs.js?v=6c415b09ab';
import { EQUIPMENT } from '../data/equipment.js?v=6c415b09ab';
import { TRIPS } from '../data/missions.js?v=6c415b09ab';
import { placeById, systemOf } from '../data/starsystem.js?v=6c415b09ab';
import { soulsAt } from '../data/colonies.js?v=6c415b09ab';
import { ROOM, board, lit, shut, barred } from './map.js?v=6c415b09ab';
import { call, settled } from './growth.js?v=6c415b09ab';
import { skill, gainXp } from './crew.js?v=6c415b09ab';
import { grounded, placeName } from './missions.js?v=6c415b09ab';
import { inOrbit, legOf } from './orbit.js?v=6c415b09ab';
import { isKnown } from './probes.js?v=6c415b09ab';
import { hurt, add } from './systems.js?v=6c415b09ab';
import { factor, drips } from './boons.js?v=6c415b09ab';
import { note, finish, made } from './jobs.js?v=6c415b09ab';
import { alive, byId, cap, chance, clamp, log, pick, range, remember, show, think, weighted, DAY } from './util.js?v=6c415b09ab';

const HOUR = 60, MOST = 3, LEAST_ABOARD = 3, PARTY = 4, FIRST_MEET = 6 * DAY;
export const LAB = 'xenoarch', TEAM = PARTY, SITES = MOST;
export const digsState = () => ({ unfit: ['digs'], digs: { works: [], built: [], sites: [], scan: null, looks: {}, party: null, relics: [], known: {}, now: {}, met: {}, meetNext: FIRST_MEET, focus: null, no: 0, trips: 0 } });
// Old voyages: the large ship had the room already, and goes on having it.
export function digsOn(w) {
  if (!w.digs) { const old = !!w.rooms[LAB]; Object.assign(w, digsState()); w.digs.meetNext = w.t + FIRST_MEET; if (old) w.unfit = []; }
  w.rooms[LAB] ??= { dirt: 20, clutter: 30, power: 1, hazard: null, access: 'open' };
}

// --- who can do it -----------------------------------------------------------------------------------
const KNOWS = 4, OCC = 'xenoarchaeologist', lean = (c) => skill(c, 'Xenoarchaeology') + skill(c, 'Xenohistory') * 0.6 + skill(c, 'Linguistics') * 0.5;
export const isScholar = (c) => c.occ === OCC || c.occ === 'archivist' || skill(c, 'Xenoarchaeology') >= KNOWS;
export const scholars = (w) => alive(w).filter(isScholar).sort((a, b) => (b.occ === OCC) * 20 + lean(b) - (a.occ === OCC) * 20 - lean(a));
const atHand = (w) => scholars(w).filter((c) => c.status === 'ok');
// Who has a leaning that way, the strongest first: those who could be asked to give themselves to it.
export const leaning = (w) => alive(w).filter((c) => !c.young && c.occ !== OCC).map((c) => ({ c, v: lean(c) + (c.interests?.includes?.('history') || c.interests?.includes?.('artifacts') ? 5 : 0) + c.drives.curiosity * 4 })).sort((a, b) => b.v - a.v);
export function devote(w, id) {
  const c = byId(w, id); if (!c || c.status === 'dead' || c.young || c.occ === OCC || shut(LAB)) return false; const was = settled(c); call(w, c, OCC, true); if (skill(c, 'Xenoarchaeology') < 2) c.skills.Xenoarchaeology = 2;
  log(w, 'command', `${c.name} has given up ${was ? 'their old work' : 'doing a bit of everything'}, and gone to live among the crates. They are a xenoarchaeologist now.`, { chars: [c.id], room: LAB, sev: 2, why: 'They can lead a dig, and read what comes back.' }); return true;
}
export const isOpen = (w) => !shut(LAB);

// --- what is known of a world -------------------------------------------------------------------------
const SOLID = new Set(['rocky', 'dwarf planet']);
export const diggable = (b) => !!b && SOLID.has(b.kind);
// 'yes', 'no', or 'unknown' until a probe has been.
export const lived = (w, id) => (!isKnown(w, id) ? 'unknown' : LIVED[id] ? 'yes' : 'no');
export const looksOf = (w, id) => w.digs.looks[id] || { n: 0, f: 0, worn: 0 };
export const sitesAt = (w, id) => w.digs.sites.filter((s) => s.at === id && s.left > 0);
export const spent = (w, id) => w.digs.sites.filter((s) => s.at === id && !s.left);
export const siteOf = (w, id) => w.digs.sites.find((s) => s.id === id);
// Nobody knows whose it was until something from it has been carried home.
export const familiar = (w, of) => w.digs.relics.some((r) => r.of === of);
export const whose = (w, s) => (familiar(w, s.of) ? ANCIENTS[s.of].name : null);
export const siteName = (w, s) => `${PLACES[s.sort].name}${whose(w, s) ? `, ${whose(w, s).replace(/^The /, 'the ')}` : ''}`;
const has = (w, k) => w.digs.built.some((id) => OLD_WORKS[id]?.[k]);

// --- scans ----------------------------------------------------------------------------------------------
export const scanHours = (w, at, k) => Math.max(1, Math.round(SCANS[k].hours * (inOrbit(w, at) ? 0.6 : 1) * (has(w, 'ear') ? 0.5 : 1) * (1.15 - clamp(skill(scholars(w)[0] || { skills: {} }, 'Xenoarchaeology') / 60, 0, 0.3))));
export function oddsOf(w, at, k) {
  const L = LIVED[at], q = looksOf(w, at); if (!L) return 0; if (!w.digs.sites.length && q.f >= 1) return 1; // the first is never long in coming
  return clamp(SCANS[k].odds * L.rich * 0.66 ** q.worn * (has(w, 'ear') ? 1.35 : 1) * (1 + q.f * 0.25), 0.04, 0.97);
}
export const oddsWord = (p) => (p >= 0.8 ? 'Very likely to show something' : p >= 0.55 ? 'Likely to show something' : p >= 0.32 ? 'Could show something' : p >= 0.15 ? 'Unlikely to show much' : 'Nearly everything has been found');
// Why a scan cannot be made just now, or null.
export function scanWhy(w, at, k) {
  if (!LIVED[at]) return 'Nobody ever lived there.'; if (shut(LAB)) return 'It takes a xenoarchaeology wing, and ours has never been fitted out.'; if (!isKnown(w, at)) return 'A probe has to look at it first.';
  if (w.jump) return 'Not while we are between stars.'; if (systemOf(at)?.id !== w.system) return 'It is round another star.'; if (w.spool) return 'Everything is held still until the ship has jumped.';
  if (!atHand(w).length) return 'Nobody aboard would know what they were looking at.'; if (w.digs.scan) return w.digs.scan.at === at && w.digs.scan.k === k ? 'It is being done.' : 'There is another scan going on.';
  if (k > looksOf(w, at).n) return `${SCANS[k - 1].name.replace(/^A |^/, 'The ').replace(/^The (?=The )/, '')} comes first.`; if (sitesAt(w, at).length >= MOST) return 'There are three places to dig there already.'; return null;
}
export function startScan(w, at, k) {
  if (!SCANS[k] || scanWhy(w, at, k)) return false; const need = scanHours(w, at, k); w.digs.scan = { at, k, t: w.t, part: 0, need }; note(w, 'trace', 'scan', { site: at, k });
  log(w, 'space', `${SCANS[k].name} of ${placeName(at)} has been begun.`, { room: LAB, sev: 1, why: `${SCANS[k].say} It takes about ${need} hours, and nobody need stand there.` }); return true;
}
export function stopScan(w) { if (!w.digs.scan) return false; w.digs.scan = null; finish(w, 'trace', 'scan', 'dropped'); return true; }
export const scanPart = (w) => (w.digs.scan ? clamp(w.digs.scan.part / w.digs.scan.need, 0, 1) : 0);
export const scanLeft = (w) => (w.digs.scan ? Math.max(1, Math.ceil(w.digs.scan.need - w.digs.scan.part)) : 0);
function endScan(w) {
  const S = w.digs.scan, { at, k } = S, q = (w.digs.looks[at] = { ...looksOf(w, at) }), won = chance(w, oddsOf(w, at, k)); w.digs.scan = null; q.n = Math.max(q.n, Math.min(k + 1, SCANS.length - 1));
  if (!won) { q.f++; finish(w, 'trace', 'scan', 'done', 'Nothing that anybody could dig.'); return log(w, 'space', `${SCANS[k].name} of ${placeName(at)} is finished. There is something there, but nowhere to put a spade.`, { room: LAB, sev: 2, mine: true, why: k < 2 && q.n > k ? `It can be tried again, and there is a better one to try now: ${SCANS[k + 1].name.toLowerCase()}.` : 'It can be tried again. The light is never the same twice.' }); }
  const s = find(w, at, k); q.f = 0; q.worn++; finish(w, 'trace', 'scan', 'done', `A ${PLACES[s.sort].name.toLowerCase()} was found.`);
  log(w, 'space', `There is ${/^[AEIOU]/.test(PLACES[s.sort].name) ? 'an' : 'a'} ${PLACES[s.sort].name.toLowerCase()} under the ground on ${placeName(at)}.`, { room: LAB, sev: 3, fx: 'cheer', mine: true, why: `${PLACES[s.sort].say} A party could be sent down to dig.` });
  for (const c of alive(w)) if (isScholar(c) || c.drives.curiosity > 0.6) think(w, c, 'Somebody lived down there', isScholar(c) ? 9 : 5, 48);
}
export function find(w, at, k = 2) {
  const L = LIVED[at], sort = weighted(w, PLACE_IDS.filter((x) => PLACES[x].deep <= k), (x) => (PLACES[x].deep === k ? 3 : 1.4) / (1 + sitesAt(w, at).filter((s) => s.sort === x).length * 2)), of = weighted(w, Object.keys(L.of), (x) => L.of[x]), layers = 2 + (chance(w, 0.55) ? 1 : 0) + (k > 0 && chance(w, 0.4) ? 1 : 0);
  const s = { id: ++w.digs.no, at, of, sort, left: layers, layers, t: w.t, dug: 0 }; w.digs.sites.push(s); return s;
}

// --- a party ------------------------------------------------------------------------------------------------
const hand = (c) => lean(c) * 0.6 + skill(c, 'Observation') * 0.3 + skill(c, 'Survival') * 0.3 + skill(c, 'Endurance') * 0.3 + skill(c, 'Scavenging') * 0.3;
// Everybody who might go, the most use first, and why not if they cannot: [{ c, why, lead }].
export const diggers = (w) => alive(w).filter((c) => !c.young).map((c) => ({ c, why: grounded(w, c), lead: isScholar(c), v: (isScholar(c) ? 30 : 0) + hand(c) })).sort((a, b) => !!a.why - !!b.why || b.v - a.v);
export function suggest(w) { const l = diggers(w).filter((x) => !x.why), n = Math.min(3, Math.max(2, spareHands(w))); const lead = l.find((x) => x.lead); return lead ? [lead, ...l.filter((x) => x !== lead)].slice(0, n).map((x) => x.c.id) : []; }
const spareHands = (w) => alive(w).filter((c) => c.status === 'ok').length - LEAST_ABOARD;
export const legHours = (w, at) => { if (inOrbit(w, at)) return 1; const t = TRIPS.find((x) => x.site === at); return Math.round(clamp(t ? legOf(w, t) : 5, 1, 7)); };
export const layerHours = (w, who) => { const l = who.map((id) => byId(w, id)), best = Math.max(0, ...l.map(hand)); return Math.round(clamp(11 * (1.25 - best / 60) * (1.24 - l.length * 0.09), 6, 14)); };
// Why these people cannot go and dig there, or null. With nobody named, only whether anybody could.
export function digWhy(w, id, who = null) {
  const s = siteOf(w, id); if (!s?.left) return 'It has been dug right out.'; if (shut(LAB)) return 'The wing is shut.'; if (w.digs.party) return 'There is a party out already.'; if (w.jump) return 'Not while we are between stars.'; if (systemOf(s.at)?.id !== w.system) return 'It is round another star.';
  if (w.foe?.lock) return 'The ship is locked down.'; if (w.spool) return 'The hangar is locked until the ship has jumped.'; if (w.orbit.going || w.orbit.wait) return 'The ship is changing orbit.'; if (w.rooms.hangar.hazard) return 'The hangar is not safe.'; if (spareHands(w) < 2) return 'There would be nobody left to mind the ship.';
  if (!diggers(w).some((x) => !x.why && x.lead)) return 'It needs somebody who knows how, and nobody like that is free.'; if (!who) return null;
  const l = who.map((x) => byId(w, x)); if (l.length < 2) return 'Nobody digs alone. Choose two at least.'; if (l.length > PARTY) return 'There are four seats.'; if (!l.some(isScholar)) return 'One of them has to know what they are looking at.'; if (l.length > spareHands(w)) return 'There would be nobody left to mind the ship.';
  const no = l.find((c) => !c || c.young || grounded(w, c)); return no ? `${no.name}: ${(grounded(w, no) || 'too young').toLowerCase()}.` : null;
}
export function sendParty(w, id, who, stay = false) {
  who = [...new Set((who || []).map(Number))].filter((x) => w.crew[x]); if (digWhy(w, id, who)) return false; const s = siteOf(w, id), out = legHours(w, s.at), l = who.map((x) => byId(w, x)).sort((a, b) => isScholar(b) - isScholar(a) || hand(b) - hand(a));
  w.digs.party = { site: id, at: s.at, who: l.map((c) => c.id), phase: 'out', t: w.t, t0: w.t, until: w.t + out * HOUR, out, hours: layerHours(w, who), stay: !!stay, got: [], log: [], done: 0, went: false }; w.digs.trips++;
  for (const c of l) { c.status = 'away'; c.room = null; c.talk = null; c.x = c.y = -9; c.trail = [{ x: -9, y: -9 }]; c.act = { kind: 'away', label: `Digging on ${placeName(s.at)}`, room: null, phase: 'do', tx: -9, ty: -9, left: 1e6, total: 1e6, since: w.t, score: 0 }; }
  note(w, 'dig', 'party', { site: s.at, dig: id }); say(w, 'They have gone down in the small boat, with spades, and sandwiches.');
  log(w, 'space', `${names(l)} ${l.length > 1 ? 'have' : 'has'} gone down to dig on ${placeName(s.at)}.`, { chars: w.digs.party.who, room: 'hangar', sev: 2, why: `${siteName(w, s)}. It is ${out} ${out === 1 ? 'hour' : 'hours'} each way, and about ${w.digs.party.hours} for each layer.` }); return true;
}
const names = (l) => { const n = l.map((c) => c.name); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]; };
const say = (w, text, kind = '') => w.digs.party.log.unshift({ t: w.t, text, kind });
export const crewOf = (w) => (w.digs.party?.who || []).map((id) => byId(w, id)).filter((c) => c && c.status !== 'dead');
// They come up with what they have.
export function recall(w) { const p = w.digs.party; if (!p || p.phase === 'back') return false; if (p.phase === 'meet') meet(w, -1); say(w, 'You called, and they are coming back up.'); leave(w, p.phase === 'out' ? Math.max(0.5, (w.t - p.t) / HOUR) : p.out); return true; }
const leave = (w, hours) => { const p = w.digs.party; Object.assign(p, { phase: 'back', home: hours, t: w.t, until: w.t + Math.round(hours * HOUR) }); };
// How far through the whole outing they are, 0 to 1, and how many hours there are to go.
export function partyLeft(w) { const p = w.digs.party; if (!p) return 0; const now = Math.max(0, (p.phase === 'meet' ? p.left : p.until - w.t) / HOUR); return p.phase === 'back' ? now : now + (p.phase === 'out' ? p.hours : 0) + (p.stay ? Math.max(0, siteOf(w, p.site).left - 1) * p.hours : 0) + p.out; }
export function partyPart(w) { const p = w.digs.party; if (!p) return 0; const gone = (w.t - p.t0) / HOUR; return clamp(gone / Math.max(0.1, gone + partyLeft(w)), 0, 1); }
export const partySays = (w) => { const p = w.digs.party, s = siteOf(w, p.site), at = s.layers - s.left + 1; return p.phase === 'out' ? 'On the way down' : p.phase === 'back' ? 'On the way back up' : p.phase === 'meet' ? 'They have met somebody' : `Digging: layer ${at} of ${s.layers}`; };

// What there still is to be found of a people, by sort.
const untold = (w, of, kind) => { const got = new Set(w.digs.relics.filter((r) => r.of === of && r.kind === kind).map((r) => r.i)), p = w.digs.party?.got || []; for (const r of p) if (r.of === of && r.kind === kind) got.add(r.i); return ANCIENTS[of].finds[kind].map((_, i) => i).filter((i) => !got.has(i)); };
function dig(w, of, kind) { const l = untold(w, of, kind); return l.length ? { of, kind, i: pick(w, l) } : null; }
// What is wanted most is a little easier to see, since they know to look for it.
const wants = (w, of, kind) => STEP_IDS.some((s) => !knows(w, of, s) && lacking(w, of, s).some((x) => x.kind === kind));
function unearth(w, s, l) {
  const best = Math.max(...l.map(hand)), n = 1 + (chance(w, 0.35 + best / 70) ? 1 : 0) + (chance(w, 0.12 + best / 130 + l.length * 0.04) ? 1 : 0), out = [];
  for (let i = 0; i < n; i++) { const kinds = TRACE_IDS.filter((k) => untold(w, s.of, k).length); if (!kinds.length) break; const k = weighted(w, kinds, (x) => (PLACES[s.sort].weigh[x] || 0.25) * (wants(w, s.of, x) ? 1.6 : 1)), r = dig(w, s.of, k); w.digs.party.got.push({ ...r, at: s.at }); out.push(r); }
  return out;
}
const TROUBLE = ['A wall fell over, slowly.', 'The ladder was older than it looked.', 'Somebody trod on the other end of a rake.', 'It was an excellent hole, and somebody fell into it.', 'The boat was not quite where they had left it.'];
function layerDone(w) {
  const p = w.digs.party, s = siteOf(w, p.site), l = crewOf(w), got = unearth(w, s, l); s.left--; s.dug = w.t; p.done++;
  say(w, got.length ? `They have found ${got.map((r) => ANCIENTS[r.of].finds[r.kind][r.i][0].replace(/^[A-Z]/, (x) => x.toLowerCase())).join(', and ')}.` : 'There was nothing in it but more ground.', 'find');
  for (const c of l) { for (const k of ['Xenoarchaeology', 'Observation', 'Endurance']) gainXp(c, k, 110, 1.4); think(w, c, got.length ? 'We dug something up' : 'A great deal of digging', got.length ? 8 : 1, 48); }
  if (chance(w, 0.1 * factor(w, 'risk'))) { const c = pick(w, l); hurt(w, c, Math.min(range(w, 6, 18), Math.max(0, c.needs.health - 25)), `hurt digging on ${placeName(s.at)}`); say(w, `${pick(w, TROUBLE)} ${c.name} has been bandaged, and is telling everybody about it.`, 'bad'); }
  if (canMeet(w, s)) return begin(w, s, l); onward(w);
}
const tired = (l) => l.some((c) => c.needs.health < 35);
function onward(w) { const p = w.digs.party, s = siteOf(w, p.site); if (p.stay && s.left > 0 && !tired(crewOf(w))) { Object.assign(p, { phase: 'dig', t: w.t, until: w.t + p.hours * HOUR }); return; } say(w, s.left ? 'They are packing up, and will have to come back for the rest.' : 'It has been dug right out. They have filled in the hole.'); leave(w, p.out); }

// Somebody who has been there the whole time. It hardly ever happens, and not where there are crowds.
const QUIET = 60000, MEETS = 0.05;
export const canMeet = (w, s) => !w.digs.met[s.of] && w.digs.trips > 2 && w.t >= w.digs.meetNext && soulsAt(s.at) < QUIET && chance(w, MEETS);
export function begin(w, s, l = crewOf(w)) {
  const p = w.digs.party, m = ANCIENTS[s.of].meet, c = l.slice().sort((a, b) => b.drives.curiosity - a.drives.curiosity)[0]; Object.assign(p, { phase: 'meet', meet: { of: s.of, who: c.id, t: w.t, until: w.t + 14 * HOUR }, left: 0 });
  say(w, fill(m.text, c), 'meet'); show(w, 'halo', LAB); log(w, 'space', `${m.title}, on ${placeName(s.at)}. ${fill(m.text, c)}`, { chars: p.who, room: LAB, sev: 3, why: 'They are one of those who lived here, and they have been here all along. Nobody can understand a word. What should be done is up to you.' });
}
const fill = (t, c) => t.replaceAll('{a}', c.name);
const odds = (w, o) => { const l = crewOf(w), best = Math.max(0, ...l.flatMap((c) => o[1].map((k) => skill(c, k)))); return o[1].length ? clamp(o[2] + best * 0.022 - 0.1, 0.1, 0.95) : 1; };
export const meeting = (w) => { const p = w.digs.party; if (p?.phase !== 'meet') return null; const d = ANCIENTS[p.meet.of].meet, c = byId(w, p.meet.who); return { title: d.title, text: fill(d.text, c), who: c, until: p.meet.until, picks: d.picks.map((o, i) => ({ i, label: o[0], by: o[1], p: odds(w, o) })) }; };
// One of the picks, or -1: nobody said, and so they did the quiet thing.
export function meet(w, i) {
  const p = w.digs.party; if (p?.phase !== 'meet') return false; const of = p.meet.of, d = ANCIENTS[of].meet, o = d.picks[i] || d.picks.at(-1), c = byId(w, p.meet.who), won = chance(w, odds(w, o)), [text, gain] = won || !o[4] ? o[3] : o[4], what = fill(text, c);
  w.digs.met[of] = { t: w.t, at: p.at, who: c.id, text: what, good: won }; w.digs.meetNext = w.t + 12 * DAY; say(w, what, 'meet'); if (gain.relic) { const r = dig(w, of, gain.relic) || dig(w, of, 'life') || dig(w, of, 'noun'); if (r) p.got.push({ ...r, at: p.at, given: true }); }
  for (const x of crewOf(w)) { think(w, x, 'I have met somebody who should not be there', won ? 14 : 6, 120); remember(w, x, `Met one of ${ANCIENTS[of].name.replace(/^The /, 'the ')}, on ${placeName(p.at)}.`, 12); } if (gain.hurt) hurt(w, c, Math.min(gain.hurt, Math.max(0, c.needs.health - 25)), `hurt on ${placeName(p.at)}`);
  for (const x of alive(w)) { if (gain.stress || gain.calm) x.psych.stress = clamp(x.psych.stress + (gain.stress || 0) - (gain.calm || 0), 0, 100); if (x.drives.curiosity > 0.5) think(w, x, 'There is one of them left', 8, 96); }
  log(w, 'space', what, { chars: p.who, room: LAB, sev: 3, mine: i >= 0, why: i < 0 ? 'Nobody said what to do, so they did the quiet thing.' : `You said: ${o[0].toLowerCase()}.` }); onward(w); return true;
}
function home(w) {
  const p = w.digs.party, s = siteOf(w, p.site), l = crewOf(w), free = ROOM.hangar.free; w.digs.party = null;
  l.forEach((c, i) => { const q = pick(w, free); Object.assign(c, { status: 'ok', room: 'hangar', x: q.x, y: q.y, trail: [{ x: q.x, y: q.y }], act: null, flown: w.t + 7 * HOUR }); c.needs.rest = Math.min(c.needs.rest, 44 - i); c.psych.boredom = clamp(c.psych.boredom - 55, 0, 100); c.psych.stress = clamp(c.psych.stress - 6, 0, 100); think(w, c, 'Went digging', 10, 90); remember(w, c, `Dug on ${placeName(s.at)}.`, 7); for (const o of l) if (o !== c) { c.rel[o.id].aff = clamp(c.rel[o.id].aff + 7, -100, 100); c.rel[o.id].fam = Math.min(100, c.rel[o.id].fam + 20); } });
  const fresh = p.got.length && !familiar(w, s.of), n = p.got.length; for (const r of p.got) keep(w, r); w.digs.last = { at: s.at, t: w.t, n, log: p.log }; finish(w, 'dig', 'party', 'done', n ? `${n} brought home.` : 'They came home with nothing but mud.'); if (n) made(w, LAB, { text: `${n} ${n === 1 ? 'relic' : 'relics'}`, mine: true });
  log(w, 'space', n ? `The diggers are back from ${placeName(s.at)}, with ${n === 1 ? 'one thing' : `${n} things`} in a crate. ${fresh ? `Nobody has seen anything like it. They are calling them ${ANCIENTS[s.of].name.replace(/^The /, 'the ')}.` : ''}`.trim() : `The diggers are back from ${placeName(s.at)}, with mud.`, { chars: p.who, room: 'hangar', sev: 3, mine: true, why: fresh ? ANCIENTS[s.of].say : s.left ? `There ${s.left === 1 ? 'is one layer' : `are ${s.left} layers`} left.` : 'It has been dug right out.' });
}
export function keep(w, r) { const x = { id: ++w.digs.no, of: r.of, kind: r.kind, i: r.i, at: r.at || null, t: w.t, read: 0 }; if (r.given) x.given = true; w.digs.relics.push(x); return x; }

// --- reading it ------------------------------------------------------------------------------------------------
export const relicName = (r) => ANCIENTS[r.of].finds[r.kind][r.i][0], relicSays = (r) => ANCIENTS[r.of].finds[r.kind][r.i][1];
export const knows = (w, of, step) => !!w.digs.known[of]?.includes(step);
export const isRead = (r) => r.read >= 1;
export const readable = (w, r) => !isRead(r) && (!TRACES[r.kind].after || knows(w, r.of, TRACES[r.kind].after));
export const count = (w, of, kind, all = false) => w.digs.relics.filter((r) => r.of === of && r.kind === kind && (all || isRead(r))).length;
const short = (w, of, needs) => Object.entries(needs).map(([kind, n]) => ({ kind, n, have: count(w, of, kind) })).filter((x) => x.have < x.n);
// What is missing before a thing can be worked out, by the shorter of the two ways: [{ kind, n, have }].
export function lacking(w, of, step) { const d = STEPS[step], a = short(w, of, d.needs); if (!a.length || !d.or) return a; const b = short(w, of, d.or); return !b.length ? b : a; }
export const before = (w, of, step) => (STEPS[step].after || []).filter((x) => !knows(w, of, x));
export const ready = (w, of, step) => !knows(w, of, step) && !before(w, of, step).length && !lacking(w, of, step).length;
export const progressOf = (w, of, step) => (knows(w, of, step) ? 1 : w.digs.now[`${of}/${step}`] || 0);
export const met = (w) => ANCIENT_IDS.filter((of) => familiar(w, of)); // those we have something of
const inTurn = (w) => { const l = met(w), f = w.digs.focus; return l.includes(f) ? [f, ...l.filter((x) => x !== f)] : l; };
// What whoever sits down next will do: { step, of } or { relic } or null, when there is nothing more to be got out of any of it.
export function nextUp(w) {
  for (const of of inTurn(w)) { const s = STEP_IDS.find((x) => ready(w, of, x)); if (s) return { of, step: s }; const l = w.digs.relics.filter((r) => r.of === of && readable(w, r)).sort((a, b) => b.read - a.read || wants(w, of, b.kind) - wants(w, of, a.kind) || a.id - b.id); if (l.length) return { of, relic: l[0] }; } return null;
}
export function digTasks(w, add) {
  if (shut(LAB)) return; const n = nextUp(w); if (!n) return;
  add('decipher', LAB, n.step ? 60 : 50, { target: n.step ? `${n.of}/${n.step}` : 'r' + n.relic.id, slots: 2, label: n.step ? `Working out: ${STEPS[n.step].name.toLowerCase()}` : `Studying ${relicName(n.relic).replace(/^[A-Z]/, (x) => x.toLowerCase())}`, why: n.step ? `There is enough of ${ANCIENTS[n.of].name.replace(/^The /, 'the ')} now to make something of it.` : 'It came up from a dig, and nobody has looked at it properly.' });
}
export function decipher(w, c, t, q, botched) {
  const n = nextUp(w); if (!n) return; const k = (botched ? 0.2 : 0.95 * q) * factor(w, 'study') * (isScholar(c) ? 1.15 : 0.8);
  if (n.relic) { const r = n.relic; r.read = Math.min(1, r.read + k); if (!isRead(r)) return; gainXp(c, 'Xenoarchaeology', 40); think(w, c, 'I found out what it was', 6, 30); return log(w, 'odd', `${c.name} has made sense of something: ${relicName(r).replace(/^[A-Z]/, (x) => x.toLowerCase())}. ${relicSays(r)}.`, { chars: [c.id], room: LAB, sev: 1, why: `${ANCIENTS[r.of].name}. ${TRACES[r.kind].name}.` }); }
  const key = `${n.of}/${n.step}`; w.digs.now[key] = (w.digs.now[key] || 0) + k * 0.9 / STEPS[n.step].turns; if (w.digs.now[key] >= 1) learn(w, n.of, n.step, c);
}
export function learn(w, of, step, c = null) {
  if (knows(w, of, step)) return; (w.digs.known[of] ||= []).push(step); delete w.digs.now[`${of}/${step}`]; const A = ANCIENTS[of], id = Object.keys(OLD_WORKS).find((k) => OLD_WORKS[k].of === of && OLD_WORKS[k].step === step), big = step === 'language' || step === 'whole';
  for (const o of alive(w)) { if (o.drives.curiosity > 0.5 || o === c || big) think(w, o, step === 'whole' ? 'I know where they went' : big ? 'We can read what they wrote' : 'Somebody lived out here before us', big ? 12 : 6, big ? 120 : 60); o.psych.boredom = clamp(o.psych.boredom - 8, 0, 100); if (step === 'ways' || step === 'whole') o.psych.stress = clamp(o.psych.stress - 8, 0, 100); }
  if (c) { think(w, c, 'I worked it out', 16, 96); for (const k of ['Xenoarchaeology', 'Linguistics', 'Xenohistory']) gainXp(c, k, 120, 1.4); } made(w, LAB, { text: 'A breakthrough!', mine: true });
  log(w, 'odd', `A breakthrough, in Xenoarchaeology: ${STEPS[step].name.toLowerCase()}, of ${A.name.replace(/^The /, 'the ')}. ${A.learn[step]}`, { chars: c ? [c.id] : [], room: LAB, sev: 3, fx: 'cheer', mine: true, why: id ? `Something of theirs can be built now: ${OLD_WORKS[id].name.replace(/^The /, 'the ').replace(/^A /, 'a ')}, in the ${ROOM[OLD_WORKS[id].room].name}. ${OLD_WORKS[id].gives[0]}.` : 'More of what they left will make sense now.' });
}
// Everything that is waiting for something else to be dug up: [{ of, step, lacks, after }].
export const stuckOn = (w, of) => STEP_IDS.filter((s) => !knows(w, of, s) && !ready(w, of, s)).map((step) => ({ step, lacks: lacking(w, of, step), after: before(w, of, step) }));
export function setFocus(w, of) { if (of && !ANCIENTS[of]) return false; w.digs.focus = of && w.digs.focus !== of ? of : null; return true; }

// --- time passing ---------------------------------------------------------------------------------------------------
export function digsStep(w, minutes = 5) {
  const D = w.digs, S = D.scan, p = D.party;
  if (S) { if (w.jump || systemOf(S.at)?.id !== w.system) { D.scan = null; finish(w, 'trace', 'scan', 'failed', 'We left before it was finished.'); } else { S.part += minutes / HOUR; if (S.part >= S.need) endScan(w); } }
  if (!p) return; if (!crewOf(w).length) { D.party = null; finish(w, 'dig', 'party', 'failed', 'Nobody came back.'); return; }
  if (p.phase === 'meet') { if (w.t >= p.meet.until) meet(w, -1); return; } if (w.t < p.until) return;
  if (p.phase === 'out') { Object.assign(p, { phase: 'dig', t: w.t, until: w.t + p.hours * HOUR }); say(w, 'They are down, and have put up a tent and an argument about where to begin.'); } else if (p.phase === 'dig') layerDone(w); else home(w);
}
export function digsHour(w) {
  for (const k in w.digs.looks) { const q = w.digs.looks[k]; q.worn = Math.max(0, q.worn - 0.16 / 24); } // the wind is always moving things
  const B = w.digs.built; if (!B.length) return; const sum = (k) => B.reduce((s, id) => s + ((OLD_WORKS[id] || BETTER[id])?.[k] || 0), 0), calm = sum('calm'), mend = sum('mend'), sweep = sum('sweep');
  if (calm) for (const c of alive(w)) c.psych.stress = Math.max(0, c.psych.stress - calm); if (mend) for (const e of w.equip) if (!e.broken && e.cond < 96) e.cond = Math.min(96, e.cond + mend);
  for (const [k, n] of Object.entries(drips(w))) if (!barred(k)) add(w, k, n / 24, 'Upgrades'); const nurse = sum('nurse'); if (nurse) for (const c of alive(w)) if (c.needs.health < 90) c.needs.health = Math.min(90, c.needs.health + nurse / 24);
  if (sweep) for (const r of lit()) { const q = w.rooms[r.id]; q.dirt = Math.max(0, q.dirt - sweep); q.clutter = Math.max(0, q.clutter - sweep); }
}
// The wing has been fitted out.
export function openLab(w, c = null) {
  if (!w.unfit.includes('digs')) return; w.unfit = []; board(w); const q = w.rooms[LAB]; Object.assign(q, { dirt: 14, clutter: 18, hazard: null, power: 1 }); w.patrolled[LAB] = w.t; for (const s of ROOM[LAB].equip) if (EQUIPMENT[s.type].machine) Object.assign(w.equip[s.id], { cond: range(w, 84, 96), broken: false, faults: 0 });
  for (const o of w.crew) if (o.occ === OCC) o.area = OCCUPATIONS[OCC].room;
  log(w, 'command', `${cap(AREAS.digs.name)} is open. The crates have been put down for the last time, and somebody has found the kettle.`, { chars: c ? [c.id] : [], room: LAB, sev: 3, fx: 'cheer', mine: true, why: scholars(w).length ? 'The next thing is somewhere to dig. Look for a world with signs of somebody, and scan it.' : 'Somebody has to give themselves to it now: see the page of the room.' });
}
