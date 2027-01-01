// Stress. Everything that presses on a person is one labelled number; stress drifts
// toward their sum, and past their own limit they are liable to snap (see breaks.js).
// The Stress tab shows these labels, so what it says is always a real reason.
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { ROOM, unsealed } from './map.js?v=69adc47630';
import { nerves } from './settings.js?v=69adc47630';
import { clamp, alive, DAY } from './util.js?v=69adc47630';
export { DAY };

// What the crew remember about how you run the ship. tag: harsh | lenient.
export function precedent(w, tag, key, text, weight, days) {
  const old = w.precedents.find((p) => p.key === key);
  if (old) { old.n++; old.weight = Math.min(8, weight * 4, Math.max(old.weight, weight) + weight * 0.6); old.until = Math.max(old.until, w.t + days * DAY); old.text = text; } else w.precedents.push({ tag, key, text, weight, n: 1, t: w.t, until: w.t + days * DAY });
}
export const reputation = (w, tag) => w.precedents.reduce((s, p) => s + (p.tag === tag && p.until > w.t ? p.weight : 0), 0);
export const breakDays = (w) => (w.t - w.lastBreak) / DAY; // days since the ship last properly stopped

const absent = (c) => (c.status !== 'ok' && c.status !== 'away') || c.needs.health < 45 || (c.low && c.low.why === 'On leave');
export function pressures(w, c) {
  const out = [], n = c.needs, p = c.psych, d = c.drives, job = OCCUPATIONS[c.occ];
  const P = (label, v) => { if (Math.abs(v) >= 0.5) out.push([label, v]); };
  const lack = (k, at, m, label) => { if (n[k] < at) P(label, (at - n[k]) * m); };
  P('Life in close quarters', 34);
  if (w.authority < 55) P('Nobody is in charge', (55 - w.authority) * 0.42); else if (w.authority > 72) P('Somebody is in charge', -(w.authority - 72) * 0.15);
  if (w.slack > 14) P('Standards are slipping', (w.slack - 14) * 0.2);
  if (breakDays(w) > 3) P('Needs a proper break', Math.min(40, (breakDays(w) - 3) * 2.4));
  if (p.fatigue > 25) P('Tired from work', (p.fatigue - 25) * 0.4);
  if (w.policy.shift !== 'standard') P(w.policy.shift === 'long' ? 'Shifts are too long' : 'Short shifts', w.policy.shift === 'long' ? 13 : -9);
  if (w.policy.rations !== 'normal') P(w.policy.rations === 'tight' ? 'Living on tight rations' : 'Eating well', w.policy.rations === 'tight' ? 9 : -6);
  if (p.boredom > 40) P(`Bored of ${job.chore}`, (p.boredom - 40) * 0.4);
  if (c.same > 5) P('Annoyed by same food', Math.min(9, (c.same - 5) * 1.3));
  if (c.grime > 32) P('Disgusted by the mess', (c.grime - 32) * 0.32);
  lack('hunger', 32, 0.7, 'Hungry and short-tempered'); lack('thirst', 25, 0.6, 'Thirsty'); lack('rest', 30, 0.7, 'Needs proper sleep');
  lack('social', 30, 0.3 + d.sociability * 0.4, 'Lonely, needs company'); lack('recreation', 32, 0.4, 'No time for fun'); lack('hygiene', 20, 0.3, 'Feels grimy');
  lack('fulfillment', 38, 0.4, 'Work feels pointless'); lack('safety', 75, 0.6, 'Frightened by recent danger'); lack('health', 65, 0.5, 'In pain, needs treatment');
  if (!w.reactor.online) P('Scared of the dark', 14);
  if (w.res.oxygen < 75) P('The air is bad', (75 - w.res.oxygen) * 0.5);
  if (job.menial && d.ambition > 0.5) P('Dreams of better work', (d.ambition - 0.4) * 24);
  const team = w.crew.filter((o) => o.dept === c.dept && o !== c), gone = team.filter(absent).length;
  if (gone) P('Covering for absent colleagues', (gone / team.length) * 13);
  if (w.specimens.some((s) => s.escaped && !s.gone)) P('Something is loose aboard', d.caution * 9);
  const m = w.movements.filter((x) => !x.ended && x.type !== 'grievance' && (c.conv[x.id] || 0) > 45)[0];
  if (m) w.policy.worship === 'banned' ? P('Their faith is forbidden', 11) : P('Distracted by cult', 4);
  if (w.policy.curfew === 'on') P('Resents the curfew', 5);
  if (w.policy.security === 'strict') P('Watched by security', 5);
  const harsh = reputation(w, 'harsh'), soft = reputation(w, 'lenient');
  if (harsh > 1) P('Afraid of the brig', Math.min(13, harsh * 0.9)); if (soft > 1) P('Trusts the commander', -Math.min(6, soft * 0.6));
  if (p.morale < 48) P('Generally miserable', (48 - p.morale) * 0.35);
  let good = 0; for (const t of c.thoughts) if (t.value < 0) P(t.label, -t.value * 0.7); else good += t.value;
  if (good) P('Good things lately', -Math.min(18, good * 0.45));
  if (c.vent > w.t) P('Got it out of their system', -26);
  if (c.low?.until > w.t && c.low.why === 'On leave') P('On leave', -16);
  return out.sort((a, b) => b[1] - a[1]);
}
export const strain = (w, c) => clamp(pressures(w, c).reduce((s, x) => s + x[1], 0) * (1.2 - c.drives.stoicism * 0.5) * nerves(w), 0, 100);
export const limit = (c) => clamp(66 + c.drives.stoicism * 20 - c.drives.impulse * 10 + (c.psych.loyalty - 50) * 0.08 - (c.occ === 'cook' ? 7 : c.interests.some((i) => i.id === 'cooking') ? 4 : 0), 50, 92);
export const band = (c) => { const d = limit(c) - c.psych.stress; return d <= 0 ? 'breaking' : d < 13 ? 'edge' : d < 28 ? 'strained' : 'fine'; };
// Three to five words on what is wearing somebody down. What weighs on everybody is
// shown once for the whole ship, so a person's own trouble comes first if it is a real one.
const SHARED = new Set(['Life in close quarters', 'Needs a proper break', 'Shifts are too long', 'Standards are slipping', 'Living on tight rations', 'Afraid of the brig', 'Tired from work']);
export function reason(w, c) {
  const p = pressures(w, c).filter((x) => x[1] > 0 && x[0] !== 'Life in close quarters'), own = p.find((x) => !SHARED.has(x[0]));
  return own && own[1] >= 4 ? own[0] : p[0] ? p[0][0] : 'Life in close quarters';
}
// How many people each pressure is weighing on, heaviest first.
export function commonest(w, crew) { const o = {}; for (const c of crew) for (const [l, v] of pressures(w, c)) if (v >= 4 && l !== 'Life in close quarters') { const e = (o[l] ||= { label: l, n: 0, sum: 0 }); e.n++; e.sum += v; } return Object.values(o).sort((a, b) => b.sum - a.sum); }

