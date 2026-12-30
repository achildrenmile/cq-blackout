// The brook at the low end of the Zirbengasse and the bridge of the street over it. The real map has neither, and its ground is an even slope: so the brook runs along the slope between two low walls that stand on the ground, and vanishes under the street between two railings. Nothing of the map is changed, no saved place lies in it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bySeason, climate } from '../core/climate.ts';
import { box, tube } from './site.ts';
import { BRIDGE, BROOK, HALF, WALL, brookBlocks } from './day2-ground.ts';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point } from '../core/events.ts';

const HIGH = .42, SEEN = 230; // metres: how high the walls are, how far one sees them
export function createBrook(ctx: Context, heightAt: HeightAt) {
  ctx.bare = (x, z) => { const q = brookBlocks({ x, z }, 1.1); return q.x !== x || q.z !== z; }; // no tree and no hedge of the map in the water
  const stone: THREE.BufferGeometry[] = [], P: number[] = [], U: number[] = [], snow = climate.snow, greys = ['#5b5a55', '#66645d', '#514f4b', '#6d6a62'], o = BRIDGE, oy = heightAt(o.x, o.z); let n = 0;
  for (const part of BROOK) {
    const at: { x: number; z: number; nx: number; nz: number; y: number; s: number }[] = []; let s = 0;
    for (let i = 1; i < part.length; i++) { const [ax, az] = part[i - 1], [bx, bz] = part[i], l = Math.hypot(bx - ax, bz - az), k = Math.ceil(l / 1.6); for (let j = i === 1 ? 0 : 1; j <= k; j++) { const x = ax + (bx - ax) * j / k, z = az + (bz - az) * j / k; at.push({ x, z, nx: -(bz - az) / l, nz: (bx - ax) / l, y: heightAt(x, z), s: s + l * j / k }); } s += l; }
    at.forEach((q, i) => {
      if (!i) return; const p = at[i - 1], len = Math.hypot(q.x - p.x, q.z - p.z), turn = Math.atan2(-(q.z - p.z), q.x - p.x);
      for (const m of [1, -1]) { const d = HALF + WALL / 2, x = (p.x + q.x) / 2 + q.nx * d * m, z = (p.z + q.z) / 2 + q.nz * d * m, y = heightAt(x, z), rough = ((i * 7 + (m > 0 ? 3 : 0)) % 5 - 2) * .015; stone.push(box(len + .04, HIGH + .6, WALL, x - o.x, y - oy + (HIGH - .6) / 2 + rough, z - o.z, greys[n++ % 4], turn)); if (snow) stone.push(box(len + .05, .09, WALL + .05, x - o.x, y - oy + HIGH + .03 + rough, z - o.z, '#c9d1dc', turn)); }
      const w = (a: typeof p, m: number) => { P.push(a.x + a.nx * HALF * m - o.x, a.y - oy + .16, a.z + a.nz * HALF * m - o.z); U.push(m, a.s); }; w(p, -1); w(q, -1); w(q, 1); w(p, -1); w(q, 1); w(p, 1);
    });
    for (let i = 1; i < at.length; i += 2) for (const k of [0, 1]) { const q = at[i], r = .07 + .05 * ((i * 5 + k * 3) % 4) / 3, a = ((i * 3 + k * 5) % 7) / 7 * 1.1 - .55, g = new THREE.DodecahedronGeometry(r).scale(1.3, .7, 1).translate(q.x + k * .7 - o.x + q.nx * a, q.y - oy + .17, q.z - o.z + q.nz * a), c = new THREE.Color(greys[(i + k) % 4]), n = g.attributes.position.count, col = new Float32Array(n * 3); for (let j = 0; j < n; j++) col.set([c.r, c.g, c.b], j * 3); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); stone.push(g); }
    const end = part === BROOK[0] ? at.at(-1)! : at[0], y = end.y - oy; // where it goes under the street: a wall across with a dark opening, and the railing
    stone.push(box(.3, .95, 2.7, end.x - o.x, y, end.z - o.z, '#6d6a62'), box(.34, .3, 1.3, end.x - o.x, y + .2, end.z - o.z, '#08090a'), ...(snow ? [box(.36, .07, 2.75, end.x - o.x, y + .5, end.z - o.z, '#c9d1dc')] : []));
    const rail = end.x + (part === BROOK[0] ? .35 : -.35) - o.x, z0 = end.z - o.z; for (const h of [.55, 1.02]) stone.push(tube(.028, [rail, y + h, z0 - 2.4], [rail, y + h, z0 + 2.4], '#7d2a22')); for (const z of [-2.4, -1.2, 0, 1.2, 2.4]) { const g = heightAt(rail + o.x, z0 + z + o.z) - oy; stone.push(tube(.034, [rail, g - .1, z0 + z], [rail, y + 1.02, z0 + z], '#7d2a22')); }
  }
  const group = new THREE.Group(); group.name = 'brook'; group.position.set(o.x, oy, o.z);
  const Mat = ctx.quality.name === 'low' ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial, walls = new THREE.Mesh(mergeGeometries(stone), new Mat({ vertexColors: true })); walls.castShadow = walls.receiveShadow = ctx.quality.shadows;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
  const flow = { value: 0 }, water = new THREE.Mesh(g, new Mat({ color: bySeason({ winter: 0x18242b, spring: 0x25322f /* cold and clear, between green banks */, summer: 0x2b3227, autumn: 0x2a2b20 /* brown leaves on the ground */ }), side: THREE.DoubleSide, ...(ctx.quality.name === 'low' ? {} : { roughness: .22, metalness: 0 }) }));
  water.material.onBeforeCompile = (s) => { s.uniforms.flow = flow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform float flow; float wave(vec2 p){ return sin(p.x * 6.0 + sin(p.y * 1.7 - flow * 2.6) * 1.8 + p.y * 0.6) * 0.45 + sin(p.y * 3.3 - flow * 5.2 + sin(p.x * 4.0 + p.y * 0.7) * 2.2) * 0.35 + sin(p.y * 7.9 - flow * 9.1 + p.x * 6.0 + sin(p.y * 1.1) * 2.5) * 0.25; }').replace('#include <color_fragment>', '#include <color_fragment>\nfloat w0 = wave(vW); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.67, 0.68), smoothstep(0.62, 1.0, w0) * 0.55 + smoothstep(0.82, 1.0, abs(vW.x)) * 0.25);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vec3(wave(vW + vec2(0.05, 0.0)) - w0, 0.0, wave(vW + vec2(0.0, 0.05)) - w0) * 0.45);'); }; water.material.customProgramCacheKey = () => 'brook';
  group.add(walls, water); ctx.scene.add(group);
  const clear = water.material.color.clone(), brown = new THREE.Color(0x4a3820);
  return { group, /** 0 clear and low, 1 high and brown after the rain. */ flood(k: number) { water.material.color.copy(clear).lerp(brown, k); water.position.y = .17 * k; }, update(t: number, p: Point) { group.visible = Math.hypot(p.x - o.x, p.z - o.z) < Math.min(SEEN, ctx.quality.viewDistance); flow.value = t % 1000; } };
}
