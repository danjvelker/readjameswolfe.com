// Why anyone does anything. Every option open to a person is scored as a sum of
// labelled contributions; the labels are kept, so the UI can explain the result.
import { STUDIES, company, subjectFor } from './study.js?v=69adc47630';
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { INTERESTS } from '../data/interests.js?v=69adc47630';
import { WORK } from '../data/work.js?v=69adc47630';
import { invitation, isFest, said } from './festivals.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS, shut, stead, unsealed, roomDistance, alike, nearest, distanceField, idx } from './map.js?v=69adc47630';
import { bestSkill, skill, discipline } from './crew.js?v=69adc47630';
import { knack } from './practice.js?v=69adc47630';
import { growing, settled, mentors } from './growth.js?v=69adc47630';
import { isClown, stageFor, patter } from './clown.js?v=69adc47630';
import { begin, violatesAccess, authorised } from './activities.js?v=69adc47630';
import { TENETS } from '../data/beliefs.js?v=69adc47630';
import { WING } from '../data/wings.js?v=69adc47630';
import { slacking, foreign, wingOf, wingAt, learned, stage, leader } from './wings.js?v=69adc47630';
import { openCases } from './security.js?v=69adc47630';
import { AILMENTS } from '../data/ailments.js?v=69adc47630';
import { worst, bedridden, sickbed } from './health.js?v=69adc47630';
import { suits, staffed, fond, STRICT } from './roles.js?v=69adc47630';
import { plates } from './table.js?v=69adc47630';
import { alive, clamp, chance, pick, gauss, weighted, log, byId, inWindow, minuteOfDay, think, lower, DAY } from './util.js?v=69adc47630';

export const shiftLength = (w) => ({ short: 360, standard: 480, long: 720 })[w.policy.shift];
// The ordinary shape of a day, counted from the start of a person's shift. Most people
// keep to it most of the time; boredom, stress, faith and friends are what pull them off it.
export const BREAK = 60;
export function phase(w, c) {
  const m = (minuteOfDay(w) - c.shift + DAY) % DAY, len = shiftLength(w), half = len / 2;
  return m < half ? 'work' : m < half + BREAK ? 'break' : m < len + BREAK ? 'work' : m < len + 180 ? 'dinner' : m < 870 ? 'free' : m < 1350 ? 'sleep' : 'breakfast';
}
export const PHASES = { work: 'Working', break: 'Midday break', dinner: 'Dinner', free: 'Evening off', sleep: 'Asleep', breakfast: 'Breakfast' };
export const onShift = (w, c) => ['work', 'break'].includes(phase(w, c));
export const bedtime = (w, c) => phase(w, c) === 'sleep';
// The same rooms, and any others aboard that are more of the same.
// People already outside go to whatever is nearest along the line.
const walkTo = (c, id) => { const s = EQUIP_SPOTS[id].use; return distanceField(s.x, s.y)[idx(c.x, c.y)] / 2.5; };
const wide = (l) => l.flatMap(alike);
const EVENINGS = ['hobby', 'mingle', 'relax', 'visit', 'hobby', 'gaze', 'relax'], PLAN = { hobby: 'A night for their hobby', mingle: 'A night with company', relax: 'A quiet night', visit: 'Seeing a friend tonight', gaze: 'A night alone with their thoughts' };
export const planOf = (w, c) => PLAN[EVENINGS[(c.id * 5 + Math.floor((w.t - c.shift) / DAY) * 3) % 7]];
export const activeOrders = (w) => w.orders.filter((o) => o.until > w.t);
export const movementOf = (w, c) => { let best = null, v = 30; for (const m of w.movements) if (!m.ended && (c.conv[m.id] || 0) > v) { best = m; v = c.conv[m.id]; } return best; };
export const fx = (m, k) => (m ? m.tenets.reduce((s, t) => s + (TENETS[t].fx[k] || 0), 0) : 0);

const NEEDS_IT = new Set(['work', 'gaze', 'liberate', 'snoop', 'pilfer', 'hobby']); // nowhere else will do
const LEISURE = new Set(['relax', 'mingle', 'visit', 'wander', 'hobby', 'gaze', 'preach', 'snoop', 'pilfer', 'ritual', 'party', 'study']);

