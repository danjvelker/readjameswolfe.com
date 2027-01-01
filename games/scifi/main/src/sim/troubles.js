// Things aboard that somebody could step in on. Each is a scene with a clock on it. There
// are two sorts. Yellow ones are small: ignored, they cost a little goodwill and pass. Red
// ones are rare and serious, and end badly. The commander can send somebody, and the choice
// is of who, and of what kind of person they are; or use rank; or leave it. Nothing here is
// urgent by itself. What does the harm is a habit of never looking: that wears down the
// ship’s standards (`slack`), and everything that is run by people runs a little worse. The
// rows, and the ways, are in data/troubles.js, and what each way means for each trouble is in data/answers.js.
import { TROUBLES, WAYS, SELF, CLOSE } from '../data/troubles.js?v=6c415b09ab';
import { ANSWERS } from '../data/answers.js?v=6c415b09ab';
import { SCENES } from '../data/scenes.js?v=6c415b09ab';
import { STAR_SYSTEM } from '../data/starsystem.js?v=6c415b09ab';
import { ARTIFACTS } from '../data/beliefs.js?v=6c415b09ab';
import { AREAS } from '../data/ship.js?v=6c415b09ab';
import { ROOM, alike, baseOf, shut } from './map.js?v=6c415b09ab';
import { skill } from './crew.js?v=6c415b09ab';
import { isClown } from './clown.js?v=6c415b09ab';
import { use } from './systems.js?v=6c415b09ab';
import { begin } from './activities.js?v=6c415b09ab';
import { precedent } from './strain.js?v=6c415b09ab';
import { wingOf, learned, stage } from './wings.js?v=6c415b09ab';
import { fill, finish, apply, sceneData, sceneTitle, sceneOf } from './scenes.js?v=6c415b09ab';
import { clamp, chance, int, range, pick, weighted, log, think, alive, byId, cap, DAY } from './util.js?v=6c415b09ab';

const POOL = [...TROUBLES, ...SCENES.filter((d) => d.tone === 'risk' || d.tone === 'row')];
export const troublesState = () => ({ yellowAt: 360 + 600, redAt: 360 + 1.8 * DAY, leads: {}, ignored: 0, handled: 0, slack: 0, killer: null });
export const troubles = (w, level = null) => w.scenes.filter((s) => s.hot && !s.result && (!level || s.level === level));
const levelOf = (d) => d.level || 'yellow';
// The wing that a trouble fills, if it is as large as that, and every room that it is in.
export const areaOf = (s) => sceneData(s).area || null;
export const reach = (s) => { const a = sceneData(s).area; return a ? AREAS[a].rooms : [s.room]; };
export const slacken = (w, n) => { w.slack = clamp(w.slack + n, 0, 100); };
const fit = (c) => c.status === 'ok' && c.needs.health > 40;
const mean = (l, f, none = 0) => (l.length ? l.reduce((s, c) => s + f(c), 0) / l.length : none);

// --- casting --------------------------------------------------------------
const ROLE = { cargo: (c) => wingOf(c) === 'cargo', science: learned, out: (c) => wingOf(c) !== 'cargo' && c.dept !== 'command', lay: (c) => (!wingOf(c) || wingOf(c) === 'arcana') && c.dept !== 'command', any: () => true };
const plays = (w, c, role) => (c.young ? false : role === 'killer' ? c.id === w.killer : ROLE[role] ? ROLE[role](c) : c.occ === role || c.dept === role);
const busy = (w, c) => !fit(c) || !c.act || ['sleep', 'patient', 'attend', 'detained', 'intervene', 'sneak', 'whim', 'meltdown'].includes(c.act.kind) || c.act.task?.emergency || c.act.task?.crisis || !!sceneOf(w, c) || c.needs.hunger < 15 || c.needs.thirst < 15 || c.needs.rest < 12;
function cast(w, d, room) {
  const roles = d.trouble ? d.who.filter((r) => r !== 'z') : Array(d.people || 0).fill(d.wing || 'any'), got = []; if (d.foreign) { roles[0] = d.foreign; roles[1] = 'out'; }
  for (const role of roles) {
    const l = alive(w).filter((c) => !busy(w, c) && !got.includes(c) && plays(w, c, role)); if (!l.length) return null;
    // Whoever is there already, or belongs there, is likeliest. So is whoever is coming apart.
    got.push(weighted(w, l, (c) => 1 + (c.room === room ? 5 : 0) + (ROOM[room].dept === c.dept ? 5 : 0) + c.psych.stress / 25 + ((d.tone === 'row' || d.rival) && got[0] ? Math.max(0, -got[0].rel[c.id].aff) / 12 : 0)));
  }
  return got;
}

