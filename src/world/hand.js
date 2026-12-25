import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { climate } from '../core/climate.js';
// The radio in the player's right hand. Drawn into the nearest hundredth of the depth range, so no wall can cut through it.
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
export function createHand(ctx, { player, site }) {
  const { camera, bus, quality } = ctx, root = new THREE.Group(), low = quality.name === 'low', inside = { value: 0 }; camera.add(root); root.visible = false; let gl = null;
  // Received light is compressed: the head torch is only half a metre away.
  const mat = new (low ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ vertexColors: true, ...(low ? {} : { roughness: .62, metalness: 0 }) });
  mat.onBeforeCompile = (s) => { s.uniforms.uInside = inside; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uInside;').replace('#include <opaque_fragment>', `const vec3 LW = vec3(.3, .59, .11); float own = max(.01, dot(diffuseColor.rgb, LW)), lit = max(1e-4, dot(outgoingLight, LW) / own), over = max(0., lit - .10); outgoingLight *= (min(lit, .10) + over / (1. + over * 1.9)) / lit; vec3 HN = normalize(normal);
    outgoingLight *= .55 + .45 * smoothstep(-.7, .6, dot(HN, normalize(vec3(-.35, .75, .55)))); outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(.95, .80, .62) * (.55 + .5 * dot(HN, vec3(-.2, .85, .3))), uInside * .85);
    outgoingLight += vec3(.05, .065, .09) * pow(1. - max(0., dot(HN, normalize(vViewPosition))), 3.);\n#include <opaque_fragment>`); };
  const near = (o, order) => { o.frustumCulled = false; o.renderOrder = order; o.onBeforeRender = (r) => { gl = r.getContext(); gl.depthRange(0, .01); }; o.onAfterRender = () => gl.depthRange(0, 1); root.add(o); return o; };
  const mesh = near(new THREE.Mesh(mergeGeometries([...body(), ...hand()]), mat), -5);
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 136; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const face = near(new THREE.Mesh(new THREE.PlaneGeometry(.040, .0283), new THREE.MeshBasicMaterial({ map: tex })), -4); face.position.set(0, .026, .0191);
  const led = near(new THREE.Mesh(new THREE.SphereGeometry(.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0x220000 })), -4); led.position.set(.021, .0485, .0166);
  let radio = {}, shown = ''; const NAME = { pmr: 'PMR', mesh: 'MESH', cb: 'CB', vhf: '2 m', uhf: '70 cm' }, SUB = { pmr: '446 MHz', mesh: '868 MHz', cb: '27 MHz', vhf: '144 MHz', uhf: '430 MHz' };
  function draw(tx) {
    const bars = Math.round((radio.quality ?? 0) * 5), key = [radio.mode, bars, tx, Math.round((radio.battery ?? 1) * 5)].join(); if (key === shown) return; shown = key;
    g.fillStyle = tx ? '#e8892f' : '#b7c66a'; g.fillRect(0, 0, 192, 136); const v = g.createLinearGradient(0, 0, 0, 136); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0004'); g.fillStyle = v; g.fillRect(0, 0, 192, 136); g.fillStyle = '#12180c';
    for (let i = 0; i < 5; i++) g[i < bars ? 'fillRect' : 'strokeRect'](12 + i * 11, 26 - i * 3.4, 7, 6 + i * 3.4); g.strokeStyle = '#12180c'; g.lineWidth = 2; g.strokeRect(144, 12, 32, 16); const b = radio.battery > 1 ? radio.battery / 100 : radio.battery ?? 1; g.fillRect(147, 15, 26 * b, 10); g.fillRect(177, 17, 4, 6);
    g.font = '800 46px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText(NAME[radio.mode] ?? 'PMR', 12, 68, 168); g.font = '700 24px system-ui,sans-serif'; g.fillText(tx ? 'SENDEN' : SUB[radio.mode] ?? '446 MHz', 13, 110, 168); tex.needsUpdate = true;
  }
  let ptt = false, up = 0, lift = 0, walk = 0, sx = 0, sy = 0, lastYaw = 0, lastPitch = 0, side = 0; const el = () => document.querySelector('.cq-ui');
  bus.on('radio:state', (s) => { radio = { ...radio, ...s }; }); bus.on('radio:ptt', ({ on }) => { ptt = on; }); bus.on('prompt', ({ text }) => { hint = !!text; }); let hint = false;
  return { root, update(dt, { active, blocked }) {
    const W = innerWidth, H = innerHeight, small = H < 480 || W < 640, touch = !!el()?.classList.contains('touch'), open = !!el()?.classList.contains('radio-open'), on = active && !blocked && W >= H && !(open && small) && !(touch && hint); // on a phone it makes room for the prompt
    up += ((on ? 1 : 0) - up) * (1 - Math.exp(-dt * (on ? 6 : 14))); root.visible = up > .02 && W >= H; if (!root.visible) { lastYaw = player.yaw; lastPitch = player.pitch; return; }
    const tx = ptt && on; lift += ((tx ? 1 : 0) - lift) * (1 - Math.exp(-dt * 9)); side += ((open ? 1 : 0) - side) * (1 - Math.exp(-dt * 8)); walk += dt * Math.min(1.6, player.speed / 2.4); inside.value = site.inside;
    let dy = player.yaw - lastYaw; dy -= Math.PI * 2 * Math.round(dy / (Math.PI * 2)); const dp = player.pitch - lastPitch; lastYaw = player.yaw; lastPitch = player.pitch; const k = 1 - Math.exp(-dt * 9), cl = (v) => Math.max(-.035, Math.min(.035, v)); sx += (cl(dy * .35) - sx) * k; sy += (cl(-dp * .3) - sy) * k;
    const s = Math.min(1, player.speed / 3), w = walk * Math.PI * 2, z = -.40, half = Math.tan(camera.fov * Math.PI / 360) * -z, asp = camera.aspect; // place it in parts of the picture, so every window size shows the same
    const px = touch ? .46 : .66 - side * .36, py = touch ? -.80 : -.70; // of half the width and height
    root.position.set(px * half * asp + sx + Math.sin(w * .5) * .006 * s - lift * .012, py * half + sy + (Math.abs(Math.sin(w * .5)) - .5) * .009 * s + Math.sin(performance.now() * .0011) * .0012 + lift * .040 - (1 - up) * .26, z + lift * .03);
    root.rotation.set(-.20 + lift * .10 + sy * 1.5, -.30 - sx * 2 + side * .16, .13 + Math.sin(w * .5) * .012 * s + lift * .10); root.scale.setScalar(touch ? .86 : 1);
    draw(tx); led.material.color.setRGB(...(tx ? [7, .25, .12] : radio.busy ? [.2, 4, .5] : [.05, .09, .05]));
  } };
}
