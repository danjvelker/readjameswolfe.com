// Movements: what happens when private awe finds a second person. They are founded
// by individuals, shaped by their founder's temperament, spread by conversation,
// and change what members will and won't do. The same machinery carries grievances.
import { CULT, TENETS, MOVEMENT_NAMES, SCHISM_NAMES, REVELATIONS } from '../data/beliefs.js?v=da99e6ce42';
import { ROOM, shut } from './map.js?v=da99e6ce42';
import { skill } from './crew.js?v=da99e6ce42';
import { susceptibility, skepticism, topReason, notice, expose } from './phenomena.js?v=da99e6ce42';
import { manifest } from './work.js?v=da99e6ce42';
import { use } from './systems.js?v=da99e6ce42';
import { fx } from './decide.js?v=da99e6ce42';
import { reputation } from './strain.js?v=da99e6ce42';
import { clamp, rnd, chance, pick, shuffle, log, remember, think, alive, byId, cap, DAY } from './util.js?v=da99e6ce42';

export const members = (w, m, at = 35) => alive(w).filter((c) => (c.conv[m.id] || 0) >= at);
export const active = (w) => w.movements.filter((m) => !m.ended);
const short = (s) => s.split(',')[0];
const strip = (s) => cap(short(s).replace(/^(the|a) /i, ''));
const nameFrom = (t, s) => t.replace('of {s}', 'of ' + short(s).replace(/^The /, 'the ')).replace('{s}', strip(s));
export const standing = (n, type) => type === 'grievance' ? (n >= 6 ? 'labour movement' : 'grumbling faction') : n >= 10 ? 'religion' : n >= 6 ? 'cult' : n >= 3 ? 'circle' : 'private conviction';

function chooseTenets(w, c, type) {
  const d = c.drives, want = { sociability: d.sociability, diligence: d.diligence, lazy: 1 - d.diligence, ambition: d.ambition, suspicion: d.suspicion, kindness: d.kindness, greed: d.greed };
  const special = shuffle(w, Object.keys(TENETS).filter((k) => TENETS[k].for !== '*' && TENETS[k].for.includes(type)));
  // The founder's strongest temperament becomes doctrine.
  const general = Object.keys(TENETS).filter((k) => TENETS[k].want).sort((a, b) => want[TENETS[b].want] + rnd(w) * 0.3 - want[TENETS[a].want] - rnd(w) * 0.3);
  return ['vigil', ...special.slice(0, 1), ...general.slice(0, 2)];
}
function found(w, c, p, parent = null) {
  const names = [...MOVEMENT_NAMES['*'], ...(MOVEMENT_NAMES[p.type] || []), ...(MOVEMENT_NAMES[p.type] || [])], taken = new Set(w.movements.map((m) => m.name));
  let name = parent ? pick(w, SCHISM_NAMES).replace('{s}', parent.name.replace(/^The /, '')) : nameFrom(pick(w, names), p.name);
  if (taken.has(name)) name = `${name} of ${c.name.split(' ')[0]}`;
  const tenets = chooseTenets(w, c, p.type);
  const place = tenets.includes('secrecy') ? 'storage' : ['astronomical', 'nuclear'].includes(p.type) ? 'observation' : p.type === 'dish' ? 'mess' : ['specimen', 'plant', 'machine'].includes(p.type) ? p.room : pick(w, ['thaumic', 'observation', 'cargo', 'archive']);
  const m = { id: w.nextId++, name, type: p.type, subject: p.id, subjectName: p.name, founder: c.id, tenets, hour: pick(w, [300, 720, 1140, 1230, 1320]), room: ROOM[place] && !shut(place) ? place : 'common', born: w.t, ended: null, peak: 1, stage: 'private conviction', revelation: pick(w, REVELATIONS[p.type]), rituals: 0, parent: parent?.id ?? null, strike: false };
  w.movements.push(m);
  c.conv[m.id] = 75; if (parent) c.conv[parent.id] = 0;
  c.needs.fulfillment = Math.min(100, c.needs.fulfillment + 30); think(w, c, 'Purpose', 10, 120);
  remember(w, c, `Founded ${m.name}.`, 12);
  const why = parent ? `${c.name} believes ${byId(w, parent.founder).name} has lost the way.` : `${c.name} has been drawn to ${p.name} for some time; ${topReason(c, p.type)}.`;
  log(w, 'belief', parent ? `${c.name} has broken with ${parent.name} to found ${m.name}.` : `${c.name} has founded ${m.name}. “${m.revelation}”`, { chars: [c.id], room: c.room, sev: 3, fx: 'halo', why });
  if (p.type === 'person') { const o = byId(w, p.person); if (o.status !== 'dead') { remember(w, o, `Discovered they are the subject of ${m.name}.`, o.drives.ambition > 0.6 ? 10 : -8); if (o.drives.ambition > 0.6) o.conv[m.id] = 60; } }
  return m;
}
// A crowd can tip somebody into founding something, or hand them what already exists.
export function seed(w, c, p) { const m = active(w).find((x) => x.subject === p.id); if (m || c.status !== 'ok' || movementsOf(w) >= 5 || Object.values(c.conv).some((v) => v > 35)) return m; return found(w, c, p); }
const movementsOf = (w) => active(w).filter((m) => m.type !== 'grievance').length;
export const tenetText = (w, m, k) => cap(TENETS[k].text.replace('{subject}', m.subjectName).replace('{founder}', byId(w, m.founder).name));