// --- the director ---------------------------------------------------------
function weather(w) {
  const l = alive(w), m = (f, x = l, none) => mean(x, f, none), nuclear = w.phenomena.filter((p) => p.type === 'nuclear');
  return { stress: m((c) => c.psych.stress), bored: m((c) => c.psych.boredom), loyal: m((c) => c.psych.loyalty), tired: m((c) => c.psych.fatigue), morale: m((c) => c.psych.morale), cook: m((c) => c.psych.stress, l.filter((c) => c.occ === 'cook'), 20), glow: m((c) => Math.max(0, ...nuclear.map((p) => c.awe[p.id] || 0)), l.filter((c) => c.occ === 'reactortech')) };
}
export function troublesStep(w) { // every 5 minutes
  for (const s of w.scenes.filter((x) => x.hot)) carry(w, s);
  // Never more than two small things and one large one, with room between them to sit and watch.
  if (w.t >= w.yellowAt) w.yellowAt = w.t + (troubles(w, 'yellow').length < 2 && open(w, 'yellow') ? int(w, 640, 1200) : 60);
  if (w.t >= w.redAt) w.redAt = w.t + (!troubles(w, 'red').length && open(w, 'red') ? Math.round(range(w, 2.1, 3.8) * (1 - w.slack / 190) * DAY) : 120);
}
// The habits of a ship mend slowly by themselves. So does the crew’s opinion of who is in charge.
export function standardsHour(w) { slacken(w, -0.13); w.authority = clamp(w.authority + (64 - w.slack * 0.45 - w.authority) * 0.008, 0, 100); }
function open(w, level) {
  const m = weather(w), hot = troubles(w), list = [];
  for (const d of POOL) {
    if (levelOf(d) !== level) continue;
    const ago = w.t - (w.sceneSeen[d.id] ?? -1e9); if (ago < 3 * DAY || hot.some((s) => s.kind === d.id) || (d.needsSpecimen && !w.specimens.some((x) => !x.escaped && !x.gone))) continue;
    let k = d.trouble ? d.when?.(w, m) ?? 0.6 : d.tone === 'row' ? 0.25 + m.stress / 200 : 0.3; if (d.wing || d.foreign) k *= w.wings.cargo.pride > 30 ? 2 : 0.4;
    k *= ago < 5 * DAY ? 0.15 : ago < 10 * DAY ? 0.6 : 1; if (w.leads[d.id] > w.t) k = Math.max(k, 0.5) * 7; if (d.area) k *= 1.7; if (k > 0.02) list.push([d, k]);
  }
  for (let tries = 0; tries < 12 && list.length; tries++) {
    const e = weighted(w, list, (x) => x[1]), d = e[0]; list.splice(list.indexOf(e), 1);
    const rooms = (d.rooms[0] === '*' ? ['mess', 'common', 'recreation', 'workshop', 'quartersA', 'quartersB'] : d.rooms).flatMap((r) => (d.area ? [r] : alike(r))).filter((r) => !shut(r) && !w.rooms[r].hazard && !hot.some((s) => s.room === r) && (d.people || d.area || !alive(w).some((c) => c.room === r))); if (!rooms.length) continue;
    const room = pick(w, rooms), who = cast(w, d, room); if (who) return launch(w, d, room, who);
  }
  return null;
}
export function launch(w, d, room, who) {
  w.scenes = w.scenes.filter((s) => s.room !== room || s.hot);
  const sp = d.needsSpecimen ? pick(w, w.specimens.filter((x) => !x.escaped && !x.gone)) : null, v = { n: int(w, 3, 9), w: pick(w, STAR_SYSTEM.bodies).name, x: pick(w, ARTIFACTS) }; if (sp) v.s = sp.name;
  const s = { id: w.nextId++, kind: d.id, room, who: who.map((c) => c.id), v, t: w.t, at: w.t, step: 0, next: 0, result: null, hot: true, level: levelOf(d), opts: [], help: null }; if (sp) s.sp = sp.id;
  delete w.leads[d.id]; w.sceneSeen[d.id] = w.t; w.scenes.push(s); pace(w, s); gather(w, s, true); s.opts = offers(w, s); return s;
}
export const troubleById = (id) => POOL.find((d) => d.id === id);
// A story of any length takes about eight hours to come to an end, and a large one sixteen.
const pace = (w, s) => { s.next = w.t + Math.round(int(w, 440, 600) * (s.level === 'red' ? 1.9 : 1) / sceneData(s).steps.length); };
export const left = (w, s) => { const n = sceneData(s).steps.length; return s.next - w.t + (n - 1 - s.step) * Math.round((s.level === 'red' ? 990 : 520) / n); };
// 0, 1 or 2: how close it is to the end.
export const heat = (s) => { const n = sceneData(s).steps.length; return s.step >= n - 1 ? 2 : s.step >= (n - 1) / 2 ? 1 : 0; };

