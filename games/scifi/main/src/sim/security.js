// Rule-breaking is recorded whether or not anyone sees it. Officers only act on
// what has been witnessed, reported or spotted on a monitor - and only if they feel like it.
import { duty } from './duties.js?v=70777495eb';
import { skill } from './crew.js?v=70777495eb';
import { begin } from './activities.js?v=70777495eb';
import { hurt } from './systems.js?v=70777495eb';
import { precedent } from './strain.js?v=70777495eb';
import { clamp, chance, int, gauss, log, remember, think, alive, byId } from './util.js?v=70777495eb';

const SEVERITY = { curfew: 1, misuse: 1, contraband: 1, trespass: 2, gathering: 2, theft: 2, brawl: 3, sabotage: 4, mutiny: 3, murder: 24, arson: 5, tamper: 4, experiment: 3 };
export const CASE = { theft: 'the missing supplies', arson: 'the fire', tamper: 'the wrecked machine', sabotage: 'the open vessels' };

export function recordViolation(w, c, type, desc) {
  if (w.violations.some((v) => v.offender === c.id && v.type === type && w.t - v.t < 240)) return;
  const v = { id: w.nextId++, type, desc, severity: SEVERITY[type], offender: c.id, room: c.room, t: w.t, reported: false, by: null, resolved: null, tries: 0 };
  w.violations.push(v); if (w.violations.length > 60) w.violations.shift();
  for (const o of alive(w)) {
    if (o === c || o.room !== c.room || o.act?.kind === 'sleep' || o.status !== 'ok') continue;
    const cop = o.dept === 'security', p = cop ? 0.85 : o.drives.obedience * 0.45 + o.drives.suspicion * 0.15 - Math.max(0, o.rel[c.id].aff) * 0.006 + v.severity * 0.05 - 0.15;
    if (chance(w, p)) { report(w, v, o, cop ? 'saw it happen' : 'reported it'); break; }
  }
}
function report(w, v, by, how) {
  if (v.reported) return;
  v.reported = true; v.by = by.id;
  const o = byId(w, v.offender);
  if (by.dept !== 'security') by.rel[o.id].aff -= 3;
  log(w, 'security', `${by.name} ${how}: ${o.name}, ${v.desc}.`, { chars: [by.id, o.id], room: v.room, sev: v.severity > 2 ? 2 : 1 });
}
export const openCases = (w, c) => w.violations.filter((v) => v.reported && !v.resolved && v.offender !== c.id && w.t - v.t < 600 && v.tries < 3 && !(w.policy.security === 'lenient' && v.severity < 2) && !w.crew.some((o) => o !== c && o.act?.violation === v.id));

export function securityStep(w) { // every 5 minutes
  const desk = alive(w).filter((c) => c.act?.kind === 'work' && c.act.phase === 'do' && c.act.task.type === 'deskwatch');
  const eff = w.rooms.security.power * (w.policy.security === 'strict' ? 1.5 : 1);
  for (const v of w.violations) {
    if (v.reported || v.resolved) continue;
    const o = byId(w, v.offender), still = o.room === v.room && w.t - v.t < 120;
    if (still) {
      const cop = alive(w).find((c) => c.dept === 'security' && c !== o && c.room === v.room && c.act?.kind !== 'sleep');
      if (cop && chance(w, 0.5)) report(w, v, cop, 'noticed something');
      else if (desk.length && desk[0] !== o && chance(w, (0.04 + skill(desk[0], 'Observation') * 0.006) * eff)) report(w, v, desk[0], 'spotted something on the monitors');
    } else if (CASE[v.type] && !v.inquiry && w.t - v.t > 240) {
      // The stores come up short. Somebody has to be blamed; not necessarily the right somebody.
      v.inquiry = true;
      const cop = alive(w).filter((c) => c.dept === 'security' && c.id !== v.offender).sort((a, b) => skill(b, 'Investigation') - skill(a, 'Investigation'))[0];
      if (!cop || !chance(w, { lenient: 0.35, standard: 0.6, strict: 0.85 }[w.policy.security])) continue;
      if (chance(w, 0.2 + skill(cop, 'Investigation') * 0.045)) report(w, v, cop, `has worked out who was behind ${CASE[v.type]}`);
      else {
        const s = alive(w).filter((x) => x !== cop && x.id !== v.offender && x.status === 'ok').sort((a, b) => cop.rel[a.id].aff - b.drives.greed * 8 - cop.rel[b.id].aff + a.drives.greed * -8)[0];
        v.resolved = 'misattributed';
        const f = { ...v, id: w.nextId++, offender: s.id, t: w.t, reported: true, by: cop.id, resolved: null, falseCharge: true, tries: 0, desc: v.type === 'theft' ? 'allegedly stealing from the stores' : v.desc };
        w.violations.push(f);
        log(w, 'security', `${cop.name} has decided that ${s.name} is behind ${CASE[v.type]}.`, { chars: [cop.id, s.id], sev: 2, why: `Investigation ${skill(cop, 'Investigation').toFixed(0)}, and a pre-existing dislike.` });
      }
    }
  }
  for (const c of w.crew) if (c.status === 'detained' && w.t >= c.detainedUntil) {
    c.status = 'ok'; c.act = null; think(w, c, 'Resents being arrested', -11, 168); c.psych.loyalty = clamp(c.psych.loyalty - 4, 0, 100);
    log(w, 'security', `${c.name} has been released from the brig.`, { chars: [c.id], room: 'brig' });
  }
}

