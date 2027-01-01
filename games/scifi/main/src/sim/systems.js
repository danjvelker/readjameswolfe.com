// Ship systems. Runs every STEP minutes. Everything here is a consequence of
// equipment condition, power, stock levels and whether anyone turned up to work.
import { cooling, coreOf, drain, WATCHED } from './reactor.js?v=69adc47630';
import { factor, better, extra, strong, lasts, selfmade } from './boons.js?v=69adc47630';
import { WAKES, BENCHED } from '../data/improvements.js?v=69adc47630';
import { usage, woe } from './settings.js?v=69adc47630';
import { STAR_SYSTEM } from '../data/starsystem.js?v=69adc47630';
import { ROOMS, SHIP, POWER_GROUPS, CAPS, REACTOR_MAX, SOLAR, SCALE } from '../data/ship.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { EQUIP_SPOTS, ROOM, alike, baseOf, OUTSIDE, lit, shut, barred } from './map.js?v=69adc47630';
import { dark } from './dark.js?v=69adc47630';
import { soundness } from './outside.js?v=69adc47630';
import { strain } from './capacity.js?v=69adc47630';
import { fester, quelled, ruin } from './alarms.js?v=69adc47630';
import { duty, dutiesStep, foreseen } from './duties.js?v=69adc47630';
import { show, clamp, chance, range, log, alive, think } from './util.js?v=69adc47630';
import { notice } from './phenomena.js?v=69adc47630';
import { STARTING, wornPart, faultText } from './stores.js?v=69adc47630';
import { supply as draw } from './queue.js?v=69adc47630';
import { afflict, shock } from './health.js?v=69adc47630';
import { COMPONENTS, RES_NAMES } from '../data/materials.js?v=69adc47630';

const PUSH = new Set(['mainengine', 'drive']); // these wear on a journey, and hardly at all in between
export const STEP = 5;
export { CAPS, REACTOR_MAX, SOLAR };
const LEVELS = { crops: 40, food: 190, meals: 30, ore: 0, water: 780, grey: 100, oxygen: 98, battery: 700, fuel: 720, parts: 90, medical: 45, waste: 60 };

const RUSTED = ['mainengine', 'drive']; // on the derelict they have to be started: see engines.js
export function makeShip(w) {
  w.res = {}; for (const k in LEVELS) w.res[k] = k === 'oxygen' ? LEVELS[k] : Math.round(LEVELS[k] * SCALE);
  for (const k in STARTING) w.res[k] = Math.round(STARTING[k] * SCALE);
  w.history = []; w.flows = []; w.ledger = {};
  w.reactor = { attention: 80, stability: 100, online: true, output: 0, demand: 0 };
  w.wards = 80; w.attune = 50; w.attention = { bridge: 60, comms: 60, ops: 60, water: 70 };
  w.menu = { quality: 8, dish: null, cook: null };
  w.crates = 40;
  let tray = 0; w.leafy = Math.round(TRAYS().length * 0.28); // how many of the trays are given over to vegetables
  w.equip = EQUIP_SPOTS.map((s) => ({ id: s.id, cond: EQUIPMENT[s.type].machine ? range(w, 60, 98) : 100, broken: false, faults: 0, growth: s.type === 'tray' ? range(w, 10, 95) : 0, health: 90, ...(WAKES[s.type] || (SHIP.restore && RUSTED.includes(s.type)) ? { off: true, cond: 100 } : {}), ...(s.type === 'tray' && !shut(s.room) ? { leaf: tray++ < w.leafy } : {}) }));
  w.rooms = {};
  for (const r of ROOMS) w.rooms[r.id] = { dirt: range(w, 0, 25), clutter: 8 + (r.id.length * 7) % 14, power: 1, hazard: null, access: ['armory', 'reactor', 'control'].includes(r.id) ? 'staff' : 'open' };
}

