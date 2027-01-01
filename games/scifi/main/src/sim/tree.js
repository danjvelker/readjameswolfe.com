// The tech tree: everything that can be upgraded, opened or put in, what each of them waits for, and where it goes on the page.
// It decides nothing. What can be begun is up to sim/restore.js, and this only draws it out. It reads from top to bottom, in three
// bands: early, middle and late. Each part of the ship has a strip of its own, with the engines in the middle and the rest on both sides.
//   node   { id, age, strip, needs: [ids], up: the one that it hangs from, col, row, mark: whether it is a milestone }
import { SHIP, AREAS } from '../data/ship.js?v=69adc47630';
import { UPGRADES } from '../data/restore.js?v=69adc47630';
import { BETTER, WAKES, ageOf, kindsOf } from '../data/improvements.js?v=69adc47630';
import { OLD_WORKS } from '../data/ancients.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS } from './map.js?v=69adc47630';
import { PROJECTS, whyNot, active, carries, carried, nextFeed } from './restore.js?v=69adc47630';
import { knows } from './digs.js?v=69adc47630';

// From left to right. What is not in any of them goes on the far left.
const STRIPS = [
  ['common', 'common', 'mess', 'quartersA'], ['sanitation', 'sanitation'], ['kitchen', 'kitchen', 'foodproc'], ['water', 'water', 'waste'], ['hydroponics', 'hydroponics'], ['orchard', 'hydroponics2'], ['residential', 'quartersB', 'recreation'],
  ['sleep', 'cryo'], ['medical', 'medbay', 'medlab'], ['storage', 'storage'], ['workshop', 'workshop'], ['reactor', 'reactor'], ['engine', 'engine'], ['bridge', 'bridge'], ['hangar', 'hangar'], ['signals', 'comms', 'observation'], ['arcana', 'thaumic', 'scrying', 'wardforge'],
  ['science', 'genlab', 'xenolab', 'archive'], ['security', 'ops', 'security', 'brig', 'armory'], ['cargo', 'cargo', 'loading'], ['fabrication', 'foundry', 'androids', 'robotics'], ['digs', 'xenoarch'],
];
const stripOf = (p) => (STRIPS.some(([k]) => k === p.id) && ['wing', 'annex'].includes(p.kind) ? p.id : STRIPS.find(([, ...l]) => l.includes(p.room))?.[0] || 'common');
const WIDE = 4; // how many, one under another, before a strip gets another column
// The turns in the road: wings, whatever wakes something up, whatever lets something new be made, and room for more wings.
const isMark = (p) => ['wing', 'annex'].includes(p.kind) || !!(p.wakes || p.unlock || p.carries || p.final) || p.id === 'lasers';

