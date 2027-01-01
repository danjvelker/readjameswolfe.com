// What says that somebody lives at a place: the lamps of towns on the dark side of a world, ships going round
// it, and whatever is moored there. Who they are is in data/colonies.js. The star map draws these, and so
// does the sky behind the ship. Everything here depends only on the time, so nothing of it is kept.
import { coloniesAt, peopleAt, quarrelAt, trafficAt, LAMPS } from '../data/colonies.js?v=69adc47630';
import { STATIONS } from '../data/trade.js?v=69adc47630';
import { hullURL, hullSize } from './icons.js?v=69adc47630';
import { noise, TAU } from './orbs.js?v=69adc47630';

const pics = {}, pic = (hull) => { let i = pics[hull]; if (!i) { i = pics[hull] = new Image(); i.decoding = 'async'; i.src = hullURL(hull); } return i.complete && i.naturalWidth ? i : null; };
const rad = (d) => d / 180 * Math.PI, seedOf = (b) => [...b.id].reduce((s, k) => (s * 31 + k.charCodeAt(0)) % 997, 5);
// Everything moored round a planet: the station that trades, and then the rest.
export const portsAt = (id) => [...STATIONS.filter((s) => s.at === id).map((s) => ({ key: s.id, name: s.name, hull: s.hull })), ...coloniesAt(id).filter((c) => c.orbit).map((c) => ({ key: c.id, name: c.name, hull: c.hull, people: c.people }))];

