// The commander's own graphs, three of them: up to six lines, of anything, on one sheet. They are measured in all sorts of
// things, so on one sheet every line is drawn as a share of its own highest point, and read off in its own
// figures; or each can have a small sheet to itself, with its own scale. What is on them is in w.data.
import { stock, partsOf, STOCKS, inUse } from '../sim/forecast.js?v=6c415b09ab';
import { LINES, SHEETS, graphOf } from '../sim/commands.js?v=6c415b09ab';
import { barred } from '../sim/map.js?v=6c415b09ab';
import { DAY } from '../sim/util.js?v=6c415b09ab';
import { SHELVES, GROUPS, named, plot, fmt, nice, thin, past, tidesOf } from './charts.js?v=6c415b09ab';
import { cmd } from './tradepage.js?v=6c415b09ab';
import { tabbed } from './tabs.js?v=6c415b09ab';
import { esc } from './tips.js?v=6c415b09ab';
import { icon, hasIcon } from './icons.js?v=6c415b09ab';

// Six that stay apart for colour-blind eyes on this background. A line keeps its own whatever happens to the others.
export const INKS = ['#2fa873', '#c98500', '#5b8fe0', '#d55181', '#8f7be8', '#d95926'];
const AS = { stock: 'In store', made: 'Made a day', used: 'Used a day' }, NEXT = { stock: 'made', made: 'used', used: 'stock' };
// Figures about the ship and the crew can go on it too: 'crew/morale'.
const figure = (k) => { const [a, b] = k.split('/'); return b ? GROUPS[a]?.series.find((s) => s[0] === b) : null; };
const nameOf = (k) => (figure(k) ? figure(k)[1] : named(k)?.[0] || k), unitOf = (k) => (figure(k) ? GROUPS[k.split('/')[0]].unit : '');
const mark = (k) => (hasIcon(k) ? icon(k) + ' ' : '');
function points(w, x, days) {
  const f = figure(x.k); if (f) return thin(past(w, days), 160).map((h) => [h.t, f[2] ? f[2](h) : h[f[0]] || 0]);
  if (x.m === 'stock') return [...thin(past(w, days), 160).map((h) => [h.t, partsOf(x.k, w).reduce((s, r) => s + (h[r] || 0), 0)]), [w.t, Math.round(stock(w, x.k))]];
  return tidesOf(w, x.k, days).map((t) => [t.t, x.m === 'made' ? t.up : t.down]);
}
const said = (x, v) => `${fmt(v)}${unitOf(x.k) === '%' ? '%' : unitOf(x.k) ? ' ' + unitOf(x.k) : ''}${x.m === 'stock' ? '' : ' a day'}`;
export function myPage(w, days, shelves, range) {
  const list = graphOf(w).filter((x) => figure(x.k) || named(x.k)), now = w.data?.at || 0, apart = w.data?.modes?.[now] === 'apart', full = list.length >= LINES;
  const all = list.map((x) => ({ x, name: nameOf(x.k) + (x.m === 'stock' ? '' : `, ${AS[x.m].toLowerCase()}`), hue: INKS[x.c % INKS.length], pts: points(w, x, days) })), drawn = all.filter((s) => s.pts.length > 1);
  const t1 = w.t, t0 = Math.min(w.t - DAY * 0.5, ...drawn.map((s) => s.pts[0][0]));
  const one = () => plot('mine', { t0, t1, top: 100, unit: '%', series: drawn.map((s) => { const most = Math.max(...s.pts.map((p) => p[1]), 0.001); return { name: s.name, hue: s.hue, pts: s.pts.map(([t, v]) => [t, v / most * 100, said(s.x, v)]) }; }) });
  const each = () => `<div class="strips">${drawn.map((s, i) => `<div><span><i style="background:${s.hue}"></i>${esc(s.name)}</span>${plot('mine-' + i, { t0, t1, top: nice(Math.max(...s.pts.map((p) => p[1]), 1) * 1.05), small: true, series: [{ name: s.name, hue: s.hue, pts: s.pts.map(([t, v]) => [t, v, said(s.x, v)]) }] })}</div>`).join('')}</div>`;
  const line = (s) => { const v = s.pts.map((p) => p[1]), first = v[0], now = v.at(-1), d = v.length > 1 && first > 0.5 ? Math.round((now / first - 1) * 100) : null; return `<div class="ink"><i style="background:${s.hue}"></i><button class="plain" ${figure(s.x.k) ? `data-a="chart:${s.x.k.split('/')[0]}"` : `data-a="chart:${s.x.k}"`}>${mark(s.x.k)}${esc(nameOf(s.x.k))}</button><b>${v.length ? said(s.x, now) : '–'}</b><em>${d == null ? '' : d === 0 ? 'no change' : `${d > 0 ? '+' : '−'}${Math.abs(d)}%`}</em>${figure(s.x.k) ? '<span></span>' : `<button ${cmd('graph', { act: 'as', k: s.x.k, to: NEXT[s.x.m] })} aria-label="${esc(nameOf(s.x.k))}: ${AS[s.x.m]}. Change to ${AS[NEXT[s.x.m]].toLowerCase()}">${AS[s.x.m]}</button>`}<button ${cmd('graph', { act: 'drop', k: s.x.k })} aria-label="Take ${esc(nameOf(s.x.k))} off">✕</button></div>`; };
  const chip = (k, n) => { const on = list.some((x) => x.k === k); return `<button ${cmd('graph', { act: on ? 'drop' : 'add', k })} aria-pressed="${on}"${!on && full ? ' disabled' : ''}>${mark(k)}${esc(n)}</button>`; };
  const adding = Object.entries(SHELVES).filter(([k]) => k !== 'mine').map(([k, [name, l]]) => [k, name, () => `<div class="chips">${l.flatMap((x) => (GROUPS[x] ? (x === 'vitals' ? [] : GROUPS[x].series.map((s) => chip(`${x}/${s[0]}`, s[1]))) : barred(x) ? [] : [STOCKS[x] || inUse(w, x) || list.some((y) => y.k === x) ? chip(x, named(x)[0]) : ''])).join('')}</div>`]);
  return `<div class="chart-top"><h1>Graph ${now + 1}</h1></div><p class="sub">${drawn.length ? apart ? 'Each on a scale of its own.' : 'Each line is a share of its own highest point, so that they can be seen together. Touch the graph to read the real figures.' : 'Nothing is on it yet. Choose something below.'}</p>
  ${drawn.length ? (apart ? each() : one()) : list.length ? '<p class="sub plot-wait">In a few hours there will be something to show.</p>' : ''}
  ${shelves}<div class="tabs inner even scrolls" role="group" aria-label="Your graphs">${Array.from({ length: SHEETS }, (_, n) => `<button id="gr-${n}" ${cmd('graph', { act: 'at', to: n })} aria-pressed="${n === now}">Graph ${n + 1}</button>`).join('')}</div><div class="pair two"><button ${cmd('graph', { act: 'mode', to: 'one' })} aria-pressed="${!apart}">On one graph</button><button ${cmd('graph', { act: 'mode', to: 'apart' })} aria-pressed="${apart}">One each</button></div>
  <div class="inks">${all.map(line).join('')}</div>${range}<h3>Put something on it ${list.length}/${LINES}</h3>${tabbed('mine', adding, 'inner even')}`;
}
