// Everything that the commander has asked for, in one list: see sim/jobs.js. The small button at the top of
// the screen says how many are done; this is what it opens. HTML only; no state lives here.
import { jobList, jobTitle, jobState, away } from '../sim/jobstate.js?v=69adc47630';
import { tallyOf, openJobs } from '../sim/jobs.js?v=69adc47630';
import { canCallOff } from '../sim/commands.js?v=69adc47630';
import { clock, dayOf } from '../sim/util.js?v=69adc47630';
import { esc, tip } from './tips.js?v=69adc47630';
import { linked } from './links.js?v=69adc47630';
import { icon, mark } from './icons.js?v=69adc47630';
import { faceURL } from './sprites.js?v=69adc47630';
import { cmd } from './tradepage.js?v=69adc47630';

const PIC = (j) => (j.item && j.kind !== 'gear' ? icon(j.item) : j.kind === 'gear' ? icon('gear') : mark({ attend: j.sort === 'fix' ? 'wrench' : 'eye', flight: 'nav-ship', orbit: 'orbit', jump: 'ship', restore: 'pin', trace: 'signal', dig: 'spade' }[j.kind] || 'once'));
export const taskButton = (w) => { const t = tallyOf(w); return `${mark(t.all && t.done === t.all ? 'tick' : 'list')}${t.all ? `<b>${t.done}/${t.all}</b>` : ''}`; };
export const taskLabel = (w) => { const t = tallyOf(w); return t.all ? `Your tasks: ${t.done} of ${t.all} done` : 'Your tasks: none'; };
// Where a task is, as something that a button can do.
export const goTo = ({ at }) => (at.equip != null ? `equip:${at.equip}` : at.craft != null ? `craft:${at.craft}` : at.flying != null ? `body:craft:${at.flying}` : at.star ? `star:${at.star}` : at.site ? `${at.ruins ? 'ruins' : 'body'}:${at.site}` : at.wing ? `wing:${at.wing}` : `room:${at.room}`);

// What a task is made up of. Any line can be crossed out, with the button or by sliding it off the side, and put back.
const opened = new Set(); export const fold = (id) => (opened.has(id) ? opened.delete(id) : opened.add(id)); // they start out folded up
export const foldRows = (w, id, ref, lines) => { const n = lines.filter((x) => x.state !== 'off' && x.state !== 'done').length, is = opened.has(id); return `<button class="fold" data-a="fold:${id}" aria-expanded="${is}">${is ? 'Fold up' : n ? `${n} ${n === 1 ? 'thing' : 'things'} to do` : 'What was done'}</button>${is ? stepRows(w, ref, lines) : ''}`; };
const SAY = { done: 'Done', off: 'Not wanted', busy: 'Being done', going: 'On the way', stuck: 'No parts', wait: '' };
export function stepRows(w, ref, lines) {
  const l = [...lines.filter((x) => x.state !== 'off'), ...lines.filter((x) => x.state === 'off')];
  return `<div class="chores">${l.map((x) => { const args = { ref, k: x.k }, over = x.state === 'done' || x.state === 'off', say = [x.note, over || x.level == null || /^Repair/.test(x.note || '') ? '' : `At ${x.level}%`, x.lack ? `Nobody aboard is a ${x.lack}` : SAY[x.state]].filter(Boolean).join('. '); return `<div class="chore is-${x.state}${x.sort ? ` of-${x.sort}` : ''}" data-k="s${ref}${x.k}"${over ? '' : ` data-strike='${JSON.stringify(args)}'`}><button class="plain" data-a="${x.equip != null ? `equip:${x.equip}` : 'none'}"><span>${esc(x.name)}</span>${say ? `<em>${esc(say)}</em>` : ''}</button>${over ? '' : `<i class="meter" style="--v:${Math.round(x.part * 100)};--c:${x.state === 'stuck' ? 'var(--gold)' : 'var(--teal)'}"></i>`}${x.state === 'done' ? mark('tick') : `<button class="off" ${cmd('strike', args)} aria-label="${x.state === 'off' ? 'Put back' : 'Cross out'}: ${esc(x.name)}">${x.state === 'off' ? '↩' : '✕'}</button>`}</div>`; }).join('')}</div>`;
}

