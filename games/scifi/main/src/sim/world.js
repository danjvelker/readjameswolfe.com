// The world is one plain JSON object. tick() advances it by two minutes.
// This module and everything it imports knows nothing about any user interface.
import { SPECIES } from '../data/species.js?v=69adc47630';
import { DEPARTMENTS } from '../data/jobs.js?v=69adc47630';
import { POWER_GROUPS, SHIP } from '../data/ship.js?v=69adc47630';
import { POLICIES, RESOURCE_FOCUS } from '../data/policies.js?v=69adc47630';
import { SPECIMENS, ARTIFACTS } from '../data/beliefs.js?v=69adc47630';
import { STAR_SYSTEM, bearing, useSystem, placeById } from '../data/starsystem.js?v=69adc47630';
import { probesState, probesStep } from './probes.js?v=69adc47630';
import { travelState, travelStep } from './travel.js?v=69adc47630';
import { scanState, scanStep } from './scans.js?v=69adc47630';
import { digsState, digsOn, digsStep, digsHour } from './digs.js?v=69adc47630';
import { orbitState, orbitStep } from './orbit.js?v=69adc47630';
import { tidySettings, woe } from './settings.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS, nextStep, roomIdAt, board, shut, unsealed, useShip } from './map.js?v=69adc47630';
import { restoreState, restoreHour, settleIn, feedsOn } from './restore.js?v=69adc47630';
import { hiresHour, hiresState } from './hires.js?v=69adc47630';
import { sagasHour, sagasState } from './sagas.js?v=69adc47630';
import { growthHour, growthState } from './growth.js?v=69adc47630';
import { dark } from './dark.js?v=69adc47630';
import { practiceState } from './practice.js?v=69adc47630';
import { makeCrew } from './crew.js?v=69adc47630';
import { makeShip, systemsStep, sampleHistory, setHazard, hurt, use } from './systems.js?v=69adc47630';
import { buildTasks } from './tasks.js?v=69adc47630';
import { decide, reconsider, hearOrders } from './decide.js?v=69adc47630';
import { stepCharacter, liveOneMinute } from './activities.js?v=69adc47630';
import { socialMinute } from './social.js?v=69adc47630';
import { beliefsHour } from './beliefs.js?v=69adc47630';
import { securityStep } from './security.js?v=69adc47630';
import { chaosState, personState } from './strain.js?v=69adc47630';
import { breaksHour } from './breaks.js?v=69adc47630';
import { gatheringsStep } from './gatherings.js?v=69adc47630';
import { incidentsStep, incidentState } from './incidents.js?v=69adc47630';
import { notice, expose, decayAwe } from './phenomena.js?v=69adc47630';
import { manifest } from './work.js?v=69adc47630';
import { log, show, chance, range, int, pick, alive, clamp, think, DAY, MIN } from './util.js?v=69adc47630';
import { wingsState, wingsHour, wakeUp } from './wings.js?v=69adc47630';
import { scenesStep, scenesState } from './scenes.js?v=69adc47630';
import { troublesOn, troublesStep, troublesState, standardsHour } from './troubles.js?v=69adc47630';
import { soundness } from './outside.js?v=69adc47630';
import { dutiesState, duty } from './duties.js?v=69adc47630';
import { androidsState, madnessHour, order as orderParts, building } from './androids.js?v=69adc47630';
import { handsState, handsStep, firstHands } from './hands.js?v=69adc47630';
import { festivalState, festivalsHour } from './festivals.js?v=69adc47630';
import { roundsState } from './reactor.js?v=69adc47630';
import { attentionState, attentionStep, roundsStep, listsOn } from './attention.js?v=69adc47630';
import { alarmsStep } from './alarms.js?v=69adc47630';
import { nudge } from './priority.js?v=69adc47630';
import { missionsState, missionsStep, tripById } from './missions.js?v=69adc47630';
import { jobsState, jobsStep } from './jobs.js?v=69adc47630';
import { newsHour } from './news.js?v=69adc47630';
import { questsState, questsStep, questsHour } from './quests.js?v=69adc47630';
import { boonsState, better, extra } from './boons.js?v=69adc47630';
import { enginesOn } from './engines.js?v=69adc47630';
import { foeState, foeStep, foeHour, fitted } from './foe.js?v=69adc47630';
import { storesState, stow, NEWER } from './stores.js?v=69adc47630';
import { WAKES } from '../data/improvements.js?v=69adc47630';
import { healthState, healthHour } from './health.js?v=69adc47630';
import { setTable } from './table.js?v=69adc47630';
import { queueState, mishapsHour } from './queue.js?v=69adc47630';
import { tradeState, tradeStep, outfit } from './trade.js?v=69adc47630';
import { RECRUITS } from '../data/recruits.js?v=69adc47630';
import { ISSUED } from '../data/gear.js?v=69adc47630';

