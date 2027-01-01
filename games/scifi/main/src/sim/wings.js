// The cultures aboard, and the crews the ship cannot do without. Cargo drifts toward
// being a kingdom, and the scientists toward being a priesthood. Nothing stops either for
// good: they can be pushed back, and it always hurts somebody's feelings.
import { WING, SIDES, DECREES, WANTS, VITAL, CURBS, QUIRKS, OMENS } from '../data/wings.js?v=69adc47630';
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { ROOM, baseOf, shut } from './map.js?v=69adc47630';
import { skill } from './crew.js?v=69adc47630';
import { use, add } from './systems.js?v=69adc47630';
import { turnOut } from './trade.js?v=69adc47630';
import { reputation, precedent } from './strain.js?v=69adc47630';
import { clamp, chance, pick, int, log, think, remember, alive, byId, cap, lower, DAY } from './util.js?v=69adc47630';

export const wingsState = () => ({
  wings: Object.fromEntries(Object.keys(WING).map((k) => [k, { pride: WING[k].start, lead: null, title: null, customs: 0, slack: 0, free: false, omens: k === 'arcana' ? 8 : 0, told: 0, hoard: { food: 0, parts: 0 }, curbed: -9999, sore: 0 }])),
  crews: Object.fromEntries(Object.keys(VITAL).map((k) => [k, { asked: 0, slack: 0 }])), labs: { heat: 34, bio: 0, chem: 0, med: 0, reckless: 0 },
});
const among = (d, c) => !d.not?.includes(c.occ) && !!(d.occs?.includes(c.occ) || d.depts?.includes(c.dept));
export const wingOf = (c) => Object.keys(WING).find((k) => among(WING[k], c)) || null;
export const wingAt = (room) => Object.keys(WING).find((k) => WING[k].rooms.includes(baseOf(room))) || null;
export const wingMembers = (w, k) => alive(w).filter((c) => wingOf(c) === k);
// A culture wants two people in it. Until there are, there is nothing there to drift, or to put up with. Once it has
// begun, whatever the Circle keeps shut goes on working loose even if they are all gone: `woke` is when it did.
export const FEW = 2;
export const stirring = (w, k) => wingMembers(w, k).length >= FEW || (k === 'arcana' && !!w.wings.arcana.woke && !shut('thaumic'));
// Cultures that had begun to grow in an empty wing, before 0.286, are put back to nothing, and what they had put aside is given back.
export function wakeUp(w) {
  for (const k in WING) { const g = w.wings[k]; if (g.woke != null) continue; if (wingMembers(w, k).length >= FEW || (k === 'arcana' && !w.restore)) { g.woke = w.t; continue; } g.pride = 0; if (!w.restore) continue; for (const r in g.hoard) if (g.hoard[r] >= 1) add(w, r, g.hoard[r]); Object.assign(g, wingsState().wings[k], { pride: 0 }); }
}
export const crewMembers = (w, k) => alive(w).filter((c) => among(VITAL[k], c));
export const sideOf = (c) => Object.keys(SIDES).find((k) => SIDES[k].occs.includes(c.occ)) || null;
export const learned = (c) => wingOf(c) === 'science';
export const stage = (w, k) => WING[k].stages.reduce((s, x, i) => (w.wings[k].pride >= x.at ? i : s), 0);
export const leader = (w, k) => (w.wings[k]?.lead == null ? null : byId(w, w.wings[k].lead));
export const slacking = (w, c) => { const k = wingOf(c); if (k && w.wings[k].slack > w.t) return k; return Object.keys(VITAL).find((x) => w.crews[x].slack > w.t && among(VITAL[x], c)) || null; };
// True where somebody has walked into a place that considers itself a border.
export const foreign = (w, c, room) => { const k = wingAt(room); return k && k !== wingOf(c) && stage(w, k) >= 3 ? k : null; };
const mean = (l, f) => l.reduce((s, c) => s + f(c), 0) / (l.length || 1);
const shift = (w, k, n) => { w.wings[k].pride = clamp(w.wings[k].pride + n, 0, 100); };
const mood = (w, c, label, v, hours, loyal = 0) => { think(w, c, label, v, hours); c.psych.loyalty = clamp(c.psych.loyalty + loyal, 0, 100); };

