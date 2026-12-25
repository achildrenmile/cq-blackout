import { climate } from '../core/climate.js';
import { wetness } from '../core/weather.js';
import * as THREE from 'three';
import { parseCity, collideCity, inside } from './city-data.js';
import { createProps } from './props.js';
import { PLACES } from './places.js';
import { createLandmarks } from './landmarks.js';
import { createSigns } from './signs.js';
import { stock } from './stock.js';
import { createPlots } from './plots.js';
import { hipRoof, square } from './roof.js';
import { createStreets, paved, PAVE } from './streets.js';
import { NOISE_GLSL } from './glsl.js';
import { lookTexture } from './look-materials.js';
import { streetGLSL } from './look-street.js';
import { groundGLSL, groundUniforms } from './look-ground.js';
import { Floats, Indices, around, smoothUp } from './lists.js';
const BASE = import.meta.env.BASE_URL;
const FLOOR_H = [2.6, 3.0, 5.0, 3.3, 40];
const CELL_W = [9, 3.1, 7, 2.9, 5];

// What the lamps of one room look like from the street: colour and brightness. The strip at the wall foot asks the same question.
const ROOM_GLSL = `
vec3 bulbColour(float k){ return k < 0.5 ? mix(vec3(1.0, 0.33, 0.055), vec3(1.0, 0.47, 0.145), k * 2.0) : mix(vec3(1.0, 0.47, 0.145), vec3(1.0, 0.72, 0.43), k * 2.0 - 1.0); } // 2200, 2800, 4000 K
vec4 roomLight(vec2 id, float seed){
  float lone = step(0.55, hash21(vec2(floor(id.x * 0.5) + 3.0, id.y + floor(seed * 311.0)))); vec2 r = vec2(mix(floor(id.x * 0.5) + 40.0, id.x, lone), id.y); // some rooms have two windows
  float a = hash21(r * 1.7 + floor(seed * 733.0)), b = hash21(r * 2.9 + floor(seed * 419.0)), c = hash21(r * 5.3 + floor(seed * 127.0)); if (a < 0.52) return vec4(0.0);
  float level = 0.30 * pow(6.0, c); if (b > 0.90) return vec4(0.16, 0.36, 1.0, (0.35 + 0.35 * c) * (0.55 + 0.45 * vnoise(vec2(clock * 2.6, b * 900.0)) + 0.25 * step(0.6, vnoise(vec2(clock * 0.9, c * 700.0)))));
  return vec4(bulbColour(b < 0.5 ? b * 0.9 : (b - 0.25) * 1.5), level);
}
vec4 shopLight(vec2 id, float seed){ float a = hash21(vec2(floor(id.x * 0.5) + 2.0, floor(seed * 733.0))), b = hash21(vec2(floor(id.x * 0.5) + 9.0, floor(seed * 251.0))); return a < 0.52 ? vec4(0.0) : vec4(mix(vec3(1.0, 0.52, 0.20), vec3(0.85, 0.82, 0.76), b * b), 0.12 + 0.36 * hash21(vec2(a * 91.0, b))); }`;
// Walls: windows are boxes cut into the wall by a ray in the shader, so reveals, frames and curtains shift as you walk past.
function facadeMaterial(uni, low) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, { gWet: wetness, gPlaster: { value: lookTexture('plaster') }, gRoof: { value: lookTexture('roof') }, gSnow: { value: lookTexture('snow') } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell; attribute vec4 aux; varying vec2 vC; varying vec4 vA; varying vec3 vP, vN0;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = cell; vA = aux; vP = position; vN0 = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${low ? '#define LOOK_LOW' : ''}
      varying vec2 vC; varying vec4 vA; varying vec3 vP, vN0; uniform float clock, tapers; uniform float gWet; uniform vec4 grid; uniform sampler2D gPlaster, gRoof, gSnow;
      float power = 0.0, gGlass = 0.0, gR = 0.92; vec3 gGlow = vec3(0.0), gN = vec3(0.0, 1.0, 0.0);
      ${NOISE_GLSL}
      ${ROOM_GLSL}
      float box(vec2 f, vec2 a, vec2 b, vec2 w){ vec2 r = smoothstep(a - w, a + w, f) * (1.0 - smoothstep(b - w, b + w, f)); return r.x * r.y; }
      vec2 slopeOf(vec3 t){ return t.xy * 2.0 - 1.0; }
      vec3 streetGlow(vec3 r){ // what a dark pane mirrors: night sky above, snow below
        float up = smoothstep(-0.10, 0.12, r.y); vec3 sky = mix(vec3(0.060, 0.075, 0.105), vec3(0.018, 0.024, 0.040), clamp(r.y * 1.6, 0.0, 1.0)); return mix(vec3(${climate.snow ? '0.085, 0.10, 0.135' : '0.022, 0.026, 0.030'}), sky, up); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dist = length(vViewPosition); power = grid.w * step(grid.z, distance(vP.xz, grid.xy) * (0.75 + 0.5 * vA.z)); float code = floor(vA.w + 0.5), style = floor(code / 1024.0), shops = step(3.5, style), kind = mod(code, 16.0), floors = floor(mod(code, 1024.0) / 16.0); style -= shops * 4.0; bool church = kind > 6.5, attic = kind > 5.5 && !church; gN = normalize(vN0);
        if (kind < 0.5) { // roof: tiles under snow that has slid off in places
          vec2 side = normalize(vN0.xz + vec2(0.0001, 0.0)); vec2 ru = vec2(dot(vP.xz, vec2(-side.y, side.x)), vP.y / max(0.25, sqrt(1.0 - vN0.y * vN0.y)));
          vec3 t = texture2D(gRoof, ru / 2.9).rgb, sn = texture2D(gSnow, vP.xz / 3.1).rgb, big = texture2D(gSnow, vP.xz / 23.0 + vA.z).rgb;
          float cover = fbm(vP.xz * 0.21 + vA.z * 40.0) + vN0.y * 0.55 - 0.30 + (sn.b - 0.5) * 0.35, snow = ${climate.snow ? 'smoothstep(0.20, 0.27, cover)' : '0.0'};
          diffuseColor.rgb = mix(diffuseColor.rgb * (0.45 + 0.9 * t.b), vec3(0.66, 0.70, 0.76) * (0.72 + 0.28 * sn.b + 0.30 * (big.b - 0.3)), snow); gR = mix(mix(0.8, 0.46, gWet), 0.93, snow);
          vec2 sl = mix(slopeOf(t) * 0.9, vec2(0.0), snow); vec3 along = vec3(-side.y, 0.0, side.x); vec2 ss = (slopeOf(sn) * 0.45 + slopeOf(big) * 0.9) * snow;
          gN = normalize(gN + along * sl.x + vec3(0.0, sl.y, 0.0) + vec3(ss.x, 0.0, ss.y));
          diffuseColor.rgb *= ${climate.snow ? '1.0 - 0.5 * smoothstep(0.10, 0.20, cover) * (1.0 - snow)' : 'mix(1.35, 0.8, gWet)'};          // dark, wet edge of the snow
        } else {
          vec2 wall = vec2(vC.x * vA.x, vC.y * vA.y), c0 = fract(vC) * vA.xy; vec3 T = vec3(gN.z, 0.0, -gN.x);
          vec3 pt = texture2D(gPlaster, wall / vec2(3.6, 1.8) + vA.z * 7.0).rgb; vec2 ps = slopeOf(pt);
          float stain = fbm(wall * vec2(0.35, 0.14) + vA.z * 90.0), runs = fbm(vec2(wall.x * 3.1, wall.y * 0.16) + vA.z * 31.0);
          vec3 paint = diffuseColor.rgb * (0.72 + 0.34 * stain) * (0.90 + 0.35 * (pt.b - 0.5)); paint = mix(paint, paint * vec3(0.62, 0.62, 0.60), smoothstep(0.52, 0.78, runs) * 0.55);
          float s1 = hash21(vec2(floor(vA.z * 255.0 + 0.5), 3.0)), s2 = hash21(vec2(floor(vA.z * 255.0 + 0.5), 11.0)), s3 = hash21(vec2(floor(vA.z * 255.0 + 0.5), 23.0));
          bool town = (kind > 2.5 && kind < 3.5) || church, home = kind < 1.5 || attic, old = church || (style > 0.5 && (town || home)); vec2 slope = ps * 0.55; vec2 w = max(fwidth(wall) * 0.75, vec2(0.002)); float far = clamp(max(w.x, w.y) * 9.0 - 0.25, 0.0, 1.0), blur = clamp(w.y * 55.0 - 0.35, 0.0, 1.0);
          vec3 trim = mix(vec3(0.66, 0.645, 0.60), paint * 1.18, 0.30); if (s2 > 0.85) trim = paint * 0.72;
          // Plinth, floor band
          float plinth = smoothstep(0.56 + w.y, 0.56 - w.y, wall.y + 0.1 * s3) * step(kind, 3.5); paint = mix(paint, mix(vec3(0.21, 0.205, 0.195), paint * 0.55, 0.35) * (0.6 + 0.8 * pt.b), plinth);
          if (town && old && !church) { float band = box(vec2(0.5, wall.y), vec2(0.0, vA.y - 0.16), vec2(1.0, vA.y + 0.10), w); paint = mix(paint, trim, band); slope.y += band * (smoothstep(vA.y + 0.02, vA.y + 0.10, wall.y) - smoothstep(vA.y - 0.10, vA.y - 0.16, wall.y)) * 1.4 * (1.0 - far); paint *= 1.0 - 0.35 * smoothstep(0.30, 0.0, vA.y - 0.16 - wall.y) * step(wall.y, vA.y - 0.16);
            if (vC.y < 1.0 && wall.y > 0.5) { float jy = fract(wall.y / 0.42), jl = smoothstep(0.0, 0.05, jy) * smoothstep(1.0, 0.95, jy); slope.y += (1.0 - jl) * (jy < 0.5 ? -0.9 : 0.9) * (1.0 - far); paint *= mix(1.0, 0.72 + 0.28 * jl, 1.0 - far); } } // grooved ground floor
          float below = attic ? 9.0 : floors * vA.y - wall.y; // metres under the eaves
          if (home && style < 0.5 && (attic ? s1 > 0.55 : s1 > 0.93 && vC.y > 1.0 && floors > 1.5)) { // boarded gable or upper floor
            float bx = wall.x / 0.17, bf = fract(bx), gap = smoothstep(0.0, 0.07, bf) * smoothstep(1.0, 0.93, bf); vec3 wood = mix(vec3(0.105, 0.060, 0.034), vec3(0.175, 0.125, 0.085), s2) * (0.65 + 0.6 * hash21(vec2(floor(bx), s1 * 90.0))) * (0.75 + 0.5 * vnoise(vec2(wall.x * 24.0, wall.y * 1.1)));
            paint = mix(wood * mix(0.35 + 0.65 * gap, 0.87, blur), paint * 0.5, attic ? 0.0 : box(vec2(0.5, wall.y), vec2(0.0, vA.y - 0.02), vec2(1.0, vA.y + 0.12), w) * 0.7); slope = vec2((bf < 0.5 ? -0.5 : 0.5) * (1.0 - gap) * (1.0 - far), 0.0); plinth = 0.0; }
          if (kind < 3.5 || church) { // cornice, stepped on old town houses, and the shadow of the eaves
            float ch = town ? 0.42 : 0.20, cor = smoothstep(ch + w.y, ch - w.y, below), lip = smoothstep(ch * 0.5 + w.y, ch * 0.5 - w.y, below); paint = mix(paint, trim * (0.86 + 0.16 * lip), cor * (town || old ? 1.0 : 0.55)); slope.y += (cor - lip) * (1.0 - far) * (town ? -0.5 : 0.0);
            paint *= 1.0 - 0.38 * smoothstep(ch + 0.55, ch, below) * (1.0 - cor); paint *= mix(1.0, 0.42, smoothstep(0.62, 0.12, below)); }
          if (town && !old && floors > 2.5) { float sb = box(vec2(0.5, c0.y), vec2(0.0, vA.y - 0.05), vec2(1.0, vA.y + 0.05), w); paint *= 1.0 - 0.25 * sb; } // joint between slabs
          if (!attic) paint *= mix(0.60, 1.0, smoothstep(-0.1, 1.0, wall.y + (stain - 0.5) * 0.9));                          // splash zone and contact shadow
          vec2 id = floor(vC), c = c0, cs = vA.xy; if (attic) { id = vec2(0.0, 9.0); c = wall + vec2(2.0, 0.0); cs = vec2(4.0, vA.y); } float rnd = hash21(id + floor(vA.z * 977.0)), r2 = hash21(id * 1.7 + floor(vA.z * 733.0));
          // Opening in metres inside the cell
          float ww = home ? mix(1.05, 1.45, s2) : 1.25, wh = home ? 1.32 : 1.55 + 0.25 * s3, y0 = home ? 0.88 : 0.82; bool shop = shops > 0.5 && id.y < 0.5 && cs.x > 1.7;
          if (home && s3 > 0.72 && hash21(vec2(id.x, floor(vA.z * 91.0))) > 0.5) ww = 0.75;
          vec2 a = vec2((cs.x - ww) * 0.5, y0), b = a + vec2(ww, min(wh, cs.y - y0 - 0.28));
          if (kind > 1.5 && kind < 2.5) { a = vec2(cs.x * 0.10, cs.y * 0.60); b = vec2(cs.x * 0.90, cs.y * 0.84); }
          if (shop) { a = vec2(0.28, 0.42); b = vec2(cs.x - 0.28, cs.y - 0.62); }
          bool door = false; // real doors: doors.js
          if (door) { a = vec2(cs.x * 0.5 - 0.55, 0.05); b = vec2(cs.x * 0.5 + 0.55, 2.15); }
          if (attic) { a = vec2(1.52, 0.50); b = vec2(2.48, 1.62); }
          if (church) { a = vec2((cs.x - 1.7) * 0.5, cs.y * 0.26); b = vec2((cs.x + 1.7) * 0.5, cs.y * 0.76); }
          bool none = church ? rnd < 0.0 : (attic ? cs.y < 2.5 || s2 < 0.22 : kind > 3.5) || (rnd < 0.05 && !shop) || cs.x < ww + 0.3;
          if (kind > 4.5 && kind < 5.5 && id.y < 0.5 && vC.y > 0.0) { // garage or shed: one ribbed door on some walls
            float has = step(0.45, rnd); vec2 ga = vec2(cs.x * 0.28, 0.0), gb = vec2(cs.x * 0.62, 2.1); float dr = box(c, ga, gb, w) * has, fr = box(c, ga - vec2(0.1, 0.0), gb + 0.1, w) * has, rib = fract(c.y * 6.0);
            vec3 dc = mix(vec3(0.16, 0.105, 0.065), vec3(0.30, 0.31, 0.31), step(0.6, hash21(vec2(vA.z * 50.0, 3.0))));
            paint = mix(paint, paint * 0.45, fr); paint = mix(paint, dc * (0.7 + 0.5 * pt.b) * mix(0.55 + 0.45 * smoothstep(0.0, 0.10, rib), 1.0, far), dr); slope = mix(slope, vec2(0.0, (rib < 0.12 ? 0.8 : 0.0) * (1.0 - far)), dr); paint *= 1.0 - 0.5 * dr * smoothstep(gb.y - 0.25, gb.y, c.y);
          }
          vec3 bodyN = normalize(gN + T * slope.x + vec3(0.0, slope.y, 0.0)); diffuseColor.rgb = paint; gR = mix(0.93, 0.8, pt.b);
          if (!none) {
            float open = box(c, a, b, w), k = 1.0 - far;
            // Surround, shutters, sill and the streaks under it
            float fw = old ? 0.15 : s3 > 0.35 ? 0.075 : 0.0; if (shop) fw = 0.0;
            if (fw > 0.0) { float rim = box(c, a - vec2(fw, 0.0), b + vec2(fw, fw), w) * (1.0 - open); diffuseColor.rgb = mix(diffuseColor.rgb, trim * (0.9 + 0.3 * pt.b), rim * 0.9); if (town && old && id.y > 0.5) { float cap = box(c, vec2(a.x - fw - 0.08, b.y + fw), vec2(b.x + fw + 0.08, b.y + fw + 0.10), w); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.72), cap * k); diffuseColor.rgb *= 1.0 - 0.45 * box(c, vec2(a.x - fw - 0.05, b.y + fw - 0.10), vec2(b.x + fw + 0.05, b.y + fw), w * 4.0) * k; } }
            if (home && !attic && (style > 1.5 ? s2 < 0.80 : s2 < 0.30) && !door && cs.x > ww * 2.0 + 0.3) { float hw = ww * 0.5, L = box(c, vec2(a.x - hw - 0.04, a.y), vec2(a.x - 0.04, b.y), w) + box(c, vec2(b.x + 0.04, a.y), vec2(b.x + hw + 0.04, b.y), w), sl = fract((c.y - a.y) * 13.0);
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
                  float down = church ? 0.0 : shop ? step(0.80, rnd) : home || !old ? (rnd > 0.66 ? (rnd > 0.84 ? 1.0 : 0.25 + 3.0 * (rnd - 0.66)) : 0.0) : 0.0; shut = smoothstep(-ew, ew, rel.y * (b.y - a.y) - (1.0 - down) * (b.y - a.y)) * step(0.001, down);
                  // Frame: outer frame, casements, transom
                  float fr = 1.0 - smoothstep(0.055 - ew, 0.055 + ew, min(edge.x, edge.y)); float n = shop ? floor((b.x - a.x) / 1.1 + 0.5) : ww > 0.9 ? 2.0 : 1.0, px = abs(fract(rel.x * n + 0.5) - 0.5) / n * (b.x - a.x), side_ = step(0.02, rel.x) * step(rel.x, 0.98);
                  float mull = (1.0 - smoothstep(0.045 - ew, 0.045 + ew, px)) * side_, tr = old || shop ? 1.0 - smoothstep(0.035 - ew, 0.035 + ew, abs(q.y - mix(a.y, b.y, 0.70))) : 0.0; fr = max(fr, max(mull, tr));
                  vec3 fc = shop ? vec3(0.13, 0.135, 0.14) : old || s3 < 0.72 ? vec3(0.58, 0.575, 0.55) : vec3(0.16, 0.09, 0.05); fc *= 0.82 + 0.25 * smoothstep(0.0, 0.03, min(edge.x, edge.y));
                  // Behind the pane: curtains, then a dark room; candles and torches in a few of them
                  vec2 cq = q + rd.xy / rd.z * 0.16, cr = clamp((cq - a) / (b - a), 0.0, 1.0); float has = hash21(id * 3.1 + s1 * 50.0), hang = has < 0.62 ? smoothstep(0.22 + 0.10 * r2, 0.17 + 0.10 * r2, min(cr.x, 1.0 - cr.x)) : has < 0.75 ? smoothstep(0.45, 0.5, cr.y) : 0.0; hang *= shop || church ? 0.0 : 1.0;
                  float fold = 0.65 + 0.35 * sin(cr.x * 70.0 + sin(cr.y * 5.0) * 1.5); vec2 rq = q + rd.xy / rd.z * 1.6; 
                  vec3 room = vec3(0.010, 0.011, 0.014) + 0.010 * vnoise(rq * 1.4 + id * 7.0); vec3 cur = (r2 < 0.5 ? vec3(0.13, 0.125, 0.115) : vec3(0.10, 0.075, 0.06)) * fold;
                  vec2 cp = (cq - vec2(mid.x + (rnd - 0.5) * 0.5, a.y + 0.10));
                  if (power < 0.01) { // candles, now and then a torch that wanders over the ceiling
                    float h4 = hash21(id * 4.7 + s2 * 80.0), candle = (church ? 0.0 : step(0.945 - 0.36 * tapers, r2)) * (1.0 + tapers * 8.0 * smoothstep(25.0, 170.0, dist)) * (0.78 + 0.22 * vnoise(vec2(clock * (2.2 + 2.0 * h4) + r2 * 90.0, r2 * 50.0))) * mix(0.45, 1.25, h4); bool torch = h4 > 0.80;
                    vec2 tp = torch ? rq - mid - vec2(0.45, 0.25) * vec2(sin(clock * 0.31 + h4 * 40.0), sin(clock * 0.23 + h4 * 9.0) + 1.0) : cp; float pool = 0.14 + 1.1 * exp(-dot(tp, tp) * (torch ? 1.3 : 2.2)), body_ = torch ? 0.0 : exp(-dot(cp * vec2(26.0, 9.0), cp * vec2(26.0, 9.0)));
                    glow = (torch ? vec3(0.62, 0.72, 0.85) : mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.56, 0.24), hash21(id + 5.0))) * candle * (pool * mix(0.55, 0.42 * fold, hang) + 3.0 * body_ * (1.0 - hang)) * 0.55;
                  } else { // rooms with their lamps on: every room its own bulb, brightness, wall and furniture
                    vec4 L = church ? vec4(1.0, 0.6, 0.3, 0.05) : shop ? shopLight(id, vA.z) : roomLight(id, vA.z); float lampy = b.y - 0.25 + 0.3 * r2; vec2 lp = rq - vec2(mid.x + (rnd - 0.5) * 0.8, lampy); float fall = 0.38 + 0.75 * exp(-dot(lp, lp) * 0.9);
                    if (shop) { float sh = floor(rq.y * 2.4), up_ = step(rq.y, b.y - 0.75), goods = step(fract(rq.y * 2.4), 0.25 + 0.6 * hash21(vec2(floor(rq.x * 3.6), sh))); L.rgb *= mix(vec3(1.0), mix(vec3(0.20), 0.62 + 0.42 * vec3(hash21(vec2(floor(rq.x * 3.6), sh + 3.0)), hash21(vec2(floor(rq.x * 3.6), sh + 8.0)), hash21(vec2(floor(rq.x * 2.0), sh + 5.0))), goods), up_ * (1.0 - blur * 0.7)); fall = 0.55 + 0.9 * smoothstep(b.y - 0.9, b.y, rq.y); }
                    float stuff = shop ? 0.0 : step(rq.y, a.y + 0.25 + 0.75 * hash21(vec2(floor(rq.x * 1.3), rnd * 70.0))) * 0.62; stuff *= 1.0 - 0.8 * blur;
                    float bulb = shop ? 0.0 : exp(-dot(lp * vec2(5.0, 7.0), lp * vec2(5.0, 7.0))) * step(0.45, rnd); vec3 drape = L.rgb * mix(vec3(1.0), r2 < 0.5 ? vec3(1.0, 0.96, 0.86) : vec3(1.0, 0.74, 0.56), 0.8);
                    glow = (1.0 + 1.5 * smoothstep(30.0, 150.0, dist)) * L.a * mix(L.rgb * (fall * (1.0 - stuff) + 1.1 * bulb), drape * fold * (0.30 + 0.45 * fall), hang) * mix(0.75, 1.0, smoothstep(0.0, 0.25, min(edge.x, edge.y)));
                  }
                  col = mix(room, cur, hang); glass = 1.0; float dark = smoothstep(0.0, 0.12, b.y - q.y);
                  col = mix(col, fc, fr); glass *= 1.0 - fr; glow *= 1.0 - fr; n2 = gN; rough = mix(0.08, 0.5, fr);
                  float slat = fract(q.y * 19.0); vec3 sc = (shop ? vec3(0.15, 0.155, 0.16) : s2 < 0.35 ? vec3(0.24, 0.232, 0.215) : s2 < 0.7 ? vec3(0.155, 0.135, 0.11) : vec3(0.115, 0.13, 0.12)) * mix(0.42 + 0.58 * smoothstep(0.0, 0.30, slat), 0.74, blur) * (0.82 + 0.36 * vnoise(vec2(q.x * 1.7 + rnd * 30.0, q.y * 0.9)));
                  sc *= mix(1.0, 0.42, smoothstep(0.075 + ew, 0.055 - ew, min(edge.x, b.y - q.y))) * mix(0.55, 1.0, smoothstep(0.0, 0.35, b.y - q.y)); if (shop && s2 > 0.5) sc *= 0.9 + 0.2 * step(0.5, fract(q.x * 0.9));
                  if (shut > 0.0) { col = mix(col, sc, shut); glass *= 1.0 - shut; glow *= 1.0 - shut * mix(0.86 + 0.14 * step(0.16, slat), 0.97, blur); rough = mix(rough, 0.7, shut); n2 = normalize(gN + vec3(0.0, (slat - 0.5) * 0.7 * (1.0 - blur) * shut, 0.0)); }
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
// rd: metres from the centre line, metres along, width, class (0 street, 1 footway, 2 path, 5 strip along a house wall: metres from it, window cell, seed)
// re: metres to the next carriageway, 1 with pavements, one number per street
function roadMaterial(uni, low) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    groundUniforms(s); Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rd; attribute vec3 re; varying vec4 vR; varying vec3 vP, vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = rd; vE = re; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vR; varying vec3 vP, vE; uniform float clock; uniform vec4 grid; vec3 gSpill = vec3(0.0);\n' + NOISE_GLSL + ROOM_GLSL + groundGLSL(low) + streetGLSL())
      .replace('#include <color_fragment>', `
        { float dist = length(vViewPosition), a = abs(vR.x), hw = vR.z * 0.5; vec2 p = vP.xz; float alpha = 1.0, hard = 0.0;
          float e = texture2D(gSnow, p / 1.1).b, n = fbm(p * 0.45), big = vnoise(p * 0.09); vec3 as = texture2D(gAsphalt, p / 1.9).rgb;
          if (vR.w > 4.5) { // under the eaves: a little gravel, then only occlusion
            gCol = mix(vec3(0.035, 0.036, 0.040), vec3(0.17, 0.165, 0.16) * (0.4 + 1.2 * as.b), smoothstep(0.55, 0.25, a + (e - 0.5) * 0.5) * smoothstep(0.35, 0.6, big)); gSlope = slopeOf(as) * 0.6;
            alpha = 0.72 * exp(-a * 2.1) * smoothstep(1.5, 1.0, a);
            float on = grid.w * step(grid.z, distance(p, grid.xy) * (0.75 + 0.5 * vR.z)); if (on > 0.0) { // light falls out of the ground floor windows
              for (float i = -1.0; i < 1.5; i++) { float id = floor(vR.y) + i; if (id < 0.0) continue; vec4 L = vR.w > 5.5 ? shopLight(vec2(id, 0.0), vR.z) * vec4(vec3(1.0), 1.6) : roomLight(vec2(id, 0.0), vR.z); float u = (vR.y - id - 0.5) / (0.42 + 0.20 * a); gSpill += L.rgb * L.a * exp(-u * u * 1.6) * smoothstep(0.05, 0.9, a) * smoothstep(3.2, 1.0, a); }
              gSpill *= on * 0.45; alpha = max(alpha, min(0.55, 1.6 * max(gSpill.r, gSpill.b))); }
          }${climate.snow ? '' : ` else if (vR.w < 0.5) { gSlope = slopeOf(as); alpha = street(p, vR.xy, hw, vE.x, vE.y, vE.z, e, n, big, as.b, dist); }`} else {
            snowAt(p, vR.w < 0.5 ? 0.45 : vR.w < 1.5 ? 0.80 : 0.62, dist); gCol *= vR.w < 0.5 ? 0.80 : vR.w < 1.5 ? 0.86 : 0.62;
            if (vR.w < 0.5) {
              float lane = hw > 2.4 ? hw * 0.5 : 0.0, o = abs(a - lane), wob = (n - 0.5) * 0.5; // two wheel tracks per lane
              float calm = smoothstep(0.0, 1.0, vR.w * 2.5), broken = smoothstep(0.30, 0.55, vnoise(vec2(vR.y * 0.13, sign(vR.x) * 3.0)) + (n - 0.5) * 0.6); // tracks dissolve at junctions
              float track = 1.0 - smoothstep(0.08, 0.36, abs(o - 0.74 + wob * 0.35 + sin(vR.y * 0.21) * 0.10)) * mix(0.35, 1.0, calm) * mix(0.55, 1.0, broken), worn = mix(0.95, 1.0, calm) * smoothstep(0.45, 0.75, big - 0.10 + 0.22 * (1.0 - calm)) * (1.0 - smoothstep(hw * 0.70, hw * 0.98, a + wob));
              float bare = smoothstep(0.42, 0.60, max(track * 0.92, worn * 0.56) + (e - 0.5) * 0.75 + (n - 0.5) * 0.5), slush = smoothstep(0.05, 0.50, max(1.0 - smoothstep(0.10, 0.75, abs(o - 0.74)), worn * 0.8) * 0.75 + (e - 0.5) * 0.5 + (n - 0.5) * 0.3) * (1.0 - smoothstep(hw * 0.86, hw + 0.2, a));
              gCol = mix(gCol, vec3(0.27, 0.255, 0.235) * (0.55 + 0.9 * e), slush * 0.8);
              gCol = mix(gCol, vec3(0.060, 0.062, 0.067) * (0.35 + 1.3 * as.b), bare); gSlope = mix(gSlope, slopeOf(as) * 0.7, bare); gRough = mix(gRough, mix(0.30, 0.62, as.b), bare); gRough = mix(gRough, 0.5, slush * (1.0 - bare)); hard = max(bare, slush * 0.7);
              float kerb = vE.y * smoothstep(-0.05, 0.02, min(a - hw, vE.x)) * smoothstep(0.20, 0.13, a - hw) * smoothstep(0.54, 0.66, n * 0.7 + 0.3 * e + 0.12) * (0.55 + 0.45 * smoothstep(0.0, 0.06, fract(vR.y))); gCol = mix(gCol, vec3(0.125, 0.125, 0.13) * (0.5 + 0.9 * as.b), kerb * 0.7); gRough = mix(gRough, 0.85, kerb); // the kerb looks out where the bank is thin
              float bank = smoothstep(hw - 0.1, hw + 0.25, a); gCol = mix(gCol, gCol * mix(vec3(0.80, 0.77, 0.73), vec3(1.0), smoothstep(0.35, 0.65, e)), bank);
              alpha = (1.0 - smoothstep(hw + 0.45, hw + 1.1, a + (e - 0.5) * 0.7)) * smoothstep(-0.75, -0.25, vR.w + ((e - 0.5) * 1.2 + (n - 0.5) * 0.8) * smoothstep(0.0, -0.2, vR.w));
            } else { // trodden snow with grit
              float grit = vR.w < 1.5 ? smoothstep(0.30, 0.18, texture2D(gAsphalt, p / 0.83).b) * 0.8 : 0.0; gCol = mix(gCol, vec3(0.12, 0.11, 0.10), grit * smoothstep(0.3, 0.5, n));
              alpha = 1.0 - smoothstep(0.62, 1.0, a / hw + (e - 0.5) * 0.6 + (n - 0.5) * 0.4);
            }
            if (vR.w > 0.5 || ${climate.snow}) yardAt(p, hard);
          }
          diffuseColor = vec4(gCol, alpha); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gSpill;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(gSlope.x, 0.0, gSlope.y, 0.0)).xyz);');
  };
  return m;
}

export async function loadCity(ctx, terrain) {
  const buf = await fetch(BASE + 'data/city.bin').then((r) => { if (!r.ok) throw new Error('city ' + r.status); return r.arrayBuffer(); });
  const data = parseCity(buf), group = new THREE.Group(); group.name = 'city'; ctx.scene.add(group);
  const low = ctx.quality.name === 'low', uni = { grid: { value: new THREE.Vector4(0, 0, 0, 0) }, tapers: { value: 0 }, clock: { value: 0 } }, facade = facadeMaterial(uni, low), roadMat = roadMaterial(uni, low), tint = new THREE.Color();
  const live = new Map(), props = createProps(ctx, terrain, data);

  const COLOURS = new Map(), colour = (hex) => { let c = COLOURS.get(hex); if (!c) COLOURS.set(hex, (c = new THREE.Color(hex))); return c; }; // reading a colour code is slow, there are few
  const BP = new Floats(3e5), BN = new Floats(3e5), BC = new Floats(3e5), BU = new Floats(2e5), BA = new Floats(4e5);
  const put = (x, y, z, n, c, u, v, aux) => {
    let a = BP.room(3), i = BP.n; a[i] = x; a[i + 1] = y; a[i + 2] = z; BP.n = i + 3; a = BN.room(3); a[i] = n[0]; a[i + 1] = n[1]; a[i + 2] = n[2]; BN.n = i + 3; a = BC.room(3); a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; BC.n = i + 3;
    a = BU.room(2); i = BU.n; a[i] = u; a[i + 1] = v; BU.n = i + 2; a = BA.room(4); i = BA.n; a[i] = aux[0]; a[i + 1] = aux[1]; a[i + 2] = aux[2]; a[i + 3] = aux[3]; BA.n = i + 4;
  };
  const tri = (a, b, c, col, aux) => { // flat-shaded, forced to face up
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2]; let x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx; if (y < 0) { [b, c] = [c, b]; x = -x; y = -y; z = -z; }
    const l = Math.hypot(x, y, z) || 1, n = [x / l, y / l, z / l]; put(a[0], a[1], a[2], n, col, 0, 0, aux); put(b[0], b[1], b[2], n, col, 0, 0, aux); put(c[0], c[1], c[2], n, col, 0, 0, aux);
  };
  function* buildBuildings(list) {
    let done = 0; for (const b of list) {
      if (++done % 6 === 0) yield;
      const p = b.pts, n = p.length, own = stock(b), tall = own.tall ?? b.height, y1 = b.base + tall, fh = tall / Math.max(1, Math.round(tall / FLOOR_H[b.cls]));
      const col = tint.copy(colour(own.wall)).multiplyScalar(b.cls === 2 ? .7 : .80 + .16 * ((b.seed * 37) % 1)).clone(); { const y = (col.r + col.g + col.b) / 3; col.lerp(tint.setRGB(y, y * .985, y * .94), .30); } const rc = b.cls === 0 || b.cls === 2 ? colour(['#46444a', '#4f4a47', '#5d4238'][b.seed * 255 % 3 | 0]) : colour(own.tile).clone().multiplyScalar(.62);
      const kind = b.cls === 0 ? 5 : b.cls === 4 ? 7 : b.cls;
      const wall = (a, c, top0, top1, y0 = b.base - 1.2) => {
        const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return; const nn = [-dz / L, 0, dx / L];
        const cells = Math.floor(L / CELL_W[b.cls] + 0.45), k = (L < 2 || cells < 1) && kind !== 1 && kind !== 3 ? 4 : kind, cw = L / Math.max(1, cells), aux = [cw, fh, b.seed, k + 16 * Math.round(tall / fh) + 1024 * (own.style + (own.shops ? 4 : 0))], v = (y) => (y - b.base) / fh, uL = Math.max(1, cells);
        put(a[0], y0, a[1], nn, col, 0, v(y0), aux); put(c[0], y0, c[1], nn, col, uL, v(y0), aux); put(c[0], top1, c[1], nn, col, uL, v(top1), aux);
        put(a[0], y0, a[1], nn, col, 0, v(y0), aux); put(c[0], top1, c[1], nn, col, uL, v(top1), aux); put(a[0], top0, a[1], nn, col, 0, v(top0), aux);
      };
      const ra = [1, 1, b.seed, 0]; let ridge = 0;
      // Footprints run clockwise seen from above, so walls are walked backwards to face outwards.
      for (let i = 0, j = n - 1; i < n; j = i++) wall(p[i], p[j], y1, y1, i === b.open ? b.base + 3.1 : undefined);
      if (b.roof === 1 && square(p)) {
        const d = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]), k = d(0, 1) >= d(1, 2) ? 0 : 1, q = [0, 1, 2, 3].map((i) => p[(i + k) % 4]);
        const span = (d((1 + k) % 4, (2 + k) % 4)), rise = ridge = Math.min(5.5, span * 0.42), m = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], r0 = m(q[3], q[0]), r1 = m(q[1], q[2]);
        const o = 0.45, ax = r1[0] - r0[0], az = r1[1] - r0[1], al = Math.hypot(ax, az) || 1, ux = ax / al * o, uz = az / al * o;
        const eave = (e, r, s) => { const ex = e[0] - r[0], ez = e[1] - r[1], l = Math.hypot(ex, ez) || 1; return [e[0] + ex / l * o + ux * s, y1 - rise * (o / l), e[1] + ez / l * o + uz * s]; };
        const R0 = [r0[0] - ux, y1 + rise, r0[1] - uz], R1 = [r1[0] + ux, y1 + rise, r1[1] + uz], a0 = eave(q[0], r0, -1), a1 = eave(q[1], r1, 1), a2 = eave(q[2], r1, 1), a3 = eave(q[3], r0, -1);
        tri(a0, a1, R1, rc, ra); tri(a0, R1, R0, rc, ra); tri(a2, a3, R0, rc, ra); tri(a2, R0, R1, rc, ra);
        const edge = colour('#6a665e'), ea = [1, 1, b.seed, 4], ox = (q[0][0] + q[2][0]) / 2, oz = (q[0][1] + q[2][1]) / 2, T = .2;
        for (const [u, v] of [[a0, a1], [a1, R1], [R0, a0], [a2, a3], [a3, R0], [R1, a2]]) { // thickness of the roof
          const dx = v[0] - u[0], dz = v[2] - u[2], l = Math.hypot(dx, dz) || 1; let nn = [-dz / l, 0, dx / l]; const w = [[u[0], u[1] - T, u[2]], [v[0], v[1] - T, v[2]], v, u]; let f = [0, 1, 2, 0, 2, 3]; if (nn[0] * ((u[0] + v[0]) / 2 - ox) + nn[2] * ((u[2] + v[2]) / 2 - oz) < 0) { nn = nn.map((t) => -t); f = [0, 2, 1, 0, 3, 2]; } for (const i of f) put(w[i][0], w[i][1], w[i][2], nn, edge, 0, 9, ea); }
        const gable = (u, v, r) => { const dx = v[0] - u[0], dz = v[1] - u[1], L = Math.hypot(dx, dz) || 1; let nn = [-dz / L, 0, dx / L]; const cx = (q[0][0] + q[2][0]) / 2, cz = (q[0][1] + q[2][1]) / 2; let A1 = u, B1 = v;
          if (nn[0] * (r[0] - cx) + nn[2] * (r[1] - cz) < 0) { nn = nn.map((t) => -t); A1 = v; B1 = u; } const x = [1, rise, b.seed, 6 + 1024 * own.style], w = L / 2; put(A1[0], y1, A1[1], nn, col, -w, 0, x); put(B1[0], y1, B1[1], nn, col, w, 0, x); put(r[0], y1 + rise, r[1], nn, col, 0, 1, x); };
        gable(q[3], q[0], r0); gable(q[1], q[2], r1);
      } else {
        const lid = (l, y) => { for (const f of THREE.ShapeUtils.triangulateShape(l.map((v) => new THREE.Vector2(v[0], v[1])), [])) tri(...f.map((i) => [l[i][0], y, l[i][1]]), rc, ra); };
        const hip = b.roof && n > 3 ? hipRoof(p) : null, up = .72;
        if (!hip) lid(p.map((v, i) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], l1 = Math.hypot(v[0] - a[0], v[1] - a[1]) || 1, l2 = Math.hypot(c[0] - v[0], c[1] - v[1]) || 1, n1 = [(v[1] - a[1]) / l1, (a[0] - v[0]) / l1], n2 = [(c[1] - v[1]) / l2, (v[0] - c[0]) / l2], k = .38 / Math.max(.5, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [v[0] + (n1[0] + n2[0]) * k, v[1] + (n1[1] + n2[1]) * k]; }), y1 + .075); // as far as the gutter
        else {
          if (hip.eave.length !== n) lid(p, y1 + .01); // the roof ignores small steps in the wall
          const over = .38, y0 = y1 + .075 + over * up; ridge = .35 + hip.inset * up; // eaves reach over the gutter
          hip.rings.forEach(({ low, high, h0, h1 }, k) => {
            if (!k) { const f = over / (h1 - h0); low = low.map((v, i) => [v[0] - (high[i][0] - v[0]) * f, v[1] - (high[i][1] - v[1]) * f]); h0 = -over; }
            for (let i = 0; i < low.length; i++) { const j = (i + 1) % low.length, at = (v, h) => [v[0], y0 + h * up, v[1]], a = at(low[i], h0), c = at(low[j], h0), d = at(high[j], h1), e = at(high[i], h1); if (Math.hypot(d[0] - e[0], d[2] - e[2]) > .05) tri(a, d, e, rc, ra); tri(a, c, d, rc, ra); }
          });
          if (hip.top) lid(hip.top, y0 + hip.inset * up);
        }
      }
      if (b.cls === 1 || b.cls === 3) { // chimneys
        const cx = p.reduce((q, v) => q + v[0], 0) / n, cz = p.reduce((q, v) => q + v[1], 0) / n, k = b.cls === 3 ? 3 : 1, e = [p[1][0] - p[0][0], p[1][1] - p[0][1]], l = Math.hypot(...e) || 1, u = [e[0] / l, e[1] / l], brick = colour(b.seed > .5 ? '#6d4a3c' : '#8d8a82'), x4 = [1, 1, b.seed, 4];
        for (let i = 0; i < k; i++) { const o = (i - (k - 1) / 2) * Math.min(9, l * .3) + (b.seed - .5) * 2, X = cx + u[0] * o - u[1] * 1.1, Z = cz + u[1] * o + u[0] * 1.1; if (!inside(p, X, Z)) continue; const Y = y1 + ridge + (b.roof ? .9 : 1.4), at = (s, t, y) => [X + u[0] * s * .32 - u[1] * t * .28, y, Z + u[1] * s * .32 + u[0] * t * .28], ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          ring.forEach((a, i) => { const c = ring[(i + 1) % 4], N = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], nn = [u[0] * N[0] - u[1] * N[1], 0, u[1] * N[0] + u[0] * N[1]], q = [at(...a, y1 + .2), at(...c, y1 + .2), at(...c, Y), at(...a, Y)]; for (const v of [q[0], q[2], q[1], q[0], q[3], q[2]]) put(v[0], v[1], v[2], nn, brick, 0, 9 + (v[1] - y1), x4); });
          const top = ring.map((a) => at(a[0] * 1.2, a[1] * 1.2, Y + .03)); tri(top[0], top[1], top[2], rc, ra); tri(top[0], top[2], top[3], rc, ra); }
      }
    }
    if (!BP.n) return null;
    const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a.take(), s)); f('position', BP, 3); f('normal', BN, 3); f('color', BC, 3); f('cell', BU, 2); f('aux', BA, 4); g.boundingSphere = around(g.attributes.position.array, new THREE.Sphere());
    const m = new THREE.Mesh(g, facade); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
  const streets = createStreets(data), SNOW = climate.snow;
  // Rounded corners as in the shader: distance to the kerb from the own edge and the next carriageway
  const kerbAt = (own, other) => 2.5 - Math.hypot(Math.max(0, 2.5 - own), Math.max(0, 2.5 - other));
  const RP = new Floats(3e5), RN = new Floats(3e5), RR = new Floats(4e5), RE = new Floats(3e5), RI = new Indices(3e5);
  const point = (x, y, z, r0, r1, r2, r3, e0, e1, e2) => { let a = RP.room(3), i = RP.n; a[i] = x; a[i + 1] = y; a[i + 2] = z; RP.n = i + 3; a = RE.room(3); a[i] = e0; a[i + 1] = e1; a[i + 2] = e2; RE.n = i + 3; a = RN.room(3); a[i] = a[i + 1] = a[i + 2] = 0; RN.n = i + 3; a = RR.room(4); i = RR.n; a[i] = r0; a[i + 1] = r1; a[i + 2] = r2; a[i + 3] = r3; RR.n = i + 4; };
  /** One piece of road. joints: where streets of this chunk meet. */
  function buildRoad(r, close, joints) {
    const { heightAt } = terrain, street = r.cls === 0, pave = street && paved(r), summer = street && !SNOW, q = [], first = RI.n; r.pts.forEach((v, i) => { if (i) { const u = r.pts[i - 1], k = Math.max(1, Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]) / (close ? (low && summer ? 5 : 4) : 9))); for (let s = 1; s <= k; s++) q.push([u[0] + (v[0] - u[0]) * s / k, u[1] + (v[1] - u[1]) * s / k]); } else q.push(v); });
    const h = r.width / 2, x = h + PAVE, sides = summer ? (pave ? (close ? [x + .3, x, h + .03, h - .03] : [x + .3, h]) : [h + .85, h - .1]) : null;
    const across = summer ? [...sides.map((v) => -v), 0, ...sides.toReversed()] : street && close ? (low ? [-h - 1.1, -h - .35, -h + .1, 0, h - .1, h + .35, h + 1.1] : [-h - 1.1, -h - .65, -h - .3, -h, -h + .3, 0, h - .3, h, h + .3, h + .65, h + 1.1]) : street ? [-h - 1.1, -h, 0, h, h + 1.1] : [-h, 0, h], w = across.length, base = RP.n / 3, lift = street ? (summer ? .05 : .08) : (SNOW ? .11 : .06), ends = [r.pts[0], r.pts.at(-1)], num = ((Math.abs(r.pts[0][0] * 7.3 + r.pts[0][1] * 3.1) | 0) % 97) / 97, skip = [r];
    if (street && q.length > 1) { // runs on: with snow it fades out, without it meets the next piece
      const past = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, d = [(a[0] - b[0]) / l, (a[1] - b[1]) / l]; let e = 4; if (!SNOW) { const n = streets.next(r, a, d); if (n) skip.push(n); e = n ? .5 : .02; } return [a[0] + d[0] * e, a[1] + d[1] * e]; }, z = past(q.at(-1), q.at(-2)); q.unshift(past(q[0], q[1])); q.push(z); }
    let calm = null; if (street && SNOW) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of q) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); } calm = [...joints.filter((j) => j[0] > x0 - 12 && j[0] < x1 + 12 && j[1] > z0 - 12 && j[1] < z1 + 12), ...ends]; } // only the ones this road comes near
    let along = 0; const m = q.length;
    for (let i = 0; i < m; i++) {
      const v = q[i], a = q[Math.max(0, i - 1)], c = q[Math.min(m - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; if (i) along += Math.hypot(v[0] - a[0], v[1] - a[1]);
      let free = 1; if (calm) for (const j of calm) { const ex = v[0] - j[0], ez = v[1] - j[1]; if (ex * ex + ez * ez < 144) free = Math.min(free, Math.max(0, (Math.hypot(ex, ez) - 5) / 7)); }
      let ux = 0, uy = 0, uz = 0; if (summer) { ux = heightAt(v[0] - 2, v[1]) - heightAt(v[0] + 2, v[1]); uz = heightAt(v[0], v[1] - 2) - heightAt(v[0], v[1] + 2); const u = Math.hypot(ux, 4, uz); ux /= u; uy = 4 / u; uz /= u; } // light on the street comes from its surface, not from the kerb
      const kind = street ? (summer ? 0 : i && i < m - 1 ? free * .4 : -1) : r.cls;
      for (let k = 0; k < w; k++) {
        const s = across[k], x = v[0] + nx * s, z = v[1] + nz * s, o = Math.abs(s) - h, ed = street && close ? streets.edge(x, z, skip) : 13; let bank = 0; if (calm && o > -.05 && o < 1) { const wild = Math.sin(x * 1.31 + z * .77) * .5 + Math.sin(x * .43 - z * 1.9) * .5; bank = (o > .5 ? .55 : o > .1 ? 1 : .25) * (.17 + .09 * wild) * free; }
        const kerb = pave && !SNOW && o > 0 ? (o > PAVE + .1 ? .3 : o > PAVE - .1 ? .7 : 1) * .10 * Math.min(1, Math.max(0, kerbAt(o, ed) * 1.5 + .97)) : 0; // the walk slopes down at a corner
        point(x, heightAt(x, z) + (o > .9 && !pave ? .02 : lift) + bank + kerb, z, s, along, r.width, kind, ed, pave ? 1 : 0, num); if (summer) { const a = RN.a, n = RN.n; a[n - 3] = ux; a[n - 2] = uy; a[n - 1] = uz; }
      }
      if (i) { const k = base + i * w; for (let s = 0; s < w - 1; s++) { RI.tri(k - w + s, k - w + 1 + s, k + s); RI.tri(k - w + 1 + s, k + 1 + s, k + s); } }
    }
    if (!summer) smoothUp(RP.a, RN.a, RI.a, first, RI.n, base, RP.n / 3);
  }
  /** Darkening where a wall meets the ground. */
  function buildFoot(b) {
    if (low && b.cls === 0) return; const { heightAt } = terrain, p = b.pts, n = p.length, base = RP.n / 3, first = RI.n;
    const out = p.map((v, i) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], e0 = v[0] - a[0], e1 = v[1] - a[1], f0 = c[0] - v[0], f1 = c[1] - v[1], l1 = Math.hypot(e0, e1) || 1, l2 = Math.hypot(f0, f1) || 1, a0 = e1 / l1, a1 = -e0 / l1, b0 = f1 / l2, b1 = -f0 / l2, k = Math.max(.35, 1 + a0 * b0 + a1 * b1); return [(a0 + b0) / k, (a1 + b1) / k]; });
    let count = 0; const reach = low || b.cls === 0 ? [0, .5, 1.5] : [0, .5, 1.5, 3.2], m = reach.length, kind = stock(b).shops ? 6 : 5;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]), k = Math.max(1, Math.ceil(L / 5)), cells = L < 2 || b.cls === 0 || b.cls === 4 ? -9 : Math.max(1, Math.floor(L / CELL_W[b.cls] + 0.45));
      for (let s = 0; s <= k; s++) { const t = s / k, x = p[i][0] + (p[j][0] - p[i][0]) * t, z = p[i][1] + (p[j][1] - p[i][1]) * t, ox = out[i][0] + (out[j][0] - out[i][0]) * t, oz = out[i][1] + (out[j][1] - out[i][1]) * t;
        for (const d of reach) point(x + ox * d, heightAt(x + ox * d, z + oz * d) + .05 + (d && !SNOW ? .1 : 0), z + oz * d, d, cells > 0 ? (1 - t) * cells : -9, b.seed, kind, 13, 0, 0);
        if (s) { const q = base + count * m; for (let e = 0; e < m - 1; e++) { RI.tri(q - m + e, q - m + 1 + e, q + e); RI.tri(q - m + 1 + e, q + 1 + e, q + e); } } count++; } }
    smoothUp(RP.a, RN.a, RI.a, first, RI.n, base, RP.n / 3);
  }
  const rank = (r) => (r.cls ? 0 : paved(r) ? 2 + r.width / 100 : 1 + r.width / 100);
  function* buildRoads(list, houses, close) {
    const joints = []; if (SNOW) { const seen = new Map(); for (const r of list) for (const v of r.pts) { const x = Math.round(v[0]), z = Math.round(v[1]), k = (x + 32768) * 65536 + z + 32768, n = (seen.get(k) ?? 0) + 1; seen.set(k, n); if (n === 2) joints.push([x, z]); } } // no snow bank across a junction
    else list = [...list].sort((a, b) => rank(a) - rank(b)); // kerbs lie over side roads, side roads over paths
    let done = 0; for (const r of list) { buildRoad(r, close, joints); if (++done % (close ? 2 : 8) === 0) yield; } if (close) for (const b of houses) { buildFoot(b); if (++done % 12 === 0) yield; }
    if (!RP.n) return null; const g = new THREE.BufferGeometry(), count = RP.n / 3; g.setAttribute('position', new THREE.BufferAttribute(RP.take(), 3)); g.setAttribute('rd', new THREE.BufferAttribute(RR.take(), 4)); g.setAttribute('re', new THREE.BufferAttribute(RE.take(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(RN.take(), 3)); g.setIndex(new THREE.BufferAttribute(RI.take(count), 1)); g.boundingSphere = around(g.attributes.position.array, new THREE.Sphere());
    const m = new THREE.Mesh(g, roadMat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -1; return m;
  }
  const plots = createPlots(ctx, terrain, data, streets), landmarks = createLandmarks(ctx, terrain, uni), signs = createSigns(ctx, terrain, data, streets);
  const CLOSE = low ? 200 : 420, NEAR_FIRST = low ? 200 : 480; // full road profile and wall contact strips only this near
  // One chunk in small steps: it yields every few houses and roads, so the caller decides how much of a frame it takes. Only one is under way at a time, they share their lists.
  function* load(key, c, d0) {
    const d = data.read(c), g = new THREE.Group(), old = live.get(key), close = g.userData.close = d0 < CLOSE; streets.around(c, !close); yield;
    const houses = g.userData.houses = old ? old.userData.houses : yield* buildBuildings(d.buildings); yield; const roads = yield* buildRoads(d.roads, d.buildings, close); for (const m of [houses, roads]) if (m) g.add(m);
    if (!old) { yield; props.addChunk(key, c, d); plots.addChunk(key, c); }
    group.add(g); live.set(key, g); if (old) { old.traverse((o) => o.geometry?.dispose()); group.remove(old); }
  }
  function unload(key) { const g = live.get(key); g.traverse((o) => o.geometry?.dispose()); group.remove(g); live.delete(key); props.removeChunk(key); plots.removeChunk(key); }

  function wanted(p) {
    const s = data.size, r = ctx.quality.viewDistance * 0.95, out = [];
    for (const [k, c] of data.chunks) { const d = Math.hypot(Math.max(0, Math.abs(c.ox + s / 2 - p.x) - s / 2), Math.max(0, Math.abs(c.oz + s / 2 - p.z) - s / 2)); if (d < r) out.push([d, k, c]); }
    return out.sort((a, b) => a[0] - b[0]);
  }
  let queue = [], lx = 1e9, lz = 1e9, work = null, at = null, atClose = false, keep = new Set();
  function refresh(p) { lx = p.x; lz = p.z; const w = wanted(p); keep = new Set(w.map((q) => q[1])); for (const k of [...live.keys()]) if (!keep.has(k) && k !== at) unload(k); queue = w.filter((q) => (q[1] === at ? q[0] < CLOSE && !atClose : !live.has(q[1]) || (q[0] < CLOSE && !live.get(q[1]).userData.close))); }
  /** Goes on building for some milliseconds. */
  function build(ms) {
    const end = performance.now() + ms;
    while (work || queue.length) {
      if (!work) { const [d, k, c] = queue.shift(); at = k; atClose = d < CLOSE; work = load(k, c, d); }
      if (work.next().done) { work = null; if (!keep.has(at)) unload(at); at = null; } if (performance.now() > end) return;
    }
  }
  const finish = () => build(1e9), lampList = props.lampList; props.lampList = () => { finish(); return lampList(); }; // the opening lights every lamp of the town: a quick player may ask before the last chunk stands
  return {
    group, data, props, signs, landmarks, finish,
    /** Builds what the title and the first steps show: everything near, and far away what is not behind the camera. The rest follows in update(). */
    prime(p, onProgress) {
      refresh(p); const L = PLACES.leuchtturm, dx = L.x - p.x, dz = L.z - p.z, l = Math.hypot(dx, dz) || 1, s = data.size, later = [];
      const behind = ([d, , c]) => d > NEAR_FIRST && [[0, 0], [s, 0], [0, s], [s, s]].every(([a, b]) => { const x = c.ox + a - p.x, z = c.oz + b - p.z; return (x * dx + z * dz) / l < -.26 * Math.hypot(x, z); });
      queue = queue.filter((q) => !behind(q) || !later.push(q)); const n = queue.length;
      return new Promise((done) => { const next = new MessageChannel(), step = () => { build(30); onProgress?.(1 - queue.length / n); if (work || queue.length) return next.port2.postMessage(0); next.port1.close(); queue = later; props.flush(p); plots.flush(p); done(); }; next.port1.onmessage = step; step(); });
    },
    update(dt, t, p) {
      uni.clock.value = t; if (Math.hypot(p.x - lx, p.z - lz) > 60) refresh(p);
      if (work || queue.length) build(queue.length && queue[0][0] < 200 && !live.has(queue[0][1]) ? 24 : 4); // a gap close by is closed at once, the rest in the shade of the frame
      props.update(dt, t, p, !!work || queue.length > 0); plots.update(p);
    },
    collide: (pos, radius) => props.collide(collideCity(data, pos, radius), radius),
    buildingHeightAt: data.heightAt,
    /** Mains power, only seen in the opening. dark: radius around x, z in which it is already gone. */
    setPower(on, x = 0, z = 0, dark = 0) { uni.grid.value.set(x, z, dark, on ? 1 : 0); }, grid: uni.grid.value, /** Closing scene: 0..1, more and more windows get a candle. */ setCandles(k) { uni.tapers.value = k; }, // x, z, radius that is already dark, power on
  };
}
