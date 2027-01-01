// Taking a derelict back: the Station page, and one project wherever it is shown (there, on a shut
// wing, on a wreck, and in the room that it would be built in). HTML only; no state lives here.
import { SHIP, ROOMS, AREAS, CORRIDORS, HUB, MAP_W, MAP_H } from '../data/ship.js?v=6c415b09ab';
import { WINGS_SHUT, UPGRADES, DEEDS } from '../data/restore.js?v=6c415b09ab';
import { BETTER, AGES, kindsOf, upgradesOf } from '../data/improvements.js?v=6c415b09ab';
import { OLD_WORKS } from '../data/ancients.js?v=6c415b09ab';
import { knows } from '../sim/digs.js?v=6c415b09ab';
import { RES_NAMES } from '../data/materials.js?v=6c415b09ab';
import { TRADES, GRADES } from '../data/practice.js?v=6c415b09ab';
import { PROJECTS, nameOf, titleOf, needsOf, whyNot, active, done, share, stageOf, creep, startable, ours, deedsLeft, wingPower, spare, carries } from '../sim/restore.js?v=6c415b09ab';
import { eraOf } from '../sim/tree.js?v=6c415b09ab';
import { gloom } from '../sim/dark.js?v=6c415b09ab';
import { grade, progress, tradesOf } from '../sim/practice.js?v=6c415b09ab';
import { TRIPS } from '../data/missions.js?v=6c415b09ab';
import { PRODUCTS } from '../data/products.js?v=6c415b09ab';
import { METALS } from '../data/materials.js?v=6c415b09ab';
import { EQUIPMENT } from '../data/equipment.js?v=6c415b09ab';
import { STAR_SYSTEM, SYSTEMS, systemOf } from '../data/starsystem.js?v=6c415b09ab';
import { scanned } from '../sim/scans.js?v=6c415b09ab';
import { isKnown } from '../sim/probes.js?v=6c415b09ab';
import { starCalled, called } from './names.js?v=6c415b09ab';
import { ROOM, EQUIP_SPOTS, closed, barred } from '../sim/map.js?v=6c415b09ab';
import { alive, cap, dayOf } from '../sim/util.js?v=6c415b09ab';
import { bunks } from '../sim/hires.js?v=6c415b09ab';
import { esc, tip } from './tips.js?v=6c415b09ab';
import { icon, mark } from './icons.js?v=6c415b09ab';
import { sourceOf, linked, lead as goTo } from './links.js?v=6c415b09ab';
import { cmd, meter } from './tradepage.js?v=6c415b09ab';
import { tabbed } from './tabs.js?v=6c415b09ab';
import { faceURL } from './sprites.js?v=6c415b09ab';
import { trim } from './wingshape.js?v=6c415b09ab';

