// Carrying out a decision: walking there, doing it minute by minute, finishing it.
import { pace } from './capacity.js?v=6c415b09ab';
import { usage } from './settings.js?v=6c415b09ab';
import { serve, portionOf, tired } from './table.js?v=6c415b09ab';
import { SCALE, SHIP } from '../data/ship.js?v=6c415b09ab';
import { ROOM, stead, walkable, nextStep, doorAt, idx, roomIdAt, grid, T, EQUIP_SPOTS, wingAt, outdoors } from './map.js?v=6c415b09ab';
import { PACE, setOut } from './outside.js?v=6c415b09ab';
import { study, finished } from './study.js?v=6c415b09ab';
import { INTERESTS } from '../data/interests.js?v=6c415b09ab';
import { NEEDS, bestSkill, gainXp } from './crew.js?v=6c415b09ab';
import { knack, practise } from './practice.js?v=6c415b09ab';
import { finishWork, experiment } from './work.js?v=6c415b09ab';
import { perform, isClown } from './clown.js?v=6c415b09ab';
import { helperOf } from './growth.js?v=6c415b09ab';
import { HELP } from '../data/ranks.js?v=6c415b09ab';
import { use, add, hurt, blame } from './systems.js?v=6c415b09ab';
import { expose } from './phenomena.js?v=6c415b09ab';
import { clamp, chance, range, pick, log, think, remember, byId, alive, DAY, MIN } from './util.js?v=6c415b09ab';
import { passingGlance, bedtime } from './decide.js?v=6c415b09ab';
import { finishRitual, preachTo } from './beliefs.js?v=6c415b09ab';
import { strainStep } from './strain.js?v=6c415b09ab';
import { doDeed, doWhim } from './breaks.js?v=6c415b09ab';
import { ambience } from './phenomena.js?v=6c415b09ab';
import { worst, threshold } from './health.js?v=6c415b09ab';
import { recordViolation, resolveIntervention } from './security.js?v=6c415b09ab';

const up = (c, n, v) => { c.needs[n] = clamp(c.needs[n] + v, 0, 100); };

