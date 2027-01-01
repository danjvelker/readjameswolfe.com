// The music: one piece, over and over. It fades in and out by itself, so a second player starts on it just
// before the first has finished, and the two fades lie over each other. A browser lets nothing be heard
// until somebody has tapped or clicked, so it waits for that, and it is not fetched before then. While the
// page is out of sight it stops, and goes on from the same place.
const TRACK = new URL('../../assets/music/drifting.mp3', import.meta.url).href, OVER = 3.6; // seconds that the two share
export const LOUDEST = 10;

export function createMusic({ make = () => new Audio(), url = TRACK } = {}) {
  let pair = null, now = 0, on = false, level = 0.5, shown = true, wake = false;
  const other = () => pair[1 - now], begin = (a) => Promise.resolve(a.play());
  function follow(a) {
    a.addEventListener('timeupdate', () => {
      if (a !== pair[now] || a.loop || !(a.duration > OVER * 3) || a.currentTime < a.duration - OVER) return;
      const b = other(); b.currentTime = 0; now = 1 - now; begin(b).catch(() => { now = 1 - now; a.loop = true; }); // where only one may play at a time, it goes round by itself
    });
    a.addEventListener('ended', () => { if (a === pair[now] && on && shown) { a.currentTime = 0; begin(a).catch(() => {}); } });
  }
  function load() {
    // On a phone it lies under whatever else is playing, and the silent switch is obeyed.
    try { if (globalThis.navigator?.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* it will do as it is */ }
    pair = [make(), make()]; for (const a of pair) { a.preload = 'auto'; a.src = url; follow(a); } volume();
  }
  function volume() { if (pair) for (const a of pair) a.volume = level; }
  const quiet = () => { if (pair) for (const a of pair) { a.resting = !a.paused && !a.ended; a.pause(); } };
  function play() { if (!on || !shown || !wake) return; if (!pair) load(); const l = pair.filter((a) => a.resting), rest = l.length ? l : [pair[now]]; for (const a of rest) { a.resting = false; if (a.paused) begin(a).catch(() => { if (a === pair[now]) wake = false; }); } }
  return {
    // What the settings say: whether there is to be any, and how loud, from 0 to 10.
    set(want, loud) { level = Math.max(0, Math.min(1, loud / LOUDEST)); volume(); want = !!want && level > 0; if (want === on) return; on = want; on ? play() : quiet(); },
    touched() { if (wake) return; wake = true; play(); }, // somebody has tapped, clicked or pressed a key
    see(there) { if (there === shown) return; shown = there; there ? play() : quiet(); },
    get playing() { return !!pair && pair.some((a) => !a.paused); },
  };
}
