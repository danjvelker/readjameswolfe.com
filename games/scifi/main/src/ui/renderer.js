// Draws the ship. Reads the world; never changes it.
import { createFights } from './fights.js?v=69adc47630';
import { MAP_W, MAP_H, ROOMS, AREAS, CORRIDORS, wingName, WINGS, BELLS, HUB, SHIP } from '../data/ship.js?v=69adc47630';
import { idx, grid, T, EQUIP_SPOTS, PROP_SPOTS, ROOM, roomIdAt, roomGrid, doorAt, outdoors, shut, shutHall, wingAt, walkable, closed as closedOf } from '../sim/map.js?v=69adc47630';
import { PROJECTS } from '../sim/restore.js?v=69adc47630';
import { active, share } from '../sim/restore.js?v=69adc47630';
import { DEPARTMENTS } from '../data/jobs.js?v=69adc47630';
import { craftData } from '../sim/missions.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { crewSpriteLarge, drawCreature, drawHand, shade } from './sprites.js?v=69adc47630';
import { cropSprite } from './art.js?v=69adc47630';
import { drawShip } from './tiles.js?v=69adc47630';
import { S } from './brush.js?v=69adc47630';
import { createShows, flightPose, parkedAngle } from './shows.js?v=69adc47630';
import { sceneStep } from '../sim/scenes.js?v=69adc47630';
import { equipName } from '../sim/systems.js?v=69adc47630';
import { areaOf } from '../sim/troubles.js?v=69adc47630';
import { wingShape, trim } from './wingshape.js?v=69adc47630';
import { createBackdrop } from './backdrop.js?v=69adc47630';
import { createFloaters } from './floaters.js?v=69adc47630';

const U = S / 16; // crew, bubbles and creatures are designed on a 16-pixel tile

