// Every screen as a function from the world to HTML. No state lives here.
import { DEPARTMENTS, OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { SPECIES } from '../data/species.js?v=69adc47630';
import { INTERESTS } from '../data/interests.js?v=69adc47630';
import { SKILL_CATALOGUE, SUPPLEMENTARY_SKILLS, ATTRIBUTES } from '../data/skills.js?v=69adc47630';
import { DRIVES } from '../data/traits.js?v=69adc47630';
import { ROOMS, POWER_GROUPS, AREAS, wingName, SCALE } from '../data/ship.js?v=69adc47630';
import { EQUIPMENT } from '../data/equipment.js?v=69adc47630';
import { POLICIES, POLICY_KINDS, PRIORITY_LEVELS, RESOURCE_FOCUS, ACCESS, ORDERS, ANNOUNCEMENTS } from '../data/policies.js?v=69adc47630';
import { WING, CURBS } from '../data/wings.js?v=69adc47630';
import { ROOM, EQUIP_SPOTS, OUTSIDE, baseOf, shut, lit, closed as closedOf } from '../sim/map.js?v=69adc47630';
import { keeperOf, hullOcc } from '../sim/tasks.js?v=69adc47630';
import { trend, full, outlook } from '../sim/forecast.js?v=69adc47630';
import { NEEDS, SHIFTS, moodWord } from '../sim/crew.js?v=69adc47630';
import { CAPS, TRAYS, equipName, REACTOR_MAX, SOLAR } from '../sim/systems.js?v=69adc47630';
import { onShift, explain, shiftLength, activeOrders, phase, PHASES, planOf } from '../sim/decide.js?v=69adc47630';
import { members, active, tenetText, standing } from '../sim/beliefs.js?v=69adc47630';
import { summary, outNow, isOut } from '../sim/outside.js?v=69adc47630';
import { alive, clock, dayOf, cap } from '../sim/util.js?v=69adc47630';
import { openIncident } from '../sim/incidents.js?v=69adc47630';
import { badge, crest, growBox, callingBox, hopeful } from './growpage.js?v=69adc47630';
import { RARITIES } from '../data/ranks.js?v=69adc47630';
import { pressures, limit, band, reason, commonest, breakDays } from '../sim/strain.js?v=69adc47630';
import { coreStatus, minorAlerts, staffOf } from '../sim/status.js?v=69adc47630';
import { KINDS, whyNot } from '../sim/relief.js?v=69adc47630';
import { holding, ROUNDS, ADVISED, BLIND, trend as steadying } from '../sim/reactor.js?v=69adc47630';
import { calls, stranded, askOf, placeName } from '../sim/missions.js?v=69adc47630';
import { hangarBox, craftSheet as craftPage } from './spacepage.js?v=69adc47630';
import { sceneIn, sceneOf, sceneData, sceneStep, sceneTitle, sceneOptions } from '../sim/scenes.js?v=69adc47630';
import { omensPerDay, stirring, stage, leader, wingMembers, slacking, curbReady } from '../sim/wings.js?v=69adc47630';
import { troubles, reach, areaOf, troubleOptions } from '../sim/troubles.js?v=69adc47630';
import { hasQueue, queueTabs, productionView, rebalanceButton, hasBalance } from './queuepage.js?v=69adc47630';
import { tabbed, shownOf, picks, worst, toned, spoken } from './tabs.js?v=69adc47630';
import { projectTab, projectTone, partsTab, androidsTab, androidTone, androidBox, dropBox, handRow } from './androidpage.js?v=69adc47630';
import { larder } from '../sim/table.js?v=69adc47630';
import { DIETS, DISHES, OWN_DISH } from '../data/products.js?v=69adc47630';
import { esc, tip, maybe, pressureTip, link } from './tips.js?v=69adc47630';
import { faceURL } from './sprites.js?v=69adc47630';
import { eyeOn, left, helpers, linesOf, refOf, single, wants, askFor, kinOf, LINE, HULL, SOUND } from '../sim/attention.js?v=69adc47630';
import { rankTask, rankMachine, RANKS } from '../sim/triage.js?v=69adc47630';
import { majors } from '../sim/alarms.js?v=69adc47630';
import { capacityOf, POWERS } from '../sim/capacity.js?v=69adc47630';
import { foldRows } from './jobspage.js?v=69adc47630';
import { jobOf } from '../sim/jobs.js?v=69adc47630';
import { questsView, questTone, urgentRows, pressing, chances } from './questpage.js?v=69adc47630';
import { isUrgent } from '../sim/quests.js?v=69adc47630';
import { bookView, machineNote } from './compendium.js?v=69adc47630';
import { tradeView, tradeCount, healthView, illBox, illCount, kitBox } from './tradepage.js?v=69adc47630';
import { stuck } from '../sim/trade.js?v=69adc47630';
import { illsOf } from '../sim/health.js?v=69adc47630';
import { building } from '../sim/androids.js?v=69adc47630';
import { faultText } from '../sim/stores.js?v=69adc47630';
export { tradeView, productionView, healthView };
export { landingView, landingOf, landed, tint } from './landingpage.js?v=69adc47630';
import { DUTIES } from '../data/duties.js?v=69adc47630';
import { HANDS } from '../data/hands.js?v=69adc47630';
import { dutiesIn } from '../sim/duties.js?v=69adc47630';
import { handsOf, roomFor, wanted, doingNow } from '../sim/hands.js?v=69adc47630';
import { STUDIES, company } from '../sim/study.js?v=69adc47630';
import { settingsBox } from './menupage.js?v=69adc47630';
import { icon, mark } from './icons.js?v=69adc47630';
export { homeView } from './menupage.js?v=69adc47630';
import { bridgeTab, sosBox, raidCard, watchTab, recallButton } from './bridgepage.js?v=69adc47630';
import { betterList, betterOf, stationView, stationTone, projectBox, improvesIn, improveTab, practiceBox } from './stationpage.js?v=69adc47630';
import { PROJECTS, wantsOf, wakerOf } from '../sim/restore.js?v=69adc47630';
import { findsTab, findsTone, devoteBox, meetRow } from './digspage.js?v=69adc47630';
import { active as underWay } from '../sim/restore.js?v=69adc47630';
import { VERSION, CHANGES } from '../data/version.js?v=69adc47630';
import { HELP } from '../data/help.js?v=69adc47630';
import { need } from './links.js?v=69adc47630';
import { totalOf, lowIn } from './inventory.js?v=69adc47630';
export { inventoryView } from './inventory.js?v=69adc47630';
export { jobsView, taskButton, taskLabel, asked, ended, goTo } from './jobspage.js?v=69adc47630';
import { partsFor } from '../sim/stores.js?v=69adc47630';

export { esc, stationView };
export { bookHits } from './compendium.js?v=69adc47630';
// A bar label is looked up in the glossary, so most of them explain themselves when tapped.
const inThe = (id) => `in ${/^(Water|Waste|Food P|Maint|Crew Q)/.test(ROOM[id].name) ? '' : 'the '}${tip('room:' + id, ROOM[id].name)}`;
const named = (l) => { for (const k of ['need', 'mood', 'drive', 'attribute', 'skill', 'term']) { const s = maybe(k, l); if (s[0] === '<') return s; } return esc(l); };
const bar = (label, v, colour) => `<div class="bar"><span>${named(label)}</span><i style="--v:${Math.max(0, Math.min(100, v)).toFixed(0)};--c:${colour || (v < 25 ? 'var(--coral)' : v < 50 ? 'var(--gold)' : 'var(--teal)')}"></i><span>${Math.round(v)}</span></div>`;
const badBar = (label, v) => bar(label, v, v > 70 ? 'var(--coral)' : v > 45 ? 'var(--gold)' : 'var(--teal)');
const face = (c) => `<img class="face" width="12" height="16" alt="" src="${faceURL(c)}">`;
const person = (c, extra = '', right = '') => `<button class="row live" data-k="p${c.id}" data-a="crew:${c.id}">${face(c)}<div>${esc(c.name)} ${badge(c)}<em>${extra}</em></div><span>${right}</span></button>`;
// A control that sends a command: `args` are fixed, `key` receives the chosen value.
const choose = (cmd, args, key, options, value, id) => `<select id="${id}" data-c="${cmd}" data-args='${esc(JSON.stringify(args))}' data-k="${key}">${Object.entries(options).map(([k, v]) => `<option value="${k}"${String(value) === k ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
const field = (label, id, control) => `<div class="field"><label for="${id}">${esc(label)}</label>${control}</div>`;
const prio = (key, name, id, control) => `<div class="field"><label for="${id}">${tip('prio:' + key, name)}</label>${control}</div>`;
const LEVELS = Object.fromEntries(PRIORITY_LEVELS.map((l, i) => [i, l]));
const deptNames = Object.fromEntries(Object.entries(DEPARTMENTS).map(([k, d]) => [k, d.name]));

// The strip of stores: [what it opens, name, value, how full (0 to 1), when it counts as low, unit].
// The five that keep everybody alive are always there. The rest are headings, one to a shelf of the stores,
// and are out of sight until they are asked for: the button at the end says if any of them is low.
const VITAL = [['stock:food', 'Food', (w) => larder(w), (v) => v / full('larder'), (v) => v < 60 * SCALE, '', 'larder'], ['chart:water', 'Water', (w) => w.res.water, (v) => v / CAPS.water, (v, w) => v < w.control.water, '', 'water'], ['chart:fuel', 'Fuel', (w) => w.res.fuel, (v) => v / CAPS.fuel, (v, w) => v < w.control.fuel, '', 'fuel'], ['chart:oxygen', 'Air', (w) => w.res.oxygen, (v) => v / 100, (v, w) => v < w.control.oxygen, '%', 'oxygen'], ['chart:power', 'Power', (w) => (100 * w.reactor.output) / w.reactor.demand, (v) => v / 130, (v) => v < 90, '%']];
const shelf = (k, name, roomy) => [`stock:${k}`, name, (w) => totalOf(w, k), (v) => v / (roomy * SCALE), (v, w) => lowIn(w, k).length > 0, ''];
const MORE = [['chart:ship', 'Hull', (w) => w.hull, (v) => v / 100, (v) => v < 55, '%'], shelf('parts', 'Parts', 500), shelf('meds', 'Meds', 160), shelf('raw', 'Raw', 900), shelf('chem', 'Chem', 500), shelf('fine', 'Precision', 60), shelf('probes', 'Probes', 20), shelf('gear', 'Gear', 40), ['chart:waste', 'Waste', (w) => w.res.waste, (v) => v / CAPS.waste, (v) => v > 350 * SCALE, '']];
const WAY = { larder: 1, water: 1, fuel: 1, oxygen: 1 };
const cell = (w, [go, n, f, part, isLow, unit, k]) => {
  const v = f(w), low = isLow(v, w), way = WAY[k] ? trend(w, k) : 0, text = way ? (way > 0 ? 'going up' : 'going down') : 'steady';
  return `<button class="r${low ? ' low' : ''}" data-a="${go}" aria-label="${n}: ${Math.round(v)}${unit}${WAY[k] ? ', ' + text : ''}${low ? ', low' : ''}. ${go[0] === 's' ? 'Open the shelf' : 'Open the graph'}"><span>${n}${way ? `<em class="${way > 0 ? 'pos' : chartStanding(w, k)[1]}">${way > 0 ? '▲' : '▼'}</em>` : ''}</span><b>${Math.round(v)}${unit ? `<small>${unit}</small>` : ''}</b><i style="--v:${Math.round(Math.max(0, Math.min(1, part(v))) * 100)}"></i></button>`;
};
export const resStrip = (w, open = false) => { const low = MORE.filter((x) => x[4](x[2](w), w)).length; return `${VITAL.map((x) => cell(w, x)).join('')}<button id="res-more" class="${low && !open ? 'tone-yellow' : ''}" data-a="stores" aria-expanded="${open}" aria-label="${open ? 'Fewer stores' : `More stores${low ? `. ${low} low` : ''}`}">${open ? '▴' : '▾'}</button>${open ? `<div class="more">${MORE.map((x) => cell(w, x)).join('')}</div>` : ''}`; };

const brief = (c) => c.status === 'ok' && c.act?.phase === 'travel' ? `To ${ROOM[c.act.room].name}: ${c.act.label}` : doing(c); // for list rows
const doing = (c) => c.status === 'dead' ? 'Dead' : !c.act ? 'Thinking' : c.act.phase === 'travel' && c.status === 'ok' ? `Going to the ${ROOM[c.act.room].name}: ${c.act.label}` : c.act.label;

const BAND = { breaking: '<span class="warn">At breaking point</span>', edge: '<span class="warn">On edge</span>', strained: 'Strained', fine: '<span class="ok">Coping</span>' };
function strainBox(w, c) {
  const p = pressures(w, c), wait = w.t < (c.eased || 0) || c.status !== 'ok', b = (k) => { const [n, cost] = KINDS[k], no = whyNot(w, c, k); return `<button data-a='cmd:relief:${JSON.stringify({ id: c.id, kind: k })}'${no ? ' disabled' : ''}><b>${n}</b><br><span class="sub">${no && !wait ? `<span class="warn">${no}</span>` : cost}</span></button>`; };
  return `<h3>What is wearing on them</h3><p class="sub">${BAND[band(c)]}. ${tip('term:Snapping', 'Liable to snap')} above ${Math.round(limit(c))}% stress.</p><div class="parts" style="padding:0">${p.slice(0, 6).map(([l, v]) => `<div><span>${pressureTip(l)}</span><span class="${v > 0 ? 'neg' : 'pos'}">${v > 0 ? '+' : ''}${Math.round(v)}</span></div>`).join('')}</div>
  <div class="grid" style="margin-top:10px">${Object.keys(KINDS).map(b).join('')}</div><p class="sub">${c.status !== 'ok' ? 'Not possible at the moment.' : wait ? whyNot(w, c) : 'Once a day for each person, and for as many people as you like.'}</p>`;
}

// --- inspector ----------------------------------------------------------
const digging = (w, c) => c.status === 'away' && !!w.digs.party?.who.includes(c.id);
export function crewSheet(w, c, following) {
  const o = OCCUPATIONS[c.occ], sp = SPECIES[c.species];
  const head = `<div class="head">${face(c)}<div><h2>${esc(c.name)}</h2><span class="sub">${tip('job:' + c.occ, o.name)}${c.dept !== o.dept ? `, now in ${DEPARTMENTS[c.dept].name}` : ''}</span></div><button data-a="follow" aria-pressed="${following}" aria-label="Follow on map">◎</button><button data-a="close" aria-label="Close">✕</button></div>${crest(c)}`;
  const out = c.status === 'away' && w.craft.find((x) => x.flight?.who.includes(c.id)), dead = c.status === 'dead';
  const ord = activeOrders(w).filter((x) => c.orders[x.id]).map((x) => `<p class="why">${esc(x.name)}: ${{ comply: 'complying', reluctant: 'complying, with visible reluctance', ignored: 'ignoring it' }[c.orders[x.id]]}.</p>`).join('');
  const nowTab = () => `${dead ? `<p class="now">Died on day ${dayOf(c.diedAt)}, ${esc(c.lastHarm || 'of causes unknown')}.</p>` : `<div class="now"><b class="l2">${esc(doing(c))}</b><p class="why l3">${c.status === 'detained' ? `In the brig until ${clock(c.detainedUntil)}.` : c.status === 'away' ? 'Because you sent them.' : esc((c.mind?.note ? c.mind.note + '. ' : '') + explain(c))}</p><p class="l1">${c.talk ? `Talking to ${link(w, w.crew[c.talk.with].name)} (${esc(c.talk.topic)}).` : ''}</p></div>`}${c.act?.kind === 'study' && c.act.phase === 'do' ? `<p class="sub">${named(c.act.subject)}: ${c.skills[c.act.subject].toFixed(1)} of 20, learning at ${(c.act.speed || 1).toFixed(1)}×${c.act.teacher != null ? ` beside ${link(w, w.crew[c.act.teacher].name)}` : ''}.</p>` : ''}
    ${sceneOf(w, c) ? (sceneOf(w, c).hot ? troubleCard(w, sceneOf(w, c)) : sceneCard(w, sceneOf(w, c), c.room)) : ''}${out ? `<button class="wide" data-a="body:craft:${out.id}">See how ${esc(out.name)} is getting on</button>` : digging(w, c) ? `<button class="wide" data-a="ruins:${w.digs.party.at}">See how the dig is getting on</button>` : ''}
    <p class="sub l3">${tip('term:On shift', PHASES[phase(w, c)])}${phase(w, c) === 'free' ? `: ${planOf(w, c).toLowerCase()}` : ''}${slacking(w, c) ? `, ${tip('term:Working to rule', 'working to rule')}` : ''}. ${SHIFTS[c.shift]} shift, from ${clock(c.shift)} for ${shiftLength(w) / 60} hours. ${out ? `Aboard ${esc(out.name)}` : digging(w, c) ? `On ${esc(placeName(w.digs.party.at))}` : c.room ? 'I' + inThe(c.room).slice(1) : isOut(c) ? tip('term:Outside', 'Outside') : 'In the corridor'}. Feeling ${moodWord(c.psych.morale)}.</p>
    ${dead ? '' : illBox(w, c)}`;
  const needsTab = () => `${Object.entries(NEEDS).map(([k, n]) => bar(n.label, c.needs[k])).join('')}<h3>State of mind</h3>${bar('Morale', c.psych.morale)}${bar('Motivation', c.psych.motivation)}${bar('Loyalty', c.psych.loyalty)}${badBar('Stress', c.psych.stress)}${badBar('Fatigue', c.psych.fatigue)}${badBar('Boredom', c.psych.boredom)}`;
  const mood = () => (c.thoughts.length ? `<h3>On their mind</h3>${c.thoughts.slice().sort((x, y) => Math.abs(y.value) - Math.abs(x.value)).slice(0, 6).map((t) => `<div class="parts" style="padding:0"><div><span>${esc(t.label)}</span><span class="${t.value < 0 ? 'neg' : 'pos'}">${t.value > 0 ? '+' : ''}${Math.round(t.value)}</span></div></div>`).join('')}` : '');
  const jobTab = () => `${c.level ? callingBox(w, c) : ''}${field('Department', 'as-dept', choose('assignDept', { id: c.id }, 'dept', deptNames, c.dept, 'as-dept'))}${field('Area', 'as-area', choose('assignArea', { id: c.id }, 'room', { '': 'Wherever needed', ...Object.fromEntries(lit().map((r) => [r.id, r.name])) }, c.area || '', 'as-area'))}${field('Shift', 'as-shift', choose('assignShift', { id: c.id }, 'shift', SHIFTS, c.shift, 'as-shift'))}${ord ? `<h3>Orders</h3>${ord}` : ''}`;
  const top = Object.entries(c.skills).sort((x, y) => y[1] - x[1]);
  const personTab = () => `<p>${tip('people:' + c.species, sp.name)}, ${c.age} years old; ${esc(c.look.desc)}. ${DIETS[c.diet]}${c.diet === 'any' ? '' : `, and wants ${DISHES[OWN_DISH[c.diet]].name.toLowerCase()}`}.</p><div class="tags">${c.traits.map((t) => tip('trait:' + t, t)).join('')}</div>
    <h3>${tip('term:Interests', 'Interests')}</h3><div class="tags">${c.interests.map((i) => tip('interest:' + INTERESTS[i.id].label, INTERESTS[i.id].label + (i.obsessed ? ', obsessed' : ` ${Math.round(i.level)}`)).replace('class="tip"', `class="tip${i.obsessed ? ' hot' : ''}"`)).join('')}</div>
    <h3>Attributes</h3>${ATTRIBUTES.map((a) => bar(a, (c.attrs[a] / 18) * 100, 'var(--gold)').replace(/<span>\d+<\/span><\/div>$/, `<span>${c.attrs[a]}</span></div>`)).join('')}`;
  const skillsTab = () => `${c.level ? growBox(c) : ''}${practiceBox(c)}<h3>Best skills</h3>${top.slice(0, 6).map(([k, v]) => bar(k, v * 5, 'var(--teal)').replace(/<span>\d+<\/span><\/div>$/, `<span>${v.toFixed(1)}</span></div>`)).join('')}
    <h3>All skills</h3>${ATTRIBUTES.map((a) => `<details id="sk-${a}"><summary>${a}</summary><div class="parts">${[...SKILL_CATALOGUE[a], ...(SUPPLEMENTARY_SKILLS[a] || [])].sort((x, y) => c.skills[y] - c.skills[x]).map((s) => `<div><span>${maybe('skill', s)}</span><span>${c.skills[s].toFixed(1)}</span></div>`).join('')}</div></details>`).join('')}`;
  const faith = Object.entries(c.conv).map(([id, v]) => [w.movements.find((m) => m.id == id), v]).filter(([m, v]) => m && !m.ended && v > 10).sort((x, y) => y[1] - x[1]);
  const tiesTab = () => {
    const rel = Object.entries(c.rel).filter(([, r]) => r.fam > 8).sort((x, y) => Math.abs(y[1].aff) + (y[1].tag ? 60 : 0) - Math.abs(x[1].aff) - (x[1].tag ? 60 : 0)).slice(0, 10);
    return `${rel.map(([id, r]) => person(w.crew[id], r.tag || (r.aff > 15 ? 'likes them' : r.aff < -15 ? 'dislikes them' : 'acquaintance'), `<span class="${r.aff < 0 ? 'neg' : 'pos'}">${r.aff > 0 ? '+' : ''}${Math.round(r.aff)}</span>`)).join('') || '<p class="sub">Knows nobody well.</p>'}`;
  };
  const faithTab = () => `<h3>Beliefs</h3>${faith.map(([m, v]) => bar(m.name, v, 'var(--gold)')).join('') || ''}${Object.entries(c.awe).filter(([, v]) => v > 8).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([id, v]) => { const p = w.phenomena.find((x) => x.id == id); return p ? bar(p.name, v, '#d078b4') : ''; }).join('') || '<p class="sub">Unmoved by anything so far.</p>'}
    <h3>Memories</h3>${c.memories.map((m) => `<p><span class="sub">Day ${dayOf(m.t)}</span> ${link(w, m.text)}</p>`).join('') || '<p class="sub">Nothing worth remembering yet.</p>'}`;
  const mindTab = () => `<p class="sub">At ${c.mind ? clock(c.mind.t) : '--'} they weighed these options. Each score is the sum of the reasons beneath it; the highest wins.</p>
    ${(c.mind?.options || []).map((x, i) => `<details id="mind-${i}"${i === 0 ? ' open' : ''}><summary>${esc(x.label)}${x.label === c.mind.chosen ? ' <span class="ok">(chosen)</span>' : ''}<b>${x.score.toFixed(0)}</b></summary><div class="parts">${x.parts.slice().sort((p, q) => q[1] - p[1]).map(([l, v]) => `<div><span>${esc(l)}</span><span class="${v < 0 ? 'neg' : 'pos'}">${v > 0 ? '+' : ''}${v.toFixed(0)}</span></div>`).join('')}</div></details>`).join('')}
    <h3>Drives</h3>${Object.keys(DRIVES).map((d) => bar(d[0].toUpperCase() + d.slice(1), c.drives[d] * 100, 'var(--teal)')).join('')}`;
  return head + tabbed('person', [['now', 'Now', nowTab], !dead && ['needs', 'Needs', needsTab], !dead && ['stress', 'Stress', () => strainBox(w, c) + mood(), band(c) === 'breaking' ? 'yellow' : ''], !dead && ['job', 'Job', jobTab], ['person', 'Person', personTab], ['skills', 'Skills', skillsTab], ['ties', 'Ties', tiesTab], ['beliefs', 'Beliefs', faithTab], ['mind', 'Mind', mindTab]]);
}

const called = (w, id) => w.calls.some((c) => c.room === id && c.until > w.t);
const pointAt = (what) => `data-a='cmd:attend:${JSON.stringify(what)}'`;
// Small ones, for the end of a row in a list. An eye is for something to be done, and a wrench is for something to be mended.
const isFix = (what) => what.task === HULL.task || what.equip != null || what.craft != null || what.only === 'fix';
const attendButton = (w, what) => { const on = eyeOn(w, what), fix = isFix(what); return `<button class="tend${fix ? ' fix' : ''}" ${pointAt(what)} aria-pressed="${!!on}" aria-label="${on ? 'Being seen to. Never mind it' : fix ? 'Mend it' : 'Send somebody'}"${!on && w.eyes.length >= LINE ? ' disabled' : ''}>${mark(fix ? 'wrench' : 'eye')}</button>`; };
const callButton = (w, id) => `<button class="call" data-a='cmd:emergency:${JSON.stringify({ room: id })}' aria-label="${called(w, id) ? 'Help is called' : 'Call help'}"${called(w, id) ? ' disabled' : ''}>${mark('alarm')}</button>`;
// How a thing that has been asked for is getting on, under the button that asked for it.
function progress(w, what) {
  const e = eyeOn(w, what); if (!e) return w.eyes.length >= LINE ? '<p class="sub said">That is as many things as they can keep in mind.</p>' : ''; const n = helpers(w, e).length, k = left(e).length;
  return `<p class="sub said">${n ? `${n} ${n === 1 ? 'person is' : 'people are'} on it.` : e.stuck ? (linesOf(w, e).some((x) => x.lack) ? 'It is for somebody that you have not got.' : `Waiting for ${need('parts')}.`) : e.on === false ? 'It is in line, after the others.' : 'Somebody will come by soon.'} ${k} ${k === 1 ? 'thing' : 'things'} to do.</p>${single(e) ? '' : `<div class="job loose">${foldRows(w, jobOf(w, 'attend', refOf(e))?.id, refOf(e), linesOf(w, e))}</div>`}`;
}
// One wide button, for everything of a kind at once.
function wholeButton(w, what, text, note = '') { const on = eyeOn(w, what), fix = isFix(what); return `<button class="tend wide${fix ? ' fix' : ''}" ${pointAt(what)} aria-pressed="${!!on}"${!on && w.eyes.length >= LINE ? ' disabled' : ''}>${mark(fix ? 'wrench' : 'eye')}<b>${esc(on ? `${text}: being seen to` : text)}</b>${note ? `<span>${esc(note)}</span>` : ''}</button>${progress(w, what)}`; }
// Three things to do about any room, always in this order: what wants doing, what wants mending, and the alarm.
// The first two each open a list. The third is a panic button, and does what it says.
function roomButtons(w, id, on) {
  const go = (k, cls, icon, text) => `<button class="tend${cls}" data-a="pick:room/${on === k ? 'room' : k}" aria-pressed="${on === k}">${mark(icon)}<span>${text}</span></button>`, help = called(w, id);
  return `<div class="three">${go('todo', '', 'eye', 'To do')}${go('repairs', ' fix', 'wrench', 'Repairs')}<button class="call" data-a='cmd:emergency:${JSON.stringify({ room: id })}' aria-label="Call an emergency here"${help ? ' disabled' : ''}>${mark('alarm')}<span>${help ? 'Called' : 'Emergency'}</span></button></div>`;
}
// The same three again, small, at the top of the page, where they stay when the rest of it is scrolled away.
function roomIcons(w, id, on) {
  const go = (k, cls, icon, text) => `<button class="tend tiny${cls}" data-a="pick:room/${on === k ? 'room' : k}" aria-pressed="${on === k}" aria-label="${text}">${mark(icon)}</button>`, help = called(w, id);
  return `${go('todo', '', 'eye', 'To do')}${go('repairs', ' fix', 'wrench', 'Repairs')}<button class="call tiny" data-a='cmd:emergency:${JSON.stringify({ room: id })}' aria-label="${help ? 'Help has been called' : 'Call an emergency here'}"${help ? ' disabled' : ''}>${mark('alarm')}</button>`;
}
const RANK_MARK = (n) => `<span class="rank r${n}">${n === 3 ? 'Urgent' : n === 2 ? 'Important' : 'Can wait'}</span>`;
const KIND_OF = (type) => (type === 'clean' || type === 'tidy' ? ' is-tidy' : ['repair', 'maintain', 'refit'].includes(type) ? ' is-fix' : '');
// A list of work, the most pressing first, with a way to send somebody to any one of them.
const taskRows = (w, l) => l.map((t) => ({ t, n: rankTask(w, t) })).sort((a, b) => b.n - a.n || b.t.urg - a.t.urg).map(({ t, n }) => { const what = askFor(t); return `<div class="row live task${KIND_OF(t.type)}" data-k="w${esc(t.key)}"><div>${esc(t.label)}<em>${RANK_MARK(n)} ${t.claims ? '<b class="ok">In hand.</b> ' : ''}${esc(t.why)}</em></div>${what ? attendButton(w, what) : ''}</div>`; }).join('');
const mending = new Set(['repair', 'maintain', 'refit']);
const watchFor = (id, t) => id === 'reactor' && t.type === 'monitor'; // on some ships the dials are next door
const notedFor = (id, t) => t.type === 'note' && t.target === id;
const wholeAsk = (w, id) => (eyeOn(w, { room: id }) ? wholeButton(w, { room: id }, `All of the ${ROOM[id].name}`) : ''); // asked for from somewhere else, as when a core system is failing
function todoTab(w, id) {
  const l = Object.values(w.tasks).filter((t) => (t.room === id || watchFor(id, t) || notedFor(id, t)) && !mending.has(t.type)), what = { room: id, only: 'do' }, n = wants(w, id, 'do').length;
  return `${wholeAsk(w, id)}${n || eyeOn(w, what) ? wholeButton(w, what, `See to the ${ROOM[id].name}`, eyeOn(w, what) ? '' : `${n} ${n === 1 ? 'thing' : 'things'} at once`) : ''}${l.length ? `<h3>${tip('term:Triage', 'Needs doing')}</h3>${taskRows(w, l)}` : '<p class="sub">Nothing needs doing here.</p>'}`;
}
// Everything in a room that is broken or worn, and whatever outside belongs with it.
const fixable = (w, id) => [...ROOM[id].equip, ...kinOf(id)].filter((s) => EQUIPMENT[s.type].machine && (w.equip[s.id].broken || w.equip[s.id].cond < 68)).map((s) => ({ s, e: w.equip[s.id], n: rankMachine(w, s.id) })).sort((a, b) => b.n - a.n || b.e.broken - a.e.broken || a.e.cond - b.e.cond);
function repairsTab(w, id) {
  const l = fixable(w, id), what = { room: id, only: 'fix' }, n = wants(w, id, 'fix').length, more = id === 'hangar' ? w.craft.filter((c) => !c.wreck && !c.flight && c.cond < 80) : [];
  const hand = (k) => Object.values(w.tasks).some((t) => t.equip === k && t.claims && mending.has(t.type));
  return `${wholeAsk(w, id)}${id === HULL.room && w.hull < SOUND ? hullButton(w) : ''}${n || eyeOn(w, what) ? wholeButton(w, what, `${ROOM[id].name} repairs`, eyeOn(w, what) ? '' : `${n} ${n === 1 ? 'machine' : 'machines'} at once`) : ''}${l.length + more.length ? `<h3>${tip('term:Triage', 'Needs mending')}</h3>` : '<p class="sub">Nothing here needs mending.</p>'}${l.map(({ s, e, n: k }) => `<div class="row live task" data-k="m${s.id}"><button class="plain" data-a="equip:${s.id}">${esc(equipName(w, s.id))}${s.outside ? ', outside' : ''}<em>${RANK_MARK(k)} ${hand(s.id) ? '<b class="ok">In hand.</b> ' : ''}${e.broken ? (e.mend ? `Broken, and ${Math.round(e.mend * 100)}% mended` : 'Broken') : 'Worn'}</em></button><span class="at${e.broken || e.cond < 40 ? ' warn' : ''}">${e.broken ? 0 : Math.round(e.cond)}%</span>${attendButton(w, { equip: s.id })}</div>`).join('')}${more.map((c) => `<div class="row live task" data-k="f${c.id}"><button class="plain" data-a="craft:${c.id}">${esc(cap(c.name))}<em>${RANK_MARK(c.cond < 35 ? 2 : 1)} Worn</em></button><span class="at">${Math.round(c.cond)}%</span>${attendButton(w, { craft: c.id })}</div>`).join('')}${id === 'hangar' ? '<button class="wide" data-a="pick:room/outside">What is outside</button>' : ''}`;
}
export const craftSheet = (w, id, plan) => craftPage(w, id, plan, wholeButton(w, { craft: id }, 'Overhaul it'));
// One machine, by itself.
const sound = (x) => (x.off ? '<span class="inop">Inoperable</span>' : x.broken ? '<span class="warn">Broken</span>' : x.cond < 40 ? '<span class="warn">Badly worn</span>' : x.cond < 68 ? 'Worn' : '<span class="ok">In good order</span>');
const capacityLine = (w, type) => { const c = capacityOf(w, type); return c && c.all > 1 ? `<p class="sub">${c.text}. ${esc(c.what)} is at <b class="${c.level < 60 ? 'warn' : ''}">${c.level}%</b>.</p>` : ''; };
export function equipSheet(w, id) {
  const s = EQUIP_SPOTS[id], r = ROOM[s.room], x = w.equip[id], d = EQUIPMENT[s.type], jobs = Object.values(w.tasks).filter((t) => t.equip === id), coming = s.outside && alive(w).filter((c) => c.act?.task?.equip === id && c.act.phase !== 'do'), here = alive(w).filter((c) => c.act?.task?.equip === id && c.act.phase === 'do'), n = s.outside ? OUTSIDE() : r.equip.filter((e) => EQUIPMENT[e.type].machine);
  const asleep = x.off && wakerOf(w, s.type), more = betterOf(w, s.type, asleep);
  const next = n[(n.findIndex((e) => e.id === id) + 1) % n.length];
  return `<div class="head"><div><h2>${tip('equip:' + id, equipName(w, id))}</h2><span class="sub">${s.outside ? tip('term:Outside', 'Outside') : inThe(s.room).replace(/^in/, 'In')}. ${sound(x)}</span></div>${n.length > 1 ? `<button data-a="equip:${next.id}" aria-label="Next machine in this room">›</button>` : ''}<button data-a="close" aria-label="Close">✕</button></div>${asleep ? `<p>${esc(machineNote(s.type, id))}</p><h3>To put it back into operation</h3><p class="wants">${esc(wantsOf(w, id))}</p>${projectBox(w, asleep, true)}${more}<button class="wide" data-a="room:${s.room}">Show the whole room</button>` : `${wholeButton(w, { equip: id }, x.broken ? 'Repair it' : 'Service it')}
  ${x.mend ? bar('Repair', x.mend * 100, 'var(--teal)') : bar('Condition', x.broken ? 0 : x.cond)}${s.type === 'tray' ? bar('Growth', x.growth) + bar('Plant health', x.health) : ''}<p>${esc(machineNote(s.type, id))}</p>${capacityLine(w, s.type)}${kitBox(w, x, s.type)}${x.broken && w.res.parts < partsFor(w, x) ? `<p class="warn">The repair takes ${partsFor(w, x)} ${need('parts')}, and there are ${Math.floor(w.res.parts)}.</p>` : ''}
  ${here.map((c) => person(c, esc(c.act.label))).join('')}${(coming || []).map((c) => person(c, 'On the way out')).join('')}${jobs.length ? `<h3>${tip('term:Triage', 'Needs doing')}</h3>${taskRows(w, jobs)}` : ''}
  <p class="sub">Looked after by the ${esc(OCCUPATIONS[s.outside ? hullOcc() : keeperOf(s.room)].name.toLowerCase())}s. ${x.faults ? `It has broken down ${x.faults === 1 ? 'once' : `${x.faults} times`}.` : 'It has never broken down.'}</p><button class="wide" data-a="room:${s.room}">${s.outside ? 'Show the hatch' : 'Show the whole room'}</button>${more}`}`;
}
// What is going on in a room, and what the commander may say about it.
const TONE = { work: 'At work', play: 'At play', odd: 'Odd', still: 'Nobody here', row: 'A falling-out', risk: 'Risky' };
const line = (w, x) => (x.by != null ? `<b>${esc(w.crew[x.by].name.split(' ')[0])}:</b> “${link(w, x.text)}”` : link(w, x.text));
// Something calm, that is going on by itself.
export function sceneCard(w, s, room, full = true) {
  const d = sceneData(s), o = full && !s.hot ? sceneOptions(w, s) : [];
  return `<article class="scene t-${d.tone}${s.result ? ' over' : ''}" data-k="s${s.id}"><span class="sub">${tip('tone:' + d.tone, TONE[d.tone])}${full ? '' : ' ' + inThe(room)}</span><h2>${esc(sceneTitle(w, s))}</h2><div class="steps">${full ? d.steps.slice(0, s.result ? 99 : s.step + 1).slice(-3).map((_, i, l) => { const k = (s.result ? d.steps.length : s.step + 1) - l.length + i; return `<p class="${!s.result && k === s.step ? '' : 'past'}">${line(w, sceneStep(w, s, k))}</p>`; }).join('') : s.result ? '' : `<p>${line(w, sceneStep(w, s))}</p>`}${s.result ? `<p>${link(w, s.result)}</p>` : ''}</div>${s.said && !s.result ? `<p class="sub">You said: ${esc(s.said[0].toLowerCase() + s.said.slice(1))}.</p>` : ''}${o.map((x) => `<button class="option" data-a='cmd:scene:${JSON.stringify({ id: s.id, key: x.key })}'><span><b>${esc(x.label)}</b><span class="sub">${esc(x.hint)}</span></span></button>`).join('')}</article>`;
}
// --- things that somebody could step in on ----------------------------------------------
export const hotIn = (w, room) => { const l = w.scenes.filter((s) => s.hot && reach(s).includes(room)); return l.find((s) => s.level === 'red' && !s.result) || l.find((s) => !s.result) || l[0] || null; };
export const placeOfTrouble = (s) => { const a = sceneData(s).area; const n = a ? AREAS[a].name : ROOM[s.room].name; return n[0].toUpperCase() + n.slice(1); };
const whereNow = (w, s) => { const e = s.help && w.crew[s.help.who]; return e ? `${e.name} ${s.help.at ? 'is dealing with it' : 'is on the way'}${s.help.self ? ', without being asked' : ''}.` : s.left ? 'You have left them to it.' : ''; };
const answer = (s, key) => `data-a='answer:${JSON.stringify({ id: s.id, key })}'`;
// Small matters stay small: one line of news, and one line for each thing you could do.
function smallCard(w, s) {
  const now = whereNow(w, s);
  return `<article class="matter yellow${now || s.result ? ' quiet' : ''}" data-k="s${s.id}"><h2>${esc(sceneTitle(w, s))}</h2><p>${s.result ? link(w, s.result) : line(w, sceneStep(w, s))}</p>${s.result ? '' : now ? `<p class="sub">${esc(now)}</p>` : ''}${troubleOptions(w, s).map((o) => (o.who != null ? `<button class="pick" ${answer(s, o.key)}>${face(w.crew[o.who])}<span><b>${esc(o.act)}</b><em>${esc(w.crew[o.who].name)}</em></span><i>${esc(ODDS(o.odds))}</i></button>` : `<button class="pick plainly" ${answer(s, o.key)}><span><b>${esc(o.act)}</b></span></button>`)).join('')}</article>`;
}
const ODDS = (p) => (p >= 0.8 ? 'Very likely' : p >= 0.62 ? 'Likely' : p >= 0.44 ? 'Even odds' : 'Long shot');
// Large ones get the whole screen. In a room's own page there is only a way back to it.
const largeCard = (w, s) => `<article class="matter red" data-k="s${s.id}"><h2>${esc(sceneTitle(w, s))}</h2><p>${s.result ? link(w, s.result) : esc(whereNow(w, s)) || line(w, sceneStep(w, s))}</p>${s.result || s.help ? '' : `<button class="wide" data-a="event:${s.id}">Decide what to do</button>`}</article>`;
export const troubleCard = (w, s) => (s.level === 'red' ? largeCard(w, s) : smallCard(w, s));
export function eventView(w, s) {
  const d = sceneData(s), o = troubleOptions(w, s), crew = o.filter((x) => x.who != null && !/^guard/.test(x.key)), rest = o.filter((x) => !crew.includes(x));
  return `<div class="event"><div class="head"><div><span class="sub">${esc(placeOfTrouble(s))}</span><h1>${esc(sceneTitle(w, s))}</h1></div><button data-a="event:" aria-label="Back to the ship">✕</button></div>
  <div class="story">${d.steps.slice(0, s.step + 1).slice(-3).map((_, i, l) => { const k = s.step + 1 - l.length + i; return `<p class="${k === s.step ? '' : 'past'}">${line(w, sceneStep(w, s, k))}</p>`; }).join('')}${s.result ? `<p>${link(w, s.result)}</p>` : ''}</div>
  ${s.who.length ? `<div class="faces">${s.who.map((id) => w.crew[id]).map((c) => `<button data-a="crew:${c.id}" aria-label="${esc(c.name)}">${face(c)}<span>${esc(c.name.split(' ')[0])}</span></button>`).join('')}</div>` : ''}
  ${s.result ? '' : o.length ? `<div class="choices">${crew.map((x) => { const c = w.crew[x.who]; return `<button class="choice" ${answer(s, x.key)}>${face(c)}<span><b>${esc(x.act)}</b><span>${esc(c.name)}, ${esc(OCCUPATIONS[c.occ].name.toLowerCase())}</span><em>${esc(x.why)}</em></span><i>${esc(x.word)}</i></button>`; }).join('')}</div><div class="choices ranks">${rest.map((x) => `<button class="choice${x.key === 'leave' ? ' leave' : ''}" ${answer(s, x.key)}>${x.who != null ? face(w.crew[x.who]) : ''}<span><b>${esc(x.act)}</b>${x.who != null ? `<span>${esc(w.crew[x.who].name)}, ${esc(OCCUPATIONS[w.crew[x.who].occ].name.toLowerCase())}</span>` : ''}<em>${esc(x.why)}</em></span>${x.word ? `<i>${esc(x.word)}</i>` : ''}</button>`).join('')}</div>` : `<p>${esc(whereNow(w, s))}</p>`}</div>`;
}
function handsBox(w, kind) {
  const d = HANDS[kind], l = handsOf(w, kind), n = wanted(w, kind);
  return `<h3>${esc(d.plural.replace(/^./, (x) => x.toUpperCase()))}: ${l.length} of ${roomFor(kind)}</h3>${l.map((h) => handRow(w, h)).join('') || '<p class="sub">None yet.</p>'}${w.building[kind] > 0 && l.length < n ? bar('Next one', w.building[kind] * 100, 'var(--teal)') : ''}<p class="sub">${esc(d.note)} ${l.length < n ? `The next one takes ${d.parts} spare parts, and is begun when there are plenty.` : ''}</p>${field(POLICIES.hands.name, 'rm-hands', choose('policy', { key: 'hands' }, 'value', POLICIES.hands.options, w.policy.hands, 'rm-hands'))}`;
}
export function handSheet(w, h) {
  const d = HANDS[h.kind];
  return `<div class="head"><div><h2>${esc(h.name)}</h2><span class="sub">${d.name}. ${h.room ? 'I' + inThe(h.room).slice(1) : 'In the corridor'}.</span></div><button data-a="close" aria-label="Close">✕</button></div>
  ${h.kind === 'android' ? androidBox(w, h, bar, 'warning') : ''}<p class="blurb">${esc(d.note)}</p><div class="now"><b class="l2">${esc(doingNow(h))}</b></div>${bar('Charge', h.charge)}${bar('Condition', h.cond)}${h.kind === 'android' ? bar('Sense', h.sense, 'var(--teal)') + androidBox(w, h, bar) : ''}
  <p class="sub">${h.kind === 'android' ? `${h.sense < 40 ? 'It does as it is told, more or less.' : h.sense < 70 ? 'It has begun to notice things.' : 'It has opinions, and keeps most of them to itself.'} It is taught while it charges, by anybody with Android Psychology. With more sense it works better and makes fewer mistakes.` : 'It is serviced while it charges, by anybody with Robotics.'} It has finished ${h.done} job${h.done === 1 ? '' : 's'} since day ${dayOf(h.made)}.</p><button class="wide" data-a="room:${d.home}">Show where it lives</button>`;
}
function studyBox(w, id) {
  const l = alive(w).filter((c) => c.act?.kind === 'study' && c.act.room === id && c.act.phase === 'do'), at = (c) => company(w, c, c.act.subject, id);
  return `<h3>Studying now</h3>${l.map((c) => { const k = at(c); return person(c, `${esc(c.act.subject)}${k.teacher ? `, beside ${esc(k.teacher.name)}, who knows it` : ''}`, `${k.speed.toFixed(1)}×`); }).join('') || '<p class="sub">Nobody at the moment. Most people come in the evening.</p>'}<p class="sub">The figure is how much faster they are learning than they would alone. Company helps a little. Somebody good at the subject helps a great deal.</p>`;
}
// What was picked here is `item` and `trip`, for the orders, and `graph`.
// A whole wing. Mostly it is come to when something has gone wrong in all of it at once.
export const hotWing = (w, id) => { const l = w.scenes.filter((s) => s.hot && areaOf(s) === id); return l.find((s) => s.level === 'red' && !s.result) || l.find((s) => !s.result) || l[0] || null; };
const partOf = (id) => Object.keys(AREAS).find((k) => AREAS[k].rooms.includes(id));
const wingHas = (id) => Object.keys(AREAS).find((k) => AREAS[k].rooms.includes(id) && AREAS[k].rooms.length > 1);
// A wing that nobody has got into yet: what is known about it, and what it would take.
function shutSheet(w, id) {
  const p = PROJECTS[id];
  return `<div class="head"><div><h2>${esc(p.name)}</h2><span class="sub">${underWay(w, id) ? (p.kind === 'annex' ? 'Being fitted out' : 'Being opened') : p.kind === 'annex' ? 'Never fitted out' : 'Shut'}. ${p.kind === 'annex' ? '' : '<span class="warn">No air</span>. '} ${AREAS[id].rooms.length} ${AREAS[id].rooms.length === 1 ? 'room' : 'rooms'}</span></div><button data-a="close" aria-label="Close">✕</button></div>${projectBox(w, id, false, p.kind === 'annex' ? 'Fit it out' : 'Open it up')}<h3>Behind the door</h3><div class="tags">${AREAS[id].rooms.map((r) => `<span>${esc(ROOM[r].name)}</span>`).join('')}</div>`;
}
// One room of an open wing, found frozen.
const iceSheet = (w, id) => `<div class="head"><div><h2>${esc(ROOM[id].name)}</h2><span class="sub">${underWay(w, 'thaw-' + id) ? 'Being thawed' : 'Sealed'}. <span class="cold">Frozen solid</span></span></div><button data-a="close" aria-label="Close">✕</button></div>${projectBox(w, 'thaw-' + id, false, 'Thaw it out')}${wingHas(id) ? `<button class="wide" data-a="wing:${wingHas(id)}">Show ${esc(AREAS[wingHas(id)].name)}</button>` : ''}`;
export function wingSheet(w, id) {
  if (closedOf(w).includes(id)) return shutSheet(w, id);
  const l = AREAS[id].rooms, own = new Set(l), hot = hotWing(w, id), here = alive(w).filter((c) => own.has(c.room)), mean = (f) => l.reduce((s, r) => s + f(w.rooms[r]), 0) / l.length, broken = (r) => ROOM[r].equip.filter((e) => w.equip[e.id].broken).length, bad = l.filter((r) => !shut(r)).filter((r) => w.rooms[r].hazard || w.rooms[r].power < 0.4 || broken(r)).length;
  const state = (r) => { const q = w.rooms[r], n = broken(r); return shut(r) ? `<span class="cold">${underWay(w, 'thaw-' + r) ? 'Being thawed' : 'Frozen. Thaw it ›'}</span>` : q.hazard ? `<span class="warn">${HAZARD[q.hazard.type]}</span>` : q.power < 0.4 ? '<span class="warn">Dark</span>' : n ? `<span class="warn">${n} broken</span>` : q.dirt > 45 ? 'Dirty' : '<span class="ok">Fine</span>'; };
  return `<div class="head"><div><h2>${esc(wingName(id))}</h2><span class="sub">${l.length} ${l.length === 1 ? 'room' : 'rooms'}. ${bad ? `<span class="warn">${bad} with something wrong</span>` : '<span class="ok">Operational</span>'}</span></div><button data-a="close" aria-label="Close">✕</button></div>${hot ? troubleCard(w, hot) : ''}${bar('Power', mean((q) => q.power) * 100)}${bar('Cleanliness', 100 - mean((q) => q.dirt))}
  ${tabbed('wing', [['rooms', 'Rooms', () => [...l].sort((a, b) => shut(b) - shut(a)).map((r) => { const n = here.filter((c) => c.room === r).length, own = w.scenes.some((s) => s.hot && !s.result && !areaOf(s) && s.room === r); return `<button class="row live" data-a="room:${r}"><div>${esc(ROOM[r].name)}<em>${n ? `${n} ${n === 1 ? 'person' : 'people'} here` : 'Nobody here'}${own ? '. Something is going on' : ''}</em></div>${state(r)}</button>`; }).join('')], ['people', `People ${here.length}`, () => here.map((c) => person(c, `${esc(OCCUPATIONS[c.occ].name)}. ${esc(ROOM[c.room].name)}`)).join('') || '<p class="sub">Nobody.</p>']])}`;
}
// The reactor: how steady it is, which way that is going, and what is behind it.
const roundsBox = (w) => { const r = w.rounds, by = r.by != null ? w.crew[r.by] : null, h = Math.round((r.next - w.t) / 60); return `${field('Check it regularly', 'rx-rounds', choose('rounds', {}, 'every', ROUNDS, r.every, 'rx-rounds'))}<p class="sub">It wants checking about every ${ADVISED} hours. Supervision runs down in a day, and below ${BLIND}% the reactor has little to spare. ${r.last != null ? `Last checked ${w.t - r.last < 60 ? 'within the hour' : `${Math.round((w.t - r.last) / 60)} ${Math.round((w.t - r.last) / 60) === 1 ? 'hour' : 'hours'} ago`}${by ? ` by ${esc(by.name)}` : ''}.` : 'Nobody has checked it yet.'}${r.every && w.reactor.online ? ` ${h > 0 ? `Somebody will be sent in ${h} ${h === 1 ? 'hour' : 'hours'}.` : 'Somebody is being sent now.'}` : ''}</p>`; };
const reactorBox = (w) => { const l = holding(w); return `${bar('Stability', w.reactor.stability)}${bar('Supervision', w.reactor.attention)}<p class="sub">${steadying(w)}</p>${roundsBox(w)}${l.length ? `<h3>What is holding it back</h3>${l.map((x) => `<button class="row" data-a="${x.equip != null ? `equip:${x.equip}` : `room:${x.room}`}"><div>${esc(x.text)}</div><span class="${x.bad ? 'warn' : ''}">${x.bad ? 'unsteady' : 'less power'}</span></button>`).join('')}` : ''}`; };
const HAZARD = { fire: 'On fire', toxin: 'Contaminated', breach: 'Losing pressure', haunt: 'Haunted' };
export function roomSheet(w, id, chosen) {
  if (w.frozen?.includes(id)) return iceSheet(w, id); if (shut(id)) return shutSheet(w, partOf(id));
  const r = ROOM[id], q = w.rooms[id], people = alive(w).filter((c) => c.room === id), staff = alive(w).filter((c) => c.area === id), at = picks.room;
  const status = q.hazard ? `<span class="warn">${HAZARD[q.hazard.type]}</span>` : q.power < 0.4 ? '<span class="warn">Dark</span>' : r.equip.some((e) => w.equip[e.id].broken) ? '<span class="warn">Degraded</span>' : '<span class="ok">Operational</span>';
  const head = `<div class="head"><div><h2>${tip('room:' + id, r.name)}</h2><span class="sub">${status}. ${r.dept ? DEPARTMENTS[r.dept].name : 'Shared space'}</span></div>${roomIcons(w, id, at)}${hasBalance(id) ? rebalanceButton(w, id) : ''}<button data-a="close" aria-label="Close">✕</button></div>`;
  const about = () => `${bar('Power', q.power * 100)}${bar('Cleanliness', 100 - q.dirt)}${bar('Tidiness', 100 - q.clutter)}${roomButtons(w, id, at)}${id === 'reactor' ? reactorBox(w) : ''}${dutiesIn(id).map((d) => bar(DUTIES[d].name, w.duties[d]) + `<p class="sub">${esc(DUTIES[d].does)}</p>`).join('')}
  ${!hotIn(w, id) && sceneIn(w, id) ? sceneCard(w, sceneIn(w, id), id) : ''}
  <p class="sub">Draws ${r.power} kW${{ hydroponics: ` and about ${r.equip.filter((e) => e.type === 'tray').length * 7} water a day`, reactor: id === 'reactor' ? ` and burns about ${Math.round(100 * SCALE)} star fuel a day` : '', quartersA: '', water: '; returns grey water to the tanks' }[baseOf(id)] || ''}.</p>
  ${field('Access', 'rm-acc', choose('access', { room: id }, 'value', ACCESS, q.access, 'rm-acc'))}
  ${(w.before[id] || []).length ? `<h3>Earlier</h3>${w.before[id].map((b) => `<div class="row"><div>${esc(b.title)}<em>${clock(b.t)}. ${link(w, b.text)}</em></div></div>`).join('')}` : ''}${wingHas(id) ? `<button class="wide" data-a="wing:${wingHas(id)}">Show ${esc(AREAS[wingHas(id)].name)}</button>` : ''}`;
  const who = () => `<h3>Here now</h3><div class="faces">${people.map((c) => `<button data-a="crew:${c.id}" aria-label="${esc(c.name)}">${face(c)}<span>${esc(c.name.split(' ')[0])}</span></button>`).join('') || '<p class="sub">Nobody.</p>'}</div>
  <h3>Assigned</h3>${staff.map((c) => person(c, OCCUPATIONS[c.occ].name, onShift(w, c) ? 'on shift' : '')).join('') || '<p class="sub">Nobody is assigned here.</p>'}`;
  const machines = () => `${r.equip.filter((e) => EQUIPMENT[e.type].machine).map((e) => { const x = w.equip[e.id]; return `<button class="row live" data-a="equip:${e.id}"><div>${esc(equipName(w, e.id))}${x.off ? `<em>${esc(wantsOf(w, e.id))}</em>` : eyeOn(w, { equip: e.id }) ? '<em>Being seen to</em>' : ''}</div><span class="${x.off ? 'inop' : x.broken || x.cond < 40 ? 'warn' : ''}">${x.off ? 'inoperable' : x.broken ? 'broken' : Math.round(x.cond) + '%'}</span></button>`; }).join('') || '<p class="sub">Furniture only.</p>'}`;
  const hot = hotIn(w, id), broken = r.equip.some((e) => w.equip[e.id].broken), lab = id === 'androids', kinds = Object.keys(HANDS).filter((k) => HANDS[k].home === id && k !== 'android');
  const tabs = [id === 'bridge' && ['stations', 'Stations', () => bridgeTab(w), w.foe.raid ? 'red' : ''], id === 'xenoarch' && ['finds', 'Finds', () => findsTab(w), findsTone(w)], id === 'xenoarch' && ['devoted', 'Devoted', () => devoteBox(w)], ['room', 'Room', about], id === 'comms' && ['watch', 'Watch', () => watchTab(w)], id === 'hangar' && ['craft', 'Craft', () => recallButton(w) + hangarBox(w)], improvesIn(w, id).length && ['improve', 'Upgrades', () => improveTab(w, id)], lab && ['project', 'Project', () => projectTab(w) + dropBox(w, picks.drop === 'yes'), projectTone(w)], lab && building(w) && ['parts', 'Parts', () => partsTab(w)], lab && ['androids', 'Androids', () => androidsTab(w), androidTone(w)], ...kinds.map((k) => [k, 'Lifters', () => handsBox(w, k)]),
    ...queueTabs(w, id, chosen), hasQueue(id) && ['graph', 'Graph', () => roomGraph(w, id, chosen.graph, 2)], id === 'hangar' && ['outside', 'Outside', () => outsideBox(w)], STUDIES().includes(id) && ['study', 'Study', () => studyBox(w, id)], ['people', 'People', who], ['machines', 'Machines', machines, broken ? 'yellow' : ''], ['todo', 'To do', () => todoTab(w, id), '', true], ['repairs', 'Repairs', () => repairsTab(w, id), '', true]];
  // The emergency buttons are there as soon as the bridge is opened, whichever of its first pages that is on.
  return `${head}${hot ? troubleCard(w, hot) : ''}${id === 'bridge' && ['stations', 'room', 'people'].includes(shownOf('room', tabs)) ? raidCard(w) + sosBox(w) : ''}${tabbed('room', tabs)}`;
}

// --- full views ---------------------------------------------------------
const SORTS = { dept: (a, b) => a.dept.localeCompare(b.dept) || a.id - b.id, morale: (a, b) => a.psych.morale - b.psych.morale, stress: (a, b) => b.psych.stress - a.psych.stress, name: (a, b) => a.name.localeCompare(b.name) };
const WORST = 12; // how many of the unhappiest are worth listing
// What the filter can be set to. `kin` is a people, `doing` is what they are at, and `state` is how they are.
export const SIFTS = {
  kin: ['People', Object.fromEntries(Object.entries(SPECIES).map(([k, d]) => [k, d.plural])), (w, c, v) => c.species === v],
  doing: ['Doing', { work: 'Working', off: 'Off duty', bed: 'Asleep', away: 'On a flight' }, (w, c, v) => ({ away: c.status === 'away', bed: c.act?.kind === 'sleep', work: c.status !== 'away' && !!c.act?.task, off: c.status !== 'away' && !c.act?.task && c.act?.kind !== 'sleep' })[v]],
  worth: ['Rarity', Object.fromEntries(Object.entries(RARITIES).map(([k, d]) => [k, d.name])), (w, c, v) => c.rarity === v],
  state: ['State', { stress: 'Stressed', morale: 'Unhappy', ill: 'Hurt or ill' }, (w, c, v) => ({ stress: c.psych.stress > 55, morale: c.psych.morale < 45, ill: c.needs.health < 60 || illsOf(c).length > 0 })[v]],
};
const sifted = (sift = {}) => Object.entries(sift).filter(([k, v]) => SIFTS[k] && v);
export const sortCrew = (w, sort, sift) => { let l = alive(w); for (const [k, v] of sifted(sift)) l = l.filter((c) => SIFTS[k][2](w, c, v)); if (sort === 'dept' && ['stress', 'morale'].includes(sift?.state)) return l.sort(SORTS[sift.state]).map((c) => c.id); return (sort.startsWith('d:') ? l.filter((c) => c.dept === sort.slice(2)).sort(SORTS.name) : l.sort(SORTS[sort]).slice(0, ['morale', 'stress'].includes(sort) ? WORST : 999)).map((c) => c.id); };
const subs = (top, list, on) => `<div class="tabs sub-tabs scrolls">${list.map(([k, n, t]) => `<button id="sub-${k}" data-a="tab:${top}/${k}"${toned(t)} aria-pressed="${on === k}"${t ? ` aria-label="${n}${spoken(t)}"` : ''}>${n}</button>`).join('')}</div>`;
export const crewTabs = (w, on) => subs('crew', [['people', 'People'], ['health', 'Health', healthTone(w)], ['wings', 'Cultures'], ['society', 'Society']], on);
export { questsView };
// The colour of each button: red wants somebody now, yellow can wait. Charts never ask for anything.
const healthTone = (w) => (illCount(w) ? (alive(w).some((c) => c.needs.health < 25) ? 'red' : 'yellow') : ''), tradeTone = (w) => (tradeCount(w) ? 'yellow' : '');
export const navTone = (w, k) => (k === 'crew' ? (healthTone(w) === 'red' ? 'red' : '') : k === 'command' ? worst(questTone(w), tradeTone(w), stationTone(w)) : '');
export const newest = (w) => w.quests.reduce((n, q) => (isUrgent(q) && q.state === 'on' ? Math.max(n, q.id) : n), 0);
export const commandTabs = (w, on) => subs('command', [...(w.restore ? [['station', 'Station', stationTone(w)]] : []), ['tree', 'Tech tree'], ['quests', 'Quests', questTone(w)], ['trade', 'Trade', tradeTone(w)], ['stores', 'Production'], ['inventory', 'Inventory'], ['orders', 'Orders'], ['policies', 'Policies'], ['systems', 'Systems'], ['log', 'Log']], on);

const circleSays = (w, g) => { const left = Math.max(0, (100 - g.omens) / omensPerDay(w)); return `${g.omens < 40 ? 'Everything that ought to be shut is shut.' : g.omens < 65 ? 'Something is working loose. It would be a kindness to ask about it.' : g.omens < 85 ? 'What they are holding shut wants to be open.' : 'It is about to come open.'} As things are going, it will hold for about ${left < 1.5 ? 'a day' : `${Math.round(left)} days`}.`; };
export function wingsView(w) {
  const L = w.labs, ready = (k) => curbReady(w, k);
  const culture = (k) => { const g = w.wings[k], d = WING[k], m = wingMembers(w, k), h = leader(w, k), s = stage(w, k); return `<article class="card" data-k="w${k}"><h2>${esc(d.name)}</h2><span class="sub">${tip('stage:' + k, d.stages[s].name)}. ${m.length} ${m.length === 1 ? 'person' : 'people'}.${g.free ? ' <b class="warn">A kingdom, by treaty.</b>' : ''}${g.slack > w.t ? ` <b class="warn">${tip('term:Working to rule', 'Working to rule')} until ${clock(g.slack)}.</b>` : ''}</span><p>${esc(d.about)}</p>${bar({ cargo: 'Independence', science: 'Arrogance', arcana: 'Strangeness' }[k], g.pride, s >= 3 ? 'var(--coral)' : s >= 2 ? 'var(--gold)' : 'var(--teal)')}${k === 'science' ? badBar('Rivalry', L.heat) : k === 'arcana' ? badBar('Omens', g.omens) : ''}
    <p class="sub">${k === 'cargo' ? `Put aside for themselves: ${Math.round(g.hoard.food)} food and ${Math.round(g.hoard.parts)} parts.` : k === 'arcana' ? circleSays(w, g) : `Results so far: xenobiology ${L.bio}, xenochemistry ${L.chem}, medicine ${L.med}.${L.reckless > w.t ? ' They are competing for a prize, and are not being careful.' : ''}`}</p>
    ${h && h.status !== 'dead' ? person(h, g.title ? `Known as ${esc(g.title)}` : 'The one they listen to') : ''}${g.customs ? `<ul>${d.customs.slice(0, g.customs).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    <h3>What you can do</h3><div class="grid">${Object.entries(CURBS[k]).filter(([x]) => !(x === 'crown' && g.free)).map(([x, c]) => `<button data-a='cmd:culture:${JSON.stringify({ k, key: x })}'${ready(k) && Object.entries(c.cost || {}).every(([r, n]) => w.res[r] >= n) ? '' : ' disabled'}><b>${esc(c.label)}</b><br><span class="sub">${esc(c.hint)}</span></button>`).join('')}</div>${ready(k) ? '' : `<p class="sub">You did something about them recently. Give it until day ${dayOf(g.curbed + 2160)}, ${clock(g.curbed + 2160)}.</p>`}</article>`; };
  const on = Object.keys(WING).filter((k) => stirring(w, k)), off = Object.keys(WING).filter((k) => !on.includes(k)), says = { cargo: 'Cargo can be pushed back, but never cured, and pushing hurts.', science: 'The scientists can be pushed back, but never cured, and pushing hurts.', arcana: 'The Circle hardly need pushing. They need asking how it is going.' };
  return `<p>${on.length ? `Most of the crew are just crew. ${on.length === 3 ? 'Three groups are not. Cargo and the scientists can be pushed back, but never cured, and pushing hurts. ' + says.arcana : on.length === 2 ? 'Two groups are not.' : `One group is not. ${says[on[0]]}`}` : 'Everybody aboard is just crew. It will not last.'}</p>
  ${on.length ? tabbed('cultures', on.map((k) => [k, WING[k].name, () => culture(k)]), 'inner even') : ''}${off.length ? `<h3>Not yet</h3>${off.map((k) => { const n = wingMembers(w, k).length; return `<div class="row dim"><div><b>${esc(WING[k].name)}</b><em>${n ? 'One person, which is not a culture. Two are.' : `Nobody aboard is one of ${esc(WING[k].people.replace(/^the /, 'the '))}. Two would be enough.`}</em></div></div>`; }).join('')}` : ''}`;
}
// `sort` is `dept` for everybody, or d:engineering and so on for one department. `sift` is the filter.
export function crewView(w, sort, order, sift = {}, open = false) {
  const c = alive(w), avg = (k) => c.reduce((s, x) => s + x.psych[k], 0) / (c.length || 1), on = sifted(sift).length, byDept = sort === 'dept' && !['stress', 'morale'].includes(sift.state);
  const list = order.map((id) => w.crew[id]).filter((x) => x.status !== 'dead'), dead = w.crew.length - c.length; let last = null;
  const box = `<div class="sift">${Object.entries(SIFTS).map(([k, [any, l]]) => `<select id="sift-${k}" data-f="sift-${k}" aria-label="${any}"${sift[k] ? ' class="set"' : ''}><option value="">${any}</option>${Object.entries(l).map(([v, n]) => `<option value="${v}"${sift[k] === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`).join('')}</div>`;
  return `<h1>${c.length} aboard${dead ? `, ${dead} lost` : ''}</h1><div class="cols"><div>${bar('Morale', avg('morale'))}${bar('Loyalty', avg('loyalty'))}</div><div>${badBar('Stress', avg('stress'))}${badBar('Fatigue', avg('fatigue'))}</div></div>
  <div class="sifting"><button id="sift" class="${on ? 'set' : ''}" data-a="sift:" aria-pressed="${open}" aria-label="Filter${on ? `, ${on} set` : ''}">${mark('filter')}</button><div class="tabs scrolls inner">${[['dept', 'Everyone'], ...Object.keys(DEPARTMENTS).filter((k) => c.some((x) => x.dept === k)).map((k) => ['d:' + k, DEPARTMENTS[k].name])].map(([k, n]) => `<button id="so-${k.replace(':', '-')}" data-a="sort:${k}" aria-pressed="${sort === k}">${n}</button>`).join('')}</div></div>${open ? box : ''}${on ? `<p class="sub">${list.length} of ${c.length} shown. <button class="see" data-a="sift:clear">Clear</button></p>` : ''}
  ${list.map((x) => { const h = byDept && x.dept !== last ? `<h3>${DEPARTMENTS[x.dept].name}</h3>` : ''; last = x.dept; return h + person(x, `${OCCUPATIONS[x.occ].name}. ${esc(brief(x))}`, x.status === 'detained' ? '<span class="warn">brig</span>' : sort === 'stress' || sift.state === 'stress' ? Math.round(x.psych.stress) + '%' : `<span class="${x.psych.morale < 35 ? 'warn' : ''}">${moodWord(x.psych.morale)}</span>`); }).join('') || '<p>Nobody fits that at the moment.</p>'}`;
}

// The outside of the ship, one line for each kind of thing.
const OUT_DOES = { solar: 'Power', radiator: 'Reactor cooling', dish: 'Listening', mast: 'Seeing debris', thruster: 'Holding the orbit', mainengine: 'Speed on a journey', plating: 'Hull wear' };
const outsideBox = (w) => { const out = outNow(w); return `<h3>${tip('term:Outside', 'Outside')}</h3>${out.map((c) => person(c, esc(doing(c)), 'outside')).join('') || '<p class="sub">Nobody is outside at the moment.</p>'}${summary(w).map((k) => `<button class="row live" data-a="equip:${k.worst.id}"><div>${esc(k.name)}${k.n > 1 ? ` × ${k.n}` : ''}<em>${OUT_DOES[k.type]}${k.broken ? `. ${k.broken} broken` : ''}</em></div><span class="${k.level < 60 ? 'warn' : k.level > 85 ? 'ok' : ''}">${k.level}%</span></button>`).join('')}`; };
import { standing as chartStanding, roomGraph } from './charts.js?v=69adc47630';
export { firstOn, shelfOf, readout, roomGraph } from './charts.js?v=69adc47630';
import { chartsView as charts } from './charts.js?v=69adc47630';
export const chartsView = (w, id, days) => charts(w, id, days, id === 'ship' ? shipBox(w) : '');
// The four things about the ship itself, what wears each of them down, and what can be done about it.
function shipBox(w) {
  const row = (name, v, note, does) => `<div class="row live task"><div>${name} <b class="${v < 40 ? 'warn' : v > 70 ? 'ok' : ''}">${Math.round(v)}%</b><em>${note}</em></div>${does}</div>`, go = (to, what) => `<button class="mini" data-a="${to}">${what}</button>`, ward = Object.values(w.tasks).find((t) => t.type === 'ward'), dim = shut('thaumic');
  return `<h3>What to do about it</h3>${hullButton(w)}${row(tip('term:Wards', 'Wards'), w.wards, dim ? 'Nobody can renew them while the Thaumic Chamber is shut.' : 'They fade. Arcanists renew them.', dim ? go(`wing:${partOf('thaumic')}`, 'Show it') : ward ? attendButton(w, askFor(ward)) : '')}${row('Reactor', w.reactor.stability, steadying(w), go('room:reactor', 'Show it'))}${row(tip('term:Standards', 'Standards'), 100 - w.slack, 'They slip when nobody steps in. Answering what needs you puts them right.', go('tab:alerts', 'Show me'))}`;
}
// The hull wears by itself, and is mended from inside, at one seam after another. This is the button for all of it.
const hullButton = (w) => { const on = eyeOn(w, HULL); return `${w.hull < SOUND || on ? wholeButton(w, HULL, 'Repair the hull', on ? '' : `${Math.round(w.hull)}% sound`) : `<p class="ok">The hull is sound: ${Math.round(w.hull)}%.</p>`}<p class="sub">Dust and strain wear the hull down, day after day. Hull mechanics patch it, and use a few parts. Below 55%, a seam may give way by itself.</p>`; };
export function systemsView(w) {
  const h = w.history.slice(-96), spark = (k, max) => `<svg class="spark" viewBox="0 0 96 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${h.map((p, i) => `${(i * 96 / Math.max(1, h.length - 1)).toFixed(1)},${(29 - (28 * Math.min(p[k], max)) / max).toFixed(1)}`).join(' ')}"/></svg>`;
  const idle = w.equip.filter((e) => e.off && !(EQUIP_SPOTS[e.id].room && shut(EQUIP_SPOTS[e.id].room))).filter((e, i, l) => l.findIndex((o) => EQUIP_SPOTS[o.id].type === EQUIP_SPOTS[e.id].type) === i), broken = w.equip.filter((e) => e.broken), worn = w.equip.filter((e) => !e.broken && !e.off && !(EQUIP_SPOTS[e.id].room && shut(EQUIP_SPOTS[e.id].room)) && EQUIPMENT[EQUIP_SPOTS[e.id].type].machine).sort((a, b) => a.cond - b.cond).slice(0, 5), haz = lit().filter((r) => w.rooms[r.id].hazard), x = w.reactor, trays = TRAYS().map((e) => w.equip[e.id]);
  const names = { crops: 'Staple crops', food: 'Pressed food', meals: 'Ordinary dinners', water: 'Clean water', grey: 'Used water', oxygen: 'Air', battery: 'Batteries', fuel: 'Star fuel', ore: 'Ore', parts: 'Spare parts', medical: 'Medicine', waste: 'Waste' };
  const eq = (e) => { const s = EQUIP_SPOTS[e.id]; return `<button class="row" data-a="equip:${e.id}"><div>${esc(equipName(w, e.id))}<em>${s.outside ? 'Outside' : esc(ROOM[s.room].name)}</em></div><span class="${e.broken || e.cond < 40 ? 'warn' : ''}">${e.broken ? 'broken' : Math.round(e.cond) + '%'}</span></button>`; };
  const pressure = ROOMS.some((r) => w.rooms[r.id].hazard?.type === 'breach');
  return tabbed('systems', [['core', 'Core', () => `<p class="sub">The ship needs these looked after. The first four keep everybody alive.</p>${coreStatus(w).map((c) => `<button class="row live" data-a="${c.id === 'hull' ? `roomtab:${c.room}/repairs` : `room:${c.room}`}"><div>${c.vital ? `<b>${c.name}</b>` : c.name}<em>${staffOf(c)} fit for duty. ${c.wing}</em></div><span class="${c.level < 40 || !c.staff ? 'warn' : c.level > 70 ? 'ok' : ''}">${c.level < 40 || !c.staff ? 'failing' : c.level > 70 ? 'good' : 'slipping'} ${Math.round(c.level)}%</span></button>`).join('')}
  ${haz.length ? `<h3 class="warn">Emergencies</h3>${haz.map((r) => `<button class="row" data-a="room:${r.id}"><div>${{ fire: 'Fire', toxin: 'Contamination', breach: 'Hull breach', haunt: 'Manifestation' }[w.rooms[r.id].hazard.type]}<em>${esc(r.name)}</em></div><span class="warn">${Math.round(w.rooms[r.id].hazard.sev)}%</span></button>`).join('')}` : ''}`, haz.length ? 'red' : ''], ['capacity', 'Capacity', () => `<p class="sub">Most machines are there two or three times over. With one broken, the work goes on more slowly, and the others wear faster for it.</p>${Object.keys(POWERS).map((k) => [k, capacityOf(w, k)]).filter((x) => x[1]).sort((a, b) => a[1].level - b[1].level).map(([k, c]) => bar(c.all > 1 ? `${c.what}, ${c.n}\u00a0of\u00a0${c.all}` : c.what, c.level)).join('')}`], ['stores', 'Stores', () => `<p class="sub">The last eight days. Tap one for the whole story.</p>${Object.entries(names).map(([k, n]) => { const o = outlook(w, k, 3), flat = Math.abs(o.net) < o.top * 0.01 || o.rates.known < 0.2; return `<button class="trend" data-a="chart:${k}"><span>${icon(k)} ${n}</span>${spark(k, CAPS[k])}<span>${Math.round(w.res[k])} / ${CAPS[k]}<em class="${flat ? '' : o.net > 0 !== (k === 'waste') ? 'pos' : 'neg'}">${flat ? 'steady' : `${o.net > 0 ? '▲ +' : '▼ −'}${Math.abs(o.net) < 10 ? Math.abs(o.net).toFixed(1) : Math.round(Math.abs(o.net))} a day`}</em></span></button>`; }).join('')}
  <div class="pair"><button data-a="tab:charts">All the data</button><button data-a="tab:command/stores">Production</button></div>`], ['power', 'Power', () => `<p>${x.online ? `The reactor gives ${Math.round(x.output)} of ${REACTOR_MAX} kW, and the solar panels ${x.solar} of ${SOLAR}. The ship wants ${Math.round(x.demand)}.` : `<b class="warn">Offline.</b> Running on batteries, and ${x.solar} kW from the solar panels.`}</p>${reactorBox(w)}
  <p class="sub">When power runs short, groups with higher priority are supplied first.</p>${Object.entries(POWER_GROUPS).map(([k, n]) => prio('power-' + k, `${n} (${Math.round(w.powerLevel[k] * 100)}%)`, 'pw-' + k, choose('powerPriority', { group: k }, 'level', LEVELS, w.powerPriority[k], 'pw-' + k))).join('')}`], ['outside', 'Outside', () => outsideBox(w)], ['environment', 'Environment', () => `<p>${pressure ? '<b class="warn">Hull pressure is falling.</b>' : 'Hull pressure is steady at 101 kPa.'} Water and air chemistry was last balanced to ${Math.round(w.attention.water)}%.</p>${bar('Hull', w.hull)}${bar('Wards', w.wards)}${bar('Attunement', w.attune)}${bar('Bridge watch', w.attention.bridge)}
  <h3>Hydroponics</h3><p>${trays.filter((t) => t.growth >= 90).length} of ${trays.length} trays ripe; average plant health ${Math.round(trays.reduce((s, t) => s + t.health, 0) / trays.length)}%.</p>
`], ['machines', 'Machines', () => `<h3>Broken</h3>${broken.length ? broken.map(eq).join('') : '<p class="ok">Nothing is broken.</p>'}${idle.length ? `<h3>${tip('term:Inoperable', 'Inoperable')}</h3>${idle.map((e) => `<button class="row" data-a="equip:${e.id}"><div>${esc(equipName(w, e.id))}<em>${esc(wantsOf(w, e.id))}</em></div></button>`).join('')}` : ''}<h3>Most worn</h3>${worn.map(eq).join('')}`, broken.length ? 'yellow' : ''], ['better', 'Upgrades', () => betterList(w)]], 'inner');
}

export function ordersView(w) {
  const now = activeOrders(w);
  const crew = alive(w);
  return tabbed('orders', [['give', 'Give an order', () => `<p>You can set the terms. The crew decide what to do about them.</p>${bar('Authority', w.authority)}<p class="sub">Orders spend it, stepping in earns it, and otherwise it settles by itself. High ${tip('term:Standards', 'standards')} help.</p>
  ${now.length ? `<h3>Orders in force</h3>${now.map((o) => `<div class="row"><div>${esc(o.name)}<em>${o.replies.comply} complying, ${o.replies.reluctant} grudging, ${o.replies.ignored} ignoring. Until ${clock(o.until)}.</em></div><button data-a='cmd:cancelOrder:${JSON.stringify({ id: o.id })}'>End</button></div>`).join('')}` : ''}
  <h3>Priority call to a department</h3><div class="grid">${Object.entries(DEPARTMENTS).map(([k, d]) => `<button style="--c:${d.color}" data-a='cmd:order:${JSON.stringify({ type: 'call', dept: k })}'>${d.name}</button>`).join('')}</div>
  <h3>Ship-wide orders</h3><div class="grid">${['alert', 'rest'].map((k) => `<button style="--c:var(--coral)" data-a='cmd:order:${JSON.stringify({ type: k })}'><b>${ORDERS[k].name}</b><br><span class="sub">${ORDERS[k].help}</span></button>`).join('')}</div>
`], ['say', 'Announcements', () => `<div class="grid">${Object.entries(ANNOUNCEMENTS).map(([k, a]) => `<button data-a='cmd:announce:${JSON.stringify({ type: k })}'><b>${a.name}</b><br><span class="sub">${a.help}</span></button>`).join('')}</div>
`], ['depts', 'Departments', () => `<p class="sub">Whose work comes first.</p>${Object.entries(DEPARTMENTS).map(([k, d]) => prio('dept-' + k, `${d.name} (${crew.filter((c) => c.dept === k).length})`, 'dp-' + k, choose('deptPriority', { dept: k }, 'level', LEVELS, w.deptPriority[k], 'dp-' + k))).join('')}`], ['stores', 'Stores', () => `<p class="sub">Which stores matter most.</p>${Object.entries(RESOURCE_FOCUS).map(([k, n]) => prio('res-' + k, n, 'rp-' + k, choose('resPriority', { res: k }, 'level', LEVELS, w.resPriority[k], 'rp-' + k))).join('')}`], ['memory', 'Precedents', () => `<h3>${tip('term:Precedent', 'What the crew remember')}</h3>${w.precedents.filter((p) => p.until > w.t).sort((a, b) => b.weight - a.weight).map((p) => `<div class="row"><div>${esc(p.text)}<em>${p.tag === 'harsh' ? 'Makes them afraid, and angrier in groups' : 'Makes them trust you, and take liberties'}. Fades by day ${dayOf(p.until)}.</em></div><span class="${p.tag === 'harsh' ? 'neg' : 'pos'}">${p.tag === 'harsh' ? 'harsh' : 'lenient'}</span></div>`).join('') || '<p class="sub">Nothing yet. What you decide will be listed here for as long as it matters.</p>'}`]], 'inner');
}
export function policiesView(w) {
  const depts = [...new Set(lit().map((r) => r.dept || ''))], known = Object.entries(POLICIES).filter(([, p]) => !p.needs || (ROOM[p.needs] && !shut(p.needs))), rule = ([k, p]) => field(p.name, 'po-' + k, choose('policy', { key: k }, 'value', p.options, w.policy[k], 'po-' + k)) + `<p class="sub">${p.help}</p>`;
  return tabbed('policies', [...Object.entries(POLICY_KINDS).map(([g, n]) => [g, n, () => `${g === 'crew' ? '<p class="sub">Standing rules. They cost no authority, and the crew have opinions about most of them.</p>' : ''}${known.filter(([, p]) => p.kind === g).map(rule).join('')}`]), ['rooms', 'Room access', () => tabbed('access', depts.map((d) => [d, DEPARTMENTS[d]?.name || 'Everybody', () => lit().filter((r) => (r.dept || '') === d).map((r) => field(r.name, 'ac-' + r.id, choose('access', { room: r.id }, 'value', ACCESS, w.rooms[r.id].access, 'ac-' + r.id))).join('')]))]], 'inner');
}

export function societyView(w) {
  const live = active(w), pairs = { partner: [], rival: [], friend: [] };
  for (const c of alive(w)) for (const id in c.rel) { const o = w.crew[id], t = c.rel[id].tag; if (+id > c.id && o.status !== 'dead' && pairs[t]) pairs[t].push([c, o]); }
  const pr = (l) => l.slice(0, 14).map(([a, b]) => `<div class="row"><div><button data-a="crew:${a.id}">${esc(a.name)}</button> and <button data-a="crew:${b.id}">${esc(b.name)}</button></div></div>`).join('');
  const crimes = w.violations.filter((v) => v.reported).slice(-8).reverse();
  return tabbed('society', [['beliefs', 'Movements', () => `${live.map((m) => { const l = members(w, m); return `<article class="card" data-k="m${m.id}"><h2>${esc(m.name)}</h2><span class="sub">${l.length} ${l.length === 1 ? 'member' : 'members'}, a ${standing(l.length, m.type)}. Founded day ${dayOf(m.born)}.${m.strike ? ' <b class="warn">On strike.</b>' : ''}</span><p class="quote">“${link(w, m.revelation)}”</p>
    ${m.type === 'grievance' ? '' : `<ul>${m.tenets.map((t) => `<li>${esc(tenetText(w, m, t))}</li>`).join('')}</ul><p class="sub">Meets at ${clock(m.hour)} in the ${esc(ROOM[m.room].name)}. Reveres ${esc(m.subjectName)}.</p>`}
    ${l.sort((a, b) => b.conv[m.id] - a.conv[m.id]).slice(0, 8).map((c) => person(c, c.id === m.founder ? 'leader' : OCCUPATIONS[c.occ].name, `${Math.round(c.conv[m.id])}%`)).join('')}${l.length > 8 ? `<p class="sub">and ${l.length - 8} more</p>` : ''}</article>`; }).join('') || '<p>No movements yet. Give them time, or a strange enough soup.</p>'}
  ${w.movements.some((m) => m.ended) ? `<h3>Extinct movements</h3>${w.movements.filter((m) => m.ended).map((m) => `<p>${esc(m.name)} <span class="sub">day ${dayOf(m.born)} to ${dayOf(m.ended)}, peak ${m.peak}</span></p>`).join('')}` : ''}`], ['odd', 'Curiosities', () => `${w.phenomena.slice().sort((a, b) => b.fame - a.fame).slice(0, 10).map((p) => { const n = alive(w).filter((c) => (c.awe[p.id] || 0) > 30).length; return `<div class="row"><div>${tip('ph:' + p.id, p.name[0].toUpperCase() + p.name.slice(1))}<em>${{ astronomical: 'In the sky', nuclear: 'In the reactor', specimen: 'Specimen', artifact: 'Artifact', plant: 'Plant', dish: 'Dish', machine: 'Machine', person: 'Crew member', supernatural: 'Unexplained event' }[p.type]}${p.explained != null ? ', since explained' : ''}</em></div><span>${n ? `${n} ${p.type === 'specimen' ? 'attached' : 'fascinated'}` : ''}</span></div>`; }).join('')}
`], ['ties', 'Ties', () => `${pairs.partner.length ? `<h3>Couples</h3>${pr(pairs.partner)}` : ''}${pairs.rival.length ? `<h3>Rivalries</h3>${pr(pairs.rival)}` : ''}<h3>Friendships (${pairs.friend.length})</h3>${pr(pairs.friend) || '<p class="sub">Nobody is close yet.</p>'}
`], ['crime', 'Offences', () => `${crimes.map((v) => person(w.crew[v.offender], esc(v.desc) + (v.falseCharge ? ' (falsely)' : ''), v.resolved || 'open')).join('') || '<p class="sub">A clean record so far.</p>'}`]], 'inner');
}

// --- alerts -------------------------------------------------------------
export const ALERT_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 23 21.5H1Z" fill="currentColor"/><path d="M10.8 8.5h2.4v7h-2.4zM10.8 17h2.4v2.4h-2.4z" fill="#f3e9da"/></svg>';
const REMEDY = {
  'Nobody is in charge': 'Step in now and then. See Interventions.', 'Standards are slipping': 'Step in now and then, or hold a festival. See Interventions.', 'A scientist took over my job': 'Do something about the scientists, under Cultures.',
  'Needs a proper break': 'Hold a festival or order a rest day.', 'Tired from work': 'Shorten shifts, or give them a day off.', 'Shifts are too long': 'Go back to standard shifts.', 'Living on tight rations': 'Raise rations, if the stores allow.', 'Annoyed by same food': 'A second cook brings variety.', 'Disgusted by the mess': 'Raise the priority of Logistics, who clean.', 'Hungry and short-tempered': 'Get more people into Provisions.',
  'Afraid of the brig': 'Ease security, and arrest fewer people.', 'Resents being arrested': 'Time, or a kindness.', 'Watched by security': 'Ease security.', 'Covering for absent colleagues': 'Move somebody into their department.', 'Dreams of better work': 'Move them to a department they would like.', 'Their faith is forbidden': 'Allow worship.', 'Resents the curfew': 'Lift the curfew.', 'Something is loose aboard': 'Call an emergency where it is.', 'Scared of the dark': 'Get the reactor running.',
};
const remedy = (r) => REMEDY[r] || (r.startsWith('Bored of') ? 'Move them to another department for a while, or hold a festival.' : '');
function stressTab(w) {
  const l = alive(w).map((c) => ({ c, b: band(c), r: reason(w, c), d: limit(c) - c.psych.stress })).sort((a, b) => a.d - b.d), show = l.filter((x) => x.b !== 'fine'), top = commonest(w, l.map((x) => x.c)).slice(0, 4), d = Math.floor(breakDays(w));
  return `<p>${show.length ? `${show.length} of ${l.length} are feeling it.` : 'Everyone is coping.'} The last proper break was ${d < 1 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`}.</p>
  ${tabbed('stress', [['why', 'Causes', () => (top.length ? top.map(({ label: r, n }) => `<div class="row"><div>${pressureTip(r)}<em>${remedy(r)}</em></div><span>${n} ${n === 1 ? 'person' : 'people'}</span></div>`).join('') : '<p class="sub">Nothing in particular.</p>')], ...[['breaking', 'At breaking point'], ['edge', 'On edge'], ['strained', 'Strained']].map(([k, n]) => { const s = l.filter((x) => x.b === k); return s.length && [k, n, () => s.map((x) => person(x.c, `<b>${esc(x.r)}</b>. ${OCCUPATIONS[x.c.occ].name}`, Math.round(x.c.psych.stress) + '%')).join(''), k === 'breaking' ? 'yellow' : '']; })], 'inner')}`;
}
function minorTab(w) {
  const l = minorAlerts(w), note = '<p class="sub">These can wait for a few hours. Look at them within six or so, and no harm is done.</p>';
  const name = (m) => { const at = m.of ? m.title.indexOf(m.name) : -1; return at < 0 ? esc(m.title) : esc(m.title.slice(0, at)) + tip(m.of, m.name) + esc(m.title.slice(at + m.name.length)); };
  return l.length ? note + l.map((m) => `<div class="row live" data-k="n${m.k}"><button class="plain" data-a="${m.k === 'hull' ? 'chart:ship' : m.k[0] === 'e' ? 'equip:' + m.k.slice(1) : m.k[0] === 'a' ? 'hand:' + m.k.slice(1) : 'room:' + m.room}"><b class="${m.rank < 3 ? 'warn' : ''}">${name(m)}</b><em>${m.matter ? RANK_MARK(m.matter) + ' ' : ''}${esc(m.detail)}</em></button>${m.level != null ? `<span class="at${m.level < 40 ? ' warn' : ''}">${Math.round(m.level)}%</span>` : ''}${m.call ? callButton(w, m.room) : m.quiet ? '' : attendButton(w, m.k[0] === 'e' ? { equip: +m.k.slice(1) } : m.task ? { room: m.room, task: m.task } : { room: m.room })}</div>`).join('') + '<p class="sub">A call brings everyone who is able to help, and a false alarm costs authority. The wrench has something mended, and the eye has something done. Those are calmer, and cost nothing. Tap an underlined name to see what it does for the ship.</p>' : '<p>Nothing is broken, filthy or haunted.</p>';
}
// What the warning sign says. Red is what ends badly if nobody comes. Whatever is merely broken does not light it.
const actTone = (w) => (troubles(w, 'red').some((s) => !s.help && !s.left) || stranded(w).length || pressing(w).length ? 'red' : troubles(w, 'yellow').some((s) => !s.help && !s.left && !s.result) || calls(w).length || stuck(w).length || w.digs.party?.phase === 'meet' ? 'yellow' : '');
const minorTone = (w) => { const l = minorAlerts(w); return l.some((m) => m.rank < 4) ? 'yellow' : ''; };
const majorTone = (w) => (openIncident(w) || majors(w).length ? 'red' : '');
export const alertTone = (w) => worst(majorTone(w), actTone(w), minorTone(w));
function actTab(w) {
  const row = (s) => { const now = whereNow(w, s); return `<button class="row matter-row ${s.level}${now ? ' quiet' : ''}" data-k="s${s.id}" data-a="${s.level === 'red' && !s.help ? 'event:' + s.id : 'room:' + s.room}"><div><b>${esc(sceneTitle(w, s))}</b><em>${esc(placeOfTrouble(s))}. ${esc(now || (s.level === 'red' ? 'Serious.' : 'Small.'))}</em></div></button>`; };
  const red = troubles(w, 'red'), yellow = troubles(w, 'yellow'), out = [...stranded(w).map((c) => [c, 'Stranded, and waiting to be fetched', 'red']), ...calls(w).map((c) => [c, `${askOf(c.flight).title}, at ${placeName(c.flight.site)}`, 'yellow'])], over = w.scenes.filter((s) => s.hot && s.result);
  const dire = [...urgentRows(w), ...stuck(w).map((x) => `<button class="row matter-row red" data-k="t${x.id}" data-a="tab:command/trade"><div><b>${x.state === 'held' ? 'Cargo want duty on a shipment' : 'A shipment is missing'}</b><em>Trade.</em></div></button>`)];
  return `${red.length || yellow.length || out.length || dire.length || meetRow(w) ? [...dire, ...red.map(row), meetRow(w), ...out.map(([c, t, k]) => `<button class="row matter-row ${k}" data-k="f${c.id}" data-a="body:craft:${c.id}"><div><b>${esc(c.name[0].toUpperCase() + c.name.slice(1))}</b><em>${esc(t)}</em></div></button>`), ...yellow.map(row)].join('') : '<p>Nothing at the moment. Sit back and watch.</p>'}
  <p class="sub">Red ones end badly if nobody goes. Yellow ones pass by themselves, at a small cost.</p>
  <h3>How the ship is run</h3>${bar('Standards', 100 - w.slack)}${bar('Authority', w.authority)}<p class="sub">${w.slack < 15 ? 'People take care over things, because somebody notices.' : w.slack < 40 ? 'Here and there, a corner is being cut.' : w.slack < 65 ? 'Stores are being wasted, jobs are being avoided, and the machines are wearing faster.' : 'Very little is being done properly. Everything is wearing out, and running out.'}</p>
  ${over.length ? `<h3>Just now</h3>${over.map((s) => `<button class="row" data-k="s${s.id}" data-a="room:${s.room}"><div>${esc(sceneTitle(w, s))}<em>${esc(s.result)}</em></div></button>`).join('')}` : ''}`;
}
export function alertsView(w, held, tab = 'act') {
  const tone = { act: actTone(w), major: majorTone(w), minor: minorTone(w), stress: alive(w).some((c) => band(c) === 'breaking') ? 'yellow' : '' };
  return `<div class="page"><h1>Alerts</h1><div class="tabs scrolls">${[['act', 'Interventions'], ['major', 'Major'], ['minor', 'Minor'], ['stress', 'Stress']].map(([k, t]) => `<button id="at-${k}" data-a="atab:${k}"${toned(tone[k])} aria-pressed="${tab === k}">${t}</button>`).join('')}</div>${tab === 'act' ? actTab(w) : tab === 'minor' ? minorTab(w) : tab === 'stress' ? stressTab(w) : majorTab(w, held)}</div>`;
}
function majorTab(w, held) {
  const l = majors(w), loud = l.length ? `${l.map((m) => `<div class="row live" data-k="m${m.k}"><button class="plain" data-a="${m.event != null ? 'event:' + m.event : 'room:' + m.room}"><b class="warn">${esc(m.title)}</b><em>${esc(m.detail)}</em></button>${m.call ? callButton(w, m.room) : ''}</div>`).join('')}${l.some((m) => m.call) ? '<p class="sub">A call brings whoever is nearest, out of bed if need be. An hour or two unattended is enough to lose the machines in a room.</p>' : ''}` : '';
  const i = openIncident(w), past = w.incidents.filter((x) => x.result).reverse();
  const now = i ? `<h2>${esc(i.title)}</h2><p>${link(w, i.text)}</p>${i.chars.length || i.room ? `<div class="faces">${i.chars.map((id) => w.crew[id]).map((c) => `<button data-a="crew:${c.id}" aria-label="${esc(c.name)}">${face(c)}<span>${esc(c.name.split(' ')[0])}</span></button>`).join('')}${i.room ? `<button data-a="room:${i.room}" style="width:auto;padding:4px 14px;height:78px">Show the<br>${esc(ROOM[i.room].name)}</button>` : ''}</div>` : ''}
  ${(i.data?.who?.[0]?.skills ? i.data.who : i.data?.saga ? [w.sagas?.list.find((x) => x.id === i.data.saga)?.who].filter((c) => c?.skills) : []).map((c) => hopeful(w, c)).join('')}
  <h3>What will you do?</h3>${i.options.map((o) => { const c = o.who != null && w.crew[o.who]; return `<button class="option" data-a="resolve:${i.id}:${o.key}"><b>${esc(o.label)}</b>${c ? `<span>${esc(c.name)}, ${OCCUPATIONS[c.occ].name.toLowerCase()}. ${o.skill} ${Math.round(o.level)} of 20.</span>` : ''}<span class="sub">${o.odds != null ? chances(o.odds) + '. ' : ''}${esc(o.hint)}</span></button>`; }).join('')}
  <p class="sub">${held ? 'Time is stopped. ' : ''}If you leave it, the crew will settle it themselves by ${clock(i.until)}.</p>` : loud ? '' : '<p>Nothing at the moment. When something does happen, time stops, and a sign flashes in the corner, whatever page you are on.</p>';
  return loud + now + (past.length ? `<h3>Settled</h3>${past.map((x) => `<article class="card" data-k="i${x.id}"><b>${esc(x.title)}</b><br><span class="sub">Day ${dayOf(x.closed)}, ${clock(x.closed)}. ${x.choice ? `You chose: ${esc(x.choice)}` : 'You gave no order'}</span><p>${link(w, x.result)}</p></article>`).join('')}` : '');
}

export const CATS = { all: 'Everything', big: 'Major only', belief: 'Beliefs', odd: 'Oddities', social: 'Social', security: 'Security', work: 'Work', ship: 'Ship', medical: 'Medical', command: 'Command', space: 'Space' };
const PAGE = 14; // how much of a day is shown at first
export function logView(w, filter) {
  const l = w.log.filter((e) => filter === 'all' || (filter === 'big' ? e.sev >= 2 : e.cat === filter)).slice(-300).reverse(), days = [...new Set(l.map((e) => dayOf(e.t)))].slice(0, 14), today = dayOf(w.t);
  const entry = (e) => `<button class="ev s${e.sev}" data-k="${e.t}-${esc(e.text.slice(0, 40))}" data-a="${e.chars.length ? 'crew:' + e.chars[0] : e.room ? 'room:' + e.room : 'none'}"><time>${clock(e.t)}</time><span>${link(w, e.text)}${e.why ? `<br><span class="why">${link(w, e.why)}</span>` : ''}</span></button>`;
  return `<div class="field"><label for="lf">Show</label><select id="lf" data-f="log">${Object.entries(CATS).map(([k, n]) => `<option value="${k}"${filter === k ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
  ${days.length ? tabbed('log', days.map((d) => [`d${d}`, d === today ? 'Today' : d === today - 1 ? 'Yesterday' : `Day ${d}`, () => { const t = l.filter((e) => dayOf(e.t) === d); return t.slice(0, PAGE).map(entry).join('') + (t.length > PAGE ? `<details id="lg-${d}"><summary>Earlier that day</summary>${t.slice(PAGE).map(entry).join('')}</details>` : ''); }]), 'inner') : '<p class="sub">Nothing of this kind has happened yet.</p>'}`;
}

export function menuView(w, sub, saved, conf, at, q) {
  const tabs = `<div class="tabs scrolls">${[['ship', 'Voyage'], ['settings', 'Settings'], ['book', 'Compendium'], ['help', 'Help'], ['debug', 'Debug']].map(([k, n]) => `<button data-a="menu:${k}" aria-pressed="${sub === k}">${n}</button>`).join('')}</div>`;
  if (sub === 'book') return tabs + bookView(w, at, q);
  if (sub === 'debug') {
    const t = Object.values(w.tasks).sort((a, b) => b.urg - a.urg);
    return tabs + `<h1>Debug</h1><p class="sub">Seed ${w.seed}, minute ${w.t}, rng ${w.rng >>> 0}. Tap a person for their full decision breakdown.</p><div class="grid"><button data-a="step:1">Step 2 minutes</button><button data-a="step:30">Step 1 hour</button><button data-a="step:720">Step 1 day</button><button data-a="copy">Copy save as JSON</button></div>
    <h3>Decisions in progress</h3><div class="scroll"><table><tr><th>Who</th><th>Chose</th><th>Score</th><th>Next best</th></tr>${alive(w).map((c) => { const o = c.mind?.options || [], i = o.findIndex((x) => x.label === c.mind.chosen), alt = o.find((_, j) => j !== i); return `<tr data-a="mind:${c.id}" style="cursor:pointer"><td>${esc(c.name)}</td><td>${esc(c.act?.label || '')}</td><td>${o[i]?.score.toFixed(0) ?? ''}</td><td>${alt ? `${esc(alt.label)} ${alt.score.toFixed(0)}` : ''}</td></tr>`; }).join('')}</table></div>
    <h3>Available work (${t.length})</h3><div class="scroll"><table><tr><th>Task</th><th>Dept</th><th>Urgency</th><th>Claimed</th></tr>${t.map((x) => `<tr><td>${esc(x.label)}<br><span class="sub">${x.outside ? 'Outside' : esc(ROOM[x.room].name)}. ${esc(x.why)}</span></td><td>${x.dept ? DEPARTMENTS[x.dept].name : 'anyone'}</td><td>${RANKS[rankTask(w, x)]} (${x.urg})</td><td>${x.claims}/${x.slots}</td></tr>`).join('')}</table></div>`;
  }
  if (sub === 'help') return tabs + tabbed('help', HELP.map(([k, n, l]) => [k, n, () => l.map((x) => `<p>${x}</p>`).join('')]), 'inner');
  if (sub === 'settings') return tabs + settingsBox(conf);
  return tabs + `<h1>Day ${dayOf(w.t)} of the voyage</h1><p>It saves itself in this browser every minute${saved ? '' : ', though this browser is refusing to store it'}.</p><div class="pair"><button class="go" data-a="save">Save now</button><button data-a="home:menu">Main menu</button></div><h3>New in version ${VERSION}</h3><ul>${CHANGES.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`;
}
