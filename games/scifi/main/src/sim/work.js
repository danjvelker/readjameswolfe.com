// What happens when somebody finishes a piece of work - well, badly, or strangely.
import { SCALE } from '../data/ship.js?v=69adc47630';
import { DISHES, PLANTS, ARTIFACTS, MANIFESTATIONS } from '../data/beliefs.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { EQUIP_SPOTS, ROOM } from './map.js?v=69adc47630';
import { bestSkill, skill } from './crew.js?v=69adc47630';
import { add, gain, use, blame, equipName, whereIs, hurt, setHazard } from './systems.js?v=69adc47630';
import { soundness, cameBack } from './outside.js?v=69adc47630';
import { mended } from './capacity.js?v=69adc47630';
import { fresh, quelled } from './alarms.js?v=69adc47630';
import { checked } from './reactor.js?v=69adc47630';
import { notice, expose, skepticism } from './phenomena.js?v=69adc47630';
import { slip } from './breaks.js?v=69adc47630';
import { skim, result } from './wings.js?v=69adc47630';
import { endParty } from './gatherings.js?v=69adc47630';
import { duty, dutyOf, dutyDone } from './duties.js?v=69adc47630';
import { handWork } from './hands.js?v=69adc47630';
import { questWork } from './quests.js?v=69adc47630';
import { factor, better } from './boons.js?v=69adc47630';
import { METALS, RES_NAMES } from '../data/materials.js?v=69adc47630';
import { fit, partsFor, renew, craft, faultOf, fitting } from './stores.js?v=69adc47630';
import { made } from './jobs.js?v=69adc47630';
import { batch, produce, supply, itemOf, lacking } from './queue.js?v=69adc47630';
import { PRODUCTS } from '../data/products.js?v=69adc47630';
import { vigour, treatIll, learn } from './health.js?v=69adc47630';
import { receive } from './trade.js?v=69adc47630';
import { WORK } from '../data/work.js?v=69adc47630';
import { restoreWork } from './restore.js?v=69adc47630';
import { decipher } from './digs.js?v=69adc47630';
import { knack } from './practice.js?v=69adc47630';
import { worked } from './attention.js?v=69adc47630';
import { desks } from './capacity.js?v=69adc47630';
import { thrift } from './growth.js?v=69adc47630';
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { rnd, range, int, pick, gauss, chance, clamp, log, remember, think, alive, byId, cap, lower, DAY } from './util.js?v=69adc47630';

const hasInterest = (c, id) => c.interests.find((i) => i.id === id);
export const errorChance = (c, sk) => clamp(0.09 - sk * 0.008, 0, 0.1) + (c.psych.stress > 70 ? 0.04 : 0) + (c.psych.fatigue > 75 ? 0.04 : 0) + c.drives.impulse * 0.03 - c.drives.caution * 0.02;

