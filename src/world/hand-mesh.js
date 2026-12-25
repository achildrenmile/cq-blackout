import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { climate } from '../core/climate.js';
// The shape of radio, hand and sleeve, for the worker of crew.js.
const SEASON = { winter: { glove: '#4a525c', cuff: '#5c6672', sleeve: '#1d2b45', quilt: true }, autumn: { sleeve: '#39422f' }, spring: { sleeve: '#2f4a56' }, summer: {} }, SKIN = '#c08a6b';
const paint = (g, hex, shade) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const c = new THREE.Color(hex), p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1; a.set([c.r * k, c.g * k, c.b * k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const V = (a) => new THREE.Vector3(...a), box = (w, h, d, x, y, z, c, r = .003, seg = 1) => paint((seg ? new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w * .45, h * .45, d * .45)) : new THREE.BoxGeometry(w, h, d)).translate(x, y, z), c);
const rod = (r0, r1, h, x, y, z, c, n = 12) => paint(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c);
/** Round, tapering limb along points [x, y, z, radius], closed at the end. */
function limb(pts, c, { side = 9, step = 10, shade, flat = 1 } = {}) {
  const line = new THREE.CatmullRomCurve3(pts.map(V)), rad = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[3], 0, 0))), P = [], N = [], K = [], I = [], T = [], NN = [], B = [], F = { tangents: T, normals: NN, binormals: B }, q = new THREE.Vector3(), d = new THREE.Vector3(), col = new THREE.Color(c); let last = V(pts[0]);
  const span = V(pts.at(-1)).sub(last), ref = Math.abs(span.y) > Math.abs(span.x) ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0); // the same frame for every limb, so sleeve and wrist fit each other
  for (let i = 0; i <= step; i++) { const t = line.getTangent(i / step), n = ref.clone().addScaledVector(t, -t.dot(ref)).normalize(); T.push(t); NN.push(n); B.push(t.clone().cross(n)); }
  const ring = (at, r, i, end) => { for (let k = 0; k < side; k++) { const a = k / side * Math.PI * 2; d.copy(F.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a) * flat); q.copy(at).addScaledVector(d, r); P.push(q.x, q.y, q.z); d.addScaledVector(F.tangents[i], end).normalize(); N.push(d.x, d.y, d.z); const s = shade ? shade(i / step, a) : 1; K.push(col.r * s, col.g * s, col.b * s); } };
  for (let i = 0; i <= step; i++) { last = line.getPoint(i / step); ring(last, rad.getPoint(i / step).x, i, 0); }
  const r = pts.at(-1)[3]; for (const [o, k, e] of [[.5, .87, .6], [.85, .53, 1.6], [1, .02, 9]]) ring(last.clone().addScaledVector(F.tangents[step], r * o), r * k, step, e);
  for (let i = 0; i < step + 3; i++) for (let k = 0; k < side; k++) { const a = i * side + k, b = i * side + (k + 1) % side; I.push(a, b, a + side, b, b + side, a + side); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g.toNonIndexed();
}
function body() { // 58 x 112 x 32 mm, a plain radio without a maker
  const K = '#24282b', D = '#121416', p = [box(.058, .112, .030, 0, 0, 0, K, .006, 2), box(.050, .098, .004, 0, -.002, .0152, '#2d3235', .0018), box(.046, .034, .003, 0, .026, .0172, D, .0014, 1)];
  p.push(rod(.0072, .0064, .014, -.017, .056, -.002, D), rod(.0052, .0036, .118, -.017, .070, -.002, '#0d0e10', 10), rod(.0078, .0072, .013, .014, .056, -.001, '#1b1e21', 14), box(.002, .008, .002, .014, .063, .0062, '#c9ccc8', 0, 0));
  for (let i = 0; i < 6; i++) p.push(box(.030, .0016, .0016, 0, -.022 - i * .0046, .0174, D, 0, 0)); // loudspeaker
  for (let i = 0; i < 3; i++) p.push(box(.0105, .0056, .003, -.0145 + i * .0145, -.0055, .0174, ['#4a5157', '#4a5157', '#a8531f'][i], .0012, 1)); // keys
  p.push(box(.005, .030, .016, -.0305, .016, 0, '#c4551d', .0018), box(.004, .012, .012, -.0300, -.010, 0, '#3b4146', 0, 0), box(.052, .046, .008, 0, -.022, -.018, D, .003, 1)); // talk key, second key, battery
  return p;
}
function hand() {
  const s = SEASON[climate.season], g = !!s.glove, c = s.glove ?? SKIN, f = g ? 1.14 : 1, parts = [], knit = (t, a) => (g ? .82 + .18 * Math.abs(Math.sin(a * 5)) : 1) * (.86 + .14 * Math.min(1, Math.abs(Math.sin(t * Math.PI * 1.5 + .4)) * 2.2)); // joints a little darker
  // Four fingers come round the left edge and rest on the front; the first one lies on the talk key
  const F = [[.022, .0084, -.021], [.0035, .0088, -.013], [-.0155, .0086, -.010], [-.0335, .0076, -.014]];
  F.forEach(([y, r, reach], i) => { r *= f; const out = -.0325 - r * .92; parts.push(limb([[.006, y - .012, -.034, r * 1.2], [-.020, y - .004, -.036, r * 1.16], [out + .001, y, -.016, r * 1.08], [out, y + .001, .006, r], [out + .012, y, .0245, r * .95], [reach - .009, y - .002, .0268, r * .86]], c, { shade: knit })); if (!g) parts.push(paint(new THREE.SphereGeometry(1, 7, 4).scale(r * .62, r * .55, r * .16).translate(reach - .006, y - .0018, .0268 + r * .78), '#cf9f88')); });
  // Thumb along the right side, tip on the front
  parts.push(limb([[.016, -.058, -.028, .0165 * f], [.034, -.040, -.018, .0140 * f], [.0415, -.018, -.001, .0108 * f], [.036, .002, .018, .0098 * f], [.0265, .012, .0255, .0084 * f]], c, { shade: knit }));
  if (!g) parts.push(paint(new THREE.SphereGeometry(1, 7, 4).scale(.0052, .0062, .0016).rotateZ(.5).translate(.0262, .0135, .0332), '#cf9f88'));
  // Back of the hand and wrist, then the sleeve
  parts.push(limb([[.004, .020, -.036, .020 * f], [.004, -.012, -.040, .0265 * f], [.010, -.046, -.040, .0275 * f], [.022, -.082, -.038, .0225 * f], [.036, -.125, -.036, .0215 * f]], c, { side: 12, step: 8, flat: 1.35 }));
  if (g) parts.push(limb([[.026, -.092, -.038, .0285], [.032, -.110, -.037, .030], [.037, -.126, -.036, .0285]], s.cuff, { side: 14, step: 5, flat: 1.4, shade: (t, a) => .7 + .3 * Math.abs(Math.sin(a * 8)) }));
  if (s.sleeve) parts.push(limb([[.034, -.112, -.036, .034], [.040, -.130, -.035, .0385], [.060, -.190, -.030, .042], [.090, -.270, -.020, .047], [.125, -.360, -.010, .052]].map(([x, y, z, r]) => [x, y, z, r * (s.quilt ? 1.08 : .95)]), s.sleeve, { side: 14, step: 20, flat: 1.12, shade: (t) => (t < .035 ? .45 : s.quilt ? .52 + .48 * Math.sqrt(Math.abs(Math.sin(t * 19))) : .86 + .14 * Math.sin(t * 17) * Math.sin(t * 7)) }));
  else parts.push(limb([[.024, -.088, -.037, .0215], [.040, -.140, -.034, .0245], [.066, -.210, -.028, .031], [.105, -.320, -.014, .038]], c, { side: 12, step: 6, flat: 1.2 }), limb([[.0285, -.101, -.0365, .0252], [.0335, -.116, -.0358, .0256]], '#1a1d20', { side: 14, step: 2, flat: 1.38 })); // watch strap
  return parts;
}
/** -> { position, normal, color } */
export function layHand() { const a = mergeGeometries([...body(), ...hand()]).attributes; return { position: a.position.array, normal: a.normal.array, color: a.color.array }; }
