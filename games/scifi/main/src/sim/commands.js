// Everything the player can do. All of it is indirect: assignments, priorities,
// policies, access, orders and announcements. Nobody is ever moved by hand.
import { DEPARTMENTS } from '../data/jobs.js?v=6c415b09ab';
import { useSystem } from '../data/starsystem.js?v=6c415b09ab';
import { tidySettings } from './settings.js?v=6c415b09ab';
import { sendProbe, markDeposit } from './probes.js?v=6c415b09ab';
import { spool, unspool } from './travel.js?v=6c415b09ab';
import { startScan, stopScan } from './scans.js?v=6c415b09ab';
import { setOrbit } from './orbit.js?v=6c415b09ab';
import { ROOM, board, barred } from './map.js?v=6c415b09ab';
import { ORDERS, POLICIES, PRIORITY_LEVELS, RESOURCE_FOCUS, ACCESS, ANNOUNCEMENTS } from '../data/policies.js?v=6c415b09ab';
import { POWER_GROUPS } from '../data/ship.js?v=6c415b09ab';
import { buildTasks } from './tasks.js?v=6c415b09ab';
import { use, CAPS } from './systems.js?v=6c415b09ab';
import { answer } from './incidents.js?v=6c415b09ab';
import { interveneScene } from './scenes.js?v=6c415b09ab';
import { precedent } from './strain.js?v=6c415b09ab';
import { slacken } from './troubles.js?v=6c415b09ab';
import { attend, strike } from './attention.js?v=6c415b09ab';
import { setRounds } from './reactor.js?v=6c415b09ab';
import { muster } from './alarms.js?v=6c415b09ab';
import { launch, choose, rescue, fetch, distress, setRota, setSortie, tripById, placeName, onward, turnBack } from './missions.js?v=6c415b09ab';
import { start as startWork, pause } from './restore.js?v=6c415b09ab';
import { shields, scramble, fire, flee, lockdown, recallAll, brace, hop, unhop, callOut } from './foe.js?v=6c415b09ab';
import { startScan as trace, stopScan as untrace, sendParty, recall, meet, devote, setFocus } from './digs.js?v=6c415b09ab';
import { hail, deal, settle } from './trade.js?v=6c415b09ab';
import { order as bench, cancel } from './stores.js?v=6c415b09ab';
import { begin, drop, building, order as orderParts, direct } from './androids.js?v=6c415b09ab';
import { rebalance } from './rebalance.js?v=6c415b09ab';
import { setLoop, setOrder, dropOrder, setControl, placeOf } from './queue.js?v=6c415b09ab';
import { RES_NAMES } from '../data/materials.js?v=6c415b09ab';
import { GEAR } from '../data/gear.js?v=6c415b09ab';
import { curb } from './wings.js?v=6c415b09ab';
import { act, dropTimed } from './quests.js?v=6c415b09ab';
import { crowded } from './gatherings.js?v=6c415b09ab';
import { skill } from './crew.js?v=6c415b09ab';
import { movementOf } from './decide.js?v=6c415b09ab';
import { tidy } from './jobs.js?v=6c415b09ab';
import { relieve } from './relief.js?v=6c415b09ab';
import { reorder } from './priority.js?v=6c415b09ab';
import { call, callings, settled } from './growth.js?v=6c415b09ab';
import { OCCUPATIONS } from '../data/jobs.js?v=6c415b09ab';
import { clamp, log, think, alive, byId, chance, DAY } from './util.js?v=6c415b09ab';

const cmd = (w, text, why = '') => log(w, 'command', text, { sev: 2, why });

