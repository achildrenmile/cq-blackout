// Day three: the power comes back quarter by quarter. power.set('linden', 'on') and the windows, street lamps, their pools of light, signs and traffic lights of that quarter follow, day or night.
// It changes what city.ts, interior.ts and sky.ts have made, as day2-light.ts does; how the light comes and goes is day3-grid.ts, which house belongs where day3-quarters.ts. Only day three may import this.
import { HUT } from './day3-hut.ts';
import * as THREE from 'three';
import { climate } from '../core/climate.ts';
import { AREAS, hidesWest, paintAreas, type AreaMap, type Quarter, type Street } from './day3-quarters.ts';
import { createGrid, type House, type PowerSave, type Supply, type Where } from './day3-grid.ts';
import { SEEWALDEN, createGlow, sunrise } from './day3-glow.ts';
import { BROWN_GLSL, PIECES, POWER_GLSL, swap, type PowerUniforms } from './day3-shader.ts';
import { createTownLights } from './day3-lamps.ts';
import { createSignals } from './day3-signals.ts';
import { CEIL, PANELS } from './interior-geo.ts';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { CityData } from './city-data.ts';

const WAVE = 3200; // metres until the light has reached everybody
const WARM = new THREE.Color(0x4a3a2c), WHITE: [number, number, number] = [1.06, 1.0, 0.90];
/** How much a quarter counts for the glow over the town, seen from the hill and the yard. */
const NEAR: Record<Quarter, number> = { mitte: 0.32, sonnwend: 0.24, spital: 0.18, linden: 0.16, west: 0.1 };

