// Listens to a whole day with its voices, for day2.ts with CQ_HEAR=1: which recording plays, for how long, what stands on the screen meanwhile, and whether two speak at once.
import '../../lang/node.ts';
import type { Human } from './human.ts';
import type { VoiceLine } from '../../src/audio/voice-lines.ts';

/** One recording that was started. at: ms since the page was opened; length: seconds of the file; end: null while it plays; whole: heard to its end; dark: how often of `looks` its words were not on the screen. */
type Take = { id: string; at: number; length: number; end: number | null; whole: boolean; looks: number; dark: number; over: string | null };
/** Runs in every page before the game: follows the bytes of a recording from the network to the loudspeaker. */
const PROBE = `(()=>{const KEY='cq-dev-takes',words=WORDS,takes=JSON.parse(sessionStorage.getItem(KEY)??'[]'),shown=JSON.parse(sessionStorage.getItem(KEY+'-shown')??'[]'),keep=()=>{sessionStorage.setItem(KEY,JSON.stringify(takes));sessionStorage.setItem(KEY+'-shown',JSON.stringify(shown))};
 for(const t of takes)if(t.end===null)t.end=t.at;
 const ids=new WeakMap(),{fetch}=window,{slice}=ArrayBuffer.prototype,{decodeAudioData}=BaseAudioContext.prototype,{start,stop}=AudioBufferSourceNode.prototype,live=new Map(),flat=(s)=>s.replace(/\\s+/g,' ').trim();
 window.fetch=async(...a)=>{const r=await fetch(...a),id=/voice[/-](?:en[/-])?([^/]+)\\.mp3$/.exec(String(a[0]?.url??a[0]))?.[1];if(id){const read=r.arrayBuffer.bind(r);r.arrayBuffer=async()=>{const b=await read();ids.set(b,id);return b}}return r};
 ArrayBuffer.prototype.slice=function(...a){const b=slice.apply(this,a);if(ids.has(this))ids.set(b,ids.get(this));return b};
 BaseAudioContext.prototype.decodeAudioData=async function(b,...a){const id=ids.get(b),d=await decodeAudioData.call(this,b,...a);if(id)ids.set(d,id);return d};
 const close=(s,whole)=>{const t=live.get(s);if(!t)return;live.delete(s);t.end=performance.now();t.whole=whole;keep()};
 AudioBufferSourceNode.prototype.start=function(...a){const id=this.buffer&&ids.get(this.buffer);if(id){const t={id,at:performance.now(),length:this.buffer.duration,end:null,whole:false,looks:0,dark:0,over:[...live.values()][0]?.id??null};takes.push(t);live.set(this,t);this.addEventListener('ended',()=>close(this,true));keep()}return start.apply(this,a)};
 AudioBufferSourceNode.prototype.stop=function(...a){close(this,false);return stop.apply(this,a)};
 setInterval(()=>{for(const t of live.values()){if(performance.now()-t.at<250||!words[t.id])continue;const said=flat([...document.querySelectorAll('.cq-ui .dialog .line,.cq-ui .aside,.cq-ui .radio .display,.cq-ui .seek')].filter(e=>e.offsetParent).map(e=>e.innerText).join(' '));t.looks++;if(!said.includes(flat(words[t.id])))t.dark++}},200);
 const byText=new Map(Object.entries(words).map(([id,t])=>[t,id])),wait=setInterval(()=>{const bus=window.__cq?.bus;if(!bus)return;clearInterval(wait);bus.on('dialog:line',({text,silent})=>{const id=byText.get(text);if(id&&!silent&&!shown.includes(id)){shown.push(id);keep()}});bus.on('aside:say',({lines})=>{for(const l of lines){const id=byText.get(l.full??l.text);if(id&&!l.quiet&&!shown.includes(id)){shown.push(id);keep()}}})},20);
 window.__takes={takes,shown,get busy(){return live.size>0||!!window.__cq?.audio.speaking}}})()`;

/** Carries the address of a sound file along with its bytes, for day3.ts: added to every new document before the game. */
export const CARRY = `(()=>{const from=window.__from=new WeakMap(),f=window.fetch;window.fetch=async(...a)=>{const r=await f(...a),b=r.arrayBuffer.bind(r);r.arrayBuffer=async()=>{const d=await b();from.set(d,String(r.url));return d};return r}})()`;

export async function listen(g: Human, en: boolean) {
  const q = en ? '?lang=en' : '', { day2Lines } = await import(`../../src/audio/day2-lines.ts${q}`) as { day2Lines(): VoiceLine[] }, lines = day2Lines(), words = Object.fromEntries(lines.map((l) => [l.id, l.shown ?? l.text]));
  await g.b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: PROBE.replace('WORDS', () => JSON.stringify(words)) });
  const read = () => g.ev<{ takes: Take[]; shown: string[] }>('({takes:__takes.takes,shown:__takes.shown})');
  return {
    /** Until nobody has spoken for a moment: the dialog goes on by itself after a line. A text without a voice as long as it takes to read it. -> true when another line stands there now. */
    async wait(ms: number) {
      const line = `document.querySelector('.dialog .line').innerText`, before = await g.ev<string>(line), from = (await read()).takes.length;
      for (let quiet = 0, i = 0; quiet < 9 && i < 600; i++) { quiet = await g.ev<boolean>('__takes.busy') ? 0 : quiet + 1; await g.ev('new Promise((r)=>setTimeout(r,100))'); }
      if ((await read()).takes.length === from) await g.ev(`new Promise((r)=>setTimeout(r,${Math.min(ms, 2500)}))`);
      return await g.ev<string>(line) !== before;
    },
    /** What was wrong, and what was heard. */
    async report() {
      const { takes, shown } = await read(), whole = new Set(takes.filter((t) => t.whole).map((t) => t.id)), wrong: string[] = [];
      for (const t of takes) { if (t.over) wrong.push(`${t.id} begins while ${t.over} speaks`); if (t.whole && Math.abs((t.end! - t.at) / 1000 - t.length) > 0.6) wrong.push(`${t.id} took ${((t.end! - t.at) / 1000).toFixed(1)} s, its file is ${t.length.toFixed(1)} s`); if (t.dark > 1) wrong.push(`the words of ${t.id} were not on the screen in ${t.dark} of ${t.looks} looks`); }
      for (const id of shown) if (!whole.has(id)) wrong.push(`${id} was shown, ${takes.some((t) => t.id === id) ? 'but never heard to its end' : 'but not heard'}`);
      return { wrong, heard: [...whole].filter((id) => words[id]), cut: takes.filter((t) => !t.whole).map((t) => t.id), missing: lines.map((l) => l.id).filter((id) => !whole.has(id)) };
    },
  };
}
