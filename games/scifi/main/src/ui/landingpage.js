// A landing party, told as a story, on the whole screen, with everything else stopped. HTML only:
// the scenes, the chances and what comes of it are in sim/landings.js and sim/missions.js.
import { placeById } from '../data/starsystem.js?v=6c415b09ab';
import { GEAR } from '../data/gear.js?v=6c415b09ab';
import { OCCUPATIONS } from '../data/jobs.js?v=6c415b09ab';
import { askOf, askOptions, askText, chartName, haulText, telling } from '../sim/missions.js?v=6c415b09ab';
import { cap } from '../sim/util.js?v=6c415b09ab';
import { esc, link } from './tips.js?v=6c415b09ab';
import { faceURL } from './sprites.js?v=6c415b09ab';

const face = (c) => `<img class="face" width="12" height="16" alt="" src="${faceURL(c)}">`;
const look = (site) => placeById(site)?.look?.c || ['#241826', '#4a3654', '#6b4d78', '#b9a5b8'];
export const landingOf = (w, id) => (id == null ? null : w.craft.find((c) => c.id === id && c.flight?.tale && ['there', 'lost'].includes(c.flight.phase)) || null);
// A party that is down, and has been told to ask.
export const landed = (w) => telling(w).find((c) => w.policy.landing === 'ask' && !c.flight.self);
export const tint = (c) => { const l = look(c.flight.site); return `--sky:${l[1]};--deepsky:${l[0]}`; };
const got = (l) => (l?.length ? `<ul class="got">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
const verdict = (x) => `<b class="${x.ok ? 'ok' : 'warn'}">${x.ok ? 'It worked.' : 'It did not work.'}</b>`;

export function landingView(w, c) {
  const f = c.flight, t = f.tale, e = askOf(f), l = look(f.site), who = f.who.map((id) => w.crew[id]), done = f.ask.done, last = t.log.at(-1), more = t.plan.length > 0 && f.phase === 'there', cmd = (n, a = {}) => `data-a='cmd:${n}:${JSON.stringify({ id: c.id, ...a })}'`, end = t.over || (done && !more);
  const past = done ? t.log.slice(0, -1) : t.log;
  return `<div class="event landing"><div class="head"><i class="orb big" style="background:radial-gradient(circle at 32% 30%,${l[3]},${l[1]} 55%,${l[0]})"></i><div><span class="sub">${esc(cap(chartName(f.site)))}</span><h1>${esc(e.title)}</h1></div><span class="way-of">${Math.min(t.n, t.of)} of ${t.of}</span></div>
  <div class="faces party">${who.map((x) => `<div>${face(x)}<span>${esc(x.name.split(' ')[0])}</span><em class="${x.needs.health < 45 ? 'warn' : ''}">${x.status === 'dead' ? 'Dead' : Math.round(x.needs.health) + '%'}</em></div>`).join('')}</div>
  <p class="brought">${f.gear?.length ? `Carrying: ${[...new Set(f.gear)].map((g) => { const n = f.gear.filter((y) => y === g).length; return esc(GEAR[g].name.toLowerCase() + (n > 1 ? ` × ${n}` : '')); }).join(', ')}.` : 'Carrying nothing but their coats.'}</p>
  <div class="story"><p class="${done ? 'past' : ''}">${link(w, askText(w, f))}</p>${done && last ? `<p class="past">${esc(last.choice)}.</p><p>${verdict(last)} ${link(w, last.result)}</p>${got(last.got)}` : ''}</div>
  ${done ? `${end ? `<p>${f.phase === 'lost' ? 'The shuttle will not start. They are waiting to be fetched.' : `That is all there is to tell. They have a few hours’ work to do, and then they will start for home.`}</p>${haulText(f.haul) ? `<p class="sub">Found so far, besides the usual: ${esc(haulText(f.haul))}.</p>` : ''}<div class="choices"><button class="choice onward" data-a="landed:"><span><b>Back to the ship</b></span></button></div>` : `<div class="choices"><button class="choice onward" ${cmd('onward')}><span><b>Go on</b></span></button><button class="choice leave" ${cmd('turnback')}><span><b>Turn back now</b><em>They keep what they have, and miss the rest.</em></span></button></div>`}`
    : `<div class="choices">${askOptions(w, c).map((o) => { const x = w.crew[o.who], n = Math.round(o.odds * 100); return `<button class="choice" ${cmd('encounter', { i: o.i })}${o.why ? ' disabled' : ''}>${face(x)}<span><b>${esc(o.label)}</b><span>${esc(x.name)}, ${esc(OCCUPATIONS[x.occ].name.toLowerCase())}. ${esc(o.skill)} ${Math.round(o.level)}</span>${o.why ? `<em class="warn">${esc(o.why)}</em>` : o.with.length ? `<em class="with">With the ${esc(o.with.map((g) => GEAR[g].name.toLowerCase()).join(' and the '))}</em>` : ''}</span><i class="odds ${n >= 70 ? 'good' : n < 45 ? 'poor' : ''}">${o.why ? '' : `${n}%`}</i></button>`; }).join('')}</div>`}
  ${past.length ? `<details id="sofar"><summary>So far</summary>${past.slice().reverse().map((x) => `<p><b>${esc(x.title)}.</b> ${esc(x.choice)}. ${verdict(x)} <span class="sub">${link(w, x.result)}</span></p>`).join('')}</details>` : ''}
  ${end ? '' : '<p class="sub">Everything else has stopped while this is going on.</p><button class="wide" data-a="landed:leave">Let them manage the rest by themselves</button>'}</div>`;
}
