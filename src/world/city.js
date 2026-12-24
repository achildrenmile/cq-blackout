import * as THREE from 'three';
import { parseCity, collideCity } from './city-data.js';
import { createProps } from './props.js';
import { NOISE_GLSL } from './glsl.js';
const BASE = import.meta.env.BASE_URL;
const WALLS = ['#d9cfb8', '#cfc4a4', '#c9b18c', '#d8d5cc', '#b9b6ad', '#c79f7c', '#d5c08f', '#bfc3b8', '#cbb0a0', '#aeb4ba'].map((c) => new THREE.Color(c));
const ROOFS = ['#5c3a30', '#4a3b36', '#3d3f44', '#6a4538'].map((c) => new THREE.Color(c));

const FLOOR_H = [2.6, 3.0, 5.0, 3.3, 9];
const CELL_W = [9, 3.1, 7, 2.9, 5];

function facadeMaterial(uni) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell; attribute vec4 aux; varying vec2 vC; varying vec4 vA; varying vec3 vP, vN0;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = cell; vA = aux; vP = position; vN0 = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vC; varying vec4 vA; varying vec3 vP, vN0; uniform float power, clock; float gGlass = 0.0; vec3 gGlow = vec3(0.0);
      ${NOISE_GLSL}
      float box(vec2 f, vec2 a, vec2 b, vec2 w){ vec2 r = smoothstep(a - w, a + w, f) * (1.0 - smoothstep(b - w, b + w, f)); return r.x * r.y; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dist = length(vViewPosition); float kind = floor(vA.w + 0.5);
        if (kind < 0.5) { // roof: tiles under snow that has slid off in places
          float snow = smoothstep(0.30, 0.52, fbm(vP.xz * 0.35 + vA.z * 40.0) + vN0.y * 0.35 - 0.12);
          float tile = 0.85 + 0.15 * step(0.5, fract(vP.y * 3.2)) * (1.0 - smoothstep(15.0, 45.0, dist));
          diffuseColor.rgb = mix(diffuseColor.rgb * tile, vec3(0.70, 0.75, 0.83) * (0.86 + 0.2 * vnoise(vP.xz * 1.3)), snow);
        } else {
          vec2 wall = vec2(vC.x * vA.x, vC.y * vA.y);
          float stain = fbm(wall * vec2(0.55, 0.22) + vA.z * 90.0);
          diffuseColor.rgb *= 0.80 + 0.30 * stain;
          diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.1, 0.9, wall.y));             // splash zone
          vec2 id = floor(vC), f = fract(vC); vec2 w = max(fwidth(vC) * 0.75, vec2(0.004));
          float far = clamp(max(w.x, w.y) * 2.2 - 0.35, 0.0, 1.0);
          float rnd = hash21(id + floor(vA.z * 977.0));
          vec2 a = vec2(0.30, 0.28), b = vec2(0.70, 0.76);
          if (kind > 2.5 && kind < 3.5) { a = vec2(0.27, 0.22); b = vec2(0.73, 0.78); if (id.y < 0.5) { a = vec2(0.10, 0.12); b = vec2(0.90, 0.80); } }
          if (kind > 1.5 && kind < 2.5) { a = vec2(0.12, 0.62); b = vec2(0.88, 0.82); }
          bool door = kind < 1.5 && id.y < 0.5 && hash21(vec2(id.x, floor(vA.z * 313.0))) > 0.82;
          if (door) { a = vec2(0.32, 0.0); b = vec2(0.68, 0.72); }
          bool none = kind > 3.5 || rnd < 0.06;
          if (kind > 4.5 && id.y < 0.5 && vC.y > 0.0) { // garage or shed: one ribbed door on some walls
            float has = step(0.45, rnd), dr = box(f, vec2(0.30, 0.0), vec2(0.60, 0.80), w) * has, fr = box(f, vec2(0.285, 0.0), vec2(0.615, 0.835), w) * has;
            vec3 dc = mix(vec3(0.20, 0.13, 0.08), vec3(0.42, 0.43, 0.42), step(0.6, hash21(vec2(vA.z * 50.0, 3.0))));
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.45, fr); diffuseColor.rgb = mix(diffuseColor.rgb, dc * (0.75 + 0.25 * smoothstep(0.02, 0.12, fract(f.y * 9.0))), dr);
          }
          if (!none) {
            float frame = box(f, a - vec2(0.035, 0.03), b + vec2(0.035, 0.03), w), glass = box(f, a, b, w);
            float bar = max(1.0 - smoothstep(0.012, 0.012 + w.x, abs(f.x - 0.5)), 1.0 - smoothstep(0.012, 0.012 + w.y, abs(f.y - mix(a.y, b.y, 0.68))));
            float sill = box(f, vec2(a.x - 0.06, a.y - 0.07), vec2(b.x + 0.06, a.y - 0.03), w);
            float shade = box(f, vec2(a.x, b.y - 0.07), b, w);                              // reveal shadow
            vec3 fc = kind > 2.5 ? vec3(0.56, 0.54, 0.50) : vec3(0.72, 0.70, 0.66);
            diffuseColor.rgb = mix(diffuseColor.rgb, fc, frame * 0.8 * (1.0 - far));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.78, 0.85), sill * (1.0 - far));  // snow on the sill
            float g = glass * (door ? 0.0 : 1.0 - bar * 0.85 * (1.0 - far)); 
            bool blind = rnd > 0.72;
            vec3 gc = door ? vec3(0.13, 0.085, 0.05) : blind ? vec3(0.36, 0.34, 0.30) * (0.8 + 0.2 * step(0.5, fract(f.y * 22.0))) : vec3(0.012, 0.016, 0.024);
            diffuseColor.rgb = mix(diffuseColor.rgb, gc, max(g, door ? glass : 0.0)); diffuseColor.rgb *= 1.0 - 0.45 * shade * (1.0 - far);
            gGlass = blind || door ? 0.0 : g;
            // A few candles and torches; ordinary lights once power is back.
            float r2 = hash21(id * 1.7 + floor(vA.z * 733.0));
            float candle = step(0.965, r2) * (0.75 + 0.25 * vnoise(vec2(clock * 3.0 + r2 * 90.0, r2 * 50.0)));
            float lamp = step(0.55, r2);
            vec2 q = (f - vec2(0.5, a.y + 0.12)) * vec2(1.0, 1.0);
            gGlow = g * mix(vec3(1.0, 0.46, 0.14) * candle * (0.10 + 0.9 * exp(-dot(q, q) * 26.0)) * 0.75, vec3(1.0, 0.76, 0.46) * lamp * 1.1, power);
            if (blind) gGlow *= 0.35;
          }
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, gGlass);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gGlow;\n{ float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0); totalEmissiveRadiance += gGlass * vec3(0.020, 0.030, 0.050) * (0.4 + 2.2 * fr); }');
  };
  return m;
}
function roadMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rd; varying vec4 vR; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = rd; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vR; varying vec3 vP; float gIce = 0.0;\n' + NOISE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float ax = vR.x * vR.z * 0.5, half_ = vR.z * 0.5;            // metres from the centre line
        float n = fbm(vP.xz * 0.5), fine = vnoise(vP.xz * 6.0);
        vec3 snow = vec3(0.60, 0.64, 0.71) * (0.82 + 0.25 * n), base = vec3(0.075, 0.08, 0.09) * (0.75 + 0.5 * fine);
        float bare;
        if (vR.w < 0.5) { float lane = half_ > 2.4 ? half_ * 0.5 : 0.0, o = abs(abs(ax) - lane); // two wheel tracks per lane
          bare = 1.0 - smoothstep(0.16, 0.46, abs(o - 0.78) + (n - 0.5) * 0.5); bare = max(bare * 0.9, smoothstep(0.56, 0.70, n) * 0.6); }
        else if (vR.w < 1.5) { bare = 0.55 * smoothstep(0.42, 0.62, n) * (1.0 - smoothstep(0.4, 0.95, abs(vR.x))); }
        else { base = vec3(0.10, 0.085, 0.065); bare = 0.6 * (1.0 - smoothstep(0.1, 0.8, abs(vR.x))) * smoothstep(0.30, 0.55, n); }
        diffuseColor.rgb = mix(snow, base, bare); gIce = bare;
        float bank = smoothstep(0.86, 0.98, abs(vR.x)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.65, 0.71), bank * 0.5);
        diffuseColor.a = 1.0 - smoothstep(0.70, 0.98, abs(vR.x) + (fine - 0.5) * 0.22 + (n - 0.5) * 0.25);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.95, 0.42, gIce * (vR.w < 1.5 ? 1.0 : 0.2));');
  };
  return m;
}

