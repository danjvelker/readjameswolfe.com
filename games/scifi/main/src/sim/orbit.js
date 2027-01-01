// Where the ship itself is. As a rule it goes round the star by itself, a good way out. It can also be put
// in orbit round one planet, or a comet: that takes a little star fuel and a few hours. From there, everything
// near by is quick to get to, and so is the star if the planet is one of the inner ones.
//   w.orbit = { at: null or a planet, going: null or { to, from, t, until }, wait: null or { to, t } }
// Nobody is left behind: with a craft out, it waits until they are all home, and nothing else leaves.
import { STAR_SYSTEM, placeById, placeOf, shipAt } from '../data/starsystem.js?v=69adc47630';
import { SCALE } from '../data/ship.js?v=69adc47630';
import { use } from './systems.js?v=69adc47630';
import { hailed } from './news.js?v=69adc47630';
import { winch } from './missions.js?v=69adc47630';
import { slower, thirstier, working } from './capacity.js?v=69adc47630';
import { better } from './boons.js?v=69adc47630';
import { moved } from './foe.js?v=69adc47630';
import { note, finish } from './jobs.js?v=69adc47630';
import { engineWhy } from './engines.js?v=69adc47630';
import { alive, clamp, log, think } from './util.js?v=69adc47630';

const HOUR = 60, HOME = 'star'; // the usual orbit, round the star
export const orbitState = () => ({ orbit: { at: null, going: null, wait: null } });
const deep = (au) => au ** 0.4; // distances as they are on the map: a step near the star counts for more
const auOf = (id) => { const b = placeById(id); return b.innerAU ? (b.innerAU + b.outerAU) / 2 : b === STAR_SYSTEM.star ? 0 : b.au; };
export const shipAU = (w) => (w.orbit.at ? auOf(w.orbit.at) : STAR_SYSTEM.ship);
// In AU from the star. `at` is whatever it was in orbit round at the time.
export const shipPos = (w, day, at = w.orbit.at) => { const b = at && placeById(at); return b?.au ? placeOf(b, day) : shipAt(day); };
export const canOrbit = (id) => STAR_SYSTEM.bodies.some((b) => b.id === id) || STAR_SYSTEM.comets.some((b) => b.id === id);
const gapTo = (site, au) => Math.abs(deep(auOf(site)) - deep(au));
// Hours each way for a flight. The figures in data/missions.js are from the usual orbit.
export function legOf(w, t) {
  if (!w.orbit.at) return t.out; if (w.orbit.at === t.site) return 0.5;
  return Math.max(0.5, Math.round(t.out * clamp((0.45 + gapTo(t.site, shipAU(w))) / (0.45 + gapTo(t.site, STAR_SYSTEM.ship)), 0.35, 1.8) * 2) / 2);
}
const step = (w, to) => Math.abs(deep(to === HOME ? STAR_SYSTEM.ship : auOf(to)) - deep(shipAU(w)));
// Two figures for each: as things are, and as they would be with every engine and coil in order. See capacity.js.
const fuelTo = (w, to) => clamp(46 + step(w, to) * 9, 46, 64) * SCALE, hoursTo = (w, to) => clamp(3 + step(w, to) * 3, 3, 10);
export const orbitFuel = (w, to) => Math.round(thirstier(w, fuelTo(w, to))), orbitHours = (w, to) => Math.max(2, Math.round(slower(w, hoursTo(w, to)) * better(w, 'orbit') * (working(w, 'helmpost') ? 1 : 1.15))); // the small jets are worked from the bridge
export const orbitBest = (w, to) => ({ fuel: Math.round(fuelTo(w, to)), hours: Math.round(hoursTo(w, to)) });
export const inOrbit = (w, id) => !w.jump && !w.orbit.going && (w.orbit.at || HOME) === id;
export const holding = (w) => (w.spool ? 'The ship is getting ready to jump.' : w.orbit.going ? 'The ship is changing orbit.' : w.orbit.wait ? 'The ship is about to change orbit.' : null);
const out = (w) => w.craft.filter((c) => c.flight && c.flight.phase !== 'lost').length + (w.digs?.party ? 1 : 0); // a digging party has a boat of its own
// What has to be true first: [{ key, ok, text }]. A craft that is out only makes it wait.
export function orbitChecks(w, to) {
  const cost = orbitFuel(w, to), n = out(w);
  const dead = engineWhy(w, 'relight');
  return [
    ...(w.restore ? [{ key: 'engines', ok: !dead, text: dead || 'The main engines run', go: dead ? 'improve:relight' : null }] : []),
    { key: 'crew', ok: !n, soft: true, text: n ? `It will wait for ${n} craft to come home` : 'Everybody is aboard' },
    { key: 'fuel', ok: w.res.fuel >= cost, text: `${cost} star fuel. We have ${Math.floor(w.res.fuel)}` },
    { key: 'reactor', ok: w.reactor.online, text: w.reactor.online ? 'The reactor is running' : 'The reactor is not running' },
  ];
}
export const canMove = (w, to) => !w.jump && !w.spool && !w.orbit.going && (to === HOME || canOrbit(to)) && !inOrbit(w, to) && orbitChecks(w, to).every((c) => c.ok || c.soft);
export const orbitName = (id) => { const b = id === HOME ? STAR_SYSTEM.star : placeById(id); return b.name.replace(/^The /, 'the '); };
export function setOrbit(w, to) {
  if (to == null) { if (!w.orbit.wait) return false; w.orbit.wait = null; finish(w, 'orbit', 0, 'dropped'); return true; }
  if (!canMove(w, to)) return false; note(w, 'orbit', 0, { to }); if (out(w)) { w.orbit.wait = { to, t: w.t }; return true; } leave(w, to); return true;
}
function leave(w, to) {
  const hours = orbitHours(w, to), cost = orbitFuel(w, to); use(w, 'fuel', cost, 'Changing orbit'); w.orbit = { at: w.orbit.at, going: { to, from: w.orbit.at, t: w.t, until: w.t + hours * HOUR }, wait: null }; w.trade.at = null;
  log(w, 'command', `The ship is moving into orbit round ${orbitName(to)}.`, { room: 'bridge', sev: 2, why: `It takes ${hours} hours, and has taken ${cost} star fuel.` });
}
export function orbitStep(w) { // every 5 minutes or so
  const o = w.orbit; if (w.jump) return;
  if (o.wait && !out(w)) { if (canMove(w, o.wait.to)) leave(w, o.wait.to); else { log(w, 'command', `The ship has not moved to ${orbitName(o.wait.to)}.`, { room: 'bridge', sev: 2, why: orbitChecks(w, o.wait.to).find((c) => !c.ok)?.text || 'It is there already.' }); finish(w, 'orbit', 0, 'failed', orbitChecks(w, o.wait.to).find((c) => !c.ok)?.text || 'It is there already.'); o.wait = null; } return; }
  if (!o.going || w.t < o.going.until) return; const { to, fetch = null } = o.going; o.at = to === HOME ? null : to; o.going = null; finish(w, 'orbit', 0); winch(w, to, fetch); if (fetch != null && o.at !== w.craft[fetch]?.last?.site) return;
  log(w, 'command', `The ship is in orbit round ${orbitName(to)}.`, { room: 'bridge', sev: 2, why: o.at ? 'Anything near here is close by now, and the station here is always open to us.' : 'This is the usual orbit, a good way out.' });
  if (o.at) for (const c of alive(w)) think(w, c, `${orbitName(to).replace(/^t/, 'T')} fills the window`, 3 + c.drives.curiosity * 4, 36);
  if (o.at) hailed(w, o.at); moved(w, o.at);
}
