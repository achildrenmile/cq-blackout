// Day three: traffic lights at the big crossings around the Leuchtturm. By day they show better than any lamp whether a quarter has power. One draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AREAS, type Quarter } from './day3-quarters.ts';
import { POWER_GLSL, type PowerUniforms } from './day3-shader.ts';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point } from '../core/events.ts';

/** Posts behind the right-hand kerb: x, z, and the direction they shine in, degrees, 0 south, 90 east. One crossing hangs on one quarter, even if it lies on a border. */
export const CROSSINGS: readonly { quarter: Quarter; posts: readonly (readonly [number, number, number])[] }[] = [
  { quarter: 'mitte', posts: [[-1351.8, 23.7, 12], [-1365.5, .3, -164], [-1368, 25.3, -80], [-1347.2, 5.2, 102]] },
  { quarter: 'west', posts: [[-1828.5, -87.2, 137], [-1819.3, -62.4, 34], [-1832.3, -85.6, 169], [-1839.6, -63.1, -88]] },
  { quarter: 'west', posts: [[-1881, 110.2, 98], [-1886.2, 130.1, 8], [-1898.7, 105.7, -171]] },
  { quarter: 'spital', posts: [[-1082.5, -511.3, 153], [-1071.6, -497.5, 73], [-1089.2, -485.2, -33]] },
  { quarter: 'linden', posts: [[-906.3, -87.4, 102], [-925.7, -66.3, -81], [-923.9, -92.1, -169], [-911.9, -67.9, 11]] },
  { quarter: 'linden', posts: [[-1048.9, 221.1, 105], [-1071.6, 237.7, -77]] },
  { quarter: 'sonnwend', posts: [[-1332.8, 134.9, 13], [-1328.4, 114.6, 112], [-1344.8, 110.7, -171], [-1349, 132, -63]] },
  { quarter: 'sonnwend', posts: [[-1627.6, 50.7, -171], [-1613.5, 74.2, 13], [-1630.8, 76.2, -80], [-1610.5, 55, 103]] },
];
const FAR = 420; // metres
function shape() {
  const paint = (g: THREE.BufferGeometry, hex: string, lens = 0) => { const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('lens', new THREE.BufferAttribute(new Float32Array(n).fill(lens), 1)); g.deleteAttribute('uv'); return g; };
  return mergeGeometries([paint(new THREE.CylinderGeometry(.055, .07, 3.4, 8).translate(0, 1.7, 0), '#5b6166'), paint(new THREE.BoxGeometry(.30, .92, .22).translate(0, 2.95, .10), '#191c1e'), paint(new THREE.BoxGeometry(.52, 1.14, .02).translate(0, 2.95, -.02), '#101213'),
    ...['#3a0d0a', '#3a2a08', '#0a2f18'].map((hex, i) => paint(new THREE.CircleGeometry(.105, 16).translate(0, 3.24 - .29 * i, .215), hex, i + 1))]);
}
export function createSignals(ctx: Context, { heightAt }: { heightAt: HeightAt }, power: PowerUniforms) {
  const all = CROSSINGS.flatMap(({ quarter, posts }) => posts.map(([x, z, deg]) => ({ x, z, deg, quarter, turn: Math.abs(Math.sin((deg - posts[0][2]) * Math.PI / 180)) > .7 ? 1 : 0 })));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(shape(), mat, all.length), M = new THREE.Matrix4(); mesh.name = 'signals'; mesh.frustumCulled = false; mesh.visible = false;
  mesh.geometry.setAttribute('post', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((s) => [AREAS.indexOf(s.quarter), s.turn])), 2)); // area, first or second road of the crossing
  all.forEach((s, i) => mesh.setMatrixAt(i, M.makeRotationY(s.deg * Math.PI / 180).setPosition(s.x, heightAt(s.x, s.z) - .05, s.z)));
  mat.customProgramCacheKey = () => 'signals'; mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, power);
    // 24 seconds: green, blinking green, yellow, red. As long as a quarter is still coming on, yellow blinks everywhere.
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${POWER_GLSL} attribute float lens; attribute vec2 post; varying vec3 vShine;`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 q = supply[int(post.x + 0.5)]; float t = mod(powerClock + 12.0 * post.y, 24.0), on = 0.0; if (q.x < 0.999) on = lens > 1.5 && lens < 2.5 ? step(0.5, fract(powerClock * 0.9)) : 0.0;
      else if (lens > 2.5) on = t < 7.0 ? 1.0 : t < 9.0 ? step(0.5, fract(t)) : 0.0; else if (lens > 1.5) on = (t > 9.0 && t < 11.0) || t > 22.5 ? 1.0 : 0.0; else on = t > 11.0 ? 1.0 : 0.0;
      vShine = lens < 0.5 ? vec3(0.0) : (lens < 1.5 ? vec3(1.0, 0.07, 0.03) : lens < 2.5 ? vec3(1.0, 0.50, 0.03) : vec3(0.06, 1.0, 0.42)) * on * powerOf(q, 0.0).x * 1.7;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vShine;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vShine;');
  };
  ctx.scene.add(mesh);
  return { mesh, update(p: Point, _t: number, outdoors: boolean) { mesh.visible = outdoors && all.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < FAR); } };
}
