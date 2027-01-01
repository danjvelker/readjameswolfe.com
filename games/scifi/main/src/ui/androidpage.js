// The Robotics Laboratory: the android on the bench, the parts it wants, and the ones that are
// already walking about. HTML only.
import { PIECES, PACES, POSTS, NEEDS_SENSE, STAGES, CURES } from '../data/androids.js?v=da99e6ce42';
import { PRODUCTS, CHEMICALS } from '../data/products.js?v=da99e6ce42';
import { RES_NAMES, METALS, costText } from '../data/materials.js?v=da99e6ce42';
import { HANDS } from '../data/hands.js?v=da99e6ce42';
import { WORK } from '../data/work.js?v=da99e6ce42';
import { ROOM } from '../sim/map.js?v=da99e6ce42';
import { building, canBegin, isDone, isReady, partDone, missing, wholeDone, shortfall, stageOf, isLoose, canDo, SCARCE } from '../sim/androids.js?v=da99e6ce42';
import { placeOf } from '../sim/queue.js?v=da99e6ce42';
import { roomFor, handsOf, doingNow } from '../sim/hands.js?v=da99e6ce42';
import { alive, cap, dayOf, lower } from '../sim/util.js?v=da99e6ce42';
import { cmd, meter } from './tradepage.js?v=da99e6ce42';
import { esc, tip } from './tips.js?v=da99e6ce42';
import { icon } from './icons.js?v=da99e6ce42';

const KEYS = Object.keys(PIECES), EIGHT = KEYS.slice(0, 8), costs = costText, list = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
const at = (w, k) => alive(w).filter((c) => c.act?.taskKey === `assemble:${k}` && c.act.phase === 'do');
const DAYS = 'about two weeks as a priority, and well over a month otherwise';

// What is on the bench, one line for each piece.
export function projectTab(w) {
  const p = w.project;
  if (!building(w)) return canBegin(w) ? `<h3>${tip('term:Android', 'Build an android')}</h3><p>An android never sleeps, eats or sulks. It wants a charge every four days, and belongs to nobody’s culture. There is very little aboard that is more useful, or that takes as long to make.</p><p>It is made in eight pieces, out of ${tip('term:Precision parts', 'precision parts')} that come from half of the departments aboard, and out of titanium, silver and xenon that have to be found. Then it is put together, and woken. It takes ${DAYS}.</p><button class="wide go" ${cmd('project', { act: 'begin' })}>Begin an android</button><p class="sub">Nothing is lost if it has to wait.</p>` : `<p>There is an android in every cradle, and no room for another.</p>`;
  const done = EIGHT.filter((k) => isDone(w, k)).length, day = Math.floor((w.t - p.began) / 1440) + 1;
  const row = (k) => { const d = PIECES[k], short = missing(w, k), v = partDone(w, k), who = at(w, k); return `<details class="line" id="pc-${k}" data-k="pc-${k}"><summary><span><b>${esc(d.name)}</b><em>${isDone(w, k) ? '<span class="ok">Finished.</span>' : who.length ? `${esc(who.map((c) => c.name).join(' and '))} ${who.length === 1 ? 'is' : 'are'} at it now.` : !isReady(w, k) ? 'Waits for the pieces before it.' : short.length ? `<span class="wait">Waiting for ${esc(list(short.map((x) => RES_NAMES[x])))}.</span>` : v ? 'Begun.' : 'Everything for it is here.'}</em></span><span>${isDone(w, k) ? '✓' : `${Math.round(v * 100)}%`}</span></summary>${isDone(w, k) ? '' : meter(v * 100)}<p class="sub">${esc(d.note)}</p><p class="sub">${p.pieces[k] ? 'Took' : 'Takes'} ${esc(costs(d.of))}.${p.pieces[k]?.by.length ? ` Made by ${esc(p.pieces[k].by.join(', '))}.` : ''}</p></details>`; };
  return `<h3>The android</h3><p>${done} of 8 pieces are finished. It has been on the bench for ${day} ${day === 1 ? 'day' : 'days'}.</p>${meter(wholeDone(w) * 100, 'var(--gold)')}
  <div class="tabs">${PACES.map((n, i) => `<button id="pace-${i}" ${cmd('project', { act: 'pace', level: i })} aria-pressed="${p.pace === i}">${n}</button>`).join('')}</div><p class="sub">${['Nobody will work on it.', 'It fits in round the usual work. Over a month, probably.', 'The roboticists leave other work for it, and precision parts are made sooner. About two weeks, if nothing runs out.'][p.pace]}</p>
  ${KEYS.map(row).join('')}`;
}
export const projectTone = (w) => (building(w) && w.project.pace && !KEYS.some((k) => isReady(w, k) && !missing(w, k).length) ? 'yellow' : '');

