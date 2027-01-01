// Glue: the clock that drives the simulation, input, and which screen is showing.
import { createWorld, tick, serialise, deserialise } from '../sim/world.js?v=6c415b09ab';
import { command } from '../sim/commands.js?v=6c415b09ab';
import { suggest } from '../sim/missions.js?v=6c415b09ab';
import { alive, clock, dayOf } from '../sim/util.js?v=6c415b09ab';
import { placeById } from '../data/starsystem.js?v=6c415b09ab';
import { ROOM, EQUIP_SPOTS, shut as closed } from '../sim/map.js?v=6c415b09ab';
import { AREAS } from '../data/ship.js?v=6c415b09ab';
import { areaOf } from '../sim/troubles.js?v=6c415b09ab';
import { majors } from '../sim/alarms.js?v=6c415b09ab';
import { fold } from './jobspage.js?v=6c415b09ab';
import { openIncident } from '../sim/incidents.js?v=6c415b09ab';
import { createRenderer, padOf } from './renderer.js?v=6c415b09ab';
import { createSpace } from './space.js?v=6c415b09ab';
import { spacePage, spaceList, levels } from './spacepage.js?v=6c415b09ab';
import { createSky } from './menusky.js?v=6c415b09ab';
import { PLAIN } from './menupage.js?v=6c415b09ab';
import { createMusic, LOUDEST } from './music.js?v=6c415b09ab';
import { useGiven } from './names.js?v=6c415b09ab';
import { mark } from './icons.js?v=6c415b09ab';
import { refused, jobState } from '../sim/jobstate.js?v=6c415b09ab';
import { placeOf } from '../sim/queue.js?v=6c415b09ab';
import { PROJECTS } from '../sim/restore.js?v=6c415b09ab';
import { needs, lead } from './links.js?v=6c415b09ab';
import { treeView, settleTree, zoomTree, chooseNode, chooseNext, forgetTree } from './treepage.js?v=6c415b09ab';
import { SLIDERS, LEVELS } from '../sim/settings.js?v=6c415b09ab';
import { tipFor, esc } from './tips.js?v=6c415b09ab';
import { pageFor } from './compendium.js?v=6c415b09ab';
import * as P from './panels.js?v=6c415b09ab';
import { suggest as advise, cover, stockOf, ours, takes, traderBy } from '../sim/trade.js?v=6c415b09ab';
import { autopack } from '../sim/landings.js?v=6c415b09ab';
import { pick, picks, spoken, TONES } from './tabs.js?v=6c415b09ab';

const $ = (id) => document.getElementById(id), KEY = 'colony-ship-save-v14' + (document.documentElement.dataset.build ? '-' + document.documentElement.dataset.build : ''); // a test build keeps its own voyage
// Steps per second; a step is two minutes aboard. 1× is what the game is made for: people walk
// at a walking pace, and a day lasts fifteen minutes. The rest are for getting through the night.
const SPEEDS = [['❚❚', 0, 'Pause'], ['1×', 0.8, 'Normal speed'], ['2×', 1.6, 'Double speed'], ['8×', 6.4, 'Fast']];
const PLAY = 1;
const TABS = [['ship', 'Ship'], ['crew', 'Crew'], ['command', 'Command'], ['charts', 'Data'], ['space', 'Space']];
const wide = matchMedia('(min-width:900px)');

let w, canSave = true, kept = false; // kept: there is a voyage to go back to
try { const s = localStorage.getItem(KEY); w = s ? deserialise(s) : null; kept = !!w; } catch { w = null; }
const conf = { ...PLAIN }; try { Object.assign(conf, JSON.parse(localStorage.getItem('colony-ship-settings') || '{}')); } catch { /* the usual ones will do */ }
if (!w) w = createWorld((Date.now() % 1e9) | 0, 'medium', conf); // it waits behind the main menu
const ui = { tab: wide.matches ? 'crew' : 'ship', home: 'menu', speed: 0, sel: null, plan: null, follow: false, sort: 'dept', sift: {}, sifting: false, filter: 'big', menu: 'ship', book: '', q: '', confirm: false, order: null, alert: null, held: null, atab: 'act', event: null, news: 0, known: new Set(), flash: false, froze: null, shownAlarm: null, crew: 'people', command: 'quests', quest: null, dropping: null, barter: null, land: null, left: {}, dire: 0, chart: 'mine', shelf: {}, once: null, trip: null, graph: null, big: null, range: 8, stock: 'parts', stores: false, jobs: false, told: null, space: { sel: null, tab: 'about', moons: 'major', moon: null } };
// If the last launch never got going, the device probably ran out of memory: draw less this time.
let light = false;
try { light = conf.light || localStorage.getItem('colony-ship-light') === '1' || localStorage.getItem('colony-ship-booting') === '1'; localStorage.setItem('colony-ship-booting', '1'); if (light) { localStorage.setItem('colony-ship-light', '1'); conf.light = true; } setTimeout(() => localStorage.removeItem('colony-ship-booting'), 12000); } catch { /* storage is unavailable */ }
const R = createRenderer($('map'), light), X = createSpace($('map'), light), sky = createSky($('sky'), light), GAP = 1000 / (light ? 15 : 30) - 3; // ms between drawings
X.lean(!conf.flat, true);
window.colony = { get world() { return w; }, get view() { return R; }, ui, command: (n, a) => command(w, n, a) }; // for tinkering in the console

const tune = createMusic(); tune.set(conf.music, conf.volume); for (const k of ['pointerup', 'click', 'keydown']) addEventListener(k, () => tune.touched(), { capture: true, passive: true });
function keepConf() { tune.set(conf.music, conf.volume); try { localStorage.setItem('colony-ship-settings', JSON.stringify(conf)); } catch { /* storage is unavailable */ } }
// If there is no room, voyages of this same build from earlier versions go, since nothing can open them any more. The other build keeps its own.
function makeRoom() { const m = KEY.match(/^(.*-v)(\d+)(.*)$/); for (const k of Object.keys(localStorage)) { const x = k.match(/^(.*-v)(\d+)(.*)$/); if (x && x[1] === m[1] && x[3] === m[3] && +x[2] < +m[2]) localStorage.removeItem(k); } }
function save() {
  if (!kept) return; const s = serialise(w);
  try { try { localStorage.setItem(KEY, s); } catch { makeRoom(); localStorage.setItem(KEY, s); } canSave = true; } catch { canSave = false; }
}

