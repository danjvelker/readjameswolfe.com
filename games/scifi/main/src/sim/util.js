// Seeded randomness (state lives on the world, so saves replay identically), log, time.
export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export function rnd(w) {
  w.rng = (w.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(w.rng ^ (w.rng >>> 15), 1 | w.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const range = (w, a, b) => a + rnd(w) * (b - a);
export const int = (w, a, b) => Math.floor(range(w, a, b + 1));
export const chance = (w, p) => rnd(w) < p;
export const pick = (w, arr) => arr[Math.floor(rnd(w) * arr.length)];
export const gauss = (w) => (rnd(w) + rnd(w) + rnd(w) + rnd(w) - 2) * 1.2;
export function weighted(w, items, weightOf) {
  let total = 0; for (const i of items) total += Math.max(0, weightOf(i));
  let r = rnd(w) * total;
  for (const i of items) { r -= Math.max(0, weightOf(i)); if (r <= 0) return i; }
  return items[items.length - 1];
}
export function shuffle(w, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(w) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const DAY = 1440;
// One tick is two ship minutes. People cover three tiles in that time, and the interface
// runs a little under one tick a second, so a day lasts a quarter of an hour.
export const MIN = 2, TICKS = DAY / MIN;
export const minuteOfDay = (w) => w.t % DAY;
export const dayOf = (t) => Math.floor(t / DAY) + 1;
export const clock = (t) => `${String(Math.floor((t % DAY) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
// Is minute-of-day m inside [start, start+len), wrapping midnight?
export const inWindow = (m, start, len) => ((m - start + 2 * DAY) % DAY) < len;

const LOG_CAP = 1200;
// cat: ship | work | social | belief | security | medical | command | odd | space
// `key` + `cool` suppress repeats of the same story for `cool` minutes.
// Some rooms do not take an article.
export const tidy = (s) => s.replace(/\b([Tt])he (Water Treatment|Waste Processing|Food Processing|Maintenance Storage|Crew Quarters|Xenoarchaeology\b(?! wing)|Xenobiology\b(?! Lab))/g, '$2');
// `mine`: this is how something went that the commander sent somebody to do. It is shown over the map.
// `fx` names something to be seen in the room for a while (see ui/shows.js).
export function log(w, cat, text, { chars = [], room = null, why = '', sev = 1, key = null, cool = 0, fx = null, mine = false } = {}) {
  if (key) {
    if (w.logKeys[key] > w.t) return null;
    w.logKeys[key] = w.t + cool;
  }
  if (fx && room) show(w, fx, room, chars.length && ON.has(fx) ? { who: chars[0] } : {});
  const e = { id: w.nextId++, t: w.t, cat, text: tidy(text), chars, room, why: tidy(why), sev }; if (mine) e.mine = true;
  w.log.push(e);
  if (w.log.length > LOG_CAP) {
    // Forget trivia first; keep the ship's history.
    const i = w.log.findIndex((x) => x.sev < 2);
    w.log.splice(i >= 0 && i < LOG_CAP - 200 ? i : 0, 1);
  }
  return e;
}
// Something worth looking at has just happened in a room. The simulation only notes that it did.
const ON = new Set(['soul', 'hearts', 'arrest', 'cheer', 'brawl', 'halo', 'wake']); // happens to somebody, not to a room
export function show(w, k, room, at = {}) { w.shows = [...w.shows.filter((x) => w.t - x.t < 60), { k, room, t: w.t, ...at }].slice(-14); }
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
export function remember(w, c, text, mood = 0) {
  c.memories.unshift({ t: w.t, text, mood });
  if (c.memories.length > 14) c.memories.pop();
}
// A thought shifts morale while it lasts. Same label refreshes rather than stacks.
export function think(w, c, label, value, hours) {
  const old = c.thoughts.find((x) => x.label === label);
  if (old) { old.value = value; old.until = w.t + hours * 60; } else c.thoughts.push({ label, value, until: w.t + hours * 60 });
}
export const alive = (w) => w.crew.filter((c) => c.status !== 'dead');
export const byId = (w, id) => w.crew[id];
