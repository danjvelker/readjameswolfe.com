// Pixel art drawn from data. Everything is a handful of rectangles on tiny canvases.
import { SPECIES } from '../data/species.js?v=6c415b09ab';
import { DEPARTMENTS } from '../data/jobs.js?v=6c415b09ab';

const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const shades = new Map();
export function shade(hex, k) {
  const key = hex + k; let v = shades.get(key);
  if (!v) { const n = parseInt(hex.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(c * k))); v = '#' + ((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0'); shades.set(key, v); }
  return v;
}

const cache = new Map();
// 12x16. Two frames: standing and mid-step.
export function crewSprite(c, frame = 0) {
  const key = `${c.id}|${c.species}|${c.dept}|${c.look.skin}|${c.look.hair}|${c.look.style}|${frame}`;
  if (cache.has(key)) return cache.get(key);
  const cv = make(12, 16), g = cv.getContext('2d'), s = c.look.skin, h = c.look.hair, u = DEPARTMENTS[c.dept].color, head = SPECIES[c.species].head;
  const r = (col, x, y, w = 1, hh = 1) => { g.fillStyle = col; g.fillRect(x, y, w, hh); };
  const dark = '#22161f', body = SPECIES[c.species].body, broad = body === 'broad', step = frame === 1;
  if (body === 'ooze') { // no legs to speak of: a skirt of tentacles, seen through in places
    r(shade(s, 0.55), 2, 14, 8); for (let i = 0; i < 5; i++) { const x = 2 + i * 2, up = (i + frame) % 2; r(i % 2 ? shade(s, 0.8) : s, x, 11, 1, up ? 3 : 4); r(shade(s, 0.6), x + (up ? 1 : 0), up ? 13 : 14); }
    r(u, 3, 8, 7, 4); r(shade(u, 0.7), 3, 11, 7); r(shade(u, 1.25), 6, 8, 1, 3); r(s, 1, 8 + (step ? 1 : 0), 2, 1); r(s, 1, 9 + (step ? 1 : 0), 1, 3); r(s, 10, 8, 2, 1); r(s, 11, 9, 1, 3);
    r(s, 3, 2, 7, 6); r(s, 4, 1, 5); r(shade(s, 1.3), 4, 2, 2, 2); r(h, 7, 5, 2, 2); r('#ffd98a', 8, 5); r(dark, 4, 4, 1, 2); r(dark, 7, 3, 1, 2); r(shade(s, 0.75), 3, 7, 7);
    cache.set(key, cv); return cv;
  }
  // legs, body, arms
  r('#3a2c3f', 4, 12, 2, step ? 2 : 3); r('#3a2c3f', 7, 12, 2, step ? 3 : 2); r(dark, 4, step ? 14 : 15, 2); r(dark, 7, step ? 15 : 14, 2);
  r(u, broad ? 2 : 3, 7, broad ? 9 : 7, 5); r(shade(u, 0.7), broad ? 2 : 3, 11, broad ? 9 : 7); r(s, broad ? 1 : 2, 8, 1, 3); r(s, broad ? 11 : 10, 8, 1, 3); r(shade(u, 1.25), 6, 7, 1, 4);
  // head
  if (head === 'cap') { r(s, 4, 4, 5, 3); r(h, 1, 1, 10, 3); r(h, 3, 0, 6); r('#fff3d8', 3, 1); r('#fff3d8', 8, 2); r(dark, 5, 5); r(dark, 7, 5); }
  else if (head === 'orc') { r(s, 3, 1, 7, 6); r(s, 2, 4, 9, 3); r(shade(s, 1.2), 3, 1, 7); r(shade(s, 0.65), 4, 3, 5); r('#ffcf5a', 4, 4); r('#ffcf5a', 8, 4); r('#f6efdc', 4, 5, 1, 2); r('#f6efdc', 8, 5, 1, 2); r(shade(s, 0.7), 5, 6, 3); if (c.look.style === 1) r(h, 6, 0, 1, 3); else if (c.look.style === 2) r(h, 5, 0, 3, 2); else if (c.look.style === 3) r(h, 3, 1, 7); }
  else if (head === 'mane') { r(h, 2, 0, 9, 8); r(h, 1, 2, 11, 4); r(shade(h, 1.3), 3, 0, 2); r(shade(h, 1.3), 8, 0, 2); r(s, 4, 2, 5, 5); r(shade(s, 1.3), 5, 5, 3, 2); r(dark, 6, 5); r(dark, 4, 4); r(dark, 8, 4); }
  else if (head === 'fronds') { r(s, 4, 2, 5, 5); r(h, 3, 1, 7, 2); r(h, 2, 2, 1, 4); r(h, 10, 2, 1, 4); r(shade(h, 1.4), 4, 0, 1, 2); r(shade(h, 1.4), 6, 0, 1, 2); r(shade(h, 1.4), 8, 0, 1, 2); r(shade(h, 1.4), 2, 6); r(shade(h, 1.4), 10, 6); r('#e8f4ff', 5, 3); r('#e8f4ff', 7, 3); r(dark, 5, 4); r(dark, 7, 4); r('#c05a90', 6, 6); }
  else {
    r(s, 3, 2, 7, 5); r(h, 3, 1, 7, 2);
    if (head === 'elf') { r(h, 4, 0, 5); r(h, 3, 3, 1, 5); r(h, 9, 3, 1, 5); r(s, 2, 3, 1, 2); r(s, 1, 2); r(s, 10, 3, 1, 2); r(s, 11, 2); r('#4a8f6a', 5, 4); r('#4a8f6a', 7, 4); if (c.look.style % 2) { r('#e6c86a', 4, 2, 5); r('#7be0d0', 6, 2); } }
    else { if (c.look.style === 1) { r(h, 2, 2, 1, 5); r(h, 10, 2, 1, 5); } if (c.look.style === 2) r(h, 4, 0, 5); if (c.look.style === 3) r(shade(h, 0.9), 4, 6, 5); r(dark, 4, 4); r(dark, 8, 4); }
  }
  cache.set(key, cv); return cv;
}

export function drawCreature(g, id, x, y, t) {
  const r = (col, a, b, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(Math.round(x) + a, Math.round(y) + b, w, h); }, k = Math.floor(t / 300) % 2;
  if (id === 0) { for (let i = 0; i < 7; i++) r(i % 2 ? '#e58fd0' : '#b765c9', 1 + i * 2, 6 + ((i + k) % 2) * 2, 2, 3); for (let i = 0; i < 7; i++) r('#fff', 1 + i * 2, 7 + ((i + k) % 2) * 2); }
  else if (id === 1) { r('#7fe0d088', 2, 3 + k, 11, 9); r('#c9fff2aa', 4, 5 - k, 4, 3); r('#4aa39a', 9, 8 + k, 2, 2); }
  else if (id > 2) { const c = ['#8f4fb0', '#7fae3f', '#c94f7a'][id % 3]; r(c, 1, 3, 13, 8); r('#120b15', 2, 6, 11, 4); for (let i = 0; i < 5; i++) r('#fff', 3 + i * 2, i % 2 ? 6 : 8, 1, 2); r('#ffe08a', 3, 3, 2, 2); r('#ffe08a', 7, 2, 2, 2); r('#ffe08a', 11, 3, 2, 2); for (let i = 0; i < 5; i++) r(c, 1 + i * 3, 11, 1, 2 + (i + k) % 2); }
  else { r('#d9593f', 4, 2, 7, 6); r('#f3c65a', 5, 0, 1, 2); r('#f3c65a', 7, 0, 1, 2); r('#f3c65a', 9, 0, 1, 2); r('#fff', 6, 4, 3, 2); r('#120b15', 7, 4); r('#8a3a2a', 3 + k, 8, 1, 6); r('#8a3a2a', 7, 8, 1, 6); r('#8a3a2a', 11 - k, 8, 1, 6); }
}

// The ship is drawn at 32 pixels a tile and the crew at 16. Doubling them with
// the Scale2x rule keeps the same simple figures but gives them finer edges.
const big = new Map();
export function crewSpriteLarge(c, frame = 0) {
  const src = crewSprite(c, frame); let out = big.get(src); if (out) return out;
  const w = src.width, h = src.height, a = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer), b = new Uint32Array(w * h * 4);
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : a[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = at(x, y), n = at(x, y - 1), s = at(x, y + 1), l = at(x - 1, y), r = at(x + 1, y), o = y * 2 * w * 2 + x * 2, on = n !== s && l !== r;
    b[o] = on && l === n ? n : p; b[o + 1] = on && n === r ? n : p; b[o + w * 2] = on && l === s ? s : p; b[o + w * 2 + 1] = on && s === r ? s : p;
  }
  out = make(w * 2, h * 2); out.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b.buffer), w * 2, h * 2), 0, 0);
  big.set(src, out); return out;
}

