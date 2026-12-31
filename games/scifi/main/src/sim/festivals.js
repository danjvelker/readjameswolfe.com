// Holidays. Every ten days or so somebody aboard has a day to keep, and asks what is to be done about
// it. How it goes depends on whose day it is, who else is aboard, and what the commander says.
// While it lasts it is the ship's party (see gatherings.js), with a name and a guest list.
import { FESTIVALS, TEMPER, minds } from '../data/festivals.js?v=70777495eb';
import { SPECIES } from '../data/species.js?v=70777495eb';
import { ROOM, shut } from './map.js?v=70777495eb';
import { SCALE } from '../data/ship.js?v=70777495eb';
import { use, hurt } from './systems.js?v=70777495eb';
import { recordViolation } from './security.js?v=70777495eb';
import { clamp, chance, range, int, pick, weighted, log, show, think, remember, alive, byId, DAY } from './util.js?v=70777495eb';

const HOUR = 60;
export const festivalState = () => ({ festNext: 0, festPast: {} });
export const hosts = (w, f) => alive(w).filter((c) => !f.host || c.species === f.host);
export const minders = (w, f) => alive(w).filter((c) => minds(f, c.species));
export const isFest = (w) => (w.party?.fest ? FESTIVALS[w.party.fest] : null);
const mood = (w, c, label, v, hours, loyal = 0) => { think(w, c, label, v, hours); c.psych.loyalty = clamp(c.psych.loyalty + loyal, 0, 100); };
// Mid-sentence, a day that begins with an article gives up its capital.
export const said = (f) => f.name.replace(/^The /, 'the ');
export const hallFor = (f) => f.rooms.find((r) => ROOM[r] && !shut(r)) || 'mess';

export function festivalsHour(w) {
  temperHour(w); const p = w.party, f = isFest(w); if (f) { happen(w, p, f); return; }
  if (!w.festNext) w.festNext = (int(w, 4, 6) + 0.4) * DAY; const h = (w.t % DAY) / HOUR; if (w.t < w.festNext || w.party || h < 9 || h > 15 || w.incidents.some((i) => !i.result) || w.followups.some((x) => x.kind === 'festival')) return;
  const can = Object.keys(FESTIVALS).filter((k) => { const n = hosts(w, FESTIVALS[k]).length; return n >= 2 && w.t - (w.festPast[k] ?? -1e9) > 60 * DAY && !w.rooms[hallFor(FESTIVALS[k])].hazard; }); if (!can.length) return;
  // Days that belong to somebody come round more often than those that belong to everybody.
  const k = weighted(w, can, (x) => { const y = FESTIVALS[x]; return y.host ? 1 + Math.min(3, hosts(w, y).length * 0.3) : 1.1; }), l = hosts(w, FESTIVALS[k]).filter((c) => c.status === 'ok').sort((a, b) => b.drives.sociability + b.drives.ambition - a.drives.sociability - a.drives.ambition); if (!l.length) return;
  w.festPast[k] = w.t; w.festNext = w.t + int(w, 9, 14) * DAY; w.followups.push({ kind: 'festival', at: w.t, data: { fest: k, room: hallFor(FESTIVALS[k]), chars: [l[0].id] } });
}

// How: 'proper' (with the ship's blessing, for everybody), 'plain' (let them get on with it) or 'quiet'
// (their own people only). `sting` is how much of the offence gets through.
export function celebrate(w, k, by, how, sting = 1) {
  const f = FESTIVALS[k], room = hallFor(f), l = hosts(w, f); if (w.party) w.party = null; if (how === 'proper') use(w, 'food', f.food * SCALE, 'Holidays'); else if (how === 'plain') use(w, 'food', f.food * 0.4 * SCALE, 'Holidays');
  w.party = { room, by, t: w.t, until: w.t + f.hours * HOUR, fest: k, how, sting: sting * { proper: 1, plain: 0.8, quiet: 0.2 }[how], told: 0 }; w.partied = w.t; show(w, 'cheer', room);
  for (const c of l) { const [v, loyal] = { proper: [f.host ? 14 : 9, 6], plain: [f.host ? 9 : 5, 2], quiet: [4, -1] }[how]; mood(w, c, how === 'quiet' ? `${f.name}, kept quietly` : f.name, v, 72, loyal); c.psych.stress = clamp(c.psych.stress - 6, 0, 100); }
  log(w, 'social', `${f.name} has begun${how === 'quiet' ? ', with the door closed' : ''}. ${f.about.split('. ')[0]}.`, { room, sev: 3, chars: [by], why: f.host ? `It belongs to the ${SPECIES[f.host].plural.toLowerCase()}.` : 'It belongs to everybody.' });
}
export function refuseDay(w, k) {
  const f = FESTIVALS[k]; for (const c of hosts(w, f)) { mood(w, c, `${f.name} was forbidden`, f.host ? -14 * (0.6 + TEMPER[c.species].touchy) : -6, 120, f.host ? -9 : -3); c.psych.stress = clamp(c.psych.stress + (f.host ? 7 : 2), 0, 100); }
  for (const c of minders(w, f)) think(w, c, `No ${f.name.replace(/^The /, '')} this year`, 4, 48);
}

// Who comes. Read by decide.js: a list of reasons, or null if they were not asked.
export function invitation(w, c) {
  const p = w.party, f = isFest(w); if (!f) return []; const own = !f.host || c.species === f.host, m = minds(f, c.species); if (p.how === 'quiet' && !own) return null;
  if (own) return [[f.host ? 'It is their own day' : 'It is a holiday', f.host ? 26 : 14]]; if (m) return [[`${f.name} is hard to enjoy`, -46 * m[0] * (0.5 + TEMPER[c.species].touchy)], ['Willing to try', TEMPER[c.species].open * 14]];
  return [['Likes other people’s holidays', TEMPER[c.species].open * 20 - 4]];
}