export function options(w, c, onlyRoom = null) {
  const out = [], n = c.needs, d = c.drives, p = c.psych, m = movementOf(w, c), now = phase(w, c), shift = now === 'work', disc = discipline(c);
  const plan = EVENINGS[(c.id * 5 + Math.floor((w.t - c.shift) / DAY) * 3) % 7], fed = Math.max(0, p.boredom - 52) * 0.5 + Math.max(0, p.stress - 58) * 0.4;
  const orders = activeOrders(w).map((o) => ({ o, r: c.orders[o.id] })).filter((x) => x.r && x.r !== 'ignored');
  const add = (kind, label, room, parts, payload = {}) => {
    if (onlyRoom && room !== onlyRoom) return;
    if (!ROOM[room]) return; if (shut(room)) { if (NEEDS_IT.has(kind)) return; room = stead(room); }
    if (LEISURE.has(kind)) {
      if (shift) { parts.push(['Working hours; sense of duty', -(18 + 44 * disc)]); if (fed > 3) parts.push(['Past caring', fed]); } else if (now === 'free') parts.push(['Evening off', 10]); else if (now === 'sleep') parts.push(['Should be in bed', -14]); else if (now !== 'break') parts.push(['Off shift', 4]);
      if (now === 'free' && kind === plan) parts.push([PLAN[plan], 12]);
      for (const { o, r } of orders) if (o.type === 'alert') parts.push(['Red alert', r === 'reluctant' ? -20 : -45]); else if (o.type === 'rest' && kind !== 'pilfer') parts.push(['Told to stand down', 14]);
    }
    if (w.rooms[room].hazard && !payload.task?.emergency && kind !== 'hide') parts.push(['Danger there', -20 - 60 * d.caution]);
    if (violatesAccess(w, c, room) && kind !== 'intervene' && !(kind === 'work' && authorised(c, payload.task))) parts.push(['Room is restricted', -(14 + 50 * d.obedience + (w.policy.security === 'strict' ? 10 : 0))], ...caught);
    const border = kind !== 'intervene' && !payload.task?.emergency && kind !== 'wash' && kind !== 'drink' && foreign(w, c, room);
    if (border) parts.push([`Not welcome in ${WING[border].name}`, -10 - 10 * d.caution]);
    if (LEISURE.has(kind) && aloof && kind !== 'ritual') { if (wingAt(room) === 'science') parts.push(['Better conversation there', aloof * 4]); else if (['mingle', 'party', 'relax'].includes(kind)) parts.push(['Full of laypeople', -aloof * 4]); }
    parts.push(['Distance', -Math.min(16, (payload.task?.outside ? walkTo(c, payload.task.equip) : roomDistance(c.x, c.y, room)) * 0.12)]);
    out.push({ kind, label, room, parts, payload });
  };
  const urge = (need, k = 105) => Math.pow((100 - n[need]) / 100, 2) * k;

  const caught = w.t - (c.lastCaught ?? -9999) < 4320 ? [['Was caught last time', -(18 + 26 * d.caution)]] : [];
  // --- the body ---
  const fasting = fx(m, 'fast');
  const meal = now === 'breakfast' || now === 'dinner';
  const aloof = learned(c) ? stage(w, 'science') : 0, bay = wingOf(c) === 'cargo' ? stage(w, 'cargo') : 0, store = w.wings.cargo.hoard.food;
  // There is a microwave in Cargo, and enough in the pods for a very long siege.
  if (bay && store > 3 && n.hunger < (meal ? 78 : 55)) add('eat', 'Eating by the microwave', 'cargo', [['Hunger', urge('hunger', 135)], ...(meal ? [['Time to eat', 38]] : n.hunger > 22 ? [['It can wait for a mealtime', -16]] : []), ['There is a microwave down here', 4 + bay * 9]]);
  if (n.hunger < (meal ? 78 : 55)) add('eat', meal ? (now === 'dinner' ? 'Having dinner' : 'Having breakfast') : 'Eating', nearest(c.x, c.y, 'mess'), [['Hunger', urge('hunger', 135)], ...(meal ? [[now === 'dinner' ? 'Time for dinner' : 'Time for breakfast', 38]] : n.hunger > 22 ? [['It can wait for a mealtime', -16]] : []), ...(fasting && n.hunger > 15 ? [['Fasting for ' + m.name, -45]] : []), ...(fx(m, 'feast') ? [['A holy meal', 14]] : []), ...(w.res.meals + w.res.food < 2 ? [['There is nothing to eat', -200]] : [])]);
  if (now === 'break' && !(w.t - c.lunched < 360)) { const by = [c.area || 'common', 'common', 'recreation', 'observation', 'mess'].filter((r) => c.room === r || (ROOM[r] && roomDistance(c.x, c.y, r) < 45)); add('lunch', 'Taking a midday break', chance(w, 0.5) && c.room ? c.room : by.length ? pick(w, by) : 'common', [['Midday break', 52], ['Hunger', urge('hunger', 40)]]); }
  if (n.thirst < (shift ? 40 : 65)) add('drink', 'Getting a drink', ['mess', 'common'].map((r) => nearest(c.x, c.y, r)).sort((a, b) => roomDistance(c.x, c.y, a) - roomDistance(c.x, c.y, b))[0], [['Thirst', urge('thirst', 150)], ...(w.res.water < 2 ? [['The taps are dry', -200]] : [])]);
  if (n.rest < 80) add('sleep', 'Sleeping', EQUIP_SPOTS[c.bed].room, [['Tiredness', urge('rest', 95)], ['Fatigue', p.fatigue * 0.15], now === 'sleep' ? ['Their usual bedtime', 40] : shift ? ['Working hours', -14 - 22 * disc] : ['Not yet bedtime', -14], ...(fx(m, 'sleepless') ? [['Sleep is for the inattentive', -16]] : []), ...orders.filter((x) => x.o.type === 'rest').map(() => ['Told to stand down', 25])], { ownBed: true });
  if (n.hygiene < 60) add('wash', 'Washing', nearest(c.x, c.y, 'sanitation'), [['Feels grimy', urge('hygiene', 90)], ...(shift ? [['It can wait until after work', -20]] : []), ...(w.res.water < 40 ? [['The taps are dry', -200]] : [])]);
  const ill = worst(c), abed = bedridden(w, c);
  if (n.health < 62 || abed) add('patient', 'Seeking treatment', sickbed(c), [...(n.health < 62 ? [['In pain', (100 - n.health) * 1.1]] : []), ...(abed ? [[AILMENTS[ill.id].name, 30 + ill.sev * 0.5], ...(w.policy.sick === 'own' ? [] : [['Told to stay in bed', 34]])] : []), ['Reluctance to make a fuss', -18 * d.stoicism]]);
  const here = c.room && w.rooms[c.room].hazard;
  if (n.safety < 60) add('hide', 'Hiding', w.rooms.storage.hazard ? 'quartersA' : 'storage', [['Fear', (100 - n.safety) * 0.8], ['Timidity', (d.caution - 0.5) * 60]]);
  if (here && !out.some((x) => x.kind === 'hide')) add('hide', 'Getting out of there', 'common', [['Danger here', 40 + 40 * d.caution]]);
  if (p.stress > 93) add('meltdown', pick(w, ['Shouting at a bulkhead', 'Crying in a cupboard', 'Throwing things']), c.room || 'common', [['Unbearable stress', (p.stress - 70) * 2.4], ['Composure', -30 * d.stoicism]]);

  // --- company & rest ---
  if (n.recreation < 85) add('relax', pick(w, ['Playing a game', 'Unwinding', 'Watching old serials']), pick(w, wide(['recreation', 'recreation', 'observation', 'common'])), [['Boredom', urge('recreation', 100)], ['Put their feet up', 6 - d.diligence * 8 + p.fatigue * 0.1], ['Stress', p.stress * 0.12]]);
  if (n.social < 85) add('mingle', 'Looking for company', pick(w, wide(['common', 'recreation', 'mess'])), [['Loneliness', urge('social', 110)], ['Sociable nature', (d.sociability - 0.5) * 30]]);
  let friend = null, best = 25;
  for (const id in c.rel) { const o = w.crew[id], r = c.rel[id]; if (o.status !== 'ok' || !o.room || o.act?.kind === 'sleep') continue; const v = r.aff + (r.tag === 'partner' ? 40 : 0) + gauss(w) * 8; if (v > best) { best = v; friend = o; } }
  if (friend) add('visit', `Visiting ${friend.name}`, friend.room, [['Loneliness', urge('social', 90)], [c.rel[friend.id].tag === 'partner' ? 'Love' : 'Friendship', best * 0.24]], { target: friend.id });

  const asked = w.party && invitation(w, c), day = w.party && isFest(w);
  if (w.party && asked) { const there = w.crew.filter((o) => o.act?.kind === 'party').length; add('party', day ? `At ${said(day)}` : 'At the party', w.party.room, [...(day ? asked : []), ['There is a party', day ? 12 : 16], ['Everyone else is there', Math.min(22, there * 2.2)], ['Boredom', p.boredom * 0.3], ['Stress', p.stress * 0.14], ['Sociable nature', (d.sociability - 0.5) * 34], ['Did this recently', -7 * c.recent.filter((r) => r === 'party').length]]); }

  // --- what they care about ---
  for (const it of c.interests) {
    const def = INTERESTS[it.id], room = onlyRoom && wide(def.rooms).includes(onlyRoom) ? onlyRoom : pick(w, wide(def.rooms));
    const parts = [[`Interest in ${def.label}`, it.level * 0.2], ['Wants something meaningful', (100 - n.fulfillment) * 0.18], ['Boredom', urge('recreation', 40)], ['Curiosity', (d.curiosity - 0.5) * 14]];
    if (it.obsessed) parts.push(['OBSESSED', 32]);
    if (c.drift?.id === it.id && c.drift.until > w.t) parts.push(['Would rather do this for a living', 34]);
    if (p.boredom > 45) parts.push(['Tired of the usual', (p.boredom - 45) * 0.25]);
    const rep = c.recent.filter((r) => r === it.id).length; if (rep) parts.push(['Did this recently', -rep * (it.obsessed ? 1.5 : 7)]);
    if (w.policy.workplace === 'forbidden' && ROOM[room].dept && ROOM[room].dept !== c.dept) parts.push(['Workplace hobbies are forbidden', -(8 + 38 * d.obedience)]);
    const task = def.work && Object.values(w.tasks).find((t) => t.type === def.work && t.claims < t.slots + 1 && (t.room === room || def.work === 'clean'));
    if (task) parts.push(['It would even be useful', 5]);
    add('hobby', task ? `${task.label}, for pleasure` : pick(w, def.doing).replace(/^./, (x) => x.toUpperCase()), task ? task.room : room, parts, { interest: it.id, task: task ? { ...task } : undefined });
  }
  const ph = Object.keys(c.awe).filter((k) => c.awe[k] > 28).sort((a, b) => c.awe[b] - c.awe[a])[0], phen = ph && w.phenomena.find((x) => x.id == ph);
  if (phen) { const room = phen.type === 'astronomical' ? 'observation' : phen.person != null && phen.type === 'person' ? byId(w, phen.person).room : phen.creature != null ? w.specimens[phen.creature].room : phen.room; if (room) add('gaze', phen.type === 'specimen' ? `Visiting ${phen.name}` : `Contemplating ${phen.name}`, room, [[phen.type === 'specimen' ? `Fond of ${phen.name}` : `Fascinated by ${phen.name}`, c.awe[ph] * 0.36], ['Did this recently', -11 * c.recent.filter((r) => r === 'gaze').length]], { subject: phen.id }); }
  if (m) {
    const conv = c.conv[m.id];
    if (inWindow(minuteOfDay(w), m.hour, 60) && c.lastRitual !== Math.floor((w.t - m.hour) / DAY)) add('ritual', `Attending ${m.name}`, m.room, [[`Faith in ${m.name}`, 28 + conv * 0.5], ...(m.founder === c.id ? [['They lead it', 25]] : []), ...(w.policy.worship === 'banned' ? [['Gatherings are banned', -30 * d.obedience + (conv > 70 ? 12 : 0)]] : [])], { movement: m.id });
    if (fx(m, 'preach') || m.founder === c.id) add('preach', `Preaching for ${m.name}`, pick(w, wide(['mess', 'common', 'recreation', 'workshop'])), [['The word must spread', conv * 0.3], ['Sociable nature', (d.sociability - 0.5) * 24], ['Did this recently', -9 * c.recent.filter((r) => r === 'preach').length]], { movement: m.id });
    if (fx(m, 'liberate') && conv > 65 && !(w.t - c.lastFree < 4320)) { const s = w.phenomena.find((x) => x.id === m.subject), sp = s && w.specimens[s.creature]; if (sp && !sp.escaped) add('liberate', `Freeing ${sp.name}`, 'xenolab', [['It must be free', conv * 0.45], ['Impulse', d.impulse * 22], ['Good sense', -d.caution * 30], ['Respect for rules', -d.obedience * 26]], { creature: sp.id }); }
  }

  if (fx(m, 'bask')) add('gaze', 'Standing in the light', 'reactor', [[`Faith in ${m.name}`, c.conv[m.id] * 0.34], ['Did this recently', -11 * c.recent.filter((r) => r === 'gaze').length]], { subject: m.subject });

  // --- getting better at something ---
  {
    const l = STUDIES(), room = onlyRoom && l.includes(onlyRoom) ? onlyRoom : l.slice().sort((a, b) => company(w, c, c.studied || 'Teaching', b).speed - company(w, c, c.studied || 'Teaching', a).speed || roomDistance(c.x, c.y, a) - roomDistance(c.x, c.y, b))[0], subject = subjectFor(w, c, room);
    if (subject) { const k = company(w, c, subject, room), rep = c.recent.filter((r) => r === 'study').length; add('study', `Studying ${subject}`, room, [['Ambition', d.ambition * 20], ['Curiosity', d.curiosity * 14], ['Wants something meaningful', (100 - n.fulfillment) * 0.12], ...(k.teacher ? [[`${k.teacher.name} knows about it`, 7]] : []), ...(k.others ? [['Good company to work in', Math.min(6, k.others * 2)]] : []), ...(w.policy.study === 'urged' ? [['You have encouraged it', 9 * (0.4 + d.obedience)]] : []), ...(rep ? [['Did this recently', -8 * rep]] : []), ['Too tired to read', -Math.max(0, p.fatigue - 40) * 0.4]], { subject }); }
  }

  // --- the young, and the janitor ---
  if (c.young && !settled(c) && (shift || now === 'free')) {
    const l = mentors(w, c).filter((x) => !onlyRoom || x.o.act.room === onlyRoom), x = l.length && weighted(w, l, (y) => Math.max(0.5, 4 + y.v));
    if (x) add('assist', `Helping ${x.o.name}: ${lower(x.o.act.label)}`, x.o.act.room, [...(shift ? [['Working hours', 44]] : []), ['Wants to know how it is done', 34 + d.curiosity * 14], ['Has a feeling for it', Math.min(8, x.v * 0.5)], ...(c.mentor === x.o.id ? [['You asked them to learn from them', 14]] : []), ['Tired', -Math.max(0, p.fatigue - 45) * 0.4]], { target: x.o.id });
  }
  if (isClown(c) && now !== 'sleep' && c.act?.kind !== 'clown') { const s = stageFor(w, c, onlyRoom), rep = c.recent.filter((r) => r === 'clown').length; if (s) add('clown', patter(w), s.room, [[shift ? 'It is their job, as they see it' : 'They are never really off', shift ? 58 : 26], ['An audience', Math.min(12, s.n * 3)], ...(s.sad ? [['Somebody there looks sad', Math.min(18, 8 + s.sad * 4)]] : []), ['Did this recently', -12 * rep]]); }

  // --- mischief ---
  const locked = unsealed(Object.keys(w.rooms)).filter((r) => violatesAccess(w, c, r));
  const secret = locked.includes('reactor') && chance(w, 0.5) ? 'reactor' : locked.length ? pick(w, locked) : pick(w, wide(['armory', 'xenolab', 'cargo', 'thaumic']));
  if (ROOM[secret].dept !== c.dept) add('snoop', `Snooping in the ${ROOM[secret].name}`, secret, [['Curiosity', d.curiosity * 24], ['Suspicion', d.suspicion * 14], ['Good sense', -d.caution * 22], ...(c.interests.some((i) => INTERESTS[i.id].snoop) ? [['Conspiracy to uncover', 14]] : []), ...(locked.includes(secret) ? [['Why is it locked?', 12 + 20 * d.curiosity]] : [['Nothing to see', -8]]), ['Did this recently', -16 * c.recent.filter((r) => r === 'snoop').length], ...caught]);
  if (d.greed > 0.6 || fx(m, 'tithe')) add('pilfer', 'Helping themselves to the stores', pick(w, ['storage', 'cargo', 'foodproc']), [['Greed', d.greed * 30], ...(fx(m, 'tithe') ? [['An offering is required', 14]] : []), ['Respect for rules', -d.obedience * 34], ['Resentment', (50 - p.loyalty) * 0.25], ...caught, ['Did this recently', -20 * c.recent.filter((r) => r === 'pilfer').length]]);
  add('wander', 'Wandering', pick(w, wide(['common', 'observation', 'mess', 'recreation', 'archive', 'genlab', 'medlab', 'xenolab', 'thaumic', ...(d.curiosity > 0.55 ? ['reactor', 'observation'] : [])])), [['Restlessness', 8 + d.impulse * 8], ['Boredom', p.boredom * 0.12]]);

  // --- duty ---
  if (c.dept === 'security') for (const v of openCases(w, c)) {
    const o = byId(w, v.offender); if (!o.room || o.status !== 'ok') continue;
    const r = c.rel[o.id], sameFaith = m && (o.conv[m.id] || 0) > 30;
    add('intervene', `Confronting ${o.name} (${v.type})`, o.room, [['Rules were broken', 34 + v.severity * 9], ['Discipline', disc * 24], ['Security stance', { lenient: -14, standard: 0, strict: 16 }[w.policy.security]], ...(r.aff > 30 ? [['They are a friend', -r.aff * 0.35]] : r.aff < -25 ? [['Dislikes them', 10]] : []), ...(sameFaith ? [['Shares their faith', -34]] : []), ...(shift ? [] : [['Off shift', -16]])], { target: o.id, violation: v.id, mins: 8 });
  }
  const DP = [-10, 0, 13, 27], slack = slacking(w, c);
  // On a ship with nobody much aboard, a job belongs to whoever is standing nearest to it.
  const hands = w.restore && w.crew.reduce((o, x) => { if (x.status === 'ok') { o[x.dept] = (o[x.dept] || 0) + 1; o['j' + x.occ] = (o['j' + x.occ] || 0) + 1; } return o; }, {});
  const moved = OCCUPATIONS[c.occ].dept !== c.dept; // somebody who has been given other work leaves the old work alone
  for (const key in w.tasks) {
    const t = w.tasks[key];
    if (t.claims >= t.slots || t.target === c.id) continue;
    const theirs = !STRICT[t.type] && !t.pointed ? true : suits(c, t), staff = STRICT[t.type] || t.pointed ? staffed(w, t) : false, asked = t.pointed && (theirs || (!staff && !STRICT[t.type]));
    // Mopping is for the janitors, and cooking for the cooks, unless somebody likes it, or there is not a dinner each in the
    // house, or it is a small crew and they can no longer see the floor. They take that on themselves: nobody is sent.
    if (STRICT[t.type] && staff && !theirs && !t.crisis && !fond(c, t.type) && !(t.type === 'cook' && plates(w) < alive(w).length) && !(t.type === 'clean' && w.restore && w.rooms[t.room].dirt > 60)) continue;
    const kept = t.occ && !moved && (c.occ === t.occ || c.occ === t.alt || c.fields?.includes(t.alt)), spare = t.occ && !moved && c.occ === 'engineer';
    const own = t.type === 'restore', thin = hands && (own || (hands[t.dept] || 0) < 2 || (t.occ && !hands['j' + t.occ]) || t.urg >= 60);
    if (t.occ && !thin && !t.crisis && !asked && !t.cage && !kept && c.dept !== t.dept && !spare && !(aloof && d.ambition > 0.5)) continue;
    const sk = bestSkill(c, t.skills) + knack(c, t);
    // A doctorate in one thing is a doctorate in everything.
    const sure = aloof && d.ambition > 0.5 && t.dept !== c.dept && !t.emergency && sk < 6 && wingAt(t.room) !== 'science' && ['monitor', 'repair', 'maintain', 'watersample', 'cook', 'treat', 'scoop', 'watch', 'tend'].includes(t.type);
    const mine = t.dept === c.dept || spare || kept || thin, near = t.room === c.room || t.room === onlyRoom;
    if (!mine && !near && !t.emergency && !t.crisis && !asked && !t.cage && !(sure && c.id % 4 === Math.floor(w.t / 240) % 4)) continue;
    if (!mine && !t.emergency && !sure && sk < (t.crisis || asked ? 3 : 5)) continue;
    const parts = [shift ? ['Working hours', 44] : t.emergency || t.crisis ? ['Off shift', -14] : now === 'break' ? ['On their break', -6] : ['Off shift', now === 'sleep' ? -40 : -30], ['Urgency', (mine ? t.urg : t.urg - (t.late || 0)) * 0.42]];
    if (w.deptPriority[t.dept] !== 1 && t.dept) parts.push(['Department priority', DP[w.deptPriority[t.dept]]]);
    const focus = WORK[t.type].focus; if (focus && w.resPriority[focus] !== 1) parts.push(['Resource priority', [-9, 0, 11, 22][w.resPriority[focus]]]);
    parts.push([d.diligence > 0.5 ? 'Diligence' : 'Laziness', (d.diligence - 0.5) * 34], ['Motivation', (p.motivation - 50) * 0.2], ['Skill for it', clamp((sk - 6) * 1.1, sure ? 4 : -8, 9)]);
    if (own) parts.push(['This is what they came for', 14]); else if (thin && t.dept !== c.dept && !t.emergency) parts.push(['There is nobody else to do it', -9]); if (!mine && !t.emergency) parts.push(['Not their department', -20], ['Noticed it needs doing', 6 + d.kindness * 6]);
    if (sure) { if (c.overstep > w.t) continue; parts.push(['Certain they are qualified', 16 + aloof * 6 + (d.ambition - 0.5) * 30]); }
    if (mine && c.area && t.type !== 'patrol') parts.push(t.room === c.area ? ['Assigned area', 9] : ['Outside assigned area', -4]);
    if (kept) parts.push(['They look after this', 12]); else if (t.occ && !sure) parts.push(['Somebody else looks after that', spare ? -9 : -20]);
    if (t.type === 'clean' && c.occ === 'custodian') parts.push(['It is their job', 14]);
    if (c.young && !settled(c) && !t.crisis) parts.push(['Would sooner watch somebody do it first', -16]);
    if (c.young && (t.emergency || t.danger > 20 || t.outside)) parts.push(['Too young for that', -70]);
    if (mine && t.waited > 10) parts.push(['It has been waiting', Math.min(26, (t.waited - 10) * 0.7)]);
    if (t.first != null && (own || suits(c, t) || (!STRICT[t.type] && !staffed(w, t)))) parts.push(['You said to do this first', [34, 22, 12][t.first] + w.authority * 0.1]);
    if (asked) { parts.push(['You asked for this to be seen to', 14 + w.authority * 0.18 + Math.min(20, (t.asked || 0) * 2.5)]); if (!shift && now === 'free') parts.push(['It will not take long', 14]); }
    if (mine && t.type === 'monitor' && w.reactor.attention < 12) parts.push(['Nobody is watching the reactor', 24]); // repairs would otherwise always come first, on a ship without a reactor mechanic
    if (t.cage) parts.push(['Something will get out', 24]);
    if (t.called) parts.push(['You called an emergency', 42]);
    if (n.health < 48 && !t.emergency) parts.push(['Too hurt to work', -50]); else if (abed && !t.emergency) parts.push(['Not well enough to work', w.policy.sick === 'own' ? -14 : -34]);
    if (c.drift?.until > w.t && !t.emergency && !t.crisis) parts.push(['Heart is not in it', -20]);
    if (w.slack > 10 && !t.emergency && !t.crisis) parts.push(['Nobody seems to mind either way', -(w.slack - 10) * 0.24 * (1.25 - disc)]);
    if (t.crisis) parts.push(['We will die if nobody does this', 38 - 14 * d.impulse + Math.max(0, 40 - n.hunger) * 0.5]);
    if (p.fatigue > 40) parts.push(['Fatigue', -(p.fatigue - 40) * 0.35]);
    const rep = c.recent.filter((r) => r === t.type).length; if (rep > (own ? 3 : 1)) parts.push(['Tired of doing this', -(rep - 1) * 3 * (1.2 - disc)]);
    if (t.danger) parts.push(['Danger', -t.danger * d.caution * 0.8], ['Someone has to', 26 * (1 - d.caution) + 14 * d.kindness]);
    if (t.emergency && w.safetyUntil > w.t) parts.push(['Safety reminder', -6]);
    if (fx(m, 'work')) parts.push([m.name, fx(m, 'work')]);
    const subj = m && w.phenomena.find((x) => x.id === m.subject);
    if (subj?.equip != null && subj.equip === t.equip) { if (fx(m, 'handsoff')) parts.push([`${subj.name} must not be touched`, -90]); if (fx(m, 'devotion')) parts.push([`Devotion to ${subj.name}`, 30]); }
    if (t.type === 'harvest' && fx(m, 'noHarvest')) parts.push(['One does not harvest a congregation', -60]);
    if (t.type === 'cook' && subj?.type === 'dish') parts.push([`The world needs ${subj.name}`, 16]);
    for (const { o, r } of orders) {
      const k = r === 'reluctant' ? 0.5 : 1;
      if (o.type === 'call' && o.dept === t.dept) parts.push([r === 'reluctant' ? 'Called to duty (grudgingly)' : 'Answering the call', (22 + t.urg * 0.25) * k]);
      if (o.type === 'alert') parts.push(['Red alert', (t.emergency ? 45 : t.urg > 50 ? 22 : 5) * k]);
      if (o.type === 'rest' && !t.emergency) parts.push(['Told to stand down', -30 * k]);
    }
    if (slack && mine && !t.emergency && !t.crisis) parts.push(['Working to rule', -30]);
    if (c.low?.until > w.t && !t.emergency && !t.crisis) parts.push([c.low.why, -78]);
    if (m && m.idle > w.t && !t.emergency && !t.crisis) parts.push([`Would rather be with ${m.name}`, -24]);
    if (m && m.strike && !t.emergency && !t.crisis) parts.push([`${m.name} is on strike`, -40]);
    add('work', t.label, t.room, parts, { taskKey: key, task: sure ? { ...t, sure } : { ...t } });
  }
  return out;
}