// Everything it still needs, down to the metals.
export function partsTab(w) {
  const s = shortfall(w), p = w.project, line = (k, x) => { const made = PRODUCTS[k], o = w.extra.filter((y) => y.item === k).reduce((n, y) => n + y.left, 0), short = x.short > 0.01; return `<button class="row" data-a="${made ? `roomtab:${placeOf(k)}/${made.fine ? 'uses' : 'queue'}` : `chart:${k}`}">${icon(k)}<div><b>${esc(cap(RES_NAMES[k]))}</b><em>${made ? `Made in the ${esc(ROOM[placeOf(k)].name)}.${o ? ` ${Math.ceil(o)} being made.` : ''}` : esc((METALS[k] || CHEMICALS[k])?.from || '')}</em></div><span class="${short ? 'warn' : 'ok'}">${Math.floor(w.res[k])} of ${Math.ceil(x.need - 0.01)}</span></button>`; };
  const l = Object.entries(s).filter(([, x]) => x.need > 0.01), fine = l.filter(([k]) => PRODUCTS[k]?.fine), other = l.filter(([k]) => PRODUCTS[k] && !PRODUCTS[k].fine), raw = l.filter(([k]) => SCARCE.includes(k));
  if (!building(w)) return '<p>Nothing is being built.</p>'; if (!l.length) return '<p class="ok">It has everything that it needs.</p>';
  return `<p class="sub">What is in store, against what the unfinished pieces still want.</p><button class="wide" id="pr-auto" ${cmd('project', { act: 'auto' })} aria-pressed="${p.auto}">${p.auto ? 'Parts are ordered as they are needed' : 'Order parts as they are needed'}</button>${p.auto ? '' : `<button class="wide" id="pr-order" ${cmd('project', { act: 'order' })}>Order what is missing, once</button>`}
  ${fine.length ? `<h3>${tip('term:Precision parts', 'Precision parts')}</h3>${fine.map((x) => line(...x)).join('')}` : ''}${raw.length ? `<h3>Rare materials</h3><p class="sub">These have to be found. A flight or a trader is the way to get them.</p>${raw.map((x) => line(...x)).join('')}<div class="pair"><button data-a="body:list">Open the star map</button><button data-a="tab:command/trade">See who is passing</button></div>` : ''}${other.length ? `<h3>Ordinary parts</h3>${other.map((x) => line(...x)).join('')}` : ''}`;
}
export const dropBox = (w, sure) => (!building(w) ? '' : sure ? `<div class="pair"><button class="call" ${cmd('project', { act: 'drop' })}>Yes, put it away</button><button data-a="pick:drop/no">Keep going</button></div><p class="sub">The finished pieces are lost. Half of what is in the others can be saved.</p>` : '<button class="wide" data-a="pick:drop/yes">Give up on this android</button>');

// --- the ones that are finished ------------------------------------------------------------------------
export const handRow = (w, h) => `<button class="row live" data-k="h${h.id}" data-a="hand:${h.id}"><div>${esc(h.name)}<em>${h.mad && !h.off ? `<span class="warn">${esc(STAGES[stageOf(h)].name)}.</span> ` : ''}${esc(doingNow(h))}</em></div><span class="${h.cond < 35 ? 'warn' : ''}">${Math.round(h.cond)}%</span></button>`;
export function androidsTab(w) {
  const l = handsOf(w, 'android'); return `<h3>Androids: ${l.length} of ${roomFor('android')}</h3>${l.map((h) => handRow(w, h)).join('') || '<p class="sub">None yet.</p>'}<p class="sub">${esc(HANDS.android.note)}</p>`;
}
export const androidTone = (w) => { const s = Math.max(-1, ...w.hands.filter((h) => !h.off).map(stageOf)); return s === 2 ? 'red' : s >= 0 ? 'yellow' : ''; };
// The part of its page that is only for androids.
export function androidBox(w, h, bar, part) {
  const mad = h.mad && stageOf(h), loose = isLoose(h), learns = Object.entries(NEEDS_SENSE).filter(([k]) => !canDo(h, k)).sort((a, b) => a[1] - b[1]).slice(0, 3);
  const cure = (k) => { const on = (k === 'rest' && h.care) || (k === 'off' && h.off); return `<button class="option" id="cure-${k}" ${cmd('hand', { id: h.id, act: k })} aria-pressed="${on}"><b>${esc(on ? { rest: 'Let it out again', off: 'Switch it on again' }[k] : CURES[k].name)}</b><span class="sub">${esc(on ? (k === 'rest' ? 'It is being kept home at present.' : 'It is switched off at present.') : CURES[k].hint)}</span></button>`; };
  const warn = h.mad ? `<article class="matter ${loose ? 'red' : 'yellow'}"><h2>${esc(STAGES[mad].name)}</h2><p>${esc(STAGES[mad].note)}</p>${bar('How far gone', h.mad.level, mad ? 'var(--coral)' : 'var(--gold)')}${loose ? '<p>Security are going after it. Nothing can be said to it until it has been stopped.</p>' : cure('rest') + cure('wipe') + cure('off')}</article>` : '';
  if (part === 'warning') return warn;
  return `  <div class="field"><label for="hd-post">What it looks after</label><select id="hd-post" data-c="hand" data-args='${JSON.stringify({ id: h.id, act: 'post' })}' data-k="post">${Object.entries(POSTS).map(([k, d]) => `<option value="${k}"${h.post === k ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>
  ${learns.length ? `<p class="sub">Still to learn: ${learns.map(([k, n]) => `${esc(lower(WORK[k].label))} (${n}% sense)`).join(', ')}.</p>` : '<p class="sub">It can be trusted with anything that does not need a person.</p>'}${h.mad ? '' : cure('off')}`;
}