// `light` draws less for devices that struggle.
export function createRenderer(canvas, light = false) {
  const g = canvas.getContext('2d', { alpha: false }), cam = { x: HUB.x, y: HUB.y, z: 16 };
  let W = 0, H = 0, dpr = 1, built = null, touched = false;
  const shows = createShows(g), glow = {}; let lit = 0; // how bright each room's lights are; they fade when a room empties
  const paths = {}; // room outlines, for shading and for the selection mark

  const shapes = {}, shapeOf = (id) => { const q = (shapes[id] ||= wingShape(id)); if (!q.edge) { q.edge = new Path2D(); for (const [a, b] of q.line) { q.edge.moveTo(a[0] * S, a[1] * S); q.edge.lineTo(b[0] * S, b[1] * S); } } return q; }; // one line round a whole wing
  // What nobody has got into is dark: a sheet laid over it, painted again only when a wing is opened.
  // Where it meets the part with people in it there is a shut door, with stripes on it.
  let veil = null, doorsShut = [];
  function cover(w) {
    const gone = closedOf(w), key = SHIP.id + gone.join() + '|' + (w.frozen || []).join(); if (veil?.key === key) return veil; const k = 8, c = document.createElement('canvas'); c.width = MAP_W * k; c.height = MAP_H * k; const x = c.getContext('2d'); x.lineJoin = 'round'; doorsShut = [];
    // The rooms, passages and pieces of the ring that `mine` says yes to, as one shape.
    const shape = (rooms, mine) => {
      const p = new Path2D(), q = SHIP.ring; for (const r of rooms) { const o = SHIP.outlines?.[r] || trim(ROOM[r]), { x: X, y: Y, w: W2, h: H2 } = ROOM[r]; if (o) { for (let i = 0; i < o.length; i += 2) p[i ? 'lineTo' : 'moveTo'](o[i] * k, o[i + 1] * k); p.closePath(); } else p.rect(X * k, Y * k, W2 * k, H2 * k); }
      for (const h of CORRIDORS) if (mine(h.wing)) p.rect(h.x * k, h.y * k, h.w * k, h.h * k); const arcs = q ? [[q.from, q.wing], ...q.parts] : []; for (const [i, [from, wing]] of arcs.entries()) if (mine(wing)) { const a = from * Math.PI / 180, b = (arcs[i + 1]?.[0] ?? q.to) * Math.PI / 180; p.moveTo((q.x + Math.cos(a) * q.outer) * k, (q.y + Math.sin(a) * q.outer) * k); p.arc(q.x * k, q.y * k, q.outer * k, a, b); p.arc(q.x * k, q.y * k, q.inner * k, b, a, true); p.closePath(); } return p;
    };
    x.lineJoin = 'miter';
    // All of them go on one sheet, which is laid over the ship once: where two of them meet, it is no darker than anywhere else.
    if (gone.length) {
      const p = shape(gone.flatMap((id) => AREAS[id].rooms), (wing) => gone.includes(wing));
      const one = document.createElement('canvas'); one.width = c.width; one.height = c.height; const y = one.getContext('2d'); y.lineJoin = 'miter'; y.lineWidth = 2 * k; y.fillStyle = y.strokeStyle = '#07040d'; y.fill(p); y.stroke(p); y.globalCompositeOperation = 'source-atop';
      // There is no air in any of them, and there are a few stars to be seen through the holes.
      for (let i = 0; i < 900; i++) { y.fillStyle = i % 5 ? '#ffffff50' : '#cfe4ffa0'; y.fillRect(rnd(i, 12.9898) * c.width, rnd(i, 78.233) * c.height, 1, 1); }
      x.globalAlpha = 0.88; x.drawImage(one, 0, 0);
    }
    // Whatever is open is cut out of the dark again, with its own half of every wall: the edge follows the walls, and nothing falls across a passage that people use.
    if (gone.length) { const dark = new Set(gone.flatMap((id) => AREAS[id].rooms)), p = shape(ROOMS.map((r) => r.id).filter((r) => !dark.has(r)), (wing) => !wing || !gone.includes(wing)); x.save(); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; x.lineWidth = k; x.fill(p); x.stroke(p); x.restore(); }
    // A room that has been found frozen can be seen into, through ice, thickest along the walls.
    for (const id of w.frozen || []) {
      const o = trim(ROOM[id]), { x: X, y: Y, w: W2, h: H2 } = ROOM[id], p = new Path2D(); if (o) { for (let i = 0; i < o.length; i += 2) p[i ? 'lineTo' : 'moveTo'](o[i] * k, o[i + 1] * k); p.closePath(); } else p.rect(X * k, Y * k, W2 * k, H2 * k);
      x.save(); x.clip(p); x.globalAlpha = 1; x.fillStyle = '#1c3a5ea6'; x.fill(p); x.strokeStyle = '#a9d6f530'; for (const n of [4, 2.8, 1.8, 0.9]) { x.lineWidth = n * k; x.stroke(p); } for (let i = 0; i < W2 * H2 * 2; i++) { x.fillStyle = i % 3 ? '#d8efff40' : '#f2faffb0'; x.fillRect(Math.round((X + rnd(i, 12.9898) * W2) * k), Math.round((Y + rnd(i, 78.233) * H2) * k), i % 4 ? 1 : 2, 1); } x.restore();
    }
    // The doors. A passage has one straight door across the end of it, and the ring one across the ring, however the tiles fall.
    const mine = (X, Y) => { const at = idx(X, Y), wing = wingAt.get(at), d = doorAt.get(at); return wing ? shutHall(wing) : d ? shut(d) : false; }, inside = (h, X, Y) => X >= h.x && X < h.x + h.w && Y >= h.y && Y < h.y + h.h, ends = new Map(); let ringed = false;
    for (let Y = 1; Y < MAP_H - 1; Y++) for (let X = 1; X < MAP_W - 1; X++) if (mine(X, Y)) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (walkable(X + i, Y + j) && grid[idx(X + i, Y + j)] === T.CORRIDOR) {
      if (doorAt.has(idx(X, Y))) { doorsShut.push({ x: X + 0.5 + i * 0.32, y: Y + 0.5 + j * 0.32, len: 1, turn: i ? Math.PI / 2 : 0 }); continue; }
      const own = CORRIDORS.find((h) => shutHall(h.wing) && inside(h, X, Y)), h = own || CORRIDORS.find((q) => !shutHall(q.wing) && inside(q, X + i, Y + j)); if (!h) { ringed = true; continue; }
      const flat = h.w > h.h; if (flat ? !i : !j) continue; const d = (flat ? i : j) * (own ? 1 : -1), line = flat ? (i > 0 ? X + 1 : X) : j > 0 ? Y + 1 : Y, k2 = CORRIDORS.indexOf(h) * 2 + (d > 0), was = ends.get(k2); // `d`: which way out of the passage
      if (!was) ends.set(k2, { h, flat, d, own, line }); else was.line = own ? (d > 0 ? Math.min(was.line, line) : Math.max(was.line, line)) : d > 0 ? Math.max(was.line, line) : Math.min(was.line, line);
    }
    for (const { h, flat, d, own, line } of ends.values()) {
      // Where a passage opens off the ring, the door follows the curve of the ring.
      const q = SHIP.ring, R = q ? q.outer + 0.3 : 0, across = !q ? 0 : flat ? h.y + h.h / 2 - q.y : h.x + h.w / 2 - q.x, along = Math.sqrt(Math.max(0, R * R - across * across)) * -d, on = q ? (flat ? q.x : q.y) + along : Infinity; // out of the passage is towards the ring, so this is the near side of it
      if (Math.abs(on - line) < 3) { const a = flat ? Math.atan2(across, along) : Math.atan2(along, across); doorsShut.push({ x: q.x + Math.cos(a) * R, y: q.y + Math.sin(a) * R, len: Math.min(4.5, (flat ? h.h : h.w) / Math.abs(flat ? Math.cos(a) : Math.sin(a)) + 0.3), turn: a + Math.PI / 2 }); continue; }
      doorsShut.push(flat ? { x: line - d * 0.2, y: h.y + h.h / 2, len: h.h, turn: Math.PI / 2 } : { x: h.x + h.w / 2, y: line - d * 0.2, len: h.w, turn: 0 });
      if (own) { const far = 2.5; x.save(); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; if (flat) x.fillRect((d > 0 ? line : line - far) * k, (h.y - 0.5) * k, far * k, (h.h + 1) * k); else x.fillRect((h.x - 0.5) * k, (d > 0 ? line : line - far) * k, (h.w + 1) * k, far * k); x.restore(); } // the doorway itself is in the light
    }
    if (ringed && SHIP.ring) { const q = SHIP.ring, arcs = [[q.from, q.wing], ...q.parts]; arcs.forEach(([from, wing], i) => { if (i && shutHall(wing) !== shutHall(arcs[i - 1][1])) { const a = from * Math.PI / 180, m = (q.inner + q.outer) / 2; doorsShut.push({ x: q.x + Math.cos(a) * m, y: q.y + Math.sin(a) * m, len: q.outer - q.inner, turn: a }); } }); }
    return (veil = { key, c });
  }
  function shutWings(w, now) {
    g.imageSmoothingEnabled = true; g.drawImage(cover(w).c, 0, 0, MAP_W * S, MAP_H * S);
    for (const [n, d] of doorsShut.entries()) { // black and yellow, with a red lamp in the middle that comes and goes
      const l = d.len * S; g.save(); g.translate(d.x * S, d.y * S); g.rotate(d.turn); g.fillStyle = '#1c1424'; g.fillRect(-l / 2, -7, l, 14); g.beginPath(); g.rect(-l / 2 + 1, -5, l - 2, 10); g.clip(); g.fillStyle = '#e6b83a';
      for (let a = -l / 2 - 14; a < l / 2 + 14; a += 14) { g.beginPath(); g.moveTo(a, 6); g.lineTo(a + 7, 6); g.lineTo(a + 17, -6); g.lineTo(a + 10, -6); g.fill(); } if (Math.floor(now / 900 + n) % 2) dot('#ff4e3e', -3, -3, 6, 6); g.restore();
    }
    g.imageSmoothingEnabled = cam.z * dpr / S < 1;
  }
  const names = {}; // where each room's name goes: over the top of the wall, above its middle
  let pads = []; // where the middle of each craft stands
  function build() {
    if (built) { touched = false; for (const o of [glow, paths, shapes]) for (const k in o) delete o[k]; }
    built = SHIP.id; pads = ['bigpad', 'pad'].flatMap((t) => PROP_SPOTS.filter((p) => p.type === t).map((p) => [p.x + p.w / 2, p.y + p.h / 2]));
    for (const r of ROOMS) {
      const fill = new Path2D(), edge = new Path2D(), room = ROOM[r.id], own = (x, y) => roomGrid[idx(x, y)] === room.index;
      const rim = SHIP.outlines?.[r.id] || (SHIP.ring && trim(r)); if (rim) for (const p of [fill, edge]) { for (let i = 0; i < rim.length; i += 2) p[i ? 'lineTo' : 'moveTo'](rim[i] * S, rim[i + 1] * S); p.closePath(); }
      else for (const { x, y } of room.tiles) {
        const X = x * S, Y = y * S; fill.rect(X, Y, S, S);
        for (const [dx, dy, a, b, c, d] of [[0, -1, 0, 0, S, 0], [0, 1, 0, S, S, S], [-1, 0, 0, 0, 0, S], [1, 0, S, 0, S, S]]) if (!own(x + dx, y + dy)) { edge.moveTo(X + a, Y + b); edge.lineTo(X + c, Y + d); }
      }
      const m = room.tiles.reduce((n, t) => n + t.x + 0.5, 0) / room.tiles.length, col = room.tiles.filter((t) => Math.abs(t.x + 0.5 - m) < 1.6); names[r.id] = SHIP.walks ? { x: m, y: Math.min(...col.map((t) => t.y)) - 0.75, w: Math.max(...room.tiles.map((t) => t.x)) - Math.min(...room.tiles.map((t) => t.x)) + 1 } : { x: r.x + r.w / 2, y: r.y - 0.75, w: r.w + 1 };
      paths[r.id] = { fill, edge };
    }
  }
  function resize() {
    const q = canvas.getBoundingClientRect(); if (!q.width) return;
    dpr = Math.min(light ? 1 : 2, window.devicePixelRatio || 1); W = q.width; H = q.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (!touched) { cam.z = W < 700 ? 14 : 18; cam.x = HUB.x; cam.y = HUB.y; }
    clampCam();
  }
  const fitZoom = () => Math.min(W / (MAP_W + 1), H / (MAP_H + 1));
  function clampCam() { cam.z = Math.max(fitZoom() * 0.6, Math.min(72, cam.z)); cam.x = Math.max(0, Math.min(MAP_W, cam.x)); cam.y = Math.max(0, Math.min(MAP_H, cam.y)); }
  const toWorld = (px, py) => ({ x: (px - W / 2) / cam.z + cam.x, y: (py - H / 2) / cam.z + cam.y });
  function zoomAt(px, py, k) { touched = true; const a = toWorld(px, py); cam.z *= k; clampCam(); const b = toWorld(px, py); cam.x += a.x - b.x; cam.y += a.y - b.y; clampCam(); }

  function positionOf(c, alpha) {
    const t = c.trail || [], n = t.length - 1; if (n <= 0) return { x: c.x, y: c.y, moving: false };
    // Everyone walks at one speed: a short last leg ends early instead of slowing down.
    const f = Math.min(n - 0.0001, alpha * (c.act?.phase === 'travel' ? n : Math.max(3, n))), i = Math.floor(f), k = f - i; if (f > n - 0.001) return { x: c.x, y: c.y, moving: false };
    return { x: t[i].x + (t[i + 1].x - t[i].x) * k, y: t[i].y + (t[i + 1].y - t[i].y) * k, moving: true };
  }

  // Between stars. The ship is going up the screen, so they fall past it from top to bottom like snow: small
  // and slow a long way off, larger and quicker near by. Now and then something very large and very far away
  // goes by behind them, slowly.
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, rnd = (i, k) => { const v = Math.sin(i * k + k) * 43758.5453; return v - Math.floor(v); };
  const flakes = Array.from({ length: light ? 170 : 460 }, (_, i) => { const d = rnd(i, 12.9898) ** 1.7; return { x: rnd(i, 78.233), y: rnd(i, 37.719), v: 0.16 + d * 1.45, r: 0.4 + d * 0.65, a: 0.35 + d * 0.6, sway: rnd(i, 4.898) * 7, c: ['#ffffff', '#cfe4ff', '#ffe9c8', '#e6dcff'][i % 4] }; }).sort((a, b) => a.v - b.v);
  const behind = createBackdrop(g, light, (k) => wonder(k)), fights = createFights(g, light), floats = createFloaters(g, (id) => padAt(id));
  let fell = 0, last = 0, leg = null; const deepSky = {};
  // A spiral galaxy, a cluster of stars or a lit cloud, painted once.
  function wonder(k) {
    if (deepSky[k]) return deepSky[k]; const N = 340, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), kind = k % 3, h = (i, q) => rnd(i + k * 977, q), mist = (X, Y, q, col, a) => { const m = x.createRadialGradient(X, Y, 0, X, Y, q); m.addColorStop(0, col + a); m.addColorStop(1, col + '00'); x.fillStyle = m; x.fillRect(X - q, Y - q, q * 2, q * 2); }, dots = (n, f) => { for (let i = 0; i < n; i++) { const [X, Y, q, col, a] = f(i); x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.arc(X, Y, q, 0, 7); x.fill(); } x.globalAlpha = 1; };
    x.translate(N / 2, N / 2); x.rotate(h(1, 3.3) * 6);
    if (kind === 0) { const [core, arm] = [['#ffe2b0', '#9fb8ff'], ['#ffd0c0', '#c8a8f0']][(k / 3 | 0) % 2]; x.scale(1, 0.46); for (let i = 0; i < 70; i++) { const t = i / 70, a = t * 7.4 + (i % 2) * Math.PI, q = 14 + t * 118; mist(Math.cos(a) * q, Math.sin(a) * q, 30 - t * 10, arm, '1c'); } mist(0, 0, 66, core, 'a0'); mist(0, 0, 24, '#ffffff', 'c0'); dots(700, (i) => { const t = h(i, 5.1) ** 0.8, a = t * 7.4 + (i % 2) * Math.PI + (h(i, 7.7) - 0.5) * 0.9, q = 10 + t * 126; return [Math.cos(a) * q, Math.sin(a) * q, 0.5 + h(i, 9.1) * 0.8, i % 3 ? arm : '#ffffff', 0.25 + h(i, 2.3) * 0.5]; }); }
    else if (kind === 1) { mist(0, 0, 96, '#ffe0b0', '38'); mist(0, 0, 34, '#fff2d8', '60'); dots(620, (i) => { const q = h(i, 5.1) ** 2.1 * 140, a = h(i, 7.7) * 6.2832; return [Math.cos(a) * q, Math.sin(a) * q, 0.5 + h(i, 9.1) ** 3 * 1.6, ['#ffe9c8', '#ffffff', '#cfe4ff', '#ffc9a0'][i % 4], 0.35 + h(i, 2.3) * 0.6]; }); }
    else { const cs = [['#d86a9a', '#6a8ae0'], ['#4fb0a8', '#e09a5a']][(k / 3 | 0) % 2]; for (let i = 0; i < 26; i++) { const a = h(i, 5.1) * 6.2832, q = h(i, 7.7) * 92; mist(Math.cos(a) * q, Math.sin(a) * q * 0.6, 34 + h(i, 9.1) * 34, cs[i % 2], '20'); } dots(60, (i) => { const a = h(i, 3.1) * 6.2832, q = h(i, 4.7) * 110; return [Math.cos(a) * q, Math.sin(a) * q * 0.6, 0.6 + h(i, 9.1) ** 3 * 1.8, '#ffffff', 0.4 + h(i, 2.3) * 0.5]; }); }
    return (deepSky[k] = c);
  }
  function falling(w, now, alpha) {
    const j = w.jump, t = w.t + alpha * 2, k = ease(Math.min(1, (t - j.t) / 80, (j.until - t) / 80)) * (calm ? 0.05 : 1), wide = canvas.width, high = canvas.height; if (leg !== j.t) { leg = j.t; fell = Math.ceil(fell * 0.026) / 0.026; } fell += Math.min(120, now - last) / 1000 * k; last = now;
    const far = fell * 0.026, n = Math.floor(far), f = far - n, q = Math.min(wide, high) * (0.42 + rnd(n, 6.1) * 0.4); if (rnd(n, 2.7) < 0.75 || !n) { g.globalAlpha = 0.62; g.drawImage(wonder(Math.floor(rnd(n, 8.3) * 6)), wide * (0.08 + rnd(n, 5.9) * 0.84) - q / 2 - cam.x * 0.4 * dpr, -q + (high + q) * f, q, q); }
    for (const s of flakes) { const y = ((s.y + fell * s.v) % 1) * (high + 12 * dpr) - 6 * dpr, x = (((s.x * wide - cam.x * 2.6 * s.v * dpr) % wide + wide) % wide) + Math.sin(fell * 0.9 + s.sway) * 2 * s.v * dpr; g.globalAlpha = s.a; g.fillStyle = s.c; g.beginPath(); g.arc(x, y, s.r * dpr, 0, 7); g.fill(); }
    g.globalAlpha = 1; behind.ends(j, t, now, W, H, dpr, cam);
  }
  const ease = (v) => { v = Math.max(0, v); return 0.02 + 0.98 * v * v * (3 - 2 * v); };

  function draw(w, alpha, sel, now) {
    if (built !== SHIP.id) { const first = !built; build(); if (!first) resize(); } if (!W) resize(); if (!W) return;
    const z = cam.z * dpr, s = z / S, a = toWorld(0, 0), b = toWorld(W, H), seen = (e, m = 2) => e.x + e.w > a.x - m && e.x < b.x + m && e.y + e.h > a.y - m && e.y < b.y + m;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0d0914'; g.fillRect(0, 0, canvas.width, canvas.height);
    if (w.jump) falling(w, now, alpha); else behind.draw(w, now, W, H, dpr, cam, alpha);
    const ox = Math.round(canvas.width / 2 - cam.x * z), oy = Math.round(canvas.height / 2 - cam.y * z);
    const fight = fights.frame(w, now, W, H, dpr, cam); fights.foe(fight); drawShip(g, s, ox, oy, canvas.width, canvas.height, light);
    g.setTransform(s, 0, 0, s, ox, oy); g.imageSmoothingEnabled = s < 1;
    const close = cam.z > 9 && !light;
    flames(w, now); if (closedOf(w).length || w.frozen?.length) shutWings(w, now);
    for (const e of EQUIP_SPOTS) {
      if (!seen(e) || (e.room && shut(e.room))) continue; const q = w.equip[e.id], X = e.x * S, Y = e.y * S;
      if (e.type === 'tray') g.drawImage(cropSprite(e.id % 4, Math.min(5, Math.floor(q.growth / 18)), q.health < 40 ? 1 : 0), X - 4, Y - 20);
      if (close && !q.broken && !q.off && (e.outside || w.rooms[e.room].power > 0.4)) LIVE[e.type]?.(X, Y, now, e);
      if (q.off && close) { g.fillStyle = 'rgba(20,12,34,.42)'; g.fillRect(X + 1, Y - 14, e.w * S - 2, e.h * S + 12); }
      if (q.broken && Math.floor(now / 500) % 2) { const m = X + e.w * S / 2; g.fillStyle = '#1c1424'; g.fillRect(m - 7, Y - 20, 14, 26); g.fillStyle = '#ff7d5c'; g.fillRect(m - 5, Y - 18, 10, 22); g.fillStyle = '#fff'; g.fillRect(m - 2, Y - 15, 4, 10); g.fillRect(m - 2, Y - 3, 4, 4); }
    }
    if (close) for (const e of PROP_SPOTS) if (LIVE[e.type] && seen(e) && !(e.room && shut(e.room))) LIVE[e.type](e.x * S, e.y * S, now, e);
    const { rooms: hot, wings: whole } = needy(w), use = {}, fade = Math.min(1, (now - lit) / 700); lit = now;
    for (const c of w.crew) if (c.room && c.status !== 'dead') use[c.room] = Math.max(use[c.room] || 0, c.act?.kind === 'sleep' && c.act.phase === 'do' ? 0.35 : 1);
    for (const r of ROOMS) { const to = w.rooms[r.id].hazard ? 1 : use[r.id] || 0; glow[r.id] = glow[r.id] == null ? to : glow[r.id] + (to - glow[r.id]) * fade; }
    for (const r of ROOMS) {
      if (!seen(r) || shut(r.id)) continue; const q = w.rooms[r.id], p = paths[r.id], t = ROOM[r.id].tiles;
      if (q.clutter > 28) litter(t, q.clutter, r.id.length);
      if (q.dirt > 45) { g.fillStyle = `rgba(50,34,20,${(q.dirt - 45) / 150})`; for (let i = 0; i < 18; i++) { const c = t[(i * 53) % t.length], x = c.x * S + (i * 7) % 18, y = c.y * S + (i * 11) % 20; g.fillRect(x, y, 13, 5); g.fillRect(x + 3, y - 2, 7, 9); } }
      const dark = Math.max((1 - q.power) * 0.7, (1 - (r.id === 'reactor' && w.reactor.online ? Math.max(0.75, glow[r.id]) : glow[r.id])) * 0.56);
      if (dark > 0.02) { g.fillStyle = `rgba(10,6,24,${dark})`; g.fill(p.fill); }
      if (q.hazard) hazard(q.hazard, p.fill, t, now);
      if (hot[r.id]) aura(p.edge, hot[r.id], now, s);
      if (q.access !== 'open') { g.fillStyle = q.access === 'closed' ? '#c8434b' : '#e6c86a'; for (const d of ROOM[r.id].doors) d.way === 'h' ? g.fillRect(d.x * S, d.y * S + 12, S, 8) : g.fillRect(d.x * S + 12, d.y * S, 8, S); }
      if (sel?.type === 'room' && sel.id === r.id) { g.strokeStyle = '#ffe08a'; g.lineCap = 'square'; g.lineWidth = Math.max(3, 2 / s * dpr); g.stroke(p.edge); }
    }
    for (const id in whole) aura(shapeOf(id).edge, whole[id], now, s);
    if (sel?.type === 'wing') { g.strokeStyle = '#ffe08a'; g.lineCap = 'round'; g.lineWidth = Math.max(4, 2.4 / s * dpr); g.stroke(shapeOf(sel.id).edge); }
    const place = (id) => { const c = w.crew[id]; return c && c.status !== 'away' && c.room !== null ? positionOf(c, alpha) : c?.status === 'dead' ? { x: c.x, y: c.y } : null; };
    shows.reactor(w, now); shows.under(w, now); shows.pads(w, pads, alpha, now);
    for (const c of w.craft) if (!c.flight || c.flight.phase === 'prep') { const i = c.wreck ? wreckArt(w, c) : craftArt(c), [x, y] = pads[c.id]; g.save(); g.translate(x * S, y * S); g.rotate(parkedAngle()); g.drawImage(i, -i.width, -i.height, i.width * 2, i.height * 2); g.restore(); }
    for (const e of w.eyes) if (e.on !== false && (e.equip != null || e.craft != null)) { const b = box(e.craft != null ? { type: 'craft', id: e.craft } : { type: 'equip', id: e.equip }), m = b.x + b.w / 2, y = b.y - 12 + Math.sin(now / 300) * 3; dot('#120b15', m - 8, y - 8, 16, 16); dot(`rgb(${AURA.eye})`, m - 5, y - 5, 10, 10); }
    if (sel?.type === 'equip' || (sel?.type === 'craft' && !(w.craft[sel.id].flight && w.craft[sel.id].flight.phase !== 'prep'))) { const b = box(sel), n = Math.max(3, 2 / s * dpr), l = Math.min(b.w, b.h) * 0.3; g.strokeStyle = '#ffe08a'; g.lineWidth = n; g.lineCap = 'square'; g.beginPath(); for (const [x, y, u, v] of [[b.x, b.y, 1, 1], [b.x + b.w, b.y, -1, 1], [b.x, b.y + b.h, 1, -1], [b.x + b.w, b.y + b.h, -1, -1]]) { g.moveTo(x + l * u, y); g.lineTo(x, y); g.lineTo(x, y + l * v); } g.stroke(); }
    for (const sp of w.specimens) { if (sp.gone) continue; const v = ROOM.xenolab.equip[sp.id % 3], at = sp.escaped && sp.trail ? positionOf(sp, alpha) : sp; g.save(); g.translate(sp.escaped ? at.x * S : v.x * S + 17 + (sp.id > 2 ? 14 : 0), sp.escaped ? at.y * S : v.y * S + 2); g.scale(U, U); drawCreature(g, sp.id, 0, 0, now); g.restore(); }
    for (const h of w.hands) { const p = positionOf({ ...h, act: { phase: 'travel' } }, alpha); if (p.x < a.x - 2 || p.x > b.x + 2 || p.y < a.y - 2 || p.y > b.y + 2) continue; g.save(); g.translate(p.x * S, p.y * S); g.scale(U, U); if (sel?.type === 'hand' && sel.id === h.id) { g.strokeStyle = '#e6c86a'; g.lineWidth = 1.5; g.strokeRect(-2, -7, 20, 24); } drawHand(g, h, p.moving, now); g.restore(); }
    // people, nearest the bottom drawn last
    const list = w.crew.filter((c) => c.status !== 'dead' && c.status !== 'away').map((c) => ({ c, p: positionOf(c, alpha) })).filter(({ p }) => p.x > a.x - 2 && p.x < b.x + 2 && p.y > a.y - 2 && p.y < b.y + 2).sort((m, n) => m.p.y - n.p.y);
    for (const { c, p } of list) {
      const lying = c.act?.phase === 'do' && ['sleep', 'patient', 'detained'].includes(c.act.kind);
      if (sel?.type === 'crew' && sel.id === c.id && c.act?.phase === 'travel') { g.fillStyle = '#e6c86a'; g.fillRect(c.act.tx * S + 11, c.act.ty * S + 11, 10, 10); }
      g.save(); g.translate(p.x * S, p.y * S); g.scale(U, U);
      if (sel?.type === 'crew' && sel.id === c.id) { g.strokeStyle = '#e6c86a'; g.lineWidth = 1.5; g.strokeRect(0, -5, 16, 21); }
      if (lying) { g.drawImage(crewSpriteLarge(c, 0), 0, 0, 24, 16, 2, -3, 12, 8); g.fillStyle = '#8470a0'; g.fillRect(3, 4, 10, 10); g.fillStyle = '#9b88b5'; g.fillRect(3, 4, 10, 1); if (c.act.kind === 'sleep' && (now / 900 + c.id) % 2 < 1) { g.fillStyle = '#efe6f6'; g.fillRect(13, -7, 3, 1); g.fillRect(14, -6, 1, 1); g.fillRect(13, -5, 3, 1); } } else {
        const out = outdoors(Math.round(p.x), Math.round(p.y)); if (!out) { g.fillStyle = '#0005'; g.fillRect(4, 14, 9, 2); }
        g.drawImage(crewSpriteLarge(c, p.moving ? Math.floor((p.x + p.y) * 2 + c.id) & 1 : 0), 2, -1, 12, 16); if (out) suit(DEPARTMENTS[c.dept].color, now, c.id);
      }
      bubble(c, 0, lying ? -6 : -9); g.restore();
    }
    if (!light) shows.over(w, now, place); shows.moments(w, alpha, now, place);
    for (const c of w.craft) if (c.flight) shows.craft(w, c, padAt(c.id), craftArt(c), alpha, now);
    g.setTransform(s, 0, 0, s, ox, oy); fights.red(fight, s); fights.bubble(fight, s, ox, oy); fights.beams(fight, ox, oy, s);
    labels(sel, w, alpha, now); if (cam.z >= 17) speech(w, list, now); floats.draw(w, now, cam, dpr, W, H);
  }

  const padAt = (id) => ({ x: pads[id][0], y: pads[id][1] });
  // The space that a machine or a craft takes up, in ship pixels. Machines stand taller than their floor.
  function box({ type, id }) {
    if (type === 'craft') { const [x, y] = pads[id], [w, h] = id < SHIP.craft.shuttle ? (EAST() ? [6, 4.9] : [4.9, 6]) : [3, 3]; return { x: (x - w / 2) * S, y: (y - h / 2) * S, w: w * S, h: h * S }; }
    const e = EQUIP_SPOTS[id]; return { x: e.x * S - 3, y: (e.y - 0.55) * S, w: e.w * S + 6, h: (e.h + 0.6) * S };
  }
  // What people in a scene are saying, above their heads, for as long as it is news.
  function speech(w, list, now) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'left'; g.textBaseline = 'middle'; const px = 15 * dpr;
    for (const s of w.scenes) {
      if (s.result) continue; const x = sceneStep(w, s); if (x.by == null) continue; const e = list.find((q) => q.c.id === x.by); if (!e || !w.crew[x.by].room) continue;
      g.font = `${px}px "Jersey 15", monospace`; const lines = []; let l = ''; for (const word of x.text.split(' ')) { if (l && g.measureText(l + ' ' + word).width > 170 * dpr) { lines.push(l); l = word; } else l = l ? l + ' ' + word : word; } lines.push(l);
      const m = Math.max(...lines.map((q) => g.measureText(q).width)), h = px * 1.05, bw = m + 14 * dpr, bh = lines.length * h + 8 * dpr, X = canvas.width / 2 + (e.p.x + 0.5 - cam.x) * cam.z * dpr, Y = canvas.height / 2 + (e.p.y - 0.75 - cam.y) * cam.z * dpr, left = Math.max(4 * dpr, Math.min(canvas.width - bw - 4 * dpr, X - bw / 2)); if (X < 0 || X > canvas.width || Y < 0 || Y - bh > canvas.height) continue;
      g.fillStyle = '#1c1220'; g.fillRect(left - 2 * dpr, Y - bh - 8 * dpr, bw + 4 * dpr, bh + 4 * dpr); g.fillStyle = '#f7eedd'; g.fillRect(left, Y - bh - 6 * dpr, bw, bh); g.fillRect(X - 3 * dpr, Y - 6 * dpr, 6 * dpr, 4 * dpr); g.fillRect(X - 1 * dpr, Y - 2 * dpr, 3 * dpr, 3 * dpr);
      g.fillStyle = '#2a1a2c'; lines.forEach((q, i) => g.fillText(q, left + 7 * dpr, Y - bh - 1 * dpr + h * (i + 0.5)));
    }
  }

  // Rubbish on the floor: cups, crusts, paper, rags. More of it the dirtier the room.
  function litter(t, mess, seed) {
    for (let i = 0; i < Math.min(t.length * 0.5, (mess - 28) * 0.5); i++) {
      const c = t[(i * 37 + seed * 11) % t.length], x = c.x * S + (i * 13 + seed) % 18, y = c.y * S + (i * 19 + seed * 3) % 18, k = (i + seed) % 5;
      dot('#0f0a1470', x - 1, y + 7, 13, 4);
      if (k === 0) { dot('#efe6d6', x, y, 11, 8); dot('#a8987f', x + 2, y + 2, 7, 1); dot('#a8987f', x + 2, y + 5, 5, 1); } else if (k === 1) { dot('#d9593f', x + 1, y - 3, 6, 11); dot('#ffb09a', x + 2, y - 2, 2, 8); dot('#e8ecf4', x + 1, y - 4, 6, 2); }
      else if (k === 2) { dot('#c99a4a', x, y + 2, 9, 5); dot('#7d5426', x + 3, y + 5, 8, 4); dot('#f0d08a', x + 1, y + 2, 4, 1); } else if (k === 3) { dot('#7f95a8', x, y + 1, 12, 7); dot('#bccddb', x + 2, y, 6, 3); } else { dot('#8fb04a', x, y + 2, 5, 5); dot('#54702c', x + 5, y + 4, 7, 4); }
    }
  }
  const dot = (c, x, y, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const bubbles = (cs, X, Y, w, h, now, n, seed) => { for (let i = 0; i < n; i++) { const t = (now / 26 + i * 37 + seed * 13) % h; dot(cs[i % cs.length], X + ((i * 17 + seed * 5) % w), Math.round(Y + h - t), i % 3 ? 2 : 3, i % 3 ? 2 : 3); } };
  // Movement on working machines. All decorative: driven by the clock, not the simulation.
  const LIVE = {
    shieldpost(X, Y, now) { const k = (now / 1400) % 1; g.strokeStyle = `rgba(160,232,255,${0.8 - k * 0.8})`; g.lineWidth = 2; g.beginPath(); g.ellipse(X + 48, Y - 11, 3 + k * 16, 3 + k * 14, 0, 0, 7); g.stroke(); },
    helmpost(X, Y, now) { const t = Math.floor(now / 60) % 36; dot('#eafffb', X + 14 + t * 2, Math.round(Y - 11 + Math.sin(t * 0.28) * 8), 3, 3); },
    jumpdeck(X, Y, now) { const a = now / 800; for (let i = 0; i < 4; i++) dot('#fff6d0', Math.round(X + 47 + Math.cos(a + i * 1.571) * 27), Math.round(Y - 12 + Math.sin(a + i * 1.571) * 16), 3, 3); },
    gunnery(X, Y, now) { const a = now / 900; dot('#ffd0b8', Math.round(X + 47 + Math.cos(a) * 12), Math.round(Y - 13 + Math.sin(a * 1.3) * 11), 3, 3); },
    watcher(X, Y, now) { const t = Math.floor(now / 160) % 28; if (t < 1) { dot('#16303a', X + 11, Y - 8, 3, 3); dot('#16303a', X + 18, Y - 8, 3, 3); } else if (t > 20) { dot('#eafffb', X + 12, Y - 7, 1, 2); dot('#eafffb', X + 19, Y - 7, 1, 2); } },
    burner(X, Y, now) { const k = (Math.sin(now / 360) + 1) / 2; g.fillStyle = `rgba(200,240,255,${0.15 + k * 0.35})`; g.beginPath(); g.ellipse(X + 32, Y + 10, 9 + k * 4, 5 + k * 2, 0, 0, 7); g.fill(); },
    tooler(X, Y, now) { const a = Math.floor(now / 700) * 0.5236; dot('#fff', Math.round(X + 32 + Math.cos(a) * 19), Math.round(Y - 6 + Math.sin(a) * 14), 3, 3); },
    trimmer(X, Y, now) { const a = now / 700; dot('#d9533f', Math.round(X + 15 + Math.cos(a) * 3), Math.round(Y + 20 + Math.sin(a) * 3), 2, 2); },
    sunlamp(X, Y, now) { dot(`rgba(255,225,160,${0.16 + 0.06 * Math.sin(now / 700)})`, X - 8, Y - 16, 48, 46); },
    deepear(X, Y, now) { const t = (now / 50) % 26; dot('#dff6ff90', X + 6, Math.round(Y + 12 + t * 0.6), 3, 2); dot('#dff6ff70', X + 20, Math.round(Y + 12 + ((t + 13) % 26) * 0.6), 3, 2); },
    rail(X, Y, now) { const t = Math.floor(now / 120) % 10; if (t < 5) dot('#ffffff90', X + 4 + t * 12, Y + 10, 8, 10); },
    sieve(X, Y, now, e) { bubbles(['#e8fbff'], X + 10, Y - 4, 12, 18, now, 4, e.id); },
    organ(X, Y, now) { const i = Math.floor(now / 380) * 5 % 9; dot('#ffffffb0', Math.round(X + 4 + i * 6.5), Y - 18, 2, 20); },
    flasks(X, Y, now, e) { bubbles(['#fff', '#ffd0f0'], X + 13, Y - 6, 8, 12, now, 3, e.x); bubbles(['#d8ffe0'], X + 34, Y + 2, 3, 13, now, 2, e.y); dot('#ffe9a8', X + 16, Y + 6 - (Math.floor(now / 130) % 3), 3, 3); dot('#ff9de0', X + 32 + (Math.floor(now / 90) % 6), Y - 13 + (Math.floor(now / 540) % 4) * 4); },
    bench(X, Y, now, e) { if (['genlab', 'xenolab', 'medlab', 'chemlab', 'nanofab', 'xenoarch'].includes(e.room)) { bubbles(['#c8fff4'], X + 6, Y + 1, 3, 9, now, 2, e.id); bubbles(['#ffc8ec'], X + 17, Y + 5, 2, 7, now, 1, e.id); } },
    jar(X, Y, now, e) { bubbles(['#ffffffa0'], X + 9, Y - 10, 14, 26, now, 4, e.y); },
    containment(X, Y, now, e) { bubbles(['#ffffff80'], X + 12, Y - 2, 40, 38, now, 7, e.id); },
    purifier(X, Y, now, e) { bubbles(['#e8fbff'], X + 26, Y + 9, 10, 27, now, 5, e.id); },
    reclaimer(X, Y, now, e) { bubbles(['#e8f78a'], X + 14, Y - 4, 40, 12, now, 5, e.id); },
    cauldron(X, Y, now) { bubbles(['#c8ffd0'], X + 8, Y - 8, 14, 16, now, 5, 1); },
    core(X, Y, now) { const k = (Math.sin(now / 420) + 1) / 2; g.fillStyle = `rgba(255,220,130,${0.12 + k * 0.25})`; g.beginPath(); g.arc(X + 64, Y + 61, 30 + k * 7, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { const a = now / 700 + i * 0.785; dot('#fff6d0', Math.round(X + 64 + Math.cos(a) * 26), Math.round(Y + 61 + Math.sin(a) * 21), 3, 3); } },
    greatcore(X, Y, now, e) { const m = e.w * S / 2, k = (Math.sin(now / 420) + 1) / 2, u = e.w / 6; g.fillStyle = `rgba(255,225,140,${0.1 + k * 0.22})`; g.beginPath(); g.arc(X + m, Y + m - 3 * u, (42 + k * 9) * u, 0, 7); g.fill(); for (let i = 0; i < 14; i++) { const a = now / 900 + i * 0.449; dot(i % 2 ? '#fff6d0' : '#ffc060', Math.round(X + m + Math.cos(a) * 41 * u), Math.round(Y + m - 2 * u + Math.sin(a) * 38 * u), 4, 4); } const t = Math.floor(now / 180) % 12, a = t * 0.5236; dot('#fff', Math.round(X + m + Math.cos(a) * 71 * u) - 4, Math.round(Y + m + Math.sin(a) * 65 * u) - 4, 8, 8); },
    solar(X, Y, now, e) { const t = Math.floor(now / 90 + e.id * 31) % 120; if (t < 28) dot('#ffffff38', X + 4 + t * 4, Y + 4, 6, 120); },
    mast(X, Y, now, e) { if (Math.floor(now / 700 + e.id) % 2) dot('#fff', X + 13, Y + 2, 6, 6); },
    thruster(X, Y, now, e) { const t = Math.floor(now / 110 + e.id * 17) % 60; if (t < 4) { const [x, y] = [[26, -8], [62, 26], [26, 60], [-8, 26]][(e.id + Math.floor(now / 6600)) % 4]; dot('#a8ecffb0', X + x, Y + y, 12, 12); } },
    crucible(X, Y, now) { const k = (Math.sin(now / 260) + 1) / 2; dot(`rgba(255,190,90,${0.2 + k * 0.4})`, X + 20, Y + 9, 24, 15); },
    relic(X, Y, now, e) { if (Math.floor(now / 1100 + e.x) % 4 === 0) dot('#c8fff080', X + 10, Y - 4, 12, 16); },
    sifter(X, Y, now, e) { const t = Math.floor(now / 120 + e.id) % 14; dot('#ffe08a', X + 14 + (t * 11) % 70, Y + 8 + (t * 7) % 28, 3, 3); },
    drive(X, Y, now) { const t = Math.floor(now / 22) % 130; for (let i = 0; i < 3; i++) dot('#fff', X + 15 + (t + i * 43) % 124, Y + 42, 7, 5); },
    turbine(X, Y, now) { const t = Math.floor(now / 30) % 16; for (let i = 0; i < 3; i++) dot('#ffffffb0', X + 52, Y + 11 + (t + i * 16), 24, 3); },
    ramscoop(X, Y, now) { const a = now / 160; for (let i = 0; i < 4; i++) for (let q = 6; q < 18; q += 3) dot('#e8ecf4', Math.round(X + 32 + Math.cos(a + i * 1.571) * q) - 1, Math.round(Y + 34 + Math.sin(a + i * 1.571) * q * 0.9) - 1, 3, 3); },
    atmos(X, Y, now) { const a = now / 120; for (let i = 0; i < 3; i++) for (let q = 4; q < 13; q += 3) dot('#eef6fc', Math.round(X + 20 + Math.cos(a + i * 2.094) * q) - 1, Math.round(Y + 26 + Math.sin(a + i * 2.094) * q) - 1, 3, 3); },
    piston(X, Y, now, e) { const h = Math.round((Math.sin(now / 170 + e.x) + 1) * 6); dot('#1c1424', X + 5, Y - 26 + h, 22, 11); dot('#c9882a', X + 6, Y - 25 + h, 20, 9); dot('#ffc85a', X + 6, Y - 25 + h, 20, 2); },
    wardstone(X, Y, now, e) { const k = (Math.sin(now / 500 + e.id) + 1) / 2; g.fillStyle = `rgba(255,190,245,${0.15 + k * 0.4})`; g.fillRect(X + 12, Y - 14, 8, 34); dot('#ffe6fb', X + 6 + (e.id % 3) * 7, Y + 6 - Math.floor(now / 60 + e.id * 9) % 26); },
    candles(X, Y, now) { [[8, 6], [16, -2], [24, 8]].forEach(([x, y], i) => { const f = Math.floor(now / 140 + i) % 2; dot('#ff9a34', X + x - 1, Y + y - 2 - f, 4, 6 + f); dot('#fff0a8', X + x, Y + y, 2, 3); }); },
    crystals(X, Y, now) { if (Math.floor(now / 400) % 3 === 0) dot('#fff', X + 14, Y - 2, 3, 3); },
    coil(X, Y, now) { if (now % 1400 < 420) { let x = X + 16, y = Y - 14; const t = Math.floor(now / 70); for (let i = 0; i < 7; i++) { x += ((t * 7 + i * 5) % 7) - 3 + (t % 2 ? 2 : -2); y -= 3; dot(i % 2 ? '#fff' : '#8fd8ff', x, y, 3, 3); } } },
    console(X, Y, now, e) { const t = Math.floor(now / 350 + e.id * 3); dot(t % 2 ? '#7be06a' : '#ffb84d', X + 19 + (t % 3) * 3, Y + 9); dot(t % 3 ? '#ff7d5c' : '#6cd0ff', X + 22, Y + 11); },
    server(X, Y, now, e) { const t = Math.floor(now / 220 + e.x * 3 + e.y); for (let i = 0; i < 3; i++) dot(['#7be06a', '#58b8ff', '#ffb84d'][(t + i) % 3], X + 8 + ((t * 5 + i * 7) % 6) * 3, Y - 6 + i * 12, 2, 1); },
    holotable(X, Y, now) { const a = now / 900; g.strokeStyle = '#7fd8ff'; g.lineWidth = 1; g.beginPath(); g.ellipse(X + 32, Y + 14, 20, 7, 0, 0, 7); g.stroke(); dot('#ffd070', X + 28, Y + 10, 8, 8); dot('#fff0c0', X + 29, Y + 11, 3, 3); for (let i = 0; i < 3; i++) dot(['#7be06a', '#ff9d7a', '#c8e8ff'][i], Math.round(X + 31 + Math.cos(a * (1 + i * 0.4) + i * 2) * (12 + i * 6)), Math.round(Y + 13 + Math.sin(a * (1 + i * 0.4) + i * 2) * (4 + i * 2)), 4, 4); g.fillStyle = 'rgba(95,190,255,.10)'; g.beginPath(); g.moveTo(X + 12, Y + 32); g.lineTo(X + 52, Y + 32); g.lineTo(X + 58, Y - 6); g.lineTo(X + 6, Y - 6); g.fill(); },
    orrery(X, Y, now) { [[28, 13, 5000], [19, 9, 3100], [11, 5, 1900]].forEach(([q, h, t], i) => { const x = Math.round(X + 32 + Math.cos(now / t) * q), y = Math.round(Y + 22 + Math.sin(now / t) * h), r = 5 - i; dot('#1c1424', x - r, y - r, r * 2, r * 2); dot(['#6fa8e0', '#e08a5a', '#9fd08a'][i], x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2); }); },
    forcefield(X, Y, now) { for (let i = 0; i < 4; i++) dot(`rgba(255,150,120,${0.25 + 0.2 * Math.sin(now / 200 + i)})`, X + 1 + i * 8, Y - 22, 3, 35); dot('rgba(255,140,110,.16)', X, Y - 22, 32, 35); },
    arcade(X, Y, now, e) { const t = Math.floor(now / 160 + e.x * 4); dot(['#7be06a', '#ffb84d', '#58b8ff'][e.x % 3], X + 8 + (t % 8) * 2, Y - 5 + (t % 5) * 2, 3, 3); },
    jukebox(X, Y, now) { const t = Math.floor(now / 200) % 4; dot(['#ff9de0', '#ffd070', '#7be0d0', '#fff'][t], X + 10 + t * 3, Y - 12, 4, 4); const n = (now / 40) % 40; dot('#ffd0f0', X + 24, Y - 20 - n, 2, 6); dot('#ffd0f0', X + 21, Y - 16 - n, 4, 3); },
    microwave(X, Y, now) { if (Math.floor(now / 6000) % 3 === 0) { dot('#ffe9a060', X + 5, Y - 6, 15, 9); if (Math.floor(now / 400) % 2) dot('#d8ffe0', X + 23, Y - 6, 4, 2); } },
    vending(X, Y, now, e) { if (Math.floor(now / 700 + e.x) % 5 === 0) dot('#ffffff50', X + 6, Y - 10, 14, 26); },
    stove(X, Y, now, e) { for (let i = 0; i < 3; i++) { const t = (now / 40 + i * 14 + e.id * 5) % 40; dot(`rgba(255,255,255,${0.5 - t / 80})`, X + 10 + Math.round(Math.sin(t / 6 + i) * 3) + i * 3, Y - 12 - t, 5, 4); } },
    shower(X, Y, now, e) { for (let i = 0; i < 5; i++) dot('#dff6ffb0', X + 11 + i * 2, Y - 8 + (now / 14 + i * 9 + e.id * 4) % 30, 1, 5); },
    pond(X, Y, now) { const t = (now / 60) % 22; g.strokeStyle = `rgba(200,245,255,${0.6 - t / 40})`; g.lineWidth = 1; g.beginPath(); g.ellipse(X + 28, Y + 31, t, t * 0.6, 0, 0, 7); g.stroke(); },
    conveyor(X, Y, now) { const t = Math.floor(now / 90) % 18; for (let i = 0; i < 5; i++) { const x = X + 3 + (i * 18 + t) % 86; dot('#1c1424', x, Y + 6, 9, 9); dot('#e8bd78', x + 1, Y + 7, 7, 7); } },
    ivstand(X, Y, now, e) { dot('#7be06a', X + 11 + Math.floor(now / 80 + e.x * 3) % 10, Y + 13 + (Math.floor(now / 80 + e.x * 3) % 10 === 5 ? -1 : 2)); },
    rods(X, Y, now, e) { if (Math.floor(now / 600 + e.x) % 2) for (let i = 0; i < 3; i++) dot('#d8ffe4', X + 6 + i * 8, Y - 4, 4, 14); },
    synth(X, Y, now, e) { bubbles(['#fff'], X + 13, Y - 16, 5, 11, now, 2, e.id); bubbles(['#fff'], X + 29, Y - 16, 5, 11, now, 2, e.id + 1); },
    smelter(X, Y, now) { const k = (Math.sin(now / 300) + 1) / 2; dot(`rgba(255,170,80,${0.2 + k * 0.35})`, X + 18, Y + 26, 28, 14); },
    fuelpump(X, Y, now, e) { dot(Math.floor(now / 800 + e.x) % 2 ? '#7be0d0' : '#2f6a62', X + 14, Y + 2, 4, 4); },
    ring(X, Y, now) { for (let i = 0; i < 3; i++) for (let q = 0; q < 6; q++) { const a = now / 260 + i * 2.094 - q * 0.09; dot(q ? '#c8c0ff90' : '#fff', Math.round(X + 63 + Math.cos(a) * 43), Math.round(Y + 65 + Math.sin(a) * 32), 4 - (q >> 1), 4 - (q >> 1)); } },
    scrypool(X, Y, now) { const t = (now / 70) % 30; g.strokeStyle = `rgba(200,240,255,${0.6 - t / 55})`; g.lineWidth = 1; g.beginPath(); g.ellipse(X + 47, Y + 33, t, t * 0.45, 0, 0, 7); g.stroke(); },
    lattice(X, Y, now, e) { const t = Math.floor(now / 260 + e.id) % 7; dot('#fff', X + 7 + t * 8, Y - 6 + (t * 5) % 12, 3, 3); },
    runeforge(X, Y, now, e) { const t = Math.floor(now / 90 + e.id * 5) % 14; if (t < 6) for (let i = 0; i < 4; i++) dot(i % 2 ? '#ffd0e4' : '#ff7ab8', X + 32 + (i - 1.5) * t * 3, Y + 2 - t * 3 + i, 3, 3); },
    stamper(X, Y, now, e) { const h = Math.max(0, Math.round(Math.sin(now / 420 + e.id) * 8)); dot('#1c1424', X + 14, Y + 9 + h, 36, 17); dot('#7f8598', X + 15, Y + 10 + h, 34, 15); dot('#b4bacc', X + 15, Y + 10 + h, 34, 4); dot('#e8ecf4', X + 26, Y + 2, 12, 8 + h); },
    nanoforge(X, Y, now, e) { const x = Math.floor(now / 30 + e.id * 9) % 38; dot('#c8f6ff', X + 15 + x, Y + 8, 1, 27); dot('#fff', X + 14 + x, Y + 12 + (x * 7) % 18, 3, 3); },
    cradle(X, Y, now, e) { if (Math.floor(now / 900 + e.id) % 3 === 0) { dot('#7be0ff', X + 13, Y - 11, 2, 2); dot('#7be0ff', X + 17, Y - 11, 2, 2); } dot('#c8fff440', X + 6, Y - 18 + Math.floor(now / 60 + e.id * 9) % 38, 20, 2); },
    arm(X, Y, now) { if (now % 2600 < 500) for (let i = 0; i < 4; i++) dot(i % 2 ? '#fff' : '#ffd070', X + 47 + (Math.floor(now / 40) * (i + 3)) % 11, Y + 11 + (i * 5) % 9, 2, 2); },
    chargepoint(X, Y, now, e) { const t = Math.floor(now / 350 + e.id) % 5; for (let i = 0; i < Math.min(4, t); i++) dot('#c8ff9a', X + 10 + i * 3, Y - 4, 2, 7); },
    habitat(X, Y, now, e) { const t = now / 1400 + e.id; dot('#1c1424', Math.round(X + 45 + Math.sin(t) * 24), Y + 28, 9, 7); dot(['#ffb0d8', '#ffd08a', '#8ff0dc', '#e0f07a'][e.id % 4], Math.round(X + 46 + Math.sin(t) * 24), Y + 29, 7, 5); },
    sensor(X, Y, now) { if (Math.floor(now / 600) % 2) dot('#fff', X + 15, Y - 13); },
  };
  // A white suit with a department stripe, a glass helmet, and a pack that puffs now and then.
  function suit(col, now, id) {
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    f('#1c1424', 1.5, 7, 3, 6.5); f('#aab0c4', 2, 7.5, 2, 5.5); f('#1c1424', 3.5, 7, 9, 8); f('#eceff6', 4, 7.5, 8, 7); f('#c2c8d8', 10, 7.5, 2, 7); f(col, 4, 10, 8, 1.5); f('#1c1424', 7.5, 12.5, 1, 2.5);
    f('#bfe8ff3a', 3, -1.5, 10, 9); g.strokeStyle = '#eceff6'; g.lineWidth = 1; g.strokeRect(3, -1.5, 10, 9); f('#fff', 4.5, 0, 1.5, 2.5); if (Math.floor(now / 160 + id * 5) % 9 === 0) f('#dff6ffc0', -1.5, 11, 3, 2);
  }
  function flames(w, now) {
    const k = w.reactor.online ? 1 : 0.35, t = Math.floor(now / 70);
    for (const [x, bw, y] of BELLS) for (let i = 0; i < 6; i++) { const q = i / 6, h = (18 + ((t * 7 + i * 5) % 9)) * k, W2 = (bw * S - 34) * (1 - q * q), Y0 = (y + 4) * S; g.fillStyle = ['#e4fbffd0', '#a8ecffb0', '#5fd6ff90', '#4aa0ff70', '#4a70ff48', '#5a4aff28'][i]; g.fillRect(Math.round((x + bw / 2) * S - W2 / 2), Y0 + 26 + i * 17 * k, W2, h); }
  }
  function bubble(c, X, Y) {
    let col = null, k = '';
    if (c.act?.kind === 'ritual' || c.act?.kind === 'preach' || c.talk?.topic === 'belief') { col = '#e6c86a'; k = '+'; }
    else if (c.act?.kind === 'meltdown' || c.psych.stress > 88) { col = '#ff7d5c'; k = '!'; } else if (c.act?.kind === 'intervene') { col = '#c8434b'; k = '!'; }
    else if (c.talk?.topic === 'flirtation') { col = '#ff8fa8'; k = 'v'; } else if (c.talk) { col = '#f3e9da'; k = '.'; }
    if (!col) return;
    g.fillStyle = col; g.fillRect(X + 9, Y, 7, 6); g.fillRect(X + 9, Y + 6, 2, 1); g.fillStyle = '#22161f';
    if (k === '+') { g.fillRect(X + 12, Y + 1, 1, 4); g.fillRect(X + 11, Y + 2, 3, 1); } else if (k === '!') { g.fillRect(X + 12, Y + 1, 1, 2); g.fillRect(X + 12, Y + 4, 1, 1); } else if (k === 'v') { g.fillRect(X + 11, Y + 1, 1, 2); g.fillRect(X + 13, Y + 1, 1, 2); g.fillRect(X + 11, Y + 2, 3, 1); g.fillRect(X + 12, Y + 3, 1, 1); } else { g.fillRect(X + 10, Y + 3, 1, 1); g.fillRect(X + 12, Y + 3, 1, 1); g.fillRect(X + 14, Y + 3, 1, 1); }
  }
  function hazard(h, path, tiles, now) {
    const n = Math.round(6 + h.sev / 3), t = Math.floor(now / 80);
    g.fillStyle = { fire: '#ff7d5c30', toxin: '#a8d05038', breach: '#9fd8e630', haunt: '#d078b43c' }[h.type]; g.fill(path);
    for (let i = 0; i < n; i++) {
      const c = tiles[(i * 71 + 13) % tiles.length], x = c.x * S + (i * 13) % 20, y = c.y * S + (i * 7) % 12;
      if (h.type === 'fire') { const k = (i * 3 + t) % 6; dot('#e0481c', x, y + 4 - k, 12, 18 + k); dot('#ff8d3c', x + 2, y + 8 - k, 8, 14 + k); dot('#ffe08a', x + 4, y + 14 - k, 4, 8 + k); }
      else { const d = (t + i * 3) % 24; if (h.type === 'breach') dot('#dff6ff', x + d, y + 12, 12, 2); else dot({ toxin: '#b7dd5f', haunt: '#f0b8de' }[h.type], x, y + 18 - d, 5, 5); }
    }
  }
  // Rooms where somebody could step in have a slow glow round them: soft yellow for small
  // things, red for serious ones, green once somebody has gone, blue where you asked for things to be seen to, and faint if left alone.
  const RANK = { eye: -1, left: 0, help: 1, new: 2, red: 3 };
  // A trouble that fills a wing is marked once, round all of it.
  const needy = (w) => {
    const rooms = {}, wings = {}, put = (o, id, k) => { if (!o[id] || RANK[k] > RANK[o[id]]) o[id] = k; };
    for (const s of w.scenes) if (s.hot && !s.result) { const k = s.help ? 'help' : s.left ? 'left' : s.level === 'red' ? 'red' : 'new', a = areaOf(s); a ? put(wings, a, k) : put(rooms, s.room, k); }
    for (const e of w.eyes) if (e.on !== false && e.equip == null && e.craft == null) rooms[e.room] ||= 'eye'; return { rooms, wings };
  };
  const AURA = { new: '246,224,140', red: '255,78,62', help: '108,195,176', left: '150,128,120', eye: '112,170,255' };
  function aura(edge, k, now, s) {
    const beat = 0.62 + 0.38 * Math.sin(now / (k === 'red' ? 700 : 1100)), u = Math.max(1, 0.55 / s); g.lineCap = g.lineJoin = 'round';
    for (const [wide, a] of [[26, 0.13], [16, 0.17], [8, 0.3], [3, 0.7]]) { g.strokeStyle = `rgba(${AURA[k]},${a * beat})`; g.lineWidth = wide * u; g.stroke(edge); }
  }
  function labels(sel, w, alpha, now) {
    const { rooms: hot, wings: whole } = needy(w);
    g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
    const put = (text, x, y, col, px, tag) => { px *= dpr; g.font = `${px}px "Jersey 15", monospace`; const m = g.measureText(text).width, Y = canvas.height / 2 + (y - cam.y) * cam.z * dpr; const X = canvas.width / 2 + (x - cam.x) * cam.z * dpr; if (Y < -20 || Y > canvas.height + 20) return; g.fillStyle = '#120b15d8'; g.fillRect(X - m / 2 - 5 * dpr, Y - px * 0.55, m + 10 * dpr, px * 1.1); g.fillStyle = col; g.fillText(text, X, Y + dpr * 0.5); if (tag) { const u = (4 + Math.sin(now / 260) * 1.3) * dpr; g.fillStyle = `rgb(${AURA[tag]})`; g.fillRect(X - m / 2 - 12 * dpr - u, Y - u, u * 2, u * 2); } };
    const closed = closedOf(w), over = (n) => closed.some((k) => shapeOf(k).has(Math.floor(n.x), Math.floor(n.y + 0.5)) || Math.hypot(shapeOf(k).mid.x - n.x, shapeOf(k).mid.y - n.y) < 7 || AREAS[k].rooms.some((r) => n.x > ROOM[r].x - 2 && n.x < ROOM[r].x + ROOM[r].w + 2 && n.y > ROOM[r].y - 6 && n.y < ROOM[r].y + ROOM[r].h + 6));
    const signs = [...new Set([...Object.keys(whole), ...(sel?.type === 'wing' && !closed.includes(sel.id) ? [sel.id] : [])])];
    for (const id of closed) {
      const a = active(w, id), { mid } = shapeOf(id), px = Math.max(13, Math.min(19, cam.z * 1.6)), on = sel?.type === 'wing' && sel.id === id; put(PROJECTS[id].name.replace(/^The /, '').replace(/ wing$/, ''), mid.x, mid.y, on ? '#ffe08a' : a ? '#e6c86a' : '#a596ae', px, null, true);
      if (a) { const X = canvas.width / 2 + (mid.x - cam.x) * cam.z * dpr, Y = canvas.height / 2 + (mid.y - cam.y) * cam.z * dpr + px * 0.8 * dpr, wide = 46 * dpr; g.fillStyle = '#120b15'; g.fillRect(X - wide / 2 - dpr, Y - dpr, wide + 2 * dpr, 7 * dpr); g.fillStyle = '#4a3654'; g.fillRect(X - wide / 2, Y, wide, 5 * dpr); g.fillStyle = '#e6c86a'; g.fillRect(X - wide / 2, Y, wide * share(a), 5 * dpr); }
    }
    if (cam.z < 9.5) for (const n of WINGS) if (!over(n) && !signs.some((k) => shapeOf(k).has(Math.floor(n.x), Math.floor(n.y + 0.5)) || Math.hypot(shapeOf(k).mid.x - n.x, shapeOf(k).mid.y - n.y) < 7)) put(n.name, n.x, n.y, n.color, Math.max(14, Math.min(20, cam.z * 2.4)));
    const px = Math.max(14, Math.min(20, cam.z * 0.8));
    // The whole name if there is room for it over the room, and a shorter one if there is not.
    const fits = (r, px) => { g.font = `${px * dpr}px "Jersey 15", monospace`; return cam.z >= 20 || g.measureText(r.name).width < names[r.id].w * cam.z * dpr - 8 * dpr; };
    // names sit on the wall above each room, clear of what is inside it
    for (const r of ROOMS) { const on = sel?.type === 'room' && sel.id === r.id; if ((cam.z < 9.5 && !on) || (shut(r.id) && !w.frozen?.includes(r.id))) continue; put(fits(r, px) ? r.name : SHORT[r.id] || r.name, names[r.id].x, names[r.id].y, on ? '#ffe08a' : shut(r.id) ? '#9dc4e4' : '#f3e9da', px, hot[r.id]); }
    for (const id of w.frozen || []) { const a = active(w, 'thaw-' + id), r = ROOM[id], x = r.x + r.w / 2, y = r.y + r.h / 2, q = cam.z < 9.5 ? Math.max(12, cam.z * 1.8) : px; put(a ? 'Thawing' : 'Frozen', x, y, '#9dc4e4', q); if (a) { const X = canvas.width / 2 + (x - cam.x) * cam.z * dpr, Y = canvas.height / 2 + (y - cam.y) * cam.z * dpr + q * 0.8 * dpr, v = 46 * dpr; g.fillStyle = '#120b15'; g.fillRect(X - v / 2 - dpr, Y - dpr, v + 2 * dpr, 7 * dpr); g.fillStyle = '#9dc4e4'; g.fillRect(X - v / 2, Y, v * share(a), 5 * dpr); } }
    if (cam.z < 9.5) for (const r of ROOMS) if (hot[r.id] && !(sel?.type === 'room' && sel.id === r.id)) { const X = canvas.width / 2 + (r.x + r.w / 2 - cam.x) * cam.z * dpr, Y = canvas.height / 2 + (r.y + r.h / 2 - cam.y) * cam.z * dpr, u = (3.5 + Math.sin(now / 260)) * dpr; g.fillStyle = '#120b15'; g.fillRect(X - u - 2 * dpr, Y - u - 2 * dpr, u * 2 + 4 * dpr, u * 2 + 4 * dpr); g.fillStyle = `rgb(${AURA[hot[r.id]]})`; g.fillRect(X - u, Y - u, u * 2, u * 2); }
    for (const id of signs) { const q = shapeOf(id), low = cam.z < 9.5; put(wingName(id), low ? q.mid.x : q.box.x + q.box.w / 2, low ? q.mid.y : q.box.y - 0.4, sel?.type === 'wing' && sel.id === id ? '#ffe08a' : '#f3e9da', low ? Math.max(15, Math.min(20, cam.z * 2.6)) : px + 3, whole[id], true); }
    for (const c of w.craft) { const p = flightPose(w, c, padAt(c.id), alpha); if (p && p.fade > 0.4) put(c.name.replace(/^the /, 'The '), p.x, p.y - (c.type === 'shuttle' ? 3.6 : 2.3), sel?.type === 'craft' && sel.id === c.id ? '#ffe08a' : '#7be0d0', px); }
    if (sel?.type === 'equip' || sel?.type === 'craft') { const b = box(sel), out = sel.type === 'craft' && w.craft[sel.id].flight && w.craft[sel.id].flight.phase !== 'prep'; if (!out) put(sel.type === 'craft' ? w.craft[sel.id].name.replace(/^the /, 'The ') : equipName(w, sel.id), (b.x + b.w / 2) / S, b.y / S - 0.6, '#ffe08a', px); }
    if (sel?.type === 'hand') { const h = w.hands[sel.id], p = positionOf({ ...h, act: { phase: 'travel' } }, alpha); put(h.name, p.x + 0.5, p.y - 0.95, '#7ff0e0', px); }
    if (sel?.type === 'crew') { const c = w.crew[sel.id]; if (c.status !== 'dead' && c.status !== 'away') { const p = positionOf(c, alpha); put(c.name, p.x + 0.5, p.y - 0.95, DEPARTMENTS[c.dept].color, px); } }
  }
  function pick(w, px, py, alpha, sel) {
    // Close in, a tap is for whoever or whatever is under it. From far off it means the room. In
    // between, it is the room unless it lands squarely on somebody, or on one of the craft.
    const q = toWorld(px, py), k = Math.max(0, Math.min(1, (cam.z - FAR) / (NEAR - FAR))); let best = null, bd = k < 1 ? 0.65 : 0.9;
    if (k > 0) for (const c of w.crew) { if (c.status === 'dead' || c.status === 'away') continue; const p = positionOf(c, alpha), d = Math.hypot(p.x + 0.5 - q.x, p.y + 0.3 - q.y); if (d < bd) { bd = d; best = c; } }
    if (k > 0) for (const h of w.hands) { const p = positionOf({ ...h, act: { phase: 'travel' } }, alpha), d = Math.hypot(p.x + 0.5 - q.x, p.y + 0.3 - q.y); if (d < bd) { bd = d; best = h; } }
    if (best) return { type: best.berth != null ? 'hand' : 'crew', id: best.id };
    const on = (b) => q.x * S >= b.x && q.x * S < b.x + b.w && q.y * S >= b.y && q.y * S < b.y + b.h;
    if (k > 0) for (const c of w.craft) if ((!c.flight || c.flight.phase === 'prep') && on(box({ type: 'craft', id: c.id }))) return { type: 'craft', id: c.id };
    if (k === 1) for (const e of EQUIP_SPOTS.slice().reverse()) if (!(e.room && shut(e.room)) && EQUIPMENT[e.type].machine && Math.abs(e.x - q.x) < 7 && on(box({ type: 'equip', id: e.id }))) return { type: 'equip', id: e.id };
    const x = Math.floor(q.x), y = Math.floor(q.y);
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return null;
    const id = roomIdAt(x, y) || doorAt.get(idx(x, y));
    if (closedOf(w).length) { const hall = wingAt.get(idx(x, y)), area = id && shut(id) ? closedOf(w).find((k) => AREAS[k].rooms.includes(id)) : hall && shutHall(hall) ? hall : null; if (area) return { type: 'wing', id: area }; }
    // Somewhere in a wing with a trouble in it: the first tap is for the wing, and the next for the room.
    const whole = needy(w).wings, wing = Object.keys(whole).find((k) => (id ? AREAS[k].rooms.includes(id) : shapeOf(k).has(x, y))); if (wing && !(id && sel && (sel.type === 'wing' ? sel.id === wing : sel.type === 'room' && AREAS[wing].rooms.includes(sel.id)))) return { type: 'wing', id: wing };
    return id ? { type: 'room', id } : null;
  }
  // Bring a whole wing into what is left of the screen above a page.
  function frame(id, off = 0) { touched = true; const { box: b } = shapeOf(id); cam.z = Math.min(W / (b.w + 3), (H - off * 2) / (b.h + 4), 26); clampCam(); cam.x = b.x + b.w / 2; cam.y = b.y + b.h / 2 + off / cam.z; clampCam(); }
  // Whatever the ship is going round, if that is what is under a tap.
  const beyond = (px, py) => { const q = behind.at; return q && Math.hypot(px - q.x, py - q.y) < q.r ? q.id : null; };
  return { frame, beyond, cam, draw, resize, zoomAt, pick, clampCam, size: () => ({ W, H }), pan(dx, dy) { touched = true; cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); }, home() { touched = false; resize(); }, fit() { touched = true; cam.z = fitZoom(); cam.x = MAP_W / 2; cam.y = MAP_H / 2; clampCam(); }, centre(x, y, offY = 0) { touched = true; cam.x = x + 0.5; cam.y = y + 0.5 + offY / cam.z; clampCam(); } };
}
const EAST = () => SHIP.hatches[0].dx > 0; // which way the hangar opens
const FAR = 9.5, NEAR = 17; // pixels to a tile: about a third, and a half, of the way in
export const padOf = (id) => { const p = ['bigpad', 'pad'].flatMap((t) => PROP_SPOTS.filter((x) => x.type === t))[id]; return { x: p.x + p.w / 2, y: p.y + p.h / 2 }; };
const SHORT = { observation: 'Observation', comms: 'Comms', ops: 'Operations', archive: 'Archive', thaumic: 'Thaumic', genlab: 'General Lab', xenolab: 'Xenobiology', medlab: 'Medical Lab', security: 'Security', sanitation: 'Sanitation', recreation: 'Recreation', quartersA: 'Quarters A', quartersB: 'Quarters B', hydroponics: 'Hydroponics', foodproc: 'Food Processing', water: 'Water & Air', waste: 'Waste', storage: 'Storage', workshop: 'Workshop', loading: 'Loading Dock', reactor: 'Reactor', hangar: 'Hangar',
  vivarium: 'Vivarium', chemlab: 'Etherochemistry', astrometrics: 'Astrometrics', physics: 'Astrophysics', scrying: 'Scrying', grimoire: 'Grimoires', crystal: 'Crystals', wardforge: 'Ward Forge', xenoarch: 'Xenoarchaeology', recreation2: 'Lower Games', washrooms: 'Washrooms', mess2: 'Small Mess', kitchen2: 'Galley', study: 'Study Hall', study2: 'Reading Room', study3: 'Reading Nook', counting: 'Counting House', freight: 'Freight Dock', quartersC: 'Quarters C', quartersD: 'Quarters D', sanitation2: 'Aft Showers', hydroponics2: 'Orchard', air: 'Air Plant', control: 'Control', foundry: 'Foundry', nanofab: 'Nanofab', androids: 'Androids', robotics: 'Robotics' };

