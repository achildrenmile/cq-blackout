// The weather of the evening of day two, only by what it does: wind, snow or rain that grow stronger, a cup on the desk that trembles, a place far away from which the deep sound comes. The slope itself is never seen.
import * as THREE from 'three';
import { bySeason, climate } from '../core/climate.ts';
import type { Context } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import { SLOPE, STORM, type StormName } from './day2-ground.ts';
import { air, type Weather } from '../core/weather.ts';

/** Where the cup stands on the front desk, in metres of the rooms. */
const CUP: [number, number, number] = [2.12, 1.076, -3.37], TREMBLE = 7; // seconds

export function createStorm(ctx: Context, { rooms, weather }: { rooms: THREE.Object3D; weather: Weather }) {
  let name: StormName | null = null, shake = 0, left = 0;
  const wave = { value: 0 }, cup = new THREE.Group(), light = [1.0, .87, .69], hue = (hex: number, k = .62) => new THREE.Color(hex).multiply(new THREE.Color(...light)).multiplyScalar(k);
  { const g = new THREE.LatheGeometry([[.024, 0], [.035, .004], [.041, .092], [.037, .092], [.034, .02]].map(([x, y]) => new THREE.Vector2(x, y)), 18), n = g.attributes.normal, c = new Float32Array(n.count * 3), k = hue(0x4f6f86); for (let i = 0; i < n.count; i++) { const f = .62 + .3 * Math.max(0, n.getX(i) * .4 + n.getZ(i) * .6) + .25 * Math.max(0, n.getY(i)); c.set([k.r * f, k.g * f, k.b * f], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); // unlit like the rooms, whose light is baked
    const tea = new THREE.Mesh(new THREE.CircleGeometry(.0355, 24).rotateX(-Math.PI / 2).translate(0, .078, 0), new THREE.MeshBasicMaterial({ color: hue(0x5a2c10, .8) })); tea.material.onBeforeCompile = (s) => { s.uniforms.wave = wave; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = position.xz / 0.0355;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; uniform float wave;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float r = length(vC); diffuseColor.rgb *= 1.0 + 2.4 * wave * max(0.0, sin(r * 21.0 - 1.6)) * (1.1 - r); diffuseColor.rgb += vec3(0.30, 0.24, 0.17) * smoothstep(0.25, 0.0, length(vC - vec2(0.35, -0.3))); }'); }; tea.material.customProgramCacheKey = () => 'tea';
    cup.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), tea); cup.position.set(...CUP); rooms.add(cup); }
  return {
    get name() { return name; }, /** 0..1: how hard the cup trembles at this moment, for its rattle. */ get tremble() { return shake; },
    /** The cup is on the desk, or not. */ cup(on: boolean) { cup.visible = on; },
    /** Asks for a step of the storm; null gives the weather back. Asking again for the same one does nothing. now: at once, after a cut or a saved game. */
    ask(wish: StormName | null, now = false) { if (wish === name && !now) return; name = wish; const s = wish && bySeason(STORM)[wish]; if (s && now && !climate.snow && s.air.fall! > .3) air.wet = 1; /* it has rained for a while: the yard is full of water */ weather.burst(s ? now ? { ...s, over: .01 } : s : null); },
    /** Far away the slope goes: the cup trembles. Gives the place and the seconds the sound needs, for whoever plays it. */
    rumble(p: Point, seconds = TREMBLE) { left = seconds; const far = Math.hypot(SLOPE.x - p.x, SLOPE.z - p.z); return { ...SLOPE, far, late: far / 340 }; },
    /** Where the deep sound comes from, for somebody who looks along yaw: -1 left to 1 right. */
    side(p: Point & { yaw: number }) { const dx = SLOPE.x - p.x, dz = SLOPE.z - p.z; return (dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / Math.hypot(dx, dz); },
    update(dt: number, t: number) { left = Math.max(0, left - dt); const u = 1 - left / TREMBLE; shake = left ? Math.min(1, u * 5) * Math.min(1, (1 - u) * 2.2) : 0; wave.value = shake * (.65 + .35 * Math.sin(t * 43)); if (!cup.visible) return; const k = shake * .0011; cup.position.set(CUP[0] + k * Math.sin(t * 97), CUP[1] + k * .6 * Math.abs(Math.sin(t * 71)), CUP[2] + k * Math.sin(t * 83 + 1)); cup.rotation.y = shake * .03 * Math.sin(t * 61); },
  };
}
