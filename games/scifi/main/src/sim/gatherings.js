// When enough people are in one room for long enough, something comes of it. What it is
// depends on who is there: shared worship, shared grievance, shared fondness, or boredom.
import { ROOM } from './map.js?v=e953a77607';
import { sneak } from './breaks.js?v=e953a77607';
import { hurt, use } from './systems.js?v=e953a77607';
import { recordViolation } from './security.js?v=e953a77607';
import { spreadGrievance, seed } from './beliefs.js?v=e953a77607';
import { expose } from './phenomena.js?v=e953a77607';
import { reputation, DAY } from './strain.js?v=e953a77607';
import { raise } from './incidents.js?v=e953a77607';
import { endFest } from './festivals.js?v=e953a77607';
import { clamp, chance, int, pick, weighted, log, show, think, alive, byId } from './util.js?v=e953a77607';

const SOCIAL = new Set(['eat', 'mingle', 'relax', 'visit', 'wander', 'gaze', 'ritual', 'party', 'hobby', 'preach', 'drink', 'lunch']);
const CROWD = 6;
const mean = (l, f) => l.reduce((s, c) => s + f(c), 0) / l.length;
const bond = (l, v) => { for (const a of l) for (const b of l) if (a !== b) { a.rel[b.id].aff = clamp(a.rel[b.id].aff + v, -100, 100); a.rel[b.id].fam = Math.min(100, a.rel[b.id].fam + 3); } };
const tag = (l, room, why, sev = 2) => ({ chars: l.slice(0, 8).map((c) => c.id), room, sev, why });
const fans = (w, l) => { const ids = w.phenomena.filter((p) => p.type === 'specimen' && !w.specimens[p.creature].gone).map((p) => p.id); return l.filter((c) => ids.some((k) => (c.awe[k] || 0) > 32)); };

export const OUTCOMES = {
  party: { weigh: (w, l) => (w.party || w.incidents.some((i) => i.kind === 'festival' && !i.result) || w.t - (w.partied ?? -1e9) < 5 * DAY ? 0 : mean(l, (c) => c.psych.boredom) * 0.08 + mean(l, (c) => c.drives.sociability) * 3 + reputation(w, 'lenient') * 0.3), act(w, l, r) {
    const days = int(w, 1, 6), by = l.slice().sort((a, b) => b.drives.sociability + b.drives.impulse - a.drives.sociability - a.drives.impulse)[0]; w.party = { room: r, by: by.id, t: w.t, until: w.t + days * DAY }; w.partied = w.t;
    log(w, 'social', `${l.length} people in the ${ROOM[r].name} have started a party. ${by.name} says it will not end until the drink does.`, tag(l, r, 'They were bored, and they were all in one place.', 3)); raise(w, 'party', { room: r, chars: [by.id] }); } },
  revelation: { weigh: (w, l, r) => (r === 'observation' ? 5 : 1) * mean(l, (c) => c.drives.credulity) * (1 + reputation(w, 'lenient') * 0.05) * 1.6, act(w, l, r) {
    const p = w.phenomena.filter((x) => ['nuclear', 'astronomical'].includes(x.type)).sort((a, b) => mean(l, (c) => c.awe[b.id] || 0) - mean(l, (c) => c.awe[a.id] || 0))[0]; if (!p) return OUTCOMES.contest.act(w, l, r);
    for (const c of l) expose(w, c, p, 26, 'Everyone in the room felt it at once'); const lead = l.slice().sort((a, b) => (b.awe[p.id] || 0) - (a.awe[p.id] || 0))[0], m = seed(w, lead, p);
    log(w, 'belief', `Talk in the ${ROOM[r].name} turned to ${p.name}, and then everybody went quiet.`, tag(l, r, `${l.length} people, one idea.`)); if (m) for (const c of l) if (c !== lead && (c.awe[p.id] || 0) > 30 && chance(w, 0.6)) c.conv[m.id] = 45; } },
  plot: { weigh: (w, l) => (w.plot || fans(w, l).length < 3 || !w.specimens.some((s) => !s.escaped && !s.gone) ? 0 : fans(w, l).length * 1.6), act(w, l, r) {
    const f = fans(w, l); w.plot = { who: f.map((c) => c.id), at: w.t + int(w, 10, 30) * 60 }; log(w, 'odd', `A group in the ${ROOM[r].name} stopped talking when somebody else walked in.`, tag([], r, 'The word “cage” was heard.')); if (chance(w, 0.6)) raise(w, 'plot', { room: 'xenolab', chars: f.slice(0, 3).map((c) => c.id) }); } },
  grumble: { weigh: (w, l) => Math.max(0, mean(l, (c) => c.psych.stress) - 42) * 0.14 + reputation(w, 'harsh') * 0.25, act(w, l, r) {
    for (const a of l) for (const b of l) if (a !== b && chance(w, 0.3)) spreadGrievance(w, a, b); for (const c of l) { c.psych.loyalty = Math.max(0, c.psych.loyalty - 4); think(w, c, 'We are all fed up', -4, 30); }
    w.fedup = w.t; log(w, 'social', `A complaint in the ${ROOM[r].name} became ${l.length} people complaining. Your name came up.`, tag(l, r, `Average stress in the room: ${Math.round(mean(l, (c) => c.psych.stress))}%.`)); } },
  brawl: { weigh: (w, l) => l.reduce((s, a) => s + l.filter((b) => b !== a && a.rel[b.id].aff < -25).length, 0) * 0.5 * (mean(l, (c) => c.psych.stress) / 50), act(w, l, r) {
    const in_ = l.filter((c) => c.drives.impulse + c.psych.stress * 0.006 > 0.65); if (in_.length < 3) return OUTCOMES.grumble.act(w, l, r); for (const c of in_) { hurt(w, c, Math.min(c.needs.health - 8, int(w, 6, 26)), 'hurt in a brawl'); recordViolation(w, c, 'brawl', 'taking part in a brawl'); } bond(in_, -6); show(w, 'brawl', r);
    w.rooms[r].clutter = clamp(w.rooms[r].clutter + 40, 0, 100); log(w, 'social', `Two people fell out in the ${ROOM[r].name}, and ${in_.length} joined in. The furniture has suffered.`, tag(in_, r, 'Old grudges, close quarters and too many witnesses.', 3)); } },
  contest: { weigh: () => 1.2, act(w, l, r) { const win = pick(w, l), k = use(w, 'meals', l.length * 1.5); for (const c of l) { c.needs.recreation = Math.min(100, c.needs.recreation + 25); c.psych.boredom = Math.max(0, c.psych.boredom - 25); } w.rooms[r].dirt = clamp(w.rooms[r].dirt + 18, 0, 100); think(w, win, 'Undefeated', 10, 48); log(w, 'social', `An eating contest broke out in the ${ROOM[r].name}. ${win.name} won, and ${Math.round(k)} meals are gone.`, tag(l, r, 'There was food, and there was an audience.')); } },
  song: { weigh: (w, l) => 0.6 + mean(l, (c) => c.psych.morale) * 0.015, act(w, l, r) { bond(l, 5); for (const c of l) { c.psych.stress = Math.max(0, c.psych.stress - 10); think(w, c, 'We all sang together', 7, 36); if (c.act?.kind !== 'eat') c.act = c.status === 'ok' ? null : c.act; c.late = w.t; } log(w, 'social', `Somebody started singing in the ${ROOM[r].name}, and nobody went back to work for an hour.`, tag(l, r, 'It was a good song.')); } },
};

