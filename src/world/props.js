import { pushBox, pushRound } from '../core/push.js';
import { CLEARINGS } from './places.js';
import { createRng } from '../core/rng.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const hash = (x, z, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(k, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };

// Canvas needles; the generator must be a good one, a plain LCG shows up as a herringbone pattern.
// Drawn once on a canvas: left half a drooping spruce branch seen from above, right half a whole tree for the distance.
function spruceTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); g.scale(2, 2); const r = createRng(11);
  const needles = (x0, y0, x1, y1, len, n, snow) => { for (let i = 0; i < n; i++) { const t = r(), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = Math.atan2(y1 - y0, x1 - x0) + (r() < .5 ? 1 : -1) * (.55 + r() * .5), l = len * (.5 + r() * .7) * (1 - t * .45); const w = r() < snow; const v = w ? 168 + r() * 60 : 22 + r() * 26; g.strokeStyle = w ? `rgb(${v},${v + 5},${v + 12})` : `rgb(${v * .8},${v * 1.05},${v * .78})`; g.lineWidth = (w ? 1.5 : .95) * (len < 17 ? 1.5 : 1); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
  g.strokeStyle = '#2b211a'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 508); g.lineTo(128, 30); g.stroke();
  for (let i = 0; i < 15; i++) { const y = 480 - i * 31, w = 112 * Math.sin(Math.min(1, (i + 3.2) / 8) * 1.57) * (1 - (i / 15) ** 2.2) + 10; for (const d of [-1, 1]) { const x1 = 128 + d * w, y1 = y - w * .62; g.lineWidth = 2.4; g.strokeStyle = '#2b211a'; g.beginPath(); g.moveTo(128, y); g.lineTo(x1, y1); g.stroke(); needles(128, y, x1, y1, 19, 330, .30); } }
  needles(128, 500, 128, 14, 18, 620, .3);
  for (let i = 0; i < 46; i++) { const t = i / 46, y = 22 + t * 455, w = 6 + t * 112 * (.78 + .3 * r()); for (const d of [-1, 1]) needles(384, y, 384 + d * w, y + 14 + w * .30, 15, 90, .36); }
  g.fillStyle = '#241c16'; g.fillRect(380, 470, 8, 42);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function conifer() {
  const P = [], N = [], U = [], I = [], H = 13; let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 13; k++) {
    const t = k / 12, y = 1.5 + t * (H - 2.3), L = (3.1 * (1 - t) + .45) * (.9 + r() * .2), n = k > 10 ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i + (k % 2) * .5 + r() * .3) / n * 6.283, cx = Math.cos(a), cz = Math.sin(a), w = L * .42, l = L * (.85 + r() * .3), b = P.length / 3;
      for (const [d, dy, q, v] of [[.05, .12, .5, 0], [l * .55, -.05 * l, 1, .55], [l, -.30 * l, .8, 1]]) for (const e of [-1, 1]) { P.push(cx * d - cz * w * e * q, y + dy - Math.abs(e) * .14 * l * v, cz * d + cx * w * e * q); N.push(cx * .55, .75, cz * .55); U.push(.25 + e * .24 * q, .01 + v * .95); }
      for (const o of [0, 2]) I.push(b + o, b + o + 1, b + o + 2, b + o + 1, b + o + 3, b + o + 2);
    }
  }
  const trunk = new THREE.CylinderGeometry(.03, .17, H - .6, 6, 1, true).translate(0, H / 2 - .3, 0), b = P.length / 3, q = trunk.attributes; for (let i = 0; i < q.position.count; i++) { P.push(q.position.getX(i), q.position.getY(i), q.position.getZ(i)); N.push(q.normal.getX(i), 0, q.normal.getZ(i)); U.push(.25, .3); } for (const i of trunk.index.array) I.push(b + i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function farConifer() {
  const P = [], N = [], U = [], I = [], H = 13, W = 3.1;
  for (let k = 0; k < 2; k++) { const a = k * 1.5708, c = Math.cos(a) * W, s = Math.sin(a) * W, b = P.length / 3; for (const [e, y] of [[-1, 0], [1, 0], [1, H], [-1, H]]) { P.push(c * e, y, s * e); N.push(c * e * .12, .8, s * e * .12); U.push(.75 + e * .245, y ? .97 : .01); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function broadleaf() {
  const parts = []; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const limb = (from, dir, len, r, depth) => {
    const g = new THREE.CylinderGeometry(r * 0.62, r, len, depth > 1 ? 5 : 3, 1, true).translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)).translate(from.x, from.y, from.z); parts.push(paint(g, depth > 1 ? '#3a322b' : '#4a443f'));
    if (!depth) return; const end = from.clone().addScaledVector(dir, len);
    for (let i = 0; i < 3; i++) { const d = dir.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() * 0.35, rnd() - 0.5).multiplyScalar(1.7)).normalize(); limb(end, d, len * (0.60 + rnd() * 0.2), r * 0.58, depth - 1); }
  };
  limb(new THREE.Vector3(), new THREE.Vector3(0.03, 1, 0).normalize(), 3.4, 0.17, 4); const g = mergeGeometries(parts); g.computeVertexNormals(); return g;
}
function parkedCar() {
  const body = new THREE.Shape(); [[-2.1, .32], [-2.15, .78], [-1.95, .92], [-1.5, .98], [-.95, 1.42], [.75, 1.44], [1.35, .98], [2.0, .88], [2.12, .7], [2.1, .32]].forEach(([x, y], i) => (i ? body.lineTo(x, y) : body.moveTo(x, y)));
  const top = new THREE.Shape(); [[-1.95, .93], [-1.45, 1.10], [-.93, 1.56], [.72, 1.58], [1.36, 1.10], [2.0, .96], [1.9, .86], [-1.9, .9]].forEach(([x, y], i) => (i ? top.lineTo(x, y) : top.moveTo(x, y)));
  const win = new THREE.Shape(); [[-1.32, .98], [-.88, 1.36], [.68, 1.38], [1.14, .98]].forEach(([x, y], i) => (i ? win.lineTo(x, y) : win.moveTo(x, y)));
  const ex = (s, w, b) => new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: !!b, bevelSize: b, bevelThickness: b, bevelSegments: 2 }).translate(0, 0, -w / 2), parts = [paint(ex(body, 1.62, .06), '#ffffff'), paint(ex(top, 1.5, .05), '#c3ccd8'), paint(ex(win, 1.77, 0), '#0a0d12')];
  for (const x of [-1.32, 1.32]) for (const z of [-.8, .8]) parts.push(paint(new THREE.CylinderGeometry(.32, .32, .2, 12).rotateX(Math.PI / 2).translate(x, .32, z), '#0c0c0d'));
  const g = mergeGeometries(parts); g.computeVertexNormals(); return g;
}
function lamp() {
  const parts = [paint(new THREE.CylinderGeometry(.045, .075, 6.2, 6).translate(0, 3.1, 0), '#4b5157'), paint(new THREE.CylinderGeometry(.03, .03, 1.2, 5).rotateZ(Math.PI / 2).translate(.55, 6.15, 0), '#4b5157'), paint(new THREE.BoxGeometry(.62, .10, .24).translate(1.2, 6.12, 0), '#33383d'), paint(new THREE.BoxGeometry(.56, .06, .22).translate(1.2, 6.2, 0), '#c5cedb')];
  const g = mergeGeometries(parts); g.computeVertexNormals(); return g;
}
export function createProps(ctx, terrain, data) {
  const q = ctx.quality.name, R = { low: 130, medium: 260, high: 420 }[q], near = { low: 40, medium: 72, high: 130 }[q], CAP = { low: 1600, medium: 7000, high: 16000 }[q];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide }), carMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .1 });
  const needle = new THREE.MeshStandardMaterial({ map: spruceTexture(), alphaTest: .42, side: THREE.DoubleSide, roughness: 1 });
  needle.onBeforeCompile = (m) => { m.fragmentShader = m.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n{ float d = length(vViewPosition); if (d < 2.6 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.99, 78.23))) * 43758.5) > smoothstep(0.9, 2.6, d)) discard; }').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; // no flip on back faces
  const inst = (g, m, n, shadow) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; ctx.scene.add(o); return o; };
  const T = { con: inst(conifer(), needle, Math.min(CAP, 2600), true), leaf: inst(broadleaf(), mat, Math.min(CAP, 900), true), far: inst(farConifer(), needle, CAP, false) };
  const cars = inst(parkedCar(), carMat, 900, true), lamps = inst(lamp(), mat, 1400, false);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), chunkCars = new Map(), chunkLamps = new Map(), col = new THREE.Color();
  const paints = ['#7c8288', '#23272c', '#8c1d1d', '#1d3553', '#c9ccd0', '#4d5a4c', '#5b5148'];
  const roadCells = new Set(); const cellKey = (x, z) => ((x + 9000) / 4 | 0) * 65536 + ((z + 9000) / 4 | 0);
  let tx = 1e9, tz = 1e9, dirty = false;
  function set(mesh, i, x, y, z, a, sx, sy = sx) { M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, a), S.set(sx, sy, sx)); mesh.setMatrixAt(i, M); }
  function plant(p) {
    tx = p.x; tz = p.z; const G = 6.5; let a = 0, b = 0, c = 0;
    const i0 = Math.floor((p.x - R) / G), i1 = Math.ceil((p.x + R) / G), j0 = Math.floor((p.z - R) / G), j1 = Math.ceil((p.z + R) / G);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const h = hash(i, j), x = (i + hash(i, j, 1)) * G, z = (j + hash(i, j, 2)) * G, d = Math.hypot(x - p.x, z - p.z); if (d > R) continue; if (d < 1.2 || CLEARINGS.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r)) continue;
      const cover = terrain.coverAt(x, z); if (!(cover === 3 ? h < .80 : cover === 6 ? h < .16 : cover === 1 ? h < .035 : false)) continue;
      if (roadCells.has(cellKey(x, z)) || data.buildingAt(x, z)) continue;
      const pine = hash(i, j, 3) < (cover === 3 ? .66 : .3), s = (.72 + hash(i, j, 4) * .75) * (cover === 3 ? 1.15 : .8), y = terrain.heightAt(x, z) - .15, r = h * 40;
      if (d < near && pine && a < T.con.instanceMatrix.count) set(T.con, a++, x, y, z, r, s); else if (!pine && d < near && b < T.leaf.instanceMatrix.count) set(T.leaf, b++, x, y, z, r, s * 1.15); else if (pine && c < CAP) set(T.far, c++, x, y, z, r, s);
    }
    T.con.count = a; T.leaf.count = b; T.far.count = c; for (const m of Object.values(T)) m.instanceMatrix.needsUpdate = true;
  }
  function flush(p) {
    const fill = (mesh, map, cap) => { let i = 0; for (const l of map.values()) for (const o of l) if (i < cap) { M.compose(V.set(o.x, o.y, o.z), Q.setFromAxisAngle(UP, o.a), S.set(1, 1, 1)); mesh.setMatrixAt(i, M); if (o.c) mesh.setColorAt(i, col.set(o.c)); i++; } mesh.count = i; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
    fill(cars, chunkCars, 900); fill(lamps, chunkLamps, 1400); dirty = false; if (p) plant(p);
  }
  return {
    trees: T, flush,
    collide(pos, radius) { // trunks only, near trees; parked cars and lamp posts
      for (const l of chunkCars.values()) for (const o of l) if (Math.abs(o.x - pos.x) < 4 && Math.abs(o.z - pos.z) < 4) pushBox(pos, radius, o, Math.cos(o.a), -Math.sin(o.a), 2.15, .86);
      for (const l of chunkLamps.values()) for (const o of l) if (Math.abs(o.x - pos.x) < 1 && Math.abs(o.z - pos.z) < 1) pushRound(pos, radius, o, .08);
      for (const [m, tr] of [[T.con, .22], [T.leaf, .2]]) { const e = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const dx = pos.x - e[i * 16 + 12], dz = pos.z - e[i * 16 + 14], k = radius + tr; if (dx > k || dx < -k || dz > k || dz < -k) continue; const d = Math.hypot(dx, dz) || .001; if (d < k) { pos.x += dx / d * (k - d); pos.z += dz / d * (k - d); } } }
      return pos;
    },
    addChunk(key, c, d) {
      const L = [], K = [];
      for (const r of d.roads) {
        let run = hash(r.pts[0][0], r.pts[0][1]) * 20, lampAt = 12 + run;
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue; const ux = (bx - ax) / l, uz = (bz - az) / l;
          for (let s = 0; s <= l; s += 2) for (let w = -r.width / 2 - 1; w <= r.width / 2 + 1; w += 2) roadCells.add(cellKey(ax + ux * s - uz * w, az + uz * s + ux * w));
          if (r.cls === 0 && r.lit) {
            while (lampAt < l) { const o = r.width / 2 + .8, x = ax + ux * lampAt - uz * o, z = az + uz * lampAt + ux * o; if (!data.buildingAt(x, z)) L.push({ x, z, y: terrain.heightAt(x, z), a: Math.atan2(-ux, -uz) }); lampAt += 34; }
            lampAt -= l;
            if (r.width < 7) for (let s = 3; s < l - 3; s += 6.2) { const h = hash((ax + s) * 3, az * 3 + s, 5); if (h > .20) continue; const o = r.width / 2 - .1, x = ax + ux * s + uz * o, z = az + uz * s - ux * o; if (!data.buildingAt(x, z)) K.push({ x, z, y: terrain.heightAt(x, z) + .1, a: Math.atan2(-uz, ux) + (h > .1 ? Math.PI : 0), c: paints[(h * 35 | 0) % paints.length] }); }
          }
        }
      }
      chunkLamps.set(key, L); chunkCars.set(key, K); dirty = true;
    },
    removeChunk(key) { chunkLamps.delete(key); chunkCars.delete(key); dirty = true; },
    update(dt, t, p) { if (dirty) flush(null); if (Math.hypot(p.x - tx, p.z - tz) > (q === 'low' ? 22 : 35)) plant(p); },
    setPower() {},
  };
}
