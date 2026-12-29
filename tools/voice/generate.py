"""Speaks every line of the game once, offline, and writes public/voice/<id>.mp3.

python tools/voice/generate.py [--engine pocket|qwen] [--only id,id] [--voice gerti] [--force] [--takes 4] [--day2 | --day3 | --asks]

Only new or changed lines are generated. Each take is transcribed with Whisper; the first take without
a word error, in the right pitch, on the right side of timbre.py and without low or creaky parts wins, otherwise the best one. tools/voice/README.md explains the setup.
"""
import argparse, fnmatch, json, os, re, subprocess, sys, tempfile, time
from pathlib import Path
import numpy as np
import soundfile as sf
sys.path.insert(0, str(Path(__file__).parent))
import hear, pitch, timbre

HERE = Path(__file__).parent; ROOT = HERE.parents[1]; OUT = ROOT / 'public/voice'
MANIFEST = HERE / 'manifest.json'
# Seconds taken off the end: somebody falls silent in the middle of the last word
CUT = {'d3-light-0': .4}
# Signs a second that a take may have, where it is not the usual: Frau Resch is 81 and speaks as slowly as in the recording that was chosen (6.5)
PACE = {'resch': (4.5, 9)}
PACE_EN = {'resch': (6, 10.5)}  # her English recording has 9.4
GOAL = {'resch': (6.8, 9.4)}  # German, English
# The most of a woman's line that may lie below 135 Hz, in German. Frau Stromberger was chosen by listening, and the chosen recording itself measures .088: her voice goes low at the end of a sentence. Hers alone may have .1
LOW = {'stromberger': .1}

def leftover(folder, ids, day):
    """Files without a line. All days lie in one folder: what begins with d and a number belongs to a later day, and each run only looks at its own. The questions (--asks) have names of days two and three, their run removes nothing and the others leave them alone."""
    if day == 'asks': return []
    asks = {l['id'] for l in json.loads(subprocess.run(['node', str(HERE / 'lines.ts'), 'asks'], capture_output=True, text=True, check=True).stdout)}
    return [f for f in folder.glob('*.mp3') if f.stem not in ids and f.stem not in asks and (f.stem.startswith(f'd{day[-1]}') if day else not re.match(r'd\d', f.stem))]

def days(p):
    for d in ('day2', 'day3', 'asks'): p.add_argument(f'--{d}', dest='day', action='store_const', const=d, default='', help=f'the lines of {d}' if d != 'asks' else 'the questions after the player has spoken himself, days two and three')

def tempo(pace, most=17):
    """Fast takes are slowed down a little, at the same pitch. most: signs a second."""
    return min(1, max(.88, most / pace))

