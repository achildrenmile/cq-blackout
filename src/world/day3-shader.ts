// Day three: how a shader asks whether a place has power. For day3-power.ts and the lights it makes.
import type * as THREE from 'three';
import { AREAS } from './day3-quarters.ts';

type Is<T> = { value: T };
export type PowerUniforms = { areaMap: Is<THREE.DataTexture>; areaBox: Is<THREE.Vector4>; supply: Is<THREE.Vector4[]>; saving: Is<number[]>; relief: Is<THREE.Vector4>; powerClock: Is<number>; dayGlow: Is<number> };
/** For vertex shaders. powerAt: brightness 0..1 and how brown, for a place on the map and a number 0..1 that is different in every house: it says when its turn comes.
 * supplyAt: the numbers of an area at a place, there with more voltage if the relief is near. savingAt: how far a house has gone down to one lamp, 0..1. */
export const POWER_GLSL = `uniform sampler2D areaMap; uniform vec4 areaBox, relief; uniform vec4 supply[${AREAS.length}]; uniform float saving[${AREAS.length}]; uniform float powerClock;
vec4 supplyAt(vec2 p, int area){ vec4 s = supply[area]; s.y = mix(s.y, 1.0, relief.w * (1.0 - smoothstep(relief.z * 0.6, relief.z, distance(p, relief.xy)))); return s; }
int areaOf(vec2 p){ return int(texture2D(areaMap, (p - areaBox.xy) / areaBox.zw).r * 255.0 + 0.5); }
vec2 powerOf(vec4 s, float seed){ float h = 0.01 + 0.98 * fract(seed * 97.31 + 0.137), x = (s.x * (1.0 + s.w) - h) / max(s.w, 1e-4); if (x <= 0.0) return vec2(0.0);
  float strike = x < 1.0 ? step(0.45, fract(x * 2.5 + h * 7.0)) : 1.0, n = fract(sin(floor(powerClock * 14.0 + h * 50.0) * 12.9898 + h * 78.233) * 43758.5453); return vec2(strike * s.y * (1.0 - 0.85 * s.z * step(0.45, n)), 1.0 - s.y); }
vec2 powerAt(vec2 p, float seed){ return powerOf(supplyAt(p, areaOf(p)), seed); }
float savingOf(int area, float seed){ return clamp((saving[area] * 1.06 - fract(seed * 57.77 + 0.31)) / 0.06, 0.0, 1.0); }`;
/** For fragment shaders: the colour of a lamp with too little voltage. */
export const BROWN_GLSL = 'vec3 browned(vec2 power){ return mix(vec3(1.0), vec3(1.0, 0.70, 0.40), min(1.0, power.y * 1.6)) * power.x; }';
/** Exchanges one piece of a shader made elsewhere, and says so if it has been rewritten (test/day3-power.test.ts looks for them too). */
export function swap(code: string, from: string, to: string) { if (!code.includes(from)) console.warn('power: a shader has changed, not found:', from); return code.replaceAll(from, to); }
/** What the shaders of city.ts, landmarks.ts and interior.ts say about the mains of the evening, and what stands there on day three. */
export const PIECES = {
  wall: 'power = grid.w * step(grid.z, distance(vP.xz, grid.xy) * (0.75 + 0.5 * vA.z));', glow: 'glow = (1.0 + 1.5 * smoothstep(30.0, 150.0, dist)) * L.a *',
  road: 'float on = grid.w * step(grid.z, distance(p, grid.xy) * (0.75 + 0.5 * vR.z));', tower: 'grid.w * step(grid.z, distance(mP.xz, grid.xy))', room: 'vec3 light = soften(vL, 0.9, 1.6)', begin: '#include <begin_vertex>', common: '#include <common>',
} as const;