// --- the small craft, seen from above, nose toward the bay door -------------------------
const parked = {};
// One that has been in pieces for years. Every stage of the work on it puts some of it back.
function wreckArt(w, c) {
  const a = active(w, `wreck${c.id}`), n = a?.stage || 0, key = `${c.type}${c.no}w${n}`; if (parked[key]) return parked[key]; const i = craftArt({ ...c, cond: 5 }), o = document.createElement('canvas'), W = (o.width = i.width), H = (o.height = i.height), x = o.getContext('2d'), h = (q) => { const v = Math.sin((c.id + 1) * 91.7 + q * 12.9898) * 43758.5; return v - Math.floor(v); };
  x.drawImage(i, 0, 0); x.globalCompositeOperation = 'destination-out'; const holes = [9, 6, 3, 1][n]; for (let q = 0; q < holes; q++) { const X = Math.round(W * (0.08 + h(q) * 0.8)), Y = Math.round(H * (0.02 + h(q + 40) * 0.86)); for (let k = 0; k < 7; k++) x.fillRect(X + Math.round((h(q * 9 + k) - 0.5) * 14), Y + Math.round((h(q * 7 + k + 90) - 0.5) * 14), 7 + (k % 3) * 2, 5 + (k % 2) * 4); } if (n < 2 && c.id === 2) x.fillRect(0, 0, W, 22);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(26,16,30,${[0.5, 0.36, 0.22, 0.1][n]})`; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-over'; // its ribs show through
  x.fillStyle = '#5a5060'; for (let Y = 10; Y < H - 10; Y += 9) x.fillRect(26, Y, W - 52, 2); x.fillRect(W / 2 - 1, 8, 3, H - 20); x.fillStyle = '#0006'; x.fillRect(24, 8, W - 46, H - 14);
  if (n < 3 && c.id === 1) { x.globalCompositeOperation = 'source-over'; for (let q = 0; q < 12; q++) { x.fillStyle = ['#4f8a3e', '#79b85a', '#2f5a2c'][q % 3]; x.fillRect(W / 2 + Math.round((h(q + 5) - 0.5) * 18), 46 + Math.round((h(q + 25) - 0.5) * 18), 4, 3); } } // somebody planted it, or nobody did
  return (parked[key] = o);
}
// One pixel here is two on the map, like the crew. Only what shows wear is drawn again.
function craftArt(c) {
  const key = `${c.type}${c.no}${c.cond < 40}`; if (parked[key]) return parked[key];
  const paint = craftData(c).color, big = c.type === 'shuttle', o = document.createElement('canvas'); o.width = big ? 76 : 46; o.height = big ? 92 : 46; const x = o.getContext('2d'), f = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); }, both = (col, a, b, w, h) => { f(col, a, b, w, h); f(col, o.width - a - w, b, w, h); };
  if (big) {
    f('#0006', 6, 10, 68, 82); both('#1c1424', 2, 48, 22, 26); both('#d9c8a8', 4, 50, 20, 20); both('#f0e2c2', 4, 50, 20, 4); both(paint, 4, 62, 20, 5); both('#8a7a68', 4, 70, 20, 2);
    both('#1c1424', 14, 68, 12, 20); both('#6b6072', 16, 70, 8, 14); both('#92879a', 16, 70, 3, 14); both('#58c8e8', 17, 84, 6, 4);
    f('#1c1424', 22, 2, 32, 84); f('#1c1424', 26, 0, 24, 4); f('#e8dabc', 24, 6, 28, 78); f('#e8dabc', 28, 2, 20, 6); f('#fff4da', 26, 8, 6, 74); f('#b8a88c', 48, 8, 4, 76); f(paint, 24, 30, 28, 5); f(shade(paint, 1.35), 24, 30, 28, 2);
    f('#1c1424', 28, 9, 20, 14); f('#3f8fa8', 30, 11, 16, 10); f('#8fe0f0', 31, 12, 6, 4); f('#2a5f78', 37, 11, 2, 10); f('#a89878', 32, 42, 12, 18); f('#1c1424', 33, 43, 10, 16); f('#7a6c5c', 34, 44, 8, 14); f('#e6c86a', 34, 50, 8, 2); f('#8a7a68', 28, 66, 20, 2); f('#8a7a68', 28, 72, 20, 2); f('#e6c86a', 37, 78, 3, 3);
  } else {
    const a = paint, l = shade(paint, 1.3), d = shade(paint, 0.68);
    f('#0006', 8, 14, 34, 32); both('#1c1424', 3, 1, 8, 24); both('#8d8494', 5, 3, 4, 20); both('#c2bac8', 5, 3, 2, 20); both('#1c1424', 1, 0, 5, 7); both('#e8e0ec', 2, 1, 3, 5);
    f('#1c1424', 9, 12, 28, 30); f(a, 11, 14, 24, 26); f(l, 11, 14, 24, 4); f(l, 11, 14, 4, 26); f(d, 31, 18, 4, 22); f('#1c1424', 15, 18, 16, 11); f('#3f8fa8', 17, 20, 12, 7); f('#8fe0f0', 18, 21, 4, 3);
    f('#1c1424', 18, 3, 10, 11); f('#b8b0c0', 20, 5, 6, 9); f('#e8e0ec', 21, 1, 4, 5); f('#1c1424', 14, 32, 18, 3); f(d, 14, 36, 18, 2); both('#1c1424', 12, 40, 8, 6); both('#58c8e8', 14, 43, 4, 3);
  }
  if (c.cond < 40) for (let i = 0; i < 16; i++) f(i % 3 ? '#3a2c30b0' : '#a85a3a', o.width * 0.32 + (i * 37) % (o.width * 0.36), o.height * 0.3 + (i * 23) % (o.height * 0.55), 3, 2);
  return (parked[key] = o);
}
