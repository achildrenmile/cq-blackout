// The microphone, as plain samples. Nothing is kept or sent: every piece goes to the recogniser and is gone.
const TAP = 'registerProcessor("tap",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0;this.on=false;this.port.onmessage=({data})=>{this.on=data;if(!data)this.port.postMessage(this.b.slice(0,this.n));this.n=0;if(!data)this.port.postMessage(null)}}process([i]){const c=i[0];if(this.on&&c)for(const x of c){this.b[this.n++]=x;if(this.n===2048){this.port.postMessage(this.b.slice());this.n=0}}return true}})'; // takes nothing before record() and nothing after pause()

export type Mic = { readonly rate: number; readonly live: boolean; record(fn: (samples: Float32Array) => void): void; pause(tail?: number): Promise<void>; close(): void };

/** iOS: the game plays like a video ('playback' in audio.ts), and in that mode Safari gives no microphone. So it is switched before the microphone opens, and back once it is closed. */
const session = (type: string) => { try { const { audioSession } = navigator as Navigator & { audioSession?: { type: string } }; if (audioSession) audioSession.type = type; } catch { /* old browser */ } };
/** How many samples a second it will give, without opening it. */
export function rateOf() { const c = new AudioContext(), rate = c.sampleRate; c.close().catch(() => {}); return rate; }
/** Asks for the microphone. Without echo cancellation: a fresh one swallows the voice for up to eight seconds while the game is to be heard. The game is silent instead (mute in audio.ts). -> { rate, record(fn), pause() -> Promise, close() } Throws when there is none or the player says no. */
export async function openMic() { session('play-and-record'); try { return await open(); } catch (e) { session('playback'); throw e; } }
async function open(): Promise<Mic> {
  if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
  const ctx = new AudioContext(), url = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })); let to: ((samples: Float32Array) => void) | null = null, flushed: (() => void) | null = null;
  try { await ctx.audioWorklet.addModule(url); if (ctx.state !== 'running') await ctx.resume(); } catch (e) { stream.getTracks().forEach((t) => t.stop()); ctx.close(); throw e; } finally { URL.revokeObjectURL(url); }
  const tap = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 0 }), source = ctx.createMediaStreamSource(stream); source.connect(tap);
  tap.port.onmessage = ({ data }) => { if (data) to?.(data); else { flushed?.(); flushed = null; } };
  return {
    rate: ctx.sampleRate, get live() { return stream.getTracks().every((t) => t.readyState === 'live') && ctx.state === 'running'; },
    /** From now on fn gets the samples. Before that the microphone is open, but nothing is taken from it. */
    record(fn) { to = fn; tap.port.postMessage(true); },
    /** The key is up. What was said before that is still on its way through the device: wait for it, at most a tenth of a second, then stop. */
    async pause(tail = Math.min(100, 40 + 1000 * ((stream.getAudioTracks()[0].getSettings() as MediaTrackSettings & { latency?: number }).latency ?? 0.03))) { await new Promise((go) => setTimeout(go, tail)); await new Promise<void>((go) => { flushed = go; tap.port.postMessage(false); setTimeout(go, 300); }); to = null; },
    close() { to = null; stream.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); session('playback'); },
  };
}
/** An audio file as samples: voice memos from the phone. */
export async function samplesOf(file: Blob | Response) { const c = new OfflineAudioContext(1, 1, 16000), b = await c.decodeAudioData(await file.arrayBuffer()), out = new Float32Array(b.length); for (let k = 0; k < b.numberOfChannels; k++) b.getChannelData(k).forEach((x, i) => { out[i] += x / b.numberOfChannels; }); return out; }
