// The page about whatever is selected on the star map. HTML only; no state lives here.
import { foeLine, heardRiches, oahAt, oahStar, oahLine } from './bridgepage.js?v=6c415b09ab';
import { capacityOf, allOf } from '../sim/capacity.js?v=6c415b09ab';
import { WRECKS } from '../data/restore.js?v=6c415b09ab';
import { active as work, stageOf, share } from '../sim/restore.js?v=6c415b09ab';
import { projectBox } from './stationpage.js?v=6c415b09ab';
import { STAR_SYSTEM as SYS, SYSTEMS, placeById, placesIn, systemOf, lightYears, massOf, derive, starLuminosity, moonPeriod, hill, roche, habitable, placeOf } from '../data/starsystem.js?v=6c415b09ab';
import { SAMARITANS, TRIPS, KINDS, MODELS } from '../data/missions.js?v=6c415b09ab';
import { OCCUPATIONS } from '../data/jobs.js?v=6c415b09ab';
import { RES_NAMES } from '../data/materials.js?v=6c415b09ab';
import { GEAR, PERSON } from '../data/gear.js?v=6c415b09ab';
import { have } from '../sim/stores.js?v=6c415b09ab';
import { loadOf, roomIn, trained } from '../sim/landings.js?v=6c415b09ab';
import { probeWhy, probeHours, isKnown, depositsAt, signalAt, signalOf, riches, PROBES, LAYERS, bestProbe, levelOf, depthAt, dangersAt } from '../sim/probes.js?v=6c415b09ab';
import { inOrbit, canOrbit, canMove, orbitChecks, orbitFuel, orbitHours, orbitBest, orbitName, shipAU, shipPos, legOf } from '../sim/orbit.js?v=6c415b09ab';
import { scanned, scanHours, scanPart, scanWhy, facility, outline } from '../sim/scans.js?v=6c415b09ab';
import { checks, canJump, jumpFuel, jumpHours, jumpBest, progress, spoolPart, spoolLeft, spoolHours, stageOfJump, STAGES } from '../sim/travel.js?v=6c415b09ab';
import { icon, mark, tiles, pips, fromSpace, nameFor, shipPic } from './icons.js?v=6c415b09ab';
import { trips, windowOf, status, along, askOf, askOptions, askText, rescuers, fetching, heard, haulText, placeName, chartName, tripById, rotaFor, EVERY, volunteers, grounded, handLevel } from '../sim/missions.js?v=6c415b09ab';
import { cap, clock, dayOf } from '../sim/util.js?v=6c415b09ab';
import { esc, tip, link } from './tips.js?v=6c415b09ab';
import { barred, EQUIP_SPOTS, ROOM } from '../sim/map.js?v=6c415b09ab';
import { equipName } from '../sim/systems.js?v=6c415b09ab';
import { eyeOn } from '../sim/attention.js?v=6c415b09ab';
import { faceURL } from './sprites.js?v=6c415b09ab';
import { wanted } from '../sim/quests.js?v=6c415b09ab';
import { wantedBox } from './questpage.js?v=6c415b09ab';
import { tabbed, picks } from './tabs.js?v=6c415b09ab';
import { ruinsTab, ruinLine } from './digspage.js?v=6c415b09ab';
import { diggable } from '../sim/digs.js?v=6c415b09ab';
import { cmd } from './tradepage.js?v=6c415b09ab';
import { called, starCalled, systemName } from './names.js?v=6c415b09ab';
import { STATIONS } from '../data/trade.js?v=6c415b09ab';
import { coloniesAt, peopleAt, soulsAt, souls, tieOf, livingRound, LAMPS, SORTS, STATES } from '../data/colonies.js?v=6c415b09ab';
import { SPECIES } from '../data/species.js?v=6c415b09ab';
import { plainly, stationOf } from '../sim/trade.js?v=6c415b09ab';

