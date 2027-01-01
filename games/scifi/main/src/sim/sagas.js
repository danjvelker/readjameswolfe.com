// Long acquaintances: see data/sagas.js. `w.sagas` is { next, list }, and each of the list is
//   { id, step: 'met', 'hailed', 'done' or 'over', at: when the next thing happens, who: a whole person, not aboard yet }
import { SAGAS } from '../data/sagas.js?v=6c415b09ab';
import { SPECIES } from '../data/species.js?v=6c415b09ab';
import { candidate, join, berths, gains } from './hires.js?v=6c415b09ab';
import { teach, openIncident } from './incidents.js?v=6c415b09ab';
import { open as openQuest, guests } from './quests.js?v=6c415b09ab';
import { exalt } from './crew.js?v=6c415b09ab';
import { use } from './systems.js?v=6c415b09ab';
import { RES_NAMES } from '../data/materials.js?v=6c415b09ab';
import { OCCUPATIONS } from '../data/jobs.js?v=6c415b09ab';
import { alive, log, pick, range, think, DAY } from './util.js?v=6c415b09ab';
import { shut } from './map.js?v=6c415b09ab';

export const sagasState = () => ({ sagas: { next: 360 + 5 * DAY, list: [] } });
guests.make = (w, g) => exalt(candidate(w, g.occ, { level: g.rarity === 'legendary' ? 11 : 9, rarity: g.rarity, species: g.species, also: g.also }), g.rarity, g.also);
const row = (id) => SAGAS.find((s) => s.id === id), of = (w, i) => w.sagas.list.find((x) => x.id === i.data.saga);
const fill = (s, x, e) => s.replace(/\{who\}/g, x.who.name).replace(/\{e\}/g, e?.name || '').replace(/\*/g, '');
const said = (cost) => Object.entries(cost || {}).map(([k, n]) => `${n} ${RES_NAMES[k]}`).join(' and ');
const meeting = (n) => { const o = (i) => row(i.data.saga).meet.yes[n], m = (i) => o(i)[3] || {}; return {
  label: (w, i) => fill(o(i)[0], of(w, i)), hint: (w, i) => o(i)[1], when: (w, i) => Object.entries(m(i).cost || {}).every(([k, v]) => w.res[k] >= v), ...(n ? { skills: (w, i) => m(i).skills } : { odds: 1 }),
  act(w, i, ok, e) { const x = of(w, i), c = m(i); for (const k in c.cost || {}) use(w, k, c.cost[k], 'Helping somebody'); x.step = 'met'; x.at = w.t + Math.round(range(w, 5.5, 9) * DAY); for (const p of alive(w)) think(w, p, 'We helped somebody who had nothing', 6, 60); if (e) { x.friend = e.id; } return fill(ok ? o(i)[2] : c.no, x, e); } }; };
teach({
  sagameet: { rest: 0, hours: 20, gone: (w, i) => !of(w, i), title: (w, i) => fill(row(i.data.saga).meet.title, of(w, i)), text: (w, i) => fill(row(i.data.saga).meet.text, of(w, i)),
    options: { give: meeting(0), help: meeting(1),
      no: { label: (w, i) => row(i.data.saga).meet.no[0], hint: (w, i) => row(i.data.saga).meet.no[1], odds: 1, act(w, i) { const x = of(w, i); x.step = 'over'; return fill(row(x.id).meet.no[2], x); } } },
    leave: (w, i) => { const x = of(w, i); x.step = 'over'; return fill(row(x.id).meet.no[2], x); } },
  sagaask: { rest: 0, hours: 48, gone: (w, i) => !of(w, i), title: (w, i) => fill(row(i.data.saga).ask.title, of(w, i)), text: (w, i) => { const x = of(w, i); return `${fill(row(x.id).ask.text, x)} ${SPECIES[x.who.species].name}, ${x.who.age}, level ${x.who.level}, and legendary.`; },
    options: { yes: { label: (w, i) => row(i.data.saga).ask.yes[0], hint: (w, i) => row(i.data.saga).ask.yes[1], odds: 1, when: (w) => berths(w) > 0, act(w, i) { const x = of(w, i), c = join(w, x.who, { room: row(x.id).meet.room, aff: 30, hours: 80 }); x.step = 'over'; if (!c) return 'There is nowhere for anybody else to sleep.'; const f = x.friend != null && w.crew[x.friend]; if (f && f.status !== 'dead') { c.rel[f.id].aff = 60; f.rel[c.id].aff = 55; } delete x.who; for (const p of alive(w)) if (p !== c) think(w, p, 'They came back to us', 10, 90); return fill(row(x.id).ask.yes[2], { who: c }); } },
      later: { label: 'Ask them to come back when there is a bed', hint: 'There is nowhere for anybody else to sleep. They do not mind waiting.', odds: 1, when: (w) => !berths(w), act(w, i) { const x = of(w, i); x.step = 'done'; x.at = w.t + 4 * DAY; return fill('{who} said that there was no hurry, and went to look at something nearby.', x); } },
      no: { label: (w, i) => row(i.data.saga).ask.no[0], hint: (w, i) => row(i.data.saga).ask.no[1], odds: 1, act(w, i) { const x = of(w, i), n = row(x.id).ask.no; x.step = 'over'; gains(w, n[3]); return fill(n[2], x); } } },
    leave: (w, i) => { const x = of(w, i); x.step = 'done'; x.at = w.t + 4 * DAY; return fill('{who} has not liked to press. They will ask again in a few days.', x); } },
});
export function sagasHour(w) {
  const G = w.sagas; if (w.jump || !alive(w).length || openIncident(w)) return; const busy = w.followups.some((f) => f.kind.startsWith('saga')); if (busy) return;
  for (const x of G.list) {
    if (x.step === 'over' || w.t < x.at) continue;
    if (x.step === 'met') { const q = openQuest(w, row(x.id).hail); if (!q) continue; q.name = x.who.name; q.until = w.t + 14 * DAY; x.step = 'hailed'; log(w, 'command', `A hail from ${row(x.id).hail.from.replace(/\*/g, '')}: ${fill(row(x.id).hail.text, x)}`, { room: 'comms', sev: 3, why: 'You have met before. It is under Command, in Quests.' }); return; }
    if (x.step === 'hailed') { if (!w.quests.some((q) => q.kind === 'saga-' + x.id && q.state !== 'done')) x.step = 'over'; continue; } // it was let go
    if (x.step === 'done') { w.followups.push({ kind: 'sagaask', at: w.t, data: { room: row(x.id).meet.room, saga: x.id } }); return; }
  }
  if (w.t < G.next) return; const l = SAGAS.filter((s) => !G.list.some((x) => x.id === s.id) && !shut(s.meet.room) && !(w.t < 360 + 9 * DAY && s.id === 'witch')); G.next = w.t + Math.round(range(w, 9, 16) * DAY); if (!l.length) return;
  const s = pick(w, l), p = s.person, who = candidate(w, p.occ, { level: p.level, rarity: 'legendary', species: p.species, also: p.also });
  // They are as good as people say: at the top of one calling, and at home in four or five more.
  who.fields = [p.occ, ...p.also]; who.fields.forEach((o, i) => OCCUPATIONS[o].skills.slice(0, i ? 3 : 5).forEach((k, n) => { who.skills[k] = Math.min(20, Math.max(who.skills[k], (i ? 12.5 : 17) - n * 0.7 + range(w, 0, 2))); }));
  G.list.push({ id: s.id, step: 'new', at: 1e12, who }); w.followups.push({ kind: 'sagameet', at: w.t, data: { room: s.meet.room, saga: s.id } });
}
