// The janitors. They clean, and they are clowns, and they do not see why it should be one at a time. They
// make for whoever looks saddest, and for whoever is busiest, and it goes down very differently.
import { DOING, LIFTED, NARKED, PRANKS } from '../data/clowning.js?v=6c415b09ab';
import { ROOM, EQUIP_SPOTS, shut } from './map.js?v=6c415b09ab';
import { EQUIPMENT } from '../data/equipment.js?v=6c415b09ab';
import { skill, gainXp } from './crew.js?v=6c415b09ab';
import { clamp, chance, pick, weighted, log, show, think, alive } from './util.js?v=6c415b09ab';

export const isClown = (c) => c.occ === 'custodian' && !c.fake;
const awake = (o) => o.status === 'ok' && o.room && o.act && o.act.kind !== 'sleep';
const glum = (o) => o.psych.morale < 45 || o.psych.stress > 55;
const crowd = (w, c, room) => alive(w).filter((o) => o !== c && o.room === room && awake(o));
// Where to go and be a nuisance: { room, sad, n }, or null if everybody is in bed.
export function stageFor(w, c, only = null) {
  const l = {}; for (const o of alive(w)) if (o !== c && awake(o) && !shut(o.room) && !w.rooms[o.room].hazard && (!only || o.room === only)) { const x = (l[o.room] ||= { room: o.room, sad: 0, n: 0 }); x.n++; if (glum(o)) x.sad++; }
  const all = Object.values(l); return all.length ? weighted(w, all, (x) => 1 + x.n + x.sad * 3) : null;
}
export const patter = (w) => pick(w, DOING);

const DO = {
  slip(w, c, b) { b.needs.health = Math.max(20, b.needs.health - 2); think(w, b, 'There was a banana skin', -3, 10); }, pie(w, c, b) { b.needs.hygiene = Math.max(0, b.needs.hygiene - 30); b.needs.hunger = Math.min(100, b.needs.hunger + 4); think(w, b, 'Custard. Everywhere', b.drives.stoicism > 0.5 ? 4 : -4, 12); },
  horn(w, c, b, l) { for (const o of l) o.psych.stress = clamp(o.psych.stress + 3, 0, 100); }, face(w, c) { const e = machine(w, c.room); if (e) e.cond = Math.min(100, e.cond + 9); }, soap(w, c) { w.rooms[c.room].dirt = 0; },
  parade(w, c, b, l) { for (const o of l) { o.needs.recreation = Math.min(100, o.needs.recreation + 15); think(w, o, 'There was a parade', 5, 16); } }, cushion(w, c, b, l) { for (const o of l) { o.psych.stress = clamp(o.psych.stress - 8, 0, 100); think(w, o, 'The cushion', 5, 24); } },
  button(w) { w.reactor.stability = Math.max(20, w.reactor.stability - 4); }, duck(w, c, b) { think(w, b, 'There is a duck in it', b.drives.stoicism > 0.45 ? 4 : -4, 20); },
  seed(w, c) { for (const s of ROOM[c.room].equip) if (s.type === 'tray') w.equip[s.id].health = Math.min(100, w.equip[s.id].health + 8); },
};
const machine = (w, room) => { const l = (ROOM[room]?.equip || []).filter((s) => EQUIPMENT[s.type].machine && !w.equip[s.id].broken && !w.equip[s.id].off); return l.length ? w.equip[pick(w, l).id] : null; };

// One turn. `aside` is something done over the top of a mop, which is quicker and does less.
export function perform(w, c, aside = false) {
  const l = crowd(w, c, c.room); gainXp(c, 'Performance', 12); if (!l.length) return; const good = skill(c, 'Performance'), say = (t, b) => t.replace(/\{a\}/g, c.name).replace(/\{b\}/g, b.name), k = aside ? 0.5 : 1; let up = null, cross = null;
  for (const o of l) {
    const busy = o.act.kind === 'work', sad = glum(o);
    if (busy && !(sad && chance(w, 0.6)) && chance(w, 0.62 - o.drives.sociability * 0.35 - good * 0.01)) { think(w, o, 'The janitor will not leave me alone', -3 * k, 8); o.psych.stress = clamp(o.psych.stress + 2.5 * k, 0, 100); o.act.left += 4 * k; o.rel[c.id].aff = clamp(o.rel[c.id].aff - 1.5 * k, -100, 100); cross = o; continue; }
    if (!chance(w, 0.5 + good * 0.03)) continue;
    think(w, o, 'The janitor made me laugh', (sad ? 8 : 5) * k, 18); o.psych.stress = clamp(o.psych.stress - (sad ? 10 : 5) * k, 0, 100); o.psych.boredom = clamp(o.psych.boredom - 14 * k, 0, 100); o.needs.recreation = Math.min(100, o.needs.recreation + 12 * k); o.needs.social = Math.min(100, o.needs.social + 8 * k); o.rel[c.id].aff = clamp(o.rel[c.id].aff + 2 * k, -100, 100); o.rel[c.id].fam += 2; if (sad || !up) up = o;
  }
  c.needs.fulfillment = Math.min(100, c.needs.fulfillment + (up ? 6 : 1)); c.needs.social = Math.min(100, c.needs.social + 6);
  const tag = (b) => ({ chars: [c.id, b.id], room: c.room });
  if (!aside && chance(w, 0.2 + c.drives.impulse * 0.15)) { const p = pick(w, PRANKS.filter((x) => !x.in || x.in.includes(c.room))), b = pick(w, l); DO[p.does](w, c, b, l); show(w, 'cheer', c.room, { who: c.id }); return log(w, 'social', say(p.text, b), { ...tag(b), sev: 2, key: 'prank' + p.does, cool: 2 * 1440, why: 'The janitor has a floor to clean, and an audience to think of.' }); }
  if (up && glum(up)) log(w, 'social', say(pick(w, LIFTED), up), { ...tag(up), key: 'lift' + up.id, cool: 1440, why: `${up.name} was not having a good day. It is better than it was.` });
  else if (cross) log(w, 'social', say(pick(w, NARKED), cross), { ...tag(cross), key: 'nark' + c.id, cool: 900, why: `${cross.name} was trying to work.` });
}
