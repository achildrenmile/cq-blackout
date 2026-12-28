// Day three: the power comes back quarter by quarter. power.set('linden', 'on') and the windows, street lamps, their pools of light, signs and traffic lights of that quarter follow, day or night.
// It changes what city.ts, interior.ts and sky.ts have made, as day2-light.ts does; how the light comes and goes is day3-grid.ts, which house belongs where day3-quarters.ts. Only day three may import this.
import * as THREE from 'three';
import { AREAS, paintAreas, type AreaMap, type Quarter } from './day3-quarters.ts';
import { createGrid, type House, type PowerSave, type Supply } from './day3-grid.ts';
import { BROWN_GLSL, PIECES, POWER_GLSL, swap, type PowerUniforms } from './day3-shader.ts';
import { createTownLights } from './day3-lamps.ts';
import { createSignals } from './day3-signals.ts';
import { ROOMS, CEIL } from './interior-geo.ts';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { CityData } from './city-data.ts';

const WARM = new THREE.Color(0x4a3a2c), WHITE: [number, number, number] = [1.06, 1.0, 0.90];
/** How much a quarter counts for the glow over the town, seen from the hill and the yard. */
const NEAR: Record<Quarter, number> = { mitte: 0.32, sonnwend: 0.24, spital: 0.18, linden: 0.16, west: 0.1 };

