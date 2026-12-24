import { createYard } from './look-ground.js';
// Everything that dresses the finished world: called once after the site is built.
export function createLook(ctx, world) {
  createYard(ctx, world);
  return { update() {} };
}
