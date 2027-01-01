// Phenomena are the strange things aboard and outside: a dish, a pump, a plant, a
// comet, a colleague. They arise from simulation events, and people react to them.
// "Awe" is how much one person has come to feel one phenomenon matters.
import { INTERESTS } from '../data/interests.js?v=da99e6ce42';
import { REVELATIONS, NUCLEAR } from '../data/beliefs.js?v=da99e6ce42';
import { clamp, log, pick, remember, alive, cap } from './util.js?v=da99e6ce42';

const SCIENCE = { nuclear: 'Nuclear Physics', astronomical: 'Astrophysics', specimen: 'Zoology', plant: 'Botany', artifact: 'Xenoarchaeology', machine: 'Mechanical Engineering', supernatural: 'Thaumic Detection', dish: 'Cooking', person: 'Lie Detection' };

export function notice(w, type, name, room, { equip = null, person = null, creature = null, desc = '', why = '', quiet = false, strange = 1 } = {}) {
  const old = w.phenomena.find((p) => p.type === type && p.name === name);
  if (old) { old.last = w.t; old.strange = Math.min(3, old.strange + 0.2); return old; }
  const p = { id: w.nextId++, type, name, room, equip, person, creature, desc, why, strange, born: w.t, last: w.t, fame: 0, study: 0 };
  w.phenomena.push(p);
  if (!quiet) log(w, type === 'astronomical' ? 'space' : 'odd', desc || `${cap(name)} is attracting attention.`, { room, sev: 2, why, chars: person != null ? [person] : [] });
  // Forget the least-regarded curiosity when there are too many.
  if (w.phenomena.length > 18) {
    const drop = w.phenomena.filter((x) => !w.movements.some((m) => m.subject === x.id && !m.ended) && x !== p && x.type !== 'specimen').sort((a, b) => a.fame - b.fame || a.last - b.last)[0];
    if (drop) { w.phenomena = w.phenomena.filter((x) => x !== drop); for (const c of w.crew) delete c.awe[drop.id]; }
  }
  return p;
}
// Places that get under people's skin: the reactor above all, and the stars. Every ten minutes.
export function ambience(w, c) {
  if (c.act?.phase !== 'do' && c.room !== 'reactor') return;
  if (c.room === 'reactor' && w.reactor.online) {
    const p = w.phenomena.find((x) => x.type === 'nuclear') || notice(w, 'nuclear', pick(w, NUCLEAR), 'reactor', { quiet: true, strange: 1.5 });
    // Those who mind it are used to it, until they are bored or worn thin. Then it has them all day.
    const loose = Math.max(0, c.psych.boredom - 40) * 0.012 + Math.max(0, c.psych.stress - 40) * 0.012;
    expose(w, c, p, c.occ === 'reactortech' ? 0.42 + loose : c.dept === 'engineering' ? 0.06 + loose * 0.4 : 1.3, 'They stood in the reactor room, and looked');
  } else if (c.room === 'observation') { const p = w.phenomena.filter((x) => x.type === 'nuclear' || x.type === 'astronomical').sort((a, b) => (c.awe[b.id] || 0) - (c.awe[a.id] || 0) || b.fame - a.fame)[0]; if (p) expose(w, c, p, 0.55, 'They sat under the glass and thought about it'); }
  else if (c.room === 'xenolab') { const p = pick(w, w.phenomena.filter((x) => x.type === 'specimen' && !w.specimens[x.creature].gone && !w.specimens[x.creature].escaped)); if (p) expose(w, c, p, 0.15 + c.drives.kindness * 0.45, 'They kept each other company'); }
}
export const skepticism = (c, type) => clamp(0.15 + c.drives.suspicion * 0.25 + c.drives.stoicism * 0.2 + (c.skills[SCIENCE[type]] || 0) * 0.018 - c.drives.credulity * 0.35, 0, 0.9);
export function susceptibility(c, type) {
  let k = 0.35 + c.drives.credulity * 0.9 + c.psych.stress * 0.004 + (100 - c.needs.fulfillment) * 0.003;
  for (const i of c.interests) if (INTERESTS[i.id].awe.includes(type)) k += (i.level / 100) * (i.obsessed ? 1.3 : 0.7);
  return k * (1 - skepticism(c, type));
}
export function expose(w, c, p, amount, how) {
  if (!p || c.status === 'dead' || p.person === c.id) return;
  const before = c.awe[p.id] || 0;
  c.awe[p.id] = clamp(before + amount * p.strange * susceptibility(c, p.type), 0, 100);
  p.last = w.t; p.fame += amount * 0.02;
  if (before < 45 && c.awe[p.id] >= 45) {
    const line = pick(w, REVELATIONS[p.type]);
    remember(w, c, `${p.type === 'specimen' ? 'Grew fond of' : 'Became fascinated by'} ${p.name} (${how}).`, 4);
    log(w, p.type === 'specimen' ? 'social' : 'belief', p.type === 'specimen' ? `${c.name} has grown very fond of ${p.name}. “${line}”` : `${c.name} has begun to find meaning in ${p.name}. “${line}”`, { chars: [c.id], room: c.room, sev: 2, why: `${how}. ${cap(topReason(c, p.type))}.`, key: `awe${c.id}-${p.id}`, cool: 14400 });
  }
}
export function topReason(c, type) {
  const i = c.interests.filter((x) => INTERESTS[x.id].awe.includes(type)).sort((a, b) => b.level - a.level)[0];
  if (i) return `they care deeply about ${INTERESTS[i.id].label.toLowerCase()}`;
  if (c.drives.credulity > 0.65) return 'they are inclined to see signs in things';
  if (c.psych.stress > 60) return 'they are under strain and looking for something to hold on to';
  if (c.needs.fulfillment < 35) return 'their life aboard feels empty';
  return 'something about it got under their skin';
}
export function decayAwe(w) { // hourly
  for (const c of alive(w)) for (const k in c.awe) { c.awe[k] -= 0.12; if (c.awe[k] <= 0) delete c.awe[k]; }
}
