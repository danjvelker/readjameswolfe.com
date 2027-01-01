// Going to another star. It costs a good deal of star fuel, once, and takes most of a day. Nobody may be
// left behind, so nothing leaves while anybody is off the ship. The stars are in data/starsystem.js.
// First the ship has to keep still for some hours, while the course is worked out and the jump coils are charged.
// Nothing leaves it, and the telescope and the probe tubes are locked. It can be called off, and costs nothing until
// the ship goes. If the reactor falters the count is held, and goes on from where it was.
//   w.spool = { to, t, need, done, why } while it gets ready: how many hours, how many are done, and what it is held up by
//   w.system: which one the ship is at   w.jump = { to, t, until } while it is between two of them
import { SYSTEMS, STAR_SYSTEM, lightYears, useSystem } from '../data/starsystem.js?v=6c415b09ab';
import { SCALE } from '../data/ship.js?v=6c415b09ab';
import { FIRST_ROTA } from '../data/products.js?v=6c415b09ab';
import { isOut } from './outside.js?v=6c415b09ab';
import { use } from './systems.js?v=6c415b09ab';
import { slower, thirstier, working } from './capacity.js?v=6c415b09ab';
import { factor, better } from './boons.js?v=6c415b09ab';
import { arrived, armsWhy } from './foe.js?v=6c415b09ab';
import { engineWhy } from './engines.js?v=6c415b09ab';
import { lookAhead } from './probes.js?v=6c415b09ab';
import { scanned, learn } from './scans.js?v=6c415b09ab';
import { note, openJobs, finish } from './jobs.js?v=6c415b09ab';
import { holding, orbitState } from './orbit.js?v=6c415b09ab';
import { notice, expose } from './phenomena.js?v=6c415b09ab';
import { alive, chance, clamp, log, think } from './util.js?v=6c415b09ab';

