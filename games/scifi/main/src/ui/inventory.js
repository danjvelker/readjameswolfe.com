// The stores, a shelf at a time: how much there is of each thing, which way it is going, and where more of it
// comes from. Each shelf is one of the headings in the strip at the top of the screen. HTML only.
import { SHELVES, standing } from './charts.js?v=e953a77607';
import { PRODUCTS } from '../data/products.js?v=e953a77607';
import { GEAR } from '../data/gear.js?v=e953a77607';
import { RES_NAMES } from '../data/materials.js?v=e953a77607';
import { CAPS } from '../sim/systems.js?v=e953a77607';
import { STOCKS } from '../sim/forecast.js?v=e953a77607';
import { below } from '../sim/queue.js?v=e953a77607';
import { barred } from '../sim/map.js?v=e953a77607';
import { cap } from '../sim/util.js?v=e953a77607';
import { esc } from './tips.js?v=e953a77607';
import { icon, hasIcon } from './icons.js?v=e953a77607';
import { sourceOf } from './links.js?v=e953a77607';
import { lined } from './queuepage.js?v=e953a77607';
import { meter } from './tradepage.js?v=e953a77607';

const SPLIT = { parts: ['parts', 'wire', 'circuit', 'bearing', 'seal', 'plate', 'motor'], probes: ['probe', 'probe2', 'probe3'] };
const only = (l) => l.filter((k) => CAPS[k] && RES_NAMES[k]);
export const STOCK = {
  food: ['Food', only(SHELVES.food[1])], parts: ['Parts', SPLIT.parts], meds: ['Medicine', ['medical', 'nutri', 'salt', 'foam']], raw: ['Raw', only([...STOCKS.metal, ...STOCKS.rest, 'waste'])],
  chem: ['Chemicals', only(STOCKS.allchem).filter((k) => !['medical', 'foam', 'salt'].includes(k))], fine: ['Precision', only(STOCKS.allfine)], probes: ['Probes', SPLIT.probes], life: ['Vitals', ['water', 'grey', 'fuel', 'oxygen', 'battery'].filter((k) => CAPS[k] && RES_NAMES[k])], gear: ['Equipment', []],
};
export const totalOf = (w, shelf) => (shelf === 'gear' ? Object.values(w.gear).reduce((a, b) => a + b, 0) : STOCK[shelf][1].reduce((n, k) => n + (w.res[k] || 0), 0));
export const lowIn = (w, shelf) => STOCK[shelf][1].filter((k) => !barred(k) && below(w, k));
function line(w, k) {
  const v = w.res[k] || 0, s = sourceOf(k), locked = barred(k), [text, tone] = locked ? ['Nobody aboard can make or keep it yet', ''] : standing(w, k), order = w.extra.find((x) => x.item === k);
  return `<div class="stock${locked ? ' locked' : ''}" data-k="st-${k}"><button class="plain duo" data-a="chart:${k}">${hasIcon(k) ? icon(k) : ''}<span><b>${esc(cap(RES_NAMES[k]))}</b><em class="${tone}">${esc(text)}${order ? `. ${Math.ceil(order.left)} being made` : ''}</em>${w.control[k] != null ? lined(w, k) : meter(Math.min(100, v / CAPS[k] * 100))}</span><b class="n${below(w, k) ? ' warn' : ''}">${Math.floor(v)}</b></button><button class="src" data-a="${s.go}">${esc(s.text)}<i>›</i></button></div>`;
}
export function inventoryView(w, shelf) {
  if (!STOCK[shelf]) shelf = 'parts'; const gear = Object.entries(w.gear).filter(([, n]) => n > 0);
  return `<div class="tabs scrolls shelf-tabs" role="group" aria-label="Which shelf">${Object.entries(STOCK).map(([k, [n]]) => { const low = lowIn(w, k).length; return `<button id="iv-${k}" data-a="stock:${k}" aria-pressed="${k === shelf}"${low ? ' class="tone-yellow"' : ''}>${n}</button>`; }).join('')}</div>
  ${shelf === 'gear' ? `${gear.map(([k, n]) => `<div class="row">${icon('gear')}<div><b>${esc(GEAR[k].name)}</b><em>${esc(GEAR[k].note)}</em></div><span>${n}</span></div>`).join('') || '<p class="sub">The lockers are empty.</p>'}<button class="wide" data-a="roomtab:workshop/gear">Make more in the workshop</button>` : `<div class="stocks">${STOCK[shelf][1].map((k) => line(w, k)).join('')}</div><p class="sub">Tap a thing for its graph, or the place beside it to have more made.</p>`}`;
}
