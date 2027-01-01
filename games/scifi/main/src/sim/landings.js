// A landing told as a story: four scenes, one after another. The commander chooses what the party
// does in each, if they are there to be asked, and otherwise the party do. Nothing here knows
// whether anybody is looking. The scenes are in data/landings.js, and the flight they belong to is
// in sim/missions.js, which works out the chances and what comes of it.
//   f.tale = { plan: [ids still to come], n, of, log: [{title, text, choice, who, ok, result, got}], over }
import { LANDINGS } from '../data/landings.js?v=da99e6ce42';
import { ENCOUNTERS } from '../data/missions.js?v=da99e6ce42';
import { GEAR, PERSON, TRAINED } from '../data/gear.js?v=da99e6ce42';
import { MODELS } from '../data/missions.js?v=da99e6ce42';
import { bestSkill } from './crew.js?v=da99e6ce42';
import { have } from './stores.js?v=da99e6ce42';
import { byId, chance, pick, DAY } from './util.js?v=da99e6ce42';

export const sceneById = (id) => LANDINGS.find((x) => x.id === id) || ENCOUNTERS.find((x) => x.id === id) || null;
const fresh = (w, l) => { const f = l.filter((e) => !(w.sceneSeen['e:' + e.id] > w.t - 12 * DAY)); return f.length ? f : l; };
export function plan(w, site, last = null) {
  const of = (part) => LANDINGS.filter((e) => e.part === part && e.where.includes(site)), mids = [...of('mid'), ...LANDINGS.filter((e) => e.part === 'mid' && e.where.includes('any')), ...ENCOUNTERS.filter((e) => e.where.includes(site) || e.where.includes('expedition'))];
  const one = pick(w, fresh(w, mids)), own = of('mid').concat(ENCOUNTERS.filter((e) => e.where.includes(site))).filter((e) => e !== one), rest = mids.filter((e) => e !== one), two = pick(w, fresh(w, own.length && chance(w, 0.6) ? own : rest));
  return [pick(w, of('open')).id, one.id, two.id, last || pick(w, fresh(w, of('end'))).id];
}

// --- what is taken along ---------------------------------------------------------------------------
export const loadOf = (people, gear) => people * PERSON + gear.reduce((s, g) => s + GEAR[g].load, 0);
export const roomIn = (type) => MODELS[type].load;
// How far an item helps with something: fully in trained hands, half in others.
export const helps = (party, g, skills) => { const d = GEAR[g], k = d.skills.filter((s) => skills.includes(s)); return k.length ? (party.some((c) => bestSkill(c, d.skills) >= TRAINED) ? 0.12 : 0.05) : 0; };
export const guard = (party, gear) => { const s = gear.map((g) => GEAR[g].guard || 0).filter(Boolean).sort((a, b) => b - a).slice(0, party.length); return party.length ? s.reduce((a, b) => a + b, 0) / party.length : 0; };
export const trained = (c, g) => bestSkill(c, GEAR[g].skills) >= TRAINED;
// What the flight deck would put in, given the room that is left.
export function autopack(w, t, type, who) {
  if (t.kind !== 'expedition') return []; const party = who.map((id) => byId(w, id)), out = [], left = () => roomIn(type) - loadOf(who.length, out); let suits = 0;
  const l = Object.keys(w.gear).flatMap((g) => Array(have(w, g)).fill(g)).map((g) => ({ g, v: (GEAR[g].guard ? 2.4 + GEAR[g].guard : 0) + (GEAR[g].skills.some((s) => t.skills.includes(s)) ? 2 : 0) + (party.some((c) => trained(c, g)) ? 1.5 : 0) + (GEAR[g].haul || GEAR[g].mends || GEAR[g].clean ? 0.6 : 0) - GEAR[g].load * 0.5 })).sort((a, b) => b.v - a.v || (a.g < b.g ? -1 : 1));
  for (const { g } of l) { if (GEAR[g].load > left()) continue; if (GEAR[g].guard) { if (suits >= who.length) continue; suits++; } else if (out.includes(g)) continue; out.push(g); }
  return out;
}
// What is wrong with a load, or null.
export function overloaded(w, type, who, gear) {
  const n = {}; for (const g of gear) { if (!GEAR[g]) return 'There is no such thing.'; n[g] = (n[g] || 0) + 1; if (n[g] > have(w, g)) return `There is no spare ${GEAR[g].name.toLowerCase()}.`; }
  return loadOf(who.length, gear) > roomIn(type) ? 'It will not all go in. Leave somebody or something behind.' : null;
}
