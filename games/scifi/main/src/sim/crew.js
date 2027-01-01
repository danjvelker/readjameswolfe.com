import { dietFor } from './table.js?v=6c415b09ab';
import { ATTRIBUTES, ALL_SKILLS, SKILL_ATTRIBUTE, MAX_SKILL } from '../data/skills.js?v=6c415b09ab';
import { TRAITS, DRIVES } from '../data/traits.js?v=6c415b09ab';
import { SPECIES, wariness } from '../data/species.js?v=6c415b09ab';
import { OCCUPATIONS } from '../data/jobs.js?v=6c415b09ab';
import { INTERESTS, INTEREST_IDS } from '../data/interests.js?v=6c415b09ab';
import { SHIP } from '../data/ship.js?v=6c415b09ab';
import { ROOM, EQUIP_SPOTS, alike, roomDistance, shut, stead } from './map.js?v=6c415b09ab';
import { RARITIES, ROLE, TEENS } from '../data/ranks.js?v=6c415b09ab';
import { pace, earn, rollRarity, xpFor } from './growth.js?v=6c415b09ab';
import { rnd, range, int, pick, gauss, weighted, shuffle, chance, clamp } from './util.js?v=6c415b09ab';

export const NEEDS = {
  hunger: { label: 'Hunger', rate: 0.105 }, thirst: { label: 'Thirst', rate: 0.13 }, rest: { label: 'Rest', rate: 0.083 },
  social: { label: 'Company', rate: 0.075 }, recreation: { label: 'Recreation', rate: 0.07 }, hygiene: { label: 'Hygiene', rate: 0.05 },
  fulfillment: { label: 'Fulfilment', rate: 0.024 }, safety: { label: 'Safety', rate: 0 }, health: { label: 'Health', rate: 0 },
};
export const SHIFTS = { 360: 'Day', 840: 'Swing', 1320: 'Night' };

export const skill = (c, name) => c.skills[name] || 0;
export const bestSkill = (c, names) => { let b = 0; for (const n of names || []) if (c.skills[n] > b) b = c.skills[n]; return b; };
export function gainXp(c, name, minutes, mult = 1) {
  const l = c.skills[name], gov = 0.6 + c.attrs[SKILL_ATTRIBUTE[name]] * 0.05;
  c.skills[name] = Math.min(MAX_SKILL, l + minutes * 0.0009 * mult * gov * (c.aptitude[name] || 1) * pace(c, name) * (1 - l / (MAX_SKILL + 4))); earn(c, name, minutes);
}
// Willingness to stay on task and follow rules, 0..1.
export const discipline = (c) => clamp(0.1 + c.drives.diligence * 0.35 + c.drives.obedience * 0.25 + skill(c, 'Discipline') * 0.012 + (c.psych.motivation - 50) * 0.003 + (c.psych.loyalty - 50) * 0.002);