// People have work to do between one chapter and the next, and come back for it.
function gather(w, s, first) {
  for (const id of s.who) { const c = byId(w, id); if (c.status !== 'ok' || !c.act || ['sleep', 'patient', 'detained', 'sneak'].includes(c.act.kind) || c.act.task?.emergency || c.act.task?.crisis || c.needs.hunger < 20 || c.needs.thirst < 20 || c.needs.rest < 15) continue; send(w, c, s, first ? cap(sceneTitle(w, s)) : `Back to: ${sceneTitle(w, s)}`, 50); }
}
function send(w, c, s, label, mins) { begin(w, c, { kind: 'attend', label, room: s.room, score: 60, payload: { mins, scene: s.id } }); c.mind = { t: w.t, note: 'It could not be left alone', chosen: label, options: [] }; }

function carry(w, s) {
  if (s.result) { if (w.t >= s.next) w.scenes.splice(w.scenes.indexOf(s), 1); return; }
  if (w.rooms[s.room].hazard && !sceneData(s).area) return finish(w, s, 'It was overtaken, by something worse.', 40);
  if (s.who.some((id) => byId(w, id).status === 'dead')) return finish(w, s, 'It will not be finished now.', 40);
  if (s.help) return helping(w, s);
  if (s.opts.some((o) => o.who != null && !free(w, s, byId(w, o.who)))) s.opts = offers(w, s);
  if (w.t < s.next) return;
  if (s.step >= sceneData(s).steps.length - 1) return ignored(w, s);
  s.step++; s.at = w.t; pace(w, s); gather(w, s, false); s.opts = offers(w, s); volunteer(w, s);
}

// --- who could do something about it ---------------------------------------
const free = (w, s, c) => fit(c) && !s.who.includes(c.id) && c.act && !['sleep', 'patient', 'detained', 'attend', 'meltdown', 'sneak'].includes(c.act.kind) && !c.act.task?.emergency && !w.scenes.some((x) => !x.result && (x.help?.who === c.id || (x.hot && x.who.includes(c.id))));
const FITS = { kindness: ['is kind', 'is not kind'], sociability: ['likes people', 'does not like people'], diligence: ['is thorough', 'cuts corners'], caution: ['is careful', 'is not careful'], curiosity: ['cannot leave a question alone', 'is not very curious'], '-obedience': ['has never minded the rules', 'hates to break a rule'], greed: ['loves a deal', 'has no head for a deal'], credulity: ['believes in this sort of thing', 'does not believe a word of it'], obsession: ['is single-minded', 'loses interest'], '-caution': ['is afraid of very little', 'would rather not'], ambition: ['likes to be in charge', 'hates to be in charge'], '-kindness': ['is not soft', 'is too soft for it'], obedience: ['goes by the book', 'has not read the book'] };
export const chanceWord = (p) => (p >= 0.8 ? 'Very likely to work' : p >= 0.62 ? 'Likely to work' : p >= 0.44 ? 'Could go either way' : 'A long shot');

