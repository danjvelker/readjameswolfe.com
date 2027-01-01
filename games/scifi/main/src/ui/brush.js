// Small pixel-drawing vocabulary shared by the furniture and the ship itself.
import { shade } from './sprites.js?v=69adc47630';
export const OUT = '#1c1424', S = 32; // outline colour, pixels per tile
export const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function brush(g, ox, oy) {
  const r = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(ox + x, oy + y, w, h); };
  const disc = (c, cx, cy, rx, ry = rx) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.6)))); if (w > 0) r(c, cx - w, cy + y, w * 2, 1); } };
  const b = {
    r, disc,
    // flat panel with an outline and lit edges
    box(c, x, y, w, h) { r(OUT, x, y, w, h); r(c, x + 1, y + 1, w - 2, h - 2); r(shade(c, 1.28), x + 1, y + 1, w - 2); r(shade(c, 1.12), x + 1, y + 2, 1, h - 3); r(shade(c, 0.7), x + 1, y + h - 2, w - 2); r(shade(c, 0.82), x + w - 2, y + 2, 1, h - 3); },
    // solid object seen from above and in front: a top face t pixels deep, then the front
    block(c, x, y, w, h, t) { r('#0004', x + 1, y + h, w, 2); r(OUT, x, y, w, h); r(shade(c, 1.22), x + 1, y + 1, w - 2, t); r(shade(c, 1.45), x + 1, y + 1, w - 2); r(shade(c, 0.6), x + 1, y + t + 1, w - 2); r(shade(c, 0.88), x + 1, y + t + 2, w - 2, h - t - 3); r(c, x + 1, y + t + 2, 1, h - t - 3); r(shade(c, 0.62), x + 1, y + h - 3, w - 2, 2); r(shade(c, 0.72), x + w - 2, y + t + 2, 1, h - t - 3); },
    ball(c, cx, cy, q) { disc(OUT, cx, cy, q + 1); disc(shade(c, 0.75), cx, cy, q); disc(c, cx - 1, cy - 1, q - 1); disc(shade(c, 1.3), cx - Math.ceil(q / 3), cy - Math.ceil(q / 3), Math.max(1, Math.floor(q / 3))); },
    // upright cylinder
    drum(c, x, y, w, h) { const m = x + w / 2, e = Math.max(2, Math.round(w / 6)); r('#0004', x, y + h - 1, w + 1, 3); r(OUT, x, y + e, w, h - e - 1); disc(OUT, m, y + e, w / 2, e); r(OUT, x + 1, y + h - 2, w - 2, 2); for (let i = 1; i < w - 1; i++) { const k = i / w; r(shade(c, k < 0.12 ? 0.8 : k < 0.3 ? 1.3 : k < 0.45 ? 1.1 : k < 0.72 ? 0.9 : 0.66), x + i, y + e, 1, h - e - 2); } disc(shade(c, 1.15), m, y + e, w / 2 - 1, e - 1); r(shade(c, 1.4), x + 3, y + e - 1, Math.max(1, w / 2 - 3)); },
    screen(c, x, y, w, h, kind = 0) {
      r(OUT, x, y, w, h); r(shade(c, 0.22), x + 1, y + 1, w - 2, h - 2);
      if (kind === 0) for (let i = 2; i < h - 1; i += 2) r(shade(c, i % 4 ? 0.95 : 0.6), x + 2, y + i, 2 + Math.floor(hash(x + i, y) * (w - 5)));
      else if (kind === 1) for (let i = 2; i < w - 2; i++) r(c, x + i, y + Math.round(h / 2 + Math.sin(i * 0.9 + x) * (h / 2 - 2.5)));
      else if (kind === 2) { disc(shade(c, 0.55), x + w / 2, y + h / 2, Math.min(w, h) / 2 - 2); r(c, x + w / 2, y + 2, 1, h / 2 - 1); r(c, x + w / 2 + 2, y + h / 2 - 2); }
      else for (let i = 2; i < w - 2; i += 2) { const q = 1 + Math.floor(hash(i, x + y) * (h - 4)); r(c, x + i, y + h - 1 - q, 1, q); }
      r(shade(c, 0.45), x + 1, y + 1, w - 2);
    },
    lamps(x, y, n, step = 3, cs = ['#8fe07a', '#e6c86a', '#ff7d5c', '#6cd0ff']) { for (let i = 0; i < n; i++) r(cs[Math.floor(hash(x + i * 7, y) * cs.length)], x + i * step, y, 1, 1); },
    flask(c, x, y) { r(OUT, x + 2, y - 1, 4, 5); r('#dff3f8', x + 3, y, 2, 4); r(OUT, x + 1, y + 4, 6, 2); r(OUT, x, y + 6, 8, 5); r('#cfe8ee', x + 2, y + 4, 4, 2); r(c, x + 1, y + 6, 6, 4); r(shade(c, 1.4), x + 1, y + 6, 6); r('#fff', x + 2, y + 7, 1, 2); },
    beaker(c, x, y) { r(OUT, x, y, 6, 9); r('#dff3f8', x + 1, y, 4, 8); r(c, x + 1, y + 3, 4, 5); r(shade(c, 1.35), x + 1, y + 3, 4); r('#fff', x + 1, y + 1, 1, 5); },
    tube(c, x, y, h = 9) { r(OUT, x, y, 4, h); r('#dff3f8', x + 1, y, 2, h - 1); r(c, x + 1, y + 3, 2, h - 4); },
    bottle(c, x, y) { r(OUT, x, y + 2, 5, 7); r(OUT, x + 1, y, 3, 2); r(c, x + 1, y + 3, 3, 5); r('#f3e9da', x + 1, y + 5, 3, 2); r(shade(c, 1.3), x + 1, y + 3); },
    // layered leaves; dark underneath, bright on top
    leaves(cx, cy, rx, ry, pal, seed, n = rx * ry * 0.5) {
      const [dark, mid, light, tip] = pal; disc(dark, cx, cy + 1, rx, ry);
      for (let i = 0; i < n; i++) { const a = hash(seed, i) * 6.283, d = Math.sqrt(hash(seed + 9, i)), x = Math.round(cx + Math.cos(a) * rx * d), y = Math.round(cy + Math.sin(a) * ry * d), up = (cy - y) / ry + hash(i, seed) * 0.9 - 0.2, c = up > 0.75 ? tip : up > 0.25 ? light : up > -0.3 ? mid : dark; if (i % 3) { r(c, x - 1, y, 3, 1); r(c, x, y - 1, 2, 1); } else { r(c, x, y - 1, 1, 3); r(c, x + 1, y, 1, 2); } }
    },
  };
  return b;
}
export const GREEN = ['#1f4a2c', '#33753a', '#58a548', '#9bd763'], DEEP = ['#173b34', '#22604f', '#3b8f6a', '#7bcf95'], LIME = ['#38541f', '#5f8a2c', '#92bf3f', '#d3ea6d'], PURPLE = ['#3b2250', '#6a3a80', '#a35bb5', '#e79be6'];
