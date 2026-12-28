import test from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../src/core/bus.ts';
import type { Events } from '../src/core/events.ts';
import type { People } from '../src/people/people.ts';
import { readFileSync } from 'node:fs';
import { YARD, createYardTalk } from '../src/world/yard-talk.ts';

test('somebody in the yard turns to the player, says one sentence that fits, and turns back', () => {
  const bus = createBus(), face: unknown[] = [], said: Events['aside:say']['lines'] = []; bus.on('aside:say', ({ lines }) => said.push(...lines));
  const people = { position: (id: string) => (id === 'f1' ? { x: 0, z: 0 } : null), face: (id: string, a: unknown) => face.push(a) } as unknown as People, t = createYardTalk({ bus, people, crowd: { f1: 1 } }), me = { x: 0, z: 2 };
  t.update(0.1, me, 'request'); assert.deepEqual(t.focus(me, 0), ['yard:f1', 'Ansprechen']); assert.equal(t.focus(me, Math.PI), null, 'not behind the back');
  bus.emit('player:interact', { id: 'yard:f1' }); assert.equal(said[0].text, YARD.f1.first); assert.ok(said[0].quiet); assert.equal(face[0], 0); assert.equal(t.focus(me, 0), null, 'once');
  for (let i = 0; i < 80; i++) t.update(0.1, me, 'request'); assert.equal(face.at(-1), 1); bus.emit('light:out', { restored: false }); assert.ok(t.focus(me, 0)); bus.emit('player:interact', { id: 'yard:f1' }); assert.equal(said[1].text, YARD.f1.dark);
});
test('everybody has a sentence for every moment', () => { for (const [id, p] of Object.entries(YARD)) for (const k of ['name', 'first', 'way', 'dark', 'end'] as const) assert.ok(p[k]?.length > 3 && p[k].length < 110, `${id} ${k}`); });
test('name and figure fit: a man looks like a man, a woman like a woman', () => {
  const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), scene = read('world/scene.ts'), models = read('people/tools/models.ts');
  for (const [id, p] of Object.entries(YARD)) {
    const [, role, rest] = scene.match(new RegExp(`\\['${id}', '(\\w+)'([^\\n]*?)(?=\\], \\['|\\],\\n)`))!, figure = rest.match(/model: '(\w+)'/)?.[1] ?? role; assert.equal(p.figure, figure, id);
    assert.equal(models.match(new RegExp(`\\b${figure}: \\{[^\\n]*?g: '(\\w)'`))![1], p.sex, id); assert.equal(/in$|Frau/.test(p.name.split(' ')[0]), p.sex === 'f', p.name);
  }
});