/** What this needs of the yard. */
type Yard = { readonly view: { outdoors: boolean }; power: { run(k: number): void }; interior: { root: THREE.Object3D } };
export type Power = {
  /** Switches a quarter. seconds: until the last house has light, until everything is dark, or how long tooMuch takes from the first lamp to the dark; 0 at once.
   * Without it 8, and off at once, as when the protection cuts out. Asking again for the same one does nothing, so a story may ask in every frame. */ set(quarter: Quarter, want: Supply, seconds?: number): void;
  /** What a quarter is at. tooMuch only until it has cut out, then off. */ now(quarter: Quarter): Supply;
  /** Nothing changes there any more. */ steady(quarter: Quarter): boolean;
  /** Share of the light that burns there, 0..1. */ lit(quarter: Quarter): number;
  /** What the Leuchtturm hangs on: its generator, nothing, or the mains, then with the ceiling lights. */ house: House;
  /** For the lamps of the yard: 0 while nothing feeds the house. */ readonly feed: number; /** Whether the generator may be heard, 0 or 1. */ readonly engine: number;
  /** For saves. */ snapshot(): PowerSave; /** At once, without coming on again. With nothing: everything dark, the house on its generator. */ restore(save?: Partial<PowerSave> | null): void;
  /** Light over the town, 0..1, for the sky: fewer stars and a warm haze. */ readonly glow: number; readonly warm: THREE.Color;
  /** Lamps and houses of the town, pools of light here. */ readonly count: { lamps: number; houses: number; pools: number } | null;
  /** From loadCity(), before anything is compiled. */ town(data: CityData, wall: THREE.Material, road: THREE.Material, towers: THREE.Material): void;
  /** The yard and its rooms are there, still before anything is compiled. Resolves when the lamps of the whole town are counted. */ join(world: { data: CityData; terrain: { heightAt: HeightAt }; site: Yard }): Promise<void>;
  /** Every frame, after sky, yard and look. p: the player. */ update(dt: number, t: number, p: Point): void;
};
export function createPower(ctx: Context): Power {
  const grid = createGrid(), uniforms: PowerUniforms = { areaMap: { value: null! }, areaBox: { value: new THREE.Vector4(0, 0, 1, 1) }, supply: { value: AREAS.map(() => new THREE.Vector4()) }, powerClock: { value: 0 }, dayGlow: { value: 1 } };
  const mains = { value: 0 }; let site: Yard | null = null, lights: ReturnType<typeof createTownLights> | null = null, signals: ReturnType<typeof createSignals> | null = null, shown: House | null = null, look = 0;
  const people = new Map<THREE.Vector3, THREE.Vector3>(); // light on somebody in the rooms, and what it was
  const write = () => grid.looks().forEach((l, i) => uniforms.supply.value[i].set(l.front, l.level, l.shake, l.band));
  /** Wraps the shader of a material that is not compiled yet. */
  const edit = (m: THREE.Material, key: string, change: (s: THREE.WebGLProgramParametersWithUniforms) => void) => { const before = m.onBeforeCompile; m.customProgramCacheKey = () => key; m.onBeforeCompile = (s, r) => { before.call(m, s, r); Object.assign(s.uniforms, uniforms); change(s); }; };
  const vary = (s: THREE.WebGLProgramParametersWithUniforms, name: string, value: string) => { s.vertexShader = swap(swap(s.vertexShader, PIECES.common, `${PIECES.common}\n${POWER_GLSL}\nvarying vec2 ${name};`), PIECES.begin, `${PIECES.begin}\n${name} = ${value};`); };

  /** The ceiling lights of the Leuchtturm. Nobody has seen them lit before: flat white panels, two rows in the rooms, one in the corridor. */
  function ceiling(room: THREE.Material) {
    const rects = Object.values(ROOMS).map((r) => `vec4(${r.map((v) => v.toFixed(2)).join(', ')})`), [hall, warm, canteen, corridor] = rects;
    edit(room, 'rooms with mains', (s) => {
      s.uniforms.mains = mains;
      s.fragmentShader = swap(swap(s.fragmentShader, 'void main() {', `uniform float mains;
        vec3 ceilingLight(vec3 p, vec3 n, out float panel){ vec4 r = p.z < -6.1 ? ${corridor} : p.x < -4.3 ? ${canteen} : p.x > 4.3 ? ${warm} : ${hall}; bool hallway = p.z < -6.1; vec2 count = hallway ? vec2(4.0, 1.0) : vec2(2.0), size = (r.zw - r.xy) / count; float e = 0.34 + 0.10 * n.y; panel = 0.0;
          for (float i = 0.0; i < 4.0; i++) { vec2 c = r.xy + size * (hallway ? vec2(i + 0.5, 0.5) : vec2(mod(i, 2.0) + 0.5, floor(i * 0.5) + 0.5)); vec3 l = vec3(c.x - p.x, ${CEIL.toFixed(2)} - p.y, c.y - p.z); vec2 q = abs(l.xz); panel = max(panel, step(q.x, 0.60) * step(q.y, 0.16)); float d2 = dot(l, l) + 0.35; e += 1.15 * max(dot(n, l), 0.0) * max(l.y, 0.05) / (d2 * d2) * 2.6; }
          return vec3(1.0, 0.95, 0.86) * min(e, 1.5); }
        void main() {`), PIECES.room, 'float panel; vec3 above = ceilingLight(vP, n, panel); panel *= step(n.y, -0.7) * step(2.5, k) * step(k, 3.5); c = mix(c, vec3(0.62, 0.63, 0.62), panel); vec3 light = soften(vL * (1.0 - 0.4 * mains) + above * mains + panel * mains * 6.0, 0.9, mix(1.6, 2.4, panel * mains))');
    });
  }
  /** Rooms, papers and people when the house changes over. People may come later, so while the ceiling lights burn new ones are looked for. */
  function dress(house: House) {
    if (!site) return; const on = house === 'mains'; mains.value = +on;
    site.interior.root.traverse((o) => { const p = ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData.power as { value: number } | undefined; if (p) p.value = on ? 2 : house === 'none' ? 0.22 : 1; });
    ctx.scene.getObjectByName('people')?.traverse((o) => { const u = ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData.room as { value: THREE.Vector3 } | undefined; if (!u || !u.value.x) return; if (!people.has(u.value)) people.set(u.value, u.value.clone()); const was = people.get(u.value)!; if (on) u.value.set(...WHITE); else u.value.copy(was).multiplyScalar(house === 'none' ? 0.3 : 1); });
  }

  return {
    set: grid.set, now: grid.now, steady: grid.steady, lit: grid.lit, get house() { return grid.house; }, set house(h) { grid.house = h; },
    get feed() { return grid.house === 'none' ? 0 : 1; }, get engine() { return grid.house === 'generator' ? 1 : 0; }, snapshot: grid.snapshot, restore(save) { grid.restore(save); write(); }, get count() { return lights?.count ?? null; }, warm: WARM,
    get glow() { return (Object.keys(NEAR) as Quarter[]).reduce((s, q) => s + NEAR[q] * grid.lit(q), 0); },
    town(data, wall, road, towers) {
      const m: AreaMap = paintAreas(data), map = new THREE.DataTexture(m.data, m.w, m.h, THREE.RedFormat, THREE.UnsignedByteType); map.unpackAlignment = 1; map.needsUpdate = true; uniforms.areaMap.value = map; uniforms.areaBox.value.set(m.x0, m.z0, m.w * m.cell, m.h * m.cell); write();
      edit(wall, 'wall with mains', (s) => { vary(s, 'vPow', 'powerAt(position.xz, aux.z)'); s.fragmentShader = swap(swap(swap(s.fragmentShader, PIECES.common, `${PIECES.common}\nvarying vec2 vPow; uniform float dayGlow; ${BROWN_GLSL}`), PIECES.wall, 'power = vPow.x;'), PIECES.glow, 'glow = browned(vPow) * dayGlow * (1.0 + 1.5 * smoothstep(30.0, 150.0, dist)) * L.a *'); });
      edit(road, 'street with mains', (s) => { vary(s, 'vPow', 'rd.w > 4.5 ? powerAt(position.xz, rd.z) : vec2(0.0)'); s.fragmentShader = swap(swap(s.fragmentShader, PIECES.common, `${PIECES.common}\nvarying vec2 vPow;`), PIECES.road, 'float on = vPow.x;'); });
      edit(towers, 'towers with mains', (s) => { vary(s, 'vPow', 'powerAt(position.xz, 0.31)'); s.fragmentShader = swap(swap(s.fragmentShader, PIECES.common, `${PIECES.common}\nvarying vec2 vPow;`), PIECES.tower, 'vPow.x'); });
    },
    async join(world) {
      site = world.site; let room: THREE.Material | null = null; site.interior.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m?.userData.matrix) room = m; }); if (room) ceiling(room);
      signals = createSignals(ctx, world.terrain, uniforms); lights = createTownLights(ctx, world, uniforms); await lights.ready;
    },
    update(dt, t, p) {
      grid.update(dt); write(); uniforms.powerClock.value = t % 2400; const day = ctx.day?.day ?? 0; uniforms.dayGlow.value = 1 + 1.6 * day;
      if (grid.house !== shown || (grid.house !== 'generator' && (look -= dt) < 0)) { shown = grid.house; look = 1; dress(shown); } if (site && grid.house === 'mains') site.power.run(0); // the engine stands still, the lamps burn
      const out = site?.view.outdoors ?? true; lights?.update(p, day, out); signals?.update(p, t, out);
    },
  };
}
export type { House, PowerSave, Quarter, Supply };
