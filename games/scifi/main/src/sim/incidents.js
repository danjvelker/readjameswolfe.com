// Alerts: the few moments that need the commander. Each grows out of something that has
// really happened aboard, offers answers that depend on who is available to carry them
// out, and pays its consequences into the ordinary systems: moods, ties, loyalty, damage.
// One at a time, about one a day. Left alone, the crew settle matters themselves.
import { ROOM, unsealed } from './map.js?v=e953a77607';
import { EQUIPMENT } from '../data/equipment.js?v=e953a77607';
import { POLICIES } from '../data/policies.js?v=e953a77607';
import { OCCUPATIONS } from '../data/jobs.js?v=e953a77607';
import { isClown } from './clown.js?v=e953a77607';
import { skill } from './crew.js?v=e953a77607';
import { setHazard, hurt, use } from './systems.js?v=e953a77607';
import { onShift } from './decide.js?v=e953a77607';
import { members, active } from './beliefs.js?v=e953a77607';
import { arrest, CASE } from './security.js?v=e953a77607';
import { precedent, DAY } from './strain.js?v=e953a77607';
import { unmask } from './breaks.js?v=e953a77607';
import { endParty } from './gatherings.js?v=e953a77607';
import { FESTIVALS, minds } from '../data/festivals.js?v=e953a77607';
import { SPECIES } from '../data/species.js?v=e953a77607';
import { celebrate, refuseDay, said, hosts, minders } from './festivals.js?v=e953a77607';
import { notice, expose } from './phenomena.js?v=e953a77607';
import { WING, WANTS, VITAL } from '../data/wings.js?v=e953a77607';
import { settleOmens, wingMembers, crewMembers, sideOf, leader, stage, downTools, wantOf } from './wings.js?v=e953a77607';
import { show, clamp, chance, range, int, pick, log, think, remember, alive, byId, cap } from './util.js?v=e953a77607';

const HOUR = 60, first = (c) => c.name.split(' ')[0];
const fit = (c) => c.status === 'ok' && c.needs.health > 35;
// The person aboard best suited to a job, by whichever of the skills they know best.
function expert(w, skills, not = []) {
  let best = null;
  for (const c of alive(w)) if (fit(c) && !not.includes(c.id)) for (const s of skills) if (!best || skill(c, s) > best.level) best = { who: c.id, skill: s, level: skill(c, s) };
  return best;
}
const officer = (w, not = []) => alive(w).filter((c) => c.dept === 'security' && fit(c) && !not.includes(c.id)).sort((a, b) => skill(b, 'Intimidation') + skill(b, 'Command') - skill(a, 'Intimidation') - skill(a, 'Command'))[0];

// --- consequences, shared by every kind -----------------------------------
const mood = (w, c, label, v, hours, loyalty = 0) => { think(w, c, label, v, hours); c.psych.loyalty = clamp(c.psych.loyalty + loyalty, 0, 100); };
const strain = (c, v) => { c.psych.stress = clamp(c.psych.stress + v, 0, 100); };
const warm = (a, b, v) => { if (a !== b) a.rel[b.id].aff = clamp(a.rel[b.id].aff + v, -100, 100); };
// Low spirits weigh against every shift until they lift (read by decide.js).
const sink = (w, c, why, hours) => { c.low = { until: w.t + hours * HOUR, why }; };
const injure = (w, c, a, b, how) => hurt(w, c, Math.min(int(w, a, b), Math.max(0, c.needs.health - 8)), how); // an order can maim, but not kill outright
const hero = (w, c, label) => { mood(w, c, label, 12, 60, 3); remember(w, c, cap(label) + '.', 8); };
const clear = (w, room) => { w.rooms[room].hazard = null; };
const batter = (w, room, n) => { for (const e of ROOM[room].equip) if (EQUIPMENT[e.type].machine) w.equip[e.id].cond = Math.max(5, w.equip[e.id].cond - n); };
const followers = (w, i) => { const m = w.movements.find((x) => x.id === i.data.m); return m ? members(w, m) : []; };
const cult = (w, i) => w.movements.find((x) => x.id === i.data.m);
const later = (w, kind, hours, data) => w.followups.push({ kind, at: w.t + Math.round(hours * HOUR), data });

function mutiny(w, i, cop, m) {
  const lead = byId(w, m.founder), crowd = followers(w, i);
  m.strike = true; m.strikeEnds = w.t + 24 * HOUR;
  for (const c of crowd) { mood(w, c, 'We refused an order', -4, 48, -10); warm(c, cop, -15); }
  injure(w, cop, 8, 20, `hurt trying to break up ${m.name}`); w.authority = clamp(w.authority - 12, 0, 100);
  if (lead.status === 'ok' && lead !== cop) arrest(w, cop, lead, 'mutiny', 'leading a refusal of orders');
  return `It has become a mutiny. ${m.name} downed tools for a day, ${first(cop)} was hurt${lead.status === 'detained' ? `, and ${lead.name} is in the brig` : ''}.`;
}
function calamity(w, i, m) {
  const far = pick(w, unsealed(['quartersB', 'archive', 'storage', 'engine']));
  w.wards = Math.min(w.wards, 8); batter(w, m.room, 30);
  setHazard(w, m.room, 'breach', 45, `Something has pulled at the hull from inside the ${ROOM[m.room].name}.`, { why: `The rite of ${m.name} worked.` });
  setHazard(w, far, 'haunt', 55, `Something came through in the ${ROOM[far].name}.`, { why: `The rite of ${m.name} worked.` });
  for (const c of alive(w)) { strain(c, 12); think(w, c, 'The ship nearly tore apart', -9, 48); }
  for (const c of followers(w, i)) if (chance(w, 0.5)) c.conv[m.id] = 20; else c.conv[m.id] = 100;
  return `The rite worked, which nobody had planned for. The ${ROOM[m.room].name} is losing air, something is loose in the ${ROOM[far].name}, and the wards are all but gone.`;
}