def rest(a, rate, signs, goal, most=.9):
    """Longer pauses, up to `most` seconds more in each, until the line has `goal` signs a second. Only for the voices in PACE: the model speaks short lines faster than the recording that was chosen."""
    lack = signs / goal - len(a) / rate; n = int(rate * .02); level = np.array([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, len(a) - n, n)]); quiet = level < .04 * level.max(); gaps = []; i = 0
    while i < len(quiet):
        j = i
        while j < len(quiet) and quiet[j]: j += 1
        if j - i >= 6 and i > 10 and j < len(quiet) - 5: gaps.append((i + j) // 2 * n)
        i = max(j, i + 1)
    if lack <= 0 or not gaps: return a
    more = np.zeros(int(min(most, lack / len(gaps)) * rate), a.dtype); out = []; last = 0
    for g in gaps: out += [a[last:g], more]; last = g
    return np.concatenate([*out, a[last:]])

def finished(a, rate, id, tempo):
    """Pitch, low share and the sound of a take as it will be in the game, encoded and slowed down: at full loudness the quiet ends of sentences count too."""
    with tempfile.NamedTemporaryFile(suffix='.mp3') as f: encode(cut(a, rate, id), rate, f.name, tempo); return {**pitch.of(f.name), 'x': timbre.load(f.name)}

def cut(a, rate, id): return a[:len(a) - int(CUT[id] * rate)] if id in CUT else a

def wanted(only, id):
    """--only: ids or patterns, for example 'd2-*'"""
    return not only or any(fnmatch.fnmatchcase(id, o) for o in only.split(',') if o)

def spoken(text):
    for a, b in json.loads((HERE / 'spoken.json').read_text()).items(): text = re.sub(rf'(?<!\w){re.escape(a)}(?!\w)', b, text)
    return text

class Pocket:
    """Kyutai Pocket TTS, library voices only. On the graphics card like Qwen; POCKET names the folder with the package if this environment lacks it."""
    VOICES = dict(jakob='george', leitstelle='peter_yearsley', petek='bill_boerst', reiter='paul', wien='stuart_bell', hochau='michael',
                  neighbour2='juergen', neighbour3='charles', neighbour4='jane', air1='anna', driver1='javert', driver2='marius')
    def __init__(self):
        if os.environ.get('POCKET'): sys.path.append(os.environ['POCKET'])  # at the end, so that torch stays the one for the card
        where = hear.device()['device_map']
        from pocket_tts import TTSModel
        self.model = TTSModel.load_model(language='german_24l').to(where); self.rate = self.model.sample_rate; self.states = {}
    def speak(self, voice, text, seed):
        import torch
        torch.manual_seed(seed)
        if voice not in self.states: self.states[voice] = self.model.get_state_for_audio_prompt(self.VOICES[voice])
        return self.model.generate_audio(self.states[voice], text).cpu().numpy()

class Qwen:
    """Qwen3-TTS. voices/<name>.wav is a synthetic voice made by design.py; it keeps the speaker the same in all lines."""
    def __init__(self):
        import torch
        from qwen_tts import Qwen3TTSModel
        self.model = Qwen3TTSModel.from_pretrained(hear.local('Qwen/Qwen3-TTS-12Hz-0.6B-Base'), **hear.device()); self.rate = 24000; self.prompts = {}
        self.voices = json.loads((HERE / 'voices.json').read_text())
    def speak(self, voice, text, seed): return self.speak_all(voice, [text], seed)[0]
    def speak_all(self, voice, texts, seed):
        """Several lines of one voice at once: the model is slowed down by memory, four take much less than four times as long as one."""
        import torch
        torch.manual_seed(seed)
        if voice not in self.prompts: self.prompts[voice] = self.model.create_voice_clone_prompt(ref_audio=str(HERE / 'voices' / f'{voice}.wav'), ref_text=self.voices[voice]['text'])
        wavs, self.rate = self.model.generate_voice_clone(text=texts, language=['German'] * len(texts), voice_clone_prompt=self.prompts[voice] * len(texts), max_new_tokens=room(texts, 12 * 16))
        torch.cuda.empty_cache()  # else the card fills up after long groups and everything becomes very slow
        return wavs

def room(texts, least):
    """Steps the model may take, 12.5 a second: enough for a long sentence spoken slowly."""
    return max(least, int(1.4 * max(map(len, texts))))

def trim(a, rate, floor=0.01, pad=0.06):
    n = int(rate * 0.02); level = np.array([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, len(a) - n, n)])
    loud = np.flatnonzero(level > floor * max(1e-6, level.max()))
    return a[max(0, int(loud[0] * n - pad * rate)):int((loud[-1] + 1) * n + 2 * pad * rate)]