// What can be done about this one: [{ kind, do, skills, cost, n }], n being its place on the list.
const answersTo = (s) => (ANSWERS[s.kind] || []).map((x, n) => ({ ...x, n, y: WAYS[x.kind] }));
export const doing = (w, s, n) => { const x = ANSWERS[s.kind]?.[n]; return x ? fill(w, s, x.do) : 'help'; };
function rate(w, s, x, c) {
  const k = x.kind, y = x.y, names = x.skills || y.skills; if ((y.dept && c.dept !== y.dept) || (k === 'clown' && !isClown(c))) return null;
  const best = names.map((n) => [n, skill(c, n)]).sort((a, b) => b[1] - a[1])[0], neg = y.drive[0] === '-', v = c.drives[neg ? y.drive.slice(1) : y.drive], suits = neg ? 1 - v : v;
  const p = s.who.map((id) => byId(w, id)), pal = p.slice().sort((a, b) => b.rel[c.id].aff - a.rel[c.id].aff)[0], aff = pal ? pal.rel[c.id].aff : 0; let odds, why;
  if (k === 'friend') { if (!pal || aff < 22 || (/\{b\}/.test(x.do) && !/\{a\}/.test(x.do) ? p[1]?.rel[c.id].aff < 22 : p[0]?.rel[c.id].aff < 22)) return null; odds = 0.36 + aff / 180 + best[1] * 0.01; why = `${pal.name} ${pal.rel[c.id].tag === 'partner' ? 'loves them' : aff > 55 ? 'trusts them completely' : 'likes them'}`; }
  // There is no accounting for this.
  else if (k === 'clown') { odds = 0.6 + best[1] * 0.015 + (s.id % 7) * 0.02; why = `${best[0]} ${Math.round(best[1])}, and big shoes`; }
  else { odds = 0.12 + best[1] * 0.031 + (suits - 0.45) * 0.36 + aff / 300; why = `${best[0]} ${Math.round(best[1])}${suits > 0.58 ? `, and ${FITS[y.drive][0]}` : suits < 0.32 ? `, but ${FITS[y.drive][1]}` : ''}`; if (aff < -25) why += `. ${pal.name} cannot stand them`; }
  // The two cultures do not take kindly to being helped.
  if (k !== 'friend' && k !== 'clown' && p[0]) { const own = wingOf(p[0]); if (own && wingOf(c) !== own && stage(w, own)) { odds -= 0.05 * stage(w, own); why += own === 'science' ? '. Not a scientist, which will be mentioned' : '. Not from Cargo, which will be mentioned'; } }
  return { key: k, n: x.n, who: c.id, odds: +clamp(odds, 0.08, 0.95).toFixed(2), why };
}
// Two people for a small matter and three for a large one, each with a different idea, and one way of using rank
// instead. Nobody is put forward for something that they plainly cannot do, unless there is nobody better.
const PLAINLY = 0.27;
function offers(w, s) {
  const d = sceneData(s), red = s.level === 'red', ways = answersTo(s).filter((x) => Object.entries(x.cost || {}).every(([r, n]) => w.res[r] >= n * 2)), team = alive(w).filter((c) => free(w, s, c)), all = [];
  for (const x of ways) for (const c of team) { const o = rate(w, s, x, c); if (o) all.push(o); }
  all.sort((a, b) => b.odds - a.odds); const out = [], most = red ? 3 : 2, take = (ok) => { for (const o of all) if (out.length < most && !WAYS[o.key].harsh && o.key !== 'clown' && ok(o) && !out.some((x) => x.n === o.n || x.who === o.who)) out.push(o); };
  take((o) => o.odds >= PLAINLY); if (!out.length) take(() => true);
  // Now and then, somebody suggests sending the janitor.
  const clown = s.id % 2 === 0 && all.find((o) => o.key === 'clown' && !out.some((x) => x.who === o.who)); if (clown) { if (out.length >= most) out.pop(); out.push(clown); }
  // Somebody learned has a view on this, and no training in it at all.
  const job = ways.find((x) => x.kind === 'fix'); if (w.wings.science.pride > 24 && s.id % 3 === 0 && job && !clown) { const c = team.filter((x) => learned(x) && !out.some((o) => o.who === x.id) && skill(x, (job.skills || job.y.skills)[0]) < 5).sort((a, b) => b.drives.ambition - a.drives.ambition)[0]; if (c) { if (out.length >= most) out.pop(); out.push({ key: 'fix', n: job.n, who: c.id, odds: 0.22, why: 'Has offered. By their own account, it cannot fail', sure: true }); } }
  const badge = (red || s.id % 3 === 1) && all.find((o) => WAYS[o.key].harsh && !out.some((x) => x.who === o.who)), pair = d.tone === 'row' && s.who.length === 2;
  if (badge) out.push(badge); else if (red) out.push(d.people ? { key: 'seal', label: 'Clear everyone out and lock it', why: 'It will stop there. Costs 9 authority, and nothing is learned from it.' } : { key: 'seal', label: 'Seal it off', why: 'It will stop there, with some damage. Costs 9 authority.' });
  else if (pair && s.id % 2) { const k = s.id % 4 === 1 ? 'first' : 'second', c = byId(w, s.who[k === 'first' ? 0 : 1]), o = byId(w, s.who[k === 'first' ? 1 : 0]); out.push({ key: k, label: `Say that ${c.name} is right`, why: `${o.name} will not forget it.` }); } else out.push(d.people ? { key: 'stop', label: d.people > 1 ? 'Order everybody back to work' : `Order ${byId(w, s.who[0]).name} back to work`, why: 'It will stop. Nobody will be grateful. Costs 3 authority.' } : { key: 'stop', label: 'Shut the room for the day', why: 'It will get no worse. Costs 3 authority.' });
  return out;
}
const said = (cost) => Object.entries(cost).map(([r, n]) => `${n} ${{ medical: 'medicine', parts: 'spare parts' }[r] || r}`).join(', ');
export const troubleOptions = (w, s) => (s.result || s.help ? [] : [...s.opts, ...(s.left ? [] : [{ key: 'leave', label: 'Leave them to it', why: s.level === 'red' ? 'It will end badly.' : 'It will pass.' }])].map((o) => {
  const c = o.who != null && byId(w, o.who), y = WAYS[o.key]; if (!c) return { key: o.key, label: o.label, act: o.label, hint: o.why, why: o.why };
  const x = ANSWERS[s.kind][o.n], cost = x.cost ? ` Uses ${said(x.cost)}.` : '', act = fill(w, s, x.do);
  return { key: `${o.n}/${o.who}`, who: o.who, label: `Send ${c.name} to ${act}`, act: cap(act), odds: o.sure ? 1 : o.odds, word: o.sure ? 'Certain to work' : chanceWord(o.odds), why: `${o.why}.${cost}${y.harsh ? ' People will notice.' : ''}`, hint: `${o.sure ? 'Certain to work' : chanceWord(o.odds)}. ${o.why}.${cost}` };
}));

