// Chooses the music. The pieces are rendered by tools/music/make.py.
import type { Bus } from '../core/bus.ts';
import type { StoryState } from '../core/events.ts';
import type { Piece, PlayOptions, Sound } from './audio.ts';
import { DAY3 } from '../core/flags.ts';
import { score3 } from './day3-score.ts';
import type { Day3State } from '../story/day3-states.ts';
type Loop = 'dark' | 'hope';
/** What plays in a scene and how loud. */
export type Bed = [Loop, number];
export type Music = ReturnType<typeof createMusic>;
const LOOP: Record<Loop, [number, number]> = { dark: [0.5, 64.5], hope: [0.5, 38.9] }; // the files carry half a second of themselves on both ends
const SCORE: Record<Exclude<StoryState, Day3State>, Bed> = { intro: ['dark', 0.30], request: ['dark', 0.26], compose: ['dark', 0.22], send1: ['dark', 0.30], advice: ['dark', 0.30], climb: ['dark', 0.46], place: ['dark', 0.40], return: ['hope', 0.26], send2: ['hope', 0.22], dispatch: ['dark', 0.24], arrival: ['hope', 0.32], done: ['hope', 0.55],
  wake: ['hope', 0.12], lesson: ['hope', 0.12], desk: ['hope', 0.14], pick: ['dark', 0.22], report: ['dark', 0.24], way: ['dark', 0.28], light: ['dark', 0.44], repair: ['dark', 0.26], live: ['hope', 0.3], sunrise: ['hope', 0.34], pause: ['hope', 0.2],
  down: ['dark', 0.24], unplug: ['dark', 0.24], question: ['dark', 0.22], truth: ['dark', 0.2], air: ['dark', 0.24], eyes: ['dark', 0.22], cut: ['dark', 0.1], cb: ['hope', 0.14], drive: ['hope', 0.18], milk: ['hope', 0.26], hose: ['hope', 0.26], noon: ['dark', 0.26], over: ['dark', 0.2],
  crew: ['hope', 0.16], chart: ['hope', 0.14], carry: ['hope', 0.24], mount: ['dark', 0.24], cover: ['hope', 0.34], net: ['dark', 0.2], hat: ['hope', 0.26], thump: ['dark', 0.4], dusk: ['dark', 0.3],
  storm: ['dark', 0.26], order: ['dark', 0.24], list: ['dark', 0.28], door: ['hope', 0.2], count: ['dark', 0.06] /* everybody is quiet */, quiet: ['dark', 0.1], late: ['hope', 0.24], finish: ['hope', 0.3] };

export function createMusic(bus: Pick<Bus, 'on'>, audio: Pick<Sound, 'play'>, { load = fetchPiece }: { load?: (name: string) => Promise<ArrayBuffer | null> } = {}) {
  const files = new Map<string, Promise<ArrayBuffer | null>>();
  let on = true, now: Loop | null = null, playing: Promise<Piece | null> | null = null, turn = 0, siren = 50, loud = 0;
  const file = (n: string) => { if (!files.has(n)) files.set(n, load(n).catch(() => null).then((b) => { if (!b) files.delete(n); return b; })); return files.get(n)!; };
  /** Crossfades to a loop, or only changes its level. */
  function bed(name: Loop | null, level = 0, fade = 5) {
    loud = level;
    if (now === name) { playing?.then((p) => p?.level(on ? level : 0, fade)); return; }
    playing?.then((p) => p?.stop(fade)); now = name; const mine = ++turn;
    playing = name ? audio.play(file(name), { level: on ? level : 0, fade, loop: LOOP[name] }).then((p) => { if (mine !== turn) p?.stop(0.3); else if (!p) now = null; /* not loaded: the next call tries again */ return p; }) : null;
  }
  let state: StoryState | null = null, singles: Promise<Piece | null>[] = [], tight = false, still = false; // tight: it gets dark although the scene is hopeful; still: the music holds its breath
  const follow = (fade: number) => { const [name, level] = SCORE[state as keyof typeof SCORE] ?? (DAY3 ? score3(state!) : undefined) ?? []; if (still) bed(now, 0.015, 1.2); else if (tight && name) bed('dark', Math.min(0.62, level + 0.18), 2.5); else bed(name ?? null, level, fade); };
  return {
    preload: () => Promise.all(['before', 'hit', 'siren', 'title', 'dark'].map(file)).then(() => file('hope')),
    bed,
    /** One piece over everything else. -> Promise of the handle */
    once(name: string, opts?: PlayOptions) { const p = on ? audio.play(file(name), opts) : Promise.resolve(null); singles.push(p); return p; },
    /** Ends everything that is not the bed. */
    hush() { for (const p of singles) p.then((s) => s?.stop(0.6)); singles = []; },
    set(value: boolean) { if (on === value) return; on = value; if (state) follow(1); else playing?.then((p) => p?.level(on ? loud : 0, 1)); },
    /** Every frame in the game: music for the state of the mission, now and then a siren far away. */
    update(dt: number, s: StoryState, { outdoors = true, quiet = true, tension = 0, hold = false, cut = false }: { outdoors?: boolean; quiet?: boolean; tension?: number; hold?: boolean; /** The new scene begins in silence: what still plays breaks off. */ cut?: boolean } = {}) {
      const t = tight ? tension > 0.4 : tension > 0.6; if (s === state && (t !== tight || hold !== still)) { tight = t; still = hold; follow(still ? 1 : 3); }
      if (s !== state) { state = s; follow(s === 'done' ? 3 : cut ? 0.25 : 7); }
      if ((siren -= dt) < 0) { siren = quiet && outdoors ? 80 + Math.random() * 90 : 8; if (quiet && outdoors && s !== 'done') audio.play(file('siren'), { level: 0.35, duck: false }); }
    },
    /** The ambulance, still far away. */
    far() { siren = 60; audio.play(file('siren'), { level: 0.6, duck: false }); },
    reset() { state = null; siren = 50; tight = still = false; },
  };
}

async function fetchPiece(name: string) {
  const r = await fetch(`music/${name}.mp3`, { priority: name === 'dark' ? 'low' : 'auto' }); // asked for behind the title, where the world comes first
  return r.ok ? r.arrayBuffer() : null;
}
