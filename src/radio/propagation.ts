// Radio link budget over real terrain. Pure functions, no three.js, no DOM.
//
// Total loss = free space + diffraction (terrain) + ground reflection and clutter.
//  - Knife edge J(v): ITU-R P.526, single-obstacle approximation.
//  - Up to three terrain edges: Deygout construction with the P.526 taper T.
//  - Ground reflection: plane-earth loss, the limit for low antennas on open ground.
//  - Buildings: knife-edge loss with a cap, near each end and once for mid path.
// Constants marked UNSURE are plausible values, not taken from a verified source.

const C = 299792458;
const EARTH_RADIUS = 6371000;
const K = 4 / 3; // standard atmosphere

const DEFAULT_STEP = 15; // m between terrain samples
const MAX_SAMPLES = 400; // the step grows on paths longer than 6 km
const END_ZONE = 100; // m around each antenna where buildings are sampled finely. UNSURE
const END_STEP = 5; // m
const END_CLUTTER_CAP = 20; // dB per end; real streets scatter energy around the edge. UNSURE
const MID_CLUTTER_CAP = 20; // dB for roofs between the end zones. UNSURE
const INDOOR_LOSS = 15; // dB when the antenna itself is inside a building. UNSURE
const MAX_CLUTTER = 100; // m; rays higher above ground than this never ask for buildings

const NOISE_DENSITY = -174; // dBm/Hz at 290 K
const LORA_SNR_LIMIT: Record<number, number> = { 7: -7.5, 8: -10, 9: -12.5, 10: -15, 11: -17.5, 12: -20 }; // Semtech SX126x data

export function loraSensitivity(bandwidthHz: number, spreadingFactor: number, noiseFigure = 6) {
  return NOISE_DENSITY + 10 * Math.log10(bandwidthHz) + noiseFigure + LORA_SNR_LIMIT[spreadingFactor];
}

export type ModeId = 'pmr' | 'mesh' | 'cb' | 'vhf' | 'uhf';
export type Mode = { id: string; freqMHz: number; eirp: number; rxGain: number; sensitivity: number; qualityRange: [number, number]; relay: boolean };
/** An antenna, h metres above the ground. gain: dBi of an antenna of its own, for sending and receiving; without it the station has the whip of a handheld that the mode counts with. */
export type Antenna = { x: number; z: number; h: number; gain?: number };
export type Surroundings = { groundAt: (x: number, z: number) => number; clutterAt?: (x: number, z: number) => number };
type Obstacle = 'terrain' | 'building';
export type Link = {
  distance: number; rssi: number; margin: number; quality: number; los: boolean; fresnel: number;
  worst: { x: number; z: number; excess: number } | null; ok: boolean; blockedBy: Obstacle | null; excessLoss: number;
};

export const MODES: Record<ModeId, Mode> = {
  pmr: {
    id: 'pmr',
    freqMHz: 446,
    eirp: 27 + 2.15, // 500 mW ERP; ERP refers to a dipole
    rxGain: -5, // dBi, short handheld antenna held at the body. UNSURE
    sensitivity: -119, // dBm, about 0.25 uV for 12 dB SINAD, typical analog FM. UNSURE
    qualityRange: [-6, 24], // margin in dB mapped to quality 0..1. Game tuning
    relay: false,
  },
  mesh: {
    id: 'mesh',
    freqMHz: 869.618,
    eirp: 22, // dBm, 22 dBm into an antenna of 0 dBi. UNSURE (antenna gain)
    rxGain: 0, // dBi. UNSURE
    sensitivity: loraSensitivity(62500, 8, 6), // noise figure 6 dB is UNSURE
    qualityRange: [-3, 17], // Game tuning
    relay: true,
  },
  cb: { // licence-free in Austria: 4 W FM, no repeaters (Fernmeldebuero, FSB-LN)
    id: 'cb',
    freqMHz: 27.065, // channel 9
    eirp: 36 - 18, // 4 W into a handheld whip that is far too short for 11 m. UNSURE
    rxGain: -18, // dBi. UNSURE
    sensitivity: -107, // external noise, not the receiver, sets the limit on 27 MHz. UNSURE
    qualityRange: [-6, 24],
    relay: false,
  },
  vhf: { // amateur radio, 2 m FM handheld with 5 W
    id: 'vhf',
    freqMHz: 145.5,
    eirp: 37 - 3, // short helical antenna. UNSURE
    rxGain: -5, // dBi. UNSURE
    sensitivity: -119,
    qualityRange: [-6, 24],
    relay: false,
  },
  uhf: { // amateur radio, 70 cm FM handheld with 5 W
    id: 'uhf',
    freqMHz: 433.5,
    eirp: 37 - 1, // UNSURE
    rxGain: -5, // dBi. UNSURE
    sensitivity: -119,
    qualityRange: [-6, 24],
    relay: false,
  },
};