export const SAVE_VERSION = 14; // a voyage from an older version is not carried over
const map = (o, f) => Object.fromEntries(Object.keys(o).map((k) => [k, f(k)]));

export function createWorld(seed = 1, ship = 'medium', settings = null) {
  useShip(ship); useSystem('theta');
  const w = {
    version: SAVE_VERSION, ship, settings: tidySettings(settings), seed, rng: seed | 0, t: 360, nextId: 1, log: [], logKeys: {}, phenomena: [], movements: [], violations: [], orders: [], tasks: {}, patrolled: {}, commandLog: [],
    ...digsState(), ...incidentState(), ...chaosState(), ...wingsState(), ...scenesState(), ...troublesState(), ...missionsState(seed), ...attentionState(), ...roundsState(), ...dutiesState(), ...handsState(), ...androidsState(), ...festivalState(), ...questsState(), ...boonsState(), ...storesState(), ...queueState(), ...foeState(), ...healthState(), ...tradeState(), ...travelState(), ...scanState(), ...orbitState(), ...probesState(), ...restoreState(), ...jobsState(), ...hiresState(), ...sagasState(), hull: 88, authority: 70, safetyUntil: 0, moonshine: 0, powerLevel: {}, skyNext: 360 + 2 * 1440,
    policy: map(POLICIES, (k) => POLICIES[k].def), deptPriority: { ...map(DEPARTMENTS, () => 1), lifesupport: 3, provisions: 2, flight: 2, arcana: 0, logistics: 0 }, finds: { progress: 0, alloys: 0, pasts: 0 }, resPriority: { ...map(RESOURCE_FOCUS, () => 1), food: 2, water: 2, fuel: 3 }, shows: [],
    powerPriority: { ...map(POWER_GROUPS, () => 1), lifesupport: 3, food: 2, medical: 2, comfort: 0 },
  };
  board(w); makeShip(w); for (const g in ISSUED) stow(w, g, ISSUED[g]);
  w.crew = makeCrew(w); w.crew.forEach(personState); firstHands(w); setTable(w);
  w.crew.forEach(practiceState);
  w.specimens = shut('xenolab') ? [] : SPECIMENS.map((s, i) => { const p = ROOM.xenolab.equip[i].use; return { id: i, ...s, agitation: 20, escaped: false, room: 'xenolab', x: p.x, y: p.y, tx: p.x, ty: p.y }; });
  for (const s of w.specimens) notice(w, 'specimen', s.name, 'xenolab', { creature: s.id, desc: s.desc, quiet: true });
  if (!shut('archive')) notice(w, 'artifact', pick(w, ARTIFACTS), 'archive', { quiet: true });
  log(w, 'command', `You have command of ${SHIP.name.replace('The', 'the')}. ${w.crew.length} souls aboard, in orbit around ${STAR_SYSTEM.star.code}, which everybody calls ${STAR_SYSTEM.star.name.replace('The', 'the')}. This is ${STAR_SYSTEM.name.replace('The', 'the')}.`, { sev: 3 });
  if (w.restore) settleIn(w); fitted(w); outfit(w); systemsStep(w); buildTasks(w); sampleHistory(w); scenesStep(w);
  return w;
}

export function tick(w) {
  board(w); useSystem(w.system);
  w.t += MIN; const k = w.t % 10; // t is always even, so “every five minutes” falls at 0 and 4
  if (k === 0 || k === 4) { systemsStep(w); buildTasks(w); securityStep(w); creatures(w); gatheringsStep(w); incidentsStep(w); troublesStep(w); scenesStep(w); missionsStep(w); probesStep(w); travelStep(w); scanStep(w); digsStep(w); orbitStep(w); foeStep(w); tradeStep(w); questsStep(w); alarmsStep(w); attentionStep(w); roundsStep(w); nudge(w); jobsStep(w); }
  for (const c of w.crew) {
    if (c.status === 'dead') continue;
    for (let i = 0; i < MIN && c.status !== 'dead'; i++) liveOneMinute(w, c, SPECIES[c.species].needs, i === 0 && (w.t / MIN) % 5 === c.id % 5);
    if (c.status === 'dead') continue;
    if ((w.t / MIN) % 5 === c.id % 5) reconsider(w, c);
    if (c.status === 'ok') { hearOrders(w, c); if (!c.act) decide(w, c); }
    stepCharacter(w, c);
  }
  handsStep(w);
  for (const s of w.specimens) prowl(w, s);
  for (let i = 0; i < MIN; i++) socialMinute(w);
  if (w.t % 60 === 0) { foeHour(w); beliefsHour(w); breaksHour(w); w.precedents = w.precedents.filter((p) => p.until > w.t); decayAwe(w); wingsHour(w); festivalsHour(w); sky(w); misfortune(w); standardsHour(w); questsHour(w); newsHour(w); madnessHour(w); if (building(w) && w.project.pace && w.project.auto && w.t % 240 === 0) orderParts(w); healthHour(w); mishapsHour(w); growthHour(w); hiresHour(w); sagasHour(w); digsHour(w); if (w.restore) restoreHour(w); }
  if (w.t % 120 === 0) sampleHistory(w);
}