export function wingsHour(w) {
  for (const k in WING) {
    const g = w.wings[k], d = WING[k], l = wingMembers(w, k), was = stage(w, k); if (l.length < FEW) { g.pride = g.woke != null ? Math.max(0, g.pride - 0.3) : 0; continue; }
    if (g.woke == null) { g.woke = w.t; g.pride = Math.max(g.pride, d.start); if (k === 'arcana') g.omens = 8; }
    // It always goes the same way. How fast depends on how they are being treated.
    const push = 0.55 + mean(l, (c) => c.psych.stress) * 0.009 + mean(l, (c) => c.psych.boredom) * 0.005 + (60 - mean(l, (c) => c.psych.loyalty)) * 0.009 + reputation(w, 'harsh') * 0.03;
    if (g.pride < d.ceiling) shift(w, k, d.insular * clamp(push, 0.3, 2)); else shift(w, k, -0.1);
    if (chance(w, 0.12)) for (const a of l) for (const b of l) if (a !== b && a.rel[b.id].aff < 60 && !(k === 'science' && sideOf(a) !== sideOf(b))) a.rel[b.id].aff += g.pride * 0.008;
    settle(w, k, was, l);
  }
  if (stirring(w, 'cargo')) kingdom(w); if (stirring(w, 'science')) { faculty(w); rivalry(w); } if (stirring(w, 'arcana')) circle(w);
}
function settle(w, k, was, l) {
  const g = w.wings[k], d = WING[k], now = stage(w, k), room = d.rooms[0], place = d.name;
  if (g.lead != null) { const c = byId(w, g.lead); if (c.status === 'dead' || wingOf(c) !== k || now < 1) { g.lead = null; if (now < 2) { if (c.status !== 'dead') log(w, 'social', `Nobody calls ${c.name} ${g.title} any more. It seems to have been a joke all along.`, { chars: [c.id], room }); g.title = null; } } }
  if (now >= 2 && g.lead == null) {
    const c = l.filter((x) => x.status === 'ok').sort((a, b) => rank(b) - rank(a))[0]; if (!c) return;
    const again = g.title; g.lead = c.id; g.title ||= pick(w, d.titles); remember(w, c, `Became ${g.title}.`, 8); think(w, c, 'They listen to me here', 8, 120);
    log(w, 'social', again ? `${c.name} is ${g.title} now. There was no vote.` : `${cap(d.people)} have started calling ${c.name} “${g.title}”. ${c.name} has not objected.`, { chars: [c.id], room, sev: 2, why: `${c.drives.ambition > 0.55 ? 'Ambition' : 'Seniority'}, and a crew that would rather ask one of their own.` });
  }
  if (now > was) log(w, 'social', `Things have changed in ${lower(place)}. ${d.stages[now].note}`, { room, sev: 2, why: d.about, key: `stage${k}${now}`, cool: DAY * 5 });
  if (now > g.customs && chance(w, 0.08)) log(w, 'social', `There is a new custom in ${lower(place)}. ${d.customs[g.customs++]}`, { room, sev: now >= 3 ? 2 : 1, why: d.about });
  if (now >= 3 && g.lead != null) for (const c of l) if (c.id !== g.lead && chance(w, 0.02)) think(w, c, 'We look after our own', 5, 60);
}
const rank = (c) => c.drives.ambition * 14 + skill(c, 'Leadership') * 0.6 + skill(c, 'Persuasion') * 0.3 + c.drives.sociability * 4 + (OCCUPATIONS[c.occ].menial ? 0 : 3);

