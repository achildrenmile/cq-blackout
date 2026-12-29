// The new task of the morning: finding out why a node is silent. Two faults, and one order that matters. Pure logic, without texts.
// Nothing can break and nothing runs out: whatever the player tries, it only does not work yet.
export type Part = 'antenna' | 'battery' | 'switch';
/** Work with the hands: hold the action key. */
export type Job = 'snow' | 'antenna' | 'battery' | 'on';
/** What the player sees when he looks. dead: switched on without power. loose: the antenna is still loose, somebody stops him. */
export type Found = 'snow' | 'antenna' | 'antennaOk' | 'battery' | 'batteryOk' | 'switch' | 'dead' | 'loose';
/** antenna, battery: put right. job: what the hands are at, k: how far, 0..1. This is saved. */
export type Repair = { snow: boolean; antenna: boolean; battery: boolean; on: boolean; job: Job | null; k: number };
export const SECONDS: Record<Job, number> = { snow: 1.2, antenna: 1.8, battery: 1.4, on: 0.8 };

export const broken = (snow: boolean): Repair => ({ snow, antenna: false, battery: false, on: false, job: null, k: 0 });
/** Looks at a part. If there is something to do, the hands are ready for it. */
export function look(r: Repair, part: Part): Found {
  r.job = null; r.k = 0;
  if (part === 'antenna') { if (r.antenna) return 'antennaOk'; r.job = r.snow ? 'snow' : 'antenna'; return r.job; }
  if (part === 'battery') { if (r.battery) return 'batteryOk'; r.job = 'battery'; return 'battery'; }
  if (!r.battery) return 'dead'; if (!r.antenna) return 'loose';
  r.job = 'on'; return 'switch';
}
/** The key is held for dt seconds. -> the job that is finished by it, or null. Under the snow is the antenna, so that job goes on. */
export function work(r: Repair, dt: number): Job | null {
  const { job } = r; if (!job || (r.k += dt / SECONDS[job]) < 1) return null;
  r.k = 0; r.job = job === 'snow' ? 'antenna' : null;
  if (job === 'snow') r.snow = false; else if (job === 'on') r.on = true; else r[job] = true;
  return job;
}
/** The next line on Gerti's note. */
export const next = (r: Repair): 'antenna' | 'battery' | 'on' => (!r.antenna ? 'antenna' : !r.battery ? 'battery' : 'on');