// --- main loop: simulation time is independent of what is on screen ---
// A new alert, or something serious, brings fast time back to the standard pace, so it can't slip past unseen.
function alerted() {
  const c = P.landed(w); if (c && ui.land == null && ui.left[c.id] !== c.flight.tale.began) { ashore(c); return true; } // a party is down: everything stops, and the story begins
  const loud = majorsNow(), n = loud.find((m) => !ui.known.has(m.k)); if (n) { for (const m of loud) ui.known.add(m.k); ui.flash = true; if (conf.stop) { freeze(); return true; } if (conf.slow && ui.speed > PLAY) { ui.speed = PLAY; return true; } }
  const d = P.newest(w); if (d > ui.dire) { ui.dire = d; if (conf.slow && ui.speed > PLAY) { ui.speed = PLAY; return true; } }
  return false;
}
// Everything that will not wait, and a decision that is waiting for the commander.
const majorsNow = () => { const i = openIncident(w); return [...(i ? [{ k: `i${i.id}`, short: 'Decide', title: i.title, incident: true }] : []), ...majors(w)]; };
// Time stops by itself for those, and goes on again when something has been done about it, or play is pressed.
function freeze() { if (ui.speed) ui.froze = ui.speed; ui.speed = 0; hideTip(); queueMicrotask(() => refresh(true)); }
function thaw() { if (ui.froze && !ui.speed) ui.speed = Math.min(ui.froze, PLAY); ui.froze = null; }
// A small sign in the corner, over whatever page is open. It flashes until it is pressed, and then stays, quietly, for as long as there is cause.
function alarmSign() {
  const l = majorsNow(), el = $('alarm'), on = l.length > 0 && ui.land == null; el.hidden = !on; if (!on) { ui.flash = false; return; } const m = l.find((x) => x.k === ui.shownAlarm) || l[0];
  el.className = ui.flash ? 'flash' : 'calm'; put(el, `${P.ALERT_ICON}${ui.flash ? `<span><b>${esc(m.incident ? 'Your decision' : m.title)}</b><em>${esc(m.incident ? m.title : ui.froze && !ui.speed ? 'Time has stopped' : 'Tap to go there')}</em></span>` : ''}${l.length > 1 ? `<i>${l.length}</i>` : ''}`); el.setAttribute('aria-label', `Emergency: ${l.map((x) => x.title).join(', ')}. Go there`);
}
function ashore(c) { ui.event = null; ui.held ??= ui.speed || PLAY; ui.speed = 0; ui.land = c.id; $('panel').scrollTop = 0; hideTip(); queueMicrotask(() => refresh(true)); }
let drawn = 0, acc = 0, last = performance.now(), alpha = 0;
function advance(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  const sp = SPEEDS[ui.speed][1];
  acc += dt * sp;
  const stop = performance.now() + 12; // never spend more than a frame's worth catching up
  while (acc >= 1) { if (alive(w).length) { const at = w.system; tick(w); if (w.system !== at) { X.look(null); X.fit(); ui.space.sel = ui.space.moon = null; } } acc--; if (alerted()) { acc = 0; break; } if (performance.now() > stop) { acc = 0; break; } }
  if (sp) alpha = acc;
}
function frame(now) {
  if (ui.home) { last = now; if (ui.home === 'menu') sky.draw(now); requestAnimationFrame(frame); return; }
  advance(now);
  if (ui.tab === 'space') { if (now - drawn > GAP) { drawn = now; X.draw(w, ui.space.moon || ui.space.sel, now, alpha); } } else if ((ui.tab === 'ship' || wide.matches) && now - drawn > GAP) {
    drawn = now;
    if (ui.follow && ui.sel?.type === 'crew') { const c = w.crew[ui.sel.id]; if (c.status !== 'dead' && c.status !== 'away') { const { H } = R.size(), k = 0.15, off = wide.matches ? 0 : (H * 0.28) / R.cam.z; R.cam.x += (c.x + 0.5 - R.cam.x) * k; R.cam.y += (c.y + off - R.cam.y) * k; R.clampCam(); } }
    R.draw(w, alpha, ui.sel, now);
  }
  requestAnimationFrame(frame);
}

