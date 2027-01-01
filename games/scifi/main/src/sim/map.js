// The geometry of the ship in use, built from its data. Nothing in here is saved.
import { MAP_W, MAP_H, CORRIDORS, HUB, ROOMS, SHIP, AREAS, choose } from '../data/ship.js?v=69adc47630';
import { EQUIPMENT, PROPS, WALK_OVER } from '../data/equipment.js?v=69adc47630';

export const T = { VOID: 0, WALL: 1, CORRIDOR: 2, FLOOR: 3, DOOR: 4, HATCH: 5 };
export const idx = (x, y) => y * MAP_W + x;
// All of this belongs to whichever ship is in use. useShip() replaces it.
export let grid, blocked, roomGrid;
export let ROOM = {}; // by id
export let EQUIP_SPOTS = []; // {id, type, room, x, y, w, h, use:{x,y}}
export let PROP_SPOTS = []; // {type, room, x, y, w, h}: scenery, never saved or worn out
export let doorAt = new Map(); // tile index -> room id
export let HATCHES = []; // {x, y, dx, dy, name, out}: the ways outside
export let wingAt = new Map(); // corridor tile index -> wing
const fields = new Map();
let way = null, queue = null; // for each tile: 0 closed, 1 open, 2 space, 3 a hatch

// A room and any others that are more of the same. The Marigold has one of everything.
export const baseOf = (id) => ROOM[id]?.like || id;
const kin = new Map(); // room id -> ids, worked out as asked for
export const alike = (id) => { let l = kin.get(id); if (!l) { l = ROOMS.filter((r) => r.id === id || r.like === id).map((r) => r.id); const open = unsealed(l); kin.set(id, l = open.length ? open : l.length ? [stead(id)] : l); } return l; };
export const nearest = (x, y, id) => { const l = alike(id); return l.length < 2 ? l[0] : l.slice().sort((a, b) => roomDistance(x, y, a) - roomDistance(x, y, b))[0]; };

let using = null;
// Parts of a station may be behind a door that nobody has opened: no floor to walk on, and nothing in
// there that counts for anything. Which they are belongs to the voyage (`w.sealed`), and so do the things
// that nobody can make yet, so whoever looks at the ship says first whose it is: see board().
let shutRooms = new Set(), shutHalls = new Set(), held = new Set(), heldFor = null, lock = null, sealed = '';
export const shut = (room) => shutRooms.has(room);
export const shutHall = (wing) => shutHalls.has(wing);
export const unsealed = (ids) => (sealed ? ids.filter((r) => !shutRooms.has(r)) : ids);
export const lit = () => (sealed ? ROOMS.filter((r) => !shutRooms.has(r.id)) : ROOMS);
// Where people make do until the proper room can be got at.
const STEADS = { medbay: 'quartersA', medlab: 'quartersA', brig: 'storage', loading: 'hangar', observation: 'bridge', comms: 'bridge', ops: 'bridge', security: 'bridge', cargo: 'storage', armory: 'storage' };
export const stead = (room) => (shutRooms.has(room) ? STEADS[room] || 'common' : room);
export const barred = (item) => held.has(item);
const NOTHING_ICY = [];
export function seal(areas, ice = NOTHING_ICY) {
  const key = areas.join() + (ice.length ? '|' + ice.join() : ''); if (key === sealed) return; sealed = key; shutHalls = new Set(areas); shutRooms = new Set([...areas.flatMap((a) => AREAS[a].rooms), ...ice]); fields.clear(); kin.clear(); way = null; lock = null; if (!areas.length && !ice.length) return;
  lock = new Uint8Array(area()); for (const [i, wing] of wingAt) if (shutHalls.has(wing)) lock[i] = 1; for (const id of shutRooms) { for (const t of ROOM[id].tiles) lock[idx(t.x, t.y)] = 1; for (const d of ROOM[id].doors) lock[idx(d.x, d.y)] = 1; }
}
const NONE = NOTHING_ICY, NOTHING = new Set();
// `w.unfit`: a wing that was built and never fitted out. It is shut in the same way, on any ship (see digs.js).
export const closed = (w) => (w.unfit?.length ? [...(w.sealed || NONE), ...w.unfit] : w.sealed || NONE);
export function board(w) { useShip(w.ship); seal(closed(w), w.frozen || NONE); if ((w.locked || null) !== heldFor) { heldFor = w.locked || null; held = heldFor ? new Set(heldFor) : NOTHING; } }
export function useShip(id) { if (id === using) return; if (id !== SHIP.id) choose(id); build(); using = id; }

