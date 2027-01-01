// Getting better at a job by doing it. `c.prac` is hours of work, by trade: see data/practice.js.
import { TRADES, GRADES } from '../data/practice.js?v=69adc47630';
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { ROOM, baseOf } from './map.js?v=69adc47630';
import { log, think } from './util.js?v=69adc47630';

const BY_TYPE = {}, BY_ROOM = {};
for (const k in TRADES) { for (const r of TRADES[k].rooms) BY_ROOM[r] = k; for (const t of TRADES[k].types || []) BY_TYPE[t] = k; }
export const tradeOf = (t) => (t.outside ? 'hull' : BY_TYPE[t.type] || BY_ROOM[baseOf(t.room)] || null);
const own = (c) => { const o = OCCUPATIONS[c.occ]; return c.occ === 'hullmech' ? 'hull' : c.occ === 'custodian' ? 'cleaning' : BY_ROOM[ROOM[o.room] ? o.room : o.also]; };
// Everybody begins with a few hours at their own trade. It is worked out from who they are, so that an old voyage can have it too.
export function practiceState(c) { if (c.prac) return; c.prac = {}; const k = own(c); if (k) c.prac[k] = 6 + (c.id * 7 + c.age) % 24; }

export const grade = (h) => { let i = 0; while (i + 1 < GRADES.length && h >= GRADES[i + 1][1]) i++; return i; };
export const gradeIn = (c, k) => grade(c.prac?.[k] || 0);
export const knack = (c, t) => { const k = tradeOf(t); return k ? gradeIn(c, k) * 0.8 : 0; };
// How far they are towards the next step, 0 to 1.
export const progress = (h) => { const i = grade(h), a = GRADES[i][1], b = GRADES[i + 1]?.[1]; return b ? (h - a) / (b - a) : 1; };
export const tradesOf = (c) => Object.entries(c.prac || {}).filter(([, h]) => h >= 1).sort((a, b) => b[1] - a[1]);
export const bestAt = (w, k) => w.crew.reduce((b, c) => (c.status !== 'dead' && (!b || (c.prac?.[k] || 0) > (b.prac?.[k] || 0)) ? c : b), null);

// One minute of it. Quick people pick things up quicker.
export function practise(w, c, t) {
  const k = tradeOf(t); if (!k || !c.prac) return; const h = c.prac[k] || 0, was = grade(h); c.prac[k] = h + (0.75 + c.attrs.Intelligence / 44) / 60; const now = grade(c.prac[k]); if (now === was) return;
  think(w, c, now >= 4 ? 'I really know this job' : 'I am getting good at this', 4 + now * 2, 40);
  log(w, 'work', `${c.name} is ${now === 5 ? 'a master' : now === 4 ? 'an expert' : GRADES[now][0].toLowerCase()} now: ${TRADES[k].name.replace(/^The /, 'the ').replace(/^[A-Z]/, (x) => x.toLowerCase())}.`, { chars: [c.id], room: c.room, sev: now >= 3 ? 2 : 1, why: `${Math.round(c.prac[k])} hours of doing it. They are quicker at it, and make fewer mistakes.` });
}
