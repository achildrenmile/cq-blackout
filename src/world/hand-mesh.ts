import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Season } from '../core/events.ts';
import type { DeviceId } from '../radio/operators.ts';
import { climate } from '../core/climate.ts';
import { DEVICES, KEYBOARD, KEYPAD, wearsOf, type Device, type Wear } from './devices.ts';
// The shapes of the four devices, of the hand that holds each of them, and of the sleeve, for the worker of crew.ts.
type Look = { sleeve?: string; quilt?: boolean };
/** Darker or lighter by place on a limb (t along, a around) or on a part (x, y, z). */
type Shade = (x: number, y: number, z: number) => number;
/** [x, y, z, radius] */
type Joint = [number, number, number, number];
type Limb = { side?: number; step?: number; shade?: (t: number, a: number) => number; flat?: number; cut?: number; c2?: THREE.ColorRepresentation; thin?: number };
/** Corners, or width and height of a rectangle. */
type Outline = number[] | number[][];
type Grip = { fingers: [number, number, number][]; thumb?: Joint[] };
export type Shape = { position: Float32Array<ArrayBuffer>; normal: Float32Array<ArrayBuffer>; color: Float32Array<ArrayBuffer> };
type Held = { hand: Shape; thumb: Shape | null };
const SEASON: Record<Season, Look> = { winter: { sleeve: '#1d2b45', quilt: true }, autumn: { sleeve: '#39422f' }, spring: { sleeve: '#2f4a56' }, summer: {} }, SKIN = '#c08a6b', NAIL = '#cf9f88';
// full: thin knitted gloves whose light tips work on keys and screens; half: wool without fingertips
const WEAR: Record<Wear, { c: string; cuff?: string; tip?: string; k: number }> = { full: { c: '#4a525c', cuff: '#5c6672', tip: '#98a0a6', k: 1.14 }, half: { c: '#46545a', cuff: '#56666c', k: 1.13 }, bare: { c: SKIN, k: 1 } };
const paint = (g: THREE.BufferGeometry, hex: THREE.ColorRepresentation, shade?: Shade) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const c = new THREE.Color(hex), p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1; a.set([c.r * k, c.g * k, c.b * k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const V = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]), box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, r = .003, seg = 1) => paint((seg ? new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w * .45, h * .45, d * .45)) : new THREE.BoxGeometry(w, h, d)).translate(x, y, z), c);
const rod = (r0: number, r1: number, h: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, n = 12) => paint(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c);
/** Round, tapering limb along points [x, y, z, radius], closed at the end. From `cut` (0 to 1) on it has the colour `c2` and `thin` of its radius: the finger that looks out of a glove. */
function limb(pts: Joint[], c: THREE.ColorRepresentation, { side = 9, step = 10, shade, flat = 1, cut = 2, c2 = c, thin = 1 }: Limb = {}) {
  const line = new THREE.CatmullRomCurve3(pts.map(V)), rad = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[3], 0, 0))), P: number[] = [], N: number[] = [], K: number[] = [], I: number[] = [], T: THREE.Vector3[] = [], NN: THREE.Vector3[] = [], B: THREE.Vector3[] = [], F = { tangents: T, normals: NN, binormals: B }, q = new THREE.Vector3(), d = new THREE.Vector3(), col1 = new THREE.Color(c), col2 = new THREE.Color(c2); let last = V(pts[0]);
  const span = V(pts.at(-1)!).sub(last), ref = Math.abs(span.y) > Math.abs(span.x) ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0); // the same frame for every limb, so sleeve and wrist fit each other
  for (let i = 0; i <= step; i++) { const t = line.getTangent(i / step), n = ref.clone().addScaledVector(t, -t.dot(ref)).normalize(); T.push(t); NN.push(n); B.push(t.clone().cross(n)); }
  const ring = (at: THREE.Vector3Like, r: number, i: number, end: number) => { const over = i / step > cut, col = over ? col2 : col1; if (over) r *= thin; for (let k = 0; k < side; k++) { const a = k / side * Math.PI * 2; d.copy(F.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a) * flat); q.copy(at).addScaledVector(d, r); P.push(q.x, q.y, q.z); d.addScaledVector(F.tangents[i], end).normalize(); N.push(d.x, d.y, d.z); const s = shade ? shade(i / step, a) : 1; K.push(col.r * s, col.g * s, col.b * s); } };
  for (let i = 0; i <= step; i++) { last = line.getPoint(i / step); ring(last, rad.getPoint(i / step).x, i, 0); }
  const r = pts.at(-1)![3]; for (const [o, k, e] of [[.5, .87, .6], [.85, .53, 1.6], [1, .02, 9]]) ring(last.clone().addScaledVector(F.tangents[step], r * o), r * k, step, e);
  for (let i = 0; i < step + 3; i++) for (let k = 0; k < side; k++) { const a = i * side + k, b = i * side + (k + 1) % side; I.push(a, b, a + side, b, b + side, a + side); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g.toNonIndexed();
}
const V2 = (x: number, y: number) => new THREE.Vector2(x, y);
/** A case: outline [[x, y], …] (or [w, h]) with round corners `r`, `d` deep, soft edges `b`, its middle at x, y, z. */
function slab(pts: Outline, d: number, x: number, y: number, z: number, c: string, { r = .004, b = .0018, seg = 2, shade }: { r?: number; b?: number; seg?: number; shade?: Shade } = {}) {
  if (typeof pts[0] === 'number') { const [w, h] = pts as number[]; pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; } const s = new THREE.Shape(), n = pts.length;
  (pts as number[][]).forEach((p, i, pts) => { const q = V2(p[0], p[1]), to = (o: number[]) => { const v = V2(o[0], o[1]).sub(q); return v.setLength(Math.min(r, v.length() * .45)).add(q); }, a = to(pts[(i + n - 1) % n]), e = to(pts[(i + 1) % n]); if (i) s.lineTo(a.x, a.y); else s.moveTo(a.x, a.y); s.quadraticCurveTo(q.x, q.y, e.x, e.y); }); s.closePath();
  return paint(toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 4 }), .75).translate(x, y, z - d / 2 + b), c, shade);
}
/** Antenna, knob or anything else turned round an upright axis: [radius, height], from the bottom up. */
const turned = (pts: number[][], x: number, y: number, z: number, c: string, n = 14, shade?: Shade) => paint(toCreasedNormals(new THREE.LatheGeometry(pts.map((p) => V2(p[0], p[1])), n).toNonIndexed(), .7).translate(x, y, z), c, shade);
const ribs = (x: number, y: number, z: number, n: number, r = .0002) => (px: number, py: number, pz: number) => 1 - .4 * Math.max(0, Math.sin((Math.atan2(pz - z, px - x)) * n)); // the grip of a knob
const INK = '#0e1012', key = (w: number, h: number, x: number, y: number, z: number, c: string, d = .003, r = .0014) => slab([w, h], d, x, y, z, c, { r, b: .0006, seg: 1 });
const screenOf = (d: Device, c: string, edge = .0026, r = .0022) => slab([d.screen.w + edge * 2, d.screen.h + edge * 2], .003, d.screen.x, d.screen.y, d.screen.z - .0019, c, { r, b: .0008, seg: 1 });
const slots = (n: number, w: (i: number) => number, x: number, y: number, z: number, step = .0042, c = INK) => Array.from({ length: n }, (_, i) => slab([w(i), .0017], .0016, x, y - i * step, z, c, { r: .0008, b: .0003, seg: 1 }));

