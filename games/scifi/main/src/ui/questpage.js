// The Quests page: what is under way, what has been offered, and what has come of the rest.
// HTML only; everything it shows is worked out in sim/quests.js.
import { QUEST_KINDS, BOONS } from '../data/quests.js?v=69adc47630';
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { RARITIES } from '../data/ranks.js?v=69adc47630';
import { ROOM } from '../sim/map.js?v=69adc47630';
import { COMPONENTS } from '../data/materials.js?v=69adc47630';
import { underway, offers, finished, waiting, dataOf, stepOf, need, choices, owed, load, price, resName, words, giver, isUrgent, isStory, byItself, canDrop, STORIES, room, flightOut, chartOf, HOLDS, UNTIL, MOST } from '../sim/quests.js?v=69adc47630';
import { status, chartName } from '../sim/missions.js?v=69adc47630';
import { cap, clock, dayOf } from '../sim/util.js?v=69adc47630';
import { tabbed } from './tabs.js?v=69adc47630';
import { building, canBegin, wholeDone } from '../sim/androids.js?v=69adc47630';
import { esc, tip, link } from './tips.js?v=69adc47630';
import { tripBox, chip } from './spacepage.js?v=69adc47630';
import { STAR_SYSTEM, SYSTEMS, systemOf, placesIn, lightYears } from '../data/starsystem.js?v=69adc47630';
import { scanPart } from '../sim/scans.js?v=69adc47630';
import { starCalled } from './names.js?v=69adc47630';
import { isKnown } from '../sim/probes.js?v=69adc47630';
import { mark } from './icons.js?v=69adc47630';
import { faceURL } from './sprites.js?v=69adc47630';

export const chances = (p) => (p >= 1 ? 'Certain to work' : p >= 0.8 ? 'Very likely to work' : p >= 0.62 ? 'Likely to work' : p >= 0.42 ? 'Could go either way' : 'A long shot');
const ship = (html) => html.replace(/\*([^*]+)\*/g, '<i>$1</i>'); // the names of ships
const prose = (w, q, s) => ship(link(w, words(w, q, s)));
const list = (o) => Object.entries(o).map(([k, n]) => `${Math.round(n)} ${resName(k)}`).join(', ');
const left = (w, t) => { const h = Math.max(0, Math.round((t - w.t) / 60)); return h < 36 ? `${h} ${h === 1 ? 'hour' : 'hours'}` : `${Math.round(h / 24)} days`; };
const kindOf = (q) => QUEST_KINDS[dataOf(q).kind], cmd = (q, act, more = {}) => `data-a='cmd:quest:${JSON.stringify({ id: q.id, act, ...more })}'`;
const rank = (q) => { const g = dataOf(q).guest; return g ? `<span class="rank" style="--c:${RARITIES[g.rarity].color}">${tip('term:Rarity', `${RARITIES[g.rarity].name} ${OCCUPATIONS[g.occ].name.toLowerCase()}`)}</span>` : ''; };
const from = (w, q) => { const c = giver(w, q); return c ? c.name : ship(esc(dataOf(q).from)); };
const meter = (k, colour = 'var(--teal)') => `<i class="meter" style="--v:${Math.max(0, Math.min(100, k * 100)).toFixed(0)};--c:${colour}"></i>`;

