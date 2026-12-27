"""How a voice sounds in the game, not only how high it is: measured dry and through the radio filter of src/audio/audio.ts.

    source ~/.cache/cq-voice/env.sh; export HIP_VISIBLE_DEVICES=0; PY=~/.cache/cq-voice/gpu/bin/python
    nice $PY tools/voice/timbre.py                      # every recording, writes `timbre` into manifest.json
    nice $PY tools/voice/timbre.py a.wav b.wav          # compares files with the voices of the game
    nice $PY tools/voice/timbre.py --speakers           # one row per voice
    nice $PY tools/voice/timbre.py --scale              # draws the line in scale.json again, prints how well it holds

`woman` runs from -1 (like the men) to 1 (like the women) along a line between the speaker embeddings of the voices in
LEARN, kept in scale.json so that a new recording never moves it. It needs the WeSpeaker model (SPEAKER_MODEL), whose
input is evened out over time: it hears the throat, not the tone control, so it cannot judge the radio filter itself.
The model runs on the graphics card (speaker.py) and stops without one. Only with CQ_CPU=1 it computes on the processor.
"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from scipy.signal import lfilter, resample_poly

HERE = Path(__file__).parent; OUT = HERE / '../../public/voice'; SCALE = HERE / 'scale.json'; RATE = 16000
MODEL = os.environ.get('SPEAKER_MODEL', os.path.expanduser('~/ai/voice/models/wespeaker_en_voxceleb_resnet34_LM.onnx'))
RADIO = [('highpass', 320, .7, 0), ('peaking', 2000, .8, 4), ('lowpass', 3500, .7, 0)]  # the same numbers as in audio.ts, the test compares them

# Not Gerti and Frau Moser: their voices are the ones in question
LEARN = dict(f=['mitzi', 'seewalden', 'hamburg', 'neighbour1', 'neighbour4'], m=['jakob', 'leitstelle', 'petek', 'reiter', 'hochau', 'wien', 'neighbour2', 'neighbour3'])

SIDE, SAME = .3, .6  # the least `woman` for a woman (a man: at most -.3), and the least likeness of a take to voices/<name>.wav

def biquad(kind, f, q, db, rate=RATE):
    """Coefficients as the Web Audio API defines them (Q of the pass filters is in dB)."""
    w = 2 * np.pi * f / rate; c = np.cos(w); g = 10 ** (db / 40)
    if kind == 'peaking': al = np.sin(w) / (2 * q); b, a = [1 + al * g, -2 * c, 1 - al * g], [1 + al / g, -2 * c, 1 - al / g]
    else:
        al = np.sin(w) / (2 * 10 ** (q / 20)); s = -1 if kind == 'highpass' else 1
        b, a = [(1 - s * c) / 2, s * (1 - s * c), (1 - s * c) / 2], [1 + al, -2 * c, 1 - al]
    return np.array(b) / a[0], np.array(a) / a[0]

def radio(x, stages=RADIO, rate=RATE):
    for s in stages: x = lfilter(*biquad(*s, rate), x)
    return x.astype(np.float32)

def load(f, rate=RATE):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)

def loud(x, n, hop, share=.15):
    k = 1 + max(0, len(x) - n) // hop; w = np.stack([x[i * hop:i * hop + n] for i in range(k)]); e = np.sqrt((w ** 2).mean(1)); return w, e > e.max() * share

def f0(x):
    """10, 50 and 90 % of the pitch, and the share of voiced frames that are low for a woman (creak, or an octave down)."""
    import librosa
    f, v, _ = librosa.pyin(x, fmin=60, fmax=450, sr=RATE, frame_length=1024, hop_length=320); f = f[v]
    return (np.percentile(f, [10, 50, 90]).round().astype(int).tolist(), float((f < 150).mean())) if len(f) > 5 else ([0, 0, 0], 1.)

def formants(x):
    """Medians of F1 to F3 over loud, vowel-like frames (LPC, 5500 Hz). A shorter vocal tract gives higher ones."""
    import librosa
    y = resample_poly(x, 11, 16); y = np.append(y[0], y[1:] - .97 * y[:-1]).astype(np.float64); w, on = loud(y, 330, 110, .25); found = []
    for s in w[on]:
        if np.mean(np.diff(np.sign(s)) != 0) > .3: continue  # hissing sounds
        r = np.roots(librosa.lpc(s * np.hamming(330), order=12)); r = r[np.imag(r) > .01]
        f = np.angle(r) * 11000 / 2 / np.pi; b = -np.log(np.abs(r)) * 11000 / np.pi; f = np.sort(f[(f > 200) & (b < 500)])
        if len(f) >= 3: found.append(f[:3])
    return np.median(found, 0).round().astype(int).tolist() if len(found) > 5 else [0, 0, 0]

def bright(x):
    """Level from 1.5 to 3.4 kHz against 300 Hz to 1 kHz, in dB."""
    w, on = loud(x, 512, 256); p = (np.abs(np.fft.rfft(w[on] * np.hanning(512))) ** 2).mean(0); f = np.fft.rfftfreq(512, 1 / RATE)
    return round(float(10 * np.log10(p[(f > 1500) & (f < 3400)].sum() / p[(f > 300) & (f < 1000)].sum())), 1)

_net = None
def fbank(x):
    """80 mel bands as Kaldi makes them, mean removed."""
    n, hop, size = 400, 160, 512; w = np.lib.stride_tricks.sliding_window_view(np.asarray(x, np.float64) * 32768, n)[::hop]
    w = w - w.mean(1, keepdims=True); w = np.concatenate([w[:, :1] * .03, w[:, 1:] - .97 * w[:, :-1]], 1) * np.hamming(n)
    p = np.abs(np.fft.rfft(w, size)) ** 2; mel = lambda f: 1127 * np.log(1 + f / 700); e = np.linspace(mel(20), mel(RATE / 2), 82); k = mel(np.arange(size // 2) * RATE / size)
    bank = np.maximum(0, np.minimum((k - e[:-2, None]) / (e[1] - e[0]), (e[2:, None] - k) / (e[1] - e[0])))
    m = np.log(np.maximum(p[:, :-1] @ bank.T, 1.2e-7)); return (m - m.mean(0)).astype(np.float32)

def embed(x):
    """Who is speaking, as a unit vector."""
    if os.environ.get('CQ_CPU'): return embed_cpu(x)
    import speaker
    return speaker.embed(x)

def embed_cpu(x):
    """The same with onnxruntime, which knows only the processor here."""
    global _net
    import onnxruntime
    if _net is None: o = onnxruntime.SessionOptions(); o.intra_op_num_threads = 2; _net = onnxruntime.InferenceSession(MODEL, o, providers=['CPUExecutionProvider'])
    return unit(_net.run(None, {_net.get_inputs()[0].name: fbank(x)[None]})[0][0])

unit = lambda v: v / np.linalg.norm(v)

def line(E, leave=''):
    """The line from the men to the women. E: {voice: mean embedding}."""
    F, M = (np.mean([unit(E[v]) for v in LEARN[g] if v != leave], 0) for g in 'fm'); d = F - M; w = 2 * d / (d @ d); return w, float((F + M) / 2 @ w)

_scale = None
def woman(e, leaning=None):
    global _scale
    if leaning is None:
        if _scale is None: s = json.loads(SCALE.read_text()); _scale = np.array(s['w']), s['b']
        leaning = _scale
    return float(e @ leaning[0] - leaning[1])

_ref = {}
def like(e, voice):
    """Likeness to the invented voice in voices/<name>.wav, None for the voices without one."""
    ref = HERE / 'voices' / f'{voice}.wav'
    if voice not in _ref: _ref[voice] = embed(radio(load(ref))) if ref.exists() else None
    return None if _ref[voice] is None else float(e @ _ref[voice])

def judge(x, voice):
    """For generate.py: does this take, over the radio, sound like a woman, and like the voice it should have?"""
    e = embed(radio(x)); return woman(e), like(e, voice)

def of(file, voice):
    """What manifest.json keeps of a finished recording."""
    return facts(embed(radio(load(file))), voice)

def facts(e, voice):
    s = like(e, voice); return {'woman': round(woman(e), 2), **({} if s is None else {'same': round(s, 2)})}

def main():
    lines = {l['id']: l for l in json.loads(subprocess.run(['node', str(HERE / 'lines.mjs')], capture_output=True, text=True, check=True).stdout)}
    path = HERE / 'manifest.json'; m = json.loads(path.read_text()); ids = [k for k in m if k in lines and (OUT / f'{k}.mp3').exists()]; args = [a for a in sys.argv[1:] if not a.startswith('-')]
    G = {l['voice']: 'f' if l['range'][0] > 165 else 'm' for l in lines.values()}; voices = sorted({m[k]['voice'] for k in ids}, key=lambda v: (G[v], v)); of = lambda v: [k for k in ids if m[k]['voice'] == v]
    with ThreadPoolExecutor(2) as pool: E = {k: embed(x) for k, x in zip(ids, pool.map(lambda k: radio(load(OUT / f'{k}.mp3')), ids))}
    mean = {v: unit(np.mean([E[k] for k in of(v)], 0)) for v in voices}
    def row(name, x, e):
        q, low = f0(x); y = radio(x); q2, low2 = f0(y); near = sorted(((round(float(e @ mean[v]), 2), v) for v in voices), reverse=True)
        print(f"{name:12} dry f0 {q} low {low:.2f} F {formants(x)} bright {bright(x):5} | radio f0 {q2} low {low2:.2f} F {formants(y)} bright {bright(y):5} woman {woman(e):5.2f} near", ' '.join(f'{v} {s}' for s, v in near[:4]), flush=True)
    if '--scale' in sys.argv:
        w, b = line(mean); SCALE.write_text(json.dumps({'from': LEARN, 'b': round(b, 5), 'w': [round(float(a), 5) for a in w]}) + '\n')
        for v in voices: print(f'{v:12} {G[v]} {woman(mean[v], line(mean, v)):5.2f}  with this voice left out')
    elif args:
        for a in args: x = load(a); row(Path(a).stem[:12], x, embed(radio(x)))
    elif '--speakers' in sys.argv:
        for v in voices: row(f'{v} {G[v]}', np.concatenate([load(OUT / f'{k}.mp3') for k in of(v)][:12]), mean[v])
    else:
        for k in ids: m[k]['timbre'] = facts(E[k], m[k]['voice'])
        path.write_text(json.dumps(m, ensure_ascii=False, indent=1) + '\n')
        for v in voices: t = [m[k]['timbre'] for k in of(v)]; w = [e['woman'] for e in t]; print(f"{v:12} {G[v]} woman {min(w):5.2f} / {np.median(w):5.2f} / {max(w):5.2f}   like voices/{v}.wav from {min(e.get('same', 1) for e in t)}")

if __name__ == '__main__': main()
