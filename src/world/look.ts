import type { Context } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { World } from './scene.ts';
import { createYard } from './look-ground.ts';
import { createDetail } from './look-detail.ts';
import { createAir } from './look-air.ts';
// Everything that dresses the finished world: called once after the site is built.
export function createLook(ctx: Context, world: World) {
  const ready = createYard(ctx, world);
  const detail = createDetail(ctx, world), air = createAir(ctx, world), c = world.site.front; let exposure = 0;
  return { /** Resolves when the forecourt is painted. */ ready, update(dt: number, t: number, p: Point) {
    detail.update(p); air.update(dt, t);
    const k = Math.min(1, Math.max(0, (Math.hypot(p.x - c.x, p.z - c.z) - 14) / 45)), want = 1.05 + .55 * k; // eyes get used to the dark away from the flood light
    exposure = exposure ? exposure + (want - exposure) * Math.min(1, dt * 1.2) : want; ctx.renderer.toneMappingExposure = exposure;
  } };
}
