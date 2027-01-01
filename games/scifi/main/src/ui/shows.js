// Things worth seeing: craft leaving and coming home, and the moments that the ship will remember.
// Everything here is worked out from the ship's own clock, so it stops when the ship is paused,
// hurries when the ship hurries, and needs nothing saved.
import { ROOM, PROP_SPOTS, EQUIP_SPOTS } from '../sim/map.js?v=e953a77607';
import { SHIP, MAP_W, MAP_H } from '../data/ship.js?v=e953a77607';
import { FESTIVALS } from '../data/festivals.js?v=e953a77607';
import { S } from './brush.js?v=e953a77607';

const TAU = Math.PI * 2, ease = (k) => k * k * (3 - 2 * k), span = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k;
export const moment = (w, alpha) => w.t - 2 + alpha * 2; // the minute being drawn

// --- flights ---------------------------------------------------------------------
export const LEAVE = 30, LAND = 34; // ship minutes
const FAR_OUT = 46; // tiles past the door, where they are lost to sight
export const doorway = () => { const d = PROP_SPOTS.find((p) => /^baydoor/.test(p.type)), east = d.type === 'baydoorE'; return { x: d.x + d.w / 2, y: d.y + d.h / 2, dx: east ? 1 : 0, dy: east ? 0 : 1, w: d.w, h: d.h, X: d.x, Y: d.y }; };
export const parkedAngle = () => (SHIP.hatches[0].dx > 0 ? Math.PI / 2 : 0);
// Where a craft is while it is on its way out or in, or null if it is parked or far away.
// x and y are in tiles; `up` is how high it is off the deck, `burn` how hard the engines are working.
export function flightPose(w, c, pad, alpha) {
  const f = c.flight; if (!f || (f.phase !== 'out' && f.phase !== 'back')) return null;
  const t = moment(w, alpha), out = f.phase === 'out', left = f.until - t; if (out ? t - f.t > LEAVE : left > LAND) return null;
  const k = out ? span(t - f.t, 0, LEAVE) : 1 - span(left, 0, LAND), d = doorway(), gate = { x: d.x - d.dx * 6, y: d.y - d.dy * 6 }, park = parkedAngle(), away = Math.atan2(d.dy, d.dx) + Math.PI / 2, home = away - Math.PI;
  const lane = (q) => ({ x: gate.x + d.dx * q * (FAR_OUT + 6), y: gate.y + d.dy * q * (FAR_OUT + 6) }), at = (p, q, m) => ({ x: mix(p.x, q.x, m), y: mix(p.y, q.y, m) });
  if (out) {
    const lift = ease(span(k, 0, 0.14)), slide = ease(span(k, 0.12, 0.42)), go = span(k, 0.42, 1) ** 2.1, p = go > 0 ? lane(go) : at(pad, gate, slide);
    return { ...p, angle: mix(park, away, slide), up: lift, burn: k < 0.42 ? 0.25 + 0.2 * lift : 1, scale: (1 + 0.12 * lift) * mix(1, 0.62, go), fade: 1 - span(k, 0.93, 1), door: k > 0.34 && k < 0.78 ? 1 : 0, out };
  }
  const come = 1 - (1 - span(k, 0, 0.6)) ** 2.1, slide = ease(span(k, 0.58, 0.86)), down = ease(span(k, 0.86, 1)), p = k < 0.6 ? lane(1 - come) : at(gate, pad, slide);
  return { ...p, angle: mix(home, park, slide), up: 1 - down, burn: k < 0.5 ? 0.45 : 0.3 * (1 - down), scale: (1.12 - 0.12 * down) * mix(0.62, 1, come), fade: span(k, 0, 0.06), door: k > 0.22 && k < 0.66 ? 1 : 0, out };
}

