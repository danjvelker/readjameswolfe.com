// How hard the voyage is. Chosen on the settings page, kept with the voyage, and changed at any time.
// Three sliders of five steps, with 2 in the middle, and whether quests may have a time limit.
import { clamp } from './util.js?v=6c415b09ab';

export const LEVELS = ['Very gentle', 'Gentle', 'Medium', 'Hard', 'Very hard'];
export const SLIDERS = {
  use: { name: 'Supplies used', low: 'Slower', high: 'Faster', note: 'How fast food, water, star fuel and the rest are used up.', by: [0.65, 0.82, 1, 1.18, 1.38] },
  woe: { name: 'Disasters', low: 'Fewer', high: 'More', note: 'How often machines fail, rocks hit the ship, people fall ill, and stores go missing.', by: [0.3, 0.6, 1, 1.45, 2] },
  nerves: { name: 'Tempers', low: 'Calmer', high: 'Shorter', note: 'How easily the crew are worn down.', by: [0.72, 0.87, 1, 1.1, 1.2] },
};
export const DEFAULTS = { use: 2, woe: 2, nerves: 2, timers: true };
export const tidySettings = (s = {}) => ({ ...Object.fromEntries(Object.keys(SLIDERS).map((k) => [k, Number.isFinite(+s?.[k]) ? clamp(Math.round(+s[k]), 0, 4) : 2])), timers: s?.timers !== false });
export const usage = (w) => SLIDERS.use.by[w.settings.use];
export const woe = (w) => SLIDERS.woe.by[w.settings.woe];
export const nerves = (w) => SLIDERS.nerves.by[w.settings.nerves];
