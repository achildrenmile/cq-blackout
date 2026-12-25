import { climate } from '../core/climate.js';
import { wetness } from '../core/weather.js';
import * as THREE from 'three';
import { parseCity, collideCity, inside } from './city-data.js';
import { createProps } from './props.js';
import { NOISE_GLSL } from './glsl.js';
import { lookTexture } from './look-materials.js';
import { groundGLSL, groundUniforms } from './look-ground.js';
const BASE = import.meta.env.BASE_URL;
const WALLS = ['#d9cfb8', '#cfc4a4', '#c9b18c', '#d8d5cc', '#b9b6ad', '#c79f7c', '#d5c08f', '#bfc3b8', '#cbb0a0', '#aeb4ba'].map((c) => new THREE.Color(c));
const ROOFS = ['#5c3a30', '#4a3b36', '#3d3f44', '#6a4538'].map((c) => new THREE.Color(c));

const FLOOR_H = [2.6, 3.0, 5.0, 3.3, 9];
const CELL_W = [9, 3.1, 7, 2.9, 5];

// Walls: windows are boxes cut into the wall by a ray in the shader, so reveals, frames and curtains shift as you walk past.
function facadeMaterial(uni, low) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, { gWet: wetness, gPlaster: { value: lookTexture('plaster') }, gRoof: { value: lookTexture('roof') }, gSnow: { value: lookTexture('snow') } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell; attribute vec4 aux; varying vec2 vC; varying vec4 vA; varying vec3 vP, vN0;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = cell; vA = aux; vP = position; vN0 = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${low ? '#define LOOK_LOW' : ''}
      varying vec2 vC; varying vec4 vA; varying vec3 vP, vN0; uniform float clock; uniform float gWet; uniform vec4 grid; uniform sampler2D gPlaster, gRoof, gSnow;
      float power = 0.0, gGlass = 0.0, gR = 0.92; vec3 gGlow = vec3(0.0), gN = vec3(0.0, 1.0, 0.0);
      ${NOISE_GLSL}
      float box(vec2 f, vec2 a, vec2 b, vec2 w){ vec2 r = smoothstep(a - w, a + w, f) * (1.0 - smoothstep(b - w, b + w, f)); return r.x * r.y; }
      vec2 slopeOf(vec3 t){ return t.xy * 2.0 - 1.0; }
      vec3 streetGlow(vec3 r){ // what a dark pane mirrors: night sky above, snow below
        float up = smoothstep(-0.10, 0.12, r.y); vec3 sky = mix(vec3(0.060, 0.075, 0.105), vec3(0.018, 0.024, 0.040), clamp(r.y * 1.6, 0.0, 1.0)); return mix(vec3(${climate.snow ? '0.085, 0.10, 0.135' : '0.022, 0.026, 0.030'}), sky, up); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dist = length(vViewPosition); power = grid.w * step(grid.z, distance(vP.xz, grid.xy) * (0.75 + 0.5 * vA.z)); float kind = floor(vA.w + 0.5); gN = normalize(vN0);
        if (kind < 0.5) { // roof: tiles under snow that has slid off in places
          vec2 side = normalize(vN0.xz + vec2(0.0001, 0.0)); vec2 ru = vec2(dot(vP.xz, vec2(-side.y, side.x)), vP.y / max(0.25, sqrt(1.0 - vN0.y * vN0.y)));
          vec3 t = texture2D(gRoof, ru / 2.9).rgb, sn = texture2D(gSnow, vP.xz / 3.1).rgb, big = texture2D(gSnow, vP.xz / 23.0 + vA.z).rgb;
          float cover = fbm(vP.xz * 0.21 + vA.z * 40.0) + vN0.y * 0.55 - 0.30 + (sn.b - 0.5) * 0.35, snow = ${climate.snow ? 'smoothstep(0.20, 0.27, cover)' : '0.0'};
          diffuseColor.rgb = mix(diffuseColor.rgb * (0.45 + 0.9 * t.b), vec3(0.66, 0.70, 0.76) * (0.72 + 0.28 * sn.b + 0.30 * (big.b - 0.3)), snow); gR = mix(mix(0.7, 0.28, gWet), 0.93, snow);
          vec2 sl = mix(slopeOf(t) * 0.9, vec2(0.0), snow); vec3 along = vec3(-side.y, 0.0, side.x); vec2 ss = (slopeOf(sn) * 0.45 + slopeOf(big) * 0.9) * snow;
          gN = normalize(gN + along * sl.x + vec3(0.0, sl.y, 0.0) + vec3(ss.x, 0.0, ss.y));
          diffuseColor.rgb *= ${climate.snow ? '1.0 - 0.5 * smoothstep(0.10, 0.20, cover) * (1.0 - snow)' : 'mix(1.35, 0.8, gWet)'};          // dark, wet edge of the snow
        } else {
          vec2 wall = vec2(vC.x * vA.x, vC.y * vA.y); vec3 T = vec3(gN.z, 0.0, -gN.x);
          vec3 pt = texture2D(gPlaster, wall / vec2(3.6, 1.8) + vA.z * 7.0).rgb; vec2 ps = slopeOf(pt);
          float stain = fbm(wall * vec2(0.35, 0.14) + vA.z * 90.0), runs = fbm(vec2(wall.x * 3.1, wall.y * 0.16) + vA.z * 31.0);
          vec3 paint = diffuseColor.rgb * (0.72 + 0.34 * stain) * (0.90 + 0.35 * (pt.b - 0.5)); paint = mix(paint, paint * vec3(0.62, 0.62, 0.60), smoothstep(0.52, 0.78, runs) * 0.55);
          float s1 = hash21(vec2(floor(vA.z * 255.0 + 0.5), 3.0)), s2 = hash21(vec2(floor(vA.z * 255.0 + 0.5), 11.0)), s3 = hash21(vec2(floor(vA.z * 255.0 + 0.5), 23.0));
          bool town = kind > 2.5 && kind < 3.5, home = kind < 1.5, old = town ? s1 < 0.62 : s1 < 0.30; vec2 slope = ps * 0.55; vec2 w = max(fwidth(wall) * 0.75, vec2(0.002)); float far = clamp(max(w.x, w.y) * 9.0 - 0.25, 0.0, 1.0), blur = clamp(w.y * 55.0 - 0.35, 0.0, 1.0);
          vec3 trim = mix(vec3(0.60, 0.585, 0.55), paint * 1.18, 0.35); if (s2 > 0.7) trim = paint * 0.72;
          // Plinth, floor band
          float plinth = smoothstep(0.56 + w.y, 0.56 - w.y, wall.y + 0.1 * s3) * step(kind, 3.5); paint = mix(paint, mix(vec3(0.21, 0.205, 0.195), paint * 0.55, 0.35) * (0.6 + 0.8 * pt.b), plinth);
          if (town && old) { float band = box(vec2(0.5, wall.y), vec2(0.0, vA.y - 0.16), vec2(1.0, vA.y + 0.10), w); paint = mix(paint, trim, band); slope.y += band * (smoothstep(vA.y + 0.02, vA.y + 0.10, wall.y) - smoothstep(vA.y - 0.10, vA.y - 0.16, wall.y)) * 1.4 * (1.0 - far); paint *= 1.0 - 0.35 * smoothstep(0.30, 0.0, vA.y - 0.16 - wall.y) * step(wall.y, vA.y - 0.16);
            if (vC.y < 1.0 && wall.y > 0.5) { float jy = fract(wall.y / 0.42), jl = smoothstep(0.0, 0.05, jy) * smoothstep(1.0, 0.95, jy); slope.y += (1.0 - jl) * (jy < 0.5 ? -0.9 : 0.9) * (1.0 - far); paint *= mix(1.0, 0.72 + 0.28 * jl, 1.0 - far); } } // grooved ground floor
          paint *= mix(0.60, 1.0, smoothstep(-0.1, 1.0, wall.y + (stain - 0.5) * 0.9));                          // splash zone and contact shadow
          vec2 id = floor(vC), c = fract(vC) * vA.xy, cs = vA.xy; float rnd = hash21(id + floor(vA.z * 977.0)), r2 = hash21(id * 1.7 + floor(vA.z * 733.0));
          // Opening in metres inside the cell
          float ww = home ? mix(1.05, 1.45, s2) : 1.25, wh = home ? 1.32 : 1.55 + 0.25 * s3, y0 = home ? 0.88 : 0.82; bool shop = town && id.y < 0.5;
          if (home && s3 > 0.72 && hash21(vec2(id.x, floor(vA.z * 91.0))) > 0.5) ww = 0.75;
          vec2 a = vec2((cs.x - ww) * 0.5, y0), b = a + vec2(ww, min(wh, cs.y - y0 - 0.28));
          if (kind > 1.5 && kind < 2.5) { a = vec2(cs.x * 0.10, cs.y * 0.60); b = vec2(cs.x * 0.90, cs.y * 0.84); }
          if (shop) { a = vec2(0.28, 0.42); b = vec2(cs.x - 0.28, cs.y - 0.62); }
          bool door = false; // real doors: doors.js
          if (door) { a = vec2(cs.x * 0.5 - 0.55, 0.05); b = vec2(cs.x * 0.5 + 0.55, 2.15); }
          bool none = kind > 3.5 || (rnd < 0.05 && !shop) || cs.x < ww + 0.3;
          if (kind > 4.5 && id.y < 0.5 && vC.y > 0.0) { // garage or shed: one ribbed door on some walls
            float has = step(0.45, rnd); vec2 ga = vec2(cs.x * 0.28, 0.0), gb = vec2(cs.x * 0.62, 2.1); float dr = box(c, ga, gb, w) * has, fr = box(c, ga - vec2(0.1, 0.0), gb + 0.1, w) * has, rib = fract(c.y * 6.0);
            vec3 dc = mix(vec3(0.16, 0.105, 0.065), vec3(0.30, 0.31, 0.31), step(0.6, hash21(vec2(vA.z * 50.0, 3.0))));
            paint = mix(paint, paint * 0.45, fr); paint = mix(paint, dc * (0.7 + 0.5 * pt.b) * mix(0.55 + 0.45 * smoothstep(0.0, 0.10, rib), 1.0, far), dr); slope = mix(slope, vec2(0.0, (rib < 0.12 ? 0.8 : 0.0) * (1.0 - far)), dr); paint *= 1.0 - 0.5 * dr * smoothstep(gb.y - 0.25, gb.y, c.y);
          }
          vec3 bodyN = normalize(gN + T * slope.x + vec3(0.0, slope.y, 0.0)); diffuseColor.rgb = paint; gR = mix(0.93, 0.8, pt.b);
          if (!none) {
            float open = box(c, a, b, w), k = 1.0 - far;
            // Surround, shutters, sill and the streaks under it
            float fw = old ? 0.15 : 0.0; if (shop) fw = 0.0;
            if (fw > 0.0) { float rim = box(c, a - vec2(fw, 0.0), b + vec2(fw, fw), w) * (1.0 - open); diffuseColor.rgb = mix(diffuseColor.rgb, trim * (0.9 + 0.3 * pt.b), rim * 0.9); if (town) { float cap = box(c, vec2(a.x - fw - 0.08, b.y + fw), vec2(b.x + fw + 0.08, b.y + fw + 0.10), w); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.72), cap * k); diffuseColor.rgb *= 1.0 - 0.45 * box(c, vec2(a.x - fw - 0.05, b.y + fw - 0.10), vec2(b.x + fw + 0.05, b.y + fw), w * 4.0) * k; } }
            if (home && s2 < 0.42 && !door && cs.x > ww * 2.0 + 0.3) { float hw = ww * 0.5, L = box(c, vec2(a.x - hw - 0.04, a.y), vec2(a.x - 0.04, b.y), w) + box(c, vec2(b.x + 0.04, a.y), vec2(b.x + hw + 0.04, b.y), w), sl = fract((c.y - a.y) * 13.0);
              vec3 sc = s1 < 0.45 ? vec3(0.055, 0.095, 0.065) : vec3(0.15, 0.085, 0.05); diffuseColor.rgb = mix(diffuseColor.rgb, sc * (0.7 + 0.7 * pt.b) * mix(0.45 + 0.75 * sl, 0.82, blur), L); bodyN = normalize(mix(bodyN, gN + vec3(0.0, 0.7 * (1.0 - blur), 0.0), L * 0.7)); diffuseColor.rgb *= 1.0 - 0.35 * k * box(c, vec2(a.x - hw - 0.02, a.y - 0.10), vec2(b.x + hw + 0.12, b.y - 0.05), w * 5.0) * (1.0 - L) * (1.0 - open); }
            if (!door && !shop) {
              float sill = box(c, vec2(a.x - fw - 0.05, a.y - 0.07), vec2(b.x + fw + 0.05, a.y), w), under = (a.y - 0.07 - c.y);
              float streak = step(0.0, under) * exp(-under * 2.6) * smoothstep(0.35, 0.7, vnoise(vec2(c.x * 11.0, rnd * 40.0))) * box(vec2(c.x, 0.5), vec2(a.x - 0.05, 0.0), vec2(b.x + 0.05, 1.0), w * 6.0);
              diffuseColor.rgb *= 1.0 - 0.42 * streak - 0.40 * step(0.0, under) * smoothstep(0.12, 0.0, under) * box(vec2(c.x, 0.5), vec2(a.x - fw, 0.0), vec2(b.x + fw, 1.0), w * 3.0) * k;
              diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.33, 0.32, 0.30), vec3(0.70, 0.74, 0.80), smoothstep(0.035, 0.025, a.y - c.y)), sill);
            }
            if (shop) { float sign_ = box(c, vec2(0.12, cs.y - 0.52), vec2(cs.x - 0.12, cs.y - 0.24), w); vec3 sc = s2 < 0.3 ? vec3(0.10, 0.16, 0.15) : s2 < 0.6 ? vec3(0.17, 0.06, 0.05) : vec3(0.14, 0.14, 0.15); diffuseColor.rgb = mix(diffuseColor.rgb, sc * (0.8 + 0.5 * pt.b), sign_ * step(0.42, s3)); }
            if (open > 0.001) {
              vec3 V = normalize(vP - cameraPosition), rd = vec3(dot(V, T), V.y, max(0.02, -dot(V, gN))); vec3 col, n2 = gN; float glass = 0.0, rough = 0.6; vec3 glow = vec3(0.0);
              float D = shop ? 0.24 : door ? 0.20 : old ? 0.20 : 0.13; vec2 q = c + rd.xy / rd.z * D, mid = (a + b) * 0.5; 
              if (far < 0.95 && (q.x < a.x || q.x > b.x || q.y < a.y || q.y > b.y)) { // the ray meets the reveal first
                vec2 lim = vec2(rd.x > 0.0 ? b.x : a.x, rd.y > 0.0 ? b.y : a.y), tt = (lim - c) / rd.xy; bool sideHit = tt.x < tt.y; float z = min(tt.x, tt.y) * rd.z / D;
                n2 = sideHit ? T * -sign(rd.x) : vec3(0.0, -sign(rd.y), 0.0); col = (sideHit || rd.y > 0.0 ? mix(paint, trim, 0.4) : vec3(0.62, 0.66, 0.72)) * mix(0.85, 0.42, z) * mix(1.0, 0.45, smoothstep(0.0, 0.6, far)); rough = 0.9;
              } else {
                q = clamp(q, a, b); vec2 edge = min(q - a, b - q); float ew = max(w.x, w.y); vec2 rel = (q - a) / (b - a); float shut = 0.0;
                if (door) { vec2 pq = abs(fract(vec2(rel.x * 2.0, rel.y * 3.0)) - 0.5); float pan = smoothstep(0.36, 0.40, max(pq.x, pq.y)); vec3 dc = s1 < 0.3 ? vec3(0.055, 0.075, 0.065) : s1 < 0.65 ? vec3(0.125, 0.07, 0.04) : vec3(0.19, 0.185, 0.175); col = dc * (0.7 + 0.6 * pt.b) * (0.75 + 0.25 * pan); n2 = normalize(gN + T * sign(rel.x - 0.5) * pan * 0.15); rough = 0.55; if (rel.y > 0.70 && pan < 0.5) { glass = 0.8; col = vec3(0.012); } }
                else {
                  // Roller shutter, half or fully down
                  float down = shop ? step(0.80, rnd) : home || !old ? (rnd > 0.66 ? (rnd > 0.80 ? 1.0 : 0.25 + 3.0 * (rnd - 0.66)) : 0.0) : 0.0; shut = smoothstep(-ew, ew, rel.y * (b.y - a.y) - (1.0 - down) * (b.y - a.y)) * step(0.001, down);
                  // Frame: outer frame, casements, transom
                  float fr = 1.0 - smoothstep(0.055 - ew, 0.055 + ew, min(edge.x, edge.y)); float n = shop ? floor((b.x - a.x) / 1.1 + 0.5) : ww > 0.9 ? 2.0 : 1.0, px = abs(fract(rel.x * n + 0.5) - 0.5) / n * (b.x - a.x), side_ = step(0.02, rel.x) * step(rel.x, 0.98);
                  float mull = (1.0 - smoothstep(0.045 - ew, 0.045 + ew, px)) * side_, tr = old || shop ? 1.0 - smoothstep(0.035 - ew, 0.035 + ew, abs(q.y - mix(a.y, b.y, 0.70))) : 0.0; fr = max(fr, max(mull, tr));
                  vec3 fc = shop ? vec3(0.13, 0.135, 0.14) : s3 < 0.72 ? vec3(0.58, 0.575, 0.55) : vec3(0.16, 0.09, 0.05); fc *= 0.82 + 0.25 * smoothstep(0.0, 0.03, min(edge.x, edge.y));
                  // Behind the pane: curtains, then a dark room; candles and torches in a few of them
                  vec2 cq = q + rd.xy / rd.z * 0.16, cr = clamp((cq - a) / (b - a), 0.0, 1.0); float has = hash21(id * 3.1 + s1 * 50.0), hang = has < 0.62 ? smoothstep(0.22 + 0.10 * r2, 0.17 + 0.10 * r2, min(cr.x, 1.0 - cr.x)) : has < 0.75 ? smoothstep(0.45, 0.5, cr.y) : 0.0; hang *= shop ? 0.0 : 1.0;
                  float fold = 0.65 + 0.35 * sin(cr.x * 70.0 + sin(cr.y * 5.0) * 1.5); vec2 rq = q + rd.xy / rd.z * 1.6; 
                  vec3 room = vec3(0.010, 0.011, 0.014) + 0.010 * vnoise(rq * 1.4 + id * 7.0); vec3 cur = (r2 < 0.5 ? vec3(0.13, 0.125, 0.115) : vec3(0.10, 0.075, 0.06)) * fold;
                  float candle = step(0.945, r2) * (0.8 + 0.2 * vnoise(vec2(clock * 3.0 + r2 * 90.0, r2 * 50.0))), lamp = step(0.55, r2); vec2 cp = (cq - vec2(mid.x + (rnd - 0.5) * 0.5, a.y + 0.10));
                  float pool = 0.16 + 1.1 * exp(-dot(cp, cp) * 2.2); float body_ = exp(-dot(cp * vec2(26.0, 9.0), cp * vec2(26.0, 9.0)));
                  glow = mix(vec3(1.0, 0.50, 0.18) * candle * (pool * mix(0.55, 0.42 * fold, hang) + 3.0 * body_ * (1.0 - hang)) * 0.55, vec3(1.9, 1.32, 0.72) * lamp * mix(0.9, 0.7 * fold, hang), power);
                  col = mix(room, cur, hang); glass = 1.0; float dark = smoothstep(0.0, 0.12, b.y - q.y);
                  col = mix(col, fc, fr); glass *= 1.0 - fr; glow *= 1.0 - fr; n2 = gN; rough = mix(0.08, 0.5, fr);
                  float slat = fract(q.y * 19.0); vec3 sc = (s2 < 0.5 ? vec3(0.34, 0.335, 0.32) : vec3(0.22, 0.20, 0.175)) * mix(0.55 + 0.45 * smoothstep(0.0, 0.25, slat), 0.9, blur); if (shut > 0.0) { col = mix(col, sc, shut); glass *= 1.0 - shut; glow *= 1.0 - shut; rough = mix(rough, 0.7, shut); n2 = normalize(gN + vec3(0.0, (slat - 0.5) * 0.7 * (1.0 - blur) * shut, 0.0)); }
                  col *= mix(0.45, 1.0, dark) * mix(0.7, 1.0, smoothstep(0.0, 0.08, edge.x));
                }
              }
              diffuseColor.rgb = mix(diffuseColor.rgb, col, open); gGlass = glass * open; gGlow = glow * open; bodyN = normalize(mix(bodyN, n2, open)); gR = mix(gR, rough, open);
            }
          }
          gN = bodyN;
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += gGlow;
        if (gGlass > 0.0) { vec3 V = normalize(vP - cameraPosition), wn = normalize(vN0 + vec3((vnoise(vP.xy * 1.1 + vP.z) - 0.5) * 0.03, (vnoise(vP.zy * 1.3 + vP.x) - 0.5) * 0.03, 0.0)); float fr = pow(1.0 - abs(dot(V, wn)), 4.0); totalEmissiveRadiance += gGlass * streetGlow(reflect(V, wn)) * (0.10 + 0.9 * fr); }`);
  };
  return m;
}
// rd: metres from the centre line, metres along, width, class (0 street, 1 footway, 2 path, 5 strip along a house wall)
function roadMaterial(low) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    groundUniforms(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rd; varying vec4 vR; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = rd; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vR; varying vec3 vP;\n' + NOISE_GLSL + groundGLSL(low))
      .replace('#include <color_fragment>', `
        { float dist = length(vViewPosition), a = abs(vR.x), hw = vR.z * 0.5; vec2 p = vP.xz; float alpha = 1.0, hard = 0.0;
          float e = texture2D(gSnow, p / 1.1).b, n = fbm(p * 0.45), big = vnoise(p * 0.09); vec3 as = texture2D(gAsphalt, p / 1.9).rgb;
          if (vR.w > 4.5) { // under the eaves: a little gravel, then only occlusion
            gCol = mix(vec3(0.035, 0.036, 0.040), vec3(0.17, 0.165, 0.16) * (0.4 + 1.2 * as.b), smoothstep(0.55, 0.25, a + (e - 0.5) * 0.5) * smoothstep(0.35, 0.6, big)); gSlope = slopeOf(as) * 0.6;
            alpha = 0.72 * exp(-a * 2.1) * smoothstep(1.5, 1.0, a);
          } else {
            snowAt(p, vR.w < 0.5 ? 0.45 : vR.w < 1.5 ? 0.80 : 0.62, dist); gCol *= vR.w < 0.5 ? 0.80 : vR.w < 1.5 ? 0.86 : 0.62;
            if (vR.w < 0.5) {
              float lane = hw > 2.4 ? hw * 0.5 : 0.0, o = abs(a - lane), wob = (n - 0.5) * 0.5; // two wheel tracks per lane
              float calm = smoothstep(0.0, 1.0, vR.w * 2.5), broken = smoothstep(0.30, 0.55, vnoise(vec2(vR.y * 0.13, sign(vR.x) * 3.0)) + (n - 0.5) * 0.6); // tracks dissolve at junctions
              float track = 1.0 - smoothstep(0.08, 0.36, abs(o - 0.74 + wob * 0.35 + sin(vR.y * 0.21) * 0.10)) * mix(0.35, 1.0, calm) * mix(0.55, 1.0, broken), worn = mix(0.95, 1.0, calm) * smoothstep(0.45, 0.75, big - 0.10 + 0.22 * (1.0 - calm)) * (1.0 - smoothstep(hw * 0.70, hw * 0.98, a + wob));
              float bare = smoothstep(0.42, 0.60, max(track * 0.92, worn * 0.56) + (e - 0.5) * 0.75 + (n - 0.5) * 0.5), slush = smoothstep(0.05, 0.50, max(1.0 - smoothstep(0.10, 0.75, abs(o - 0.74)), worn * 0.8) * 0.75 + (e - 0.5) * 0.5 + (n - 0.5) * 0.3) * (1.0 - smoothstep(hw * 0.86, hw + 0.2, a));
              ${climate.snow ? '' : 'bare = 1.0; slush = 0.0;'}
              gCol = mix(gCol, vec3(0.27, 0.255, 0.235) * (0.55 + 0.9 * e), slush * 0.8);
              gCol = mix(gCol, vec3(0.060, 0.062, 0.067) * (0.35 + 1.3 * as.b), bare); gSlope = mix(gSlope, slopeOf(as) * 0.7, bare); gRough = mix(gRough, mix(0.30, 0.62, as.b), bare); gRough = mix(gRough, 0.5, slush * (1.0 - bare)); hard = max(bare, slush * 0.7);
              ${climate.snow ? '' : `gRough = mix(mix(0.72, 0.95, as.b), mix(0.08, 0.42, smoothstep(0.35, 0.62, big * 0.5 + n * 0.5 + (e - 0.5) * 0.25)), gWet); gCol *= 1.0 - 0.25 * smoothstep(0.5, 0.0, abs(o - 0.74));`}
              float bank = smoothstep(hw - 0.1, hw + 0.25, a); gCol = mix(gCol, gCol * mix(vec3(0.80, 0.77, 0.73), vec3(1.0), smoothstep(0.35, 0.65, e)), bank);
              alpha = (1.0 - smoothstep(hw + ${climate.snow ? '0.45' : '0.10'}, hw + ${climate.snow ? '1.1' : '0.30'}, a + (e - 0.5) * ${climate.snow ? '0.7' : '0.2'})) * smoothstep(-0.75, -0.25, vR.w + ((e - 0.5) * 1.2 + (n - 0.5) * 0.8) * smoothstep(0.0, -0.2, vR.w));
            } else { // trodden snow with grit
              float grit = vR.w < 1.5 ? smoothstep(0.30, 0.18, texture2D(gAsphalt, p / 0.83).b) * 0.8 : 0.0; gCol = mix(gCol, vec3(0.12, 0.11, 0.10), grit * smoothstep(0.3, 0.5, n));
              alpha = 1.0 - smoothstep(0.62, 1.0, a / hw + (e - 0.5) * 0.6 + (n - 0.5) * 0.4);
            }
            yardAt(p, hard);
          }
          diffuseColor = vec4(gCol, alpha); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(gSlope.x, 0.0, gSlope.y, 0.0)).xyz);');
  };
  return m;
}

