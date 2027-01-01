// The way from a thing that is wanted to the place where something can be done about it. Wherever a page says
// that parts are short, the word goes to the room that makes them, with parts already chosen.
import { PRODUCTS } from '../data/products.js?v=6c415b09ab';
import { METALS, RES_NAMES } from '../data/materials.js?v=6c415b09ab';
import { ROOM, shut, barred } from '../sim/map.js?v=6c415b09ab';
import { able, placeOf } from '../sim/queue.js?v=6c415b09ab';
import { keyTo } from '../sim/restore.js?v=6c415b09ab';
import { esc } from './tips.js?v=6c415b09ab';

const FROM = { fuel: 'hangar', water: 'hangar', ore: 'hangar', argon: 'hangar', lithium: 'hangar', xenon: 'hangar', hydrogen: 'hangar', crops: 'hydroponics', greens: 'hydroponics', oxygen: 'water', carbon: 'waste' };
// { go: what the link does, text: what it says }. Nothing leads to a room that is still shut.
export function sourceOf(k) {
  if (PRODUCTS[k] && able(k)) return { go: `makeit:${k}`, text: ROOM[placeOf(k)].name };
  const p = (barred(k) || PRODUCTS[k]) && keyTo(k); if (p) return { go: `project:${p.id}`, text: 'Not yet' };
  const r = FROM[k] || (METALS[k]?.ore ? (shut('foundry') ? 'hangar' : 'foundry') : null); return r && ROOM[r] && !shut(r) ? { go: `queue:${r}`, text: ROOM[r].name } : { go: `chart:${k}`, text: 'Graph' };
}
export const lead = (go, text, cls = '') => `<span class="lnk ${cls}" role="link" tabindex="0" data-a="${esc(go)}">${text}</span>`;
export const need = (k, text = RES_NAMES[k]) => lead(sourceOf(k).go, esc(text));
// “wire and seals”, each of them a link.
export const needs = (l) => { const x = l.map((k) => need(k)); return x.length > 1 ? `${x.slice(0, -1).join(', ')} and ${x.at(-1)}` : x[0] || ''; };
// Puts the links into a sentence that has already been written.
export const linked = (text, l) => l.reduce((s, k) => s.replace(esc(RES_NAMES[k]), need(k)), esc(text));