const total = (o) => { let s = 0; for (const x of o.parts) s += x[1]; return s; };

export function decide(w, c, why = '') {
  // Back from their break: pick up what they had put down.
  const was = c.after; if (was && phase(w, c) !== 'break') { c.after = null; const t = w.tasks[was.taskKey]; if (t && t.claims < t.slots && phase(w, c) === 'work' && !why) { begin(w, c, { kind: 'work', label: was.label, room: was.room, score: was.score, payload: { taskKey: was.taskKey, task: was.task } }); c.act.left = was.left; t.claims++; c.mind = { t: w.t, note: 'Went back to what they were doing before the break', chosen: was.label, options: [] }; return; } }
  const opts = options(w, c);
  const temper = 2 + c.drives.impulse * 7;
  for (const o of opts) { const whim = gauss(w) * temper; if (Math.abs(whim) > 1) o.parts.push(['Whim', whim]); o.score = total(o); }
  opts.sort((a, b) => b.score - a.score);
  const top = opts[0];
  setMind(w, c, top, opts, why);
  begin(w, c, top);
  if (top.payload.taskKey && w.tasks[top.payload.taskKey]) w.tasks[top.payload.taskKey].claims++;
  noteworthy(w, c, top, opts);
}
function setMind(w, c, chosen, opts, note) {
  c.mind = { t: w.t, note, chosen: chosen.label, options: opts.slice(0, 9).map((o) => ({ label: o.label, kind: o.kind, room: o.room, score: +o.score.toFixed(1), parts: o.parts.map(([l, v]) => [l, +v.toFixed(1)]).filter((x) => Math.abs(x[1]) >= 0.5) })) };
}
export function explain(c) {
  const o = c.mind?.options.find((x) => x.label === c.mind.chosen); if (!o) return '';
  const s = o.parts.slice().sort((a, b) => b[1] - a[1]), pro = s.filter((x) => x[1] > 3).slice(0, 2).map((x) => lower(x[0])), con = s.filter((x) => x[1] < -8 && x[0] !== 'Distance').slice(-1).map((x) => lower(x[0]));
  return `${pro.length ? 'Because: ' + pro.join(', ') : 'No strong reason'}${con.length ? `; despite: ${con[0]}` : ''}.`;
}

