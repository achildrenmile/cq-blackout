import { raw } from '../core/post.ts';
import type { Context } from '../core/context.ts';
import type { World } from './scene.ts';
import { climate } from '../core/climate.ts';
import { fireAt } from './places.ts';
import { air } from '../core/weather.ts';
import { DAY2 } from '../core/flags.ts';
import * as THREE from 'three';
// What hangs in the cold air: halos around lamps, the beam of the flood light, breath. Additive quads, two draw calls.
const HALO = 24, PUFFS = 48;
export const lampLight = { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, -999, 0, 0)) }, lampColor = { value: Array.from({ length: 5 }, () => new THREE.Color(0, 0, 0)) };
type Vec = { x: number; y: number; z: number };
type Rgb = [number, number, number];
export function createAir(ctx: Context, { site, terrain }: Pick<World, 'site' | 'terrain'>) {
  const { scene, camera, quality } = ctx, pos = new Float32Array(HALO * 4 * 3), col = new Float32Array(HALO * 4 * 3), siz = new Float32Array(HALO * 4), uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < HALO; i++) { uv.push(-1, -1, 1, -1, 1, 1, -1, 1); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('glow', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(siz, 1)); g.setAttribute('corner', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const halo = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 glow; attribute vec2 corner; attribute float size; varying vec3 c; varying vec2 u; void main(){ c = glow; u = corner; vec4 v = viewMatrix * vec4(position, 1.0); v.xyz += normalize(-v.xyz) * min(0.9, -v.z * 0.2); v.xy += corner * size; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'varying vec3 c; varying vec2 u; void main(){ float r = length(u); float a = max(0.0, 1.0 - r); gl_FragColor = vec4(c * (a * a * a * 0.30 + exp(-r * r * 60.0) * 0.5), 1.0); ' + raw() + ' }' }));
  halo.frustumCulled = false; halo.renderOrder = 6; scene.add(halo);
  const put = (i: number, x: number, y: number, z: number, s: number, r: number, gr: number, b: number) => { for (let k = 0; k < 4; k++) { pos.set([x, y, z], (i * 4 + k) * 3); col.set([r, gr, b], (i * 4 + k) * 3); siz[i * 4 + k] = s; } };
  const yAt = (x: number, z: number) => { const w = site.world(x, z); return { x: w.x, z: w.z, y: terrain.heightAt(w.x, w.z) }; };
  const m = yAt(10.9, 5), lamps: [Vec, number, Rgb][] = [[{ ...m, y: m.y + 6.2 }, 4.6, [1, .86, .66]], [{ ...yAt(0, 1.4), y: site.base + 2.5 }, 2.4, [.8, .5, .24]], [(() => { const f = yAt(...fireAt(climate.season)); f.y += 1.15; return f; })(), 2.6, [1, .42, .12]], [(() => { const f = yAt(-9, 6.5); f.y += 2.4; return f; })(), 2.4, [.55, .4, .24]]];
  lamps.forEach(([p, s, c], i) => { put(i, p.x, p.y, p.z, s, ...c); lampLight.value[i].set(p.x, p.y, p.z, [26, 6, 7, 6][i]); lampColor.value[i].setRGB(...c); }); g.attributes.position.needsUpdate = true;
  // Beam of the flood light: a cone that is brightest where it is seen through its middle
  const a = new THREE.Vector3(m.x, m.y + 6.15, m.z), t = yAt(-3, 9), dir = new THREE.Vector3(t.x - a.x, t.y - a.y, t.z - a.z).normalize(), LEN = 13, cone = new THREE.Mesh(new THREE.ConeGeometry(8.2, LEN, 40, 1, true).translate(0, -LEN / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 n, v; varying float d; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; d = -position.y; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec3 n, v; varying float d; void main(){ float f = abs(dot(normalize(n), normalize(v))); float k = pow(f, 2.2) * exp(-d * 0.26) * smoothstep(${LEN.toFixed(1)}, 5.0, d) * smoothstep(0.0, 0.5, d); gl_FragColor = vec4(vec3(1.0, 0.86, 0.66) * k * 0.20, 1.0); ${raw()} }` }));
  cone.position.copy(a); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); cone.renderOrder = 6; if (quality.name !== 'low') scene.add(cone);
  // Breath: a few soft puffs in front of the faces nearby
  const puffs = Array.from({ length: PUFFS }, () => ({ age: 9, x: 0, y: 0, z: 0, vx: 0, vz: 0 })), dummy = new THREE.Object3D(), soft = document.createElement('canvas'); soft.width = soft.height = 64;
  { const c = soft.getContext('2d')!, f = c.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,255,255,.8)'); f.addColorStop(.4, 'rgba(255,255,255,.32)'); f.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = f; c.fillRect(0, 0, 64, 64); }
  const breath = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(soft), color: 0x8d949c, transparent: true, depthWrite: false, opacity: 0 }) /* unlit: under a lamp it would hide the face */, PUFFS); breath.frustumCulled = false; breath.renderOrder = 7; breath.visible = false; if (climate.season !== 'summer') scene.add(breath);
  if (DAY2) ctx.day?.air({ halo: halo.material, cone: cone.material, breath: breath.material });
  let live = 1; const power = (k: number) => { live = k; for (const i of [0, 1, 3]) { const [p, s, c] = lamps[i], q = c.map((v) => v * k) as Rgb; put(i, p.x, p.y, p.z, s, ...q); lampColor.value[i].setRGB(...q); } cone.visible = k > 0.5; };
  const heads = new WeakMap<THREE.Object3D, { b: THREE.Object3D; at: number }>(), v = new THREE.Vector3(); let next = 0, folk: THREE.Object3D | null | undefined = null;
  return { halo, update(dt: number, time: number) {
    if (site.live !== live) power(site.live);
    const f = .85 + .15 * Math.sin(time * 9.1) * Math.sin(time * 5.3); if (climate.season === 'summer') put(2, lamps[2][0].x, lamps[2][0].y - .24, lamps[2][0].z, .9, .7, .5, .22); else put(2, lamps[2][0].x, lamps[2][0].y, lamps[2][0].z, 2.6, f, .42 * f, .12 * f); g.attributes.position.needsUpdate = g.attributes.glow.needsUpdate = g.attributes.size.needsUpdate = true;
    const cold = Math.min(1, Math.max(0, (5 - air.temp) / 5)); breath.visible = cold > 0; if (!cold || climate.season === 'summer') return; breath.material.opacity = .07 + .15 * cold; // from 5 degrees down
    folk ??= scene.getObjectByName('people');
    for (const r of folk?.children ?? []) {
      if (!r.visible || (r as THREE.InstancedMesh).isInstancedMesh || r.userData.warm) continue; let h = heads.get(r); if (!h) { const b = r.getObjectByName('Head'); if (!b) continue; heads.set(r, (h = { b, at: time + Math.random() * 3 })); }
      if (time < h.at) continue; h.at = time + 2.6 + Math.random() * 1.6; v.setFromMatrixPosition(h.b.matrixWorld); if (v.distanceTo(camera.position) > (quality.name === 'low' ? 6 : 12)) continue;
      const e = h.b.matrixWorld.elements, b = r.rotation.y, way = e[4] * Math.sin(b) + e[6] * Math.cos(b) < 0 ? -1 : 1, a = Math.atan2(e[4] * way, e[6] * way); /* where the face looks */ for (let k = 0; k < 3; k++) { const q = puffs[next++ % PUFFS], s = Math.sin(a), c = Math.cos(a); Object.assign(q, { age: -k * .16, x: v.x + s * .14, y: v.y + .015, z: v.z + c * .14, vx: s * .20 + c * .34, vz: c * .20 - s * .34 }); /* from the mouth past the cheek, so that the eyes stay clear */ }
    }
    puffs.forEach((q, i) => { q.age += dt; const on = q.age > 0 && q.age < 1.9, l = Math.max(0, q.age); if (on) { const d = 1 - Math.exp(-l * 1.6); dummy.position.set(q.x + q.vx * d, q.y + l * .10, q.z + q.vz * d); } const s = on ? (.08 + .24 * Math.sqrt(l)) * Math.min(1, (1.9 - l) * 1.6) : 0; dummy.quaternion.copy(camera.quaternion); dummy.scale.setScalar(s); dummy.updateMatrix(); breath.setMatrixAt(i, dummy.matrix); }); breath.instanceMatrix.needsUpdate = true;
  } };
}
