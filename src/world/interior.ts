import type { Context } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { QualityName } from '../core/quality.ts';
import { climate } from '../core/climate.ts';
import * as THREE from 'three';
import { loadBin } from '../core/files.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE_GLSL } from './glsl.ts';
import { WINDOWS, SILL, HEAD, DOOR, FLOOR, OUT, LAMPS, ROOMS } from './interior-geo.ts';
import { LIGHT_MAX, lightCode, type packRooms } from './rooms-pack.ts';
import { papers, rooms } from './crew.ts';
const EXPOSE = LIGHT_MAX * 1.2;

// Right beside a lamp the baked light is many times that of the room. Eyes get used to it, a picture turns white: above `from` it rises ever more slowly and stays below `to`. The colour of the light stays.
const SOFT = 'vec3 soften(vec3 l, float from, float to){ float m = max(l.r, max(l.g, l.b)), w = to - from; return m > from ? l * ((from + w * (1.0 - exp((from - m) / w))) / m) : l; }';

// Surfaces are drawn unlit from baked light, so no lamp outside can shine through a wall and no real light is needed.
function roomMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lamps = LAMPS.slice(0, 10).map((l) => new THREE.Vector4(...l.p, l.i));
  m.onBeforeCompile = (s) => {
    s.uniforms.lamps = { value: lamps };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 light; attribute float kind; varying vec3 vP, vN, vL, vE; varying float vK;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN = normal; vL = light * light * ' + EXPOSE.toFixed(1) + '; vK = kind; vE = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP, vN, vL, vE; varying float vK; uniform vec4 lamps[10];
      ${NOISE_GLSL}
      ${SOFT}
      float lineAt(float v, float w){ float f = abs(fract(v - 0.5) - 0.5), a = fwidth(v); return (1.0 - smoothstep(w, w + a * 1.5, f)) * clamp(w * 3.0 / max(a, 1e-4), 0.0, 1.0); }`)
      .replace('#include <opaque_fragment>', `
        float k = floor(vK + 0.5), d = length(vE - vP), near = 1.0 - smoothstep(3.0, 9.0, d); vec3 n = normalize(vN), v = normalize(vE - vP), c = diffuseColor.rgb; float gloss = 0.0, sharp = 40.0;
        vec2 q = abs(n.y) > 0.7 ? vP.xz : abs(n.x) > 0.7 ? vP.zy : vP.xy;
        if (k > 0.5 && k < 1.5) { // painted wall: washable dado below a dark line, scuffs, roller texture
          float low = 1.0 - smoothstep(1.245, 1.25, vP.y), n1 = fbm(q * 1.7), n2 = vnoise(q * vec2(9.0, 30.0));
          vec3 dado = vP.x > 4.3 && vP.z > -6.1 ? vec3(0.27, 0.17, 0.09) : vP.x < -4.3 && vP.z > -6.1 ? vec3(0.13, 0.20, 0.15) : vec3(0.15, 0.19, 0.18);
          c = mix(c * (0.90 + 0.16 * n1), dado * (0.85 + 0.3 * n1), low * 0.92); c *= 1.0 - 0.45 * smoothstep(0.012, 0.0, abs(vP.y - 1.255));
          c *= 0.97 + 0.05 * vnoise(q * 60.0) * near; float scuff = smoothstep(0.70, 0.86, n2) * smoothstep(0.55, 0.05, abs(vP.y - 0.42)) * smoothstep(0.45, 0.7, vnoise(q * 1.3 + 4.0)); c *= 1.0 - 0.38 * scuff;
          gloss = low * 0.10; sharp = 18.0;
        } else if (k < 0.5) { c *= 0.90 + 0.18 * fbm(q * 5.0); gloss = 0.05; }
        else if (k < 2.5) { // linoleum tiles, dull where people walk, wet near the door
          vec2 t = vP.xz / 0.5, id = floor(t); float r = hash21(id + 31.0), m1 = fbm(vP.xz * vec2(5.0, 11.0) + r * 30.0), fl = vnoise(vP.xz * 90.0);
          c *= (0.80 + 0.12 * r) * (0.82 + 0.34 * m1); c = mix(c, c * 1.5, step(0.80, fl) * near * 0.4); c = mix(c, c * 0.62, step(0.5, fract((id.x + id.y) * 0.5)) * 0.35);
          c *= 1.0 - 0.45 * max(lineAt(t.x, 0.004), lineAt(t.y, 0.004)); float dirt = fbm(vP.xz * 1.3 + 9.0);
          float wet = smoothstep(3.6, 0.6, length(vP.xz * vec2(1.25, 1.0) - vec2(0.0, -1.0))) * smoothstep(0.36, 0.60, fbm(vP.xz * 3.1)); c *= 1.0 - 0.30 * smoothstep(0.5, 0.8, dirt) - 0.42 * wet;
          gloss = 0.30 - 0.16 * dirt + 0.55 * wet; sharp = 60.0 + 160.0 * wet;
        } else if (k < 3.5) { vec2 t = vP.xz / 0.6; float g = max(lineAt(t.x, 0.018), lineAt(t.y, 0.018)); c *= 0.93 + 0.10 * hash21(floor(t)); c *= 1.0 - 0.16 * smoothstep(0.66, 0.74, vnoise(vP.xz * 150.0)) * near; c = mix(c, vec3(0.62), g * 0.5); float stain = smoothstep(0.66, 0.82, fbm(vP.xz * 0.9 + 3.0)); c *= mix(vec3(1.0), vec3(0.80, 0.68, 0.48), stain * 0.6); }
        else if (k < 5.5) { vec2 w = k < 4.5 ? vec2(vP.x, vP.z + vP.y) : vec2(vP.z, vP.x + vP.y); float g = fbm(w * vec2(1.6, 34.0) + fbm(w * vec2(1.1, 5.0)) * 2.2); c *= 0.66 + 0.62 * g; c *= 1.0 - 0.18 * smoothstep(0.60, 0.75, fbm(q * 2.7 + 5.0)); gloss = 0.12; sharp = 26.0; }
        else if (k < 6.5) { float w = sin(q.x * 900.0) * sin(q.y * 900.0); c *= 0.80 + 0.32 * fbm(q * 7.0) + 0.10 * w * (1.0 - smoothstep(0.7, 1.8, d)); float f = pow(1.0 - abs(dot(n, v)), 3.0); c *= 1.0 + 0.7 * f; }
        else if (k < 7.5) { c *= 0.88 + 0.16 * vnoise(q * vec2(6.0, 190.0)) * near + 0.08 * fbm(q * 6.0); gloss = 0.55; sharp = 34.0; }
        else if (k < 8.5) { c *= 0.80 + 0.28 * fbm(q * 6.0) + 0.05 * sin(q.x * 700.0) * near; c *= 1.0 - 0.25 * smoothstep(0.62, 0.8, fbm(q * 2.1 + 8.0)); }
        else if (k < 9.5) { vec2 p = q / 0.17; float a = smoothstep(0.30, 0.33, abs(fract(p.x) - 0.5)), b = smoothstep(0.30, 0.33, abs(fract(p.y) - 0.5)); c *= 0.62 + 0.40 * a + 0.40 * b; c = mix(c, vec3(0.60, 0.50, 0.32), 0.55 * max(lineAt(p.x, 0.03), lineAt(p.y, 0.03))); c *= 0.82 + 0.3 * fbm(q * 16.0); }
        else if (k > 10.5) { c *= 0.92 + 0.12 * vnoise(q * 14.0); gloss = 0.4; sharp = 90.0; }
        vec3 light = soften(vL, 0.9, 1.6), lit = (k > 9.5 && k < 10.5 ? vL : light) * c; // what shines itself stays as bright as it is
        if (k < 9.5 || k > 10.5) { // lamp reflections on glossy surfaces, then the head torch, weak in a lit room
          float sp = 0.0; if (gloss > 0.02) for (int i = 0; i < 10; i++) { vec3 l = lamps[i].xyz - vP; float d2 = dot(l, l); if (d2 > 40.0) continue; l *= inversesqrt(d2); vec3 h = normalize(l + v); sp += pow(max(dot(n, h), 0.0), sharp) * max(dot(n, l), 0.0) * lamps[i].w / (d2 + 0.6); }
          float fr = 0.25 + 0.75 * pow(1.0 - max(dot(n, v), 0.0), 4.0); lit += min(vL, vec3(1.2)) * sp * gloss * fr * (sharp * 0.02 + 0.3);
          vec4 vp = viewMatrix * vec4((modelMatrixF * vec4(vP, 1.0)).xyz, 1.0); float cone = smoothstep(0.86, 0.97, -normalize(vp.xyz + vec3(0.0, 0.45, 0.0)).z); lit += c * cone * abs(dot(n, v)) * vec3(1.0, 0.93, 0.82) * 0.55 / (1.0 + d * d * 0.22);
        }
        outgoingLight = lit;
        #include <opaque_fragment>`).replace('uniform vec4 lamps[10];', 'uniform vec4 lamps[10]; uniform mat4 modelMatrixF;');
    s.uniforms.modelMatrixF = m.userData.matrix;
  };
  m.userData.matrix = { value: new THREE.Matrix4() };
  return m;
}