// Loose creatures wander the corridors, a few tiles at a time.
function prowl(w, s) {
  s.trail = [{ x: s.x, y: s.y }]; if (!s.escaped || s.gone) return;
  for (let i = 0; i < 3; i++) { const n = nextStep(s.x, s.y, s.tx, s.ty, i % 2); if (!n) { if (chance(w, 0.06)) { const f = pick(w, ROOM[pick(w, unsealed(Object.keys(ROOM)))].free); s.tx = f.x; s.ty = f.y; } break; } s.x = n.x; s.y = n.y; s.trail.push(n); }
  s.room = roomIdAt(s.x, s.y) || s.room;
}
function creatures(w) {
  if (shut('xenolab')) return;
  for (const s of w.specimens) {
    if (s.gone) continue; const cell = w.equip[ROOM.xenolab.equip[s.id % 3].id];
    if (!s.escaped) {
      const bad = cell.broken || w.rooms.xenolab.power < 0.3;
      s.agitation = clamp(s.agitation + (bad ? 1.9 - 0.8 * duty(w, 'worlds') : 0.03 - 0.3 * duty(w, 'worlds') - 0.2 * extra(w, 'soothe')), 0, 100);
      if (bad && chance(w, 0.006 + s.temper * 0.02 * (s.agitation / 100))) {
        s.escaped = true;
        log(w, 'odd', `${s.name} has escaped. It is ${s.desc}.`, { room: 'xenolab', sev: 3, fx: 'loose', why: cell.broken ? 'Its containment vessel was broken and nobody fixed it.' : 'Containment lost power.' });
      }
      continue;
    }
    const here = alive(w).filter((c) => c.room === s.room);
    // A frightened animal in a corridor is a problem. A hybrid is a disaster.
    if (here.length && chance(w, s.temper * (s.hybrid ? 0.05 : 0.012))) { const c = pick(w, here); if (c.status === 'ok') hurt(w, c, Math.min(range(w, 8, s.hybrid ? 40 : 18), Math.max(0, c.needs.health - (s.hybrid ? 0 : 6))), `attacked by ${s.name}`); }
    if (chance(w, s.temper * (s.hybrid ? 0.022 : 0.006))) { w.rooms[s.room].dirt = clamp(w.rooms[s.room].dirt + 30, 0, 100); const m = ROOM[s.room].equip.map((e) => w.equip[e.id]).filter((e) => EQUIPMENT[EQUIP_SPOTS[e.id].type].machine && !e.broken && !e.off); if (m.length) { const e = pick(w, m); e.cond = Math.max(0, e.cond - 45); if (e.cond < 25) e.broken = true; log(w, 'ship', `${s.name} has been through the ${ROOM[s.room].name}, and through some of the equipment.`, { room: s.room, sev: 2, key: 'maul' + s.id + s.room, cool: 240 }); } }
    for (const c of here) {
      if (c.act?.kind === 'sleep') continue;
      if (chance(w, 0.12)) expose(w, c, w.phenomena.find((p) => p.creature === s.id), 12, 'They met it in person');
      c.needs.safety = Math.max(0, c.needs.safety - 12 * s.temper * c.drives.caution * 2);
      if (chance(w, 0.02)) { think(w, c, `Encountered ${s.name}`, c.drives.curiosity > 0.6 ? 6 : -7, 24); log(w, 'odd', `${c.name} met ${s.name} in the ${ROOM[s.room].name} and ${c.drives.curiosity > 0.6 ? 'tried to interview it' : c.drives.caution > 0.6 ? 'left at speed' : 'offered it a sandwich'}.`, { chars: [c.id], room: s.room, key: 'meet' + s.id, cool: 180, why: c.traits.join(', ') + '.' }); }
    }
  }
}

