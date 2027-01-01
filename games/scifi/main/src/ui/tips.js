// Words that explain themselves when tapped. `tip` marks a word; `tipFor` finds what to say.
import { GLOSSARY, PRESSURE } from '../data/glossary.js?v=6c415b09ab';
import { SKILL_ATTRIBUTE } from '../data/skills.js?v=6c415b09ab';
import { OCCUPATIONS, DEPARTMENTS } from '../data/jobs.js?v=6c415b09ab';
import { ROOMS } from '../data/ship.js?v=6c415b09ab';
import { SPECIES } from '../data/species.js?v=6c415b09ab';
import { PRIORITY_NOTES, RESOURCE_FOCUS } from '../data/policies.js?v=6c415b09ab';
import { POWER_GROUPS } from '../data/ship.js?v=6c415b09ab';
import { WORK } from '../data/work.js?v=6c415b09ab';
import { WING } from '../data/wings.js?v=6c415b09ab';
import { STAR_SYSTEM, placeById, placesIn } from '../data/starsystem.js?v=6c415b09ab';
import { status as flightStatus, craftData } from '../sim/missions.js?v=6c415b09ab';
import { ROOM, EQUIP_SPOTS } from '../sim/map.js?v=6c415b09ab';
import { equipName } from '../sim/systems.js?v=6c415b09ab';
import { wantsOf } from '../sim/restore.js?v=6c415b09ab';
import { machineNote } from './machines.js?v=6c415b09ab';
import { alive, lower, cap } from '../sim/util.js?v=6c415b09ab';
import { stage } from '../sim/wings.js?v=6c415b09ab';
import { isOut } from '../sim/outside.js?v=6c415b09ab';
import { MACHINE_DOES, MATTERS, MATTER_WORDS, CORE_DOES } from '../data/compendium.js?v=6c415b09ab';
import { EQUIPMENT } from '../data/equipment.js?v=6c415b09ab';
import { capacityOf } from '../sim/capacity.js?v=6c415b09ab';
import { coreStatus } from '../sim/status.js?v=6c415b09ab';
import { holding } from '../sim/reactor.js?v=6c415b09ab';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const tip = (key, text = key.slice(key.indexOf(':') + 1)) => `<span class="tip" role="button" tabindex="0" data-t="${esc(key)}">${esc(text)}</span>`;
// A word with a note if there is one, or the plain word.
export const maybe = (kind, text) => (GLOSSARY[`${kind}:${text}`] ? tip(`${kind}:${text}`, text) : esc(text));
export const pressureTip = (l) => (PRESSURE[l] || l.startsWith('Bored of') ? tip('pressure:' + l, l) : esc(l));

