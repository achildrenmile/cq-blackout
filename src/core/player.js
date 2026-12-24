import * as THREE from 'three';
const SENS = 0.0024; // radians per pixel
const WALK = 3.8, RUN = 7.2; // brisk: the way up the hill is about 650 m
// First-person body. Input arrives on the bus, so keyboard, touch, gamepad and tests all drive it the same way.
export function createPlayer(ctx, { terrain, collide }) {
  const { bus, camera, scene } = ctx, pos = new THREE.Vector3(), vel = new THREE.Vector2(), move = { x: 0, y: 0 };
  let yaw = 0, pitch = 0, run = false, frozen = false, stride = 0, groundY = 0, aim = null;
  camera.rotation.order = 'YXZ'; scene.add(camera);
  const torch = new THREE.SpotLight(0xfff0d8, 110, 60, 0.5, 0.75, 1.55); torch.position.set(0.22, -0.28, 0); torch.target.position.set(0.05, -0.75, -7); camera.add(torch, torch.target);
  bus.on('input:move', ({ x, y }) => { move.x = x; move.y = y; });
  bus.on('input:look', ({ dx, dy }) => { if (frozen) return; aim = null; yaw -= dx * SENS; pitch = Math.max(-1.35, Math.min(1.35, pitch - dy * SENS)); });
  bus.on('input:run', ({ on }) => { run = on; });
  return {
    pos, torch, get yaw() { return yaw; }, get pitch() { return pitch; }, get speed() { return vel.length(); },
    place(x, z, face = 0) { pos.set(x, terrain.heightAt(x, z), z); groundY = pos.y; yaw = face; pitch = 0; aim = null; vel.set(0, 0); },
    /** Turns towards somebody and looks a little below the face, so the talk box does not cover it. */
    face(p) { aim = p ? { yaw: Math.atan2(pos.x - p.x, pos.z - p.z), pitch: -0.12 } : null; },
    freeze(v) { frozen = v; if (v) { move.x = move.y = 0; } },
    update(dt) {
      if (aim) { const k = 1 - Math.exp(-dt * 7), e = aim.yaw - yaw, d = e - 2 * Math.PI * Math.round(e / (2 * Math.PI)); yaw += d * k; pitch += (aim.pitch - pitch) * k; if (Math.abs(d) < 0.004) aim = null; }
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