// `at`: its place in the list, counting from the top, for whatever can be moved up and down it.
function row(w, x, at = null) {
  const { j, title, state, text, short, who, part, lines } = x, over = !!j.end;
  return `<div class="job is-${state}${j.sort ? ` of-${j.sort}` : ''}${at != null ? ' movable' : ''}" data-k="j${j.id}"${at != null ? ` data-at="${at}" data-id="${j.id}"` : ''}>${at != null ? `<button class="grip" data-a="none" aria-label="Move: ${esc(title)}. Drag it, or use the arrow keys">⠿</button>` : ''}<button class="go-to" data-a="job:${j.id}" aria-label="${esc(title)}. ${esc(text)} Show it on the map">${PIC(j)}<span><b>${esc(title)}</b><em>${short.length ? linked(text, short) : esc(text)}${over ? ` <span class="sub">Day ${dayOf(j.at)}, ${clock(j.at)}</span>` : ''}</em>${part != null && !over ? `<i class="meter" style="--v:${Math.round(part * 100)};--c:${state === 'stuck' ? 'var(--gold)' : 'var(--teal)'}"></i>` : ''}</span>${part != null && !over && part > 0 ? `<small class="pc">${Math.floor(part * 100)}%</small>` : ''}${who.length && !over ? `<span class="on-it">${who.slice(0, 3).map((id) => `<img class="face" width="12" height="16" alt="${esc(w.crew[id].name)}" src="${faceURL(w.crew[id])}">`).join('')}</span>` : over ? mark(state === 'done' ? 'tick' : 'cross') : ''}</button>${canCallOff(w, j) ? `<button class="off" ${cmd('giveUp', { id: j.id })} aria-label="Call off: ${esc(title)}">✕</button>` : ''}${lines.length && !over ? foldRows(w, j.id, j.ref, lines) : ''}</div>`;
}
export function jobsView(w) {
  const l = jobList(w), t = tallyOf(w), over = l.filter((x) => x.j.end), open = openJobs(w), gone = l.filter((x) => away(x.j)), mine = l.filter((x) => !x.j.end && !away(x.j)), many = mine.length > 1;
  return `<div class="head"><button data-a="jobs" class="back-in">‹ Back</button><h2>Your tasks</h2><b class="count">${t.all ? `${t.done}/${t.all}` : ''}</b></div>
  ${l.length ? `${mine.length ? `<h3>${tip('term:Task colours', many ? 'In this order' : 'To do')}</h3>${mine.map((x) => row(w, x, many ? open.indexOf(x.j) : null)).join('')}` : ''}${gone.length ? `<h3>On the way</h3>${gone.map((x) => row(w, x)).join('')}` : ''}${over.length ? `<button class="wide clear" ${cmd('tidy', {})}>Clear finished tasks</button><h3>Finished</h3>${over.map((x) => row(w, x)).join('')}` : ''}` : '<p class="sub">Nothing at the moment. Whatever you ask for turns up here: things to be made, machines to be repaired, flights, probes and projects. Work that comes round by itself does not.</p>'}
  ${l.some((x) => x.state === 'stuck') ? '<p class="sub">Whatever cannot be done yet, in yellow, is passed over, and looked at again every few minutes. A word that is underlined goes to where it is made.</p>' : ''}`;
}
// What to say when something has just been asked for, and when it is over.
export const asked = (w, j) => { const s = jobState(w, j); return { text: `${jobTitle(w, j)}. ${s.state === 'stuck' ? `${s.text}` : 'Added to your tasks.'}`, short: s.short, bad: s.state === 'stuck' }; };
export const ended = (w, j) => (j.end === 'done' ? { text: `Done: ${jobTitle(w, j)}.${j.note ? ` ${j.note}` : ''}`, good: true } : { text: `Not done: ${jobTitle(w, j)}. ${j.note}`, bad: true });