// Papers have to be read: never brighter than a white sheet in a well lit room, and with the head torch on them when the lamps are out.
function paperMaterial(map: THREE.Texture) {
  const m = new THREE.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), power = (m.userData.power = { value: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.power = power;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 light; varying vec3 vL, vV;').replace('#include <project_vertex>', `#include <project_vertex>\nvL = light * light * ${EXPOSE.toFixed(1)}; vV = mvPosition.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL, vV; uniform float power;\n${SOFT}`).replace('#include <opaque_fragment>', `
      float torch = smoothstep(0.80, 0.97, -normalize(vV + vec3(0.0, 0.3, 0.0)).z) * 0.7 / (1.0 + dot(vV, vV) * 0.16);
      outgoingLight *= soften(vL * power + vec3(1.0, 0.93, 0.82) * torch, 0.30, 0.62);\n#include <opaque_fragment>`);
  };
  return m;
}
type Arrays = Record<string, Float32Array<ArrayBuffer>>;
const set = (g: THREE.BufferGeometry, arrays: Arrays, more: Record<string, THREE.BufferAttribute> = {}) => { for (const [k, a] of Object.entries(arrays)) g.setAttribute(k, new THREE.BufferAttribute(a, k === 'uv' ? 2 : k === 'kind' ? 1 : 3)); for (const k in more) g.setAttribute(k, more[k]); return g; };

