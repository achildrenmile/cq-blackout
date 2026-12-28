// A station that drives: the tank truck of day two, heard on CB. Pure: the caller says how far it has come, nothing here runs by itself and nothing is left to chance.
//
// How loud it is follows from the radio model: distance, ground and houses between its antenna and the player's. What is chosen for the game is marked GAME.
import { link, MODES } from './propagation.ts';
import type { Antenna, ModeId, Surroundings } from './propagation.ts';

/** A corner of the way. stop: the driver halts here, says what he sees and waits. */
export type Waypoint = { x: number; z: number; stop?: string };
/** Antennas for CB, dBi. Austria allows 4 W and no directional antennas (FSB-LN001, https://www.fb.gv.at/dam/jcr:8dc6da41-7767-4db0-92da-0829a06a56cf/FSB-LN%20-%20Diverse%20Funknetze%20Stand%2016%20April%202026.pdf).
 * roof: a plain vertical half wave has 2.15 dBi (data sheet of the Sirio GPS 27 1/2, https://www.eshop-yachtmeni.cz/user/documents/upload/Manualy/GPE%2027.pdf), less 1 dB for the cable (GAME).
 * truck: a whip of about a metre with a coil, far shorter than a quarter wave (2.75 m). No figure from a maker was found: GAME. */
export const CB_ANTENNA = { roof: { mast: 3, gain: 1.15 }, truck: { h: 3.5, gain: -8 } };
/** dB of noise at the radio desk on top of the quiet place that MODES.cb counts with: generator and a hall full of chargers. GAME, but in the range of ITU-R P.372-12 (man-made
 * noise, equation 13, https://www.itu.int/dms_pubrec/itu-r/rec/p/R-REC-P.372-12-201507-S!!PDF-E.pdf): at 27 MHz a city is 24 dB noisier than quiet country. */
export const DESK_NOISE = 22;

export type MovingOptions = {
  env: Surroundings;
  /** Where the player listens. */
  ear: Antenna;
  /** Antenna of the vehicle: height above the road, dBi. */
  antenna?: { h: number; gain?: number };
  mode?: ModeId;
  /** dB of noise around the player's receiver. */
  noise?: number;
  /** The meter shows the mean of the place and a ring of so many metres around it, because behind the corner of a house the model jumps within one step. The same place always gives the same. GAME */
  smooth?: number;
};
/** Three bars, as in the script. */
export type Bars = 0 | 1 | 2 | 3;
/** 0..1 -> bars. GAME */
export const barsOf = (strength: number): Bars => (strength >= 0.5 ? 3 : strength >= 0.33 ? 2 : strength > 0 ? 1 : 0);

const RING = 6;
export type MovingStation = ReturnType<typeof movingStation>;
export function movingStation(route: readonly Waypoint[], { env, ear, antenna = CB_ANTENNA.truck, mode = 'cb', noise = 0, smooth = 25 }: MovingOptions) {
  if (!route.length) throw new Error('A route needs a point');
  const ends = [0]; for (let i = 1; i < route.length; i++) ends.push(ends[i - 1] + Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z));
  const length = ends[ends.length - 1], stops = route.flatMap((p, i) => (p.stop === undefined ? [] : [{ id: p.stop, at: ends[i] }]));
  let gone = 0, known: { at: number; margin: number } | null = null;
  /** The place after so many metres. heading: radians, 0 = east, a quarter turn = south. */
  function placeAt(metres: number) {
    const m = Math.min(length, Math.max(0, metres)); let i = 1; while (i < route.length - 1 && ends[i] < m) i++; if (route.length < 2) return { x: route[0].x, z: route[0].z, heading: 0 };
    const a = route[i - 1], b = route[i], k = ends[i] > ends[i - 1] ? (m - ends[i - 1]) / (ends[i] - ends[i - 1]) : 0; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, heading: Math.atan2(b.z - a.z, b.x - a.x) };
  }
  /** dB above the limit, at this place or at any other of the way. */
  function margin(metres = gone) {
    if (known?.at === metres) return known.margin; const { x, z } = placeAt(metres); let sum = 0;
    for (let i = 0; i <= RING; i++) { const a = (i * 2 * Math.PI) / RING, r = i ? smooth : 0; sum += link({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, ...antenna }, ear, env, { mode }).margin; }
    known = { at: metres, margin: sum / (RING + 1) - noise }; return known.margin;
  }
  const strength = (metres = gone) => { const [low, high] = MODES[mode].qualityRange; return Math.min(1, Math.max(0, (margin(metres) - low) / (high - low))); };
  const stop = () => stops.find((s) => Math.abs(s.at - gone) < 0.01)?.id ?? null;
  return {
    length, stops, placeAt, margin,
    get gone() { return gone; },
    get place() { return placeAt(gone); },
    /** Where he stands and waits, or null on the way. */
    get stop() { return stop(); },
    /** Puts him anywhere: metres from the start, or the name of a stop. For the beginning and for a save. */
    to(where: number | string) { const m = typeof where === 'number' ? where : stops.find((s) => s.id === where)?.at; if (m === undefined || !Number.isFinite(m)) throw new Error(`No such place on the way: ${where}`); gone = Math.min(length, Math.max(0, m)); return stop(); },
    /** Drives on by so many metres, but never past the next stop. -> the stop he has reached, or null */
    drive(metres: number) { const next = stops.find((s) => s.at > gone + 0.01)?.at ?? length; gone = Math.min(next, gone + Math.max(0, metres)); return stop(); },
    /** 0..1 at the player's place, for the bars, the hiss and the holes in the text. Without metres: where he is now. */
    strength,
    bars: (metres = gone): Bars => barsOf(strength(metres)),
  };
}
