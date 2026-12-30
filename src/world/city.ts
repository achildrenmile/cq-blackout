import { climate } from '../core/climate.ts';
import { wetness } from '../core/weather.ts';
import { DAY2, DAY3 } from '../core/flags.ts';
import * as THREE from 'three';
import { builder, carShells, loadMarks, loadTown } from './crew.ts';
import { createMesher, type Lanes, type Mesher, type MadeChunk, type Walls } from './city-mesh.ts';
import type { Context } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { LaidPlot } from './plot-line.ts';
import type { Terrain } from './terrain.ts';
import { parseCity, collideCity, type ChunkInfo } from './city-data.ts';
import { createProps } from './props.ts';
import { createLandmarks } from './landmarks.ts';
import { createSigns } from './signs.ts';
import { createPlots } from './plots.ts';
import { createStreets } from './streets.ts';
import { NOISE_GLSL } from './glsl.ts';
import { lookTexture } from './look-materials.ts';
import { streetGLSL } from './look-street.ts';
import { groundGLSL, groundUniforms } from './look-ground.ts';
import { mirrorSky } from './wet-mirror.ts';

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
function facadeMaterial(uni: CityUniforms, low: boolean) {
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
          bool door = false; // real doors: doors.ts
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
                    float h4 = hash21(id * 4.7 + s2 * 80.0), candle = (church ? 0.0 : step(0.945 - 0.24 * tapers, r2)) * (1.0 + tapers * 2.0 * smoothstep(25.0, 170.0, dist)) * (0.78 - 0.30 * tapers + (0.22 + 0.55 * tapers) * vnoise(vec2(clock * (2.2 + 2.0 * h4) + r2 * 90.0, r2 * 50.0))) * mix(0.45, 1.25, h4); bool torch = h4 > 0.80 + 0.21 * tapers; // from above only candles, no white torch
                    vec2 tp = torch ? rq - mid - vec2(0.45, 0.25) * vec2(sin(clock * 0.31 + h4 * 40.0), sin(clock * 0.23 + h4 * 9.0) + 1.0) : cp; float pool = 0.14 + 1.1 * exp(-dot(tp, tp) * (torch ? 1.3 : 2.2)), body_ = torch ? 0.0 : exp(-dot(cp * vec2(26.0, 9.0), cp * vec2(26.0, 9.0)));
                    glow = (torch ? vec3(0.62, 0.72, 0.85) : mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.56, 0.24), hash21(id + 5.0)) * mix(vec3(1.0), vec3(1.0, 0.74, 0.50), tapers)) * candle * (pool * mix(0.55, 0.42 * fold, hang) + 3.0 * body_ * (1.0 - hang)) * 0.55;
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
function roadMaterial(uni: CityUniforms, low: boolean) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide, forceSinglePass: true /* flat on the ground: two passes would only build the shader anew twice per block and picture */ });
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
    s.fragmentShader = mirrorSky(s.fragmentShader);
  };
  return m;
}