export const spot = (id) => EQUIP_SPOTS[id];
export const equipName = (w, id) => { const s = EQUIP_SPOTS[id], same = (s.outside ? OUTSIDE() : ROOM[s.room].equip).filter((e) => e.type === s.type); const n = EQUIPMENT[s.type].name; return same.length > 1 ? `${n} ${same.indexOf(s) + 1}` : n; };
export const whereIs = (id) => { const s = EQUIP_SPOTS[id]; return s.outside ? 'outside' : `in the ${ROOM[s.room].name}`; };
// How well the machines of one type are working, 0..1, in a room and any others like it.
export function efficiency(w, roomId, type) {
  let s = 0, n = 0;
  for (const r of alike(roomId)) for (const e of ROOM[r].equip) if (e.type === type) { const q = w.equip[e.id]; n++; s += q.broken ? 0 : clamp(0.35 + q.cond / 100, 0, 1) * w.rooms[r].power; }
  return n ? s / n * strong(w, type) : 0;
}
export const TRAYS = () => EQUIP_SPOTS.filter((s) => s.type === 'tray' && !shut(s.room));
// Every movement of the stores is written down, with what caused it, so that the charts can say
// where things come from and where they go. `cause` is whatever is going on at the moment.
let cause = null;
export const blame = (label) => { const was = cause; cause = label; return was; };
export function tally(w, res, n, why) { if (!n) return; const l = (w.ledger[res] ||= {}), k = why || cause || 'Everything else'; l[k] = (l[k] || 0) + n; }
export function use(w, res, n, why) { const k = Math.min(n, w.res[res]); w.res[res] -= k; tally(w, res, -k, why); return k; }
export function add(w, res, n, why) { const was = w.res[res]; w.res[res] = clamp(was + n, 0, CAPS[res]); tally(w, res, w.res[res] - was, why); }

// What nobody aboard knows how to hold on to yet goes out with the slag, or off into space.
export function gain(w, res, n, why) {
  if (!barred(res) || BENCHED.includes(res)) return add(w, res, n, why); // what wants a bench to make can be kept without one
  if (n > 0.4) log(w, 'work', `There was ${RES_NAMES[res]} in that, and it has been lost.`, { room: 'hangar', sev: 1, key: 'lost' + res, cool: 4 * 1440, why: 'Nothing aboard can keep hold of it yet. It wants something building first: see Command, in Station.' });
}
export function setHazard(w, roomId, type, sev, text, opts = {}) {
  if (shut(roomId)) return;
  const r = w.rooms[roomId];
  if (r.hazard) { if (r.hazard.type === type) r.hazard.sev = Math.min(100, r.hazard.sev + sev * 0.5); return; }
  const seen = w.t > 400 && foreseen(w); if (seen) sev *= 0.5;
  r.hazard = { type, sev, since: w.t };
  if (seen) log(w, 'odd', `Somebody at the scrying pool said that this would happen in the ${ROOM[roomId].name}. The buckets were already there.`, { room: 'scrying', sev: 2, why: 'It is half as bad as it would have been.' });
  log(w, type === 'haunt' ? 'odd' : 'ship', text, { room: roomId, sev: 3, ...opts });
}

function breakdown(w, e, s) {
  const type = EQUIPMENT[s.type], name = equipName(w, s.id), room = ROOM[s.room];
  e.broken = true; e.down = w.t; delete e.mend; e.faults++; e.fault = wornPart(w, s.type);
  const why = `${faultText(e)}. ${e.cond > 65 ? 'Simple bad luck; it was in decent condition.' : `Condition had fallen to ${Math.round(e.cond)}% without servicing.`}`;
  if (s.outside) return log(w, 'ship', `${name} has failed, outside. Somebody will have to go out to it.`, { room: 'hangar', sev: 2, why });
  log(w, 'ship', `${name} in the ${room.name} has broken down.`, { room: s.room, sev: 2, why }); show(w, 'fault', s.room, { equip: s.id });
  if (w.rooms[s.room].power > 0.5 && chance(w, COMPONENTS[e.fault].burns)) shock(w, s.room, name, e.fault);
  if (type.decay && w.rooms[s.room].power > 0.5 && chance(w, 0.07)) setHazard(w, s.room, 'fire', 25, `Fire in the ${room.name}!`, { why: `${name} failed while under power.` });
  if (s.type === 'reclaimer' && chance(w, 0.5)) setHazard(w, s.room, 'toxin', 35, `Something is leaking in ${room.name}.`, { why: `${name} ruptured.` });
  if (s.type === 'airlock' && chance(w, 0.5)) setHazard(w, s.room, 'breach', 40, `Pressure is falling in the ${room.name}.`, { why: `${name} failed.` });
  // A machine that keeps failing starts to seem like it has a personality.
  if (e.faults >= 2 && chance(w, 0.3 + w.attune / 400)) notice(w, 'machine', `the ${name}${/\d$/.test(name) ? '' : ` of the ${room.name}`}`, s.room, { equip: s.id, why: `It has failed ${e.faults} times, and people have begun to discuss its reasons.` });
}

