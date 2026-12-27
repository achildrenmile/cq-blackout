import * as THREE from 'three';
import type { Bus } from './bus.ts';
const SENS = 0.0024; // radians per pixel
const WALK = 3.8, RUN = 7.2; // brisk: the way up the hill is about 650 m
type Point = { x: number; z: number };
type Ground = { heightAt: (x: number, z: number) => number; bounds: { minX: number; maxX: number; minZ: number; maxZ: number } };
export type Player = ReturnType<typeof createPlayer>;
// First-person body. Input arrives on the bus, so keyboard, touch, gamepad and tests all drive it the same way.
export function createPlayer(ctx: { bus: Bus; camera: THREE.PerspectiveCamera; scene: THREE.Scene }, { terrain, collide }: { terrain: Ground; collide: (pos: Point, radius: number) => Point }) {
  const { bus, camera, scene } = ctx, pos = new THREE.Vector3(), vel = new THREE.Vector2(), move = { x: 0, y: 0 };
  let yaw = 0, pitch = 0, run = false, frozen = false, stride = 0, groundY = 0, hands = 0, spin: { k: number; time: number } | null = null;
  camera.rotation.order = 'YXZ'; scene.add(camera);
  const torch = new THREE.SpotLight(0xfff0d8, 11, 60, 0.62, 1, 0.95); torch.position.set(0.22, -0.28, 0); torch.target.position.set(0.05, -0.75, -7); camera.add(torch, torch.target);
  bus.on('input:move', ({ x, y }) => { move.x = x; move.y = y; });
  bus.on('input:look', ({ dx, dy }) => { if (frozen) return; hands++; yaw -= dx * SENS; pitch = Math.max(-1.35, Math.min(1.35, pitch - dy * SENS)); });
  bus.on('input:turn', ({ time }) => { if (frozen || spin) return; hands++; if (time > 0) spin = { k: 0, time }; else yaw += Math.PI; }); // half a turn, in so many seconds
  bus.on('input:run', ({ on }) => { run = on; });
  return {
    pos, torch, get yaw() { return yaw; }, get pitch() { return pitch; }, get speed() { return vel.length(); },
    place(x: number, z: number, face = 0) { pos.set(x, terrain.heightAt(x, z), z); groundY = pos.y; yaw = face; pitch = 0; spin = null; vel.set(0, 0); },
    /** Counts how often the player looked around himself, so talk.ts never works against him. */
    get hands() { return hands; },
    turn(y: number, p: number) { yaw = y; pitch = p; spin = null; },
    /** One small step for a better view, stopped by everything that stops the player. */
    nudge(dx: number, dz: number, d: number) { const q = collide({ x: pos.x + dx * d, z: pos.z + dz * d }, 0.38); pos.x = q.x; pos.z = q.z; },
    freeze(v: boolean) { frozen = v; if (v) { move.x = move.y = 0; } },
    update(dt: number) {
      if (spin) { const e = (k: number) => k * k * (3 - 2 * k), was = spin.k; spin.k = Math.min(1, was + dt / spin.time); yaw += Math.PI * (e(spin.k) - e(was)); if (spin.k === 1) spin = null; }
      const l = Math.hypot(move.x, move.y), k = frozen || l < 0.05 ? 0 : Math.min(1, l) / l, top = run ? RUN : WALK, s = Math.sin(yaw), c = Math.cos(yaw), mx = move.x * k, my = move.y * k; // y: forward
      const slope = Math.max(0, (terrain.heightAt(pos.x + vel.x * 0.4, pos.z + vel.y * 0.4) - groundY)) * 0.35, v = top * Math.max(0.55, 1 - slope), a = 1 - Math.exp(-dt * 9);
      vel.x += ((mx * c - my * s) * v - vel.x) * a; vel.y += ((-mx * s - my * c) * v - vel.y) * a;
      const d = Math.hypot(vel.x, vel.y) * dt, n = Math.max(1, Math.ceil(d / 0.2));
      for (let i = 0; i < n; i++) { const q = collide({ x: pos.x + (vel.x * dt) / n, z: pos.z + (vel.y * dt) / n }, 0.38); pos.x = q.x; pos.z = q.z; }
      const b = terrain.bounds; pos.x = Math.min(b.maxX - 30, Math.max(b.minX + 30, pos.x)); pos.z = Math.min(b.maxZ - 30, Math.max(b.minZ + 30, pos.z));
      groundY = terrain.heightAt(pos.x, pos.z); pos.y += (groundY - pos.y) * (1 - Math.exp(-dt * 18));
      const before = Math.floor(stride); stride += d / (run ? 1.3 : 0.92); if (Math.floor(stride) !== before && vel.length() > 0.5) bus.emit('player:step', {});
      const sway = Math.min(1, vel.length() / 3); camera.position.set(pos.x, pos.y + 1.68 + Math.sin(stride * 2 * Math.PI) * 0.022 * sway, pos.z); camera.rotation.set(pitch, yaw, Math.sin(stride * Math.PI) * 0.0022 * sway);
    },
  };
}
