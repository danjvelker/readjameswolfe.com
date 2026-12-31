// The tasks that the commander has asked for, all in one list, from the moment they are asked for until
// they are done: `w.jobs`. Work that comes round by itself is not in it. What each is waiting for, and who is
// on it, is worked out when somebody looks: see jobstate.js.
//   { id, kind, ref, t, end: null, 'done', 'failed' or 'dropped', at, note, ...what it is about }
// And what has just been made, and where, so that it can be shown over the room: `w.made`.
//   { no, t, room, k, n, mine } or { no, t, room, text, mine }, with `equip` or `craft` for one thing in the room
import { DAY } from './util.js?v=70777495eb';

export const jobsState = () => ({ jobs: [], jobNo: 0, made: [], madeNo: 0 });
const KEPT = 30, FRESH = 0.75 * DAY;

export const openJobs = (w) => w.jobs.filter((j) => !j.end);
export const jobOf = (w, kind, ref) => w.jobs.find((j) => !j.end && j.kind === kind && j.ref === ref);
// Asking again for something that is on the list already adds nothing.
export function note(w, kind, ref, more = {}) {
  const old = jobOf(w, kind, ref); if (old) { Object.assign(old, more); return old; }
  const j = { id: ++w.jobNo, kind, ref, t: w.t, end: null, at: null, note: '', ...more }; w.jobs.push(j);
  while (w.jobs.length > KEPT) { const i = w.jobs.findIndex((x) => x.end); if (i < 0) break; w.jobs.splice(i, 1); } return j;
}
export function finish(w, kind, ref, end = 'done', text = '') { const j = jobOf(w, kind, ref); if (!j) return null; j.end = end; j.at = w.t; j.note = text; return j; }
// What is over stays for a while, crossed out, and then goes. What was called off goes at once.
export function jobsStep(w) { w.jobs = w.jobs.filter((j) => !j.end || (j.end !== 'dropped' && w.t - j.at < FRESH)); }
export const tidy = (w) => { w.jobs = w.jobs.filter((j) => !j.end); };
export const tallyOf = (w) => { const l = w.jobs.filter((j) => j.end !== 'dropped'); return { all: l.length, done: l.filter((j) => j.end === 'done').length, failed: l.filter((j) => j.end === 'failed').length }; };

export function made(w, room, what) { if (what.k && !(what.n >= 0.5)) return; w.made.push({ no: ++w.madeNo, t: w.t, room, ...what }); if (w.made.length > 40) w.made.shift(); }