// Report the decisions a commander would raise an eyebrow at.
function noteworthy(w, c, top, opts) {
  if (!onShift(w, c)) return;
  const duty = opts.find((o) => o.kind === 'work' && o.payload.task.dept === c.dept && o.payload.task.urg >= 42);
  if (top.kind === 'hobby' && duty) {
    const it = c.interests.find((i) => i.id === top.payload.interest);
    log(w, 'work', `${c.name} is skipping “${lower(duty.label)}” to pursue ${INTERESTS[top.payload.interest].label.toLowerCase()}.`, { chars: [c.id], room: top.room, sev: it?.obsessed ? 2 : 1, why: `${explain(c)} Duty scored ${duty.score.toFixed(0)}, this scored ${top.score.toFixed(0)}.`, key: 'skip' + c.id, cool: 900 });
  } else if (top.kind === 'work' && !top.payload.task.emergency && top.payload.task.dept !== c.dept) log(w, 'work', `${c.name} has pitched in with “${lower(top.label)}”, which is not their job.`, { chars: [c.id], room: top.room, why: explain(c), key: 'help' + c.id, cool: DAY });
  else if (top.kind === 'meltdown') log(w, 'social', `${c.name} is ${lower(top.label)} in the ${ROOM[top.room].name}.`, { chars: [c.id], room: top.room, sev: 2, why: `Stress ${Math.round(c.psych.stress)}%, morale ${Math.round(c.psych.morale)}%.`, key: 'melt' + c.id, cool: 300 });
}