// mins: duration; gain: needs per minute; seat: sits on this furniture if free.
const CAUSE = { eat: 'Meals', lunch: 'Meals', drink: 'Drinking', wash: 'Washing', pilfer: 'Pilfering', whim: 'Pilfering', sneak: 'Pilfering', hobby: 'Hobbies' };
export const ACTIVITY = {
  eat: { mins: 25, seat: ['seat'], gain: { social: 0.1 },
    start(w, c, a) {
      const pods = w.wings.cargo.hoard; if (a.room === 'cargo' && pods.food >= 1) { pods.food -= 1.1; a.meal = true; a.pod = true; return; }
      const portion = portionOf(w, c), plate = serve(w, c, portion); if (plate) { a.meal = true; a.dish = plate.k; a.suits = plate.suits; } else if (w.res.food >= portion) { use(w, 'food', portion * 1.3); a.meal = false; log(w, 'ship', 'There are no hot meals. People are eating processed bricks.', { room: 'mess', sev: 2, key: 'nomeals', cool: 900, why: 'Nobody has cooked enough.' }); }
      else { think(w, c, 'There is no food', -16, 12); log(w, 'ship', 'The Mess Hall has nothing to serve.', { room: 'mess', sev: 3, key: 'nofood', cool: 480, why: 'Stores are empty: check harvests, processing and staff.' }); return false; }
    },
    done(w, c, a) {
      if (a.pod) { up(c, 'hunger', 62); up(c, 'thirst', 45); use(w, 'water', 0.8); think(w, c, 'Hot pod, good company', 4, 12); c.same = Math.max(0, c.same - 1); return; }
      const r = w.policy.rations;
      up(c, 'hunger', (r === 'tight' ? 42 : r === 'generous' ? 72 : 60) * (a.meal && !a.suits ? 0.75 : 1)); up(c, 'thirst', 45); use(w, 'water', 0.8); add(w, 'waste', 0.3);
      if (r === 'tight') think(w, c, 'Tight rations', -6, 14); if (r === 'generous') think(w, c, 'Generous meals', 5, 14);
      if (!a.meal) return think(w, c, 'Ate a processed brick', -6, 10);
      if (!a.suits) { think(w, c, c.diet === 'veg' ? 'Nothing without meat in it' : 'Nothing with enough meat in it', -5, 14); log(w, 'social', c.diet === 'veg' ? `${c.name} ate round the meat, and left it in the shape of the animal.` : `${c.name} was given a dinner that was largely carrot, and has asked to speak to somebody.`, { chars: [c.id], room: 'mess', key: 'diet' + c.diet, cool: 1440, why: `There were no ${c.diet === 'veg' ? 'garden' : 'meat'} dinners left. More can be ordered in the Kitchen.` }); }
      const fine = a.dish === 'fine', q = fine ? Math.max(13, w.menu.quality + 5) : w.menu.quality, plate = a.dish + (w.menu.dish ?? w.menu.cook); c.same = plate === c.plate ? Math.min(12, c.same + 0.5) : Math.max(0, c.same - 4); if (fine) c.same = 0; c.plate = plate;
      if (fine || q > 13) c.dull = 0; else { c.dull = (c.dull || 0) + 1; if (tired(c)) think(w, c, 'The same dinner again', -4, 14); }
      if (q > 12) think(w, c, 'Ate something wonderful', 7, 12); else if (q < 4) think(w, c, 'Ate something regrettable', -5, 10);
      const cook = w.menu.cook != null && byId(w, w.menu.cook);
      if (cook && cook !== c) c.rel[cook.id].aff = clamp(c.rel[cook.id].aff + (q > 12 ? 1.2 : q < 4 ? -1 : 0), -100, 100);
      const dish = w.phenomena.find((p) => p.id === w.menu.dish);
      if (dish) { dish.fame += 0.6; expose(w, c, dish, q * 1.1, `They ate ${dish.name}`); }
    } },
  lunch: { mins: 30, gain: { recreation: 0.45, social: 0.2 }, start: (w) => { if (w.res.meals + w.res.food < 1) return false; use(w, w.res.food > 1 ? 'food' : 'meals', 0.35); },
    done(w, c) { up(c, 'hunger', 22); up(c, 'thirst', 35); use(w, 'water', 0.8); c.psych.stress = clamp(c.psych.stress - 2, 0, 100); c.psych.boredom = clamp(c.psych.boredom - 3, 0, 100); c.lunched = w.t; } },
  drink: { mins: 6, start: (w) => use(w, 'water', 1.6) > 0.5, done(w, c) { up(c, 'thirst', 60); add(w, 'grey', 1.5); } },
  sleep: { mins: 60, seat: ['bed'], gain: { rest: 0.24 }, tick(w, c) { c.psych.fatigue = clamp(c.psych.fatigue - 0.07, 0, 100); c.psych.stress = clamp(c.psych.stress - 0.03, 0, 100); },
    done(w, c, a) { if ((c.needs.rest < 92 || bedtime(w, c)) && c.needs.hunger > 8 && c.needs.thirst > 8) { a.left = 30; a.total += 30; return 'again'; } } },
  wash: { mins: 15, start: (w) => use(w, 'water', 4) > 1, done(w, c) { up(c, 'hygiene', 75); add(w, 'grey', 4); } },
  relax: { mins: 40, seat: ['sofa', 'seat'], gain: { recreation: 0.9, social: 0.1 }, tick(w, c) { c.psych.stress = clamp(c.psych.stress - 0.07, 0, 100); } },
  mingle: { mins: 35, seat: ['sofa', 'seat'], gain: { social: 0.25, recreation: 0.25 } },
  attend: { mins: 80, gain: { social: 0.1 } }, // sent by the commander to keep an eye on something
  study: { mins: 70, seat: ['seat'], gain: { fulfillment: 0.12, recreation: 0.08 }, tick: study, done: finished },
  visit: { mins: 30, gain: { social: 0.5, recreation: 0.2 } },
  // The janitor, off on a turn of their own.
  clown: { mins: 16, gain: { recreation: 0.5, social: 0.6 }, done(w, c) { perform(w, c); } },
  // Somebody young, at somebody else's elbow, for as long as there is something to see.
  assist: { mins: 60, gain: { social: 0.1, fulfillment: 0.08, recreation: 0.05 }, start: (w, c, a) => byId(w, a.target)?.act?.kind === 'work',
    tick(w, c, a) {
      const o = byId(w, a.target), t = o?.act?.task; if (o?.act?.kind !== 'work' || o.act.room !== a.room || o.status !== 'ok') { a.left = 1; return; } if (o.act.phase !== 'do' || o.room !== c.room) return;
      for (const s of (t.skills || []).slice(0, 3)) gainXp(c, s, 1); practise(w, c, t); gainXp(o, 'Teaching', 0.5); a.learnt = (t.skills || [])[0]; c.psych.fatigue = clamp(c.psych.fatigue + 0.05, 0, 100); c.rel[o.id].fam = Math.min(100, c.rel[o.id].fam + 0.15); o.rel[c.id].fam = Math.min(100, o.rel[c.id].fam + 0.15);
    },
    done(w, c, a) { const o = byId(w, a.target); if (!a.learnt || !o || o.status === 'dead') return; c.rel[o.id].aff = clamp(c.rel[o.id].aff + 1.5, -100, 100); o.rel[c.id].aff = clamp(o.rel[c.id].aff + (o.drives.kindness > 0.35 ? 1.5 : -0.5), -100, 100); think(w, c, `Helped ${o.name}`, 4, 16); log(w, 'work', `${c.name} has been following ${o.name} about, and has learned something about ${a.learnt.toLowerCase()}.`, { chars: [c.id, o.id], room: c.room, key: 'learnt' + c.id, cool: 1440, why: `${o.name} got through it half as fast again, with somebody to pass things.` }); } },
  wander: { mins: 12, gain: { recreation: 0.2 } },
  patient: { mins: 60, seat: ['medbed'], tick(w, c) { up(c, 'health', 0.06); up(c, 'rest', 0.1); if (c.needs.hunger < 35 && (serve(w, c, 1.35) ? 1 : use(w, 'food', 1.35, 'Eating')) > 0) c.needs.hunger += 45; if (c.needs.thirst < 35 && use(w, 'water', 1, 'Drinking')) c.needs.thirst += 50; }, // trays are brought to them
  done(w, c, a) { if (c.needs.health < 75 || (worst(c)?.sev || 0) > threshold(w) * 0.6) { a.left = 40; a.total += 40; return 'again'; } } },
  hide: { mins: 40, gain: { safety: 0.8, rest: 0.05 } },
  hobby: { mins: 70, gain: { recreation: 0.18, fulfillment: 0.14 },
    start: (w, c, a) => !a.task || !!w.tasks[a.task.key],
    tick(w, c, a) { for (const s of INTERESTS[a.interest].skills) gainXp(c, s, 1, 1.3); },
    done(w, c, a) {
      const d = INTERESTS[a.interest], it = c.interests.find((i) => i.id === a.interest);
      c.psych.stress = clamp(c.psych.stress - 3, 0, 100);
      if (it) {
        it.level = clamp(it.level + (0.4 + c.drives.obsession * 1.4) * (1.15 - it.level / 100), 0, 100); // harder to deepen the deeper it goes
        if (!it.obsessed && it.level > 85 && !c.interests.some((i) => i.obsessed) && chance(w, (c.drives.obsession - 0.3) * 0.35 + c.psych.stress * 0.001)) {
          it.obsessed = true; remember(w, c, `Became obsessed with ${d.label}.`, 5);
          log(w, 'odd', `${c.name} is now obsessed with ${d.label.toLowerCase()}.`, { chars: [c.id], sev: 2, why: `Repeated practice met ${c.traits.includes('Obsessive') ? 'an obsessive nature' : 'an available evening'}.` });
        }
      }
      if (a.task) finishWork(w, c, a.task, true);
      if (d.experiment) experiment(w, c, d.experiment);
      if (d.perform) for (const o of alive(w)) if (o !== c && o.room === c.room) {
        const good = c.skills.Performance + range(w, -5, 5) > 6;
        up(o, 'recreation', good ? 15 : 3); o.rel[c.id].aff = clamp(o.rel[c.id].aff + (good ? 2 : -2), -100, 100); o.rel[c.id].fam += 2;
        if (good && c.skills.Performance > 11 && chance(w, 0.08)) { const p = w.phenomena.find((x) => x.type === 'person' && x.person === c.id); if (p) expose(w, o, p, 10, 'They heard them perform'); }
      }
      if (d.brew && !c.young && w.res.crops > 3 && chance(w, 0.4)) { use(w, 'crops', 2); w.moonshine = Math.min(20, (w.moonshine || 0) + 3); recordViolation(w, c, 'contraband', 'brewing in secret'); }
    } },
  gaze: { mins: 45, gain: { fulfillment: 0.3, recreation: 0.1 }, tick(w, c) { c.psych.stress = clamp(c.psych.stress - 0.08, 0, 100); }, done(w, c, a) { expose(w, c, w.phenomena.find((p) => p.id === a.subject), 9, 'They went to be near it'); } },
  ritual: { mins: 60, gain: { fulfillment: 0.45, social: 0.35 }, done(w, c, a) { finishRitual(w, c, a); } },
  preach: { mins: 30, gain: { fulfillment: 0.3, social: 0.2 }, done(w, c, a) { preachTo(w, c, a); } },
  snoop: { mins: 25, gain: { recreation: 0.4, fulfillment: 0.1 }, start(w, c, a) { if (violatesAccess(w, c, a.room)) recordViolation(w, c, 'trespass', `snooping in the ${ROOM[a.room].name}`); },
    done(w, c) { const here = w.phenomena.filter((p) => p.room === c.room); if (here.length) expose(w, c, pick(w, here), 14, 'They found it while snooping'); } },
  pilfer: { mins: 10, start(w, c) { recordViolation(w, c, 'theft', 'helping themselves to the stores'); }, done(w, c) { const r = pick(w, ['food', 'medical', 'parts']); use(w, r, 3); c.loot = (c.loot || 0) + 1; think(w, c, 'Got away with something', 5, 12); } },
  liberate: { mins: 12, start(w, c, a) { recordViolation(w, c, 'sabotage', 'tampering with containment'); }, done(w, c, a) {
    const s = w.specimens[a.creature]; if (!s || s.escaped) return; c.lastFree = w.t; s.escaped = true; s.freedBy = c.id; s.agitation = 60;
    log(w, 'belief', `${c.name} has set ${s.name} free.`, { chars: [c.id], room: 'xenolab', sev: 3, why: 'Their faith requires it.' }); think(w, c, `Freed ${s.name}`, 15, 72); } },
  party: { mins: 50, seat: ['sofa', 'seat'], gain: { recreation: 0.5, social: 0.45 }, start: (w, c, a) => w.party?.room === a.room, tick(w, c) { c.psych.stress = clamp(c.psych.stress - 0.12, 0, 100); c.partied = w.t; }, done(w, c) { think(w, c, 'What a party', 6, 30); } },
  sneak: { mins: 7, done(w, c, a) { doDeed(w, c, a); } },
  whim: { mins: 35, gain: { recreation: 0.5 }, done(w, c, a) { doWhim(w, c, a); } },
  meltdown: { mins: 20, done(w, c) {
    c.psych.stress = clamp(c.psych.stress - 35, 0, 100);
    const near = ROOM[c.room]?.equip.filter((e) => !e.seat); if (near?.length && c.drives.impulse > 0.4) { const e = w.equip[pick(w, near).id]; e.cond = Math.max(0, e.cond - 25); } if (c.room) w.rooms[c.room].dirt = clamp(w.rooms[c.room].dirt + 22, 0, 100); for (const o of alive(w)) if (o !== c && o.room === c.room) think(w, o, `Frightened by ${c.name}`, -4, 18); } },
  intervene: { mins: 8, done(w, c, a) { resolveIntervention(w, c, a); } },
  detained: { mins: 100000, seat: ['cell'], gain: { rest: 0.12 }, tick(w, c) { c.needs.hunger = Math.max(c.needs.hunger, 35); c.needs.thirst = Math.max(c.needs.thirst, 40); } },
  // Outside, in one of the small craft. Nobody is comfortable, but nobody starves.
  away: { mins: 1e6, gain: { recreation: 0.03, fulfillment: 0.04 }, tick(w, c) { const n = c.needs; n.hunger = Math.max(n.hunger, 45); n.thirst = Math.max(n.thirst, 50); n.rest = Math.max(n.rest, 42); n.social = Math.max(n.social, 45); n.hygiene = Math.max(n.hygiene, 25); } },
  work: { mins: 45,
    start: (w, c, a) => !!w.tasks[a.taskKey] || ['patrol', 'shore'].includes(a.task.type),
    tick(w, c, a) {
      const sk = bestSkill(c, a.task.skills) + knack(c, a.task), pow = w.rooms[a.room]?.power ?? 1;
      a.left += 1 - (0.65 + sk / 22) * (0.4 + 0.6 * pow) * (c.talk ? 0.75 : 1) * (0.85 + c.psych.motivation * 0.003) * (helperOf(w, c) ? HELP.speed : 1) * pace(w, a.task.type, a.room) * (!w.restore && w.rooms[a.room]?.clutter > 60 && a.task.type !== 'tidy' ? 0.92 : 1); // nobody can find anything
      for (const s of (a.task.skills || []).slice(0, 2)) gainXp(c, s, 1);
      gainXp(c, 'Discipline', 0.2); practise(w, c, a.task);
      c.psych.fatigue = clamp(c.psych.fatigue + 0.1, 0, 100); c.psych.stress = clamp(c.psych.stress + 0.065 * (1.3 - c.drives.stoicism), 0, 100);
      up(c, 'fulfillment', 0.03 + c.drives.diligence * 0.04);
      if (a.task.danger && w.rooms[a.room].hazard) c.psych.stress = clamp(c.psych.stress + 0.3, 0, 100);
    },
    done(w, c, a) { finishWork(w, c, a.task, false); if (isClown(c) && chance(w, 0.55)) perform(w, c, true); } },
};

