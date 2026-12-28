// How people differ: high-vis vests, caps, glasses, beards and hair colour. All of it is drawn in the shader or built from a few triangles; no extra files.
import * as THREE from 'three';
import type { Lamps } from '../core/context.ts';
import type { Season } from '../core/events.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BodyHead } from './pack.ts';
import { loadBeard } from './early.ts';

/** What one person looks like on top of the model. Colours as numbers; dye: other colours of the checked shirt; beard, tache: how full; face: number of a variant. */
export type Look = { vest?: number; cap?: number; word?: string; face?: number; kerchief?: boolean; glasses?: boolean; beard?: number; tache?: number; beardCol?: number; hair?: number; dye?: number[]; coat?: number; quilt?: number };
/** Colour of the light in a room, red, green, blue. */
export type Rgb = [number, number, number];

// Everyday jackets by season: k 1 a quilted down jacket, 0.5 a smooth softshell or parka, 0.3 loden. Numbers pick one, so everybody keeps theirs.
const COATS: Partial<Record<Season, number[][]>> = { winter: [[0x1b2740, 1], [0x39422b, 0.5], [0x6d1f22, 1], [0x24262a, 1], [0x2f4a4d, 0.5], [0x5b5148, 1], [0x2e3a2c, 0.3]], autumn: [[0x24384f, 0.5], [0x39422b, 0.5], [0x4d3b2c, 0.5], [0x2c2e33, 0.5]] };
const JACKETLESS = new Set(['man3', 'man4', 'woman2']); // jumper, shirt, cardigan: too thin for a winter evening
export const coat = (model: string, season: Season, n: number): Look => { const l = COATS[season]; if (!l || !JACKETLESS.has(model)) return {}; const [coat, quilt] = l[n % l.length]; return { coat, quilt }; };

export const YELLOW = 0xd2f000, ORANGE = 0xff5a0a;
const BROWN = 0x4a2e1c, DARK = 0x231a14, GREY = 0x857f78, WHITE = 0xaaa59c, SAND = 0x6e4a28;
const GREEN = [0.35, 0.95, 0.45], BLUE = [0.35, 0.65, 1.35], OCHRE = [1.25, 0.85, 0.3]; // other colours of the red checked shirt
// Beard: how full, moustache only, colour. Hair: colour, how much of it. Beards only for men; the women keep their faces and get other hair.
const VARIANTS: Partial<Record<string, Look[]>> = {
  man1: [{}, { beard: 0.95, beardCol: WHITE }, { tache: 1, beardCol: GREY, glasses: true }, { glasses: true }, { tache: 1, beardCol: WHITE }, { beard: 0.45, beardCol: GREY, glasses: true }],
  man2: [{}, { hair: GREY, beard: 0.5, beardCol: GREY }, { hair: SAND, glasses: true }, { beard: 0.9, beardCol: DARK }],
  man3: [{}, { hair: SAND, beard: 0.9, beardCol: SAND, dye: GREEN }, { hair: GREY, beard: 0.9, beardCol: GREY, glasses: true, dye: BLUE }, { hair: BROWN, glasses: true, dye: OCHRE }, { hair: GREY, beard: 0.9, beardCol: GREY }],
  man4: [{}, { beard: 1, beardCol: BROWN }, { tache: 1, beardCol: DARK }, { hair: GREY, beard: 0.55, beardCol: GREY, glasses: true }, { hair: SAND, beard: 0.45, beardCol: SAND }],
  helper: [{}, { beard: 0.9, beardCol: DARK }],
  woman1: [{}, { hair: GREY, glasses: true }, { hair: SAND }, { hair: DARK }, { hair: BROWN, glasses: true }],
  woman2: [{}, { hair: DARK, glasses: true }, { hair: GREY }, { hair: SAND, glasses: true }, { hair: BROWN }, { hair: WHITE, glasses: true }],
};
/** The n-th face of a model, always the same for the same number. */
export const variant = (model: string, n: number): Look => { const v = VARIANTS[model]; return v ? v[n % v.length] : {}; };

/** Who has which face in the rooms. Together with scene.ts and patrol.ts nobody is there twice, also not through a window (test/people.test.ts). */
export const ROOM_FACES = { hall1: 3, mitzi: 3, warm1: 2, eat1: 1, bed1: 2, eat2: 2, load: 3, read: 3, warm2: 2, eat3: 4, wait: 3 } as Partial<Record<string, number>>;