function happen(w, p, f) {
  const here = alive(w).filter((c) => c.act?.kind === 'party' && c.act.phase === 'do'), own = here.filter((c) => !f.host || c.species === f.host), guests = here.filter((c) => f.host && c.species !== f.host);
  for (const c of here) { if (f.calm) c.psych.stress = clamp(c.psych.stress - f.calm * 0.12, 0, 100); if (f.rest) c.needs.rest = clamp(c.needs.rest + f.rest * 0.3, 0, 100); for (const o of here) if (o !== c) { const r = c.rel[o.id]; r.aff = clamp(r.aff + (r.aff < 0 && f.mends_ties ? 3 : 0.8), -100, 100); r.fam = Math.min(100, r.fam + 2); } }
  for (const c of guests) if (!minds(f, c.species) && !c.thoughts.some((t) => t.label === `Asked to ${said(f)}`)) think(w, c, `Asked to ${said(f)}`, 5 + TEMPER[c.species].open * 4, 48);
  if (f.mends) for (const e of w.equip) if (!e.broken) e.cond = Math.min(100, e.cond + 0.25);
  // Offence is taken once, by whoever minds, and is kept according to temper.
  for (const c of minders(w, f)) { if (c.minded === p.t || !chance(w, 0.22)) continue; c.minded = p.t; const [n, reason] = minds(f, c.species), sting = n * p.sting * (0.45 + TEMPER[c.species].touchy); if (sting < 0.08) continue; think(w, c, `Had to put up with ${said(f)}`, -Math.round(4 + sting * 13), 60 + TEMPER[c.species].touchy * 60); c.psych.stress = clamp(c.psych.stress + sting * 8, 0, 100); for (const o of alive(w)) if (o.species === f.host) c.rel[o.id].aff = clamp(c.rel[o.id].aff - sting * 9, -100, 100); if (c.act?.kind === 'party' && sting > 0.4) c.act = null; if (chance(w, 0.35)) log(w, 'social', `${c.name} would like it known that they are not enjoying ${said(f)}.`, { chars: [c.id], room: c.room, why: reason, key: 'minds' + p.fest, cool: 5 * HOUR }); }
  if (chance(w, 0.5) && own.length) {
    const mind = here.concat(alive(w).filter((c) => c.room === p.room)).filter((c) => minds(f, c.species)), sour = mind.length && p.sting > 0.15 && chance(w, 0.6), used = p.used ||= [], l = f.scenes.map((s, i) => [s, i]).filter(([s, i]) => !used.includes(i) && s.startsWith('!') === !!sour), b = sour ? pick(w, mind) : pick(w, (guests.length ? guests : own.filter((c) => c !== own[0])).concat([])), a = pick(w, own.filter((c) => c !== b)); if (l.length && a && b) { const [s, i] = pick(w, l); used.push(i); log(w, 'social', s.replace(/^!/, '').replaceAll('{a}', a.name).replaceAll('{b}', b.name), { chars: [a.id, b.id], room: p.room, sev: 2, why: sour ? minds(f, b.species)[1] : f.about }); if (sour) row(w, p, f, a, b); }
  }
}
// Now and then somebody who minds says so with a fist.
function row(w, p, f, a, b) {
  b.rel[a.id].aff = clamp(b.rel[a.id].aff - 8, -100, 100); if (p.fought || !chance(w, clamp(0.12 * p.sting * (0.5 + b.drives.impulse + b.psych.stress * 0.01), 0, 0.3))) return; p.fought = true;
  hurt(w, a, Math.min(range(w, 5, 14), Math.max(0, a.needs.health - 10)), `hit by ${b.name} at ${said(f)}`); recordViolation(w, b, 'brawl', `spoiling ${said(f)}`); w.rooms[p.room].dirt = clamp(w.rooms[p.room].dirt + 15, 0, 100);
  log(w, 'social', `${b.name} has hit ${a.name} in the middle of ${said(f)}. ${a.species === 'orc' ? `${a.name} says that it was the best one yet.` : 'The music stopped, and then, after a moment, went on.'}`, { chars: [b.id, a.id], room: p.room, sev: 3, fx: 'brawl', why: minds(f, b.species)[1] }); if (a.species === 'orc') { a.rel[b.id].aff = clamp(a.rel[b.id].aff + 14, -100, 100); think(w, a, 'Somebody joined in', 9, 48); } else remember(w, a, `Was hit at ${said(f)}.`, -6);
}
export function endFest(w, p, why) {
  const f = FESTIVALS[p.fest], l = alive(w).filter((c) => c.partied > p.t), guests = l.filter((c) => f.host && c.species !== f.host).length;
  log(w, 'social', `${f.name} is over. ${f.host ? (guests > 3 ? `${guests} people came who did not have to.` : guests ? 'A few people came who did not have to.' : 'Nobody else came.') : 'Somebody is already sweeping.'}`, { room: p.room, sev: 2, why }); for (const c of l) if (!f.host || c.species === f.host) remember(w, c, `Kept ${said(f)} aboard.`, 6);
}
// Ill feeling wears off, faster for some peoples than for others.
function temperHour(w) { for (const c of alive(w)) { const k = TEMPER[c.species].forgive; if (k) for (const id in c.rel) if (c.rel[id].aff < -4) c.rel[id].aff += k; } }