const where = (p) => (p.kind === 'wing' ? 'No air' : p.kind === 'annex' ? 'Never fitted out' : ROOM[p.room].name);
const helpers = (w, id) => alive(w).filter((c) => c.act?.taskKey === `restore:${id}`);
const chips = (w, cost, got = {}) => { const l = Object.entries(cost); return l.length ? `<div class="costs">${l.map(([k, n]) => { const have = Math.floor(got[k] || 0), short = n - have > w.res[k]; return `<button data-a="${sourceOf(k).go}" class="${short ? 'low' : ''}" aria-label="${esc(cap(RES_NAMES[k]))}: ${have ? `${have} of ` : ''}${n}. ${Math.floor(w.res[k])} in store">${icon(k)}<b>${have ? `${have}/` : ''}${n}</b><em>${esc(RES_NAMES[k])}</em></button>`; }).join('')}</div>` : ''; };
// Where to get what there is not enough of. This is how one thing leads to the next: a metal to a planet, a planet to another star, and
// a part to the bench that it has to be made at.
const ASTEROID = ['iron', 'copper', 'silicon', 'titanium', 'silver', 'rare', 'platinum'];
export function whence(w, k) {
  const src = sourceOf(k); if (PRODUCTS[k] || barred(k)) return src.text === 'Not yet' ? goTo(src.go, `Nobody can make it until there is ${esc(lower1(PROJECTS[src.go.split(':')[1]]?.name || 'something to make it with'))}`) : src.go.startsWith('makeit') ? goTo(src.go, `Made in the ${esc(src.text)}`) : '';
  const l = TRIPS.filter((t) => t.haul?.[k] || (ASTEROID.includes(k) && METALS[k]?.ore && t.haul?.ore)), here = l.filter((t) => systemOf(t.site) === STAR_SYSTEM).sort((a, b) => (b.haul[k] || 0) - (a.haul[k] || 0)), best = here.find((t) => isKnown(w, t.site)) || here.find((t) => t.haul[k] === undefined);
  if (best) return goTo(`body:${best.site}`, `Flights to ${esc(called({ ...placeOfTrip(best) }))} bring ${best.haul[k] ? 'it' : 'ore, which has it in'}`); if (here.length) return 'There is some round this star. Probes will find out where';
  const star = l.map((t) => systemOf(t.site)).find((s) => s && scanned(w, s.id)); if (star) return goTo(`star:${star.id}`, `There is none here. There is some round ${esc(starCalled(SYSTEMS[star.id]).replace(/^The /, 'the '))}`);
  return l.length ? 'There is none round this star. The Signal Room can look for another that has it' : src.text === 'Graph' ? '' : goTo(src.go, `From the ${esc(src.text)}`);
}
const lower1 = (s) => s.replace(/^[A-Z]/, (x) => x.toLowerCase()), placeOfTrip = (t) => { const s = systemOf(t.site); return [s.star, ...s.bodies, ...s.belts, ...s.comets].find((b) => b.id === t.site) || { name: 'there' }; };
const missing = (w, cost, got = {}) => { const l = Object.entries(cost).filter(([k, n]) => n - (got[k] || 0) > w.res[k]).map(([k]) => [k, whence(w, k)]).filter(([, t]) => t); return l.length ? `<ul class="whence">${l.map(([k, t]) => `<li>${icon(k)} <b>${esc(cap(RES_NAMES[k]))}.</b> ${t}.</li>`).join('')}</ul>` : ''; };
// The stages, side by side, each as long as the work in it.
const track = (p, a, over) => `<div class="track" aria-hidden="true">${p.stages.map((s, i) => `<i style="flex:${s[2]};--v:${over || (a && i < a.stage) ? 100 : a && i === a.stage ? Math.round(Math.min(1, a.done / s[2]) * 100) : 0}"></i>`).join('')}</div>`;

const saying = (w, a) => { if (a.rest) return 'Left for now.'; if (a.wait) return a.wait; const n = helpers(w, a.id).length; return n ? `${n === 1 ? 'Somebody is' : `${n} people are`} on it.` : 'Waiting for a pair of hands.'; };

