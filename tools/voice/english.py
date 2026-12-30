"""The English voices. Only on the graphics card; README.md, "English", explains the setup.

    python tools/voice/english.py design jakob 1 2 3     # invents a voice from voices-en.json, one file per seed in --out, with its measures
    python tools/voice/english.py speak [--voice jakob] [--only id,id] [--force] [--takes 4]     # new and changed lines -> public/voice/en
    python tools/voice/english.py scale                  # draws the line between men and women from the voices in voices-en
    python tools/voice/english.py check                  # hears and measures every finished file again

The rules are the ones of generate.py: words as written, pitch in the range, on the right side of the line after the radio filter, like the voice it should have, no creaky women.
"""
import argparse, json, re, subprocess, sys, tempfile, time
from pathlib import Path
import numpy as np
import soundfile as sf
sys.path.insert(0, str(Path(__file__).parent))
import generate, hear, pitch, speaker, timbre

HERE = Path(__file__).parent; OUT = generate.ROOT / 'public/voice/en'; REF = HERE / 'voices-en'; MANIFEST = HERE / 'manifest-en.json'; SCALE = HERE / 'scale-en.json'
VOICES = json.loads((HERE / 'voices-en.json').read_text()); SPOKEN = json.loads((HERE / 'spoken-en.json').read_text()); RANGE = dict(f=(170, 320), m=(70, 165))
NAMES = set(SPOKEN['names'])

def spoken(text, more={}):
    for a, b in {**SPOKEN['say'], **more}.items(): text = re.sub(rf'(?<!\w){re.escape(a)}(?!\w)', b, text)
    return text