// Somebody very clever has been doing a job that they were never taught.
function overstep(w, c, t, sk) {
  c.overstep = w.t + 3 * 1440; const room = ROOM[t.room], job = lower(WORK[t.type].label);
  if (chance(w, 0.25 + sk * 0.05)) { think(w, c, 'I told them it was easy', 9, 60); w.wings.science.pride = Math.min(100, w.wings.science.pride + 2); log(w, 'work', `${c.name} has no training at all in ${job}, and has done it rather well. Nobody will hear the end of this.`, { chars: [c.id], room: t.room, sev: 2, why: 'A stopped clock, and so on.' }); return false; }
  think(w, c, 'The equipment was at fault', 2, 30); const say = (text, sev = 3) => log(w, 'ship', text, { chars: [c.id], room: t.room, sev, why: `${c.name} is a ${lower(OCCUPATIONS[c.occ].name)}, and was certain that it could not be difficult.` });
  for (const o of alive(w)) if (o.dept === t.dept) { o.rel[c.id].aff = clamp(o.rel[c.id].aff - 12, -100, 100); think(w, o, 'A scientist took over my job', -6, 40); }
  if (t.type === 'monitor') { w.reactor.stability = Math.max(6, w.reactor.stability - 32); say(`${c.name} has improved the reactor. It will take a day or two to put back.`); }
  else if (t.type === 'watersample') { w.attention.water = Math.max(0, w.attention.water - 35); w.res.oxygen = Math.max(45, w.res.oxygen - 10); say(`${c.name} has corrected the air, using a formula. People are getting headaches in a circle around the vents.`); }
  else if (t.type === 'cook') { use(w, 'food', 14); w.rooms[t.room].dirt = clamp(w.rooms[t.room].dirt + 40, 0, 100); say(`${c.name} cooked from first principles. It was not food at any point.`, 2); }
  else if (t.type === 'treat') { const p = byId(w, t.target); if (p && p.status !== 'dead') { hurt(w, p, Math.min(16, Math.max(0, p.needs.health - 8)), `treated by ${c.name}, who is not a doctor in that sense`); p.rel[c.id].aff = clamp(p.rel[c.id].aff - 25, -100, 100); } say(`${c.name} has pointed out that it says “Doctor” on the door, and has treated a patient.`); }
  else if (t.type === 'watch') { w.attention.bridge = Math.max(0, w.attention.bridge - 30); say(`${c.name} took the bridge watch, and spent it correcting the star chart. Nobody was looking out of the window.`, 2); }
  else if (t.type === 'tend') { const e = w.equip[t.equip]; if (e?.health != null) e.health = Math.max(5, e.health - 40); say(`${c.name} explained photosynthesis to a lettuce, and then gave it something.`, 2); }
  else { const e = t.equip != null && w.equip[t.equip]; if (e) { e.broken = true; e.cond = Math.min(e.cond, 10); e.faults++; } use(w, 'parts', 6); say(`${c.name} took ${t.equip != null ? equipName(w, t.equip) : 'the ramscoop'} apart to show how it works. It does not, now.`); }
  return true;
}

// A tray that has been emptied is sown again, with whatever there is not enough of.
export function replant(w, e) { const leafy = w.equip.filter((x) => x.leaf && x !== e).length; e.leaf = leafy < w.leafy; }

// What a chore comes to, whoever or whatever did it. `t` is the task, `q` how well it was done.
export const YIELDS = {
  clean(w, t, q) { w.rooms[t.room].dirt = Math.max(0, w.rooms[t.room].dirt - 45 * q * (0.8 + 0.4 * duty(w, 'compounds'))); add(w, 'waste', 1); },
  tend(w, t, q) { const e = w.equip[t.equip]; e.health = Math.min(100, e.health + 40 * q * (0.8 + 0.4 * duty(w, 'compounds'))); },
  harvest(w, t, q) { const e = w.equip[t.equip]; if (e.growth < 80) return; const n = Math.round((e.leaf ? 9 : 13) * q * (0.6 + e.health / 200)); add(w, e.leaf ? 'greens' : 'crops', n); made(w, t.room, { k: e.leaf ? 'greens' : 'crops', n }); e.growth = 0; replant(w, e); add(w, 'waste', 2); },
  process(w, t, q) { batch(w, 'food', clamp(q, 0.8, 1.2)); add(w, 'waste', 1.4); },
  reclaim(w, t, q) { const k = use(w, 'waste', 26 * q * w.rooms[t.room].power); add(w, 'water', k * 0.5); add(w, 'parts', k * 0.1); add(w, 'carbon', k * 0.035); made(w, t.room, { k: 'water', n: k * 0.5 }); },
  smelt(w, t, q) { const k = use(w, 'ore', 12); q *= 0.88 + 0.12 * supply(w, 'argon', 0.35, 'Smelting'); add(w, 'lithium', k * 0.03 * q); add(w, 'parts', k * 0.5 * q); made(w, t.room, { k: 'parts', n: k * 0.5 * q }); for (const m in METALS) if (METALS[m].ore) gain(w, m, METALS[m].ore * k / 12 * q); },
  unpack(w) { if (w.crates > 0) { w.crates--; const k = pick(w, ['parts', 'parts', 'medical', 'food']), n = int(w, 5, 14) * skim(w, 'cargo') * (0.85 + 0.35 * duty(w, 'ledger')); add(w, k, n); made(w, 'cargo', { k, n }); } },
};