// How far along the present step is, 0 to 1, and how to say it.
function along(w, q) {
  const s = stepOf(q), n = need(s);
  if (s.t === 'work') return [q.n / n, `${Math.floor(q.n / n * 100)}% done`];
  if (s.t === 'fly') { const f = flightOut(w, q); return [q.n / n, `${n > 1 ? `${q.n} of ${n} flights home. ` : ''}${f ? `${status(w, f)}` : 'Nobody is on the way there'}`]; }
  if (s.t === 'give') { const p = price(s.res), o = owed(q, s), all = Object.values(p).reduce((a, b) => a + b, 0), to = Object.values(o).reduce((a, b) => a + b, 0); return [1 - to / all, `${Math.round((1 - to / all) * 100)}% handed over`]; }
  if (s.t === 'hold') return [q.n / n, `${Math.floor(q.n)} of ${n} hours. ${HOLDS[s.what].ok(w) ? 'Going well' : 'Not counting at the moment'}`];
  if (s.t === 'wait') return [q.n / n, `${Math.max(1, Math.ceil(n - q.n))} hours to go`];
  if (s.t === 'look') return [scanPart(w, s.star), w.scan.on === s.star ? `${Math.round(scanPart(w, s.star) * 100)}% seen` : 'The telescope is not on it'];
  if (s.t === 'until') return UNTIL[s.what].now(w);
  if (s.t === 'be') return [null, goingTo(w, s) ? 'On the way' : 'The ship is somewhere else'];
  return [null, 'You have to choose'];
}
const goingTo = (w, s) => (s.at ? (w.orbit.going?.to || w.orbit.wait?.to) === s.at : (w.jump?.to || w.spool?.to) === s.star);
const asks = (w, q) => { const s = stepOf(q); return (s.t === 'look' && w.scan.on !== s.star) || (s.t === 'be' && !goingTo(w, s)) || s.t === 'choose' || (s.t === 'fly' && !flightOut(w, q)) || (s.t === 'give' && !q.auto && w.t >= q.next); }; // it is waiting for you
export const pressing = (w) => underway(w).filter((q) => isUrgent(q) && asks(w, q));

const soon = (w, q) => (q.until && q.until - w.t < 2 * 1440);
function row(w, q) {
  const d = dataOf(q), s = stepOf(q), hot = isUrgent(q) ? ' red' : asks(w, q) ? '' : ' quiet';
  if (q.state === 'offered') return `<button class="row matter-row quest" data-k="q${q.id}" data-a="quest:${q.id}"><div><b>${ship(esc(d.title))}</b>${q.seen ? '' : ' <span class="new">New</span>'}<em>${d.guest ? `<span class="rank" style="--c:${RARITIES[d.guest.rarity].color}">${RARITIES[d.guest.rarity].name}</span> ` : ''}${kindOf(q)}, from ${from(w, q)}. ${ship(esc(d.reward))}</em></div></button>`;
  const [k, text] = along(w, q);
  return `<button class="row matter-row quest${hot}" data-k="q${q.id}" data-a="quest:${q.id}"><div><b>${ship(esc(d.title))}</b><em>${ship(esc(s.name))}. ${esc(text)}.</em>${k == null ? '' : meter(k, isUrgent(q) ? 'var(--coral)' : undefined)}</div>${q.until ? `<span class="${soon(w, q) ? 'warn' : ''}">${left(w, q.until)}</span>` : ''}</button>`;
}
// Only for the list of alerts.
export const urgentRows = (w) => underway(w).filter(isUrgent).map((q) => row(w, q));

