// “+27 food”, over the room that it was made in, for a moment. What the commander asked for is always shown.
// What the loops make is added up, and shown once every few seconds at most for each room.
import { RES_NAMES } from '../data/materials.js?v=da99e6ce42';
import { ROOM, EQUIP_SPOTS, shut } from '../sim/map.js?v=da99e6ce42';

const LIFE = 2100, REST = 6000, NEAR = 11; // ms on the screen, ms between two from the loops, and how far in the map has to be
export function createFloaters(g, padOf) {
  let of = null, seen = 0, live = [], held = {}, last = {};
  const text = (m) => m.text || `+${Math.round(m.n)} ${RES_NAMES[m.k]}`;
  function show(m, now) {
    const s = m.equip != null ? EQUIP_SPOTS[m.equip] : m.craft != null ? { ...padOf(m.craft), w: 0, h: 0 } : ROOM[m.room]; if (!s || (m.equip == null && m.craft == null && shut(m.room))) return;
    const wait = Math.max(0, ...live.filter((f) => f.room === m.room).map((f) => f.t + 800 - now)); if (live.length < 14) live.push({ room: m.room, x: s.x + s.w / 2, y: s.y + s.h / 2, text: text(m), mine: m.mine, t: now + wait });
  }
  return {
    draw(w, now, cam, dpr, W, H) {
      if (of !== w) { of = w; seen = w.madeNo; live = []; held = {}; last = {}; }
      const far = cam.z < NEAR; for (const m of w.made) { if (m.no <= seen) continue; if (far) continue; if (m.mine) show(m, now); else { const k = `${m.room}/${m.k || m.text}`, h = held[k]; if (h && m.k) h.n += m.n; else held[k] = { ...m }; } } seen = w.madeNo;
      for (const k in held) if (now - (last[k] || -1e9) > REST) { show(held[k], now); last[k] = now; delete held[k]; }
      live = live.filter((f) => now - f.t < LIFE); if (far) { held = {}; return; } if (!live.length) return;
      g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const f of live) {
        const k = (now - f.t) / LIFE; if (k < 0) continue; const px = (f.mine ? 21 : 17) * dpr, x = (W / 2 + (f.x - cam.x) * cam.z) * dpr, y = (H / 2 + (f.y - cam.y) * cam.z + 14 - 58 * k) * dpr;
        g.font = `${px}px "Jersey 15", monospace`; g.globalAlpha = Math.min(1, k * 9, (1 - k) * 3.2) * (f.mine ? 1 : 0.85); g.lineWidth = 4 * dpr; g.lineJoin = 'round'; g.strokeStyle = '#120b15d0'; g.strokeText(f.text, x, y); g.fillStyle = '#ffffff'; g.fillText(f.text, x, y);
      }
      g.globalAlpha = 1;
    },
  };
}
