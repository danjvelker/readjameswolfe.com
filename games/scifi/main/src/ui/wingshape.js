// The outline of a whole wing: its rooms, with the walls and passages between them, and one smooth line
// round the outside. Worked out from the plan the first time that it is wanted.
import { MAP_W, MAP_H, AREAS } from '../data/ship.js?v=70777495eb';
import { grid, idx, T, ROOM, roomIdAt } from '../sim/map.js?v=70777495eb';

// The true outline of a room with its corners cut off, or a round one.
export const trim = (r) => { const { x, y, w, h } = r, c = r.shape?.cut; if (r.shape === 'round') return Array.from({ length: 48 }, (_, i) => [x + w / 2 * (1 + Math.cos(i * Math.PI / 24)), y + h / 2 * (1 + Math.sin(i * Math.PI / 24))]).flat(); return c && c.some(Boolean) ? [x + c[0], y, x + w - c[1], y, x + w, y + c[1], x + w, y + h - c[2], x + w - c[2], y + h, x + c[3], y + h, x, y + h - c[3], x, y + c[0]] : null; };

const near = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, y) < 3.3) near.push([x, y]);
export function wingShape(id) {
  const W = MAP_W + 4, H = MAP_H + 4, at = (x, y) => (y + 2) * W + x + 2, tiles = AREAS[id].rooms.flatMap((r) => ROOM[r].tiles), own = new Set(AREAS[id].rooms), on = new Uint8Array(W * H), ok = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
  // Rooms that stand apart are joined up by whatever lies between them, as long as it is not somebody else's room.
  const wide = new Uint8Array(W * H), grow = (from, to, v) => { for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (from[at(x, y)] === v) for (const [i, j] of near) if (ok(x + i, y + j)) to[at(x + i, y + j)] = v; };
  for (const t of tiles) on[at(t.x, t.y)] = 1; grow(on, wide, 1); const back = wide.slice(); grow(wide, back, 0); for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) { const r = roomIdAt(x, y); if (back[at(x, y)] && grid[idx(x, y)] !== T.VOID && (!r || own.has(r))) on[at(x, y)] = 1; }
  for (const t of tiles) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (ok(t.x + i, t.y + j) && grid[idx(t.x + i, t.y + j)] === T.WALL) on[at(t.x + i, t.y + j)] = 1; // and their own walls
  // Rooms further off than that are joined along the shortest passage to them.
  for (const t0 = tiles[0]; ;) {
    const free = (x, y) => { const r = ok(x, y) && roomIdAt(x, y); return ok(x, y) && grid[idx(x, y)] !== T.VOID && (!r || own.has(r)); }, from = new Int32Array(W * H).fill(-1), part = new Uint8Array(W * H), side = [1, -1, W, -W], q = [at(t0.x, t0.y)]; part[q[0]] = 1;
    while (q.length) { const k = q.pop(); for (const d of side) if (on[k + d] && !part[k + d]) { part[k + d] = 1; q.push(k + d); } }
    if (tiles.every((t) => part[at(t.x, t.y)])) break;
    let edge = []; for (let k = 0; k < part.length; k++) if (part[k]) { from[k] = k; edge.push(k); }
    let hit = -1; while (edge.length && hit < 0) { const next = []; for (const k of edge) for (const d of side) { const n = k + d, x = n % W - 2, y = (n / W | 0) - 2; if (hit >= 0 || from[n] >= 0 || !free(x, y)) continue; from[n] = k; if (on[n]) hit = n; next.push(n); } edge = next; }
    if (hit < 0) break; for (let k = hit; !part[k]; k = from[k]) { const x = k % W - 2, y = (k / W | 0) - 2; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (ok(x + i, y + j)) on[at(x + i, y + j)] = 1; }
  }
  // Holes are filled, so that there is one line and not several.
  const out = new Uint8Array(W * H), todo = [0]; out[0] = 1; while (todo.length) { const k = todo.pop(), x = k % W; for (const n of [x ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W]) if (n >= 0 && n < W * H && !out[n] && !on[n]) { out[n] = 1; todo.push(n); } }
  let f = Float32Array.from(out, (v) => 1 - v); for (let n = 0; n < 2; n++) { const q = f.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += f[(y + j) * W + x + i]; q[y * W + x] = s / 9; } f = q; }
  // Follow the line where it is half inside. Each square of four gives one short piece of it, or two.
  const L = 0.42, bits = []; for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const v = [f[y * W + x], f[y * W + x + 1], f[(y + 1) * W + x + 1], f[(y + 1) * W + x]], c = [[0, 0], [1, 0], [1, 1], [0, 1]], cuts = []; for (let i = 0; i < 4; i++) { const a = v[i], b = v[(i + 1) % 4]; if (a >= L !== b >= L) { const k = (L - a) / (b - a), p = c[i], q = c[(i + 1) % 4]; cuts.push([x - 1.5 + p[0] + (q[0] - p[0]) * k, y - 1.5 + p[1] + (q[1] - p[1]) * k]); } }
    for (let i = 0; i + 1 < cuts.length; i += 2) bits.push([cuts[i], cuts[i + 1]]);
  }
  // A notch that the smoothing closed off would leave a small ring of its own. Only the longest line is kept.
  const key = (p) => p.map((v) => v.toFixed(3)).join(), ends = new Map(), left = new Set(bits); let line = []; for (const b of bits) for (const p of b) ends.set(key(p), [...(ends.get(key(p)) || []), b]);
  for (const b of bits) if (left.delete(b)) { const one = [b]; for (let i = 0; i < one.length; i++) for (const p of one[i]) for (const n of ends.get(key(p))) if (left.delete(n)) one.push(n); if (one.length > line.length) line = one; }
  const xs = line.flatMap((l) => l.map((p) => p[0])), ys = line.flatMap((l) => l.map((p) => p[1])), x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
  const mid = tiles.reduce((m, t) => [m[0] + t.x / tiles.length, m[1] + t.y / tiles.length], [0.5, 0.5]);
  return { line, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, mid: { x: mid[0], y: mid[1] }, has: (x, y) => ok(x, y) && !out[at(x, y)] };
}