# ---- hearing
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split()
def words(n): return ONES[n] if n < 20 else TENS[n // 10 - 2] + (f' {ONES[n % 10]}' if n % 10 else '') if n < 100 else ' '.join(ONES[int(c)] for c in str(n))
def norm(s):
    s = s.lower().replace('’', "'").replace('x-ray', 'x ray').replace('xray', 'x ray'); s = re.sub(r'(\d)[.,](?=\d)', r'\1 point ', s); s = re.sub(r'(?<=\d)-(?=\d)', ' ', s); s = re.sub(r'\d+', lambda m: f' {words(int(m[0]))} ', s)
    out = []
    for w in re.sub(r"[^\w' ]", ' ', s).replace("'", '').split(): out.append('*' if w in NAMES else SPOKEN['same'].get(w, w))
    return ' '.join(out).split()
def dist(ref, hyp):
    """Word errors. A German name (*) may be heard as anything: nobody writes it down right in English."""
    d = list(range(len(hyp) + 1))
    for i, x in enumerate(ref, 1):
        p, d[0] = d[0], d[0] + 1
        for j, y in enumerate(hyp, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + (0 if x == '*' else 1), p + (x != '*' and x != y))
    return d[-1]
def transcribe(files):
    import os
    with tempfile.TemporaryDirectory() as tmp:
        wavs = [f'{tmp}/{i}.wav' for i in range(len(files))]
        for f, w in zip(files, wavs): subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', '16000', w], check=True)
        subprocess.run([os.environ['WHISPER_CLI'], '-m', os.environ['WHISPER_MODEL'], *os.environ.get('WHISPER_ARGS', '').split(), '-l', 'en', '-nt', '-np', '-otxt', *wavs], check=True, capture_output=True)
        return [' '.join(open(w + '.txt').read().split()) for w in wavs]

# ---- measuring
_ref, _scale = {}, None
def like(e, voice):
    if voice not in _ref: _ref[voice] = speaker.embed(timbre.radio(timbre.load(REF / f'{voice}.wav')))
    return float(e @ _ref[voice])
def woman(e):
    global _scale
    if _scale is None: s = json.loads(SCALE.read_text()) if SCALE.exists() else json.loads(timbre.SCALE.read_text()); _scale = np.array(s['w']), s['b']
    return timbre.woman(e, _scale)
def at16(a, rate): return a if rate == 16000 else np.interp(np.arange(0, len(a), rate / 16000), np.arange(len(a)), a).astype(np.float32)
def measure(x): r = timbre.radio(x); f, low = timbre.f0(x); return dict(hz=f[1], low=round(low, 2), f3=timbre.formants(r)[2], woman=round(woman(speaker.embed(r)), 2))

def device():
    import torch
    if not torch.cuda.is_available(): raise SystemExit('No graphics card in this environment.')
    torch.backends.cudnn.enabled = False  # MIOpen compiles anew for every length
    return dict(device_map='cuda:0', dtype=torch.float32, attn_implementation='sdpa')  # float16 overflows, bfloat16 is slow

def design(name, seeds, out):
    import torch
    from qwen_tts import Qwen3TTSModel
    model = Qwen3TTSModel.from_pretrained(hear.local('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'), **device())
    for seed in seeds:
        names = [n for n in name.split(',') if not (out / f'{n}-{seed}.wav').exists()]
        for i in range(0, len(names), 4): # several at once: much faster than one after the other
            group = names[i:i + 4]; torch.manual_seed(seed); w, rate = model.generate_voice_design(text=[spoken(VOICES[n]['text']) for n in group], instruct=[VOICES[n]['made'] for n in group], language=['English'] * len(group), max_new_tokens=200); torch.cuda.empty_cache()
            files = [out / f'{n}-{seed}.wav' for n in group]
            for f, x in zip(files, w): sf.write(f, x, rate)
            for n, f, x, heard in zip(group, files, w, transcribe(files)): print(f'{n:11}{seed:3} {len(x) / rate:5.1f} s', measure(timbre.load(f)), 'errors', dist(norm(VOICES[n]['text']), norm(heard)), heard, flush=True)

class Qwen:
    def __init__(self):
        from qwen_tts import Qwen3TTSModel
        self.model = Qwen3TTSModel.from_pretrained(hear.local('Qwen/Qwen3-TTS-12Hz-0.6B-Base'), **device()); self.prompts = {}
    def speak(self, voice, texts, seed):
        import torch
        torch.manual_seed(seed)
        if voice not in self.prompts: self.prompts[voice] = self.model.create_voice_clone_prompt(ref_audio=str(REF / f'{voice}.wav'), ref_text=spoken(VOICES[voice]['text']))
        wavs, self.rate = self.model.generate_voice_clone(text=texts, language=['English'] * len(texts), voice_clone_prompt=self.prompts[voice] * len(texts), max_new_tokens=generate.room(texts, 15 * 16)); torch.cuda.empty_cache(); return wavs

SIDES = {'resch': .2}  # Frau Resch is 81: the recording that was chosen by listening measures .26, below the limit of the others
EXTRA = []  # ['day2'], ['day3']: the lines of that day
def lines(): return json.loads(subprocess.run(['node', str(HERE / 'lines.ts'), 'en', *EXTRA], capture_output=True, text=True, check=True).stdout)
def judge(l, a, rate, heard):
    say = l.get('say', l['text']); errors = dist(norm(say), norm(heard)); pace = len(say) / (len(a) / rate); x = at16(a, rate); hz = pitch.pitch(x); sex = VOICES[l['voice']]['sex']; e = speaker.embed(timbre.radio(x)); w = woman(e); same = like(e, l['voice'])
    wrong = [n for n, bad in dict(words=errors, pace=not generate.PACE_EN.get(l['voice'], (7, 22))[0] < pace < generate.PACE_EN.get(l['voice'], (7, 22))[1], pitch=not RANGE[sex][0] <= hz <= RANGE[sex][1], side=(w if sex == 'f' else -w) < SIDES.get(l['voice'], timbre.SIDE), stranger=same < timbre.SAME, low=sex == 'f' and pitch.low(x) > .05, flat=EXTRA == ['asks'] and pitch.flat(l['text'], x)).items() if bad]
    return errors + 5 * ('pace' in wrong) + (20 + max(RANGE[sex][0] - hz, hz - RANGE[sex][1]) / 10) * ('pitch' in wrong) + (20 - 10 * (w if sex == 'f' else -w)) * ('side' in wrong) + 3 * ('stranger' in wrong) + 3 * ('low' in wrong) + ('flat' in wrong), pace, wrong

def speak(o):
    OUT.mkdir(parents=True, exist_ok=True); all_ = lines(); done = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}; ids = {l['id'] for l in all_}
    for f in generate.leftover(OUT, ids, EXTRA[0] if EXTRA else ''): f.unlink()
    todo = []
    if new := sorted({l['voice'] for l in all_} - set(VOICES)): print('left out, no English voice yet:', *new)
    for l in all_:
        if l['voice'] not in VOICES: continue
        want = {'text': l['text'], 'spoken': spoken(l.get('say', l['text']), {**SPOKEN['day2'], **SPOKEN['day3']} if EXTRA else {}), 'voice': l['voice']}
        if not generate.wanted(o.only, l['id']) or (o.voice and l['voice'] not in o.voice.split(',')): continue
        if not o.force and (OUT / f"{l['id']}.mp3").exists() and all(done.get(l['id'], {}).get(k) == v for k, v in want.items()): continue
        todo.append((l, want))
    todo.sort(key=lambda e: (e[0]['voice'], len(e[1]['spoken']))); engine = Qwen() if todo else None
    while todo:
        group = [e for e in todo[:o.batch] if e[0]['voice'] == todo[0][0]['voice']]; todo = todo[len(group):]; best = {}; t = time.time()
        for seed in range(o.seed, o.seed + o.takes):
            left = [e for e in group if e[0]['id'] not in best or best[e[0]['id']][0]]
            if not left: break
            takes = [generate.trim(np.asarray(w, dtype=np.float32), engine.rate) for w in engine.speak(group[0][0]['voice'], [e[1]['spoken'] for e in left], seed)]
            takes = [generate.rest(a, engine.rate, len(e[1]['text']), generate.GOAL[e[0]['voice']][1]) if e[0]['voice'] in generate.GOAL else a for a, e in zip(takes, left)]
            with tempfile.TemporaryDirectory() as tmp:
                for i, a in enumerate(takes): sf.write(f'{tmp}/{i}.wav', a, engine.rate)
                heard = transcribe([f'{tmp}/{i}.wav' for i in range(len(takes))])
            for (l, _), a, h in zip(left, takes, heard):
                slow = generate.tempo(len(l.get('say', l['text'])) / (len(a) / engine.rate), *([generate.GOAL[l['voice']][1]] if l['voice'] in generate.GOAL else []))
                with tempfile.NamedTemporaryFile(suffix='.mp3') as f: generate.encode(generate.cut(a, engine.rate, l['id']), engine.rate, f.name, slow); score, pace, wrong = judge(l, timbre.load(f.name), 16000, h)  # as it will be in the game
                if l['id'] not in best or score < best[l['id']][0]: best[l['id']] = (score, a, seed, h, slow, wrong)
        for l, want in group:
            score, a, seed, h, slow, wrong = best[l['id']]; f = OUT / f"{l['id']}.mp3"; generate.encode(generate.cut(a, engine.rate, l['id']), engine.rate, str(f), slow)
            e = speaker.embed(timbre.radio(timbre.load(f))); done[l['id']] = {**want, 'seed': seed, **pitch.of(f), 'timbre': {'woman': round(woman(e), 2), 'same': round(like(e, l['voice']), 2)}, 'heard': h}
            print(f"{l['id']:24} take {seed} {' '.join(wrong) or 'good'} {h if wrong else ''}", flush=True)
        MANIFEST.write_text(json.dumps({l['id']: done[l['id']] for l in all_ if l['id'] in done}, ensure_ascii=False, indent=1) + '\n'); print(f'  {(time.time() - t) / len(group):.1f} s a line, {len(todo)} left', flush=True)