export function systemsStep(w) {
  const dt = STEP / 1440, R = w.res, crew = alive(w), attn = w.reactor, gloom = dark(w), often = woe(w) * gloom.fail, k1 = usage(w), wear = factor(w, 'wear') * (0.5 + k1 / 2) * gloom.wear, sprout = factor(w, 'crops');

  // --- wear --- Whatever still works carries the load of whatever does not.
  const load = strain(w);
  for (const e of w.equip) {
    const s = EQUIP_SPOTS[e.id], d = EQUIPMENT[s.type];
    if (e.off) { if (e.broken || e.cond < 100) Object.assign(e, { broken: false, cond: 100, down: null, fault: null, faults: 0 }); continue; } // it has never run, and cannot be broken
    if (!d.machine || e.broken || (!s.outside && shut(s.room))) continue;
    const pow = s.outside ? 1 : w.rooms[s.room].power, grime = s.outside ? 0 : w.rooms[s.room].dirt;
    e.cond = Math.max(0, e.cond - d.decay * wear * dt * (1 + Math.min(e.faults, 6) * 0.06) * (0.5 + pow * 0.5) * (grime > 70 ? 1.4 : 1) * (1 + w.slack / 130) * (1 - w.finds.alloys * 0.03) * (e.bodged ? 1.5 : 1) * (PUSH.has(s.type) ? w.jump || w.orbit.going ? 5 : 0.25 : 1) * load(s.type) * lasts(w, s.type)); const own = selfmade(w, s); if (own && e.cond < 92) e.cond = Math.min(92, e.cond + own * dt);
    // Wear makes failure likely; nothing makes it impossible.
    if (chance(w, (0.004 + (e.cond < 65 ? ((65 - e.cond) / 65) ** 1.5 * 1.3 : 0)) * dt * often)) breakdown(w, e, s);
  }

  // --- reactor & power ---
  attn.attention = Math.max(0, attn.attention - WATCHED * better(w, 'watch') * dt);
  const fins = soundness(w, 'radiator'), cool = cooling(w), core = coreOf(w);
  if (attn.online) {
    attn.stability = clamp(attn.stability - (drain(w) - extra(w, 'steady')) * dt, 0, 100);
    if (attn.stability < 35) log(w, 'ship', 'The reactor is becoming unstable.', { room: 'reactor', sev: 3, key: 'unstable', cool: 360, why: cool < 0.8 ? (fins < 0.7 ? 'The radiators outside cannot shed the heat.' : 'Too few coolant pumps are running.') : core.broken ? 'The core housing is damaged.' : 'Nobody has been watching it.' });
    if (attn.stability <= 0 || R.fuel <= 0) {
      attn.online = false; attn.restart = 0;
      log(w, 'ship', 'REACTOR SCRAM. The ship is on batteries.', { room: 'reactor', sev: 3, fx: 'scram', why: R.fuel <= 0 ? 'The star fuel ran out.' : 'Stability reached zero after sustained neglect.' });
      if (R.fuel > 0 && chance(w, 0.5)) setHazard(w, 'reactor', 'toxin', 50, 'Radiation alarm in the Reactor Room.', { why: 'The scram was not a clean one.' });
      for (const c of crew) { think(w, c, 'The reactor failed', -10, 24); c.psych.stress += 8; }
    }
  }
  attn.output = attn.online ? REACTOR_MAX * clamp(0.45 + core.cond / 130, 0, 1) * (0.55 + 0.45 * cool) * (core.broken ? 0.4 : 1) * (attn.attention < 10 ? 0.85 : 1) * (0.975 + 0.05 * duty(w, 'beam')) * factor(w, 'output') : 0;
  // The engines sip a little, to hold the orbit. Careless hands spill some of everything.
  const waste = w.slack / 100, burn = SCALE * dt * (1 + waste * 0.35) * factor(w, 'fuel') * k1; if (attn.online) use(w, 'fuel', 100 * (attn.output / REACTOR_MAX) * burn * (w.restore ? clamp(attn.demand * 1.15 / Math.max(1, attn.output), 0.5, 1) * 0.62 : 1), 'The reactor'); use(w, 'fuel', 10 * (1.6 - 0.6 * soundness(w, 'thruster')) * burn, 'Holding the orbit');
  if (waste > 0.1) { use(w, 'food', 16 * SCALE * waste * dt, 'Carelessness'); use(w, 'water', 110 * SCALE * waste * dt, 'Carelessness'); use(w, 'parts', 7 * SCALE * waste * dt, 'Carelessness'); }
  attn.solar = Math.round(w.jump ? 0 : SOLAR * STAR_SYSTEM.solar * soundness(w, 'solar')); attn.crystal = w.duties.lattice != null ? Math.round(60 * duty(w, 'lattice')) : 0; attn.warm = extra(w, 'always'); attn.power = attn.output + attn.solar + attn.crystal + attn.warm; let supply = attn.power, demand = 0;
  const groups = {};
  for (const r of lit()) { groups[r.group] = (groups[r.group] || 0) + r.power; demand += r.power; }
  attn.demand = demand;
  if (demand > supply && R.battery > 5) supply = demand; // batteries cover the gap while they last
  const held = R.battery; R.battery = clamp(R.battery + (attn.power - Math.min(demand, supply)) * dt * 6, 0, CAPS.battery); tally(w, 'battery', R.battery - held, R.battery > held ? 'Spare power' : 'Covering the shortfall');
  // Most favoured groups drink first; whoever is last sits in the dark.
  const order = Object.keys(POWER_GROUPS).sort((a, b) => w.powerPriority[b] - w.powerPriority[a]);
  for (const g of order) {
    const want = groups[g] || 0, got = Math.min(want, supply); supply -= got;
    const p = want ? got / want : 1;
    if (p < 0.5 && (w.powerLevel[g] ?? 1) >= 0.5) log(w, 'ship', `Power is failing: ${POWER_GROUPS[g]} has gone dark.`, { sev: 3, why: 'Generation cannot meet demand, and other systems have a higher power priority.', key: 'dark' + g, cool: 240 });
    w.powerLevel[g] = p;
  }
  for (const r of ROOMS) w.rooms[r.id].power = shut(r.id) ? 0 : w.powerLevel[r.group];

  // --- hull ---
  w.hull = clamp(w.hull - (R.fuel > 0 ? 17 : 27) * factor(w, 'hull') * gloom.hull * (1.5 - 0.5 * soundness(w, 'plating')) * dt - (breachAnywhere(w) ? 20 * dt : 0), 0, 100); // dust, strain and age

  // --- water, air, waste ---
  const wAttn = clamp(0.6 + w.attention.water / 150, 0, 1);
  const clean = 0.78 + 0.22 * draw(w, 'tablet', 5.5 * SCALE * dt * k1, 'The purifiers'), treated = Math.min(R.grey, 420 * SCALE * dt * efficiency(w, 'water', 'purifier') * wAttn * clean * factor(w, 'air'));
  if (crew.length && clean < 0.85 && chance(w, 0.35 * dt)) afflict(w, crew[Math.floor(range(w, 0, crew.length))], 'gripes', range(w, 10, 22), 'from the water');
  R.grey -= treated; tally(w, 'grey', -treated, 'The purifiers'); add(w, 'water', treated * 0.96, 'The purifiers');
  const trays = TRAYS(), plants = trays.reduce((s, e) => s + (w.equip[e.id].broken ? 0 : w.equip[e.id].growth / 100), 0) / trays.length;
  const breach = breachAnywhere(w) ? 60 : 0, fresh = 0.84 + 0.16 * draw(w, 'scrub', 5.5 * SCALE * dt * k1 * (breach ? 2 : 1), 'The air processors');
  const air = [['Breathing', -crew.length / SCALE], ['Hull breaches', -breach / SCALE], ['Air processors', 48 * efficiency(w, 'water', 'atmos') * wAttn * fresh * factor(w, 'air')], ['Green plants', 12 * plants]], made = air.reduce((s, x) => s + Math.max(0, x[1]), 0) * dt, spent = air.reduce((s, x) => s - Math.min(0, x[1]), 0) * dt, room = made ? clamp((100 - R.oxygen + spent) / made, 0, 1) : 1;
  R.oxygen = clamp(R.oxygen + made - spent, 0, 100); for (const [k, v] of air) tally(w, 'oxygen', v * dt * (v > 0 ? room : 1), k); // when the ship is full of air, the machines idle
  if (R.oxygen < 84 && R.lox > 0) { const k = use(w, 'lox', 24 * SCALE * dt, 'Let into the air'); add(w, 'oxygen', k * 1.3 / SCALE, 'Bottled oxygen'); }
  add(w, 'waste', 1.4 * crew.length * dt, 'The crew');
  const heaped = R.waste > CAPS.waste * 0.76; if (heaped) log(w, 'ship', 'The waste holds are overflowing.', { room: 'waste', sev: 2, key: 'waste', cool: 720, why: 'Waste is arriving faster than anyone is reclaiming it.' });

  // --- crops ---
  const fed = 0.84 + 0.16 * draw(w, 'feed', trays.length * 0.36 * dt * k1, 'The trays');
  let thirstyTrays = 0;
  for (const s of trays) {
    const e = w.equip[s.id], pow = w.rooms[s.room].power;
    const wet = use(w, 'water', 7 * dt * k1, 'Watering the trays') > 0 ? 1 : 0; if (wet) add(w, 'grey', 5.6 * dt, 'Run-off from the trays');
    if (!wet) thirstyTrays++;
    e.health = clamp(e.health - 14 * dt - (wet ? 0 : 60 * dt) - (pow < 0.4 ? 40 * dt : 0), 5, 100);
    if (!e.broken) e.growth = clamp(e.growth + 112 * sprout * fed * dt * pow * wet * (0.22 + e.health / 128) * (0.4 + e.cond / 160), 0, 100);
  }
  if (thirstyTrays) log(w, 'ship', 'The hydroponics trays are drying out.', { room: 'hydroponics', sev: 3, key: 'dry', cool: 720, why: 'The water tanks are empty.' });

  // --- attention, wards, dirt ---
  for (const k in w.attention) w.attention[k] = Math.max(0, w.attention[k] - 70 * (k === 'bridge' || k === 'comms' ? better(w, 'watch') : 1) * dt);
  w.wards = Math.max(w.restore && shut('thaumic') ? Math.min(w.wards, 34 - w.restore.dark * 0.2) : 0, w.wards - 24 * factor(w, 'wards') * gloom.wards * dt * (1.2 - efficiency(w, 'thaumic', 'wardstone') * 0.5) * (1.18 - 0.36 * duty(w, 'plates')));
  dutiesStep(w, dt);
  w.attune = Math.max(0, w.attune - 15 * dt);
  const count = {};
  for (const c of crew) if (c.room) count[c.room] = (count[c.room] || 0) + 1;
  for (const r of lit()) {
    const q = w.rooms[r.id];
    // The floor gets dirty by being walked on, which is for the janitors; things get left about, which is for whoever works there.
    q.dirt = clamp(q.dirt + (3 + (count[r.id] || 0) * 3.6 + (heaped ? 25 : 0)) * dt * (1 + waste * 0.7), 0, 100); q.clutter = clamp((q.clutter || 0) + (1 + (count[r.id] || 0) * 2.2) * dt * (1 + waste * 0.7), 0, 100);
    if (q.hazard) hazardStep(w, r, q);
  }
}