const num = (v, d = 2) => (v == null ? '' : v >= 1000 ? Math.round(v).toLocaleString('en-GB') : v >= 100 ? String(Math.round(v)) : v >= 0.01 || !v ? String(+v.toFixed(d)) : v.toExponential(1).replace(/e-0?(\d+)/, ' × 10⁻$1').replace(/⁻(\d+)/, (_, n) => '⁻' + [...n].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')));
const fact = (term, v, label = term) => `<div><span>${term ? tip('term:' + term, label) : esc(label)}</span><span>${v}</span></div>`, plain = (label, v) => `<div><span>${esc(label)}</span><span>${v}</span></div>`;
const facts = (...l) => `<div class="facts">${l.filter(Boolean).join('')}</div>`;
const span = (days) => (Math.abs(days) < 2 ? `${num(Math.abs(days) * 24, 1)} hours` : Math.abs(days) < 900 ? `${num(Math.abs(days), 1)} days` : `${num(Math.abs(days) / 365.25, 1)} years`);
const km = (r) => { const v = r * 6371 * 2; return `${num(v < 100 ? v : Math.round(v / 10) * 10, 0)} km`; };
const C = (k) => `${Math.round(k - 273)} °C`;
const kindName = (b) => (b === SYS.star ? 'Star' : b.innerAU ? 'Asteroid belt' : b.class ? 'Supermassive planet' : b.kind[0].toUpperCase() + b.kind.slice(1));
const find = (id) => [...SYS.bodies, ...SYS.comets].find((b) => b.id === id);
const ball = (c) => `<i class="orb" style="background:radial-gradient(circle at 32% 30%,${c[3]},${c[1]} 55%,${c[0]})"></i>`;
export const chip = (b) => (b.innerAU ? `<i class="orb" data-belt style="color:${systemOf(b.id).beltTint[b.id][1]}"></i>` : b.tint ? `<i class="orb" style="background:radial-gradient(circle,${b.tint.join()})"></i>` : ball(b.look.c));
export const spaceTabs = (b) => [['about', 'Overview'], ...(diggable(b) ? [['ruins', 'Ruins']] : []), ...(coloniesAt(b.id).length ? [['people', 'People']] : []), ['body', 'Physical'], ['air', 'Sky'], ['orbit', 'Orbit'], ...(b.moons.length ? [['moons', `Moons ${b.moons.length}`]] : [])];

// Everything on the map, for getting about without hunting for it.
// --- the small craft ---------------------------------------------------------------------
const YIELD = { ...RES_NAMES, water: 'ice' };
// What a flight brings, as pictures. `n` says how much of each as well.
export const cargo = (t, n = false) => `<span class="cargo">${Object.keys(t.haul).map((k) => `<span>${icon(fromSpace(k))}${n ? `<b>${t.haul[k]}</b>` : ''}</span>`).join('')}${t.finds ? `<span class="odd">?</span>` : ''}<span class="hush">${esc(brings(t))}</span></span>`;
const danger = (v) => (v < 0.18 ? 1 : v < 0.3 ? 2 : v < 0.42 ? 3 : 4), HARM = ['', 'var(--good)', 'var(--gold)', '#f0925a', 'var(--coral)'];
// Time, fuel and danger, in one line.
const toll = (hours, cost, risk) => `<span class="toll"><span>${mark('clock', 'Takes')} ${hours} h</span>${cost == null ? '' : `<span>${icon('fuel')} ${cost}</span>`}<span title="${riskWord(risk)}">${mark('risk', riskWord(risk))} ${pips(danger(risk), 4, HARM[danger(risk)])}</span></span>`;
const brings = (t) => { const l = Object.keys(t.haul).map((k) => YIELD[k]); if (t.finds) l.push('something odd, perhaps'); return cap(l.join(', ')); };
const riskWord = (r) => (r < 0.18 ? 'Safe enough' : r < 0.3 ? 'Some risk' : r < 0.42 ? 'Risky' : 'Dangerous');
// On the star map, a craft that is out stays on the star map. Otherwise it is looked at where it stands.
export const craftRow = (w, c, map = false) => c.wreck ? wreckRow(w, c) : `<button class="row live" data-a="${map && c.flight ? 'body:craft' : 'craft'}:${c.id}"><div>${esc(cap(c.name))}<em>${esc(c.tag)}. ${esc(status(w, c))}</em></div><span class="${c.cond < 35 ? 'warn' : ''}">${Math.round(c.cond)}%</span></button>`;
// Flights that go every few days by themselves.
const rotaCmd = (trip, every) => `data-a='cmd:rota:${JSON.stringify({ trip, every })}'`;
const often = (w, id, name = 'Every') => { const r = rotaFor(w, id); return `<div class="often"><span>${name}</span>${EVERY.map((n) => `<button ${rotaCmd(id, n)} aria-pressed="${r?.every === n}" aria-label="Every ${n} days">${n}</button>`).join('')}<span>days</span>${r ? `<button class="stop" ${rotaCmd(id, 0)}>Stop</button>` : ''}</div>`; };
const tripName = (t) => `${KINDS[t.kind]}: ${cap(chartName(t.site))}`, soon = (w, r) => (r.why && w.t >= r.next ? `Waiting. ${r.why}` : w.t >= r.next ? 'Leaving as soon as it can' : `Next on day ${dayOf(r.next)}, ${clock(r.next)}`);
const usual = () => [SYS.staples.fuel, SYS.staples.ore, SYS.staples.ice];
export const rotaBox = (w) => `<h3>${mark('loop')} ${tip('term:Loop task', 'Loop tasks')}</h3>${w.rota.map((r) => { const t = tripById(r.trip); return `<div class="rota"><b>${esc(tripName(t))}</b>${cargo(t)}<span class="sub">${esc(soon(w, r))}</span>${often(w, r.trip)}</div>`; }).join('') || '<p class="sub">No flight goes regularly yet.</p>'}${usual().filter((id) => !rotaFor(w, id)).map((id) => { const t = tripById(id); return `<div class="rota off"><b>${esc(tripName(t))}</b>${cargo(t)}${often(w, id)}</div>`; }).join('')}`;
// Probes: how many, which are on the way, and where nobody has looked.
export function probesBox(w) {
  const all = placesIn(), dark = all.filter((b) => !isKnown(w, b.id)), more = all.filter((b) => isKnown(w, b.id) && depthAt(w, b.id) < LAYERS.length), said = w.signals;
  return `${rack(w)}
  ${w.probes.map((p) => `<div class="row">${chip(placeById(p.site))}<div>${esc(cap(placeName(p.site)))}<i class="meter" style="--v:${((w.t - p.t) / (p.until - p.t) * 100).toFixed(0)};--c:#ffb070"></i></div><span>${Math.max(1, Math.round((p.until - w.t) / 60))} h</span></div>`).join('')}
  ${said.length ? `<h3>${mark('signal')} Signals</h3>${said.map((x) => sendRow(w, placeById(x.site), signalOf(x).title)).join('')}` : ''}
  ${dark.length ? `<h3>Nobody has looked</h3>${dark.map((b) => sendRow(w, b)).join('')}` : '<p class="ok">Every place in this system has been looked at.</p>'}
  ${more.length ? `<h3>More to find</h3>${more.map((b) => sendRow(w, b, `${depthAt(w, b.id)} of ${LAYERS.length} known. Next: ${LAYERS[depthAt(w, b.id)].toLowerCase()}`)).join('')}` : ''}`;
}
const sendRow = (w, b, text = kindName(b)) => { const why = probeWhy(w, b.id); return `<div class="row"><button class="plain duo" data-a="body:${b.id}">${chip(b)}<span>${esc(called(b))}<em>${esc(text)}</em></span></button><button class="shoot" data-a='cmd:probe:${JSON.stringify({ site: b.id })}' aria-label="Send a probe to ${esc(called(b))}"${why ? ` disabled title="${esc(why)}"` : ''}>${icon(bestProbe(w, b.id) || 'probe')} ${probeHours(w, b.id)} h</button></div>`; };
export const hangarBox = (w) => `<h3>The craft</h3>${w.craft.map((c) => craftRow(w, c)).join('')}`;
const kit = (l) => [...new Set(l)].map((g) => { const n = l.filter((x) => x === g).length; return esc(GEAR[g].name.toLowerCase() + (n > 1 ? ` × ${n}` : '')); }).join(', ');
// What could be sent to a place, and who would go.
export function tripBox(w, site, plan, asked = true) {
  const l = trips(w, site, plan), want = asked ? wantedBox(w, wanted(w, site)) : '', there = w.craft.filter((c) => c.flight?.site === site);
  if (plan) return planBanner(w, plan) + want + (l.length ? `<div class="trips">${l.map((o) => `<button class="option" data-a='send:${JSON.stringify({ site, kind: o.trip.id })}'${o.why ? ' disabled' : ''}><b>Go. ${KINDS[o.trip.kind]}</b>${cargo(o.trip, true)}${toll(o.hours, o.cost, o.trip.risk)}${o.why ? `<span class="warn">${esc(o.why)}</span>` : ''}</button>`).join('')}</div>` : `<p class="warn">There is nothing for a ${w.craft[plan.craft].type === 'shuttle' ? 'shuttle' : 'mining rig'} to do here.</p>`);
  if (!l.length) return want;
  return `${want}${there.map((c) => craftRow(w, c, true)).join('')}<div class="trips">${l.map((o) => `<button class="option" data-a='cmd:launch:${JSON.stringify({ craft: o.craft, site, kind: o.trip.id })}'${o.why ? ' disabled' : ''}><b>${KINDS[o.trip.kind]}${o.trip.craft === 'shuttle' ? '' : ', by mining rig'}</b>${cargo(o.trip, true)}${toll(o.hours, o.cost, o.trip.risk)}<span class="sub">${o.why ? `<span class="warn">${esc(o.why)}</span>` : `<span class="going">${o.who.map((id) => `<img class="face" width="12" height="16" alt="" src="${faceURL(w.crew[id])}"><span>${esc(w.crew[id].name.split(' ')[0])}</span>`).join('')}</span>`}</span></button>${often(w, o.trip.id, 'Repeat every')}`).join('')}</div>`;
}
// Two more ways home: the ship itself, and the kindness of strangers.
function helpBox(w, c, f) {
  const o = fetching(w, c), s = f.sos, n = heard(w, c), h = s?.who != null ? Math.max(1, Math.round((s.until - w.t) / 60)) : 0;
  return `${o.going ? '<p class="ok">The ship is on its way to them.</p>' : `<button class="wide" data-a='cmd:fetch:${JSON.stringify({ id: c.id })}'${o.why ? ' disabled' : ''}>Take the ship to them<em class="sub">${o.hours} ${o.hours === 1 ? 'hour' : 'hours'}${o.cost ? `, ${o.cost} star fuel` : ''}</em></button>${o.why ? `<p class="sub">${esc(o.why)}</p>` : ''}`}
  ${!s ? `<button class="wide" data-a='cmd:distress:${JSON.stringify({ id: c.id })}'>Send a distress signal<em class="sub">${n > 0.15 ? 'There are a good many people about. Somebody will hear.' : n > 0.1 ? 'There are people about. Somebody should hear.' : 'It is quiet out there, but somebody may be passing.'}</em></button>` : s.who != null ? `<p class="ok">${esc(cap(SAMARITANS[s.who].who))} will be there in about ${h} ${h === 1 ? 'hour' : 'hours'}.</p>` : '<p class="sub">They are calling for help. Nobody has answered yet.</p>'}`;
}
function craftPage(w, id) {
  if (w.craft[id].wreck) return craftSheet(w, id).replace('data-a="close"', 'data-a="body:"');
  const c = w.craft[id], f = c.flight, d = MODELS[c.type], who = f ? f.who.map((x) => w.crew[x]) : []; let q = '';
  if (f) {
    const o = f.phase === 'lost' ? rescuers(w, c) : null, sent = w.craft.find((x) => x.flight?.other === id), left = Math.max(0, Math.round((f.until - w.t) / 60));
    q = `<p>${esc(status(w, c))}.${f.phase === 'out' || f.phase === 'back' ? ` ${left < 1 ? 'Nearly there' : `${left} ${left === 1 ? 'hour' : 'hours'} to go`}.` : ''}</p>${f.phase === 'prep' ? '' : `<div class="way"><i style="left:${(along(w, c) * 100).toFixed(1)}%"></i><span>The ship</span><span>${esc(cap(placeName(f.site)))}</span></div>`}
    ${f.tale && !f.tale.over && f.phase === 'there' ? `<article class="matter yellow"><h2>${esc(askOf(f).title)}</h2><p>${link(w, askText(w, f))}</p><button class="wide" data-a="land:${id}">Take charge of the landing</button><p class="sub">Otherwise they will see to it themselves.</p></article>` : f.ask && !f.ask.done ? `<article class="matter yellow"><h2>${esc(askOf(f).title)}</h2><p>${link(w, askText(w, f))}</p>${askOptions(w, c).map((x) => `<button class="pick" data-a='cmd:encounter:${JSON.stringify({ id, i: x.i })}'><img class="face" width="12" height="16" alt="" src="${faceURL(w.crew[x.who])}"><span><b>${esc(x.label)}</b><em>${esc(x.skill)} ${Math.round(x.level)}</em></span><i>${x.odds >= 0.8 ? 'Very likely' : x.odds >= 0.62 ? 'Likely' : x.odds >= 0.44 ? 'Even odds' : 'Long shot'}</i></button>`).join('')}<p class="sub">If you say nothing by ${clock(f.ask.until)}, they will decide.</p></article>` : ''}
    ${o ? `<article class="matter red"><h2>The engine will not start</h2><p>They have air until about ${clock(f.until)} on day ${dayOf(f.until)}.</p>${sent ? `<p class="sub">${esc(cap(sent.name))} has been sent.</p>` : o.why ? `<p class="warn">${esc(o.why)}</p>` : `<button class="wide" data-a='cmd:rescue:${JSON.stringify({ id })}'>Send ${esc(o.who.name)} in ${esc(o.craft.name)}</button>`}${helpBox(w, c, f)}</article>` : ''}
    <h3>Aboard</h3>${who.map((x) => `<button class="row live" data-a="crew:${x.id}"><img class="face" width="12" height="16" alt="" src="${faceURL(x)}"><div>${esc(x.name)}<em>${esc(OCCUPATIONS[x.occ].name)}</em></div></button>`).join('')}
    ${f.gear?.length ? `<p class="sub">With them: ${kit(f.gear)}.</p>` : ''}${f.tale?.log.length ? `<h3>What has happened</h3>${f.tale.log.map((x) => `<p><b>${esc(x.title)}.</b> ${esc(x.choice)}. ${link(w, x.result)}</p>`).join('')}` : ''}
    ${haulText(f.haul) ? `<h3>In the hold</h3><p>${esc(cap(haulText(f.haul)))}</p>` : ''}${f.notes.length ? `<h3>Heard from them</h3>${f.notes.slice().reverse().map((n) => `<p><span class="sub">${clock(n.t)}</span> ${link(w, n.text)}</p>`).join('')}` : ''}`;
  } else q = `<button class="wide" data-a="craft:${id}">Show it in the hangar</button><p>${esc(d.note)}</p>${c.last ? `<p class="sub">Last went to ${esc(placeName(c.last.site))}, back on day ${dayOf(c.last.t)}.${c.last.text ? ` Brought ${esc(c.last.text)}.` : ''}</p>` : ''}<h3>Where it could go</h3>${TRIPS.filter((t) => t.craft === d.type && systemOf(t.site) === SYS).sort((a, b) => legOf(w, a) - legOf(w, b)).map((t) => `<button class="row" data-a="body:${t.site}"><div>${esc(cap(chartName(t.site)))}<em>${KINDS[t.kind]}</em>${cargo(t)}</div><span>${legOf(w, t) * 2 + t.there} h</span></button>`).join('')}`;
  return head(cap(c.name), `${c.tag}. ${f ? 'Out' : 'In the hangar'}`) + `<div class="bar"><span>${tip('term:Condition', 'Condition')}</span><i style="--v:${c.cond.toFixed(0)};--c:${c.cond < 35 ? 'var(--coral)' : c.cond < 60 ? 'var(--gold)' : 'var(--teal)'}"></i><span>${Math.round(c.cond)}</span></div>${c.cond < 35 && !f ? '<p class="warn">It cannot go out until somebody has overhauled it. That takes parts.</p>' : ''}` + q;
}

// --- one craft, looked at in the hangar, and the start of a flight ------------------------------
const names = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || 'nobody');
const pace = (d) => (d.speed > 1 ? `${d.speed} times as fast as a shuttle` : 'Steady');
const wreckOf = (c) => Object.keys(WRECKS).find((k) => WRECKS[k].craft === c.id);
const wreckRow = (w, c) => { const a = work(w, wreckOf(c)); return `<button class="row live" data-a="craft:${c.id}"><div>${esc(cap(c.name))}<em>${esc(c.tag)}. ${a ? `Being rebuilt: ${esc(stageOf(a).name.toLowerCase())}` : 'A wreck'}</em></div><span class="${a ? '' : 'warn'}">${a ? `${Math.round(share(a) * 100)}%` : 'in pieces'}</span></button>`; };
export function craftSheet(w, id, plan, attend) {
  const c = w.craft[id]; if (c.wreck) return `<div class="head"><div><h2>${esc(cap(c.name))}</h2><span class="sub">${esc(c.tag)}. <span class="warn">In pieces</span></span></div><button data-a="close" aria-label="Close">✕</button></div>${projectBox(w, wreckOf(c))}<button class="wide" data-a="room:hangar">Show the whole hangar</button>`;
  const d = MODELS[c.type], f = c.flight, top = `<div class="head"><div><h2>${esc(cap(c.name))}</h2><span class="sub">${esc(c.tag)}. ${esc(status(w, c))}</span></div><button data-a="close" aria-label="Close">✕</button></div>`;
  if (f) return `${top}<h3>Aboard</h3>${f.who.map((x) => w.crew[x]).map((x) => `<button class="row live" data-a="crew:${x.id}"><img class="face" width="12" height="16" alt="" src="${faceURL(x)}"><div>${esc(x.name)}<em>${esc(OCCUPATIONS[x.occ].name)}</em></div></button>`).join('')}<button class="wide" data-a="body:craft:${id}">Follow it on the star map</button>`;
  if (plan) return top + crewPicker(w, c, d, plan);
  const reach = TRIPS.filter((t) => t.craft === c.type && systemOf(t.site) === SYS).sort((a, b) => legOf(w, a) - legOf(w, b));
  return `${top}${c.cond < 35 ? '<p class="warn">It cannot go out until somebody has overhauled it. That takes parts.</p>' : `<button class="wide go" data-a="plan:${id}">Plan a flight</button>`}${attend}
  <div class="bar"><span>${tip('term:Condition', 'Condition')}</span><i style="--v:${c.cond.toFixed(0)};--c:${c.cond < 35 ? 'var(--coral)' : c.cond < 60 ? 'var(--gold)' : 'var(--teal)'}"></i><span>${Math.round(c.cond)}</span></div>
  <p>${esc(d.note)}</p>${facts(plain('Seats', d.seats), plain('Speed', pace(d)), plain('Hold', `${d.hold} units`), fact('Load', `${d.load}, going out`), plain('Lands parties', c.type === 'shuttle' ? 'Yes' : 'No'))}
  ${c.last ? `<p class="sub">Last went to ${esc(placeName(c.last.site))}, back on day ${dayOf(c.last.t)}.${c.last.text ? ` Brought ${esc(c.last.text)}.` : ''}</p>` : ''}
  <h3>Where it can go</h3>${reach.map((t) => `<div class="row"><div>${esc(cap(chartName(t.site)))}<em>${KINDS[t.kind]}</em>${cargo(t)}</div><span>${legOf(w, t) * 2 + t.there} h</span></div>`).join('')}<button class="wide" data-a="room:hangar">Show the whole hangar</button>`;
}
function crewPicker(w, c, d, plan) {
  const l = volunteers(w, c.type), full = plan.who.length >= d.seats, on = (x) => plan.who.includes(x.id), skillName = c.type === 'miner' ? 'Mining' : 'Piloting';
  const row = (x) => { const stuck = grounded(w, x); return `<button class="row live seat" data-a="seat:${x.id}" aria-pressed="${on(x)}"${(stuck || full) && !on(x) ? ' disabled' : ''}><img class="face" width="12" height="16" alt="" src="${faceURL(x)}"><div>${esc(x.name)}<em>${esc(OCCUPATIONS[x.occ].name)}${stuck ? `. ${esc(stuck)}` : ''}</em></div><span>${on(x) ? '<b class="ok">Going</b>' : `${skillName} ${Math.round(handLevel(x, c.type))}`}</span></button>`; };
  const crew = l.filter((x) => x.dept === 'flight'), rest = l.filter((x) => x.dept !== 'flight').sort((a, b) => !!grounded(w, a) - !!grounded(w, b));
  return `<h3 class="tight">Who is going? ${plan.who.length} of ${d.seats} seats</h3><div class="pair"><button class="go" data-a="proceed:"${plan.who.length ? '' : ' disabled'}>${plan.who.length ? 'Proceed to destination' : 'Choose somebody'}</button><button data-a="crewup:">Suggest</button></div>${crew.map(row).join('') || '<p class="sub">Nobody works on the flight deck at present.</p>'}${c.type === 'shuttle' ? `<p class="sub">A landing party needs two or more. Scientists and medics are useful on the ground.</p>${gearPicker(w, c, plan)}` : ''}<h3>From other departments</h3>${rest.map(row).join('')}`;
}
// What goes with them. People and things share the same room.
function gearPicker(w, c, plan) {
  const used = loadOf(plan.who.length, plan.gear), max = roomIn(c.type), who = plan.who.map((id) => w.crew[id]), l = Object.keys(GEAR).filter((g) => have(w, g));
  return `<h3>What are they taking?</h3><p class="sub">${tip('term:Load', 'Load')}: ${used} of ${max}. A person takes ${PERSON}.</p><i class="meter" style="--v:${Math.min(100, used / max * 100).toFixed(0)};--c:${used > max ? 'var(--coral)' : 'var(--teal)'}"></i>${used > max ? '<p class="warn">It will not all go in. Leave somebody or something behind.</p>' : ''}${l.map((g) => { const d = GEAR[g], n = plan.gear.filter((x) => x === g).length, knows = who.filter((x) => trained(x, g)); return `<div class="ware${n ? ' on' : ''}"><div>${esc(d.name)}<em>Takes ${d.load}. ${d.guard ? `Keeps off ${Math.round(d.guard * 100)}% of any harm. ` : ''}Helps with ${esc(d.skills.join(', ').toLowerCase())}. ${who.length ? (knows.length ? `<span class="ok">${esc(knows[0].name)} is trained in it.</span>` : 'Nobody going is trained in it.') : ''}</em></div><button data-a="pack:${g}:-1" aria-label="Leave the ${esc(d.name.toLowerCase())}"${n ? '' : ' disabled'}>−</button><b>${n}</b><button data-a="pack:${g}:1" aria-label="Take a ${esc(d.name.toLowerCase())}"${n < have(w, g) && used + d.load <= max ? '' : ' disabled'}>+</button></div>`; }).join('') || '<p class="sub">The lockers are empty.</p>'}<p class="sub">Equipment is only used by landing parties. More can be made under Stores, or bought.</p>`;
}
const planBanner = (w, plan) => `<div class="plan"><span><b>${esc(cap(w.craft[plan.craft].name))}</b>, with ${esc(names(plan.who.map((x) => w.crew[x].name)))}${plan.gear.length ? `, and ${kit(plan.gear)}` : ''}</span><button data-a="craft:${plan.craft}">Change</button><button data-a="planoff:">Cancel</button></div>`;
// Only the places that this craft could go to, nearest first.
function whereTo(w, plan) {
  const l = [...new Set(TRIPS.filter((t) => t.craft === w.craft[plan.craft].type && systemOf(t.site) === SYS).map((t) => t.site))].flatMap((site) => trips(w, site, plan)).sort((a, b) => a.hours - b.hours);
  return `<h1>Where to?</h1>${planBanner(w, plan)}<p class="sub">Tap a place here, or on the map.</p>${l.map((o) => `<button class="row live" data-a="body:${o.trip.site}"><div>${esc(cap(chartName(o.trip.site)))}<em>${KINDS[o.trip.kind]}${o.why ? `. <span class="warn">${esc(o.why)}</span>` : ''}</em>${cargo(o.trip)}${toll(o.hours, o.cost, o.trip.risk)}</div></button>`).join('')}`;
}

// What there is at a place, as far as anybody knows: small pictures, or a question mark.
const known = (w, id) => (isKnown(w, id) ? `<span class="cargo small">${riches(id).slice(0, 4).map((x) => icon(fromSpace(x.res))).join('')}</span>` : '<span class="unseen">?</span>');
export function spaceList(w, plan, view) {
  if (view === 'cluster' || w.jump) return clusterList(w);
  if (plan) return whereTo(w, plan);
  const row = (id, b, sub, orb) => `<button class="row" data-a="body:${id}">${orb}<div>${dual(b)}<em>${esc(sub)}</em></div><span class="right">${b === SYS.companion ? '' : known(w, id)}${wanted(w, id).length ? '<b class="new">wanted</b>' : ''}${signalAt(w, id) ? `<b class="sig">${mark('signal', 'A signal')}</b>` : ''}</span></button>`;
  const items = [...SYS.bodies, ...SYS.belts, ...SYS.comets].map((b) => [b.au ?? b.innerAU, row(b.id, b, `${kindName(b)}, ${b.au ?? b.innerAU} AU${soulsAt(b.id) ? `. ${souls(soulsAt(b.id))} people` : ''}`, chip(b))]).sort((a, b) => a[0] - b[0]);
  return tabbed('space', [['inner', 'Worlds', () => `${row(SYS.star.id, SYS.star, SYS.star.type, chip(SYS.star))}${items.map((x) => x[1]).join('')}${SYS.companion ? row(SYS.companion.id, SYS.companion, 'A distant red dwarf', '<i class="orb" style="background:radial-gradient(circle,#ffb09a,#c0392b)"></i>') : ''}<p class="sub">${esc(SYS.catalogue)}. ${tip('term:Names on the chart', 'How things are named')}</p>`], ['probes', 'Probes', () => probesBox(w), w.signals.length ? 'yellow' : ''], ['craft', 'The hangar', () => w.craft.map((c) => craftRow(w, c, true)).join('')]], 'inner');
}

// Anything in the way that can be put right has a button that leads to it.
const goOn = (c) => (c.go ? ` <button class="mini" data-a="${c.go}">Show it</button>` : '');

// --- the nearest stars, and going to them ---------------------------------------------------------
const the = (s) => starCalled(s), BLUR = '<i class="orb blur">?</i>';
// A star that nobody has looked at: how far it is, and how to find out the rest.
function dimPage(w, id) {
  const s = SYSTEMS[id], on = w.scan.on === id, f = facility(w), h = scanHours(w, id), part = scanPart(w, id), other = w.scan.on && !on ? SYSTEMS[w.scan.on] : null, go = f.equip != null ? [`equip:${f.equip}`, 'Show the telescope'] : [`room:${f.room}`, `Show the ${ROOM[f.room].name}`];
  return `<div class="head">${BLUR}<div><h2>${esc(the(s))}</h2><span class="sub">${lightYears(w.system, id).toFixed(1)} light years away</span></div><button data-a="body:" aria-label="Close">✕</button></div>
  ${on ? `<i class="meter" style="--v:${(part * 100).toFixed(0)};--c:#7be0d0"></i><p>${f.ok ? `${h} ${h === 1 ? 'hour' : 'hours'} to go. Nobody need stand there.` : `<span class="warn">${esc(f.text)}.</span> What has been seen so far is kept.`}</p>${f.ok ? '' : `<button class="wide go" data-a="${go[0]}">${esc(go[1])}</button>`}<button class="wide" ${cmd('scanStop', {})}>Stop looking</button>`
    : `${f.ok ? `<button class="wide go" ${cmd('scan', { to: id })}${scanWhy(w, id) ? ' disabled' : ''}>${mark('eye')} ${part > 0 ? 'Go on scanning' : 'Scan this system'}, ${h} hours</button>${other ? `<p class="sub">The telescope is on the ${esc(the(other))} at present. It can go back to that later.</p>` : ''}` : `<p class="warn">${esc(f.text)}.</p><button class="wide go" data-a="${go[0]}">${esc(go[1])}</button>`}`}
  <h3>${tip('term:Long-range scan', 'What a scan would tell us')}</h3><div class="dim-list">${['What sort of star it is', 'How many planets, and what sorts', 'What can be had there', ...(w.foe.awake ? ['How much of it belongs to the OAH'] : [])].map((x) => `<span><b>?</b>${x}</span>`).join('')}</div><p class="sub">Once it has been scanned, a course can be plotted.</p>`;
}
// What the telescope could see: the planets, by sort, and what is there, though not on which of them.
function seenBox(id) {
  const o = outline(id), n = o.planets.reduce((q, x) => q + x.n, 0), more = [o.belts && `${o.belts} ${o.belts === 1 ? 'belt' : 'belts'}`, o.comets && `${o.comets} ${o.comets === 1 ? 'comet' : 'comets'}`].filter(Boolean).join(', ');
  return `<h3>${o.sort}, ${n} ${n === 1 ? 'planet' : 'planets'}</h3><div class="tags">${o.planets.map((x) => `<span>${x.n > 1 ? `${x.n} × ` : ''}${esc(x.name.toLowerCase())}</span>`).join('')}${more ? `<span>${more}</span>` : ''}</div>
  ${livingRound(id).length ? `<h3>Lamps, and voices on the radio</h3><div class="tags">${livingRound(id).map(([k, n]) => `<span>${lampsOf([k])}${esc(many(k))}, ${souls(n)}</span>`).join('')}</div>` : ''}
  <h3>Somewhere in the system</h3><div class="riches">${o.stuff.map((x) => `<span>${icon(fromSpace(x.res))}<em>${esc(cap(nameFor(fromSpace(x.res))))}</em></span>`).join('')}</div>`;
}
function clusterList(w) {
  if (w.jump) return `<h1>Between stars</h1><p>${esc(the(SYSTEMS[w.jump.from]))} to ${esc(the(SYSTEMS[w.jump.to]))}.</p><i class="meter" style="--v:${(progress(w) * 100).toFixed(0)};--c:#7be0d0"></i><p class="sub">${Math.max(1, Math.round((w.jump.until - w.t) / 60))} hours to go. Nothing can leave the hangar until then.</p>`;
  const far = (s) => lightYears(w.system, s.id), sub = (s) => (scanned(w, s.id) ? s.sort : w.scan.on === s.id ? `<span class="ok">Being looked at, ${Math.round(scanPart(w, s.id) * 100)}%</span>` : 'Unknown');
  return `<h1>The stars near by</h1>${countBox(w)}${Object.values(SYSTEMS).sort((a, b) => far(a) - far(b)).map((s) => `<button class="row" data-a="body:${s.id}">${scanned(w, s.id) ? chip(s.star) : BLUR}<div><b>${esc(the(s))}</b><em>${sub(s)}</em></div><span class="right">${scanned(w, s.id) ? oahStar(w, s.id) : ''}${s.id === w.system ? '<b class="here">You are here</b>' : `${far(s).toFixed(1)} ly${scanned(w, s.id) ? ` <span class="cost">${icon('fuel')} ${jumpFuel(w, s.id)}</span>` : ''}`}</span></button>`).join('')}`;
}
function starPage(w, id) {
  if (!scanned(w, id)) return dimPage(w, id);
  const s = SYSTEMS[id], here = id === w.system, orbs = `<div class="orbs">${[...s.bodies, ...s.belts].sort((a, b) => (a.au ?? a.innerAU) - (b.au ?? b.innerAU)).map((b) => `<span>${chip(b).replace('class="orb"', `class="orb" data-size="${b.innerAU ? 'belt' : b.radius > 8 ? 'l' : b.radius > 3 ? 'm' : 's'}"`)}</span>`).join('')}</div>`;
  const top = `<div class="head">${chip(s.star)}<div><h2>${esc(s.star.name)}</h2><b class="code">${esc(systemName(s))}</b><span class="sub">${s.sort}, ${esc(s.star.type)}${s.star.pair ? ` and ${esc(s.star.pair.type)}` : ''}</span></div>${w.jump ? '' : travelTo('jump', id, here ? 'Here' : w.spool?.to === id ? 'Soon' : 'Travel', here || w.spool?.to === id || picks.dropjump === id, here || !!w.spool)}<button data-a="body:" aria-label="Close">✕</button></div>${oahLine(oahStar(w, id))}${orbs}`;
  if (w.jump) return top + clusterList(w).replace(/<h1>.*?<\/h1>/, '');
  if (here) return `${top}<button class="wide go" data-a="spaceview:">See the system</button><p>${esc(s.star.note)}</p>`;
  if (w.spool) return `${top}${countBox(w)}${seenBox(id)}<p>${esc(s.star.note)}</p>`;
  const l = checks(w, id), ok = canJump(w, id), sure = picks.dropjump === id, late = w.quests.filter((q) => q.state === 'on').length;
  return `${top}<div class="stats"><div><span>Distance</span><b>${lightYears(w.system, id).toFixed(1)}</b><em>light years</em></div><div><span>Star fuel</span><b class="${w.res.fuel < jumpFuel(w, id) ? 'neg' : ''}">${jumpFuel(w, id)}</b><em>once</em></div><div><span>To get ready</span><b>${spoolHours(w, id)}</b><em>hours</em></div><div><span>On the way</span><b>${jumpHours(w, id)}</b><em>hours</em></div></div>
  ${engines(w, { hours: jumpHours(w, id), fuel: jumpFuel(w, id) }, jumpBest(w, id))}<ul class="ready">${l.map((c) => `<li class="${c.ok ? 'ok' : 'warn'}">${mark(c.ok ? 'tick' : 'cross')} ${esc(c.text)}${goOn(c)}</li>`).join('')}</ul>
  ${sure && ok ? `<div class="pair"><button class="go" data-a='cmd:jump:${JSON.stringify({ to: id })}'>Start the count</button><button data-a="pick:dropjump/no">Stay here</button></div><p class="sub">The ship keeps still while the course is plotted and the jump coils are charged. The hangar, the probes and the telescope are locked until it goes. It can be called off, and no star fuel is used until then.</p>${late ? `<p class="sub">Quests under way will wait, but any flights that they need are here.</p>` : ''}` : `<button class="wide go" data-a="pick:dropjump/${id}"${ok ? '' : ' disabled'}>Travel to ${esc(s.star.name.replace(/^The /, 'the '))}</button>`}
  ${seenBox(id)}
  <p>${esc(s.star.note)}</p>${w.visited.includes(id) ? '<p class="sub">We have been here before.</p>' : ''}`;
}
// Which distance is being looked from: the only thing over the map, and as small as it can be. Everything
// else is on the page of whatever has been tapped.
export function levels(w, view, sel, side = true) {
  const b = view && view !== 'cluster' && placeById(view);
  return `<div class="levels" role="group" aria-label="How far out to look"><button data-a="${view === 'cluster' ? 'tilt:' : 'spaceview:cluster'}" aria-pressed="${view === 'cluster'}" aria-label="The nearest stars${view === 'cluster' ? `. ${side ? 'Look from straight above' : 'Look from one side'}` : ''}">${mark('near')}</button><button data-a="${view || w.jump ? 'spaceview:' : 'tilt:'}" aria-pressed="${!view}" aria-label="${view || w.jump ? 'The whole system' : `The whole system. ${side ? 'Look from straight above' : 'Look from one side'}`}"${w.jump ? ' disabled' : ''}>${mark('nav-space')}</button>${b ? `<button data-a="body:${b.id}" aria-pressed="true">${esc(called(b))}</button>` : ''}<button data-a="body:list" aria-pressed="${sel === 'list'}" aria-label="List of places, probes and craft">${mark('list')}</button></div>`;
}

// --- what there is to do at a place ------------------------------------------------------------------
// The station by a planet. The nearest one can be traded with, and the rest have to wait until they are.
function stationLine(w, id) {
  const d = STATIONS.find((s) => s.at === id), s = stationOf(w); if (!d) return ''; const name = esc(cap(plainly(d.name))), near = s?.at === id;
  return `<button class="port" ${near ? `data-a="trade:${s.id}"` : 'disabled'}>${shipPic(d.hull)}<span><b>${name}</b><em>${near ? 'Trade with the station' : `${esc(d.kind)}. Too far to trade today`}</em></span></button>`;
}
// Who lives there, who they are fighting, and what is moored overhead. The peoples and the places are in data/colonies.js.
const lampsOf = (l) => `<span class="lamps">${l.map((k) => `<i style="--c:${LAMPS[k]}"></i>`).join('')}</span>`;
const many = (k) => SPECIES[k].plural.toLowerCase(), listed = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
export const whoLives = (id) => { const n = coloniesAt(id).length; return `${souls(soulsAt(id))} people live here: ${listed(peopleAt(id).map(many))}, in ${n} ${n === 1 ? 'place' : 'places'}.`; };
function peopleBox(w, b) {
  const l = coloniesAt(b.id), who = peopleAt(b.id), ties = who.flatMap((a, i) => who.slice(i + 1).map((c) => [a, c, tieOf(a, c)])), card = (c) => `<article class="colony" style="--c:${LAMPS[c.people]}">${c.orbit ? shipPic(c.hull) : ''}<div><b>${esc(cap(c.name))}</b><em>${SORTS[c.sort]}. <button class="word" data-a="book:peoples/${c.people}">${esc(SPECIES[c.people].plural)}</button>, ${souls(c.n)}${c.moon ? `. On ${esc(c.moon)}` : ''}</em><p>${esc(c.note)}</p></div></article>`, down = l.filter((c) => !c.orbit), up = l.filter((c) => c.orbit);
  return `${down.length ? `<h3>${down.some((c) => !c.moon) ? 'On the ground' : 'On the moons'}</h3>${down.map(card).join('')}` : ''}<h3>Overhead</h3>${stationLine(w, b.id)}${up.map(card).join('')}${ties.length ? `<h3>How they get on</h3>${ties.map(([a, c, [k, text]]) => `<div class="tie ${k}"><b>${esc(SPECIES[a].plural)} and ${esc(many(c))}</b><span>${STATES[k]}</span><p>${esc(text)}</p></div>`).join('')}` : ''}`;
}
// The ship on its way to somewhere, or waiting to go.
function moveBox(w) {
  const { going: g, wait } = w.orbit; if (g) return `<div class="moving"><p>Moving into orbit round ${esc(orbitName(g.to))}. ${Math.max(1, Math.round((g.until - w.t) / 60))} hours to go.</p><i class="meter" style="--v:${((w.t - g.t) / (g.until - g.t) * 100).toFixed(0)};--c:#7be0d0"></i><p class="sub">Nothing leaves the hangar until then.</p></div>`;
  return wait ? `<div class="moving"><p>The ship will move into orbit round ${esc(orbitName(wait.to))} as soon as every craft is home. Nothing else leaves until then.</p><button class="wide" data-a='cmd:orbit:{}'>Call it off</button></div>` : '';
}
// Said only when a coil is out: journeys take longer for it.
// What the state of the ship adds to a journey, and which machines to mend about it. `now` and `best` are { hours, fuel }.
const slack = (w, type) => allOf(type).map((s) => w.equip[s.id]).filter((e) => e.broken || e.cond < 65).sort((a, b) => b.broken - a.broken || a.cond - b.cond);
function engines(w, now, best) {
  const part = (type, by, text) => { const l = slack(w, type); return by > 0 && l.length ? `<p class="sub">${text}</p>${l.slice(0, 6).map((e) => `<div class="row live"><button class="plain" data-a="equip:${e.id}">${esc(equipName(w, e.id))}<em>${e.broken ? 'Broken' : 'Worn'}${EQUIP_SPOTS[e.id].outside ? ', outside' : ''}</em></button><span class="at${e.broken || e.cond < 40 ? ' warn' : ''}">${e.broken ? 0 : Math.round(e.cond)}%</span><button class="tend fix" data-a='cmd:attend:${JSON.stringify({ equip: e.id })}' aria-pressed="${!!eyeOn(w, { equip: e.id })}" aria-label="Mend it">${mark('wrench')}</button></div>`).join('')}` : ''; }, h = now.hours - best.hours, f = now.fuel - best.fuel;
  const s = part('mainengine', h, `The main engines are not at their best, which adds <b class="warn">${h} ${h === 1 ? 'hour' : 'hours'}</b>.`) + part('drive', f, `The drive coils are spilling some, which costs <b class="warn">${f} more star fuel</b>.`); return s ? `<div class="snags">${s}</div>` : '';
}
// The first thing on the page of any place: a way to go there.
const travelTo = (what, id, text, on, off, why = '') => `<button class="travel" data-a="travel:${what}/${id}" aria-pressed="${on}"${off ? ' disabled' : ''}${why ? ` title="${esc(why)}"` : ''} aria-label="${text}">${mark('ship')}<span>${text}</span></button>`;
function orbitTravel(w, b) {
  const goal = goalOf(b); if (!goal) return ''; const here = inOrbit(w, goal), going = w.orbit.going?.to === goal || w.orbit.wait?.to === goal;
  return travelTo('orbit', b.id, here ? 'Here' : going ? 'Going' : 'Travel', here || going || picks.droporbit === b.id, here || !!w.orbit.going || !!w.orbit.wait || !!w.spool, w.spool ? 'The ship is getting ready to jump.' : '');
}
const goalOf = (b) => (b === SYS.star ? 'star' : canOrbit(b.id) ? b.id : null);
// How long it is until the ship jumps, wherever that needs saying.
function countBox(w) {
  const s = w.spool; if (!s) return ''; const h = spoolLeft(w), at = STAGES.indexOf(stageOfJump(w)), part = spoolPart(w);
  return `<div class="moving counting"><p><b>${s.why ? 'The count is held' : `Jump in ${h} ${h === 1 ? 'hour' : 'hours'}`}</b> to ${esc(starCalled(SYSTEMS[s.to]).replace(/^The /, 'the ').replace(/^(?!the )/, 'the '))}</p><div class="legs">${STAGES.map((x, i) => { const from = i ? STAGES[i - 1].till : 0; return `<span class="${i === at ? 'on' : i < at ? 'done' : ''}" style="flex:${x.till - from}"><i class="meter" style="--v:${(Math.max(0, Math.min(1, (part - from) / (x.till - from))) * 100).toFixed(0)};--c:#7be0d0"></i><em>${x.name}</em></span>`; }).join('')}</div>${s.why ? `<p class="warn">${esc(s.why)}</p>` : '<p class="sub">The hangar, the probes and the telescope are locked, and nobody goes outside.</p>'}<button class="wide" ${cmd('jumpStop', {})}>Call off the jump</button></div>`;
}
function orbitBox(w, goal, id) {
  if (!goal) return ''; const g = w.orbit.going?.to === goal || w.orbit.wait?.to === goal; if (g) return moveBox(w); if (picks.droporbit !== id || inOrbit(w, goal) || w.orbit.going || w.orbit.wait || w.spool) return '';
  return `<article class="matter orbiting"><h2>Take the ship ${goal === 'star' ? 'back to its usual orbit' : 'there'}?</h2><div class="cost"><span>${icon('fuel')} ${orbitFuel(w, goal)}</span><span>${mark('clock')} ${orbitHours(w, goal)} hours</span></div><div class="pair"><button class="go" data-a='cmd:orbit:${JSON.stringify({ to: goal })}'${canMove(w, goal) ? '' : ' disabled'}>Go into orbit</button><button data-a="pick:droporbit/no">Stay here</button></div>${engines(w, { hours: orbitHours(w, goal), fuel: orbitFuel(w, goal) }, orbitBest(w, goal))}<p class="sub">${goal === 'star' ? 'A good way out, with everything in reach.' : 'This place and those near it become much quicker to fly to, and far ones slower.'}</p><ul class="ready">${orbitChecks(w, goal).filter((c) => !c.ok || c.soft).map((c) => `<li class="${c.ok ? 'ok' : c.soft ? '' : 'warn'}">${mark(c.ok ? 'tick' : c.soft ? 'clock' : 'cross')} ${esc(c.text)}${goOn(c)}</li>`).join('')}</ul></article>`;
}
// The three sorts of probe: how many of each there are, and a way to have more made. `id`: the place that one would go to.
export function rack(w, id = null) {
  return `<div class="racks">${PROBES.map((k) => { const n = Math.floor(w.res[k]), o = w.extra.find((x) => x.item === k), no = barred(k), why = id && probeWhy(w, id, k); return `<div class="kind${no ? ' locked' : ''}">${icon(k)}<b>${n}</b><span>${esc(cap(nameFor(k)).replace(' probes', ''))}<em>${no ? 'Not yet' : o ? `${Math.ceil(o.left)} being made` : pips(levelOf(k), 3)}</em></span>${id && n ? `<button class="shoot" data-a='cmd:probe:${JSON.stringify({ site: id, kind: k })}'${why ? ` disabled title="${esc(why)}"` : ''} aria-label="Send a ${esc(nameFor(k).replace(/s$/, ''))}">Send</button>` : ''}<button data-a='cmd:make:${JSON.stringify({ item: k, n: 2 })}' aria-label="Make 2 ${esc(nameFor(k))}">+2</button></div>`; }).join('')}</div>`;
}
// What is known of a place, one thing under another, and what is still to be found.
function layersBox(w, id) {
  const at = depthAt(w, id), why = probeWhy(w, id), d = dangersAt(id), says = [riches(id).slice(0, 3).map((x) => cap(nameFor(fromSpace(x.res)))).join(', ') || 'Nothing that is any use', `${d.risk > 0.25 ? 'Very dangerous' : d.risk > 0.12 ? 'Dangerous' : d.risk > 0 ? 'Some danger' : 'Quiet'}${d.meets.length ? `. ${d.meets.map((x) => `“${x}”`).join(', ')}` : ''}`, 'Good seams, with nearly twice as much in each', 'Whatever was at the bottom has been found'], deep = ['Any probe', 'Any probe', 'Survey or deep', 'Deep only'];
  return `<ol class="finds">${LAYERS.map((n, i) => `<li class="${i < at ? 'known' : i === at ? 'next' : ''}"><b>${tip('term:' + n, n)}</b><span>${i < at ? esc(says[i]) : deep[i]}</span>${i < at ? mark('tick') : '<i>?</i>'}</li>`).join('')}</ol>${rack(w, id)}${why && !w.probes.some((p) => p.site === id) ? `<p class="sub said">${esc(why)}</p>` : ''}`;
}
// What is to be had there, before anything else. Until something has been sent, only what can be told from here.
const richBox = (w, id) => `${foeLine(w, id)}${isKnown(w, id) ? `<div class="riches">${riches(id).slice(0, 8).map((x) => `<span>${icon(fromSpace(x.res))}<em>${esc(cap(nameFor(fromSpace(x.res))))}</em>${pips(x.level)}</span>`).join('') || '<p class="sub">Nothing that is any use.</p>'}</div>` : `<div class="riches dark">${heardRiches(w, id)}<span>?</span><span>?</span><span>?</span></div>`}`;
function lookBox(w, b, view) {
  const id = b.id, why = probeWhy(w, id), out = w.probes.find((p) => p.site === id), seen = isKnown(w, id), l = depositsAt(w, id), sig = signalAt(w, id);
  const near = b.au && b !== SYS.star ? windowOf(w, id) : null, cheap = near == null ? 0 : Math.round((near - 1) * 100);
    return `${richBox(w, id)}<div class="three two"><button class="tend" data-a='cmd:probe:${JSON.stringify({ site: id })}'${why ? ' disabled' : ''}>${icon(bestProbe(w, id) || 'probe')}<span>${out ? `${Math.max(1, Math.round((out.until - w.t) / 60))} h to go` : `Probe, ${probeHours(w, id)} h`}</span></button><button data-a="spaceview:${view === id ? '' : id}">${mark('eye')}<span>${view === id ? 'Step back' : 'Go closer'}</span></button></div>${layersBox(w, id)}${stationLine(w, id)}
  ${sig ? `<article class="matter signal"><h2>${mark('signal')} ${esc(signalOf(sig).title)}</h2><p>${esc(signalOf(sig).text)}</p><p class="sub">${Math.max(1, Math.round((sig.until - w.t) / 60))} hours until it goes. A probe or a flight will find out.</p></article>` : ''}
  ${l.length ? `<h3>${mark('pin')} ${tip('term:Deposit', 'Deposits')}</h3><div class="deps">${l.map((d) => `<button data-a='cmd:deposit:${JSON.stringify({ site: id, id: d.id })}' class="${d.fine ? 'fine' : ''}" aria-pressed="${w.mark[id] === d.id}">${icon(fromSpace(d.res))}<span>${d.fine ? 'Fine ' + esc(nameFor(fromSpace(d.res))) : esc(cap(nameFor(fromSpace(d.res))))}${d.moon ? `<em>on ${esc(d.moon)}</em>` : ''}</span>${pips(d.n, d.of, '#ffb070')}</button>`).join('')}</div>` : ''}
  ${near == null ? '' : `<div class="near"><span>Near</span><i style="--v:${((near - 0.82) / 0.3 * 100).toFixed(0)}"></i><span>Far</span><b class="${cheap < -3 ? 'ok' : cheap > 3 ? 'warn' : ''}">${icon('fuel')} ${cheap > 0 ? '+' : cheap < 0 ? '−' : ''}${Math.abs(cheap)}%</b></div>`}`;
}
// In a list there is one name, whichever the settings ask for. On its own page a place has both.
const dual = (b) => `<b>${esc(called(b))}</b>`;
const head = (w, title, sub, orb = '', back = '') => `<div class="head">${orb}<div><h2>${esc(title.name || title)}</h2>${title.code ? `<b class="code">${esc(title.code)}</b>` : ''}<span class="sub">${sub}</span></div>${back}<button data-a="body:" aria-label="Close">✕</button></div>${title.id ? oahLine(oahAt(w, title.id)) : ''}`;

export function spacePage(w, id, tab, sub, moon, view, plan) {
  if (id.startsWith('craft:')) return craftPage(w, +id.slice(6)); if (view === 'cluster' || w.jump) return SYSTEMS[id] ? starPage(w, id) : clusterList(w); if (id !== 'ship' && id !== SYS.companion?.id && systemOf(id) !== SYS) return spaceList(w, plan, view);
  const day = w.t / 1440, s = SYS.star, me = shipPos(w, day);
  const ride = (b) => (plan ? '' : orbitTravel(w, b)), onto = (b) => (plan ? '' : orbitBox(w, goalOf(b), b.id));
  const box = tripBox(w, id, plan), go = plan ? box : '', trip = plan ? '' : box; // with a flight planned, it comes first
  if (id === s.id) { const l = starLuminosity(), z = habitable(); return head(w, s, tip('term:Spectral type', s.type + ' star'), chip(s), ride(s)) + go + onto(s) + (plan ? '' : lookBox(w, s, view)) + trip + `<p>${esc(s.note)}</p>` + facts(plain('Mass', `${s.mass} of the old Sun`), plain('Radius', `${s.radius} of the old Sun`), plain('Surface', `${num(s.temperature)} K`), fact('Luminosity', `${num(l)} of the old Sun`), plain('Age', `${s.ageGyr} billion years`), plain('Turns once in', `${s.rotationDays} days`), fact('Habitable zone', `${num(z[0])} to ${num(z[1])} AU`)) + (s.pair ? `<h3>${esc(s.pair.name)}</h3>` + facts(fact('Spectral type', s.pair.type), plain('Mass', `${s.pair.mass} of the old Sun`), plain('Radius', `${s.pair.radius} of the old Sun`), plain('Surface', `${num(s.pair.temperature)} K`), fact('AU', `${s.pair.au} AU`, 'Distance between them'), fact('Year', `${s.pair.days} days`, 'One turn')) : ''); }
  if (id === SYS.companion?.id) { const c = SYS.companion; return head(w, c, tip('term:Spectral type', c.type + ' star')) + `<p>${esc(c.note)}</p>` + facts(plain('Mass', `${c.mass} of the old Sun`), plain('Radius', `${c.radius} of the old Sun`), plain('Surface', `${num(c.temperature)} K`), fact('AU', `${c.au} AU`, 'Distance'), fact('Year', `${num(Math.sqrt(c.au ** 3 / (c.mass + s.mass)))} years`, 'One orbit')) + '<p class="sub">It lies far beyond the edge of this map. The marker only shows the direction.</p>'; }
  if (id === 'ship') { const near = SYS.bodies.map((b) => { const p = placeOf(b, day); return { b, d: Math.hypot(p.x - me.x, p.y - me.y) }; }).sort((a, b) => a.d - b.d); return head(w, 'The ship', 'You are here') + countBox(w) + (moveBox(w) || `<p>${tip('term:In orbit', 'In orbit')} round ${esc(orbitName(w.orbit.at || 'star'))}.</p>${w.orbit.at ? '<button class="wide" data-a="body:' + s.id + '">Go back to the usual orbit</button>' : '<p class="sub">The ship can be put in orbit round a planet, from the planet’s own page.</p>'}`) + facts(fact('AU', `${shipAU(w)} AU`, 'Distance from the star'), fact('Year', span(derive({ au: shipAU(w), mass: 1, radius: 1, albedo: 0 }).periodDays), 'One orbit')) + hangarBox(w, false) + `<h3>Nearest worlds today</h3>${near.slice(0, 5).map(({ b, d }) => `<button class="row" data-a="body:${b.id}">${chip(b)}<div>${dual(b)}<em>A signal takes ${num(d * 8.317, 0)} minutes</em></div><span>${num(d)} AU</span></button>`).join('')}`; }
  const belt = SYS.belts.find((b) => b.id === id);
  if (belt) return head(w, belt, 'Asteroid belt', chip(belt)) + go + (plan ? '' : lookBox(w, belt, view)) + trip + `<p>${esc(belt.note)}</p>` + `<p class="why">${esc(belt.talk)}</p>` + facts(fact('AU', `${belt.innerAU} to ${belt.outerAU} AU`, 'Extent'), plain('Objects', esc(belt.count)), fact('Earth masses', `${num(belt.massEarth, 4)} Earths`, 'Total mass'), plain('Made of', esc(belt.composition)), belt.gaps.length && fact('Resonance', belt.gaps.map((g) => num(g)).join(' and ') + ' AU', 'Gaps at'));
  const b = find(id); if (!b) return ''; const d = derive(b);
  const m = moon && b.moons.find((x) => x.name === moon);
  if (m) {
    const g = derive({ ...m, au: null }), P = moonPeriod(b, m), day0 = Math.abs(P);
    return head(w, m, `${tip({ major: 'term:Major moon', inner: 'term:Inner moon', irregular: 'term:Irregular moon' }[m.group], { major: 'Major moon', inner: 'Inner moon', irregular: 'Irregular moon' }[m.group])} of ${esc(b.code)}, ${esc(b.name)}`, '', '<button data-a="moon:" aria-label="Back to the planet">‹</button>') + `<p>${esc(m.note)}</p>` + facts(plain('Width', km(m.radius)), fact('Earth masses', `${num(m.mass, 4)} Earths`, 'Mass'), fact('Density', `${num(g.densityGcc, 1)} g/cm³`), fact('Gravity', `${num(g.gravityG, 3)} g`), fact('Escape velocity', g.escapeKmS < 0.1 ? `${num(g.escapeKmS * 1000, 0)} m/s` : `${num(g.escapeKmS)} km/s`), m.air && plain('Air', esc(m.air)), plain('Distance out', `${num(m.distance * 1000)} km`), fact('Year', span(day0), 'One orbit'), m.retro ? fact('Retrograde', 'Yes', 'Goes backwards') : '', m.ecc ? fact('Eccentricity', num(m.ecc)) : '', m.incl ? plain('Tilt of its orbit', `${m.incl}°`) : '', fact('Albedo', num(m.albedo))) + (g.escapeKmS < 0.004 ? '<p class="sub">You could throw a ball off it, and it would not come back.</p>' : '');
  }
  const tabs = `<div class="tabs scrolls">${spaceTabs(b).map(([k, n]) => `<button data-a="spacetab:${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>`; let q = '';
  if (tab === 'body') q = facts(fact('Earth masses', `${num(b.mass, 4)} Earths`, 'Mass'), fact('Earth radii', `${num(b.radius)} Earths`, 'Radius'), plain('Width', km(b.radius)), fact('Density', `${num(d.densityGcc)} g/cm³`), fact('Gravity', `${num(d.gravityG)} g`), fact('Escape velocity', `${num(d.escapeKmS, 1)} km/s`), fact('Day', b.dayHours == null ? `${span(d.periodDays)}, the same as its year` : `${b.dayHours < 0 ? '−' : ''}${span(b.dayHours / 24)}`), fact('Axial tilt', `${b.tilt}°`), fact('Albedo', num(b.albedo)), b.rings && plain('Rings', b.rings === 'broad' ? 'Broad and bright' : 'Faint')) + `<h3>From the ${b.air.length && b.atmosphere.pressureBar == null ? 'cloud tops' : 'surface'} down</h3><ol class="finds">${b.inside.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
  else if (tab === 'people' && coloniesAt(b.id).length) q = peopleBox(w, b);
  else if (tab === 'ruins' && diggable(b)) q = ruinsTab(w, b);
  else if (tab === 'air') q = facts(plain('Pressure', b.atmosphere.pressureBar == null ? 'No surface; it only gets thicker' : b.atmosphere.pressureBar === 0 ? 'None' : `${num(b.atmosphere.pressureBar)} bar`), plain(b.atmosphere.pressureBar == null ? 'Cloud tops' : 'Surface', C(b.surfaceK)), fact('Equilibrium temperature', C(d.equilibriumK)), fact('Solar flux', `${num(d.sunlight, 3)} of Earth’s`)) + `<h3>Weather</h3><p>${esc(b.weather)}</p>` + (b.air.length ? `<h3>Made of</h3>${b.air.map(([n, v]) => `<div class="bar"><span>${esc(n)}</span><i style="--v:${Math.max(1, v)};--c:${b.look.c[2]}"></i><span>${v}%</span></div>`).join('')}` : `<p class="sub">${esc(b.atmosphere.mix[0].toUpperCase() + b.atmosphere.mix.slice(1))}.</p>`);
  else if (tab === 'orbit') { const p = placeOf(b, day), r = Math.hypot(p.x, p.y), far = Math.hypot(p.x - me.x, p.y - me.y), z = habitable(); q = facts(fact('AU', `${b.au} AU`, 'Mean distance'), plain('Distance today', `${num(r, 3)} AU`), fact('Eccentricity', num(b.ecc)), fact('Year', span(d.periodDays)), plain('Speed', `${num(d.speedKmS, 1)} km/s`), plain('From the ship today', `${num(far)} AU`), plain('A signal takes', far * 8.317 > 90 ? `${num(far * 8.317 / 60, 1)} hours` : `${num(far * 8.317, 0)} minutes`), fact('Hill sphere', `${num(hill(b) / 1000, 1)} million km`), fact('Roche limit', `${num(roche(b) * 1000)} km`), fact('Habitable zone', b.au >= z[0] && b.au <= z[1] ? 'Inside it' : b.au < z[0] ? 'Too close' : 'Too far out')); }
  else if (tab === 'moons' && b.moons.length) {
    const kinds = [['major', 'Major'], ['inner', 'Inner'], ['irregular', 'Irregular']].filter(([k]) => b.moons.some((x) => x.group === k)), on = kinds.some(([k]) => k === sub) ? sub : kinds[0][0];
    q = `${kinds.length > 1 ? `<div class="tabs small">${kinds.map(([k, n]) => `<button data-a="moontab:${k}" aria-pressed="${on === k}">${n} (${b.moons.filter((x) => x.group === k).length})</button>`).join('')}</div>` : ''}<p class="sub">${{ major: 'Large enough to be round, and made along with the planet.', inner: 'Shards close in, on circular orbits.', irregular: 'Captured strays: far out, tilted, and often going backwards.' }[on]}</p>${b.moons.filter((x) => x.group === on).map((x) => `<button class="row" data-a="moon:${esc(x.name)}"><div>${dual(x)}<em>${km(x.radius)} wide${x.retro ? ', retrograde' : ''}</em></div><span>${span(moonPeriod(b, x))}</span></button>`).join('')}`;
  } else q = `${go}${plan ? '' : lookBox(w, b, view)}${trip}<p>${esc(b.note)}</p><p class="why">${esc(b.talk)}</p>${coloniesAt(b.id).length ? `<button class="lived" data-a="spacetab:people">${lampsOf(peopleAt(b.id))}<span>${esc(whoLives(b.id))}</span></button>` : ''}${ruinLine(w, b)}`;
  return head(w, b, `${b.class ? tip('term:Supermassive planet', 'Supermassive planet') : kindName(b)}${b.rings ? ', with rings' : ''}`, chip(b), ride(b)) + onto(b) + tabs + q;
}
