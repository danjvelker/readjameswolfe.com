// Growing up, and growing into something. Rarity and level are on the person: c.rarity, c.level, c.xp.
//   young    they are a teenager, and stay one
//   fields   the callings that they have made their own, by occupation
//   tally    minutes of practice at each skill since their last level
//   bent     what they seem likely to become, while they have no calling yet
//   mentor   whom you have asked an apprentice to follow, if you have
import { RARITIES, RARITY_IDS, STEP, TOP, ROLE, YOUNG, TEENS, HELP } from '../data/ranks.js?v=69adc47630';
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { ROOM, shut, stead } from './map.js?v=69adc47630';
import { clamp, log, think, remember, weighted, alive, byId } from './util.js?v=69adc47630';

const rarity = (c) => RARITIES[c.rarity] || RARITIES.common;
export const rollRarity = (w, floor = 0, dry = 0) => weighted(w, RARITY_IDS.slice(floor), (k) => RARITIES[k].weight * (k === 'epic' ? 1 + dry * 0.5 : k === 'legendary' ? 1 + dry * 0.25 : 1)); // `dry`: how many ordinary people have turned up in a row
export const xpFor = (level) => STEP * level * (level - 1) / 2; // in all, to have reached it
export const levelOf = (xp) => clamp(Math.floor((1 + Math.sqrt(1 + 8 * xp / STEP)) / 2), 1, TOP);
export const nextLevel = (c) => (c.level >= TOP ? 1 : clamp((c.xp - xpFor(c.level)) / (xpFor(c.level + 1) - xpFor(c.level)))); // 0 to 1
export const growing = (c) => !!c.young && (c.level || 1) < YOUNG.until;
export const settled = (c) => !['hand', 'apprentice'].includes(c.occ); // has a calling
export const placesLeft = (c) => Math.max(0, rarity(c).slots - (c.fields?.length || 0));
const inField = (c, name) => !!c.fields?.some((f) => OCCUPATIONS[f].skills.includes(name));

// How fast they learn this, next to an ordinary person. Whoever has made as many things their own as
// they can goes on learning the rest, but slowly.
export function pace(c, name) {
  let v = rarity(c).pace; const t = c.young && TEENS[c.species];
  if (t) v *= t.gifts.includes(name) ? t.boost : 1;
  if (growing(c)) v *= YOUNG.pace * (t?.all || 1);
  if (c.skills[name] > ROLE.own && c.fields && !placesLeft(c) && !inField(c, name)) v *= 0.25;
  return v;
}
export function earn(c, name, minutes) {
  if (c.xp == null) return; c.xp += minutes * 0.5 * Math.sqrt(rarity(c).pace) * (growing(c) ? YOUNG.xp : 1);
  (c.tally ||= {})[name] = (c.tally[name] || 0) + minutes;
}

// --- callings ------------------------------------------------------------------------------------------
const NOT_TAKEN = ['hand', 'apprentice']; // not a calling
export const seasoned = (c) => c.level >= (['epic', 'legendary'].includes(c.rarity) ? ROLE.early : ROLE.level);
// Everything that they could fairly be called, best first: [{ occ, v }].
export function callings(c) {
  if (!seasoned(c)) return [];
  return Object.keys(OCCUPATIONS).filter((k) => !NOT_TAKEN.includes(k)).map((occ) => { const s = OCCUPATIONS[occ].skills, a = c.skills[s[0]], b = c.skills[s[1]] || 0; return { occ, v: a + b * 0.4, ok: a >= ROLE.skill && (a + b) / 2 >= ROLE.skill * 0.7 }; }).filter((x) => x.ok).sort((a, b) => b.v - a.v);
}
export function call(w, c, occ, own = false) {
  const o = OCCUPATIONS[occ], was = c.occ; if (!o || was === occ) return false;
  c.occ = occ; c.dept = o.dept; c.area = stead(ROOM[o.room] ? o.room : o.also); if (c.fake) c.fake = null; if (!c.fields.includes(occ) && placesLeft(c)) c.fields.push(occ);
  c.bent = null; c.mentor = null; if (own) think(w, c, NOT_TAKEN.includes(was) ? 'I have a proper job' : 'A change of trade', 10, 80);
  return true;
}
const LEADERS = ['firstofficer', 'securitychief', 'administrator', 'astrogator'];
function settle(w, c) {
  const l = callings(c).filter((x) => !LEADERS.includes(x.occ) && !shut(OCCUPATIONS[x.occ].room)); if (!l.length) return;
  const have = {}; for (const o of alive(w)) have[o.occ] = (have[o.occ] || 0) + 1;
  const best = l.map((x) => ({ ...x, v: x.v - (have[x.occ] || 0) * 0.6 + (x.occ === c.bent ? 1.5 : 0) })).sort((a, b) => b.v - a.v)[0]; if (!call(w, c, best.occ, true)) return;
  const o = OCCUPATIONS[best.occ]; remember(w, c, `Became ${/^[AEIOU]/.test(o.name) ? 'an' : 'a'} ${o.name.toLowerCase()}.`, 12);
  log(w, 'work', `${c.name} is ${/^[AEIOU]/.test(o.name) ? 'an' : 'a'} ${o.name.toLowerCase()} now.`, { chars: [c.id], room: c.room, sev: 2, fx: 'cheer', why: `${o.skills[0]} ${c.skills[o.skills[0]].toFixed(1)}, at level ${c.level}. It can be changed on their own page, under Job.` });
}