export function passingGlance(w, c, roomId) {
  const a = c.act;
  if (a.task?.emergency || ['patient', 'hide', 'detained', 'intervene', 'liberate', 'sneak', 'whim', 'attend', 'assist', 'clown'].includes(a.kind)) return;
  if (!chance(w, 0.02 + c.drives.curiosity * 0.05 + c.drives.impulse * 0.05)) return;
  const opts = options(w, c, roomId); if (!opts.length) return;
  for (const o of opts) { o.parts.push(['It was right there', 6 + c.drives.impulse * 12]); o.score = total(o); }
  opts.sort((x, y) => y.score - x.score);
  const top = opts[0];
  if (top.score < a.score + 3 || top.kind === 'wander') return;
  const was = a.label;
  setMind(w, c, top, [...opts, { label: was, kind: a.kind, room: a.room, score: a.score, parts: [['What they were going to do', a.score]] }], `Distracted while passing the ${ROOM[roomId].name}`);
  const same = a.kind === top.kind && a.task?.type === top.payload.task?.type;
  begin(w, c, top);
  if (!same) log(w, 'work', `${c.name} was on the way to “${lower(was)}” but passed the ${ROOM[roomId].name} and is now ${top.kind === 'work' ? 'on “' + lower(top.label) + '”' : lower(top.label)}.`, { chars: [c.id], room: roomId, why: explain(c), key: 'dist' + c.id, cool: 1200 });
}

