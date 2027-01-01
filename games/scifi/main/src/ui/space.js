// Space, drawn on the same canvas as the ship. Three distances: the few stars nearest, one whole system seen
// from above or from one side, and one place in it: a planet with its moons, a belt, a comet or a star. Distances are squeezed (a fractional power for orbits,
// logarithm for moons) so that everything fits; sizes are too. Reads the data; changes nothing.
import { oahColour } from './bridgepage.js?v=6c415b09ab';
import { STAR_SYSTEM as SYS, SYSTEMS, placeOf, placeById, chartMoon, habitable, lightYears } from '../data/starsystem.js?v=6c415b09ab';
import { flights } from '../sim/missions.js?v=6c415b09ab';
import { cap } from '../sim/util.js?v=6c415b09ab';
import { craftData } from '../sim/missions.js?v=6c415b09ab';
import { underway, stepOf } from '../sim/quests.js?v=6c415b09ab';
import { depositsAt, isKnown, signalAt } from '../sim/probes.js?v=6c415b09ab';
import { progress, spoolPart, spoolLeft } from '../sim/travel.js?v=6c415b09ab';
import { posted, sure, presence } from '../sim/foe.js?v=6c415b09ab';
import { scanned, scanPart } from '../sim/scans.js?v=6c415b09ab';
import { sitesAt } from '../sim/digs.js?v=6c415b09ab';
import { hueOf, fromSpace, nameFor } from './icons.js?v=6c415b09ab';
import { shade } from './sprites.js?v=6c415b09ab';
import { called, moonCalled, starCalled } from './names.js?v=6c415b09ab';
import { course } from './arcs.js?v=6c415b09ab';
import { shipPos } from '../sim/orbit.js?v=6c415b09ab';
import { coloniesAt, peopleAt, soulsAt, LAMPS } from '../data/colonies.js?v=6c415b09ab';
import { createTraffic } from './traffic.js?v=6c415b09ab';
import { TAU, noise, ringed, isComet, painters } from './orbs.js?v=6c415b09ab';

const squeeze = (au) => au ** 0.4 * 15.2; // AU to map units
const bodyR = (b) => 0.55 + Math.sqrt(b.radius) * 0.62; // map units
const isStar = (b) => b === SYS.star, isBelt = (b) => !!b?.innerAU;

