// People who turn up. Nobody is sent: they knock, or they are found, or they are asleep in a drawer. Each
// of them is a decision, and each needs somewhere to sleep. The ways are in data/recruits.js.
// `w.hires` is { next, met: [ways that happened], last, n: how many have asked }.
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { SPECIES } from '../data/species.js?v=69adc47630';
import { WINGS_SHUT } from '../data/restore.js?v=69adc47630';
import { RECRUITS, HIDING } from '../data/recruits.js?v=69adc47630';
import { SHIP } from '../data/ship.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS, shut, stead } from './map.js?v=69adc47630';
import { makeOne, COVER, onHand } from './crew.js?v=69adc47630';
import { personState } from './strain.js?v=69adc47630';
import { practiceState } from './practice.js?v=69adc47630';
import { rollRarity } from './growth.js?v=69adc47630';
import { teach, openIncident } from './incidents.js?v=69adc47630';
import { apply } from './restore.js?v=69adc47630';
import { use, add, hurt } from './systems.js?v=69adc47630';
import { afflict } from './health.js?v=69adc47630';
import { RES_NAMES } from '../data/materials.js?v=69adc47630';
import { alive, chance, clamp, gauss, int, log, pick, range, think, remember, weighted, DAY } from './util.js?v=69adc47630';

const beds = () => EQUIP_SPOTS.filter((e) => e.type === 'bed' && !shut(e.room)).map((e) => e.id);
export const bunks = (w) => { const used = new Set(alive(w).map((c) => c.bed)); return beds().filter((b) => !used.has(b)); };
// When the bunks are full, a few people can take turns in one: whoever is up while the other is asleep.
const SHARE = 4;
export const berths = (w) => { const free = bunks(w).length; return free || Math.max(0, SHARE - (alive(w).length - new Set(alive(w).map((c) => c.bed)).size)); };
const berth = (w) => { const free = bunks(w); if (free.length) return free[0]; const n = {}; for (const c of alive(w)) n[c.bed] = (n[c.bed] || 0) + 1; return berths(w) ? alive(w).find((c) => n[c.bed] === 1 && beds().includes(c.bed))?.bed ?? null : null; };
const plain = (o) => OCCUPATIONS[o].name.toLowerCase(), an = (s) => `${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s}`;
export const hiresState = () => ({ hires: { next: 360 + Math.round(1.1 * DAY), met: [], last: null, n: 0 } });

// Somebody who could join: a whole person, who is not aboard yet.
const names = (w) => new Set(w.crew.flatMap((c) => c.name.split(' ')));
export const candidate = (w, occ, o = {}, used = names(w)) => { const c = makeOne(w, -1, occ, null, used, { level: 2, ...o }); personState(c); practiceState(c); return c; };
// They know nobody, and nobody knows them. `who` is a candidate, or a calling to make one up for.
export function join(w, who, { room = 'hangar', aff = 0, hours = 0, wary = 0 } = {}) {
  const bed = berth(w); if (bed == null) return null; const c = typeof who === 'string' ? candidate(w, who, { level: 5 }) : who, shared = alive(w).find((o) => o.bed === bed); Object.assign(c, { id: w.crew.length, bed });
  const at = shut(room) || !ROOM[room] ? stead('hangar') : room, s = pick(w, ROOM[at].free); Object.assign(c, { x: s.x, y: s.y, room: at, trail: [{ x: s.x, y: s.y }], joined: w.t });
  for (const o of w.crew) { const dead = o.status === 'dead'; c.rel[o.id] = { aff: dead ? 0 : Math.round(gauss(w) * 7 + aff), fam: 0, rom: 0, tag: null }; o.rel[c.id] = { aff: dead ? 0 : Math.round(gauss(w) * 7 - wary), fam: 0, rom: 0, tag: null }; }
  const mates = alive(w).filter((o) => o.dept === c.dept).length, watch = c.dept === 'engineering' && [360, 840, 1320].find((s) => !alive(w).some((o) => o.dept === 'engineering' && o.shift === s)); c.shift = !shared && !c.young && watch ? watch : shared ? { 360: 1320, 840: 360, 1320: 840 }[shared.shift] : c.young ? 360 : [360, 840, 1320][mates % 3]; if (hours) for (const k in c.prac) c.prac[k] += hours;
  w.crew.push(c); think(w, c, 'A place to stop', 12, 90); remember(w, c, `Came aboard ${SHIP.name.replace(/^The /, 'the ')}.`, 9); for (const o of alive(w)) if (o !== c) think(w, o, `${c.name} has joined us`, 5, 40);
  const job = c.bent ? `${c.young ? 'an apprentice' : 'a pair of hands'}, with a feeling for ${OCCUPATIONS[c.bent].skills[0].toLowerCase()}` : an(plain(c.occ));
  log(w, 'social', `${c.name}, ${job}, is one of the crew now.`, { chars: [c.id], room: at, sev: 3, fx: 'cheer', why: `${SPECIES[c.species].name}, ${c.age}. There are ${alive(w).length} of you${shared ? `, and they are taking turns with ${shared.name} for a bunk` : `, and ${bunks(w).length || 'no'} bunk${bunks(w).length === 1 ? '' : 's'} left`}.` }); return c;
}

