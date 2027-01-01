// Rows of tabs that slide sideways, so that a long page can be several short ones. Which tab is
// showing is remembered here, for each row, until the page is reloaded; main.js calls `pick`.
import { esc } from './tips.js?v=69adc47630';

export const picks = {};
export const pick = (row, key) => { picks[row] = key; };
// What a button is trying to say: red wants somebody now, yellow can wait, and most say nothing.
export const TONES = { red: 'tone-red', yellow: 'tone-yellow' };
export const toned = (t) => (TONES[t] ? ` class="${TONES[t]}"` : '');
export const spoken = (t) => ({ red: ', wants attention now', yellow: ', worth a look' })[t] || '';
export const worst = (...l) => (l.includes('red') ? 'red' : l.includes('yellow') ? 'yellow' : '');

// `list`: [[key, label, () => html, tone, hidden], …], with gaps allowed. A hidden one is opened by some other button. Only the tab that is showing is worked out.
export const shownOf = (row, list) => { const l = list.filter(Boolean); return (l.find(([k]) => k === picks[row]) || l[0])[0]; };
export function tabbed(row, list, cls = '') {
  const l = list.filter(Boolean), on = shownOf(row, l), [, , html] = l.find(([k]) => k === on); if (l.length < 2) return html();
  return `<div class="tabs scrolls ${cls}" role="group">${l.filter((x) => !x[4]).map(([k, n, , tone]) => `<button id="tb-${row}-${k}" data-a="pick:${row}/${k}"${toned(tone)} aria-pressed="${k === on}"${spoken(tone) ? ` aria-label="${esc(n + spoken(tone))}"` : ''}>${esc(n)}</button>`).join('')}</div>${html()}`;
}
// Every page of a row, one after another. For tests, which want to read all of it.
export const allOf = (list) => list.filter(Boolean).map(([, , html]) => html()).join('');
