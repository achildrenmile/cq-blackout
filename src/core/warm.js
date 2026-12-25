// The first picture of a new world costs a second: every shader, texture and mesh goes to the graphics card at once, and the page stands
// still meanwhile. Here the same work is done in small portions behind the title, so the menu goes on reacting.
const breathe = () => new Promise((go) => setTimeout(go));

/** Hands shaders over early: the graphics card compiles them while the page goes on building. The lights must be there already, they are part of every shader. */
export function compileAhead(renderer, scene, camera, post) {
  post?.begin(); const list = renderer.compile(scene, camera); renderer.setRenderTarget(null); return list;
}

/** draw(): one whole picture. onProgress gets 0..1. After this a picture costs what it costs in the game. */
export async function warmUp({ renderer, scene, camera, post, draw, onProgress = () => {} }) {
  const wait = renderer.extensions.has('KHR_parallel_shader_compile'); let t0 = performance.now(); const rest = async () => { if (performance.now() - t0 > 12) { await breathe(); t0 = performance.now(); } };
  const mats = compileAhead(renderer, scene, camera, post), all = renderer.info.programs, n = all.length; await breathe();
  // Asking a shader that is not ready would stop the page, so ask only those that are; without the extension at least one at a time
  for (let i = 0, until = performance.now() + 15000; i < n; i++) { while (wait && !all[i].isReady() && performance.now() < until) await new Promise((go) => setTimeout(go, 8)); all[i].getUniforms(); onProgress(0.5 * (i + 1) / n); await rest(); }
  const maps = new Set(), see = (v) => { if (v?.isTexture && !v.isRenderTargetTexture && v.image) maps.add(v); };
  for (const m of mats) { for (const k in m) see(m[k]); for (const u of Object.values(renderer.properties.get(m).uniforms ?? {})) see(u?.value); }
  for (const m of maps) { renderer.initTexture(m); await rest(); } onProgress(0.6);
  // Things join the picture a few at a time. Their layer hides them, since `visible` belongs to the game.
  const things = []; scene.traverseVisible((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { things.push([o, o.layers.mask]); o.layers.mask = 0; } });
  try {
    draw(); await breathe();
    for (let i = 0, some = 4; i < things.length;) {
      t0 = performance.now(); for (const end = Math.min(things.length, i + some); i < end; i++) things[i][0].layers.mask = things[i][1];
      draw(); const ms = performance.now() - t0; some = Math.max(1, Math.round(some * Math.min(3, 24 / Math.max(ms, 1)))); onProgress(0.6 + 0.4 * i / things.length); await breathe();
    }
  } finally { for (const [o, mask] of things) o.layers.mask = mask; }
}