// What the place is shortest of, first: the trades that nobody aboard has, and that there is a room for.
const TRADES = { botanist: 3, lifetech: 3, engineer: 4, hullmech: 3, reactortech: 3, physician: 2, pharmacist: 1.5, reclaimer: 2, custodian: 1, pilot: 2.4, prospector: 1.6, astrogator: 1, commsofficer: 1.2, machinist: 2.4, cook: 1.2, foodmech: 1.6, xenobiologist: 1.2, xenochemist: 1.6, researcher: 1, archivist: 0.8, xenoarchaeologist: 1.1, securitychief: 0.6, securityofficer: 1.2, quartermaster: 1.2, dockhand: 1.2, wardweaver: 1, technomancer: 0.8, roboticist: 1 };
const ROOMS = { reclaimer: 'waste', roboticist: 'androids' };
export function wanted(w, n = 1, only = null) {
  const have = {}; for (const c of alive(w)) for (const k of [c.occ, c.bent]) if (k) have[k] = (have[k] || 0) + 1; const l = (only || Object.keys(TRADES)).slice(), out = [], v = (o) => (TRADES[o] || 1) / (1 + 2.4 * (have[o] || 0)) * (thin[o] || (shut(ROOMS[o] || OCCUPATIONS[o].room) ? 0.25 : 1));
  // Whatever the ship cannot do without, and has nobody to spare for, comes well before the rest.
  const thin = {}; for (const k in COVER) { const d = COVER[k].n - onHand(alive(w), k); if (d > 0) thin[COVER[k].occ] = 1 + 1.6 * d; }
  while (out.length < n && l.length) { const o = weighted(w, l, v); l.splice(l.indexOf(o), 1); out.push(o); } return out;
}

// --- the decisions ----------------------------------------------------------------------------------------
const FULL = 'There is nowhere for anybody else to sleep.', full = (w) => !berths(w);
const callingOf = (c) => plain(c.bent || c.occ), PAY = { food: 'food', parts: 'spare parts' };
const fill = (s, i, e) => { const l = i.data.who || [], t = (n) => (l[n] ? callingOf(l[n]) : '');
  return s.replace(/\{(\d)\}/g, (_, n) => l[n]?.name || '').replace('{job}', an(t(0))).replace('{job2}', an(t(1))).replace('{ajob}', an(t(0))).replace('{ajob2}', an(t(1))).replace('{ajob3}', an(t(2))).replace('{age}', l[0]?.age).replace('{rank}', l[0]?.rarity || '').replace('{kin}', l[0] ? an(SPECIES[l[0].species].name.toLowerCase()) : '').replace('{after}', i.data.after || '').replace('{hid}', i.data.hid || '').replace('{price}', `${i.data.n} ${PAY[i.data.pay]}`).replace(/\{e\}/g, e?.name || '').replace(/^./, (x) => x.toUpperCase()); };
