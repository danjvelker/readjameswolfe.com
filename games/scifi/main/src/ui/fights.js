// The OAH, close to: nearer than the planet, and farther off than the hull. And the shields, the lasers, and the red lamps on
// the bridge when the ship is locked down. Everything here is read from w.foe (sim/foe.js); only how far something has faded is kept.
import { MAP_W, MAP_H } from '../data/ship.js?v=6c415b09ab';
import { RAIDERS } from '../data/foe.js?v=6c415b09ab';
import { ROOM } from '../sim/map.js?v=6c415b09ab';
import { S } from './brush.js?v=6c415b09ab';
const TAU = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v));

export function createFights(g, light = false) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, k = { foe: 0, up: 0, gone: null, shot: 0, at: -1e9, fell: -1e9 }; let last = 0;
  // Where it is on the screen just now: it goes to and fro beside the ship, and slides a little as the view is moved, less than the ship does.
  function frame(w, now, W, H, dpr, cam) {
    const F = w.foe, r = F?.raid, near = r && r.phase === 'here', dt = Math.min(200, now - last); last = now; if (near) k.gone = { kind: r.kind, hp: r.hp };
    k.foe = clamp(k.foe + (near ? dt / 2600 : -dt / 1800)); k.up = clamp(k.up + (F?.up ? dt / 900 : -dt / 700)); if (F && F.shot !== k.shot) { if (k.shot && F.shot === w.t || F.shot > k.shot) k.at = now; k.shot = F.shot; }
    const d = k.gone && RAIDERS[k.gone.kind], u = Math.min(W, H) * dpr, t = calm ? 0 : now / 1000, e = k.foe * k.foe * (3 - 2 * k.foe);
    const x = (W * 0.22 - cam.x * 1.5 + MAP_W * 0.75 + Math.sin(t / 9) * W * 0.06) * dpr - (1 - e) * u * 1.1, y = (H * 0.24 - cam.y * 1.5 + MAP_H * 0.75 + Math.sin(t / 6.3) * H * 0.025) * dpr - (1 - e) * u * 0.5;
    return { w, now, W, H, dpr, t, x, y, d, size: d ? u * 0.13 * (0.75 + d.size * 0.5) : 0, near, lasers: near && F.fire && F.lit != null && w.t - F.lit <= 12, shot: clamp(1 - (now - k.at) / 620) };
  }
  // A black thing like a church lying on its side: a nave, towers, and a great many lit windows with nobody at them.
  function foe(f) {
    if (!f.d || k.foe <= 0.01) return; const { x, y, size: q, t, d } = f, n = d.size > 1.7 ? 5 : d.size > 1.2 ? 4 : 3;
    g.save(); g.setTransform(1, 0, 0, 1, x, y); g.rotate(0.16 + Math.sin(t / 7) * 0.03); g.globalAlpha = clamp(k.foe * 1.6);
    const glow = g.createRadialGradient(0, 0, q * 0.2, 0, 0, q * 1.7); glow.addColorStop(0, 'rgba(255,70,50,.20)'); glow.addColorStop(1, 'rgba(255,70,50,0)'); g.fillStyle = glow; g.fillRect(-q * 2, -q * 2, q * 4, q * 4);
    const poly = (c, l) => { g.fillStyle = c; g.beginPath(); l.forEach(([a, b], i) => (i ? g.lineTo(a * q, b * q) : g.moveTo(a * q, b * q))); g.closePath(); g.fill(); };
    for (const s of [-1, 1]) { poly('#171019', [[-0.7, 0], [-0.95, s * 0.62], [-0.55, s * 0.5], [0.1, s * 0.16]]); poly('#2b1d2c', [[-0.72, s * 0.05], [-0.9, s * 0.56], [-0.78, s * 0.5], [-0.3, s * 0.1]]); }
    for (let i = 0; i < n; i++) { const X = -0.62 + i * (1.25 / n), h = 0.56 - Math.abs(i - (n - 1) / 2) * 0.1; for (const s of [-1, 1]) { poly('#1e1520', [[X, 0], [X, s * h * 0.7], [X + 0.05, s * h], [X + 0.1, s * h * 0.7], [X + 0.1, 0]]); poly('#3a2838', [[X, 0], [X, s * h * 0.7], [X + 0.05, s * h], [X + 0.035, s * h * 0.6], [X + 0.035, 0]]); } }
    poly('#120c15', [[-0.85, -0.17], [0.55, -0.15], [1.15, 0], [0.55, 0.15], [-0.85, 0.17]]); poly('#33233a', [[-0.85, -0.17], [0.55, -0.15], [1.15, 0], [0.5, -0.05], [-0.85, -0.06]]);
    const lamp = light ? 8 : 16; for (let i = 0; i < lamp; i++) { const X = -0.78 + i * 1.35 / lamp, on = Math.sin(t * 1.3 + i * 2.1) > -0.7; g.fillStyle = on ? '#ff8a5c' : '#5a2420'; for (const s of [-1, 1]) g.fillRect(X * q, s * 0.085 * q - q * 0.02, Math.max(1, q * 0.022), Math.max(2, q * 0.045)); }
    const beat = 0.6 + 0.4 * Math.sin(t * 1.7), eye = g.createRadialGradient(0.62 * q, 0, 0, 0.62 * q, 0, q * 0.17); eye.addColorStop(0, `rgba(255,236,214,${beat})`); eye.addColorStop(0.3, `rgba(255,96,70,${beat})`); eye.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = eye; g.fillRect(0.4 * q, -q * 0.2, q * 0.45, q * 0.4);
    for (let i = 0; i < 3; i++) { const Y = (i - 1) * 0.1 * q; g.fillStyle = `rgba(190,150,255,${0.35 + 0.2 * Math.sin(t * 9 + i)})`; g.beginPath(); g.moveTo(-0.85 * q, Y - q * 0.03); g.lineTo(-(1.15 + 0.08 * Math.sin(t * 11 + i)) * q, Y); g.lineTo(-0.85 * q, Y + q * 0.03); g.fill(); }
    g.restore();
  }
  // Round the whole of the ship: a large soap bubble, that shivers where it has been hit.
  const centre = () => ({ X: MAP_W / 2 * S, Y: MAP_H / 2 * S, A: (MAP_W / 2 + 2.5) * S, B: (MAP_H / 2 + 2.5) * S });
  function bubble(f, s) {
    if (k.up <= 0.01) return; const { X, Y, A, B } = centre(), e = k.up, grow = 0.55 + 0.45 * (1 - (1 - e) ** 3), a = A * grow, b = B * grow, low = f.w.foe.charge < 25 && !calm ? 0.55 + 0.45 * Math.sin(f.now / 210) : 1, hit = f.shot;
    g.save(); g.translate(X, Y); g.scale(1, b / a);
    const h = g.createRadialGradient(0, 0, a * 0.62, 0, 0, a); h.addColorStop(0, 'rgba(110,200,255,0)'); h.addColorStop(0.72, `rgba(110,200,255,${0.07 * e * low})`); h.addColorStop(0.95, `rgba(140,220,255,${(0.24 + hit * 0.25) * e * low})`); h.addColorStop(1, `rgba(205,244,255,${0.42 * e * low})`); g.fillStyle = h; g.beginPath(); g.arc(0, 0, a, 0, TAU); g.fill();
    g.lineWidth = Math.max(3, 1.6 / s); g.strokeStyle = `rgba(190,238,255,${0.6 * e * low})`; g.stroke();
    if (!light) { g.lineWidth = Math.max(5, 2.4 / s); for (let i = 0; i < 3; i++) { const t = f.t * 0.13 + i * 2.1; g.strokeStyle = `rgba(${['230,190,255', '180,255,236', '255,255,255'][i]},${0.26 * e})`; g.beginPath(); g.arc(0, 0, a * (0.975 - i * 0.02), t, t + 0.9); g.stroke(); } }
    g.fillStyle = `rgba(255,255,255,${0.10 * e})`; g.beginPath(); g.ellipse(-a * 0.42, -a * 0.6, a * 0.24, a * 0.07, -0.6, 0, TAU); g.fill(); g.restore();
  }
  // Theirs is red, and comes when it comes. Ours is pale, and comes in pairs.
  function beams(f, ox, oy, s) {
    if (!f.d || (!f.shot && !f.lasers)) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const { X, Y, A, B } = centre(), to = (x, y) => [ox + x * s, oy + y * s], ray = (x1, y1, x2, y2, c, wd, al) => { g.lineCap = 'round'; for (const [m, o] of [[4, 0.16], [2, 0.35], [0.7, 1]]) { g.globalAlpha = al * o; g.strokeStyle = m < 1 ? '#fff' : c; g.lineWidth = wd * m * f.dpr; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); } };
    if (f.shot) { const n = k.shot * 7.3, a = Math.atan2(f.y - oy - Y * s, f.x - ox - X * s) + Math.sin(n) * 0.5, reach = f.w.foe.up ? 1 : 0.42 + 0.3 * Math.abs(Math.sin(n * 3)), [x, y] = to(X + Math.cos(a) * A * reach, Y + Math.sin(a) * B * reach); ray(f.x + f.size * 0.6, f.y, x, y, '#ff5a48', 2.4, f.shot); const q = (f.w.foe.up ? 46 : 26) * f.dpr * (1.3 - f.shot * 0.5), h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, '#fff'); h.addColorStop(0.3, f.w.foe.up ? '#a8ecff' : '#ffb06a'); h.addColorStop(1, '#ff6a3a00'); g.globalAlpha = f.shot; g.fillStyle = h; g.fillRect(x - q, y - q, q * 2, q * 2); }
    if (f.lasers) { const c = (f.now / 1900) % 1, al = clamp(1 - c * 4.5); if (al > 0) for (const i of [-1, 1]) { const [x, y] = to(X + i * 7 * S, Y - MAP_H * 0.24 * S); ray(x, y, f.x + i * f.size * 0.2, f.y + i * f.size * 0.06, '#8fe8ff', 1.7, al); } }
    g.restore();
  }
  // Lockdown: two red lamps turning on the bridge, high up on the wall, and the light that they throw on the floor.
  function red(f, s) {
    const r = f.w.foe?.lock && ROOM.bridge; if (!r) return; const on = calm ? 0.7 : 0.5 + 0.5 * Math.sin(f.now / 420), w = r.w * S, x0 = r.x * S, y0 = r.y * S;
    g.save(); g.globalCompositeOperation = 'lighter'; [0.25, 0.75].forEach((p, i) => { const v = i ? 1 - on : on, x = x0 + w * p, y = y0 + 1.15 * S, q = 5.5 * S, h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, `rgba(255,60,40,${0.5 * v})`); h.addColorStop(1, 'rgba(255,40,30,0)'); g.fillStyle = h; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); }); g.restore();
    [0.25, 0.75].forEach((p, i) => { const v = i ? 1 - on : on, x = x0 + w * p, y = y0 + 1.15 * S, u = Math.max(1, 1.4 / s / 3); g.fillStyle = '#1c1424'; g.fillRect(x - 10 * u, y - 8 * u, 20 * u, 15 * u); g.fillStyle = v > 0.5 ? '#ff5540' : '#8a221c'; g.fillRect(x - 7 * u, y - 5 * u, 14 * u, 9 * u); g.fillStyle = v > 0.5 ? '#ffd8c8' : '#c04a3a'; g.fillRect(x - 5 * u, y - 4 * u, 4 * u, 3 * u); g.fillStyle = '#8b8a9c'; g.fillRect(x - 9 * u, y + 4 * u, 18 * u, 3 * u); });
  }
  return { frame, foe, bubble, beams, red };
}