// --- the kinds ------------------------------------------------------------
// find: data for a new alert if the ship is in that state, checked every five minutes.
// gone: true once events have overtaken it. options: what can be done, and by whom.
//   { label, hint, skills | who+skill, hard, odds, act(w, i, ok, c) -> what happened }
// rest: days before the same kind of alert may come round again (default 3).
// leave: what happens if the commander does nothing.
const KINDS = {
  breach: {
    hours: 6,
    find: (w) => { const r = Object.keys(w.rooms).find((k) => w.rooms[k].hazard?.type === 'breach'); return r && { room: r }; },
    begin: (w, i) => { w.rooms[i.room].hazard.hold = true; }, // crew can contain it, but not finish it, until this is settled
    end: (w, i) => { const h = w.rooms[i.room].hazard; if (h) delete h.hold; },
    gone: (w, i) => w.rooms[i.room].hazard?.type !== 'breach',
    title: (w, i) => `Hull breach: ${ROOM[i.room].name}`,
    text: (w, i) => { const n = alive(w).filter((c) => c.room === i.room).length; return `The ${ROOM[i.room].name} is open to space and the ship is losing air. ${n ? `${n} ${n === 1 ? 'person is' : 'people are'} inside. ` : ''}Patches will hold for a few hours, but not for good.`; },
    options: {
      weave: { label: 'Weave a barrier across the hole', hint: 'Draws on the wards.', skills: ['Barrier Weaving', 'Warding'], act(w, i, ok, c) {
        w.wards = Math.max(0, w.wards - (ok ? 12 : 25)); strain(c, 8); if (!ok) { injure(w, c, 6, 16, 'burned by their own barrier'); return `The barrier burst. ${c.name} was burned and the wards have thinned. The crew are back to patching.`; }
        clear(w, i.room); hero(w, c, 'I held back the dark'); return `${c.name} drew a pane of light across the gap, and it held long enough to be made permanent.`; } },
      weld: { label: 'Go outside and weld a plate over it', hint: 'Uses 10 parts.', skills: ['EVA', 'Welding'], act(w, i, ok, c) {
        const short = use(w, 'parts', 10) < 10; if (!ok || short) { injure(w, c, 12, 28, 'struck while working on the hull'); return `${short ? 'There were not enough parts for a proper plate' : 'The plate slipped'}, and ${c.name} came back in hurt. The breach is still open.`; }
        clear(w, i.room); hero(w, c, 'I mended the hull'); return `${c.name} welded a plate over the hole from outside. It is the soundest part of the ship.`; } },
      brace: { label: 'Force the bulkhead shut by hand', hint: 'Costs nothing but bruises.', skills: ['Endurance', 'Survival'], hard: 0.1, act(w, i, ok, c) {
        injure(w, c, ok ? 5 : 18, ok ? 14 : 38, 'crushed by a bulkhead'); if (!ok) return `The bulkhead won. ${c.name} is badly hurt and the breach is still open.`;
        clear(w, i.room); hero(w, c, 'I shut out the void'); return `${c.name} put a shoulder to the bulkhead and shut it. The bruises are being shown to everyone.`; } },
      vent: { label: 'Seal the room and let it empty', hint: 'Certain, but wrecks what is inside and costs air.', odds: 1, act(w, i) {
        const here = alive(w).filter((c) => c.room === i.room); for (const c of here) { injure(w, c, 8, 20, 'caught behind a closing door'); mood(w, c, 'They shut the door on me', -14, 72, -10); }
        if (here.length) precedent(w, 'harsh', 'vent', 'You sealed a room with people in it.', 5, 25); clear(w, i.room); batter(w, i.room, 30); w.rooms[i.room].dirt = 100; use(w, 'oxygen', 8);
        for (const c of alive(w)) if (c.area === i.room) think(w, c, 'My workplace was sacrificed', -7, 48);
        return `The ${ROOM[i.room].name} was sealed and emptied. The leak has stopped, and the room is a wreck.${here.length ? ` ${here.map(first).join(' and ')} only just got out, and will remember it.` : ''}`; } },
    },
    leave: (w, i) => `No order came, so the crew are fixing the ${ROOM[i.room].name} as best they can.`,
  },

  haunt: {
    hours: 12,
    find: (w) => { const r = Object.keys(w.rooms).find((k) => w.rooms[k].hazard?.type === 'haunt'); return r && { room: r }; },
    begin: (w, i) => { w.rooms[i.room].hazard.hold = true; },
    end: (w, i) => { const h = w.rooms[i.room].hazard; if (h) delete h.hold; },
    gone: (w, i) => w.rooms[i.room].hazard?.type !== 'haunt',
    title: (w, i) => `Something is in the ${ROOM[i.room].name}`,
    text: (w, i) => `It is not on the crew list. It has settled in the ${ROOM[i.room].name}, and people are finding reasons not to go in.`,
    options: {
      banish: { label: 'Banish it, and shut the way behind it', hint: 'Restores the wards if it works.', skills: ['Countermagic', 'Ritualism', 'Warding'], act(w, i, ok, c) {
        if (!ok) { strain(c, 25); w.wards = Math.max(0, w.wards - 15); return `It declined to leave. ${c.name} is badly shaken.`; }
        clear(w, i.room); w.wards = clamp(w.wards + 20, 0, 100); hero(w, c, 'I sent it home'); return `${c.name} showed it the way out and closed the way behind it.`; } },
      talk: { label: 'Ask it what it wants', hint: 'May leave people with ideas.', skills: ['Empathy', 'Diplomacy', 'Astral Projection'], act(w, i, ok, c) {
        const p = notice(w, 'supernatural', `the Guest in the ${ROOM[i.room].name}`, i.room, { quiet: true, strange: 1.5 }); expose(w, c, p, ok ? 50 : 30, 'They spoke with it');
        if (!ok) { strain(c, 18); return `It answered. ${c.name} will not say what, and has not sat down since.`; }
        clear(w, i.room); hero(w, c, 'It thanked me'); for (const o of alive(w)) if (o.drives.credulity > 0.55) expose(w, o, p, 14, `${c.name} told them about it`); return `It wanted to be asked. It has gone, and ${c.name} has a great deal to tell people.`; } },
      measure: { label: 'Rewire the room, in case it is only a fault', hint: 'Dull, and sometimes right. Uses 4 parts.', skills: ['Anomaly Analysis', 'Technomancy', 'Electrical Engineering'], hard: 0.12, act(w, i, ok, c) {
        use(w, 'parts', 4); if (!ok) { batter(w, i.room, 15); return `It was not an electrical fault. The equipment in the ${ROOM[i.room].name} has suffered for the theory.`; }
        clear(w, i.room); hero(w, c, 'There is always an explanation'); for (const o of alive(w)) for (const k in o.awe) if (w.phenomena.find((p) => p.id == k)?.type === 'supernatural') o.awe[k] *= 0.7; return `${c.name} rewired the room and it left, or was never there. Belief in it has cooled.`; } },
    },
    leave: (w, i) => `Nobody was sent to the ${ROOM[i.room].name}. The crew will have to live with it, or deal with it.`,
  },

  devotion: {
    hours: 12,
    find(w) {
      if (w.t % HOUR) return null;
      for (const m of active(w)) {
        if (m.type === 'grievance' || w.t - (m.faced ?? -1e9) < 7 * 24 * HOUR) continue;
        const all = members(w, m), idle = all.filter((c) => onShift(w, c) && c.status === 'ok' && c.act && c.act.kind !== 'work'), cop = officer(w, all.map((c) => c.id));
        if (all.length >= 4 && idle.length >= 2 && cop && chance(w, 0.12)) return { m: m.id, cop: cop.id, chars: [cop.id, m.founder, ...idle.filter((c) => c.id !== m.founder).slice(0, 2).map((c) => c.id)] };
      }
      return null;
    },
    begin: (w, i) => { const m = cult(w, i); m.faced = w.t; m.idle = i.until; },
    gone: (w, i) => { const m = cult(w, i); return !m || m.ended || followers(w, i).length < 2 || byId(w, i.data.cop).status !== 'ok'; },
    title: (w, i) => `${cult(w, i).name} has stopped work`,
    text: (w, i) => { const m = cult(w, i), cop = byId(w, i.data.cop); return `Members of ${m.name} are leaving their posts for ${m.subjectName}. ${cop.name}, of security, wants to march them back. ${byId(w, m.founder).name} says there are higher duties. Both are waiting for you to agree with them.`; },
    options: {
      officer: { label: (w, i) => `Tell ${byId(w, i.data.cop).name} to send them back to work`, hint: 'Gets them working, or starts a mutiny.', who: (w, i) => byId(w, i.data.cop), skills: ['Intimidation', 'Command', 'De-escalation'], hard: (w, i) => { const f = followers(w, i); return f.length * 0.02 - (f.reduce((s, c) => s + c.psych.loyalty, 0) / f.length - 50) * 0.006; }, act(w, i, ok, cop) {
        const m = cult(w, i), f = followers(w, i), lead = byId(w, m.founder); m.idle = 0; mood(w, cop, 'The commander backed me', 8, 48, 5);
        if (ok) { for (const c of f) { mood(w, c, 'Marched back to work', -7, 48, -4); warm(c, cop, -8); if (c !== lead) c.conv[m.id] = Math.max(0, c.conv[m.id] - 12); } return `They went back to work, slowly, looking at ${first(cop)}. ${m.name} is smaller and quieter for now.`; }
        if (f.reduce((s, c) => s + c.psych.loyalty, 0) / f.length < 55 || chance(w, 0.35)) return mutiny(w, i, cop, m);
        for (const c of f) { mood(w, c, `${lead.name} was taken from us`, -8, 60, -6); warm(c, cop, -12); c.conv[m.id] = Math.min(100, c.conv[m.id] + 10); }
        if (lead.status === 'ok') arrest(w, cop, lead, 'mutiny', 'refusing to return to duty'); return `${lead.name} would not move, and is now in the brig. The rest have gone back to work with a martyr to talk about.`; } },
      faithful: { label: (w, i) => `Side with ${cult(w, i).name}`, hint: 'Harmless, probably. They will work less, and may grow bolder.', act(w, i) {
        const m = cult(w, i), f = followers(w, i), cop = byId(w, i.data.cop), power = f.reduce((s, c) => s + skill(c, 'Ritualism') + skill(c, 'Summoning') + skill(c, 'Spellcraft'), 0);
        m.idle = w.t + 36 * HOUR; precedent(w, 'lenient', 'cults', 'You let believers worship on shift.', 4, 20); w.authority = clamp(w.authority - 3, 0, 100); mood(w, cop, 'The commander undercut me', -12, 72, -9); sink(w, cop, 'Why bother enforcing anything', 24);
        for (const c of f) { mood(w, c, 'The commander understands', 9, 60, 7); c.conv[m.id] = Math.min(100, c.conv[m.id] + 10); }
        if (chance(w, clamp(0.25 + power * 0.002 + (60 - w.wards) * 0.004, 0.15, 0.7))) later(w, 'rite', range(w, 12, 40), { m: m.id, chars: [m.founder] });
        return `${m.name} may worship as it likes. They are delighted. ${cop.name} has gone very quiet.`; } },
      bargain: { label: 'Agree on hours for worship', hint: 'Worship after the shift, not during it.', skills: ['Negotiation', 'Diplomacy', 'Persuasion'], hard: 0.05, not: (w, i) => [i.data.cop, ...followers(w, i).map((c) => c.id)], act(w, i, ok, c) {
        const m = cult(w, i), cop = byId(w, i.data.cop), f = followers(w, i); if (!ok) { m.idle = w.t + 18 * HOUR; for (const o of [cop, ...f]) { mood(w, o, 'Talks went nowhere', -4, 30, -2); warm(o, c, -5); } return `${c.name} talked for two hours and united both sides against talking. Nothing has changed.`; }
        m.idle = 0; for (const o of [cop, ...f]) { mood(w, o, 'A fair arrangement', 5, 48, 3); warm(o, c, 8); } hero(w, c, 'I brought them to terms'); return `${c.name} has it in writing: work first, then ${m.subjectName}. Everyone feels they gave up slightly too much, so it is probably fair.`; } },
    },
    leave(w, i) { const m = cult(w, i), cop = byId(w, i.data.cop), lead = byId(w, m.founder); m.idle = w.t + 12 * HOUR; if (lead.status === 'ok' && cop.drives.obedience + cop.drives.impulse > 0.9) { arrest(w, cop, lead, 'gathering', 'leading people away from their posts'); return `You gave no answer, so ${cop.name} gave one, and arrested ${lead.name}.`; } mood(w, cop, 'No support from above', -6, 48, -4); return `You gave no answer. ${cop.name} let it go, and the worship goes on.`; },
  },

  rite: { // follows from siding with believers
    hours: 8,
    gone: (w, i) => { const m = cult(w, i); return !m || m.ended || followers(w, i).length < 2; },
    title: (w, i) => `${cult(w, i).name} has begun a great rite`,
    text: (w, i) => { const m = cult(w, i); return `Since you gave them leave, ${m.name} has been drawing on the floor of the ${ROOM[m.room].name}. The hull is humming a note it was not built to hum. ${byId(w, m.founder).name} says it is nearly finished.`; },
    options: {
      storm: { label: 'Break it up by force', hint: 'Someone will be arrested, and someone may be hurt.', skills: ['Tactics', 'Security', 'Intimidation'], not: (w, i) => followers(w, i).map((c) => c.id), act(w, i, ok, c) {
        const m = cult(w, i), lead = byId(w, m.founder); for (const o of followers(w, i)) { mood(w, o, 'They trampled the circle', -12, 72, -10); warm(o, c, -18); }
        if (!ok) { injure(w, c, 10, 25, `hurt breaking up the rite of ${m.name}`); return `${c.name} got as far as the outer circle. ` + calamity(w, i, m); }
        if (lead.status === 'ok' && lead !== c) arrest(w, c, lead, 'sabotage', 'endangering the ship by ritual'); return `${c.name} went in and scuffed the circle. The humming stopped. ${lead.name} is in the brig, and ${m.name} will not forget it.`; } },
      counter: { label: 'Work a counter-rite', hint: 'Quiet, if it works.', skills: ['Countermagic', 'Warding', 'Barrier Weaving'], not: (w, i) => followers(w, i).map((c) => c.id), act(w, i, ok, c) {
        const m = cult(w, i); strain(c, 12); if (!ok) return `${c.name} was outnumbered. ` + calamity(w, i, m);
        w.wards = clamp(w.wards + 25, 0, 100); hero(w, c, 'I unpicked it, stitch by stitch'); for (const o of followers(w, i)) { o.conv[m.id] = Math.max(0, o.conv[m.id] - 15); think(w, o, 'The rite came to nothing', -6, 36); } return `${c.name} unpicked the rite as fast as it was sewn. The faithful waited all evening for something, and nothing came. Some have begun to wonder.`; } },
      guide: { label: 'Send someone to help them do it properly', hint: 'A great blessing, or the opposite.', skills: ['Ritualism', 'Arcanotechnology', 'Ship Attunement'], hard: 0.15, act(w, i, ok, c) {
        const m = cult(w, i); c.conv[m.id] = Math.max(c.conv[m.id] || 0, 45); if (!ok) return `${c.name} corrected the wrong line. ` + calamity(w, i, m);
        w.wards = 100; w.attune = 100; for (const e of w.equip) if (!e.broken) e.cond = Math.min(100, e.cond + 12); for (const o of alive(w)) { strain(o, -15); think(w, o, 'The ship sang', 7, 60); } return `With ${first(c)} guiding it, the rite closed properly. The ship sang for an hour. Everything aboard runs a little better, and ${c.name} has started attending.`; } },
      trust: { label: 'Let them finish', hint: 'It might be nothing.', act: (w, i) => KINDS.rite.leave(w, i) },
    },
    leave(w, i) { const m = cult(w, i); if (chance(w, 0.55)) return calamity(w, i, m); for (const o of followers(w, i)) { o.psych.stress = 0; o.needs.fulfillment = 100; mood(w, o, 'It was beautiful', 12, 96, 4); } return `The rite ended with a small chime. Everyone in ${m.name} is radiant, and nobody else can tell what happened.`; },
  },

  fight: { // raised by social.js when a quarrel comes to blows
    hours: 12,
    gone: (w, i) => i.chars.some((id) => byId(w, id).status === 'dead'),
    title: (w, i) => i.chars.map((id) => first(byId(w, id))).join(' and ') + ' came to blows',
    text: (w, i) => { const [a, b] = i.chars.map((id) => byId(w, id)); return `${a.name} hit ${b.name} after an argument about ${i.data.topic}. ${a.name} says it was provoked. ${b.name} says it was not. Each wants to hear you say so.`; },
    options: {
      first: { label: (w, i) => `Side with ${byId(w, i.chars[0]).name}`, hint: (w, i) => `${first(byId(w, i.chars[1]))} will take it badly.`, act: (w, i) => side(w, i, 0) },
      second: { label: (w, i) => `Side with ${byId(w, i.chars[1]).name}`, hint: (w, i) => `${first(byId(w, i.chars[0]))} will take it badly.`, act: (w, i) => side(w, i, 1) },
      mediate: { label: 'Sit them down together, and talk it out', hint: 'They may end up friends, or worse.', skills: ['De-escalation', 'Empathy', 'Diplomacy'], hard: 0.12, not: (w, i) => i.chars, act(w, i, ok, c) {
        const [a, b] = i.chars.map((id) => byId(w, id)); for (const o of [a, b]) warm(o, c, ok ? 8 : -4);
        if (!ok) { warm(a, b, -8); warm(b, a, -8); strain(a, 6); strain(b, 6); return `${c.name} got them into one room. They have now remembered several older grievances.`; }
        for (const [x, y] of [[a, b], [b, a]]) { warm(x, y, Math.max(12, 10 - x.rel[y.id].aff)); mood(w, x, `Made up with ${y.name}`, 6, 48, 2); strain(x, -10); } hero(w, c, 'I made peace between them'); return `It took ${c.name} an hour and a pot of tea. ${first(a)} and ${first(b)} have shaken hands, and looked surprised by it.`; } },
      part: { label: 'Put them on different shifts', hint: 'They stop meeting. Neither enjoys it.', odds: 1, act(w, i) {
        const [a, b] = i.chars.map((id) => byId(w, id)); if (a.shift === b.shift) b.shift = pick(w, [360, 840, 1320].filter((s) => s !== a.shift)); for (const o of [a, b]) mood(w, o, 'Treated like a child', -4, 36, -2); return `${first(a)} and ${first(b)} now work different hours. Both think the other got the better ones.`; } },
    },
    leave(w, i) { const [a, b] = i.chars.map((id) => byId(w, id)); warm(a, b, -8); warm(b, a, -8); return `You said nothing. ${first(a)} and ${first(b)} each took it as agreement, and like each other less.`; },
  },

  strike: {
    hours: 12,
    find: (w) => { const m = active(w).find((x) => x.type === 'grievance' && x.strike && !x.faced); return m && { m: m.id, chars: [m.founder] }; },
    begin: (w, i) => { cult(w, i).faced = w.t; },
    gone: (w, i) => { const m = cult(w, i); return !m || m.ended || !m.strike; },
    title: (w, i) => `Strike: ${cult(w, i).name}`,
    text: (w, i) => { const m = cult(w, i); return `${followers(w, i).length} people have downed tools behind ${byId(w, m.founder).name}. “${m.revelation}” They will answer emergencies and nothing else.`; },
    options: {
      concede: { when: (w, i) => POLICIES[cult(w, i).cause], label: 'Give them what they want', hint: (w, i) => `Sets ${POLICIES[cult(w, i).cause].name.toLowerCase()} back to normal. Costs authority.`, odds: 1, act(w, i) {
        const m = cult(w, i), p = POLICIES[m.cause]; w.policy[m.cause] = p.def; m.strike = false; w.authority = clamp(w.authority - 6, 0, 100); precedent(w, 'lenient', 'concede', 'You gave way to a strike. Others took note.', 3, 15); for (const c of followers(w, i)) mood(w, c, 'They listened to us', 10, 72, 8); return `${p.name} is back to ${p.options[p.def].toLowerCase()}. There is singing in the corridors, some of it about you.`; } },
      talk: { label: 'Send someone to talk them round', hint: 'Changes nothing but their minds.', skills: ['Negotiation', 'Leadership', 'Persuasion'], hard: 0.1, not: (w, i) => followers(w, i).map((c) => c.id), act(w, i, ok, c) {
        const m = cult(w, i), f = followers(w, i); if (!ok) { m.strikeEnds += 18 * HOUR; for (const o of f) o.conv[m.id] = Math.min(100, o.conv[m.id] + 8); return `${c.name} was heard politely and then heckled. The strike has been extended.`; }
        m.strike = false; for (const o of f) { mood(w, o, 'At least they asked', 4, 36, 3); warm(o, c, 6); } hero(w, c, 'I ended the strike'); return `${c.name} listened more than they talked, and people have gone back to work. The complaint itself still stands.`; } },
      force: { label: 'Order security to end it', hint: 'Quick. Never forgiven.', skills: ['Intimidation', 'Command', 'Security'], hard: 0.1, not: (w, i) => followers(w, i).map((c) => c.id), act(w, i, ok, c) {
        const m = cult(w, i); if (!ok) return mutiny(w, i, c, m); m.strike = false; precedent(w, 'harsh', 'strike', 'You broke a strike by force.', 5, 20); for (const o of followers(w, i)) { mood(w, o, 'Forced back to work', -12, 96, -12); warm(o, c, -15); } return `${c.name} ended the strike in ten minutes. This will be remembered. Everyone is at work, and nobody is speaking.`; } },
    },
    leave: (w, i) => `You waited. So did ${cult(w, i).name}.`,
  },

  escape: {
    rest: 3,
    hours: 10,
    find: (w) => { const s = w.specimens.find((x) => x.escaped && !x.gone); return s && { s: s.id, room: s.room }; },
    gone: (w, i) => !w.specimens[i.data.s].escaped,
    title: (w, i) => `${w.specimens[i.data.s].name} is loose`,
    text: (w, i) => { const s = w.specimens[i.data.s]; return `${s.name} is out of containment, and is ${s.desc}. It was last seen in the ${ROOM[i.room].name}, going wherever it likes.`; },
    options: {
      lure: { label: 'Lure it back', hint: 'Uses 6 food.', skills: ['Animal Handling', 'Zoology'], act(w, i, ok, c) { use(w, 'food', 6); if (!ok) { injure(w, c, 5, 18, `mauled, or possibly hugged, by ${w.specimens[i.data.s].name}`); return `It ate everything, including part of a sleeve belonging to ${c.name}, and left.`; } return caught(w, i, c, 25, 'followed the trail home. It seems to like'); } },
      hunt: { label: 'Hunt it down', hint: 'It may not survive. Those who love it will not forgive you.', skills: ['Tracking', 'Hunting', 'Marksmanship'], act(w, i, ok, c) { if (!ok) { injure(w, c, 10, 26, `ambushed by ${w.specimens[i.data.s].name}`); return `${c.name} was hunting it, and then it was the other way round.`; } const s = w.specimens[i.data.s]; mourn(w, s, s.hybrid); if (!s.hybrid) return caught(w, i, c, 70, 'was cornered and brought back. It does not like'); s.escaped = false; s.gone = true; hero(w, c, `I stopped ${s.name}`); return `${c.name} cornered ${s.name} and put it down. The ship is safer, and a few people are not speaking to anyone.`; } },
      charm: { label: 'Charm it to sleep', hint: 'Draws on the wards.', skills: ['Enchantment', 'Biomancy', 'Spellcraft'], act(w, i, ok, c) { w.wards = Math.max(0, w.wards - 8); if (!ok) { for (const o of alive(w)) if (o.room === c.room) o.needs.rest = Math.max(5, o.needs.rest - 40); return `The charm worked on everyone except ${w.specimens[i.data.s].name}.`; } return caught(w, i, c, 5, 'was carried home asleep by'); } },
      roam: { label: 'Let it wander', hint: 'Some of the crew would like that.', act(w, i) { const s = w.specimens[i.data.s], p = w.phenomena.find((x) => x.creature === s.id); s.agitation = 10; precedent(w, 'lenient', 'roam', `${s.name} was allowed to wander.`, 2, 10); for (const c of alive(w)) if (c.drives.curiosity > 0.6) { think(w, c, `${s.name} has the run of the ship`, 5, 48); if (p) expose(w, c, p, 14, 'It has been seen in the corridors'); } else if (c.drives.caution > 0.6) { think(w, c, `${s.name} could be anywhere`, -7, 48); strain(c, 6); } return `${s.name} has been given the freedom of the ship. The curious are thrilled, and the careful are checking under things.`; } },
    },
    leave: (w, i) => `You gave no order about ${w.specimens[i.data.s].name}. The crew will catch it when somebody feels like it.`,
  },

  strained: {
    hours: 12,
    find(w) { if (w.t % HOUR || !chance(w, 0.08)) return null; const c = alive(w).filter((x) => x.status === 'ok' && x.psych.stress > 80 && x.psych.morale < 42 && w.t - (x.faced ?? -1e9) > 6 * 24 * HOUR).sort((a, b) => b.psych.stress - a.psych.stress)[0]; return c && { chars: [c.id], room: c.room }; },
    begin: (w, i) => { byId(w, i.chars[0]).faced = w.t; },
    gone: (w, i) => byId(w, i.chars[0]).status !== 'ok',
    title: (w, i) => `${byId(w, i.chars[0]).name} is worn out`,
    text: (w, i) => { const c = byId(w, i.chars[0]); return `${c.name} (${OCCUPATIONS[c.occ].name.toLowerCase()}) has been staring at the same bulkhead for an hour. People have noticed, and nobody knows what to say.`; },
    options: {
      rest: { label: 'Give them two days off', hint: 'Their work goes undone.', odds: 1, act(w, i) { const c = byId(w, i.chars[0]); strain(c, -40); c.psych.fatigue = Math.max(0, c.psych.fatigue - 30); sink(w, c, 'On leave', 48); mood(w, c, 'Given time to breathe', 10, 60, 8); for (const o of alive(w)) if (o !== c && o.dept === c.dept) think(w, o, `Covering for ${c.name}`, -2, 48); return `${c.name} slept for eleven hours and has been seen smiling at a plant. The rest of the department is covering.`; } },
      talk: { label: 'Send someone to listen', hint: 'Keeps them at work, if it helps.', skills: ['Empathy', 'Meditation', 'Medicine'], not: (w, i) => i.chars, act(w, i, ok, c) { const o = byId(w, i.chars[0]); warm(o, c, ok ? 18 : -6); if (!ok) { strain(o, 5); sink(w, o, 'Too low to work', 24); return `${c.name} meant well and offered advice. ${o.name} has gone to bed.`; } strain(o, -30); mood(w, o, `${c.name} listened`, 10, 60, 4); hero(w, c, 'I was there when it mattered'); return `${c.name} sat with ${o.name} and mostly said nothing. It helped.`; } },
      push: { label: 'Tell them the ship needs them', hint: 'Works on the dutiful. Hard on everyone else.', odds: (w, i) => clamp(byId(w, i.chars[0]).drives.diligence * 0.5 + byId(w, i.chars[0]).psych.loyalty * 0.004, 0.1, 0.85), act(w, i, ok) { const c = byId(w, i.chars[0]); if (ok) { c.psych.motivation = clamp(c.psych.motivation + 25, 0, 100); strain(c, -8); think(w, c, 'I am needed', 7, 48); return `${c.name} straightened up and went back to work, and seems steadier for it.`; } strain(c, 12); mood(w, c, 'Told to pull myself together', -14, 72, -12); sink(w, c, 'Too low to work', 48); return `It was the wrong thing to say. ${c.name} has stopped turning up for shifts.`; } },
    },
    leave: (w, i) => { const c = byId(w, i.chars[0]); mood(w, c, 'Nobody noticed', -6, 48, -4); return `Nothing was said to ${c.name}, who noticed.`; },
  },

  accused: {
    rest: 9,
    hours: 10,
    find: (w) => { const v = w.violations.find((x) => x.reported && !x.resolved && CASE[x.type] && w.t - x.t < 720 && byId(w, x.offender).status === 'ok' && byId(w, x.by)?.dept === 'security' && byId(w, x.by).status === 'ok' && x.by !== x.offender); return v && { v: v.id, chars: [v.offender, v.by] }; },
    gone: (w, i) => { const v = w.violations.find((x) => x.id === i.data.v); return !v || !!v.resolved || i.chars.some((id) => byId(w, id).status !== 'ok'); },
    title: (w, i) => `${byId(w, i.chars[0]).name} stands accused`,
    text: (w, i) => { const [o, cop] = i.chars.map((id) => byId(w, id)); return `${cop.name} says ${o.name} is behind ${CASE[w.violations.find((x) => x.id === i.data.v).type]}. ${o.name} denies it. ${cop.rel[o.id].aff < 0 ? 'It is no secret that the two do not get on.' : 'There is no obvious bad blood between them.'}`; },
    options: {
      punish: { label: (w, i) => `Take ${byId(w, i.chars[1]).name}’s word`, hint: 'The accused goes to the brig.', act(w, i) { const [o, cop] = i.chars.map((id) => byId(w, id)), v = w.violations.find((x) => x.id === i.data.v); mood(w, cop, 'The commander trusts my judgement', 7, 48, 4); arrest(w, cop, o, null, '', v); if (v.falseCharge) { precedent(w, 'harsh', 'innocent', 'Somebody innocent was jailed on your word.', 4, 20); mood(w, o, 'Punished for nothing', -20, 120, -18); sink(w, o, 'Why work for people who jail me', 60); warm(o, cop, -30); } return `${o.name} is in the brig${v.falseCharge ? ', still saying it was somebody else' : ', and has stopped denying it'}.`; } },
      investigate: { label: 'Have someone look into it', hint: 'Finds the truth, if they are any good.', skills: ['Investigation', 'Lie Detection', 'Forensics'], not: (w, i) => i.chars, act(w, i, ok, c) { const [o, cop] = i.chars.map((id) => byId(w, id)), v = w.violations.find((x) => x.id === i.data.v); if (!ok) { v.resolved = 'unproven'; for (const x of [o, cop]) think(w, x, 'Left under a cloud', -5, 48); return `${c.name} filled a notebook and proved nothing. The case is closed, and nobody is happy with it.`; }
        if (v.falseCharge) { v.resolved = 'cleared'; mood(w, o, 'My name was cleared', 12, 72, 8); warm(o, c, 20); mood(w, cop, 'Shown to be wrong', -9, 60, -4); warm(o, cop, -12); return `${c.name} found that ${o.name} was nowhere near it. ${cop.name} has been asked to apologise, and is drafting it.`; } arrest(w, cop, o, null, '', v); return `${c.name} found the proof under ${first(o)}’s bunk. ${o.name} is in the brig, and nobody doubts why.`; } },
      dismiss: { label: 'Throw it out', hint: (w, i) => `${first(byId(w, i.chars[1]))} will not like it.`, act(w, i) { const [o, cop] = i.chars.map((id) => byId(w, id)), v = w.violations.find((x) => x.id === i.data.v); v.resolved = 'dismissed'; mood(w, o, 'The commander believed me', 8, 48, 6); mood(w, cop, 'My work was thrown out', -11, 60, -8); sink(w, cop, 'Why bother enforcing anything', 18); if (!v.falseCharge) o.drives.greed = Math.min(1, o.drives.greed + 0.05); return `The charge is dropped. ${o.name} is very grateful, perhaps a little too grateful.`.replace(v.falseCharge ? ', perhaps a little too grateful' : '\0', ''); } },
    },
    leave: (w, i) => `You gave no ruling on ${byId(w, i.chars[0]).name}. Security will handle it in its own way.`,
  },
};