// --- stepping in ----------------------------------------------------------
export function interveneTrouble(w, s, key) {
  if (s.result || s.help) return; if (key === 'leave') { s.left = true; return; } const o = s.opts.find((x) => (x.who == null ? x.key : `${x.n}/${x.who}`) === key); if (!o) return;
  const p = s.who.map((x) => byId(w, x)), [a, b] = p;
  if (key === 'stop' || key === 'seal') {
    for (const c of p) { think(w, c, 'Told to stop', -5, 30); c.psych.loyalty = clamp(c.psych.loyalty - 2, 0, 100); c.psych.stress = clamp(c.psych.stress + 3, 0, 100); }
    s.said = key; settle(w, s, 0.25, key === 'seal' ? -9 : -3); if (key === 'seal') { const bad = sceneData(s).bad; if (bad?.[1]) apply(w, s, soften(bad[1], 0.3)); }
    return finish(w, s, key === 'seal' ? 'Everybody was sent out, and the doors were locked until it was over. It is over. Something in there will need a mop.' : p.length ? 'You ordered it stopped, and it stopped. Everybody involved is now being very correct with you.' : 'The room was shut for the day, with a notice on the door. Somebody has corrected the spelling, but nobody has gone past it.', 90);
  }
  if (key === 'first' || key === 'second') {
    const [win, lose] = key === 'first' ? [a, b] : [b, a]; think(w, win, 'The commander took my side', 8, 48); think(w, lose, 'The commander took their side', -10, 72); win.psych.loyalty = clamp(win.psych.loyalty + 5, 0, 100); lose.psych.loyalty = clamp(lose.psych.loyalty - 6, 0, 100); lose.rel[win.id].aff = clamp(lose.rel[win.id].aff - 10, -100, 100);
    s.said = `${win.name} is right`; settle(w, s, 0.6, 1); return finish(w, s, `You said that ${win.name} was right. It is over. ${win.name} has been insufferable since, and ${lose.name} has said nothing, several times.`, 90);
  }
  const c = byId(w, o.who); s.said = `${c.name} should ${doing(w, s, o.n)}`; dispatch(w, s, c, o, false);
}
function dispatch(w, s, c, o, self) { const cost = ANSWERS[s.kind][o.n].cost || {}; for (const r in cost) use(w, r, cost[r]); s.help = { who: c.id, way: o.key, n: o.n, odds: o.odds, t: w.t, at: null, self }; send(w, c, s, `Off to ${doing(w, s, o.n)}`, 40); c.mind.note = self ? 'Nobody else was going to' : 'You asked them to'; }
function helping(w, s) {
  const h = s.help, c = byId(w, h.who);
  if (!fit(c) || w.t - h.t > 240) { s.help = null; s.next = Math.max(s.next, w.t + 60); s.opts = offers(w, s); log(w, 'command', `${c.name} never got there. “${sceneTitle(w, s)}” still needs somebody.`, { chars: [c.id], room: s.room, sev: 2, mine: !h.self }); return; }
  if (c.act?.kind !== 'attend' && !c.act?.task?.emergency) { if (c.act?.kind !== 'sleep' || w.t - h.t < 60) send(w, c, s, `Off to ${doing(w, s, h.n)}`, 40); return; }
  if (c.room !== s.room || c.act.phase !== 'do') return;
  if (h.at == null) { h.at = w.t; s.at = w.t; return; } if (w.t - h.at < (sceneData(s).area ? 44 : s.level === 'red' ? 28 : 16)) return;
  outcome(w, s, c, h, chance(w, h.odds));
}
// Good or bad, an attempt changes the course of things. Only its size is in doubt.
function outcome(w, s, c, h, ok) {
  const d = sceneData(s), y = WAYS[h.way], p = s.who.map((id) => byId(w, id)), said = pick(w, ok ? y.ok : y.no).replaceAll('{e}', c.name), fair = d.mend || (d.ends.find((e) => e[3] === 'good') || d.ends.find((e) => e[3] !== 'bad')).slice(1, 3);
  for (const x of p) { const r = x.rel[c.id], q = c.rel[x.id]; r.aff = clamp(r.aff + (y.harsh ? -14 : ok ? 12 : -2), -100, 100); q.aff = clamp(q.aff + (ok ? 6 : -1), -100, 100); r.fam = Math.min(100, r.fam + 8); }
  if (y.harsh) { precedent(w, 'harsh', 'guard', 'Security was sent in to settle an argument.', 1.2, 8); for (const x of p) think(w, x, 'Security came for us', -9, 60); }
  if (ok) {
    for (const x of p) x.needs.fulfillment = clamp(x.needs.fulfillment + 10, 0, 100);
    if (fair[1]) apply(w, s, fair[1]); think(w, c, 'I made a difference today', 10, 60); c.psych.boredom = clamp(c.psych.boredom - 25, 0, 100); c.needs.fulfillment = clamp(c.needs.fulfillment + 15, 0, 100);
    settle(w, s, (h.self ? 0.6 : 1) * (d.area ? 1.6 : 1), (h.self ? 0.2 : 1) * (s.level === 'red' ? 9 : 4)); finish(w, s, `${said} ${fill(w, s, fair[0])}`, 90); s.ended = 'good';
  } else {
    c.psych.stress = clamp(c.psych.stress + 5, 0, 100); think(w, c, 'I tried to help', -3, 24); w.rooms[s.room].dirt = clamp(w.rooms[s.room].dirt + 10, 0, 100);
    if (h.self && learned(c) && h.way === 'fix' && h.odds < 0.3) { finish(w, s, `${said} ${c.name} was never asked, and was not qualified.`, 90); s.ended = 'bad'; return ruin(w, s, 0.6); }
    settle(w, s, h.self ? 0.35 : 0.65, h.self ? 0 : s.level === 'red' ? 6 : 2.5); finish(w, s, `${said} It did not go well, but it did break the spell. Whatever was going to happen here is not going to happen now.`, 90); s.ended = 'so';
  }
  w.handled++; log(w, 'command', s.result, { chars: [c.id, ...s.who], room: s.room, sev: s.level === 'red' ? 3 : 1, mine: !h.self, why: `${h.self ? `${c.name} stepped in without being asked` : `You sent ${c.name} to ${doing(w, s, h.n)}`}: ${sceneTitle(w, s)}.` });
  if (c.act?.kind === 'attend') c.act.left = Math.min(c.act.left, 6); for (const x of p) if (x.act?.kind === 'attend') x.act.left = Math.min(x.act.left, 10);
}
// The large correction: everybody sees that things get dealt with, and whatever is in the
// worst repair gets some of the attention that was going into the trouble.
function settle(w, s, k, authority) {
  w.authority = clamp(w.authority + authority, 0, 100); slacken(w, (s.level === 'red' ? -12 : -5) * k);
  for (const id of s.who) { const c = byId(w, id); c.psych.stress = clamp(c.psych.stress - 14 * k, 0, 100); c.psych.boredom = clamp(c.psych.boredom - 14 * k, 0, 100); }
  for (const c of alive(w)) { c.psych.stress = clamp(c.psych.stress - 0.9 * k, 0, 100); c.psych.loyalty = clamp(c.psych.loyalty + 0.25 * k, 0, 100); if (k > 0.5) think(w, c, 'Things get dealt with here', 3, 24); }
  const weak = [['hull', w.hull], ['wards', w.wards], ['stability', w.reactor.stability], ['water', w.attention.water]].sort((a, b) => a[1] - b[1])[0][0], n = 9 * k;
  if (weak === 'hull') w.hull = Math.min(100, w.hull + n); else if (weak === 'wards') w.wards = Math.min(100, w.wards + n); else if (weak === 'stability') { w.reactor.stability = Math.min(100, w.reactor.stability + n); w.reactor.attention = Math.min(100, w.reactor.attention + n); } else w.attention.water = Math.min(100, w.attention.water + n);
  const tired = w.equip.filter((e) => !e.broken && e.cond < 60).sort((a, b) => a.cond - b.cond).slice(0, Math.round(3 * k)); for (const e of tired) e.cond = Math.min(100, e.cond + 22);
}

