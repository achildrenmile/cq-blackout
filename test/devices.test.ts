import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, HANDHELD, KIT, OPERATORS, type DeviceId } from '../src/radio/operators.ts';
import { DEVICES, KEYBOARD, KEYPAD, deviceOf, handwear, wearsOf } from '../src/world/devices.ts';
import { layHand } from '../src/world/hand-mesh.ts';
import { noteChat, type Note } from '../src/world/hand-screen.ts';
import { SEASONS, WEATHER, setClimate } from '../src/core/climate.ts';
import type { Season } from '../src/core/events.ts';

test('every mode has its device, only the two amateur bands share one', () => {
  for (const [id, m] of Object.entries(HANDHELD)) assert.ok(DEVICES[m.device] && KIT[m.device], id);
  assert.equal(new Set(OPERATORS.free.modes.map(deviceOf)).size, 3); assert.equal(deviceOf('vhf'), deviceOf('uhf')); assert.equal(deviceOf(undefined), 'pmr');
  assert.deepEqual(Object.values(GROUPS).flatMap((g) => g.modes).sort(), Object.keys(HANDHELD).sort());
  assert.ok(DEVICES.cb.h > DEVICES.ham.h && DEVICES.ham.h > DEVICES.pmr.h, 'CB is the biggest, PMR the smallest');
});

test('gloves in winter, never in summer, and by temperature in between', () => {
  for (const s of Object.keys(SEASONS) as Season[]) for (const w of Object.values(WEATHER[s])) for (const before of [null, 'half', 'bare'] as const) { const wear = handwear(s, w.temp, before); assert.ok(wearsOf(s).includes(wear)); if (s === 'winter') assert.equal(wear, 'full'); if (s === 'summer') assert.equal(wear, 'bare'); }
  assert.equal(handwear('autumn', 5), 'half'); assert.equal(handwear('autumn', 10), 'bare'); assert.equal(handwear('spring', 7, 'half'), 'half'); assert.equal(handwear('spring', 7, 'bare'), 'bare');
});

test('each device has a shape and a hand that fits it, in every season', () => {
  for (const season in SEASONS) {
    setClimate(season); const { bodies, hands } = layHand(); assert.deepEqual(Object.keys(hands), wearsOf(season));
    for (const id of Object.keys(DEVICES) as DeviceId[]) for (const a of [bodies[id], ...Object.values(hands).flatMap((h) => [h[id].hand, h[id].thumb])]) { if (!a) continue; assert.ok(a.position.length > 900 && a.position.length === a.normal.length && a.position.length === a.color.length); assert.ok(a.position.every(Number.isFinite) && a.normal.every(Number.isFinite), `${season} ${id}`); }
  }
  setClimate();
});

test('all keys lie on the case', () => {
  for (const [d, keys] of [[DEVICES.mesh, KEYBOARD.rows], [DEVICES.ham, KEYPAD]] as const) for (const [t, x, y] of keys) { assert.ok(Math.abs(x) < d.w / 2 && Math.abs(y - d.y) < d.h / 2, t); assert.ok(Math.abs(x - d.print.x) < d.print.w / 2 && Math.abs(y - d.print.y) < d.print.h / 2, t); }
});

test('the text device keeps what was written, by whom, and only the last messages', () => {
  const chat: Note[] = []; noteChat(chat, { text: 'An Leitstelle: „Funkbrücke 7 hat eine Meldung.“' }); noteChat(chat, { text: 'Leitstelle: „Wir lesen mit. Bitte Meldung senden.“' }); noteChat(chat, { text: 'Bereit.' });
  assert.deepEqual(chat, [{ text: 'Funkbrücke 7 hat eine Meldung.', mine: true }, { text: 'Wir lesen mit. Bitte Meldung senden.', mine: false }]);
  for (let i = 0; i < 9; i++) noteChat(chat, { text: `Leitstelle: „${i}“` }); assert.equal(chat.length, 6);
  for (const text of ['Dein Node hat dich gehört. Die Leitstelle schreibt: „Wir lesen mit.“', 'Die Leitstelle hat dich direkt gehört und schreibt: „Wir lesen mit.“']) { const c: Note[] = []; noteChat(c, { text }); assert.deepEqual(c, [{ text: 'Wir lesen mit.', mine: false }]); }
  const own: Note[] = []; noteChat(own, { text: 'Du schreibst an alle: „Ist da wer?“' }); assert.ok(own[0].mine);
});