// --- interface refresh ---
const shown = new Map();
// Whatever the reader has at the top of a scrolled panel stays exactly where it is when new items arrive above it.
function place(el) {
  if (el.scrollTop < 8) return null;
  if (el.held && Math.abs(el.scrollTop - el.held.at) < 1) return el.held; // not scrolled since: aim for the same spot, so rounding never adds up
  const top = el.getBoundingClientRect().top;
  for (const m of el.querySelectorAll('[data-k]')) { const q = m.getBoundingClientRect(); if (q.bottom > top + 1) return { key: m.dataset.k, y: q.top }; }
  return null;
}
// The same thing again with other figures in it: only what is different is touched, so that nothing blinks, and nothing that moves starts over.
function patch(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.childNodes.length !== b.childNodes.length) return false;
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return true; }
  for (const x of b.attributes || []) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value); for (const x of [...(a.attributes || [])]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
  [...a.childNodes].forEach((x, i) => { const y = b.childNodes[i]; if (!patch(x, y)) x.replaceWith(y.cloneNode(true)); }); return true;
}
function renew(el, html) { if (shown.get(el) === html) return; shown.set(el, html); const t = document.createElement('template'); t.innerHTML = html; const n = t.content.childNodes; if (el.childNodes.length !== n.length) { el.replaceChildren(...n); return; } [...el.childNodes].forEach((x, i) => { if (!patch(x, n[i])) x.replaceWith(n[i].cloneNode(true)); }); }
function put(el, html) {
  if (shown.get(el) === html) return;
  shown.set(el, html);
  const open = new Set([...el.querySelectorAll('details[open]')].map((d) => d.id)), had = el.querySelector('details') != null, top = el.scrollTop, mark = place(el), focus = el.contains(document.activeElement) ? document.activeElement.id : '';
  const rows = [...el.querySelectorAll('.scrolls')].map((r) => [r.scrollLeft, r.querySelector('[aria-pressed=true]')?.dataset.a]);
  el.innerHTML = html;
  // A row of tabs stays where it was slid to, unless another tab has been chosen: then that one is brought into sight.
  [...el.querySelectorAll('.scrolls')].forEach((r, i) => { const on = r.querySelector('[aria-pressed=true]'); if (rows[i]) r.scrollLeft = rows[i][0]; if (on && on.dataset.a !== rows[i]?.[1]) { const a = on.offsetLeft - r.offsetLeft; if (a < r.scrollLeft + 24 || a + on.offsetWidth > r.scrollLeft + r.clientWidth - 24) r.scrollLeft = a - (r.clientWidth - on.offsetWidth) / 2; } });
  if (had) for (const d of el.querySelectorAll('details')) d.open = open.has(d.id);
  el.scrollTop = top;
  if (mark) { const m = [...el.querySelectorAll('[data-k]')].find((x) => x.dataset.k === mark.key); if (m) el.scrollTop += m.getBoundingClientRect().top - mark.y; el.held = m ? { ...mark, at: el.scrollTop } : null; } else el.held = null;
  if (focus) $(focus)?.focus({ preventScroll: true });
}
let pressing = false;
// The list is sorted when it is opened or a sort is chosen, never while it is being read.
const crewOrder = () => (ui.order ||= P.sortCrew(w, ui.sort, ui.sift));
// How things went hangs over the map for a moment, and fades: whatever the commander sent somebody to do. One at a time, and
// each for long enough to be read. Where the map is out of sight, it is said at the bottom of the screen instead.
let fading = 0; const results = [];
function news() {
  const el = $('ticker'); if (!alive(w).length) { put(el, 'The ship is silent. Everyone aboard is dead. Open the menu to launch another.'); el.className = 'show'; return; }
  if (ui.mine?.w !== w) { ui.mine = { w, id: w.nextId }; results.length = 0; }
  for (let i = w.log.length - 1; i >= 0 && w.log[i].id >= ui.mine.id; i--) if (w.log[i].mine) results.splice(0, 0, { text: w.log[i].text, room: w.log[i].room, id: w.log[i].id }); ui.mine.id = w.nextId;
  while (results.length > 4) results.shift(); if (!conf.news) { results.length = 0; if (!fading) el.className = ''; } else if (!fading) say();
}
function say() {
  const r = results.shift(), el = $('ticker'); fading = 0; if (!r) return; if (ui.tab === 'space' || (ui.tab !== 'ship' && !wide.matches)) { if (!hush) toast(r); fading = setTimeout(say, 5000); return; }
  put(el, P.esc(r.text)); el.dataset.a = r.go || (r.room ? `room:${r.room}` : 'tab:command/log'); el.className = `show${r.good ? ' good' : r.bad ? ' bad' : ''}`; const ms = Math.min(9000, 3000 + r.text.length * 45);
  setTimeout(() => { el.className = el.className.replace('show', 'fade'); }, ms); fading = setTimeout(say, ms + 700);
}
function refresh(force) {
  useGiven(conf.names);
  document.documentElement.classList.toggle('large', !!conf.large); $('app').classList.toggle('starting', !!ui.home); $('start').hidden = !ui.home; $('start').className = ui.home || '';
  if (ui.home) { if (!force && pressing) return; put($('home'), P.homeView(ui.home, { conf, saved: kept, confirming: ui.confirm })); return; }
  $('time').textContent = clock(w.t); $('day').textContent = `Day ${dayOf(w.t)}`;
  renew($('res'), P.resStrip(w, ui.stores)); tell(); const tb = $('tasks'); renew(tb, P.taskButton(w)); tb.setAttribute('aria-label', P.taskLabel(w)); tb.setAttribute('aria-expanded', ui.jobs);
  if (ui.jobs && (force || !pressing)) put($('jobs'), P.jobsView(w));
  news(); alarmSign();
  const lit = !!openIncident(w), al = $('alert'); const tone = P.alertTone(w); put(al, P.ALERT_ICON); al.classList.toggle('lit', lit); for (const t in TONES) al.classList.toggle(TONES[t], tone === t && !lit); al.setAttribute('aria-label', lit ? 'Alert: a decision is needed' : `Alerts${spoken(tone)}`); al.setAttribute('aria-pressed', ui.tab === 'alerts');
  renew($('nav'), TABS.map(([k, n]) => { const t = P.navTone(w, k); return `<button id="nav-${k}" class="${TONES[t] || ''}" data-a="tab:${k}" aria-current="${ui.tab === k}" aria-label="${n}${spoken(t)}">${mark(`nav-${k}`)}</button>`; }).join(''));
  renew($('speed'), SPEEDS.map(([s, , n], i) => `<button id="sp-${i}" data-a="speed:${i}" aria-pressed="${ui.speed === i}" aria-label="${n}">${s}</button>`).join(''));
  // Don't pull controls out from under a finger, an open menu or a text selection.
  if (!force && (pressing || ['SELECT', 'INPUT'].includes(document.activeElement?.tagName))) return;
  const panel = $('panel'), sheet = $('sheet'), ev = ui.event != null && w.scenes.find((s) => s.id === ui.event), tab = ui.tab, q = ui.space, land = P.landingOf(w, ui.land); if (ui.land != null && !land) { ui.land = null; release(); } if (ui.event != null && !ev) { ui.event = null; release(); }
  panel.hidden = !ev && !land && (tab === 'ship' || (tab === 'space' && !wide.matches)); panel.classList.toggle('takeover', !!ev || !!land); panel.classList.toggle('ashore', !!land); panel.style.cssText = land ? P.tint(land) : ''; $('app').classList.toggle('space', tab === 'space');
  put($('over'), tab !== 'space' ? '' : levels(w, X.view, q.sel, !conf.flat)); panel.classList.toggle('full', tab === 'alerts');
  const v = {
    crew: () => P.crewTabs(w, ui.crew) + { people: () => P.crewView(w, ui.sort, crewOrder(), ui.sift, ui.sifting), health: () => P.healthView(w), wings: () => P.wingsView(w), society: () => P.societyView(w) }[ui.crew](),
    command: () => P.commandTabs(w, ui.command) + { station: () => P.stationView(w), tree: () => treeView(w), quests: () => P.questsView(w, ui.quest, ui.dropping), trade: () => P.tradeView(w, ui.barter), stores: () => P.productionView(w), inventory: () => P.inventoryView(w, ui.stock), orders: () => P.ordersView(w), policies: () => P.policiesView(w), systems: () => P.systemsView(w), log: () => P.logView(w, ui.filter) }[ui.command](),
    charts: () => P.chartsView(w, ui.chart, ui.range),
    space: () => (q.sel && q.sel !== 'list' ? spacePage(w, q.sel, q.tab, q.moons, q.moon, X.view, ui.plan) : spaceList(w, ui.plan, X.view)),
    alerts: () => P.alertsView(w, ui.held != null && !ui.speed, ui.atab), menu: () => P.menuView(w, ui.menu, canSave, conf, ui.book, ui.q) }[tab];
  const treeful = tab === 'command' && ui.command === 'tree' && !land && !ev, same = treeful && panel.classList.contains('treeful'); panel.classList.toggle('treeful', treeful);
  if (land) put(panel, P.landingView(w, land)); else if (ev) put(panel, P.eventView(w, ev)); else if (v) (same ? renew : put)(panel, v()); if (treeful) settleTree(w); reread(panel);
  const world = tab === 'space' && !wide.matches; sheet.hidden = world ? !q.sel && !ui.plan : !ui.sel || (tab !== 'ship' && !wide.matches) || tab === 'space';
  if (!sheet.hidden) put(sheet, world ? (!q.sel || q.sel === 'list' ? spaceList(w, ui.plan, X.view) + (ui.plan ? '' : '<button class="wide" data-a="body:">Close</button>') : spacePage(w, q.sel, q.tab, q.moons, q.moon, X.view, ui.plan)) : ui.sel.type === 'crew' ? P.crewSheet(w, w.crew[ui.sel.id], ui.follow) : ui.sel.type === 'hand' ? P.handSheet(w, w.hands[ui.sel.id]) : ui.sel.type === 'equip' ? P.equipSheet(w, ui.sel.id) : ui.sel.type === 'craft' ? P.craftSheet(w, ui.sel.id, ui.plan?.craft === ui.sel.id ? ui.plan : null) : ui.sel.type === 'wing' ? P.wingSheet(w, ui.sel.id) : P.roomSheet(w, ui.sel.id, { item: ui.once, trip: ui.trip, graph: ui.graph }));
  $('big').hidden = !ui.big; put($('big'), ui.big ? P.roomGraph(w, ui.big, ui.graph, ui.range, true) : ''); reread($('big')); reread(sheet); backBtn();
}
const backBtn = () => { const b = $('back'); b.hidden = ui.land != null || !backTo(); };
function reread(box) { const el = reading && box.querySelector(`[data-plot="${reading.id}"]`); if (el) P.readout(el, reading.x); }
function select(sel, centre) {
  const behind = sel?.type === 'room' ? sel.id : sel?.type === 'equip' ? EQUIP_SPOTS[sel.id].room : null; if (behind && w.frozen?.includes(behind)) sel = { type: 'room', id: behind }; else if (behind && closed(behind)) sel = { type: 'wing', id: Object.keys(AREAS).find((k) => AREAS[k].rooms.includes(behind)) }; // it cannot be got into: show the door
  shut(); if (sel?.type === 'crew' && w.crew[sel.id].status === 'away') centre = !wide.matches || ui.tab === 'space';
  if (ui.plan && !(sel?.type === 'craft' && sel.id === ui.plan.craft)) ui.plan = null;
  if (sel?.type === 'wing' && !(ui.sel?.type === 'wing' && ui.sel.id === sel.id)) pick('wing', 'rooms');
  if (sel?.type === 'room' && !(ui.sel?.type === 'room' && ui.sel.id === sel.id)) pick('room', { bridge: 'stations', comms: 'watch' }[sel.id] || 'room'); // another room opens on its first tab
  ui.sel = sel; ui.follow = false; $('sheet').scrollTop = 0;
  if (sel && centre) { if (!wide.matches) ui.tab = 'ship'; else if (['alerts', 'space'].includes(ui.tab)) { ui.tab = 'crew'; refresh(true); } look(sel); }
}
// Moves the map to something, as near as it has to be to be seen.
function look(sel) {
  refresh(true); R.resize();
  const off = wide.matches ? 0 : R.size().H * 0.28; if (sel.type === 'wing') return R.frame(sel.id, off); if (R.cam.z < 24) R.cam.z = 26;
  if (sel.type === 'crew') { const c = w.crew[sel.id], r = ROOM.hangar; c.status === 'away' ? R.centre(r.x + r.w / 2, r.y + r.h / 2, off) : R.centre(c.x, c.y, off); } else if (sel.type === 'craft') { const p = padOf(sel.id); R.centre(p.x, p.y, off); } else if (sel.type === 'hand') { const h = w.hands[sel.id]; R.centre(h.x, h.y, off); } else { const r = sel.type === 'equip' ? EQUIP_SPOTS[sel.id] : ROOM[sel.id]; R.centre(r.x + r.w / 2, r.y + r.h / 2, off); }
}

