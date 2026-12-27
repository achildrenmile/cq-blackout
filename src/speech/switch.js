// All of "Selbst sprechen" that is in the page: until the player turns the switch on, nothing of it is loaded or asked for. The rest is speech.js.
const STORE = 'cq-speech'; // the same as in files.js
/** The file that tools/speech.mjs has built. As a blob, because some servers do not say that it is a script. */
async function fetchApp() {
  if (import.meta.env.DEV) return import('./speech.js');
  const r = await fetch(new URL(__SPEECH__.name, document.baseURI), { integrity: __SPEECH__.integrity }); if (!r.ok) throw new Error(`${r.status}`);
  const at = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'text/javascript' })); try { return await import(/* @vite-ignore */ at); } finally { URL.revokeObjectURL(at); }
}
/** options: what createSpeech() needs. -> { speaks(id), resume() } */
export function createSwitch(bus, options, app = fetchApp) {
  let speech = null, coming = null; const files = async () => bus.emit('speech:files', { have: !!(await globalThis.caches?.has(STORE).catch(() => false)) });
  const start = () => (coming ??= app().then((m) => { speech = m.createSpeech(bus, options); }).catch((e) => { coming = null; throw e; }));
  bus.on('speech:want', async (e) => {
    if (e.what === 'delete') { bus.emit('speech:want', { what: 'off' }); await globalThis.caches?.delete(STORE).catch(() => {}); globalThis.indexedDB?.deleteDatabase('/vosk'); files(); return; }
    if (speech || coming) return; // it listens by itself
    if (e.what === 'off') { bus.emit('speech:state', { state: 'off', text: '', keep: false }); return; }
    try { await start(); bus.emit('speech:want', e); } catch { bus.emit('speech:state', { state: 'failed', text: 'Die Spracherkennung konnte nicht geladen werden. Lade die Seite neu und versuch es noch einmal. Bis dahin sendest du mit der Taste.', keep: false }); }
  });
  bus.on('speech:state', (e) => { if (['ready', 'failed', 'off'].includes(e.state)) files(); }); files();
  return { speaks: (id) => !!speech?.speaks(id), /** Switched on last time: from what lies in the browser, without a question. */ resume: () => start().then(() => speech.resume()).catch(() => {}) };
}