export const gains = (w, g = {}) => { if (g.calm) for (const c of alive(w)) { think(w, c, 'We did right by somebody', 3, 40); c.psych.stress = clamp(c.psych.stress - g.calm, 0, 100); } if (g.res && !w.restore) for (const k in g.res) add(w, k, g.res[k], 'Found'); else if (g.res || g.dark) apply(w, { res: g.res, ...(w.restore ? { dark: g.dark } : {}) }); };
const priced = (w, i, m) => ({ ...(m.cost || {}), ...(m.pay ? { [i.data.pay]: Math.round(i.data.n * m.pay) } : {}) });
const said = (c) => Object.entries(c).map(([k, n]) => `${n} ${k === 'oxygen' ? 'air' : RES_NAMES[k]}`).join(' and ');
const option = (d, [label, hint, ok, m = {}]) => ({
  label: (w, i) => fill(label, i), hint: (w, i) => fill(m.pay ? `Costs ${said(priced(w, i, m))}. ${hint}` : hint, i), skills: m.skills, hard: m.hard, ...(m.skills ? {} : { odds: 1 }),
  when: (w, i) => (m.both ? berths(w) > 1 && i.data.who.length > 1 : !!i.data.who?.[m.pick || 0]) && Object.entries(priced(w, i, m)).every(([k, n]) => m.woke || w.res[k] >= n),
  act(w, i, won, e) {
    const [text, more] = won ? [ok, m] : m.no; if (!won && m.lost) return fill(text, i, e); let ill = false; const cost = priced(w, i, m); for (const k in cost) { const got = use(w, k, cost[k], 'New people'); if (m.woke && got < cost[k] * 0.9) ill = true; }
    if (more.hurt && e) hurt(w, e, Math.min(more.hurt, Math.max(0, e.needs.health - 15)), 'hurt helping somebody aboard');
    const l = (m.both ? [0, 1] : [m.pick || 0]).map((n) => join(w, i.data.who[n], { room: d.room, aff: m.aff || 0, hours: m.hours || 0, wary: m.wary || 0 })).filter(Boolean); if (!l.length) return FULL;
    for (const c of l) { if (m.hungry) c.needs.hunger = 25; if (m.old) c.age = Math.max(c.age, 71); if (ill) { c.needs.health = 40; afflict(w, c, 'drowse', 40, 'and it was a long sleep'); } if (e && e !== c) { c.rel[e.id].aff = 50; e.rel[c.id].aff = 25; } } if (l[1]) { l[0].rel[l[1].id].aff = l[1].rel[l[0].id].aff = 45; l[0].rel[l[1].id].fam = l[1].rel[l[0].id].fam = 60; }
    if (m.woke && w.restore) w.restore.sleepers.pop(); if (won) gains(w, m.gain); return `${fill(text, i, e)}${ill ? ' There was not enough medicine, and they are not at all well.' : ''}`;
  },
});
const kinds = {};
for (const k in RECRUITS) { const d = RECRUITS[k];
  kinds[k] = { rest: 0, hours: d.hours, recruit: true, gone: (w, i) => full(w) || !i.data.who?.length, end: (w, i) => { delete i.data.who; }, title: () => d.title, text: (w, i) => fill(d.text, i).replace(/\*/g, ''), leave: (w, i) => fill(d.leave, i),
    options: { ...Object.fromEntries(d.yes.map((x, n) => ['y' + n, option(d, x)])), no: { label: (w, i) => fill(d.no[0], i), hint: d.no[1], odds: 1, act(w, i) { gains(w, d.no[3]); return fill(d.no[2], i); } } } }; }
teach({
  // What was behind a door. Always asked once, when it has been opened.
  behind: {
    rest: 0, hours: 20, gone: (w, i) => !WINGS_SHUT[i.data.wing],
    title: (w, i) => WINGS_SHUT[i.data.wing].find[0], text: (w, i) => WINGS_SHUT[i.data.wing].find[1],
    options: Object.fromEntries([0, 1].map((n) => ['o' + n, { label: (w, i) => WINGS_SHUT[i.data.wing].find[2][n][0], hint: (w, i) => WINGS_SHUT[i.data.wing].find[2][n][1], odds: 1, act(w, i) { const o = WINGS_SHUT[i.data.wing].find[2][n], got = apply(w, o[2]); return `${o[3]}${got.length ? ` (${got.join(', ')}.)` : ''}`; } }])),
    leave: () => 'Nobody was told what to do about it, so somebody put a sheet over it.',
  },
  ...kinds,
});