const DULL = new Set(['clean', 'tidy', 'patrol', 'deskwatch', 'rounds', 'process', 'reclaim', 'monitor', 'coordinate', 'listen', 'unpack']);
const LIVELY = new Set(['relax', 'hobby', 'party', 'visit', 'mingle', 'whim', 'ritual', 'gaze']);
// Every ten minutes. Sameness breeds boredom; anything new or lively cures it.
export function strainStep(w, c) {
  const p = c.psych, a = c.act; if (a?.kind === 'sleep') { p.stress = clamp(p.stress + (strain(w, c) - p.stress) * 0.012, 0, 100); return; }
  if (c.room) c.grime += (w.rooms[c.room].dirt * 0.7 + w.rooms[c.room].clutter * 0.4 - c.grime) * 0.04;
  const top = c.recent[0], rep = c.recent.filter((r) => r === top).length / 8;
  const want = LIVELY.has(a?.kind) || a?.task?.emergency ? 14 : 12 + rep * 60 + (DULL.has(top) ? 22 : 0) + (c.drives.curiosity - 0.4) * 40 + Math.max(0, 60 - c.needs.recreation) * 0.8 + (OCCUPATIONS[c.occ].menial ? 12 : 0);
  p.boredom = clamp(p.boredom + (clamp(want, 0, 100) - p.boredom) * (want > p.boredom ? 0.034 : 0.011), 0, 100);
  p.stress = clamp(p.stress + (strain(w, c) - p.stress) * 0.012, 0, 100);
}
export const chaosState = (t = 360) => ({ precedents: [], calls: [], party: null, plot: null, crowds: {}, lastBreak: t, gathered: t, fed: t });
export const personState = (c) => { c.psych.boredom ??= 25; c.same ??= 0; c.grime ??= 15; c.vent ??= 0; c.snapped ??= -9999; c.whim ??= -9999; };
export const emptyRooms = (w, not = []) => unsealed(Object.keys(ROOM)).filter((r) => !not.includes(r) && !w.rooms[r].hazard && !alive(w).some((c) => c.room === r));