// --- the kingdom ------------------------------------------------------------
// A share of what comes aboard stays below. That is what makes them hard to starve out.
function kingdom(w) {
  const g = w.wings.cargo, s = stage(w, 'cargo'), h = g.hoard;
  if (s >= 1 && h.food < 140) h.food += use(w, 'food', 0.25 + s * 0.3, 'Put aside by cargo'); if (s >= 2 && h.parts < 80) h.parts += use(w, 'parts', s * 0.09, 'Put aside by cargo');
  if (g.free && w.t % DAY === 720) { add(w, 'parts', 7, 'Tribute from Cargo'); add(w, 'food', 9, 'Tribute from Cargo'); log(w, 'work', 'Cargo has sent up its tribute: some parts, some tins and a rude drawing.', { room: 'cargo', key: 'tribute', cool: DAY * 3 }); }
  if (s >= 2 && chance(w, 0.02 + s * 0.008)) {
    const d = pick(w, DECREES); for (const c of wingMembers(w, 'cargo')) { if (d.fun) { c.needs.recreation = clamp(c.needs.recreation + d.fun * 2, 0, 100); c.low ||= { until: w.t + 480, why: 'It is a holiday in Cargo' }; } if (d.stress) c.psych.stress = clamp(c.psych.stress + d.stress, 0, 100); if (d.aff) for (const o of alive(w)) if (o !== c) c.rel[o.id].aff += d.aff; }
    if (d.pride) shift(w, 'cargo', d.pride); if (d.parts) use(w, 'parts', -d.parts); if (d.authority) w.authority = clamp(w.authority + d.authority, 0, 100);
    log(w, 'social', d.text, { room: 'cargo', sev: 2, why: WING.cargo.about, key: 'decree' + DECREES.indexOf(d), cool: DAY * 9 });
  }
}
export function skim(w, k) { const g = w.wings[k], cut = g.free ? 0.2 : [0, 0.05, 0.2, 0.35, 0.5][stage(w, k)]; if (cut >= 0.2) { g.hoard.parts = Math.min(80, g.hoard.parts + 2); log(w, 'work', `Cargo reports ${pick(w, ['a light pod', 'some breakage', 'a clerical difference'])}. It is always about the same amount.`, { room: 'cargo', key: 'skim', cool: DAY * 2, why: 'They keep a share now.' }); } return 1 - cut; }

// --- the faculty ------------------------------------------------------------
// Fondness for outsiders wears off, and outsiders notice.
function faculty(w) { const s = stage(w, 'science'); if (s) for (const c of alive(w)) if (learned(c)) for (const o of alive(w)) if (!learned(o) && c.rel[o.id].tag !== 'partner' && c.rel[o.id].aff > -18) c.rel[o.id].aff -= 0.035 * s; }
export function snub(w, a, b) {
  think(w, b, 'Talked down to by a scientist', -5, 16); b.psych.stress = clamp(b.psych.stress + 2, 0, 100);
  log(w, 'social', `${a.name} ${pick(w, ['told {b} that it was “complicated”', 'asked {b} for somebody more senior', 'corrected {b}, and then corrected the apology', 'explained {b}’s own job to {b}', 'answered {b} in a language that {b} does not speak'])}.`.replaceAll('{b}', b.name), { chars: [a.id, b.id], room: a.room, key: 'snub' + a.id, cool: DAY * 2, why: `${a.name} is a ${OCCUPATIONS[a.occ].name.toLowerCase()}, and ${b.name} is only a ${OCCUPATIONS[b.occ].name.toLowerCase()}.` });
}
function rivalry(w) {
  const L = w.labs, all = wingMembers(w, 'science'); if (all.length < 3) return; const s = [L.bio, L.chem, L.med];
  const want = 26 + mean(all, (c) => c.drives.ambition) * 48 + mean(all, (c) => c.psych.stress) * 0.4 + Math.min(18, (Math.max(...s) - Math.min(...s)) * 3);
  L.heat = clamp(L.heat + (want - L.heat) * 0.03, 0, 100);
  if (L.heat > 45) for (const a of all) for (const b of all) if (sideOf(a) && sideOf(b) && sideOf(a) !== sideOf(b) && a.rel[b.id].aff > -45) a.rel[b.id].aff -= (L.heat - 45) * 0.006;
}
// Called when a laboratory finishes a piece of work. Now and then it is a proper result.
export function result(w, c, side, sk) {
  if (!chance(w, 0.06 + sk * 0.012)) return; const L = w.labs; L[side]++; L.heat = clamp(L.heat + 2, 0, 100);
  think(w, c, 'A real result', 8, 40); for (const o of wingMembers(w, 'science')) if (sideOf(o) && sideOf(o) !== side && o.drives.ambition > 0.4) think(w, o, 'The other lab got there first', -5, 30);
  log(w, 'work', `${c.name} has a result for ${SIDES[side].name}. The score is ${L.bio} to xenobiology, ${L.chem} to xenochemistry and ${L.med} to medicine, and it is painted on the corridor wall.`, { chars: [c.id], room: SIDES[side].room, fx: 'cheer', key: 'result' + side, cool: DAY });
}