const breachAnywhere = (w) => ROOMS.some((r) => w.rooms[r.id].hazard?.type === 'breach');
function hazardStep(w, r, q) {
  const h = q.hazard, inside = alive(w).filter((c) => c.room === r.id);
  const harm = { fire: 0.5, toxin: 0.35, breach: 0.4, haunt: 0 }[h.type] * (h.sev / 50) * STEP;
  if (h.type === 'fire') {
    const burn = { storage: 'parts', cargo: 'parts', workshop: 'parts', genlab: 'hydrogen', xenolab: 'nutri', kitchen: 'meals', mess: 'meals', foodproc: 'food', hydroponics: 'crops', medlab: 'medical', medbay: 'medical' }[baseOf(r.id)]; if (burn) use(w, burn, h.sev * 0.007 * STEP, 'Burned');
    h.sev += 0.35 * STEP;
    for (const e of ROOM[r.id].equip) if (EQUIPMENT[e.type].machine) { const q2 = w.equip[e.id]; q2.cond = Math.max(0, q2.cond - h.sev * 0.006 * STEP); }
    fester(w, r.id);
    if (h.sev >= 85) { ruin(w, r.id, w.restore ? 1 : 2); q.hazard = null; quelled(w, r.id, h); q.dirt = 100; use(w, 'oxygen', 8, 'Venting'); log(w, 'ship', `${r.name} was vented to kill the fire.`, { mine: !!h.called, room: r.id, sev: 3, fx: 'vent', why: 'Nobody put it out in time, so the automatic system did, at a cost in air.' }); }
  } else if (h.type === 'toxin') { h.sev -= 0.05 * STEP; fester(w, r.id); }
  else if (h.type === 'haunt') { h.sev -= 0.12 * STEP; for (const c of inside) { c.psych.stress = Math.min(100, c.psych.stress + 0.25 * STEP * (1 - c.drives.stoicism * 0.6)); } }
  else {
    h.sev = Math.min(100, h.sev + 0.1 * STEP);
    if (h.sev >= 100 && !h.hold) { // the last resort: it saves the air, and nothing else
      q.hazard = null; q.dirt = 100; use(w, 'parts', 25, 'Lost through the hull'); for (const e of ROOM[r.id].equip) if (EQUIPMENT[e.type].machine) { const m = w.equip[e.id]; if (!m.broken) m.down = w.t; m.broken = true; m.cond = 0; delete m.mend; }
      return log(w, 'ship', `Emergency bulkheads have sealed the ${r.name}.`, { room: r.id, sev: 3, fx: 'vent', why: 'Nobody patched the breach in time. Everything loose went out through it, and every machine inside is wrecked.' });
    }
  }
  if (h.hold) h.sev = Math.max(8, h.sev);
  for (const c of inside) {
    c.needs.safety = Math.max(0, c.needs.safety - 6 * STEP * 0.5);
    if (harm) hurt(w, c, harm * range(w, 0.4, 1.2), { fire: 'burned in the fire', toxin: 'poisoned by contamination', breach: 'half-suffocated in a pressure leak' }[h.type]);
    if (h.type === 'fire' && chance(w, 0.05)) afflict(w, c, 'burn', range(w, 16, 40), 'in the fire'); if (h.type === 'toxin' && ['reactor', 'engine'].includes(baseOf(r.id)) && chance(w, 0.05)) afflict(w, c, 'rays', range(w, 14, 34));
  }
  if (h.sev <= 0) { q.hazard = null; log(w, h.type === 'haunt' ? 'odd' : 'ship', h.type === 'haunt' ? `The disturbance in the ${r.name} has faded.` : `The ${r.name} is safe again.`, { room: r.id, mine: !!h.called }); }
}

