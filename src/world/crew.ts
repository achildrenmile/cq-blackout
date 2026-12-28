import type { Jobs, JobKind } from './jobs.ts';
import type { QualityName } from '../core/quality.ts';
import { climate } from '../core/climate.ts';
import { loadBlob, loadBytes } from '../core/files.ts';
import CrewWorker from './crew-worker.ts?worker&inline';
// Two workers make the numbers of the world while the page builds it: 'town' keeps terrain and city and makes the chunks, 'yard' paints and shapes everything around the Leuchtturm.
// Without workers the page does the same work itself (jobs.ts). No three.js here, so the jobs can begin first.
/** What a job takes and what it makes. */
type Args<K extends JobKind> = Parameters<Jobs[K]> extends [infer A] ? A : Record<string, never>;
type Results = { [K in JobKind]: Awaited<ReturnType<Jobs[K]>> }; type Made<K extends JobKind> = Results[K];
type Hand = { ok: boolean; quit: () => void; ask: <K extends JobKind>(kind: K, args: Args<K>) => Promise<Made<K>> };
const BASE = import.meta.env.BASE_URL, crew = new Map<string, Hand>(); let no = 0;
const here = async <K extends JobKind>(kind: K, args: Args<K>) => ((await import('./jobs.ts')).JOBS[kind] as unknown as (args: Args<K>) => Promise<Made<K>>)(args);
function hire(name: 'town' | 'yard'): Hand {
  if (crew.has(name)) return crew.get(name)!; let w: Worker | null = null; const open = new Map<number, { done: (value: never) => void; fail: (e: unknown) => void }>(), me: Hand = { ok: true, quit: () => quit(), ask: (kind, args) => new Promise((done, fail) => { const id = no++; open.set(id, { done, fail }); w!.postMessage({ id, kind, args, season: climate.season }); }) }; crew.set(name, me);
  const quit = (e?: Event) => { e?.preventDefault?.(); me.ok = false; w?.terminate(); for (const j of open.values()) j.fail(new Error('no worker')); open.clear(); };
  try { w = new CrewWorker(); w.onerror = w.onmessageerror = quit; w.onmessage = ({ data }) => { const j = open.get(data.id); open.delete(data.id); if (data.error) j?.fail(new Error(data.error)); else j?.done(data.value as never); }; } catch { quit(); }
  return me;
}
/** The job in a worker, or here if that fails. */
async function run<K extends JobKind>(name: 'town' | 'yard', kind: K, args: Args<K> = {} as Args<K>): Promise<Made<K>> { const w = hire(name); if (w.ok) try { return (await w.ask(kind, args)) as Made<K>; } catch (e) { console.info(`${kind} made without a worker`, (e as Error | null)?.message ?? e); if (name === 'town') w.quit(); /* it would wait for this for ever */ } return here(kind, args); }
const kept = new Map<string, unknown>(), once = <T>(key: string, start: () => T) => { if (!kept.has(key)) kept.set(key, start()); return kept.get(key) as T; };

/** -> { buf, cover, tint, wood, N, M, x0, z0, size, tiles } (terrain-mesh.ts) */
let ground: Promise<Made<'ground'>> | null = null;
export const loadGround = (quality: QualityName) => (ground ??= once('ground', async () => { const [bytes, picture] = await Promise.all([loadBytes(BASE + 'data/terrain.bin'), loadBlob(BASE + 'data/landcover.png')]); return run('town', 'ground', { bytes, picture, low: quality === 'low' }); }));
/** -> the unpacked city.bin */
export const loadTown = () => once('town', async () => (await run('town', 'city', { bytes: await loadBytes(BASE + 'data/city.bin') })).buf);
/** Towers, street signs and house numbers (landmarks-mesh.ts, signs-mesh.ts). */
export const loadMarks = () => once('marks', async () => {
  const [g, buf] = await Promise.all([ground!, loadTown()]), w = hire('town'); if (w.ok) try { return await w.ask('marks', {}); } catch { w.quit(); } await here('learn', { ground: g, buf }); return here('marks', {});
});
/** The mountains around the basin (far-mesh.ts). */
export const loadFar = () => once('far', async () => run('yard', 'far', { bytes: await loadBytes(BASE + 'data/far.bin') }));
export const rooms = () => once('rooms', () => run('yard', 'rooms'));
export const carShells = () => once('cars', async () => (await run('yard', 'cars')).shells);
export const handShape = () => once('hand', () => run('yard', 'hand'));
export const papers = (quality: QualityName) => once('papers', () => run('yard', 'papers', { scale: quality === 'low' ? 0.75 : 1 }));
export const yardPicture = (o: Args<'yard'>) => run('yard', 'yard', o);
/** Chunks of the town, only by the worker: { ok, ask('chunk', …) }. It knows the town only if it has unpacked it itself. */
export const builder = () => hire('town');
/** Call it right after setClimate(): begins everything that needs nothing but files. */
export function startCrew(quality: QualityName) { for (const p of [loadGround(quality), loadTown(), loadMarks(), rooms(), carShells(), handShape(), loadFar(), papers(quality)]) p.catch(() => {}); } // errors show up again where it is needed
