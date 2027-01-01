// The sky over the main menu: a star system that has never been seen before, turning, looked at from a
// little above. The system keeps to the top half, and the stars go all the way down behind the menu. It is made up afresh every time, out of a handful of numbers, so there is nothing to load.
const TAU = Math.PI * 2, rnd = Math.random, pick = (l) => l[Math.floor(rnd() * l.length)], between = (a, b) => a + rnd() * (b - a);
const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// [hot, middle, edge, radius]
const STARS = [['#fff6d8', '#ffd36a', '#f08a2c', 15], ['#ffe6bf', '#ffae5c', '#d8602a', 13], ['#ffd2ae', '#ff7d4a', '#a5302a', 8], ['#ffd9b0', '#ff8350', '#b8382c', 25], ['#ffffff', '#cfe4ff', '#6fa0f0', 17], ['#ffffff', '#e6f2ff', '#a8c4f4', 5]];
// [dark, middle, light, kind]
const WORLDS = [['#4a3a44', '#8a7270', '#c4aa98', 'rock'], ['#5a2a22', '#a8583a', '#e09a62', 'rock'], ['#1f4a72', '#3f86b0', '#e4f2f0', 'sea'], ['#2c5a3c', '#5fa060', '#d8e8b8', 'sea'], ['#6a4630', '#c08a58', '#f0d4a0', 'gas'], ['#4a3a72', '#8a78c0', '#d4c8f0', 'gas'], ['#2a5a68', '#66b4bc', '#d0f0ea', 'gas'], ['#7a3a4a', '#c87a72', '#f4c4a4', 'gas'], ['#6f8aa4', '#b4d0de', '#ffffff', 'rock'], ['#3a2018', '#7a2c1c', '#ff9a3c', 'rock']].map(([a, b, c, k]) => [rgb(a), rgb(b), rgb(c), k]);

export function invent() {
  const big = rnd() < 0.3, star = pick(STARS), two = big ? pick(STARS.filter((s) => s[3] < 18)) : null, n = 3 + Math.floor(rnd() * 5), belts = Math.floor(rnd() * 3.4), slots = n + belts, at = []; let r = star[3] + (big ? 26 : 13);
  for (let i = 0; i < slots; i++) { r += between(9, 15) + i * 1.6; at.push(r); } const far = at.at(-1), free = at.map((_, i) => i), rocks = []; for (let i = 0; i < belts; i++) rocks.push(free.splice(1 + Math.floor(rnd() * (free.length - 1)), 1)[0]);
  const k = 118 / far, turn = rnd() < 0.5 ? 1 : -1;
  const worlds = free.map((i) => { const w = pick(i / slots < 0.4 ? WORLDS.filter((x) => x[3] !== 'gas') : WORLDS), gas = w[3] === 'gas'; return { r: at[i] * k, a: rnd() * TAU, size: gas ? between(7, 12) : between(3, 5.6), look: w, seed: rnd() * 99, ring: gas && rnd() < 0.4 ? between(1.5, 1.9) : 0, moons: Array.from({ length: gas ? Math.floor(rnd() * 3) : +(rnd() < 0.25) }, (_, m) => ({ r: 1.7 + m * 0.7, a: rnd() * TAU, v: between(0.6, 1.3) })), v: turn * 1.5 / Math.sqrt(at[i] * k) / 6 }; });
  return { star, two, k, far: 118, worlds, belts: rocks.map((i) => ({ r: at[i] * k, v: turn * 1.5 / Math.sqrt(at[i] * k) / 6, ice: i > slots * 0.6, bits: Array.from({ length: 170 }, () => [rnd() * TAU, (rnd() + rnd() - 1) * 5.5, (rnd() - 0.5) * 2.5, rnd()]) })), tilt: between(0.36, 0.5), roll: between(-0.26, 0.26), specks: Array.from({ length: 330 }, () => [rnd(), rnd(), rnd() ** 3, rnd()]), swirls: Array.from({ length: 9 }, () => [rnd(), rnd(), rnd() * TAU, pick(['#b8a4e0', '#e0b8a4', '#a4c4e0'])]) };
}

