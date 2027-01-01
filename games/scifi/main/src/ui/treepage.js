// The tech tree, under Command: see sim/tree.js for what is on it, and where. It can be dragged about, and made a little larger
// or smaller. Nothing is bought here. Whatever is tapped says what it is, and has a button that goes to where it is done.
import { PROJECTS, nameOf, needsOf, whyNot, active, done, share, stageOf } from '../sim/restore.js?v=69adc47630';
import { treeOf, after, heldBy, nextUp } from '../sim/tree.js?v=69adc47630';
import { ROOM } from '../sim/map.js?v=69adc47630';
import { cap } from '../sim/util.js?v=69adc47630';
import { esc } from './tips.js?v=69adc47630';
import { mark } from './icons.js?v=69adc47630';
import { lead } from './links.js?v=69adc47630';

const W = 128, H = 58, GX = 26, GY = 40, EDGE = 30, CW = W + GX, CH = H + GY, LEAST = 0.6, MOST = 1.5;
const ERAS = ['Early', 'Middle', 'Late'], x0 = (n) => EDGE + n.col * CW, y0 = (n) => EDGE + n.row * CH;
// What is chosen, how large it is, and where it was left.
export const tree = { sel: null, z: 1, at: null, go: null };

const stateOf = (w, id) => (done(w, id) ? 'done' : active(w, id) ? 'busy' : whyNot(w, id) ? (needsOf(w, id).every((n) => n.ok) ? 'can' : 'shut') : 'can');
// A line with its corners taken off. l: the points that it turns at.
const R = 9, bent = (l) => l.reduce((s, [x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = l[i - 1], n = l[i + 1]; if (!n) return `${s}L${x} ${y}`; const a = Math.min(R, Math.hypot(x - px, y - py) / 2), b = Math.min(R, Math.hypot(n[0] - x, n[1] - y) / 2); return `${s}L${x - Math.sign(x - px) * a} ${y - Math.sign(y - py) * a}Q${x} ${y} ${x + Math.sign(n[0] - x) * b} ${y + Math.sign(n[1] - y) * b}`; }, '');
// Down out of one, along between the rows, down between the columns, and into the top of the other. So no line goes behind a box.
function path(a, b) {
  const ax = x0(a) + W / 2, ay = y0(a) + H, bx = x0(b) + W / 2, by = y0(b), low = ay + GY / 2, high = by - GY / 2; if (b.row <= a.row) return '';
  if (b.row === a.row + 1) return ax === bx ? `M${ax} ${ay}V${by}` : bent([[ax, ay], [ax, low], [bx, low], [bx, by]]);
  const side = ax > bx ? x0(b) + W + GX / 2 : x0(b) - GX / 2; return bent([[ax, ay], [ax, low], [side, low], [side, high], [bx, high], [bx, by]]);
}
const where = (p) => (p.kind === 'wing' ? 'Wing' : p.kind === 'annex' ? 'New rooms' : ROOM[p.room].name);

function box(w, id) {
  const p = PROJECTS[id], a = active(w, id), s = stateOf(w, id), needs = s === 'shut' ? needsOf(w, id) : [], next = after(w, id).filter((k) => !done(w, k)), why = s === 'can' ? whyNot(w, id) : null, link = (k) => lead(`tree:${k}`, esc(nameOf(w, k)));
  return `<div class="tb-head"><div><b>${esc(nameOf(w, id))}</b><em>${esc(where(p))}. ${{ done: '<span class="ok">Done</span>', busy: `${esc(a ? stageOf(a).name : '')}, ${a ? Math.round(share(a) * 100) : 0}%`, can: '<span class="next">Can be begun</span>', shut: 'Not yet' }[s]}</em></div><button data-a="tree:" aria-label="Close">×</button></div>
  <p>${esc(p.gives.join('. '))}.</p>${why ? `<p class="warn">${esc(why)}</p>` : ''}
  ${needs.length ? `<ul class="needs">${needs.map((n) => `<li class="${n.ok ? 'ok' : ''}">${mark(n.ok ? 'tick' : 'lock')} ${n.go && !n.ok && treeOf(w).nodes.has(n.go) ? lead(`tree:${n.go}`, esc(n.text)) : esc(n.text)}</li>`).join('')}</ul>` : ''}
  ${next.length && s !== 'done' ? `<p class="sub">Leads to ${next.slice(0, 4).map(link).join(', ')}${next.length > 4 ? `, and ${next.length - 4} more` : ''}.</p>` : ''}
  <button class="wide go" data-a="${p.kind === 'wing' || p.kind === 'annex' ? 'wing' : 'improve'}:${id}">${p.kind === 'wing' || p.kind === 'annex' ? 'Show me the door' : `Go to the ${esc(ROOM[p.room].name.replace(/^The /, ''))}`}</button>`;
}

export function treeView(w) {
  const t = treeOf(w), sel = t.nodes.has(tree.sel) ? t.nodes.get(tree.sel) : null, wide = EDGE * 2 + t.cols * CW - GX, high = EDGE * 2 + t.rows * CH - GY, all = [...t.nodes.values()], state = new Map(all.map((n) => [n.id, stateOf(w, n.id)])), got = all.filter((n) => state.get(n.id) === 'done').length;
  const line = (a, b, cls) => { const d = path(a, b); return d ? `<path class="${cls}" d="${d}"/>` : ''; }, near = new Set(sel ? [sel.id, ...sel.needs, ...after(w, sel.id)] : []);
  const plain = all.filter((n) => n.up).map((n) => { const u = t.nodes.get(n.up); return [n, line(u, n, state.get(u.id) !== 'done' || state.get(n.id) === 'shut' ? '' : state.get(n.id) === 'done' || state.get(n.id) === 'busy' ? 'lit' : 'open')]; }).sort(([a], [b]) => (state.get(a.id) !== 'shut') - (state.get(b.id) !== 'shut')).map(([, s]) => s).join('');
  const held = all.map((n) => { const k = heldBy(w, n.id), u = k && t.nodes.get(k); return u ? line(u, n, 'held') : ''; }).join('');
  const bright = sel ? [...sel.needs.map((k) => line(t.nodes.get(k), sel, 'on')), ...after(w, sel.id).map((k) => line(sel, t.nodes.get(k), 'on'))].join('') : '';
  const band = ({ age, from, to }) => { const top = age ? EDGE + from * CH - GY / 2 : 0, end = age < 2 ? EDGE + to * CH - GY / 2 : high; return `<div class="era e${age}" style="top:${top}px;height:${end - top}px"><span>${ERAS[age]}</span></div>`; };
  const node = (n) => { const s = state.get(n.id), a = s === 'busy' ? active(w, n.id) : null; return `<button id="tn-${n.id}" class="tn ${s}${n.mark ? ' mark' : ''}${near.has(n.id) ? ' kin' : ''}" style="left:${x0(n)}px;top:${y0(n)}px${a ? `;--v:${Math.round(share(a) * 100)}` : ''}" data-a="tree:${n.id}" aria-pressed="${sel === n}" aria-label="${esc(nameOf(w, n.id))}: ${{ done: 'done', busy: 'under way', can: 'can be begun', shut: 'not yet' }[s]}"><b>${esc(cap(nameOf(w, n.id)))}</b><em>${s === 'done' ? mark('tick') : s === 'shut' ? mark('lock') : ''}${esc(where(PROJECTS[n.id]))}</em></button>`; };
  return `<div class="tree-top"><span><b>${got}</b> of ${all.length} done</span><button data-a="treenext:">What next?</button><button data-a="treezoom:0.8" aria-label="Smaller">−</button><button data-a="treezoom:1.25" aria-label="Larger">+</button></div>
  <div class="tree" id="tree" tabindex="0" aria-label="The tech tree"><div class="tree-size" style="width:${Math.round(wide * tree.z)}px;height:${Math.round(high * tree.z)}px"><div class="tree-in" style="width:${wide}px;height:${high}px;transform:scale(${tree.z})">${t.bands.map(band).join('')}<svg width="${wide}" height="${high}" aria-hidden="true">${plain}${held}${bright}</svg>${all.map(node).join('')}</div></div></div>
  <div class="tree-box${sel ? '' : ' none'}" role="region" aria-label="What it is">${sel ? box(w, sel.id) : ''}</div>`;
}

// --- moving about ---
const el = () => document.getElementById('tree');
const limit = (z) => Math.max(LEAST, Math.min(MOST, z));
function size(box, z) { const inner = box.querySelector('.tree-in'), s = box.querySelector('.tree-size'); tree.z = z; s.style.width = `${Math.round(inner.offsetWidth * z)}px`; s.style.height = `${Math.round(inner.offsetHeight * z)}px`; inner.style.transform = `scale(${z})`; }
// Whatever is under (px, py) stays there.
export function zoomTree(by, px = null, py = null) {
  const b = el(), was = tree.z, z = Math.round(limit(was * by) * 1000) / 1000; if (!b || z === was) return; const x = px ?? b.clientWidth / 2, y = py ?? b.clientHeight / 2, cx = (b.scrollLeft + x) / was, cy = (b.scrollTop + y) / was; size(b, z); b.scrollLeft = cx * z - x; b.scrollTop = cy * z - y;
}
const centre = (b, n, smooth) => b.scrollTo({ left: (x0(n) + W / 2) * tree.z - b.clientWidth / 2, top: (y0(n) + H / 2) * tree.z - b.clientHeight / 2, behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'auto' });
// After the page has been drawn: back to where it was left, or, the first time, to what comes next.
export function settleTree(w) {
  const b = el(); if (!b) return; const t = treeOf(w);
  if (!b.live) {
    b.live = true; if (tree.at?.key === t.key) { b.scrollLeft = tree.at.x; b.scrollTop = tree.at.y; } else { const n = t.nodes.get(nextUp(w)[0]) || [...t.nodes.values()].find((x) => active(w, x.id)) || [...t.nodes.values()][0]; centre(b, n); }
    b.addEventListener('scroll', () => { tree.at = { key: treeOf(w).key, x: b.scrollLeft, y: b.scrollTop }; }, { passive: true }); grab(b);
  }
  if (tree.go) { const n = t.nodes.get(tree.go); tree.go = null; if (n) centre(b, n, true); }
}
// A finger slides it by itself. A mouse has to be helped, and so do two fingers.
function grab(b) {
  const spread = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); let gap = 0;
  b.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button) return; const sx = e.clientX, sy = e.clientY, l = b.scrollLeft, t = b.scrollTop; let far = false;
    const move = (m) => { if (!far && Math.hypot(m.clientX - sx, m.clientY - sy) < 5) return; far = true; b.classList.add('held'); b.scrollLeft = l - (m.clientX - sx); b.scrollTop = t - (m.clientY - sy); };
    const end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); b.classList.remove('held'); if (far) { const stop = (c) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 80); } };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });
  b.addEventListener('touchstart', (e) => { if (e.touches.length === 2) gap = spread(e); }, { passive: true });
  b.addEventListener('touchmove', (e) => { if (e.touches.length !== 2 || !gap) return; e.preventDefault(); const d = spread(e), q = b.getBoundingClientRect(); zoomTree(d / gap, (e.touches[0].clientX + e.touches[1].clientX) / 2 - q.left, (e.touches[0].clientY + e.touches[1].clientY) / 2 - q.top); gap = d; }, { passive: false });
  b.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const q = b.getBoundingClientRect(); zoomTree(Math.exp(-e.deltaY * 0.004), e.clientX - q.left, e.clientY - q.top); }, { passive: false });
}
// Chooses one, and brings it into sight. `next`: whatever could be begun now, one after another.
export const chooseNode = (id) => { const was = tree.sel; tree.sel = id && id !== was ? id : null; if (tree.sel) tree.go = tree.sel; };
export function chooseNext(w) { const l = nextUp(w), i = l.indexOf(tree.sel); tree.sel = tree.go = l.length ? l[(i + 1) % l.length] : null; return l.length > 0; }
export function forgetTree() { Object.assign(tree, { sel: null, at: null, go: null }); }
