import type * as THREE from 'three';
import type { Bus } from './bus.ts';
import type { Quality } from './quality.ts';
import type { DayLight } from '../world/day2-light.ts';
import type { Power } from '../world/day3-power.ts';

/** What every createX(ctx) gets. main.ts makes it; the optional parts come from the module named beside them, and whoever starts earlier does without. */
export type Context = {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; quality: Quality; bus: Bus; rng: () => number;
  heightAt?: HeightAt; // world/terrain.ts
  shelter?: { value: THREE.Vector4 }; // world/sky.ts: entrance and direction of the Leuchtturm
  lamps?: Lamps; // world/look-air.ts, by way of world/scene.ts
  day?: DayLight; // world/day2-light.ts, only on the second day
  power?: Power; // world/day3-power.ts, only on the third day
  /** Day two only: no tree and no hedge here. */ bare?: (x: number, z: number) => boolean;
};
/** Height of the ground, metres. */
export type HeightAt = (x: number, z: number) => number;
/** The lamps in the yard as shader uniforms: place and reach, colour. */
export type Lamps = { lampLight: { value: THREE.Vector4[] }; lampColor: { value: THREE.Color[] } };
