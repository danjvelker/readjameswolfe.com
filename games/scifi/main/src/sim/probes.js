// Probes, what they find, and signals. A probe is made in the workshop and thrown from the hangar. It
// goes to one place and looks: from then on what is there is known, and there are a few deposits to be
// worked, one load to each flight that goes there. Now and then something turns up on the star map
// that nobody can explain, and stays for a few days. A probe, or anybody who flies there, will find out.
// No place gives itself up at once. There are four things to find out, one under another (LAYERS): what is lying
// about, what is dangerous, the good seams a long way down, and whatever it is that nobody was meant to see. A
// scout goes down one of them at a time, and no further than the second. The better the probe, the deeper.
//   w.survey = { site: { t, depth: 1 to 4, deposits: [{ id, res, n, of, moon, lat, lon, fine }] } }   w.mark = { site: deposit id }
//   w.probes = [{ id, site, kind, t, until }]   w.signals = [{ id, kind, site, t, until }]
import { STAR_SYSTEM, placeById, placesIn, systemOf, codeOf } from '../data/starsystem.js?v=6c415b09ab';
import { SIGNALS, ARRIVALS, LOADS, FOUND_IN, PRIZES, SECRETS, DOWN, FAR_PRIZES } from '../data/signals.js?v=6c415b09ab';
import { TRIPS, ENCOUNTERS } from '../data/missions.js?v=6c415b09ab';
import { PRODUCTS } from '../data/products.js?v=6c415b09ab';
import { barred } from './map.js?v=6c415b09ab';
import { note, finish } from './jobs.js?v=6c415b09ab';
import { RES_NAMES } from '../data/materials.js?v=6c415b09ab';
import { SCALE } from '../data/ship.js?v=6c415b09ab';
import { placeName } from './missions.js?v=6c415b09ab';
import { surveyed } from './quests.js?v=6c415b09ab';
import { shipAU, holding } from './orbit.js?v=6c415b09ab';
import { stir, ears } from './foe.js?v=6c415b09ab';
import { add } from './systems.js?v=6c415b09ab';
import { notice, expose } from './phenomena.js?v=6c415b09ab';
import { alive, chance, clamp, int, log, pick, range, shuffle, DAY } from './util.js?v=6c415b09ab';

const HOUR = 60, STALE = 8 * DAY, MOST = 2;
export const knownAtFirst = (sys = STAR_SYSTEM) => [...new Set([sys.star.id, ...Object.values(sys.staples).map((id) => TRIPS.find((t) => t.id === id).site)])];
const known = (t) => Object.fromEntries(knownAtFirst().map((k) => [k, { t, depth: 2, deposits: [] }]));
export const probesState = () => ({ survey: known(-1e6), mark: {}, probes: [], signals: [], signalNext: 360 + 0.8 * DAY, found: {} });
export const lookAhead = (w) => { for (const [k, v] of Object.entries(known(-1e6))) w.survey[k] ||= v; }; // from the bridge, before arriving