// The nearest few tiles to a door that nobody can get through.
function near(s) { const l = []; for (let r = 0; r < 4 && l.length < 3; r++) for (let y = s.y - r; y <= s.y + r; y++) for (let x = s.x - r; x <= s.x + r; x++) if (Math.max(Math.abs(x - s.x), Math.abs(y - s.y)) === r && walkable(x, y)) l.push({ x, y }); return l; }
function chooseTile(w, c, a) {
  if (a.task?.spot) { const s = a.task.spot, l = near(s); return l[c.id % l.length]; }
  const room = ROOM[a.room], taken = new Set();
  for (const o of w.crew) if (o !== c && o.act && o.status !== 'dead') taken.add(idx(o.act.tx, o.act.ty));
  if (a.kind === 'sleep' && a.ownBed) return EQUIP_SPOTS[c.bed].use;
  if (a.task?.equip != null) return EQUIP_SPOTS[a.task.equip].use;
  if (a.kind === 'patient' && a.room !== 'medbay') return EQUIP_SPOTS[c.bed].use;
  if (a.kind === 'intervene' || a.kind === 'visit' || a.kind === 'assist') { const o = byId(w, a.target); if (o) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = o.x + dx, y = o.y + dy; if (roomIdAt(x, y) === o.room && room.free.some((f) => f.x === x && f.y === y)) return { x, y }; } }
  const types = ACTIVITY[a.kind].seat;
  if (types) { const free = room.equip.filter((e) => types.includes(e.type) && !taken.has(idx(e.use.x, e.use.y))); if (free.length) return pick(w, free).use; }
  if (a.kind === 'work' || a.kind === 'hobby' || a.kind === 'study') { const free = room.equip.filter((e) => !e.seat && !taken.has(idx(e.use.x, e.use.y))); if (free.length && a.task?.type !== 'clean' && a.task?.type !== 'patrol') return pick(w, free).use; }
  const free = room.free.filter((f) => !taken.has(idx(f.x, f.y)));
  return pick(w, free.length ? free : room.free);
}