function mourn(w, s, dead) { const p = w.phenomena.find((x) => x.creature === s.id); if (p) for (const c of alive(w)) if ((c.awe[p.id] || 0) > 32) mood(w, c, dead ? `They killed ${s.name}` : `They hunted ${s.name}`, dead ? -16 : -8, 96, dead ? -9 : -4); }
function side(w, i, n) {
  const won = byId(w, i.chars[n]), lost = byId(w, i.chars[1 - n]);
  mood(w, won, 'The commander took my side', 8, 48, 4); mood(w, lost, 'The commander took their side', -14, 120, -8); strain(lost, 10); warm(lost, won, -12); sink(w, lost, 'Too dejected to work', 30);
  remember(w, lost, `The commander sided with ${won.name}.`, -8);
  const v = w.violations.findLast((x) => x.type === 'brawl' && x.offender === won.id && !x.resolved && w.t - x.t < 24 * HOUR); if (v) v.resolved = 'excused';
  for (const o of alive(w)) if (o !== lost && o.rel[lost.id]?.aff > 40) mood(w, o, `${lost.name} was treated unfairly`, -4, 36, -2);
  return `${won.name} is vindicated and insufferable. ${lost.name} went to their bunk without a word, and may not turn up for work.`;
}
function caught(w, i, c, agitation, how) {
  const s = w.specimens[i.data.s], p = ROOM.xenolab.equip[s.id % 3].use; s.escaped = false; s.room = 'xenolab'; s.agitation = agitation; s.x = p.x; s.y = p.y; hero(w, c, `I brought back ${s.name}`);
  return `${s.name} ${how} ${c.name}.`;
}