// Everything that a way of joining needs to know before it is put to you.
export function prepareRecruit(w, kind, occ = null) {
  const d = RECRUITS[kind], q = d.who, used = names(w), only = occ ? [occ] : q.occ ? [q.occ] : q.occs, jobs = wanted(w, q.n, only), pay = chance(w, 0.5) ? 'food' : 'parts';
  const who = Array.from({ length: q.n }, (_, n) => candidate(w, jobs[n] || jobs[0], { level: int(w, q.level[0], q.level[1]), young: q.young, rarity: rollRarity(w, q.rarity || 0, w.hires.dry || 0) }, used)); w.hires.dry = who.some((c) => ['epic', 'legendary'].includes(c.rarity)) ? 0 : (w.hires.dry || 0) + 1;
  return { who, room: stead(d.room), hid: pick(w, HIDING), pay, n: pay === 'food' ? int(w, 5, 9) * 5 : int(w, 4, 7) * 4 };
}

// Once an hour. Two in the first five days, four or so in the first fortnight, and then one every few days.
export function hiresHour(w) {
  const H = w.hires; if (w.jump || !alive(w).length || (w.t < H.next && !(w.grateful?.t <= w.t)) || openIncident(w) || w.followups.some((f) => f.kind === 'behind' || RECRUITS[f.kind])) return;
  const G = w.grateful; if (G?.who && w.t >= G.t) { if (full(w)) { G.t = w.t + DAY; log(w, 'command', `${G.who.name} would like to stay, and there is no bunk.`, { room: 'hangar', sev: 2, key: 'guestbunk', cool: 3 * DAY, why: 'They will wait nearby until there is one.' }); } else { w.grateful = null; w.followups.push({ kind: 'guest', at: w.t, data: { who: [G.who], room: stead('hangar'), hid: '', pay: 'food', n: 0, after: G.title } }); return; } } else if (G && w.t >= G.t) { w.grateful = null; if (!full(w)) { w.followups.push({ kind: 'grateful', at: w.t, data: { ...prepareRecruit(w, 'grateful', OCCUPATIONS[G.occ] ? G.occ : null), after: G.title } }); return; } }
  const wait = (lo, hi) => { H.next = w.t + Math.round(range(w, lo, hi) * DAY); };
  if (w.t < H.next) return;
  if (full(w)) { log(w, 'command', FULL, { sev: 2, key: 'nobunk', cool: 6 * DAY, why: w.restore && shut('quartersB') ? 'There are twenty bunks behind the door of the Bunk wing. Nobody new will come aboard until there is room.' : 'Nobody new will come aboard until there is room.' }); return wait(0.7, 1.2); }
  const have = (o) => alive(w).some((c) => c.occ === o || c.bent === o), early = w.t < 360 + 5 * DAY, l = Object.keys(RECRUITS).filter((k) => { const d = RECRUITS[k]; return d.weight !== 0 && !(d.on === 'derelict' && !w.restore) && !(d.on === 'whole' && w.restore) && !(d.once && H.met.includes(k)) && !(d.needs && shut(d.needs)) && !(d.sleepers && !w.restore?.sleepers.length) && !(d.wings && (w.restore?.opened.length || 0) < d.wings) && !(d.after && w.t < 360 + d.after * DAY); });
  const pool = l.length > 2 ? l.filter((k) => !H.met.slice(-2).includes(k)) : l, kind = weighted(w, pool, (k) => { const v = RECRUITS[k].weight; return (typeof v === 'function' ? v(w, have) : v) * (H.met.includes(k) ? 0.5 : 1) * (k === 'young' && !H.met.includes('young') ? 1.6 : 1); });
  H.met.push(kind); H.n++; w.followups.push({ kind, at: w.t, data: prepareRecruit(w, kind) });
  if (H.n === 1) wait(1.5, 2.6); else if (w.t < 360 + 13 * DAY && !early) wait(3, 4.2); else if (early) wait(2.6, 3.6); else wait(2, 3.2);
}