export function begin(w, c, choice) {
  const a = { ...choice.payload, kind: choice.kind, label: choice.label, room: stead(choice.room), score: choice.score, phase: 'travel', since: w.t };
  const t = chooseTile(w, c, a); a.tx = t.x; a.ty = t.y; a.seated = !!ROOM[a.room].equip.some((e) => e.seat && e.use.x === t.x && e.use.y === t.y);
  a.total = a.left = a.task?.mins || a.mins || ACTIVITY[a.kind].mins;
  if (a.kind === 'hobby' && !a.task) a.total = a.left = Math.round(range(w, 40, 90));
  c.act = a;
  c.recent.unshift(a.task ? a.task.type : a.interest || a.kind); if (c.recent.length > 8) c.recent.pop();
}

export function stepCharacter(w, c) {
  const a = c.act; c.trail = [{ x: c.x, y: c.y }];
  if (!a) return;
  if (a.phase === 'travel') {
    let pace = c.needs.health < 40 ? 2 : a.task?.emergency ? 5 : 3;
    for (let i = 0; i < pace; i++) {
      if (i === 0) { if (outdoors(c.x, c.y)) pace = PACE; else if (SHIP.walks && wingAt.has(idx(c.x, c.y))) pace += wingAt.get(idx(c.x, c.y)) === 'hub' ? 4 : 3; } // on the wheel, the ring and the spokes move along underfoot
      const n = nextStep(c.x, c.y, a.tx, a.ty, (c.id + c.y) % 2);
      if (!n) break;
      c.x = n.x; c.y = n.y; c.trail.push(n);
    }
    c.room = roomIdAt(c.x, c.y);
    if (c.x === a.tx && c.y === a.ty) {
      a.phase = 'do'; if (a.task?.outside) setOut(w, c, EQUIP_SPOTS[a.task.equip]);
      const was = blame(CAUSE[a.kind] || null), go = ACTIVITY[a.kind].start?.(w, c, a); blame(was); if (go === false) { c.act = null; return; }
      checkAccess(w, c, a);
    } else if (grid[idx(c.x, c.y)] === T.CORRIDOR) {
      // Walking past an open door is how most distractions begin.
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const d = doorAt.get(idx(c.x + dx, c.y + dy)); if (d && d !== a.room) { passingGlance(w, c, d); break; } }
    }
    return;
  }
  const def = ACTIVITY[a.kind];
  for (let i = 0; i < MIN; i++) {
    if (def.gain) for (const n in def.gain) up(c, n, def.gain[n]);
    def.tick?.(w, c, a);
    a.left--;
    if (a.left <= 0) { const was = blame(CAUSE[a.kind] || null), r = def.done?.(w, c, a); blame(was); if (r !== 'again' && c.act === a) c.act = null; return; }
  }
  shuffle(w, c, a);
}
// People do not stand still while they work: they cross to a shelf, look at a dial, go
// over to whoever is talking to them. It changes nothing but where they are.
const RESTLESS = new Set(['work', 'hobby', 'mingle', 'visit', 'gaze', 'party', 'preach', 'whim', 'clown', 'assist', 'snoop', 'relax', 'lunch']);
function shuffle(w, c, a) {
  if (a.step) {
    const n = nextStep(c.x, c.y, a.step.x, a.step.y, w.t % 4 === 0); if (n && roomIdAt(n.x, n.y) === c.room) { c.x = n.x; c.y = n.y; c.trail.push(n); }
    if (!n || (c.x === a.step.x && c.y === a.step.y) || roomIdAt(n.x, n.y) !== c.room) a.step = null; return;
  }
  if (!RESTLESS.has(a.kind) || !ROOM[c.room]) return;
  const o = c.talk && byId(w, c.talk.with), taken = (t) => w.crew.some((x) => x !== c && x.status !== 'dead' && x.x === t.x && x.y === t.y), room = ROOM[c.room];
  if (o && o.room === c.room && Math.abs(o.x - c.x) + Math.abs(o.y - c.y) > 2 && c.id > o.id) { a.step = room.free.filter((t) => Math.abs(t.x - o.x) + Math.abs(t.y - o.y) === 1 && !taken(t))[0] || null; return; }
  if (c.talk || a.seated || !chance(w, 0.07)) return;
  const spots = a.task?.equip != null ? room.free.filter((t) => Math.abs(t.x - a.tx) + Math.abs(t.y - a.ty) <= 1) : chance(w, 0.7) ? room.equip.filter((e) => !e.seat).map((e) => e.use) : room.free;
  const t = spots.length && pick(w, spots); if (t && !taken(t)) a.step = { x: t.x, y: t.y };
}