// `o`: { level, rarity, young, species, also }. Below level 5 nobody has a calling yet, so `occId` is only
// what they are leaning towards. `also` is a second string to their bow.
export function makeOne(w, id, occId, bed, usedNames, o = {}) {
  const spId = o.species || weighted(w, Object.keys(SPECIES), (k) => SPECIES[k].weight * (o.young ? 1 : SPECIES[k].jobs[occId] ?? 1)), sp = SPECIES[spId], teen = o.young && TEENS[spId]; if (teen) occId = pick(w, teen.bents);
  const occ = OCCUPATIONS[occId], rare = o.rarity || rollRarity(w), R = RARITIES[rare], level = o.level || 0, green = level > 0 && level < ROLE.level && !(level >= ROLE.early && R.slots >= 4), raw = level > 0; // `raw`: not one of those who came with the ship
  // People are mostly spoken of by one name, so nobody shares either.
  const free = (l) => { const f = l.filter((n) => !usedNames.has(n)); return pick(w, f.length ? f : l); }, first = free(sp.a), family = free(sp.b), name = `${first} ${family}`; usedNames.add(first); usedNames.add(family);
  const attrs = {};
  for (const a of ATTRIBUTES) attrs[a] = clamp(Math.round(9 + gauss(w) * 3 + (sp.attr[a] || 0) * 1.5), 3, 18);

  const traits = [];
  const wanted = int(w, 3, 4);
  for (const t of shuffle(w, Object.keys(TRAITS))) {
    if (traits.length >= wanted) break;
    if (!traits.some((o) => TRAITS[o].not.includes(t) || TRAITS[t].not.includes(o))) traits.push(t);
  }
  const drives = {};
  for (const d of Object.keys(DRIVES)) {
    let v = 0.42 + gauss(w) * 0.13 + (sp.drives[d] || 0);
    for (const t of traits) v += TRAITS[t].d[d] || 0;
    v += occ.temper?.[d] || 0;
    drives[d] = clamp(v, 0.02, 1);
  }

  const interests = [];
  const addInterest = (k, level) => { if (!interests.some((i) => i.id === k)) interests.push({ id: k, level: Math.round(level), obsessed: false }); };
  if (chance(w, 0.7)) addInterest(pick(w, occ.lean), range(w, 40, 75));
  while (interests.length < int(w, 2, 3)) addInterest(pick(w, INTEREST_IDS), range(w, 25, 65));

  // Anybody who loves to cook is a little unstable. Nobody knows which way round it goes.
  if (occId !== 'cook' && interests.some((i) => i.id === 'cooking')) { drives.stoicism = clamp(drives.stoicism - 0.16, 0.02, 1); drives.impulse = clamp(drives.impulse + 0.14, 0.02, 1); }

  const ages = teen ? teen.ages : [sp.ages[0], raw && level < 8 ? sp.ages[0] + (sp.ages[1] - sp.ages[0]) * 0.55 : sp.ages[1]], age = Math.round(range(w, ages[0], ages[1])), seasoned = clamp((age - sp.ages[0]) / (sp.ages[1] - sp.ages[0]));
  const skills = {}, aptitude = {};
  for (const s of ALL_SKILLS) {
    aptitude[s] = +clamp(1 + gauss(w) * 0.4, 0.3, 2).toFixed(2);
    const bg = Math.max(0, rnd(w) * 3 + (attrs[SKILL_ATTRIBUTE[s]] - 10) * 0.3 - 1) * (teen ? 0.35 : green ? 0.6 : 1);
    skills[s] = bg;
  }
  // What their people are known for: a head start, and quicker learning. It is a tendency, and a wide one.
  for (const s of sp.gifts) { aptitude[s] = +clamp(aptitude[s] + 0.35, 0.3, 2).toFixed(2); skills[s] += range(w, 0.5, 3) * (teen ? 0.3 : green ? 0.5 : 1); }
  for (const s of sp.trials) aptitude[s] = +clamp(aptitude[s] - 0.3, 0.3, 2).toFixed(2);
  const raise = (s, v) => { skills[s] = clamp(Math.max(skills[s], v), 0, MAX_SKILL); aptitude[s] = Math.max(aptitude[s], 1); };
  // Those who came with the ship know their work. Those who turn up know as much as their level says.
  const base = () => (teen ? range(w, 0.6, 1.8) : raw ? range(w, 0.8, 2.2) + level * (level < ROLE.level ? 0.42 : 0.85) : range(w, 6, 12) + seasoned * 4), some = raw ? 0.4 : 1;
  occ.skills.forEach((s, i) => raise(s, base() + some * ( (attrs[SKILL_ATTRIBUTE[s]] - 9) * 0.25 - i * 0.8 + (sp.gifts.includes(s) ? 1.8 : sp.trials.includes(s) ? -1.2 : 0))));
  // More than one string to their bow: what they were given, and what they were born with room for.
  const more = [...(o.also || [])]; if (!green && !teen) while (more.length < R.slots - 1 && chance(w, 0.55)) { const k = pick(w, Object.keys(OCCUPATIONS)); if (!['hand', 'apprentice'].includes(k) && k !== occId && !more.includes(k) && OCCUPATIONS[k].skills.length) more.push(k); }
  for (const k of more) OCCUPATIONS[k].skills.slice(0, 3).forEach((s, i) => raise(s, base() * 0.8 - i * 0.5));
  for (const it of interests) for (const s of INTERESTS[it.id].skills) raise(s, teen || green ? range(w, 0.5, 2) + it.level * 0.015 : range(w, 2, 6) + it.level * 0.07);
  // Everybody has something surprising about them.
  for (let i = 0; i < (teen || green ? 1 : 3); i++) raise(pick(w, ALL_SKILLS), teen || green ? range(w, 3, 7) : raw && level < 8 ? range(w, 3, 4 + level) : range(w, 6, 15));
  if (occ.dept === 'security') raise('Discipline', range(w, 5, 12));

  const needs = { hunger: range(w, 55, 95), thirst: range(w, 55, 95), rest: 80, social: range(w, 40, 90), recreation: range(w, 40, 90), hygiene: range(w, 50, 95), fulfillment: range(w, 40, 75), safety: 100, health: 100 };
  const grown = level || clamp(Math.round(2.5 + Math.max(...occ.skills.map((s) => skills[s])) * 0.55), ROLE.level, 14), role = teen ? 'apprentice' : green ? 'hand' : occId, set = role === occId;
  return {
    rarity: rare, level: grown, xp: Math.round(xpFor(grown)), fields: set ? [occId, ...more.filter((k) => skills[OCCUPATIONS[k].skills[0]] >= ROLE.own)].slice(0, R.slots) : [], tally: {}, ...(teen ? { young: true } : {}), ...(set ? {} : { bent: occId }),
    id, name, species: spId, age, look: { skin: pick(w, sp.skins), hair: pick(w, sp.hairs), style: int(w, 0, 3), desc: pick(w, sp.look) },
    occ: role, dept: occ.dept, area: set ? stead(ROOM[occ.room] ? occ.room : occ.also) : null, attrs, skills, aptitude, traits, drives, interests,
    needs, diet: dietFor(w, spId), psych: { stress: range(w, 10, 35), morale: range(w, 50, 70), motivation: range(w, 45, 70), loyalty: clamp(45 + drives.obedience * 30 + gauss(w) * 10, 15, 95), fatigue: range(w, 5, 25) },
    rel: {}, shift: pick(w, [360, 360, 360, 840, 840, 1320]), bed, x: 0, y: 0, room: null, trail: [],
    act: null, talk: null, thoughts: [], memories: [], awe: {}, conv: {}, orders: {}, recent: [], known: [],
    mind: null, status: 'ok', detainedUntil: 0, record: 0, stats: { work: 0, hobby: 0, conversations: 0 },
  };
}