// --- the circle ---------------------------------------------------------------
// They are no trouble. Something that they keep shut is, and it works itself loose: in about a
// month if they are well, rested and left with strong wards, and in little more than a week if not.
export const omensPerDay = (w) => { const l = wingMembers(w, 'arcana'); return 24 * (0.125 + Math.max(0, 60 - w.wards) * 0.0045 + Math.max(0, mean(l, (c) => c.psych.stress) - 40) * 0.004 + Math.max(0, 50 - mean(l, (c) => c.psych.loyalty)) * 0.003 + reputation(w, 'harsh') * 0.012 + (l.length < 2 ? 0.02 : 0)); };
function circle(w) {
  const g = w.wings.arcana, l = wingMembers(w, 'arcana'), up = l.filter((c) => c.status === 'ok'), a = up.length ? pick(w, up) : null; g.omens = clamp(g.omens + omensPerDay(w) / 24, 0, 100); if (g.omens < 30) g.told = 0;
  if (a && chance(w, 0.03)) log(w, 'odd', pick(w, QUIRKS).replaceAll('{a}', a.name), { chars: [a.id], room: 'thaumic', sev: 1, key: 'quirk', cool: DAY, fx: 'hush', why: 'It is only the Circle. It does no harm.' });
  const o = OMENS[g.told]; if (o && a && g.omens >= o[0]) { g.told++; log(w, 'odd', o[1].replaceAll('{a}', a.name), { chars: [a.id], room: 'thaumic', sev: g.told > 1 ? 3 : 2, fx: 'hush', why: 'Something that the Circle keeps shut is working loose. You can do something about it under Crew, Cultures.' }); }
  if (g.omens >= 100 && !w.followups.some((f) => f.kind === 'unravel') && !w.incidents.some((i) => i.kind === 'unravel' && !i.result)) w.followups.push({ kind: 'unravel', at: w.t, data: { room: 'thaumic', chars: up.slice(0, 3).map((c) => c.id), how: int(w, 0, 2) } });
}
export const settleOmens = (w, n) => { const g = w.wings.arcana; g.omens = clamp(n, 0, 99); g.told = OMENS.filter(([at]) => n >= at).length; };