/** Free-space loss in dB, distance in metres. */
export function freeSpaceLoss(distance: number, freqMHz: number) {
  return 20 * Math.log10((4 * Math.PI * Math.max(distance, 1) * freqMHz * 1e6) / C);
}

/** Knife-edge loss in dB, ITU-R P.526. */
export function knifeEdgeLoss(v: number) {
  if (v <= -0.78) return 0;
  const u = v - 0.1;
  return Math.max(0, 6.9 + 20 * Math.log10(Math.sqrt(u * u + 1) + u));
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

// Scratch profile, reused so that a link allocates almost nothing.
let profile = new Float64Array(MAX_SAMPLES + 1);

// Edge with the largest v strictly between samples i0 and i1, seen from heights y0 and y1.
function worstEdge(i0: number, y0: number, i1: number, y1: number, step: number, lambda: number) {
  const span = i1 - i0;
  let best = -1;
  let bestV = -Infinity;
  for (let i = i0 + 1; i < i1; i++) {
    const f = (i - i0) / span;
    const excess = profile[i] - (y0 + (y1 - y0) * f);
    const v = excess * Math.sqrt(2 / (lambda * span * step * f * (1 - f)));
    if (v > bestV) {
      bestV = v;
      best = i;
    }
  }
  return { i: best, v: bestV };
}

/**
 * Link between two antennas.
 * a, b: {x, z, h}, h = antenna height above ground in m.
 * env: {groundAt(x,z), clutterAt?(x,z)}; clutterAt = building height above ground.
 * opts: {mode: 'pmr' | 'mesh' | mode object, step, maxSamples}
 *
 * worst.excess: metres the critical point rises above the line of sight, negative if below it.
 * los: the line clears terrain and buildings. blockedBy: 'terrain' | 'building' | null.
 */
export function link(a: Antenna, b: Antenna, env: Surroundings, opts: { mode?: ModeId | Mode; step?: number; maxSamples?: number } = {}): Link {
  const mode = typeof opts.mode === 'object' ? opts.mode : MODES[opts.mode ?? 'pmr'];
  if (!mode) throw new Error(`Unknown radio mode: ${opts.mode}`);
  // Fixed direction, so that both directions give the identical result.
  if (a.x > b.x || (a.x === b.x && a.z > b.z)) [a, b] = [b, a];

  const { groundAt, clutterAt } = env;
  const lambda = C / (mode.freqMHz * 1e6);
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const flat = Math.hypot(dx, dz);
  const groundA = groundAt(a.x, a.z);
  const groundB = groundAt(b.x, b.z);
  const ya = groundA + a.h;
  const yb = groundB + b.h;
  const distance = Math.hypot(flat, yb - ya);
  const free = freeSpaceLoss(distance, mode.freqMHz);

  let excessLoss = 0;
  let worstV = -Infinity;
  let worst: Link['worst'] = null;
  let fresnel = 1;
  let blockedBy: Obstacle | null = null;

  if (flat >= 1) {
    const bulge = 1 / (2 * K * EARTH_RADIUS);
    const invFlat = 1 / flat;

    // Records one point of the path. Returns its diffraction parameter v.
    const check = (d: number, top: number, kind: Obstacle) => {
      const rest = flat - d;
      const excess = top - (ya + (yb - ya) * d * invFlat);
      const s = Math.sqrt((lambda * d * rest) * invFlat); // first Fresnel radius
      const ratio = excess / s;
      fresnel = Math.min(fresnel, -ratio);
      const v = ratio * Math.SQRT2;
      if (v > worstV) {
        worstV = v;
        worst = { x: a.x + dx * d * invFlat, z: a.z + dz * d * invFlat, excess };
        if (excess > 0) blockedBy = kind;
      }
      return v;
    };

    // 1. Terrain profile, plus roofs between the end zones.
    const cap = Math.max(2, opts.maxSamples ?? MAX_SAMPLES);
    const n = Math.min(cap, Math.max(2, Math.ceil(flat / (opts.step ?? DEFAULT_STEP))));
    if (profile.length < n + 1) profile = new Float64Array(n + 1);
    const step = flat / n;
    const zone = Math.min(END_ZONE, flat / 2);
    let sum = (groundA + groundB) / 2;
    let terrainV = -Infinity;
    let roofV = -Infinity;
    for (let i = 1; i < n; i++) {
      const d = i * step;
      const x = a.x + (dx * i) / n;
      const z = a.z + (dz * i) / n;
      const ground = groundAt(x, z);
      sum += ground;
      const top = ground + d * (flat - d) * bulge;
      profile[i] = top;
      terrainV = Math.max(terrainV, check(d, top, 'terrain'));
      if (clutterAt && d > zone && flat - d > zone && ya + (yb - ya) * d * invFlat - top < MAX_CLUTTER) {
        const height = clutterAt(x, z);
        if (height > 0) roofV = Math.max(roofV, check(d, top + height, 'building'));
      }
    }

    // 2. Terrain diffraction: main edge, then one more on each side (Deygout). P.526 has an
    // additional empirical constant for this construction; it is left out so that one sharp
    // ridge gives exactly J(v).
    let diffraction = 0;
    const main = worstEdge(0, ya, n, yb, step, lambda);
    const mainLoss = knifeEdgeLoss(main.v);
    if (mainLoss > 0) {
      const top = profile[main.i];
      const left = knifeEdgeLoss(worstEdge(0, ya, main.i, top, step, lambda).v);
      const right = knifeEdgeLoss(worstEdge(main.i, top, n, yb, step, lambda).v);
      diffraction = mainLoss + (1 - Math.exp(-mainLoss / 6)) * (left + right);
    }

    // 3. Buildings.
    let clutter = 0;
    if (clutterAt) {
      if (roofV > terrainV) {
        clutter += Math.min(MID_CLUTTER_CAP, knifeEdgeLoss(roofV) - knifeEdgeLoss(terrainV));
      }
      const endLoss = (end: Antenna, sign: 1 | -1) => {
        if (clutterAt(end.x, end.z) > end.h) {
          fresnel = 0;
          blockedBy ??= 'building';
          return INDOOR_LOSS;
        }
        let v = -Infinity;
        for (let s = END_STEP; s <= zone && s < flat; s += END_STEP) {
          const x = end.x + sign * dx * s * invFlat;
          const z = end.z + sign * dz * s * invFlat;
          const height = clutterAt(x, z);
          if (height > 0) v = Math.max(v, check(sign > 0 ? s : flat - s, groundAt(x, z) + height, 'building'));
        }
        return Math.min(END_CLUTTER_CAP, knifeEdgeLoss(v));
      };
      clutter += endLoss(a, 1) + endLoss(b, -1);
    }

    // 4. Ground reflection. Effective height = height above the mean terrain of the path,
    // so a hilltop station is not treated like one in the valley. UNSURE (simplification)
    const mean = sum / n;
    const ha = Math.max(a.h, ya - mean, 0.5);
    const hb = Math.max(b.h, yb - mean, 0.5);
    const planeEarth = 40 * Math.log10(flat) - 20 * Math.log10(ha * hb) - free;

    // Diffraction, reflection and clutter partly describe the same energy: reflection only
    // counts where it exceeds diffraction, and joins clutter as a root sum of squares. This is
    // a heuristic; it lands near 1 km PMR range in dense blocks and 5 km on open ground.
    excessLoss = diffraction + Math.hypot(Math.max(0, planeEarth - diffraction), clutter);
  }

  // A better antenna helps in both directions. Without one this adds nothing, so all handhelds stay exactly as they are.
  const own = (end: Antenna) => (end.gain === undefined ? 0 : end.gain - mode.rxGain);
  const rssi = mode.eirp + mode.rxGain + own(a) + own(b) - free - excessLoss;
  const margin = rssi - mode.sensitivity;
  const [q0, q1] = mode.qualityRange;
  return {
    distance,
    rssi,
    margin,
    quality: clamp01((margin - q0) / (q1 - q0)),
    los: blockedBy === null,
    fresnel: clamp01(fresnel),
    worst,
    ok: margin >= 0,
    blockedBy,
    excessLoss,
  };
}