export function hurt(w, c, amount, how) {
  if (c.status === 'dead') return;
  const before = c.needs.health;
  c.needs.health = Math.max(0, Math.min(100, before - amount));
  c.lastHarm = how;
  if (before > 55 && c.needs.health <= 55) log(w, 'medical', `${c.name} has been hurt: ${how}.`, { chars: [c.id], room: c.room, sev: 2 });
  if (c.needs.health <= 0) die(w, c, how);
}
export function die(w, c, how) {
  w.deaths = (w.deaths || 0) + 1;
  c.status = 'dead'; c.act = null; c.talk = null; c.diedAt = w.t;
  log(w, 'medical', `${c.name} is dead, ${how}.`, { chars: [c.id], room: c.room, sev: 3, fx: 'soul' });
  for (const o of alive(w)) {
    const r = o.rel[c.id];
    const v = r.tag === 'partner' ? -45 : r.aff > 40 ? -25 : r.aff < -30 ? 3 : -8;
    think(w, o, r.tag === 'partner' ? `Lost ${c.name}, my partner` : `${c.name} died`, v, v < -20 ? 240 : 72);
    if (r.aff > 40) o.psych.stress = Math.min(100, o.psych.stress + 25);
  }
}
// Once every two hours. The stores and the state of the ship go back a month; where things came
// from and went goes back four days.
export const SAMPLE = 120, KEEP = 360;
export function sampleHistory(w) {
  const h = { t: w.t }, l = alive(w), mean = (k) => Math.round(l.reduce((s, c) => s + c.psych[k], 0) / (l.length || 1)), x = w.reactor; for (const k in w.res) h[k] = Math.round(w.res[k]);
  Object.assign(h, { output: Math.round(x.output), solar: Math.round((x.solar || 0) + (x.crystal || 0)), demand: Math.round(x.demand), stability: Math.round(x.stability), hull: Math.round(w.hull), wards: Math.round(w.wards), crew: l.length, morale: mean('morale'), stress: mean('stress'), loyalty: mean('loyalty'), boredom: mean('boredom'), slack: Math.round(w.slack), authority: Math.round(w.authority), broken: w.equip.filter((e) => e.broken).length, dirt: Math.round(lit().reduce((s, r) => s + w.rooms[r.id].dirt, 0) / lit().length) });
  w.history.push(h); if (w.history.length > KEEP) w.history.shift();
  const f = { t: w.t }; for (const k in w.ledger) { f[k] = {}; for (const c in w.ledger[k]) { const v = Math.round(w.ledger[k][c] * 100) / 100; if (v) f[k][c] = v; } }
  w.flows.push(f); if (w.flows.length > 108) w.flows.shift(); w.ledger = {};
}