export function questsView(w, id, dropping) {
  const q = id != null && w.quests.find((x) => x.id === id); if (q) return page(w, q, dropping);
  const all = underway(w).sort((a, b) => isUrgent(b) - isUrgent(a) || asks(w, b) - asks(w, a) || a.t - b.t), off = offers(w).slice().reverse(), old = finished(w).slice().reverse();
  const layer = (k) => all.filter((x) => dataOf(x).kind === k), on = all.filter((x) => !byItself(x)), dire = layer('urgent'), odd = layer('anomaly');
  // Building an android is as long as any quest, so it is listed with them.
  const bench = building(w) ? `<button class="row matter-row quest" data-a="roomtab:androids/project"><div><b>An android</b><em>On the bench in the ${esc(ROOM.androids.name)}. ${Math.round(wholeDone(w) * 100)}% done.</em>${meter(wholeDone(w) * 100)}</div></button>` : '';
  const past = old.filter((x) => !isStory(x));
  return tabbed('quests', [['now', 'Under way', () => `<p class="sub">${tip('term:Quest', 'How quests work')}</p>
  ${dire.length ? `<h3 class="warn">${tip('term:Emergency', 'Emergencies')}</h3>${dire.map((x) => row(w, x)).join('')}` : ''}
  ${odd.length ? `<h3>${tip('term:Anomaly', 'Something odd')}</h3>${odd.map((x) => row(w, x)).join('')}` : ''}
  ${on.length || bench ? `<h3>Chosen</h3>${on.map((x) => row(w, x)).join('')}${bench}` : ''}${all.filter(isStory).length ? `<h3>The main story</h3>${all.filter(isStory).map((x) => row(w, x)).join('')}` : ''}${all.length || bench ? '' : '<p>Nothing yet. There is no hurry.</p>'}`, dire.some((q) => asks(w, q)) ? 'red' : all.some((q) => asks(w, q)) ? 'yellow' : ''],
  ['offers', 'Offered', () => `${off.map((x) => row(w, x)).join('') || `<p>Nobody has anything to suggest ${w.t < 360 + 2 * 1440 ? 'yet. They are letting you settle in.' : 'just now. Something new comes up every couple of days.'}</p>`}${room(w) < 1 && off.length ? `<p class="sub">${MOST} are under way, which is as many as the ship can manage. Finish one, or give one up.</p>` : ''}${canBegin(w) ? `<h3>Whenever you like</h3><button class="row matter-row quest" data-a="roomtab:androids/project"><div><b>Build an android</b><em>A long project for the roboticists, and a worker who never sleeps.</em></div></button>` : ''}`, off.some((q) => !q.seen) ? 'yellow' : ''],
  ['story', 'Main story', () => `<h3>${tip('term:Main story', 'The main story')}</h3>${STORIES().map((d) => chapter(w, d)).join('')}`],
  (w.boons.length || past.length) && ['done', 'Finished', () => `${w.boons.length ? `<h3>${tip('term:Lasting benefit', 'Won for good')}</h3>${w.boons.map((b) => `<div class="row"><div><b>${esc(BOONS[b.id].name)}</b><em>${esc(BOONS[b.id].text)} Since day ${dayOf(b.t)}.</em></div></div>`).join('')}` : ''}
  ${past.length ? `<h3>Finished</h3>${past.map((x) => `<button class="row" data-k="q${x.id}" data-a="quest:${x.id}"><div>${ship(esc(dataOf(x).title))}<em>${outcome(x)}. Day ${dayOf(x.closed)}.</em></div></button>`).join('')}` : ''}`]], 'inner');
}
// One part of the main story: under way, finished, or still to come.
function chapter(w, d) {
  const q = w.quests.find((x) => x.kind === d.id); if (q?.state === 'on') return row(w, q);
  if (q) return `<button class="row matter-row quest quiet" data-k="q${q.id}" data-a="quest:${q.id}"><div><b>${ship(esc(d.title))}</b><em>${ship(esc(BOONS[d.ends[q.end].gain.boon].text))}</em></div><span class="ok">Done</span></button>`;
  const after = (d.after || []).filter((k) => !w.told[k]).map((k) => STORIES().find((x) => x.id === k).chapter.toLowerCase().replace(/^the /, ''));
  return `<div class="row matter-row quest locked"><div><b>${esc(d.chapter)}</b><em>${after.length ? `Waits for the ${esc(after.join(', the ').replace(/, the ([^,]*)$/, ' and the $1'))}.` : 'Somebody is about to bring this up.'}</em></div></div>`;
}
const outcome = (q) => (q.end === 'dropped' ? 'Given up' : q.end === 'late' ? 'Ran out of time' : q.good ? 'Done' : q.good === false ? 'Failed' : 'Over');

