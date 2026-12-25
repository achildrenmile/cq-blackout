// Turns the player's eyes to whoever speaks, and to the ambulance when it comes. Softly, and only as long as the player does not look around.
const HEAD = 0.2, CHEST = 0.75; // metres over and under the eyes that belong in the picture
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/** Moves v.x towards `to` like a door closer: starts and stops softly. t: seconds it takes, about. */
export function ease(v, to, t, dt) {
  const w = 2 / t, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = v.x - to, s = (v.v + w * d) * dt;
  v.v = (v.v - w * s) * k; v.x = to + (d + s) * k;
}
/**
 * Pitch and zoom that put head and upper body of somebody into the free part of the picture.
 * back: distance from which both fit, two to three metres.
 * away: metres, up: height of the eyes over the camera, half: tangent of half the field of view, free: [top, bottom] as parts of the height.
 */
export function frame({ away, up, half, free: [top, bottom] }) {
  const zoom = Math.min(2, Math.max(1, away / 3.4)), h = half / zoom, y = (f) => 1 - 2 * f, high = Math.atan2(up + HEAD, away), low = Math.atan2(up - CHEST, away);
  const over = low - Math.atan(y(bottom) * h), whole = high - Math.atan(y(top) * h); // body just above the box, no part of the head cut off; if both do not fit, the face counts
  return { back: Math.min(3, Math.max(1.9, (HEAD + CHEST) / ((bottom - top) * 2 * half))), pitch: Math.max(-0.9, Math.min(0.5, Math.max(whole, Math.min(over, Math.atan2(up - 0.2, away))))), zoom };
}

/** env: { player, camera, bus, speaker(name) -> { x, y, z } of the eyes or null, car() -> { x, z, y, driving } or null, still() -> nobody steers and no panel is open } */
export function createTalk({ player, camera, bus, speaker, car, still }) {
  const yaw = { x: 0, v: 0 }, pitch = { x: 0, v: 0 }, zoom = { x: 1, v: 0 };
  let name = null, hands = player.hands, quiet = 0, left = false, seen = 9, show = 0, back = 0, box = 0.6, look = 0, on = false;
  const face = () => document.querySelector('.cq-ui .dialog .box');
  bus.on('dialog', (d) => { name = d.speaker ?? null; look = 0; hands = player.hands; });
  for (const t of ['dialog:close', 'form:open', 'end']) bus.on(t, () => { if (name) back = 1.2; name = null; });
  for (const t of ['ui:start', 'ui:restart']) bus.on(t, () => { name = null; left = false; back = show = 0; seen = 9; });
  bus.on('help:arrived', ({ requestId, restored }) => { if (requestId === 'insulin' && !restored && seen > 2 && car()) show = 1.7; }); // whoever missed it sees it first
  function to(dt, t, a, p, z) {
    if (!on) { on = true; yaw.v = pitch.v = zoom.v = 0; } yaw.x = player.yaw; pitch.x = player.pitch;
    if (a !== null) ease(yaw, yaw.x + wrap(a - yaw.x), t, dt); ease(pitch, p, t, dt); player.turn(yaw.x, pitch.x); lens(dt, z, t);
  }
  function lens(dt, z, t = 0.5) { if (z === 1 && zoom.x === 1) return; ease(zoom, z, t, dt); if (z === 1 && Math.abs(zoom.x - 1) < 0.002) zoom.x = 1; camera.zoom = zoom.x; camera.updateProjectionMatrix(); }
  return {
    get active() { return on; },
    /** Before player.update(). */
    update(dt) {
      if (!dt) return; const mine = player.hands !== hands; if (mine) { hands = player.hands; quiet = 0; back = 0; } else quiet += dt; if (!still()) quiet = 0;
      const v = car(), dx = v ? v.x - player.pos.x : 0, dz = v ? v.z - player.pos.z : 0, far = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz);
      seen = v && far < 40 && Math.abs(wrap(a - player.yaw)) < 0.45 ? 0 : seen + dt;
      if (name) {
        if (show > 0 && v) { show -= dt; to(dt, 0.5, a, -0.06, 1); return; }
        const p = speaker(name); if (!p) { lens(dt, 1); return; }
        if ((look -= dt) < 0) { look = 0.2; const r = face()?.getBoundingClientRect(); if (r?.height) box = r.top / innerHeight; }
        const x = p.x - player.pos.x, z = p.z - player.pos.z, away = Math.hypot(x, z) || 0.01, f = frame({ away, up: p.y - camera.position.y, half: Math.tan(camera.fov * Math.PI / 360), free: [0.05, box - 0.02] });
        to(dt, 0.55, Math.atan2(-x, -z), f.pitch, f.zoom); if (away < f.back - 0.03) player.nudge(-x / away, -z / away, Math.min(1, (f.back - away) * 3) * dt); return;
      }
      if (v?.driving) { // it comes round the corner: look there, if the player has nothing else to do
        if (mine) left = true; if (!left && far < 45 && quiet > 0.8) { to(dt, 0.9, a, -0.04, 1); return; }
      } else if (!v) left = false;
      if (back > 0) { back -= dt; to(dt, 0.6, null, Math.max(player.pitch, -0.06), 1); return; } // look up again after the talk
      on = false; lens(dt, 1);
    },
  };
}
