// The way from one place to another, round the star and not through it. Places are in map units, with the
// star at the middle. A course is worked out once, from where it starts to where the other end will be when
// they get there, so it never moves. Everything goes round the star the same way, so a course goes with
// them when both ways round are nearly as long, and otherwise takes the shorter.
const TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU), angle = (p) => Math.atan2(p.y, p.x), far = (p) => Math.hypot(p.x, p.y);
export function course(A, B, { bow = 0.1, clear = 0 } = {}) {
  const a = angle(A), ra = far(A), rb = far(B); let d = wrap(angle(B) - a); if (d < 0.6 - Math.PI) d += TAU;
  const lean = Math.min(1, Math.abs(d)) * bow, keep = Math.min(clear, ra, rb);
  const at = (f) => { const swell = Math.sin(Math.PI * f), t = a + d * f + Math.sign(d) * lean * swell * 0.6, r = Math.max(keep, ra + (rb - ra) * f) + Math.abs(ra - rb) * lean * 0.4 * swell; return { x: Math.cos(t) * r, y: Math.sin(t) * r }; };
  return { at, turn: d, heading: (f) => { const p = at(Math.max(0, f - 0.01)), q = at(Math.min(1, f + 0.01)); return Math.atan2(q.y - p.y, q.x - p.x); } };
}
