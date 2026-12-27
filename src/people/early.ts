// Starts the downloads of the people before anything else is ready and dresses them in a worker. No three.js here, so it can run first.
import type { Jobs, JobKind } from './body.ts';
import { climate } from '../core/climate.ts';
import type { QualityName } from '../core/quality.ts';
import BodyWorker from './body-worker.ts?worker&inline';

const BASE = `${import.meta.env?.BASE_URL ?? '/'}models/people/`;
const SHARP = new Set(['resident', 'helper', 'dispatcher', 'medic']); // seen close up in dialogs: full texture even on phones
const FIRST = ['resident', 'helper', 'man1', 'man3', 'woman2', 'police', 'man4', 'woman1', 'dispatcher', 'man2']; // yard, rounds and rooms; medic and firefighter come with the help
type Args<K extends JobKind> = Parameters<Jobs[K]>[0]; type Made<K extends JobKind> = Awaited<ReturnType<Jobs[K]>>;
let worker: Worker | null = null, broken = false, no = 0; const open = new Map<number, { kind: JobKind; args: Args<JobKind>; done: (value: unknown) => void; fail: (e: unknown) => void }>(), kept = new Map<string, Promise<unknown>>();

const here = async (kind: JobKind, args: Args<JobKind>) => ((await import('./body.ts')).JOBS[kind] as (args: Args<JobKind>) => Promise<unknown>)(args); // no worker: the same work on the main thread
function giveUp() { broken = true; worker?.terminate(); worker = null; const jobs = [...open.values()]; open.clear(); for (const j of jobs) here(j.kind, j.args).then(j.done, j.fail); }
function run<K extends JobKind>(kind: K, more?: Omit<Args<K>, 'base'>): Promise<Made<K>> {
  const args = { base: new URL(BASE, document.baseURI).href, ...more } as Args<K>; // the worker has no address of its own
  if (!broken && !worker) try {
    worker = new BodyWorker(); worker.onerror = (e) => { e.preventDefault?.(); giveUp(); };
    worker.onmessage = ({ data }) => { const j = open.get(data.id); if (!j) return; open.delete(data.id); if (data.error) here(j.kind, j.args).then(j.done, j.fail); else j.done(data.value); }; // a second try here, then the error counts
  } catch { broken = true; }
  if (broken) return here(kind, args) as Promise<Made<K>>;
  return new Promise((done, fail) => { const id = no++; open.set(id, { kind, args, done: done as (value: unknown) => void, fail }); worker!.postMessage({ id, kind, args }); });
}
const once = <T>(key: string, start: () => Promise<T>) => { if (!kept.has(key)) { const p = start(); kept.set(key, p); p.catch(() => kept.delete(key)); } return kept.get(key) as Promise<T>; };

export const loadClips = () => once('clips', () => run('clips'));
export const loadBeard = () => once('beard', () => run('beard'));
export const loadBody = (name: string, quality: QualityName, priority: RequestPriority = 'auto') => once(name, () => run('body', { name, season: climate.season, size: quality === 'low' && !SHARP.has(name) ? 512 : 0, priority }));

/** Call it right after setClimate(): files and clothes of everybody who can be seen at the start. quality: 'low' | 'medium' | 'high'. Resolves when all are dressed. */
export const preloadPeople = (quality: QualityName) => Promise.all([loadClips(), ...FIRST.map((n, i) => loadBody(n, quality, i < 2 ? 'auto' : 'low')), loadBeard()]).then(() => {}, () => {}); // errors show up again where the body is needed