/** Uniforms of walls and streets. grid: where the power is on; tapers: candles behind the windows. */
export type CityUniforms = { grid: { value: THREE.Vector4 }; tapers: { value: number }; clock: { value: number } };
/** A chunk that wants to be built: distance, key, chunk. */
type Job = [number, number, ChunkInfo];
type Finished = MadeChunk & { line?: LaidPlot[] | null };
/** A view of the title camera: from x, z in the direction dx, dz. */
export type View = Point & { dx: number; dz: number };
export type City = Awaited<ReturnType<typeof loadCity>>;
const SIZES = { position: 3, normal: 3, color: 3, cell: 2, aux: 4, rd: 4, re: 3 };
export async function loadCity(ctx: Context, terrain: Terrain) {
  const [buf, shells] = await Promise.all([loadTown(), carShells()]);
  const data = parseCity(buf), group = new THREE.Group(); group.name = 'city'; ctx.scene.add(group);
  const low = ctx.quality.name === 'low', uni = { grid: { value: new THREE.Vector4(0, 0, 0, 0) }, tapers: { value: 0 }, clock: { value: 0 } }, facade = facadeMaterial(uni, low), roadMat = roadMaterial(uni, low); if (DAY2) { ctx.day?.panes(facade, roadMat); if (!climate.snow) ctx.day?.dull(terrain.mat, 'ground by day'); }
  const live = new Map<number, THREE.Group>(), props = createProps(ctx, terrain, data, shells), streets = createStreets(data);
  const mesh = (a: Walls | Lanes, mat: THREE.MeshStandardMaterial) => { // arrays of city-mesh.ts as a mesh
    const g = new THREE.BufferGeometry(); for (const n in SIZES) { const list = a[n as keyof typeof a] as Float32Array | undefined; if (list) g.setAttribute(n, new THREE.BufferAttribute(list, SIZES[n as keyof typeof SIZES])); } if ('index' in a) g.setIndex(new THREE.BufferAttribute(a.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(a.ball[0], a.ball[1], a.ball[2]), a.ball[3]);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; if (mat === facade) m.castShadow = true; else m.renderOrder = -1; return m;
  };
  const plots = createPlots(ctx, terrain, data, streets), { towers, signs } = await loadMarks(); const marks = createLandmarks(ctx, towers, uni); if (DAY3) ctx.power?.town(data, facade, roadMat, marks.material); createSigns(ctx, signs);
  const CLOSE = low ? 200 : 420, NEAR_FIRST = low ? 200 : 480; // full road profile and wall contact strips only this near
  /** Puts a finished chunk into the world. made: { houses, roads, line } from city-mesh.ts. */
  function stand(key: number, c: ChunkInfo, close: boolean, made: Finished) {
    const g = new THREE.Group(), old = live.get(key); g.userData.close = close; const houses = g.userData.houses = old ? old.userData.houses : made.houses && mesh(made.houses, facade); for (const m of [houses, made.roads && mesh(made.roads, roadMat)]) if (m) g.add(m);
    if (!old) { settle(key, c); plots.addChunk(key, c, made.line); }
    group.add(g); live.set(key, g); if (old) { old.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); group.remove(old); }
  }
  const settled = new Set<number>(), settle = (key: number, c: ChunkInfo) => { if (!settled.has(key)) { settled.add(key); props.addChunk(key, c, data.read(c)); } }; // lamps, parked cars and bushes, sometimes before the houses
  function unload(key: number) { const g = live.get(key); if (g) { g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); group.remove(g); live.delete(key); } props.removeChunk(key); plots.removeChunk(key); settled.delete(key); }

  function wanted(p: Point) {
    const s = data.size, r = ctx.quality.viewDistance * 0.95, out: Job[] = [];
    for (const [k, c] of data.chunks) { const d = Math.hypot(Math.max(0, Math.abs(c.ox + s / 2 - p.x) - s / 2), Math.max(0, Math.abs(c.oz + s / 2 - p.z) - s / 2)); if (d < r) out.push([d, k, c]); }
    return out.sort((a, b) => a[0] - b[0]);
  }
  // The chunks come from the worker, two on order at a time so that it never waits; without it they are made here in slices, one after the other.
  let queue: Job[] = [], lx = 1e9, lz = 1e9, work: [ReturnType<Mesher['chunk']>, ChunkInfo] | null = null, at: number | null = null, atClose = false, keep = new Set<number>(), wake: (() => void) | null = null, mesher: Mesher | null = null; const crew = builder(), away = new Map<number, boolean>(), back: [number, ChunkInfo, boolean, Finished][] = [], AHEAD = 2;
  const coming = (k: number) => (k === at ? atClose : away.get(k)); // close or not, undefined: nobody is making it
  function refresh(p: Point) { lx = p.x; lz = p.z; const w = wanted(p); keep = new Set(w.map((q) => q[1])); for (const k of new Set([...live.keys(), ...settled])) if (!keep.has(k) && coming(k) === undefined) unload(k); queue = w.filter((q) => (coming(q[1]) !== undefined ? q[0] < CLOSE && !coming(q[1]) : !live.has(q[1]) || (q[0] < CLOSE && !live.get(q[1])!.userData.close))); }
  function order() {
    while (crew.ok && away.size < AHEAD && queue.length) {
      const i = queue.findIndex((q) => !away.has(q[1])); if (i < 0) return; const [job] = queue.splice(i, 1), [d, key, c] = job, close = d < CLOSE, walls = !live.has(key); away.set(key, close);
      crew.ask('chunk', { key, close, walls, line: d < plots.reach, low, doors: (c.data?.b ?? []).flatMap((b): [number, number][] => (b.open === undefined ? [] : [[b.id, b.open]])) })
        .then((made) => { if (walls || live.has(key)) back.push([key, c, close, made]); else { away.delete(key); queue.unshift(job); } }, (e) => { console.warn('chunk made without the worker', e); crew.ok = false; away.delete(key); queue.unshift(job); }).then(() => wake?.());
    }
  }
  /** Goes on building for some milliseconds. false: nothing to do until the worker answers. */
  function build(ms: number) {
    const end = performance.now() + ms;
    do {
      if (back.length) { const [key, c, close, made] = back.shift()!; away.delete(key); if (keep.has(key)) stand(key, c, close, made); else if (settled.has(key)) unload(key); }
      else if (crew.ok) { order(); return false; }
      else if (work || queue.length) {
        if (!work) { const [d, k, c] = queue.shift()!; at = k; atClose = d < CLOSE; mesher ??= createMesher({ data, heightAt: terrain.heightAt, snow: climate.snow, low }); work = [mesher.chunk(c, atClose, !live.has(k)), c]; }
        const r = work[0].next(); if (r.done) { const k = at!, c = work[1]; work = at = null; if (keep.has(k)) stand(k, c, atClose, r.value); else if (settled.has(k)) unload(k); }
      } else return false;
    } while (performance.now() < end); order(); return true;
  }
  const busy = () => !!work || queue.length > 0 || away.size > 0 || back.length > 0;
  const lampList = props.lampList; props.lampList = () => { for (const [, k, c] of wanted({ x: lx, z: lz })) settle(k, c); return lampList(); }; // the opening lights every lamp of the town: a quick player may ask before the last chunk stands
  return {
    group, data, props, get busy() { return busy(); },
    /** Builds what the title and the first steps show: everything near, and far away what lies in one of the views { x, z, dx, dz } of the title camera. The rest follows in update(). */
    prime(p: Point, views: View[], onProgress?: (done: number) => void) {
      refresh(p); const s = data.size, later: Job[] = [], { fov, aspect } = ctx.camera, wide = Math.cos(Math.min(3, Math.atan(Math.tan(fov * Math.PI / 360) * aspect) + .15));
      const behind = ([d, , c]: Job) => d > NEAR_FIRST && [[0, 0], [s, 0], [0, s], [s, s]].every(([a, b]) => views.every((v) => { const x = c.ox + a - v.x, z = c.oz + b - v.z; return x * v.dx + z * v.dz < wide * Math.hypot(x, z); }));
      queue = queue.filter((q) => !behind(q) || !later.push(q)); const n = queue.length;
      return new Promise<void>((done) => {
        const next = new MessageChannel(), step = () => { if (!wake) return; const more = build(20); onProgress?.(1 - (queue.length + away.size) / n); if (busy()) { if (more) next.port2.postMessage(0); return; } wake = null; next.port1.close(); queue = later; order(); props.flush(p); plots.flush(p); done(); };
        next.port1.onmessage = step; wake = () => next.port2.postMessage(0); step();
      });
    },
    /** wood: the trees stand around this spot, if the camera is far away from the player. */
    update(dt: number, t: number, p: Point, wood = p) {
      uni.clock.value = t; if (Math.hypot(p.x - lx, p.z - lz) > 60) refresh(p);
      if (busy()) build(queue.length && queue[0][0] < 200 && !live.has(queue[0][1]) ? 24 : 4); // a gap close by is closed at once, the rest in the shade of the frame
      props.update(dt, t, wood, busy(), p); plots.update(p);
    },
    collide: (pos: Point, radius: number) => props.collide(collideCity(data, pos, radius), radius),
    buildingHeightAt: data.heightAt,
    /** Mains power, only seen in the opening. dark: radius around x, z in which it is already gone. */
    setPower(on: boolean, x = 0, z = 0, dark = 0) { uni.grid.value.set(x, z, dark, on ? 1 : 0); }, grid: uni.grid.value, /** Streets and paths, also far away. */ setRoads(on: boolean) { roadMat.visible = on; }, /** Closing scene: 0..1, more and more windows get a candle. */ setCandles(k: number) { uni.tapers.value = k; }, // x, z, radius that is already dark, power on
  };
}
