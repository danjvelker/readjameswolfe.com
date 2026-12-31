// Conversation is the engine of society: friendships, feuds, romance, gossip and
// contagion of belief all pass through it. People talk to whoever is in the room.
import { TEMPER } from '../data/festivals.js?v=70777495eb';
import { SPECIES, wariness } from '../data/species.js?v=70777495eb';
import { INTERESTS } from '../data/interests.js?v=70777495eb';
import { skill } from './crew.js?v=70777495eb';
import { converse, spreadGrievance } from './beliefs.js?v=70777495eb';
import { movementOf, fx } from './decide.js?v=70777495eb';
import { expose } from './phenomena.js?v=70777495eb';
import { hurt } from './systems.js?v=70777495eb';
import { recordViolation } from './security.js?v=70777495eb';
import { raise } from './incidents.js?v=70777495eb';
import { learned, stage, snub } from './wings.js?v=70777495eb';
import { clamp, rnd, chance, gauss, weighted, int, log, think, remember, alive, pick } from './util.js?v=70777495eb';

const CHATTY = { eat: 1.6, lunch: 1.7, attend: 1, party: 2.6, mingle: 2.4, relax: 1.8, visit: 3, hobby: 0.8, work: 0.55, patient: 0.6, gaze: 0.6, ritual: 0.7, wander: 1.2, drink: 1, detained: 0.4, preach: 1, clown: 3, assist: 1.3 };
const spark = (a, b) => ((a.id * 31 + b.id * 31 + a.id * b.id * 7) % 10) / 10 + (SPECIES[a.species].charm || 0) + (SPECIES[b.species].charm || 0); // fixed, symmetric chemistry

export function compatibility(a, b) {
  let s = 4.5;
  for (const i of a.interests) if (b.interests.some((j) => j.id === i.id)) s += 5;
  s += b.drives.kindness * 5 - a.drives.suspicion * 4 - b.drives.greed * 2;
  s -= Math.abs(a.drives.diligence - b.drives.diligence) * 7 + Math.abs(a.drives.obedience - b.drives.obedience) * 4;
  // People are a little easier with their own kind, and guarded with some others. Both wear off:
  // after enough conversations it is only the person that matters.
  s += kinship(a, b);
  return s + (skill(b, 'Empathy') + skill(b, 'Etiquette')) * 0.08;
}

export function kinship(a, b) {
  const fresh = 1 - Math.min(80, a.rel[b.id].fam) / 100;
  return a.species === b.species ? 1.2 + 1.8 * fresh : -7 * wariness(a.species, b.species) * fresh * (0.5 + a.drives.suspicion - a.drives.kindness * 0.4);
}

export function socialMinute(w) {
  const rooms = {};
  for (const c of w.crew) {
    if (c.talk && c.talk.until <= w.t) c.talk = null;
    if (c.status === 'dead' || !c.room || c.act?.phase !== 'do' || !CHATTY[c.act.kind]) continue;
    (rooms[c.room] ||= []).push(c);
  }
  for (const id in rooms) {
    const here = rooms[id]; if (here.length < 2) continue;
    for (const a of here) {
      if (a.talk || !a.act) continue; // a fight earlier this minute may have killed or removed them
      if (rnd(w) > (0.004 + 0.03 * a.drives.sociability + (a.needs.social < 40 ? 0.015 : 0)) * CHATTY[a.act.kind] * (a.occ === 'custodian' && a.act.kind === 'work' ? 2.4 : 1)) continue;
      const free = here.filter((b) => b !== a && !b.talk && b.act); if (!free.length) continue;
      talk(w, a, weighted(w, free, (b) => 12 + a.rel[b.id].fam * 0.4 + a.rel[b.id].aff * 0.4 + (a.species === b.species ? 7 : -5 * wariness(a.species, b.species)) + (a.act.target === b.id ? 60 : 0)));
    }
  }
}