// Time stops while an open alert or something serious is being read, and resumes at the speed it had.
function hold() { if (ui.speed) { ui.held = ui.speed; ui.speed = 0; } }
function release() { if (ui.held != null && !ui.speed) ui.speed = ui.held; ui.held = null; }
function shut() { if (ui.event != null) { ui.event = null; release(); } }

const V = () => (ui.tab === 'space' ? X : R); // whichever map is showing

// --- little notes: tap an underlined word ---
function hideTip() { $('tip').hidden = true; }
function showTip(el) {
  const t = tipFor(w, el.dataset.t), box = $('tip'); if (!t) return hideTip();
  const page = pageFor(w, el.dataset.t); box.classList.toggle('more', !!page);
  box.innerHTML = `${page ? `<button class="corner" data-a="book:${esc(page)}" aria-label="Read more in the compendium" title="Read more in the compendium"></button>` : ''}<b>${esc(t.title)}</b>${t.kind ? `<span class="sub">${esc(t.kind)}</span>` : ''}<p>${esc(t.text)}</p>${t.go ? `<button data-a="${esc(t.go[0])}">${esc(t.go[1])}</button>` : ''}`; box.hidden = false;
  const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), up = r.top - b.height - 10; box.style.left = `${Math.max(8, Math.min(innerWidth - b.width - 8, r.left + r.width / 2 - b.width / 2))}px`; box.style.top = `${up > 8 ? up : Math.min(innerHeight - b.height - 8, r.bottom + 10)}px`;
}

// --- the way back ---
// Every page that is left behind is remembered, with how far down it was. With nothing to go back to, a machine
// leads to its room, a room to its wing, and a page to the ship. The bar at the bottom starts afresh.
const trail = [], roots = new Set(['tab', 'close', 'home', 'load', 'new']);
const spot = () => ({ tab: ui.tab, crew: ui.crew, command: ui.command, quest: ui.quest, barter: ui.barter, menu: ui.menu, book: ui.book, chart: ui.chart, stock: ui.stock, atab: ui.atab, sel: ui.sel, space: { ...ui.space }, view: X.view, picks: { ...picks }, at: [$('panel').scrollTop, $('sheet').scrollTop] });
const nameOfSpot = (s) => { const c = s.tab, sub = { crew: s.crew, command: `${s.command}/${s.quest ?? ''}/${s.barter?.id ?? ''}${s.command === 'inventory' ? s.stock : ''}`, menu: `${s.menu}/${s.menu === 'book' ? s.book : ''}`, charts: s.chart, space: `${s.space.sel}/${s.space.moon}` }[c] || ''; return `${c}:${sub}:${s.sel ? s.sel.type + s.sel.id : ''}`; };
function parent() {
  const s = ui.sel; if (ui.tab === 'space') return ui.space.moon != null && ui.space.moon !== '' ? () => ACTIONS.moon('') : ui.space.sel ? () => ACTIONS.body('') : wide.matches ? null : () => ACTIONS.tab('ship');
  if (s && (ui.tab === 'ship' || wide.matches)) { const wing = s.type === 'room' && Object.keys(AREAS).find((k) => AREAS[k].rooms.includes(s.id)), room = s.type === 'equip' ? EQUIP_SPOTS[s.id].room : s.type === 'craft' ? 'hangar' : s.type === 'hand' ? w.hands[s.id].room : null; return room ? () => ACTIONS.room(room) : wing ? () => ACTIONS.wing(wing) : () => select(null); }
  if (ui.tab === 'command' && ui.quest != null) return () => ACTIONS.quest(''); if (ui.tab === 'command' && ui.barter) return () => ACTIONS.trader(''); if (ui.tab === 'menu' || ui.tab === 'alerts') return () => ACTIONS.tab(wide.matches ? 'crew' : 'ship');
  return wide.matches || ui.tab === 'ship' ? null : () => ACTIONS.tab('ship');
}
const backTo = () => (ui.event != null ? shut : trail.length ? () => restore(trail.pop()) : parent());
function restore(s) {
  const { at, view, picks: p, ...rest } = s; Object.assign(ui, rest, { space: { ...s.space }, plan: null, follow: false, order: ui.order }); for (const k in picks) delete picks[k]; Object.assign(picks, p);
  if (s.tab === 'space') { refresh(true); R.resize(); if (X.view !== view && view !== 'cluster') { X.look(view || null); X.fit(); } if (s.space.sel && s.space.sel !== 'list') X.show(s.space.sel, wide.matches ? 0 : X.size().H * 0.28); } else if (s.sel && (s.tab === 'ship' || wide.matches)) look(s.sel);
  queueMicrotask(() => { [$('panel').scrollTop, $('sheet').scrollTop] = at; });
}

// --- short notices: what has been asked for, why it cannot be done, and what is finished ---
let hush = 0;
function toast({ text, short = [], go, bad, good }) {
  const el = $('toast'); el.innerHTML = `${esc(text)}${short.length ? ` <span class="sub">Make more: ${needs(short)}</span>` : ''}${go ? ` ${lead(`project:${go}`, 'Show me')}` : ''}`;
  el.className = `show${bad ? ' bad' : ''}${good ? ' good' : ''}`; clearTimeout(hush); hush = setTimeout(() => { el.className = ''; hush = 0; }, bad ? 5200 : 2800);
}
function nudge() { const b = $('tasks'); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }
// Whatever has finished since the last look is said once.
function tell() {
  if (ui.told?.w !== w) { ui.told = { w, ids: new Set(w.jobs.filter((j) => j.end).map((j) => j.id)) }; return; }
  const fresh = w.jobs.filter((j) => j.end && j.end !== 'dropped' && !ui.told.ids.has(j.id)); if (!fresh.length) return;
  for (const j of fresh) { ui.told.ids.add(j.id); const r = P.ended(w, j); if (conf.news) results.push({ ...r, room: j.room || null, go: `job:${j.id}` }); else toast(r); } nudge();
}
// A command from a button. Anything that comes of it goes on the list, and is said; anything that does not, says why.
function order(name, args) {
  if (name === 'emergency') queueMicrotask(thaw); const no = refused(w, name, args); if (no) return toast({ ...no, bad: true }); const was = new Map(w.jobs.map((j) => [j.id, j.n])); command(w, name, args);
  const j = w.jobs.findLast((x) => !x.end && (!was.has(x.id) || was.get(x.id) !== x.n)); if (j) { toast(P.asked(w, j)); nudge(); }
}
// The list unfolds from its button: to the left, and then down. It goes the same way.
function unfold(open) {
  const el = $('jobs'), b = $('tasks').getBoundingClientRect(); clearTimeout(el.going); ui.jobs = open; hideTip(); if (open) { el.hidden = false; const q = el.getBoundingClientRect(); el.style.setProperty('--t', `${b.top - q.top}px`); el.style.setProperty('--r', `${q.right - b.right}px`); el.style.setProperty('--w', `${b.width}px`); el.style.setProperty('--h', `${b.height}px`); el.className = 'open'; el.scrollTop = 0; queueMicrotask(() => el.querySelector('.back-in')?.focus({ preventScroll: true })); } else if (!el.hidden) { el.className = 'shut'; el.going = setTimeout(() => { el.hidden = true; el.className = ''; }, 330); }
}

