// The closing scene without a picture: who says that she rides along gets into the ambulance, and nobody stands in the yard afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
import { createBus } from '../src/core/bus.ts';
import { LEVELS } from '../src/core/quality.ts';

// The farm of one picture draws itself with files that only Vite can load; here nobody looks at it
registerHooks({ load: (url, context, next) => (url.endsWith('/world/farm.ts') ? { format: 'module', source: 'export const farmAt = (p) => p, createFarm = () => ({ show() {}, hide() {}, prepare() {} });', shortCircuit: true } : next(url, context)) });
const { createClosing } = await import('../src/story/closing.ts');
type Args = Parameters<typeof createClosing>;
/** Everything the scene asks for, noted down instead of drawn. The yard lies at 0, 0 and is not turned. */
function yard() {
  const seen: string[] = [], here = new Map<string, { x: number; z: number; to?: [number, number] }>(), none = () => {};
  const people = new Proxy({
    spawn: ({ id, x, z }: { id: string; x: number; z: number }) => { here.set(id, { x, z }); seen.push(`spawn ${id}`); },
    remove: (id: string) => { if (here.delete(id)) seen.push(`remove ${id}`); },
    walkTo: (id: string, x: number, z: number) => { here.get(id)!.to = [x, z]; seen.push(`walk ${id}`); },
  } as Record<string, unknown>, { get: (o, k: string) => o[k] ?? none });
  const cars = { spawn: ({ id }: { id: string }) => seen.push(`car ${id}`), remove: none, lights: none, headlights: none, drive: (id: string, way: { x: number; z: number }[]) => seen.push(`drive ${id} ${Math.round(way.at(-1)!.x)}`) };
  here.set('moser', { x: 1.6, z: 6.2 });
  const life = { figure: { role: 'resident' }, wait: none, gone: () => { if (here.delete('moser')) seen.push('gone moser'); } };
  const world = {
    site: { world: (x: number, z: number) => ({ x, z }), yaw: 0, base: 0 }, city: { setRoads: none, setCandles: none }, terrain: { heightAt: () => 0 }, sky: { dim: {} }, scenery: { people, cars, life, stage: {} }, audio: { squelch: none, door: () => seen.push('door') }, music: {}, compile: () => seen.push('compile'),
    voice: { line: async () => true, stop: none }, ui: { cinema: { begin: none, end: none, black: none, title: none, caption: (text?: string) => { if (text) seen.push(`says ${text}`); } } },
  };
  const ctx = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), bus: createBus(), quality: LEVELS.medium };
  Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720 });
  return { closing: createClosing(...[ctx, world] as unknown as Args), seen, here, bus: ctx.bus };
}
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

test('Frau Moser says that she may ride along, gets into the ambulance, and the yard is empty of her', async () => {
  const { closing, seen, here } = yard(); let over = false; void closing.start({ time: '18:40', cases: ['insulin', 'blankets', 'lift'] }).then(() => { over = true; });
  for (let i = 0; i < 1200 && !over; i++) { closing.update(0.1); await settle(); }
  assert.ok(over, 'the scene comes to its end'); const at = (what: string) => { const i = seen.findIndex((e) => e.startsWith(what)); assert.ok(i >= 0, `${what} is missing in ${seen.join(', ')}`); return i; };
  const said = at('says Der Wagen ist da! Um das Insulin kümmern sie sich, und ich darf gleich mitfahren.'), gone = at('gone moser'), walks = at('walk end:moser'), inside = at('remove end:moser'), door = at('door'), off = at('drive end:ambulance -105');
  assert.ok(said < gone && gone < walks && walks < inside && inside < door && door < off, seen.join(', '));
  assert.deepEqual([...here.keys()].filter((id) => id.includes('moser')), [], 'she is nowhere in the yard');
});

test('she is gone too when the player skips the scene', async () => {
  const { closing, here } = yard(); let over = false; void closing.start({ time: '18:40', cases: ['insulin', 'blankets', 'lift'] }).then(() => { over = true; });
  for (let i = 0; i < 20; i++) { closing.update(0.1); await settle(); } closing.skip(); await settle();
  assert.ok(over); assert.deepEqual([...here.keys()], [], 'nobody is left behind');
});
test('the ambulance of day two does not wake the closing scene of day one', () => {
  const two = yard(); two.bus.emit('help:dispatched', { requestId: 'tablets', vehicle: 'ambulance' }); assert.deepEqual(two.seen, []);
  const one = yard(); one.bus.emit('help:dispatched', { requestId: 'insulin', vehicle: 'ambulance' }); assert.ok(one.seen.includes('spawn end:medic') && one.seen.includes('compile'));
});