const parse = (list) => !list ? [] : list.split(', ').map((s) => { const [type, x, y, side] = s.split(' '); return { type, x: +x, y: +y, side }; });
const block = (s) => { for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) blocked[idx(x, y)] = 1; };
function inside(r, x, y) {
  if (r.shape?.plan) return SHIP.plan[r.y + y][r.x + x] === r.shape.plan;
  if (r.shape === 'round') return Math.hypot((x + 0.5 - r.w / 2) / (r.w / 2), (y + 0.5 - r.h / 2) / (r.h / 2)) < 1;
  const [nw, ne, se, sw] = r.shape?.cut || [0, 0, 0, 0], X = r.w - 1 - x, Y = r.h - 1 - y;
  return x + y >= nw && X + y >= ne && X + Y >= se && x + Y >= sw;
}
function build() {
  grid = new Uint8Array(MAP_W * MAP_H); blocked = new Uint8Array(MAP_W * MAP_H); roomGrid = new Int8Array(MAP_W * MAP_H).fill(-1);
  ROOM = {}; EQUIP_SPOTS = []; PROP_SPOTS = []; doorAt = new Map(); wingAt = new Map(); fields.clear(); kin.clear(); way = null; lock = null; sealed = ''; shutRooms = new Set(); shutHalls = new Set();
  const corridor = (x, y, wing) => { grid[idx(x, y)] = T.CORRIDOR; wingAt.set(idx(x, y), wing); };
  for (const c of CORRIDORS) for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) corridor(x, y, c.wing);

  if (SHIP.plan) SHIP.plan.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (SHIP.walks[row[x]]) corridor(x, y, SHIP.walks[row[x]]); });
  else for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) { const d = Math.hypot(x + 0.5 - HUB.x, y + 0.5 - HUB.y); if (d > HUB.inner && d < HUB.outer) corridor(x, y, 'hub'); }
  // A long ring. `parts` are where, going round, it becomes somebody else's.
  if (SHIP.ring) { const q = SHIP.ring; for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) { const dx = x + 0.5 - q.x, dy = y + 0.5 - q.y, d = Math.hypot(dx, dy); let a = Math.atan2(dy, dx) * 180 / Math.PI; while (a < q.from) a += 360; if (d > q.inner && d < q.outer && a <= q.to && grid[idx(x, y)] === T.VOID) corridor(x, y, q.parts.filter((p) => a >= p[0]).at(-1)?.[1] || q.wing); } }
  const fit = (room, r, list = r.fit) => { for (const p of parse(list)) {
    const e = EQUIPMENT[p.type], x = r.x + p.x, y = r.y + p.y, mx = x + Math.floor(e.w / 2);
    const use = e.seat ? { x: mx, y: y + Math.floor(e.h / 2) } : { x: mx, y: p.side === 'n' ? y - 1 : y + e.h };
    const spot = { id: EQUIP_SPOTS.length, type: p.type, room: r.id, x, y, w: e.w, h: e.h, use, seat: !!e.seat };
    EQUIP_SPOTS.push(spot); room.equip.push(spot); if (!e.seat) block(spot);
  } };
  ROOMS.forEach((r, index) => {
    const room = { ...r, index, doors: [], equip: [], free: [], tiles: [] };
    ROOM[r.id] = room;
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (inside(r, x, y)) { const t = { x: r.x + x, y: r.y + y }; room.tiles.push(t); grid[idx(t.x, t.y)] = T.FLOOR; roomGrid[idx(t.x, t.y)] = index; }
    for (const [x, y, way] of r.doors) for (let i = 0; i < 2; i++) { const d = { x: x + (way === 'h' ? i : 0), y: y + (way === 'v' ? i : 0), way }; room.doors.push(d); grid[idx(d.x, d.y)] = T.DOOR; doorAt.set(idx(d.x, d.y), r.id); }
    if (!r.late) fit(room, r);
    for (const p of parse(r.props)) { const [w, h] = PROPS[p.type], s = { type: p.type, room: r.id, x: r.x + p.x, y: r.y + p.y, w, h }; PROP_SPOTS.push(s); if (!WALK_OVER.has(p.type)) block(s); }
    if (!r.late) room.free = room.tiles.filter((t) => !blocked[idx(t.x, t.y)]);
  });
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    if (grid[idx(x, y)] !== T.VOID) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < MAP_W && ny < MAP_H && grid[idx(nx, ny)] > T.WALL) grid[idx(x, y)] = T.WALL;
    }
  }
  // Outside. The first hatch is the one in the hangar; a few passages end in small ones of their own.
  const { hatches, outside } = SHIP; HATCHES = hatches.map((q) => { let { x, y } = q; for (; grid[idx(x, y)] !== T.VOID; x += q.dx, y += q.dy) if (grid[idx(x, y)] === T.WALL) grid[idx(x, y)] = T.HATCH; return { ...q, name: q.name || 'the hangar hatch', out: { x, y } }; });
  for (const p of parse(outside)) { const e = EQUIPMENT[p.type], use = { x: p.x + Math.floor(e.w / 2), y: p.side === 'n' ? p.y - 1 : p.y + e.h }, spot = { id: EQUIP_SPOTS.length, type: p.type, room: 'hangar', outside: true, x: p.x, y: p.y, w: e.w, h: e.h, use }; EQUIP_SPOTS.push(spot); block(spot); }
  // The engine bells are part of the hull, and machines like any other. They come last, so that nothing else changes its number.
  for (const [x, wide, y] of SHIP.bells) { const h = EQUIPMENT.mainengine.h, spot = { id: EQUIP_SPOTS.length, type: 'mainengine', room: 'hangar', outside: true, x, y, w: wide, h, use: { x: x + Math.floor(wide / 2), y: y + h } }; EQUIP_SPOTS.push(spot); block(spot); }
  // Except for the rooms that were added later still.
  for (const r of ROOMS) if (r.late) { const room = ROOM[r.id]; fit(room, r); room.free = room.tiles.filter((t) => !blocked[idx(t.x, t.y)]); }
  for (const id in SHIP.more || {}) { const room = ROOM[id]; fit(room, room, SHIP.more[id]); room.free = room.tiles.filter((t) => !blocked[idx(t.x, t.y)]); }
}
useShip(SHIP.id);

