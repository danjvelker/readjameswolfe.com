// The main menu, choosing a ship, and the settings. HTML only.
import { SHIPS } from '../data/ship.js?v=69adc47630';
import { OCCUPATIONS } from '../data/jobs.js?v=69adc47630';
import { SLIDERS, LEVELS, DEFAULTS } from '../sim/settings.js?v=69adc47630';
import { esc } from './tips.js?v=69adc47630';
import { LOUDEST } from './music.js?v=69adc47630';
import { VERSION } from '../data/version.js?v=69adc47630';

// Settings of this device rather than of a voyage. They are kept with the others.
export const OURS = { large: false, news: true, stop: true, slow: true, light: false, names: false, flat: false, music: true, volume: 4 };
export const PLAIN = { ...DEFAULTS, ...OURS };
const CHECKS = {
  music: ['Music', 'One quiet piece, over and over.'],
  timers: ['Quest timers', 'Off: only quests with no time limit turn up.'], stop: ['Stop for major events', 'A fire, a breach, or a decision that only you can make. Time stops, and a sign flashes in the corner.'], slow: ['Slow down for the rest', 'Fast time drops to 1× for an urgent quest.'], news: ['Results over the map', 'How it went, whenever you have sent somebody to do something.'],
  names: ['Given names on the star map', 'Off: scientific names, such as Theta g. On: the names that people use, such as Great-Aunt. A page about a place always has both.'], large: ['Larger text', ''], light: ['Light graphics', 'For devices that struggle. Starts the game again.'],
};
const slider = (c, k) => { const d = SLIDERS[k]; return `<div class="slide"><label for="set-${k}"><b>${d.name}</b><span class="lv${c[k]}">${LEVELS[c[k]]}</span></label><input type="range" id="set-${k}" data-f="set-${k}" min="0" max="4" step="1" value="${c[k]}" style="--v:${c[k] * 25}" aria-valuetext="${LEVELS[c[k]]}"><div class="ends"><span>${d.low}</span><span>${d.high}</span></div><p class="sub">${d.note}</p></div>`; };
const check = (c, k) => { const [name, note] = CHECKS[k]; return `<label class="check" for="set-${k}"><input type="checkbox" id="set-${k}" data-f="set-${k}"${c[k] ? ' checked' : ''}><span><b>${name}</b>${note ? `<em>${note}</em>` : ''}</span></label>`; };
const sound = (c) => `<h3>Sound</h3>${check(c, 'music')}<div class="slide${c.music ? '' : ' off'}"><label for="set-volume"><b>Volume</b><span>${c.volume}</span></label><input type="range" id="set-volume" data-f="set-volume" min="0" max="${LOUDEST}" step="1" value="${c.volume}" style="--v:${c.volume / LOUDEST * 100}"${c.music ? '' : ' disabled'}><p class="sub">On an iPhone, the buttons on its side do this instead.</p></div>`;
export const settingsBox = (c) => `${sound(c)}<h3>How hard</h3>${Object.keys(SLIDERS).map((k) => slider(c, k)).join('')}${check(c, 'timers')}<h3>Playing</h3>${['stop', 'slow', 'news', 'names', 'large', 'light'].map((k) => check(c, k)).join('')}<button class="wide" data-a="plain">Back to the usual settings</button>`;

const picOf = (s) => ({ large: 'ship-large', lantern: 'ship-lantern' })[s.id] || 'ship';
const crewSize = (s) => Object.entries(OCCUPATIONS).reduce((n, [k, o]) => n + (s.crew[k] ?? o.n), 0);
// Two ways to play, and the ships for each. A ship that has something to be put right (`restore`) is a story.
export const MODES = {
  story: ['Story mode', 'A derelict, a skeleton crew and something to be put right. Take it back a room at a time, find out what happened, and see it through to the end.', (s) => !!s.restore],
  sandbox: ['Sandbox', 'A working ship with a full crew, and nowhere in particular to be. No ending, and no hurry.', (s) => !s.restore],
};
const inMode = (m) => Object.values(SHIPS).filter(MODES[m][2]);
export const shipCards = (confirming, saved, list = Object.values(SHIPS)) => `<div class="ships">${list.map((s) => `<button class="option" data-a="new:${s.id}"><img alt="" src="assets/${picOf(s)}/small.webp"><b>${esc(s.name)}</b><span class="sub">${s.restore ? `Derelict, for a journey. ${s.rooms.length} rooms, most of them locked. ${crewSize(s)} crew, and one shuttle that flies` : `${s.id === 'large' ? 'Large' : 'Medium'}. ${s.rooms.length} rooms, ${crewSize(s)} crew, ${s.craft.shuttle} shuttles and ${s.craft.miner} mining rigs`}</span><span>${esc(s.about)}</span>${saved ? `<em class="${confirming === s.id ? 'warn' : ''}">${confirming === s.id ? 'Tap again: this replaces your saved game' : 'Launch'}</em>` : ''}</button>`).join('')}</div>`;

// `saved`: whether there is anything to go back to.
export function homeView(page, { conf, saved, confirming }) {
  const top = (t, up = 'menu') => `<div class="head"><button class="back-in" data-a="home:${up}">‹ Back</button><h1>${t}</h1></div>`;
  if (page === 'new') return `${top('New game')}<div class="modes">${Object.entries(MODES).map(([k, [name, about]]) => `<button class="playway" data-a="home:${k}"><span class="pics">${inMode(k).map((s) => `<img alt="" src="assets/${picOf(s)}/small.webp">`).join('')}</span><b>${name}</b><span>${about}</span><em>${inMode(k).map((s) => esc(s.name)).join(', ')}</em></button>`).join('')}</div>`;
  if (MODES[page]) return `${top(MODES[page][0], 'new')}${shipCards(confirming, saved, inMode(page))}`;
  if (page === 'settings') return `${top('Settings')}<p class="edition">Version ${VERSION}</p>${settingsBox(conf)}`;
  return `<h1 class="game-name">Orion’s Run</h1><div class="titles"><button data-a="home:new"><span>New game</span></button><button data-a="load"${saved ? '' : ' disabled'}><span>Load game</span></button><button data-a="home:settings"><span>Settings</span></button></div><span class="build">v${VERSION}</span>`;
}
