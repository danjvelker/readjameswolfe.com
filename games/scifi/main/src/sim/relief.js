// Easing one person's stress. Once a day for each of them, and for as many people as the ship can afford: every way
// of doing it costs something, and that is what stops it from being done to everybody.
import { DEPARTMENTS } from '../data/jobs.js?v=da99e6ce42';
import { skill } from './crew.js?v=da99e6ce42';
import { use } from './systems.js?v=da99e6ce42';
import { alive, clock, think, DAY } from './util.js?v=da99e6ce42';

export const KINDS = { leave: ['Give a day off', 'Colleagues cover'], counsel: ['Send a medic to talk', '2 medicine; tires the medic'], treat: ['Send a good dinner', '8 food; others may be jealous'] };
const medic = (w, c) => alive(w).filter((o) => o !== c && o.dept === 'medical' && o.status === 'ok').sort((a, b) => a.psych.fatigue - b.psych.fatigue || skill(b, 'Empathy') - skill(a, 'Empathy'))[0];
// Why it cannot be done just now, or null.
export function whyNot(w, c, kind) {
  if (!c || c.status !== 'ok') return 'Not possible at the moment.'; if (w.t < (c.eased || 0)) return `Already helped today. Possible again at ${clock(c.eased)}.`;
  if (kind === 'leave') return c.low?.until > w.t ? 'They are off already.' : null; if (kind === 'treat') return w.res.food < 8 ? 'There is not enough food.' : null;
  return !medic(w, c) ? 'There is no medic to send.' : w.res.medical < 2 ? 'There is not enough medicine.' : null;
}
export function relieve(w, c, kind, say) {
  if (whyNot(w, c, kind)) return false; const team = alive(w).filter((o) => o !== c && o.dept === c.dept), ease = (n) => { c.psych.stress = Math.max(0, c.psych.stress - n); };
  if (kind === 'leave') { c.low = { until: w.t + DAY, why: 'On leave' }; think(w, c, 'Given a day off', 8, 48); ease(10); say(`${c.name} has been given a day off.`, team.length ? `${DEPARTMENTS[c.dept].name} will have to cover.` : 'Nobody is covering for them.'); }
  else if (kind === 'treat') { use(w, 'food', 8); think(w, c, 'Something special to eat', 8, 36); c.same = 0; ease(9); for (const o of team) if (o.drives.greed > 0.45) think(w, o, 'Others get treated better', -5, 30); say(`${c.name} has been sent something from your own table.`, 'It cost 8 food, and it was noticed.'); }
  else { const m = medic(w, c); use(w, 'medical', 2); ease(8 + skill(m, 'Empathy') * 0.6); m.psych.stress = Math.min(100, m.psych.stress + 6); m.psych.fatigue = Math.min(100, m.psych.fatigue + 8); think(w, c, `Talked it over with ${m.name}`, 6, 48); say(`${m.name} has sat down with ${c.name}.`, 'It cost 2 medicine, and some of their own patience.'); }
  c.eased = w.t + DAY; return true;
}
