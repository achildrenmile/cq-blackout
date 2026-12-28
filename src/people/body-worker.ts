import { JOBS, type JobKind } from './body.ts';
// Answers { id, kind, args } with { id, value } or { id, error }; arrays and pictures are handed over, not copied.
onmessage = async ({ data: { id, kind, args } }) => {
  try {
    const value = await (JOBS[kind as JobKind] as (args: unknown) => Promise<object>)(args), move: Transferable[] = []; for (const v of Object.values(value).flat()) if (ArrayBuffer.isView(v)) move.push(v.buffer as ArrayBuffer); else if (v instanceof ImageBitmap) move.push(v);
    (postMessage as (message: unknown, move: Transferable[]) => void)({ id, value }, move);
  } catch (e) { postMessage({ id, error: String(e) }); }
};
