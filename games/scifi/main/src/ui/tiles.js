// The ship picture, streamed as small images. Only what is on screen is kept in memory.
import { TILES as MEDIUM } from '../../assets/ship/index.js?v=e953a77607';
import { TILES as LARGE } from '../../assets/ship-large/index.js?v=e953a77607';
import { TILES as LANTERN } from '../../assets/ship-lantern/index.js?v=e953a77607';
import { SHIP } from '../data/ship.js?v=e953a77607';
const SETS = { medium: ['ship', new Set(MEDIUM)], large: ['ship-large', new Set(LARGE)], lantern: ['ship-lantern', new Set(LANTERN)] };
const SIZE = 512, KEEP = 16, live = new Map(); // least recently drawn first
let using = null, folder, have, whole;
const url = (name) => new URL(`../../assets/${folder}/${name}.webp?v=e953a77607`, import.meta.url).href;
function image(name) {
  let i = live.get(name); if (i) { live.delete(name); live.set(name, i); return i; }
  i = new Image(); i.decoding = 'async'; i.src = url(name); live.set(name, i); return i;
}
const ready = (i) => i.complete && i.naturalWidth > 0;
// Let go of the other ship before opening this one.
function swap() { using = SHIP.id; [folder, have] = SETS[using]; for (const i of live.values()) i.src = ''; live.clear(); if (whole) whole.src = ''; whole = new Image(); whole.src = url('all'); }

// px: screen pixels per ship pixel. ox, oy: where the ship's corner is on screen.
export function drawShip(g, px, ox, oy, W, H, light) {
  if (using !== SHIP.id) swap();
  if (ready(whole)) { g.imageSmoothingEnabled = true; g.drawImage(whole, ox, oy, whole.naturalWidth * 4 * px, whole.naturalHeight * 4 * px); }
  if (px <= 0.27) return;
  const half = light || px <= 0.55, k = half ? 2 : 1, step = SIZE * k * px, name = half ? 'b' : 'a';
  g.imageSmoothingEnabled = px * k < 1;
  for (let y = Math.max(0, Math.floor(-oy / step)); y * step + oy < H && y < 12; y++) for (let x = Math.max(0, Math.floor(-ox / step)); x * step + ox < W && x < 12; x++) {
    const n = `${name}-${x}-${y}`; if (!have.has(n)) continue;
    const i = image(n); if (!ready(i)) continue;
    const X = Math.round(ox + x * step), Y = Math.round(oy + y * step); g.drawImage(i, X, Y, Math.round(ox + (x + 1) * step) - X, Math.round(oy + (y + 1) * step) - Y);
  }
  for (const n of live.keys()) { if (live.size <= KEEP) break; live.get(n).src = ''; live.delete(n); }
}
