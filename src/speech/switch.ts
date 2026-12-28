// All of "Selbst sprechen" that is in the page: until the player turns the switch on, nothing of it is loaded or asked for. The rest is speech.ts.
import type { Bus } from '../core/bus.ts';
import type { Speech, SpeechOptions } from './speech.ts';
/** Written into the page by tools/speech.mjs, null without the models. */
declare const __SPEECH__: { name: string; integrity: string };
type App = { createSpeech: (bus: Bus, options: SpeechOptions) => Speech };
const STORE = 'cq-speech'; // the same as in files.ts
/** The file that tools/speech.mjs has built. As a blob, because some servers do not say that it is a script. */
async function fetchApp(): Promise<App> {
  if (import.meta.env.DEV) return import('./speech.ts');
  const r = await fetch(new URL(__SPEECH__.name, document.baseURI), { integrity: __SPEECH__.integrity }); if (!r.ok) throw new Error(`${r.status}`);
  const at = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'text/javascript' })); try { return await import(/* @vite-ignore */ at); } finally { URL.revokeObjectURL(at); }
}
/** options: what createSpeech() needs. -> { speaks(id), resume() } */
export function createSwitch(bus: Bus, options: SpeechOptions, app = fetchApp) {
  let speech: Speech | null = null, coming: Promise<void> | null = null; const files = async () => bus.emit('speech:files', { have: !!(await globalThis.caches?.has(STORE).catch(() => false)) });
  const start = () => (coming ??= app().then((m) => { speech = m.createSpeech(bus, options); }).catch((e) => { coming = null; throw e; }));
  bus.on('speech:want', async (e) => {
    if (e.what === 'delete') { bus.emit('speech:want', { what: 'off' }); await globalThis.caches?.delete(STORE).catch(() => {}); globalThis.indexedDB?.deleteDatabase('/vosk'); files(); return; }
    if (speech || coming) return; // it listens by itself
    if (e.what === 'off') { bus.emit('speech:state', { state: 'off', text: '', keep: false }); return; }
    try { await start(); bus.emit('speech:want', e); } catch { bus.emit('speech:state', { state: 'failed', text: 'Die Spracherkennung konnte nicht geladen werden. Lade die Seite neu und versuch es noch einmal. Bis dahin sendest du mit der Taste.', keep: false }); }
  });
  bus.on('speech:state', (e) => { if (['ready', 'failed', 'off'].includes(e.state)) files(); }); files();
  return { speaks: (id: string | null) => !!speech?.speaks(id), /** Switched on last time: from what lies in the browser, without a question. */ resume: () => start().then(() => speech!.resume()).catch(() => {}) };
}