// One person talks to another about what they believe. Returns mutual affinity shift.
export function converse(w, a, b, m) {
  if (!m) return b.drives.credulity > 0.6 ? 1 : -0.6;
  if (m.type === 'grievance') { spreadGrievance(w, a, b); return 0; }
  const conv = b.conv[m.id] || 0;
  if (conv > 35) { a.conv[m.id] = Math.min(100, a.conv[m.id] + 1.5); b.conv[m.id] = Math.min(100, conv + 1.5); return 2.5; }
  return persuade(w, a, b, m, 1);
}
// The bigger a movement gets, the more of those left have already made up their minds.
const reach = (w, m) => clamp(1.1 - (members(w, m).length / alive(w).length) * 3, 0.03, 1);
function persuade(w, a, b, m, force) {
  if (m.type === 'person' && w.phenomena.find((p) => p.id === m.subject)?.person === b.id && b.drives.ambition < 0.6) return -2;
  const rival = active(w).some((o) => o !== m && (b.conv[o.id] || 0) > 40), before = b.conv[m.id] || 0;
  const pull = (6 + (skill(a, 'Persuasion') + skill(a, 'Performance')) * 0.35 + a.rel[b.id].aff * 0.02 + b.rel[a.id].aff * 0.1) * susceptibility(b, m.type) * force * (rival ? 0.3 : 1) * reach(w, m);
  if (pull < 2.2 || chance(w, skepticism(b, m.type) * 0.7)) {
    if (b.drives.suspicion > 0.6 && chance(w, 0.12)) log(w, 'belief', `${b.name} told ${a.name} exactly what they think of ${m.name}.`, { chars: [b.id, a.id], room: a.room, key: 'scoff' + b.id, cool: DAY, why: 'Suspicious by temperament, and unconverted.' });
    return -2.4;
  }
  b.conv[m.id] = Math.min(100, before + pull);
  const p = w.phenomena.find((x) => x.id === m.subject); if (p) b.awe[p.id] = Math.min(100, (b.awe[p.id] || 0) + pull * 0.6);
  if (before < 35 && b.conv[m.id] >= 35) {
    remember(w, b, `Joined ${m.name}.`, 6); think(w, b, 'Belonging', 6, 96);
    log(w, 'belief', `${b.name} has joined ${m.name}.`, { chars: [b.id, a.id], room: b.room, sev: 2, why: `${a.name} persuaded them; ${topReason(b, m.type)}.` });
  }
  return 1.2;
}

export function preachTo(w, c, a) {
  const m = w.movements.find((x) => x.id === a.movement); if (!m || m.ended) return;
  const crowd = alive(w).filter((o) => o !== c && o.room === c.room && o.act?.phase === 'do');
  for (const o of crowd) if ((o.conv[m.id] || 0) < 35) o.rel[c.id].aff = clamp(o.rel[c.id].aff + persuade(w, c, o, m, 1.1), -100, 100);
  if (crowd.length) log(w, 'belief', `${c.name} preached for ${m.name} to ${crowd.length} ${crowd.length > 1 ? 'people' : 'person'} in the ${ROOM[c.room].name}.`, { chars: [c.id], room: c.room, key: 'preach' + m.id, cool: 720, why: TENETS.proselytise.text });
}

