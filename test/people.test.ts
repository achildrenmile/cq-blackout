import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { comb } from '../src/people/wardrobe.ts';

const read = (f: string) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
test('nobody is there twice: model and face are unique in the rooms, in the yard and on the rounds', () => {
  const faces = Object.fromEntries([...read('people/looks.ts').match(/ROOM_FACES = \{(.*?)\}/)![1].matchAll(/(\w+): (\d)/g)].map((m) => [m[1], +m[2]])), seen = new Map();
  const add = (id: string, model: string, face: number | string) => { const k = `${model}/${face}`; assert.ok(!seen.has(k), `${id} looks like ${seen.get(k)}: ${k}`); seen.set(k, id); };
  const rooms = [...read('world/interior-life.ts').matchAll(/\['(\w+)', 'crowd', '\w+',[^\]]*?\{ model: '(\w+)' \}\]/g)]; assert.ok(rooms.length >= 10);
  assert.match(read('world/interior-life.ts'), /\['mitzi', MITZI\.role, .*model: MITZI\.model/); for (const f of fs.readdirSync(new URL('../src/', import.meta.url), { recursive: true, encoding: 'utf8' }).filter((n) => n.endsWith('.ts') && !n.endsWith('mitzi.ts'))) assert.ok(!/(model|role): '(dispatcher)'/.test(read(f)), `${f}: the figure of Mitzi is hers alone`);
  for (const [, id, model] of rooms) { assert.ok(id in faces, `${id} has no face`); add(id, model, faces[id]); }
  const yard = [...read('world/scene.ts').matchAll(/\['(\w+)', 'crowd',.*?\{ model: '(\w+)', look: \{ face: (\d) \} \}\]/g)]; assert.ok(yard.length >= 11); for (const [, id, model, face] of yard) add(id, model, face);
  const rounds = [...read('people/patrol.ts').matchAll(/id: '(v\d)', model: '(\w+)', look: \{[^}]*face: (\d) \}/g)]; assert.equal(rounds.length, 3); for (const [, id, model, face] of rounds) add(id, model, face);
  const variants = Object.fromEntries([...read('people/looks.ts').matchAll(/^ {2}(\w+): (\[\{.*\]),$/gm)].map((m) => [m[1], (m[2].match(/\{/g) ?? []).length])); for (const k of seen.keys()) { const [m, f] = k.split('/'); assert.ok(+f < variants[m], k); }
});

test('strands that look like splinters are left out, everything else stays', () => {
  const at = (u: number, v: number) => [u * 65535, v * 65535], uv = Uint16Array.from([...at(.7, .1), ...at(.8, .1), ...at(.7, .2), ...at(.2, .1), ...at(.3, .1), ...at(.2, .2)]), ix = Uint16Array.of(0, 1, 2, 3, 4, 5);
  assert.deepEqual([...comb('man1', ix, uv)], [3, 4, 5]); assert.deepEqual([...comb('resident', ix, uv)], [3, 4, 5]); assert.equal(comb('woman1', ix, uv), ix);
});
