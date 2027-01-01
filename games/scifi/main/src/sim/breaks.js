// What one person does when something in them gives. Two routes: stress past their
// limit (a snap), or long boredom (a whim). Snaps that break rules are done quietly:
// the log reports the damage, never the culprit, unless somebody saw.
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { INTERESTS } from '../data/interests.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { HYBRIDS, GRAFTS } from '../data/beliefs.js?v=69adc47630';
import { ROOM, shut } from './map.js?v=69adc47630';
import { skill } from './crew.js?v=69adc47630';
import { begin } from './activities.js?v=69adc47630';
import { setHazard, equipName, hurt, use, add } from './systems.js?v=69adc47630';
import { recordViolation } from './security.js?v=69adc47630';
import { notice, expose } from './phenomena.js?v=69adc47630';
import { limit, reputation, emptyRooms, DAY } from './strain.js?v=69adc47630';
import { clamp, chance, range, int, pick, weighted, log, think, remember, alive, byId } from './util.js?v=69adc47630';

const fondest = (w, c) => w.phenomena.filter((p) => p.type === 'specimen' && !w.specimens[p.creature].gone && (c.awe[p.id] || 0) > 35).sort((a, b) => c.awe[b.id] - c.awe[a.id])[0];
const machineRooms = (w) => emptyRooms(w).filter((r) => ROOM[r].equip.some((e) => EQUIPMENT[e.type].machine && e.type !== 'core' && !w.equip[e.id].broken && !w.equip[e.id].off));
const go = (w, c, kind, label, room, payload, note) => { begin(w, c, { kind, label, room, score: 99, payload }); c.mind = { t: w.t, note, chosen: label, options: [] }; };

export const SNAPS = {
  tantrum: { weigh: (w, c) => 3 + c.drives.impulse * 5, act: (w, c) => { const what = pick(w, ['Shouting at a bulkhead', 'Throwing things', 'Smashing up the furniture']); go(w, c, 'meltdown', what, c.room || 'common', {}, 'Something in them snapped'); log(w, 'social', `${c.name} has snapped, and is ${what.toLowerCase()} in the ${ROOM[c.act.room].name}.`, { chars: [c.id], room: c.act.room, sev: 2, why: `Stress ${Math.round(c.psych.stress)}% against a limit of ${Math.round(limit(c))}%.` }); } },
  withdraw: { weigh: (w, c) => 2 + c.drives.caution * 4, act: (w, c) => { c.low = { until: w.t + int(w, 30, 60) * 60, why: 'Has given up on work' }; log(w, 'social', `${c.name} has gone to bed and says they are not getting up.`, { chars: [c.id], sev: 2, why: `Stress ${Math.round(c.psych.stress)}% against a limit of ${Math.round(limit(c))}%.` }); } },
  binge: { weigh: (w, c) => c.drives.greed * 5, act: (w, c) => { const k = use(w, 'meals', 12) + use(w, 'food', 18); c.needs.hunger = 100; w.rooms.mess.dirt = clamp(w.rooms.mess.dirt + 25, 0, 100); log(w, 'social', `${c.name} has eaten ${Math.round(k)} portions in one sitting and is refusing to discuss it.`, { chars: [c.id], room: 'mess', sev: 2, why: 'Some people throw things. Some people eat.' }); } },
  arson: { crime: true, weigh: (w, c) => (c.drives.impulse * 3 + (1 - c.drives.kindness) * 2 + (50 - c.psych.loyalty) * 0.04), act: (w, c) => sneak(w, c, 'arson', emptyRooms(w, ['quartersA', 'quartersB', 'reactor'])) },
  tamper: { crime: true, weigh: (w, c) => (c.drives.suspicion * 2 + (1 - c.drives.kindness) * 2 + (50 - c.psych.loyalty) * 0.04), act: (w, c) => sneak(w, c, 'tamper', machineRooms(w)) },
  forge: { crime: true, weigh: (w, c) => (OCCUPATIONS[c.occ].menial && !c.fake ? c.drives.ambition * 11 : 0), act: (w, c) => sneak(w, c, 'forge', ['ops']) },
  free: { crime: true, weigh: (w, c) => (fondest(w, c) && w.specimens.some((s) => !s.escaped && !s.gone) ? 5 : 0), act: (w, c) => sneak(w, c, 'free', ['xenolab']) },
};
export function sneak(w, c, deed, rooms) { if (!rooms.length) return SNAPS.tantrum.act(w, c); go(w, c, 'sneak', 'Out for a walk', pick(w, rooms), { deed }, ''); }