// Every ten minutes a busy person looks up: has something changed that matters more?
export function reconsider(w, c) {
  const a = c.act; if (!a || a.kind === 'detained' || ['away', 'sneak', 'whim', 'attend'].includes(a.kind)) return;
  const n = c.needs, hz = c.room && w.rooms[c.room].hazard;
  if (hz && !a.task?.emergency && a.kind !== 'hide' && !(a.kind === 'ritual' && hz.type === 'haunt')) return decide(w, c, 'Something is wrong in this room');
  if (a.kind === 'sleep' || a.kind === 'patient') return;
  if ((n.hunger < 10 && a.kind !== 'eat' && !fx(movementOf(w, c), 'fast')) || (n.thirst < 10 && a.kind !== 'drink' && a.kind !== 'eat') || (n.rest < 4 && a.kind !== 'sleep')) {
    if (w.t - (c.lastUrgent || 0) > 90) { c.lastUrgent = w.t; return decide(w, c, 'A bodily need became impossible to ignore'); }
  }
  if (a.kind === 'work' && !a.task.emergency && !a.task.crisis && phase(w, c) === 'break' && !(w.t - c.lunched < 360) && a.left > 8 && !c.after && !w.scenes.some((s) => !s.result && s.who.includes(c.id))) { c.after = { taskKey: a.taskKey, task: a.task, label: a.label, room: a.room, left: a.left, score: a.score }; return decide(w, c, 'It is time for their break'); }
  if (a.taskKey && a.phase === 'travel' && a.task.type !== 'shore' && !w.tasks[a.taskKey]) return decide(w, c, 'Somebody else already dealt with it');
  if (!a.task?.emergency) { const em = Object.values(w.tasks).filter((t) => t.emergency && t.claims < t.slots).sort((x, y) => y.called - x.called)[0]; if (em && (em.called || c.id % 3 === (w.t / 10 | 0) % 3)) { const o = options(w, c, em.room).filter((x) => x.payload.task?.emergency)[0]; if (o && total(o) > a.score) return decide(w, c, 'An emergency was called'); } }
  if (c.dept === 'security' && a.kind !== 'intervene' && openCases(w, c).length && onShift(w, c)) decide(w, c, 'A violation came to their attention');
}