const BUILD: Record<DeviceId, (d: Device) => THREE.BufferGeometry[]> = {
  pmr(d) { // the small licence-free set: yellow shell, black face, stub antenna that belongs to the case
    const Y = '#d9971a', K = '#1d2022', top = d.y + d.h / 2, low = d.y - d.h / 2, p: THREE.BufferGeometry[] = [];
    p.push(slab([[-.0235, low], [.0235, low], [.0262, -.012], [.028, .020], [.028, top - .004], [.021, top], [-.021, top], [-.028, top - .004], [-.028, .020], [-.0262, -.012]], .030, 0, 0, 0, Y, { r: .006, b: .0050, seg: 3 }));
    p.push(slab([[-.0185, low + .007], [.0185, low + .007], [.0212, -.008], [.0225, .040], [.0165, .0468], [-.0165, .0468], [-.0225, .040], [-.0212, -.008]], .004, 0, 0, .0142, K, { r: .004, b: .0011 }));
    p.push(screenOf(d, '#0b0d0e'), ...slots(6, (i: number) => .024 - Math.abs(i - 2) * .0022, 0, -.0060, .0160));
    for (const [x, w] of [[-.0130, .0095], [0, .0115], [.0130, .0095]]) p.push(key(w, .0085, x, .0085, .0168, Y));
    p.push(turned([[.0092, -.004], [.0092, .008], [.0076, .013], [.0068, .040], [.0060, .046], [.0036, .0495], [0, .0505]], -.0165, top - .003, -.001, K)); // antenna, 5 cm
    p.push(turned([[.0072, 0], [.0072, .009], [.0062, .0105], [0, .0105]], .0135, top - .001, -.001, K, 20, ribs(.0135, 0, -.001, 12)));
    p.push(slab([.005, .026], .015, -.0282, .0190, 0, K, { r: .002, b: .0014 }), slab([.030, .003], .012, 0, low + .0005, -.001, K, { r: .001, b: .0006 })); // talk key, cover of the charging contacts
    return p;
  },
  mesh(d) { // text device: colour screen, ball, keyboard, short LoRa antenna
    const C = '#46706f', K = '#1b2123', top = d.y + d.h / 2, p: THREE.BufferGeometry[] = [];
    p.push(slab([d.w, d.h], .020, 0, d.y, 0, C, { r: .011, b: .0042, seg: 3 }), slab([.0665, .1085], .0024, 0, d.y, .0094, K, { r: .008, b: .0007, seg: 1 }));
    p.push(slab([.0606, .0462], .0010, 0, d.screen.y, .0101, '#050607', { r: .0018, b: .0003, seg: 1 }));
    p.push(slab([.0640, .0305], .0012, 0, -.0232, .0106, '#0b0e0f', { r: .002, b: .0004, seg: 1 }));
    for (const [t, x, y] of KEYBOARD.rows) p.push(key(KEYBOARD.w, KEYBOARD.h, x, y, .0113, t.length > 1 || '←↵?'.includes(t) ? '#4d7072' : '#66747a', .0024, .0011));
    p.push(key(.0240, .0046, 0, -.0350, .0113, '#66747a', .0024, .0011), key(.0090, .0046, -.0205, -.0350, .0113, '#4d7072', .0024, .0011), key(.0090, .0046, .0205, -.0350, .0113, '#4d7072', .0024, .0011));
    p.push(turned([[.0058, 0], [.0058, .0012], [.0046, .0016], [.0042, .0008]], 0, 0, 0, '#5d686b', 20).rotateX(Math.PI / 2).translate(0, .0025, .0104), paint(new THREE.SphereGeometry(.0039, 14, 9).translate(0, .0025, .0112), '#e8e2d2'));
    for (const s of [-1, 1]) p.push(key(.0125, .0034, s * .0185, .0025, .0106, '#4d7072', .0018, .0012));
    p.push(turned([[.0048, -.003], [.0048, .004], [.0040, .005]], .0235, top, -.001, '#b48f4a', 8), turned([[.0056, 0], [.0056, .010], [.0046, .013], [.0042, .042], [.0030, .0455], [0, .0465]], .0235, top + .004, -.001, INK)); // socket and stub antenna, 5 cm
    p.push(slab([.004, .012], .006, .0355, .045, 0, '#1b2022', { r: .001, b: .0008 }));
    return p;
  },
  cb(d) { // the big one: ribbed dark shell, metal frame round the display, two knobs, 25 cm antenna
    const C = '#525b53', K = '#252a27', top = d.y + d.h / 2, low = d.y - d.h / 2, p: THREE.BufferGeometry[] = [];
    p.push(slab([[-.032, low], [.032, low], [.032, .034], [.035, .040], [.035, top - .003], [.032, top], [-.032, top], [-.035, top - .003], [-.035, .040], [-.032, .034]], .032, 0, 0, 0, C, { r: .0045, b: .0038, seg: 2 }));
    p.push(slab([.0600, .0440], .003, 0, .0590, .0155, K, { r: .003, b: .0010 }), screenOf(d, '#9aa09c', .0030), slab([.0445, .0250], .0016, 0, d.screen.y, .0177, '#0a0c0b', { r: .0014, b: .0004, seg: 1 }));
    for (const x of [-.0195, -.0065, .0065, .0195]) p.push(key(.0110, .0072, x, .0345, .0176, x === -.0065 ? '#c0501f' : '#6a736d', .0036));
    p.push(slab([.0500, .0610], .0028, 0, -.0070, .0155, K, { r: .005, b: .0010 }), ...slots(9, () => .036, 0, .0145, .0168, .0052));
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) p.push(slab([.0016, .0040], .022, s * .0322, -.040 + i * .0088, 0, K, { r: .0006, b: .0005, seg: 1 })); // ribs for the grip
    p.push(slab([.0050, .0340], .017, -.0338, .0160, 0, '#c4551d', { r: .002, b: .0015 }));
    p.push(turned([[.0078, 0], [.0078, .004], [.0066, .0045], [.0066, .0105]], -.0215, top - .001, -.001, '#a9aca6', 16), turned([[.0074, .0090], [.0074, .034], [.0058, .042], [.0052, .060], [.0034, .064], [.0030, .200], [.0024, .246], [.0040, .2475], [.0040, .2535], [.0026, .2555], [0, .256]], -.0215, top - .001, -.001, INK)); // socket, loading coil, whip with a cap
    for (const x of [.0040, .0225]) p.push(turned([[.0070, 0], [.0070, .010], [.0060, .0118], [0, .0118]], x, top - .001, -.001, '#1b1e1c', 20, ribs(x, 0, -.001, 10)), box(.0014, .0050, .0014, x, top + .0075, .0061, '#e8e4d8', 0, 0));
    p.push(slab([.0560, .0560], .0030, 0, low + .031, -.0165, K, { r: .003, b: .001 }));
    return p;
  },
  ham(d) { // the amateur set: black, keypad, one large knob, 17 cm antenna
    const K = '#17191c', G = '#33383f', top = d.y + d.h / 2, low = d.y - d.h / 2, p: THREE.BufferGeometry[] = [];
    p.push(slab([[-.0225, low], [.0225, low], [.0240, -.023], [.0240, .015], [.02625, .023], [.02625, top - .006], [.0215, top], [-.0215, top], [-.02625, top - .006], [-.02625, .023], [-.0240, .015], [-.0240, -.023]], .031, 0, 0, 0, G, { r: .0035, b: .0036, seg: 2 }));
    p.push(slab([[-.0215, .019], [.0215, .019], [.0225, .0485], [.0180, .0525], [-.0180, .0525], [-.0225, .0485]], .003, 0, 0, .0148, K, { r: .003, b: .0009 }), screenOf(d, '#08090b', .0022));
    p.push(slab([.0445, .0350], .0022, 0, -.0106, .0151, K, { r: .0025, b: .0007, seg: 1 }));
    for (const [t, x, y] of KEYPAD) p.push(key(.0088, .0060, x, y, .0165, 'ABCD'.includes(t) ? '#3a62a0' : '#565e69', .0028, .0018));
    for (let i = 0; i < 3; i++) p.push(slab([.014 - i * .002, .0014], .0014, 0, -.0325 - i * .0030, .0156, INK, { r: .0006, b: .0002, seg: 1 }));
    p.push(turned([[.0062, 0], [.0062, .005], [.0056, .006]], -.0150, top - .001, -.002, '#3f6fb0', 18), turned([[.0060, .0055], [.0060, .022], [.0050, .026], [.0043, .120], [.0036, .163], [.0022, .1675], [0, .168]], -.0150, top - .001, -.002, INK)); // blue ring, antenna
    p.push(turned([[.0088, 0], [.0088, .003], [.0080, .0036], [.0080, .0150], [.0070, .0165], [0, .0165]], .0125, top - .001, -.002, '#101214', 24, ribs(.0125, 0, -.002, 14)), box(.0016, .0060, .0014, .0125, top + .009, .0062, '#d7dee6', 0, 0));
    p.push(slab([.0045, .0300], .016, -.0262, .0250, 0, '#0f1113', { r: .0018, b: .0013 }), slab([.0040, .0085], .010, -.0245, .0030, 0, '#3a4048', { r: .0012, b: .0008 }), slab([.0460, .0600], .0030, 0, low + .034, -.0160, K, { r: .003, b: .001 }));
    return p;
  },
};