export const sortOf = (b) => (b === systemOf(b.id)?.star ? 'star' : b.innerAU ? (/^(Ice|Water)/.test(b.composition) ? 'ice' : 'belt') : b.kind === 'comet' ? 'comet' : /giant/.test(b.kind) ? 'giant' : b.look.type === 'living' ? 'living' : b.kind === 'dwarf planet' ? 'ice' : 'rocky');
export const LAYERS = ['Resources', 'Dangers', 'Deep seams', 'Secrets'], PROBES = ['probe', 'probe2', 'probe3'];
export const depthAt = (w, site) => (w.survey[site] ? w.survey[site].depth ?? 2 : 0);
export const levelOf = (kind) => PRODUCTS[kind].level;
export const isKnown = (w, site) => !!w.survey[site];
// Whether one sort of probe would find out anything more about a place, and how far down it would get.
export const downTo = (w, site, kind) => { const at = depthAt(w, site), l = levelOf(kind); return Math.max(at, Math.min(l + 1, at + l)); };
export const wouldHelp = (w, site, kind) => downTo(w, site, kind) > depthAt(w, site);
// The least of those in the rack that would be of any use, or the least that there is.
export const bestProbe = (w, site) => { const l = PROBES.filter((k) => w.res[k] >= 1); return l.find((k) => wouldHelp(w, site, k)) || l[0] || null; };
// What there is to run into, for those who have looked: how bad it gets, and what others have met.
export function dangersAt(site) {
  const l = TRIPS.filter((t) => t.site === site), own = ENCOUNTERS.filter((e) => e.where.includes(site)), kinds = new Set(l.map((t) => t.kind)), more = ENCOUNTERS.filter((e) => !own.includes(e) && e.where.some((x) => kinds.has(x)));
  return { risk: Math.max(0, ...l.map((t) => t.risk)), meets: [...own, ...more].slice(0, 4).map((e) => e.title) };
}
export const depositsAt = (w, site) => w.survey[site]?.deposits || [];
export const signalAt = (w, site) => w.signals.find((s) => s.site === site) || null;
export const signalOf = (s) => SIGNALS.find((x) => x.id === s.kind);
export const probeHours = (w, site) => { if (w.orbit.at === site) return 1; const b = placeById(site), au = b.au ?? (b.innerAU ? (b.innerAU + b.outerAU) / 2 : 0); return Math.round(clamp(1.5 + Math.log2(1 + Math.abs(au - shipAU(w))) * 1.3, 2, 10) * 2) / 2; };

// How much there is of everything at a place: [{ res, level (1 to 5) }], most first. It goes by what flights bring
// home from there, against the best that there is of each anywhere.
const PEAK = {}; for (const t of TRIPS) for (const k in t.haul) PEAK[k] = Math.max(PEAK[k] || 0, t.haul[k] / (t.craft === 'miner' ? 1 : 1.6));
export function riches(site) {
  const best = {}; for (const t of TRIPS.filter((x) => x.site === site)) for (const k in t.haul) best[k] = Math.max(best[k] || 0, t.haul[k] / (t.craft === 'miner' ? 1 : 1.6));
  return Object.entries(best).map(([res, n]) => ({ res, level: clamp(Math.ceil((n / PEAK[res]) ** 0.7 * 5), 1, 5) })).sort((a, b) => b.level - a.level);
}