export function createShows(g) {
  const dot = (c, x, y, w = 2, h = w) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const ring = (c, x, y, r, w = 3) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.stroke(); };
  const middle = (room) => { const r = ROOM[room]; return [(r.x + r.w / 2) * S, (r.y + r.h / 2) * S, Math.min(r.w, r.h) * S / 2]; };
  const noise = (i, n) => ((i * 7919 + 13) % n);

  // The engines, in the craft's own space: the nose is up, and the image is drawn at twice its size.
  function engines(img, burn, now, big) {
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const q = i / 6, w = (big ? 16 : 11) * (1 - q * q), h = 10 + (Math.floor(now / 60) * 7 + i * 5) % 8, x = s * img.width * (big ? 0.5 : 0.72) * (big ? 1 : 0.9); dot(['#f4fdff', '#a8ecff', '#5fd6ffd0', '#4aa0ffa0', '#4a70ff70', '#5a4aff40'][i], x - w / 2, img.height - 8 + i * 12 * burn * (big ? 1.4 : 1), w, h * (0.5 + burn)); }
  }
  function craft(w, c, pad, img, alpha, now) {
    const p = flightPose(w, c, pad, alpha); if (!p) return null; const big = c.type === 'shuttle', X = p.x * S, Y = p.y * S;
    if (p.up > 0.02 && p.scale > 1) { g.save(); g.globalAlpha = 0.35 * p.fade; g.translate(X + p.up * 14, Y + p.up * 26); g.rotate(p.angle); g.fillStyle = '#05020a'; g.beginPath(); g.ellipse(0, 0, img.width * 0.7, img.height * 0.85, 0, 0, TAU); g.fill(); g.restore(); }
    if (p.up < 0.98 && p.up > 0.02) for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = img.width * (0.7 + ((now / 260 + i * 0.37) % 1) * 1.1); dot('rgba(220,214,232,.45)', X + Math.cos(a) * r, Y + Math.sin(a) * r, 5 + i % 3 * 2); } // dust off the deck
    g.save(); g.globalAlpha = p.fade; g.translate(X, Y - p.up * 6); g.rotate(p.angle); g.scale(p.scale, p.scale); engines(img, p.burn, now, big); g.drawImage(img, -img.width, -img.height, img.width * 2, img.height * 2);
    if (Math.floor(now / 330) % 2) { dot('#ff6a5a', -img.width * 0.92, 0, 7); dot('#7be06a', img.width * 0.92 - 7, 0, 7); } g.restore(); return p;
  }
  // The pad of a craft that is about to go, and the field across the door while something is passing through it.
  function pads(w, pads, alpha, now) {
    let open = 0; for (const c of w.craft) { const f = c.flight; if (!f) continue; if (f.phase === 'prep') { const [x, y] = pads[c.id], r = (c.type === 'shuttle' ? 3.1 : 1.95) * S, n = Math.floor(now / 160) % 8; for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; dot(i === n || i === (n + 4) % 8 ? '#ffe08a' : '#8a5a2a', x * S + Math.cos(a) * r - 4, y * S + Math.sin(a) * r - 4, 8); } } const p = flightPose(w, c, { x: pads[c.id][0], y: pads[c.id][1] }, alpha); if (p) open = Math.max(open, p.door, 0.35); }
    if (!open) return; const d = doorway(), k = 0.5 + 0.5 * Math.sin(now / 130);
    g.fillStyle = `rgba(120,200,255,${0.25 + 0.3 * open * k})`; g.fillRect(d.X * S, d.Y * S, d.w * S, d.h * S); for (let i = 0; i < 6; i++) for (const e of [0, 1]) { const q = (1.6 + i * 1.5) * S, side = e ? 1 : -1, on = Math.floor(now / 110) % 6 === i, x = d.dx ? d.X * S + S + q : (d.X + e * d.w) * S + side * 4, y = d.dx ? (d.Y + e * d.h) * S + side * 4 : d.Y * S + S + q; dot(on ? '#fff' : '#ffb84d90', x - 5, y - 5, on ? 11 : 8); }
  }

  // --- moments. Each is given how far through it is (0 to 1), where it is, and the clock. ----------
  const SHOWS = {
    vent: [26, (k, x, y, r) => { for (let i = 0; i < 60; i++) { const a = noise(i, 628) / 100, q = ((k * 2.2 + i / 60) % 1), d = q * r * 2.6; g.save(); g.translate(x, y); g.rotate(a); dot(`rgba(223,246,255,${(1 - q) * (1 - k)})`, d, 0, 16 + q * 26, 3); g.restore(); } if (k < 0.25) ring(`rgba(255,255,255,${1 - k * 4})`, x, y, r * k * 8, 10); }],
    scram: [40, (k, x, y, r, now) => { g.fillStyle = `rgba(255,40,30,${0.22 * (1 - k) * (0.5 + 0.5 * Math.sin(now / 120))})`; g.beginPath(); g.arc(x, y, r * 1.1, 0, TAU); g.fill(); for (let i = 0; i < 3; i++) { const q = (k * 3 + i / 3) % 1; ring(`rgba(255,90,60,${(1 - q) * (1 - k)})`, x, y, q * r * 2, 8); } }],
    soul: [44, (k, x, y) => { const Y = y - k * 150, a = Math.min(1, k * 6) * (1 - k), s = Math.sin(k * 14) * 8; g.fillStyle = `rgba(200,235,255,${a * 0.25})`; g.beginPath(); g.arc(x + s, Y, 30, 0, TAU); g.fill(); dot(`rgba(236,248,255,${a})`, x + s - 6, Y - 16, 12, 12); dot(`rgba(214,238,255,${a * 0.9})`, x + s - 9, Y - 4, 18, 16); for (let i = 0; i < 5; i++) dot(`rgba(214,238,255,${a * (0.7 - i * 0.12)})`, x + s * (1 - i * 0.3) - 7 + i * 1.5, Y + 12 + i * 7, 14 - i * 3, 7); }],
    fault: [16, (k, x, y) => { for (let i = 0; i < 16; i++) { const a = noise(i, 628) / 100, d = k * (30 + noise(i, 40)); dot(i % 3 ? `rgba(255,208,112,${1 - k})` : `rgba(255,255,255,${1 - k})`, x + Math.cos(a) * d, y + Math.sin(a) * d + k * k * 34, 5); } for (let i = 0; i < 6; i++) dot(`rgba(70,60,76,${0.7 * (1 - k)})`, x - 12 + i * 4 + Math.sin(i + k * 5) * 6, y - k * (40 + i * 12), 12); }],
    impact: [30, (k, x, y, r) => { const a = 0.7, IN = 0.22; if (k < IN) { const q = 1 - k / IN, D = q * 30 * S; for (let i = 0; i < 9; i++) dot(i ? `rgba(255,${190 - i * 14},90,${0.8 - i * 0.08})` : '#8a7a70', x + Math.cos(a) * -(D + i * 16) - 10, y + Math.sin(a) * -(D + i * 16) - 10, 24 - i * 2); return; } const q = (k - IN) / (1 - IN); if (q < 0.2) { g.fillStyle = `rgba(255,246,220,${0.8 * (1 - q * 5)})`; g.beginPath(); g.arc(x, y, r * (0.6 + q * 3), 0, TAU); g.fill(); } ring(`rgba(255,200,120,${1 - q})`, x, y, q * r * 2.6, 9); for (let i = 0; i < 34; i++) { const b = noise(i, 628) / 100, d = q ** 0.6 * (50 + noise(i, 150)); dot(['#8a7a70', '#c8c0d0', '#ffb84d'][i % 3], x + Math.cos(b) * d, y + Math.sin(b) * d, Math.max(1, Math.round((8 - i % 4) * (1 - q)))); } }],
    brawl: [26, (k, x, y, r, now) => { const a = Math.min(1, 5 * (1 - k)); for (let i = 0; i < 16; i++) { const b = now / 260 + i * 2.4, d = 18 + noise(i, 34); g.fillStyle = `rgba(214,200,206,${0.6 * a})`; g.beginPath(); g.arc(x + Math.cos(b) * d, y + Math.sin(b * 1.3) * d * 0.7, 14 + i % 4 * 5, 0, TAU); g.fill(); } for (let i = 0; i < 5; i++) { const q = (now / 500 + i / 5) % 1, b = i * 1.26 + Math.floor(now / 500); star(['#ffe08a', '#ff7d5c', '#fff'][i % 3], x + Math.cos(b) * q * 90, y + Math.sin(b) * q * 66, 9 * a * (1 - q * 0.5)); } }],
    hearts: [36, (k, x, y) => { for (let i = 0; i < 9; i++) { const q = (k * 1.6 - i * 0.07); if (q < 0 || q > 1) continue; heart(`rgba(255,143,168,${1 - q})`, x + Math.sin(q * 7 + i * 2) * 22 + (i % 3 - 1) * 14, y - q * 130, 3 + i % 2); } }],
    halo: [48, (k, x, y, r, now) => { const a = Math.sin(k * Math.PI); for (let i = 0; i < 12; i++) { g.save(); g.translate(x, y); g.rotate(i / 12 * TAU + now / 5200); g.fillStyle = `rgba(255,224,138,${0.16 * a})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 1.5, -r * 0.14); g.lineTo(r * 1.5, r * 0.14); g.fill(); g.restore(); } ring(`rgba(255,236,170,${a})`, x, y, 34 + 5 * Math.sin(now / 300), 4); for (let i = 0; i < 10; i++) { const q = (now / 1600 + i / 10) % 1; dot(`rgba(255,240,190,${a * (1 - q)})`, x + (noise(i, 90) - 45), y - q * 110, 4); } }],
    cheer: [30, (k, x, y) => { const C = ['#ff7d9c', '#ffd070', '#7be0d0', '#8fb8ff', '#c8ff9a']; for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + (noise(i, 240) - 120) / 80, v = 90 + noise(i, 90), q = k; dot(C[i % 5], x + Math.cos(a) * v * q * 1.4, y + Math.sin(a) * v * q * 1.8 + q * q * 200, i % 2 ? 6 : 4, i % 3 ? 4 : 7); } if (k < 0.2) ring(`rgba(255,240,190,${1 - k * 5})`, x, y, k * 300, 5); }],
    wake: [34, (k, x, y) => { const q = (k * 3) % 1; dot(`rgba(127,240,224,${0.7 * (1 - k)})`, x - 34, y - 40 + q * 80, 68, 4); ring(`rgba(127,240,224,${(1 - q) * (1 - k)})`, x, y, 24 + q * 46, 4); if (k > 0.55) { const a = Math.min(1, (k - 0.55) * 6) * Math.min(1, (1 - k) * 8); for (const s of [-1, 1]) dot(`rgba(200,255,246,${a})`, x + s * 8 - 3, y - 12, 6); } }],
    arrest: [24, (k, x, y, r, now) => { const n = Math.floor(now / 170) % 2; for (const s of [0, 1]) { g.fillStyle = `rgba(${(n ^ s) ? '88,150,255' : '255,70,70'},${0.34 * (1 - k)})`; g.beginPath(); g.arc(x + (s ? 22 : -22), y, 40, 0, TAU); g.fill(); } for (let i = 0; i < 5; i++) dot('#e8ecf4', x - 20 + i * 10, y - 30, 3, 60 * Math.min(1, k * 5)); }],
    loose: [28, (k, x, y) => { for (let i = 0; i < 26; i++) { const a = noise(i, 628) / 100, d = k ** 0.5 * (24 + noise(i, 80)); dot(i % 2 ? `rgba(143,240,220,${1 - k})` : `rgba(230,250,255,${1 - k})`, x + Math.cos(a) * d, y + Math.sin(a) * d, 7 - i % 4, 4); } ring(`rgba(255,120,90,${1 - k})`, x, y, k * 130, 5); if (k < 0.8) { dot('#1c1424', x - 9, y - 74, 18, 40); dot('#ff7d5c', x - 6, y - 71, 12, 34); dot('#fff', x - 2, y - 66, 4, 16); dot('#fff', x - 2, y - 46, 4, 5); } }],
    storm: [40, (k, x, y, r, now) => { for (let i = 0; i < 5; i++) { let X = x, Y = y; const a = i * 1.257 + Math.floor(now / 220) * 0.7; for (let j = 0; j < 9; j++) { X += Math.cos(a + ((noise(i * 9 + j + Math.floor(now / 90), 19) - 9) / 9)) * r * 0.16; Y += Math.sin(a + ((noise(i * 5 + j + Math.floor(now / 90), 17) - 8) / 8)) * r * 0.16; dot(j % 2 ? `rgba(255,255,255,${1 - k})` : `rgba(143,216,255,${1 - k})`, X, Y, 6); } } }],
    unravel: [60, (k, x, y, r, now) => { const a = Math.sin(Math.min(1, k * 1.2) * Math.PI); for (let i = 0; i < 130; i++) { const q = (i / 130 + now / 5200) % 1, b = q * 13 - now / 900, d = (1 - q) * r * 1.5; dot([`rgba(240,150,255,${a * q})`, `rgba(140,90,255,${a * q})`, `rgba(255,255,255,${a * q * q})`][i % 3], x + Math.cos(b + i % 3 * 2.09) * d, y + Math.sin(b + i % 3 * 2.09) * d, 5 + q * 7); } g.fillStyle = `rgba(6,2,14,${a})`; g.beginPath(); g.ellipse(x, y, 26 + 9 * Math.sin(now / 240), 44, 0, 0, TAU); g.fill(); ring(`rgba(255,220,255,${a})`, x, y, 46, 4); }],
    hush: [40, (k, x, y, r) => { const a = 1 - k; ring(`rgba(200,170,255,${a})`, x, y, r * k * 1.3, 5); ring(`rgba(255,230,255,${a * 0.8})`, x, y, r * k * 0.8, 3); }],
  };
  function star(c, x, y, r) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  function heart(c, x, y, u) { g.fillStyle = c; ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((l, j) => { for (let i = 0; i < 7; i++) if (l[i] === '1') g.fillRect(x + (i - 3.5) * u, y + (j - 3) * u, u, u); }); }

  function moments(w, alpha, now, place) {
    const t = moment(w, alpha);
    for (const s of w.shows) {
      const d = SHOWS[s.k]; if (!d) continue; const k = (t - s.t) / d[0]; if (k < 0 || k >= 1) continue;
      let [x, y, r] = middle(s.room); const p = s.who != null && place(s.who); if (p) { x = (p.x + 0.5) * S; y = (p.y + 0.3) * S; r = Math.min(r, 3 * S); } else if (s.equip != null) { const e = EQUIP_SPOTS[s.equip]; x = (e.x + e.w / 2) * S; y = (e.y + e.h / 2) * S; }
      d[1](k, x, y, r, now);
    }
  }

  // --- what goes on for as long as it goes on -------------------------------------------------
  function under(w, now) { // on the floor, beneath people
    const p = w.party, f = p?.fest && FESTIVALS[p.fest]; if (p) { const [x, y, r] = middle(p.room), col = f?.colors || ['#ff9de0', '#7be0d0', '#ffd070']; for (let i = 0; i < 5; i++) { const a = now / 1500 + i * 1.257, q = r * (0.45 + 0.3 * Math.sin(now / 1900 + i)), X = x + Math.cos(a) * q * 1.3, Y = y + Math.sin(a) * q; for (const q of [52, 38, 24]) { g.fillStyle = col[i % col.length] + '1c'; g.beginPath(); g.arc(X, Y, q, 0, TAU); g.fill(); } } }
    const rites = {}; for (const c of w.crew) if (c.act?.kind === 'ritual' && c.act.phase === 'do' && c.room) rites[c.room] = (rites[c.room] || 0) + 1;
    for (const room in rites) if (rites[room] > 1) { const [x, y, r] = middle(room), R = Math.min(r * 0.8, 84), a = now / 4000; ring('rgba(255,214,120,.65)', x, y, R, 3); ring('rgba(255,214,120,.45)', x, y, R * 0.82, 2); g.strokeStyle = 'rgba(255,214,120,.55)'; g.beginPath(); for (let i = 0; i <= 5; i++) { const b = a + i * TAU * 0.4; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * R * 0.82, y + Math.sin(b) * R * 0.82); } g.stroke(); for (let i = 0; i < 6; i++) dot('#fff0b0', x + Math.cos(-a + i * TAU / 6) * R * 0.91 - 3, y + Math.sin(-a + i * TAU / 6) * R * 0.91 - 3, 6); }
  }
  const WELD = new Set(['repair', 'patch', 'refit', 'shore', 'hull', 'weld', 'fabricate']);
  function over(w, now, place) { // above people
    for (const c of w.crew) { const t = c.act?.task; if (c.act?.phase !== 'do' || !t || !WELD.has(t.type) || (now / 90 + c.id * 7) % 16 > 7) continue; const p = place(c.id); if (!p) continue; const x = (p.x + 0.75) * S, y = (p.y + 0.35) * S, n = Math.floor(now / 55); dot('#fff', x - 3, y - 3, 7); for (let i = 0; i < 6; i++) { const q = ((n + i * 3) % 7) / 7, a = noise(i + (n >> 3), 628) / 100; dot(i % 2 ? '#ffd070' : '#a8ecff', x + Math.cos(a) * q * 24, y + Math.sin(a) * q * 18 + q * q * 14, 4); } }
    for (const e of w.equip) if (e.broken) { const s = EQUIP_SPOTS[e.id]; if (s.outside || w.rooms[s.room]?.hazard) continue; const x = (s.x + s.w / 2) * S, y = s.y * S; for (let i = 0; i < 5; i++) { const q = (now / 2600 + i / 5 + e.id * 0.13) % 1; dot(`rgba(${i % 2 ? '92,82,98' : '58,50,64'},${0.6 * (1 - q)})`, x + Math.sin(q * 6 + i * 2) * 9 - 5, y - q * 52, 8 + q * 8); } }
    const p = w.party; if (p) bunting(p.room, p.fest && FESTIVALS[p.fest], now);
  }
  // Flags along the top wall, and something in the air that suits the day.
  function bunting(room, f, now) {
    const r = ROOM[room], top = r.tiles.reduce((o, t) => { (o[t.y] ||= []).push(t.x); return o; }, {}), ys = Object.keys(top).map(Number).sort((a, b) => a - b), col = f?.colors || ['#ff9de0', '#7be0d0', '#ffd070'];
    for (const q of [0.12, 0.5]) { const y = ys[Math.floor(ys.length * q)], xs = top[y], a = Math.min(...xs) * S + 6, b = (Math.max(...xs) + 1) * S - 6, n = Math.max(3, Math.round((b - a) / 26)); g.strokeStyle = '#1c1424'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= n; i++) g[i ? 'lineTo' : 'moveTo'](a + (b - a) * i / n, y * S + Math.sin(i / n * Math.PI * 3) ** 2 * 14); g.stroke(); for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + 0.5) / n, Y = y * S + Math.sin((i + 0.5) / n * Math.PI * 3) ** 2 * 14, s = Math.sin(now / 420 + i) * 2; g.fillStyle = '#1c1424'; g.beginPath(); g.moveTo(x - 9, Y); g.lineTo(x + 9, Y); g.lineTo(x + s, Y + 19); g.fill(); g.fillStyle = col[i % col.length]; g.beginPath(); g.moveTo(x - 7, Y); g.lineTo(x + 7, Y); g.lineTo(x + s, Y + 16); g.fill(); } }
    const t = r.tiles, air = f?.air || 'notes'; for (let i = 0; i < 16; i++) { const c = t[(i * 47 + 5) % t.length], q = (now / (air === 'petals' ? 5200 : 3400) + i / 16) % 1, x = (c.x + 0.5) * S, y = (c.y + 0.5) * S, k = col[i % col.length], a = Math.sin(q * Math.PI); g.globalAlpha = a;
      if (air === 'petals') dot(k, x + Math.sin(q * 8 + i) * 16, y - 40 + q * 80, 6, 4); else if (air === 'lights') { dot(k + '50', x - 7, y - q * 26 - 7, 14); dot('#fff8e0', x - 2, y - q * 26 - 2, 5); } else if (air === 'embers') dot(i % 2 ? '#ff8d3c' : '#ffe08a', x + Math.sin(q * 9 + i) * 8, y - q * 74, 5); else if (air === 'spores') { g.fillStyle = k + 'a0'; g.beginPath(); g.arc(x + Math.sin(q * 5 + i) * 18, y - q * 34, 4 + i % 3, 0, TAU); g.fill(); } else if (air === 'sleep') { const X = x + q * 16, Y = y - q * 44; dot('#efe6f6', X, Y, 10, 3); dot('#efe6f6', X + 5, Y + 3, 3); dot('#efe6f6', X + 2, Y + 6, 3); dot('#efe6f6', X, Y + 9, 10, 3); } else { const Y = y - q * 54; dot(k, x, Y, 3, 16); dot(k, x - 6, Y + 12, 8, 6); dot(k, x + 3, Y, 7, 4); } }
    g.globalAlpha = 1;
  }
  // The reactor when it is out: dark, with one red lamp going round.
  function reactor(w, now) { if (w.reactor.online) return; const [x, y, r] = middle('reactor'); g.fillStyle = 'rgba(8,3,12,.45)'; g.beginPath(); g.arc(x, y, Math.min(r, 110), 0, TAU); g.fill(); g.save(); g.translate(x, y); g.rotate(now / 420); g.fillStyle = 'rgba(255,50,40,.28)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 1.05, -0.35, 0.35); g.fill(); g.restore(); dot('#ff5a48', x - 7, y - 7, 14); }
  return { craft, pads, moments, under, over, reactor };
}
export const SHOW_NAMES = ['vent', 'scram', 'soul', 'fault', 'impact', 'brawl', 'hearts', 'halo', 'cheer', 'wake', 'arrest', 'loose', 'storm', 'unravel', 'hush'];
