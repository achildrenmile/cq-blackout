// Day three: the lights of the whole town. One mesh of points, a street lamp or a house that is too far away to be drawn, and pools of light under the lamps near by. Two draw calls, whatever burns.
import * as THREE from 'three';
import { raw } from '../core/post.ts';
import { air } from '../core/weather.ts';
import { AREAS, areaAt, areaOfLamp, middle } from './day3-quarters.ts';
import { lampsAlong } from './lamp-line.ts';
import { POWER_GLSL, type PowerUniforms } from './day3-shader.ts';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { CityData } from './city-data.ts';

/** The roundabout with the fish, see TRUCK_WAY in day2-places.ts. The map has only a crossing there, so from far away it is a blue dot and no more. */
export const FISH = { x: 758, z: 319 };
/** The street lamp at the gate of the Leuchtturm, for power.relief(). */
export const GATE_LAMP = { x: -1363.2, z: -21.4 };
const LAMP = 0, HOUSE = 1, BLUE = 2, ARM = 1.2, HEAD = 6.05; // kinds of points; metres from the post to the lamp, and its height
const WIDE = 30; // metres, one pool of light
/** How soon the lights of the town are lost in fog, rain and snow, per metre. sight: 1 as the weather is, less where a scene needs the view (Power.sight). Rain and snow never open as far as fog, or the hill would look as if it were dry. */
export const mistOf = (fog: number, fall: number, sight = 1) => 0.012 * Math.min(1, fog) * sight + 0.0012 * fall * Math.max(0.3, sight);
export function createTownLights(ctx: Context, { data, terrain }: { data: CityData; terrain: { heightAt: HeightAt } }, power: PowerUniforms) {
  const { scene, quality } = ctx, { heightAt } = terrain, low = quality.name === 'low', reach = quality.viewDistance * (low ? 0.9 : 0.75), add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const P: number[] = [], W: number[] = [], lamps: number[] = []; // place; seed, area, kind, size; index of the lamps
  const seen = { lamps: 0, houses: 0 };
  const point = (x: number, y: number, z: number, seed: number, kind: number, size: number) => { P.push(x, y, z); W.push(Math.floor(seed * 255.9), AREAS.indexOf(kind === LAMP ? areaOfLamp(x, z) : areaAt(x, z)), kind, size); };
  /** Reads the town in small pieces, so that the page goes on reacting. */
  async function count() {
    let t = performance.now();
    for (const c of data.chunks.values()) {
      const d = data.read(c);
      for (const r of d.roads) for (const l of lampsAlong(r)) if (!data.buildingAt(l.x, l.z)) { const x = l.x - Math.cos(l.a) * ARM, z = l.z + Math.sin(l.a) * ARM, s = Math.abs(Math.sin(l.x * 12.9898 + l.z * 78.233) * 43758.5453) % 1; lamps.push(P.length / 3); point(x, heightAt(l.x, l.z) + HEAD, z, s * 0.4, LAMP, 10); seen.lamps++; }
      for (const b of d.buildings) if ((b.cls === 1 || b.cls === 3) && b.height >= 5) { const [x, z] = middle(b); point(x, b.base + b.height * 0.8, z, b.seed, HOUSE, b.cls === 3 ? 13 : 9); seen.houses++; }
      if (performance.now() - t > 10) { await new Promise<void>((go) => setTimeout(go)); t = performance.now(); }
    }
    point(FISH.x, heightAt(FISH.x, FISH.z) + 4, FISH.z, 0.2, BLUE, 26);
    dots.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); dots.setAttribute('what', new THREE.BufferAttribute(new Uint8Array(W), 4));
  }
  const dots = new THREE.BufferGeometry(); dots.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); dots.setAttribute('what', new THREE.BufferAttribute(new Uint8Array(4), 4)); // something to compile with until the town is counted
  const own = { px: { value: 1 }, mist: { value: 0 }, day: { value: 0 } }, OFF = 'gl_Position = vec4(2.0, 2.0, 2.0, 1.0);';
  const heads = new THREE.Points(dots, new THREE.ShaderMaterial({ ...add, uniforms: { ...power, ...own },
    vertexShader: `${POWER_GLSL} attribute vec4 what; uniform float px, mist, day; varying vec3 c; varying float near;
      void main(){ vec2 s = powerOf(supplyAt(position.xz, int(what.y + 0.5)), turnOf(position.xz, what.x / 255.0)); vec4 v = viewMatrix * vec4(position, 1.0); float d = -v.z; bool lamp = what.z < 0.5, blue = what.z > 1.5; float a = s.x * exp(-d * mist) * (1.0 - 0.45 * day);
        if (lamp) a *= 1.15 * exp(-d * 0.00028); else a *= (blue ? 1.6 : 0.95) * smoothstep(${(reach * 0.45).toFixed(1)}, ${(reach * 0.8).toFixed(1)}, d) * exp(-d * 0.0002) * (1.0 - 0.6 * savingOf(int(what.y + 0.5), what.x / 255.0));
        if (a < 0.004 || d < 0.0) { ${OFF} gl_PointSize = 0.0; return; }
        float tone = fract(what.x * 0.618); c = lamp ? vec3(1.0, 0.70, 0.38) : blue ? vec3(0.16, 0.46, 1.6) : tone > 0.90 ? vec3(0.55, 0.72, 1.0) : mix(vec3(1.0, 0.56, 0.24), vec3(1.0, 0.80, 0.55), tone); c *= a * mix(vec3(1.0), vec3(1.0, 0.80, 0.55), min(1.0, s.y * 1.6));
        float size = px * (lamp ? clamp(900.0 / d, 3.2, 90.0) : clamp(what.w * 160.0 / d, 2.0, blue ? 10.0 : 3.4)); near = smoothstep(4.0, 14.0, size); gl_PointSize = size; gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec3 c; varying float near; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(c * mix(1.5 * exp(-r * r * 2.2), exp(-r * r * 30.0) * 1.6 + 0.55 * pow(max(0.0, 1.0 - r), 3.0), near), 1.0); ' + raw() + ' }' }));
  // Pools of light on the ground, lying along the slope
  const CAP = low ? 500 : 1600, pool = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), at = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3), how = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); // how: slope to the east and to the south, seed, area
  pool.setAttribute('position', quad.attributes.position); pool.setIndex(quad.index); pool.setAttribute('at', at); pool.setAttribute('how', how); pool.instanceCount = 0;
  const pools = new THREE.Mesh(pool, new THREE.ShaderMaterial({ ...add, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4, uniforms: { ...power, ...own },
    vertexShader: `${POWER_GLSL} attribute vec3 at; attribute vec4 how; uniform float mist, day; varying vec2 u; varying vec3 c;
      void main(){ vec2 s = powerOf(supplyAt(at.xz, int(how.w + 0.5)), turnOf(at.xz, how.z)); u = position.xz * 2.0; vec3 p = at + position * ${WIDE.toFixed(1)}; p.y += dot(position.xz * ${WIDE.toFixed(1)}, how.xy); vec4 v = viewMatrix * vec4(p, 1.0); float a = s.x * (1.0 - day) * exp(-length((viewMatrix * vec4(at, 1.0)).xyz) * (0.0011 + mist)); c = vec3(1.0, 0.66, 0.34) * a * mix(vec3(1.0), vec3(1.0, 0.80, 0.55), min(1.0, s.y * 1.6)); if (a < 0.004) { ${OFF} return; } gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec2 u; varying vec3 c; void main(){ float r = length(u); if (r > 1.0) discard; gl_FragColor = vec4(c * 0.85 * pow(1.0 - r, 1.8), 1.0); ' + raw() + ' }' }));
  for (const o of [pools, heads]) { o.frustumCulled = false; o.renderOrder = 4; scene.add(o); } pools.name = 'pools'; heads.name = 'town lights';
  const R = quality.viewDistance * 0.95; let lx = 1e9, lz = 1e9;
  function near(p: Point) { // the lamps around the player, the nearest first if there are too many
    lx = p.x; lz = p.z; const list: [number, number][] = []; for (const i of lamps) { const d = (P[i * 3] - p.x) ** 2 + (P[i * 3 + 2] - p.z) ** 2; if (d < R * R) list.push([d, i]); }
    if (list.length > CAP) list.sort((a, b) => a[0] - b[0]).length = CAP;
    list.forEach(([, i], k) => { const x = P[i * 3], z = P[i * 3 + 2], e = 6; at.setXYZ(k, x, heightAt(x, z) + 0.16, z); how.setXYZW(k, (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e), W[i * 4] / 255, W[i * 4 + 1]); }); at.needsUpdate = how.needsUpdate = true; pool.instanceCount = list.length;
  }
  const ready = count();
  return {
    ready, /** How many there are in the whole town, and pools here. */ get count() { return { ...seen, pools: pool.instanceCount }; },
    update(p: Point, day: number, outdoors: boolean, sight = 1) {
      const on = outdoors && power.supply.value.some((s) => s.x > 0); heads.visible = on; pools.visible = on && day < 0.99; if (!on) return;
      if (Math.hypot(p.x - lx, p.z - lz) > 60 || (!pool.instanceCount && lamps.length)) near(p);
      own.px.value = ctx.renderer.getPixelRatio() * innerHeight / 700; own.mist.value = mistOf(air.fog, air.fall, sight); own.day.value = day;
    },
  };
}