const CALL_OFF = {
  make: (w, j) => dropOrder(w, j.ref), gear: (w, j) => cancel(w, j.ref), attend: (w, j) => attend(w, j.equip != null ? { equip: j.equip } : j.craft != null ? { craft: j.craft } : j.task != null ? { room: j.room, task: j.task } : { room: j.room, only: j.only }),
  flight: (w, j) => (j.ref[0] === 's' ? setSortie(w, +j.ref.slice(1), true) : 0), orbit: (w) => setOrbit(w, null), jump: (w) => unspool(w), scan: (w) => stopScan(w), trace: (w) => untrace(w),
};
export const canCallOff = (w, j) => !j.end && !!CALL_OFF[j.kind] && !(j.kind === 'flight' && j.ref[0] !== 's') && !(j.kind === 'orbit' && !w.orbit.wait);
// The commander's own graph: how many there are, how many lines each can have, and what is on the first before anybody has chosen.
export const LINES = 6, SHEETS = 3, STARTERS = () => ['fuel', 'allfood', 'parts', 'crew/morale'].map((k, c) => ({ k, m: 'stock', c }));
export const graphOf = (w, n = w.data?.at || 0) => w.data?.graphs?.[n] || (n ? [] : STARTERS());
export const COMMANDS = {
  assignDept(w, { id, dept }) {
    const c = byId(w, id); if (c.dept === dept || !DEPARTMENTS[dept]) return;
    c.dept = dept; c.area = null; think(w, c, `Reassigned to ${DEPARTMENTS[dept].name}`, -4 * (1 - c.drives.curiosity), 48);
    cmd(w, `${c.name} has been assigned to ${DEPARTMENTS[dept].name}.`);
  },
  assignArea(w, { id, room }) { const c = byId(w, id); c.area = room || null; cmd(w, `${c.name} has been assigned to ${room ? 'the ' + ROOM[room].name : 'no particular area'}.`); },
  assignShift(w, { id, shift }) { byId(w, id).shift = +shift; },
  deptPriority(w, { dept, level }) { w.deptPriority[dept] = clamp(+level, 0, 3); cmd(w, `${DEPARTMENTS[dept].name} priority set to ${PRIORITY_LEVELS[+level].toLowerCase()}.`); },
  resPriority(w, { res, level }) { w.resPriority[res] = clamp(+level, 0, 3); cmd(w, `${RESOURCE_FOCUS[res]} priority set to ${PRIORITY_LEVELS[+level].toLowerCase()}.`); },
  powerPriority(w, { group, level }) { w.powerPriority[group] = clamp(+level, 0, 3); cmd(w, `Power priority for ${POWER_GROUPS[group].toLowerCase()} set to ${PRIORITY_LEVELS[+level].toLowerCase()}.`); },
  policy(w, { key, value }) {
    if (w.policy[key] === value) return;
    w.policy[key] = value; cmd(w, `New policy. ${POLICIES[key].name}: ${POLICIES[key].options[value].toLowerCase()}.`);
    if (key === 'worship' && value === 'banned') for (const c of alive(w)) if (movementOf(w, c)) { c.psych.loyalty = clamp(c.psych.loyalty - 8, 0, 100); think(w, c, 'My faith is forbidden', -8, 72); }
  },
  access(w, { room, value }) { w.rooms[room].access = value; cmd(w, `${ROOM[room].name}: ${ACCESS[value].toLowerCase()}.`); },
  order(w, { type, dept }) {
    const d = ORDERS[type], name = type === 'call' ? `Priority call to ${DEPARTMENTS[dept].name}` : d.name;
    // Orders spend credibility. Crying wolf has a price.
    const recent = w.orders.filter((o) => w.t - o.t < 720).length;
    w.authority = clamp(w.authority - (type === 'rest' ? 1 : 4) - recent * 4, 0, 100);
    for (const o of w.orders) if (o.until > w.t && ((o.type === type && o.dept === dept) || (type !== 'call' && o.type !== 'call'))) o.until = w.t;
    w.orders.push({ id: w.nextId++, type, dept: dept || null, name, t: w.t, until: w.t + d.hours * 60, replies: { comply: 0, reluctant: 0, ignored: 0 } });
    if (w.orders.length > 20) w.orders.shift();
    cmd(w, `${name}.`, recent > 1 ? 'You have been issuing a lot of orders. People are starting to tune them out.' : ''); buildTasks(w);
  },
  // What the graphs show. None of it is anybody's business but the commander's, so it is not in the log.
  showing(w, { k, on = null }) { if (!(k in w.res)) return; w.data ||= {}; w.data.show = { ...w.data.show }; if (on == null) delete w.data.show[k]; else w.data.show[k] = !!on; },
  graph(w, { act, k, to }) {
    w.data ||= {}; if (act === 'at') { if (to >= 0 && to < SHEETS) w.data.at = Math.floor(to); return; } const n = w.data.at || 0, l = graphOf(w, n).map((x) => ({ ...x })), i = l.findIndex((x) => x.k === k);
    if (act === 'add' && i < 0 && l.length < LINES) { let c = 0; while (l.some((x) => x.c === c)) c++; l.push({ k, m: 'stock', c }); } else if (act === 'drop' && i >= 0) l.splice(i, 1); else if (act === 'as' && i >= 0 && ['stock', 'made', 'used'].includes(to)) l[i].m = to; else if (act === 'clear') l.length = 0; else if (act === 'mode') { w.data.modes = [0, 1, 2].map((q) => w.data.modes?.[q] || 'one'); w.data.modes[n] = to === 'apart' ? 'apart' : 'one'; }
    w.data.graphs = [0, 1, 2].map((q) => (q === n ? l : w.data.graphs?.[q] || null));
  },
  restore(w, { id }) { if (startWork(w, id)) buildTasks(w); }, // begin one of the long jobs on a derelict
  restorePause(w, { id }) { if (pause(w, id)) buildTasks(w); },
  // Xenoarchaeology: a scan for ruins, a party to dig in them, what to do about somebody who is still there, and who reads it all.
  dig(w, { act, at, k, id, who, stay, i, of }) { const ok = act === 'scan' ? trace(w, at, +k) : act === 'stop' ? untrace(w) : act === 'send' ? sendParty(w, +id, who, stay) : act === 'recall' ? recall(w) : act === 'meet' ? meet(w, +i) : act === 'devote' ? devote(w, +id) : act === 'focus' ? setFocus(w, of || null) : false; if (ok) buildTasks(w); },
  scene(w, { id, key }) { interveneScene(w, id, key); },
  launch(w, { craft, site, kind, who, gear }) { launch(w, craft, site, kind, who, false, gear || null); },
  onward(w, { id }) { onward(w, +id); }, // a landing party has done one thing, and is to go on to the next
  turnback(w, { id }) { turnBack(w, +id); },
  // The queues. A loop comes round every few days; an order is made once, before the loops. No days ends a loop.
  loop(w, { item, n, every }) { if (setLoop(w, item, +n, +every)) { if (!+every) cmd(w, `The ${ROOM[placeOf(item)].name} has stopped making ${RES_NAMES[item]} regularly.`); buildTasks(w); } },
  make(w, { item, n }) { if (setOrder(w, item, +n)) { cmd(w, `The ${ROOM[placeOf(item)].name} has been asked for ${Math.round(+n)} ${RES_NAMES[item]}.`); buildTasks(w); } },
  // Sets the loops of one room, or of `all`, to suit what is being used. See rebalance.js.
  rebalance(w, { room }) { const n = room === 'all' || ROOM[room] ? rebalance(w, room) : 0; if (n) { cmd(w, room === 'all' ? 'Every room has set its tasks to suit what is being used.' : `The ${ROOM[room].name} has set its ${room === 'hangar' ? 'regular flights' : 'tasks'} to suit what is being used.`); buildTasks(w); } },
  unmake(w, { id }) { if (dropOrder(w, +id)) buildTasks(w); },
  control(w, { k, v }) { setControl(w, k, +v); }, // where the control line of one store is drawn
  leafy(w, { n }) { w.leafy = clamp(Math.round(+n) || 0, 0, w.equip.filter((e) => 'leaf' in e).length); }, // how many trays grow vegetables, from the next sowing
  // An android is a long project: { act: begin, pace (0 to 2), auto, order or drop }. `hand` is for one that is finished: see direct().
  project(w, { act, level }) {
    const p = w.project; if (act === 'begin') { if (!begin(w)) return; } else if (!building(w)) return; else if (act === 'pace') p.pace = clamp(Math.round(+level) || 0, 0, 2); else if (act === 'auto') { p.auto = !p.auto; if (p.auto) orderParts(w); } else if (act === 'order') orderParts(w); else if (act === 'drop') drop(w); else return; buildTasks(w);
  },
  hand(w, what) { if (direct(w, what)) buildTasks(w); },
  bench(w, { id }) { if (bench(w, id)) { cmd(w, `The workshop has been asked for a ${GEAR[id].name.toLowerCase()}.`); buildTasks(w); } },
  unbench(w, { n }) { if (cancel(w, +n)) buildTasks(w); },
  hail(w, { id }) { hail(w, +id); },
  deal(w, { id, want, give }) { deal(w, +id, want, give); },
  shipment(w, { id, how }) { settle(w, +id, how); },
  // A flight that goes every few days until told otherwise. No days takes it off the rota.
  rota(w, { trip, every }) { if (setRota(w, trip, +every)) cmd(w, +every ? `There will be a flight to ${placeName(tripById(trip).site)} every ${+every} days.` : `The regular flights to ${placeName(tripById(trip).site)} have been stopped.`); },
  // A single flight, as soon as somebody can go. It leaves before anything on the rota.
  sortie(w, { trip }) { if (setSortie(w, trip)) cmd(w, `The next free craft will go to ${placeName(tripById(trip).site)}.`); },
  probe(w, { site, kind }) { sendProbe(w, site, kind); }, // kind: which sort of probe, or whichever suits
  reorder(w, { id, to }) { if (reorder(w, +id, +to)) buildTasks(w); }, // what comes first on the list of tasks
  // A calling, out of those that somebody knows enough for; and whom an apprentice is to follow, or nobody in particular.
  calling(w, { id, occ }) { const c = byId(w, id); if (!callings(c).some((x) => x.occ === occ)) return; const was = settled(c); if (call(w, c, occ, true)) cmd(w, `${c.name} is ${/^[AEIOU]/.test(OCCUPATIONS[occ].name) ? 'an' : 'a'} ${OCCUPATIONS[occ].name.toLowerCase()} now.`, was ? 'They will be slower at it, to begin with.' : ''); buildTasks(w); },
  mentor(w, { id, who }) { const c = byId(w, id); c.mentor = who === '' || who == null ? null : +who; },
  tidy(w) { tidy(w); }, // take what is over off the list of tasks
  giveUp(w, { id }) { const j = w.jobs.find((x) => x.id === +id && !x.end); if (j) CALL_OFF[j.kind]?.(w, j); buildTasks(w); }, // call off one of them
  deposit(w, { site, id }) { markDeposit(w, site, +id); }, // which one the next flight there is to work, or none
  jump(w, { to }) { spool(w, to); }, jumpStop(w) { unspool(w); }, // it takes some hours to get ready
  // The bridge. The emergency buttons are lock (on), brace (on), hop (to: unknown or safe) and recall. The rest: { act: shields (on), scramble, fire (on), flee (to), lock (on) or recall }.
  bridge(w, { act, on, to = null }) { const ok = act === 'shields' ? shields(w, !!on) : act === 'scramble' ? scramble(w) : act === 'fire' ? fire(w, on) : act === 'flee' ? flee(w, to) : act === 'lock' ? lockdown(w, !!on) : act === 'recall' ? recallAll(w) : act === 'brace' ? brace(w, on !== false) : act === 'hop' ? hop(w, to) : act === 'unhop' ? unhop(w) : false; if (ok) { buildTasks(w); callOut(w); } },
  scan(w, { to }) { startScan(w, to); }, scanStop(w) { stopScan(w); },
  orbit(w, { to = null }) { setOrbit(w, to); }, // with nowhere to go, it calls off one that is waiting
  // How hard the voyage is. See sim/settings.js. Quests with a time limit that nobody has taken on go away with the limit.
  settings(w, s) { w.settings = tidySettings({ ...w.settings, ...s }); if (!w.settings.timers) dropTimed(w); },
  unsortie(w, { id }) { setSortie(w, +id, true); },
  // Not an emergency. Asking a second time calls it off.
  strike(w, { ref, k }) { strike(w, ref, k); }, // {ref: which task, k: which line of it}: crosses it out, or puts it back
  attend(w, what) { attend(w, what); }, // {room}, {room, only}, {room, task}, {equip} or {craft}
  rescue(w, { id }) { rescue(w, +id); }, fetch(w, { id }) { fetch(w, +id); }, distress(w, { id }) { distress(w, +id); }, // three ways to get a stranded craft back
  encounter(w, { id, i }) { choose(w, +id, +i); },
  quest(w, what) { act(w, what); buildTasks(w); }, // {id, act: accept, decline, seen, drop, push (level), give, auto or choose (i)}
  rounds(w, { every }) { setRounds(w, every); }, // how often the reactor is checked
  culture(w, { k, key }) { curb(w, k, key); },
  resolve(w, { id, option }) { answer(w, id, option); },
  // Everyone nearby drops what they are doing. Costs little when it is true.
  emergency(w, { room }) {
    if (w.calls.some((c) => c.room === room && c.until > w.t)) return;
    const real = w.rooms[room].hazard || w.specimens.some((s) => s.escaped && !s.gone && s.room === room) || w.party?.room === room || crowded(w, room) || w.violations.some((v) => v.room === room && !v.resolved && w.t - v.t < 60);
    w.calls = [...w.calls.filter((c) => c.until > w.t), { room, t: w.t, until: w.t + 120 }]; w.authority = clamp(w.authority - (real ? 2 : 9), 0, 100);
    if (!real) for (const c of alive(w)) if (c.act?.kind !== 'sleep') think(w, c, 'A false alarm', -3, 12);
    cmd(w, `Emergency called: ${ROOM[room].name}.`, real ? '' : 'Nothing there looked like an emergency. People will be slower to believe the next one.'); if (w.rooms[room].hazard) w.rooms[room].hazard.called ??= w.t; buildTasks(w); muster(w, room);
  },
  // Ease one person's stress. Each way costs something.
  relief(w, { id, kind }) { relieve(w, w.crew[id], kind, (text, why) => cmd(w, text, why)); }, // see relief.js
  cancelOrder(w, { id }) { const o = w.orders.find((x) => x.id === +id); if (o) o.until = w.t; },
  announce(w, { type }) {
    const recent = w.lastAnnounce && w.t - w.lastAnnounce < DAY; w.lastAnnounce = w.t;
    const crew = alive(w).filter((c) => c.act?.kind !== 'sleep');
    if (type === 'address') {
      let won = 0;
      for (const c of crew) { const s = c.psych.loyalty * 0.5 + w.authority * 0.4 - c.drives.suspicion * 25 - (recent ? 35 : 0); if (s > 28) { think(w, c, 'The commander’s address', 7, 24); c.psych.motivation = Math.min(100, c.psych.motivation + 8); won++; } else think(w, c, 'Another speech', -3, 12); }
      cmd(w, `The commander addressed the ship. ${won} of ${crew.length} listeners were moved.`, recent ? 'The last announcement was very recent.' : ''); if (won > crew.length / 2) w.authority = Math.min(100, w.authority + 5);
    } else if (type === 'safety') { w.safetyUntil = w.t + DAY; cmd(w, 'A safety reminder has been issued. Everyone is holding the handrail.'); } else if (type === 'denounce') {
      let shaken = 0, hard = 0;
      for (const c of alive(w)) { const m = movementOf(w, c); if (!m || m.type === 'grievance') continue; if (c.conv[m.id] < 60 && chance(w, c.psych.loyalty / 100)) { c.conv[m.id] -= 25; shaken++; } else { c.conv[m.id] = Math.min(100, c.conv[m.id] + 12); c.psych.loyalty = Math.max(0, c.psych.loyalty - 6); hard++; } }
      cmd(w, `The commander denounced superstition. ${shaken} wavered; ${hard} are now considerably more devout.`, 'The lightly committed can be talked down. The devout cannot.');
    } else if (type === 'festival') {
      const k = use(w, 'food', 60); if (k < 30) { cmd(w, 'The festival was announced, and then the food ran out.'); for (const c of alive(w)) think(w, c, 'The worst festival', -10, 36); return; }
      w.res.meals = Math.min(CAPS.meals, w.res.meals + 25); w.res.fine = Math.min(CAPS.fine, w.res.fine + 10); w.lastBreak = w.t; slacken(w, -12); precedent(w, 'lenient', 'festival', 'There was a festival. People still talk about it.', 1.5, 8); w.rooms.mess.dirt = 90;
      for (const c of alive(w)) { think(w, c, 'A festival!', 10, 36); c.needs.recreation = Math.min(100, c.needs.recreation + 35); c.psych.stress = Math.max(0, c.psych.stress - 14); c.psych.boredom = 0; if (c.status === 'ok' && !(c.low?.until > w.t)) c.low = { until: w.t + 480, why: 'It is a festival' }; }
      cmd(w, 'A festival has been declared. The Mess Hall is unrecognisable.');
    }
  },
};
export function command(w, name, args = {}) { board(w); useSystem(w.system); COMMANDS[name](w, args); w.commandLog.push({ t: w.t, name, args }); if (w.commandLog.length > 300) w.commandLog.shift(); }