// How each device lies in the hand. Fingers: height, radius, how far the tip reaches in from the left edge. Thumb: points on the right side, the tip on the front or over the keys.
const GRIP: Record<DeviceId, Grip> = {
  pmr: { fingers: [[.0170, .0083, .0065], [.0010, .0086, .0140], [-.0170, .0083, .0155], [-.0335, .0073, .0120]] },
  ham: { fingers: [[.0190, .0082, .0040], [.0010, .0086, .0060], [-.0170, .0084, .0065], [-.0340, .0074, .0060]], thumb: [[.016, -.058, -.028, .0165], [.0320, -.046, -.018, .0140], [.0375, -.028, -.002, .0108], [.0345, -.010, .013, .0096], [.0285, .001, .0225, .0083]] },
  cb: { fingers: [[.0190, .0084, .0110], [.0000, .0088, .0165], [-.0190, .0086, .0180], [-.0365, .0076, .0140]] },
  mesh: { fingers: [[.0040, .0078, -.0010], [-.0125, .0082, .0002], [-.0285, .0080, .0000], [-.0430, .0070, -.0010]], thumb: [[.012, -.068, -.034, .0175], [.0350, -.067, -.018, .0150], [.0465, -.054, .0040, .0118], [.0400, -.0375, .0205, .0100], [.0240, -.0265, .0262, .0083]] },
};
/** -> { hand, thumb }: lists of parts. The thumb is apart, over the keyboard it types. */
function hand(id: DeviceId, wear: Wear) {
  const s = SEASON[climate.season], { c, cuff, tip, k: f } = WEAR[wear], g = GRIP[id], d = DEVICES[id], knitted = wear !== 'bare', open = wear !== 'full', parts: THREE.BufferGeometry[] = [], L = -d.w / 2, front = d.front - .0174, back = .019 - d.back, wide = d.w / .058;
  const knit = (from: number) => (t: number, a: number) => (knitted && t < from ? .82 + .18 * Math.abs(Math.sin(a * 5)) * (.8 + .2 * Math.sin(t * 60)) : 1) * (.86 + .14 * Math.min(1, Math.abs(Math.sin(t * Math.PI * 1.5 + .4)) * 2.2)); // joints a little darker
  const cover = (cut: number) => (wear === 'half' ? { cut, c2: SKIN, thin: 1 / f, step: 16, shade: knit(cut) } : tip ? { cut: .84, c2: tip, step: 16, shade: knit(1) } : { shade: knit(0) });
  // Four fingers come round the left edge and rest on the front; the first one lies on the talk key
  g.fingers.forEach(([y, r, reach], i) => {
    r *= f; const out = L - .0035 - r * .92, end = L + reach, z = front; parts.push(limb([[.006, y - .012, -.034 + back, r * 1.2], [-.020 * wide, y - .004, -.036 + back, r * 1.16], [out + .001, y, -.016, r * 1.08], [out, y + .001, .006 + z, r], [Math.min(out + .012, end), y, .0245 + z, r * .95], [end, y - .002, .0268 + z, r * .86]], c, i < 2 || wear === 'half' ? cover(.74) : { step: 16, shade: knit(1) }));
    if (open) { const q = wear === 'half' ? r / f : r; parts.push(paint(new THREE.SphereGeometry(1, 8, 5).scale(q * .64, q * .56, q * .16).translate(end + .0026, y - .0018, .0268 + z + q * .78), NAIL)); }
  });
  const T: Joint[] = g.thumb ?? [[.016, -.058, -.028 + back, .0165], [.034 * wide, -.040, -.018, .0140], [.0415 * wide, -.018, -.001, .0108], [.036 * wide, .002, .018 + front, .0098], [.0265 * wide, .012, .0255 + front, .0084]], thumb = [limb(T.map(([x, y, z, r]): Joint => [x, y, z, r * f]), c, { side: 12, ...cover(wear === 'half' ? .74 : .62) })];
  if (open) { const [x, y, z, r] = T.at(-1)!, [px, py] = T.at(-2)!, a = Math.atan2(y - py, x - px); thumb.push(paint(new THREE.SphereGeometry(1, 8, 5).scale(.0064, .0052, .0016).rotateZ(a).translate(x, y, z + r * .92), NAIL)); }
  // Back of the hand and wrist, then the sleeve
  const B = (pts: Joint[], k = 1) => pts.map(([x, y, z, r]): Joint => [x, y, z + back, r * k]);
  parts.push(limb(B([[.004, .020, -.036, .020], [.004, -.012, -.040, .0265], [.010, -.046, -.040, .0275], [.022, -.082, -.038, .0225], [.036, -.125, -.036, .0215]], f), c, { side: 14, step: 10, flat: 1.35 * Math.min(1.12, wide), ...(knitted ? { shade: (t: number, a: number) => .86 + .14 * Math.abs(Math.sin(a * 9)) } : {}) }));
  if (knitted) parts.push(limb(B([[.026, -.092, -.038, .0285], [.032, -.110, -.037, .030], [.037, -.126, -.036, .0285]]), cuff!, { side: 14, step: 5, flat: 1.4, shade: (t: number, a: number) => .7 + .3 * Math.abs(Math.sin(a * 8)) }));
  if (s.sleeve) parts.push(limb(B([[.034, -.112, -.036, .034], [.040, -.130, -.035, .0385], [.060, -.190, -.030, .042], [.090, -.270, -.020, .047], [.125, -.360, -.010, .052]], s.quilt ? 1.08 : .95), s.sleeve, { side: 16, step: 20, flat: 1.12, shade: (t: number) => (t < .035 ? .45 : s.quilt ? .52 + .48 * Math.sqrt(Math.abs(Math.sin(t * 19))) : .86 + .14 * Math.sin(t * 17) * Math.sin(t * 7)) }));
  else parts.push(limb(B([[.024, -.088, -.037, .0215], [.040, -.140, -.034, .0245], [.066, -.210, -.028, .031], [.105, -.320, -.014, .038]]), c, { side: 12, step: 6, flat: 1.2 }), limb(B([[.0285, -.101, -.0365, .0252], [.0335, -.116, -.0358, .0256]]), '#1a1d20', { side: 14, step: 2, flat: 1.38 })); // watch strap
  return id === 'mesh' ? { hand: parts, thumb } : { hand: [...parts, ...thumb], thumb: null };
}
function pack(parts: THREE.BufferGeometry[]): Shape;
function pack(parts: THREE.BufferGeometry[] | null): Shape | null;
function pack(parts: THREE.BufferGeometry[] | null) { if (!parts) return null; const a = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g))).attributes; return { position: a.position.array, normal: a.normal.array, color: a.color.array } as Shape; }
/** -> { bodies: { pmr, mesh, cb, ham }, hands: { full | half | bare: { pmr: { hand, thumb }, … } } }, each { position, normal, color } */
export function layHand() {
  const bodies = {} as Record<DeviceId, Shape>, hands: Partial<Record<Wear, Record<DeviceId, Held>>> = {}, ids = Object.keys(DEVICES) as DeviceId[]; for (const id of ids) bodies[id] = pack(BUILD[id](DEVICES[id]));
  for (const w of wearsOf(climate.season)) { const all = hands[w] = {} as Record<DeviceId, Held>; for (const id of ids) { const h = hand(id, w); all[id] = { hand: pack(h.hand), thumb: pack(h.thumb) }; } }
  return { bodies, hands };
}
