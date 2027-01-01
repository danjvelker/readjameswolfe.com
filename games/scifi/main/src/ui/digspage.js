// Xenoarchaeology, wherever it is seen: the Ruins tab of a planet, the Finds tab of the room, and the people
// who are out with spades. HTML only; what is true is worked out in sim/digs.js.
import { ANCIENTS, OLD_WORKS, PLACES, SCANS, STEPS, STEP_IDS, TRACES, TRACE_IDS, LIVED } from '../data/ancients.js?v=e953a77607';
import { OCCUPATIONS } from '../data/jobs.js?v=e953a77607';
import { LAB, TEAM, before, count, crewOf, digWhy, diggable, diggers, familiar, isOpen, isRead, knows, lacking, layerHours, leaning, legHours, lived, looksOf, meeting, met, nextUp, oddsOf, oddsWord, partyLeft, partyPart, partySays, progressOf, readable, ready, relicName, relicSays, scanHours, scanLeft, scanPart, scanWhy, scholars, siteName, siteOf, sitesAt, spent, suggest } from '../sim/digs.js?v=e953a77607';
import { done } from '../sim/restore.js?v=e953a77607';
import { placeName } from '../sim/missions.js?v=e953a77607';
import { bestProbe, probeHours } from '../sim/probes.js?v=e953a77607';
import { skill } from '../sim/crew.js?v=e953a77607';
import { chances } from './questpage.js?v=e953a77607';
import { esc, tip, link } from './tips.js?v=e953a77607';
import { mark } from './icons.js?v=e953a77607';
import { cmd } from './tradepage.js?v=e953a77607';
import { tabbed, picks } from './tabs.js?v=e953a77607';
import { faceURL } from './sprites.js?v=e953a77607';