export const DEEDS = {
  arson(w, c, r) { recordViolation(w, c, 'arson', `setting fire to the ${ROOM[r].name}`); setHazard(w, r, 'fire', 32, `Fire in the ${ROOM[r].name}!`, { why: 'Nobody can say how it started.' }); },
  tamper(w, c, r) {
    const e = pick(w, ROOM[r].equip.filter((x) => EQUIPMENT[x.type].machine && !w.equip[x.id].broken && !w.equip[x.id].off)); if (!e) return; const q = w.equip[e.id]; q.broken = true; q.cond = Math.min(q.cond, 12); q.faults++;
    recordViolation(w, c, 'tamper', `wrecking ${equipName(w, e.id)}`); log(w, 'ship', `${equipName(w, e.id)} in the ${ROOM[r].name} has stopped working. It was fine an hour ago.`, { room: r, sev: 2, why: 'Somebody has cut a cable. It was a neat cut.' });
  },
  forge(w, c) {
    const dream = pick(w, ['xenochemist', 'physician', 'astrogator', 'reactortech', 'xenobiologist'].filter((k) => k !== c.occ)), job = OCCUPATIONS[dream];
    c.fake = { was: c.occ, dept: c.dept, area: c.area, t: w.t, slips: 0 }; c.occ = dream; c.dept = job.dept; c.area = job.room; think(w, c, 'Finally doing what I was meant to', 14, 240); c.psych.boredom = 0;
    log(w, 'odd', `The personnel records now list one more ${job.name.toLowerCase()} than yesterday.`, { room: 'ops', sev: 1, why: 'Clerical errors do happen.' });
  },
  free(w, c) {
    const all = !!w.plot && w.plot.who.includes(c.id), p = fondest(w, c); let out = w.specimens.filter((s) => !s.escaped && !s.gone); if (!all) out = [out.find((s) => s.id === p?.creature) || out[0]].filter(Boolean); if (!out.length) return;
    for (const s of out) { s.escaped = true; s.freedBy = c.id; s.agitation = 45; } recordViolation(w, c, 'sabotage', `opening the vessel${out.length > 1 ? 's' : ''} in the xenobiology lab`);
    think(w, c, `Freed ${out.length > 1 ? 'all of them' : out[0].name}`, 14, 72); log(w, 'odd', `${out.length > 1 ? 'Every containment vessel is' : `The vessel of ${out[0].name} is`} open, and empty. The lock was not forced.`, { room: 'xenolab', sev: 3, why: 'Somebody aboard could not bear to see it shut in.' });
  },
};
export function doDeed(w, c, a) {
  const seen = alive(w).some((o) => o !== c && o.room === c.room && o.status === 'ok' && o.act?.kind !== 'sleep' && !(w.plot?.who.includes(o.id)));
  if (seen && chance(w, 0.35 + c.drives.caution * 0.5)) { c.snapped = w.t - 2 * DAY; return; } // not with somebody watching; the urge will be back
  DEEDS[a.deed](w, c, a.room);
}

