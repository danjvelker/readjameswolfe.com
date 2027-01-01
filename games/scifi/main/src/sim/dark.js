// How far a derelict has got away from everybody. On any other ship it is nothing at all.
// `w.restore.dark` is 0 to 100: it creeps up by itself, and goes down when something is put right.
const NONE = { fail: 1, wear: 1, hull: 1, wards: 1, ill: 1 };
export function dark(w) { if (!w.restore) return NONE; const k = w.restore.dark / 100; return { fail: 0.14 + k * 0.36, wear: 0.36 + k * 0.34, hull: 0.4 + k * 0.45, wards: 0.55, ill: 0.4 }; }
export const GLOOM = [[20, 'Lit'], [40, 'Dim'], [60, 'Dark'], [80, 'Very dark'], [101, 'Black']];
export const gloom = (w) => GLOOM.find(([n]) => w.restore.dark < n)[1];