export function resolveIntervention(w, c, a) {
  const v = w.violations.find((x) => x.id === a.violation), o = byId(w, a.target);
  if (!v || v.resolved || o.status !== 'ok') return;
  if (o.room !== c.room) { v.tries++; if (v.tries >= 3) { v.resolved = 'lost'; log(w, 'security', `${c.name} has given up looking for ${o.name}.`, { chars: [c.id, o.id], room: c.room }); } return; }
  const r = c.rel[o.id], back = o.rel[c.id], tag = { chars: [c.id, o.id], room: c.room, sev: 2 };
  const charge = v.desc;
  if (o.loot && c.drives.greed > 0.6 && chance(w, c.drives.greed * 0.7)) { o.loot--; c.loot = (c.loot || 0) + 1; v.resolved = 'bribed'; r.aff += 6; return log(w, 'security', `${c.name} spoke with ${o.name} and has decided no offence occurred.`, { ...tag, why: `${c.name} is greedy, and ${o.name} had something to offer.` }); }
  const harsh = v.severity * 14 + o.record * 8 + { lenient: -16, standard: 0, strict: 18 }[w.policy.security] - c.drives.kindness * 26 - r.aff * 0.3 + (c.drives.suspicion - 0.4) * 20 + gauss(w) * 8;
  o.record++; o.lastCaught = w.t;
  // Some people do not take being told off well.
  if (chance(w, (o.drives.impulse - o.drives.caution) * 0.4 + o.psych.stress * 0.002 - skill(c, 'De-escalation') * 0.012 + 0.06 - 0.12 * duty(w, 'arms'))) {
    hurt(w, c, int(w, 3, 12), `struck by ${o.name} while on duty`); hurt(w, o, int(w, 5, 16), `restrained by ${c.name}`);
    log(w, 'security', `${o.name} resisted ${c.name} over ${charge}.`, { ...tag, why: `${o.traits.slice(0, 2).join(' and ')}, stress ${Math.round(o.psych.stress)}%.` });
    return detain(w, c, o, v, 4);
  }
  if (harsh > 38) return detain(w, c, o, v, 0);
  v.resolved = 'warned'; back.aff -= 4; think(w, o, 'Told off by security', -4, 12);
  if (o.act && o.status === 'ok' && o.room === v.room && ['hobby', 'snoop', 'pilfer', 'ritual', 'preach', 'liberate', 'mingle', 'relax'].includes(o.act.kind)) o.act = null;
  log(w, 'security', harsh < -4 ? `${c.name} let ${o.name} off (${charge}).` : `${c.name} gave ${o.name} a warning: ${charge}.`, { ...tag, sev: 1, why: harsh < -4 ? (r.aff > 25 ? 'They are friends.' : 'Compassion, or paperwork avoidance.') : 'A proportionate response.' });
  if (v.type === 'gathering') breakUp(w, c, o);
}
// An arrest the commander has asked for, on an existing charge or a new one.
export function arrest(w, c, o, type, desc, v = null) {
  if (!v) { v = { id: w.nextId++, type, desc, severity: SEVERITY[type], offender: o.id, room: o.room, t: w.t, reported: true, by: c.id, resolved: null, tries: 0 }; w.violations.push(v); if (w.violations.length > 60) w.violations.shift(); }
  o.record++; o.lastCaught = w.t; detain(w, c, o, v, 0);
}
function detain(w, c, o, v, extra) {
  const hours = v.severity * 3 + extra; v.resolved = 'detained';
  if (v.type === 'gathering') breakUp(w, c, o);
  if (w.policy.security !== 'lenient') precedent(w, 'harsh', 'arrests', 'People have been put in the brig, and everybody knows somebody who was.', w.policy.security === 'strict' ? 2.6 : 0.5, 9);
  o.status = 'detained'; o.talk = null; o.detainedUntil = w.t + hours * 60; o.rel[c.id].aff = clamp(o.rel[c.id].aff - 18, -100, 100);
  begin(w, o, { kind: 'detained', label: 'Detained in the brig', room: 'brig', score: 0, payload: {} });
  o.mind = { t: w.t, note: `Arrested by ${c.name}`, chosen: 'Detained in the brig', options: [] };
  remember(w, o, `Arrested by ${c.name}: ${v.desc}.`, -10);
  log(w, 'security', `${c.name} arrested ${o.name} (${v.desc}). ${hours} hours in the brig.`, { chars: [o.id, c.id], room: c.room, sev: 2, fx: 'arrest', why: v.falseCharge ? 'They did not do it.' : `Security stance: ${w.policy.security}; ${o.record > 1 ? `offence number ${o.record}` : 'first offence'}.` });
  for (const f of alive(w)) if (f !== c && f.rel[o.id]?.aff > 40) { f.rel[c.id].aff = clamp(f.rel[c.id].aff - 8, -100, 100); think(w, f, `${o.name} was arrested`, -7, 60); }
}
function breakUp(w, c, o) {
  const m = w.movements.find((x) => x.id === o.act?.movement) || w.movements.find((x) => !x.ended && (o.conv[x.id] || 0) > 40); if (!m) return;
  for (const x of alive(w)) if ((x.conv[m.id] || 0) > 35) {
    x.conv[m.id] = clamp(x.conv[m.id] + 8, 0, 100); x.psych.loyalty = clamp(x.psych.loyalty - 5, 0, 100); think(w, x, 'They broke up our gathering', -7, 48);
    if (x.act?.kind === 'ritual' && x !== o) x.act = null;
  }
  log(w, 'belief', `Security has broken up a gathering of ${m.name}. The faithful are calling it a persecution.`, { chars: [c.id, o.id], room: c.room, sev: 3, why: 'Unlicensed gatherings are banned by your policy.' });
}