export function finishWork(w, c, t, hobby) { const was = blame(CAUSE[t.type] || WORK[t.type]?.label || null); try { return finishing(w, c, t, hobby); } finally { blame(was); worked(w, t); } }
export const CAUSE = { repair: 'Repairs', maintain: 'Servicing', shore: 'Patching the hull', scoop: 'The ramscoops', cook: 'Cooking', treat: 'Treating the hurt', assemble: 'Building machines', unpack: 'Cargo pods', overhaul: 'Overhauling craft', make: 'Making components', fabricate: 'Making spare parts', synth: 'Chemistry', vat: 'The vats', pharma: 'Making medicine', harvest: 'Harvests', craft: 'Making equipment', receive: 'Trade' };
function finishing(w, c, t, hobby) {
  const sk = bestSkill(c, t.skills) + knack(c, t), R = w.res, room = ROOM[t.room], q = clamp(0.6 + sk / 14, 0.6, 1.8) * vigour(c) * desks(w, t.type, t.room);
  c.stats[hobby ? 'hobby' : 'work']++;
  const e = t.equip != null ? w.equip[t.equip] : null, s = t.equip != null ? EQUIP_SPOTS[t.equip] : null;
  const early = e && t.type === 'repair' && fresh(w, e);
  const botched = chance(w, errorChance(c, sk) * (w.safetyUntil > w.t ? 0.4 : 1));

  if (t.sure && !hobby && overstep(w, c, t, sk)) return;
  if (c.fake && !hobby && chance(w, clamp(0.3 - sk * 0.022, 0.02, 0.3))) return slip(w, c, t);
  if (dutyOf(t.type)) return dutyDone(w, c, t, q, botched);
  switch (t.type) {
    case 'assemble': case 'tune': case 'teach': case 'subdue': handWork(w, c, t, q, botched); break;
    case 'respond':
      if (w.party?.room === t.room) endParty(w, 'Security cleared the room.', true);
      for (const v of w.violations) if (!v.resolved && v.room === t.room && w.t - v.t < 180) v.reported = true;
      for (const o of alive(w)) if (o.room === t.room && o !== c) o.needs.safety = Math.min(100, o.needs.safety + 20);
      w.calls = w.calls.filter((x) => x.room !== t.room); log(w, 'security', `${c.name} answered your call to the ${room.name}. Order has been restored, or was there already.`, { chars: [c.id], room: t.room, key: 'resp' + t.room, cool: 120, mine: true }); break;
    case 'decipher': decipher(w, c, t, q, botched); break;
    case 'restore': restoreWork(w, c, t, q, botched); break;
    case 'quest': questWork(w, c, t, q, botched); break;
    case 'make': case 'fabricate': case 'synth': case 'vat': case 'pharma': produce(w, c, t, q, botched); break;
    case 'craft': craft(w, c, t, q, botched); break;
    case 'culture': if (!botched) learn(w, c, t.target, q); break;
    case 'receive': receive(w, c, t, q); break;
    case 'maintain':
      if (botched) { e.cond = Math.max(0, e.cond - 12); log(w, 'work', `${c.name} made ${equipName(w, s.id)} worse while servicing it.`, { chars: [c.id], room: t.room, why: `Skill ${sk.toFixed(0)}, stress ${Math.round(c.psych.stress)}%.` }); break; }
      use(w, 'parts', (1.45 - 0.5 * duty(w, 'stores')) * thrift(w, c)); e.cond = Math.min(100, e.cond + 32 * q); e.faults = Math.max(0, e.faults - 1); renew(w, e); if (s.outside) cameBack(w, c, s); break;
    case 'repair': {
      const right = R[faultOf(e)] >= fitting(s.type), what = faultOf(e);
      if (R.parts < partsFor(w, e)) { log(w, 'work', `${c.name} cannot fix ${equipName(w, s.id)}: there are no spare parts.`, { chars: [c.id], room: t.room, sev: 2, key: 'noparts', cool: 360 }); c.psych.stress = Math.min(100, c.psych.stress + 3); break; }
      if (botched) { hurt(w, c, range(w, 8, 25), `hurt while repairing ${equipName(w, s.id)}`); use(w, 'parts', 1); break; }
      if (!mended(e, s.type, q)) { use(w, 'parts', 0.4); log(w, 'work', `${c.name} has done part of the work on ${equipName(w, s.id)}. It is ${Math.round(e.mend * 100)}% done.`, { chars: [c.id], room: t.room, key: 'part' + s.id, cool: 60 }); break; }
      made(w, t.room, { text: 'Repaired', equip: s.id, mine: !!t.pointed }); { const before = R.parts; fit(w, e, duty(w, 'stores')); if (thrift(w, c) < 1) add(w, 'parts', (before - R.parts) * (1 - thrift(w, c))); } e.cond = clamp((right ? 48 : 32) + 25 * q + (w.duties.paste >= 5 ? 18 : 0) + (early ? 12 : 0), 0, 100); if (early) add(w, 'parts', 0.8); if (w.duties.paste >= 5) w.duties.paste -= 5;
      log(w, 'work', `${c.name} repaired ${equipName(w, s.id)}, ${whereIs(s.id)}${right ? '' : ', after a fashion'}.${early ? ' It was caught early.' : ''}`, { chars: [c.id], room: t.room, why: right ? '' : `There were no ${RES_NAMES[what]} to be had, so it has been made to do with spare parts. It will wear faster until there are.` });
      think(w, c, 'Fixed something properly', 5, 12); if (s.outside) cameBack(w, c, s); break;
    }
    case 'note': if (w.noting) delete w.noting[t.target]; break;
    case 'assay': assay(w, c, q); break;
    case 'monitor': w.reactor.attention = Math.min(100, w.reactor.attention + 45 * q); checked(w, c); w.reactor.stability = Math.min(100, w.reactor.stability + 6 * q); break;
    case 'restart':
      w.reactor.restart = (w.reactor.restart || 0) + q;
      if (w.reactor.restart >= 1.3) { Object.assign(w.reactor, { online: true, stability: 55, attention: 80 }); log(w, 'ship', `${c.name} brought the reactor back online.`, { chars: [c.id], room: 'reactor', sev: 3 }); for (const o of alive(w)) if (o !== c) o.rel[c.id].aff = Math.min(100, o.rel[c.id].aff + 6); }
      break;
    case 'shore': w.hull = Math.min(100, w.hull + 9 * q * (0.8 + 0.2 * supply(w, 'argon', 0.35, 'Patching the hull'))); use(w, 'parts', 0.6); break;
    case 'scoop': add(w, 'fuel', 4.5 * q * SCALE); made(w, t.room, { k: 'fuel', n: 4.5 * q * SCALE }); add(w, 'water', 3 * q * SCALE); gain(w, 'argon', 0.3 * q * SCALE); break;
    case 'smelt': { if (botched) { use(w, 'ore', 12); log(w, 'work', `${c.name} has smelted a bucket.`, { chars: [c.id], room: t.room, key: 'bucket', cool: 1440 }); break; } YIELDS.smelt(w, t, q); break; }
    case 'refit': { const f = w.craft.find((x) => x.id === t.target); if (!f || f.flight) break; const k = use(w, 'parts', 3) / 3; f.cond = clamp(f.cond + (botched ? -6 : (8 + 16 * k) * q), 5, 100); break; }
    case 'harvest': YIELDS.harvest(w, t, q); break;
    case 'tend': YIELDS.tend(w, t, q); if (hasInterest(c, 'exoplants') || hobby) experimentPlant(w, c, sk); break;
    case 'process': YIELDS.process(w, t, q); break;
    case 'cook': cookPot(w, c, itemOf(t), sk, hobby, botched); break;
    case 'reclaim': { YIELDS.reclaim(w, t, q); if (chance(w, 0.015)) { const name = pick(w, ARTIFACTS); if (!w.phenomena.some((p) => p.name === name)) notice(w, 'artifact', name, 'archive', { desc: `${c.name} found ${name} in the waste stream.`, why: 'Nobody will admit to throwing it away.' }); } break; }
    case 'watersample': w.attention.water = Math.min(100, w.attention.water + 40 * q); break;
    case 'treat': {
      const p = byId(w, t.target); if (!p || p.status === 'dead') break;
      const med = use(w, 'medical', 1.5) / 1.5;
      p.needs.health = Math.min(100, p.needs.health + (12 + 20 * med) * q * better(w, 'heal')); treatIll(w, c, p, q, med);
      p.rel[c.id].aff = Math.min(100, p.rel[c.id].aff + 5); p.rel[c.id].fam += 4;
      if (skill(c, 'Restoration') > 8 && chance(w, 0.12)) {
        const ph = notice(w, 'person', c.name, null, { person: c.id, desc: `${p.name} insists ${c.name} healed them with a touch.`, why: `${c.name} has Restoration ${skill(c, 'Restoration').toFixed(0)}, and does not always mention it.` });
        expose(w, p, ph, 30, 'They were healed');
      }
      break;
    }
    case 'rounds': for (const o of alive(w)) if (o.needs.health < 90 && chance(w, 0.3)) o.needs.health = Math.min(100, o.needs.health + 5); break;
    case 'station': w.attention.bridge = Math.min(100, w.attention.bridge + 20 * q); break;
    case 'watch': w.attention.bridge = Math.min(100, w.attention.bridge + 34 * q); break;
    case 'listen': w.attention.comms = Math.min(100, w.attention.comms + 45 * q); if (chance(w, soundness(w, 'dish'))) listen(w, c, sk); break;
    case 'coordinate': w.attention.ops = Math.min(100, w.attention.ops + 45 * q); break;
    case 'research': research(w, c, ['astronomical', 'machine', 'supernatural', 'dish'], sk); result(w, c, 'chem', sk); break;
    case 'xenostudy': study(w, c, sk); result(w, c, 'bio', sk); break;
    case 'relic': research(w, c, ['artifact'], sk); break;
    case 'unpack': unpack(w, c, sk); break;
    case 'clean': YIELDS.clean(w, t, q); break;
    case 'tidy': w.rooms[t.room].clutter = Math.max(0, w.rooms[t.room].clutter - 55 * q); add(w, 'waste', 0.5); break;
    case 'patrol': w.patrolled[t.room] = w.t; break;
    case 'ward': w.wards = Math.min(100, w.wards + 24 * q * (0.85 + 0.3 * duty(w, 'texts'))); break;
    case 'attune': {
      w.attune = Math.min(100, w.attune + 24 * q);
      const worst = w.equip.filter((x) => EQUIPMENT[EQUIP_SPOTS[x.id].type].machine && !x.broken && !x.off).sort((a, b) => a.cond - b.cond)[0];
      if (worst) { worst.cond = Math.min(100, worst.cond + 6 * q); if (c.drives.credulity > 0.5 && chance(w, 0.12)) { const sp = EQUIP_SPOTS[worst.id]; expose(w, c, notice(w, 'machine', `the ${equipName(w, worst.id)}`, sp.room, { equip: worst.id, desc: `${c.name} says the ${equipName(w, worst.id)} asked for help by name.`, why: `Machine Communion ${skill(c, 'Machine Communion').toFixed(0)}, and a very tired machine.` }), 30, 'It spoke to them'); } }
      break;
    }
    case 'firefight': case 'seal': case 'decon': case 'banish': {
      const h = w.rooms[t.room].hazard; if (!h) break;
      h.sev -= 28 * q * (h.type === 'fire' ? 0.78 + 0.32 * supply(w, 'foam', 1.5, 'Fighting fires') : 1); if (h.type === 'toxin') use(w, 'tablet', 1, 'Decontaminating'); if (h.hold) h.sev = Math.max(8, h.sev); // the commander has yet to decide
      if (h.sev <= 0) {
        w.rooms[t.room].hazard = null; quelled(w, t.room, h, c);
        const what = { fire: 'put out the fire', breach: 'sealed the breach', toxin: 'cleaned up the contamination', haunt: 'sent the manifestation away' }[h.type];
        log(w, 'ship', `${c.name} ${what} in the ${room.name}.`, { chars: [c.id], room: t.room, sev: 2, mine: !!h.called });
        think(w, c, 'I kept the ship alive', 12, 48);
        for (const o of alive(w)) if (o !== c && o.room === t.room) o.rel[c.id].aff = Math.min(100, o.rel[c.id].aff + 8);
      }
      break;
    }
    case 'capture': {
      const sp = w.specimens[+String(t.target).slice(1)]; if (!sp?.escaped) break;
      if (chance(w, 0.25 + 0.2 * duty(w, 'arms') + sk * 0.04 - sp.temper * 0.25)) {
        sp.escaped = false; sp.room = 'xenolab'; sp.agitation = 25; const p = ROOM.xenolab.equip[sp.id % 3].use; sp.x = p.x; sp.y = p.y;
        log(w, 'odd', `${c.name} coaxed ${sp.name} back into containment.`, { chars: [c.id], sev: 2 }); think(w, c, `Caught ${sp.name}`, 8, 36);
      } else { hurt(w, c, sp.temper * range(w, 5, 22), `mauled, or possibly hugged, by ${sp.name}`); log(w, 'odd', `${sp.name} has slipped past ${c.name} again.`, { chars: [c.id], room: sp.room, key: 'slip', cool: 60 }); }
      break;
    }
  }
}