// Once an hour: levels, and what comes of them.
export function growthHour(w) {
  for (const c of alive(w)) {
    if (c.xp == null) continue; const now = levelOf(c.xp);
    if (now > c.level) {
      const best = Object.entries(c.tally || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]), up = 0.35 * Math.sqrt(rarity(c).pace) * (now - c.level); c.level = now; c.tally = {};
      for (const s of best) c.skills[s] = Math.min(20, c.skills[s] + up); think(w, c, 'Getting somewhere', 5, 30);
      log(w, 'work', `${c.name} has reached level ${now}.`, { chars: [c.id], room: c.room, sev: 1, why: best.length ? `Mostly by way of ${best.map((s) => s.toLowerCase()).join(' and ')}.` : '' });
      if (c.young && now === YOUNG.until) log(w, 'social', `${c.name} has stopped asking what everything is for. They have started telling people.`, { chars: [c.id], room: c.room, sev: 2, why: 'They are still young, but from here on they will learn at their own pace.' });
    }
    for (const x of callings(c)) { if (!placesLeft(c)) break; if (x.v >= ROLE.own * 1.3 && !c.fields.includes(x.occ) && c.skills[OCCUPATIONS[x.occ].skills[0]] >= ROLE.own) c.fields.push(x.occ); }
    if (!settled(c) && c.status === 'ok') settle(w, c);
  }
}

// --- apprentices ----------------------------------------------------------------------------------------
// Whoever is following somebody about, and is in the room with them.
export const helperOf = (w, c) => w.crew.find((o) => o.act?.kind === 'assist' && o.act.phase === 'do' && o.act.target === c.id && o.room === c.room && o.status === 'ok') || null;
export const thrift = (w, c) => (helperOf(w, c) ? HELP.waste : 1);
// Whom they would like to follow next. A little at random, and mostly by what they have a feeling for.
export function mentors(w, c) {
  const gifts = TEENS[c.species]?.gifts || [], asked = c.mentor != null && byId(w, c.mentor);
  return alive(w).filter((o) => o !== c && o.status === 'ok' && !growing(o) && o.act?.kind === 'work' && o.act.task && !o.act.task.outside && !o.act.task.emergency && !(o.act.task.danger > 20) && !o.act.task.spot && o.act.left > 6 && !w.crew.some((x) => x !== c && x.act?.kind === 'assist' && x.act.target === o.id))
    .map((o) => { const s = o.act.task.skills || []; return { o, v: (asked === o ? 40 : 0) + (s.some((k) => gifts.includes(k)) ? 7 : 0) + (c.bent && s.some((k) => OCCUPATIONS[c.bent].skills.includes(k)) ? 6 : 0) + (c.rel[o.id]?.aff || 0) * 0.08 }; });
}

// Somebody from a voyage that began before anybody had a level: worked out from who they are.
export function growthState(c) {
  if (c.rarity) { c.fields ??= [c.occ]; return; }
  const h = ((c.id * 7919 + c.age * 104729) >>> 0) % 100, at = [44, 73, 89, 97, 100]; c.rarity = RARITY_IDS[at.findIndex((x) => h < x)];
  const best = Math.max(...OCCUPATIONS[c.occ].skills.map((s) => c.skills[s] || 0)); c.level = clamp(Math.round(2.5 + best * 0.55), ROLE.level, 14); c.xp = xpFor(c.level); c.fields = [c.occ]; c.tally = {};
}