Object.assign(KINDS, {
  party: { // raised by gatherings.js
    rest: 6, hours: 14, gone: (w) => !w.party,
    title: (w) => `A party has taken over the ${ROOM[w.party.room].name}`,
    text: (w) => `It began with a few bored people and has not stopped. ${byId(w, w.party.by).name} is behind it. People are leaving their posts for it, it is eating the stores, and everyone there is happier than they have been in weeks.`,
    options: {
      allow: { label: 'Let it run', hint: 'Good for the crew. Work will slip for days.', act(w) { w.lastBreak = w.t; precedent(w, 'lenient', 'party', 'You let the party run.', 3, 12); return 'You let it be known that you had not noticed. The music got louder.'; } },
      join: { label: 'Join in, and end it at midnight', hint: 'Costs 25 food. Most will accept it.', act(w, i) { use(w, 'food', 25); w.party.until = Math.min(w.party.until, w.t + 6 * HOUR); w.lastBreak = Math.max(w.lastBreak, w.t - 2 * DAY); w.authority = clamp(w.authority + 3, 0, 100); for (const c of alive(w)) if (c.room === i.room) think(w, c, 'The commander danced', 9, 72); return 'You danced, badly, and then told them when it would end. They agreed, mostly because of the dancing.'; } },
      stop: { label: 'Send security to clear the room', hint: 'Work resumes today. They will resent it.', skills: ['De-escalation', 'Intimidation', 'Command'], not: (w, i) => i.chars, act(w, i, ok, c) { const by = byId(w, i.chars[0]); precedent(w, 'harsh', 'party', 'You shut a party down.', 2.5, 10); if (ok) { endParty(w, `${c.name} turned the lights on.`, true); return `${c.name} turned the lights on and stood there. It was over in four minutes.`; } injure(w, c, 5, 16, 'hit by a flying chair'); w.party.until += DAY; warm(by, c, -20); return `Somebody threw a chair at ${c.name}. The party now has a cause, and will go on longer.`; } },
    },
    leave: () => 'You said nothing about the party, and it took that as permission.',
  },
  plot: { // raised by gatherings.js
    rest: 8, hours: 9, gone: (w) => !w.plot || !!w.plot.gone,
    title: () => 'Somebody means to open the xenolab',
    text: (w, i) => `A note was found in the mess: a plan of the xenobiology lab, with hearts drawn on it. ${i.chars.map((id) => byId(w, id).name).join(', ')} and others think the creatures should be free. They have not done anything yet.`,
    options: {
      guard: { label: 'Post a guard on the lab', hint: 'Safe for now. They will feel watched.', skills: ['Security', 'Observation'], not: (w, i) => i.chars, act(w, i, ok, c) { if (!ok) { sink(w, c, 'Was up all night on guard', 18); return `${c.name} stood guard until four in the morning, and then sat guard, and then slept. The plan is still on.`; } for (const id of w.plot.who) { mood(w, byId(w, id), 'Treated like criminals', -7, 60, -5); warm(byId(w, id), c, -10); } w.plot = null; precedent(w, 'harsh', 'guard', 'There was a guard on the xenolab.', 1.5, 8); return `${c.name} stood in front of the door all night. Nobody came, though several people walked past very slowly.`; } },
      visit: { label: 'Allow visiting hours', hint: 'They get to see the creatures. More people will grow attached.', odds: 1, act(w) { for (const id of w.plot.who) mood(w, byId(w, id), 'We can visit whenever we like', 9, 96, 6); for (const s of w.specimens) s.agitation = Math.max(0, s.agitation - 25); for (const c of alive(w)) if (c.drives.kindness > 0.5) for (const p of w.phenomena) if (p.type === 'specimen') expose(w, c, p, 9, 'They came at visiting hours'); w.plot = null; precedent(w, 'lenient', 'visits', 'The creatures have visiting hours.', 2, 15); return 'Visiting hours are from noon to two. There is a queue, and somebody has knitted something.'; } },
      arrest: { label: 'Arrest the ringleader', hint: 'Ends it. The others will be angry.', who: (w, i) => officer(w, i.chars), skills: ['Security', 'Intimidation'], act(w, i, ok, c) { const o = byId(w, i.chars[0]); for (const id of w.plot.who) mood(w, byId(w, id), `${o.name} was taken from us`, -9, 72, -8); if (o.status === 'ok') arrest(w, c, o, 'mutiny', 'plotting to open the xenolab'); if (ok) { w.plot = null; return `${o.name} is in the brig, still insisting that Mister Button is a person.`; } w.plot.who = w.plot.who.filter((x) => x !== o.id); w.plot.at = w.t + 5 * HOUR; return `${o.name} is in the brig. The rest have brought the plan forward.`; } },
    },
    leave: () => 'You did nothing about the note. Neither has anybody else, yet.',
  },
  impostor: {
    hours: 16, find: (w) => { const c = w.crew.find((x) => x.fake?.known && !x.fake.settled && x.status === 'ok'); return c && { chars: [c.id] }; },
    begin: (w, i) => { byId(w, i.chars[0]).fake.settled = true; },
    gone: (w, i) => !byId(w, i.chars[0]).fake || byId(w, i.chars[0]).status !== 'ok',
    title: (w, i) => { const c = byId(w, i.chars[0]); return `${c.name} is not really a ${OCCUPATIONS[c.occ].name.toLowerCase()}`; },
    text: (w, i) => { const c = byId(w, i.chars[0]); return `Somebody checked the records. Until day ${Math.floor(c.fake.t / DAY) + 1}, ${c.name} was a ${OCCUPATIONS[c.fake.was].name.toLowerCase()}, and then the records changed themselves. ${c.fake.slips ? `There have been ${c.fake.slips} odd accidents since.` : 'Nothing has gone wrong so far.'} ${c.name} says they have never been happier.`; },
    options: {
      back: { label: 'Send them back to their old job', hint: 'The work gets done. They will be crushed.', odds: 1, act(w, i) { const c = byId(w, i.chars[0]), job = OCCUPATIONS[c.fake.was].name.toLowerCase(); unmask(w, c); mood(w, c, 'My one chance, gone', -15, 144, -10); sink(w, c, 'What is the point', 30); return `${c.name} is a ${job} again. They handed the badge back very carefully.`; } },
      train: { label: 'Have someone train them properly', hint: 'Takes a colleague off work for a day. Their old job stays empty.', skills: ['Teaching', 'Leadership', 'Management'], not: (w, i) => i.chars, act(w, i, ok, t) { const c = byId(w, i.chars[0]), job = OCCUPATIONS[c.occ]; sink(w, t, 'Busy teaching', 24); precedent(w, 'lenient', 'train', `${c.name} lied to get a job, and you let them keep it.`, 2, 15); for (const s of job.skills) c.skills[s] = Math.min(20, c.skills[s] + (ok ? 5 : 1.5)); if (!ok) return `${t.name} did their best. ${c.name} now knows what most of the buttons are called.`; c.fake = null; mood(w, c, 'I earned this', 16, 168, 14); return `${t.name} spent a long day with ${c.name}, who turned out to have a gift for it. Nobody is pretending any more.`; } },
      jail: { label: 'Make an example of them', hint: 'Others will think twice, and think less of you.', who: (w, i) => officer(w, i.chars), skills: ['Security', 'Command'], act(w, i, ok, cop) { const c = byId(w, i.chars[0]); unmask(w, c); arrest(w, cop, c, 'mutiny', 'forging the personnel records'); precedent(w, 'harsh', 'forger', 'You jailed somebody for wanting a better job.', 3, 15); mood(w, c, 'I only wanted to matter', -14, 144, -14); return `${c.name} is in the brig, and will be back at their old job afterwards. People who clean floors have gone quiet around you.`; } },
    },
    leave: (w, i) => `You let it pass. ${byId(w, i.chars[0]).name} is still doing the job, in their own way.`,
  },
});