function checkAccess(w, c, a) {
  if (a.kind === 'sneak') return;
  if (a.kind === 'snoop' || a.kind === 'detained' || a.kind === 'intervene' || authorised(c, a.task)) return;
  if (violatesAccess(w, c, a.room)) return recordViolation(w, c, 'trespass', `being in the ${ROOM[a.room].name} without permission`);
  if (a.kind === 'hobby' && w.policy.workplace === 'forbidden' && ROOM[a.room].dept && ROOM[a.room].dept !== c.dept) return recordViolation(w, c, 'misuse', `using the ${ROOM[a.room].name} for ${INTERESTS[a.interest].label.toLowerCase()}`);
  if ((a.kind === 'ritual' || a.kind === 'preach') && w.policy.worship === 'banned') return recordViolation(w, c, 'gathering', 'holding an unlicensed gathering');
  const m = w.t % DAY;
  if (w.policy.curfew === 'on' && (m >= 1380 || m < 300) && ['mingle', 'relax', 'wander', 'gaze', 'hobby', 'visit'].includes(a.kind)) recordViolation(w, c, 'curfew', 'being out after curfew');
}
// People sent somewhere by their own department, or by an emergency, may enter.
export const authorised = (c, task) => !!task && (task.emergency || task.dept === c.dept);
export function violatesAccess(w, c, roomId) {
  const acc = w.rooms[roomId].access;
  if (acc === 'open' || c.dept === 'security') return false;
  if (acc === 'closed') return c.dept !== 'command';
  return ROOM[roomId].dept && ROOM[roomId].dept !== c.dept;
}