let made: ReturnType<typeof packRooms> = null!; // prepareInterior() has to come first
/** Call it after setClimate() while the first files load: rooms and front come from a worker, so they must be asked for before createSite(). */
export async function prepareInterior(quality: QualityName) { made = await rooms(); papers(quality); }

export function createInterior(ctx: Context, group: THREE.Group) {
  const { nS, nP, own, solids, seats, solid, paper } = made, root = new THREE.Group(); root.position.y = FLOOR; group.add(root);
  const light = new Uint8Array((nS + nP) * 3), plain = lightCode(0.55);
  const fill = (data: ArrayLike<number> | null) => { if (data) light.set(data); else light.fill(plain); for (let i = 0; i < nS + nP; i++) if (own[i]) light[i * 3] = light[i * 3 + 1] = light[i * 3 + 2] = own[i]; }; // things that shine themselves
  fill(null);
  const la = new THREE.BufferAttribute(light.subarray(0, nS * 3), 3, true), lp = new THREE.BufferAttribute(light.subarray(nS * 3), 3, true);
  const lit = loadBin(import.meta.env.BASE_URL + 'data/interior.bin').then((b) => { if (b.byteLength !== (nS + nP) * 3) throw new Error('light does not fit the rooms, run tools/bake-interior.mjs'); fill(new Uint8Array(b)); la.needsUpdate = lp.needsUpdate = true; }).catch((e) => console.warn('interior light missing', e));
  // One vertex buffer, three index ranges, so rooms out of view cost nothing.
  const { parts, ...arrays } = solid, all = set(new THREE.BufferGeometry(), arrays, { light: la }).attributes, mat = roomMaterial();
  parts.forEach((ix, k) => { const g = new THREE.BufferGeometry(), x = [-7.7, 0, 7.7][k]; for (const n in all) g.setAttribute(n, all[n]); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 1.5, -4.1), k === 1 ? 6.4 : 5.8); root.add(new THREE.Mesh(g, mat)); });
  const { index, ...flat } = paper, pg = set(new THREE.BufferGeometry(), flat, { light: lp }); pg.setIndex(new THREE.BufferAttribute(index, 1));
  const sheet = new THREE.Texture(); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4; root.add(new THREE.Mesh(pg, paperMaterial(sheet)));
  const ready = Promise.all([lit, papers(ctx.quality.name).then((picture) => { sheet.image = picture.image; sheet.flipY = picture.flipY; sheet.needsUpdate = true; })]);
  // The node waits on the radio table
  const node = new THREE.Group(); node.position.set(-3.84, 0.75, -3.62); node.rotation.y = 1.9; root.add(node);
  const b = (w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.ColorRepresentation) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3), N = g.attributes.normal; for (let i = 0; i < n; i++) { const f = 0.5 + 0.5 * Math.max(0, N.getY(i)) + 0.12 * N.getX(i); a.set([k.r * f, k.g * f, k.b * f], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  node.add(new THREE.Mesh(mergeGeometries([b(0.17, 0.24, 0.09, 0, 0.12, 0, '#6f8a70'), b(0.15, 0.2, 0.006, 0, 0.125, 0.048, '#5d765f'), b(0.10, 0.05, 0.004, 0, 0.17, 0.053, '#d9d4c2'), b(0.012, 0.42, 0.012, 0.055, 0.45, 0, '#2a2d30'), b(0.02, 0.03, 0.02, 0.055, 0.255, 0, '#b99a55')]), new THREE.MeshBasicMaterial({ vertexColors: true })));
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 5, 1.2) })); led.position.set(-0.05, 0.085, 0.053); node.add(led);

  // Panes: breath and frost at the edges
  const panes = WINDOWS.map(([x, w]) => new THREE.PlaneGeometry(2 * w - 0.1, HEAD - SILL - 0.1).translate(x, (SILL + HEAD) / 2, -0.19)); panes.push(new THREE.PlaneGeometry(2, DOOR.top - DOOR.h - 0.08).translate(0, (DOOR.top + DOOR.h) / 2 + 0.04, -0.19));
  const glass = new THREE.Mesh(mergeGeometries(panes), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 u; varying vec3 p; void main(){ u = uv; p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 u; varying vec3 p; ${NOISE_GLSL}
      void main(){ vec2 e = min(u, 1.0 - u); float edge = 1.0 - smoothstep(0.0, 0.30, min(e.x * 1.4, u.y * 0.9) + (fbm(p.xy * 5.0) - 0.5) * 0.25), drip = smoothstep(0.62, 0.9, vnoise(vec2(p.x * 26.0, p.y * 1.6))) * smoothstep(0.75, 0.2, u.y);
        float a = 0.05 + ${climate.snow ? '0.42' : '0.10'} * edge * (0.7 + 0.3 * vnoise(p.xy * 60.0)) - 0.12 * drip * edge;
        gl_FragColor = vec4(vec3(0.24, 0.205, 0.16), clamp(a, 0.04, 0.5));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); glass.renderOrder = 4; root.add(glass);
  // From far away: glowing panes instead of rooms
  const far = new THREE.Mesh(mergeGeometries([...WINDOWS.map(([x, w]) => new THREE.PlaneGeometry(2 * w, HEAD - SILL).translate(x, (SILL + HEAD) / 2, -0.25)), new THREE.PlaneGeometry(2, DOOR.top).translate(0, DOOR.top / 2, -0.3)]), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 u; varying float x; void main(){ u = uv; x = position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 u; varying float x; void main(){ float l = 0.35 + 0.65 * smoothstep(0.1, 0.9, u.y) - 0.35 * smoothstep(0.3, 0.7, abs(u.x - 0.5) * 1.2); gl_FragColor = vec4(mix(vec3(0.42, 0.26, 0.12), vec3(0.36, 0.28, 0.18), step(-4.3, x) * step(x, 4.3)) * l, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); far.position.y = FLOOR; group.add(far);

  group.updateMatrixWorld(true); mat.userData.matrix.value.copy(root.matrixWorld);
  const openings = [...WINDOWS.map(([x, w]) => [x, w, SILL, HEAD]), [0, 1, 0, DOOR.top]].map(([x, w, y0, y1]) => new THREE.Box3(new THREE.Vector3(x - w, y0 + FLOOR, -0.4), new THREE.Vector3(x + w, y1 + FLOOR, 0.1)));
  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), eye = new THREE.Vector3(), circles = new Map<string, Point>();
  return {
    root, seats, ready, node, stats: { verts: nS, tris: parts.reduce((a, p) => a + p.length, 0) / 3 },
    /** Is the point inside the rooms, in the doorway or right in front of it? (site coordinates) */
    covers: (x: number, z: number) => (Math.abs(x) < OUT.x && z <= 0 && z > OUT.back) || (Math.abs(x) < 1.6 && z > 0 && z < 0.5),
    person(id: string, p?: Point | null) { if (p) circles.set(id, p); else circles.delete(id); },
    collide(p: Point, r: number) { // p in site coordinates, changed in place
      for (let pass = 0; pass < 3; pass++) {
        for (const c of circles.values()) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 0.001, k = r + 0.27; if (d < k) { p.x += dx / d * (k - d); p.z += dz / d * (k - d); } }
        for (const [x0, z0, x1, z1] of solids) {
          const qx = Math.min(x1, Math.max(x0, p.x)), qz = Math.min(z1, Math.max(z0, p.z)), dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue;
          if (d2 > 1e-9) { const d = Math.sqrt(d2); p.x = qx + dx / d * r; p.z = qz + dz / d * r; }
          else { const e = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z], k = e.indexOf(Math.min(...e)); if (k === 0) p.x = x0 - r; else if (k === 1) p.x = x1 + r; else if (k === 2) p.z = z0 - r; else p.z = z1 + r; }
        }
      }
      return p;
    },
    /** What has to be drawn: rooms, far panes, and whether the camera can see outdoors at all. */
    view() {
      const cam = ctx.camera; cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(group.matrixWorld)); eye.setFromMatrixPosition(cam.matrixWorld); group.worldToLocal(eye);
      const indoor = eye.z < 0.1 && eye.z > OUT.back && Math.abs(eye.x) < OUT.x, open = openings.some((o) => frustum.intersectsBox(o)), near = Math.hypot(Math.max(0, Math.abs(eye.x) - 11), eye.z) < 45;
      root.visible = indoor || (open && eye.z > 0 && near); far.visible = !indoor && !near;
      return { indoor, rooms: root.visible, outdoors: !indoor || open };
    },
    room(x: number, z: number) { for (const id in ROOMS) { const [x0, z0, x1, z1] = ROOMS[id as keyof typeof ROOMS]; if (x > x0 && x < x1 && z > z0 && z < z1) return id; } return null; },
    /** Emergency lamps only: k = 1 full light, 0 = the generator is off. */
    dim(k: number) { for (const top of [root, far]) top.traverse((o) => { const mat = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (mat?.isMeshBasicMaterial && o !== led) { const p = mat.userData.power, l = 0.22 + 0.78 * k; if (p) p.value = l; else mat.color.setScalar(l); } }); },
    update(t: number) { led.visible = t % 1.6 < 0.25; },
  };
}

/** Front of the ground floor in stone, and what is set into it. */
export const readyFront = () => ({ stone: set(new THREE.BufferGeometry(), made.front.stone), trim: set(new THREE.BufferGeometry(), made.front.trim) });
export function stoneMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;\n' + NOISE_GLSL).replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q = vP.xy + vP.z; diffuseColor.rgb *= (0.70 + 0.42 * fbm(q * 2.3)) * (0.90 + 0.18 * vnoise(q * 38.0)); diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(0.1, 0.9, vP.y + 0.3 * fbm(q * 3.0)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.72), smoothstep(0.42, 0.24, vP.y + 0.22 * fbm(q * 4.0)) * 0.8);`);
  };
  return m;
}