const pages = {};
const ACTIONS = {
  back() { const go = backTo(); hideTip(); go?.(); },
  jobs() { unfold(!ui.jobs); }, fold(id) { fold(+id); },
  // The sign in the corner. Pressed again, it goes on to the next one.
  alarm() { const l = majorsNow(); if (!l.length) return; const i = l.findIndex((x) => x.k === ui.shownAlarm), m = ui.flash ? l[0] : l[(i + 1) % l.length]; ui.flash = false; ui.shownAlarm = m.k; if (ui.jobs) unfold(false); ui.event = null; if (m.incident) { ui.tab = 'ship'; ACTIONS.tab('alerts'); } else if (m.event != null) ACTIONS.event(m.event); else select({ type: 'room', id: m.room }, true); }, job(id) { const x = w.jobs.find((j) => j.id === +id); if (!x) return; unfold(false); go(P.goTo(jobState(w, x))); },
  stores() { ui.stores = !ui.stores; }, stock(k) { if (ui.tab !== 'command' || ui.command !== 'inventory') ACTIONS.tab('command/inventory'); ui.stock = k; },
  // To where a thing is made, with that thing already chosen; and to a piece of restoring, wherever it is.
  makeit(k) { ui.once = k; ACTIONS.queue(placeOf(k)); }, project(id) { const p = PROJECTS[id]; if (p.kind === 'annex' || (p.kind === 'wing' && w.sealed.includes(id))) ACTIONS.wing(id); else if (p.kind === 'ancient' || p.kind === 'better') ACTIONS.improve(id); else ACTIONS.tab('command/station'); },
  // The tech tree. Nothing is begun there: it only leads to where that is done.
  tree(id) { if (id && !(ui.tab === 'command' && ui.command === 'tree')) { ACTIONS.tab('command/tree'); forgetTree(); } chooseNode(id); }, treenext() { if (!chooseNext(w)) toast({ text: 'Nothing can be begun at the moment.' }); }, treezoom(k) { zoomTree(+k); },
  // What is being dug up, and where; what has been; and what can be built from it.
  ruins(id) { ACTIONS.body(id); ACTIONS.spacetab('ruins'); }, finds() { select({ type: 'room', id: 'xenoarch' }, true); pick('room', 'finds'); }, improve(id) { select({ type: 'room', id: PROJECTS[id].room }, true); pick('room', 'improve'); refresh(true); const d = $('pj-' + id); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } },
  resolve(s) { const [id, option] = s.split(':'); command(w, 'resolve', { id: +id, option }); release(); thaw(); $('panel').scrollTop = 0; },
  // Something serious takes the whole screen, over the room where it is happening.
  event(id) { if (!id) return shut(); const s = w.scenes.find((x) => x.id === +id); if (!s) return; const on = areaOf(s) || s.room; if (ui.tab !== 'ship' || ui.sel?.id !== on) select({ type: areaOf(s) ? 'wing' : 'room', id: on }, true); hold(); ui.event = s.id; $('panel').scrollTop = 0; },
  answer(rest) { command(w, 'scene', JSON.parse(rest)); shut(); thaw(); $('sheet').scrollTop = 0; },
  tab(k) {
    let sub; [k, sub] = k.split('/'); if (sub) ui[k] = sub; if (k === 'command') ui.quest = ui.dropping = ui.barter = null; hideTip();
    if (k !== 'space') ui.plan = null; if (k === 'alerts' && ui.tab === k) k = wide.matches ? 'crew' : 'ship'; release(); ui.event = null; if (k === 'alerts') { if (openIncident(w)) { hold(); ui.atab = 'major'; } else if (majors(w).length) ui.atab = 'major'; else if (ui.atab === 'major') ui.atab = 'act'; } ui.order = null; ui.tab = wide.matches && k === 'ship' ? 'crew' : k; ui.confirm = false; $('panel').scrollTop = 0; $('sheet').scrollTop = 0; if (wide.matches) select(null); },
  // the star map
  body(id) { const q = ui.space; if (id && id !== 'list' && ui.tab !== 'space') { ui.tab = 'space'; refresh(true); R.resize(); X.look(null); } q.moon = null; if (q.sel !== id) q.tab = 'about'; q.sel = id || null; $('sheet').scrollTop = $('panel').scrollTop = 0; X.draw(w, q.sel, performance.now()); if (id && id !== 'list') { if (X.view && X.view !== 'cluster' && X.view !== id) X.look(X.view && id !== 'ship' && !id.startsWith('craft:') && placeById(id)?.radius ? id : null); X.show(id, wide.matches ? 0 : X.size().H * 0.28); } },
  travel(s) { const i = s.indexOf('/'), k = 'drop' + s.slice(0, i), id = s.slice(i + 1); pick(k, picks[k] === id ? 'no' : id); $('sheet').scrollTop = $('panel').scrollTop = 0; }, tilt() { conf.flat = !conf.flat; keepConf(); X.lean(!conf.flat); },
  star(id) { ACTIONS.spaceview('cluster'); ACTIONS.body(id); },
  spacetab(k) { ui.space.tab = k; ui.space.moon = null; $('sheet').scrollTop = $('panel').scrollTop = 0; }, moontab(k) { ui.space.moons = k; }, moon(n) { ui.space.moon = n || null; if (!n) ui.space.tab = 'moons'; $('sheet').scrollTop = $('panel').scrollTop = 0; if (n && X.view !== ui.space.sel) ACTIONS.spaceview(ui.space.sel); },
  spaceview(id) { if (ui.tab !== 'space') { ui.tab = 'space'; refresh(true); R.resize(); } if (id === 'cluster' || X.view === 'cluster') ui.space.sel = null; X.look(id || null); X.draw(w, null, performance.now()); if (!id) ui.space.moon = null; X.fit(); if (id === 'cluster') return; if (id && ui.space.sel && !wide.matches) X.show(id, X.size().H * 0.28); },
  // Charts have a tab of their own. The one that was last looked at stays up.
  chart(k) { ui.big = null; if (ui.tab !== 'charts') { ACTIONS.tab('charts'); if (wide.matches) select(null); } ui.chart = k || ui.chart; }, shelf(k) { ui.chart = P.firstOn(k); },
  // A tab of any page. `roomtab` goes straight to one tab of a room, and `queue` to where its loops are.
  pick(s, el) { const i = s.indexOf('/'); pick(s.slice(0, i), s.slice(i + 1)); const box = el.closest('#sheet,#panel'); if (box && !s.startsWith('drop') && !el.closest('.inner')) box.scrollTop = 0; },
  roomtab(s) { const [id, k] = s.split('/'); ui.big = null; select({ type: 'room', id }, true); pick('room', k); $('sheet').scrollTop = 0; }, queue(id) { ACTIONS.roomtab(`${id}/queue`); },
  graph(k) { ui.graph = k; }, big(id) { ui.big = id || null; if (id) $('big').scrollTop = 0; queueMicrotask(() => (id ? $('big-close') : $('sheet').querySelector('[data-a^="big:"]'))?.focus({ preventScroll: true })); },
  // Quests. With no number it goes back to the list.
  quest(id) { const p = $('panel'), listed = ui.tab === 'command' && ui.command === 'quests' && ui.quest == null; if (listed) pages.quests = p.scrollTop; if (!(ui.tab === 'command' && ui.command === 'quests')) ACTIONS.tab('command/quests'); ui.quest = id ? +id : null; ui.dropping = null; if (id && w.quests.some((q) => q.id === +id && !q.seen)) command(w, 'quest', { id: +id, act: 'seen' }); if (wide.matches) select(null); queueMicrotask(() => { p.scrollTop = id ? 0 : pages.quests || 0; }); }, questdrop(id) { ui.dropping = id ? +id : null; },
  range(d) { ui.range = +d; },
  // Trade: which ship, and what has been put on each side of the scales.
  trade(id) { ui.tab = 'command'; ui.command = 'trade'; ui.quest = ui.dropping = null; ACTIONS.trader(id); }, // straight to one trader, from its planet
  trader(id) { if (id) { if (!traderBy(w, +id)?.hailed) command(w, 'hail', { id: +id }); ui.barter = { id: +id, want: {}, give: {} }; } else ui.barter = null; $('panel').scrollTop = 0; },
  barter(s) { const m = s.match(/^(want|give):(.+):(-?\d+)$/), l = ui.barter[m[1]], k = m[2], x = traderBy(w, ui.barter.id); if (!x) return; const max = m[1] === 'want' ? stockOf(x, k) : Math.min(takes(x, k), ours(w, k)); l[k] = Math.max(0, Math.min(max, (l[k] || 0) + +m[3])); if (!l[k]) delete l[k]; ui.barter.short = false; },
  barterclear() { ui.barter = { id: ui.barter.id, want: {}, give: {} }; },
  cover() { const b = ui.barter, s = traderBy(w, b.id), g = s && cover(w, s, b.want, b.give); if (g) b.give = g; else b.short = true; },
  advise() { const b = ui.barter, s = traderBy(w, b.id), o = s && advise(w, s); if (o) Object.assign(b, o); else b.none = true; },
  agree() { const b = ui.barter; command(w, 'deal', { id: b.id, want: b.want, give: b.give }); if (Object.keys(b.want).length) ui.barter = null; else ACTIONS.barterclear(); $('panel').scrollTop = 0; }, // after a sale, there may be more to do here,
  // A landing. `land` opens it, and `landed` closes it, with or without the party being left to it.
  land(id) { const c = w.craft[+id]; if (c.flight?.tale) ashore(c); },
  landed(how) { const c = w.craft[ui.land]; if (c?.flight?.tale) { ui.left[c.id] = c.flight.tale.began; if (how !== 'leave') command(w, 'onward', { id: c.id }); } ui.land = null; release(); },
  pack(s) { const [g, n] = s.split(':'), l = ui.plan.gear; if (+n > 0) l.push(g); else if (l.includes(g)) l.splice(l.indexOf(g), 1); },
  atab(k) { ui.atab = k; $('panel').scrollTop = 0; },
  speed(i) { if (ui.land != null) return; ui.speed = +i; ui.held = ui.froze = null; }, crew(id) { select({ type: 'crew', id: +id }, true); }, room(id) { select({ type: 'room', id }, true); }, wing(id) { select({ type: 'wing', id }, true); },
  equip(id) { select({ type: 'equip', id: +id }, true); }, craft(id) { select({ type: 'craft', id: +id }, true); }, hand(id) { select({ type: 'hand', id: +id }, true); },
  // Planning a flight: the craft, then the crew, and only then the star map.
  plan(id) { ui.plan = { craft: +id, who: [], gear: [] }; $('sheet').scrollTop = 0; }, planoff() { ui.plan = null; if (ui.tab === 'space') ACTIONS.body(''); },
  seat(id) { const l = ui.plan.who, i = l.indexOf(+id); if (i < 0) l.push(+id); else l.splice(i, 1); }, crewup() { const p = ui.plan; p.who = suggest(w, p.craft); const t = w.craft[p.craft].type; if (t === 'shuttle') p.gear = autopack(w, { kind: 'expedition', skills: ['Survival', 'Exploration', 'Geology', 'Medicine'] }, t, p.who); },
  proceed() { ui.space.sel = null; ui.space.moon = null; ui.tab = 'space'; refresh(true); R.resize(); X.look(null); X.fit(); if (!wide.matches) X.pan(0, -X.size().H * 0.28); $('sheet').scrollTop = $('panel').scrollTop = 0; },
  send(rest) { const p = ui.plan, id = p.craft; command(w, 'launch', { craft: id, who: p.who, gear: p.gear, ...JSON.parse(rest) }); if (w.craft[id].flight) { ui.plan = null; ACTIONS.body('craft:' + id); } },
  mind(id) { pick('person', 'mind'); select({ type: 'crew', id: +id }, true); },
  close() { select(null); }, follow() { ui.follow = !ui.follow; if (ui.follow && R.cam.z < 24) R.cam.z = 26; },
  sort(k) { ui.sort = k; ui.order = null; }, sift(k) { if (k === 'clear') { ui.sift = {}; ui.order = null; } else ui.sifting = !ui.sifting; }, menu(k) { ui.menu = k; ui.confirm = false; $('panel').scrollTop = 0; },
  // The compendium remembers how far down each list was, for the way back.
  book(k) { const p = $('panel'), go = () => { p.scrollTop = pages[k] || 0; }; if (ui.tab === 'menu' && ui.menu === 'book') pages[ui.book] = p.scrollTop; if (k.includes('/')) pages[k] = 0; ui.event = null; release(); ui.book = k; ui.menu = 'book'; ui.tab = 'menu'; if (wide.matches) select(null); queueMicrotask(go); },
  zoom(k) { const { W, H } = V().size(); if (V().zoomAt(W / 2, H / 2, +k)) turned(); }, fit() { ui.follow = false; V().fit(); },
  step(n) { for (let i = 0; i < +n && alive(w).length; i++) tick(w); }, save() { save(); },
  // The main menu, and the settings.
  home(k) { if (!ui.home) { save(); ui.speed = 0; ui.held = null; hideTip(); } ui.home = k; ui.confirm = false; $('start').scrollTop = 0; },
  load() { if (kept) play(); }, plain() { Object.assign(conf, PLAIN, { light: conf.light }); changed(); },
  new(id) { if (kept && ui.confirm !== id) { ui.confirm = id; return; } w = createWorld((Date.now() % 1e9) | 0, id, conf); kept = true; play(); save(); },
  copy(_, el) { navigator.clipboard?.writeText(serialise(w)).then(() => { el.textContent = 'Copied'; }, () => { el.textContent = 'Copying was blocked'; }); },
  cmd(rest) { const i = rest.indexOf(':'); order(rest.slice(0, i), JSON.parse(rest.slice(i + 1))); }, none() {},
};
// Into the ship, from the main menu: everything on the screen starts afresh.
function play() {
  trail.length = 0; forgetTree(); unfold(false); $('toast').className = '';
  Object.assign(ui, { home: null, stores: false, told: null, confirm: false, speed: PLAY, plan: null, book: '', space: { sel: null, tab: 'about', moons: 'major', moon: null }, sel: null, big: null, follow: false, order: null, alert: null, held: null, event: null, known: new Set(), flash: false, froze: null, shownAlarm: null, news: 0, dire: 0, quest: null, dropping: null, barter: null, land: null, left: {}, tab: wide.matches ? 'crew' : 'ship' });
  ui.command = w.restore ? 'station' : ui.command === 'station' ? 'quests' : ui.command;
  for (const m of majorsNow()) ui.known.add(m.k); // whatever was going on already is known about
  command(w, 'settings', conf); refresh(true); R.resize(); R.home(); X.look(null); X.fit();
}
// A setting has been changed, here or on the main menu. It holds for this voyage and for the next.
function changed() { keepConf(); if (!ui.home) command(w, 'settings', conf); }
function setTo(k, el) {
  conf[k] = k in SLIDERS || k === 'volume' ? +el.value : el.checked; changed(); if (k !== 'light') return;
  try { localStorage.setItem('colony-ship-light', conf.light ? '1' : '0'); localStorage.removeItem('colony-ship-booting'); } catch { return; } save(); location.reload();
}
// A tap on the map opens a sheet under the finger, and the click that follows must not press it.
let downOn = null;
document.addEventListener('click', (e) => {
  if (e.detail && downOn === $('map') && e.target !== downOn) { e.preventDefault(); return; }
  const word = e.target.closest('[data-t]'); if (word) { e.preventDefault(); return showTip(word); }
  if (!e.target.closest('#tip') || e.target.closest('[data-a]')) hideTip();
  const el = e.target.closest('[data-a]'); if (!el) return;
  const s = el.dataset.a, name = s.split(':')[0];
  const spot = held(s, el); go(s, el, true); if (name !== 'copy') refresh(true); spot?.();
});
// A tab within a page, or anything else that changes a part of one, stays under the finger, however much longer or shorter
// whatever is above it has become. Only a whole new page starts at the top.
function held(s, el) {
  const box = el.closest('#panel,#sheet'), name = s.split(':')[0]; if (!box || !(['shelf', 'range', 'graph', 'moontab', 'sort', 'sift', 'cmd'].includes(name) || (name === 'chart' && ui.tab === 'charts') || (name === 'stock' && ui.tab === 'command' && ui.command === 'inventory') || (name === 'pick' && el.closest('.inner')))) return null;
  const top = el.getBoundingClientRect().top, at = box.scrollTop, page = box.id === 'panel' ? ui.tab : JSON.stringify(ui.sel);
  return () => { if (page !== (box.id === 'panel' ? ui.tab : JSON.stringify(ui.sel))) return; const now = (el.id && $(el.id)) || [...box.querySelectorAll('[data-a]')].find((x) => x.dataset.a === s); box.scrollTop = at; if (now && (el.id || name !== 'cmd')) box.scrollTop += now.getBoundingClientRect().top - top; box.held = null; };
}
// Does what a button says, and remembers the page that it was on if that leads to another.
function go(s, el, pressed = false) {
  const i = s.indexOf(':'), name = i < 0 ? s : s.slice(0, i), was = ui.home ? null : spot(); if (pressed && ui.jobs && !['jobs', 'job', 'fold', 'alarm', 'cmd', 'none', 'speed'].includes(name)) unfold(false);
  ACTIONS[name](i < 0 ? '' : s.slice(i + 1), el); if (name === 'back' || name === 'job' || !was) return;
  if (roots.has(name) && !(name === 'tab' && s.includes('/')) || ui.home) trail.length = 0; else if (!['pick', 'range', 'shelf', 'zoom', 'fit', 'spaceview', 'atab', 'travel', 'tilt'].includes(name) && !(name === 'stock' && was.tab === 'command' && was.command === 'inventory') && nameOfSpot(spot()) !== nameOfSpot(was) && (was.tab !== 'ship' || was.sel)) { trail.push(was); if (trail.length > 24) trail.shift(); }
}
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.c) command(w, el.dataset.c, { ...JSON.parse(el.dataset.args), [el.dataset.k]: el.value }); else if (el.dataset.f?.startsWith('set-')) setTo(el.dataset.f.slice(4), el); else if (el.dataset.f?.startsWith('sift-')) { ui.sift = { ...ui.sift, [el.dataset.f.slice(5)]: el.value }; ui.order = null; } else if (el.dataset.f === 'log') ui.filter = el.value; else if (el.dataset.f === 'once') ui.once = el.value; else if (el.dataset.f === 'trip') ui.trip = el.value; else return;
  el.blur(); refresh(true);
});
// Only the results change while somebody is typing: the keyboard does not like its box replaced.
document.addEventListener('input', (e) => { if (e.target.type === 'range') { setTo(e.target.dataset.f.slice(4), e.target); const o = document.querySelector(`label[for="${e.target.id}"] span`), k = +e.target.value; if (e.target.id === 'set-volume') { e.target.style.setProperty('--v', k / LOUDEST * 100); o.textContent = k; return; } e.target.style.setProperty('--v', k * 25); o.textContent = LEVELS[k]; o.className = `lv${k}`; return; } if (e.target.id !== 'bookq') return; ui.q = e.target.value; $('hits').innerHTML = P.bookHits(ui.q, w); });
// Charts can be read off by moving along them, and stay readable while they are being redrawn.
let reading = null;
function read(e) { const el = e.target.closest?.('[data-plot]'); if (reading && (!el || el.dataset.plot !== reading.id)) { const old = document.querySelector(`[data-plot="${reading.id}"]`); if (old) P.readout(old, null); } reading = el ? { id: el.dataset.plot, x: e.clientX } : null; if (el) P.readout(el, e.clientX); }
for (const id of ['panel', 'sheet', 'big']) { for (const t of ['pointermove', 'pointerdown']) $(id).addEventListener(t, read); $(id).addEventListener('pointerleave', () => { if (reading) read({ target: $(id) }); }); }
// The commander's list, put in order by hand: by the grip on the left, with a finger, a mouse or the arrow keys.
$('jobs').addEventListener('pointerdown', (e) => {
  const grip = e.target.closest('.grip'), row = grip?.closest('.job'); if (!row) return; e.preventDefault(); grip.setPointerCapture(e.pointerId); hideTip();
  const rows = [...$('jobs').querySelectorAll('.job.movable')], from = rows.indexOf(row), at = rows.map((r) => { const q = r.getBoundingClientRect(); return { mid: q.top + q.height / 2, h: q.height }; }), y0 = e.clientY; let to = from; row.classList.add('held');
  const move = (m) => { const dy = m.clientY - y0, mid = at[from].mid + dy; to = at.filter((q, i) => i !== from && q.mid < mid).length; row.style.transform = `translateY(${dy}px)`; rows.forEach((r, i) => { if (r !== row) r.style.transform = i > from && i <= to ? `translateY(${-at[from].h - 6}px)` : i < from && i >= to ? `translateY(${at[from].h + 6}px)` : ''; }); };
  const end = (m) => { for (const t of ['pointermove', 'pointerup', 'pointercancel']) grip.removeEventListener(t, t === 'pointermove' ? move : end); for (const r of rows) r.style.transform = ''; row.classList.remove('held'); pressing = false; if (m.type === 'pointerup' && to !== from) { command(w, 'reorder', { id: +row.dataset.id, to: +rows[to].dataset.at }); refresh(true); } };
  grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
});
$('jobs').addEventListener('keydown', (e) => { const row = e.target.closest?.('.grip')?.closest('.job'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!row || !d) return; e.preventDefault(); e.stopPropagation(); const rows = [...$('jobs').querySelectorAll('.job.movable')], to = rows[rows.indexOf(row) + d]; if (!to) return; const k = row.dataset.k; command(w, 'reorder', { id: +row.dataset.id, to: +to.dataset.at }); refresh(true); $('jobs').querySelector(`[data-k="${k}"] .grip`)?.focus(); });
// One line of a task can be slid off the side of the screen, to say that it does not matter.
addEventListener('pointerdown', (e) => {
  const el = e.target.closest?.('[data-strike]'); if (!el || e.target.closest('.off')) return; const x0 = e.clientX; let dx = 0;
  const move = (m) => { dx = m.clientX - x0; if (Math.abs(dx) > 8) { el.classList.add('sliding'); el.style.transform = `translateX(${dx}px)`; el.style.opacity = Math.max(0.2, 1 - Math.abs(dx) / 260); } };
  const end = (m) => { for (const t of ['pointermove', 'pointerup', 'pointercancel']) removeEventListener(t, t === 'pointermove' ? move : end); el.style.transform = el.style.opacity = ''; if (Math.abs(dx) > 8) { const stop = (c) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 80); } el.classList.remove('sliding'); if (m.type === 'pointerup' && Math.abs(dx) > 90) { command(w, 'strike', JSON.parse(el.dataset.strike)); setTimeout(() => refresh(true), 90); } };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});
