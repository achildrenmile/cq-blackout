import type { PerspectiveCamera } from 'three';
import type { Bus } from './bus.ts';
import type { Player } from './player.ts';
// Turns the player's eyes to whoever speaks. Softly, and only as long as the player does not look around.
const HEAD = 0.2, CHEST = 0.75; // metres over and under the eyes that belong in the picture
const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/** x: where it is, v: how fast it moves */
export type Spring = { x: number; v: number };
/** Moves v.x towards `to` like a door closer: starts and stops softly. t: seconds it takes, about. */
export function ease(v: Spring, to: number, t: number, dt: number) {
  const w = 2 / t, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = v.x - to, s = (v.v + w * d) * dt;
  v.v = (v.v - w * s) * k; v.x = to + (d + s) * k;
}
/**
 * Pitch and zoom that put head and upper body of somebody into the free part of the picture.
 * back: distance from which both fit, two to three metres.
 * away: metres, up: height of the eyes over the camera, half: tangent of half the field of view, free: [top, bottom] as parts of the height.
 */
export function frame({ away, up, half, free: [top, bottom] }: { away: number; up: number; half: number; free: [number, number] }) {
  const zoom = Math.min(2, Math.max(1, away / 3.4)), h = half / zoom, y = (f: number) => 1 - 2 * f, high = Math.atan2(up + HEAD, away), low = Math.atan2(up - CHEST, away);
  const over = low - Math.atan(y(bottom) * h), whole = high - Math.atan(y(top) * h); // body just above the box, no part of the head cut off; if both do not fit, the face counts
  return { back: Math.min(3, Math.max(1.9, (HEAD + CHEST) / ((bottom - top) * 2 * half))), pitch: Math.max(-0.9, Math.min(0.5, Math.max(whole, Math.min(over, Math.atan2(up - 0.2, away))))), zoom };
}

type Env = { player: Pick<Player, 'pos' | 'yaw' | 'pitch' | 'hands' | 'turn' | 'nudge'>; camera: PerspectiveCamera; bus: Bus; speaker: (name: string) => { x: number; y: number; z: number } | null | undefined };
/** env: { player, camera, bus, speaker(name) -> { x, y, z } of the eyes or null, } */
export function createTalk({ player, camera, bus, speaker }: Env) {
  const yaw = { x: 0, v: 0 }, pitch = { x: 0, v: 0 }, zoom = { x: 1, v: 0 };
  let name: string | null = null, hands = player.hands, back = 0, box = 0.6, look = 0, on = false;
  const face = () => document.querySelector('.cq-ui .dialog .box');
  bus.on('dialog', (d) => { name = d.speaker ?? null; look = 0; hands = player.hands; });
  for (const t of ['dialog:close', 'form:open', 'end'] as const) bus.on(t, () => { if (name) back = 1.2; name = null; });
  for (const t of ['ui:start', 'ui:restart'] as const) bus.on(t, () => { name = null; back = 0; });
  function to(dt: number, t: number, a: number | null, p: number, z: number) {
    if (!on) { on = true; yaw.v = pitch.v = zoom.v = 0; } yaw.x = player.yaw; pitch.x = player.pitch;
    if (a !== null) ease(yaw, yaw.x + wrap(a - yaw.x), t, dt); ease(pitch, p, t, dt); player.turn(yaw.x, pitch.x); lens(dt, z, t);
  }
  function lens(dt: number, z: number, t = 0.5) { if (z === 1 && zoom.x === 1) return; ease(zoom, z, t, dt); if (z === 1 && Math.abs(zoom.x - 1) < 0.002) zoom.x = 1; camera.zoom = zoom.x; camera.updateProjectionMatrix(); }
  return {
    get active() { return on; },
    /** Before player.update(). */
    update(dt: number) {
      if (!dt) return; if (player.hands !== hands) { hands = player.hands; back = 0; }
      if (name) {
        const p = speaker(name); if (!p) { lens(dt, 1); return; }
        if ((look -= dt) < 0) { look = 0.2; const r = face()?.getBoundingClientRect(); if (r?.height) box = r.top / innerHeight; }
        const x = p.x - player.pos.x, z = p.z - player.pos.z, away = Math.hypot(x, z) || 0.01, f = frame({ away, up: p.y - camera.position.y, half: Math.tan(camera.fov * Math.PI / 360), free: [0.05, box - 0.02] });
        to(dt, 0.55, Math.atan2(-x, -z), f.pitch, f.zoom); if (away < f.back - 0.03) player.nudge(-x / away, -z / away, Math.min(1, (f.back - away) * 3) * dt); return;
      }
      if (back > 0) { back -= dt; to(dt, 0.6, null, Math.max(player.pitch, -0.06), 1); return; } // look up again after the talk
      on = false; lens(dt, 1);
    },
  };
}