export const walkable = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && grid[idx(x, y)] !== T.WALL && !blocked[idx(x, y)] && !(lock && lock[idx(x, y)]);
// Beyond the hatch there is no floor, only a line to hold on to.
export const outdoors = (x, y) => grid[idx(x, y)] === T.VOID;
export const OUTSIDE = () => EQUIP_SPOTS.filter((s) => s.outside);
export const roomIdAt = (x, y) => { const r = roomGrid[idx(x, y)]; return r < 0 ? null : ROOMS[r].id; };

// Pathfinding: one breadth-first distance field per destination tile, cached.
const area = () => MAP_W * MAP_H;
function survey() {
  way = new Uint8Array(area()); queue = new Int32Array(area());
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (walkable(x, y)) { const t = grid[idx(x, y)]; way[idx(x, y)] = t === T.VOID ? 2 : t === T.HATCH ? 3 : 1; }
}
export function distanceField(tx, ty) {
  const key = idx(tx, ty);
  let f = fields.get(key);
  if (f) { if (fields.size > 40) { fields.delete(key); fields.set(key, f); } return f; } // the ones in use stay
  if (!way) survey();
  // At most 13 MB of them. They are quick to rebuild, and the oldest is written over.
  if (fields.size >= 6.5e6 / area()) { const old = fields.keys().next().value; f = fields.get(old); fields.delete(old); } else f = new Uint16Array(area());
  f.fill(65535); const inn = !outdoors(tx, ty), wide = MAP_W, last = area() - wide, q = queue; let n = 1; q[0] = key; f[key] = 0;
  for (let i = 0; i < n; i++) {
    const k = q[i], d = f[k] + 1, x = k % wide, space = inn && way[k] === 2; // nobody goes round by the outside to get to dinner
    let m = k + 1; if (x < wide - 1 && way[m] && f[m] === 65535 && !(space && way[m] === 3)) { f[m] = d; q[n++] = m; }
    m = k - 1; if (x > 0 && way[m] && f[m] === 65535 && !(space && way[m] === 3)) { f[m] = d; q[n++] = m; }
    m = k + wide; if (k < last && way[m] && f[m] === 65535 && !(space && way[m] === 3)) { f[m] = d; q[n++] = m; }
    m = k - wide; if (k >= wide && way[m] && f[m] === 65535 && !(space && way[m] === 3)) { f[m] = d; q[n++] = m; }
  }
  fields.set(key, f);
  return f;
}
export function nextStep(x, y, tx, ty, flip) {
  const f = distanceField(tx, ty), d = f[idx(x, y)];
  if (d === 0 || d === 65535) return null;
  const opts = flip ? [[x, y + 1], [x, y - 1], [x + 1, y], [x - 1, y]] : [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
  for (const [nx, ny] of opts) if (walkable(nx, ny) && f[idx(nx, ny)] < d) return { x: nx, y: ny };
  return null;
}
export const roomDistance = (x, y, roomId) => { const d = ROOM[roomId].doors[0]; return distanceField(d.x, d.y)[idx(x, y)]; };