def encode(a, rate, target, tempo=1):
    """Same loudness for every line (-17 LUFS), short fades, mono MP3."""
    with tempfile.TemporaryDirectory() as tmp:
        wav = f'{tmp}/a.wav'; sf.write(wav, a, rate); d = len(a) / rate / tempo
        base = f'atempo={tempo:.3f},highpass=f=60,afade=t=in:d=0.01,afade=t=out:st={d - 0.03:.3f}:d=0.03'
        log = subprocess.run(['ffmpeg', '-hide_banner', '-i', wav, '-af', base + ',ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
        gain = -17 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', f'{base},volume={gain:.2f}dB,alimiter=limit=0.89:level=0', '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', target], check=True)

def main():
    p = argparse.ArgumentParser(); p.add_argument('--engine', default='pocket', choices=['pocket', 'qwen'], help='speaks only the voices of this engine: qwen those in voices.json, pocket the others'); p.add_argument('--only', default=''); p.add_argument('--voice', default=''); p.add_argument('--force', action='store_true'); p.add_argument('--takes', type=int, default=4); p.add_argument('--quick', action='store_true', help='one take, not checked'); p.add_argument('--seed', type=int, default=1); p.add_argument('--batch', type=int, default=4, help='qwen: lines spoken at once in the first take'); days(p)
    global MANIFEST
    o = p.parse_args()
    if o.day: MANIFEST = HERE / f'manifest-{o.day}.json'
    OUT.mkdir(parents=True, exist_ok=True)
    lines = json.loads(subprocess.run(['node', str(HERE / 'lines.ts'), *([o.day] if o.day else [])], capture_output=True, text=True, check=True).stdout)
    done = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    ids = {l['id'] for l in lines}; done = {k: v for k, v in done.items() if k in ids}
    for f in leftover(OUT, ids, o.day): f.unlink()
    engine = None; native = json.loads((HERE / 'voices.json').read_text())
    todo = []
    if new := sorted({l['voice'] for l in lines} - set(native) - set(Pocket.VOICES)): print('left out, no German voice yet:', *new)
    for l in lines:
        want = {'text': l['text'], 'spoken': spoken(l.get('say', l['text'])), 'voice': l['voice'], 'engine': o.engine}; have = done.get(l['id'], {})
        if (l['voice'] in native) != (o.engine == 'qwen') or l['voice'] not in {**native, **Pocket.VOICES}: continue
        if not wanted(o.only, l['id']) or (o.voice and l['voice'] not in o.voice.split(',')): continue
        if not o.force and (OUT / f"{l['id']}.mp3").exists() and all(have.get(k) == v for k, v in want.items()): continue
        todo.append((l, want))
    todo.sort(key=lambda e: (e[0]['voice'], len(e[1]['spoken'])))  # lines of one length wait for each other the least
    first = {}
    for i, (l, want) in enumerate(todo):
        engine = engine or dict(pocket=Pocket, qwen=Qwen)[o.engine](); best = None; t = time.time()
        for seed in range(o.seed, o.seed + (1 if o.quick else o.takes)):
            if seed == o.seed and o.engine == 'qwen' and l['id'] not in first:
                group = [e for e in todo[i:i + o.batch] if e[0]['voice'] == l['voice']]; first.update(zip([e[0]['id'] for e in group], engine.speak_all(l['voice'], [e[1]['spoken'] for e in group], seed)))
            a = trim(np.asarray(first.pop(l['id']) if seed == o.seed and l['id'] in first else engine.speak(l['voice'], want['spoken'], seed), dtype=np.float32), engine.rate)
            if l['voice'] in GOAL: a = rest(a, engine.rate, len(l.get('say', l['text'])), GOAL[l['voice']][0])
            heard = l.get('say', l['text'])
            if not o.quick:
                with tempfile.NamedTemporaryFile(suffix='.wav') as f: sf.write(f.name, a, engine.rate); heard = hear.hear_all([f.name])[0]
            ref, hyp = hear.norm(l.get('say', l['text'])), hear.norm(heard); errors = hear.dist(ref, hyp); pace = len(l.get('say', l['text'])) / (len(a) / engine.rate)
            slow, fast = PACE.get(l['voice'], (7, 21)); rate = tempo(pace, 7 if l['voice'] in PACE else 17); score = errors + (5 if not slow < pace * (rate if l['voice'] in PACE else 1) < fast else 0)  # a take that drags or races is a failed one
            end = finished(a, engine.rate, l['id'], rate); hz = end['pitch']; score += 0 if l['range'][0] <= hz <= l['range'][1] else 20
            female = l['range'][0] > 165; woman, same = timbre.judge(end['x'], l['voice'])  # pitch alone is not enough: a high voice with a dark throat is heard as a man on the radio
            wrong = [n for n, bad in dict(side=(woman if female else -woman) < timbre.SIDE, stranger=same is not None and same < timbre.SAME + .02, low=female and end['low'] > LOW.get(l['voice'], .05), flat=o.day == 'asks' and pitch.flat(l['text'], end['x'])).items() if bad]
            score += 20 * ('side' in wrong) + 3 * ('stranger' in wrong) + (3 + 10 * end['low']) * ('low' in wrong) + ('flat' in wrong)
            if best is None or score < best[0]: best = (score, a, seed, heard, errors, pace, wrong, rate)
            if score == 0: break
        encode(cut(best[1], engine.rate, l['id']), engine.rate, str(OUT / f"{l['id']}.mp3"), best[7])
        done = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}  # both engines may run side by side
        done[l['id']] = {**want, 'seed': best[2], **pitch.of(OUT / f"{l['id']}.mp3"), 'timbre': timbre.of(OUT / f"{l['id']}.mp3", l['voice']), **({} if o.quick else {'heard': best[3]})}
        MANIFEST.write_text(json.dumps({l['id']: done[l['id']] for l in lines if l['id'] in done}, ensure_ascii=False, indent=1) + '\n')
        print(f"{l['id']:22} errors {best[4]} pace {best[5]:.0f} take {best[2]} {time.time() - t:.0f}s {best[3] if best[4] else ''} {' '.join(best[6])}", flush=True)

if __name__ == '__main__':
    main(); subprocess.run(['node', str(HERE / 'mark.ts')], check=True)  # marked as made by AI