// --- boredom --------------------------------------------------------------
export const WHIMS = {
  chemistry: { weigh: (w, c) => 1 + c.drives.curiosity * 4, room: (w) => pick(w, ['genlab', 'medlab', 'genlab']), label: 'Playing with the chemicals' },
  graft: { weigh: (w, c) => (c.dept === 'medical' && skill(c, 'Surgery') + skill(c, 'Medicine') > 8 ? 9 : 0), room: () => 'medbay', label: 'Improving a colleague' },
  breed: { weigh: (w, c) => (w.specimens.filter((s) => !s.gone).length < 5 && (c.occ === 'xenobiologist' ? 9 : fondest(w, c) && skill(c, 'Zoology') > 6 ? 4 : 0)), room: () => 'xenolab', label: 'Introducing two specimens' },
  overclock: { weigh: (w, c) => (c.dept === 'engineering' && w.reactor.online ? 4 : 0), room: () => 'reactor', label: 'Seeing how high it goes' },
  bask: { weigh: (w, c) => 1 + (c.drives.curiosity + c.drives.credulity) * 3, room: () => 'reactor', label: 'Looking at the reactor' },
  drift: { weigh: (w, c) => (c.interests.length ? 2 + c.drives.impulse * 4 : 0) },
};
function whim(w, c) {
  const k = weighted(w, Object.keys(WHIMS), (x) => WHIMS[x].weigh(w, c)); c.whim = w.t;
  if (k === 'drift') { // wandering off into somebody else's work, for days
    const it = pick(w, c.interests), room = pick(w, INTERESTS[it.id].rooms); c.drift = { id: it.id, until: w.t + int(w, 20, 60) * 60 }; c.act = null;
    return log(w, 'work', `${c.name} looked in at the ${ROOM[room].name}, got interested, and has not been back to work.`, { chars: [c.id], room, sev: 2, why: `${Math.round(c.psych.boredom)}% bored of ${OCCUPATIONS[c.occ].chore}. ${INTERESTS[it.id].label} looked better.` });
  }
  go(w, c, 'whim', WHIMS[k].label, WHIMS[k].room(w), { whim: k }, `Bored of ${OCCUPATIONS[c.occ].chore}`);
}
export function doWhim(w, c, a) {
  const room = ROOM[a.room], tag = { chars: [c.id], room: a.room, sev: 2, why: `${c.name} was bored.` }; c.psych.boredom = Math.max(0, c.psych.boredom - 50);
  if (a.whim === 'bask') return; // merely being there does the rest (see phenomena.js)
  if (a.whim === 'overclock') { w.reactor.stability = Math.max(5, w.reactor.stability - 35); w.reactor.attention = Math.max(0, w.reactor.attention - 20); add(w, 'battery', 200); think(w, c, 'You should have heard it', 7, 24); return log(w, 'ship', `${c.name} wanted to know how high the reactor would go. It went quite high.`, { ...tag, sev: 3 }); }
  if (a.whim === 'chemistry') {
    const sk = Math.max(skill(c, 'Chemistry'), skill(c, 'Organic Chemistry')), r = range(w, 0, 1) + sk * 0.035;
    if (r < 0.28) return setHazard(w, a.room, 'fire', 28, `${c.name} mixed two things in the ${room.name}, and it is on fire.`, tag);
    if (r < 0.55) return setHazard(w, a.room, 'toxin', 38, `${c.name} mixed two things in the ${room.name}. Nobody should go in.`, tag);
    if (r < 0.85) { for (const o of alive(w)) if (chance(w, 0.4)) { o.psych.stress = Math.max(0, o.psych.stress - 14); o.psych.motivation = Math.max(0, o.psych.motivation - 25); think(w, o, 'Everything is very soft', 6, 14); } return log(w, 'odd', `Something ${c.name} made in the ${room.name} has got into the vents. A good part of the crew feel wonderful, and useless.`, tag); }
    add(w, 'medical', 14); think(w, c, 'I discovered something', 12, 60); return log(w, 'work', `${c.name} was only playing about, and has made a usable new medicine.`, tag);
  }
  if (a.whim === 'graft') {
    const p = alive(w).filter((o) => o !== c && o.status === 'ok' && !o.graft).sort((x, y) => (y.room === c.room) * 200 + y.rel[c.id].aff - (x.room === c.room) * 200 - x.rel[c.id].aff)[0]; if (!p) return; const g = pick(w, GRAFTS), sk = Math.max(skill(c, 'Surgery'), skill(c, 'Medicine'));
    hurt(w, p, Math.min(p.needs.health - 10, range(w, 18, 45)), `operated on by ${c.name}, who was bored`); if (p.status === 'dead') return;
    if (chance(w, 0.25 + sk * 0.035)) { p.graft = g.name; p.skills[g.skill] = clamp(p.skills[g.skill] + 6, 0, 20); think(w, p, `Has ${g.name} now`, p.drives.curiosity > 0.45 ? 9 : -8, 240); p.rel[c.id].aff = clamp(p.rel[c.id].aff + (p.drives.curiosity > 0.45 ? 15 : -25), -100, 100); return log(w, 'medical', `${c.name} has given ${p.name} ${g.name}. It works.`, { ...tag, chars: [c.id, p.id], sev: 3, why: `The ward had been quiet, and ${tag.why}` }); }
    think(w, p, `${c.name} operated on me`, -18, 200); p.rel[c.id].aff = clamp(p.rel[c.id].aff - 45, -100, 100); recordViolation(w, c, 'experiment', `operating on ${p.name} without asking`); return log(w, 'medical', `${c.name} tried to give ${p.name} ${g.name}. It did not take.`, { ...tag, chars: [c.id, p.id], sev: 3, why: `The ward had been quiet, and ${tag.why}` });
  }
  if (a.whim === 'breed') {
    const two = w.specimens.filter((s) => !s.escaped && !s.gone); if (two.length < 2) return;
    const h = pick(w, HYBRIDS.filter((x) => !w.specimens.some((s) => s.name === x.name))); if (!h) return; const u = ROOM.xenolab.equip[two[0].id % 3].use, wild = chance(w, 0.75 - skill(c, 'Zoology') * 0.025);
    const s = { id: w.specimens.length, ...h, hybrid: true, agitation: 70, escaped: wild, room: 'xenolab', x: u.x, y: u.y, tx: u.x, ty: u.y }; w.specimens.push(s);
    const p = notice(w, 'specimen', s.name, 'xenolab', { creature: s.id, quiet: true }); c.awe[p.id] = 70; think(w, c, `I made ${s.name}`, 14, 120); if (wild) c.needs.health > 40 && hurt(w, c, 22, `mauled by ${s.name}, their own creation`);
    return log(w, 'odd', `${c.name} bred ${two[0].name} with ${two[1].name}. The result is ${s.name}, ${s.desc}${wild ? ', and it is already out' : '. For now it is in a vessel'}.`, { ...tag, sev: 3 });
  }
}