export function createSpace(canvas, light = false) {
  const g = canvas.getContext('2d', { alpha: false }), sys = { x: 0, y: 0, z: 0 }, loc = { x: 0, y: 0, z: 0 }, far = { x: 0, y: 0, z: 0 }, art = {};
  let W = 0, H = 0, dpr = 1, view = null, cluster = false, turned = 0, day = 0, late = 0, last = null; // `day` is what the chart shows; `late` the minutes since the last step
  const cam = () => (cluster ? far : view ? loc : sys);
  const world = (b) => { const p = b.at, d = Math.hypot(p.x, p.y) || 1, k = squeeze(d) / d; return { x: p.x * k, y: p.y * k }; };
  const span = () => (view ? 26 : 84), wideView = () => Math.min(W, H) / (cluster ? 70 : view ? 27 : across());
  // How wide the system is, on the map. Some of them are very small.
  const across = () => Math.max(74, Math.min(176, 2.12 * squeeze(Math.max(...SYS.bodies.map((b) => b.au), ...SYS.belts.map((b) => b.outerAU), ...SYS.comets.map((b) => b.au), SYS.ship))));
  function size() { const q = canvas.getBoundingClientRect(); if (!q.width) return; W = q.width; H = q.height; dpr = canvas.width / q.width; }
  // A planet is shown as large as its larger moons allow. The strays can be seen by going further out.
  const reach = (b) => (isBelt(b) || isStar(b) || isComet(b) ? 4 : Math.max(3.6, ...b.moons.filter((m) => m.group === 'major').map((m) => dist(b, m) * 1.12)));
  function fitZ() { return view && !cluster ? Math.min(W, H) / (2 * reach(view)) : wideView(); }
  function clamp() { const c = cam(), f = fitZ(); c.z = Math.max(wideView() * (cluster ? 0.55 : 0.8), Math.min(cluster ? f * 2.6 : view ? 130 : 70, c.z || f)); if (cluster) { const EDGE = edge(); c.x = Math.max(EDGE.l - 6, Math.min(EDGE.r + 6, c.x)); c.y = Math.max(EDGE.t - 6, Math.min(EDGE.b + 40, c.y)); return; } const s = span(); c.x = Math.max(-s, Math.min(s, c.x)); c.y = Math.max(-s, Math.min(s, c.y)); }
  // The whole system can be seen from straight above, or from a little to one side. From the side each orbit has a lean of
  // its own (rather more than it really has, or nobody would see it). `K` is how far over the view is, from 0 to 1.
  // `spin` is how far it has been turned by hand, about the star.
  let spin = 0, roll = 0, K = 0, lean = 0, tilted = false, leant = 0; const still = matchMedia('(prefers-reduced-motion:reduce)').matches, SLOPE = 0.5, SWING = -0.42;
  const bend = (b) => { const n = [...b.id].reduce((s, k) => (s * 31 + k.charCodeAt(0)) % 997, 11); return { i: (isComet(b) ? 0.42 + noise(n, 1, 1) * 0.4 : 0.05 + noise(n, 1, 1) * 0.17) * (n % 2 ? 1 : -1), n: noise(n, 2, 1) * TAU }; }, bends = {};
  function lift(b, p) { if (!K || !b?.au) return { ...p, z: 0 }; const { i, n } = (bends[b.id] ||= bend(b)), c = Math.cos(n), s = Math.sin(n), u = p.x * c + p.y * s, v = p.y * c - p.x * s, w = v * Math.cos(i * K); return { x: u * c - w * s, y: u * s + w * c, z: v * Math.sin(i * K) }; }
  const slope = () => 1 - (1 - SLOPE) * K, side = () => !cluster && !view && (K > 0 || spin !== 0);
  function proj(x, y, z = 0) { if (!side()) return { x, y }; const a = SWING * K + spin, c = Math.cos(a), s = Math.sin(a), k = slope(); return { x: x * c - y * s, y: (x * s + y * c) * k - (z || 0) * Math.sqrt(1 - k * k) }; }
  const unproj = (x, y) => { if (!side()) return { x, y }; const a = -SWING * K - spin, c = Math.cos(a), s = Math.sin(a), Y = y / slope(); return { x: x * c - Y * s, y: x * s + Y * c }; };
  const lap = (r, back = false) => { for (let i = 0; i <= 90; i++) { const a = (back ? 90 - i : i) / 90 * TAU, p = scr(Math.cos(a) * r, Math.sin(a) * r); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } };
  const scr = (X, Y, Z = 0) => { const c = cam(), { x, y } = proj(X, Y, Z); return { x: (W / 2 + (x - c.x) * c.z) * dpr, y: (H / 2 + (y - c.y) * c.z) * dpr }; };

  const { paint, planet: orb, suns } = painters(g, light, art), busy = createTraffic(g, light);
  function planet(b, x, y, R, now, sun, chosen, n = 44) { orb(b, x, y, R, now, sun, n); if (chosen) mark(x, y, R * (ringed(b) ? 2.3 : 1) + 7 * dpr, now); }
  // Small signs beside a place: not looked at yet, something to work, something that nobody can explain.
  function sign(x, y, kind, now, n = 1) {
    if (kind === 'signal') { for (let i = 0; i < 2; i++) { const k = (now / 1500 + i / 2) % 1; g.strokeStyle = `rgba(143,240,200,${0.9 - k * 0.9})`; g.lineWidth = 1.6 * dpr; g.beginPath(); g.arc(x, y, (3 + k * 12) * dpr, 0, TAU); g.stroke(); } g.fillStyle = '#8ff0c8'; g.beginPath(); g.arc(x, y, 3.2 * dpr, 0, TAU); g.fill(); return; }
    if (kind === '?') { g.fillStyle = '#120b15d0'; g.beginPath(); g.arc(x, y, 6.5 * dpr, 0, TAU); g.fill(); g.fillStyle = '#b8a6bc'; g.font = `${12 * dpr}px "Jersey 15", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, y + dpr * 0.5); return; }
    for (let i = 0; i < n; i++) { const X = x + i * 6 * dpr, u = 2.8 * dpr; g.fillStyle = '#120b15'; g.fillRect(X - u - dpr * 0.6, y - u - dpr * 0.6, (u + dpr * 0.6) * 2, (u + dpr * 0.6) * 2); g.fillStyle = kind; g.fillRect(X - u, y - u, u * 2, u * 2); }
  }
  const threat = (x, y, now) => { const u = (6 + Math.sin(now / 420) * 0.8) * dpr; for (const [c, k] of [['#120b15', 1.45], ['#ff6b5e', 1]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - u * k); g.lineTo(x + u * k, y + u * 0.8 * k); g.lineTo(x - u * k, y + u * 0.8 * k); g.fill(); } g.fillStyle = '#120b15'; g.fillRect(x - 0.8 * dpr, y - u * 0.35, 1.6 * dpr, u * 0.55); g.fillRect(x - 0.8 * dpr, y + u * 0.4, 1.6 * dpr, 1.6 * dpr); };
  const foeAt = (w, id) => posted(w, id) && sure(w, id);
  function signsAt(w, id, x, y, r, now) {
    if (foeAt(w, id)) threat(x, y - r - 9 * dpr, now);
    if (signalAt(w, id)) sign(x - r * 0.75 - 4 * dpr, y - r * 0.75 - 4 * dpr, 'signal', now); if (!isKnown(w, id)) return sign(x + r * 0.75 + 4 * dpr, y - r * 0.75 - 4 * dpr, '?', now);
    depositsAt(w, id).slice(0, 3).forEach((d, i) => sign(x + r * 0.75 + (4 + i * 7) * dpr, y - r * 0.75 - 4 * dpr, hueOf(fromSpace(d.res)), now));
  }
  function mark(x, y, r, now) { g.strokeStyle = '#ffe08a'; g.lineWidth = 2 * dpr; const a = now / 2600; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x, y, r, a + i * TAU / 4, a + i * TAU / 4 + 0.7); g.stroke(); } }
  const taken = [];
  // Names give way to one another: the first drawn wins.
  // `also` is what the crew call it, smaller, after the name on the chart.
  function label(text, x, y, col = '#f3e9da', px = 15, force = false, also = '') {
    px *= dpr; g.font = `${px}px "Jersey 15", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(text).width; g.font = `${px * 0.86}px "Jersey 15", monospace`; const n = also ? g.measureText(also).width + 7 * dpr : 0, w = (m + n) / 2 + 5 * dpr, h = px * 0.6;
    g.font = `${px}px "Jersey 15", monospace`; const box = [x - w, y - h, x + w, y + h];
    if (!force && taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) return false; taken.push(box);
    g.fillStyle = '#120b15c8'; g.fillRect(box[0], box[1], w * 2, h * 2); g.fillStyle = col; g.fillText(text, x - n / 2, y + dpr); if (also) { g.font = `${px * 0.86}px "Jersey 15", monospace`; g.fillStyle = '#b8a6bc'; g.fillText(also, x + (m + 7 * dpr) / 2, y + dpr); } return true;
  }
  // Behind everything: a little colour, a long way off, different round every star. It is painted once, small and soft, and it is never bright
  // enough to read as a thing. To be without it, set HAZE to 0.
  const HAZE = 1, hazes = {};
  function haze(id) {
    return (hazes[id] ||= (() => {
      const N = 192, c = document.createElement('canvas'), n = [...id].reduce((s, k) => (s * 31 + k.charCodeAt(0)) % 9973, 7), q = (i, k) => noise(i, k, n), x = (c.width = c.height = N, c.getContext('2d')), PAIRS = [['#4a3f8c', '#8a3f6e'], ['#2f6a7a', '#57408a'], ['#8a5a34', '#5a3a74'], ['#2f5a8c', '#2f7a66'], ['#7a3a4a', '#3a4a8c'], ['#6a6a34', '#34506a']], cs = PAIRS[n % PAIRS.length], tilt = q(1, 1) * TAU;
      // Everything is painted nine times over, so that the edges of it meet when it is laid side by side.
      const all = (X, Y, f) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) f(X + i * N, Y + j * N); }, blob = (X, Y, r, col, al) => all(X, Y, (u, v) => { if (u + r < 0 || v + r < 0 || u - r > N || v - r > N) return; const m = x.createRadialGradient(u, v, 0, u, v, r); m.addColorStop(0, col + al); m.addColorStop(1, col + '00'); x.fillStyle = m; x.fillRect(u - r, v - r, r * 2, r * 2); });
      for (let i = 0; i < 15; i++) { const d = (i / 14 - 0.5) * N * 0.95, off = (q(i, 2) - 0.5) * 42; blob(N / 2 + Math.cos(tilt) * d - Math.sin(tilt) * off, N / 2 + Math.sin(tilt) * d + Math.cos(tilt) * off, 20 + q(i, 3) * 34, cs[q(i, 4) < 0.62 ? 0 : 1], '26'); }
      if (n % 3 !== 1) { const X = N * (0.15 + q(2, 6) * 0.7), Y = N * (0.15 + q(3, 6) * 0.7), a = q(4, 6) * TAU; for (let i = -6; i <= 6; i++) blob(X + Math.cos(a) * i * 1.1, Y + Math.sin(a) * i * 1.1, 5 - Math.abs(i) * 0.55, '#d8cfe8', '2c'); } // a galaxy, edge on
      return c;
    })());
  }
  function sky(now) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a0712'; g.fillRect(0, 0, canvas.width, canvas.height); const c = cam(), along = (cluster ? roll : view ? 0 : spin) / TAU * W * 2, up = view ? 0 : K * 46; // turning the map turns the sky behind it, and by the time it has come round so has the sky
    if (HAZE && !light) { const q = W * 2 > H * 1.3 ? W : H, off = (v, s) => ((v % s) + s) % s, X = off(along - c.x * 0.35, q), Y = off(-c.y * 0.35 - up * 0.4, q); g.imageSmoothingEnabled = true; g.globalAlpha = (view ? 0.75 : 0.95) * HAZE; for (let x = X - q; x < W; x += q) for (let y = Y - q; y < H; y += q) g.drawImage(haze(cluster ? 'stars' : SYS.id), x * dpr, y * dpr, q * dpr + 1, q * dpr + 1); }
    for (let i = 0; i < (light ? 90 : 220); i++) { const d = 0.15 + noise(i, 3, 1) * 0.5, x = ((noise(i, 1, 1) * W + along - c.x * d * 4) % W + W) % W, y = ((noise(i, 2, 1) * H - up * d - c.y * d * 4) % H + H) % H, b = noise(i, 4, 1), k = b > 0.93 ? 2 : 1; g.globalAlpha = 0.35 + 0.5 * b * (0.8 + 0.2 * Math.sin(now / 700 + i)); g.fillStyle = ['#cbb9d6', '#f0d9a8', '#a8c4e6'][i % 3]; g.fillRect(Math.round(x * dpr), Math.round(y * dpr), k * dpr, k * dpr); }
    g.globalAlpha = 1;
  }

  // --- the whole system ----------------------------------------------------
  function orbit(b, day, hot) {
    g.beginPath(); for (let i = 0; i <= 120; i++) { const e = (i / 120) * TAU, x = b.au * (Math.cos(e) - b.ecc), y = b.au * Math.sqrt(1 - b.ecc ** 2) * Math.sin(e), d = Math.hypot(x, y), k = squeeze(d) / d, l = lift(b, { x: x * k, y: y * k }), p = scr(l.x, l.y, l.z); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
    g.strokeStyle = hot ? '#e6c86ab0' : '#6d5a8060'; g.lineWidth = (hot ? 1.6 : 1) * dpr; g.stroke();
  }
  function belt(b, day, hot) {
    const inner = SYS.belts[0] === b, n = Math.round((inner ? 700 : 900) * (light ? 0.35 : 1)), z = cam().z, col = SYS.beltTint[b.id], gr = inner ? 0.55 : 0.03;
    for (let i = 0; i < n; i++) { const au = b.innerAU + (b.outerAU - b.innerAU) * noise(i, 5, b.id.length); if (b.gaps.some((q) => Math.abs(au - q) < 0.016)) continue; const a = noise(i, 6, b.id.length) * TAU + day * gr, r = squeeze(au), p = scr(r * Math.cos(a), r * Math.sin(a), K ? (noise(i, 8, 2) - 0.5) * r * 0.07 : 0); if (p.x < 0 || p.y < 0 || p.x > canvas.width || p.y > canvas.height) continue; const s = Math.max(1, Math.min(3, z * 0.1 * (0.5 + noise(i, 7, 1)))) * dpr; g.fillStyle = hot ? '#e6c86a' : col[i % 3]; g.fillRect(Math.round(p.x), Math.round(p.y), s, s); }
  }
  const roaming = () => [...SYS.bodies, ...SYS.comets], sizeOf = (b) => (isComet(b) ? Math.max(3.2, cam().z * 0.35) * dpr : Math.max(4.5 + bodyR(b) * 1.4, bodyR(b) * cam().z * 0.62) * dpr);
  function system(w, sel, now) {
    const z = cam().z, o = scr(0, 0), [h0, h1] = habitable().map(squeeze);
    g.beginPath(); lap(h1); lap(h0, true); g.fillStyle = '#5fb08a1c'; g.fill();
    for (const b of roaming()) orbit(b, day, sel === b.id); for (const b of SYS.belts) belt(b, day, sel === b.id);
    const R = Math.max(9, z * 1.9) * dpr * (SYS.star.radius > 10 ? 1.8 : SYS.star.pair ? 1.25 : 1); const body = (b) => { const p = scr(b.p.x, b.p.y, b.p.z); planet(b, p.x, p.y, sizeOf(b), now, Math.atan2(o.y - p.y, o.x - p.x), sel === b.id); busy.specks(b, p.x, p.y, sizeOf(b) * (b.rings ? 1.4 : 1), now, dpr); signsAt(w, b.id, p.x, p.y, sizeOf(b), now); };
    const deep = roaming().map((b) => ({ b, y: K ? proj(b.p.x, b.p.y).y : 1 })); if (K) deep.sort((p, q) => p.y - q.y); for (const q of deep) if (q.y < 0) body(q.b); // from the side, some of them are behind the star
    trade(now); suns(SYS.star, o.x, o.y, R, now, SYS.star.radius > 10 ? 3.4 : 4.5);
    if (sel === SYS.star.id) mark(o.x, o.y, R + 7 * dpr, now);
    const sp = shipMark(w, now), move = w.orbit.going; g.strokeStyle = '#7be0d070'; g.lineWidth = dpr; g.setLineDash([4 * dpr, 5 * dpr]); if (move) moving(w).draw(); else { g.beginPath(); sp.b ? g.arc(sp.cx, sp.cy, sp.r, 0, TAU) : lap(squeeze(SYS.ship)); g.stroke(); } g.setLineDash([]);
    for (const q of deep) if (q.y >= 0) body(q.b);
    signsAt(w, SYS.star.id, o.x, o.y, R, now); for (const b of SYS.belts) { const q = beltSpot(b), p = scr(q.x, q.y); signsAt(w, b.id, p.x, p.y, 16 * dpr, now); }
    const k = (Math.sin(now / 420) + 1) / 2; diamond(sp.x, sp.y, 4.5 * dpr); g.strokeStyle = `rgba(123,224,208,${0.7 - k * 0.6})`; g.beginPath(); g.arc(sp.x, sp.y, (8 + k * 9) * dpr, 0, TAU); g.stroke(); if (sel === 'ship') mark(sp.x, sp.y, 17 * dpr, now);
    const co = SYS.companion, c = co && clerkAt(); if (c) { g.fillStyle = '#e0563f'; g.beginPath(); g.arc(c.x, c.y, 5 * dpr, 0, TAU); g.fill(); g.fillStyle = '#ffb09a'; g.fillRect(c.x - dpr, c.y - dpr, 2 * dpr, 2 * dpr); if (sel === co.id) mark(c.x, c.y, 13 * dpr, now); }
    for (const site of new Set(underway(w).map(stepOf).filter((s) => s.t === 'fly' || s.at).map((s) => s.site || s.at)).values()) { if (!here(site)) continue; const q = siteAt(site), p = scr(q.x, q.y, q.z), b = SYS.bodies.find((x) => x.id === site), up = (b ? sizeOf(b) * (b.rings ? 1.3 : 1) : site === SYS.star.id ? R : 0) + (9 + 2 * Math.sin(now / 330)) * dpr, u = 4 * dpr; g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(p.x, p.y - up); g.lineTo(p.x + u, p.y - up - u * 1.5); g.lineTo(p.x, p.y - up - u * 3); g.lineTo(p.x - u, p.y - up - u * 1.5); g.fill(); } // a quest wants somebody to go there
    sp.b ? label('The ship', sp.cx, sp.cy - sp.r - 13 * dpr, '#7be0d0', 15, true) : label('The ship', sp.x, sp.y + 21 * dpr, '#7be0d0', 15, true); fleet(w, sel, now); label(called(SYS.star), o.x, o.y + R * (SYS.star.pair ? 1.3 : 1) + 13 * dpr, SYS.star.tint[0], 15);
    for (const b of roaming().sort((p, q) => q.mass - p.mass)) { const p = scr(b.p.x, b.p.y, b.p.z); label(called(b), p.x, p.y + sizeOf(b) + 13 * dpr, sel === b.id ? '#ffe08a' : '#f3e9da', 15, sel === b.id); }
    for (const b of SYS.belts) { const q = beltSpot(b), p = scr(q.x, q.y); label(called(b), p.x, p.y, sel === b.id ? '#ffe08a' : '#a99bb0', 14); } if (c) label(called(co), c.x, c.y + 14 * dpr, '#e58a78', 14);
  }
  const beltSpot = (b) => { const r = squeeze((b.innerAU + b.outerAU) / 2); return { x: -r * 0.707, y: r * 0.707 }; }, here = (id) => roaming().includes(placeById(id)) || SYS.belts.includes(placeById(id)) || id === SYS.star.id;
  const diamond = (x, y, u) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = '#7be0d0'; g.fillRect(-u, -u, u * 2, u * 2); g.fillStyle = '#0d2622'; g.fillRect(-u / 2, -u / 2, u, u); g.restore(); };
  const siteAt = (id) => (id === SYS.star.id ? { x: 0, y: 0 } : roaming().find((q) => q.id === id)?.p || beltSpot(SYS.belts.find((q) => q.id === id)));
  // The ship: where it is on a given day, in map units, and where its marker is on the screen just now.
  const flat = (p) => { const r = Math.hypot(p.x, p.y) || 1, k = squeeze(r) / r; return { x: p.x * k, y: p.y * k }; };
  const shipSpot = (w, d = day, from = w.orbit.at) => lift(from && placeById(from), flat(shipPos(w, d, from)));
  function shipMark(w, now) {
    if (w.orbit.going) { const p = moving(w); return { x: p.x, y: p.y }; } const b = w.orbit.at && placeById(w.orbit.at), q = shipSpot(w), p = scr(q.x, q.y, q.z); if (!b?.au) return p;
    const r = sizeOf(b) * (b.rings ? 1.5 : 1) + 9 * dpr, a = now / 2600; return { b, cx: p.x, cy: p.y, r, x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
  }
  // Craft in flight, and the ship when it moves. Each keeps to one course from beginning to end, laid from
  // where it starts to where the other end will be by then: see arcs.js. Belts and the star are met at a
  // place that is settled when the craft leaves home.
  function meet(w, id, t, began) {
    const b = roaming().find((q) => q.id === id); if (b) return lift(b, flat(placeOf(b, t / 1440))); const s = shipSpot(w, began / 1440), a = Math.atan2(s.y, s.x), l = SYS.belts.find((q) => q.id === id), [turn, r] = l ? [0.35, squeeze((l.innerAU + l.outerAU) / 2)] : [1.5, 4.4]; return { x: Math.cos(a + turn) * r, y: Math.sin(a + turn) * r };
  }
  function follow(A, B, f, bow) {
    const c = course(A, B, { bow, clear: 4.2 }), high = (k) => (A.z || 0) + ((B.z || 0) - (A.z || 0)) * k, spot = (k) => { const q = c.at(k); return scr(q.x, q.y, high(k)); }, at = { ...c.at(f), z: high(f) }, p = scr(at.x, at.y, at.z), end = scr(B.x, B.y, B.z);
    const near = Math.min(0.99, Math.max(0.01, f)), a = spot(near - 0.01), b = spot(near + 0.01);
    return { ...p, at, turn: K || spin ? Math.atan2(b.y - a.y, b.x - a.x) : c.heading(f), end, draw() { g.beginPath(); for (let i = 0; i <= 48; i++) { const v = spot(i / 48); i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y); } g.stroke(); } };
  }
  const ease = (k) => k * k * (3 - 2 * k), part = (w, x) => Math.max(0, Math.min(1, (w.t + late - x.t) / Math.max(1, x.until - x.t)));
  function moving(w) { const q = w.orbit.going, end = q.until / 1440; return follow(shipSpot(w, q.t / 1440, q.from), q.to === 'star' ? shipSpot(w, end, null) : meet(w, q.to, q.until, q.t), ease(part(w, q)), 0.1); }
  function craftAt(w, c) {
    const f = c.flight, began = f.began ?? f.t, bow = 0.12 + c.id * 0.035, k = ease(part(w, f)); if (f.phase === 'out') return follow(shipSpot(w, f.t / 1440), meet(w, f.site, f.until, began), k, bow); if (f.phase === 'back') return follow(meet(w, f.site, f.t, began), shipSpot(w, f.until / 1440), k, bow);
    const at = meet(w, f.site, w.t + late, began), p = scr(at.x, at.y, at.z); return { ...p, at, turn: -Math.PI / 2, draw() {} };
  }
  // Ships between the places where people live, a few at a time. Each keeps to the side of the star that it began on.
  function trade(now) {
    const l = SYS.bodies.filter((b) => b.p && soulsAt(b.id)).sort((a, b) => soulsAt(b.id) - soulsAt(a.id)).slice(0, 5); for (let i = 1; i < l.length; i++) { const a = l[Math.floor(noise(i, 1, 3) * i)], b = l[i], m = { x: (a.p.x + b.p.x) / 2, y: (a.p.y + b.p.y) / 2 }, d = Math.hypot(m.x, m.y) || 1, out = Math.max(0, 9 - d), n = light ? 2 : 4;
      for (let j = 0; j < n; j++) { const f = (now / 90000 + j / n + noise(i, j, 5) * 0.2) % 1, t = j % 2 ? 1 - f : f, e = 4 * t * (1 - t), p = scr(a.p.x + (b.p.x - a.p.x) * t + m.x / d * out * e, a.p.y + (b.p.y - a.p.y) * t + m.y / d * out * e, a.p.z + (b.p.z - a.p.z) * t); g.globalAlpha = Math.min(1, e * 1.6) * 0.8; g.fillStyle = LAMPS[peopleAt(j % 2 ? b.id : a.id)[0]]; g.fillRect(p.x - dpr, p.y - dpr, 2 * dpr, 2 * dpr); } } g.globalAlpha = 1;
  }
  const goal = (p, col) => { g.strokeStyle = col; g.lineWidth = dpr; g.beginPath(); g.arc(p.x, p.y, 4.5 * dpr, 0, TAU); g.stroke(); }; // where they will meet
  function fleet(w, sel, now) {
    for (const q of w.probes) { const { x, y, end, draw } = follow(shipSpot(w, q.t / 1440, q.from ?? null), meet(w, q.site, q.until, q.t), part(w, q), 0.08); g.strokeStyle = '#ffb07060'; g.lineWidth = dpr; g.setLineDash([dpr, 4 * dpr]); draw(); g.setLineDash([]); goal(end, '#ffb07080'); g.fillStyle = '#ffb070'; g.beginPath(); g.arc(x, y, 3 * dpr, 0, TAU); g.fill(); if (now % 900 < 450) { g.fillStyle = '#fff'; g.fillRect(x - dpr, y - dpr, 2 * dpr, 2 * dpr); } label('Probe', x, y - 12 * dpr, '#ffb070', 13); }
    for (const c of flights(w)) {
      if (c.flight.phase === 'prep') continue; const p = craftAt(w, c), lost = c.flight.phase === 'lost', col = lost ? '#ff7d5c' : shade(craftData(c).color, 1.4), u = (c.type === 'shuttle' ? 7 : 5.5) * dpr;
      g.strokeStyle = col + '66'; g.lineWidth = dpr; g.setLineDash([2 * dpr, 5 * dpr]); p.draw(); g.setLineDash([]); if (p.end) goal(p.end, col + '80');
      g.save(); g.translate(p.x, p.y); g.rotate(p.turn); g.fillStyle = '#120b15'; g.beginPath(); g.moveTo(u * 1.7, 0); g.lineTo(-u * 1.3, -u * 1.2); g.lineTo(-u * 1.3, u * 1.2); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(u * 1.2, 0); g.lineTo(-u, -u * 0.8); g.lineTo(-u * 0.5, 0); g.lineTo(-u, u * 0.8); g.fill(); if (['out', 'back'].includes(c.flight.phase)) { g.fillStyle = '#58c8e8'; g.fillRect(-u * (1.6 + 0.5 * Math.sin(now / 60)), -dpr, u, 2 * dpr); } g.restore();
      if (sel === `craft:${c.id}`) mark(p.x, p.y, 15 * dpr, now); label(cap(c.name.replace(/^the /, '')), p.x, p.y - 15 * dpr, sel === `craft:${c.id}` ? '#ffe08a' : col, 14, sel === `craft:${c.id}`);
    }
  }
  // Really fifty times further out than this. It has a place on the map, and stays in it.
  const CLERK = { x: Math.cos(SYSTEMS.theta.companion.phase) * 90, y: Math.sin(SYSTEMS.theta.companion.phase) * 90 }, clerkAt = () => scr(CLERK.x, CLERK.y);

  // --- one planet and its moons ----------------------------------------------
  const TILT = 0.42, dist = (b, m) => 1.7 + Math.log(m.distance / (b.radius * 6.371) + 0.35) * 1.62, mR = (m) => 0.06 + Math.sqrt(m.radius) * 0.55;
  function moonAt(b, m, day) {
    const i = b.moons.indexOf(m), a = noise(i, 8, b.id.length) * TAU + (m.retro ? -1 : 1) * day * TAU / chartMoon(b, m), r = dist(b, m), e = m.ecc || 0, tw = m.incl ? noise(i, 9, 4) * TAU : 0, sq = m.incl ? TILT + (noise(i, 10, 4) - 0.35) * 0.7 : TILT, x = r * (Math.cos(a) - e), y = r * Math.sqrt(1 - e * e) * Math.sin(a) * sq;
    return { x: x * Math.cos(tw) - y * Math.sin(tw), y: x * Math.sin(tw) + y * Math.cos(tw), r, e, tw, sq, back: Math.sin(a) < 0 };
  }
  const moonLook = (m) => ({ type: 'rock', c: m.albedo > 0.6 ? ['#a8b4c4', '#ccd6e0', '#e8eef4', '#ffffff'] : m.albedo > 0.3 ? ['#7a6a62', '#a08c7c', '#c8b49c', '#e6d8c2'] : m.air ? ['#a8602c', '#c87f3a', '#dc9a50', '#eab878'] : ['#3c3438', '#564c50', '#756a6a', '#958888'] });
  // --- close to: what there is to be worked, and who is there ----------------
  let moored = []; // and where each station is
  let found = []; // where each deposit is on the screen, for tapping
  // A spot on a turning ball. On the far side it waits at the edge, faintly, so that it can still be tapped.
  function onGlobe(o, R, d, now) { let a = (d.lon / 360 * 24 - (now / 9000) % 24) / 24 * TAU; a = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; const hid = Math.abs(a) > Math.PI / 2, la = d.lat / 180 * Math.PI; return { x: o.x + R * Math.cos(la) * (hid ? Math.sign(a) * 1.04 : Math.sin(a)), y: o.y + R * Math.sin(la), hid }; }
  function pinned(w, b, now, where) {
    // Places to dig, as small heaps with a stake in them. Each stays where it is as the world turns.
    for (const s of sitesAt(w, b.id)) { const p = where({ lon: (s.id * 137) % 360 - 180, lat: (s.id * 53) % 90 - 45 }), u = 5 * dpr, out = w.digs.party?.site === s.id; g.globalAlpha = p.hid ? 0.35 : 1; g.strokeStyle = '#120b15'; g.lineWidth = 2 * dpr; g.fillStyle = out ? '#fff3c0' : '#d8b98a'; g.beginPath(); g.moveTo(p.x - u * 1.5, p.y + u); g.lineTo(p.x, p.y - u); g.lineTo(p.x + u * 1.5, p.y + u); g.closePath(); g.stroke(); g.fill(); if (out) mark(p.x, p.y, 13 * dpr, now); g.globalAlpha = 1; }
    for (const d of depositsAt(w, b.id)) { const p = where(d), on = w.mark[b.id] === d.id, u = (on ? 7.5 : 6) * dpr, res = fromSpace(d.res); found.push({ id: d.id, x: p.x, y: p.y }); g.globalAlpha = p.hid ? 0.45 : 1; g.save(); g.translate(p.x, p.y); g.rotate(Math.PI / 4); g.fillStyle = on ? '#fff3c0' : '#120b15'; g.fillRect(-u, -u, u * 2, u * 2); g.fillStyle = hueOf(res); g.fillRect(-u + 2 * dpr, -u + 2 * dpr, u * 2 - 4 * dpr, u * 2 - 4 * dpr); g.restore(); if (on) mark(p.x, p.y, 15 * dpr, now); if (!p.hid) label(nameFor(res), p.x, p.y - 17 * dpr, on ? '#ffe08a' : hueOf(res), 14); g.globalAlpha = 1; }
  }
  // Craft that are working here, and the probe that has stayed behind.
  function visitors(w, b, o, R, now) {
    const l = flights(w).filter((c) => c.flight.site === b.id && c.flight.phase === 'there'); l.forEach((c, i) => { const a = now / 5000 + i * 2.1, x = o.x + Math.cos(a) * R * 1.28, y = o.y + Math.sin(a) * R * 0.5; g.fillStyle = shade(craftData(c).color, 1.4); g.save(); g.translate(x, y); g.rotate(Math.atan2(Math.cos(a) * 0.5, -Math.sin(a))); const u = 6 * dpr; g.beginPath(); g.moveTo(u * 1.2, 0); g.lineTo(-u, -u * 0.8); g.lineTo(-u * 0.5, 0); g.lineTo(-u, u * 0.8); g.fill(); g.restore(); label(cap(c.name.replace(/^the /, '')), x, y - 14 * dpr, '#f3e9da', 13); });
    if (w.orbit.at === b.id && !w.orbit.going) { const a = now / 7000, x = o.x + Math.cos(a) * R * 1.5, y = o.y + Math.sin(a) * R * 0.62; g.strokeStyle = '#7be0d050'; g.lineWidth = dpr; g.setLineDash([4 * dpr, 5 * dpr]); g.beginPath(); g.ellipse(o.x, o.y, R * 1.5, R * 0.62, 0, 0, TAU); g.stroke(); g.setLineDash([]); diamond(x, y, 6 * dpr); label('The ship', x, y - 17 * dpr, '#7be0d0', 14, true); }
    if (isKnown(w, b.id) && w.survey[b.id].t > 0) { const a = -now / 9000, x = o.x + Math.cos(a) * R * 1.16, y = o.y + Math.sin(a) * R * 1.02; g.fillStyle = '#ffb070'; g.fillRect(x - 2 * dpr, y - 2 * dpr, 4 * dpr, 4 * dpr); g.fillRect(x - 5 * dpr, y - dpr / 2, 10 * dpr, dpr); if (now % 1600 < 500) { g.fillStyle = '#fff'; g.fillRect(x - dpr, y - dpr, 2 * dpr, 2 * dpr); } }
  }
  function closeStar(w, b, o, R, sel, now, n) {
    if (b.pair) { const q = pairAt(now, R); g.strokeStyle = b.pair.tint[1] + '60'; g.lineWidth = R * 0.12; g.beginPath(); g.moveTo(o.x - q.x * 0.55, o.y - q.y * 0.55); g.quadraticCurveTo(o.x + q.y * 0.5, o.y - q.x * 0.5, o.x + q.x * 1.25, o.y + q.y * 1.25); g.stroke(); }
    suns(b, o.x, o.y, R * (b.pair ? 0.9 : 1), now, 3, n);
    if (!b.pair) for (let i = 0; i < 5; i++) { const a = noise(i, 2, 5) * TAU + now / 60000, k = (now / 9000 + noise(i, 3, 5)) % 1, h = R * (0.08 + 0.26 * Math.sin(k * Math.PI)) * (0.6 + noise(i, 4, 5)), x = o.x + Math.cos(a) * R * 0.97, y = o.y + Math.sin(a) * R * 0.97; g.strokeStyle = b.tint[1]; g.globalAlpha = Math.sin(k * Math.PI) * 0.9; g.lineWidth = 2.5 * dpr; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, h, R * 0.13, 0, -Math.PI / 2, Math.PI / 2); g.stroke(); g.restore(); g.globalAlpha = 1; }
    visitors(w, b, o, R, now); pinned(w, b, now, (d) => onGlobe(o, R * (b.pair ? 0.75 : 1), d, now)); if (signalAt(w, b.id)) sign(o.x - R * 0.9, o.y - R, 'signal', now); label(b.name, o.x, o.y + R * 1.1 + 13 * dpr, b.tint[0], 18, true, b.code); if (b.pair) { const q = pairAt(now, R); label(b.pair.name, o.x + q.x * 1.2, o.y + q.y * 1.2 + R * 0.5 + 10 * dpr, b.pair.tint[0], 14); }
  }
  // Rocks, a long way apart in truth and close together here, going by.
  const rockAt = (i, now) => { const depth = 0.35 + noise(i, 1, 6) * 0.9; return { depth, x: ((noise(i, 2, 6) * 16 + now / 26000 * depth) % 16) - 8, y: (noise(i, 3, 6) - 0.5) * 12, r: (0.14 + noise(i, 4, 6) ** 3 * 0.85) * depth, turn: now / (9000 + noise(i, 5, 6) * 24000) * (i % 2 ? 1 : -1) }; };
  function closeBelt(w, b, sel, now) {
    const z = cam().z, col = SYS.beltTint[b.id], l = Array.from({ length: light ? 34 : 70 }, (_, i) => ({ i, ...rockAt(i, now) })).sort((p, q) => p.depth - q.depth), dep = depositsAt(w, b.id), spots = {};
    for (const q of l) { const home = dep[q.i - 3], r = (home ? 0.75 : q.r) * z * dpr, p = home ? scr(((q.i - 3) % 2 ? 1 : -1) * 1.3 + Math.sin(now / 7000 + q.i) * 0.3, -2.1 + (q.i - 3) * 1.25) : scr(q.x, q.y); if (home) spots[home.id] = p; if (p.x < -r || p.x > canvas.width + r || p.y < -r || p.y > canvas.height + r) continue;
      const pts = Array.from({ length: 9 }, (_, k) => { const a = k / 9 * TAU + q.turn, m = r * (0.72 + noise(q.i, k, 7) * 0.4); return [p.x + Math.cos(a) * m, p.y + Math.sin(a) * m]; }), face = (f, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], k) => { const X = p.x + (x - p.x) * f - r * (1 - f) * 0.35, Y = p.y + (y - p.y) * f - r * (1 - f) * 0.35; k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.fill(); };
      const d = 0.35 + q.depth * 0.5; face(1, shade(col[2], d * 0.75)); face(0.86, shade(col[0], d)); face(0.58, shade(col[1], d)); if (r > 9 * dpr) for (let k = 0; k < 3; k++) { const a = noise(q.i, k, 9) * TAU + q.turn, m = r * 0.45 * noise(q.i, k, 8); g.fillStyle = shade(col[2], d * 0.7); g.beginPath(); g.arc(p.x + Math.cos(a) * m, p.y + Math.sin(a) * m, r * 0.12, 0, TAU); g.fill(); } }
    visitors(w, b, scr(0, 0), z * dpr * 2, now); pinned(w, b, now, (d) => spots[d.id] || scr(0, 0)); if (signalAt(w, b.id)) { const p = scr(1.6, -3); sign(p.x, p.y, 'signal', now); } const p = scr(0, 3.4); label(b.name, p.x, p.y, '#ffd68a', 18, true, b.code);
  }

  // --- the stars near by ---------------------------------------------------------
  // They stand on a wide flat plane, seen from a little above or from straight overhead, and turned by hand like the system is: each is held
  // over its own place on it by a stem. The camera slides about in any direction. `roll` is how far it has been turned.
  const LY = 10, IDS = Object.keys(SYSTEMS), face = () => SWING * (0.3 + 0.7 * K) + roll, rise = () => Math.sqrt(1 - slope() ** 2) / 0.85;
  const onPlane = (x, y) => { const c = Math.cos(face()), s = Math.sin(face()); return { x: (x * c - y * s) * LY, y: (x * s + y * c) * LY * slope() }; }; // light years to map units
  const offPlane = (X, Y) => { const c = Math.cos(face()), s = Math.sin(face()), x = X / LY, y = Y / LY / slope(); return { x: x * c + y * s, y: y * c - x * s }; };
  // Whatever is done to the plane, the middle of the screen stays over the same place on it.
  const hold = (change) => { const mid = cluster && offPlane(far.x, far.y); change(); if (mid) { const q = onPlane(mid.x, mid.y); far.x = q.x; far.y = q.y; } };
  const upOf = (id) => (5 + noise(IDS.indexOf(id), 4, 2) * 9) * rise(), footOf = (id) => onPlane(...SYSTEMS[id].at), starAt = (id) => { const q = footOf(id); return { x: q.x, y: q.y - upOf(id) }; };
  const starR = (s) => (s.star.radius > 10 ? 5.2 : s.star.pair ? 3.1 : s.star.radius < 0.05 ? 1.5 : s.star.radius < 0.3 ? 1.9 : s.star.radius > 1.5 ? 3.3 : 2.5), wideR = (id) => starR(SYSTEMS[id]) + (3.4 + (SYSTEMS[id].bodies.length - 1) * 2.1) * 0.62;
  const edge = () => IDS.reduce((m, id) => { const q = starAt(id); return { l: Math.min(m.l, q.x), r: Math.max(m.r, q.x), t: Math.min(m.t, q.y), b: Math.max(m.b, q.y) }; }, { l: 0, r: 0, t: 0, b: 0 });
  // Which of them are worth a line: each to its two nearest.
  const LANES = [...new Set(IDS.flatMap((a) => IDS.filter((b) => b !== a).sort((p, q) => lightYears(a, p) - lightYears(a, q)).slice(0, 2).map((b) => [a, b].sort().join(' '))))].map((k) => k.split(' '));
  let beyond = []; // the stars that are off the screen, and where the sign for each is
  function plane(home) {
    const z = far.z * dpr; g.lineWidth = dpr; const near = (a, b) => { const p = scr(a.x, a.y), q = scr(b.x, b.y); if (Math.max(p.x, q.x) < 0 || Math.min(p.x, q.x) > canvas.width || Math.max(p.y, q.y) < 0 || Math.min(p.y, q.y) > canvas.height) return; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); };
    g.strokeStyle = '#8d7aa01c'; for (let i = -14; i <= 14; i += 2) { near(onPlane(i, -14), onPlane(i, 14)); near(onPlane(-14, i), onPlane(14, i)); }
    const h = scr(...Object.values(footOf(home))); for (let i = 2; i <= 8; i += 2) { g.strokeStyle = `rgba(123,224,208,${0.26 - i * 0.026})`; g.beginPath(); g.ellipse(h.x, h.y, i * LY * z, i * LY * z * slope(), 0, 0, TAU); g.stroke(); label(`${i} light years`, h.x, h.y + i * LY * z * slope(), '#6faea4', 12); } // a ring for every two light years
  }
  // What has not been looked at is only a glow in a mist. The mist thins while the telescope is on it.
  function mist(id, x, y, r, part, now) {
    const n = light ? 5 : 9, k = 1 - part * 0.75; for (let i = 0; i < n; i++) { const a = noise(i, 1, 3) * TAU + now / (26000 + i * 5000) * (i % 2 ? 1 : -1), d = r * (0.25 + noise(i, 2, 3) * 0.5), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.5, q = r * (0.55 + noise(i, 3, 3) * 0.5), m = g.createRadialGradient(X, Y, 0, X, Y, q), v = Math.round((0.34 + noise(i, 5, 3) * 0.16) * k * 255).toString(16).padStart(2, '0'); m.addColorStop(0, ['#3c3052', '#4a3d62', '#2e2842'][i % 3] + v); m.addColorStop(1, '#2e284200'); g.fillStyle = m; g.fillRect(X - q, Y - q, q * 2, q * 2); }
  }
  function stars(w, sel, now) {
    const z = cam().z, at = Object.fromEntries(IDS.map((id) => { const q = starAt(id); return [id, scr(q.x, q.y)]; })), foot = Object.fromEntries(IDS.map((id) => { const q = footOf(id); return [id, scr(q.x, q.y)]; })), from = w.jump?.from || w.system, home = at[from];
    plane(from); const calls = underway(w).map(stepOf).filter((s) => s.star && s.star !== w.system).map((s) => s.star);
    const lanes = LANES.map(([a, b]) => [a, b, false]), goal = w.jump ? w.jump.to : w.spool ? w.spool.to : SYSTEMS[sel] && sel !== from ? sel : null; if (goal) { const i = lanes.findIndex(([a, b]) => [a, b].includes(goal) && [a, b].includes(from)); if (i >= 0) lanes.splice(i, 1); lanes.push([from, goal, true]); }
    for (const [a, b, hot] of lanes) { g.strokeStyle = hot ? '#e6c86a' : '#8d7aa048'; g.lineWidth = (hot ? 2 : 1) * dpr; g.setLineDash([4 * dpr, 6 * dpr]); g.beginPath(); g.moveTo(foot[a].x, foot[a].y); g.lineTo(foot[b].x, foot[b].y); g.stroke(); g.setLineDash([]); }
    for (const id of IDS.slice().sort((a, b) => foot[a].y - foot[b].y)) {
      const s = SYSTEMS[id], p = at[id], f = foot[id], R = starR(s) * z * dpr, seen = scanned(w, id), part = scanPart(w, id), wide = wideR(id) * z * dpr; if (p.x < -wide * 2 || p.x > canvas.width + wide * 2 || p.y < -wide * 2 || p.y > canvas.height + wide * 2) continue;
      g.strokeStyle = s.star.tint[1] + '50'; g.lineWidth = dpr; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(f.x, f.y); g.stroke(); g.fillStyle = s.star.tint[1] + '38'; g.beginPath(); g.ellipse(f.x, f.y, 2.2 * z * dpr, 2.2 * z * dpr * slope(), 0, 0, TAU); g.fill();
      if (seen) {
        const worlds = s.bodies.map((b, i) => { const r = R + (3.4 + i * 2.1) * z * dpr * 0.62, a = b.phase + now / (4200 + i * 3600); return { b, r, x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * 0.36, back: Math.sin(a) < 0 }; }), dot = (q) => { const u = Math.max(1.5, Math.sqrt(q.b.radius) * 0.9) * dpr; g.fillStyle = q.b.look.c[2]; g.beginPath(); g.arc(q.x, q.y, u, 0, TAU); g.fill(); };
        for (const q of worlds) { g.strokeStyle = `rgba(200,180,220,${id === from ? 0.28 : 0.17})`; g.lineWidth = dpr * 0.8; g.beginPath(); g.ellipse(p.x, p.y, q.r, q.r * 0.36, 0, 0, TAU); g.stroke(); } worlds.filter((q) => q.back).forEach(dot); suns(s.star, p.x, p.y, R, now, s.star.radius > 10 ? 2.6 : 3.6); worlds.filter((q) => !q.back).forEach(dot);
      } else {
        g.globalAlpha = 0.62 + part * 0.3; suns(s.star, p.x, p.y, R, now, 3.4); g.globalAlpha = 1; mist(id, p.x, p.y, wide * 1.1, part, now + IDS.indexOf(id) * 7e4);
        if (w.scan.on === id) { const r = wide * 0.86; g.lineWidth = 2 * dpr; g.strokeStyle = '#7be0d030'; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.stroke(); g.strokeStyle = '#7be0d0'; g.beginPath(); g.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + part * TAU); g.stroke(); if (!w.scan.why) { const a = now / 1700; g.strokeStyle = '#c8fff4'; g.lineWidth = 3 * dpr; g.beginPath(); g.arc(p.x, p.y, r, a, a + 0.16); g.stroke(); } } else { g.font = `${30 * dpr}px "Jersey 15", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#120b15a0'; g.fillText('?', p.x + dpr * 1.5, p.y + dpr * 1.5); g.fillStyle = '#f3e9da'; g.fillText('?', p.x, p.y); }
      }
      if (calls.includes(id)) { const u = 5 * dpr, y = p.y - Math.max(R, wide * 0.36) - (9 + 2 * Math.sin(now / 330)) * dpr; g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(p.x, y); g.lineTo(p.x + u, y - u * 1.5); g.lineTo(p.x, y - u * 3); g.lineTo(p.x - u, y - u * 1.5); g.fill(); } // a quest leads there
      const low = p.y + Math.max(R, wide * 0.36) + 15 * dpr; if (sel === id) mark(p.x, p.y, wide + 5 * dpr, now); label(starCalled(s), p.x, low, sel === id ? '#ffe08a' : seen ? s.star.tint[0] : '#cdbcd4', 18, true); label(seen ? s.sort : w.scan.on === id ? `${Math.round(part * 100)}% seen` : 'Unknown', p.x, low + 18 * dpr, w.scan.on === id ? '#7be0d0' : '#b8a6bc', 14); if (seen && w.foe.awake && presence(id)) label(`${presence(id)}% OAH`, p.x, low + 33 * dpr, oahColour(presence(id)), 14);
    }
    // How far apart they are, for the one that is chosen, and wherever there is room for the rest.
    for (const [a, b, hot] of lanes.slice().reverse()) if (hot || !goal) [0.5, 0.42, 0.58, 0.35, 0.65].some((f) => !IDS.some((id) => Math.hypot(at[id].x - foot[a].x - (foot[b].x - foot[a].x) * f, at[id].y - foot[a].y - (foot[b].y - foot[a].y) * f) < 40 * dpr) && label(`${lightYears(a, b).toFixed(1)} light years`, foot[a].x + (foot[b].x - foot[a].x) * f, foot[a].y + (foot[b].y - foot[a].y) * f, hot ? '#ffe08a' : '#8f7f98', 13));
    const me = w.jump ? (() => { const f = progress(w, late), A = at[w.jump.from], B = at[w.jump.to]; return { x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f }; })() : { x: home.x, y: home.y - (starR(SYSTEMS[w.system]) * z + 24) * dpr }, k = (Math.sin(now / 420) + 1) / 2, u = 5 * dpr;
    g.save(); g.translate(me.x, me.y); g.rotate(Math.PI / 4); g.fillStyle = '#7be0d0'; g.fillRect(-u, -u, u * 2, u * 2); g.fillStyle = '#0d2622'; g.fillRect(-u / 2, -u / 2, u, u); g.restore(); g.strokeStyle = `rgba(123,224,208,${0.7 - k * 0.6})`; g.lineWidth = dpr; g.beginPath(); g.arc(me.x, me.y, (8 + k * 9) * dpr, 0, TAU); g.stroke(); if (w.spool) { const r = 15 * dpr, a = -Math.PI / 2, held = !!w.spool.why; g.lineWidth = 3 * dpr; g.strokeStyle = '#7be0d030'; g.beginPath(); g.arc(me.x, me.y, r, 0, TAU); g.stroke(); g.strokeStyle = held ? '#e6a05a' : '#c8fff4'; g.beginPath(); g.arc(me.x, me.y, r, a, a + spoolPart(w) * TAU); g.stroke(); }
    label(w.spool ? (w.spool.why ? 'Jump held' : `Jump in ${spoolLeft(w)} h`) : 'The ship', me.x, me.y - (w.spool ? 26 : 17) * dpr, '#7be0d0', 14, true);
    // A small sign at the side of the screen for each star that is past it.
    beyond = []; const m = 16 * dpr; for (const id of IDS) { const p = at[id]; if (p.x > 0 && p.x < canvas.width && p.y > 0 && p.y < canvas.height) continue; const cx = canvas.width / 2, cy = canvas.height / 2, a = Math.atan2(p.y - cy, p.x - cx), f = Math.min((cx - m) / Math.abs(Math.cos(a) || 1e-6), (cy - m) / Math.abs(Math.sin(a) || 1e-6)), x = cx + Math.cos(a) * f, y = cy + Math.sin(a) * f, v = 5.5 * dpr; beyond.push({ id, x, y }); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = SYSTEMS[id].star.tint[1] + (sel === id ? 'ff' : 'b0'); g.beginPath(); g.moveTo(v * 1.2, 0); g.lineTo(-v * 0.7, -v); g.lineTo(-v * 0.7, v); g.fill(); g.restore(); }
  }

  function local(w, sel, now) {
    const b = view, z = cam().z, o = scr(0, 0), sun = Math.PI * 1.18, R = z * dpr * (isStar(b) ? 1.9 : isComet(b) ? 0.7 : 1.7), n = light ? 44 : 84, [, mid] = SYS.star.tint; found = []; moored = [];
    if (isStar(b)) return closeStar(w, b, o, R, sel, now, n); if (isBelt(b)) return closeBelt(w, b, sel, now);
    const gl = g.createRadialGradient(0, canvas.height * 0.2, 0, 0, canvas.height * 0.2, canvas.width * 0.9); gl.addColorStop(0, mid + '40'); gl.addColorStop(1, mid + '00'); g.fillStyle = gl; g.fillRect(0, 0, canvas.width, canvas.height);
    const all = b.moons.map((m) => ({ m, at: moonAt(b, m, day) })), lived = coloniesAt(b.id);
    for (const { m, at } of all) { const hot = sel === m.name; g.save(); g.translate(o.x, o.y); g.rotate(at.tw); g.strokeStyle = hot ? '#ffe08a' : m.group === 'irregular' ? (m.retro ? '#a8607048' : '#6b80a848') : '#8d7aa070'; g.lineWidth = (hot ? 1.6 : 1) * dpr; g.beginPath(); g.ellipse(-at.r * at.e * z * dpr, 0, at.r * z * dpr, at.r * Math.sqrt(1 - at.e ** 2) * at.sq * z * dpr, 0, 0, TAU); g.stroke(); g.restore(); }
    const moon = ({ m, at }) => { const p = scr(at.x, at.y), r = Math.max(m.group === 'major' ? 4.5 : 2, mR(m) * z) * dpr; if (m.group === 'major' && r > 4 * dpr) { g.imageSmoothingEnabled = false; g.drawImage(paint(b.id + m.name, moonLook(m), now, sun, 40000), p.x - r, p.y - r, r * 2, r * 2); } else { g.fillStyle = m.group === 'inner' ? '#cdbfae' : m.retro ? '#c98a8a' : '#8fa6cc'; g.fillRect(Math.round(p.x - r * 0.7), Math.round(p.y - r * 0.7), r * 1.4, r * 1.4); } const home = lived.find((c) => c.moon === m.name); if (home) { g.fillStyle = LAMPS[home.people]; for (let i = 0; i < 6; i++) { const u = Math.max(1, r * 0.11); g.fillRect(p.x + r * (0.08 + noise(i, 1, 4) * 0.5), p.y + r * (0.62 * noise(i, 2, 4) - 0.05), u, u); } } if (sel === m.name) mark(p.x, p.y, r + 7 * dpr, now); };
    const port = (p) => { moored.push(p); label(cap(p.name), p.x, p.y + p.h + 9 * dpr, p.people ? LAMPS[p.people] : '#e6dcc8', 13); }; for (const q of all) if (q.at.back) moon(q); busy.ships(b, o, R, now, dpr, true); busy.ports(b, o, R, now, dpr, true, (p) => moored.push(p)); planet(b, o.x, o.y, R, now, sun, sel === b.id && !depositsAt(w, b.id).length, n); busy.lamps(b, o, R, now, dpr, sun); busy.ships(b, o, R, now, dpr, false); busy.ports(b, o, R, now, dpr, false, port); visitors(w, b, o, R, now); for (const q of all) if (!q.at.back) moon(q);
    pinned(w, b, now, (d) => { const m = d.moon && all.find((q) => q.m.name === d.moon); if (m) { const p = scr(m.at.x, m.at.y); return { x: p.x + 9 * dpr, y: p.y - 9 * dpr }; } return onGlobe(o, R, d, now); }); if (signalAt(w, b.id)) sign(o.x - R * 0.95 - 8 * dpr, o.y - R * 0.95, 'signal', now);
    label(b.name, o.x, o.y + R * 1.05 + 13 * dpr, '#ffd68a', 18, true, b.code); for (const { m, at } of all.slice().sort((p, q) => q.m.radius - p.m.radius)) if (sel === m.name || m.group === 'major' || z > fitZ() * 1.9) { const p = scr(at.x, at.y); label(moonCalled(b, m), p.x, p.y + (Math.max(4.5, mR(m) * z) + 11) * dpr, sel === m.name ? '#ffe08a' : m.group === 'major' ? '#f3e9da' : '#a99bb0', m.group === 'major' ? 15 : 13, sel === m.name); }
  }

  const atHome = () => { const q = starAt(last?.jump?.from || last?.system || 'theta'); far.x = q.x; far.y = q.y + 6; };
  function draw(w, sel, now, alpha = 0) {
    last = w; size(); if (!W) return; if (lean !== (tilted ? 1 : 0)) { const by = still ? 1 : Math.min(60, now - leant) / 750; lean = Math.max(0, Math.min(1, lean + (tilted ? by : -by))); hold(() => { K = lean * lean * (3 - 2 * lean); }); } leant = now; clamp(); taken.length = 0; late = alpha * 2; day = (w.t + late) / 1440; if (w.jump && !cluster) { cluster = true; view = null; far.z = 0; atHome(); clamp(); } if (view && !here(view.id)) view = null;
    for (const b of roaming()) { b.at = placeOf(b, day); b.p = lift(b, world(b)); }
    sky(now); cluster ? stars(w, sel, now) : view ? local(w, sel, now) : system(w, sel, now);
  }
  // What is under a finger: returns { id } of a body, or null.
  function pick(w, px, py) {
    const near = (x, y) => Math.hypot(x / dpr - px, y / dpr - py), hits = [];
    if (cluster) { for (const id of IDS) { const q = starAt(id), p = scr(q.x, q.y); hits.push([near(p.x, p.y) - Math.max(34, wideR(id) * cam().z * 0.8), id]); } for (const q of beyond) hits.push([near(q.x, q.y) - 6, q.id]); } else if (view) { for (const d of found) hits.push([near(d.x, d.y) - 14, `deposit:${d.id}`]); for (const p of moored) hits.push([near(p.x, p.y) - 10, 'people:']); const o = scr(0, 0); hits.push([near(o.x, o.y) - cam().z * 1.35, view.id]); for (const m of view.moons) { const at = moonAt(view, m, day), p = scr(at.x, at.y); hits.push([near(p.x, p.y) - 4 - (m.group === 'major' ? 6 : 0), m.name]); } } else {
      const o = scr(0, 0), sp = shipMark(w, performance.now()), c = clerkAt(); for (const c of flights(w)) { const p = craftAt(w, c); hits.push([near(p.x, p.y) - 12, `craft:${c.id}`]); } hits.push([near(o.x, o.y) - 10, SYS.star.id], [near(sp.x, sp.y) - (sp.b ? 2 : 6), 'ship']); if (SYS.companion) hits.push([near(c.x, c.y), SYS.companion.id]);
      for (const b of roaming()) { if (!b.p) continue; const p = scr(b.p.x, b.p.y, b.p.z); hits.push([near(p.x, p.y) - sizeOf(b) / dpr, b.id]); }
      const c0 = cam(), u = unproj((px - W / 2) / c0.z + c0.x, (py - H / 2) / c0.z + c0.y), d = Math.hypot(u.x, u.y); for (const b of SYS.belts) if (d > squeeze(b.innerAU) && d < squeeze(b.outerAU)) hits.push([19, b.id]);
    }
    hits.sort((a, b) => a[0] - b[0]); return hits[0]?.[0] < 22 ? hits[0][1] : null;
  }
  return {
    draw, pick, lean(on, now = false) { tilted = !!on; if (now) K = lean = tilted ? 1 : 0; },
    // Turns the system about its star, as if it were on a table, or the stars near by about whatever is in the middle of the screen. One planet by itself cannot be turned.
    turn(by) { if (view) return false; if (cluster) { hold(() => { roll = (roll + by) % TAU; }); return true; } spin = (spin + by) % TAU; return true; }, get view() { return cluster ? 'cluster' : view?.id || null; },
    // A place, to go close to it; nothing, for the whole system; or `cluster`, for the nearest stars.
    look(id) { cluster = id === 'cluster'; const b = !cluster && id && placeById(id); view = b && here(id) ? b : null; const c = cam(); if (cluster || view) c.x = c.y = c.z = 0; if (cluster) atHome(); },
    pan(dx, dy) { const c = cam(); c.x -= dx / c.z; c.y -= dy / c.z; clamp(); },
    // Going out past the edge of one view leads to the next. Says so when it has.
    zoomAt(px, py, k) {
      const c = cam(), t = performance.now(); if (t - turned < 450) return false;
      if (k < 1 && !cluster && c.z <= wideView() * 0.83) { this.look(view ? null : 'cluster'); this.fit(); turned = t; return true; } if (k > 1 && cluster && c.z >= wideView() * 2.5) { this.look(null); this.fit(); turned = t; return true; }
      const wx = (px - W / 2) / c.z + c.x, wy = (py - H / 2) / c.z + c.y; c.z *= k; clamp(); c.x = wx - (px - W / 2) / c.z; c.y = wy - (py - H / 2) / c.z; clamp(); return false;
    },
    fit() { size(); const c = cam(); c.x = c.y = 0; c.z = fitZ(); if (cluster) atHome(); }, size: () => ({ W, H }),
    // Bring a body into the part of the screen that the page does not cover.
    show(id, off = 0) {
      const c = cam(); if (cluster) { if (!SYSTEMS[id]) return; const q = starAt(id); c.z ||= wideView(); c.x = q.x; c.y = q.y + (off - 14) / c.z; return clamp(); }
      if (view) { if (off) c.z = Math.min(c.z, Math.max(wideView() * 0.84, (H - off * 2) / (2 * Math.min(reach(view), 4.4)))); c.x = 0; c.y = off / Math.max(c.z, 1); return clamp(); }
      const me = (id) => { const c = last.craft[+id.slice(6)]; return c?.flight && c.flight.phase !== 'prep' ? craftAt(last, c).at : last.orbit.going ? moving(last).at : shipSpot(last); }, b = roaming().find((x) => x.id === id), t = SYS.belts.find((x) => x.id === id), p = b?.p || (t && beltSpot(t)) || (id === SYS.companion?.id && CLERK) || (id === 'ship' || id.startsWith('craft') ? me(id) : id === SYS.star.id ? { x: 0, y: 0 } : null); if (!p) return;
      sys.z = Math.max(sys.z, !b || b.au < 5 ? fitZ() * 2.6 : fitZ() * 1.3); const q = proj(p.x, p.y, p.z); sys.x = q.x; sys.y = q.y + off / sys.z; clamp();
    },
  };
}
