import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { comb, MODEL, PAD } from '../src/people/wardrobe.ts';
import { unpack, type BodyHead } from '../src/people/pack.ts';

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

test('without the winter padding everybody has the shape of the model again: seams stay closed, nothing moves further than the padding is thick', async () => {
  const zlib = await import('node:zlib'), dir = new URL('../public/models/people/', import.meta.url);
  for (const name of Object.keys(MODEL)) {
    const { head, view } = await unpack<BodyHead>(new Response(zlib.gunzipSync(fs.readFileSync(new URL(`${name}.bin`, dir))))), n = head.verts, pos = view(Int16Array, n * 3); view(Uint16Array, n * 2); for (const l of head.lods) view(Uint16Array, l); view(Int8Array, n * 3); view(Uint8Array, n * 4); view(Uint8Array, n * 4);
    assert.equal(head.pad, 1, name); const pad = view(Int8Array, n * 3), at = new Map<string, string>(); let thick = 0, open = 0;
    for (let i = 0; i < n; i++) { const p = [...pos.subarray(i * 3, i * 3 + 3)].join(), d = [...pad.subarray(i * 3, i * 3 + 3)]; thick = Math.max(thick, Math.hypot(...d) * PAD); if (at.has(p) && at.get(p) !== d.join()) open++; at.set(p, d.join()); }
    assert.ok(thick > 0.009 && thick < 0.019, `${name}: ${thick}`); assert.ok(open <= 4, `${name}: ${open} open seams`);
  }
});
