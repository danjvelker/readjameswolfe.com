// Rarity, level and calling, wherever somebody is shown: a badge, the box on their own page, the choice of a
// calling, whom an apprentice follows, and the card of whoever is asking to come aboard. HTML only.
import { RARITIES, TEENS, YOUNG, ROLE, TOP } from '../data/ranks.js?v=6c415b09ab';
import { OCCUPATIONS } from '../data/jobs.js?v=6c415b09ab';
import { SPECIES } from '../data/species.js?v=6c415b09ab';
import { nextLevel, growing, settled, placesLeft, callings, seasoned } from '../sim/growth.js?v=6c415b09ab';
import { alive } from '../sim/util.js?v=6c415b09ab';
import { esc, tip, maybe } from './tips.js?v=6c415b09ab';
import { cmd } from './tradepage.js?v=6c415b09ab';
import { faceURL } from './sprites.js?v=6c415b09ab';

const of = (c) => RARITIES[c.rarity] || RARITIES.common, lower = (s) => s[0].toLowerCase() + s.slice(1);
export const hueOf = (c) => of(c).color;
export const badge = (c) => (c.level ? `<i class="gem" style="--g:${hueOf(c)}" role="img" aria-label="${of(c).name}, level ${c.level}">${c.level}</i>` : '');
// At the top of somebody's page: what they are worth, at a glance.
export const crest = (c) => (c.level ? `<div class="crest" style="--g:${hueOf(c)}"><b>${tip('term:Rarity', of(c).name)}</b><span>${tip('term:Level', `Level ${c.level}`)}</span><i role="img" aria-label="${Math.round(nextLevel(c) * 100)}% of the way to the next level" style="--v:${Math.round(nextLevel(c) * 100)}"></i>${c.young ? `<span>${tip('term:Apprentice', 'Teenager')}</span>` : ''}</div>` : '');
export function growBox(c) {
  const r = of(c), teen = c.young && TEENS[c.species], left = placesLeft(c), all = r.slots;
  return `<h3>Growing</h3><p>${esc(r.say)}${teen ? ` ${esc(teen.say)}` : ''}</p>${growing(c) ? `<p class="sub">They are learning about ${YOUNG.pace} times as fast as anybody else, until level ${YOUNG.until}.</p>` : ''}
  <div class="slots">${Array.from({ length: all }, (_, i) => `<span class="${c.fields?.[i] ? 'on' : ''}" style="--g:${r.color}">${c.fields?.[i] ? esc(OCCUPATIONS[c.fields[i]].name) : 'Room for a calling'}</span>`).join('')}</div>${left ? '' : '<p class="sub">They have made as many callings their own as they ever will. They can still learn other things, slowly.</p>'}${c.level >= TOP ? '<p class="sub">There is nothing further up.</p>' : ''}`;
}
// Under Job: what they could fairly be called, and for the young, whom to follow about.
export function callingBox(w, c) {
  const l = callings(c).slice(0, 8), has = settled(c), best = Object.entries(c.skills).sort((a, b) => b[1] - a[1])[0];
  const pick = l.length ? `<div class="chips">${l.map((x) => `<button ${cmd('calling', { id: c.id, occ: x.occ })} aria-pressed="${x.occ === c.occ}">${esc(OCCUPATIONS[x.occ].name)} <em>${c.skills[OCCUPATIONS[x.occ].skills[0]].toFixed(0)}</em></button>`).join('')}</div>` : '';
  const why = has ? (l.length > 1 ? 'What they know enough for. The number is their first skill in it.' : 'They do not know enough about anything else yet.') : !seasoned(c) ? `Nobody is called anything until level ${['epic', 'legendary'].includes(c.rarity) ? ROLE.early : ROLE.level}, and until they know enough about something. Until then they lend a hand.` : l.length ? 'They know enough to be called something. Choose, or they will.' : `They are old enough, but do not know enough about anything. ${best[0]} comes nearest, at ${best[1].toFixed(1)} of ${ROLE.skill}.`;
  const who = alive(w).filter((o) => o !== c && settled(o) && !growing(o)), m = growing(c) || c.occ === 'apprentice' ? `<h3>${tip('term:Apprentice', 'Following about')}</h3><p class="sub">They learn whatever the person they follow is doing, and the work goes faster for it.</p><div class="faces"><button ${cmd('mentor', { id: c.id, who: null })} aria-pressed="${c.mentor == null}"><span>Anybody</span></button>${who.map((o) => `<button ${cmd('mentor', { id: c.id, who: o.id })} aria-pressed="${c.mentor === o.id}" aria-label="${esc(o.name)}, ${esc(lower(OCCUPATIONS[o.occ].name))}"><img class="face" width="12" height="16" alt="" src="${faceURL(o)}"><span>${esc(o.name.split(' ')[0])}</span></button>`).join('')}</div>` : '';
  return `<h3>${tip('term:Calling', 'Calling')}</h3><p class="sub">${esc(why)}</p>${pick}${m}`;
}
// Somebody at the door: who they are, before you say yes or no.
export const hopeful = (w, c, note = '') => `<div class="hopeful" style="--g:${hueOf(c)}"><img class="face" width="12" height="16" alt="" src="${faceURL(c)}"><div><b>${esc(c.name)}</b> ${badge(c)}<em>${esc(of(c).name)}. ${esc(SPECIES[c.species].name)}, ${c.age}. ${esc(OCCUPATIONS[c.occ].name)}${note ? `. ${esc(note)}` : ''}</em><em>${Object.entries(c.skills).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${maybe('skill', k)} ${v.toFixed(0)}`).join(', ')}</em></div></div>`;