// What stands in the way of sending one, or null.
export function probeWhy(w, site, kind = null) {
  if (w.jump) return 'The ship is between stars.'; if (holding(w) && !w.orbit.wait) return holding(w); if (systemOf(site) !== STAR_SYSTEM) return 'It is round another star.';
  if (w.probes.some((p) => p.site === site)) return 'One is on its way there.'; const use = kind || bestProbe(w, site); if (!use) return 'There are no probes left.'; if (w.res[use] < 1) return `There are no ${RES_NAMES[use]} left.`;
  const s = w.survey[site]; if (!s || signalAt(w, site) || wouldHelp(w, site, use) || w.t - s.t >= STALE) return null;
  return depthAt(w, site) >= LAYERS.length ? 'Everything there is known. In a week or so there may be something new.' : `${depthAt(w, site) + 1 > levelOf(use) + 1 ? 'A stronger probe is needed to see any deeper.' : 'A probe has been there lately.'}`;
}
export function sendProbe(w, site, kind = null) {
  if (!placeById(site) || (kind && !PROBES.includes(kind)) || probeWhy(w, site, kind)) return false; kind ||= bestProbe(w, site); w.res[kind] -= 1; stir(w, 4); const until = w.t + probeHours(w, site) * HOUR; w.probes.push({ id: w.nextId++, site, kind, t: w.t, until, from: w.orbit.at }); note(w, 'probe', w.probes.at(-1).id, { site, item: kind });
  log(w, 'space', `A ${RES_NAMES[kind].replace(/s$/, '')} has left for ${placeName(site)}.`, { room: 'hangar', sev: 1, why: `It should be there in ${probeHours(w, site)} hours. It does not mind being thrown.` }); return true;
}
function deposits(w, site, n) {
  const b = placeById(site), sort = sortOf(b), out = depositsAt(w, site), moons = (b.moons || []).filter((m) => m.group === 'major'), fresh = shuffle(w, FOUND_IN[sort]).filter((r) => !out.some((d) => d.res === r));
  for (let i = 0; i < n && out.length < 5; i++) {
    const moon = sort === 'giant' && moons.length && chance(w, 0.45) ? pick(w, moons) : null, pool = moon ? FOUND_IN[moon.albedo > 0.45 ? 'ice' : 'rocky'].filter((r) => !out.some((d) => d.res === r)) : fresh, res = moon ? pick(w, pool) : pool.shift(); if (!res) continue;
    const loads = int(w, 2, 4); out.push({ id: w.nextId++, res, n: loads, of: loads, moon: moon?.name || null, lat: Math.round(range(w, -46, 46)), lon: Math.round(range(w, 0, 360)) });
  }
  return out;
}
// The seams that only a good drill finds: the best of what is to be had there, and nearly twice as much to a load.
function seams(w, site) {
  const b = placeById(site), all = shuffle(w, PRIZES[sortOf(b)]), far = systemOf(site).outer && !/star|giant/.test(sortOf(b)) ? [pick(w, FAR_PRIZES)] : [], l = [...far, ...all.filter((r) => !barred(r)), ...all.filter(barred)].slice(0, 2);
  for (const res of l) { const n = int(w, 2, 3); w.survey[site].deposits.unshift({ id: w.nextId++, res, n, of: n, moon: null, lat: Math.round(range(w, -46, 46)), lon: Math.round(range(w, 0, 360)), fine: true }); }
}
function survey(w, site, n) { const first = !w.survey[site]; w.survey[site] ||= { t: w.t, depth: 1, deposits: [] }; w.survey[site].deposits = deposits(w, site, n); if (n > 1) w.survey[site].t = w.t; return first; }
// Somebody has been there in person. That settles what is there, and whatever it was that was making the noise.
export function visit(w, site) { if (!w.survey[site]) survey(w, site, 1); w.survey[site].depth = Math.max(2, depthAt(w, site)); answer(w, site); }
// What this flight finds on top of the usual, if there is a deposit there to work: { res, n }, or null.
export function worked(w, site) {
  const l = depositsAt(w, site), d = l.find((x) => x.id === w.mark[site]) || l[0]; if (!d) return null; d.n--;
  if (d.n <= 0) { w.survey[site].deposits = l.filter((x) => x !== d); delete w.mark[site]; log(w, 'space', `The ${RES_NAMES[d.res].replace('water', 'ice')} at ${d.moon || placeName(site)} has been worked out.`, { room: 'hangar', sev: 1, why: 'Another probe might find some more.' }); }
  return { res: d.res, n: LOADS[d.res] * (SCALE > 1 ? 1.3 : 1) * (d.fine ? 1.9 : 1) };
}
export function markDeposit(w, site, id) { if (!depositsAt(w, site).some((d) => d.id === id)) return false; if (w.mark[site] === id) delete w.mark[site]; else w.mark[site] = id; return true; }

