import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Context } from '../core/context.ts';
import type { Terrain } from './terrain.ts';
import { climate } from '../core/climate.ts';
import { raw } from '../core/post.ts';
import { lampColor, lampLight } from './look-air.ts';
import { surface } from './look-materials.ts';
import { box, tinted, tube } from './site.ts';
// The Kogelhof, only for one picture of the closing scene: a stable of plaster and wood with its gate open, light and cows inside,
// and the tractor in front that drives the generator. It stands on a flat meadow without houses and is built when the picture is needed.
// Metres of the farm: x along the front, +z towards the camera, the gate is at 0, 0. Light is drawn, not lit, so no shader has to be made anew.
export const FARM = { x: -1636, z: -500, yaw: 0 };
const c0 = Math.cos(FARM.yaw), s0 = Math.sin(FARM.yaw), LAMP = 4; // the lamp of the meetings on the way (moment-stage.ts), nobody else needs it now
/** x, z */
export type Spot = [number, number];
type Shape = THREE.BufferGeometry;
/** -> [x, z] of the world */
export const farmAt = ([x, z]: Spot): Spot => [FARM.x + x * c0 + z * s0, FARM.z - x * s0 + z * c0];
const WOOD = ['#6b4c33', '#75543a', '#624530'], BEAM = '#4a3424', WALL = '#cfc8b8', STONE = '#8b867c', DARK = '#1c1f22', STEEL = '#a9aeb2', GATE = 1.9, HIGH = 3.1, LEFT = -8.4, RIGHT = 8.4, DEEP = -9, EAVE = 4.5, RIDGE = 7.7;
const wheel = (r: number, w: number, x: number, z: number, rim: string) => [tinted(new THREE.CylinderGeometry(r, r, w, 20).rotateX(Math.PI / 2).translate(x, r, z), '#131416'), tinted(new THREE.CylinderGeometry(r * .56, r * .56, w + .03, 14).rotateX(Math.PI / 2).translate(x, r, z), rim), tinted(new THREE.CylinderGeometry(r * .16, r * .16, w + .08, 8).rotateX(Math.PI / 2).translate(x, r, z), DARK)];
const moved = (list: Shape[], x: number, z: number, ry: number) => list.map((g) => g.rotateY(ry).translate(x, 0, z));

/** Looks to -x, the shaft at its back drives the generator. */
function tractor() {
  const C = '#2f5f8a', p = [box(1.75, .62, .62, -1.35, 1.16, 0, C), box(.1, .56, .56, -2.24, 1.14, 0, '#23282c'), box(1.9, .34, .5, -1.2, .72, 0, DARK), box(1.5, .5, .95, .35, .92, 0, DARK), box(1.15, .09, 1.26, .38, 2.42, 0, C), tube(.045, [-1.0, 1.4, .24], [-1.0, 2.35, .24], '#3b3f42')];
  for (const s of [-1, 1]) { p.push(...wheel(.78, .42, .55, s * .82, '#d8d2c2'), ...wheel(.46, .28, -1.7, s * .72, '#d8d2c2'), box(1.25, .07, .46, .5, 1.6, s * .8, C), box(.32, .5, .4, -.02, 1.36, s * .8, C)); for (const [x, y] of [[-.16, .9], [.9, .9]]) p.push(tube(.035, [x, y + .4, s * .56], [x + (x < 0 ? .06 : -.03), 2.4, s * .56], DARK)); p.push(box(.04, .09, .15, -2.3, 1.3, s * .18, '#fff3cf')); }
  p.push(box(.46, .5, .5, .5, 1.45, 0, '#202326'), tube(.03, [-.1, 1.3, 0], [-.02, 1.72, 0], DARK), tube(.16, [-.05, 1.74, 0], [-.01, 1.76, 0], DARK)); return p;
}
/** Generator for the power take-off of a tractor, on a small axle. */
function generator() {
  const p = [box(1.5, .1, .8, 0, .55, 0, DARK), box(1.0, .62, .62, .12, .92, 0, '#d0851d'), tinted(new THREE.CylinderGeometry(.3, .3, .34, 16).rotateZ(Math.PI / 2).translate(-.55, .9, 0), '#5c6166'), box(.52, .4, .05, .2, 1.0, .33, '#33383c'), box(.06, .06, .03, .04, 1.1, .365, '#4dea7c'), tube(.05, [-.7, .9, 0], [-1.62, .8, 0], '#e8c21c'), tube(.03, [-.75, .55, 0], [-1.5, .5, 0], DARK)];
  for (const s of [-1, 1]) p.push(...wheel(.33, .18, .3, s * .5, '#d8d2c2')); for (let i = 0; i < 3; i++) p.push(tinted(new THREE.CylinderGeometry(.05, .05, .06, 10).rotateX(Math.PI / 2).translate(.04 + i * .16, .88, .37), ['#2a4f8f', '#a83a22', '#2a4f8f'][i])); return p;
}
const can = (x: number, z: number) => [tinted(new THREE.CylinderGeometry(.17, .18, .46, 14).translate(x, .23, z), STEEL), tinted(new THREE.CylinderGeometry(.09, .17, .12, 14).translate(x, .52, z), STEEL), tinted(new THREE.CylinderGeometry(.115, .115, .06, 14).translate(x, .61, z), '#8d9296'), tube(.012, [x - .19, .4, z], [x - .19, .56, z], '#8d9296'), tube(.012, [x + .19, .4, z], [x + .19, .56, z], '#8d9296')];