// Each attendee finishes individually; the first one home resolves the rite.
export function finishRitual(w, c, a) {
  const m = w.movements.find((x) => x.id === a.movement); if (!m || m.ended) return;
  const day = Math.floor((w.t - m.hour) / DAY);
  c.lastRitual = day;
  c.conv[m.id] = clamp((c.conv[m.id] || 0) + 5, 0, 100); c.psych.stress = Math.max(0, c.psych.stress - 14); think(w, c, `Attended ${m.name}`, 6, 20);
  if (m.lastRite === day) return;
  const there = alive(w).filter((o) => o === c || (o.act?.kind === 'ritual' && o.act.movement === m.id && o.act.phase === 'do'));
  if (there.length < 2) return;
  m.lastRite = day; m.rituals++;
  for (const x of there) for (const y of there) if (x !== y) { x.rel[y.id].aff = Math.min(100, x.rel[y.id].aff + 4); x.rel[y.id].fam = Math.min(100, x.rel[y.id].fam + 5); }
  log(w, 'belief', `${there.length} members of ${m.name} gathered in the ${ROOM[m.room].name}.`, { chars: there.map((x) => x.id), room: m.room, key: 'rite' + m.id, cool: 2000, why: `They meet every day at ${String(Math.floor(m.hour / 60)).padStart(2, '0')}:${String(m.hour % 60).padStart(2, '0')}.` });
  if (fx(m, 'tithe')) { const k = use(w, 'food', there.length * 2); log(w, 'belief', `${m.name} has offered up ${Math.round(k)} units of the ship's food.`, { room: m.room, sev: 2, key: 'tithe' + m.id, cool: 2880, chars: there.map((x) => x.id), why: TENETS.tithe.text }); }
  if (fx(m, 'devotion') || fx(m, 'handsoff')) { const p = w.phenomena.find((x) => x.id === m.subject), e = p?.equip != null && w.equip[p.equip]; if (e && fx(m, 'devotion')) e.cond = Math.min(100, e.cond + 4); }
  if (fx(m, 'feed') && w.reactor.online) { w.reactor.stability = Math.max(0, w.reactor.stability - 7 - there.length); log(w, 'ship', `After ${m.name} met, somebody turned the reactor up.`, { room: 'reactor', sev: 2, key: 'feed' + m.id, cool: 2880, why: TENETS.feed.text.replace('{subject}', m.subjectName) }); }
  for (const o of alive(w)) if (o.room === m.room && !there.includes(o)) { const p = w.phenomena.find((x) => x.id === m.subject); expose(w, o, p, 6, `They watched ${m.name} at worship`); }
  // Sincere ritual on a ship with thin wards has consequences.
  const power = there.reduce((s, x) => s + (skill(x, 'Ritualism') + skill(x, 'Spellcraft') + skill(x, 'Summoning')) * 0.5 + (x.conv[m.id] || 0) * 0.05, 0);
  if (chance(w, power * 0.0007 * (1.5 - w.wards / 100))) {
    const lead = byId(w, m.founder);
    if (chance(w, 0.45)) { for (const x of there) { x.needs.health = 100; x.psych.stress = 0; x.conv[m.id] = 100; } log(w, 'odd', `Everyone at the ${m.name} gathering was healed, all at once, of everything.`, { chars: there.map((x) => x.id), room: m.room, sev: 3, why: `Combined ritual skill, sincere belief and wards at ${Math.round(w.wards)}%.` }); if (lead.status !== 'dead') { const p = notice(w, 'person', lead.name, null, { person: lead.id, quiet: true, strange: 1.6 }); for (const x of there) expose(w, x, p, 25, 'A miracle'); } } else manifest(w, lead.status === 'dead' ? null : lead, m.room, `The rites of ${m.name} were more effective than expected; wards stood at ${Math.round(w.wards)}%.`);
  }
}

