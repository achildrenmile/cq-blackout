import { climate } from '../core/climate.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PLACES } from './places.js';
import { createInterior, buildFront, stoneMaterial } from './interior.js';
import { FLOOR, OUT } from './interior-geo.js';
import { surface } from './look-materials.js';
// Everything that turns an ordinary building into the Leuchtturm: yard, tent, generator, light mast, sign, antennas.
const tinted = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const box = (w, h, d, x, y, z, c, ry = 0) => tinted(new RoundedBoxGeometry(w, h, d, 1, Math.min(.018, Math.min(w, h, d) * .3)).rotateY(ry).translate(x, y, z), c);
const tube = (r, a, b, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); return tinted(new THREE.CylinderGeometry(r, r, d.length(), 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(...A.add(B).multiplyScalar(.5).toArray()), c); };
function sign(text, sub, w = 3.6, h = .95) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, 768, 200); g.fillStyle = '#b4491f'; g.fillRect(0, 0, 20, 200);
  g.fillStyle = '#1b2026'; g.font = '700 92px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText(text, 48, 78, 700); g.font = '500 42px system-ui,sans-serif'; g.fillText(sub, 50, 155, 690);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: 0x9a9a9a }));
}
export function createSite(ctx, terrain, city) {
  const { scene, quality } = ctx, L = PLACES.leuchtturm, solid = surface('paint', { vertexColors: true, snow: .9, grime: .55 }), blockers = [];
  const b = city.data.buildingAt(L.x, L.z) ?? [...city.data.near(L.x, L.z, 25)].sort((p, q) => q.height - p.height)[0];
  // Use the longest wall that has open ground in front of it as the entrance side.
  let best = null; const p = b.pts;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], c = p[j], len = Math.hypot(c[0] - a[0], c[1] - a[1]), n = [-(c[1] - a[1]) / len, (c[0] - a[0]) / len], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; let open = 0;
    for (let d = 2; d < 26; d += 2) { if (city.data.buildingAt(m[0] + n[0] * d, m[1] + n[1] * d)) break; open = d; }
    const score = Math.min(len, 26) + open * 1.6 + n[1] * 6; if (len > 9 && (!best || score > best.score)) best = { score, m, n, len, open, i };
  }
  b.open = best.i; // city.js leaves the ground floor of this wall to interior.js
  const { m, n } = best, yaw = Math.atan2(n[0], n[1]), g = new THREE.Group(); g.position.set(m[0], b.base, m[1]); g.rotation.y = yaw; scene.add(g);
  const world = (x, z) => { const c = Math.cos(yaw), s = Math.sin(yaw); return { x: m[0] + x * c + z * s, z: m[1] - x * s + z * c }; }, gy = (x, z) => { const w = world(x, z); return terrain.heightAt(w.x, w.z) - b.base; };
  const local = (x, z) => { const c = Math.cos(yaw), s = Math.sin(yaw), dx = x - m[0], dz = z - m[1]; return { x: dx * c - dz * s, z: dx * s + dz * c }; };
  if (ctx.shelter) ctx.shelter.value.set(m[0], m[1], Math.cos(yaw), Math.sin(yaw));
  const interior = createInterior(ctx, g), front = buildFront(), stone = new THREE.Mesh(front.stone, stoneMaterial()); stone.castShadow = stone.receiveShadow = true; g.add(stone);
  // Terrain with the floor of the rooms and the threshold on top
  const ground = { ...terrain, heightAt(x, z) { const p = local(x, z), h = terrain.heightAt(x, z); if (Math.abs(p.x) < OUT.x && p.z <= 0 && p.z > OUT.back) return b.base + FLOOR; return Math.abs(p.x) < 1.55 && p.z > 0 && p.z < 1.95 ? Math.max(h, b.base + FLOOR - 0.012) : h; } };
  const parts = [front.trim], glow = [];
  // Canopy; the doors belong to interior.js
  parts.push(box(3.0, .14, 1.9, 0, 2.86, .95, '#565b60'), box(3.0, .10, 1.9, 0, 2.98, .95, '#c9d1dc'), box(.12, 2.8, .12, -1.35, 1.4, 1.75, '#4b5055'), box(.12, 2.8, .12, 1.35, 1.4, 1.75, '#4b5055'));
  // Supply tent
  const tx = -9, tz = 6.5, ty = gy(tx, tz);
  for (const x of [-2.5, 2.5]) for (const z of [-2, 2]) parts.push(tube(.04, [tx + x, ty, tz + z], [tx + x, ty + 2.3, tz + z], '#8d9298'));
  const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute([-2.8, 2.25, -2.3, 2.8, 2.25, -2.3, 2.8, 3.3, 0, -2.8, 3.3, 0, -2.8, 2.25, 2.3, 2.8, 2.25, 2.3], 3)); roof.setIndex([0, 3, 2, 0, 2, 1, 4, 5, 2, 4, 2, 3]); roof.computeVertexNormals(); roof.translate(tx, ty, tz); roof.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
  const cloth = new THREE.Mesh(roof, surface('cloth', { color: '#a8a28f', snow: .85, tile: .5, side: THREE.DoubleSide, flatShading: true, emissive: '#ffb36b', emissiveIntensity: .05 })); cloth.castShadow = true; g.add(cloth);
  parts.push(box(3.6, .07, .8, tx, ty + .78, tz + .4, '#8a6b4a')); for (const x of [-1.6, 1.6]) parts.push(box(.06, .78, .7, tx + x, ty + .39, tz + .4, '#4a4e53'));
  for (let i = 0; i < 9; i++) parts.push(box(.42, .28, .34, tx - 1.9 + (i % 3) * .5, ty + .14 + (i / 3 | 0) * .29, tz - 1.2, ['#87643f', '#7a5a39', '#94724b'][i % 3]));
  for (let i = 0; i < 6; i++) parts.push(box(.55, .10, .42, tx + .6 + (i % 2) * .62, ty + .06 + (i / 2 | 0) * .11, tz - 1.2, climate.season === 'summer' ? '#3f6f9a' : ['#5b6b7c', '#7b3f35', '#8b8368'][i % 3])); // blankets, crates of water in summer
  for (let i = 0; i < 5; i++) parts.push(tinted(new THREE.CylinderGeometry(.13, .15, .34, 10).translate(tx - 1.2 + i * .42, ty + .98, tz + .4), i % 2 ? '#8f979e' : '#4f6f86'));
  // Generator and light mast
  const ex = 9.5, ez = 5, ey = gy(ex, ez); parts.push(box(2.1, 1.15, 1.0, ex, ey + .85, ez, '#c2872c'), box(2.0, .10, .95, ex, ey + 1.48, ez, '#c9d1dc'), box(.5, .5, .04, ex - .5, ey + .9, ez + .52, '#22262a'), box(1.9, .16, .9, ex, ey + .2, ez, '#2a2d31'));
  for (const s of [-1, 1]) parts.push(tinted(new THREE.CylinderGeometry(.28, .28, .16, 14).rotateX(1.5708).translate(ex + .5, ey + .28, ez + s * .55), '#141517'));
  parts.push(tube(.05, [ex + 1.6, ey, ez], [ex + 1.6, ey + 6.2, ez], '#8d9298')); for (const a of [0, 2.1, 4.2]) parts.push(tube(.03, [ex + 1.6, ey + 1.1, ez], [ex + 1.6 + Math.cos(a) * 1.0, ey, ez + Math.sin(a) * 1.0], '#6d7277'));
  for (const s of [-.45, .45]) { parts.push(box(.62, .42, .16, ex + 1.45, ey + 6.2, ez + s, '#24272b', -1.0)); const l = new THREE.Mesh(new THREE.PlaneGeometry(.52, .32), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.3, 3.3) })); l.position.set(ex + 1.37, ey + 6.18, ez + s + .06); l.rotation.set(.45, -1.0, 0); g.add(l); }
  // Barriers and sandbags
  for (let i = 0; i < 4; i++) { const x = -4.5 + i * 2.4 + (i > 1 ? 2.2 : 0), z = 13, y = gy(x, z); parts.push(box(2.0, .16, .05, x, y + .95, z, '#d8d3c6'), box(2.0, .10, .04, x, y + .52, z, '#c9c5ba'), ...[-.9, .9].flatMap((s) => [box(.05, 1.08, .05, x + s, y + .54, z - .05, '#7d8286'), box(.09, .08, .62, x + s, y + .05, z - .02, '#2c2e30')]), ...[-.72, -.24, .24, .72].map((s) => box(.24, .162, .054, x + s, y + .95, z, '#a83a22'))); }
  // Fire barrel
  const fx = 4.2, fz = 8.2, fy = gy(fx, fz), burning = climate.season !== 'summer'; if (burning) parts.push(tinted(new THREE.CylinderGeometry(.33, .30, .85, 14, 1, true).translate(fx, fy + .43, fz), '#3b2b22'));
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(.75, 1.05), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 c = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0); c.x += position.x; gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec2 u; uniform float t; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p = vec2((u.x-.5)*2., u.y); float k = n(vec2(p.x*2.6, p.y*2.6-t*2.4))*.6+n(vec2(p.x*6.,p.y*5.-t*4.2))*.4; float w = (1.-p.y)*.85; float a = smoothstep(w, w*.15, abs(p.x)+ (1.-k)*.5*p.y+.05) * smoothstep(0.,.12,u.y) * smoothstep(1.,.45,p.y+(1.-k)*.5);
        gl_FragColor = vec4(mix(vec3(1.6,.32,.04), vec3(2.4,1.5,.5), a*(1.-p.y)), a); }` })); flame.position.set(fx, fy + 1.15, fz); if (burning) g.add(flame);
  if (!burning) { // summer evening: a beer table with a lantern instead
    parts.push(box(1.5, .05, .6, fx, fy + .76, fz, '#a5763f'), box(.05, .74, .5, fx - .6, fy + .37, fz, '#4a4e53'), box(.05, .74, .5, fx + .6, fy + .37, fz, '#4a4e53'), box(.12, .04, .12, fx, fy + .80, fz, '#2c2e30'), box(.12, .03, .12, fx, fy + 1.02, fz, '#2c2e30'));
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .2, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.1, .9) })); glass.position.set(fx, fy + .91, fz); g.add(glass);
  }
  // Roof antennas: vertical, small Yagi, coax
  const top = b.height; parts.push(tube(.035, [-3, top - .5, -3], [-3, top + 5.4, -3], '#a7adb3'), tube(.012, [-3, top + 5.4, -3], [-3, top + 7.2, -3], '#dfe3e7'), tube(.02, [-3, top + 4.4, -3.9], [-3, top + 4.4, -1.7], '#b8bec4')); for (let i = 0; i < 6; i++) parts.push(tube(.008, [-3 - .42 + i * .02, top + 4.4, -3.8 + i * .4], [-3 + .42 - i * .02, top + 4.4, -3.8 + i * .4], '#cfd4d9')); parts.push(tube(.014, [-3, top, -2.9], [-1.9, 3.1, .06], '#15171a'));
  const merged = new THREE.Mesh(mergeGeometries(parts), solid); merged.castShadow = merged.receiveShadow = true; g.add(merged);
  const s1 = sign('LEUCHTTURM MITTE', 'Hilfe · Auskunft · Notruf über Funk'); s1.scale.setScalar(.83); s1.position.set(0, 3.46, 1.84); g.add(s1);
  // Real lights, few and local
  const flood = new THREE.SpotLight(0xffe2bd, 52, 70, 1.2, 1, 1.35); flood.position.set(ex + 1.4, ey + 6.1, ez + .1); flood.target.position.set(-3, 0, 7); if (quality.name === 'high') { flood.castShadow = true; flood.shadow.mapSize.setScalar(1024); flood.shadow.bias = -.0008; flood.shadow.normalBias = .04; } g.add(flood, flood.target);
  const door = new THREE.PointLight(0xffb672, 13, 16, 1.7); door.position.set(0, 2.3, 1.6); g.add(door);
  const fire = new THREE.PointLight(burning ? 0xff8436 : 0xffc27a, 14, 16, 1.7); fire.position.set(fx, fy + 1.5, fz); g.add(fire);
  const tent = new THREE.PointLight(0xffcc98, 9, 11, 1.7); tent.position.set(tx, ty + 2.2, tz); if (quality.name !== 'low') g.add(tent);
  for (const [x, z, r] of [[ex + .3, ez, 1.35], [fx, fz, burning ? .45 : .85], [tx, tz + .4, 1.0], [tx - 1.4, tz - 1.2, .9], [-1.35, 1.75, .09], [1.35, 1.75, .09]]) blockers.push({ ...world(x, z), r });
  // Dispatch centre: antennas and emergency lighting on an ordinary building
  const Z = PLACES.leitstelle, zb = city.data.buildingAt(Z.x, Z.z) ?? [...city.data.near(Z.x, Z.z, 25)][0], zp = [], zy = zb.base + zb.height;
  zp.push(tube(.09, [Z.x, zy - 1, Z.z], [Z.x, zy + 11, Z.z], '#9aa0a6')); for (let i = 0; i < 4; i++) zp.push(tube(.02, [Z.x + .6, zy + 3 + i * 2, Z.z - .2 * i], [Z.x + .6, zy + 4.6 + i * 2, Z.z - .2 * i], '#d9dde1'), tube(.02, [Z.x, zy + 3.6 + i * 2, Z.z], [Z.x + .6, zy + 3.6 + i * 2, Z.z - .2 * i], '#9aa0a6'));
  const zm = new THREE.Mesh(mergeGeometries(zp), solid); scene.add(zm); const beacon = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, .3, .2), fog: false })); beacon.position.set(Z.x, zy + 11.2, Z.z); scene.add(beacon);
  // Mesh node, placed by the player on the hill
  const nodeG = new THREE.Group(), np = [tube(.022, [0, 0, 0], [0, 2.6, 0], '#8f959b'), tube(.012, [0, 0, 0], [.6, 0, .35], '#6d7277'), box(.17, .24, .09, 0, 1.55, .07, '#3c4a3d'), box(.36, .02, .26, 0, 1.98, .10, '#10151f'), tube(.009, [0, 2.6, 0], [0, 3.1, 0], '#1a1c1f')]; for (const a of [0, 2.1, 4.2]) np.push(tube(.014, [0, 1.0, 0], [Math.cos(a) * .7, 0, Math.sin(a) * .7], '#6d7277'));
  nodeG.add(new THREE.Mesh(mergeGeometries(np), solid)); nodeG.children[0].castShadow = true; const led = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 5, 1.2) })); led.position.set(.04, 1.62, .125); nodeG.add(led); nodeG.visible = false; scene.add(nodeG);
  // Indoors only the strip in front of the windows is kept, and its shadows stand still. Everything comes back at the door.
  let indoors = false; const ball = new THREE.Sphere(), mat4 = new THREE.Matrix4(), tint = new THREE.Color();
  const ahead = (x, z, r, far) => { const l = local(x, z); return l.z + r > 0 && Math.hypot(l.x, l.z) - r < far && l.z + r > (Math.abs(l.x) - r - 12) * 0.35; };
  function trim(on, p) {
    for (const [list, far] of [[city.group.children.flatMap((c) => (c.isMesh ? [c] : c.children)), 330], [terrain.group.children, 800]]) for (const o of list) { if (!o.geometry) continue; if (!on) { o.visible = true; continue; } if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); ball.copy(o.geometry.boundingSphere); o.visible = ahead(ball.center.x, ball.center.z, ball.radius, far); }
    const { props } = city; if (!on) props.flush(p); else for (const o of props.all) { let k = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mat4); if (!ahead(mat4.elements[12], mat4.elements[14], 3, 130)) continue; if (k !== i) { o.setMatrixAt(k, mat4); if (o.instanceColor) { o.getColorAt(i, tint); o.setColorAt(k, tint); } } k++; } o.count = k; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
    if (quality.shadows) { ctx.renderer.shadowMap.autoUpdate = !on; ctx.renderer.shadowMap.needsUpdate = true; }
  }
  return {
    group: g, world, front: world(0, 9), door: world(0, 2.6), yaw, node: nodeG, base: b.base,
    placeNode(x, z) { nodeG.position.set(x, terrain.heightAt(x, z), z); nodeG.visible = true; },
    terrain: ground, local, interior, view: { indoor: false, rooms: true, outdoors: true },
    /** 0 outdoors, 1 inside, in between while walking through the door. */
    inside: 0,
    collide(pos, r) { const l = local(pos.x, pos.z); if (interior.covers(l.x, l.z)) { interior.collide(l, r); return Object.assign(pos, world(l.x, l.z)); } pos = city.collide(pos, r); for (const o of blockers) { const dx = pos.x - o.x, dz = pos.z - o.z, k = r + o.r, d = Math.hypot(dx, dz) || .001; if (d < k) { pos.x += dx / d * (k - d); pos.z += dz / d * (k - d); } } return pos; },
    update(dt, t, p) {
      const l = local(p.x, p.z), s = Math.abs(l.x) < OUT.x && l.z > OUT.back ? Math.min(1, Math.max(0, (0.5 - l.z) / 2)) : 0; this.inside = s * s * (3 - 2 * s);
      this.view = interior.view(); const out = this.view.outdoors; interior.update(t); for (const o of [city.group, terrain.group, merged, stone, cloth, ...city.props.all]) o.visible = out; if (this.view.indoor !== indoors) trim(indoors = this.view.indoor, p);
      flame.material.uniforms.t.value = t; fire.intensity = burning ? 13 + 3.5 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + 2 * Math.sin(t * 17) : 3.2; beacon.visible = t % 2 < 1.1; led.visible = t % 1.6 < .25;
    },
  };
}
