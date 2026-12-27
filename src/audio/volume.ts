// How loud everything and the music is, in percent as on the sliders. 100 is the loudness the game was mixed for.
export const STEP = 5;
const percent = (v: unknown, otherwise: number) => (Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round((v as number) / STEP) * STEP)) : otherwise);

/** The stored settings -> { volume, musicVolume }. Before 0.3.0 there were only switches, `muted` and `music`. */
export const volumesOf = (kept?: { volume?: unknown; musicVolume?: unknown; muted?: boolean; music?: boolean } | null) => ({ volume: percent(kept?.volume, kept?.muted ? 0 : 100), musicVolume: percent(kept?.musicVolume, kept?.music === false ? 0 : 100) });

/** Percent -> gain. The ear hears about the power 0.6 of the sound pressure, so with 1/0.6 half the way sounds half as loud. */
export const loudness = (v: number) => (percent(v, 100) / 100) ** (1 / 0.6);