addEventListener('pointerdown', (e) => { pressing = true; downOn = e.target; }, true);
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => { pressing = false; }, 60), true);
addEventListener('keydown', (e) => {
  if (e.target.matches('[data-t]') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); return showTip(e.target); }
  if (e.target.matches('.lnk') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); return e.target.click(); }
  if (e.target.matches('input')) { if (e.key === 'Escape' || e.key === 'Enter') e.target.blur(); return; }
  if (e.target.matches('select,button,summary') && e.key === ' ') return;
  if (ui.home) { if (e.key === 'Escape') { ACTIONS.home(['story', 'sandbox'].includes(ui.home) ? 'new' : 'menu'); refresh(true); } return; }
  if (ui.land != null) return; // time stays stopped until the party has been seen to
  ui.held = ui.froze = null;
  if (e.key === ' ') { e.preventDefault(); if (ui.speed) { ui.resume = ui.speed; ui.speed = 0; } else ui.speed = ui.resume || PLAY; } else if ('1234'.includes(e.key)) ui.speed = +e.key - 1; else if (e.key === 'Escape') { if (!$('tip').hidden) hideTip(); else if (ui.jobs) unfold(false); else if (ui.big) ui.big = null; else if (ui.event != null) shut(); else if (ui.tab === 'space') ACTIONS.body(''); else select(null); } else return;
  refresh(true);
});