def scale():
    """As timbre.py --scale, with all English voices. A voice is judged by a line that has not learned from it."""
    timbre.LEARN = {g: [v for v in VOICES if VOICES[v]['sex'] == g] for g in 'fm'}; E = {v: speaker.embed(timbre.radio(timbre.load(REF / f'{v}.wav'))) for v in VOICES}; w, b = timbre.line(E); SCALE.write_text(json.dumps({'from': timbre.LEARN, 'b': round(b, 5), 'w': [round(float(v), 5) for v in w]}) + '\n')
    for v, e in E.items(): print(f'{v:11}{VOICES[v]["sex"]} {timbre.woman(e, timbre.line(E, v)):5.2f}')

def check():
    m = json.loads(MANIFEST.read_text()); all_ = [l for l in lines() if not EXTRA or l['id'] in m]; heard = transcribe([OUT / f"{l['id']}.mp3" for l in all_]); rows = {}
    for l, h in zip(all_, heard):
        a = timbre.load(OUT / f"{l['id']}.mp3"); score, pace, wrong = judge(l, a, 16000, h); x = m[l['id']]; rows.setdefault(l['voice'], []).append((x['pitch'], x['timbre']['woman'], x['timbre']['same'], len(wrong) > 0))
        if wrong: print(l['id'], wrong, '|', l['text'], '|', h)
    for v, r in rows.items(): r = np.array(r, float); print(f"{v:11}{VOICES[v]['sex']} lines {len(r):3}  pitch {np.median(r[:, 0]):4.0f} ({r[:, 0].min():.0f} to {r[:, 0].max():.0f})  woman {np.median(r[:, 1]):5.2f} ({r[:, 1].min():.2f} to {r[:, 1].max():.2f})  same {np.median(r[:, 2]):.2f} (least {r[:, 2].min():.2f})  to look at {int(r[:, 3].sum())}")

if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('do', choices=['design', 'speak', 'scale', 'check']); p.add_argument('names', nargs='*'); p.add_argument('--out', default='.'); p.add_argument('--voice', default=''); p.add_argument('--only', default=''); p.add_argument('--force', action='store_true'); p.add_argument('--takes', type=int, default=4); p.add_argument('--seed', type=int, default=1); p.add_argument('--batch', type=int, default=4); generate.days(p)
    o = p.parse_args()
    if o.day: MANIFEST, EXTRA = HERE / f'manifest-{o.day}-en.json', [o.day]
    if o.do == 'design': design(o.names[0], [int(s) for s in o.names[1:]] or [2], Path(o.out))
    else: dict(speak=lambda: speak(o), scale=scale, check=check)[o.do]()
    if o.do == 'speak': subprocess.run(['node', str(HERE / 'mark.ts')], check=True)  # marked as made by AI