let kept = null;
export function treeOf(w) {
  const old = Object.keys(OLD_WORKS).filter((k) => knows(w, OLD_WORKS[k].of, OLD_WORKS[k].step)), key = `${SHIP.id}${w.restore ? '+' : ''}/${old.join()}`; if (kept?.key === key) return kept;
  const ids = Object.keys(PROJECTS).filter((id) => { const p = PROJECTS[id]; return p.kind === 'wing' || p.kind === 'upgrade' ? !!w.restore : p.kind === 'annex' ? true : p.kind === 'better' ? !!ROOM[p.room] : p.kind === 'ancient' && old.includes(id); }), all = new Set(ids), nodes = new Map();
  const wingOf = (room) => Object.keys(AREAS).find((a) => AREAS[a].rooms.includes(room) && all.has(a));
  for (const id of ids) {
    const p = PROJECTS[id], l = p.needs.filter(([k]) => ['open', 'built', 'bench'].includes(k)).map(([, k]) => k); if (p.room) l.push(wingOf(p.room));
    if (p.kind === 'better' && !p.wakes) { const t = EQUIP_SPOTS.find((s) => kindsOf(p).includes(s.type))?.type; l.push(WAKES[t] || Object.keys(UPGRADES).find((k) => t && UPGRADES[k].wakes === t)); }
    const needs = [...new Set(l)].filter((k) => all.has(k) && k !== id); if (!needs.length && w.restore && id !== 'relight') needs.push('relight');
    nodes.set(id, { id, strip: stripOf(p), needs, own: p.needs.find(([k, x]) => k === 'built' && PROJECTS[x].room === p.room)?.[1], mark: isMark(p), wings: p.needs.find(([k]) => k === 'wings')?.[1] || 0 });
  }
  // How far down it has to be, and in which band. Nothing is in an earlier band than what it waits for.
  const within = (f) => { const m = new Map(), go = (id) => { if (!m.has(id)) { m.set(id, 0); m.set(id, f(id, nodes.get(id).needs.map(go))); } return m.get(id); }; return go; };
  const first = (id) => { const p = PROJECTS[id]; return p.kind === 'wing' ? +(p.tier > 1) : p.kind === 'annex' ? 1 : p.kind === 'ancient' ? 1 + +['machine', 'whole'].includes(p.step) : p.kind === 'upgrade' ? p.age : ageOf(id); };
  const age = within((id, l) => Math.max(first(id), ...l)), deep = within((id, l) => 1 + Math.max(0, ...l)), above = new Map(), over = (id) => { if (!above.has(id)) { const s = new Set(); above.set(id, s); for (const k of nodes.get(id).needs) { s.add(k); for (const x of over(k)) s.add(x); } } return above.get(id); };
  for (const n of nodes.values()) { n.age = age(n.id); n.deep = deep(n.id); }
  // What is asked for by something else that is asked for need not be drawn twice.
  for (const n of nodes.values()) n.needs = n.needs.filter((k) => !n.needs.some((x) => x !== k && over(x).has(k)));

  const list = [...nodes.values()], strips = []; let col = 0;
  for (const [k] of STRIPS) { const mine = list.filter((n) => n.strip === k); if (!mine.length) continue; const cols = Math.max(1, ...[0, 1, 2].map((a) => Math.ceil(mine.filter((n) => n.age === a).length / WIDE))); strips.push({ id: k, col, cols }); col += cols; }
  const taken = new Set(), at = (c, r) => `${c}/${r}`, bands = []; let row = 0;
  for (const a of [0, 1, 2]) {
    const from = row; let last = from;
    for (const n of list.filter((x) => x.age === a).sort((x, y) => x.deep - y.deep || y.mark - x.mark)) {
      const s = strips.find((x) => x.id === n.strip), ups = n.needs.map((k) => nodes.get(k)); let r = Math.max(from, ...ups.map((u) => u.row + 1));
      // Some wait for a number of wings, whichever they are. They go under the first few.
      if (n.wings) r = Math.max(r, ...list.filter((x) => x.row != null && PROJECTS[x.id].kind === 'wing' && x.age < 1).map((x) => x.row + 1));
      const want = ups.find((u) => u.id === n.own && u.strip === n.strip)?.col ?? ups.find((u) => u.strip === n.strip)?.col ?? s.col + (s.cols - 1 >> 1);
      for (; ; r++) { const free = Array.from({ length: s.cols }, (_, i) => s.col + i).filter((c) => !taken.has(at(c, r))).sort((x, y) => Math.abs(x - want) - Math.abs(y - want)); if (free.length) { n.col = free[0]; break; } }
      n.row = r; taken.add(at(n.col, r)); last = Math.max(last, r);
      n.up = (ups.find((u) => u.id === n.own) || ups.sort((x, y) => (y.strip === n.strip) - (x.strip === n.strip) || y.row - x.row)[0])?.id || null;
    }
    row = last + 1; bands.push({ age: a, from, to: row });
  }
  return (kept = { key, nodes, strips, bands, cols: col, rows: row });
}
// What waits for it.
export const after = (w, id) => [...treeOf(w).nodes.values()].filter((n) => n.needs.includes(id)).map((n) => n.id);
// A wing that waits only for the reactor to be able to carry it.
export const heldBy = (w, id) => (w.restore && PROJECTS[id].kind === 'wing' && w.sealed.includes(id) && !active(w, id) && carried(w) >= carries(w) ? nextFeed(w) : null);
// Early, middle or late. Anything that is not on the tree goes by what it is made of.
export const eraOf = (w, id) => treeOf(w).nodes.get(id)?.age ?? (BETTER[id] ? ageOf(id) : 1);
// What could be begun now, with what matters most first.
export const nextUp = (w) => [...treeOf(w).nodes.values()].filter((n) => !whyNot(w, n.id)).sort((a, b) => b.mark - a.mark || a.age - b.age || a.row - b.row || a.col - b.col).map((n) => n.id);