/** What this needs of the yard. */
type Yard = { readonly view: { outdoors: boolean }; power: { run(k: number): void }; interior: { root: THREE.Object3D } };
export type Power = {
  /** Switches a quarter, or 'all' of them. seconds: until the last house has light, until everything is dark, or how long tooMuch takes from the first lamp to the dark; 0 at once.
   * Without it 8, and off at once, as when the protection cuts out. Asking again for the same one does nothing, so a story may ask in every frame.
   * from: the light spreads from there, the lamp beside it first, quick at the end; without it the houses come by lot. One wave at a time for the whole town. */ set(where: Where, want: Supply, seconds?: number, from?: Point | null): void;
  /** Too little voltage: every lamp there gets browner, all together. depth 0 none .. 1 as brown as it gets, seconds until it is there (1.5). When the quarter goes dark it is over. */ sag(where: Where, depth: number, seconds?: number): void;
  /** One lamp that gets more than the others while there is a sag: 0 like all .. 1 as if nothing were wrong, for lamps within `radius` metres (14). null: over. */ relief(at: Point | null, k?: number, radius?: number): void;
  /** People switch off by themselves: share of the houses, 0..1, that go down to one lamp, one after the other within seconds (20). Back to 0 the windows come on again the same way. Street lamps stay. */ saving(where: Where, share: number, seconds?: number): void;
  /** Single streets of the west: false holds one back, its houses and its lamps (at once); true lets it come on, one house after the other (5 s). They only burn while the west has power, so hold the streets back first, then set('west', 'on', 0), then let one after the other come. The other streets of the west follow the west. */ street(name: Street, on: boolean, seconds?: number): void;
  /** true: the houses of the Zirbengasse sit by candlelight although the west has power. false: they switch a lamp on, house by house (5 s). */ candles(on: boolean, seconds?: number): void;
  /** The shine behind the ridge in the west, 0..1, at once: whoever wants it to grow or to fade sets it in every frame. Not in a save. */ ridge: number; /** The same for a first pale line where the sun will rise. */ dawn: number;
  /** How far the lights of the town reach through fog, rain and snow: 1 as the weather is, less where a scene needs the view. The same number as sky.dim.fog; day3-stage.ts sets both. Not in a save. */ sight: number;
  /** What a quarter is at. tooMuch only until it has cut out, then off. */ now(quarter: Quarter): Supply;
  /** Nothing changes there any more. */ steady(quarter: Quarter): boolean;
  /** Share of the light that burns there, 0..1. */ lit(quarter: Quarter): number;
  /** Where the switch of the Leuchtturm stands: on its generator, on zero, or on the mains, then with the ceiling lights. It does not touch the generator. */ house: House;
  /** Whether the generator runs, to be heard and seen by its exhaust, whatever hangs on it. Stopped while the switch is on it: the house is dark as well. */ engine: boolean;
  /** For the lamps of the yard: 0 while nothing feeds the house. */ readonly feed: number;
  /** For saves. */ snapshot(): PowerSave; /** At once, without coming on again. With nothing: everything dark, the house on its generator. Without `engine` it runs only if the house hangs on it. */ restore(save?: Partial<PowerSave> | null): void;
  /** Light over the town, 0..1, for the sky: fewer stars and a warm haze. */ readonly glow: number; readonly warm: THREE.Color;
  /** Lamps and houses of the town, pools of light here. */ readonly count: { lamps: number; houses: number; pools: number } | null;
  /** From loadCity(), before anything is compiled. */ town(data: CityData, wall: THREE.Material, road: THREE.Material, towers: THREE.Material): void;
  /** The yard and its rooms are there, still before anything is compiled. Resolves when the lamps of the whole town are counted. */ join(world: { data: CityData; terrain: { heightAt: HeightAt }; site: Yard; back: THREE.Object3D }): Promise<void>;
  /** Every frame, after sky, yard and look. p: the player. */ update(dt: number, t: number, p: Point): void;
};
export function createPower(ctx: Context): Power {
  const grid = createGrid(), uniforms: PowerUniforms = { saving: { value: AREAS.map(() => 0) }, relief: { value: new THREE.Vector4(0, 0, 14, 0) }, wave: { value: new THREE.Vector4(0, 0, WAVE, 0) }, areaMap: { value: null! }, areaBox: { value: new THREE.Vector4(0, 0, 1, 1) }, supply: { value: AREAS.map(() => new THREE.Vector4()) }, powerClock: { value: 0 }, dayGlow: { value: 1 } };
  const mains = { value: 0 }; let ridge = 0, dawn = 0, sight = 1, shine: ReturnType<typeof createGlow> | null = null, line: ReturnType<typeof createGlow> | null = null, site: Yard | null = null, lights: ReturnType<typeof createTownLights> | null = null, signals: ReturnType<typeof createSignals> | null = null, shown: House | null = null, look = 0;
  const people = new Map<THREE.Vector3, THREE.Vector3>(); // light on somebody in the rooms, and what it was
  const write = () => grid.looks().forEach((l, i) => { uniforms.supply.value[i].set(l.front, l.level, l.shake, l.band); uniforms.saving.value[i] = l.saving; });
  /** Wraps the shader of a material that is not compiled yet. */
  const edit = (m: THREE.Material, key: string, change: (s: THREE.WebGLProgramParametersWithUniforms) => void) => { const before = m.onBeforeCompile; m.customProgramCacheKey = () => key; m.onBeforeCompile = (s, r) => { before.call(m, s, r); Object.assign(s.uniforms, uniforms); change(s); }; };
  const vary = (s: THREE.WebGLProgramParametersWithUniforms, name: string, value: string, more = '') => { s.vertexShader = swap(swap(s.vertexShader, PIECES.common, `${PIECES.common}\n${POWER_GLSL}\nvarying vec2 ${name}; ${more}`), PIECES.begin, `${PIECES.begin}\n${name} = ${value};`); };

  /** The ceiling lamps of the Leuchtturm, those of interior-geo.ts: on the generator only three of them burn, on the mains all. mains -1: nothing feeds them. */
  function ceiling(room: THREE.Material) {
    edit(room, 'rooms with mains', (s) => {
      s.uniforms.mains = mains;
      s.fragmentShader = swap(swap(s.fragmentShader, 'void main() {', `uniform float mains; const vec2 LAMPS[${PANELS.length}] = vec2[](${PANELS.map(([x, z]) => `vec2(${x.toFixed(1)}, ${z.toFixed(1)})`).join(', ')});
        int roomOf(vec2 p){ return p.y < -6.1 ? 0 : p.x < -4.3 ? 1 : p.x > 4.3 ? 2 : 3; }
        vec3 ceilingLight(vec3 p, vec3 n, out float panel){ int own = roomOf(p.xz); float e = 0.0, many = 0.0; panel = 0.0;
          for (int i = 0; i < ${PANELS.length}; i++) { if (roomOf(LAMPS[i]) != own) continue; many += 1.0; vec3 l = vec3(LAMPS[i].x - p.x, ${CEIL.toFixed(2)} - p.y, LAMPS[i].y - p.z); vec2 q = abs(l.xz); panel = max(panel, step(q.x, 0.585) * step(q.y, 0.13)); float d2 = dot(l, l) + 0.35; e += max(dot(n, l), 0.0) * max(l.y, 0.05) / (d2 * d2); }
          panel *= step(n.y, -0.7) * step(${(CEIL - 0.1).toFixed(2)}, p.y); return vec3(1.0, 0.95, 0.86) * min(0.34 + 0.10 * n.y + e * 9.0 / (many + 1.0), 1.5); }
        void main() {`), PIECES.room, 'float panel, full = max(mains, 0.0); vec3 above = ceilingLight(vP, n, panel); c = mix(c, vec3(0.62, 0.63, 0.62), panel * full) * (1.0 - 0.96 * panel * max(-mains, 0.0)); vec3 light = soften(vL * (1.0 - 0.4 * full) + above * full + panel * full * 6.0, 0.9, mix(1.6, 2.4, panel * full))');
    });
  }
  /** Rooms, papers and people when the house changes over. People may come later, so while the ceiling lights burn new ones are looked for. */
  function dress(house: House) {
    if (!site) return; const on = house === 'mains'; mains.value = on ? 1 : house === 'none' ? -1 : 0;
    site.interior.root.traverse((o) => { const p = ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData.power as { value: number } | undefined; if (p) p.value = on ? 2 : house === 'none' ? 0.22 : 1; });
    ctx.scene.getObjectByName('people')?.traverse((o) => { const u = ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData.room as { value: THREE.Vector3 } | undefined; if (!u || !u.value.x) return; if (!people.has(u.value)) people.set(u.value, u.value.clone()); const was = people.get(u.value)!; if (on) u.value.set(...WHITE); else u.value.copy(was).multiplyScalar(house === 'none' ? 0.3 : 1); });
  }

  return {
    set(where, want, seconds, from) { if (want !== 'off') uniforms.wave.value.set(from?.x ?? 0, from?.z ?? 0, WAVE, from ? 1 : 0); grid.set(where, want, seconds); }, sag: grid.sag, saving: grid.saving, street: grid.street, candles: grid.candles, relief(at, k = 1, radius = 14) { uniforms.relief.value.set(at?.x ?? 0, at?.z ?? 0, radius, at ? k : 0); }, get sight() { return sight; }, set sight(k) { sight = k; }, get ridge() { return ridge; }, set ridge(k) { ridge = Math.min(1, Math.max(0, k)); shine?.set(ridge); }, get dawn() { return dawn; }, set dawn(k) { dawn = Math.min(1, Math.max(0, k)); line?.set(dawn); },
    now: grid.now, steady: grid.steady, lit: grid.lit, get house() { return grid.house; }, set house(h) { grid.house = h; },
    get feed() { return grid.feed === 'none' ? 0 : 1; }, get engine() { return grid.engine; }, set engine(on) { grid.engine = on; }, snapshot: grid.snapshot, restore(save) { grid.restore(save); write(); }, get count() { return lights?.count ?? null; }, warm: WARM,
    get glow() { return (Object.keys(NEAR) as Quarter[]).reduce((s, q) => s + NEAR[q] * grid.lit(q), 0); },
    town(data, wall, road, towers) {
      const m: AreaMap = paintAreas(data), map = new THREE.DataTexture(m.data, m.w, m.h, THREE.RedFormat, THREE.UnsignedByteType); map.unpackAlignment = 1; map.needsUpdate = true; uniforms.areaMap.value = map; uniforms.areaBox.value.set(m.x0, m.z0, m.w * m.cell, m.h * m.cell); write();
      // Who saves keeps every third window of every second floor: about one lamp for each household.
      edit(wall, 'wall with mains', (s) => { vary(s, 'vPow', 'powerAt(position.xz, aux.z); vSaving = savingOf(areaOf(position.xz), aux.z)', 'varying float vSaving;'); s.fragmentShader = swap(swap(swap(s.fragmentShader, PIECES.common, `${PIECES.common}\nvarying vec2 vPow; varying float vSaving; uniform float dayGlow; ${BROWN_GLSL}`), PIECES.wall, 'power = vPow.x;'), PIECES.glow, `bool keep = mod(id.x + floor(vA.z * 91.0), 3.0) < 0.5 && mod(id.y + floor(vA.z * 37.0), 2.0) < 0.5; if (!shop) L.a = keep ? max(L.a, 0.6 * vSaving) : L.a * step(vSaving, hash21(id * 2.3 + vA.z * 31.0) * 0.98 + 0.001); else L.a *= 1.0 - vSaving; glow = browned(vPow) * dayGlow * (1.0 + 1.5 * smoothstep(30.0, 150.0, dist)) * L.a *`); });
      edit(road, 'street with mains', (s) => { vary(s, 'vPow', 'rd.w > 4.5 ? powerAt(position.xz, rd.z) * (1.0 - 0.85 * savingOf(areaOf(position.xz), rd.z)) : vec2(0.0)'); s.fragmentShader = swap(swap(s.fragmentShader, PIECES.common, `${PIECES.common}\nvarying vec2 vPow;`), PIECES.road, 'float on = vPow.x;'); });
      edit(towers, 'towers with mains', (s) => { vary(s, 'vPow', 'powerAt(position.xz, 0.31)'); s.fragmentShader = swap(swap(s.fragmentShader, PIECES.common, `${PIECES.common}\nvarying vec2 vPow;`), PIECES.tower, 'vPow.x'); });
    },
    async join(world) {
      let other = ctx.bare; const { heightAt } = world.terrain, bare = (x: number, z: number) => hidesWest(x, z, heightAt(x, z)) || Math.hypot(x - HUT.x, z - HUT.z) < 5.5 /* no garden fence before the door of the hut */ || !!other?.(x, z); Object.defineProperty(ctx, 'bare', { configurable: true, get: () => bare, set: (f: typeof other) => { other = f; } }); // the brook of day two asks for its own places, before or after
      site = world.site; shine = createGlow(world.back, SEEWALDEN); shine.set(ridge); line = createGlow(world.back, sunrise(climate.season)); line.set(dawn); let room: THREE.Material | null = null; site.interior.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m?.userData.matrix) room = m; }); if (room) ceiling(room);
      signals = createSignals(ctx, world.terrain, uniforms); lights = createTownLights(ctx, world, uniforms); await lights.ready;
    },
    update(dt, t, p) {
      grid.update(dt); write(); uniforms.powerClock.value = t % 2400; const day = ctx.day?.day ?? 0; uniforms.dayGlow.value = 1 + 1.6 * day;
      const { feed, engine } = grid, own = feed === 'generator'; if (feed !== shown || (!own && (look -= dt) < 0)) { if (own) site?.power.run(1); shown = feed; look = 1; dress(shown); } if (!own) site?.power.run(+engine); // the yard thinks that the engine stops with the lamps
      const out = site?.view.outdoors ?? true; lights?.update(p, day, out, sight); signals?.update(p, t, out);
    },
  };
}
export type { House, PowerSave, Quarter, Street, Supply, Where };
