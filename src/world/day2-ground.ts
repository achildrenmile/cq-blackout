// Numbers of day two on the real map, for the brook and for the storm. Pure, runs in Node; only day two may import this.
import type { Point } from '../core/events.ts';
import type { Burst } from '../core/weather.ts';

/** Where the brook runs, from west to east, as x, z on the map; the street lies between the two parts. */
export const BROOK: [number, number][][] = [[[-1962, 9], [-1945, 9.6], [-1930, 10.2], [-1916, 10.4], [-1907.6, 10.8]], [[-1899.6, 11.6], [-1890, 13.2], [-1876, 15.6], [-1862, 17.2], [-1846, 18.4]]];
/** Middle of the bridge. */
export const BRIDGE = { x: -1903.6, z: 11.2 };
export const HALF = .75, WALL = .28; // metres: half the water, how thick the walls are

/** Pushes whoever wants to walk through the water back to his side. */
export function brookBlocks<P extends Point>(p: P, r: number): P {
  const near = HALF + WALL + r; if (Math.abs(p.z - 13) > 9 || Math.abs(p.x - BRIDGE.x) > 65) return p;
  for (const part of BROOK) for (let i = 1; i < part.length; i++) {
    const [ax, az] = part[i - 1], ex = part[i][0] - ax, ez = part[i][1] - az, t = Math.min(1, Math.max(0, ((p.x - ax) * ex + (p.z - az) * ez) / (ex * ex + ez * ez))), dx = p.x - ax - ex * t, dz = p.z - az - ez * t, d = Math.hypot(dx, dz);
    if (d < near) { const l = Math.hypot(ex, ez), side = dx * -ez + dz * ex < 0 ? -1 : 1, nx = d > .05 ? dx / d : side * -ez / l, nz = d > .05 ? dz / d : side * ex / l; p.x = ax + ex * t + nx * near; p.z = az + ez * t + nz * near; }
  }
  return p;
}

/** still: before it, nothing moves. first: a few flakes or drops and the first gust. strong, heavy: more and more. after: it goes on evenly. */
export type StormName = 'still' | 'first' | 'strong' | 'heavy' | 'after';
/** What the air does, and how many seconds until it is there. */
export const STORM: Record<'winter' | 'summer', Record<StormName, Burst>> = {
  winter: { still: { air: { cloud: 1, fall: 0, wind: .05, fog: .05, thunder: 0 }, over: 20 }, first: { air: { cloud: 1, fall: .4, wind: .15, fog: .08, thunder: 0 }, over: 30 }, strong: { air: { cloud: 1, fall: .8, wind: .4, fog: .2, thunder: 0 }, over: 40 }, heavy: { air: { cloud: 1, fall: 1, wind: .75, fog: .38, thunder: 0 }, over: 40 }, after: { air: { cloud: 1, fall: .7, wind: .2, fog: .2, thunder: 0 }, over: 60 } },
  summer: { still: { air: { cloud: 1, fall: 0, wind: .03, fog: .05, thunder: 0 }, over: 15 }, first: { air: { cloud: 1, fall: .15, wind: .85, fog: .05, thunder: .3 }, over: 10 }, strong: { air: { cloud: 1, fall: .75, wind: .9, fog: .1, thunder: 1 }, over: 20 }, heavy: { air: { cloud: 1, fall: 1, wind: 1, fog: .2, thunder: 1 }, over: 20 }, after: { air: { cloud: 1, fall: .45, wind: .2, fog: .1, thunder: 0 }, over: 60 } },
};
/** The slope above the houses of the Stollenweg, from where the deep sound comes: x, height, z. */
export const SLOPE = { x: -2230, y: 120, z: -330 };
