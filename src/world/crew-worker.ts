import { setClimate } from '../core/climate.ts';
import { JOBS, parcels, type JobKind } from './jobs.ts';
// Answers { id, kind, args, season } with { id, value } or { id, error }; arrays and pictures are handed over, not copied.
onmessage = async ({ data: { id, kind, args, season } }) => {
  try { setClimate(season); const value = await (JOBS[kind as JobKind] as (args: unknown) => Promise<unknown>)(args); (postMessage as (message: unknown, move: Transferable[]) => void)({ id, value }, parcels(value)); } catch (e) { postMessage({ id, error: String((e as Error | null)?.stack ?? e) }); }
};
