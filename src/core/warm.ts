import type { Camera, Material, Object3D, Scene, Texture, WebGLRenderer } from 'three';
import type { Post } from './post.ts';
// The first picture of a new world costs a second: every shader, texture and mesh goes to the graphics card at once, and the page stands
// still meanwhile. Here the same work is done in small portions behind the title, so the menu goes on reacting.
const breathe = () => new Promise<void>((go) => setTimeout(go));

/** Anything of the scene: three.js marks the kinds, a group has none of these. */
type Thing = Object3D & Partial<Record<'isLight' | 'isMesh' | 'isPoints' | 'isLine' | 'isSprite' | 'isInstancedMesh' | 'isSkinnedMesh', true>>;
type Drawn = Thing & { material: Material | Material[]; geometry: { attributes: object }; instanceColor?: unknown };
const drawn = (o: Thing): o is Drawn => !!(o.isMesh || o.isPoints || o.isLine || o.isSprite);
/** Hands shaders over early: the graphics card compiles them while the page goes on building. The lights must be there already, they are part of every shader. Returns all materials so far. */
export function compileAhead(renderer: WebGLRenderer, scene: Scene, camera: Camera, post?: Post | null) {
  let lights = ''; scene.traverseVisible((o: Thing) => { if (o.isLight) lights += o.type + o.castShadow; }); if (lights !== lit) { lit = lights; known.clear(); }
  // Asking three.js for a program again takes nearly as long as the first time, so it only sees what is new: a material, or one on another kind of object.
  const fresh: Drawn[] = []; scene.traverse((o: Thing) => { if (!drawn(o)) return; const m = o.material, k = `${Array.isArray(m) ? m.map((e) => e.id) : m.id} ${o.type} ${!!o.isInstancedMesh} ${!!o.instanceColor} ${!!o.isSkinnedMesh} ${o.receiveShadow} ${Object.keys(o.geometry.attributes)}`; if (!known.has(k)) { known.add(k); fresh.push(o); } });
  if (fresh.length) { post?.begin(); for (const m of renderer.compile({ traverse: (f: (o: Object3D) => void) => fresh.forEach(f), traverseVisible() {} } as unknown as Object3D /* all that compile() asks for */, camera, scene)) mats.add(m); renderer.setRenderTarget(null); } return mats;
}
const known = new Set<string>(), mats = new Set<Material>(); let lit = '';

/** three.js does not describe its programs. */
type Program = { isReady: () => boolean; getUniforms: () => unknown };

/** draw(): one whole picture. onProgress gets 0..1. After this a picture costs what it costs in the game. */
export async function warmUp({ renderer, scene, camera, post, draw, onProgress = () => {} }: { renderer: WebGLRenderer; scene: Scene; camera: Camera; post?: Post | null; draw: () => void; onProgress?: (k: number) => void }) {
  const wait = renderer.extensions.has('KHR_parallel_shader_compile'); let t0 = performance.now(); const rest = async () => { if (performance.now() - t0 > 12) { await breathe(); t0 = performance.now(); } };
  compileAhead(renderer, scene, camera, post); const all = renderer.info.programs as unknown as Program[], n = all.length; await breathe();
  // Asking a shader that is not ready would stop the page, so ask only those that are. Without the extension: when the card has taken all orders up to here
  if (!wait) { const gl = renderer.getContext() as WebGL2RenderingContext, f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), until = performance.now() + 5000; gl.flush(); while (f && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() < until) await new Promise((go) => setTimeout(go, 8)); gl.deleteSync(f); }
  for (let i = 0, until = performance.now() + 15000; i < n; i++) { while (wait && !all[i].isReady() && performance.now() < until) await new Promise((go) => setTimeout(go, 8)); all[i].getUniforms(); onProgress(0.5 * (i + 1) / n); await rest(); }
  performance.mark('programs'); const maps = new Set<Texture>(), see = (v: unknown) => { const t = v as (Texture & { isRenderTargetTexture?: boolean }) | null | undefined; if (t?.isTexture && !t.isRenderTargetTexture && t.image) maps.add(t); };
  for (const m of mats) { for (const k in m) see(m[k as keyof Material]); for (const u of Object.values((renderer.properties.get(m) as { uniforms?: Record<string, { value: unknown } | undefined> }).uniforms ?? {})) see(u?.value); }
  for (const m of maps) { renderer.initTexture(m); await rest(); } onProgress(0.6); performance.mark('textures');
  // Things go through the picture a few at a time, each only once: drawing all the earlier ones again would cost more than it saves.
  // Their layer hides them, since `visible` belongs to the game.
  const things: [Object3D, number][] = []; scene.traverseVisible((o: Thing) => { if (drawn(o)) { things.push([o, o.layers.mask]); o.layers.mask = 0; } });
  try {
    draw(); await breathe();
    for (let i = 0, some = 8; i < things.length;) {
      t0 = performance.now(); const now = things.slice(i, i += some); for (const [o, mask] of now) o.layers.mask = mask;
      draw(); for (const [o] of now) o.layers.mask = 0;
      const ms = performance.now() - t0; some = Math.max(4, Math.round(some * Math.min(3, 24 / Math.max(ms, 1)))); onProgress(0.6 + 0.4 * Math.min(1, i / things.length)); await breathe();
    }
  } finally { for (const [o, mask] of things) o.layers.mask = mask; }
}