// --- grievances ---------------------------------------------------------
const GRIEVANCES = [
  ['shift', (w) => w.policy.shift === 'long', 'The Eight-Hour League', 'Nobody should work twelve hours for a planet they will never see.'],
  ['rations', (w) => w.policy.rations === 'tight', 'The Full Bowl Committee', 'Count the commander’s portions. Go on. Count them.'],
  ['curfew', (w) => w.policy.curfew === 'on', 'The Midnight Society', 'There is no night in space. Therefore there is no curfew.'],
  ['worship', (w) => w.policy.worship === 'banned', 'The Freedom of Assembly Assembly', 'You cannot ban a gathering. We held a meeting about it.'],
  ['food', (w) => w.res.food < 15 && w.res.meals < 5, 'The Empty Plate Front', 'Someone is responsible for lunch.'],
  ['spent', (w) => w.fedup && w.t - w.fedup < 5 * DAY, 'The Tired and Fed Up', 'We are not machines. The machines get maintained.'],
  ['fear', (w) => reputation(w, 'harsh') > 8, 'The Committee of the Locked Door', 'One of us is always in the brig. Ask yourself who is next.'],
  ['air', (w) => w.res.oxygen < 60, 'Breathers United', 'Air is not a privilege.'],
];
export function spreadGrievance(w, a, b) {
  for (const m of active(w)) if (m.type === 'grievance' && (a.conv[m.id] || 0) > 30) {
    const before = b.conv[m.id] || 0;
    const other = active(w).some((o) => o !== m && o.type === 'grievance' && (b.conv[o.id] || 0) > 40) ? 0.35 : 1; // one cause at a time
    b.conv[m.id] = clamp(before + other * Math.max(0, (60 - b.psych.loyalty) * 0.12 + (55 - b.psych.morale) * 0.15 + b.rel[a.id].aff * 0.05 + 3), 0, 100);
    if (before < 35 && b.conv[m.id] >= 35) log(w, 'belief', `${b.name} has signed up with ${m.name}.`, { chars: [b.id, a.id], room: b.room, why: `Loyalty ${Math.round(b.psych.loyalty)}%, morale ${Math.round(b.psych.morale)}%, and ${a.name} was persuasive.` });
  }
}
function grievancesHour(w) {
  for (const [cause, holds, name, slogan] of GRIEVANCES) {
    const m = active(w).find((x) => x.cause === cause);
    if (m) {
      if (!holds(w)) { m.ended = w.t; m.strike = false; log(w, 'belief', `${m.name} has disbanded, victorious.`, { sev: 2, why: 'The thing they were angry about has changed.' }); for (const c of members(w, m)) { think(w, c, 'We won', 8, 48); c.psych.loyalty = Math.min(100, c.psych.loyalty + 4); } continue; }
      const mem = members(w, m), mean = mem.reduce((s, c) => s + c.psych.loyalty, 0) / (mem.length || 1);
      if (!m.strike && mem.length >= 6 && mean < 52 && chance(w, 0.06)) { m.strike = true; m.strikeEnds = w.t + DAY; log(w, 'belief', `${m.name} has called a strike.`, { chars: mem.map((c) => c.id), sev: 3, why: slogan }); }
      if (m.strike && w.t > m.strikeEnds) { m.strike = false; log(w, 'belief', `The ${m.name.replace(/^The /, '')} strike has petered out.`, { sev: 2 }); }
    } else if (holds(w)) {
      const c = alive(w).filter((x) => x.psych.morale < 52 && x.psych.loyalty < 62 && !active(w).some((o) => o.type === 'grievance' && x.conv[o.id] > 35)).sort((a, b) => b.drives.ambition + b.drives.impulse - a.drives.ambition - a.drives.impulse)[0];
      if (c && chance(w, 0.03 + c.drives.ambition * 0.04)) {
        const n = { id: w.nextId++, name: w.movements.some((x) => x.name === name) ? `${name} (Again)` : name, type: 'grievance', cause, subject: null, subjectName: 'conditions aboard', founder: c.id, tenets: ['proselytise', 'founder'], hour: 1200, room: 'common', born: w.t, ended: null, peak: 1, stage: 'grumbling faction', revelation: slogan, rituals: 0, strike: false };
        w.movements.push(n); c.conv[n.id] = 80;
        log(w, 'belief', `${c.name} has organised ${n.name}. “${slogan}”`, { chars: [c.id], sev: 3, why: `Morale ${Math.round(c.psych.morale)}%, loyalty ${Math.round(c.psych.loyalty)}%, and a policy to be angry about.` });
      }
    }
  }
}