const DISHES_OF = Object.keys(PRODUCTS).filter((k) => PRODUCTS[k].at === 'kitchen');
function cookPot(w, c, item, sk, hobby, botched) {
  if (!DISHES_OF.includes(item)) item = 'meals'; // anybody cooking for fun makes something ordinary
  const d = PRODUCTS[item]; if (lacking(w, d.of).length) return;
  if (botched) {
    if (chance(w, 0.35) && w.t > DAY) setHazard(w, 'kitchen', 'fire', 20, `${c.name} has set fire to the kitchen.`, { chars: [c.id], why: `Cooking skill ${sk.toFixed(0)}, attention elsewhere.` });
    else { batch(w, item, 0.5, c.room); w.menu = { quality: 2, dish: null, cook: c.id }; log(w, 'work', `${c.name} has served something. Opinions differ as to what.`, { chars: [c.id], room: 'kitchen', key: 'badmeal', cool: 600 }); }
    return;
  }
  const good = batch(w, item, 1, c.room), quality = clamp(sk * 0.75 + gauss(w) * 3 + (hobby ? 2 : 0) - (1 - good) * 6, 1, 20); // no salt, no gas, no vegetables: people can tell
  // Cooks return to a dish they are proud of; inspired ones invent a new one.
  const mine = w.phenomena.filter((p) => p.type === 'dish' && p.person === c.id).sort((a, b) => b.fame - a.fame)[0];
  const revered = w.phenomena.find((p) => p.type === 'dish' && (c.conv[w.movements.find((m) => m.subject === p.id && !m.ended)?.id] || 0) > 40);
  let dish = revered || (mine && chance(w, 0.6) ? mine : null);
  if (!dish && quality > 11 && chance(w, 0.1 + c.drives.curiosity * 0.15)) {
    const name = `${pick(w, DISHES.adj)} ${pick(w, DISHES.noun)}`;
    dish = notice(w, 'dish', name, 'mess', { person: c.id, strange: range(w, 0.6, 1.8), desc: `${c.name} has invented ${name}. There is a queue.`, why: `Cooking ${sk.toFixed(0)}${hobby ? ', and it is not even their job' : ''}.` });
    remember(w, c, `Invented ${name}.`, 8);
  }
  w.menu = { quality, dish: dish?.id ?? null, cook: c.id };
}