// Crews who have noticed how much depends on them, and corners of the ship that have
// begun to run themselves (see wings.js).
const crewOf = (w, i) => (WING[i.data.k] ? wingMembers(w, i.data.k) : crewMembers(w, i.data.k)), boss = (w, i) => leader(w, i.data.k) || crewOf(w, i)[0];
const pay = (w, x) => { for (const r in x || {}) use(w, r, x[r]); };
const vitalDrop = (w, k, n) => { if (k === 'reactor') { w.reactor.attention = Math.max(0, w.reactor.attention - n); w.reactor.stability = Math.max(10, w.reactor.stability - n * 0.6); } else if (k === 'air') { w.attention.water = Math.max(0, w.attention.water - n * 1.4); w.res.oxygen = Math.max(55, w.res.oxygen - n * 0.4); } else if (k === 'hull') w.hull = Math.max(20, w.hull - n * 0.6); else for (const e of ROOM.hydroponics.equip) w.equip[e.id].health = Math.max(10, w.equip[e.id].health - n * 0.7); };
const want = (w, i) => WANTS.find((x) => x.id === i.data.want);
Object.assign(KINDS, {
  demand: {
    rest: 3, hours: 14,
    find: (w) => {
      if (w.t % HOUR) return null;
      const k = Object.keys(VITAL).filter((x) => w.t - (w.crews[x].asked || 0) > 6 * DAY && w.crews[x].slack < w.t).map((x) => { const l = crewMembers(w, x).filter(fit); return { x, l, p: l.length < 2 ? 0 : l.reduce((s, c) => s + c.psych.stress * 0.5 + c.psych.boredom * 0.4 + c.drives.ambition * 25, 0) / l.length + 14 }; }).sort((a, b) => b.p - a.p)[0];
      if (!k || !chance(w, clamp((k.p - 48) * 0.006, 0, 0.3))) return null;
      const lead = k.l.sort((a, b) => b.drives.ambition - a.drives.ambition)[0];
      return { k: k.x, want: wantOf(w, k.x).id, room: VITAL[k.x].rooms[0], chars: [lead.id, ...k.l.filter((c) => c !== lead).slice(0, 2).map((c) => c.id)] };
    },
    begin: (w, i) => { w.crews[i.data.k].asked = w.t; }, gone: (w, i) => crewOf(w, i).filter(fit).length < 1,
    title: (w, i) => `${cap(VITAL[i.data.k].people)} have worked something out`,
    text: (w, i) => `${byId(w, i.chars[0]).name} came to see you, speaking for ${VITAL[i.data.k].people}. They would like ${want(w, i).ask}. They pointed out, quite politely, that ${VITAL[i.data.k].vital} ${/s$/.test(VITAL[i.data.k].vital) ? 'are' : 'is'} their doing, and that ${VITAL[i.data.k].vital} could just as easily not be.`,
    options: {
      agree: { label: (w, i) => want(w, i).label, hint: (w, i) => want(w, i).hint, odds: 1, act(w, i) {
        const x = want(w, i), l = crewOf(w, i); pay(w, x.cost); if (x.authority) w.authority = clamp(w.authority + x.authority, 0, 100); if (x.rest) for (const c of l) sink(w, c, 'On leave', 40);
        for (const c of l) { mood(w, c, 'We got what we asked for', 11, 120, 8); strain(c, -14); c.psych.boredom = Math.max(0, c.psych.boredom - 15); } if (x.jealous) for (const c of alive(w)) if (!l.includes(c) && c.drives.greed > 0.45) think(w, c, 'Others get treated better', -5, 48); if (x.spread) for (const k in w.crews) if (k !== i.data.k) w.crews[k].asked = Math.min(w.crews[k].asked, w.t - 7 * DAY);
        precedent(w, 'lenient', 'demand' + i.data.k, `${cap(VITAL[i.data.k].people)} asked, and were given.`, 2, 14); return `${byId(w, i.chars[0]).name} thanked you, and shook your hand for slightly too long. ${cap(VITAL[i.data.k].people)} are back at work and in a very good mood.`; } },
      deal: { label: 'Talk them down to something smaller', hint: 'Costs little if it works. Insulting if it does not.', skills: ['Negotiation', 'Diplomacy', 'Persuasion', 'Management'], hard: 0.05, not: (w, i) => crewOf(w, i).map((c) => c.id), act(w, i, ok, c) {
        const l = crewOf(w, i); if (ok) { use(w, 'food', 8); for (const o of l) { mood(w, o, 'They came to us', 6, 72, 4); warm(o, c, 8); strain(o, -7); } return `${c.name} sat with them for two hours and came away having promised one good dinner and a new kettle. Everybody thinks they won.`; }
        for (const o of l) { mood(w, o, 'Fobbed off', -7, 60, -5); warm(o, c, -10); } downTools(w, i.data.k, 20); return `${c.name} opened with a joke about how anyone could do the job. ${cap(VITAL[i.data.k].people)} are now doing exactly what their contracts say, and nothing else.`; } },
      refuse: { label: 'Remind them who commands the ship', hint: 'They will work to rule for two days, and remember it.', odds: 1, act(w, i) { const l = crewOf(w, i); downTools(w, i.data.k, 40); vitalDrop(w, i.data.k, 22); for (const c of l) { mood(w, c, 'We were told our place', -9, 96, -9); strain(c, 7); } w.authority = clamp(w.authority + 4, 0, 100); precedent(w, 'harsh', 'demand' + i.data.k, `${cap(VITAL[i.data.k].people)} asked for something, and were put in their place.`, 2, 12); return `You reminded them. They nodded, and went back, and have been very, very slow ever since.`; } },
      replace: { label: (w, i) => `Move ${first(byId(w, i.chars[0]))} to another job`, hint: 'Takes the head off it. You lose a specialist you may need.', who: (w, i) => officer(w, crewOf(w, i).map((c) => c.id)), skills: ['Command', 'Intimidation', 'De-escalation'], act(w, i, ok, cop) {
        const c = byId(w, i.chars[0]); mood(w, c, 'Thrown out of my own crew', -13, 144, -14); precedent(w, 'harsh', 'moved', `${c.name} spoke up for their crew, and was moved.`, 2.5, 14);
        if (!ok) { injure(w, cop, 4, 12, 'shoved off a gantry'); downTools(w, i.data.k, 30); return `${cop.name} went to collect ${c.name}, and found the rest of them standing in the way with spanners. Nobody has moved.`; }
        c.occ = 'custodian'; c.dept = 'logistics'; c.area = 'sanitation'; for (const o of crewOf(w, i)) { mood(w, o, `${c.name} was taken from us`, -8, 96, -7); strain(o, 8); } return `${c.name} has been given a mop. ${cap(VITAL[i.data.k].people)} have gone back to work without a word, which is not the same as agreeing.`; } },
    },
    leave: (w, i) => { downTools(w, i.data.k, 24); vitalDrop(w, i.data.k, 32); for (const c of crewOf(w, i)) mood(w, c, 'Not even an answer', -7, 72, -6); return `You gave no answer, so ${VITAL[i.data.k].people} gave a demonstration. It lasted an hour, and everybody noticed.`; },
  },
  secession: {
    rest: 9, hours: 18,
    find: (w) => { if (w.t % HOUR || !chance(w, 0.12)) return null; const k = ['cargo'].filter((x) => stage(w, x) >= 3 && !w.wings[x].free && leader(w, x) && fit(leader(w, x))).sort((a, b) => w.wings[b].pride - w.wings[a].pride)[0]; return k ? { k, room: WING[k].rooms[0], chars: [leader(w, k).id, ...wingMembers(w, k).filter((c) => c.id !== leader(w, k).id).slice(0, 2).map((c) => c.id)] } : null; },
    gone: (w, i) => crewOf(w, i).length < 2,
    title: (w, i) => `Cargo has drawn a line on the floor`,
    text: (w, i) => { const c = byId(w, i.chars[0]); return `The line is yellow, and crosses the doorway. ${c.name}, whom they now call ${w.wings[i.data.k].title || 'the boss'}, has sent you a letter. It says that Cargo will go on doing its work, that it will decide how, and that visitors should knock. It is signed by all of them.`; },
    options: {
      free: { label: 'Accept it, and write back', hint: 'They run themselves. Happy and productive, and they keep a share.', odds: 1, act(w, i) { const g = w.wings[i.data.k]; g.free = true; for (const c of crewOf(w, i)) { mood(w, c, 'We answer to our own', 13, 168, 6); strain(c, -18); } w.authority = clamp(w.authority - 10, 0, 100); precedent(w, 'lenient', 'free' + i.data.k, `Cargo runs itself, and you let it.`, 3, 20); return `You wrote back, and enclosed a small flag. They have hung it up. Cargo is quiet, well run, and technically abroad.`; } },
      treaty: { label: 'Send somebody to negotiate a treaty', hint: 'Could bring them back round. Costs 15 food in gifts.', skills: ['Diplomacy', 'Negotiation', 'Cultural Diplomacy', 'Etiquette'], hard: 0.08, not: (w, i) => crewOf(w, i).map((c) => c.id), act(w, i, ok, c) { use(w, 'food', 15); const g = w.wings[i.data.k]; if (ok) { g.pride = Math.min(g.pride, 52); for (const o of crewOf(w, i)) { mood(w, o, 'Recognised, at last', 9, 120, 7); warm(o, c, 10); strain(o, -10); } hero(w, c, 'I signed a treaty'); return `${c.name} came back with a document in three languages, one of them invented. The line stays, but everybody is allowed to step over it.`; } g.pride = clamp(g.pride + 6, 0, 100); mood(w, c, 'Kept waiting in a corridor', -6, 40); return `${c.name} was kept waiting in the corridor for three hours, and then offered terms for the surrender of the rest of the ship.`; } },
      squeeze: { label: 'Cut off their dinners', hint: 'Hungry people give in, or stop pretending to be polite.', odds: 0.5, act(w, i, ok) { const l = crewOf(w, i), g = w.wings[i.data.k]; for (const c of l) { c.needs.hunger = Math.min(c.needs.hunger, 30); mood(w, c, 'Starved out', -10, 72, -9); strain(c, 9); } precedent(w, 'harsh', 'siege', `You laid siege to Cargo.`, 4, 16); if (ok) { g.pride *= 0.55; return `It took a day. ${byId(w, i.chars[0]).name} came out with the letter folded very small and asked what was for dinner.`; } use(w, 'food', 40); use(w, 'parts', 15); downTools(w, i.data.k, 40); return `They had been expecting it for weeks. They have more food in there than you do, and have started trading it.`; } },
      storm: { label: 'Send security through the door', hint: 'Ends it, or starts something much worse.', who: (w, i) => officer(w, crewOf(w, i).map((c) => c.id)), skills: ['Security', 'Command', 'Intimidation'], hard: 0.12, act(w, i, ok, c) { const l = crewOf(w, i), g = w.wings[i.data.k], b = byId(w, i.chars[0]); precedent(w, 'harsh', 'storm', `Security went through the door of Cargo.`, 5, 20); for (const o of l) { mood(w, o, 'They came through our door', -14, 168, -16); warm(o, c, -25); strain(o, 10); } if (ok) { g.pride *= 0.45; g.lead = null; if (b.status === 'ok') arrest(w, c, b, 'mutiny', `declaring Cargo independent`); return `${c.name} went through the door at shift change. ${b.name} is in the brig, and the yellow line has been scrubbed off. You can still see where it was.`; } injure(w, c, 14, 34, 'hit with a cargo hook'); for (const o of l.slice(0, 3)) injure(w, o, 4, 18, 'hurt holding the door'); g.pride = 95; downTools(w, i.data.k, 60); batter(w, i.room, 25); w.authority = clamp(w.authority - 14, 0, 100); return `They held the door. ${c.name} is hurt, the crew are singing in there, and by dinner everybody aboard knew the song.`; } },
    },
    leave: (w, i) => { const g = w.wings[i.data.k]; g.free = true; w.authority = clamp(w.authority - 8, 0, 100); return `You did not reply. They have taken that as a reply. Cargo is now a separate matter.`; },
  },
  rivalry: {
    rest: 6, hours: 12,
    find: (w) => { if (w.t % HOUR || w.labs.heat < 78 || !chance(w, 0.05)) return null; const of = (k) => wingMembers(w, 'science').filter((c) => sideOf(c) === k && fit(c)), a = of('bio'), b = of('chem'); return a.length && b.length ? { room: 'genlab', chars: [a[0].id, b[0].id] } : null; },
    gone: (w, i) => i.chars.some((id) => byId(w, id).status === 'dead'),
    title: () => 'The two laboratories are at war',
    text: (w, i) => { const [a, b] = i.chars.map((id) => byId(w, id)); return `Somebody in xenobiology swapped every label in the General Laboratory. Somebody in xenochemistry replied by dyeing the specimens’ water blue. ${a.name} and ${b.name} each have a diagram proving who started it. The score, if you are counting results, is ${w.labs.bio} to ${w.labs.chem}, with medicine claiming ${w.labs.med}. They are counting.`; },
    options: {
      joint: { label: 'Give them one project to share', hint: 'If it takes, both labs are better for it.', skills: ['Leadership', 'Diplomacy', 'Management', 'Teaching'], not: (w, i) => wingMembers(w, 'science').map((c) => c.id), act(w, i, ok, c) { const l = wingMembers(w, 'science'); if (ok) { w.labs.heat = 8; for (const a of l) { mood(w, a, 'Something worth doing together', 9, 96, 4); for (const b of l) warm(a, b, 14); } return `${c.name} put them all in one room with one problem and one kettle. They have not agreed on anything, and are having a wonderful time.`; } w.labs.heat = clamp(w.labs.heat + 10, 0, 100); setHazard(w, 'genlab', 'toxin', 32, 'The joint experiment has got out of its dish.', { why: 'Each lab thought the other had the lid.' }); return 'Both labs brought their own half of the experiment. The halves were not compatible, and are now in the air.'; } },
      prize: { label: 'Offer a prize for the best result', hint: 'They will work like never before, and check nothing.', odds: 1, act(w) { use(w, 'food', 20); for (const c of wingMembers(w, 'science')) { c.psych.motivation = Math.min(100, c.psych.motivation + 25); c.psych.boredom = 0; mood(w, c, 'There is a prize', 8, 96); } w.labs.heat = 90; w.labs.reckless = w.t + 5 * DAY; return 'There is a prize: twenty dinners and a paper crown. Neither lab has gone to bed. Several safety notices have been taken down to make room for charts.'; } },
      apart: { label: 'Put a wall between them', hint: 'Peace, and two very sulky laboratories.', odds: 1, act(w) { use(w, 'parts', 8); w.labs.heat = 20; for (const c of wingMembers(w, 'science')) mood(w, c, 'Kept apart like children', -5, 72, -3); w.wings.science.pride = clamp(w.wings.science.pride + 8, 0, 100); return 'There is a partition in the corridor now. Both sides have started decorating it.'; } },
    },
    leave: (w) => { w.labs.heat = clamp(w.labs.heat + 8, 0, 100); return 'You let the scientists sort it out scientifically. It is escalating, but there are controls.'; },
  },
});