// ---- things on the head, in metres from the head joint of the rest pose ----
const CAP = { c: [0, 0.112, 0.006], r: [0.099, 0.092, 0.119], front: 0.131, back: 0.070 }; // the hair is drawn in under this shell
type Corner = { p: number[]; k: THREE.Color };
function cap(hex: THREE.ColorRepresentation) {
  const c = new THREE.Color(hex), dark = c.clone().multiplyScalar(0.55), P: number[] = [], C: number[] = [], tri = (a: Corner, b: Corner, d: Corner, k?: THREE.Color) => { for (const v of [a, b, d]) { P.push(...v.p); const e = k ?? v.k; C.push(e.r, e.g, e.b); } };
  const full = (e: number) => Math.max(0, Math.cos(e)) ** 0.72, N = 24, R = 7, at = (i: number, j: number) => { // j: 0 rim, R top
    const a = i / N * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), low = CAP.back + (CAP.front - CAP.back) * (z * 0.5 + 0.5) - CAP.c[1], e0 = Math.asin(Math.max(-1, Math.min(1, low / CAP.r[1]))), e = e0 + (Math.PI / 2 - e0) * j / R, seam = i % 4 === 0 && j < R ? 0.985 : 1;
    return { p: [CAP.c[0] + x * full(e) * CAP.r[0] * seam, CAP.c[1] + Math.sin(e) * CAP.r[1], CAP.c[2] + z * full(e) * CAP.r[2] * seam], k: seam < 1 || j === 0 ? dark : c };
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = at(i, j), b = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1); tri(a, b, d); if (j < R - 1) tri(a, d, e); }
  // Peak: bent across, a little down at the front
  const M = 12, peak = (i: number, k: number) => { const t = i / M * 2 - 1, a = t * 0.92, rx = Math.sin(a) * CAP.r[0], rz = CAP.c[2] + Math.cos(a) * CAP.r[2], out = 0.088 * Math.max(0, 1 - Math.abs(t) ** 2.4) ** 0.6 * k, z0 = CAP.back + (CAP.front - CAP.back) * (Math.cos(a) * 0.5 + 0.5); return { p: [rx * (1 + 0.06 * k * (1 - t * t)), z0 + 0.003 - 0.010 * k * k - 0.024 * t * t * k, rz + out], k: k > 0.95 ? dark : c }; };
  const under = c.clone().multiplyScalar(0.3), low = (v: Corner): Corner => ({ ...v, p: [v.p[0], v.p[1] - 0.004, v.p[2]] });
  for (let i = 0; i < M; i++) for (let k = 0; k < 3; k++) { const a = peak(i, k / 3), b = peak(i + 1, k / 3), d = peak(i + 1, (k + 1) / 3), e = peak(i, (k + 1) / 3); tri(a, e, d); tri(a, d, b); tri(low(a), low(d), low(e), under); tri(low(a), low(b), low(d), under); if (k === 2) { tri(e, low(e), low(d), dark); tri(e, low(d), d, dark); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  P.length = 0; const n = g.attributes.normal, q = g.attributes.position; for (let i = 0; i < N * (R * 6 - 3); i++) { const v = new THREE.Vector3((q.getX(i) - CAP.c[0]) / CAP.r[0] ** 2, (q.getY(i) - CAP.c[1]) / CAP.r[1] ** 2, (q.getZ(i) - CAP.c[2]) / CAP.r[2] ** 2).normalize(); n.setXYZ(i, v.x, v.y, v.z); } // smooth crown
  return g;
}
/** A headscarf: a hood around the face, close over the forehead. The hair and the back of the head are pulled in under it, to 0.90 of the same ellipsoid, so the hood must nowhere be flatter than that. */
const HOOD = { c: [0, 0.070, 0.002], r: [0.100, 0.128, 0.128] };
function kerchief(hex: THREE.ColorRepresentation) {
  const N = 40, R = 12, SIDE = 0.3, P = [], C = [], I = [], a = new THREE.Color(hex), k = new THREE.Color();
  for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) { // j: 0 the edge around the face, R the back of the head
    const p = i / N * Math.PI * 2, t = j / R, x = Math.sin(p), y = Math.cos(p), open = 0.74 - 0.13 * Math.max(0, y), fold = 1 + 0.016 * Math.sin(p * 7 + t * 5) * Math.sin(Math.min(1, t * 2) * Math.PI / 2) * (1 - t);
    const z0 = 0.082 + 0.038 * Math.max(0, y) + 0.016 * Math.max(0, -y) - 0.014 * Math.abs(x), back = HOOD.c[2] - HOOD.r[2], z3 = z0 + (back - z0) * SIDE ** 1.15;
    const s = Math.max(0, t - SIDE) / (1 - SIDE) * Math.PI / 2, z = t < SIDE ? z0 + (back - z0) * t ** 1.15 : z3 + (back - z3) * Math.sin(s), u = Math.min(0, (z - HOOD.c[2]) / HOOD.r[2]);
    const wide = t < SIDE ? open + (1 - open) * Math.sin(t / SIDE * Math.PI / 2) : Math.sqrt(Math.max(0, 1 - u * u));
    P.push(HOOD.c[0] + x * HOOD.r[0] * wide * fold, HOOD.c[1] + y * HOOD.r[1] * wide * fold, z);
    k.copy(a).multiplyScalar(j === 0 ? 0.7 : 0.86 + 0.14 * Math.sin(p * 7 + t * 5)); C.push(k.r, k.g, k.b);
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; I.push(q, q + 1, q + N + 2, q, q + N + 2, q + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed();
}
/** slim: a woman's face is narrower and flatter, so the frame is smaller and sits closer. */
function glasses(slim: boolean) {
  const parts: THREE.BufferGeometry[] = [], put = (g: THREE.BufferGeometry, x: number, y: number, z: number) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const k = new THREE.Color(0x14110f), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([k.r, k.g, k.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g.translate(x, y, z)); };
  for (const s of [-1, 1]) { put(new THREE.TorusGeometry(0.021, 0.0018, 4, 16).scale(1.12, 0.86, 1).rotateY(s * 0.16), s * 0.032, 0.082, 0.127); put(new THREE.BoxGeometry(0.0025, 0.004, 0.125).rotateY(s * -0.09), s * 0.066, 0.085, 0.060); }
  put(new THREE.BoxGeometry(0.018, 0.003, 0.003), 0, 0.086, 0.130); const g = mergeGeometries(parts); return slim ? g.translate(0, -.083, 0).scale(.93, .92, .965).translate(0, .080, 0) : g;
}
export function headgear(look: Look, slim: boolean) {
  const parts: THREE.BufferGeometry[] = []; if (look.cap !== undefined) parts.push(cap(look.cap)); if (look.kerchief) parts.push(kerchief(0x34544c)); if (look.glasses) parts.push(glasses(slim)); return parts.length ? (parts.length > 1 ? mergeGeometries(parts) : parts[0]) : null;
}

// ---- textures ------------------------------------------------------------------
let beard: THREE.Texture | null = null;
export function beardMap() { // drawn in body.ts
  if (beard) return beard; beard = new THREE.Texture(); beard.flipY = false; beard.anisotropy = 4;
  loadBeard().then(({ image }) => { beard!.image = image; beard!.needsUpdate = true; }).catch(() => {});
  return beard;
}
let words: THREE.CanvasTexture<HTMLCanvasElement> | null = null;
const lettering = () => { // neutral words for the back of the vest
  if (words) return words; const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const g = cv.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#fff'; g.font = '800 56px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HELFER', 128, 34, 240); g.fillText('FUNK', 128, 98, 240); g.font = '800 40px Arial,sans-serif'; g.fillText('ERSTE HILFE', 128, 162, 188);
  words = new THREE.CanvasTexture(cv); words.anisotropy = 4; return words;
};

// ---- shader --------------------------------------------------------------------
const f = (v: number) => v.toFixed(4), vec = (a: number[]) => `vec3(${a.map(f).join(', ')})`;
/** Uniforms of one person. head: header of the model, joint: rest position of the head joint. */
export function lookUniforms(look: Look, { tint, room, head, joint, shoulder, retroCloth, lamps }: { tint?: number[] | null; room?: Rgb | null; head: BodyHead; joint: number[]; shoulder: number; retroCloth: boolean; lamps?: Lamps }) {
  const rgb = (h?: number) => new THREE.Color(h ?? 0);
  return {
    uShow: { value: 1 }, uMood: { value: 0 }, uTint: { value: new THREE.Vector3(...(tint ?? [1, 1, 1])) }, uDye: { value: new THREE.Vector3(...(look.dye ?? [0, 0, 0])) }, uRoom: { value: new THREE.Vector3(...(room ?? [0, 0, 0])) }, uJoint: { value: new THREE.Vector3(...joint) }, uBody: { value: new THREE.Vector2(head.pelvisY, shoulder) },
    uVest: { value: rgb(look.vest) }, uKind: { value: new THREE.Vector4(look.vest ? 1 : 0, look.word === '' ? 9 : Math.max(0, ['HELFER', 'FUNK', 'ERSTE HILFE'].indexOf(look.word!)), look.cap !== undefined ? 1 : look.kerchief ? 2 : 0, retroCloth ? 1 : 0) }, uBeard: { value: new THREE.Vector2(look.beard ?? 0, look.tache ?? 0) }, uBeardCol: { value: rgb(look.beardCol) }, uCoat: { value: new THREE.Vector4(...rgb(look.coat).toArray(), look.coat === undefined ? 0 : look.quilt) }, uHair: { value: new THREE.Vector4(...rgb(look.hair).toArray(), look.hair === undefined ? 0 : 1) },
    uBeardMap: { value: look.beard || look.tache ? beardMap() : lettering() }, uWords: { value: lettering() }, uLamps: lamps?.lampLight ?? { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, -999, 0, 0)) }, uLampCol: lamps?.lampColor ?? { value: Array.from({ length: 5 }, () => new THREE.Color(0)) },
  };
}
const SOFT = 'float lit = max(1e-4, dot(outgoingLight, LW) / max(0.02, dot(diffuseColor.rgb, LW))); float over = max(0.0, lit - 0.4); outgoingLight *= (min(lit, 0.4) + over / (1.0 + over * 1.6)) / lit;';
/** The same soft light for what people wear on the head and hold, or a headscarf glows in the light of the head torch. */
export const softLight = (s: THREE.WebGLProgramParametersWithUniforms) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `const vec3 LW = vec3(0.3, 0.59, 0.11); ${SOFT}\n#include <opaque_fragment>`); };
export function dressShader(s: THREE.WebGLProgramParametersWithUniforms, uniforms: ReturnType<typeof lookUniforms>) {
  Object.assign(s.uniforms, uniforms);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 aArm; uniform vec4 uCoat; uniform vec4 uKind; uniform vec3 uJoint; uniform vec2 uBeard, uBody; uniform float uMood; varying vec3 vBind, vSpot; varying vec2 vSleeve;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
 vBind = position; vSleeve = aArm;
 if (uCoat.a > 0.1 && uv.y > 0.5) { float up = position.y - uBody.x; transformed += normal * mix(0.004, 0.012, smoothstep(0.6, 1.0, uCoat.a)) * smoothstep(-0.16, -0.10, up) * (1.0 - aArm.y); }
 if (uKind.x > 0.5) { float up = position.y - uBody.x; transformed.xz += normalize(vec2(position.x * 0.8, position.z + 0.02) + 1e-4) * 0.013 * smoothstep(-0.115, -0.095, up) * smoothstep(0.62, 0.5, up) * smoothstep(0.85, 0.7, aArm.x) * smoothstep(0.045, 0.0, abs(position.x) - uBody.y); }
 vec3 onHead = position - uJoint;
 if (uMood > 0.0 && uv.y < 0.3 && uv.x < 0.5 && onHead.z > 0.05) { // a small smile: the corners of the mouth go up and out, the cheeks follow. All heads share one layout
  float side = abs(onHead.x), mouth = smoothstep(0.004, 0.027, side) * exp(-dot(vec2(side - 0.029, onHead.y - 0.024) / vec2(0.016, 0.011), vec2(side - 0.029, onHead.y - 0.024) / vec2(0.016, 0.011))), cheek = exp(-dot(vec2(side - 0.040, onHead.y - 0.052) / vec2(0.018, 0.015), vec2(side - 0.040, onHead.y - 0.052) / vec2(0.018, 0.015)));
  transformed += uMood * (mouth * vec3(sign(onHead.x) * 0.0040, 0.0062, -0.0016) + cheek * vec3(0.0, 0.0022, 0.0026));
 }
 if (uKind.z > 1.5 && uv.y < 0.5) { vec3 e = (onHead - ${vec(HOOD.c)}) / ${vec(HOOD.r)}; float l = length(e); if (l > 0.90 && onHead.y > -0.06 && (onHead.z < 0.075 || onHead.y > 0.165)) transformed = uJoint + ${vec(HOOD.c)} + e / l * 0.90 * ${vec(HOOD.r)}; }
 else if (uKind.z > 0.5 && onHead.y > 0.05 && uv.y < 0.5) { vec3 e = (onHead - ${vec(CAP.c)}) / ${vec(CAP.r)}; float rim = mix(${f(CAP.back)}, ${f(CAP.front)}, clamp(e.z * 0.5 + 0.5, 0.0, 1.0)); float l = length(e); if (l > 0.93 && onHead.y > rim - 0.004) transformed = uJoint + ${vec(CAP.c)} + e / l * 0.93 * ${vec(CAP.r)}; }
 if (uBeard.x > 0.6 && uv.y < 0.5) { vec3 c = onHead - vec3(0.0, -0.012, 0.02); transformed += normalize(c) * 0.011 * uBeard.x * smoothstep(0.045, -0.02, c.y) * smoothstep(-0.075, -0.04, c.y) * smoothstep(0.0, 0.05, c.z); }`)
    .replace('#include <project_vertex>', '#include <project_vertex>\n vSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform vec3 uTint, uDye, uRoom, uVest, uBeardCol, uJoint; uniform vec4 uKind, uHair, uCoat, uLamps[5]; uniform vec3 uLampCol[5]; uniform vec2 uBeard, uBody; uniform sampler2D uBeardMap, uWords; varying vec3 vBind, vSpot; varying vec2 vSleeve; uniform float uShow; float shine = 0.0, quilt = 0.0;
vec3 bumped(vec3 n, vec3 p, float h) { vec3 a = dFdx(p), b = dFdy(p), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g); }`)
    .replace('#include <map_fragment>', `#include <map_fragment>
 if (uShow < 1.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= uShow) discard; // whoever comes late appears softly
 const vec3 LW = vec3(0.3, 0.59, 0.11); bool cloth = vMapUv.y > 0.5; float vArm = vSleeve.x; float own = dot(diffuseColor.rgb, LW);
 if (cloth) {
  if (diffuseColor.a > 0.9) diffuseColor.rgb *= uTint;
  if (uDye.x > 0.0 && diffuseColor.a > 0.9) diffuseColor.rgb = mix(diffuseColor.rgb, uDye * (own * 1.1 + 0.25 * diffuseColor.b), smoothstep(0.35, 0.6, (diffuseColor.r - diffuseColor.b) / (diffuseColor.r + 0.004)));
  if (uKind.w > 0.5 && own > 0.35) shine = smoothstep(0.30, 0.16, (max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / own) * smoothstep(0.35, 0.5, own) * step(vSleeve.y, 0.97);
  float up = vBind.y - uBody.x, ax = abs(vBind.x);
  if (uCoat.a > 0.1 && vSleeve.y < 0.72 && up > -0.13) {
   float along = mix(up, dot(vec2(ax - uBody.y, uBody.x + 0.533 - vBind.y), vec2(0.72, 0.69)), step(0.5, vArm)), fold = clamp(own / max(0.004, dot(texture2D(map, vMapUv, 5.0).rgb, LW)), 0.6, 1.3), zip = step(vArm, 0.3) * step(0.0, vBind.z) * step(ax, 0.0055);
   if (uCoat.a > 0.8) { quilt = abs(sin(along * 54.0)); quilt = sqrt(quilt); } diffuseColor.rgb = uCoat.rgb * (uCoat.a > 0.8 ? 0.55 + 0.45 * smoothstep(0.0, 0.55, quilt) : mix(0.75, 1.0, fold)) * (1.0 - 0.55 * zip) * (uCoat.a < 0.4 ? 0.9 + 0.2 * fract(sin(dot(floor(vBind.xy * 420.0), vec2(12.9, 78.2))) * 43758.5) : 1.0);
   if (up < -0.118) diffuseColor.rgb *= 0.55;
  }
  if (uKind.x > 0.5 && vArm < 0.8 && ax < uBody.y + 0.012 && up > -0.10) {
   float open = max(0.007, (up - 0.36) * 0.62), front = step(0.0, vBind.z + 0.02);
   if (front < 0.5 || ax > open) {
    float fold = clamp(own / max(0.004, dot(texture2D(map, vMapUv, 5.0).rgb, LW)), 0.55, 1.35), edge = max(max(smoothstep(uBody.y + 0.001, uBody.y + 0.003, ax), step(up, -0.088)), front * step(ax, open + 0.010));
    float band = max(step(abs(up - 0.055), 0.027), max(step(abs(up - 0.245), 0.027), step(abs(ax - 0.108), 0.024) * step(0.245, up)));
    vec3 c = uVest * mix(0.82, 1.0, fold);
    if (front < 0.5 && band < 0.5) { vec2 w = vec2(0.5 - vBind.x / 0.30, (up - 0.108) / 0.09); if (all(greaterThan(w, vec2(0.0))) && all(lessThan(w, vec2(1.0)))) c = mix(c, vec3(0.012, 0.014, 0.018), texture2D(uWords, vec2(w.x, (w.y + 2.0 - uKind.y) / 3.0)).r); }
    float weave = 0.93 + 0.07 * step(0.5, fract((vBind.x + vBind.y) * 160.0)); c = mix(c, vec3(0.50, 0.52, 0.53) * fold * weave, band); shine = band * weave * (1.0 - edge); quilt *= 0.4; diffuseColor.rgb = mix(c, uVest * 0.18, edge);
   }
  }
 } else {
  vec2 q = (vMapUv - vec2(0.25, 0.17)) / vec2(0.088, 0.105); float card = step(0.5, vMapUv.x) * step(vMapUv.y, 0.42);
  if (uHair.a > 0.5 && (vMapUv.y < 0.30 || vMapUv.x > 0.19)) { float h = max(card, smoothstep(0.85, 1.05, length(q)) * smoothstep(0.17, 0.07, own)); diffuseColor.rgb = mix(diffuseColor.rgb, uHair.rgb * clamp(own / 0.045, 0.3, 2.2), h); }
  vec2 b = (vMapUv - 0.125) / vec2(0.25, 0.1875);
  if (uBeard.x + uBeard.y > 0.0 && all(greaterThan(b, vec2(0.0))) && all(lessThan(b, vec2(1.0)))) { vec3 t = texture2D(uBeardMap, b).rgb; float a = max(smoothstep(0.9 - uBeard.x, 2.0 - uBeard.x, t.g * 1.75) * min(0.94, uBeard.x + 0.12), min(1.0, t.b * 1.7) * uBeard.y); diffuseColor.rgb = mix(diffuseColor.rgb, uBeardCol * (0.35 + 2.2 * min(t.r, 0.42)), a); }
 }`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (quilt > 0.0 && shine == 0.0) normal = bumped(normal, -vViewPosition, quilt * 0.010);')
    // Head torch and flood light sit close to people: compress the received light (not the colour) so faces keep their detail.
    .replace('#include <opaque_fragment>', `${SOFT}
 if (uRoom.x > 0.0) { vec3 up = viewMatrix[1].xyz, N = normalize(normal); outgoingLight = diffuseColor.rgb * uRoom * (0.62 + 0.42 * dot(N, up) + 0.18 * max(N.z, 0.0)); }
 else {
  outgoingLight *= mix(0.55, 1.0, smoothstep(0.0, 0.42, vBind.y)); // little light reaches the ground between the legs
  vec3 N = normalize(normal), V = normalize(vViewPosition), rim = vec3(0.0); float edge = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  for (int i = 0; i < 5; i++) { vec3 d = uLamps[i].xyz - vSpot; float r = length(d) / max(0.1, uLamps[i].w); if (r < 1.0) { vec3 l = (viewMatrix * vec4(normalize(d), 0.0)).xyz; rim += uLampCol[i] * (1.0 - r) * (1.0 - r) * smoothstep(-0.25, 0.7, dot(N, l)); } }
  outgoingLight += rim * edge * (0.10 + diffuseColor.rgb * 0.9);
  if (uKind.x > 0.5 && vSleeve.x < 0.5) outgoingLight *= 1.18; // the dye turns the blue of the night into colour
 }
#if ( NUM_SPOT_LIGHTS > 0 )
 if (shine > 0.0) { vec3 back = vec3(0.0);
 #pragma unroll_loop_start
 for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) { spotLight = spotLights[ i ]; getSpotLightInfo( spotLight, geometryPosition, directLight ); back += directLight.color * pow( max( dot( directLight.direction, geometryViewDir ), 0.0 ), 9.0 ); }
 #pragma unroll_loop_end
 outgoingLight += shine * vec3(0.92, 0.97, 1.0) * back * 0.34 / (1.0 + 0.42 * dot(back, LW)); } // glass beads send the light back to where it came from
#endif
#include <opaque_fragment>`);
}