function talk(w, a, b) {
  const ra = a.rel[b.id], rb = b.rel[a.id], until = w.t + int(w, 5, 14), m = movementOf(w, a), phen = Object.keys(a.awe).some((k) => a.awe[k] > 40);
  const topics = [['small talk', 3], ['shared interests', 1.5 + a.interests.length], ['gossip', 1 + a.drives.sociability * 2], ['complaints', Math.max(0, 55 - a.psych.morale) * 0.12], ['belief', m ? (a.conv[m.id] / 100) * (fx(m, 'secret') ? 1.5 : 4) + (fx(m, 'preach') ? 2 : 0) : phen ? 2 : 0], ['flirtation', !a.young && !b.young && ra.aff > 28 && ra.fam > 25 && spark(a, b) > 0.55 && !partnerOf(a, b) ? 2.5 * (1 + (SPECIES[a.species].charm || 0) * 2) : 0]];
  const topic = weighted(w, topics, (t) => t[1])[0];
  a.talk = { with: b.id, topic, until }; b.talk = { with: a.id, topic, until };
  a.stats.conversations++; b.stats.conversations++;
  for (const [x, r] of [[a, ra], [b, rb]]) { r.fam = Math.min(100, r.fam + 1.6); x.needs.social = Math.min(100, x.needs.social + 7); }
  let da = gauss(w) * 3 + compatibility(a, b) * 0.28 - a.psych.stress * 0.018, db = gauss(w) * 3 + compatibility(b, a) * 0.28 - b.psych.stress * 0.018;

  if (topic === 'shared interests') {
    const i = pick(w, a.interests), j = b.interests.find((x) => x.id === i.id);
    if (j) { da += 2.5; db += 2.5; j.level = Math.min(100, j.level + 1); } else if (i.obsessed) { db -= 2.2; if (chance(w, 0.06)) { b.interests.push({ id: i.id, level: 25, obsessed: false }); if (b.interests.length > 5) b.interests.splice(b.interests.indexOf(b.interests.filter((x) => !x.obsessed).sort((x, y) => x.level - y.level)[0]), 1); log(w, 'social', `${a.name} has talked ${b.name} into taking up ${INTERESTS[i.id].label.toLowerCase()}.`, { chars: [a.id, b.id], room: a.room, why: 'Obsession is contagious at close range.' }); } }
  } else if (topic === 'gossip') {
    const o = pick(w, alive(w)); if (o !== a && o !== b) { const v = a.rel[o.id].aff; b.rel[o.id].aff = clamp(b.rel[o.id].aff + v * 0.04 * (1 - b.drives.suspicion * 0.6), -100, 100); if (Math.sign(v) === Math.sign(b.rel[o.id].aff) && Math.abs(v) > 15) { da += 1; db += 1; } }
  } else if (topic === 'belief') {
    const r = converse(w, a, b, m); da += r; db += r;
    if (!m) { const k = Object.keys(a.awe).sort((x, y) => a.awe[y] - a.awe[x])[0]; const p = w.phenomena.find((x) => x.id == k); if (p) expose(w, b, p, 8, `${a.name} would not stop talking about it`); }
  } else if (topic === 'complaints') { spreadGrievance(w, a, b); b.psych.morale = Math.max(0, b.psych.morale - 0.6); } else if (topic === 'flirtation') flirt(w, a, b, ra, rb);

  if (m) for (const o of w.movements) if (o !== m && !o.ended && (b.conv[o.id] || 0) > 40) { da -= 2; db -= 2; } // rival faiths grate
  ra.aff = clamp(ra.aff + da, -100, 100); rb.aff = clamp(rb.aff + db, -100, 100);
  if (da + db < -6 && ra.aff < 0) quarrel(w, a, b, topic);
  const high = learned(a) !== learned(b) && (learned(a) ? a : b); // scientists, and everybody else
  if (high && stage(w, 'science')) { const o = high === a ? b : a, r = high.rel[o.id]; if (r.tag !== 'partner' && r.aff < 45 && chance(w, 0.07 * stage(w, 'science') * (0.6 + high.drives.ambition))) { snub(w, high, o); o.rel[high.id].aff = clamp(o.rel[high.id].aff - 7, -100, 100); } }
  retag(w, a, b);
}
const partnerOf = (a, except) => Object.keys(a.rel).some((k) => a.rel[k].tag === 'partner' && +k !== except?.id);