/** What is seen through the gate: straw, the milk pipe, three cows. Painted, because it is ten metres away. */
function stable() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!, bg = g.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#6b4a26'); bg.addColorStop(.3, '#c08f4e'); bg.addColorStop(.72, '#a87a40'); bg.addColorStop(1, '#8a6330'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = 'rgba(50,30,12,.5)'; for (let x = 0; x < 1024; x += 170) g.fillRect(x, 0, 16, 420); g.fillRect(0, 70, 1024, 14); g.fillStyle = '#e4e2da'; g.fillRect(0, 118, 1024, 7);
  const lamp = (x: number) => { const r = g.createRadialGradient(x, 60, 4, x, 60, 190); r.addColorStop(0, 'rgba(255,240,200,.95)'); r.addColorStop(.12, 'rgba(255,214,140,.6)'); r.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = r; g.fillRect(x - 190, 0, 380, 260); }; lamp(300); lamp(740);
  const cow = (x: number, k: number, dir: number, coat: string | CanvasGradient | CanvasPattern) => { // from the side: brown and white like most cows in the Alps
    g.save(); g.translate(x, 436); g.scale(dir * k, k); g.fillStyle = 'rgba(40,24,8,.35)'; g.beginPath(); g.ellipse(0, 2, 130, 12, 0, 0, 7); g.fill();
    const shape = (pts: number[][]) => { g.beginPath(); g.moveTo(...(pts[0] as Spot)); for (const q of pts.slice(1)) q.length === 2 ? g.lineTo(...(q as Spot)) : g.quadraticCurveTo(...(q as [number, number, number, number])); g.closePath(); g.fill(); };
    g.fillStyle = '#d8c9b0'; for (const [lx, w] of [[-84, 20], [-58, 17], [56, 17], [78, 20]]) shape([[lx - w / 2, -90], [lx + w / 2, -90], [lx + w / 2 - 4, 0], [lx - w / 2 + 3, 0]]); g.fillStyle = '#e0a490'; g.beginPath(); g.ellipse(-42, -66, 24, 19, 0, 0, 7); g.fill();
    g.fillStyle = coat; shape([[-104, -172], [-60, -184, 0, -176], [60, -176, 92, -186], [118, -178, 112, -128], [100, -84, 40, -74], [-30, -66, -84, -84], [-116, -100, -104, -172]]); shape([[80, -184], [112, -182, 134, -170], [142, -146, 126, -118], [108, -104, 84, -100]]); // body, neck
    g.fillStyle = '#efe6d4'; shape([[122, -182], [140, -190, 158, -180], [176, -150, 178, -118], [176, -100, 160, -99], [146, -100, 142, -114], [126, -142, 122, -182]]); shape([[-30, -180], [0, -176, 26, -178], [34, -140, 8, -118], [-28, -116, -30, -180]]); shape([[-100, -120], [-80, -110, -70, -84], [-96, -82, -104, -120]]); g.fillStyle = '#d99c86'; g.beginPath(); g.ellipse(166, -107, 14, 10, .2, 0, 7); g.fill();
    g.fillStyle = coat; g.beginPath(); g.ellipse(112, -172, 22, 9, .25, 0, 7); g.fill(); g.fillStyle = '#1d130b'; g.beginPath(); g.arc(152, -160, 4.5, 0, 7); g.fill(); g.strokeStyle = coat; g.lineWidth = 6; g.beginPath(); g.moveTo(-104, -168); g.quadraticCurveTo(-124, -130, -114, -64); g.stroke(); g.restore();
  };
  cow(180, 1.0, 1, '#7d4524'); cow(478, 1.06, 1, '#8a4d27'); cow(800, 1.02, -1, '#6f3c20'); g.fillStyle = '#6a6e70'; for (let x = 60; x < 1024; x += 180) g.fillRect(x, 268, 8, 170); g.fillRect(0, 300, 1024, 7); g.fillStyle = '#d3a855'; g.fillRect(0, 430, 1024, 82); g.strokeStyle = 'rgba(255,226,150,.5)'; g.lineWidth = 3; for (let i = 0; i < 260; i++) { const x = (i * 397) % 1024, y = 434 + (i * 53) % 74; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26 - (i * 17) % 52, y - 6 + (i * 7) % 13); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function build(ctx: Context, terrain: Pick<Terrain, 'heightAt'>) {
  const y0 = terrain.heightAt(FARM.x, FARM.z), root = new THREE.Group(), ground = (x: number, z: number) => { const [a, b] = farmAt([x, z]); return terrain.heightAt(a, b) - y0; }; root.name = 'farm'; root.position.set(FARM.x, y0, FARM.z); root.rotation.y = FARM.yaw;
  const wall: Shape[] = [], wood: Shape[] = [], thing: Shape[] = [], put = (list: Shape[], ...g: (Shape | Shape[])[]) => list.push(...g.flat()), lift = (parts: Shape[], x: number, z: number) => parts.map((g) => g.translate(0, ground(x, z), 0));
  // Walls: plaster below, boards above, the gate in the middle, small windows with light
  const W = (a: number, b: number, h: number, z = -.15) => box(b - a, h + 1.2, .3, (a + b) / 2, h / 2 - .6, z, WALL), plank = (a: number, b: number, y1: number, y2: number, z: number) => { for (let x = a, i = 0; x < b - .01; i++) { const w = Math.min(1.4, b - x); wood.push(box(w - .03, y2 - y1, .1, x + w / 2, (y1 + y2) / 2, z, WOOD[i * 7 % 3])); x += w; } };
  put(wall, W(LEFT, -GATE, 2.7), W(GATE, RIGHT, 2.7), box(.3, 3.9, -DEEP, LEFT + .15, .75, DEEP / 2, WALL), box(.3, 3.9, -DEEP, RIGHT - .15, .75, DEEP / 2, WALL), box(-GATE - LEFT, .5, .06, (LEFT - GATE) / 2, .1, .02, STONE), box(RIGHT - GATE, .5, .06, (RIGHT + GATE) / 2, .1, .02, STONE));
  plank(LEFT, -GATE, 2.7, EAVE, -.1); plank(GATE, RIGHT, 2.7, EAVE, -.1); plank(-GATE, GATE, HIGH, EAVE, -.1);
  for (const x of [LEFT + .15, RIGHT - .15]) { const s = new THREE.Shape([[0, 2.7], [-DEEP, 2.7], [-DEEP, EAVE], [-DEEP / 2, RIDGE], [0, EAVE]].map((q) => new THREE.Vector2(...q))); put(wood, tinted(new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - .06, 0, 0), WOOD[0])); }
  put(wood, box(2 * GATE + .5, .24, .26, 0, HIGH + .1, .06, BEAM), box(.22, HIGH, .24, -GATE - .1, HIGH / 2, .04, BEAM), box(.22, HIGH, .24, GATE + .1, HIGH / 2, .04, BEAM), ...[-1, 1].map((s) => box(RIGHT - GATE, .2, .16, s * (RIGHT + GATE) / 2, 2.72, .02, BEAM)));
  for (const s of [-1, 1]) { const m = s * (GATE + 1.02), z = .16; for (let i = 0; i < 5; i++) put(wood, box(.35, HIGH - .15, .06, m + (i - 2) * .37, HIGH / 2, z, WOOD[(i + 1) % 3])); for (const y of [.42, 1.55, 2.7]) put(wood, box(1.86, .15, .05, m, y, z + .05, BEAM)); const cross = box(1.36, .13, .045, 0, 0, z + .05, BEAM).rotateZ(s * .56); put(wood, cross.clone().translate(m, .99, 0), cross.translate(m, 2.12, 0)); } // the two wings of the gate, wide open
  for (const s of [-1, 1]) { const run = Math.hypot(-DEEP / 2 + 1.1, RIDGE - EAVE + .75), g = box(RIGHT - LEFT + 1.8, .16, run, 0, 0, 0, climate.snow ? '#c9d2dc' : '#4a2f27'); g.rotateX(s * Math.atan2(RIDGE - EAVE + .75, -DEEP / 2 + 1.1)); put(wood, g.translate(0, (RIDGE + EAVE - .75) / 2 + .12, DEEP / 2 + s * (-DEEP / 2 + 1.1) / 2)); }
  for (let x = LEFT; x <= RIGHT; x += 1.4) put(wood, box(.12, .14, 1.15, 0, 0, 0, BEAM).rotateX(.614).translate(x, EAVE - .3, .4)); // rafters
  // Yard: tractor with the generator, the lead into the stable, milk cans, bales, a trough
  const gx = 7.0, gz = 2.6; put(thing, lift(moved(tractor(), gx - 2.75, gz, 0), gx - 2.75, gz), lift(moved(generator(), gx, gz, 0), gx, gz));
  const lead = [[gx + .2, .85, gz - .38], [gx + .1, .1, gz - .62], [gx - .6, .03, gz - .95], [4.2, .03, 1.2], [2.4, .03, .95], [1.72, .03, .6], [1.62, .03, -.4]]; for (let i = 1; i < lead.length; i++) put(thing, tube(.022, lead[i - 1].map((v, k) => (k === 1 ? v + ground(lead[i - 1][0], lead[i - 1][2]) : v)), lead[i].map((v, k) => (k === 1 ? v + ground(lead[i][0], lead[i][2]) : v)), '#d8591c'));
  for (const [x, z] of [[-4.35, .62], [-4.8, .7], [-5.25, .58], [-4.6, 1.1]]) put(thing, lift(can(x, z), x, z));
  for (const [x, y, z] of [[-6.9, .62, .95], [-8.2, .62, 1.0], [-7.55, 1.72, .92]]) put(thing, tinted(new THREE.CylinderGeometry(.62, .62, 1.15, 20).rotateX(Math.PI / 2).translate(x, y + ground(-7.5, 1) - .02, z), y > 1 ? '#b99a55' : '#a98b4a'), tinted(new THREE.TorusGeometry(.42, .02, 5, 20).translate(x, y + ground(-7.5, 1), z + .58), '#8d7238'), tinted(new THREE.TorusGeometry(.2, .02, 5, 16).translate(x, y + ground(-7.5, 1), z + .58), '#8d7238')); // round bales
  put(thing, tube(.03, [0, HIGH + .75, .02], [0, HIGH + .75, .5], DARK), tinted(new THREE.ConeGeometry(.2, .16, 14, 1, true).translate(0, HIGH + .72, .5), '#33483e')); // the lamp over the gate
  const shadows = !!ctx.quality.shadows, mesh = (parts: Shape[], mat: THREE.Material | THREE.Material[]) => { const m = new THREE.Mesh(mergeGeometries(parts.map((g) => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; })), mat); m.castShadow = m.receiveShadow = shadows; root.add(m); return m; };
  mesh(wall, surface('plaster', { vertexColors: true, snow: .6, grime: .8 })); mesh(wood, surface('planks', { vertexColors: true, snow: 1 })); mesh(thing, surface('paint', { vertexColors: true, snow: .7, side: THREE.DoubleSide }));
  // Trodden ground that fades into the meadow
  const N = 26, M = 17, P: number[] = [], C: number[] = [], I: number[] = [], soil = new THREE.Color(climate.snow ? '#8f8d8a' : '#5b5043'); for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const x = -13 + i, z = -1 + j, e = Math.hypot(x / 13, Math.max(0, z - 3) / 13); P.push(x, ground(x, z) + .02, z); C.push(soil.r, soil.g, soil.b, .92 * (1 - THREE.MathUtils.smoothstep(e, .55, .98))); if (i < N && j < M) { const k = j * (N + 1) + i; I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } }
  const yard = new THREE.BufferGeometry(); yard.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); yard.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); yard.setIndex(I); yard.computeVertexNormals(); const floor = new THREE.Mesh(yard, surface('concrete', { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); floor.receiveShadow = shadows; floor.renderOrder = -1; root.add(floor);
  // Light: the stable, the windows, the gaps between the boards, and what falls on the yard and the wall
  const back = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.8).translate(0, 1.72, -5), new THREE.MeshBasicMaterial({ map: stable(), color: 0xd8d8d8 })); root.add(back);
  const lit: Shape[] = [], pane = (w: number, h: number, x: number, y: number, z: number, hex: string) => lit.push(tinted(new THREE.PlaneGeometry(w, h).translate(x, y, z), hex)); lit.push(tinted(new THREE.PlaneGeometry(4.9, 3.7).rotateY(Math.PI / 2).translate(-3.8, 1.4, -2.5), '#7d5a30'), tinted(new THREE.PlaneGeometry(4.9, 3.7).rotateY(-Math.PI / 2).translate(3.8, 1.4, -2.5), '#7d5a30'), tinted(new THREE.PlaneGeometry(7.6, 5).rotateX(Math.PI / 2).translate(0, HIGH, -2.5), '#4a321a'), tinted(new THREE.PlaneGeometry(7.6, 5).rotateX(-Math.PI / 2).translate(0, .03, -2.5), '#86663a'));
  const frames: Shape[] = []; for (const x of [-6.4, -4.75, 4.9, 6.5]) { pane(.8, .62, x, 1.72, .012, '#e8a34c'); frames.push(box(.98, .09, .1, x, 2.07, .03, BEAM), box(.98, .09, .14, x, 1.37, .05, BEAM), box(.09, .72, .1, x - .44, 1.72, .03, BEAM), box(.09, .72, .1, x + .44, 1.72, .03, BEAM), box(.05, .62, .06, x, 1.72, .02, BEAM)); } mesh(frames, (root.children[1] as THREE.Mesh).material);
  for (let x = LEFT + 1.4, i = 0; x < RIGHT - .5; x += 1.4, i++) if (Math.abs(x) > GATE + .2) pane(.022, 1.5 - (i % 3) * .3, x, 3.62, -.042, '#c98238'); root.add(new THREE.Mesh(mergeGeometries(lit), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const glow = (w: number, h: number, k: number, fan = false) => new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { c: { value: new THREE.Color(1, .62, .28).multiplyScalar(k) } },
    vertexShader: 'varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c; varying vec2 u; void main(){ ${fan ? 'float d = (1.0 - u.y) * 0.5, w = mix(0.26, 0.86, d), a = (1.0 - smoothstep(w * 0.55, w, abs(u.x))) * (1.0 - d) * (1.0 - d);' : 'float a = max(0.0, 1.0 - length(u)); a *= a;'} gl_FragColor = vec4(c * a, 1.0); ${raw()} }` }));
  const fan = glow(13, 9, climate.snow ? .42 : .24, true); fan.rotation.x = -Math.PI / 2; fan.position.set(0, .1, 4.5); const over = glow(9, 5.5, .16); over.position.set(0, HIGH + .2, .24); const bulb = glow(1.1, 1.1, 1.6); bulb.position.set(0, HIGH + .64, .56); for (const m of [fan, over, bulb]) { m.renderOrder = 4; root.add(m); }
  root.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; }); return root;
}

export function createFarm(ctx: Context, terrain: Pick<Terrain, 'heightAt'>) {
  let root: THREE.Group | null = null, on = false; const [lx, lz] = farmAt([0, 1.4]);
  return {
    /** Early, so its shaders and pictures can be made before the scene. */
    prepare() { if (root) return; root = build(ctx, terrain); root.visible = false; ctx.scene.add(root); },
    show() { this.prepare(); on = root!.visible = true; lampLight.value[LAMP].set(lx, terrain.heightAt(lx, lz) + 2.6, lz, 9); lampColor.value[LAMP].setRGB(1, .66, .34); },
    hide() { if (!on) return; on = root!.visible = false; lampLight.value[LAMP].set(0, -999, 0, 0); },
  };
}