const WORDS = 290; // how much room the menu under it takes, with the name of the game
export function createSky(canvas, light = false) {
  const g = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, S = invent(); let W = 0, H = 0, drawn = 0, img = null, under = '';
  const size = () => { const w = Math.max(80, Math.round(canvas.clientWidth / 2)), h = Math.max(60, Math.round(canvas.clientHeight / 2)); if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; } };
  // A ball, one pixel at a time, lit from where the star is.
  function ball(x, y, R, [dark, mid, pale, kind], L, seed, t) {
    const n = Math.ceil(R) * 2 + 1; if (!img || img.width < n) img = g.createImageData(n, n); const im = n === img.width ? img : g.createImageData(n, n), d = im.data, c = (n - 1) / 2; d.fill(0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = (i - c) / R, v = (j - c) / R, q = u * u + v * v; if (q > 1) continue; const z = Math.sqrt(1 - q), lit = Math.max(0, u * L[0] + v * L[1] + z * L[2]), lon = Math.atan2(u, z) * 2.2 + t, o = (j * n + i) * 4;
      let m = kind === 'gas' ? 0.5 + 0.5 * Math.sin(v * 9 + seed + Math.sin(lon * 1.5 + seed) * 0.5) : hash(Math.floor(lon * 2.4), Math.floor(v * 3.4 + 9), seed) * 0.65 + hash(Math.floor(lon * 5), Math.floor(v * 7), seed) * 0.35; if (kind === 'sea') m = m > 0.58 ? 1 : m * 0.5;
      const e = 0.2 + Math.round((lit + ((i + j) % 2 ? 0.05 : -0.05)) * 5) / 5 * 0.95; for (let k = 0; k < 3; k++) d[o + k] = Math.min(255, (m < 0.5 ? dark[k] + (mid[k] - dark[k]) * m * 2 : mid[k] + (pale[k] - mid[k]) * (m * 2 - 1)) * e); d[o + 3] = 255;
    }
    const X = Math.round(x - c), Y = Math.round(y - c), b = ball.c ||= document.createElement('canvas'); if (b.width !== n) { b.width = b.height = n; } b.getContext('2d').putImageData(im, 0, 0); g.drawImage(b, 0, 0, n, n, X, Y, n, n);
  }
  function sun(x, y, R, [hot, mid, edge], t) {
    const gl = g.createRadialGradient(x, y, R * 0.7, x, y, R * 4.2); gl.addColorStop(0, mid + 'a0'); gl.addColorStop(0.25, edge + '55'); gl.addColorStop(1, edge + '00'); g.fillStyle = gl; g.fillRect(x - R * 4.3, y - R * 4.3, R * 8.6, R * 8.6);
    for (let j = -Math.ceil(R); j <= R; j++) for (let i = -Math.ceil(R); i <= R; i++) { const q = (i * i + j * j) / (R * R); if (q > 1) continue; const m = hash(Math.floor((i + t * 2) / 2), Math.floor(j / 2), 3) * 0.3; g.fillStyle = q + m > 0.98 ? edge : q + m > 0.62 ? mid : hot; g.fillRect(Math.round(x + i), Math.round(y + j), 1, 1); }
  }
  // How far below the star anything ever gets, before it is made to fit the screen: the lowest point of every orbit, and half of what is on it.
  const reach = (sin, cos, cr, sr) => { const low = (r, size) => { let m = 0; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, z = Math.sin(a) * r, near = 1 + z * cos / 420; m = Math.max(m, (Math.cos(a) * r * sr + z * sin * cr + size) * near); } return m; }; return Math.max(S.star[3] * S.k * 1.4, ...S.worlds.map((w) => low(w.r, w.size * Math.max(1, w.ring * 0.6, ...w.moons.map((m) => m.r * 0.6)) + 1)), ...S.belts.map((b) => low(b.r + 5.5, 2))); };
  return {
    draw(now) {
      if (now - drawn < (light ? 90 : 33)) return; drawn = now; size(); const t = (still ? 0 : now / 1000) + 40, sin = Math.sin(S.tilt), cos = Math.cos(S.tilt), cr = Math.cos(S.roll), sr = Math.sin(S.roll);
      // The words begin under the lowest thing that ever goes round: half way down, or farther. If that leaves them too little room, everything up here is smaller.
      const most = Math.max(30, H - WORDS / 2), top = Math.min(H / 2, most), cx = W / 2, cy = top * 0.56, deep = reach(sin, cos, cr, sr), k = Math.min(W / 236, top / 140, (most - cy - 4) / deep), low = `${Math.round(Math.max(top, cy + deep * k + 4) * 2)}px`; if (low !== under) canvas.parentElement?.style.setProperty('--low', under = low);
      // From the plane of the system to the screen. What is nearer is a little larger and further apart.
      const to = (x, z, h = 0) => { const y = z * sin - h * cos, near = 1 + z * cos / 420, X = x * near, Y = y * near; return { x: cx + (X * cr - Y * sr) * k, y: cy + (X * sr + Y * cr) * k, near, z }; };
      g.fillStyle = '#0e0912'; g.fillRect(0, 0, W, H);
      for (const [x, y, b, h] of S.specks) { g.globalAlpha = 0.16 + b * 0.75 * (0.85 + 0.15 * Math.sin(t * (0.5 + h) + h * 30)); g.fillStyle = h < 0.2 ? '#ffd9b8' : h > 0.8 ? '#bcd0ff' : '#efe6f4'; g.fillRect(Math.floor(x * W), Math.floor(y * H), 1, 1); }
      for (const [x, y, a, c] of S.swirls) { g.fillStyle = c; for (let i = -3; i <= 3; i++) { g.globalAlpha = 0.34 - Math.abs(i) * 0.08; g.fillRect(Math.round(x * W + Math.cos(a) * i), Math.round(y * H + Math.sin(a) * i * 0.7), 1, 1); } } g.globalAlpha = 1;
      const ring = (r, a) => { g.strokeStyle = `rgba(200,176,220,${a})`; g.lineWidth = 0.7; g.beginPath(); for (let i = 0; i <= 72; i++) { const p = to(Math.cos(i / 72 * TAU) * r, Math.sin(i / 72 * TAU) * r); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } g.stroke(); }; for (const w of S.worlds) ring(w.r, 0.17);
      const things = [], R1 = Math.max(4, S.star[3] * S.k * k * 1.4);
      if (S.two) { const a = t * 0.55, d = (S.star[3] + S.two[3] + 11) * S.k, p = to(Math.cos(a) * d * -0.42, Math.sin(a) * d * -0.42), q = to(Math.cos(a) * d * 0.72, Math.sin(a) * d * 0.72); things.push([p.z, () => sun(p.x, p.y, R1 * p.near, S.star, t)], [q.z, () => sun(q.x, q.y, Math.max(3, S.two[3] * S.k * k * 1.25 * q.near), S.two, t + 9)]); } else { const p = to(0, 0); things.push([0, () => sun(p.x, p.y, R1, S.star, t)]); }
      for (const b of S.belts) for (const half of [0, 1]) things.push([half ? 1 : -1, () => { for (const [a0, dr, h, s] of b.bits) { const a = a0 + t * b.v, z = Math.sin(a); if ((z > 0) !== !!half) continue; const p = to(Math.cos(a) * (b.r + dr), z * (b.r + dr), h); g.globalAlpha = 0.4 + s * 0.6; g.fillStyle = b.ice ? '#a9c6d8' : '#a88a70'; g.fillRect(Math.round(p.x), Math.round(p.y), s > 0.93 ? 2 : 1, 1); } g.globalAlpha = 1; }]);
      for (const w of S.worlds) {
        const a = w.a + t * w.v, X = Math.cos(a) * w.r, Z = Math.sin(a) * w.r, p = to(X, Z), R = Math.max(1.6, w.size * k * p.near), len = w.r, lx = -X / len, ly = -Z * sin / len, L = [lx * cr - ly * sr, lx * sr + ly * cr, -Z * cos / len + 0.12];
        const hoop = (front) => { if (!w.ring) return; g.strokeStyle = `rgb(${w.look[2].map((v) => Math.round(v * 0.72))})`; g.globalAlpha = 0.75; g.lineWidth = Math.max(1, R * 0.26); g.beginPath(); g.ellipse(p.x, p.y, R * w.ring, R * w.ring * 0.3, S.roll + 0.25, front ? 0 : Math.PI, front ? Math.PI : TAU); g.stroke(); g.globalAlpha = 1; };
        const moon = (front) => { for (const m of w.moons) { const b = m.a + t * m.v, up = Math.sin(b); if ((up > 0) !== front) continue; g.fillStyle = '#cfc4cc'; g.fillRect(Math.round(p.x + Math.cos(b) * R * m.r * (w.ring ? 1.25 : 1)), Math.round(p.y + up * R * m.r * 0.45), 1, 1); } };
        things.push([Z, () => { moon(false); hoop(false); ball(p.x, p.y, R, w.look, L, w.seed, t * 0.25); hoop(true); moon(true); }]);
      }
      things.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]());
    },
  };
}
