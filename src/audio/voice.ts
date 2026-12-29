// Speaks the lines that are on screen. Listens to the bus, so story and UI know nothing about sound files.
import type { Bus } from '../core/bus.ts';
import type { Sound } from './audio.ts';
import type { VoiceLine } from './voice-lines.ts';
type Bytes = ArrayBuffer | null;
export type Voice = ReturnType<typeof createVoice>;

/** opts: lines from voiceLines(), load(id) -> Promise<ArrayBuffer|null> (default: fetch voice/<id>.mp3). */
export function createVoice(bus: Bus, audio: Pick<Sound, 'say' | 'hush'>, { lines: all, load = fetchLine }: { lines: VoiceLine[]; load?: (id: string) => Promise<Bytes> }) {
  const lines = all.filter((l) => !l.pending); // what is not recorded yet is only read
  const byText = new Map(lines.flatMap((l) => [l.text, l.shown ?? l.text].map((t) => [t, l] as const)));
  const files = new Map<string, Promise<Bytes>>(); // id -> promise of the bytes; all lines together are about 1 MB
  let current: VoiceLine | null = null; // dialog line on screen
  let turn = 0;
  let busy = false;

  function file(id: string) {
    if (!files.has(id)) {
      files.set(id, load(id).catch(() => null).then((bytes) => { if (!bytes) files.delete(id); return bytes; }));
    }
    return files.get(id)!;
  }
  async function speak(list: VoiceLine[], heard?: () => void) {
    const mine = ++turn;
    list.forEach((l) => file(l.id));
    for (const l of list) if (mine !== turn || !(await audio.say(file(l.id), { radio: l.radio, door: l.door, ...(l.quality ? { quality: l.quality } : {}) }))) return;
    heard?.();
  }
  function stop() { turn++; current = null; audio.hush(); }

  bus.on('dialog:line', ({ text, next = [], silent }) => {
    stop();
    if (silent) return; // a text message, or Gerti passing on what somebody else has said
    current = byText.get(text) ?? null;
    if (current) speak([current], () => bus.emit('dialog:heard', { text })); // the dialog goes on by itself
    for (const t of next) if (byText.has(t)) file(byText.get(t)!.id);
  });
  for (const type of ['dialog:close', 'radio:mode', 'ui:start', 'ui:restart', 'log:reset', 'end'] as const) bus.on(type, stop);
  bus.on('radio:ptt', ({ on }) => { if (on) stop(); });
  bus.on('log:reset', () => { busy = false; });
  // Somebody answers behind the door, a moment after the knock.
  let answer: ReturnType<typeof setTimeout> | number = 0;
  bus.on('door:knock', ({ says }) => {
    clearTimeout(answer);
    const l = byText.get(says!);
    if (l) answer = setTimeout(() => { if (!current) speak([l]); }, 900);
  });
  bus.on('ui:pause', ({ on }) => {
    if (on) { turn++; audio.hush(); } else if (current) { const { text } = current; speak([current], () => bus.emit('dialog:heard', { text })); } // once more from the start
  });
  // Voice radio: an answer arrives when the transmission ends.
  bus.on('radio:state', (r) => {
    const answered = busy && !r.busy && r.mode !== 'mesh' && !r.relay;
    busy = r.busy;
    if (!answered) return;
    const heard = lines.filter((l) => (l.voice === 'leitstelle' || l.asks) && r.text?.includes(l.text)).sort((a, b) => r.text.indexOf(a.text) - r.text.indexOf(b.text));
    if (heard.length) speak(heard);
  });

  return {
    /** The recording of a sentence, or of a file id: promise of bytes or null. */
    bytes: (what: string): Promise<Bytes> => { const l = byText.get(what) ?? lines.find((e) => e.id === what); return l ? file(l.id) : Promise.resolve(null); },
    /** Speaks one line outside a dialog. -> Promise<boolean>, true when it was heard to its end. */
    async line(text: string, { quality = 1 }: { quality?: number } = {}) { const l = byText.get(text); return !!l && audio.say(file(l.id), { radio: l.radio, quality }); },
    /** The same words with holes, while somebody is looked for. */ has(text: string) { return byText.has(text); },
    stop,
    /** Fetches everything one after the other, so later lines start at once and survive a lost connection. */
    /** first: how the names of those begin that are needed first. */
    async preload(first = '') { const now = (l: VoiceLine) => l.id.startsWith(first); for (const l of [...lines.filter(now), ...lines.filter((l) => !now(l))]) await file(l.id); },
  };
}

async function fetchLine(id: string) {
  const r = await fetch(`voice/${id}.mp3`);
  return r.ok ? r.arrayBuffer() : null;
}
