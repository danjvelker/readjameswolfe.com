// The outside of the ship: panels, radiators, dishes, masts, thrusters and plating. They wear
// like any other machine, but somebody has to put a suit on, leave by a hatch,
// and go along a line to reach them. What they are for is worked out here from their condition.
import { OUTSIDE, outdoors } from './map.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { clamp, chance, range, log, think } from './util.js?v=69adc47630';
import { hurt, equipName } from './systems.js?v=69adc47630';
import { duty } from './duties.js?v=69adc47630';
import { strong } from './boons.js?v=69adc47630';

export const isOut = (c) => c.status === 'ok' && c.act && outdoors(c.x, c.y);
export const outNow = (w) => w.crew.filter(isOut);
export const PACE = 8; // tiles in two minutes, on a line with a little gas to push with
// How well all of one kind are doing, 0 to 1, or more than that with upgrades. Anything above two thirds is as good as new.
export function soundness(w, type) {
  const l = OUTSIDE().filter((s) => s.type === type); if (!l.length) return 1;
  return l.reduce((n, s) => { const e = w.equip[s.id]; return n + (e.broken ? 0 : clamp(0.35 + e.cond / 100, 0, 1)); }, 0) / l.length * strong(w, type);
}
export const KINDS_OUT = ['solar', 'radiator', 'dish', 'mast', 'thruster', 'mainengine', 'plating'];
export const summary = (w) => KINDS_OUT.map((type) => { const l = OUTSIDE().filter((s) => s.type === type).map((s) => w.equip[s.id]); return { type, name: EQUIPMENT[type].name, n: l.length, broken: l.filter((e) => e.broken).length, level: Math.round(soundness(w, type) * 100), worst: l.slice().sort((a, b) => (b.broken - a.broken) || a.cond - b.cond)[0] }; });

const SIGHTS = ['the whole ship, with its lights on', 'their own breath, and nothing else', 'the Lantern coming up behind the hull', 'a glove going slowly past', 'somebody at a window, waving', 'how thin the walls are, from this side'];
// Somebody has finished a job out there.
export function cameBack(w, c, s) {
  c.needs.fulfillment = clamp(c.needs.fulfillment + 9, 0, 100); const bold = c.drives.curiosity > 0.55 || c.drives.caution < 0.4, i = Math.floor(range(w, 0, SIGHTS.length));
  think(w, c, bold ? `Was outside, and saw ${SIGHTS[i]}` : 'Was outside, with nothing underneath', bold ? 7 : -5, 20); c.psych.stress = clamp(c.psych.stress + (bold ? -6 : 5), 0, 100); if (bold) c.psych.boredom = Math.max(0, c.psych.boredom - 25);
  if (chance(w, 0.02 - 0.016 * duty(w, 'suits'))) { hurt(w, c, range(w, 6, 20), 'hurt when a line slipped, outside'); log(w, 'work', `${c.name} lost hold of the line by ${equipName(w, s.id)}, and drifted for eleven minutes before somebody noticed.`, { chars: [c.id], room: 'hangar', sev: 2, why: 'It is a long way down in every direction.' }); }
}
export const setOut = (w, c, s) => log(w, 'work', `${c.name} has gone outside to see to ${equipName(w, s.id)}.`, { chars: [c.id], room: 'hangar', key: 'eva' + c.id, cool: 240 });