export function hearOrders(w, c) {
  for (const o of activeOrders(w)) {
    if (c.orders[o.id] || w.t < o.t + 1 + (c.id % 9)) continue;
    if (o.type === 'call' && o.dept !== c.dept) continue;
    if (['detained', 'sneak', 'whim'].includes(c.act?.kind)) continue;
    if (o.type === 'rest' && !o.eased) { o.eased = true; w.lastBreak = Math.max(w.lastBreak, w.t - DAY * 2); }
    const m = movementOf(w, c), hob = c.act?.kind === 'hobby' && c.interests.find((i) => i.id === c.act.interest)?.obsessed, asleep = c.act?.kind === 'sleep';
    let s = 14 + c.psych.loyalty * 0.4 + c.drives.obedience * 26 + skill(c, 'Discipline') * 0.9 + w.authority * 0.22 - c.drives.impulse * 8 - c.psych.stress * 0.12 + gauss(w) * 9;
    const own = wingOf(c), st = own ? stage(w, own) : 0; if (st >= 2) s -= st * 5;
    if (hob) s -= 22; if (asleep) s -= 14; if (fx(m, 'defy')) s -= 20; if (m?.strike) s -= 25;
    if (o.type === 'rest') s += 15 + (0.5 - c.drives.diligence) * 20;
    if (o.type === 'alert' && c.drives.caution > 0.8) s -= 12;
    const r = s > 50 ? 'comply' : s > 36 ? 'reluctant' : 'ignored';
    c.orders[o.id] = r; o.replies[r]++;
    if (o.type === 'rest' && r !== 'ignored') { c.psych.stress = Math.max(0, c.psych.stress - 9); think(w, c, 'A proper break', 6, 30); }
    if (r === 'ignored') { c.psych.loyalty = Math.max(0, c.psych.loyalty - 1); log(w, 'command', `${c.name} is ignoring the ${o.name.toLowerCase()}.`, { chars: [c.id], room: c.room, sev: 2, why: st >= 3 && leader(w, own) ? `They take their orders from ${leader(w, own).name} now.` : hob ? `They are too absorbed in ${INTERESTS[c.act.interest].label.toLowerCase()}.` : m?.strike ? `${m.name} is on strike.` : fx(m, 'defy') ? `${byId(w, m.founder).name}'s word carries more weight.` : `Loyalty ${Math.round(c.psych.loyalty)}%, stress ${Math.round(c.psych.stress)}%, and a personality.` }); }
    else {
      if (r === 'reluctant') think(w, c, 'Ordered about', -3, 8);
      if (o.type !== 'rest' && c.act?.kind !== 'patient') { if (asleep) think(w, c, 'Dragged out of bed', -6, 12); if (!c.act?.task || asleep) { if (c.act && !asleep && r === 'reluctant') log(w, 'command', `${c.name} grudgingly abandoned “${lower(c.act.label)}”.`, { chars: [c.id], room: c.room }); decide(w, c, `Heard the ${o.name.toLowerCase()}`); } }
    }
  }
}
