import { createYard } from './look-ground.js';
import { createDetail } from './look-detail.js';
import { createAir } from './look-air.js';
// Everything that dresses the finished world: called once after the site is built.
export function createLook(ctx, world) {
  const ready = createYard(ctx, world);
  const detail = createDetail(ctx, world), air = createAir(ctx, world), c = world.site.front; let exposure = 0;
  return { /** Resolves when the forecourt is painted. */ ready, update(dt, t, p) {
    detail.update(p); air.update(dt, t);
    const k = Math.min(1, Math.max(0, (Math.hypot(p.x - c.x, p.z - c.z) - 14) / 45)), want = 1.05 + .55 * k; // eyes get used to the dark away from the flood light
    exposure = exposure ? exposure + (want - exposure) * Math.min(1, dt * 1.2) : want; ctx.renderer.toneMappingExposure = exposure;
  } };
}
