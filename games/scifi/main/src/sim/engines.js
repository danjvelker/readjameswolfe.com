// On the derelict nobody has started the engines for a very long time. Two pieces of work in data/restore.js put that right:
// the first lets her go from planet to planet, and the second from star to star. Every other ship could always do both.
const SAYS = { relight: 'The main engines are inoperable. It is a small repair, in the Engine Room', starcoil: 'The jump coils are inoperable. They want winding, in the Engine Room' };
export const engineWhy = (w, id) => (w.restore && !w.restore.built.includes(id) ? SAYS[id] : null);
// A voyage from before 0.305 has been using them all along.
export function enginesOn(w) { if (!w.restore || w.restore.engines) return; w.restore.engines = true; for (const id of ['relight', 'starcoil']) if (!w.restore.built.includes(id)) w.restore.built.push(id); }