export async function loadCity(ctx, terrain) {
  const buf = await fetch(BASE + 'data/city.bin').then((r) => { if (!r.ok) throw new Error('city ' + r.status); return r.arrayBuffer(); });
  const data = parseCity(buf), group = new THREE.Group(); group.name = 'city'; ctx.scene.add(group);
  const uni = { power: { value: 0 }, clock: { value: 0 } }, facade = facadeMaterial(uni), roadMat = roadMaterial(), tint = new THREE.Color();
  const live = new Map(), props = createProps(ctx, terrain, data);

  function buildBuildings(list) {
    const P = [], N = [], C = [], U = [], A = [];
    const put = (x, y, z, n, c, u, v, aux) => { P.push(x, y, z); N.push(...n); C.push(c.r, c.g, c.b); U.push(u, v); A.push(...aux); };
    const tri = (a, b, c, col, aux) => { // flat-shaded, forced to face up
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; if (n[1] < 0) { [b, c] = [c, b]; n = n.map((v) => -v); }
      const l = Math.hypot(...n) || 1; n = n.map((v) => v / l); for (const q of [a, b, c]) put(q[0], q[1], q[2], n, col, 0, 0, aux);
    };
    for (const b of list) {
      const p = b.pts, n = p.length, y1 = b.base + b.height, fh = b.height / Math.max(1, Math.round(b.height / FLOOR_H[b.cls]));
      const col = tint.copy(WALLS[(b.seed * 997 | 0) % WALLS.length]).multiplyScalar(b.cls === 2 ? 0.7 : 0.72 + 0.25 * ((b.seed * 37) % 1)).clone(), rc = ROOFS[(b.seed * 331 | 0) % ROOFS.length];
      const kind = b.cls === 0 ? 5 : b.cls === 4 ? 4 : b.cls;
      const wall = (a, c, top0, top1, y0 = b.base - 1.2) => {
        const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return; const nn = [-dz / L, 0, dx / L];
        const cells = Math.floor(L / CELL_W[b.cls] + 0.45), k = L < 2 || cells < 1 ? 4 : kind, cw = L / Math.max(1, cells), aux = [cw, fh, b.seed, k], v = (y) => (y - b.base) / fh, uL = Math.max(1, cells);
        put(a[0], y0, a[1], nn, col, 0, v(y0), aux); put(c[0], y0, c[1], nn, col, uL, v(y0), aux); put(c[0], top1, c[1], nn, col, uL, v(top1), aux);
        put(a[0], y0, a[1], nn, col, 0, v(y0), aux); put(c[0], top1, c[1], nn, col, uL, v(top1), aux); put(a[0], top0, a[1], nn, col, 0, v(top0), aux);
      };
      const ra = [1, 1, b.seed, 0];
      // Footprints run clockwise seen from above, so walls are walked backwards to face outwards.
      for (let i = 0, j = n - 1; i < n; j = i++) wall(p[i], p[j], y1, y1, i === b.open ? b.base + 3.1 : undefined);
      if (b.roof === 1 && n === 4) {
        const d = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]), k = d(0, 1) >= d(1, 2) ? 0 : 1, q = [0, 1, 2, 3].map((i) => p[(i + k) % 4]);
        const span = (d((1 + k) % 4, (2 + k) % 4)), rise = Math.min(5.5, span * 0.42), m = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], r0 = m(q[3], q[0]), r1 = m(q[1], q[2]);
        const o = 0.45, ax = r1[0] - r0[0], az = r1[1] - r0[1], al = Math.hypot(ax, az) || 1, ux = ax / al * o, uz = az / al * o;
        const eave = (e, r, s) => { const ex = e[0] - r[0], ez = e[1] - r[1], l = Math.hypot(ex, ez) || 1; return [e[0] + ex / l * o + ux * s, y1 - rise * (o / l), e[1] + ez / l * o + uz * s]; };
        const R0 = [r0[0] - ux, y1 + rise, r0[1] - uz], R1 = [r1[0] + ux, y1 + rise, r1[1] + uz], a0 = eave(q[0], r0, -1), a1 = eave(q[1], r1, 1), a2 = eave(q[2], r1, 1), a3 = eave(q[3], r0, -1);
        tri(a0, a1, R1, rc, ra); tri(a0, R1, R0, rc, ra); tri(a2, a3, R0, rc, ra); tri(a2, R0, R1, rc, ra);
        const gable = (u, v, r) => { const dx = v[0] - u[0], dz = v[1] - u[1], L = Math.hypot(dx, dz) || 1; let nn = [-dz / L, 0, dx / L]; const cx = (q[0][0] + q[2][0]) / 2, cz = (q[0][1] + q[2][1]) / 2; let A1 = u, B1 = v;
          if (nn[0] * (r[0] - cx) + nn[2] * (r[1] - cz) < 0) { nn = nn.map((t) => -t); A1 = v; B1 = u; } const x = [1, 1, b.seed, 4]; put(A1[0], y1, A1[1], nn, col, 0, 9, x); put(B1[0], y1, B1[1], nn, col, 0, 9, x); put(r[0], y1 + rise, r[1], nn, col, 0, 9, x); };
        gable(q[3], q[0], r0); gable(q[1], q[2], r1);
      } else {
        let cap = p, yc = y1 + 0.05;
        if (b.roof && n > 3) { // hipped: push the eave line inwards along the corner bisectors
          const width = Math.min(b.box[2] - b.box[0], b.box[3] - b.box[1]), inset = Math.min(3.2, width * 0.24), rise = inset * 0.85;
          cap = p.map((v, i) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], e = [v[0] - a[0], v[1] - a[1]], f = [c[0] - v[0], c[1] - v[1]], l1 = Math.hypot(...e) || 1, l2 = Math.hypot(...f) || 1;
            const n1 = [-e[1] / l1, e[0] / l1], n2 = [-f[1] / l2, f[0] / l2], k = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [v[0] + (n1[0] + n2[0]) / k * inset, v[1] + (n1[1] + n2[1]) / k * inset]; });
          yc = y1 + rise;
          for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [p[i][0], y1, p[i][1]], c = [p[j][0], y1, p[j][1]], d = [cap[j][0], yc, cap[j][1]], e = [cap[i][0], yc, cap[i][1]]; tri(a, c, d, rc, ra); tri(a, d, e, rc, ra); }
        }
        const v2 = cap.map((v) => new THREE.Vector2(v[0], v[1]));
        for (const f of THREE.ShapeUtils.triangulateShape(v2, [])) tri(...f.map((i) => [cap[i][0], yc, cap[i][1]]), rc, ra);
      }
    }
    if (!P.length) return null;
    const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', P, 3); f('normal', N, 3); f('color', C, 3); f('cell', U, 2); f('aux', A, 4);
    const m = new THREE.Mesh(g, facade); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
  function buildRoads(list) {
    const P = [], N = [], R = [], I = [];
    for (const r of list) {
      const q = []; r.pts.forEach((v, i) => { if (i) { const u = r.pts[i - 1], k = Math.max(1, Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]) / 5)); for (let s = 1; s <= k; s++) q.push([u[0] + (v[0] - u[0]) * s / k, u[1] + (v[1] - u[1]) * s / k]); } else q.push(v); });
      const base = P.length / 3, lift = r.cls === 0 ? 0.10 : 0.13;
      q.forEach((v, i) => {
        const a = q[Math.max(0, i - 1)], c = q[Math.min(q.length - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
        for (const s of [-1, 0, 1]) { const x = v[0] + nx * s * r.width / 2, z = v[1] + nz * s * r.width / 2; P.push(x, terrain.heightAt(x, z) + lift, z); N.push(0, 1, 0); R.push(s, i * 5, r.width, r.cls); }
        if (i) { const k = base + i * 3; for (const s of [0, 1]) I.push(k - 3 + s, k - 2 + s, k + s, k - 2 + s, k + 1 + s, k + s); }
      });
    }
    if (!P.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('rd', new THREE.Float32BufferAttribute(R, 4)); g.setIndex(I);
    const m = new THREE.Mesh(g, roadMat); roadMat.side = THREE.DoubleSide; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
  function load(key, c) { const d = data.read(c), g = new THREE.Group(); for (const m of [buildBuildings(d.buildings), buildRoads(d.roads)]) if (m) g.add(m); group.add(g); live.set(key, g); props.addChunk(key, c, d); }
  function unload(key) { const g = live.get(key); g.traverse((o) => o.geometry?.dispose()); group.remove(g); live.delete(key); props.removeChunk(key); }

  function wanted(p) {
    const s = data.size, r = ctx.quality.viewDistance * 0.95, out = [];
    for (const [k, c] of data.chunks) { const d = Math.hypot(Math.max(0, Math.abs(c.ox + s / 2 - p.x) - s / 2), Math.max(0, Math.abs(c.oz + s / 2 - p.z) - s / 2)); if (d < r) out.push([d, k, c]); }
    return out.sort((a, b) => a[0] - b[0]);
  }
  let queue = [], lx = 1e9, lz = 1e9;
  function refresh(p) { lx = p.x; lz = p.z; const w = wanted(p), keep = new Set(w.map((q) => q[1])); for (const k of [...live.keys()]) if (!keep.has(k)) unload(k); queue = w.filter((q) => !live.has(q[1])); }
  return {
    group, data, props,
    prime(p, onProgress) { refresh(p); const n = queue.length; return new Promise((done) => { const step = () => { const t0 = performance.now(); while (queue.length && performance.now() - t0 < 24) { const [, k, c] = queue.shift(); load(k, c); } onProgress?.(1 - queue.length / n); queue.length ? setTimeout(step) : (props.flush(p), done()); }; step(); }); },
    update(dt, t, p) { uni.clock.value = t; if (Math.hypot(p.x - lx, p.z - lz) > 60) refresh(p); if (queue.length) { const [, k, c] = queue.shift(); load(k, c); } props.update(dt, t, p); },
    collide: (pos, radius) => props.collide(collideCity(data, pos, radius), radius),
    buildingHeightAt: data.heightAt,
    setPower(on) { uni.power.value = on ? 1 : 0; props.setPower(on); },
  };
}