// --- a holiday, and the thing in the middle of the floor --------------------------------------
const fest = (i) => FESTIVALS[i.data.fest], listed = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '');
const sore = (w, i) => [...new Set(minders(w, fest(i)).map((c) => c.species))], whose = (i) => (fest(i).host ? SPECIES[fest(i).host].plural.toLowerCase() : 'crew');
const people = (l) => listed(l.map((s) => SPECIES[s].plural.toLowerCase()));
const OPENINGS = [
  { title: 'There is a door in the Thaumic Chamber', text: 'It was not there yesterday. It is standing in the middle of the floor, with nothing behind it, and it is open by about the width of a hand. The Circle have been holding it shut since four this morning, and have run out of polite things to say to it.' },
  { title: 'Everybody has had the same dream', text: 'It was about the ship, seen from outside, by something that was looking for the way in. When the Circle woke up, the chalk on their floor had been rubbed out from below. They would like you to come, and they would like you not to run.' },
  { title: 'It is the wrong hour in the Thaumic Chamber', text: 'It is half past nine there. It has been half past nine for some time, and it is spreading along the corridor. Somebody went in to stop the clock, and can be seen quite clearly, with one hand up, not moving.' },
];
// When the quiet ones go wrong, they go wrong in every direction at once.
function comeThrough(w, i, bad) {
  const near = ['thaumic', 'scrying', 'grimoire', 'crystal', 'wardforge'].filter((r) => ROOM[r]), far = unsealed(Object.keys(ROOM)).filter((r) => !near.includes(r) && !w.rooms[r].hazard && !['reactor', 'bridge', 'hangar'].includes(r)), l = wingMembers(w, 'arcana'), why = 'What the Circle was keeping shut is open.', n = bad ? 4 : 2; show(w, 'unravel', 'thaumic');
  w.wards = bad ? 0 : Math.min(w.wards, 15); batter(w, 'thaumic', bad ? 60 : 30); setHazard(w, 'thaumic', 'haunt', bad ? 80 : 50, 'The middle of the Thaumic Chamber has come open.', { why });
  for (let k = 0; k < n && far.length; k++) { const r = far.splice(int(w, 0, far.length - 1), 1)[0]; show(w, 'unravel', r); if (bad && k === 0) setHazard(w, r, 'breach', 45, `Something has leaned on the ${ROOM[r].name} from outside, and the wall has given.`, { why }); else setHazard(w, r, 'haunt', 45, `The ${ROOM[r].name} has somebody else in it now.`, { why }); }
  for (const c of l) { strain(c, bad ? 35 : 18); mood(w, c, 'We let it in', -16, 168); if (bad && fit(c) && chance(w, 0.6)) injure(w, c, 18, 40, 'standing too close when it opened'); }
  for (const c of alive(w)) { strain(c, bad ? 14 : 7); think(w, c, 'The night the Circle broke', bad ? -12 : -7, 96); } if (bad) w.reactor.stability = Math.max(12, w.reactor.stability - 30); w.hull = Math.max(20, w.hull - (bad ? 14 : 5));
  const p = notice(w, 'supernatural', 'the Night the Circle Broke', 'thaumic', { quiet: true, strange: 1.8 }); for (const c of alive(w)) if (chance(w, 0.4)) expose(w, c, p, 14, 'They were there for it'); settleOmens(w, bad ? 15 : 30);
}
Object.assign(KINDS, {
  festival: {
    rest: 0, hours: 6,
    gone: (w, i) => !hosts(w, fest(i)).length || !!w.party?.fest,
    title: (w, i) => fest(i).name,
    text: (w, i) => {
      const f = fest(i), c = byId(w, i.chars[0]), s = sore(w, i), why = {}; for (const k of s) (why[minds(f, k)[1]] ||= []).push(SPECIES[k].plural.toLowerCase()); // those with the same complaint share a sentence
      const says = Object.entries(why).slice(0, 2).map(([t, l]) => `The ${l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]} have never cared for it: ${t.charAt(0).toLowerCase()}${t.slice(1)}`);
      return `${c.name} has come to ask about ${said(f)}. ${f.about} ${s.length ? `It will not suit everybody. ${says.join(' ')}` : 'Nobody aboard has anything against it.'}`;
    },
    options: {
      proper: { label: 'Make it a holiday for the whole ship', hint: (w, i) => `Costs ${Math.round(fest(i).food * (w.crew.length > 40 ? 1.7 : 1))} food. ${sore(w, i).length ? `The ${whose(i)} will be delighted, and the ${people(sore(w, i))} will not.` : 'Good for everybody.'}`, odds: 1, act(w, i) { celebrate(w, i.data.fest, i.chars[0], 'proper'); return `You have made it official. ${fest(i).name} will be kept in the ${ROOM[w.party.room].name}, by everybody, whether they like it or not.`; } },
      explain: { when: (w, i) => sore(w, i).length > 0, label: 'Have it explained to the others first', hint: 'If it goes well, hardly anybody is offended. If not, they are offended in detail.', skills: ['Cultural Diplomacy', 'Diplomacy', 'Etiquette', 'Performance', 'Teaching'], act(w, i, ok, c) {
        const f = fest(i); celebrate(w, i.data.fest, i.chars[0], 'plain', ok ? 0.2 : 1.35); if (!ok) return `${c.name} gave a talk, with pictures. The ${people(sore(w, i))} now know exactly what is meant by every part of it.`;
        hero(w, c, 'They understood it, in the end'); for (const o of minders(w, f)) { think(w, o, 'Somebody asked us first', 4, 48); warm(o, c, 6); for (const h of hosts(w, f)) warm(o, h, 3); } return `${c.name} went round beforehand and explained what it is for. It is still not to everybody’s taste, but it is no longer an insult.`; } },
      plain: { label: 'Let them get on with it', hint: (w, i) => `Costs ${Math.round(fest(i).food * 0.4 * (w.crew.length > 40 ? 1.7 : 1))} food. Not official, and not hidden.`, odds: 1, act(w, i) { celebrate(w, i.data.fest, i.chars[0], 'plain'); return `You said that you did not see why not. ${fest(i).name} has started in the ${ROOM[w.party.room].name}.`; } },
      quiet: { when: (w, i) => !!fest(i).host, label: 'Ask them to keep it among themselves', hint: 'Hardly anybody will mind. They will notice that they were asked.', odds: 1, act(w, i) { celebrate(w, i.data.fest, i.chars[0], 'quiet'); return `They have closed the door, and put a coat along the bottom of it. You can only hear it if you know that it is there.`; } },
      forbid: { label: 'Not this year', hint: (w, i) => (fest(i).host ? `The ${whose(i)} will take it personally, because it is personal.` : 'There is too much to do. Nobody will be pleased.'), odds: 1, act(w, i) { const f = fest(i); refuseDay(w, i.data.fest); if (f.host) precedent(w, 'harsh', 'fest' + f.host, `You forbade ${said(f)}.`, 2.5, 14); w.authority = clamp(w.authority + 1, 0, 100); return `There will be no ${f.name.replace(/^The /, '')} this year. ${f.host ? `${byId(w, i.chars[0]).name} thanked you for your time, and has taken the decorations down very slowly.` : 'It has been a quiet afternoon.'}`; } },
    },
    leave: (w, i) => { celebrate(w, i.data.fest, i.chars[0], 'plain'); return `You had not said no, so they have started.`; },
  },
  unravel: {
    rest: 0, hours: 4,
    gone: (w, i) => w.wings.arcana.omens < 60,
    title: (w, i) => OPENINGS[i.data.how].title, text: (w, i) => OPENINGS[i.data.how].text,
    options: {
      unpick: { label: 'Undo it carefully, in the right order', hint: 'The proper way. It needs somebody very good.', skills: ['Countermagic', 'Warding', 'Barrier Weaving'], hard: 0.18, act(w, i, ok, c) { if (!ok) { injure(w, c, 15, 35, 'burned in a colour that has no name'); strain(c, 25); comeThrough(w, i, false); return `${c.name} got as far as the last knot. Some of it has come through, and ${first(c)} will not be able to use that hand for a while.`; } settleOmens(w, 5); w.wards = clamp(w.wards + 25, 0, 100); show(w, 'halo', 'thaumic'); hero(w, c, 'I put it back'); for (const o of wingMembers(w, 'arcana')) { mood(w, o, 'It is shut', 12, 96, 5); strain(o, -20); } return `It took ${c.name} six hours, and at no point did they breathe out. It is shut. There is a very small, very ordinary cupboard standing there now, and nobody is to open it.`; } },
      talk: { label: 'Send somebody in to ask it to leave', hint: 'It has manners. It may keep something.', skills: ['Diplomacy', 'Astral Projection', 'Empathy', 'Summoning'], hard: 0.14, act(w, i, ok, c) { if (!ok) { c.psych.stress = 100; mood(w, c, 'It knew my name', -22, 240); comeThrough(w, i, false); return `It was very interested in ${c.name}, and then in everybody else.`; } settleOmens(w, 12); hero(w, c, 'We came to an arrangement'); c.needs.rest = Math.min(c.needs.rest, 20); show(w, 'halo', 'thaumic'); return `${c.name} was in there for ten minutes, and has come out with a beard, or a longer one. It has agreed to go. It asked for a song, and nobody aboard can remember which one is missing.`; } },
      burn: { label: 'Seal the chamber and open it to space', hint: 'It works. The chamber is wrecked, the wards go with it, and the Circle will grieve.', odds: 1, act(w, i) { batter(w, 'thaumic', 85); w.rooms.thaumic.dirt = 100; w.wards = Math.min(w.wards, 10); use(w, 'oxygen', 12, 'Venting'); show(w, 'vent', 'thaumic'); settleOmens(w, 0); for (const c of alive(w)) if (c.room === 'thaumic') injure(w, c, 8, 20, 'getting out of the chamber'); for (const c of wingMembers(w, 'arcana')) { mood(w, c, 'Two hundred years of work, out of the window', -18, 200, -12); strain(c, 12); } precedent(w, 'harsh', 'chamber', 'You threw the Thaumic Chamber into space.', 3, 16); return 'The doors were shut, and the outer wall was opened. Everything in the chamber left, including the part that had only just arrived. There is nothing in there now, and it is only nothing.'; } },
      clear: { label: 'Get everybody out, and let it happen', hint: 'Nobody will be standing near it. It will not stay in there.', odds: 1, act(w, i) { comeThrough(w, i, false); for (const c of wingMembers(w, 'arcana')) strain(c, -8); return 'That end of the ship was empty when it opened. It looked round, and then it went to find where everybody had gone.'; } },
    },
    leave: (w, i) => { comeThrough(w, i, true); return 'Nobody told them what to do, and they held it for as long as they could. It has come open all the way. It is in the walls, it is in the lights, and it has asked for you by name.'; },
  },
});

