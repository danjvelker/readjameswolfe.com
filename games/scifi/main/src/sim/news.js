// What is heard from the people who live round this star (data/colonies.js): a line over the radio now and
// then, and a word of welcome. None of it is anything that the ship has to answer. Which line, and when, goes
// by the voyage and the day alone, so nothing has to be kept.
import { coloniesAt, peopleAt, soulsAt, tieOf, NEWS, quarrelAt } from '../data/colonies.js?v=69adc47630';
import { SPECIES } from '../data/species.js?v=69adc47630';
import { STAR_SYSTEM } from '../data/starsystem.js?v=69adc47630';
import { alive, cap, log, think, DAY } from './util.js?v=69adc47630';

const dice = (...l) => { let n = 2166136261; for (const x of l) { n = Math.imul(n ^ (x | 0), 16777619); n ^= n >>> 13; n = Math.imul(n, 1540483477); n ^= n >>> 15; } return (n >>> 0) / 4294967296; };
const places = () => STAR_SYSTEM.bodies.flatMap((b) => coloniesAt(b.id)), low = (s) => s.toLowerCase();
export function newsHour(w) {
  if (w.jump || w.t < DAY) return; const d = Math.floor(w.t / DAY), h = Math.floor(w.t / 60) % 24, r = (k) => dice(w.seed, d, k); if (r(1) > 0.55 || h !== 7 + Math.floor(r(2) * 15)) return;
  const l = places(); if (!l.length) return; const a = l[Math.floor(r(3) * l.length)], rest = l.filter((c) => c.people !== a.people), b = r(4) < 0.68 && rest.length ? rest[Math.floor(r(5) * rest.length)] : null, how = b ? tieOf(a.people, b.people)[0] : '';
  const lines = NEWS.filter((n) => n.when === how), n = lines[(d + Math.floor(dice(w.seed, 9) * 99)) % lines.length], where = (c) => STAR_SYSTEM.bodies.find((x) => x.id === c.at).name.replace(/^The /, 'the ');
  log(w, 'space', cap(n.text.replaceAll('{a}', a.name).replace('{b}', b?.name)), { room: 'comms', sev: 1, why: `${n.why ? n.why + ' ' : ''}${cap(a.name)} is ${low(SPECIES[a.people].name).replace(/^(?=[aeiou])/, 'an ').replace(/^(?!an )/, 'a ')} ${low(a.orbit ? 'station, over' : 'settlement, on')} ${where(a)}.${b ? ` ${cap(b.name)} is ${low(SPECIES[b.people].name).replace(/^(?=[aeiou])/, 'an ').replace(/^(?!an )/, 'a ')} one, ${b.orbit ? 'over' : 'on'} ${where(b)}.` : ''}` });
}
// The ship has come into orbit somewhere that people live. Whoever has family down there is glad of it, and
// whoever is at war with them keeps away from the windows.
export function hailed(w, id) {
  const l = peopleAt(id); if (!l.length) return; const big = coloniesAt(id).reduce((a, b) => (b.n > a.n ? b : a)), foes = quarrelAt(id);
  log(w, 'space', `${cap(big.name)} has hailed us, and asked whose side we are on.`, { room: 'comms', sev: 1, why: `${soulsAt(id).toLocaleString('en-GB')} people live here.${foes ? ` The ${low(SPECIES[foes[0]].plural)} and the ${low(SPECIES[foes[1]].plural)} are not speaking, except with guns.` : ''}` });
  for (const c of alive(w)) if (l.includes(c.species)) think(w, c, 'There are our own people down there', 6, 48); else if (l.some((k) => tieOf(c.species, k)[0] === 'war')) think(w, c, 'We are in orbit over the enemy', -4, 36);
}