// --- names in running text ------------------------------------------------
let cache = {};
function names(w) {
  const key = `${w.ship}:${w.system}:${w.seed}:${w.crew.length}:${w.phenomena.length}:${w.phenomena.at(-1)?.id}:${w.movements.length}`; if (cache.key === key) return cache;
  const map = new Map(), put = (n, k) => { n = esc(n); if (n.length > 3 && !map.has(n)) map.set(n, k); };
  for (const c of w.crew) put(c.name, 'crew:' + c.id); for (const m of w.movements) put(m.name, 'movement:' + m.id); for (const s of w.specimens) put(s.name, 'creature:' + s.id); for (const p of w.phenomena) { put(p.name, 'ph:' + p.id); put(cap(p.name), 'ph:' + p.id); }
  for (const r of ROOMS) put(r.name, 'room:' + r.id); for (const b of placesIn(STAR_SYSTEM)) { put(b.name, 'body:' + b.id); put(b.code, 'body:' + b.id); } for (const c of w.craft) { put(c.name, 'craft:' + c.id); put(cap(c.name), 'craft:' + c.id); }
  const all = [...map.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return (cache = { key, map, re: new RegExp(all.join('|'), 'g') });
}
// Escapes the text, and marks every name in it that can be looked up.
export function link(w, text) { const { map, re } = names(w); return esc(text).replace(re, (n) => `<span class="tip name" role="button" tabindex="0" data-t="${map.get(n)}">${n}</span>`); }

// --- what to say ------------------------------------------------------------
const uses = (s) => { const jobs = Object.values(WORK).filter((x) => x.skills?.includes(s)).map((x) => lower(x.label)), who = Object.values(OCCUPATIONS).filter((o) => o.n && o.skills.includes(s)).map((o) => o.name.toLowerCase()); return `${jobs.length ? ` Used aboard for ${jobs.slice(0, 4).join(', ')}.` : ''}${who.length ? ` Part of the training of: ${who.slice(0, 4).join(', ')}.` : ''}${jobs.length || who.length ? '' : ' Nobody aboard needs it for their work at present.'}`; };
const KIND = { skill: 'Skill', attribute: 'Attribute', trait: 'Trait', drive: 'Drive', need: 'Need', mood: 'State of mind', res: 'Ship’s stores', term: '', interest: 'Interest', pressure: 'Source of stress', tone: 'What kind of thing this is' };
export const PRIO = { dept: 'Department priority', res: 'Resource priority', power: 'Power priority' };
const HAZ = { fire: 'On fire. ', toxin: 'Contaminated. ', breach: 'Losing air. ', haunt: 'Haunted. ' };
export function tipFor(w, key) { // { title, kind, text, go?: [action, label] }
  const i = key.indexOf(':'), k = key.slice(0, i), v = key.slice(i + 1);
  if (k === 'crew') { const c = w.crew[+v], o = OCCUPATIONS[c.occ]; return { title: c.name, kind: `${o.name}, ${SPECIES[c.species].name.toLowerCase()}`, text: c.status === 'dead' ? 'Dead.' : `${c.act ? cap(lower(c.act.label)) + (c.room ? `, in the ${ROOM[c.room].name}` : isOut(c) ? ', outside the ship' : '') + '.' : ''} ${c.traits.join(', ')}.`, go: ['crew:' + c.id, 'Open'] }; }
  if (k === 'room') { const r = ROOM[v], n = alive(w).filter((c) => c.room === v).length; return { title: r.name, kind: r.dept ? DEPARTMENTS[r.dept].name : 'Shared space', text: `${HAZ[w.rooms[v].hazard?.type] || ''}${r.desc} ${n ? `${n} ${n === 1 ? 'person is' : 'people are'} here now.` : 'Nobody is here now.'}`, go: ['room:' + v, 'Look inside'] }; }
  if (k === 'body') { const b = placeById(v); return { title: `${b.code}, ${b.name}`, kind: b.class ? 'Supermassive planet' : cap(b.kind || (b.innerAU ? 'asteroid belt' : 'star')), text: b.note, go: ['body:' + v, 'Show on the star map'] }; }
  if (k === 'craft') { const c = w.craft[+v]; return { title: cap(c.name), kind: c.tag, text: `${craftData(c).note} ${flightStatus(w, c)}.`, go: ['craft:' + c.id, 'Open'] }; }
  if (k === 'ph') { const p = w.phenomena.find((x) => x.id === +v); if (!p) return { title: 'Forgotten', kind: '', text: 'Nobody talks about it any more.' }; const n = alive(w).filter((c) => (c.awe[p.id] || 0) > 30).length; return { title: cap(p.name), kind: 'Curiosity', text: `${GLOSSARY['phenomenon:' + p.type]} ${n ? `${n} of the crew ${n === 1 ? 'is' : 'are'} ${p.type === 'specimen' ? 'attached to it' : 'fascinated by it'}.` : 'Nobody is much taken with it yet.'}` }; }
  if (k === 'creature') { const s = w.specimens[+v]; return { title: s.name, kind: 'Specimen', text: s.gone ? 'It is no longer aboard, as far as anybody knows.' : `A creature from the Xenobiology Laboratory. ${s.escaped ? 'At the moment it is loose.' : s.agitation > 60 ? 'It is agitated, and testing the glass.' : 'It is calm.'}`, go: s.gone ? null : ['room:' + (s.escaped && s.room ? s.room : 'xenolab'), 'Go and look'] }; }
  if (k === 'movement') { const m = w.movements.find((x) => x.id === +v), n = m ? alive(w).filter((c) => (c.conv[m.id] || 0) > 45).length : 0; return m ? { title: m.name, kind: m.ended ? 'Movement, now extinct' : 'Movement', text: `“${m.revelation}” ${m.ended ? '' : `${n} ${n === 1 ? 'follower' : 'followers'}.`}`, go: ['tab:crew/society', 'See Society'] } : null; }
  if (k === 'people') { const s = SPECIES[v]; return { title: s.plural, kind: 'People', text: s.about }; }
  if (k === 'job') { const o = OCCUPATIONS[v]; return { title: o.name, kind: DEPARTMENTS[o.dept].name, text: `Works mostly in the ${(ROOM[o.room] || ROOM[o.also]).name}. Trained in ${o.skills.slice(0, 4).join(', ')}. The dull part is ${o.chore}.` }; }
  if (k === 'stage') { const s = WING[v].stages[stage(w, v)]; return { title: s.name, kind: WING[v].name, text: s.note }; }
  if (k === 'pressure') return { title: v, kind: KIND.pressure, text: PRESSURE[v] || 'The same work, over and over. Moving them to another department for a while helps.' };
  if (k === 'prio') { const [a, b] = v.split('-'); return { title: { dept: DEPARTMENTS[b]?.name, res: RESOURCE_FOCUS[b], power: POWER_GROUPS[b] }[a], kind: PRIO[a], text: PRIORITY_NOTES[a][b] }; }
  if (k === 'equip') { const s = EQUIP_SPOTS[+v], c = capacityOf(w, s.type); return { title: equipName(w, +v), kind: MATTER_WORDS[MATTERS[s.type] || 1], text: `${machineNote(s.type, +v)}${w.equip[+v].off ? ` Inoperable. ${wantsOf(w, +v)}` : c && c.all > 1 ? ` ${c.n} of ${c.all} are running, and ${lower(c.what)} is at ${c.level}%.` : ''}` }; }
  if (k === 'machine') { const c = capacityOf(w, v); return { title: EQUIPMENT[v].name, kind: MATTER_WORDS[MATTERS[v] || 1], text: `${MACHINE_DOES[v] || 'It has a job, and does it.'}${c ? ` ${c.all > 1 ? `${c.n} of ${c.all} are running, and ${lower(c.what)} is at ${c.level}%.` : `${c.what} is at ${c.level}%.`}` : ''}` }; }
  if (k === 'core') { const c = coreStatus(w).find((x) => x.id === v); if (!c) return null; return { title: c.name, kind: c.vital ? MATTER_WORDS[3] : 'Core system', text: `${CORE_DOES[v]}${v === 'reactor' ? ` ${holding(w).map((x) => x.text).join(' ')}` : ''}` }; }
  if (!GLOSSARY[key]) return null;
  if (k === 'phenomenon') return { title: cap(v), kind: 'Curiosity', text: GLOSSARY[key] };
  if (k === 'tone') return { title: { work: 'At work', play: 'At play', odd: 'Odd', still: 'Nobody here', row: 'A falling-out', risk: 'Risky' }[v], kind: KIND.tone, text: GLOSSARY[key] };
  return { title: v, kind: k === 'skill' ? `Skill, from ${SKILL_ATTRIBUTE[v]}` : KIND[k] || '', text: GLOSSARY[key] + (k === 'skill' ? uses(v) : '') };
}