// --- signals ------------------------------------------------------------------------------------------
function answer(w, site) {
  const s = signalAt(w, site), d = s && signalOf(s); if (!d) return; w.signals = w.signals.filter((x) => x !== s); w.found[d.id] = w.t; reward(w, site, d);
}
function reward(w, site, d) {
  const g = d.gain, got = [];
  for (const k in g.res || {}) { const n = Math.round(g.res[k] * (SCALE > 1 ? 1.4 : 1)); add(w, k, n, 'Found by probes'); got.push(`${n} ${RES_NAMES[k]}`); }
  if (g.crates) { w.crates += Math.round(g.crates * SCALE); got.push(`${Math.round(g.crates * SCALE)} sealed pods`); } if (g.point) { w.labs[g.point]++; got.push('something for the laboratories'); } if (g.rich) { survey(w, site, 1); got.push('a new deposit'); }
  if (g.wards) { w.wards = clamp(w.wards + g.wards, 0, 100); got.push('stronger wards'); } if (g.stress) for (const c of alive(w)) c.psych.stress = clamp(c.psych.stress + g.stress, 0, 100);
  if (g.awe) { const p = notice(w, 'astronomical', g.awe, 'observation', { strange: 1.2, desc: `${d.found}`, why: `It was seen at ${placeName(site)}.`, quiet: true }); if (p) for (const c of alive(w)) if (c.room === 'observation' || c.room === 'bridge') expose(w, c, p, 16, 'They saw the pictures come in'); }
  log(w, 'space', `${d.title}, at ${placeName(site)}. ${d.found}`, { room: 'comms', sev: 3, why: got.length ? `Brought back: ${got.join(', ')}.` : 'There was nothing to bring back.' });
}
function appear(w) {
  const places = placesIn().filter((b) => !signalAt(w, b.id) && !w.probes.some((p) => p.site === b.id)), sort = (b) => ({ living: 'rocky', ice: b.innerAU ? 'belt' : 'rocky' })[sortOf(b)] || sortOf(b), l = SIGNALS.filter((x) => !(w.t - (w.found[x.id] ?? -1e9) < 14 * DAY) && !w.signals.some((s) => s.kind === x.id)); if (!l.length) return;
  const d = pick(w, l), at = places.filter((b) => d.where.includes('any') || d.where.includes(sort(b))); if (!at.length) return; const b = pick(w, at), s = { id: w.nextId++, kind: d.id, site: b.id, t: w.t, until: w.t + int(w, 60, 96) * HOUR }; w.signals.push(s);
  log(w, 'space', `${d.title}, at ${placeName(b.id)} (${codeOf(b.id)}). ${d.text}`, { room: 'comms', sev: 2, why: 'It is marked on the star map. A probe could go and look.' });
}
export function probesStep(w) {
  for (const p of w.probes.slice()) if (w.t >= p.until) {
    w.probes = w.probes.filter((x) => x !== p); const kind = p.kind || 'probe', was = depthAt(w, p.site), now = downTo(w, p.site, kind), q = placeName(p.site); survey(w, p.site, was ? 1 : int(w, 2, 3)); const e = w.survey[p.site]; e.t = w.t; e.depth = now;
    if (was < 3 && now >= 3) seams(w, p.site); const l = depositsAt(w, p.site), found = LAYERS.slice(was, now).map((x) => x.toLowerCase()), rich = l.map((d) => RES_NAMES[d.res].replace('water', 'ice') + (d.moon ? ` on ${d.moon}` : ''));
    log(w, 'space', (was ? pick(w, DOWN) : pick(w, ARRIVALS)).replace('{p}', q), { room: 'comms', sev: 2, why: `${found.length ? `Now known: ${found.join(', ')}.` : 'There was nothing new to learn.'}${l.length ? ` Worth a visit: ${rich.join(', ')}.` : ''}${now < LAYERS.length ? ` Still to find: ${LAYERS.slice(now).map((x) => x.toLowerCase()).join(', ')}.` : ''}` });
    finish(w, 'probe', p.id, 'done', found.length ? `Found: ${found.join(', ')}.` : 'Nothing new.'); answer(w, p.site);
    if (was < 4 && now >= 4) reward(w, p.site, pick(w, SECRETS.filter((x) => x.where.includes(sortOf(placeById(p.site)))))); surveyed(w, p.site);
  }
  w.signals = w.signals.filter((s) => w.t < s.until || w.probes.some((p) => p.site === s.site));
  if (w.t >= w.signalNext) { w.signalNext = w.t + range(w, 1.4, 2.8) * DAY; if (w.signals.length < MOST && !w.jump && ears(w).on) appear(w); }
}