export async function loadCity(ctx, terrain) {
  const buf = await fetch(BASE + 'data/city.bin').then((r) => { if (!r.ok) throw new Error('city ' + r.status); return r.arrayBuffer(); });
  const data = parseCity(buf), group = new THREE.Group(); group.name = 'city'; ctx.scene.add(group);
  const low = ctx.quality.name === 'low', uni = { grid: { value: new THREE.Vector4(0, 0, 0, 0) }, clock: { value: 0 } }, facade = facadeMaterial(uni, low), roadMat = roadMaterial(low), tint = new THREE.Color();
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
      const col = tint.copy(WALLS[(b.seed * 997 | 0) % WALLS.length]).multiplyScalar(b.cls === 2 ? 0.7 : 0.72 + 0.25 * ((b.seed * 37) % 1)).clone(); { const y = (col.r + col.g + col.b) / 3; col.lerp(tint.setRGB(y, y, y * .97), .38); } const rc = ROOFS[(b.seed * 331 | 0) % ROOFS.length];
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
        const edge = tint.set('#6a665e').clone(), ea = [1, 1, b.seed, 4], ox = (q[0][0] + q[2][0]) / 2, oz = (q[0][1] + q[2][1]) / 2, T = .2;
        for (const [u, v] of [[a0, a1], [a1, R1], [R0, a0], [a2, a3], [a3, R0], [R1, a2]]) { // thickness of the roof
          const dx = v[0] - u[0], dz = v[2] - u[2], l = Math.hypot(dx, dz) || 1; let nn = [-dz / l, 0, dx / l]; const w = [[u[0], u[1] - T, u[2]], [v[0], v[1] - T, v[2]], v, u]; let f = [0, 1, 2, 0, 2, 3]; if (nn[0] * ((u[0] + v[0]) / 2 - ox) + nn[2] * ((u[2] + v[2]) / 2 - oz) < 0) { nn = nn.map((t) => -t); f = [0, 2, 1, 0, 3, 2]; } for (const i of f) put(...w[i], nn, edge, 0, 9, ea); }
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
      if (b.cls === 1 || b.cls === 3) { // chimneys
        const cx = p.reduce((q, v) => q + v[0], 0) / n, cz = p.reduce((q, v) => q + v[1], 0) / n, k = b.cls === 3 ? 3 : 1, e = [p[1][0] - p[0][0], p[1][1] - p[0][1]], l = Math.hypot(...e) || 1, u = [e[0] / l, e[1] / l], brick = tint.set(b.seed > .5 ? '#6d4a3c' : '#8d8a82').clone(), x4 = [1, 1, b.seed, 4];
        for (let i = 0; i < k; i++) { const o = (i - (k - 1) / 2) * Math.min(9, l * .3) + (b.seed - .5) * 2, X = cx + u[0] * o - u[1] * 1.1, Z = cz + u[1] * o + u[0] * 1.1; if (!inside(p, X, Z)) continue; const Y = y1 + (b.roof ? 4.6 : 1.4), at = (s, t, y) => [X + u[0] * s * .32 - u[1] * t * .28, y, Z + u[1] * s * .32 + u[0] * t * .28], ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          ring.forEach((a, i) => { const c = ring[(i + 1) % 4], N = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], nn = [u[0] * N[0] - u[1] * N[1], 0, u[1] * N[0] + u[0] * N[1]], q = [at(...a, y1 + .2), at(...c, y1 + .2), at(...c, Y), at(...a, Y)]; for (const v of [q[0], q[2], q[1], q[0], q[3], q[2]]) put(...v, nn, brick, 0, 9 + (v[1] - y1), x4); });
          const top = ring.map((a) => at(a[0] * 1.2, a[1] * 1.2, Y + .03)); tri(top[0], top[1], top[2], rc, ra); tri(top[0], top[2], top[3], rc, ra); }
      }
    }
    if (!P.length) return null;
    const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', P, 3); f('normal', N, 3); f('color', C, 3); f('cell', U, 2); f('aux', A, 4);
    const m = new THREE.Mesh(g, facade); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
  function buildRoads(list, houses, close) {
    const P = [], R = [], I = [], seen = new Map(), key = (v) => `${Math.round(v[0])},${Math.round(v[1])}`;
    for (const r of list) for (const v of r.pts) { const k = key(v); seen.set(k, (seen.get(k) ?? 0) + 1); }
    const joints = [...seen].filter((e) => e[1] > 1).map((e) => e[0].split(',').map(Number)); // no snow bank across a junction
    for (const r of list) {
      const q = []; r.pts.forEach((v, i) => { if (i) { const u = r.pts[i - 1], k = Math.max(1, Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]) / (close ? 4 : 9))); for (let s = 1; s <= k; s++) q.push([u[0] + (v[0] - u[0]) * s / k, u[1] + (v[1] - u[1]) * s / k]); } else q.push(v); });
      const h = r.width / 2, street = r.cls === 0, across = street && close ? (low ? [-h - 1.1, -h - .35, -h + .1, 0, h - .1, h + .35, h + 1.1] : [-h - 1.1, -h - .65, -h - .3, -h, -h + .3, 0, h - .3, h, h + .3, h + .65, h + 1.1]) : street ? [-h - 1.1, -h, 0, h, h + 1.1] : [-h, 0, h], w = across.length, base = P.length / 3, lift = street ? .08 : .11, ends = [r.pts[0], r.pts.at(-1)];
      if (street && q.length > 1) { const past = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / l * 4, a[1] + (a[1] - b[1]) / l * 4]; }, z = past(q.at(-1), q.at(-2)); q.unshift(past(q[0], q[1])); q.push(z); } // runs on and fades, so pieces blend
      let along = 0;
      q.forEach((v, i) => {
        const a = q[Math.max(0, i - 1)], c = q[Math.min(q.length - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; if (i) along += Math.hypot(v[0] - a[0], v[1] - a[1]);
        let free = 1; if (street) for (const j of [...joints, ...ends]) { const d = Math.hypot(v[0] - j[0], v[1] - j[1]); if (d < 12) free = Math.min(free, Math.max(0, (d - 5) / 7)); }
        for (const s of across) {
          const x = v[0] + nx * s, z = v[1] + nz * s, o = Math.abs(s) - h, wild = Math.sin(x * 1.31 + z * .77) * .5 + Math.sin(x * .43 - z * 1.9) * .5, bank = street && o > -.05 && o < 1 ? (o > .5 ? .55 : o > .1 ? 1 : .25) * (.17 + .09 * wild) * free : 0;
          P.push(x, terrain.heightAt(x, z) + (o > .9 ? .02 : lift) + bank, z); R.push(s, along, r.width, street ? (i && i < q.length - 1 ? free * .4 : -1) : r.cls);
        }
        if (i) { const k = base + i * w; for (let s = 0; s < w - 1; s++) I.push(k - w + s, k - w + 1 + s, k + s, k - w + 1 + s, k + 1 + s, k + s); }
      });
    }
    for (const b of close ? houses : []) { // darkening where wall meets ground
      const p = b.pts, n = p.length, base = P.length / 3; if (low && b.cls === 0) continue;
      const out = p.map((v, i) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], e = [v[0] - a[0], v[1] - a[1]], f = [c[0] - v[0], c[1] - v[1]], l1 = Math.hypot(...e) || 1, l2 = Math.hypot(...f) || 1, n1 = [e[1] / l1, -e[0] / l1], n2 = [f[1] / l2, -f[0] / l2], k = Math.max(.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k]; });
      let count = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]), k = Math.max(1, Math.ceil(L / 5));
        for (let s = 0; s <= k; s++) { const t = s / k, x = p[i][0] + (p[j][0] - p[i][0]) * t, z = p[i][1] + (p[j][1] - p[i][1]) * t, ox = out[i][0] + (out[j][0] - out[i][0]) * t, oz = out[i][1] + (out[j][1] - out[i][1]) * t;
          for (const d of [0, .5, 1.5]) { P.push(x + ox * d, terrain.heightAt(x + ox * d, z + oz * d) + .05, z + oz * d); R.push(d, 0, 0, 5); }
          if (s) { const q = base + count * 3; for (const e of [0, 1]) I.push(q - 3 + e, q - 2 + e, q + e, q - 2 + e, q + 1 + e, q + e); } count++; } }
    }
    if (!P.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rd', new THREE.Float32BufferAttribute(R, 4)); g.setIndex(I); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
    const m = new THREE.Mesh(g, roadMat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -1; return m;
  }
  const CLOSE = low ? 200 : 420; // full road profile and wall contact strips only this near
  function load(key, c, d0) { const d = data.read(c), g = new THREE.Group(), old = live.get(key); g.userData.close = d0 < CLOSE; for (const m of [old ? old.userData.houses : buildBuildings(d.buildings), buildRoads(d.roads, d.buildings, g.userData.close)]) if (m) g.add(m); g.userData.houses = old ? old.userData.houses : g.children.find((m) => m.material === facade); group.add(g); live.set(key, g); if (old) { old.traverse((o) => o.geometry?.dispose()); group.remove(old); } else props.addChunk(key, c, d); }
  function unload(key) { const g = live.get(key); g.traverse((o) => o.geometry?.dispose()); group.remove(g); live.delete(key); props.removeChunk(key); }

  function wanted(p) {
    const s = data.size, r = ctx.quality.viewDistance * 0.95, out = [];
    for (const [k, c] of data.chunks) { const d = Math.hypot(Math.max(0, Math.abs(c.ox + s / 2 - p.x) - s / 2), Math.max(0, Math.abs(c.oz + s / 2 - p.z) - s / 2)); if (d < r) out.push([d, k, c]); }
    return out.sort((a, b) => a[0] - b[0]);
  }
  let queue = [], lx = 1e9, lz = 1e9;
  function refresh(p) { lx = p.x; lz = p.z; const w = wanted(p), keep = new Set(w.map((q) => q[1])); for (const k of [...live.keys()]) if (!keep.has(k)) unload(k); queue = w.filter((q) => !live.has(q[1]) || (q[0] < CLOSE && !live.get(q[1]).userData.close)); }
  return {
    group, data, props,
    prime(p, onProgress) { refresh(p); const n = queue.length; return new Promise((done) => { const step = () => { const t0 = performance.now(); while (queue.length && performance.now() - t0 < 24) { const [d, k, c] = queue.shift(); load(k, c, d); } onProgress?.(1 - queue.length / n); queue.length ? setTimeout(step) : (props.flush(p), done()); }; step(); }); },
    update(dt, t, p) { uni.clock.value = t; if (Math.hypot(p.x - lx, p.z - lz) > 60) refresh(p); if (queue.length) { const [d, k, c] = queue.shift(); load(k, c, d); } props.update(dt, t, p); },
    collide: (pos, radius) => props.collide(collideCity(data, pos, radius), radius),
    buildingHeightAt: data.heightAt,
    /** Mains power, only seen in the opening. dark: radius around x, z in which it is already gone. */
    setPower(on, x = 0, z = 0, dark = 0) { uni.grid.value.set(x, z, dark, on ? 1 : 0); }, grid: uni.grid.value, // x, z, radius that is already dark, power on
  };
}
