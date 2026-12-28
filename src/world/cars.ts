import * as THREE from 'three';
import { climate } from '../core/climate.ts';
import { wetness } from '../core/weather.ts';
import { NOISE_GLSL } from './glsl.ts';
import { SHAPES, build } from './car-shapes.ts';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point } from '../core/events.ts';
// Parked cars around the player: paint, plates and where they stand. Their shapes: car-shapes.ts
function paintwork(low: boolean) {
  const m = new THREE.MeshStandardMaterial({ roughness: .3, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.gWet = wetness; s.uniforms.plates = { value: plateTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; varying float vPart, vPlate; varying vec3 cP, cN;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vPart = part; vPlate = part > 5.5 ? part - 5.0 : 1.0; cP = position; cN = normal;${climate.snow ? ' if (part < 1.5) transformed.y += 0.055 * smoothstep(0.75, 0.95, normal.y);' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vPart; varying vec3 cP, cN; uniform float gWet; uniform sampler2D plates; float cR = 0.3, cM = 0.0, cShine = 1.0;${climate.snow ? NOISE_GLSL : ''}
      varying float vPlate; float gPlate(float fr){ return vPlate * (fr > 0.0 ? 0.415 : 0.50); }
      float gap(float d){ float w = fwidth(d) + 0.0035; return (1.0 - smoothstep(0.0, w, abs(d))) * min(1.0, 0.007 / w); }`)
      .replace('#include <color_fragment>', `
        { int k = int(vPart + 0.5); vec3 n = normalize(cN); float side = step(0.6, abs(n.z));
          if (k == 0) { diffuseColor.rgb = vColor.rgb; cR = 0.34; // doors, bonnet and boot are drawn as gaps
            float door = max(max(gap(cP.x - 0.95 + cP.y * 0.12), gap(cP.x + 0.12)), gap(cP.x + 1.10 - max(0.0, cP.y - 0.55) * 0.35)) * step(0.30, cP.y) * step(cP.y, 0.95) * side, lid = gap(abs(cP.z) - 0.66) * step(0.75, n.y) * step(1.0, cP.x);
            diffuseColor.rgb *= 1.0 - 0.8 * max(door, lid); diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.24, 0.62, cP.y)); float trim = 1.0 - smoothstep(0.285, 0.295, cP.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018), trim); cR = mix(cR, 0.8, trim); cShine = 1.0 - 0.9 * trim; }
          else if (k == 1) { diffuseColor.rgb = vec3(0.010, 0.012, 0.015); cR = 0.10; cShine = 1.6; }
          else if (k == 2) { diffuseColor.rgb = vec3(0.016); cR = 0.85; cShine = 0.1; }
          else if (k == 3) { diffuseColor.rgb = vec3(0.42, 0.43, 0.45); cR = 0.42; cM = 0.5; }
          else if (k == 4) { float b = fract(cP.y * 18.0); diffuseColor.rgb = vec3(0.20, 0.215, 0.235) * (0.6 + 0.4 * smoothstep(0.1, 0.5, abs(b - 0.5) * 2.0)); cR = 0.16; cShine = 1.6; }
          else if (k == 5) { diffuseColor.rgb = vec3(0.13, 0.006, 0.007) * (0.6 + 0.4 * step(0.5, fract(cP.y * 22.0))); cR = 0.12; cShine = 1.4; }
          else { float fr = cP.x > 0.0 ? 1.0 : -1.0; vec2 q = vec2(0.5 - cP.z * fr / (0.52 * vPlate), (cP.y - gPlate(fr)) / (0.11 * vPlate)); q.y = (q.y + floor(fract(vColor.r * 97.0 + vColor.b * 31.0) * 4.0)) / 4.0; diffuseColor.rgb = texture2D(plates, q).rgb * 0.75; cR = 0.6; cShine = 0.3; }
          ${climate.snow ? `float sn = vPart < 1.5 || vPart > 3.5 ? smoothstep(0.58, 0.80, n.y + (fbm(cP.xz * 2.7 + vColor.rg * 9.0) - 0.5) * 0.7) : 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.70, 0.74, 0.80) * (0.86 + 0.2 * vnoise(cP.xz * 17.0)), sn); cR = mix(cR, 0.95, sn); cShine *= 1.0 - sn;` : 'cR *= 1.0 - 0.45 * gWet;'} }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cM;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 V = normalize(vViewPosition), r = inverseTransformDirection(reflect(-V, normal), viewMatrix); float f = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(V, normal)), 5.0); // the night sky in the paint
          vec3 sky = mix(vec3(0.115, 0.135, 0.175), vec3(0.030, 0.042, 0.075), smoothstep(0.0, 0.55, r.y)) * smoothstep(-0.12, 0.04, r.y) + vec3(0.012); totalEmissiveRadiance += sky * f * cShine${low ? '' : `
          #ifdef USE_ENVMAP
          * 0.25
          #endif
          `}; }`);
  };
  return m;
}
// Colours as in the Austrian car fleet (Statistik Austria 2023: grey 33 %, black 23 %, white 17 %, blue and red 10 % each), with less red.
const COLOURS = ['#8f959b', '#6d737a', '#5e646b', '#a2a7ab', '#3a4149', '#474d54', '#7c8288', '#15171a', '#1c1f23', '#24282d', '#101214', '#1a1d21', '#b4b6b5', '#adb0b0', '#babab7', '#a9acac', '#2a3d58', '#1c2b46', '#34506f', '#5a2022', '#5a4f45', '#34463f'];
// Number plates: white, red lines above and below, blue field, AB for Auenbruck, a district that does not exist. The letter Q is never issued, so no plate is a real one.
function plateTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 4 * 108; const g = c.getContext('2d')!; ['000 CQ', '123 QQ', '404 QX', '777 QO'].forEach((n, i) => { const y = i * 108; g.fillStyle = '#eceded'; g.fillRect(0, y, 512, 108); g.fillStyle = '#c4161c'; for (const [a, h] of [[4, 5], [13, 5], [90, 5], [99, 5]]) g.fillRect(44, y + a, 468, h); g.fillStyle = '#1b3f94'; g.fillRect(0, y, 42, 108); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('A', 21, y + 94); g.fillStyle = '#111'; g.font = 'bold 72px "DejaVu Sans Condensed", "Arial Narrow", sans-serif'; g.fillText('AB', 96, y + 80); g.fillText(n, 320, y + 80, 330); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.anisotropy = 4; return t;
}
/** Where a car stands: a is its direction, c a number 0..1 that decides shape and colour. */
export type Spot = { x: number; z: number; a: number; c: number };
/** hx: half its length; q: standing on the ground with four wheels. */
export type ParkedCar = Spot & { shape: number; paint: string; hx: number; y: number; q: THREE.Quaternion };
export type Shell = { position: Float32Array; normal: Float32Array; part: Float32Array };
const shell = (a: Shell) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3)); g.setAttribute('part', new THREE.BufferAttribute(a.part, 1)); return g; };
/** Parked cars near the player. o = { x, z, y, a, c (0..1), ... }: place() adds shape, colour and the tilt of the ground. shells: [near, far] per shape, as arrays (carShells() in crew.ts). */
export function createCars(ctx: Context, terrain: { heightAt: HeightAt }, shells: Shell[][], CAP = 700) {
  const q = ctx.quality.name, NEAR = { low: 26, medium: 42, high: 70 }[q], mat = paintwork(q === 'low'), scene = ctx.scene;
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; scene.add(o); return o; }, white = new THREE.Color();
  const near = shells.map((s) => inst(shell(s[0]), mat, 90)), far = shells.map((s) => inst(shell(s[1]), mat, CAP)); for (const o of [...near, ...far]) { o.setColorAt(0, white); o.receiveShadow = true; } for (const o of near) o.castShadow = true; if (q !== 'low') for (const o of far) o.castShadow = true;
  const dark = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  dark.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <color_fragment>', 'vec2 e = abs(vQ) - vec2(1.75, 0.50); float d = length(max(e, 0.0)); diffuseColor.a = 0.88 * pow(1.0 - clamp(d / 0.85, 0.0, 1.0), 1.7);'); };
  const contact = inst(new THREE.PlaneGeometry(5.4, 2.8).rotateX(-Math.PI / 2), dark, CAP); contact.renderOrder = 1;
  const M = new THREE.Matrix4(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), col = new THREE.Color();
  return {
    all: [...near, ...far, contact], NEAR,
    place(spot: Spot) { const o = spot as ParkedCar; // four wheels on the ground
      const pick = o.c * 97 % 1; o.shape = pick < .44 ? 0 : pick < .70 ? 1 : pick < .92 ? 2 : 3; o.paint = COLOURS[(o.c * 31 % 1) * COLOURS.length | 0]; const s = SHAPES[o.shape], cx = Math.cos(o.a), cz = -Math.sin(o.a), h = (a: number, b: number) => terrain.heightAt(o.x + cx * a - cz * b, o.z + cz * a + cx * b), f = h(1.35, 0), r = h(-1.35, 0), l = h(0, -.8), t = h(0, .8);
      o.hx = s.f * (s.size ?? 1); X.set(cx, (f - r) / 2.7, cz).normalize(); Z.set(-cz, (t - l) / 1.6, cx).normalize(); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y); o.q = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z)); o.y = (f + r + l + t) / 4 + .085; return o;
    },
    fill(map: Map<number, ParkedCar[]>, p: Point, reach: number) {
      for (const m of near) m.count = 0; for (const m of far) m.count = 0; let n = 0;
      for (const l of map.values()) for (const o of l) { const d = (o.x - p.x) ** 2 + (o.z - p.z) ** 2; if (d > reach * reach || n >= CAP) continue; const m = d < NEAR * NEAR && near[o.shape].count < 90 ? near[o.shape] : far[o.shape]; M.compose(V.set(o.x, o.y, o.z), o.q, S); m.setMatrixAt(m.count, M); m.setColorAt(m.count++, col.set(o.paint)); M.elements[13] -= .02; contact.setMatrixAt(n++, M); }
      contact.count = n; contact.instanceMatrix.needsUpdate = true; for (const m of [...near, ...far]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
    },
  };
}
export const carTriangles = () => SHAPES.map((s) => [build(s, true), build(s, false)].map((g) => g.attributes.position.count / 3));