function page(w, q, dropping) {
  const d = dataOf(q), who = giver(w, q), back = '<div class="crumbs"><button data-a="quest:">All quests</button></div>';
  const top = `${back}<h1>${ship(esc(d.title))}</h1>${rank(q)}<p class="sub">${kindOf(q)}, from ${from(w, q)}${q.state === 'on' ? `. Begun on day ${dayOf(q.t)}` : ''}${q.state === 'on' && q.until ? `. <span class="${soon(w, q) || isUrgent(q) ? 'warn' : ''}">${left(w, q.until)} left, until ${clock(q.until - q.until % 2)} on day ${dayOf(q.until)}</span>` : ''}</p>`;
  const about = `${who && who.status !== 'dead' ? `<button class="row live" data-a="crew:${who.id}"><img class="face" width="12" height="16" alt="" src="${faceURL(who)}"><div>${esc(who.name)}<em>${esc(OCCUPATIONS[who.occ].name)}</em></div></button>` : ''}<p class="quote">${prose(w, q, d.text)}</p>`;
  const terms = `<div class="facts"><div><span>What it may bring</span><span>${ship(esc(d.reward))}</span></div>${d.stakes ? `<div><span>If it is not done</span><span class="warn">${esc(d.stakes)}</span></div>` : ''}<div><span>How long</span><span>${esc(d.takes)}${d.days ? ` ${d.days} days allowed.` : ' No time limit.'}</span></div></div>`;
  if (q.state === 'offered') return `${top}${about}${terms}<h3>First</h3><p><b>${ship(esc(stepOf(q).name))}.</b> ${prose(w, q, stepOf(q).say)}</p>
  <div class="pair"><button class="go" ${cmd(q, 'accept')}${room(w) > 0 ? '' : ' disabled'}>Take it on</button><button ${cmd(q, 'decline')}>Turn it down</button></div>${room(w) > 0 ? '' : `<p class="warn">${MOST} are under way already. Finish one, or give one up.</p>`}<p class="sub">It will stay on the board until day ${dayOf(q.until)}.</p>`;
  const past = q.log.length ? `<h3>So far</h3>${q.log.slice().reverse().map((x) => `<article class="card"><b>${ship(esc(x.name))}</b> <span class="sub">Day ${dayOf(x.t)}, ${clock(x.t)}</span>${x.text ? `<p>${ship(link(w, x.text))}</p>` : ''}${gains(x.got)}</article>`).join('')}` : '';
  if (q.state === 'done') return `${top}${about}<h3 class="${q.good === false ? 'warn' : ''}">${outcome(q)}, on day ${dayOf(q.closed)}</h3>${d.ends[q.end] ? `<p class="quote">${prose(w, q, d.ends[q.end].text)}</p>` : '<p>You gave this one up.</p>'}${gains(q.gained)}${past}`;
  return `${top}${now(w, q)}${past}<h3>What this is</h3>${about}${terms}${!canDrop(q) ? '' : dropping === q.id ? `<div class="pair"><button class="call" ${cmd(q, 'drop')}>Yes, give it up</button><button data-a="questdrop:">Keep going</button></div><p class="sub">Whatever has been handed over stays handed over.</p>` : `<button class="wide" data-a="questdrop:${q.id}">Give this up</button>`}`;
}
const gains = (l) => (l?.length ? `<ul class="got">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');

// The step it has come to, with everything that can be done about it in one place.
function now(w, q) {
  const s = stepOf(q), [k, text] = along(w, q); let act = '';
  if (s.t === 'choose') act = choices(w, q).map((o) => { const c = o.who != null && w.crew[o.who]; return `<button class="option" ${cmd(q, 'choose', { i: o.i })}${o.why ? ' disabled' : ''}><b>${ship(esc(o.label))}</b>${c ? `<span>${esc(c.name)}, ${esc(OCCUPATIONS[c.occ].name.toLowerCase())}. ${esc(o.skill)} ${Math.round(o.level)} of 20.</span>` : ''}<span class="sub">${o.odds != null ? chances(o.odds) + '. ' : ''}${ship(esc(o.hint))}${Object.keys(o.cost).length ? ` Costs ${list(o.cost)}.` : ''}</span>${o.why ? `<span class="warn">${esc(o.why)}</span>` : ''}</button>`; }).join('');
  else if (s.t === 'fly') act = `${flightOut(w, q) ? '<p class="ok">A flight is out. This step is finished when it is home.</p>' : '<p>Any flight there will do, including one that goes regularly.</p>'}${systemOf(s.site) === STAR_SYSTEM ? '' : `<p class="warn">That is round another star. The whole ship has to go there first.</p><button class="wide" data-a="spaceview:cluster">Show the nearest stars</button>`}<button class="wide" data-a="body:${s.site}">Show ${esc(chartOf(s))}, on the star map</button>${tripBox(w, s.site, null, false)}`;
  else if (s.t === 'until') { const [a, label] = UNTIL[s.what].go(w); act = `<button class="wide go" data-a="${a}">${label}</button>`; }
  else if (s.t === 'look') act = `<button class="wide go" data-a="star:${s.star}">${w.scan.on === s.star ? 'See how it is going' : 'Show it, among the nearest stars'}</button>`;
  else if (s.t === 'be') { const far = s.star || systemOf(s.at).id; act = far !== w.system ? `<p>${s.at ? 'That is round another star. ' : ''}${esc(cap(starCalled(SYSTEMS[far])))} is ${lightYears(w.system, far).toFixed(1)} light years away.</p><button class="wide go" data-a="star:${far}">Show it, among the nearest stars</button>` : `<button class="wide go" data-a="body:${s.at}">Show ${esc(chartName(s.at))}, on the star map</button>`; }
  else if (s.t === 'survey') act = `<div class="orbs">${placesIn().map((b) => `<button data-a="body:${b.id}" aria-label="${esc(b.name)}${isKnown(w, b.id) ? ', looked at' : ''}" class="${isKnown(w, b.id) ? 'seen' : ''}">${chip(b)}${isKnown(w, b.id) ? mark('tick') : ''}</button>`).join('')}</div><button class="wide" data-a="roomtab:hangar/probes">Send probes</button>`;
  else if (s.t === 'work') {
    const t = w.tasks[`quest:q${q.id}`], at = w.crew.filter((c) => c.act?.taskKey === `quest:q${q.id}`);
    act = `<div class="field"><span>How hard to push</span></div><div class="tabs">${['Not now', 'When there is time', 'As a priority'].map((n, i) => `<button ${cmd(q, 'push', { level: i })} aria-pressed="${q.push === i}">${n}</button>`).join('')}</div><p class="sub">${['Nobody will work on it.', 'It fits in round the usual work, and may take several days.', 'Up to two people at a time will leave other work for it.'][q.push]}</p>
    ${at.map((c) => `<button class="row live" data-a="crew:${c.id}"><img class="face" width="12" height="16" alt="" src="${faceURL(c)}"><div>${esc(c.name)}<em>${c.act.phase === 'do' ? 'Working on it now' : 'On the way there'}</em></div></button>`).join('') || (t && q.push ? '<p class="sub">Nobody is working on it at the moment.</p>' : '')}<button class="wide" data-a="room:${s.room}">Show ${/^(Water|Waste|Food P|Maint|Crew Q)/.test(ROOM[s.room].name) ? '' : 'the '}${esc(ROOM[s.room].name)}</button>`;
  } else if (s.t === 'give') {
    const o = owed(q, s), p = price(s.res), l = load(w, q, s), wait = w.t < q.next, any = Object.keys(l).length;
    act = `<div class="facts">${Object.keys(p).map((r) => `<div><span>${esc(cap(resName(r)))}</span><span>${Math.round(p[r] - o[r])} of ${p[r]}. ${Math.round(w.res[r])} in store</span></div>`).join('')}</div><div class="pair"><button class="go" ${cmd(q, 'give')}${wait || !any ? ' disabled' : ''}>${wait ? `Next load at ${clock(q.next)}` : any ? `Send a load: ${list(l)}` : 'There is nothing to send'}</button></div><button class="wide" ${cmd(q, 'auto')} aria-pressed="${!!q.auto}">${q.auto ? 'Sending loads by themselves' : 'Send loads by themselves'}</button><p class="sub">It goes in five loads, half a day apart. Loads that go by themselves stop when the stores are low.</p>${Object.keys(o).some((r) => COMPONENTS[r] && o[r] > w.res[r]) ? '<p class="sub">The workshop can make more of these. Choose how many to keep, under Stores.</p><button class="wide" data-a="tab:command/stores">Open Stores</button>' : ''}`;
  } else if (s.t === 'hold') act = `<p class="${HOLDS[s.what].ok(w) ? 'ok' : 'warn'}">${esc(HOLDS[s.what].now(w))}</p><p class="sub">Hours count whenever this is true, and do not have to be in a row.</p>`;
  return `<section class="now step"><span class="sub">The next step</span><h2>${ship(esc(s.name))}</h2><p>${prose(w, q, s.say)}</p>${k == null ? '' : `${meter(k)}<p class="sub">${esc(text)}.</p>`}${act}</section>`;
}
// Whether any of them wants a word from you, for the buttons.
export const questTone = (w) => (pressing(w).length ? 'red' : waiting(w).length ? 'yellow' : '');
// For the star map and its pages.
export const wantedBox = (w, l) => l.map((q) => `<button class="option quest" data-a="quest:${q.id}"><b>${ship(esc(stepOf(q).name))}</b><span>Wanted for a quest: ${ship(esc(dataOf(q).title))}</span></button>`).join('');
