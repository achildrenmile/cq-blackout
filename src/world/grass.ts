import * as THREE from 'three';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point, Season } from '../core/events.ts';
import type { QualityName } from '../core/quality.ts';
import { air } from '../core/weather.ts';
import { climate } from '../core/climate.ts';
import { createRng } from '../core/rng.ts';
import { GRASS } from './look-ground.ts';
// Real blades around the player. Every tuft has a fixed place in the world and wraps to the far side of the ring when it falls behind;
// it is shrunk to nothing there, so nobody sees it jump. Lit like the ground, because its normals point up like those of the ground.
const RING: Record<QualityName, [number, number]> = { low: [800, 10], medium: [3000, 16], high: [6000, 22] };
const f = Math.fround, fract = (v: number) => v - Math.floor(v); // the noise of glsl.ts, so tufts grow where the shader paints grass
const hash21 = (x: number, y: number) => { x = f(fract(f(x * f(.1031)))); y = f(fract(f(y * f(.1030)))); const d = f(x * f(y + f(33.33)) + y * f(x + f(33.33))); x = f(x + d); y = f(y + d); return fract(f(f(x + y) * x)); };
const vnoise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash21(i, j), b = hash21(i + 1, j), c = hash21(i, j + 1), d = hash21(i + 1, j + 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; };
const step01 = (a: number, b: number, v: number) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
// Land cover class: how much people walk there, how dense and how tall it grows (0 open, 1 garden, 2 field, 3 forest, 4 water, 5 paved, 6 park)
const WEAR = [.35, .18, .02, .10, 0, .8, .24], DENSE = [.9, 1, .85, .16, 0, 0, 1], TALL = [.8, .62, 1.15, .7, 0, 0, .7];
const TINT: Partial<Record<Season, number[][]>> = { spring: [[1, 1, 1], [.76, .67, .45], [.43, .30, .20]], summer: [[.95, .95, .85], [1, .80, .35], [.39, .29, .19]], autumn: [[.86, .82, .70], [.62, .45, .27], [.67, .36, .16]] };
function tuft(low: boolean) {
  const P: number[] = [], N: number[] = [], T: number[] = [], I: number[] = [], r = createRng(17), blades = low ? 9 : 16;
  for (let i = 0; i < blades; i++) {
    const a = i * 2.4 + r(), o = .02 + r() * .26, h = .50 + r() * .50, lean = .03 + r() * .16, w = (low ? .015 : .0085) + r() * .005, cx = Math.cos(a), cz = Math.sin(a), t = a + 1.57 + (r() - .5) * 1.8, sx = Math.cos(t) * w, sz = Math.sin(t) * w, b = P.length / 3, x = cx * o, z = cz * o;
    const put = (k: number, s: number, y: number) => { P.push(x + cx * lean * k + sx * s, y, z + cz * lean * k + sz * s); N.push(cx * .10, 1, cz * .10); T.push(y); };
    put(0, -1, 0); put(0, 1, 0); if (low) { put(1, 0, h); I.push(b, b + 1, b + 2); } else { put(.34, -.8, h * .58); put(.34, .8, h * .58); put(1, 0, h); I.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 4); }
  }
  const g = new THREE.InstancedBufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['up', T, 1]] as [string, number[], number][]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(I); return g;
}
/** env = { coverAt, heightAt, roadGap(x, z) -> metres from the edge of the nearest road, blocked(x, z) } */
export function createGrass(ctx: Context, env: { coverAt: HeightAt; heightAt: HeightAt; roadGap: HeightAt; blocked: (x: number, z: number) => boolean }) {
  if (climate.snow) return null;
  const q = ctx.quality.name, low = q === 'low', [COUNT, R] = RING[q], uni = { gAt: { value: new THREE.Vector2(1e6, 0) }, gTime: { value: 0 }, gWind: { value: 0 } }, r = createRng(29), [A, B] = GRASS[climate.season]!.map((s) => s.split(',').map(Number)), tints = TINT[climate.season]!, dry = climate.season === 'autumn' ? .85 : 1;
  const g = tuft(low), root = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4), tone = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4), home = new Float32Array(COUNT * 2), cellX = new Int32Array(COUNT).fill(1e8), cellZ = new Int32Array(COUNT).fill(1e8);
  root.setUsage(THREE.DynamicDrawUsage); tone.setUsage(THREE.DynamicDrawUsage); g.setAttribute('root', root); g.setAttribute('tone', tone); g.instanceCount = COUNT;
  // Two rings: half of the tufts stand close to the player, where single blades are seen
  const inner = COUNT * .60 | 0, size = (i: number) => (i < inner ? R * .34 : R), nearSide = Math.ceil(Math.sqrt(inner)), farSide = Math.ceil(Math.sqrt(COUNT - inner));
  for (let i = 0; i < COUNT; i++) { const k = i < inner ? i : i - inner, n = i < inner ? nearSide : farSide, s = 2 * (size(i) + 1); home[i * 2] = ((k % n) + r()) / n * s; home[i * 2 + 1] = ((k / n | 0) + r()) / n * s; tone.array[i * 4 + 3] = r() * 6.283; }
  const m = new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float up; attribute vec4 root, tone; uniform vec2 gAt; uniform float gTime, gWind; varying vec3 vTone;`)
      .replace('#include <beginnormal_vertex>', 'float gc = cos(tone.w), gs = sin(tone.w); vec3 objectNormal = vec3(normal.x * gc - normal.z * gs, normal.y, normal.x * gs + normal.z * gc);')
      .replace('#include <begin_vertex>', `
        float gd = distance(root.xz, gAt), ring = float(gl_InstanceID) < ${inner.toFixed(1)} ? ${(R * .34).toFixed(2)} : ${R.toFixed(2)}, k = root.w * (1.0 - smoothstep(ring * 0.62, ring, gd)) * smoothstep(0.10, 0.55, gd);
        vec3 transformed = vec3(position.x * gc - position.z * gs, position.y, position.x * gs + position.z * gc) * vec3(0.75 + 0.6 * root.w, 1.0, 0.75 + 0.6 * root.w); transformed *= vec3(step(0.001, k), k, step(0.001, k));
        float gust = sin(gTime * (0.9 + gWind) - dot(root.xz, vec2(0.35, 0.22))) * 0.5 + 0.5, bow = up * up * k * (0.10 + gWind * (0.35 + 0.75 * gust) + (0.05 + 0.10 * gWind) * sin(gTime * (3.0 + 4.0 * gWind) + tone.w * 3.0));
        transformed += vec3(bow * 0.93, -bow * bow * 0.6, bow * 0.36) + root.xyz; vTone = tone.rgb * mix(0.60, 1.28, up);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTone;').replace('#include <color_fragment>', 'diffuseColor.rgb = vTone;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; ctx.scene.add(mesh);
  function grow(i: number, x: number, z: number) {
    const o = i * 4, n = vnoise(x * .11, z * .11) * .65 + vnoise(x * .53, z * .53) * .35, c = env.coverAt(x, z), h = hash21(Math.floor(x * 50), Math.floor(z * 50)), wear = WEAR[c] + (n - .5) * .9;
    root.array[o] = x; root.array[o + 1] = root.array[o + 3] = 0; root.array[o + 2] = z; const thick = (DENSE[c] ?? 0) * (1 - step01(.40, .66, wear)); if (h > thick || env.roadGap(x, z) < .30 || env.blocked(x, z)) return;
    const h2 = fract(h * 91.7), t = Math.min(1, Math.max(0, .42 + (n - .5) * 2 + (low ? 0 : vnoise(x * .037, z * .037) - .5) * 1.1 + (h2 - .5) * .9)), [tr, tg, tb] = c === 2 ? tints[1] : c === 3 ? tints[2] : tints[0], light = (.8 + .5 * fract(h * 37.3)) * (c === 3 ? 1.6 : 1.25);
    root.array[o + 1] = env.heightAt(x, z) - .015; root.array[o + 3] = (.10 + .11 * h2 * h2) * TALL[c] * dry * (.65 + .7 * n);
    tone.array[o] = (A[0] + (B[0] - A[0]) * t) * tr * light; tone.array[o + 1] = (A[1] + (B[1] - A[1]) * t) * tg * light; tone.array[o + 2] = (A[2] + (B[2] - A[2]) * t) * tb * light;
  }
  let lx = 1e9, lz = 1e9;
  return {
    mesh, reset() { cellX.fill(1e8); lx = 1e9; },
    update(t: number, p: Point, on: boolean) {
      mesh.visible = on; if (!on) return; uni.gAt.value.set(p.x, p.z); uni.gTime.value = t; uni.gWind.value = air.wind;
      if (Math.abs(p.x - lx) + Math.abs(p.z - lz) < .5) return; lx = p.x; lz = p.z; let any = false;
      for (let i = 0; i < COUNT; i++) { const s = 2 * (size(i) + 1), hx = home[i * 2], hz = home[i * 2 + 1], cx = Math.round((p.x - hx) / s), cz = Math.round((p.z - hz) / s); if (cx === cellX[i] && cz === cellZ[i]) continue; cellX[i] = cx; cellZ[i] = cz; grow(i, hx + cx * s, hz + cz * s); any = true; }
      if (any) root.needsUpdate = tone.needsUpdate = true;
    },
  };
}