// --- running them ---------------------------------------------------------
const val = (x, w, i) => (typeof x === 'function' ? x(w, i) : x);
// Kinds that belong to one sort of ship only: see hires.js.
// Help from another department altogether: chemistry for a ghost, and a clown for nearly anything.
const janitor = (w, i) => alive(w).filter((c) => isClown(c) && fit(c) && !i.chars.includes(c.id)).sort((a, b) => skill(b, 'Performance') - skill(a, 'Performance'))[0], often = (w, i) => i.id % 2 === 0, silly = { who: janitor, when: often, skills: ['Performance', 'Acrobatics'], hard: -0.32 };
Object.assign(KINDS.haunt.options, {
  argon: { label: 'Pump argon into the room', hint: 'Nobody knows why it works on spirits. Uses 6 argon.', skills: ['Gaseous Chemistry', 'Chemistry', 'Chemical Engineering'], when: (w) => w.res.argon >= 6, act(w, i, ok, c) {
    use(w, 'argon', 6); if (!ok) { strain(c, 8); return `The room is full of argon, and so is the thing in it. It has a very deep voice now. ${c.name} has opened a door.`; }
    clear(w, i.room); hero(w, c, 'I got rid of a ghost with chemistry'); return `It sneezed, thinned out, and went. ${c.name} has written it up, and has been asked by three journals to stop writing to them.`; } },
  clown: { ...silly, label: 'Send the janitor in to be funny at it', hint: 'There is no reason to think that this will work.', act(w, i, ok, c) {
    if (!ok) { strain(c, 14); return `It did not laugh. ${c.name} came out backwards, still holding the balloon.`; }
    clear(w, i.room); hero(w, c, 'I made it laugh'); for (const o of alive(w)) think(w, o, 'The janitor made a ghost laugh', 6, 40); return `There was a long silence, and then something in there laughed, until it came apart. ${c.name} has mopped up.`; } },
});
Object.assign(KINDS.breach.options, { foam: { label: 'Fill the gap with argon foam', hint: 'It sets like stone in the cold. Uses 8 argon.', skills: ['Gaseous Chemistry', 'Chemical Engineering', 'Metallurgy'], when: (w) => w.res.argon >= 8, act(w, i, ok, c) {
  use(w, 'argon', 8); if (!ok) { injure(w, c, 6, 16, 'frostbitten by argon foam'); return `It set too soon, and mostly on ${c.name}. The hole is smaller than it was.`; }
  clear(w, i.room); hero(w, c, 'My foam held'); return `${c.name} filled the hole with foam. It set in a second. There is a lump on the outside of the hull now, and it looks a little like ${c.name}.`; } } });