export function experimentPlant(w, c, sk) {
  const known = w.phenomena.filter((p) => p.type === 'plant').length;
  if (!chance(w, (0.03 + c.drives.curiosity * 0.08) / (1 + known * 1.5))) return;
  if (chance(w, 0.25)) { setHazard(w, 'hydroponics', 'toxin', 30, `${c.name}'s seedling has released a cloud of something.`, { chars: [c.id], why: `An experiment in Botany (skill ${sk.toFixed(0)}).` }); return; }
  const name = `the ${pick(w, PLANTS.adj)} ${pick(w, PLANTS.noun)}`;
  const p = notice(w, 'plant', name, 'hydroponics', { strange: range(w, 0.8, 1.7), desc: `${c.name} has grown ${name}. It is not in the seed register.`, why: 'Curiosity, and a tray that should have been lettuce.' });
  expose(w, c, p, 28, 'They raised it from seed');
}
// Old things from elsewhere, taken apart by several kinds of scientist at once. Every so often it
// comes to something: a metal that lasts longer, or a page of somebody else’s history.
const ALLOYS = ['a grey metal that will not hold a fingerprint', 'a bronze that hums when it is about to crack', 'a glass that can be welded', 'a steel that heals overnight, if it is left alone', 'a wire that has no other end'];
const PASTS = ['They counted in twelves, and were ashamed of thirteen.', 'They buried their tools, and used their dead as doors.', 'All of their maps are drawn from below.', 'They had nineteen words for a debt, and none for a gift.', 'What everybody took for a weapon is a spoon, for a very large child.', 'They knew that they were leaving. They swept the floors first.'];
function assay(w, c, q) {
  const f = w.finds; f.progress += 7 * q; if (f.progress < 100) return; f.progress = 0;
  if (f.alloys < ALLOYS.length && chance(w, 0.4)) { const a = ALLOYS[f.alloys++]; add(w, 'parts', 15 * SCALE); log(w, 'work', `${c.name} and the chemists have made ${a}. It is already in use.`, { chars: [c.id], room: 'xenoarch', sev: 2, fx: 'cheer', why: 'It was copied from something in a crate. Every machine aboard wears a little more slowly now.' }); think(w, c, 'Made a metal that nobody has made for ten thousand years', 12, 72); }
  else { const p = PASTS[f.pasts++ % PASTS.length]; log(w, 'odd', `${c.name} has read some more of who made the things in Xenoarchaeology. ${p}`, { chars: [c.id], room: 'xenoarch', sev: 2, why: 'It took weeks, and most of the science wing.' }); for (const o of alive(w)) if (o.drives.curiosity > 0.6) { think(w, o, 'Somebody lived out here before us', 6, 48); o.psych.boredom = Math.max(0, o.psych.boredom - 15); } }
}
function listen(w, c, sk) {
  if (!chance(w, 0.03)) return;
  const p = notice(w, 'astronomical', pick(w, ['the Slow Signal', 'the Counting Pulse', 'the Voice Behind Quorum', 'the Repeating Silence']), 'comms', { desc: `${c.name} has picked up something that repeats.`, why: `Sensor Operation ${skill(c, 'Sensor Operation').toFixed(0)} and a great many quiet hours.` });
  expose(w, c, p, 26, 'They heard it first');
}
// Research either explains a thing or converts the researcher.
function research(w, c, types, sk) {
  const pool = w.phenomena.filter((p) => types.includes(p.type));
  if (!pool.length) { c.needs.fulfillment = Math.min(100, c.needs.fulfillment + 4); return; }
  const p = pool.sort((a, b) => (c.awe[b.id] || 0) + b.fame - (c.awe[a.id] || 0) - a.fame)[0];
  p.study += 2 + sk * 0.4; p.last = w.t;
  if (chance(w, 0.5)) expose(w, c, p, 7, 'They have been studying it');
  if (p.study >= 100 && !p.explained && chance(w, skepticism(c, p.type) + 0.1)) {
    p.explained = c.id; p.strange *= 0.5;
    log(w, 'odd', `${c.name} has published an explanation of ${p.name}. It is thorough and widely resented.`, { chars: [c.id], room: c.room, sev: 2, fx: 'cheer', why: 'Enough careful study by a sufficiently unimpressed person.' });
    for (const o of alive(w)) if (o.awe[p.id]) { const believer = Object.keys(o.conv).some((m) => w.movements.find((x) => x.id == m)?.subject === p.id && o.conv[m] > 35); if (believer) o.rel[c.id] && (o.rel[c.id].aff -= 25); else o.awe[p.id] *= 0.5; }
  }
}
function study(w, c, sk) {
  const sp = pick(w, w.specimens.filter((s) => !s.escaped && !s.gone)); if (!sp) return;
  w.fed = w.t; sp.agitation = clamp(sp.agitation + gauss(w) * 8 - sk * 0.5 + 3, 0, 100);
  const p = notice(w, 'specimen', sp.name, 'xenolab', { creature: sp.id, quiet: true });
  p.study += 1 + sk * 0.2;
  expose(w, c, p, 3.5, 'They spend their days with it');
}
function unpack(w, c, sk) {
  if (w.crates <= 0) return;
  w.crates--; const share = skim(w, 'cargo') * (0.85 + 0.35 * duty(w, 'ledger'));
  const r = rnd(w);
  if (r < 0.45) add(w, 'parts', int(w, 5, 14) * share); else if (r < 0.65) add(w, 'medical', int(w, 4, 12) * share); else if (r < 0.8) add(w, 'food', int(w, 10, 30) * share);
  else if (r < 0.88) { const name = pick(w, ARTIFACTS); if (!w.phenomena.some((p) => p.name === name)) { const p = notice(w, 'artifact', name, 'archive', { strange: range(w, 0.8, 1.8), desc: `${c.name} unpacked ${name}. It is on no manifest.`, why: 'A cargo pod with no owner.' }); expose(w, c, p, 22, 'They unpacked it'); } }
  else log(w, 'work', `${c.name} opened a pod full of ${pick(w, ['left shoes', 'somebody’s correspondence', 'ceremonial spoons', 'wet sand', 'identical portraits', 'unlabelled keys'])}.`, { chars: [c.id], room: 'cargo' });
  if (c.drives.greed > 0.75 && chance(w, 0.25)) { c.loot = (c.loot || 0) + 1; remember(w, c, 'Kept something from a cargo pod.', 3); }
}

