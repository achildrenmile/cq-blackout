import { climate } from '../core/climate.js';
import { PAVE } from './streets.js';
// A street without snow, from its own coordinates: x across, y along (metres), hw half width, ed metres to the next carriageway, pav 1 with pavements, h one number per street.
// s is the distance to the kerb with rounded corners: below 0 carriageway, above it kerb stone, pavement and gravel edge.
export const streetGLSL = () => (climate.snow ? '' : `
${climate.season === 'autumn' ? '#ifdef LOOK_LOW\n#define LEAFS 1.0\n#else\n#define LEAFS 2.0\n#endif' : ''}
float band(float v, float a, float b, float w){ return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v)); }
float street(vec2 p, vec2 q, float hw, float ed, float pav, float h, float e, float n, float big, float as, float dist){
  float a = abs(q.x), sA = a - hw, s = 2.5 - length(max(vec2(2.5) - vec2(sA, ed), 0.0)), w = max((fwidth(p.x) + fwidth(p.y)) * 0.6, 0.003), k = 1.0 - smoothstep(12.0, 45.0, dist), sd = sign(q.x), junction = smoothstep(2.0, 3.0, ed), alpha = 1.0;
  // Carriageway: worn lanes, patches, sealed cracks, seam down the middle
  float lane = hw > 2.4 ? hw * 0.5 : 0.0, o = abs(a - lane); vec3 c = vec3(0.062, 0.063, 0.066) * (0.45 + 1.1 * as) * (0.82 + 0.40 * n) * mix(0.92, 1.12, h); c *= 1.0 - 0.16 * smoothstep(0.45, 0.0, abs(o - 0.74)) * junction;
  float rough = mix(0.74, 0.95, as);
  vec2 pc = vec2(floor(q.y / 9.0), sd), pl = vec2(a - hw * (0.30 + 0.35 * hash21(pc + 7.0)), mod(q.y, 9.0) - 4.5), ps = vec2(0.45 + 0.55 * hash21(pc + 3.0), 0.7 + 2.9 * hash21(pc * 1.3 + h)); float pd = max(abs(pl.x) - ps.x, abs(pl.y) - ps.y), ph = step(hash21(pc * 2.1 + h * 40.0), 0.34) * step(1.0, junction);
  c = mix(c, vec3(0.040, 0.041, 0.043) * (0.6 + 0.8 * as) * mix(0.85, 1.7, hash21(pc + 11.0)), ph * smoothstep(w, -w, pd)); c *= 1.0 - 0.5 * ph * band(pd, -0.035, 0.03, w) * k;
  #ifndef LOOK_LOW
  float cr = abs(vnoise(p * 0.62 + h * 9.0) * 0.52 + vnoise(p * 2.3) * 0.26 + vnoise(p * 7.9) * 0.14 + vnoise(p * 23.0) * 0.08 - 0.5), cm = smoothstep(0.50, 0.68, big + (h - 0.5) * 0.3) * k; c *= 1.0 - 0.50 * cm * smoothstep(0.008 + w * 0.1, 0.002, cr);
  c *= 1.0 - 0.45 * k * junction * smoothstep(0.018 + w, 0.004, abs(q.x + 0.10 * (vnoise(vec2(q.y * 0.35, h * 50.0)) - 0.5) + 0.10));
  #endif
  // Manholes in the lane, gullies at the kerb
  vec2 mc = vec2(floor(q.y / 26.0), h * 30.0), ml = vec2(q.x - hw * 0.42 * (hash21(mc + 5.0) < 0.5 ? -1.0 : 1.0), mod(q.y, 26.0) - 6.0 - 12.0 * hash21(mc + 2.0)); float md = length(ml), mh = step(hash21(mc), 0.62) * step(1.0, junction), iron = 0.0;
  if (mh > 0.5 && md < 0.6) { float ring = band(md, 0.33, 0.42, w), lid = smoothstep(0.33 + w, 0.33 - w, md), grid = step(0.35, fract(ml.x * 11.0)) * step(0.35, fract(ml.y * 11.0)); c = mix(c, vec3(0.105, 0.103, 0.098) * (0.7 + 0.6 * as), ring); c = mix(c, vec3(0.055, 0.052, 0.050) * mix(1.0, 0.55 + 0.75 * grid, k), lid); c *= 1.0 - 0.6 * band(md, 0.32, 0.345, w); iron = max(ring, lid); }
  if (pav > 0.5) { float gy = mod(q.y + 5.0, 33.0) - 6.0, g = band(sA, -0.46, -0.05, w) * band(gy, -0.26, 0.26, w) * step(0.5, junction); c = mix(c, vec3(0.075, 0.074, 0.072) * (1.0 - 0.85 * band(fract(gy * 12.5), 0.25, 0.75, 0.1) * band(sA, -0.41, -0.10, w)), g); iron = max(iron, g); }
  // Gutter: dirt and damp along the kerb${climate.season === 'autumn' ? ', wet leaves' : ''}
  float gut = smoothstep(-0.75 - 0.5 * n, -0.02, s); c = mix(c, c * vec3(0.62, 0.60, 0.56), gut * 0.75);
  ${climate.season === 'autumn' ? `float litter = 0.03 + 0.62 * smoothstep(-0.9, -0.05, s) * smoothstep(0.35, 0.65, big + 0.25 * n);
  for (float i = 0.0; i < LEAFS; i++) { vec2 lq = mat2(0.8, 0.6, -0.6, 0.8) * p * (8.0 + i * 2.3) + i * 17.0, li = floor(lq), lf = fract(lq) - 0.5; float r1 = hash21(li), an = r1 * 40.0; lf = mat2(cos(an), sin(an), -sin(an), cos(an)) * (lf - 0.22 * (vec2(hash21(li + 3.0), hash21(li + 6.0)) - 0.5)); float body = length(lf * vec2(1.0 + 0.5 * r1, 2.1 + 1.5 * lf.x)); c = mix(c, mix(vec3(0.130, 0.055, 0.016), vec3(0.200, 0.120, 0.030), hash21(li + 4.0)) * (0.7 + 0.6 * smoothstep(0.0, 0.06, abs(lf.y))), smoothstep(0.44 + w * 4.0, 0.40 - w * 4.0, body) * step(hash21(li + 9.0), litter) * k * 0.9); }` : ''}
  // Paint: centre dashes on the wider streets, a zebra at some corners
  float worn = smoothstep(0.16, 0.42, as * 0.7 + 0.45 * n), line = hw > 3.2 ? band(q.x, -0.065, 0.065, w) * band(mod(q.y, 6.0), 0.0, 3.0, w) * smoothstep(5.8, 6.0, ed + 0.001 * sd) : 0.0; line *= min(1.0, 0.12 / w);
  float zeb = pav * step(0.62, h) * step(2.9, hw) * band(ed, 2.3, 5.3, w) * band(fract((q.x + hw) / 1.0), 0.25, 0.75, w) * step(sA, -0.25); line = max(line, zeb * min(1.0, 0.7 / w));
  c = mix(c, vec3(0.42, 0.42, 0.40) * (0.75 + 0.4 * as), line * mix(0.45, 0.92, worn)); rough = mix(rough, 0.62, max(line, iron));
  float puddle = smoothstep(0.40, 0.62, big * 0.45 + n * 0.45 + 0.24 * smoothstep(-1.0, -0.1, s) + (e - 0.5) * 0.2); rough = mix(rough, mix(0.36, 0.07, puddle), gWet * (1.0 - 0.5 * iron)); c *= 1.0 - gWet * (0.30 + 0.25 * puddle); gSlope *= mix(0.75, mix(0.6, 0.08, puddle), gWet);
  if (pav > 0.5) {
    // Granite kerb with joints, then asphalt or slabs
    float y = q.y * (h < 0.5 ? 1.0 : 0.8), stone = smoothstep(-w, w, s), walk = smoothstep(0.15 - w, 0.15 + w, s); vec3 g = vec3(0.215, 0.212, 0.205) * (0.65 + 0.7 * as) * (0.80 + 0.35 * hash21(vec2(floor(y), h * 60.0 + sd))); g *= 1.0 - 0.55 * k * smoothstep(0.012 + w, 0.003, 0.5 - abs(fract(y) - 0.5));
    vec3 v; if (h > 0.66) { vec2 t = vec2(s - 0.15, q.y) / 0.5; t.x += 0.0; t.y += 0.5 * mod(floor(t.x), 2.0); vec2 f = abs(fract(t) - 0.5); v = vec3(0.150, 0.146, 0.138) * (0.70 + 0.55 * as) * (0.82 + 0.34 * hash21(floor(t) + h * 20.0)); v *= 1.0 - 0.5 * k * smoothstep(0.470 - w, 0.492, max(f.x, f.y)); }
    else { v = vec3(0.098, 0.097, 0.095) * (0.55 + 0.9 * as) * (0.85 + 0.3 * n); v *= 1.0 - 0.45 * k * smoothstep(0.015 + w, 0.003, abs(mod(q.y, 7.0) - 3.5)); float t = step(hash21(vec2(floor(q.y / 14.0), h * 70.0 + sd)), 0.3) * band(mod(q.y, 14.0), 3.0, 5.6, w); v *= 1.0 - 0.28 * t; }
    vec3 u = mix(g, v, walk); u *= 1.0 - 0.45 * smoothstep(0.5, 0.0, ${PAVE.toFixed(2)} - sA + (e - 0.5) * 0.4); u *= 1.0 - 0.28 * gWet; // moss and dirt along the outer edge
    c = mix(c, u, stone); c *= 1.0 - 0.66 * band(s, -0.045, 0.012, w); c += 0.030 * band(s, 0.015, 0.05, w) * k; rough = mix(rough, mix(0.88, mix(0.50, 0.20, smoothstep(0.45, 0.7, n * 0.6 + big * 0.4)), gWet), stone); // face of the kerb in shadow, its edge catches light
    alpha = 1.0 - smoothstep(${PAVE.toFixed(2)} - 0.03 - w, ${PAVE.toFixed(2)} + w, sA + (e - 0.5) * 0.16 + (n - 0.5) * 0.10);
  } else {
    // Asphalt breaks off into a gravel shoulder; grass grows in from outside
    float b = s + 0.06 + (n - 0.5) * 0.16 + (e - 0.5) * 0.10, shoulder = smoothstep(-w, 0.02 + w, b); vec3 g = vec3(0.150, 0.140, 0.122) * (0.35 + 1.35 * as) * (0.7 + 0.6 * e); g *= 1.0 - 0.35 * gWet;
    c *= 1.0 - 0.5 * band(b, -0.05, 0.01, w); c = mix(c, g, shoulder); rough = mix(rough, 0.93, shoulder); gSlope = mix(gSlope, gSlope * 1.8, shoulder);
    alpha = 1.0 - smoothstep(-0.10 - w, 0.10 + w, s - 0.42 - (as - 0.5) * 0.55 - (n - 0.5) * 0.5);
  }
  gCol = c; gRough = rough; return alpha;
}`);
