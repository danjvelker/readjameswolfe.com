// What is behind the ship when it is in orbit: stars, a few of them brighter than the rest and in patterns that somebody will have named,
// a lit cloud or two, and whatever it is going round, large, slow, and partly off the edge of the screen.
import { STAR_SYSTEM as SYS, SYSTEMS, placeById } from '../data/starsystem.js?v=69adc47630';
import { painters, noise, TAU } from './orbs.js?v=69adc47630';
import { createTraffic } from './traffic.js?v=69adc47630';

const TINTS = ['#ffffff', '#cfe0ff', '#ffe9c8', '#e3d4f2', '#ffd2b8'];
export function createBackdrop(g, light, wonder) {
  const { planet, moon: paintMoon, suns } = painters(g, light), busy = createTraffic(g, light); let sky = null;
  // Every star is somewhere of its own: nothing about its place follows from its number. Bright ones are rare.
  function chart(seed) {
    let n = seed % 9973 + 1; const r = () => { n = (n * 48271) % 2147483647; return n / 2147483647; }; r(); r();
    const stars = Array.from({ length: light ? 150 : 420 }, () => { const b = r() ** 5; return { x: r(), y: r(), d: 0.5 + r() * 1.3, s: b > 0.45 ? 2 : b > 0.12 ? 1.4 : 1, a: 0.22 + r() * 0.35 + b * 0.5, c: TINTS[Math.floor(r() * TINTS.length)], w: r() * 9, v: b > 0.3 }; });
    // A pattern: a handful of brighter stars, each not far from one that was there before it. Nothing joins them up but whoever is looking.
    const signs = Array.from({ length: 4 }, (_, k) => { const l = [[0, 0]]; for (let i = 1, a = r() * TAU; i < 5 + Math.floor(r() * 4); i++) { const from = i > 3 && r() < 0.35 ? Math.floor(r() * (i - 1)) : i - 1; a += (r() - 0.5) * 2; const q = 24 + r() * 40; l.push([l[from][0] + Math.cos(a) * q, l[from][1] + Math.sin(a) * q]); } return { x: (k % 2) / 2 + r() * 0.4, y: Math.floor(k / 2) / 2 + r() * 0.4, d: 0.7, l, s: l.map(() => 1 + r() * 1.1), c: l.map(() => TINTS[Math.floor(r() * 3)]), w: r() * 9 }; });
    const clouds = [{ x: 0.1 + r() * 0.3, y: 0.55 + r() * 0.35, k: 2, q: 0.95, turn: r() * TAU }, { x: 0.55 + r() * 0.4, y: 0.3 + r() * 0.5, k: 5, q: 0.75, turn: r() * TAU }, { x: r(), y: r(), k: r() < 0.5 ? 0 : 1, q: 0.3, turn: 0 }];
    return { seed, stars, signs, clouds };
  }
  // Going from one world to another the ship is under way: the stars slip down past it, and dust with them, and the world that it is leaving. The next one comes down from above. It is the same as between two
  // stars, only slower, and it gathers and dies away with the journey. Where they have got to is kept, so that nothing jumps.
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, dust = Array.from({ length: light ? 26 : 74 }, (_, i) => { const d = noise(i, 11, 1); return { x: noise(i, 5, 2), y: noise(i, 7, 3), v: 0.3 + d * 0.9, r: 0.5 + d * 0.7, a: 0.16 + d * 0.34 }; });
  let slid = 0, rush = 0, seen = 0, at = null; // at: where the thing behind the ship is on the screen, for a tap on it
  function motes(k, W, H, dpr, cam) { if (k <= 0.02) return; g.fillStyle = '#dfe8ff'; for (const m of dust) { const y = wrap(m.y * H + rush * m.v - cam.y * m.v, H, 20), x = wrap(m.x * W - cam.x * m.v * 1.4, W, 6), u = Math.max(1, m.r * 1.5 * dpr); g.globalAlpha = m.a * k; g.fillRect(x * dpr, y * dpr, u, u); } g.globalAlpha = 1; }
  const wrap = (v, n, m) => ((v + m) % (n + 2 * m) + n + 2 * m) % (n + 2 * m) - m;
  function stars(w, now, W, H, dpr, cam) {
    if (sky?.seed !== w.seed) sky = chart(w.seed); const big = Math.max(W, H);
    for (const c of light ? [] : sky.clouds) { const q = c.q * big * 0.62, m = q * 0.75; g.save(); g.globalAlpha = c.k < 2 ? 0.4 : 0.5; g.translate(wrap(c.x * W - cam.x * 0.8, W, m) * dpr, wrap(c.y * H + slid * 0.25 - cam.y * 0.8, H, m) * dpr); g.rotate(c.turn); g.imageSmoothingEnabled = true; g.drawImage(wonder(c.k), -q * dpr / 2, -q * dpr / 2, q * dpr, q * dpr); g.restore(); }
    for (const s of sky.stars) { const u = Math.max(1, Math.round(s.s * dpr)); g.globalAlpha = s.v && !light ? s.a * (0.78 + 0.22 * Math.sin(now / 900 + s.w)) : s.a; g.fillStyle = s.c; g.fillRect(Math.round(wrap(s.x * W - cam.x * s.d, W, 4) * dpr), Math.round(wrap(s.y * H + slid * s.d - cam.y * s.d, H, 4) * dpr), u, u); }
    for (const s of sky.signs) {
      const X = wrap(s.x * W - cam.x * s.d, W, 170), Y = wrap(s.y * H + slid * s.d - cam.y * s.d, H, 170), at = s.l.map(([x, y]) => [(X + x) * dpr, (Y + y) * dpr]);
      at.forEach(([x, y], i) => { const u = s.s[i] * dpr, tw = light ? 1 : 0.88 + 0.12 * Math.sin(now / 1100 + s.w + i * 2.3); g.fillStyle = s.c[i]; g.globalAlpha = 0.13 * tw; g.beginPath(); g.arc(x, y, u * 2.6, 0, 7); g.fill(); g.globalAlpha = tw; g.beginPath(); g.arc(x, y, u, 0, 7); g.fill(); });
    }
    g.globalAlpha = 1;
  }
  // The size of it on the screen, as a share of the smaller side. The star from its usual distance is a small one.
  const sizeOf = (id, star) => { if (!id) return star.radius > 10 ? 0.2 : star.radius < 0.05 ? 0.045 : star.radius < 0.2 ? 0.085 : star.radius > 1.5 ? 0.15 : 0.13; const b = placeById(id); return b.kind === 'comet' ? 0.1 : b.rings === 'broad' ? 0.24 : 0.2 + Math.min(0.14, Math.sqrt(b.radius) * 0.035); };
  // `off`: how far down the screen it is from its usual place, as a share of the height of the screen. It goes the way that the stars go.
  function body(id, off, now, W, H, dpr, cam, grown = 1, star = SYS.star) {
    const small = Math.min(W, H), R = Math.min(330, small * sizeOf(id, star)) * dpr * grown, x = (W * 0.84 - cam.x * 0.7 + 20) * dpr, y = (H * 0.2 - cam.y * 0.7 + 30) * dpr + off * (H * dpr + R * 3), n = light ? 60 : 132; if (x + R * 3 < 0 || y + R * 3 < 0 || y - R * 3 > H * dpr) return;
    if (!off) at = { id: id || star.id, x: x / dpr, y: y / dpr, r: Math.max(26, R / dpr * (id ? 1.05 : 1.7)) };
    const b = id && placeById(id); if (!b || b === star) { suns(star, x, y, R, now, 2.6, n); return; }
    // A little air round the edge, a moon or two in front of it or behind, and the world itself.
    const sun = -2.5, moons = (b.moons || []).filter((m) => m.group === 'major').slice(0, 2).map((m, i) => { const a = now / (52000 + i * 31000) + i * 2.4 + noise(i, 3, 1) * TAU, q = R * (1.75 + i * 0.6) * (b.rings ? 1.35 : 1); return { x: x + Math.cos(a) * q, y: y + Math.sin(a) * q * 0.3, r: R * (0.085 + Math.min(0.07, m.radius * 1.6)), near: Math.sin(a) > 0, m }; });
    const moon = (q) => paintMoon(q.m, q.x, q.y, q.r, now, sun, light ? 24 : 40);
    for (const m of moons) if (!m.near) moon(m);
    const c = b.look.c[2], air = g.createRadialGradient(x, y, R * 0.9, x, y, R * 1.22); air.addColorStop(0, c + '50'); air.addColorStop(1, c + '00'); g.fillStyle = air; g.fillRect(x - R * 1.3, y - R * 1.3, R * 2.6, R * 2.6);
    const o = { x, y }; busy.ships(b, o, R, now, dpr, true); busy.ports(b, o, R, now, dpr, true); planet(b, x, y, R, now * 0.55, sun, n); busy.lamps(b, o, R, now, dpr, sun, now * 0.55); busy.ships(b, o, R, now, dpr, false); busy.ports(b, o, R, now, dpr, false); for (const m of moons) if (m.near) moon(m);
  }
  // How a journey goes, by how much of it is done: it gathers slowly, is a long time under way, and slows down again. What is left behind
  // sinks away and dwindles a little, and what is ahead comes down from above, growing a little, and stops where it belongs.
  const LEAVE = 0.3, soft = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, away = (v) => Math.min(1, Math.max(0, v)) ** 2.6;
  const passing = (k, from, to, draw) => { const a = away(k / LEAVE), b = away((1 - k) / LEAVE); if (a < 1) draw(from, a, 1 - 0.4 * soft(k / LEAVE)); if (b < 1) draw(to, -b, 1 - 0.4 * soft((1 - k) / LEAVE)); };
  const planetOr = (x) => (x === 'star' ? null : x);
  return {
    get at() { return at; },
    draw(w, now, W, H, dpr, cam, alpha = 0) {
      const o = w.orbit, go = o.going, k = go ? Math.max(0, Math.min(1, (w.t + alpha * 2 - go.t) / (go.until - go.t))) : 0, pace = go ? soft(k / LEAVE) * soft((1 - k) / LEAVE) * (calm ? 0.06 : 1) : 0, dt = Math.min(120, now - seen) / 1000; slid += dt * 13 * pace; rush += dt * 210 * pace; seen = now; at = null;
      stars(w, now, W, H, dpr, cam); g.save();
      if (go) { passing(k, planetOr(go.from), planetOr(go.to), (id, off, grown) => body(id, off || 1e-9, now, W, H, dpr, cam, grown)); motes(pace, W, H, dpr, cam); }
      else body(planetOr(o.at), 0, now, W, H, dpr, cam);
      g.restore(); g.globalAlpha = 1; g.fillStyle = '#0d091444'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); // it is a background, and should look like one
    },
    // Between stars it is the same, with the whole of a sun at each end. `k` is how much of the setting out, or of the coming in, is done.
    ends(j, t, now, W, H, dpr, cam) {
      const N = 100, a = (t - j.t) / N, b = (j.until - t) / N; at = null; g.save();
      if (a < 1) body(j.at || null, away(a) || 1e-9, now, W, H, dpr, cam, 1 - 0.4 * soft(a), SYSTEMS[j.from].star); if (b < 1) body(null, -away(b) || -1e-9, now, W, H, dpr, cam, 1 - 0.4 * soft(b), SYSTEMS[j.to].star); g.restore();
    },
  };
}