// --- what the commander can do about it -------------------------------------
export const curbReady = (w, k) => w.t - w.wings[k].curbed >= DAY * 1.5;
export function curb(w, k, key) {
  const d = CURBS[k]?.[key], g = w.wings[k], l = k && wingMembers(w, k); if (!d || !curbReady(w, k) || !l.length || !stirring(w, k)) return;
  for (const r in d.cost || {}) if (w.res[r] < d.cost[r]) return; for (const r in d.cost || {}) use(w, r, d.cost[r]);
  g.curbed = w.t; const boss = leader(w, k), say = (text, why = '') => log(w, 'command', text, { sev: 3, room: WING[k].rooms[0], chars: boss ? [boss.id] : [], why }), others = alive(w).filter((c) => !l.includes(c));
  if (key === 'tea') { shift(w, k, -18); settleOmens(w, g.omens - 40); for (const c of l) { mood(w, c, 'The commander came to tea', 9, 72, 5); c.psych.stress = clamp(c.psych.stress - 12, 0, 100); } say('You had tea with the Circle. Somebody mentioned the thing in the middle of the floor, and once it had been mentioned, somebody got up and saw to it.', 'The cups were already out when you arrived.'); }
  if (key === 'redraw') { settleOmens(w, g.omens - 60); w.wards = clamp(w.wards + 10, 0, 100); for (const c of l) { mood(w, c, 'On my knees with a piece of chalk', -4, 36, 1); c.psych.stress = clamp(c.psych.stress + 5, 0, 100); } say('Every circle aboard has been rubbed out and drawn again, in silver. It took all day. Nobody will say what the old ones looked like by the end.'); }
  if (key === 'hours') { shift(w, k, -25); settleOmens(w, g.omens + 10); for (const c of l) mood(w, c, 'Made to have lunch at lunchtime', -5, 72, -3); say('The Circle is keeping normal hours. They are at breakfast with everybody else, looking at the eggs with great suspicion.', 'Whatever they were doing at four in the morning is not being done.'); }
  if (key === 'letbe') { shift(w, k, 6); settleOmens(w, g.omens + 20); w.wards = clamp(w.wards + 20, 0, 100); for (const c of l) { mood(w, c, 'Trusted to know what we are doing', 8, 120, 5); c.psych.stress = clamp(c.psych.stress - 10, 0, 100); } say('You have told the Circle to do as it thinks best. The wards have not been this strong in years. There is a light under their door, and it is not always the same colour.'); }
  if (key === 'dine') { shift(w, k, -10); for (const c of l) { mood(w, c, 'Dinner at the commander’s table', 8, 60, 4); for (const o of alive(w)) if (o !== c) c.rel[o.id].aff = clamp(c.rel[o.id].aff + 3, -100, 100); } say('The cargo crew came to dinner. They brought their own forks, and most of them left with yours.'); }
  if (key === 'audit') { const f = Math.round(g.hoard.food), p = Math.round(g.hoard.parts); add(w, 'food', f); add(w, 'parts', p); g.hoard = { food: 0, parts: 0 }; const more = turnOut(w); shift(w, k, -17); g.sore = w.t + 4 * DAY; for (const c of l) mood(w, c, 'They went through our things', -10, 96, -8); say(`Everything in Cargo has been counted. ${f + p > 4 || more ? `${f} food and ${p} parts have come back upstairs${more ? `, and with them ${more} from shipments that were never reported` : ''}.` : 'There was nothing extra to find, which they have pointed out.'}`, 'They watched in silence, and somebody was sharpening something.'); }
  if (key === 'scatter') {
    const c = boss || l.filter((x) => x.status === 'ok').sort((a, b) => rank(b) - rank(a))[0]; if (c) { c.dept = 'provisions'; c.area = 'foodproc'; c.occ = 'processor'; mood(w, c, 'Taken from my own people', -16, 168, -16); c.psych.stress = clamp(c.psych.stress + 14, 0, 100); for (const o of l) if (o !== c) { mood(w, o, `${c.name} was taken from us`, -11, 120, -12); o.psych.stress = clamp(o.psych.stress + 8, 0, 100); } }
    shift(w, k, -36); g.free = false; g.lead = g.title = null; g.sore = w.t + 6 * DAY; precedent(w, 'harsh', 'scatter', 'You broke up the cargo crew.', 2.5, 12); say(`${c ? `${c.name} works in Food Processing now. ` : ''}Somebody has taken the flag down, and folded it very carefully.`, 'It was that or a border.');
  }
  if (key === 'crown') { g.free = true; shift(w, k, 12); w.authority = clamp(w.authority - 8, 0, 100); for (const c of l) { mood(w, c, 'We answer to our own', 13, 168, 10); c.psych.stress = clamp(c.psych.stress - 15, 0, 100); } for (const o of others) if (o.drives.ambition > 0.55) think(w, o, 'Others get their own way', -5, 72); say('You have recognised the Kingdom of Cargo. There was a ceremony. You were given a small medal, and a visitor’s pass.'); }
  if (key === 'mix') { shift(w, k, -13); for (const c of l) { mood(w, c, 'Made to sit with laypeople', -6, 48, -3); for (const o of others) { c.rel[o.id].aff = clamp(c.rel[o.id].aff + 6, -100, 100); o.rel[c.id].aff = clamp(o.rel[c.id].aff + 4, -100, 100); } } say('The scientists were seated one to a table. Two of them learned somebody’s name.'); }
  if (key === 'mop') { shift(w, k, -24); w.labs.heat = clamp(w.labs.heat - 14, 0, 100); g.sore = w.t + 5 * DAY; for (const c of l) { mood(w, c, 'I have a doctorate, and a mop', -13, 96, -9); c.psych.stress = clamp(c.psych.stress + 8, 0, 100); } for (const o of others) think(w, o, 'The scientists are mopping', 7, 48); for (const r in w.rooms) w.rooms[r].dirt = Math.max(0, w.rooms[r].dirt - 28); say('The scientists have mopped the ship from end to end. Attendance in the corridors was very good.'); }
  if (key === 'share') { const c = l.filter((x) => x.status === 'ok').sort((a, b) => skill(b, 'Leadership') + skill(b, 'Diplomacy') - skill(a, 'Leadership') - skill(a, 'Diplomacy'))[0] || l[0], ok = chance(w, clamp(0.4 + (skill(c, 'Leadership') + skill(c, 'Diplomacy')) * 0.022, 0.2, 0.92)); if (ok) { w.labs.heat = 10; shift(w, k, -4); } else w.labs.heat = clamp(w.labs.heat + 14, 0, 100); for (const x of l) { mood(w, x, ok ? 'Something worth doing together' : 'Made to work with THEM', ok ? 9 : -8, 96, ok ? 4 : -2); if (ok) for (const y of l) if (y !== x) x.rel[y.id].aff = clamp(x.rel[y.id].aff + 14, -100, 100); } say(ok ? `${c.name} put all three labs in one room with one problem and one kettle. They have not agreed on anything, and are having a wonderful time.` : `${c.name} put all three labs in one room. There are now three projects, and a tape line.`); }
  if (key === 'fund') { shift(w, k, 9); w.labs.heat = clamp(w.labs.heat + 12, 0, 100); for (const c of l) { mood(w, c, 'Properly funded, at last', 11, 120, 6); c.psych.motivation = clamp(c.psych.motivation + 25, 0, 100); } add(w, 'medical', 20); w.labs[pick(w, ['bio', 'chem', 'med'])] += int(w, 1, 2); for (const o of others) if (o.drives.greed > 0.5) think(w, o, 'Others get treated better', -5, 48); say('The scientists have been given everything on their list. There is already a second list.'); }
}
export function downTools(w, k, hours) { const g = w.wings[k] || w.crews[k]; g.slack = w.t + hours * 60; for (const c of WING[k] ? wingMembers(w, k) : crewMembers(w, k)) { think(w, c, 'Working to rule', 3, hours); c.psych.loyalty = clamp(c.psych.loyalty - 4, 0, 100); } }
export const wantOf = (w, k) => WANTS[(Object.keys(VITAL).indexOf(k) + Math.floor(w.t / (DAY * 6))) % WANTS.length];
export const denOf = (k) => ROOM[WING[k].rooms[0]];
