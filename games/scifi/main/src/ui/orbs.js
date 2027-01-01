// Worlds and stars as small lit spheres that turn, painted a few times a second. The star map uses these,
// and so does the sky behind the ship.
export const TAU = Math.PI * 2; // planets are painted on a 44-pixel square, and larger when they are looked at closely
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const noise = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
export const soft = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, f = (t) => t * t * (3 - 2 * t), q = (i, j) => noise(((a + i) % 24 + 24) % 24, b + j, s); return (q(0, 0) * (1 - f(u)) + q(1, 0) * f(u)) * (1 - f(v)) + (q(0, 1) * (1 - f(u)) + q(1, 1) * f(u)) * f(v); };
export const isComet = (b) => b?.kind === 'comet';
export const ringed = (b) => (b.rings === 'broad' ? [1.35, 2.15] : b.rings ? [1.6, 1.8] : null);

export function painters(g, light = false, art = {}) {
  // --- painting a planet: a small lit sphere that turns -------------------
  function paint(key, look, now, sun, spin = 9000, N = 44) {
    key += N; let a = art[key]; if (!a) { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); a = art[key] = { c, x, d: x.createImageData(N, N), t: -1e9, pal: look.c.map(hex), seed: (key.length - 2) * 7 + key.charCodeAt(0) }; }
    if (now - a.t < (light ? 2000 : 150)) return a.c; a.t = now;
    const o = a.d.data, turn = (now / spin) % 24, sx = Math.cos(sun), sy = Math.sin(sun), cap = look.cap && hex(look.cap), spot = look.spot && hex(look.spot);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = (j * N + i) * 4, x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, r = x * x + y * y; if (r > 1) { o[k + 3] = 0; continue; }
      const z = Math.sqrt(1 - r), lon = (Math.asin(Math.max(-1, Math.min(1, x / Math.sqrt(1 - y * y + 1e-6)))) / TAU) * 24 + turn, lat = Math.asin(y); let v, c = null;
      if (look.type === 'bands') { v = 0.5 + 0.42 * Math.sin(lat * 9 + a.seed) + (soft(lon * 1, lat * 7, a.seed) - 0.5) * 0.7; const dl = ((lon - 6 + 36) % 24) - 12; if (spot && (dl / 1.7) ** 2 + ((lat - 0.38) / 0.17) ** 2 < 1) c = spot; } else if (look.type === 'haze') v = 0.55 + 0.25 * Math.sin(lat * 3 + 1) + (soft(lon * 0.5, lat * 3, a.seed) - 0.5) * 0.25;
      else if (look.type === 'cloud') v = 0.25 + soft(lon * 0.6 + Math.abs(lat) * 2.4, lat * 5, a.seed) * 0.8; else { v = soft(lon * 1.2, lat * 4 + 9, a.seed) * 0.65 + soft(lon * 3, lat * 9 + 9, a.seed + 3) * 0.35; if (cap && Math.abs(lat) > 1.12 + soft(lon, 1, a.seed) * 0.25) c = cap; if (look.type === 'living') { v = v > 0.52 ? 0.55 + (v - 0.52) * 1.6 : v * 0.8; if (!c && soft(lon * 0.9 + 5 + now / 60000, lat * 6 + 20, a.seed + 9) > 0.7) c = [236, 242, 242]; } }
      c ||= a.pal[Math.max(0, Math.min(3, Math.floor(v * 4 + (noise(i, j, 1) - 0.5) * 0.35)))];
      const lit = look.glow ? 0.5 - r * 0.4 : x * sx * 0.86 + y * sy * 0.86 + z * 0.5, s = look.glow ? (lit > 0.13 ? 1.05 : 0.86) : lit > 0.55 ? 1.12 : lit > 0.28 ? 1 : lit > 0.08 ? 0.74 : lit > -0.12 ? 0.46 : 0.2;
      o[k] = Math.min(255, c[0] * s); o[k + 1] = Math.min(255, c[1] * s); o[k + 2] = Math.min(255, c[2] * s + (s < 0.5 ? 9 : 0)); o[k + 3] = 255;
    }
    a.x.putImageData(a.d, 0, 0); return a.c;
  }
  // A moon: grey plains and pale high ground, or ice with cracks in it, and craters of every size, each with
  // a floor in shadow and a lip that catches the light. `m` is a moon from the data.
  const DUST = ['#5d565f', '#857c82', '#aca2a2', '#cfc6bf'], ICE = ['#7d8fa6', '#a3b6c8', '#c9d8e2', '#eef5f7'], RUST = ['#5f463f', '#8a6757', '#b08c74', '#cfb39a'];
  function moon(m, x, y, R, now, sun, N = 40) {
    const key = 'moon ' + m.name + N; let a = art[key];
    if (!a) {
      const c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'), seed = [...m.name].reduce((s, k) => (s * 31 + k.charCodeAt(0)) % 997, 7), ice = m.albedo > 0.5;
      const pits = Array.from({ length: ice ? 9 : 26 }, (_, i) => { const lo = noise(i, 1, seed) * TAU, la = Math.asin(noise(i, 2, seed) * 2 - 1) * 0.9, b = noise(i, 3, seed); return { x: Math.cos(la) * Math.sin(lo), y: Math.sin(la), z: Math.cos(la) * Math.cos(lo), r: 0.1 + b * b * (i < 5 ? 0.4 : 0.22) }; });
      a = art[key] = { c, q, d: q.createImageData(N, N), t: -1e9, seed, ice, pits, pal: (ice ? ICE : noise(seed, 5, 5) > 0.7 ? RUST : DUST).map(hex) };
    }
    if (now - a.t >= (light ? 2000 : 200)) {
      a.t = now; const o = a.d.data, turn = now / 60000, st = Math.sin(turn), ct = Math.cos(turn), sx = Math.cos(sun), sy = Math.sin(sun);
      const pits = a.pits.map((p) => ({ x: p.x * ct + p.z * st, y: p.y, z: p.z * ct - p.x * st, r: p.r })).filter((p) => p.z > -0.3);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = (j * N + i) * 4, X = (i + 0.5) / N * 2 - 1, Y = (j + 0.5) / N * 2 - 1, r = X * X + Y * Y; if (r > 1) { o[k + 3] = 0; continue; }
        const z = Math.sqrt(1 - r), lon = (Math.atan2(X * ct - z * st, z * ct + X * st) / TAU + 0.5) * 24, lat = Math.asin(Y); let v = soft(lon * 0.8, lat * 3 + 9, a.seed) * 0.7 + soft(lon * 3, lat * 9 + 9, a.seed + 3) * 0.4, slope = 0;
        if (a.ice) v = 0.5 + v * 0.45 - (Math.abs(soft(lon * 1.4, lat * 5 + 9, a.seed + 7) - 0.5) < 0.035 ? 0.45 : 0);
        for (const p of pits) { const dx = X - p.x, dy = Y - p.y, dz = z - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) / p.r; if (d < 1.25) { const to = (dx * sx + dy * sy) / p.r; if (d < 0.8) { v -= 0.24; slope -= to * 0.7; } else slope += to * 0.4 * (1.25 - d) / 0.45 + 0.08; } }
        const c = a.pal[Math.max(0, Math.min(3, Math.floor(v * 4 + (noise(i, j, 1) - 0.5) * 0.3)))], lit = X * sx * 0.86 + Y * sy * 0.86 + z * 0.5 + slope, s = lit > 0.62 ? 1.16 : lit > 0.32 ? 1 : lit > 0.12 ? 0.76 : lit > -0.08 ? 0.48 : 0.2;
        o[k] = Math.min(255, c[0] * s); o[k + 1] = Math.min(255, c[1] * s); o[k + 2] = Math.min(255, c[2] * s + (s < 0.5 ? 8 : 0)); o[k + 3] = 255;
      }
      a.q.putImageData(a.d, 0, 0);
    }
    g.imageSmoothingEnabled = false; g.drawImage(a.c, Math.round(x - R), Math.round(y - R), Math.round(R * 2), Math.round(R * 2));
  }
  function ring(b, x, y, R, front) {
    const q = ringed(b); if (!q) return; const cs = b.look.ring || ['#9a8a96']; g.save(); g.translate(x, y); g.rotate(-0.32); g.beginPath(); g.rect(-R * 3, front ? 0 : -R * 3, R * 6, R * 3); g.clip();
    const n = b.rings === 'broad' ? 9 : 1; for (let i = 0; i < n; i++) { if (i === 6) continue; const r = R * (q[0] + (q[1] - q[0]) * (i + 0.5) / n); g.globalAlpha = b.rings === 'broad' ? 0.55 + 0.4 * noise(i, 3, 2) : 0.4; g.strokeStyle = cs[i % cs.length]; g.lineWidth = Math.max(1, R * (q[1] - q[0]) / n * 0.85); g.beginPath(); g.ellipse(0, 0, r, r * 0.3, 0, 0, TAU); g.stroke(); }
    g.restore();
  }
  function planet(b, x, y, R, now, sun, n = 44) {
    if (isComet(b)) { tail(x, y, R, sun, now); }
    ring(b, x, y, R, false); g.imageSmoothingEnabled = false; const c = paint(b.id || b.name, isComet(b) ? { type: 'rock', c: b.look.c } : b.look, now, sun, 9000, n); g.drawImage(c, Math.round(x - R), Math.round(y - R), Math.round(R * 2), Math.round(R * 2)); ring(b, x, y, R, true);
  }
  // A comet has two: one of dust that lags behind, and one of gas that points straight away from the star.
  function tail(x, y, R, sun, now) {
    for (const [bend, len, col, wd] of [[0.22, 9, '232,226,205', 1.5], [0, 12, '140,205,255', 0.8]]) { const a = sun + Math.PI + bend, L = R * len * (1 + Math.sin(now / 1300 + bend * 9) * 0.04), q = g.createLinearGradient(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L); q.addColorStop(0, `rgba(${col},.55)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(x + Math.sin(a) * R * 0.7, y - Math.cos(a) * R * 0.7); g.lineTo(x + Math.cos(a) * L + Math.sin(a) * R * wd * 2, y + Math.sin(a) * L - Math.cos(a) * R * wd * 2); g.lineTo(x + Math.cos(a) * L - Math.sin(a) * R * wd * 2, y + Math.sin(a) * L + Math.cos(a) * R * wd * 2); g.lineTo(x - Math.sin(a) * R * 0.7, y + Math.cos(a) * R * 0.7); g.fill(); }
    const q = g.createRadialGradient(x, y, 0, x, y, R * 2.4); q.addColorStop(0, '#dff4ff90'); q.addColorStop(1, '#dff4ff00'); g.fillStyle = q; g.fillRect(x - R * 3, y - R * 3, R * 6, R * 6);
  }
  // The face of a star: bright cells that come up and go down again, dimmer towards the edge, with a net of brighter
  // threads near it, and on those of middling heat a few small dark spots, in pairs. A giant has a few vast cells; a dead star has nothing at all.
  const blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function face(s, now, N) {
    const key = 'sun ' + (s.id || s.name) + N, giant = s.radius > 10, dead = s.radius < 0.05; let a = art[key];
    if (!a) {
      const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), seed = [...(s.id || s.name)].reduce((n, k) => (n * 31 + k.charCodeAt(0)) % 97, 5), dwarf = s.temperature < 3900 && !giant, n = giant || dead || s.temperature > 8000 ? 0 : dwarf ? 4 : 6;
      const spots = Array.from({ length: n }, (_, i) => { const lo = noise(i, 1, seed) * TAU, la = (0.12 + noise(i, 2, seed) * 0.42) * (i % 2 ? 1 : -1), r = (dwarf ? 0.12 : 0.055) * (0.7 + noise(i, 3, seed) * 0.8); return [[lo, la, r], [lo + r * 2.1, la + r * 0.5, r * 0.62]]; }).flat();
      const [hot, mid, deep] = s.tint.map(hex), ramp = Array.from({ length: 18 }, (_, i) => { const t = i / 17; return t < 0.5 ? blend(deep, mid, t * 2) : blend(mid, hot, (t - 0.5) * 2); }); a = art[key] = { c, x, d: x.createImageData(N, N), t: -1e9, seed, spots, ramp };
    }
    if (now - a.t < (light ? 3000 : 260)) return a.c; a.t = now;
    const o = a.d.data, turn = now / 14000 % 24, time = now / (giant ? 9000 : 3400), at = Math.floor(time), f = time - at, ease = f * f * (3 - 2 * f), k1 = giant ? 1 : 3, k2 = giant ? 3 : 8, S = a.seed + at % 50, T = a.seed + (at + 1) % 50;
    const spots = a.spots.map(([lo, la, r]) => { const w = lo - turn / 24 * TAU; return [Math.cos(la) * Math.sin(w), Math.sin(la), Math.cos(la) * Math.cos(w), r]; }).filter((p) => p[2] > -0.1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = (j * N + i) * 4, x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, r = x * x + y * y; if (r > 1) { o[k + 3] = 0; continue; }
      const z = Math.sqrt(1 - r), lon = Math.atan2(x, z) / TAU * 24 + turn, lat = Math.asin(y); let t = dead ? 0.4 + 0.6 * z ** 0.5 : 0.1 + 0.62 * z ** 0.7;
      if (!dead) {
        const cell = (soft(lon * k2, lat * k2 * 3.8 + 99, S) * (1 - ease) + soft(lon * k2, lat * k2 * 3.8 + 99, T) * ease) - 0.5, wide = soft(lon * k1, lat * k1 * 3.8 + 99, a.seed) - 0.5, net = Math.abs(soft(lon * 2, lat * 8 + 99, a.seed + 7) - 0.5); t += cell * (giant ? 0.5 : 0.62) + wide * (giant ? 0.5 : 0.3); if (cell < -0.2) t -= 0.08; if (net < 0.05 && !giant) t += 0.05 + (1 - z) * 0.3;
        for (const p of spots) { const d = Math.sqrt((x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2) / p[3] + cell * 0.5; if (d < 0.55) t = t * 0.2 - 0.05; else if (d < 1) t *= 0.62; else if (d < 1.5) t += 0.05; }
      }
      const c = a.ramp[Math.max(0, Math.min(17, Math.floor(t * 17 + noise(i, j, 1) * 0.7)))], dim = t < 0.12 ? 0.62 : 1; o[k] = c[0] * dim; o[k + 1] = c[1] * dim; o[k + 2] = c[2] * dim; o[k + 3] = r > 0.965 ? 190 : 255;
    }
    a.x.putImageData(a.d, 0, 0); return a.c;
  }
  // One star, or two going round one another. `s` is a star from the data; R its size on the screen.
  function sun1(s, x, y, R, now, glow = 4.5, n = 44) {
    const [hot, mid, deep] = s.tint, gl = g.createRadialGradient(x, y, R * 0.6, x, y, R * glow * (1 + Math.sin(now / 900 + x) * 0.04)); gl.addColorStop(0, mid + '90'); gl.addColorStop(0.35, deep + '34'); gl.addColorStop(1, deep + '00'); g.fillStyle = gl; g.fillRect(x - R * glow * 1.1, y - R * glow * 1.1, R * glow * 2.2, R * glow * 2.2);
    if (R > 26 && s.radius > 0.05 && s.temperature > 2200) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + now / 90000 + noise(i, 1, 8), q = R * (0.5 + noise(i, 2, 8) * 0.3 + Math.sin(now / 5200 + i * 2) * 0.05), X = x + Math.cos(a) * R * 0.86, Y = y + Math.sin(a) * R * 0.86, w = g.createRadialGradient(X, Y, 0, X, Y, q); w.addColorStop(0, mid + '4a'); w.addColorStop(1, mid + '00'); g.fillStyle = w; g.fillRect(X - q, Y - q, q * 2, q * 2); } // it is never quite round
    const cool = s.temperature < 2200; g.imageSmoothingEnabled = false; g.drawImage(cool ? paint((s.id || s.name) + '*', { type: 'bands', glow: true, c: [deep, mid, mid, hot] }, now, 0, 14000, n) : face(s, now, n), x - R, y - R, R * 2, R * 2);
  }
  const pairAt = (now, R) => { const a = now / 5200; return { x: Math.cos(a) * R, y: Math.sin(a) * R * 0.62, front: Math.sin(a) > 0 }; };
  // A pulsar turns too fast to be seen. What can be seen is its two beams, slowed down here so as not to hurt anybody.
  function beams(s, x, y, R, now) { const a = now / 2600; for (const t of [a, a + Math.PI]) { const L = R * 7, c = Math.cos(t), e = Math.sin(t) * 0.55, q = g.createLinearGradient(x, y, x + c * L, y + e * L); q.addColorStop(0, s.tint[1] + 'a0'); q.addColorStop(1, s.tint[1] + '00'); g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * L - e * R * 1.1, y + e * L + c * R * 1.1); g.lineTo(x + c * L + e * R * 1.1, y + e * L - c * R * 1.1); g.fill(); } }
  function suns(s, x, y, R, now, glow, n) {
    if (s.type === 'Pulsar') beams(s, x, y, R, now);
    if (!s.pair) return sun1(s, x, y, R, now, glow, n); const q = pairAt(now, R), big = () => sun1(s, x - q.x * 0.55, y - q.y * 0.55, R * 0.82, now, glow, n), small = () => sun1(s.pair, x + q.x * 1.25, y + q.y * 1.25, R * 0.42, now, glow * 0.9, n); q.front ? (big(), small()) : (small(), big());
  }
  return { paint, ring, planet, moon, suns };
}
