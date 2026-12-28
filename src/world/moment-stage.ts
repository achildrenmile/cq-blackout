import * as THREE from 'three';
import type { Context } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { Sound } from '../audio/audio.ts';
import type { Look, Rgb } from '../people/looks.ts';
import type { People, Pose } from '../people/people.ts';
import type { Terrain } from './terrain.ts';
import { raw } from '../core/post.ts';
import { climate } from '../core/climate.ts';
import { lampColor, lampLight } from './look-air.ts';
import { BLINK, DIT, type Meeting } from '../story/moments.ts';
// The people, lights and eyes of the meetings on the way up (src/story/moments.ts). Lights are drawn, not lit: a real lamp more would make every shader new.
const N = 8, LAMP = 4; // glows at most; place in the list of lamps that light up faces and snowflakes (0 to 3 belong to the yard)
const WARM: Rgb = [1, .62, .28], WHITE: Rgb = [1, .94, .80], GREEN: Rgb = [.55, 1, .42];
type V3 = [number, number, number];
type High = Point & { y: number };
/** A meeting that is shown. does: what the people do and since when, talk0, talk1: who of them speaks. */
type Shown = { spot: Meeting; t: number; does: string | null; since: number; eyes: Point | null; [talks: `talk${number}`]: boolean };
const WHO: Record<string, { model: string; look: Look; pose?: Pose; scale?: number; off?: number[] }[]> = {
  neighbour: [{ model: 'woman2', look: { face: 2 }, pose: 'cup' }],
  child: [{ model: 'woman2', look: { face: 0 }, scale: .74, off: [0, 0] }, { model: 'woman1', look: { face: 2 }, off: [.75, -.45], pose: 'fold' }],
  radio: [{ model: 'man3', look: { face: 2 }, pose: 'listen' }],
  light: [{ model: 'man2', look: { face: 1 }, pose: 'cup' }], fox: [],
};
/** sound: createAudio(); torch: the lamp of the player; the spots are WAYSIDE in places.ts. */
export function createStage(ctx: Context, { terrain, people, sound, torch }: { terrain: Terrain; people: People | undefined; sound: Pick<Sound, 'rustle'>; torch: THREE.Light }) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('glow', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(siz, 1));
  const px = { value: 700 }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px },
    vertexShader: 'attribute vec3 glow; attribute float size; uniform float px; varying vec3 c; varying float core; void main(){ vec4 v = viewMatrix * vec4(position, 1.0); v.xyz += normalize(-v.xyz) * min(0.35, -v.z * 0.1); float s = px * size / -v.z; c = glow * min(1.0, s / 3.0 + 0.35); core = size > 0.2 ? 1.0 : 0.0; gl_PointSize = size > 0.0 ? clamp(s, 2.5, 420.0) : 0.0; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'varying vec3 c; varying float core; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - r); gl_FragColor = vec4(c * mix((1.0 - smoothstep(0.35, 1.0, r)) * 1.6, a * a * a * 0.42 + exp(-r * r * 90.0) * 1.8, core), 1.0); ' + raw() + ' }' });
  const points = new THREE.Points(g, mat); points.frustumCulled = false; points.renderOrder = 7; ctx.scene.add(points); // always in the scene: its shader is ready before the game begins
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { c: { value: new THREE.Color(0, 0, 0) } },
    vertexShader: 'varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 c; varying vec2 u; void main(){ float a = max(0.0, 1.0 - length(u)); gl_FragColor = vec4(c * a * a, 1.0); ' + raw() + ' }' })); pool.renderOrder = 4; pool.frustumCulled = false; ctx.scene.add(pool);
  const put = (i: number, x: number, y: number, z: number, s: number, c: Rgb, k: number) => { pos.set([x, y, z], i * 3); col.set([c[0] * k, c[1] * k, c[2] * k], i * 3); siz[i] = s; }, up = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  function light(p: Point, y: number, c: Rgb, k: number) { // soft light on the ground and on the people around the lamp
    pool.position.set(p.x, terrain.heightAt(p.x, p.z) + .05, p.z); const e = .8, h = terrain.heightAt; up.set(h(p.x - e, p.z) - h(p.x + e, p.z), 2 * e, h(p.x, p.z - e) - h(p.x, p.z + e)).normalize(); pool.quaternion.setFromUnitVectors(Y, up); pool.scale.setScalar(climate.snow ? 5.5 : 4);
    pool.material.uniforms.c.value.setRGB(...c).multiplyScalar(k * (climate.snow ? .30 : .11)); lampLight.value[LAMP].set(p.x, y, p.z, 2.2 * k); lampColor.value[LAMP].setRGB(...c);
  }
  const on = new Map<string, Shown>(), id = (m: string | null, i: number) => `way-${m}-${i}`; let flash = -1, me: Point | null = null, lit = false, greet: High & { t: number } | null = null, white: High & { k: number } | null = null;
  const morse = (t: number) => BLINK[Math.floor(t / DIT)] ?? 0, LOOP = BLINK.length * DIT + 1.6;
  return {
    show(m: string, spot: Meeting) {
      const s: Shown = { spot, t: 0, does: null, since: 0, eyes: null }; on.set(m, s);
      WHO[m].forEach((w, i: number) => { const [a, b] = w.off ?? [0, 0], c = Math.cos(spot.yaw), n = Math.sin(spot.yaw), at = m === 'light' ? spot.from! : { x: spot.x + a * c + b * n, z: spot.z - a * n + b * c };
        people?.spawn({ id: id(m, i), role: 'patrol', model: w.model, look: w.look, scale: w.scale ?? 0, ...at, facing: spot.yaw }); if (w.pose) people?.setPose(id(m, i), w.pose); });
    },
    hide(m: string) { WHO[m].forEach((_, i: number) => people?.remove(id(m, i))); on.delete(m); },
    at(m: string | null) { return people?.position(id(m, 0)) ?? on.get(m!)?.spot ?? null; },
    act(m: string, what: string) {
      const s = on.get(m), p = s?.spot!; if (what === 'flash') flash = 0; if (!s) return; s.does = what; s.since = 0;
      WHO[m].forEach((_, k: number) => { if (s[`talk${k}`]) { s[`talk${k}`] = false; people?.setAction(id(m, k), 'idle'); } }); // first: idle takes away where somebody walks to
      if (what === 'rustle') { sound.rustle(); people?.walkTo(id(m, 0), p.x, p.z, () => people!.face(id(m, 0), p.yaw)); } if (what === 'flee') sound.rustle();
      if (what === 'eyes') { sound.rustle(); s.eyes = { ...p.cat! }; } if (what === 'stare') s.eyes = { x: p.x, z: p.z };
      if (what === 'joy') people?.setPose(id(m, 0), 'greet'); if (what === 'leave') people?.walkTo(id(m, 0), p.x + p.away!.x * 26, p.z + p.away!.z * 26); if (what === 'home') people?.walkTo(id(m, 0), p.from!.x, p.from!.z);
    },
    /** A greeting to the player on the hill: the child's light far below. */
    greetFrom(spot: High | null) { greet = spot && { ...spot, t: 0 }; },
    /** Day two: a white light where none should be. k: how bright. */
    glow(spot: High & { k: number } | null) { white = spot; },
    /** speaker: who is talking now, by the name on the screen; beacon: the lamp of the node; home: the flood light of the yard seen from the hill, k 0 to 1. */
    update(dt: number, player: THREE.Vector3, speaker: string | undefined, beacon: THREE.Vector3 | null, home: High & { k: number } | null) {
      const me = player; let i = 0; px.value = ctx.renderer.getPixelRatio() * innerHeight / (2 * Math.tan(ctx.camera.fov * Math.PI / 360)); let lamp: [Point, number, Rgb, number, V3] | null = null;
      for (const [m, s] of on) {
        s.t += dt; s.since += dt; const p = people?.position(id(m, 0)), who = WHO[m];
        who.forEach((w, k: number) => { const talks = !!speaker && (m === 'child' ? k === 1 && speaker === 'Mutter' : m === 'light' ? speaker.startsWith('Mann') : m === 'neighbour' ? speaker === 'Nachbarin' : speaker === 'Nachbar'); if (!!s[`talk${k}`] !== talks) { s[`talk${k}`] = talks; people?.setAction(id(m, k), talks ? 'talk' : 'idle'); if (w.pose === 'listen') people?.setPose(id(m, k), talks ? null : 'listen'); } });
        if (p && s.does !== 'leave' && s.does !== 'home' && m !== 'light' && Math.hypot(p.x - me.x, p.z - me.z) < 14) people!.face(id(m, 0), Math.atan2(me.x - p.x, me.z - p.z)), who[1] && people!.face(id(m, 1), Math.atan2(me.x - p.x, me.z - p.z)); else if (p && s.does === null && m !== 'light') people!.face(id(m, 0), s.spot.yaw);
        if (p) {
          const y = terrain.heightAt(p.x, p.z), a = Math.sin(p.facing), c = Math.cos(p.facing), hand = (f: number, r: number, h: number): V3 => [p.x + a * f - c * r, y + h, p.z + c * f + a * r], flick = .86 + .14 * Math.sin(s.t * 11) * Math.sin(s.t * 6.3); // r: to the right of the person
          if (m === 'neighbour' || m === 'light') { const q = hand(.40, .10, m === 'light' ? 1.16 : 1.26); put(i++, ...q, 1.5, WARM, flick); lamp = [p, q[1], WARM, flick, q]; }
          else if (m === 'child') { const k = s.does === 'flash' ? 0 : s.does === 'joy' ? morse(s.since % LOOP) : morse(s.t % LOOP), q = hand(.62, .02, .34); put(i++, ...q, 2.6, WHITE, k * 1.5 + .02); lamp = [{ x: q[0], z: q[2] }, q[1] - .15, WHITE, k * .9 + .04, q]; }
          else if (m === 'radio') { const q = hand(.34, .04, 1.26); put(i++, ...q, .05, WARM, .8); lamp = [p, q[1], WARM, .18, q]; }
        }
        if (s.eyes) { // two points that throw the light of the player's lamp back; closed now and then
          const e = s.eyes, run = s.does === 'flee' || s.does === 'home' ? Math.min(1, s.since / (s.does === 'flee' ? .9 : 1.6)) : 0, to = s.does === 'home' && p ? p : { x: e.x + (s.spot.flee?.x ?? 0), z: e.z + (s.spot.flee?.z ?? 0) }, x = e.x + (to.x - e.x) * run, z = e.z + (to.z - e.z) * run, d = Math.hypot(x - me.x, z - me.z) || 1, rx = (z - me.z) / d, rz = -(x - me.x) / d, y = terrain.heightAt(x, z) + (m === 'fox' ? .42 : .26) + .16 * Math.abs(Math.sin(run * 9)), open = run < 1 && (run > 0 || s.t % 3.1 > .13) ? Math.min(1, 26 / d) * 1.25 : 0;
          const grow = Math.min(3, Math.max(1, d * 80 * ctx.renderer.getPixelRatio() / px.value)); // far away they are drawn further apart, or a small screen shows one speck
          if (run < 1) for (const o of [-.036, .036]) put(i++, x + rx * o * grow, y, z + rz * o * grow, .040 * grow, GREEN, open);
        }
      }
      if (beacon) put(i++, beacon.x, beacon.y, beacon.z, .42, [.16, 1, .40], .8); // the lamp of the node
      if (white) { put(i++, white.x, white.y, white.z, (ctx.quality.name === 'low' ? 5 : 3.2) * (1 + Math.max(0, me.distanceTo(new THREE.Vector3(white.x, white.y, white.z)) - 20) / 40), WHITE, white.k); lamp ??= [white, white.y, WHITE, white.k, [white.x, white.y, white.z]]; }
      if (home) { const c = ctx.camera.position, n = .12, big = ctx.quality.name === 'low'; put(i++, c.x + (home.x - c.x) * n, c.y + (home.y - c.y) * n, c.z + (home.z - c.z) * n, (big ? 80 : 20) * n, WARM, home.k * (big ? 2 : 1.4)); } // on phones the yard itself is too far away to be drawn; so the glow hangs in the same direction, close by
      if (greet && (greet.t += dt) < 26) { const k = morse(greet.t % LOOP); put(i++, greet.x, greet.y, greet.z, 9, WHITE, k * 1.3); } else greet = null;
      while (i < N) siz[i++] = 0; for (const n of ['position', 'glow', 'size']) g.attributes[n].needsUpdate = true;
      if (lamp) { light(lamp[0], lamp[1], lamp[2], lamp[3]); lit = true; } else if (lit) { lit = false; lampLight.value[LAMP].set(0, -999, 0, 0); pool.material.uniforms.c.value.setScalar(0); }
      pool.visible = lit; mat.depthTest = !greet;
      if (flash >= 0) { flash += dt; const over = flash > BLINK.length * DIT + .25; torch.intensity = over ? 11 : morse(flash) ? 15 : 0; if (over) flash = -1; }
    },
    /** The flashing of the player's own lamp is over at once. */
    reset() { if (flash >= 0) { flash = -1; torch.intensity = 11; } greet = null; },
  };
}
