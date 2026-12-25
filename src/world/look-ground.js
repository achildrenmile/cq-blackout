import * as THREE from 'three';
import { createRng } from '../core/rng.js';
import { approach } from './routes.js';
import { climate } from '../core/climate.js';
import { wetness } from '../core/weather.js';
import { lookTexture } from './look-materials.js';
// Snow, slush and tracks: one GLSL library for terrain and roads, and a painted map of the yard in front of the Leuchtturm.
const blank = new THREE.DataTexture(new Uint8Array([128, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
const forest = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); forest.needsUpdate = true;
const uniforms = { gForest: { value: forest }, gLand: { value: new THREE.Vector4(0, 0, 0, 0) }, gYard: { value: blank }, gRect: { value: new THREE.Vector4(0, 0, 0, 1) } };
export function groundUniforms(s) {
  Object.assign(s.uniforms, uniforms, { gWet: wetness, gTrod: { value: lookTexture('trod') }, gTracks: { value: lookTexture('tracks') }, gSnow: { value: lookTexture('snow') }, gAsphalt: { value: lookTexture('asphalt') } });
}
/** Tells the shader where the wood is: cover is the class per pixel of `size` metres, 3 is forest. */
export function setLand(cover, w, h, x0, z0, size) {
  const wood = new Uint8Array(cover.length); for (let i = 0; i < wood.length; i++) wood[i] = cover[i] === 3 ? 255 : 0;
  const t = new THREE.DataTexture(wood, w, h, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; uniforms.gForest.value = t; uniforms.gLand.value.set(x0, z0, 1 / (w * size), 1 / (h * size));
}
/** The forecourt of the Leuchtturm: no grass there. */
export const inYard = (x, z) => { const r = uniforms.gRect.value, k = .5 / r.z; return r.z < 1 && Math.hypot(Math.max(0, Math.abs(x - r.x - k) - 14), Math.max(0, Math.abs(z - r.y - k) - 14)) < 10.6; };
// Without snow: grass that is worn to earth where people walk. Same inputs and outputs as snowAt.
export const GRASS = { spring: ['0.092, 0.094, 0.040', '0.182, 0.150, 0.084'], summer: ['0.086, 0.082, 0.037', '0.204, 0.158, 0.088'], autumn: ['0.088, 0.085, 0.043', '0.178, 0.128, 0.064'] };
// Autumn: one leaf per square, turned, shifted and coloured by chance. Far away only their average is left.
const LEAF = `
vec4 leafLayer(vec2 p, float cell, float seed, float thick, float px){ // colour, cover; leaves its tilt in gSlope
  vec2 id = floor(p / cell), h = vec2(hash21(id + seed), hash21(id * 1.7 + seed + 31.0)); float there = step(h.x, thick); if (there == 0.0) return vec4(0.0);
  float a = h.y * 6.283, s = 0.30 + 0.16 * fract(h.x * 57.0), kind = fract(h.y * 23.0); vec2 q = (p / cell - id - 0.5 - (h.yx - 0.5) * 0.30); q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q / s; q.y += 0.18 * q.x * q.x * (h.x - 0.5);
  float x = clamp(q.x, -1.0, 1.0), w = (0.62 - 0.22 * kind) * (1.0 - x * x) * (1.0 - 0.42 * x) * (1.0 + (kind > 0.6 ? 0.22 * sin(x * 17.0) : 0.0)); float e = max(0.03, px / (cell * s)), d = max(abs(q.y) - w, abs(q.x) - 1.0), inside = 1.0 - smoothstep(-e * 0.5, e * 0.5, d), stalk = (1.0 - smoothstep(0.02, 0.05 + e, abs(q.y))) * step(-1.45, q.x) * step(q.x, -0.9);
  float t = fract(h.x * 13.0 + h.y * 7.0), vein = smoothstep(0.0, 0.05 + e, abs(q.y)) * (0.86 + 0.14 * smoothstep(0.0, 0.25, abs(fract(q.x * 3.0 + abs(q.y) * 2.0) - 0.5))); vec3 c = t < 0.35 ? vec3(0.235, 0.105, 0.032) : t < 0.6 ? vec3(0.300, 0.195, 0.050) : t < 0.85 ? vec3(0.130, 0.068, 0.034) : vec3(0.215, 0.060, 0.026);
  float on = max(inside, stalk); gSlope = mix(gSlope, (h - 0.5) * 0.9 + vec2(q.y, 0.0) * 0.5, on); return vec4(c * (0.62 + 0.75 * fract(h.y * 71.0)) * (0.72 + 0.28 * vein), on);
}`;
const soil = (low) => { const [a, b] = GRASS[climate.season]; return `${LEAF}
void snowAt(vec2 p, float wear, float dist){
  float n = vnoise(p * 0.11) * 0.65 + vnoise(p * 0.53) * 0.35, far = smoothstep(10.0, 60.0, dist); wear = clamp(wear + (n - 0.5) * 0.9 * step(0.02, wear), 0.0, 1.0);
  vec3 g = texture2D(gTrod, R1 * p / 1.3).rgb, c = texture2D(gTrod, R2 * p / 5.3).rgb, as = texture2D(gAsphalt, p / 1.8).rgb;
  float blade = mix(vnoise(vec2(p.x * 34.0 + n * 9.0, p.y * 21.0)) * 0.6 + vnoise(p * 71.0) * 0.4, 0.5, far), tuft = vnoise(p * 2.3) * 0.5 + c.b * 0.5;
  vec3 green = mix(vec3(${a}), vec3(${b}), clamp(0.42 + (n - 0.5) * 2.0 + (${low ? 'c.b - 0.5' : 'vnoise(p * 0.037) - 0.5'}) * 1.1 + (tuft - 0.5) * 0.7, 0.0, 1.0)) * (0.66 + 0.68 * blade) * (0.7 + 0.6 * tuft);
  vec3 earth = vec3(0.150, 0.125, 0.095) * (0.55 + 0.9 * as.b); float worn = smoothstep(0.45, 0.80, wear + (g.b - 0.5) * 0.5);
  gCol = mix(green, earth, worn) * 1.25; gSlope = mix(slopeOf(g) * 0.8 + vec2(blade - 0.5) * 0.5, slopeOf(as) * 0.6 + slopeOf(c) * 0.5, worn);
  gRough = mix(0.97, mix(0.70, mix(0.18, 0.60, smoothstep(0.35, 0.6, c.b)), worn), gWet);
  float wood = smoothstep(0.35, 0.65, texture2D(gForest, (p - gLand.xy) * gLand.zw).r + (n - 0.5) * 0.35), px = length(fwidth(p)) * 0.7, near = 1.0 - smoothstep(0.030, 0.150, px); // px: metres per pixel
  if (wood > 0.0) { // forest floor: needles, old beech leaves, some moss, earth on the trodden parts; the tint of the land cover makes it brown
    float moss = smoothstep(0.62, 0.80, ${low ? 'n' : 'vnoise(p * 0.37)'} * 0.6 + tuft * 0.4), fine = mix(${low ? '0.25 + 0.5 * vnoise(R1 * p * vec2(60.0, 23.0))' : 'vnoise(R1 * p * vec2(90.0, 17.0)) * 0.5 + vnoise(R2 * p * vec2(17.0, 80.0)) * 0.5'}, 0.5, 1.0 - near);
    vec3 floor_ = mix(vec3(0.185, 0.180, 0.175), vec3(0.245, 0.215, 0.185), ${low ? 'n' : 'vnoise(p * 0.9)'}) * (0.38 + 1.0 * fine) * (0.60 + 0.80 * c.b) * ${low ? '1.0' : '(0.80 + 0.40 * texture2D(gTracks, p / 11.0).b) * (0.82 + 0.36 * vnoise(p * 3.1))'}; floor_ = mix(floor_, vec3(0.135, 0.255, 0.115) * (0.6 + 0.8 * blade), moss * 0.7);
    gCol = mix(gCol, mix(floor_, earth, worn * 0.6) * 1.15, wood); gSlope = mix(gSlope, slopeOf(g) * 0.5 + vec2(fine - 0.5) * 0.7 + slopeOf(c) * 0.4, wood); }
  float thick = ${climate.season === 'autumn' ? `min(1.0, 0.35 * wood + smoothstep(${low ? '0.25, 0.65' : '0.30, 0.78'}, ${low ? 'n * 0.55 + tuft * 0.45' : 'vnoise(p * 0.23) * 0.55 + vnoise(p * 1.3) * 0.45'}))` : `wood * smoothstep(${low ? '0.25, 0.70' : '0.30, 0.85'}, ${low ? 'n * 0.6 + tuft * 0.4' : 'vnoise(p * 0.31) * 0.6 + vnoise(p * 1.7) * 0.4'})`};
  if (thick > 0.02) { vec3 heap = ${climate.season === 'autumn' ? 'vec3(0.150, 0.082, 0.032)' : 'vec3(0.0)'}; heap = mix(heap, vec3(0.215, 0.185, 0.155), wood); gCol *= 1.0 - 0.30 * thick * near;
    if (near > 0.0) { vec4 l = leafLayer(p, 0.125, 3.0, thick * 0.85, px); vec3 tone = mix(vec3(1.0), ${climate.season === 'autumn' ? 'vec3(1.5, 2.0, 2.8)' : 'vec3(0.80, 1.35, 2.4)'}, wood), with = mix(gCol, l.rgb * tone, l.a); ${low ? '' : 'l = leafLayer(R1 * p, 0.115, 57.0, thick * 0.75, px);'} with *= 1.0 - 0.35 * l.a * (1.0 - l.a); gCol = mix(mix(gCol, heap, thick * 0.42), mix(with, l.rgb * tone, l.a), near); } else gCol = mix(gCol * (1.0 - 0.30 * thick), heap, thick * 0.42); }
}`; };
export const groundGLSL = (low) => `
${low ? '#define LOOK_LOW' : ''}
uniform float gWet; uniform sampler2D gForest; uniform vec4 gLand; uniform sampler2D gTrod, gTracks, gSnow, gAsphalt, gYard; uniform vec4 gRect;
vec3 gCol = vec3(0.0); vec2 gSlope = vec2(0.0); float gRough = 0.95; vec4 gY = vec4(0.5, 0.0, 0.0, 1.0);
const mat2 R1 = mat2(0.829, 0.559, -0.559, 0.829), R2 = mat2(0.342, -0.940, 0.940, 0.342);
vec2 slopeOf(vec3 t){ return t.xy * 2.0 - 1.0; }
${climate.snow ? '' : soil(low)}
void ${climate.snow ? 'snowAt' : 'unusedSnow'}(vec2 p, float wear, float dist){ // wear 0 = untouched, 1 = trodden flat
  float n = vnoise(p * 0.11) * 0.65 + vnoise(p * 0.53) * 0.35; wear = clamp(wear + (n - 0.5) * 0.9 * step(0.02, wear), 0.0, 1.0);
  vec3 a = texture2D(gSnow, p / 1.7).rgb, c = texture2D(gTrod, R1 * p / 6.8).rgb, d = texture2D(gTracks, R2 * p / 47.0).rgb;
  #ifdef LOOK_LOW
  vec3 b = c;
  #else
  vec3 b = texture2D(gTracks, R2 * p / 9.5).rgb;
  #endif
  vec2 sb = slopeOf(b) * R2, sc = slopeOf(c) * R1;
  gSlope = slopeOf(a) * mix(0.45, 0.8, wear) + mix(sb * smoothstep(0.02, 0.3, wear), sc * 1.5, smoothstep(0.2, 0.6, wear)) * (0.55 + 0.85 * wear) + slopeOf(d) * R2 * 0.9;
  float h = mix(b.b, c.b, smoothstep(0.2, 0.6, wear));
  gCol = mix(vec3(0.70, 0.735, 0.79), vec3(0.50, 0.515, 0.54), wear * 0.75) * (0.80 + 0.22 * a.b + 0.26 * (h - 0.5) + 0.22 * (d.b - 0.5) + 0.14 * n);
  float mud = smoothstep(0.70, 1.0, wear) * smoothstep(0.56, 0.30, h); gCol = mix(gCol, vec3(0.20, 0.185, 0.165), mud * 0.55);
  gRough = mix(0.93, 0.72, wear * (1.0 - h));
}
void yardAt(vec2 p, float hard){ // painted map: height, dirt, bare ground, occlusion
  vec2 u = (p - gRect.xy) * gRect.z; vec2 k = smoothstep(vec2(0.0), vec2(0.04), u) * smoothstep(vec2(1.0), vec2(0.96), u); float in_ = k.x * k.y * step(0.0001, gRect.z); if (in_ <= 0.0) return;
  vec4 t = texture2D(gYard, u); float e = gRect.w; t = mix(vec4(0.5, 0.0, 0.0, 1.0), t, in_); gY = t;
  vec2 s = vec2(texture2D(gYard, u - vec2(e, 0.0)).r - texture2D(gYard, u + vec2(e, 0.0)).r, texture2D(gYard, u - vec2(0.0, e)).r - texture2D(gYard, u + vec2(0.0, e)).r);
  vec3 as = texture2D(gAsphalt, p / 1.8).rgb; float edge = texture2D(gSnow, p / 0.9).b;
  ${climate.snow ? '' : `{ // without snow a forecourt: asphalt with seams and patches, a row of edging stones, then grass
    vec2 m = (u - 0.5) / gRect.z, a = abs(m) - vec2(14.0); float d = length(max(a, 0.0)) - 10.0, w = max((fwidth(p.x) + fwidth(p.y)) * 0.6, 0.004), in2 = smoothstep(w, -w, d), big = vnoise(p * 0.13), n = vnoise(p * 0.9);
    vec3 c = vec3(0.072, 0.072, 0.074) * (0.45 + 1.1 * as.b) * (0.78 + 0.45 * big) * (0.9 + 0.2 * n); vec2 g = abs(fract(m / 7.25 + 0.5) - 0.5) * 7.25; c *= 1.0 - 0.45 * smoothstep(0.02 + w, 0.004, min(g.x, g.y));
    vec2 q = floor(m / 7.25), l = mod(m, 7.25) - 3.6; float pd = max(abs(l.x) - 0.8 - 1.3 * hash21(q + 1.0), abs(l.y) - 0.6 - 1.4 * hash21(q + 2.0)), ph = step(hash21(q + 9.0), 0.36); c *= 1.0 - ph * (0.30 * smoothstep(w, -w, pd) + 0.35 * smoothstep(0.04 + w, 0.0, abs(pd)));
    float cr = abs(vnoise(p * 0.5) * 0.52 + vnoise(p * 2.1) * 0.26 + vnoise(p * 7.3) * 0.14 + vnoise(p * 23.0) * 0.08 - 0.5); c *= 1.0 - 0.45 * smoothstep(0.008 + w * 0.1, 0.002, cr) * smoothstep(0.45, 0.6, big);
    c = mix(c, vec3(0.115, 0.105, 0.092) * (0.6 + 0.8 * edge), t.g * 0.28); float rim = smoothstep(-0.14 - w, -0.14 + w, d); float jt = fract((abs(a.x) > abs(a.y) ? m.y : m.x)); c = mix(c, vec3(0.20, 0.198, 0.19) * (0.65 + 0.7 * as.b) * (1.0 - 0.45 * smoothstep(0.03, 0.01, jt)), rim); c *= 1.0 - 0.4 * smoothstep(0.05, 0.0, abs(d + 0.16));
    gCol = mix(gCol, c, in2) * mix(1.0, t.a, in2); gCol *= 1.0 - 0.35 * smoothstep(0.30, 0.0, d) * (1.0 - in2); float pud = smoothstep(0.42, 0.62, big * 0.6 + n * 0.3 + (edge - 0.5) * 0.25); gSlope = mix(gSlope, slopeOf(as) * mix(0.75, 0.3, gWet * pud), in2);
    gRough = mix(gRough, mix(0.70 + 0.25 * as.b, mix(0.42, 0.08, pud), gWet), in2); gCol *= 1.0 - 0.35 * gWet * in2; return; }`}
  s *= 1.0 - hard; t.r = mix(t.r, 0.5, hard); t.g *= 1.0 - hard;
  gSlope = gSlope * (1.0 - 0.45 * smoothstep(0.0, 0.3, abs(t.r - 0.5) * 2.0)) + s * 2.6 * in_;
  gCol *= 1.0 - 0.75 * clamp(0.5 - t.r, 0.0, 0.5);
  gCol = mix(gCol, vec3(0.235, 0.215, 0.19) * (0.6 + 0.8 * edge), t.g * smoothstep(0.25, 0.75, t.g + (edge - 0.5) * 0.9) * 0.8);
  float bk = t.b + (edge - 0.5) * 0.55, bare = smoothstep(0.44, 0.60, bk); gCol = mix(gCol, vec3(0.24, 0.23, 0.215) * (0.6 + 0.7 * edge), smoothstep(0.18, 0.44, bk) * 0.75); gRough = mix(gRough, 0.6, smoothstep(0.18, 0.44, bk)); gCol = mix(gCol, vec3(0.085, 0.085, 0.09) * (0.4 + 1.2 * as.b), bare);
  gSlope = mix(gSlope, slopeOf(as) * 0.8, bare); gRough = mix(gRough, 0.42 + 0.3 * edge, bare);
  gCol *= t.a;
}
float glitter(vec2 p, vec3 v, float dist){ vec2 c = floor(p * 120.0); float r = hash21(c), q = fract(r * 7.31 + dot(v, vec3(3.1, 5.7, 4.3)) * 2.6); return step(0.95, r) * smoothstep(0.93, 1.0, q) * (1.0 - smoothstep(1.5, 6.0, dist)); }
`;
/** Footprints, wheel tracks, shovelled path and soft contact shadows around the entrance. Runs once at load. */
export function createYard(ctx, { city, site }) {
  const N = ctx.quality.name === 'low' ? 1024 : 2048, SIZE = 58, c0 = site.world(0, 15), x0 = c0.x - SIZE / 2, z0 = c0.z - SIZE / 2, r = createRng(41), K = N / SIZE, W = site.world;
  const layer = (bg) => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = bg; g.fillRect(0, 0, N, N); g.setTransform(K, 0, 0, K, -x0 * K, -z0 * K); g.lineCap = 'round'; g.lineJoin = 'round'; return g; };
  const H = layer('#808080'), D = layer('#000'), B = layer('#000'), grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  const line = (g, pts, w, v, a) => { g.strokeStyle = grey(v, a); g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z))); g.stroke(); };
  const blob = (g, p, rad, v, a) => { const f = g.createRadialGradient(p.x, p.z, 0, p.x, p.z, rad); f.addColorStop(0, grey(v, a)); f.addColorStop(.5, grey(v, a * .6)); f.addColorStop(1, grey(v, 0)); g.fillStyle = f; g.fillRect(p.x - rad, p.z - rad, rad * 2, rad * 2); };
  const wobble = (pts, k) => pts.map((p) => ({ x: p.x + (r() - .5) * k, z: p.z + (r() - .5) * k }));
  const between = (a, b, step) => { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / step)); return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n })); };
  // Shovelled way from the door to the street and along the front, snow thrown to both sides
  const ways = [[W(0, .4), W(.1, 13), W(1.2, 24)], [W(-7.5, 5.2), W(0, 4.2), W(8, 6.8)]];
  for (const w of ways) { const pts = wobble(w.slice(1).flatMap((p, i) => between(w[i], p, .7)), .22); for (const p of pts) { blob(H, { x: p.x + (r() - .5) * 3.6, z: p.z + (r() - .5) * 3.6 }, .5 + r() * .6, 205, .5); } for (const k of [1.35, 1.15, 1, .8, .55]) { line(H, wobble(pts, .3), 2.3 * k, 114, .35); line(D, wobble(pts, .5), 2.4 * k, 125, .22); line(B, wobble(pts, .5), 1.9 * k, 128, .26); } for (const p of pts) blob(B, { x: p.x + (r() - .5) * 1.2, z: p.z + (r() - .5) * 1.2 }, .35 + r() * .5, r() < .6 ? 210 : 0, .55); }
  // Wheel tracks from the street to the stopping places
  const path = approach(city.data, site.front.x, site.front.z, 200).slice(-3);
  for (const [sx, sz] of [[3, 21], [-6, 21]]) { const end = W(sx, sz), pts = [...path, end, W(sx + 2, sz - .4)], fine = pts.slice(1).flatMap((p, i) => between(pts[i], p, .12));
    for (const side of [-.8, .8]) { const o = fine.map((p, i) => { const q = fine[Math.min(i + 1, fine.length - 1)], s = fine[Math.max(0, i - 1)], dx = q.x - s.x, dz = q.z - s.z, l = Math.hypot(dx, dz) || 1; return { x: p.x - dz / l * side, z: p.z + dx / l * side, nx: -dz / l, nz: dx / l }; });
      line(H, o, .42, 160, .5); line(H, o, .24, 62, .85); line(D, o, .34, 110, .6);
      for (const p of o) { H.strokeStyle = grey(120, .45); H.lineWidth = .03; H.beginPath(); H.moveTo(p.x - p.nx * .1, p.z - p.nz * .1); H.lineTo(p.x + p.nx * .1, p.z + p.nz * .1); H.stroke(); } } }
  // Footprints
  const print = (x, z, a, left) => { const c = Math.cos(a), s = Math.sin(a), o = left ? .085 : -.085, px = x - s * o, pz = z + c * o, t = a + (left ? .13 : -.13), k = .5 + r() * .45; for (const [d, rx, ry, v, al] of [[0, .16, .085, 168, .4], [.05, .078, .04, 40, k], [-.072, .04, .034, 40, k]]) { H.fillStyle = grey(v, al); H.beginPath(); H.ellipse(px + c * d, pz + s * d, rx, ry, t, 0, 7); H.fill(); } };
  const trail = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z), t = Math.atan2(b.z - a.z, b.x - a.x), bend = (r() - .5) * 1.6; let side = r() < .5; for (let d = 0; d < l; d += .66 + r() * .1) { const k = Math.sin(d / l * Math.PI) * bend; print(a.x + Math.cos(t) * d - Math.sin(t) * k, a.z + Math.sin(t) * d + Math.cos(t) * k, t + (r() - .5) * .2, (side = !side)); } };
  const spots = [[0, 2.4], [1.6, 6.2], [-9, 8.6], [-10, 11.5], [4.2, 9.6], [9.5, 7], [-4.5, 14.4], [3, 18], [-6, 19], [8, 15.5], [-14, 9.4], [14, 12], [-18, 18], [12, 26], [-2, 27]].map(([x, z]) => W(x + (r() - .5), z + (r() - .5)));
  for (const s of spots.slice(0, 11)) { blob(D, s, 2.2, 90, .5); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() ** .7 * 1.8; print(s.x + Math.cos(a) * d, s.z + Math.sin(a) * d, r() * 6.28, r() < .5); } }
  for (let i = 0; i < 74; i++) { const a = spots[r() * spots.length | 0], b = spots[r() * spots.length | 0]; if (a !== b) trail({ x: a.x + (r() - .5) * 2, z: a.z + (r() - .5) * 2 }, { x: b.x + (r() - .5) * 2, z: b.z + (r() - .5) * 2 }); }
  // Fire barrel melts the snow; soft occlusion under everything that stands here
  const barrel = W(4.2, 8.2); if (climate.season !== 'summer') blob(B, barrel, 1.5, 255, 1); if (climate.season !== 'summer') blob(D, barrel, 2.1, 255, .8);
  const dark = [[4.2, 8.2, .8, .8], [9.5, 5, 1.9, .75], [9.0, 5, 1.6, .6], [-10.4, 6.9, 1.2, .5], [-9, 6.9, 1.4, .5], [-7.6, 6.9, 1.2, .5], [-10.4, 5.3, 1.1, .7], [-8, 5.3, 1.0, .6], [11.1, 5, .6, .5]];
  for (let i = 0; i < 4; i++) for (const s of [-.9, .9]) dark.push([-4.5 + i * 2.4 + (i > 1 ? 2.2 : 0) + s, 13, .42, .7]);
  // Height, dirt and bare ground go into red, green and blue of one picture, so only that one is read back: reading is what takes time
  for (const [g, hue] of [[H, '#f00'], [D, '#0f0'], [B, '#00f']]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = hue; g.fillRect(0, 0, N, N); }
  H.globalCompositeOperation = 'lighter'; H.drawImage(D.canvas, 0, 0); H.drawImage(B.canvas, 0, 0); const px = new Uint8Array(H.getImageData(0, 0, N, N).data.buffer);
  { // occlusion goes into alpha, read only as far as its blobs reach
    let a = N, b = N, c = 0, d = 0; for (const [x, z, rad] of dark) { const p = W(x, z), u = (p.x - x0) * K, v = (p.z - z0) * K, w = rad * K + 2; a = Math.min(a, u - w); b = Math.min(b, v - w); c = Math.max(c, u + w); d = Math.max(d, v + w); } a = Math.max(0, Math.floor(a)); b = Math.max(0, Math.floor(b)); const w = Math.min(N, Math.ceil(c)) - a, h = Math.min(N, Math.ceil(d)) - b;
    const O = layer('#fff'); for (const [x, z, rad, k] of dark) blob(O, W(x, z), rad, 0, k); const o = O.getImageData(a, b, w, h).data; for (let j = 0, i = 0; j < h; j++) for (let k = ((j + b) * N + a) * 4 + 3, e = k + w * 4; k < e; k += 4, i += 4) px[k] = o[i];
  }
  const t = new THREE.DataTexture(px, N, N); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = ctx.quality.name === 'low' ? 2 : 8; t.needsUpdate = true;
  uniforms.gYard.value = t; uniforms.gRect.value.set(x0, z0, 1 / SIZE, 1.2 / N);
}