const faces = new Map();
export function faceURL(c) { const k = crewSprite(c); let u = faces.get(k); if (!u) { u = k.toDataURL(); faces.set(k, u); } return u; }

// Androids and lifters, on the same 16-pixel tile as the crew.
export function drawHand(g, h, moving, t) {
  const r = (c, x, y, w, k) => { g.fillStyle = c; g.fillRect(x, y, w, k); }, step = moving && Math.floor(t / 160) % 2, low = h.state === 'home' && h.charge < 95, eye = h.cond <= 20 ? '#ff6a5a' : low ? '#ffd86a' : '#7ff0e0';
  if (h.kind === 'android') {
    // Almost a person. The skin is too pale and too even, the hair never moves, and the eyes are yellow.
    const mad = h.mad && !h.off, u = ['#b8902f', '#3f7f8c', '#8a4a5c', '#5c6f9c'][h.id % 4], hair = ['#1e1a22', '#3a2a20', '#54484c', '#23303a'][(h.id >> 2) % 4], skin = '#efe9d2', dim = '#cfc8b4', dead = h.off || low, look = dead ? '#7d745a' : mad || h.cond <= 20 ? '#ff6a5a' : '#ffd23c';
    r('#0005', 4, 14, 9, 2); r('#120b15', 4, -3, 9, 9); r('#120b15', 3, 4, 11, 7); r('#120b15', 4, 9, 9, 7);
    r(skin, 5, -1, 7, 5); r(dim, 11, -1, 1, 5); r(dim, 5, 3, 7, 1); r(hair, 5, -2, 7, 1); r(hair, 5, -1, 2, 1); r(hair, 11, -1, 1, 2); r(shade(hair, 1.7), 8, -2, 3, 1); r('#1b141c', 6, 1, 1, 1); r('#1b141c', 10, 1, 1, 1); r(look, 7, 1, 1, 1); r(look, 9, 1, 1, 1); r('#b99c94', 8, 3, 1, 1);
    r('#1d1822', 4, 5, 9, 6); r(u, 5, 5, 7, 3); r(shade(u, 1.3), 5, 5, 7, 1); r('#e9dca0', 6, 6, 1, 1); r('#1d1822', 4, 5, 1, 5); r('#1d1822', 12, 5, 1, 5); r(skin, 4, 9 + step, 1, 1); r(skin, 12, 10 - step, 1, 1);
    r('#2b2532', 5 + step, 11, 2, 3); r('#2b2532', 10 - step, 11, 2, 3); r('#120b15', 5 + step, 14, 2, 1); r('#120b15', 10 - step, 14, 2, 1);
  } else {
    r('#0005', 0, 14, 17, 3); r('#120b15', 0, -5, 17, 20); r('#e0902e', 2, -3, 13, 10); r('#ffb84d', 2, -3, 13, 2); r('#2c3a4c', 4, 0, 9, 4); r(eye, 5, 1, 3, 1); r('#5c6478', 1, 8, 5, 6); r('#5c6478', 11, 8, 5, 6); r('#8b8a9c', 1, 8 + step, 5, 1); r('#8b8a9c', 11, 9 - step, 5, 1); r('#3a3550', 7, 8, 3, 4);
    r('#8b8a9c', -2, 0, 2, 8); r('#8b8a9c', 17, 0, 2, 8); if (h.state === 'work' || (h.state === 'going' && h.task?.type === 'unpack')) { r('#120b15', 2, -13, 13, 8); r(['#8a6fb0', '#5f86a8', '#c9753a'][h.id % 3], 3, -12, 11, 6); r('#fff5', 3, -12, 11, 1); }
  }
}