// Things people do to the unknown on their own time.
export function experiment(w, c, type) {
  if (type === 'plant') return experimentPlant(w, c, skill(c, 'Botany'));
  if (type === 'specimen') {
    const sp = pick(w, w.specimens.filter((s) => !s.escaped && !s.gone)); if (!sp) return;
    sp.agitation = clamp(sp.agitation + range(w, -8, 14), 0, 100);
    expose(w, c, notice(w, 'specimen', sp.name, 'xenolab', { creature: sp.id, quiet: true }), 7, `They keep visiting ${sp.name}`); return;
  }
  if (type === 'artifact') {
    const p = pick(w, w.phenomena.filter((x) => x.type === 'artifact')); if (!p) return;
    expose(w, c, p, 13, 'They cannot leave it alone');
    if (chance(w, 0.06)) { w.wards = Math.max(0, w.wards - 25); log(w, 'odd', `${c.name} did something to ${p.name} and now it is warm.`, { chars: [c.id], room: 'archive', sev: 2, fx: 'storm', why: 'Handled without gloves, wards or a plan.' }); }
    return;
  }
  if (type === 'machine') {
    const m = w.phenomena.filter((x) => x.type === 'machine'); if (m.length) return expose(w, c, pick(w, m), 11, 'They sit and listen to it');
    if (chance(w, 0.05)) { const s = pick(w, [...ROOM.engine.equip, ...ROOM.reactor.equip].filter((x) => EQUIPMENT[x.type].machine && x.type !== 'console')); expose(w, c, notice(w, 'machine', `the ${equipName(w, s.id)}`, s.room, { equip: s.id, desc: `${c.name} reports that the ${equipName(w, s.id)} has started to hum in tune.`, why: 'They were listening for it.' }), 25, 'They heard it first'); }
    return;
  }
  if (type === 'supernatural') {
    if (chance(w, 0.05 + (100 - w.wards) * 0.0015) && w.t > 360 + DAY / 2) manifest(w, c, 'thaumic', `${c.name}'s private experiment worked, in a sense`);
  }
}
export function manifest(w, c, roomId, why) {
  const what = pick(w, MANIFESTATIONS);
  const p = notice(w, 'supernatural', what, roomId, { quiet: true, strange: 1.4 });
  setHazard(w, roomId, 'haunt', range(w, 35, 80), `${cap(what)} has appeared in the ${ROOM[roomId].name}.`, { chars: c ? [c.id] : [], why });
  for (const o of alive(w)) if (o.room === roomId) expose(w, o, p, 24, 'They saw it happen');
  return p;
}