// Slow bodily and mental change, every minute.
export function liveOneMinute(w, c, spMul, turn) {
  const asleep = c.act?.kind === 'sleep' && c.act.phase === 'do', n = c.needs, p = c.psych, used = usage(w);
  // Aboard the larger ship more of the day goes on walking, so what people do get done has to last them longer.
  for (const k in NEEDS) { const r = NEEDS[k].rate; if (r && !(asleep && k === 'rest')) n[k] = Math.max(0, n[k] - r * (spMul[k] || 1) * (k === 'hunger' || k === 'thirst' ? used : 1) * (asleep ? 0.45 : 1) * (k === 'fulfillment' && SCALE > 1 ? 0.72 : 1)); }
  const hz = c.room && w.rooms[c.room].hazard;
  if (!hz) n.safety = Math.min(100, n.safety + 0.35);
  let harm = 0;
  if (n.hunger <= 0) harm += 0.018; if (n.thirst <= 0) harm += 0.024; if (w.res.oxygen < 35) harm += 0.05 * (1 - w.res.oxygen / 35) + 0.01; if (p.fatigue > 95) harm += 0.004;
  if (harm) { hurt(w, c, harm, n.thirst <= 0 ? 'of thirst' : n.hunger <= 0 ? 'of hunger' : w.res.oxygen < 35 ? 'of bad air' : 'of exhaustion'); if (c.status === 'dead') return; }
  else if (n.health < 100 && n.hunger > 20) n.health = Math.min(100, n.health + 0.006);

  if (turn) { // once every ten minutes
    c.thoughts = c.thoughts.filter((x) => x.until > w.t);
    const lack = (k, at) => Math.max(0, at - n[k]);
    let target = 54 + c.drives.stoicism * 6 - lack('hunger', 35) * 0.5 - lack('thirst', 30) * 0.4 - lack('rest', 25) * 0.4 - lack('social', 30) * 0.3 * (0.4 + c.drives.sociability) - lack('recreation', 30) * 0.25 - lack('hygiene', 25) * 0.2 - lack('health', 70) * 0.4 + (n.fulfillment - 45) * 0.2 - p.stress * 0.12;
    if (c.room) target -= w.rooms[c.room].dirt * 0.045 + w.rooms[c.room].clutter * 0.025 + (w.rooms[c.room].power < 0.4 ? 6 : 0);
    if (w.res.oxygen < 70) target -= (70 - w.res.oxygen) * 0.3;
    for (const x of c.thoughts) target += x.value;
    p.morale += (clamp(target, 0, 100) - p.morale) * 0.02;
    p.motivation += (clamp(p.morale * 0.6 + n.fulfillment * 0.2 + c.drives.diligence * 25 - p.fatigue * 0.25, 0, 100) - p.motivation) * 0.015;
    p.loyalty = clamp(p.loyalty + (p.morale - 57) * 0.0009 + (c.drives.obedience - 0.4) * 0.006 + (w.policy.shift === 'long' ? -0.02 : w.policy.shift === 'short' ? 0.006 : 0) + (w.policy.curfew === 'on' ? -0.008 : 0), 0, 100);
    strainStep(w, c); ambience(w, c);
    if (n.rest < 15) p.fatigue = clamp(p.fatigue + 0.5, 0, 100);
  }
}