// Everything about one project, with whatever can be done about it.
// `lead`: what to call beginning it, on a page that is about nothing else. The button is then the first thing there.
export function projectBox(w, id, title = false, lead = '') {
  const p = PROJECTS[id], a = active(w, id), over = done(w, id), why = whyNot(w, id), s = a && stageOf(a), needs = needsOf(w, id), who = a ? helpers(w, id) : [], left = p.stages.slice(a ? a.stage + 1 : 0);
  const all = {}; for (const x of p.stages) for (const k in x[3]) all[k] = (all[k] || 0) + x[3][k];
  return `<div class="proj">${title ? `<h3>${esc(cap(titleOf(w, id)))}</h3>` : ''}${lead && !a && !over ? `<button class="wide go" ${cmd('restore', { id })}${why ? ' disabled' : ''}>${esc(lead)}</button>${why ? `<p class="warn">${esc(why)}</p>` : ''}` : ''}<p>${esc(p.say)}</p>${track(p, a, over)}
  ${a ? `<div class="stage"><b>${esc(s.name)}</b> <span class="sub">${a.stage + 1} of ${p.stages.length}</span><p class="sub">${esc(s.say)}</p>${a.paid ? '' : chips(w, s.cost, a.got) + missing(w, s.cost, a.got)}<p class="${a.wait ? 'warn' : 'ok'}">${a.wait && !a.rest ? linked(a.wait, Object.keys(stageOf(a).cost)) : esc(saying(w, a))}</p>${who.length ? `<div class="faces">${who.map((c) => `<button data-a="crew:${c.id}" aria-label="${esc(c.name)}"><img class="face" width="12" height="16" alt="" src="${faceURL(c)}"><span>${esc(c.name.split(' ')[0])}</span></button>`).join('')}</div>` : ''}${s.suit ? '<p class="sub">Dangerous: there is nothing out there to breathe.</p>' : ''}</div>` : ''}
  ${over ? '' : `<h3>What it brings</h3><ul class="gives">${p.gives.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`}
  ${!a && !over && needs.length ? `<h3>First</h3><ul class="needs">${needs.map((n) => `<li class="${n.ok ? 'ok' : ''}">${mark(n.ok ? 'tick' : 'lock')} ${n.go && !n.ok ? goTo(`project:${n.go}`, esc(n.text)) : esc(n.text)}</li>`).join('')}</ul>` : ''}
  ${!a && !over ? `<h3>What it takes</h3>${chips(w, all)}${missing(w, all)}<p class="sub">${p.stages.map((x) => x[0]).join(', then ').replace(/, then ([A-Z])/g, (_, c) => `, then ${c.toLowerCase()}`)}.${p.stages.some((x) => x[5]?.power) ? ` ${wingPower(id)} kW when the lights come on; ${Math.max(0, spare(w))} to spare now.` : ''} Stores are put aside as they come in.</p>` : ''}
  ${a && left.length ? `<p class="sub">After that: ${left.map((x) => x[0].toLowerCase()).join(', ')}.</p>` : ''}
  ${over ? '<p class="ok">Done.</p>' : a ? `<button class="wide${a.rest ? ' go' : ''}" ${cmd('restorePause', { id })}>${a.rest ? 'Go on with it' : 'Leave it for now'}</button>` : lead ? '' : `<button class="wide go" ${cmd('restore', { id })}${why ? ' disabled' : ''}>${why && needs.every((n) => n.ok) ? esc(why) : 'Begin'}</button>`}</div>`;
}
const line = (w, id, note, tail = '') => { const p = PROJECTS[id], a = active(w, id); return `<details class="line pj" id="pj-${id}" data-k="pj-${id}"><summary><span><b>${esc(cap(p.kind === 'wing' ? nameOf(w, id) : titleOf(w, id)))}</b><em>${note}</em>${a ? track(p, a) : ''}</span>${tail}</summary>${projectBox(w, id)}${(p.kind === 'wing' || p.kind === 'annex') && !done(w, id) ? `<button class="wide" data-a="wing:${id}">Show it on the map</button>` : p.kind === 'thaw' ? `<button class="wide" data-a="room:${p.room}">Show it on the map</button>` : p.kind === 'craft' ? `<button class="wide" data-a="craft:${p.craft}">Show it in the hangar</button>` : ''}</details>`; };

// The station from above, one shape to a room: what is lit, what is being opened, and what is still shut.
function plan(w) {
  const can = new Set(startable(w)), look = (area) => (!closed(w).includes(area) ? 'lit' : active(w, area) ? 'busy' : can.has(area) ? 'can' : 'shut'), q = SHIP.ring, at = (r, deg) => [q.x + r * Math.cos(deg * Math.PI / 180), q.y + r * Math.sin(deg * Math.PI / 180)].map((v) => v.toFixed(1)).join(' ');
  const halls = CORRIDORS.map((c) => [c.wing, `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}"/>`]), r = (q.inner + q.outer) / 2;
  const arcs = [[q.from, q.wing], ...q.parts].map(([from, wing], i, l) => { const to = l[i + 1]?.[0] ?? q.to; return [wing, `<path class="arc" d="M${at(r, from)} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${at(r, to)}"/>`]; });
  const shape = (x) => { const t = trim(x); return t ? `<polygon points="${t.map((v) => v.toFixed(1)).join(' ')}"/>` : `<rect x="${x.x}" y="${x.y}" width="${x.w}" height="${x.h}"/>`; };
  const mine = (k) => [...halls, ...arcs].filter(([wing]) => wing === k).map(([, s]) => s).join(''), rest = [...halls, ...arcs].filter(([k]) => !AREAS[k] || !closed(w).includes(k) && !WINGS_SHUT[k] && k !== 'digs').map(([, s]) => s).join('');
  const area = (k) => { const l = AREAS[k].rooms.map((id) => ROOM[id]), cls = look(k), x = l.reduce((s, r) => s + r.x + r.w / 2, 0) / l.length, y = l.reduce((s, r) => s + r.y + r.h / 2, 0) / l.length, a = active(w, k); return `<g class="${cls}" data-a="wing:${k}"${cls === 'lit' ? '' : ` role="button" aria-label="${esc(cap(AREAS[k].name))}: ${{ busy: 'being opened', can: 'can be opened now', shut: 'shut' }[cls]}"`}><g>${WINGS_SHUT[k] || k === 'digs' ? mine(k) : ''}${l.map(shape).join('')}</g>${a ? `<text x="${x}" y="${y + 3}">${Math.round(share(a) * 100)}%</text>` : ''}</g>`; };
  return `<svg class="plan-of" viewBox="0 0 ${MAP_W} ${MAP_H}" role="group" aria-label="The station, from above"><g class="lit"><g>${rest}<circle cx="${HUB.x}" cy="${HUB.y}" r="${HUB.outer}"/></g></g>${Object.keys(AREAS).map(area).join('')}</svg>
  <div class="key"><span class="lit">Lit</span><span class="busy">Being opened</span><span class="can">Could be next</span><span class="shut">Shut</span></div>`;
}

export const stationTone = (w) => (w.restore && !w.restore.won && !w.restore.active.some((a) => !a.rest) && startable(w).some((id) => !ours(id)) ? 'yellow' : '');
export const darkBar = (w) => { const d = w.restore.dark, k = creep(w), broken = w.equip.filter((e) => e.broken).length; return `<div class="darkness" style="--d:${d.toFixed(0)}"><div><span>${tip('term:The dark', 'The dark')}</span><b>${gloom(w)}</b><span class="${k > 2.5 ? 'warn' : ''}">${k > 0 ? '+' : ''}${k.toFixed(1)} a day</span></div><i role="img" aria-label="${Math.round(d)} of 100"></i><p class="sub">${w.restore.won ? 'The great lamp is lit, and it is going.' : `${w.sealed.length} ${w.sealed.length === 1 ? 'wing' : 'wings'} shut, ${broken} ${broken === 1 ? 'machine' : 'machines'} broken. Every stage finished pushes it back.`}</p></div>`; };

export function stationView(w) {
  const R = w.restore, now = [...R.active, ...w.digs.works], can = startable(w), wings = Object.keys(WINGS_SHUT), later = Object.keys(PROJECTS).filter((id) => !['thaw', 'ancient', 'better'].includes(PROJECTS[id].kind) && !done(w, id) && !active(w, id) && !can.includes(id)), left = deedsLeft(w), beds = bunks(w).length, n = alive(w).length;
  const first = (id) => needsOf(w, id).find((x) => !x.ok)?.text || whyNot(w, id), group = (kind, name) => { const l = later.filter((id) => PROJECTS[id].kind === kind || (kind === 'wing' && id === 'digs')); return l.length ? [kind, name, () => l.map((id) => line(w, id, esc(first(id)), mark('lock'))).join('')] : null; };
  const list = (kind, name) => { const l = can.filter((id) => PROJECTS[id].kind === kind || (kind === 'wing' && id === 'digs')); return l.length ? `<h3>${name}</h3>${l.map((id) => line(w, id, `${esc(where(PROJECTS[id]))}. ${esc(PROJECTS[id].gives[0])}`)).join('')}` : ''; };
  const deed = (k) => `<div class="row deed${R.deeds[k] ? ' won' : ''}">${mark(R.deeds[k] ? 'tick' : 'star')}<div><b>${esc(DEEDS[k].name)}</b><em>${esc(DEEDS[k].say)}</em></div>${R.deeds[k] ? `<span>Day ${dayOf(R.deeds[k])}</span>` : ''}</div>`;
  return `${darkBar(w)}<div class="tally"><span><b>${R.opened.length}</b> of ${wings.length} wings</span><span><b>${carries(w)}</b> the reactor can carry</span><span><b>${n}</b> aboard</span><span><b>${beds}</b> spare bunks</span></div>
  ${tabbed('station', [['work', 'Work', () => `${now.length ? `<h3>Under way</h3>${now.map((a) => line(w, a.id, `${esc(stageOf(a).name)}. <span class="${a.wait ? 'warn' : ''}">${a.wait && !a.rest ? linked(a.wait, Object.keys(stageOf(a).cost)) : esc(saying(w, a))}</span>`, `<b class="pc">${Math.round(share(a) * 100)}%</b>`)).join('')}` : '<p>Nothing has been begun. Choose a door, or something to build.</p>'}${list('thaw', 'Frozen rooms')}${list('wing', 'Doors that could be opened')}${list('craft', 'Wrecks')}${list('upgrade', 'Things to build')}${list('ancient', 'Very old things')}${list('better', 'Upgrades')}`, stationTone(w)],
    ['plan', 'Plan', () => plan(w)],
    ['later', 'Later', () => later.length ? tabbed('later', [group('wing', 'Wings'), group('upgrade', 'In the rooms'), group('craft', 'Wrecks')].filter(Boolean)) : '<p>There is nothing left that has to wait.</p>'],
    ['deeds', `Deeds ${Object.keys(R.deeds).length}/${Object.keys(DEEDS).length}`, () => `${left.map(deed).join('')}${Object.keys(DEEDS).filter((k) => R.deeds[k]).sort((a, b) => R.deeds[b] - R.deeds[a]).map(deed).join('')}`],
    R.built.length && ['built', 'Built', () => R.built.slice().reverse().map((id) => `<div class="row won">${mark('tick')}<div><b>${esc(cap(nameOf(w, id)))}</b><em>${esc(PROJECTS[id].gives.join('. '))}.</em></div></div>`).join('')]], 'inner')}`;
}
// For a room: what could be built in it, and what has been.
// What was worked out from a dig is there as soon as it is known.
export const improvesIn = (w, id) => [...Object.keys(BETTER).filter((k) => BETTER[k].room === id), ...(w.restore ? Object.keys(UPGRADES).filter((k) => UPGRADES[k].room === id) : []), ...Object.keys(OLD_WORKS).filter((k) => OLD_WORKS[k].room === id && knows(w, OLD_WORKS[k].of, OLD_WORKS[k].step))];
const age = (w, k) => (BETTER[k] ? `<i class="age a${eraOf(w, k)}">${AGES[eraOf(w, k)]}</i>` : '');
const note = (w, k) => (done(w, k) ? `<span class="ok">Done.</span> ${esc(PROJECTS[k].gives[0])}` : active(w, k) ? `${esc(stageOf(active(w, k)).name)}. ${esc(saying(w, active(w, k)))}` : `${esc(PROJECTS[k].gives[0])}${whyNot(w, k) ? `. <span class="wants">${esc(whyNot(w, k).replace(/\.$/, ''))}</span>` : ''}`);
const tail = (w, k) => (done(w, k) ? mark('tick') : active(w, k) ? `<b class="pc">${Math.round(share(active(w, k)) * 100)}%</b>` : `${age(w, k)}${whyNot(w, k) ? mark('lock') : ''}`);
const upgrade = (w, k) => line(w, k, note(w, k), tail(w, k));
// One heading for each kind of machine, since all of a kind are done together: how many there are, and how far along they are.
const kindOf = (k) => kindsOf(PROJECTS[k])[0] || '', many = (type) => EQUIP_SPOTS.filter((s) => s.type === type).length;
const kindHead = (w, type, l) => { const n = many(type), at = l.filter((k) => done(w, k)).length; return type && EQUIPMENT[type] ? `<h3 class="kind-of">${tip('machine:' + type, EQUIPMENT[type].name)}${n > 1 ? ` <em>× ${n}</em>` : ''}<span class="dots" role="img" aria-label="${at} of ${l.length} done">${l.map((k) => `<i class="${done(w, k) ? 'on' : active(w, k) ? 'half' : ''}"></i>`).join('')}</span></h3>` : '<h3>The room</h3>'; };
export function improveTab(w, id) {
  const by = new Map(); for (const k of improvesIn(w, id)) { const t = kindOf(k); by.set(t, [...(by.get(t) || []), k]); } const rank = (k) => (BETTER[k] ? upgradesOf(kindOf(k)).indexOf(k) : -1);
  const story = ([, l]) => Math.max(...l.map((k) => (UPGRADES[k]?.wakes && !done(w, k) ? (whyNot(w, k) ? 1 : 2) : 0))), order = [...by].sort((a, b) => story(b) - story(a) || b[1].some((k) => active(w, k)) - a[1].some((k) => active(w, k)) || b[1].some((k) => !whyNot(w, k)) - a[1].some((k) => !whyNot(w, k)) || a[1].every((k) => done(w, k)) - b[1].every((k) => done(w, k)) || !a[0] - !b[0]);
  return `<p class="sub">An upgrade does every machine of its kind at once.</p>${order.map(([t, l]) => kindHead(w, t, l) + l.sort((a, b) => rank(a) - rank(b)).map((k) => upgrade(w, k)).join('')).join('')}`;
}

// Everything of the sort that the ship could have, whichever room it is for.
const betterRow = (w, k, where) => `<button class="row upg" data-a="improve:${k}"><div><b>${esc(PROJECTS[k].name)}</b><em>${where ? `${esc(ROOM[PROJECTS[k].room].name)}. ` : ''}${note(w, k)}</em></div>${tail(w, k)}</button>`;
export function betterList(w) {
  const all = Object.keys(BETTER).filter((k) => ROOM[BETTER[k].room]), rest = all.filter((k) => !done(w, k)), can = rest.filter((k) => active(w, k) || !whyNot(w, k)), made = all.filter((k) => done(w, k)), short = (k) => BETTER[k].stages.reduce((n, s) => n + Object.entries(s[3]).filter(([r, v]) => w.res[r] < v).length, 0), rows = (l) => () => l.sort((a, b) => !!active(w, b) - !!active(w, a) || short(a) - short(b)).map((k) => betterRow(w, k, true)).join('') || '<p class="sub">None, at the moment.</p>';
  return `<p class="sub">${made.length} of ${all.length} done. Two can be under way at once.</p>${tabbed('better', [['can', `Can begin ${can.length}`, rows(can)], ...AGES.map((n, i) => [`a${i}`, n, rows(rest.filter((k) => eraOf(w, k) === i))]), made.length && ['made', `Done ${made.length}`, rows(made)]], 'inner even')}`;
}
// What would make one sort of machine better.
export const betterOf = (w, type, but = null) => { const l = upgradesOf(type).filter((k) => ROOM[BETTER[k].room] && k !== but); return l.length ? `${kindHead(w, type, l).replace(/<span class="tip".*?<\/span>/, 'Upgrades')}${many(type) > 1 ? `<p class="sub">For all ${many(type)} of them at once.</p>` : ''}${l.map((k) => betterRow(w, k)).join('')}` : ''; };
// What one thing is wanted for, on its own page.
export const wantedBy = (w, k) => { const l = Object.keys(BETTER).filter((id) => ROOM[BETTER[id].room] && !done(w, id) && BETTER[id].stages.some((s) => s[3][k])).sort((a, b) => !!whyNot(w, a) - !!whyNot(w, b) || eraOf(w, a) - eraOf(w, b)); return l.length ? `<h3>Upgrades that want it</h3>${l.slice(0, 6).map((id) => betterRow(w, id, true)).join('')}` : ''; };

// What somebody has got good at, by doing it.
export function practiceBox(c) {
  const l = tradesOf(c); if (!l.length) return '';
  return `<h3>${tip('term:Practice', 'By doing it')}</h3>${l.slice(0, 6).map(([k, h]) => { const g = grade(h), next = GRADES[g + 1]; return `<div class="prac"><span>${esc(TRADES[k].name)}</span><b class="g${g}">${GRADES[g][0]}</b>${meter(progress(h) * 100, g >= 4 ? 'var(--gold)' : 'var(--teal)')}<em>${Math.round(h)} ${Math.round(h) === 1 ? 'hour' : 'hours'}${next ? `. ${next[0]} at ${next[1]}` : ''}</em></div>`; }).join('')}`;
}