export function createTraffic(g, light = false) {
  const plans = {}, towns = {};
  // Each ship has an orbit of its own. Where there is trouble, some of them go about in threes.
  function plan(b) {
    return plans[b.id] ||= (() => {
      const s = seedOf(b), who = peopleAt(b.id), armed = quarrelAt(b.id, ['war', 'feud', 'truce']), n = Math.ceil(trafficAt(b.id) * (light ? 0.5 : 1)), l = [];
      for (let i = 0; i < n; i++) { const q = (k) => noise(i, k, s), war = !!armed && i % 4 === 1; l.push({ r: 1.13 + q(1) ** 1.4 * 0.85, flat: 0.2 + q(2) * 0.4, tip: (q(3) - 0.5) * 1.1, a: q(4) * TAU, by: (q(5) < 0.3 ? -1 : 1) * TAU / (war ? 30000 + q(6) * 16000 : 26000 + q(6) * 44000), lamp: LAMPS[war ? armed[i % 8 === 1 ? 0 : 1] : who[Math.floor(q(7) * who.length)]] || '#e6dcc8', size: 0.75 + q(8) * 0.6, war }); } return l;
    })();
  }
  const place = (o, R, q, a) => { const x = Math.cos(a) * q.r, y = Math.sin(a) * q.r * q.flat, c = Math.cos(q.tip), s = Math.sin(q.tip); return { x: o.x + (x * c - y * s) * R, y: o.y + (x * s + y * c) * R }; };
  // `back`: those that are on the far side just now, which are drawn before the planet is.
  function ships(b, o, R, now, dpr, back) {
    for (const q of plan(b)) for (let i = 0; i < (q.war ? 3 : 1); i++) {
      const a = q.a + now * q.by - Math.sign(q.by) * i * (0.05 + 7 * dpr / R * 0.5); if (Math.sin(a) < 0 !== back) continue; const p = place(o, R, q, a), t = place(o, R, q, a + Math.sign(q.by) * 0.02), u = Math.max(1.5, Math.min(3.4, R / dpr * 0.022)) * dpr * q.size;
      g.save(); g.globalAlpha = back ? 0.55 : 0.95; g.translate(p.x, p.y); g.rotate(Math.atan2(t.y - p.y, t.x - p.x)); g.fillStyle = q.war ? '#d8ccd4' : '#b9aebb'; g.beginPath(); g.moveTo(u * 1.5, 0); g.lineTo(-u, -u * (q.war ? 1 : 0.65)); g.lineTo(-u, u * (q.war ? 1 : 0.65)); g.fill(); g.fillStyle = q.lamp; g.fillRect(-u * 1.5, -u * 0.35, u * 0.8, u * 0.7); g.restore();
    }
  }
  const spread = (c) => (towns[c.id] ||= (() => { const n = Math.round((8 + Math.max(0, Math.log10(c.n / 1000)) * 11) * (light ? 0.5 : 1)), wide = 2.5 + Math.max(0, Math.log10(c.n / 1000)) * 3.2; return Array.from({ length: n }, (_, i) => { const r = noise(i, 1, c.id) ** 0.7 * wide, a = noise(i, 2, c.id) * TAU; return { la: rad(c.lat + Math.sin(a) * r * 0.8), lo: (c.lon + Math.cos(a) * r * 1.2) / 360, k: 0.55 + noise(i, 3, c.id) * 0.45 }; }); })());
  // Lamps come on as a town goes round into the dark. By day there is only a pale mark. `spin` is the time as the planet is turned by.
  function lamps(b, o, R, now, dpr, sun, spin = now) {
    const turn = (spin / 9000) % 24 / 24, sx = Math.cos(sun), sy = Math.sin(sun), all = coloniesAt(b.id).filter((c) => !c.orbit && !c.moon), foes = quarrelAt(b.id, ['war']), at = (la, lo) => { const a = (lo - turn) * TAU, x = Math.cos(la) * Math.sin(a), y = Math.sin(la), z = Math.cos(la) * Math.cos(a); return { x: o.x + x * R, y: o.y + y * R, z, lit: x * sx * 0.86 + y * sy * 0.86 + z * 0.5 }; };
    for (const c of all) {
      const big = Math.max(1, R * 0.0105), here = at(rad(c.lat), c.lon / 360), dark = Math.max(0, Math.min(1, (0.36 - here.lit) / 0.3)); if (here.z < -0.2) continue;
      if (dark > 0 && here.z > 0) { const q = R * 0.13, h = g.createRadialGradient(here.x, here.y, 0, here.x, here.y, q); h.addColorStop(0, LAMPS[c.people] + '50'); h.addColorStop(1, LAMPS[c.people] + '00'); g.globalAlpha = dark * Math.min(1, here.z * 2); g.fillStyle = h; g.fillRect(here.x - q, here.y - q, q * 2, q * 2); }
      for (const s of spread(c)) { const p = at(s.la, s.lo); if (p.z < 0.06) continue; const d = Math.max(0, Math.min(1, (0.36 - p.lit) / 0.25)), u = big * (0.7 + s.k * 0.6); g.globalAlpha = (d ? 0.35 + d * 0.65 : 0.3) * s.k * Math.min(1, p.z * 4); g.fillStyle = d > 0 ? LAMPS[c.people] : '#e9e1d6'; g.fillRect(p.x - u / 2, p.y - u / 2, u, u); }
      // Where there is a war on, something lands near by every so often: a slow glow, and then nothing.
      if (foes?.includes(c.people) && dark > 0.3 && here.z > 0.1) { const k = (now / 7000 + noise(c.id, 4, 1) * 5) % 5, n = Math.floor(now / 35000 + noise(c.id, 4, 1)); if (k < 1) { const p = at(rad(c.lat + (noise(n, 1, c.id) - 0.5) * 12), (c.lon + (noise(n, 2, c.id) - 0.5) * 16) / 360), r = R * 0.05 * (0.5 + k), h = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); h.addColorStop(0, '#ffb46a'); h.addColorStop(1, '#ff6a3a00'); g.globalAlpha = Math.sin(k * Math.PI) * 0.75; g.fillStyle = h; g.fillRect(p.x - r, p.y - r, r * 2, r * 2); } }
    }
    g.globalAlpha = 1;
  }
  // What is moored there, going round slowly. Calls `each` with where it is, for a name or a tap.
  function ports(b, o, R, now, dpr, back, each) {
    portsAt(b.id).forEach((p, i, l) => {
      const q = { r: 1.38 + i * 0.17, flat: 0.34 + (i % 2) * 0.1, tip: (i % 2 ? -1 : 1) * (0.1 + i * 0.07) }, a = i / l.length * TAU + seedOf(b) + now / (70000 + i * 16000); if (Math.sin(a) < 0 !== back) return;
      const at = place(o, R, q, a), im = pic(p.hull), [w, h, long] = hullSize(p.hull), k = Math.max(18, Math.min(40, R / dpr * 0.27)) * dpr * Math.sqrt(long / 72) / Math.max(w, h); if (im) { g.globalAlpha = back ? 0.7 : 1; g.imageSmoothingEnabled = true; g.drawImage(im, at.x - w * k / 2, at.y - h * k / 2, w * k, h * k); g.globalAlpha = 1; } each?.({ ...p, ...at, h: h * k / 2 });
    });
  }
  // On the map of a whole system there is only room for specks.
  function specks(b, x, y, r, now, dpr) { const l = plan(b); if (l.length < 4) return; l.slice(0, Math.ceil(l.length / 2)).forEach((q) => { const a = q.a + now * q.by * 1.4, d = r + (2 + (q.r - 1.1) * 9) * dpr; g.globalAlpha = 0.85; g.fillStyle = q.lamp; g.fillRect(x + Math.cos(a) * d - dpr * 0.7, y + Math.sin(a) * d * (0.5 + q.flat) - dpr * 0.7, 1.5 * dpr, 1.5 * dpr); }); g.globalAlpha = 1; }
  return { ships, lamps, ports, specks };
}
