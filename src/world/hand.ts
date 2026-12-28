import * as THREE from 'three';
import type { Context } from '../core/context.ts';
import type { RadioState } from '../core/events.ts';
import type { Player } from '../core/player.ts';
import type { DeviceId } from '../radio/operators.ts';
import type { Site } from './site.ts';
import { climate } from '../core/climate.ts';
import { air } from '../core/weather.ts';
import { handShape } from './crew.ts';
import { DEVICES, deviceOf, handwear, type Plate, type Wear } from './devices.ts';
import { drawPrint, drawScreen, noteChat, printScale, SHEET, type Note } from './hand-screen.ts';
import type { Shape } from './hand-mesh.ts';
// The device in the player's right hand. Drawn into the nearest hundredth of the depth range, so no wall can cut through it.
const DOWN = .13, UP = .20; // seconds to put a device away and to take out the next one
// Where a device is held: parts of half the picture, distance, tilt. Voice radios low at the side; the text device higher and turned to the eyes.
const HOLD: Record<string, { x: number; y: number; z: number; rx: number; ry: number; rz: number }> = { voice: { x: .66, y: -.70, z: -.40, rx: -.20, ry: -.30, rz: .13 }, cb: { x: .67, y: -.80, z: -.43, rx: -.20, ry: -.30, rz: .10 }, mesh: { x: .62, y: -.58, z: -.36, rx: -.24, ry: -.20, rz: .06 } };
/** Hand and thumb round a device; the thumb is apart only where it types. */
type Grasp = { hand: THREE.BufferGeometry; thumb: THREE.BufferGeometry | null };
type Kit = { bodies: Record<DeviceId, THREE.BufferGeometry>; plates: Record<DeviceId, THREE.BufferGeometry>; hands: Partial<Record<Wear, Record<DeviceId, Grasp>>> };
const REACH = .145; // from the middle of the held device to the right end of the hand and its sway, in heights of the picture
export function createHand(ctx: Context, { player, site }: { player: Pick<Player, 'yaw' | 'pitch' | 'speed'>; site: Pick<Site, 'inside'> }) {
  const { camera, bus, quality } = ctx, root = new THREE.Group(), low = quality.name === 'low', inside = { value: 0 }; camera.add(root); root.visible = false; let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  // Received light is compressed: the head torch is only half a metre away.
  const mat = new (low ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ vertexColors: true, ...(low ? {} : { roughness: .62, metalness: 0 }) });
  mat.onBeforeCompile = (s) => { s.uniforms.uInside = inside; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uInside;').replace('#include <opaque_fragment>', `const vec3 LW = vec3(.3, .59, .11); float own = max(.01, dot(diffuseColor.rgb, LW)), lit = max(1e-4, dot(outgoingLight, LW) / own), over = max(0., lit - .10); outgoingLight *= (min(lit, .10) + over / (1. + over * 1.9)) / lit; vec3 HN = normalize(normal);
    outgoingLight *= .55 + .45 * smoothstep(-.7, .6, dot(HN, normalize(vec3(-.35, .75, .55)))); outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(.95, .80, .62) * (.55 + .5 * dot(HN, vec3(-.2, .85, .3))), uInside * .85);
    outgoingLight += vec3(.05, .065, .09) * pow(1. - max(0., dot(HN, normalize(vViewPosition))), 3.);\n#include <opaque_fragment>`); };
  const near = <O extends THREE.Object3D>(o: O, order: number) => { o.frustumCulled = false; o.renderOrder = order; o.onBeforeRender = (r) => { gl = r.getContext(); gl.depthRange(0, .01); }; o.onAfterRender = () => gl!.depthRange(0, 1); root.add(o); return o; };
  const body = near(new THREE.Mesh(new THREE.BufferGeometry(), mat), -5), arm = near(new THREE.Mesh(new THREE.BufferGeometry(), mat), -5), thumb = near(new THREE.Mesh(new THREE.BufferGeometry(), mat), -5); thumb.visible = false;
  // Screen and lettering of the keys share one sheet. Both shine a little by themselves, as such devices do in the dark.
  const cv = document.createElement('canvas'); cv.width = cv.height = SHEET; const g = cv.getContext('2d')!, tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const face = near(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })), -4), led = near(new THREE.Mesh(new THREE.SphereGeometry(.0018, 8, 6), new THREE.MeshBasicMaterial({ color: 0x220000 })), -4);
  const shape = (a: Shape) => { const o = new THREE.BufferGeometry(); for (const k in a) o.setAttribute(k, new THREE.BufferAttribute(a[k as keyof Shape], 3)); return o; };
  /** Two pictures on the device: [place, width and height on the sheet, top on the sheet]. */
  const plates = (list: [Plate, number, number, number][]) => { const o = new THREE.BufferGeometry(), p: number[] = [], u: number[] = [], ix: number[] = []; list.forEach(([q, w, h, top], i) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(q.x + a * q.w / 2, q.y + b * q.h / 2, q.z); u.push((a + 1) / 2 * w / SHEET, 1 - (top + (1 - b) / 2 * h) / SHEET); } ix.push(...[0, 1, 2, 0, 2, 3].map((n) => n + i * 4)); }); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); o.setIndex(ix); return o; };
  const kit = {} as Kit; let wear: Wear | null = null, held: DeviceId | null = null, want: DeviceId = 'pmr', out = 0; // out: 1 the device is in the hand, 0 it is in the bag
  function dressed() { const w = handwear(climate.season, air.temp, wear); return kit.hands?.[w] ? w : (Object.keys(kit.hands) as Wear[])[0]; }
  function take(id: DeviceId) {
    const w = dressed(), d = DEVICES[id], h = kit.hands[w]![id]; held = id; wear = w; body.geometry = kit.bodies[id]; arm.geometry = h.hand; thumb.visible = !!h.thumb; if (h.thumb) thumb.geometry = h.thumb; face.geometry = kit.plates[id]; led.position.set(...d.led); drawPrint(g, d); shown = '';
  }
  const ready = handShape().then(({ bodies, hands }) => {
    kit.bodies = {} as Kit['bodies']; kit.plates = {} as Kit['plates']; kit.hands = {}; for (const id of Object.keys(bodies) as DeviceId[]) { const d = DEVICES[id], k = printScale(d.print); kit.bodies[id] = shape(bodies[id]); kit.plates[id] = plates([[d.screen, ...d.screen.px, 0], [d.print, d.print.w * k, d.print.h * k, 256]]); }
    for (const w of Object.keys(hands) as Wear[]) { const all = kit.hands[w] = {} as Record<DeviceId, Grasp>, made = hands[w]!; for (const id of Object.keys(made) as DeviceId[]) { const thumb = made[id].thumb; all[id] = { hand: shape(made[id].hand), thumb: thumb && shape(thumb) }; } } take(want);
  });
  let radio: Partial<RadioState> = {}, shown = '', ptt = false, up = 0, lift = 0, walk = 0, sx = 0, sy = 0, lastYaw = 0, lastPitch = 0, side = 0, hint = false, typing = 0; const el = () => document.querySelector('.cq-ui'), chat: Note[] = [];
  function draw(tx: boolean) {
    const id = held!, bars = Math.round((radio.quality ?? 0) * 5), typed = id === 'mesh' && radio.busy ? Math.floor(typing * 11) : -1, key = [radio.mode, bars, tx, radio.busy, Math.round((radio.battery ?? 100) / 20), typed, chat.length, chat.at(-1)?.text].join(); if (key === shown) return; shown = key;
    drawScreen(g, { id, mode: radio.mode, bars, tx, busy: radio.busy, battery: (radio.battery ?? 100) / 100, chat, typed }); tex.needsUpdate = true;
  }
  bus.on('radio:state', (s) => { if (s.busy && !radio.busy) typing = 0; radio = { ...radio, ...s }; want = deviceOf(s.mode); if (s.mode === 'mesh') noteChat(chat, s); }); bus.on('log:reset', () => { chat.length = 0; }); bus.on('radio:ptt', ({ on }) => { ptt = on; }); bus.on('prompt', ({ text }) => { hint = !!text; });
  const pose = { ...HOLD.voice };
  let edge = 0, seen = ''; /** Left edge of the button to turn round, in pixels: the hand stays beside it. Measured once for every window size. */
  function besideTurn(W: number, H: number) { const size = `${W} ${H}`; if (seen !== size) { const x = document.querySelector('.cq-ui .turn')?.getBoundingClientRect(); if (x?.width) { edge = x.left; seen = size; } else edge = W; } return (edge - H * REACH) * 2 / W - 1; }
  return { root, ready, get held() { return held; }, get wear() { return wear; }, update(dt: number, { active, blocked }: { active: boolean; blocked: boolean }) {
    if (!held) return; const W = innerWidth, H = innerHeight, small = H < 480 || W < 640, touch = !!el()?.classList.contains('touch'), open = !!el()?.classList.contains('radio-open'), on = active && !blocked && W >= H && !(open && small) && !(touch && hint); // on a phone it makes room for the prompt
    up += ((on ? 1 : 0) - up) * (1 - Math.exp(-dt * (on ? 6 : 14))); root.visible = up > .02 && W >= H;
    // Another device: this one goes down into the bag, the next comes up. Whoever changes his mind on the way gets the latest choice; nothing waits for it.
    if (!root.visible) { if (held !== want || dressed() !== wear) take(want); out = 1; lastYaw = player.yaw; lastPitch = player.pitch; return; }
    out = Math.max(0, Math.min(1, out + (held === want ? dt / UP : -dt / DOWN))); if (held !== want && !out) take(want);
    const text = held === 'mesh', tx = !text && ptt && on, work = tx || (text && (open || radio.busy)); lift += ((work ? 1 : 0) - lift) * (1 - Math.exp(-dt * 9)); side += ((open ? 1 : 0) - side) * (1 - Math.exp(-dt * 8)); walk += dt * Math.min(1.6, player.speed / 2.4); inside.value = site.inside; typing += dt;
    let dy = player.yaw - lastYaw; dy -= Math.PI * 2 * Math.round(dy / (Math.PI * 2)); const dp = player.pitch - lastPitch; lastYaw = player.yaw; lastPitch = player.pitch; const k = 1 - Math.exp(-dt * 9), cl = (v: number) => Math.max(-.035, Math.min(.035, v)); sx += (cl(dy * .35) - sx) * k; sy += (cl(-dp * .3) - sy) * k;
    Object.assign(pose, HOLD[held] ?? HOLD.voice);
    const s = Math.min(1, player.speed / 3), w = walk * Math.PI * 2, z = pose.z, half = Math.tan(camera.fov * Math.PI / 360) * -z, asp = camera.aspect, bag = out * out * (3 - 2 * out); // place it in parts of the picture, so every window size shows the same
    const px = touch ? Math.min(.46, besideTurn(W, H)) : pose.x - side * (text ? .50 : .36), py = pose.y - (touch ? .10 : 0); // of half the width and height
    root.position.set(px * half * asp + sx + Math.sin(w * .5) * .006 * s - lift * .012 + (1 - bag) * .05, py * half + sy + (Math.abs(Math.sin(w * .5)) - .5) * .009 * s + Math.sin(performance.now() * .0011) * .0012 + lift * (text ? .050 : .040) - (1 - up) * .26 - (1 - bag) * .30, z + lift * (text ? .05 : .03));
    root.rotation.set(pose.rx + lift * .10 + sy * 1.5 - (1 - bag) * .5, pose.ry - sx * 2 + side * .16, pose.rz + Math.sin(w * .5) * .012 * s + (text ? 0 : lift * .10) - (1 - bag) * .25); root.scale.setScalar(touch ? .86 : 1);
    if (text) { const tap = radio.busy ? Math.max(0, Math.sin(typing * 26)) : 0; thumb.position.set(radio.busy ? Math.sin(typing * 7.3) * .004 : 0, radio.busy ? Math.sin(typing * 11) * .002 : 0, -.0035 * tap); }
    draw(tx); led.material.color.setRGB(...((tx || (text && radio.busy) ? (text ? [.2, 3, 4] : [7, .25, .12]) : radio.busy ? [.2, 4, .5] : [.05, .09, .05]) as [number, number, number]));
  } };
}