// What a ship cannot do without, and how many aboard have to be able to do it. Everything else about people is up to chance.
// `round`: somebody on every shift, and it has to be somebody who may be sent to it, which is to say from `dept`.
export const COVER = {
  reactor: { skills: ['Nuclear Engineering', 'Thermodynamics'], occ: 'reactortech', least: 8, n: 4, dept: 'engineering', round: true },
  air: { skills: ['Life Support Engineering', 'Gaseous Chemistry'], occ: 'lifetech', least: 6, n: 2 }, hull: { skills: ['Welding', 'EVA'], occ: 'hullmech', least: 6, n: 2 },
  machines: { skills: ['Mechanical Engineering', 'Electrical Engineering'], occ: 'engineer', least: 6, n: 2 }, crops: { skills: ['Botany'], occ: 'botanist', least: 6, n: 2 },
  food: { skills: ['Cooking'], occ: 'cook', least: 6, n: 2 }, medicine: { skills: ['Emergency Medicine', 'Medicine'], occ: 'physician', least: 6, n: 2 },
};
export const knows = (c, k) => COVER[k].skills.every((s) => (c.skills[s] || 0) >= COVER[k].least - 2) && (c.skills[COVER[k].skills[0]] || 0) >= COVER[k].least;
export const onHand = (l, k) => l.filter((c) => c.status !== 'dead' && c.status !== 'away' && knows(c, k)).length;
const SHIFT = [360, 840, 1320];
// Makes sure of it, by teaching whoever is nearest to it already. It uses no luck, so a voyage is still the same voyage.
function cover(crew) {
  const total = (c, k) => COVER[k].skills.reduce((s, x) => s + (c.skills[x] || 0), 0);
  const teach = (c, k, own) => { COVER[k].skills.forEach((s, i) => { c.skills[s] = Math.max(c.skills[s] || 0, COVER[k].least + (i ? -1.5 : 0.5)); c.aptitude[s] = Math.max(c.aptitude[s], 1); }); const room = RARITIES[c.rarity].slots; if (own && room > 1 && !c.fields.includes(COVER[k].occ)) { if (c.fields.length >= room) c.fields.pop(); c.fields.push(COVER[k].occ); } };
  for (const k in COVER) { const d = COVER[k];
    if (d.round) { const l = crew.filter((c) => c.dept === d.dept); for (const s of SHIFT) if (!l.some((c) => c.shift === s)) { const n = (t) => l.filter((c) => c.shift === t), most = SHIFT.slice().sort((a, b) => n(b).length - n(a).length)[0]; if (n(most).length > 1) n(most).at(-1).shift = s; }
      for (const s of SHIFT) { const on = l.filter((c) => c.shift === s); if (on.length && !on.some((c) => knows(c, k))) teach(on.sort((a, b) => total(b, k) - total(a, k))[0], k, true); } }
    while (onHand(crew, k) < d.n) { const rest = crew.filter((c) => !knows(c, k)); if (!rest.length) break; teach(rest.sort((a, b) => (d.dept ? (b.dept === d.dept) - (a.dept === d.dept) || (RARITIES[b.rarity].slots > 1) - (RARITIES[a.rarity].slots > 1) : 0) || total(b, k) - total(a, k))[0], k, !!d.dept); }
  }
}
// Somebody remarkable: at the top of one calling, and at home in several more. It uses no luck either.
const HEIGHT = { epic: { first: 14.5, rest: 10.5, level: 9 }, legendary: { first: 17, rest: 12.5, level: 11 } };
export function exalt(c, rarity, also = []) {
  const H = HEIGHT[rarity]; c.rarity = rarity; c.level = Math.max(c.level, H.level); c.xp = Math.round(xpFor(c.level)); c.fields = [...new Set([c.occ, ...c.fields, ...also])].slice(0, RARITIES[rarity].slots);
  c.fields.forEach((o, i) => OCCUPATIONS[o].skills.slice(0, i ? 3 : 5).forEach((k, n) => { c.skills[k] = Math.max(c.skills[k] || 0, (i ? H.rest : H.first) - n * 0.7); c.aptitude[k] = Math.max(c.aptitude[k], 1.3); })); return c;
}
export function makeCrew(w) {
  const beds = EQUIP_SPOTS.filter((e) => e.type === 'bed' && !shut(e.room)).map((e) => e.id);
  const used = new Set(), crew = [];
  for (const [occId, occ] of Object.entries(OCCUPATIONS)) for (let i = 0; i < (SHIP.crew[occId] ?? occ.n); i++) { const c = makeOne(w, crew.length, occId, beds[crew.length], used, { also: SHIP.also?.[occId]?.[i] }), posts = alike(c.area); c.area = posts[i % posts.length]; crew.push(c); }
  // Whoever works furthest from every bunk chooses first, and takes the nearest that is free.
  const homes = alike('quartersA').concat(alike('quartersB')), far = (c, r) => roomDistance(EQUIP_SPOTS[ROOM[r].equip[0].id].use.x, EQUIP_SPOTS[ROOM[r].equip[0].id].use.y, c.area);
  if (homes.length > 2) { const free = Object.fromEntries(homes.map((r) => [r, ROOM[r].equip.filter((e) => e.type === 'bed').map((e) => e.id)])), best = (c) => Math.min(...homes.map((r) => far(c, r))); for (const c of [...crew].sort((a, b) => best(b) - best(a) || a.id - b.id)) c.bed = free[homes.filter((r) => free[r].length).sort((a, b) => far(c, a) - far(c, b))[0]].shift(); }
  for (const a of crew) for (const b of crew) {
    if (a === b) continue;
    const near = a.dept === b.dept, kin = a.species === b.species ? 4 : -5 * wariness(a.species, b.species);
    a.rel[b.id] = { aff: Math.round(gauss(w) * (near ? 16 : 7) + (near ? 6 : 0) + kin), fam: near ? int(w, 20, 45) : int(w, 0, 12), rom: 0, tag: null };
  }
  // Cover both ends of the day: neighbours in a department shouldn't all share a shift.
  const seen = {};
  for (const c of crew) { const k = c.dept, i = (seen[k] = (seen[k] || 0) + 1); if (i === 2) c.shift = 840; if (i === 3) c.shift = 1320; }
  // There is always one of them aboard to begin with.
  if (!crew.some((c) => c.rarity === 'legendary')) { const l = crew.filter((c) => c.fields.length && !c.young); if (l.length) exalt(l[[...l[0].name].reduce((n, x) => n + x.charCodeAt(0), 0) % l.length], 'legendary'); }
  cover(crew);
  for (const c of crew) { const p = pick(w, ROOM[c.area].free); c.x = p.x; c.y = p.y; c.room = c.area; c.trail = [{ x: p.x, y: p.y }]; }
  return crew;
}
export const moodWord = (m) => (m > 80 ? 'elated' : m > 62 ? 'content' : m > 45 ? 'all right' : m > 28 ? 'unhappy' : 'miserable');
