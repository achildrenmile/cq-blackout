import { setClimate } from '../core/climate.js';
import { JOBS, parcels } from './jobs.js';
// Answers { id, kind, args, season } with { id, value } or { id, error }; arrays and pictures are handed over, not copied.
onmessage = async ({ data: { id, kind, args, season } }) => {
  try { setClimate(season); const value = await JOBS[kind](args); postMessage({ id, value }, parcels(value)); } catch (e) { postMessage({ id, error: String(e?.stack ?? e) }); }
};
