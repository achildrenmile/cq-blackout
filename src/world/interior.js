import { climate } from '../core/climate.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE_GLSL } from './glsl.js';
import { drawPapers } from './interior-papers.js';
import { buildInterior, WINDOWS, SILL, HEAD, DOOR, FLOOR, OUT, LAMPS, ROOMS } from './interior-geo.js';
const LIGHT_MAX = 4, EXPOSE = LIGHT_MAX * 1.2; // see tools/bake-interior.mjs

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
function paperMaterial(map) {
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
const attr = (a, n) => new THREE.Float32BufferAttribute(a, n);

// Rooms, notices and front do not depend on the city, so they can be made while its files are still on the way.
const made = {}, make = (what, f) => (made[what] ??= f()), rooms = () => make('rooms', buildInterior), papers = (quality) => make('papers', () => drawPapers(quality === 'low' ? 0.75 : 1)), front = () => make('front', buildFront);
/** Call it after setClimate() while the first files load; three short tasks. createSite() makes whatever is still missing. */
export async function prepareInterior(quality) { for (const f of [rooms, papers, front]) { await new Promise((r) => setTimeout(r)); f(quality); } }

export function createInterior(ctx, group) {
  const { solid, paper, solids, seats } = rooms(), root = new THREE.Group(); root.position.y = FLOOR; group.add(root);
  const nS = solid.p.length / 3, nP = paper.p.length / 3, light = new Uint8Array((nS + nP) * 3), code = (g) => Math.round(Math.sqrt(Math.min(g, LIGHT_MAX) / LIGHT_MAX) * 255);
  const own = new Uint8Array(nS + nP), plain = code(0.55); for (let i = 0; i < nS + nP; i++) { const g = i < nS ? solid.l[i] : paper.l[i - nS]; if (g > 0) own[i] = code(g); } // things that shine themselves
  const fill = (data) => { if (data) light.set(data); else light.fill(plain); for (let i = 0; i < nS + nP; i++) if (own[i]) light[i * 3] = light[i * 3 + 1] = light[i * 3 + 2] = own[i]; };
  fill(null);
  const la = new THREE.BufferAttribute(light.subarray(0, nS * 3), 3, true), lp = new THREE.BufferAttribute(light.subarray(nS * 3), 3, true);
  const ready = fetch(import.meta.env.BASE_URL + 'data/interior.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => { if (b.byteLength !== (nS + nP) * 3) throw new Error('light does not fit the rooms, run tools/bake-interior.mjs'); fill(new Uint8Array(b)); la.needsUpdate = lp.needsUpdate = true; }).catch((e) => console.warn('interior light missing', e));
  // One vertex buffer, three index ranges, so rooms out of view cost nothing.
  const pos = new THREE.BufferAttribute(solid.p, 3), nor = new THREE.BufferAttribute(solid.n, 3), col = new Float32Array(nS * 3), kind = new Float32Array(nS); for (let i = 0; i < nS; i++) { for (let k = 0; k < 3; k++) col[i * 3 + k] = solid.c[i * 4 + k]; kind[i] = solid.c[i * 4 + 3]; }
  const part = [0, 1, 2].map(() => new Uint32Array(solid.i.length)), size = [0, 0, 0], mat = roomMaterial(), ca = new THREE.BufferAttribute(col, 3), ka = new THREE.BufferAttribute(kind, 1);
  for (let i = 0; i < solid.i.length; i += 3) { const a = solid.i[i], b = solid.i[i + 1], c = solid.i[i + 2], x = (solid.p[a * 3] + solid.p[b * 3] + solid.p[c * 3]) / 3; const k = x < -4.35 ? 0 : x > 4.35 ? 2 : 1, q = part[k]; q[size[k]++] = a; q[size[k]++] = b; q[size[k]++] = c; }
  part.forEach((ix, k) => { const g = new THREE.BufferGeometry(), x = [-7.7, 0, 7.7][k]; for (const [n, a] of [['position', pos], ['normal', nor], ['color', ca], ['kind', ka], ['light', la]]) g.setAttribute(n, a); g.setIndex(new THREE.BufferAttribute(ix.slice(0, size[k]), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 1.5, -4.1), k === 1 ? 6.4 : 5.8); root.add(new THREE.Mesh(g, mat)); });
  const pg = new THREE.BufferGeometry(); for (const [n, a] of [['position', attr(paper.p, 3)], ['normal', attr(paper.n, 3)], ['uv', attr(paper.u, 2)], ['light', lp]]) pg.setAttribute(n, a); pg.setIndex(paper.i);
  const sheet = new THREE.CanvasTexture(papers(ctx.quality.name)); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4; root.add(new THREE.Mesh(pg, paperMaterial(sheet)));
  // The node waits on the radio table
  const node = new THREE.Group(); node.position.set(-3.84, 0.75, -3.62); node.rotation.y = 1.9; root.add(node);
  const b = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3), N = g.attributes.normal; for (let i = 0; i < n; i++) { const f = 0.5 + 0.5 * Math.max(0, N.getY(i)) + 0.12 * N.getX(i); a.set([k.r * f, k.g * f, k.b * f], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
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
  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), eye = new THREE.Vector3(), circles = new Map();
  return {
    root, seats, ready, node, stats: { verts: nS, tris: solid.i.length / 3 },
    /** Is the point inside the rooms, in the doorway or right in front of it? (site coordinates) */
    covers: (x, z) => (Math.abs(x) < OUT.x && z <= 0 && z > OUT.back) || (Math.abs(x) < 1.6 && z > 0 && z < 0.5),
    person(id, p) { if (p) circles.set(id, p); else circles.delete(id); },
    collide(p, r) { // p in site coordinates, changed in place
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
    room(x, z) { for (const id in ROOMS) { const [x0, z0, x1, z1] = ROOMS[id]; if (x > x0 && x < x1 && z > z0 && z < z1) return id; } return null; },
    /** Emergency lamps only: k = 1 full light, 0 = the generator is off. */
    dim(k) { for (const top of [root, far]) top.traverse((o) => { if (o.material?.isMeshBasicMaterial && o !== led) { const p = o.material.userData.power, l = 0.22 + 0.78 * k; if (p) p.value = l; else o.material.color.setScalar(l); } }); },
    update(t) { led.visible = t % 1.6 < 0.25; },
  };
}

/** Ground floor front in stone courses with real openings. Uses the lights outside. y as in site.js. */
export const readyFront = () => front();
function buildFront(snow = climate.snow ? '#c9d1dc' : '#8d8576') {
  const stone = [], trim = [], paint = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  const box = (list, x0, x1, y0, y1, z0, z1, c) => list.push(paint(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c));
  // Block with chamfered front edges: the joints catch light and shadow.
  const block = (x0, x1, y0, y1, c) => { const r = 0.022, s = new THREE.Shape([[x0 + r, y0 + r], [x1 - r, y0 + r], [x1 - r, y1 - r], [x0 + r, y1 - r]].map(([a, b]) => new THREE.Vector2(a, b))); stone.push(paint(new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -0.17), c)); };
  const F = FLOOR, ys = [-0.3, 0.32, 0.71, SILL + F, 1.51, 1.93, 2.34, HEAD + F, 3.1], holes = [...WINDOWS.map(([x, w]) => [x - w, x + w, SILL + F, HEAD + F]), [-1, 1, -0.4, DOOR.top + F]], tone = ['#a79c88', '#9f9480', '#aca18d', '#a29884'];
  for (let j = 0; j < ys.length - 1; j++) {
    const y0 = ys[j], y1 = ys[j + 1], my = (y0 + y1) / 2; let runs = [[-OUT.x, OUT.x]];
    for (const [a, b, c, d] of holes) if (my > c && my < d) runs = runs.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([m, n]) => n - m > 0.02)));
    for (const [p, q] of runs) { const n = Math.max(1, Math.round((q - p) / 1.15)), sh = n > 1 && j % 2 ? 0.5 : 0, e = [p]; for (let i = 1; i < n + (sh ? 1 : 0); i++) e.push(p + (q - p) * (i - sh) / n); e.push(q); for (let i = 0; i < e.length - 1; i++) block(e[i], e[i + 1], y0, y1, tone[(i * 7 + j * 3) % 4]); }
  }
  // The transom bar height leaves a strip above the door top (2.75 to 2.8) that belongs to the course above.
  box(trim, -OUT.x - 0.05, OUT.x + 0.05, 3.06, 3.2, -0.05, 0.14, '#b7ad99'); box(trim, -OUT.x - 0.05, OUT.x + 0.05, 3.2, 3.24, -0.02, 0.13, snow);
  for (const [x, w] of WINDOWS) {
    const y0 = SILL + F, y1 = HEAD + F, c = '#cfc9bb'; for (const s of [-1, 1]) box(trim, x + s * (w - 0.035) - 0.035, x + s * (w - 0.035) + 0.035, y0, y1, -0.18, -0.13, c); for (const y of [y0, y1 - 0.07]) box(trim, x - w, x + w, y, y + 0.07, -0.18, -0.13, c); box(trim, x - 0.028, x + 0.028, y0, y1, -0.18, -0.13, c);
    box(trim, x - w - 0.06, x + w + 0.06, y0 - 0.05, y0, -0.12, 0.12, '#8d8576'); box(trim, x - w - 0.05, x + w + 0.05, y0, y0 + 0.035, -0.1, 0.11, snow);
  }
  // Threshold, door frame, both leaves held open
  box(trim, -1.55, 1.55, 0, F - 0.012, -0.36, 1.95, '#7d7a74'); for (const s of [-1, 1]) box(trim, s * 0.985 - 0.035, s * 0.985 + 0.035, F, DOOR.top + F, -0.2, 0.0, '#46301f'); box(trim, -1, 1, DOOR.h + F, DOOR.h + F + 0.07, -0.2, 0.0, '#46301f'); box(trim, -1, 1, DOOR.top + F - 0.05, DOOR.top + F, -0.2, 0.0, '#46301f');
  for (const s of [-1, 1]) {
    const l = [], w = '#4f3524'; box(l, 0, 0.13, 0, 2.08, -0.025, 0.025, w); box(l, 0.83, 0.96, 0, 2.08, -0.025, 0.025, w); box(l, 0.13, 0.83, 0, 0.2, -0.025, 0.025, w); box(l, 0.13, 0.83, 1.95, 2.08, -0.025, 0.025, w); box(l, 0.13, 0.83, 0.85, 0.97, -0.025, 0.025, w); box(l, 0.13, 0.83, 0.2, 0.85, -0.012, 0.012, '#41291a'); box(l, 0.17, 0.79, 0.25, 0.8, -0.018, 0.018, '#4a3020'); box(l, 0.46, 0.5, 0.97, 1.95, -0.012, 0.012, w);
    for (const q of [-1, 1]) box(l, 0.86, 0.885, 0.88, 1.18, q * 0.055 - 0.01, q * 0.055 + 0.01, '#a9adaf'); box(l, 0.13, 0.83, 0.97, 1.95, -0.003, 0.003, '#15191d');
    const m = mergeGeometries(l); m.rotateY(-Math.PI / 2 + s * 0.12); m.translate(s * 1.03, F + 0.01, 0.05); trim.push(m);
  }
  const g1 = mergeGeometries(stone), g2 = mergeGeometries(trim); g2.computeVertexNormals(); return { stone: g1, trim: g2 };
}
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
