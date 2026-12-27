// Runs the receiver of the radio desk: who speaks when, on which place of the band. Without sound the same timetable goes on, so that the waterfall and the words still work.
// Hears `desk` (open and close), `receiver:dial {hz}`, `receiver:clear`, `receiver:tx {on}`; says `receiver:trace` to the picture: what a station sends from `at` on.
import { BANDS, HOP, traceOf } from '../radio/band.ts';
import type { BandId } from '../radio/band.ts';
import type { Bus } from '../core/bus.ts';
import type { Desk, Trace } from '../core/events.ts';
import type { Sound } from './audio.ts';
import type { Voice } from './voice.ts';
type Clip = { clip?: string; text?: string };
type Recording = { b: AudioBuffer; data: Float32Array; rows: Uint8Array };
const GAP = 2.2, estimate = (text: string) => 1.2 + text.length / 14; // seconds
export function createReceiverSound(bus: Bus, audio: Sound, voice: Pick<Voice, 'bytes'>) {
  let desk: Extract<Desk, { kind: 'receiver' }> | null = null, set: ReturnType<Sound['receiver']> = null, dial = 0, turn = 0, clear = false, paused = false, search: { finish(): void } | null = null; const files = new Map<string, Promise<Recording | null>>();
  const recording = (what: string) => { if (!files.has(what)) files.set(what, audio.decode(voice.bytes(what)).then((b) => { if (!b) { files.delete(what); return null; } return { b, data: b.getChannelData(0), rows: traceOf(b.getChannelData(0), b.sampleRate) }; })); return files.get(what)!; };
  const trace = (id: string, t: Omit<Trace, 'id' | 'hop'>) => bus.emit('receiver:trace', { id, hop: HOP, ...t });

  /** Several recordings one after the other, for ever. foreign: backwards, a language nobody here knows. */
  async function broadcast(id: string, list: Clip[], mine: number, foreign?: boolean) {
    const got = await Promise.all(list.map((l) => recording((l.clip ?? l.text)!))); if (mine !== turn) return null;
    let t = 0.3; const parts = list.map((l, i) => { const p = { at: t, seconds: got[i]?.b.duration ?? estimate(l.text ?? 'x'.repeat(60)), text: l.text, rows: got[i]?.rows, foreign }; t += p.seconds + GAP; return p; });
    const first = got.find(Boolean), rate = first?.b.sampleRate, whole = set && first ? audio.samples(t, rate!) : null; let play = null;
    if (whole) { const to = whole.getChannelData(0); parts.forEach((p, i) => { const d = got[i]?.data, a = Math.floor(p.at * rate!); if (d) for (let k = 0; k < d.length && a + k < to.length; k++) to[a + k] = foreign ? d[d.length - 1 - k] : d[k]; }); play = set!.repeat(id, whole); }
    const at = performance.now(), begun = set?.now(); trace(id, { at, loop: true, seconds: t, parts });
    return { /** ends with the sentence that is being spoken */ finish() {
      const now = (performance.now() - at) / 1000, p = parts.find((e) => now % t >= e.at && now % t < e.at + e.seconds), left = p ? p.at + p.seconds - now % t : 0;
      play?.stop(begun! + now + left); trace(id, { at, loop: true, seconds: t, parts, until: performance.now() + left * 1000 });
    } };
  }
  function start() {
    const band = BANDS[desk!.band], mine = ++turn; search = null; set = audio.receiver({ band, dial, voice: band.target });
    for (const s of band.stations) if (s.clips) broadcast(s.id, s.clips.map((clip) => ({ clip })), mine, true);
    if (!clear) broadcast(band.target, desk!.loop.map((text) => ({ text })), mine).then((b) => { if (mine !== turn) return; search = b; if (clear) b?.finish(); });
  }
  function stop() { turn++; search = null; set = null; audio.receiverOff(); }
  bus.on('desk', (d) => { if (desk) stop(); desk = d.kind === 'receiver' ? d : null; if (!desk) return; dial = BANDS[desk.band].start; clear = false; if (!paused) start(); });
  bus.on('receiver:dial', ({ hz }) => { dial = hz; set?.tune(hz); });
  bus.on('receiver:clear', () => { clear = true; search?.finish(); });
  bus.on('receiver:tx', ({ on }) => set?.mute(on));
  bus.on('ui:pause', ({ on }) => { if (on === paused) return; paused = on; if (!desk) return; if (on) stop(); else { start(); answer(last); } }); // voice.ts says the sentence once more
  let last: string | null = null; bus.on('dialog:line', ({ text }) => { last = text; answer(text); });
  function answer(text: string | null) { // the answers of the station: the voice comes from voice.ts, here only its trace
    if (!desk || !desk.says.includes(text!)) return; const mine = turn, id = BANDS[desk.band].target;
    recording(text!).then((r) => { if (mine === turn) trace(id, { at: performance.now() + 30, loop: false, seconds: r?.b.duration ?? estimate(text!), parts: [{ at: 0, seconds: r?.b.duration ?? estimate(text!), text: text!, rows: r?.rows }] }); });
  }
}
