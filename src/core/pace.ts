// When to draw, and how fine. Pure numbers, no three.js, so test/pace.test.ts can run it with a made-up clock.
const STILL = 200; // ms between two pictures behind the pause menu and the map
const DOWN = 0.85, MIN = 0.7;

/** max: finest pixel ratio, the one to start with. */
export function createPace(max: number) {
  const gaps: number[] = []; let tick: number | null = null, last = -1e9, step = 16.7, force = true, wasStill = false;
  let ratio = max, since: number | null = null, frames = 0, fps = 0, slow = 0, good = 0, quiet = 0, wait = 8, raises = 4, raisedAt = -1e9;
  const restart = (now: number, rest: number) => { since = null; frames = slow = good = 0; quiet = Math.max(quiet, now + rest); };
  return {
    get ratio() { return ratio; }, get fps() { return fps; },
    /** The next picture comes at once, for example because the canvas was emptied. */
    redraw() { force = true; },
    /** What comes now says nothing about the speed of the device: loading, a jump. */
    skip(now: number, ms = 3000) { restart(now, ms); },
    /** Asked at every tick of the screen: is it time for a picture? */
    due(now: number, still = false) {
      if (tick !== null) {
        const d = now - tick; if (d > 1000) restart(now, 2000); // the page was in the background
        else if (d > 2) { gaps.push(d); if (gaps.length > 40) gaps.shift(); step = [...gaps].sort((a, b) => a - b)[gaps.length >> 2]; } // a lower value: long gaps come from slow pictures, not from the screen
      }
      tick = now; if (still !== wasStill) { wasStill = still; restart(now, 1000); }
      // Every n-th tick, never a mix of n and n + 1: 120 Hz gives 60, 144 gives 72, 90 stays 90. Even is more pleasant than exactly 60
      const n = Math.max(1, Math.floor(1000 / step / 60 + 0.35)), gap = still ? STILL : n * step;
      if (!force && now - last < gap - step / 2) return false;
      force = false; last = now; return true;
    },
    /** After due(): -> the new pixel ratio when it has to change, else null. */
    judge(now: number, still = false): number | null {
      if (still || now < quiet) { since = null; return null; }
      if (since === null) { since = now; frames = 0; return null; }
      frames++; if (now - since < 1000) return null;
      fps = frames * 1000 / (now - since); since = now; frames = 0;
      slow = fps < 27 ? slow + 1 : 0; good = fps >= 48 ? good + 1 : 0;
      if (slow > 3 && ratio > MIN) { if (now - raisedAt < 30000) wait *= 2; /* the last raise was too much */ ratio = Math.max(MIN, ratio * DOWN); slow = good = 0; return ratio; }
      if (good >= wait && ratio < max && raises > 0) { raises--; raisedAt = now; ratio = Math.min(max, ratio / DOWN); good = 0; return ratio; }
      return null;
    },
  };
}