// Some people cannot walk past. A few of them should.
function volunteer(w, s) {
  if (s.step < 2 || s.help || !chance(w, s.level === 'red' ? 0.2 : 0.14)) return; const l = s.opts.filter((o) => o.who != null && !WAYS[o.key].harsh); if (!l.length) return;
  const o = weighted(w, l, (x) => (x.sure ? 1.4 : byId(w, x.who).drives.kindness + byId(w, x.who).drives.diligence)), c = byId(w, o.who); dispatch(w, s, c, o, true);
  log(w, 'social', o.sure ? `${c.name} has decided to deal with “${sceneTitle(w, s)}” personally, on the strength of an unrelated degree.` : `Nobody was sent, so ${c.name} has gone to ${doing(w, s, o.n)}.`, { chars: [c.id], room: s.room, sev: 2, why: o.why });
}

// --- nobody came ------------------------------------------------------------
// What a small trouble can do: the same thing, but less of it, and never anything lasting.
const PLAIN = ['fun', 'stress', 'rest', 'fulfil', 'loyal', 'aff', 'dirt', 'wear', 'grow', 'hull', 'reactor', 'heat', 'pride', 'oxygen', 'authority', 'ship', 'crew', 'sick', 'feud', 'craft', 'conv', 'point'];
export function soften(f, k) {
  const o = {}; for (const n in f) {
    if (n === 'res' || n === 'hoard') o[n] = Object.fromEntries(Object.entries(f[n]).map(([r, v]) => [r, Math.round(v * k)])); else if (PLAIN.includes(n)) o[n] = ['sick', 'feud', 'point'].includes(n) ? Math.round(f[n] * k) : f[n] * k;
    else if (n === 'hurt' || n === 'hurtB') o[n] = Math.min(9, f[n] * k); else if (n === 'gloom') o[n] = [f[n][0], f[n][1] * k, f[n][2] * 0.6]; else if (n === 'attn') o[n] = [f[n][0], f[n][1] * k]; else if (n === 'mood' || n === 'moodB' || n === 'log') o[n] = f[n]; else if (n === 'low') o[n] = [f[n][0], Math.min(10, f[n][1] * k)];
  }
  return o;
}
function ignored(w, s) {
  const d = sceneData(s), red = s.level === 'red'; let text, fx;
  if (d.trouble) [text, fx] = d.bad; else { const bad = d.ends.find((e) => e[3] === 'bad'), fair = d.ends.filter((e) => e[3] !== 'bad'); if (d.tone === 'row') { text = pick(w, SELF); fx = { aff: -10, stress: 3 }; } else if (chance(w, 0.5) || !bad) { const e = pick(w, fair); text = e[1]; fx = e[2] || {}; } else { text = pick(w, CLOSE); fx = bad[2] || {}; } }
  finish(w, s, fill(w, s, text), red ? 200 : 90); s.ended = 'bad'; apply(w, s, red ? fx : soften(fx, 0.35)); ruin(w, s, red ? 1.5 : 0.25); slacken(w, red ? 12 : 5);
  if (d.leads) { const n = troubleById(d.leads); if (red || levelOf(n) === 'yellow') w.leads[d.leads] = w.t + 6 * DAY; if (red && levelOf(n) === 'red') w.redAt = Math.min(w.redAt, w.t + int(w, 700, 1500)); }
  if (s.who.length === 2 && d.tone === 'row') { // friends take sides
    const [a, b] = s.who.map((id) => byId(w, id)), n = red ? 9 : 3; for (const c of alive(w)) for (const [x, y] of [[a, b], [b, a]]) if (c !== x && c !== y && c.rel[x.id].aff > 22) c.rel[y.id].aff = clamp(c.rel[y.id].aff - n, -100, 100);
  }
  log(w, 'odd', s.result, { chars: red ? s.who : s.who.slice(0, 2), room: s.room, sev: red ? 3 : 1, why: `“${sceneTitle(w, s)}” went on for ${Math.round((s.at - s.t) / 60)} hours, and nobody was sent.` });
}
function ruin(w, s, k) {
  w.ignored++; w.authority = clamp(w.authority - 4.5 * k, 0, 100);
  for (const c of alive(w)) { c.psych.stress = clamp(c.psych.stress + 1.2 * k, 0, 100); c.psych.loyalty = clamp(c.psych.loyalty - 0.35 * k, 0, 100); }
}

// Whatever was going on when a voyage from before 0.28 was put away: the choices are looked at again.
export function troublesOn(w) { for (const s of w.scenes) if (s.hot && !s.result) { if (s.help && s.help.n == null) s.help = null; if (!s.help && s.opts.some((o) => o.who != null && o.n == null)) s.opts = offers(w, s); } }