// Conjunctions are computed from the orbits on the chart, not rolled for. The chart runs
// fast, so only one in a while is close enough for anybody to make something of it.
function sky(w) {
  if (w.jump) return;
  const day = w.t / 1440, b = STAR_SYSTEM.bodies;
  const watchers = () => alive(w).filter((c) => c.room === 'observation' || c.room === 'bridge' || c.interests.some((i) => i.id === 'stars'));
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    const d = Math.abs(Math.atan2(Math.sin(bearing(b[i], day) - bearing(b[j], day)), Math.cos(bearing(b[i], day) - bearing(b[j], day)))), key = b[i].id + b[j].id;
    if (d < 0.05 && w.t >= w.skyNext) {
      w.skyNext = w.t + int(w, 9, 20) * 1440;
      const p = notice(w, 'astronomical', `the Conjunction of ${b[i].name} and ${b[j].name}`, 'observation', { strange: 0.8 + b[j].au * 0.06, desc: `${b[i].name} and ${b[j].name} stand together in the sky tonight.`, why: `Orbital mechanics: their bearings are within ${(d * 57.3).toFixed(1)}°.` });
      for (const c of watchers()) expose(w, c, p, 18, 'They watched it happen');
    }
  }
  if (chance(w, 0.003)) {
    const p = notice(w, 'astronomical', pick(w, STAR_SYSTEM.star.flares), 'observation', { strange: 1.5, desc: `${STAR_SYSTEM.star.name} has flared. The lights dimmed, and something in the walls sang.`, why: 'Stars do this. They do not usually do it in tune.' });
    for (const c of alive(w)) expose(w, c, p, c.room === 'observation' ? 30 : 9, 'They saw the light change');
    show(w, 'storm', 'observation'); use(w, 'battery', 250, 'Flares'); w.wards = Math.max(0, w.wards - 15);
  }
}
function misfortune(w) {
  const often = woe(w) * dark(w).ill, thin = w.hull < 55 ? (55 - w.hull) / 55 : 0; // a neglected hull gives way by itself
  if (chance(w, thin * thin * 0.05 * often)) { const r = pick(w, unsealed(['loading', 'cargo', 'observation', 'engine', 'comms', 'archive', 'storage'])); setHazard(w, r, 'breach', range(w, 20, 40), `A seam has given way in the ${ROOM[r].name}.`, { why: `Hull integrity had been allowed to fall to ${Math.round(w.hull)}%.` }); }
  if (w.attention.bridge < 15 && chance(w, 0.02 * often)) { const r = pick(w, unsealed(['loading', 'cargo', 'observation', 'engine', 'comms'])); setHazard(w, r, 'breach', range(w, 25, 45), `Debris has struck the ${ROOM[r].name}. Air is escaping.`, { fx: 'impact', why: 'Nobody was on bridge watch to see it coming.' }); }
  if (w.t > 360 + DAY && chance(w, 0.006 * often * better(w, 'stones') * Math.max(0.3, 1.8 - 0.8 * soundness(w, 'mast')))) { const r = pick(w, unsealed(['loading', 'cargo', 'observation', 'comms', 'storage', 'archive'])); setHazard(w, r, 'breach', range(w, 30, 50), `An asteroid fragment has torn into the ${ROOM[r].name}.`, { fx: 'impact', why: 'It was small, fast and nobody’s fault.' }); }
  if (w.wards < 30 && chance(w, 0.035 * often)) manifest(w, null, pick(w, unsealed(['thaumic', 'archive', 'storage', 'quartersB', 'cargo', 'engine'])), `The wards had fallen to ${Math.round(w.wards)}%.`);
  if (w.moonshine > 0 && chance(w, 0.15)) {
    const party = alive(w).filter((c) => !c.young && c.room === 'recreation' && c.act?.phase === 'do');
    if (party.length >= 3) { w.moonshine -= Math.min(w.moonshine, party.length); for (const c of party) { c.psych.stress = Math.max(0, c.psych.stress - 15); c.drives.impulse > 0.6 && (c.needs.health -= 3); think(w, c, 'A bottle went round', 5, 10); for (const o of party) if (o !== c) c.rel[o.id].aff = clamp(c.rel[o.id].aff + range(w, -3, 6), -100, 100); } log(w, 'social', `A bottle of something homemade went round the Recreation Room.`, { chars: party.map((c) => c.id), room: 'recreation', key: 'party', cool: 900, why: 'Somebody aboard has a still.' }); }
  }
}