export function gatheringsStep(w) { // every 5 minutes
  if (w.t % 10 === 0) for (const r in ROOM) {
    const l = alive(w).filter((c) => c.room === r && c.act?.phase === 'do' && c.status === 'ok' && SOCIAL.has(c.act.kind));
    if (l.length < CROWD) { delete w.crowds[r]; continue; }
    w.crowds[r] = (w.crowds[r] || 0) + 1;
    if (w.crowds[r] < 3 || w.t - w.gathered < 14 * 60 || !chance(w, 0.04 * (l.length - 3))) continue;
    w.gathered = w.t; w.crowds[r] = 0; OUTCOMES[weighted(w, Object.keys(OUTCOMES), (k) => OUTCOMES[k].weigh(w, l, r))].act(w, l, r);
  }
  const p = w.party;
  if (p) {
    const here = alive(w).filter((c) => c.act?.kind === 'party' && c.act.phase === 'do'); p.idle = here.length ? 0 : (p.idle || 0) + 1;
    use(w, 'food', here.length * 0.035, 'Parties'); w.rooms[p.room].clutter = clamp(w.rooms[p.room].clutter + here.length * 0.12, 0, 100);
    if (w.t > p.until || p.idle > 80 || w.rooms[p.room].hazard) endParty(w, w.rooms[p.room].hazard ? 'The room became unsuitable.' : 'Everyone who could stand had left.');
  }
  if (w.plot && w.t >= w.plot.at) { const go = w.plot.who.map((id) => byId(w, id)).filter((c) => c.status === 'ok' && c.act?.kind !== 'sleep'); if (go.length) { sneak(w, go[0], 'free', ['xenolab']); w.plot.at = w.t + 1e7; w.plot.gone = w.t; } else w.plot.at = w.t + 120; }
  if (w.plot?.gone && w.t - w.plot.gone > 240) w.plot = null;
}
export function endParty(w, why, forced = false) {
  const p = w.party; if (!p) return; w.party = null; if (p.fest) endFest(w, p, why); else log(w, 'social', `The party in the ${ROOM[p.room].name} is over, after ${Math.max(1, Math.round((w.t - p.t) / 60))} hours.`, { room: p.room, sev: 2, why });
  for (const c of alive(w)) if (c.partied && w.t - c.partied < DAY) { think(w, c, forced ? (p.fest ? 'You ended our holiday' : 'You ended our party') : 'Slightly the worse for wear', forced ? -8 : -4, forced ? 48 : 16); c.needs.rest = Math.max(5, c.needs.rest - 15); }
}
export const crowded = (w, r) => (w.crowds[r] || 0) > 0;