Object.assign(KINDS.fight.options, { clown: { ...silly, label: 'Send the janitor to walk between them with a ladder', hint: 'A long ladder. They will turn round when they are called.', act(w, i, ok, c) {
  const [a, b] = i.chars.map((id) => byId(w, id)); if (!ok) { warm(a, c, -12); warm(b, c, -12); return `The ladder hit both of them. They have stopped fighting each other, and have gone to find ${c.name}.`; }
  for (const [x, y] of [[a, b], [b, a]]) { warm(x, y, 26); warm(x, c, 10); strain(x, -16); } hero(w, c, 'I stopped a fight with a ladder'); return `${c.name} was called from the left, and then from the right, and then from the left. ${a.name} and ${b.name} were laughing too hard to go on.`; } } });
Object.assign(KINDS.strained.options, { clown: { ...silly, label: 'Send the janitor to cheer them up', hint: 'It works on more people than you would think.', act(w, i, ok, c) {
  const o = byId(w, i.chars[0]); if (!ok) { strain(o, 8); warm(o, c, -8); return `${o.name} watched the whole act without moving, and then asked ${c.name} to leave.`; }
  strain(o, -34); warm(o, c, 18); mood(w, o, 'I laughed until it hurt', 12, 60, 4); hero(w, c, 'I cheered somebody up'); return `It was the third balloon. ${o.name} laughed, and then cried, and then slept for eleven hours. ${c.name} sat outside the door, keeping it quiet, which nobody had seen before.`; } } });

export const teach = (more) => Object.assign(KINDS, more);
export const openIncident = (w) => w.incidents.find((i) => !i.result);
export const optionFor = (w, i, key) => i.options.find((o) => o.key === key);

function prepare(w, i, key) {
  const d = KINDS[i.kind].options[key]; if (d.when && !d.when(w, i)) return null;
  const o = { key, label: val(d.label, w, i), hint: val(d.hint, w, i), odds: d.odds == null ? null : val(d.odds, w, i) };
  if (!d.skills) return o;
  let e; const skills = val(d.skills, w, i);
  if (d.who) { const c = d.who(w, i); if (!c || !fit(c)) return null; e = skills.map((s) => ({ who: c.id, skill: s, level: skill(c, s) })).sort((a, b) => b.level - a.level)[0]; } else e = expert(w, skills, d.not ? d.not(w, i) : []);
  return e && { ...o, ...e, odds: clamp(0.2 + e.level * 0.042 - (val(d.hard, w, i) || 0), 0.1, 0.95) };
}
const prepareAll = (w, i) => Object.keys(KINDS[i.kind].options).map((k) => prepare(w, i, k)).filter(Boolean);

function open(w, kind, { room = null, chars = [], ...data }) {
  const k = KINDS[kind], i = { id: w.nextId++, kind, t: w.t, until: w.t + k.hours * HOUR, room, chars: [...new Set(chars)], data, title: '', text: '', options: [], choice: null, result: null };
  if (k.gone(w, i)) return null;
  k.begin?.(w, i);
  i.title = k.title(w, i); i.text = k.text(w, i); i.options = prepareAll(w, i);
  w.incidents.push(i); if (w.incidents.length > 20) w.incidents.shift();
  w.lastAlert[kind] = w.t; w.nextAlert = w.t + Math.round(range(w, 34, 70) * HOUR);
  log(w, 'command', `The crew need a decision. ${i.title}.`, { chars: i.chars, room, sev: 3 });
  return i;
}
const rested = (w, kind) => w.t - (w.lastAlert[kind] ?? -1e9) >= (KINDS[kind].rest ?? 3) * DAY;
// Other systems report moments worth a ruling. Most pass unremarked, because alerts are rare.
export function raise(w, kind, data) { if (w.t >= w.nextAlert && rested(w, kind) && !openIncident(w)) open(w, kind, data); }

function close(w, i, result, choice = null) {
  KINDS[i.kind].end?.(w, i); i.result = result; i.choice = choice; i.closed = w.t;
  log(w, 'command', result, { chars: i.chars, room: i.room, sev: 3, mine: !!choice, why: choice ? `You chose: ${choice}.` : '' });
}
export function answer(w, id, key) {
  const i = w.incidents.find((x) => x.id === +id); if (!i || i.result) return;
  const k = KINDS[i.kind]; if (k.gone(w, i)) return close(w, i, 'Events settled the matter before your answer arrived.');
  refresh(w, i); const o = optionFor(w, i, key); if (!o) return;
  close(w, i, k.options[key].act(w, i, o.odds == null || chance(w, o.odds), o.who == null ? null : byId(w, o.who)), o.label);
}
// Keep the named people as they were read, unless one can no longer go.
function refresh(w, i) { if (i.options.some((o) => o.who != null && !fit(byId(w, o.who)))) i.options = Object.keys(KINDS[i.kind].options).map((k) => { const o = optionFor(w, i, k); return o && (o.who == null || fit(byId(w, o.who))) ? o : prepare(w, i, k); }).filter(Boolean); }

export function incidentsStep(w) { // every 5 minutes
  for (const m of w.movements) if (m.strike && m.type !== 'grievance' && w.t > m.strikeEnds) { m.strike = false; log(w, 'belief', `${m.name} has gone back to work.`, { sev: 2, why: 'Refusing orders turned out to be tiring.' }); }
  const i = openIncident(w);
  if (i) { if (KINDS[i.kind].gone(w, i)) close(w, i, 'It settled itself before you needed to decide.'); else if (w.t >= i.until) close(w, i, KINDS[i.kind].leave(w, i)); else refresh(w, i); return; }
  const due = w.followups.findIndex((f) => w.t >= f.at);
  if (due >= 0) { const [f] = w.followups.splice(due, 1); if (open(w, f.kind, f.data)) return; }
  if (w.t < w.nextAlert) return;
  for (const kind in KINDS) { if (!rested(w, kind)) continue; const data = KINDS[kind].find?.(w); if (data && open(w, kind, data)) return; }
}
export const incidentState = () => ({ incidents: [], followups: [], lastAlert: {}, nextAlert: 360 + 20 * HOUR });