const HOUR = 60;
export const travelState = () => ({ system: 'theta', jump: null, spool: null, rotas: {}, visited: ['theta'] });
const tens = (n) => Math.round(n / 10) * 10, fuelTo = (w, to) => (130 + 46 * lightYears(w.system, to)) * SCALE * factor(w, 'jump'), hoursTo = (w, to) => 9 + 2 * lightYears(w.system, to);
export const jumpFuel = (w, to) => tens(thirstier(w, fuelTo(w, to))), jumpHours = (w, to) => slower(w, hoursTo(w, to));
export const jumpBest = (w, to) => ({ fuel: tens(fuelTo(w, to)), hours: Math.round(hoursTo(w, to)) }); // with every engine and coil in order
export const nameOf = (id) => SYSTEMS[id].star.name.replace(/^The /, 'the ');
// Everything that has to be true first: [{ key, ok, text }].
export function checks(w, to) {
  if (w.orbit.going || w.orbit.wait) return [{ key: 'still', ok: false, text: 'The ship has to be keeping still first' }];
  const cost = jumpFuel(w, to), away = w.craft.filter((c) => c.flight), out = alive(w).filter((c) => c.status === 'away' || isOut(c));
  const coils = engineWhy(w, 'starcoil'), arms = armsWhy(w, to);
  return [
    ...(w.restore ? [{ key: 'coils', ok: !coils, text: coils || 'The jump coils are wound', go: coils ? 'improve:' + (engineWhy(w, 'relight') ? 'relight' : 'starcoil') : null }] : []),
    { key: 'still', ok: true, text: 'The ship is keeping still' },
    { key: 'scan', ok: scanned(w, to), text: scanned(w, to) ? 'The star has been scanned' : 'The star has not been scanned yet' },
    ...(arms ? [arms] : []),
    { key: 'crew', ok: !away.length && !out.length, text: away.length || out.length ? `${out.length || away.length} ${(out.length || away.length) === 1 ? 'person is' : 'people are'} not aboard` : 'Everybody is aboard' },
    { key: 'fuel', ok: w.res.fuel >= cost, text: `${cost} star fuel. We have ${Math.floor(w.res.fuel)}` },
    { key: 'reactor', ok: w.reactor.online && w.reactor.stability >= 40, text: w.reactor.online ? (w.reactor.stability >= 40 ? 'The reactor is steady' : 'The reactor is unsteady') : 'The reactor is not running' },
  ];
}
export const canJump = (w, to) => !w.jump && (!w.spool || w.spool.to === to) && to !== w.system && !!SYSTEMS[to] && checks(w, to).every((c) => c.ok);
// --- getting ready ---------------------------------------------------------------------------------------
export const STAGES = [{ till: 0.45, name: 'Plotting the course' }, { till: 1, name: 'Charging the jump coils' }];
export const spoolHours = (w, to) => Math.max(2, Math.round(thirstier(w, 4 + 0.6 * lightYears(w.system, to)) * (working(w, 'jumpdeck') ? 1 : 1.4) * (w.foe?.raid ? 0.6 : 1) * better(w, 'spool'))); // worn coils take longer to charge
export const spoolPart = (w) => (w.spool ? clamp(w.spool.done / w.spool.need, 0, 1) : 0);
export const spoolLeft = (w) => (w.spool ? Math.max(1, Math.ceil(w.spool.need - w.spool.done)) : 0);
export const stageOfJump = (w) => STAGES.find((s) => spoolPart(w) < s.till) || STAGES.at(-1);
export function spool(w, to) {
  if (w.spool || !canJump(w, to)) return false; w.spool = { to, t: w.t, need: spoolHours(w, to), done: 0, why: null }; note(w, 'jump', to, { star: to });
  log(w, 'command', `The ship is getting ready to jump to ${nameOf(to)}.`, { room: 'bridge', sev: 2, why: `It takes about ${w.spool.need} hours to plot the course and charge the coils. Until then the hangar, the probes and the telescope are locked.` }); return true;
}
export function unspool(w) { const s = w.spool; if (!s) return false; w.spool = null; finish(w, 'jump', s.to, 'dropped'); log(w, 'command', 'The jump has been called off.', { room: 'bridge', sev: 1, why: 'The coils have been let down gently. No star fuel was used.' }); return true; }
function spoolStep(w, minutes = 5) {
  const s = w.spool; if (!s) return; const bad = checks(w, s.to).find((c) => !c.ok); s.why = bad ? bad.text : null; if (bad) return;
  s.done += minutes / HOUR; if (s.done >= s.need) jump(w, s.to);
}
export function jump(w, to) {
  if (!canJump(w, to)) return false; const cost = jumpFuel(w, to), hours = jumpHours(w, to); if (w.spool) { finish(w, 'jump', w.spool.to); w.spool = null; } use(w, 'fuel', cost, 'Going to another star');
  for (const j of openJobs(w)) if (['flight', 'probe', 'orbit'].includes(j.kind)) finish(w, j.kind, j.ref, 'failed', 'The ship left the system.'); const at = w.orbit.at; for (const c of w.craft) c.flight = null; w.sorties = []; w.signals = []; w.probes = []; for (const x of w.trade.shipments) if (x.state === 'coming') x.due = w.t; w.trade.ships = []; w.trade.at = null; Object.assign(w, orbitState());
  w.rotas[w.system] = w.rota.map((r) => [r.trip, r.every]); w.rota = []; w.jump = { to, from: w.system, at, t: w.t, until: w.t + hours * HOUR };
  log(w, 'command', `The ship has left ${nameOf(w.system)} for ${nameOf(to)}.`, { room: 'bridge', sev: 3, why: `It takes ${hours} hours, and has taken ${cost} star fuel. There is nothing out of the windows until then.` });
  for (const c of alive(w)) think(w, c, 'We are going somewhere', c.drives.curiosity > 0.5 ? 9 : c.drives.caution > 0.65 ? -5 : 4, 40); return true;
}
export const progress = (w, x = 0) => (w.jump ? Math.min(1, (w.t + x - w.jump.t) / (w.jump.until - w.jump.t)) : 0);
export function travelStep(w) {
  spoolStep(w);
  const j = w.jump; if (!j || w.t < j.until) return; w.jump = null; w.system = j.to; useSystem(j.to); const s = STAR_SYSTEM, first = !w.visited.includes(j.to); if (first) w.visited.push(j.to); learn(w, j.to); lookAhead(w);
  const plan = w.rotas[j.to]?.length ? w.rotas[j.to] : j.to === 'theta' ? FIRST_ROTA : [s.staples.fuel, s.staples.ore, s.staples.ice].map((id) => [id, 3]);
  w.rota = plan.map(([trip, every], i) => ({ trip, every, next: w.t + 60 + i * 420, last: null, why: null, told: 0 })); w.skyNext = Math.max(w.skyNext, w.t + 2 * 1440);
  log(w, 'command', `The ship has arrived at ${nameOf(j.to)}.`, { room: 'bridge', sev: 3, why: `${s.star.note} The usual flights have been set up. What else is there will want a probe.` });
  for (const c of alive(w)) think(w, c, first ? 'A new sky' : 'Back to a sky they know', first ? 8 + c.drives.curiosity * 8 : 5, 72);
  if (first) { const p = notice(w, 'astronomical', `the Light of ${s.star.name.replace(/^The /, 'the ')}`, 'observation', { strange: 1.4, desc: `The light in the observation dome is a different colour from the light that everybody is used to. People have come up to stand in it.`, why: `It is a ${s.sort.toLowerCase()}.` }); if (p) for (const c of alive(w)) if (chance(w, 0.35)) expose(w, c, p, 16, 'They went up to the dome to see'); }
  arrived(w, first);
}
