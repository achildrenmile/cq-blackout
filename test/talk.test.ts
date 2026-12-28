import test from 'node:test';
import assert from 'node:assert/strict';
import { ease, frame } from '../src/core/talk.ts';

const half = Math.tan(34 * Math.PI / 180);
/** Where a height over the camera is in the picture: 0 top, 1 bottom. */
const row = (up: number, away: number, { pitch, zoom }: { pitch: number; zoom: number }) => (1 - Math.tan(Math.atan2(up, away) - pitch) / (half / zoom)) / 2;

test('head and upper body stay above the dialog box, standing or sitting, near or far', () => {
  for (const [name, box] of [['1280x720', 399 / 720], ['844x390', 0.42]] as const) for (const up of [0, -0.45]) for (const away of [1.9, 2.6, 3.4, 6, 12]) {
    const f = frame({ away, up, half, free: [0.05, box - 0.02] });
    assert.ok(row(up + 0.2, away, f) > 0.03, `${name} head cut off at ${away} m`);
    assert.ok(row(up - 0.55, away, f) < box, `${name} body covered at ${away} m`);
  }
});

test('the camera starts and stops softly and does not overshoot', () => {
  const v = { x: 0, v: 0 }; let last = 0, step = 0; ease(v, 1, 0.55, 1 / 60); assert.ok(v.x < 0.01);
  for (let i = 0; i < 180; i++) { ease(v, 1, 0.55, 1 / 60); assert.ok(v.x >= last - 1e-9 && v.x < 1.001); step = Math.max(step, v.x - last); last = v.x; } assert.ok(v.x > 0.99 && step < 0.03);
});