// --- map gestures: drag, pinch, wheel, tap ---
const map = $('map'), ptr = new Map(); let moved = 0, pinch = 0, twist = null, wrung = 0, turning = false;
// The system can be turned about its star, and so can the stars near by: with two fingers, or by dragging with the right button of a mouse.
const turnable = () => ui.tab === 'space' && (!X.view || X.view === 'cluster');
map.addEventListener('contextmenu', (e) => e.preventDefault());
const at = (e) => { const r = map.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
map.addEventListener('pointerdown', (e) => { map.setPointerCapture(e.pointerId); if (!ptr.size) moved = 0; ptr.set(e.pointerId, at(e)); pinch = 0; twist = null; wrung = 0; turning = e.button === 2; if (turning) moved = 99; });
map.addEventListener('pointermove', (e) => {
  const p = ptr.get(e.pointerId); if (!p) return; const q = at(e);
  if (ptr.size === 1) { moved += Math.hypot(q.x - p.x, q.y - p.y); if (turning && turnable()) X.turn((p.x - q.x) * 0.008); else if (moved > 7) { ui.follow = false; V().pan(q.x - p.x, q.y - p.y); } }
  ptr.set(e.pointerId, q);
  if (ptr.size === 2) { moved = 99; const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch && V().zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch)) turned(); pinch = d;
    // A pinch is never quite straight, so a small turn does not count until it is plainly meant.
    const k = Math.atan2(b.y - a.y, b.x - a.x), by = twist == null ? 0 : Math.atan2(Math.sin(k - twist), Math.cos(k - twist)); twist = k; if (Math.abs(wrung) < 0.14) wrung += by; else if (turnable()) X.turn(by); }
});
// Zooming has carried on into the next view.
function turned() { ui.space.sel = ui.space.moon = null; refresh(true); }
function tapSpace(q) {
  const id = X.pick(w, q.x, q.y), here = X.view, s = ui.space;
  if (id?.startsWith('deposit:')) { command(w, 'deposit', { site: here, id: +id.slice(8) }); s.sel = here; s.moon = null; } else if (id === 'people:') { s.sel = here; ACTIONS.spacetab('people'); } else if (here === 'cluster') ACTIONS.body(id || '');
  else if (here && id && id !== here) { s.sel = here; s.moon = id; $('sheet').scrollTop = $('panel').scrollTop = 0; } else if (here) { s.sel = id; s.moon = null; } else ACTIONS.body(id || '');
  if (here && here !== 'cluster' && s.sel && !wide.matches) X.show(here, X.size().H * 0.28);
}
const lift = (e) => { const tap = ptr.size === 1 && moved <= 7 && e.type === 'pointerup', q = at(e); ptr.delete(e.pointerId); pinch = 0; twist = null; if (tap && ui.tab === 'space') tapSpace(q); else if (tap) { trail.length = 0; const sel = R.pick(w, q.x, q.y, alpha, ui.sel), out = !sel && !w.jump && R.beyond(q.x, q.y); if (out) { hideTip(); ACTIONS.body(out); refresh(true); return; } const s = sel?.type === 'room' ? P.hotIn(w, sel.id) : sel?.type === 'wing' && P.hotWing(w, sel.id); select(sel); if (s && s.level === 'red' && !s.result && !s.help && !s.left) { hold(); ui.event = s.id; $('panel').scrollTop = 0; } } if (tap) { hideTip(); refresh(true); } };
map.addEventListener('pointerup', lift); map.addEventListener('pointercancel', lift);
map.addEventListener('wheel', (e) => { e.preventDefault(); const q = at(e); if (V().zoomAt(q.x, q.y, Math.exp(-e.deltaY * 0.0015))) turned(); }, { passive: false });

for (const id of ['panel', 'sheet', 'big']) $(id).addEventListener('scroll', hideTip, { passive: true });
new ResizeObserver(() => R.resize()).observe($('stage'));
wide.addEventListener('change', () => { if (wide.matches && ui.tab === 'ship') ui.tab = 'crew'; refresh(true); });
setInterval(refresh, 700); setInterval(save, 60000);
document.addEventListener('visibilitychange', () => { tune.see(!document.hidden); if (document.hidden) save(); last = performance.now(); });
addEventListener('pagehide', () => { save(); try { localStorage.removeItem('colony-ship-booting'); } catch { /* storage is unavailable */ } });
$('loading')?.remove(); refresh(true); requestAnimationFrame((t) => { last = t; frame(t); });