const face = (c) => `<img class="face" width="12" height="16" alt="" src="${faceURL(c)}">`, lower = (s) => s.replace(/^The /, 'the '), small = (s) => s.charAt(0).toLowerCase() + s.slice(1), hours = (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`;
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`, band = (v, colour) => `<i class="meter" style="--v:${Math.round(v * 100)};--c:${colour || 'var(--teal)'}"></i>`;

// --- on a planet ------------------------------------------------------------------------------------------
// One line for the first page of a planet, once it is known that somebody was there.
export const ruinLine = (w, b) => { if (!diggable(b) || lived(w, b.id) !== 'yes') return ''; const n = sitesAt(w, b.id).length, here = w.digs.party?.at === b.id || w.digs.scan?.at === b.id; return `<button class="lived old" data-a="spacetab:ruins">${mark('spade')}<span>${here ? (w.digs.party?.at === b.id ? esc(partySays(w)) : 'The ground is being scanned') : n ? `${plural(n, 'place')} to dig` : 'Signs of habitation, from a long time ago'}</span></button>`; };

const scanBox = (w, id) => {
  const S = w.digs.scan, mine = S?.at === id, q = looksOf(w, id);
  const now = mine ? `<div class="stage"><b>${esc(SCANS[S.k].name)}</b><p class="sub">${esc(SCANS[S.k].say)}</p>${band(scanPart(w))}<p class="ok">${Math.round(scanPart(w) * 100)}%. ${hours(scanLeft(w))} to go.</p><button class="wide" ${cmd('dig', { act: 'stop' })}>Call it off</button></div>` : '';
  const all = SCANS.map((s, k) => scanWhy(w, id, k)), same = new Set(all).size === 1 ? all[0] : null;
  return `<h3>${tip('term:Ruin scan', 'Scan the ground')}</h3>${now || `<div class="three">${SCANS.map((s, k) => `<button class="tend" ${cmd('dig', { act: 'scan', at: id, k })}${all[k] ? ' disabled' : ''}>${mark(k > q.n ? 'lock' : ['sun', 'signal', 'bell'][k])}<span>${esc(s.short)}<br>${hours(scanHours(w, id, k))}</span></button>`).join('')}</div>${same ? `<p class="warn">${esc(same)}</p>` : `<p class="sub">${SCANS.map((s, k) => (all[k] ? '' : `${esc(s.short)}: ${small(oddsWord(oddsOf(w, id, k)))}.`)).filter(Boolean).slice(-2).join(' ')} ${q.n < 2 ? 'The next kind comes after this one.' : 'Any of them can be done again.'}</p>`}`}`;
};
const layers = (s) => `<span class="layers" role="img" aria-label="${s.left} of ${s.layers} layers left">${Array.from({ length: s.layers }, (_, i) => `<i class="${i < s.layers - s.left ? 'dug' : ''}"></i>`).join('')}</span>`;
// Who goes: everybody who could, with the likeliest already chosen. What is chosen is kept in the name of the button.
function partyPicker(w, s) {
  const [at, l] = (picks.dropparty || '').split(':'), who = at === String(s.id) ? (l || '').split('-').filter(Boolean).map(Number).filter((id) => w.crew[id]?.status === 'ok') : suggest(w), stay = picks.dropstay !== 'no', why = digWhy(w, s.id, who), key = (x) => `pick:dropparty/${s.id}:${x.join('-')}`;
  const list = diggers(w), on = list.filter((x) => who.includes(x.c.id)), rest = list.filter((x) => !who.includes(x.c.id) && !x.why).slice(0, 14), h = layerHours(w, who.length ? who : [list[0].c.id]), all = legHours(w, s.at) * 2 + h * (stay ? s.left : 1);
  const button = (x) => { const yes = who.includes(x.c.id); return `<button data-a="${key(yes ? who.filter((k) => k !== x.c.id) : [...who, x.c.id])}" aria-pressed="${yes}"${!yes && who.length >= TEAM ? ' disabled' : ''} aria-label="${esc(x.c.name)}, ${esc(OCCUPATIONS[x.c.occ].name.toLowerCase())}${x.lead ? ', can lead a dig' : ''}">${face(x.c)}<span>${esc(x.c.name.split(' ')[0])}</span>${x.lead ? '<em class="star">★</em>' : ''}</button>`; };
  return `<div class="stage picker"><b>Who goes?</b> <span class="sub">Two to ${TEAM}. Somebody with a ★ has to lead.</span><div class="faces">${[...on, ...rest].map(button).join('')}</div>
  ${s.left > 1 ? `<div class="tabs small"><button data-a="pick:dropstay/yes" aria-pressed="${stay}">Dig it right out</button><button data-a="pick:dropstay/no" aria-pressed="${!stay}">One layer only</button></div>` : ''}
  <button class="wide go" ${cmd('dig', { act: 'send', id: s.id, who, stay })}${why ? ' disabled' : ''}>Send them down</button><p class="${why ? 'warn' : 'sub'}">${esc(why || `Back in about ${hours(all)}. They take a small boat, and need nothing else.`)}</p></div>`;
}
export function partyBox(w) {
  const p = w.digs.party; if (!p) return ''; const m = meeting(w), l = crewOf(w);
  return `<div class="stage"><b>${esc(partySays(w))}</b><p class="sub">${esc(siteName(w, siteOf(w, p.site)))}, on ${esc(placeName(p.at))}.</p>${band(partyPart(w), m ? 'var(--gold)' : '')}<p class="sub">${m ? 'They are waiting to hear from you.' : `About ${hours(Math.max(1, Math.round(partyLeft(w))))} to go.`}${p.got.length ? ` ${plural(p.got.length, 'thing')} in the crate so far.` : ''}</p>
  <div class="faces">${l.map((c) => `<button data-a="crew:${c.id}" aria-label="${esc(c.name)}">${face(c)}<span>${esc(c.name.split(' ')[0])}</span></button>`).join('')}</div>${m ? meetBox(w, m) : `<div class="past">${p.log.slice(0, 3).map((x) => `<p class="sub">${link(w, x.text)}</p>`).join('')}</div>${p.phase === 'back' ? '' : `<button class="wide" ${cmd('dig', { act: 'recall' })}>Call them back</button>`}`}</div>`;
}
const meetBox = (w, m) => `<div class="scene t-odd"><h2>${esc(m.title)}</h2><p>${link(w, m.text)}</p>${m.picks.map((o) => `<button class="option" ${cmd('dig', { act: 'meet', i: o.i })}><b>${esc(o.label)}</b><span class="sub">${chances(o.p)}</span></button>`).join('')}<p class="sub">Nobody has a word in common with them. If you say nothing, they will do the last of these.</p></div>`;
export function ruinsTab(w, b) {
  const id = b.id, k = lived(w, id), P = w.digs.party;
  if (k === 'unknown') { const out = w.probes.find((p) => p.site === id); return `<p>Nobody can tell from here whether anybody ever lived on it. A probe would know.</p><button class="wide go" ${cmd('probe', { site: id })}${out || !bestProbe(w, id) ? ' disabled' : ''}>${out ? 'A probe is on its way' : `Send a probe. ${hours(probeHours(w, id))}`}</button>`; }
  if (k === 'no') return '<p>Nobody has ever lived here. The ground is just ground, all the way down.</p>';
  const open = isOpen(w), list = sitesAt(w, id), gone = spent(w, id).length;
  return `<p>${esc(LIVED[id].sign)}</p>${open ? '' : `<button class="wide go" data-a="wing:digs">Fit out the Xenoarchaeology wing</button><p class="sub">There are people aboard who would give a great deal to go and look. They want somewhere to put it first.</p>`}
  ${open && !scholars(w).length ? `<p class="warn">Nobody aboard knows enough about it.</p><button class="wide go" data-a="room:${LAB}">Ask somebody</button>` : ''}
  ${P?.at === id ? partyBox(w) : ''}${list.length ? `<h3>Places to dig</h3>${list.map((s) => { const out = P?.site === s.id, on = picks.dropdig === String(s.id) && !out, why = out ? null : digWhy(w, s.id); return `<div class="dig${on ? ' on' : ''}" data-k="dig${s.id}"><div><b>${esc(PLACES[s.sort].name)}</b><em>${familiar(w, s.of) ? esc(ANCIENTS[s.of].name) : 'Nobody knows whose'}. ${esc(PLACES[s.sort].say)}</em>${layers(s)}</div>${out ? '<span class="ok">Digging</span>' : `<button class="tend" data-a="pick:dropdig/${on ? 'no' : s.id}" aria-expanded="${on}"${why ? ' disabled' : ''}>${mark('spade')}<span>${on ? 'Not now' : 'Dig'}</span></button>`}${why ? `<p class="sub">${esc(why)}</p>` : ''}</div>${on && !why ? partyPicker(w, s) : ''}`; }).join('')}` : ''}
  ${scanBox(w, id)}${gone ? `<p class="sub">${plural(gone, 'place')} here ${gone === 1 ? 'has' : 'have'} been dug right out.</p>` : ''}${met(w).length ? `<button class="wide" data-a="finds:">See what has been found</button>` : ''}`;
}

// --- in the room --------------------------------------------------------------------------------------------------
// Somebody has to give themselves to it.
export function devoteBox(w) {
  const have = w.crew.filter((c) => c.status !== 'dead' && c.occ === 'xenoarchaeologist'), l = leaning(w).slice(0, 6), on = picks.dropdevote === 'yes' || !have.length;
  return `${have.length ? `<h3>Xenoarchaeologists</h3><div class="faces">${have.map((c) => `<button data-a="crew:${c.id}" aria-label="${esc(c.name)}">${face(c)}<span>${esc(c.name.split(' ')[0])}</span></button>`).join('')}</div><button class="wide" data-a="pick:dropdevote/${on ? 'no' : 'yes'}" aria-expanded="${on}">${on ? 'That is enough' : 'Ask somebody else as well'}</button>` : '<p class="warn">Nobody is devoted to this yet.</p>'}
  ${on ? `<p class="sub">They would give up what they do now. These have the strongest leaning that way.</p>${l.map(({ c }) => `<div class="hopeful" style="--g:var(--teal)">${face(c)}<div><b>${esc(c.name)}</b><em>${esc(OCCUPATIONS[c.occ].name)}. Xenoarchaeology ${skill(c, 'Xenoarchaeology').toFixed(0)}, Linguistics ${skill(c, 'Linguistics').toFixed(0)}</em></div><button class="tend" ${cmd('dig', { act: 'devote', id: c.id })} aria-label="Ask ${esc(c.name)}">Ask</button></div>`).join('')}` : ''}`;
}
const need = (x) => `${plural(x.n - x.have, { noun: 'more name', verb: 'more doing', key: 'key stone', life: 'more everyday thing', metal: 'more piece of metalwork', machine: 'more part of a machine' }[x.kind], { verb: 'more doings', metal: 'more pieces of metalwork', machine: 'more parts of machines' }[x.kind])}`;
const andAll = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]);
function stepCell(w, of, k) {
  const known = knows(w, of, k), can = ready(w, of, k), v = progressOf(w, of, k); return `<button class="cell${known ? ' won' : can ? ' can' : ''}" data-a="pick:dropstep/${k}" aria-pressed="${picks.dropstep === k}">${mark(known ? 'tick' : can ? 'star' : 'lock')}<span>${esc(STEPS[k].name)}</span>${!known && can ? band(v, 'var(--c)') : ''}</button>`;
}
function stepSays(w, of) {
  const k = STEP_IDS.includes(picks.dropstep) ? picks.dropstep : STEP_IDS.findLast((x) => knows(w, of, x)) || STEP_IDS[0], id = Object.keys(OLD_WORKS).find((x) => OLD_WORKS[x].of === of && OLD_WORKS[x].step === k); if (knows(w, of, k)) return `<div class="stage"><b>${esc(STEPS[k].name)}</b><p>${esc(ANCIENTS[of].learn[k])}</p>${id ? `<button class="wide${done(w, id) ? '' : ' go'}" data-a="improve:${id}">${done(w, id) ? `${esc(OLD_WORKS[id].name)}: built` : `Build it: ${esc(small(OLD_WORKS[id].name))}`}</button><p class="sub">${esc(OLD_WORKS[id].gives[0])}.</p>` : ''}</div>`;
  const a = before(w, of, k), l = lacking(w, of, k); return `<div class="stage"><b>${esc(STEPS[k].name)}</b><p class="sub">${ready(w, of, k) ? 'There is enough to go on. Somebody has to sit down and work it out.' : `${a.length ? `First: ${andAll(a.map((x) => esc(small(STEPS[x].name))))}.` : ''} ${l.length ? `It wants ${andAll(l.map(need))}.` : ''}${STEPS[k].or ? ' Or six names and four doings, and a great deal of patience.' : ''}`}${id ? ' There is something to be built at the end of it.' : ''}</p></div>`;
}
function shelf(w, of) {
  const kind = TRACE_IDS.includes(picks.dropkind) ? picks.dropkind : null, l = kind ? w.digs.relics.filter((r) => r.of === of && r.kind === kind) : [];
  return `<div class="cells six">${TRACE_IDS.map((k) => { const all = count(w, of, k, true), n = count(w, of, k); return `<button class="cell kind" data-a="pick:dropkind/${kind === k ? 'none' : k}" aria-pressed="${kind === k}"${all ? '' : ' disabled'} aria-label="${esc(TRACES[k].name)}: ${all}, ${n} understood">${mark('of-' + k)}<b>${all}</b><span>${esc(TRACES[k].name)}</span><i class="pips">${Array.from({ length: Math.min(all, 7) }, (_, i) => `<b class="${i < n ? 'on' : ''}"></b>`).join('')}</i></button>`; }).join('')}</div>
  ${kind ? `<div class="stage"><p class="sub">${esc(TRACES[kind].note)}</p>${l.map((r) => `<div class="relic${isRead(r) ? '' : ' dim'}" data-k="r${r.id}"><b>${esc(relicName(r))}</b><em>${isRead(r) ? esc(relicSays(r)) + '.' : readable(w, r) ? (r.read ? `Being studied, ${Math.round(r.read * 100)}%` : 'Waiting to be looked at') : `Nobody can make anything of it without ${esc(small(STEPS[TRACES[kind].after].name))}`}</em></div>`).join('')}</div>` : ''}`;
}
const peopleTab = (w, of) => `<div class="old-ones" style="--c:${ANCIENTS[of].color}"><p>${esc(w.digs.known[of]?.length ? ANCIENTS[of].about : ANCIENTS[of].say)}</p><h3>On the shelves</h3>${shelf(w, of)}<h3>What is understood</h3><div class="cells">${STEP_IDS.map((k) => stepCell(w, of, k)).join('')}</div>${stepSays(w, of)}${w.digs.met[of] ? `<h3>One of them</h3><p>${link(w, w.digs.met[of].text)}</p>` : ''}${met(w).length > 1 ? `<button class="wide" aria-pressed="${w.digs.focus === of}" ${cmd('dig', { act: 'focus', of })}>${w.digs.focus === of ? 'These come first' : 'Study these first'}</button>` : ''}</div>`;
export function findsTab(w) {
  const l = met(w), n = nextUp(w), who = w.crew.filter((c) => c.act?.task?.type === 'decipher'), out = w.digs.party;
  const now = n ? `<div class="stage"><b>${esc(n.step ? STEPS[n.step].name : relicName(n.relic))}</b> <span class="sub">${esc(ANCIENTS[n.of].name)}</span>${band(n.step ? progressOf(w, n.of, n.step) : n.relic.read, ANCIENTS[n.of].color)}<p class="${who.length ? 'ok' : 'sub'}">${who.length ? `${esc(who[0].name.split(' ')[0])}${who.length > 1 ? ` and ${who.length - 1} more are` : ' is'} on it.` : 'Waiting for somebody to sit down with it.'}</p></div>` : l.length ? '<p class="warn">Everything here has told us all that it can by itself. It wants something new to put it beside.</p>' : '';
  return `${out ? partyBox(w) : ''}${l.length ? now : `<p>The shelves are empty. Look for a world with signs of habitation, and scan it for somewhere to dig.</p><button class="wide" data-a="tab:space">Open the star map</button>`}${l.length ? tabbed('ancients', l.map((of) => [of, lower(ANCIENTS[of].name).replace(/^the /, ''), () => peopleTab(w, of)]), 'inner') : ''}`;
}
export const findsTone = (w) => (w.digs.party?.phase === 'meet' || !scholars(w).length ? 'yellow' : '');
// For the page of alerts.
export const meetRow = (w) => { const m = meeting(w); return m ? `<button class="row matter-row yellow" data-k="meet" data-a="ruins:${w.digs.party.at}"><div><b>${esc(m.title)}</b><em>On ${esc(placeName(w.digs.party.at))}. They want to know what to do.</em></div></button>` : ''; };