const round = (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);
export const serialise = (w) => JSON.stringify({ ...w, tasks: {} }, round);
// What voyages from before 0.271 have never heard of: the list of tasks, and probes of three sorts.
function carryOn(w) {
  w.rounds ??= { ...roundsState().rounds, next: w.t }; wakeUp(w); // nobody checked the reactor by the clock before 0.286
  if (w.data?.graph) { w.data.graphs = [w.data.graph, null, null]; w.data.modes = [w.data.mode || 'one', 'one', 'one']; delete w.data.graph; delete w.data.mode; } // there was one graph, and now there are three
  enginesOn(w); feedsOn(w); w.spool ??= null; for (const k of ['platinum', 'diamond']) w.res[k] ??= 0;
  // Two worlds have been taken off the chart since 0.284. Anybody who was on the way to one of them goes to the usual place.
  const gone = (id) => id && id !== 'star' && !placeById(id), S = STAR_SYSTEM.staples; if (gone(w.orbit.at)) w.orbit.at = null; if (gone(w.orbit.going?.to)) w.orbit.going.to = 'star'; if (gone(w.orbit.going?.from)) w.orbit.going.from = null; if (gone(w.orbit.wait?.to)) w.orbit.wait = null; if (gone(w.jump?.at)) w.jump.at = null;
  w.probes = w.probes.filter((p) => !gone(p.site)); w.signals = w.signals.filter((s) => !gone(s.site)); w.rota = w.rota.filter((r) => tripById(r.trip)); for (const k in w.rotas) w.rotas[k] = w.rotas[k].filter(([id]) => tripById(id)); w.sorties = w.sorties.filter((s) => tripById(s.trip)); if (gone(w.trade?.at)) w.trade.at = null; for (const id in w.trade?.stations || {}) if (gone(id)) delete w.trade.stations[id];
  for (const c of w.craft) if (c.flight && gone(c.flight.site)) { const t = tripById(c.type === 'shuttle' ? S.fuel : S.bucket); Object.assign(c.flight, { site: t.site, trip: t.id, tale: null, ask: null }); } if (w.jobs) w.jobs = w.jobs.filter((j) => j.end || !(gone(j.site) || gone(j.to) || (j.trip && !tripById(j.trip))));
  w.scan ??= { ...scanState().scan, known: [...new Set(['theta', w.system, ...w.visited, ...(w.jump ? [w.jump.to] : [])])] }; // nobody had to look first, before 0.284
  while (w.equip.length < EQUIP_SPOTS.length) { const id = w.equip.length, asleep = WAKES[EQUIP_SPOTS[id].type]; w.equip.push({ id, cond: asleep ? 100 : 78, broken: false, faults: 0, growth: 0, health: 90, ...(asleep ? { off: true } : {}) }); } // the main engines, before 0.283, and the stations and the sleeping machines, before 0.3
  w.opened ??= true; if (!w.foe) { w.foe = foeState().foe; fitted(w); } w.foe.call ??= {}; for (const k of NEWER) w.res[k] ??= 0; for (const [k, v] of Object.entries(foeState())) w[k] ??= k === 'sightNext' ? w.t + 1440 : v; // before 0.3 there was nobody else out there
  for (const [k, v] of Object.entries(jobsState())) w[k] ??= v; for (const q of Object.values(w.rooms)) q.clutter ??= Math.round(q.dirt * 0.5);
  for (const k of ['probe2', 'probe3']) w.res[k] ??= 0; for (const s of Object.values(w.survey)) s.depth ??= 2;
  // And from before 0.28: levels, callings, and how people come to join.
  w.crew.forEach(growthState); w.sagas ??= { next: w.t + 2 * DAY, list: [] }; troublesOn(w); w.hires ??= { next: Math.max(w.t + 0.4 * DAY, w.restore?.hireNext || 0), met: [], last: null, n: 9 };
  w.followups = w.followups.filter((f) => !RECRUITS[f.kind] || f.data?.who); w.incidents = w.incidents.filter((i) => i.result || !['stowaway', 'lifeboat', 'pilgrims', 'hire', 'sleeper', 'knock'].includes(i.kind) || i.data.who);
  if (w.locked?.includes('probe')) w.locked = [...w.locked.filter((k) => k !== 'probe'), 'probe2', ...(w.locked.includes('xenon') ? ['probe3'] : [])];
}
export function deserialise(text) {
  const w = JSON.parse(text);
  if (w.version !== SAVE_VERSION) throw new Error('Save is from a different version');
  digsOn(w); board(w); useSystem(w.system); w.crew.forEach(practiceState);
  w.orbit ??= orbitState().orbit; carryOn(w); listsOn(w); outfit(w); const waits = w.waits; buildTasks(w, true); if (waits) w.waits = waits; // opening a voyage is not a turn of it
  return w;
}