function flirt(w, a, b, ra, rb) {
  const ok = rb.aff > 20 && !partnerOf(b, a) && spark(a, b) > 0.55;
  if (!ok) { rb.aff -= 2; if (chance(w, 0.3)) think(w, a, 'Gently rebuffed', -5, 18); return; }
  ra.rom = Math.min(100, ra.rom + 9); rb.rom = Math.min(100, rb.rom + 8);
  if (ra.rom > 55 && rb.rom > 45 && ra.tag !== 'partner') {
    ra.tag = rb.tag = 'partner'; think(w, a, `In love with ${b.name}`, 15, 200); think(w, b, `In love with ${a.name}`, 15, 200);
    remember(w, a, `Became partners with ${b.name}.`, 15); remember(w, b, `Became partners with ${a.name}.`, 15);
    log(w, 'social', `${a.name} and ${b.name} are now a couple.`, { chars: [a.id, b.id], room: a.room, sev: 2, fx: 'hearts', why: 'Many conversations, and some inexplicable chemistry.' });
  }
}
function quarrel(w, a, b, topic) {
  for (const c of [a, b]) think(w, c, 'Upset from argument', -6, 16);
  a.psych.stress = Math.min(100, a.psych.stress + 4); b.psych.stress = Math.min(100, b.psych.stress + 4);
  log(w, 'social', `${a.name} and ${b.name} argued about ${topic === 'belief' ? 'matters of faith' : topic === 'gossip' ? 'something one of them heard' : topic}.`, { chars: [a.id, b.id], room: a.room, why: Math.min(a.rel[b.id].aff, b.rel[a.id].aff) < -12 ? 'They think little of each other.' : wariness(a.species, b.species) > 0.3 && a.rel[b.id].fam < 40 && a.id % 2 ? `${SPECIES[a.species].plural} and ${SPECIES[b.species].plural.toLowerCase()} take a while to get used to one another.` : a.psych.stress > 50 ? `${a.name} is under strain.` : 'It had been a long shift.', key: `q${Math.min(a.id, b.id)}-${Math.max(a.id, b.id)}`, cool: 720 });
  const heat = (TEMPER[a.species].touchy - 0.45) * 0.12 + a.drives.impulse * 0.2 - 0.04 + a.psych.stress * 0.003 - a.drives.caution * 0.28 + (a.rel[b.id].aff < -40 ? 0.15 : 0);
  if (!a.young && !b.young && w.t > 360 + 720 && chance(w, heat)) { // nobody hits anybody on the first morning
    const f = (c) => c.attrs.Physical + skill(c, 'Blades') * 0.4 + skill(c, 'Pain Tolerance') * 0.4 + gauss(w) * 5, win = f(a) >= f(b) ? a : b, lose = win === a ? b : a;
    a.talk = b.talk = null;
    hurt(w, lose, int(w, 8, 22), `beaten in a fight with ${win.name}`); hurt(w, win, int(w, 2, 9), `scuffed up fighting ${lose.name}`);
    log(w, 'social', `${a.name} threw a punch at ${b.name}. ${win.name} won.`, { chars: [a.id, b.id], room: a.room, sev: 2, fx: 'brawl', why: `An argument, plus ${a.traits.includes('Impulsive') ? 'an impulsive temperament' : a.psych.stress > 55 ? 'too much stress' : 'a long-held grudge'}.` });
    remember(w, lose, `Lost a fight to ${win.name}.`, -8); remember(w, win, `Won a fight with ${lose.name}.`, 4);
    a.rel[b.id].aff -= 10; b.rel[a.id].aff -= 14;
    recordViolation(w, a, 'brawl', `fighting with ${b.name}`);
    if (a.status !== 'dead' && b.status !== 'dead') raise(w, 'fight', { chars: [a.id, b.id], room: a.room, topic: topic === 'belief' ? 'matters of faith' : topic === 'gossip' ? 'something one of them heard' : topic });
  }
}
function retag(w, a, b) {
  const x = a.rel[b.id], y = b.rel[a.id], low = Math.min(x.aff, y.aff), high = Math.max(x.aff, y.aff), fam = Math.min(x.fam, y.fam);
  const set = (t, text, why, sev = 1) => { x.tag = y.tag = t; if (text) log(w, 'social', text, { chars: [a.id, b.id], room: a.room, why, sev }); };
  const common = a.interests.filter((i) => b.interests.some((j) => j.id === i.id)).map((i) => INTERESTS[i.id].label.toLowerCase())[0];
  if (x.tag === 'partner') { if (low < 5) { set(null, `${a.name} and ${b.name} have separated.`, 'It had been going badly for some time.', 2); x.rom = y.rom = 0; for (const c of [a, b]) think(w, c, 'Heartbreak', -18, 160); } return; }
  if (low > 32 && fam > 28 && x.tag !== 'friend') { set('friend', `${a.name} and ${b.name} have become friends.`, common ? `They bonded over ${common}.` : 'They kept ending up in the same room.'); remember(w, a, `Became friends with ${b.name}.`, 6); remember(w, b, `Became friends with ${a.name}.`, 6); }
  else if (high < -28 && fam > 25 && x.tag !== 'rival') set('rival', `${a.name} and ${b.name} have become rivals.`, 'Repeated arguments and no shared ground.', 2);
  else if (x.tag === 'friend' && low < 15) set(null, `${a.name} and ${b.name} have drifted apart.`, '');
  else if (x.tag === 'rival' && low > -8) set(null, `${a.name} and ${b.name} have made peace.`, '');
}