export function beliefsHour(w) {
  grievancesHour(w);
  const live = active(w).filter((m) => m.type !== 'grievance');
  for (const c of alive(w)) {
    for (const id in c.conv) {
      const m = w.movements.find((x) => x.id == id);
      if (!m || m.ended) { delete c.conv[id]; continue; }
      const before = c.conv[id]; c.conv[id] -= 0.1 + skepticism(c, m.type) * 0.3;
      if (before >= 35 && c.conv[id] < 35 && m.founder !== c.id) log(w, 'belief', `${c.name} has quietly left ${m.name}.`, { chars: [c.id], why: 'Conviction fades without company.' });
      if (c.conv[id] <= 0) delete c.conv[id];
    }
    const best = Object.keys(c.awe).filter((k) => CULT[w.phenomena.find((x) => x.id == k)?.type]).sort((a, b) => c.awe[b] - c.awe[a])[0];
    if (!best || c.awe[best] < 66 || c.act?.kind === 'sleep') continue;
    const p = w.phenomena.find((x) => x.id == best); if (!p) continue;
    const same = live.find((m) => m.subject === p.id);
    if (same) { if ((c.conv[same.id] || 0) < 35 && chance(w, 0.05 * reach(w, same))) { c.conv[same.id] = 45; log(w, 'belief', `${c.name} has sought out ${same.name}.`, { chars: [c.id], sev: 2, why: `They were already fascinated by ${p.name}.` }); } continue; }
    if (Object.values(c.conv).some((v) => v > 35) || live.length >= 5) continue;
    const pious = c.interests.some((i) => i.id === 'theology') ? 0.05 : 0;
    if (chance(w, (0.008 + c.drives.credulity * 0.05 + c.drives.ambition * 0.02 + pious + (c.occ === 'reactortech' && p.type === 'nuclear' ? 0.035 : 0)) * CULT[p.type] * (1 + reputation(w, 'lenient') * 0.06))) live.push(found(w, c, p));
  }
  for (const m of active(w)) {
    const mem = members(w, m); m.peak = Math.max(m.peak, mem.length);
    if (!mem.length) { m.ended = w.t; m.strike = false; log(w, 'belief', `${m.name} is no more.`, { sev: 2, why: 'Nobody believes it any longer.' }); continue; }
    const st = standing(mem.length, m.type);
    if (st !== m.stage) {
      const grew = mem.length > (m.lastCount || 1); m.stage = st;
      if (grew && mem.length >= 3) log(w, 'belief', `${m.name} now has ${mem.length} members. It is hard to call it anything but a ${st}.`, { chars: mem.map((c) => c.id), sev: 3, key: 'stage' + m.id + st, cool: 4320 });
    }
    m.lastCount = mem.length;
    if (m.type === 'grievance') continue;
    if (byId(w, m.founder).status === 'dead') { const heir = mem.sort((a, b) => b.conv[m.id] + b.drives.ambition * 30 - a.conv[m.id] - a.drives.ambition * 30)[0]; m.founder = heir.id; log(w, 'belief', `${heir.name} now leads ${m.name}.`, { chars: [heir.id], sev: 2, why: 'The founder is dead, which has done wonders for attendance.' }); for (const c of mem) c.conv[m.id] = Math.min(100, c.conv[m.id] + 15); }
    if (mem.length >= 5) {
      const heretic = mem.find((c) => c.id !== m.founder && c.conv[m.id] > 55 && c.rel[m.founder].aff < -5 && c.drives.ambition + c.drives.suspicion > 0.95);
      const p = w.phenomena.find((x) => x.id === m.subject);
      if (heretic && p && live.length < 6 && chance(w, 0.03)) { const n = found(w, heretic, p, m); for (const c of mem) if (c !== heretic && c.id !== m.founder && c.rel[heretic.id].aff > c.rel[m.founder].aff && chance(w, 0.6)) { c.conv[n.id] = c.conv[m.id]; c.conv[m.id] = 0; } }
    }
    // Zealots occasionally act without being asked.
    const p = w.phenomena.find((x) => x.id === m.subject);
    if (p?.type === 'supernatural' && mem.length >= 4 && chance(w, 0.004)) { w.wards = Math.max(0, w.wards - 40); log(w, 'belief', `Somebody from ${m.name} has scratched out the wards.`, { sev: 3, room: 'thaumic', why: 'They want it to open again.' }); }
    if (p?.type === 'machine' && fx(m, 'handsoff') && w.equip[p.equip]?.broken && chance(w, 0.05)) log(w, 'belief', `Members of ${m.name} are standing guard over ${p.name}, which is still broken.`, { chars: mem.map((c) => c.id), room: p.room, sev: 2, key: 'guard' + m.id, cool: 2880, why: tenetText(w, m, 'handsoff') });
  }
}