// Hourly.
export function breaksHour(w) {
  const fear = clamp(1 - reputation(w, 'harsh') * 0.03, 0.5, 1) * (1 + reputation(w, 'lenient') * 0.05) * { lenient: 1.35, standard: 1, strict: 0.7 }[w.policy.security];
  for (const c of alive(w)) {
    if (c.status !== 'ok' || !c.act || ['sleep', 'patient', 'sneak', 'whim', 'meltdown'].includes(c.act.kind) || c.act.task?.emergency) continue;
    const over = c.psych.stress - limit(c);
    if (over > 0 && w.t - c.snapped > 3 * DAY && chance(w, 0.03 + over * 0.012)) {
      const k = weighted(w, Object.keys(SNAPS), (x) => Math.max(0, SNAPS[x].weigh(w, c)) * (SNAPS[x].crime ? fear : 1));
      c.snapped = w.t; c.vent = w.t + 2.5 * DAY; c.psych.stress = Math.max(0, c.psych.stress - 20); remember(w, c, 'Something in them gave way.', -4); SNAPS[k].act(w, c);
    } else if (c.psych.boredom > 52 && w.t - c.whim > 3 * DAY && chance(w, (0.008 + (c.psych.boredom - 52) * 0.0012) * (0.5 + c.drives.curiosity + c.drives.impulse * 0.5))) whim(w, c);
  }
  // Enthusiasm cools unless it is fed. Obsession does not.
  for (const c of alive(w)) for (const it of c.interests) if (!it.obsessed && it.level > 45) it.level -= 0.09;
  // A creature nobody visits grows restless; a sealed lab puts them in stasis.
  if (w.t - w.fed > 2 * DAY && !shut('xenolab') && w.rooms.xenolab.access !== 'closed') for (const s of w.specimens) if (!s.escaped && !s.gone) { s.agitation = clamp(s.agitation + 6, 0, 100); if (s.agitation > 85 && chance(w, 0.03)) { s.escaped = true; log(w, 'odd', `${s.name} has let itself out.`, { room: 'xenolab', sev: 3, why: 'Nobody has fed the specimens for days.' }); } }
  for (const c of alive(w)) if (c.fake) { // are they any good at it?
    const lack = 8 - OCCUPATIONS[c.occ].skills.reduce((s, k) => Math.max(s, skill(c, k)), 0); if (c.status === 'ok' && chance(w, clamp(0.004 + lack * 0.002 + w.attention.ops * 0.0001 + c.fake.slips * 0.02, 0, 0.2))) c.fake.known = true;
  }
}
export function unmask(w, c) { const f = c.fake; if (!f) return; c.occ = f.was; c.dept = f.dept; c.area = f.area; c.fake = null; c.act = c.status === 'ok' ? null : c.act; }
// Something a badly qualified person has got wrong.
export function slip(w, c, t) {
  c.fake.slips++; const r = t.room;
  if (r === 'reactor') { w.reactor.stability = Math.max(5, w.reactor.stability - 25); return log(w, 'ship', `${c.name} pressed the wrong thing in the ${ROOM[r].name}.`, { chars: [c.id], room: r, sev: 3, why: `For a ${OCCUPATIONS[c.occ].name.toLowerCase()}, they ask surprising questions.` }); }
  if (t.type === 'treat') { const p = byId(w, t.target); if (p && p.status !== 'dead') hurt(w, p, Math.min(12, p.needs.health - 5), `treated by ${c.name}`); return; }
  if (['genlab', 'xenolab', 'medlab'].includes(r)) return setHazard(w, r, pick(w, ['fire', 'toxin']), 26, `An experiment run by ${c.name} has gone badly wrong.`, { chars: [c.id], why: `For a ${OCCUPATIONS[c.occ].name.toLowerCase()}, they ask surprising questions.` });
  log(w, 'work', `${c.name} has filed a chart upside down.`, { chars: [c.id], room: r, why: `For a ${OCCUPATIONS[c.occ].name.toLowerCase()}, they ask surprising questions.` });
}
