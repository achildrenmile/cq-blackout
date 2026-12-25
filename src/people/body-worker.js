import { JOBS } from './body.js';
// Answers { id, kind, args } with { id, value } or { id, error }; arrays and pictures are handed over, not copied.
onmessage = async ({ data: { id, kind, args } }) => {
  try {
    const value = await JOBS[kind](args), move = []; for (const v of Object.values(value).flat()) if (ArrayBuffer.isView(v)) move.push(v.buffer); else if (v instanceof ImageBitmap) move.push(v);
    postMessage({ id, value }, move);
  } catch (e) { postMessage({ id, error: String(e) }); }
};
