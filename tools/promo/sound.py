"""Music, noises and voices of the two films: python sound.py quer|hoch   (in the work folder; writes snd/<film>.wav)
The score uses the instruments of tools/music/make.py. Voices and the pieces of the opening come from public/. Nothing else."""
import hashlib, inspect, os, subprocess, sys, types
from pathlib import Path
import numpy as np, soundfile as sf
os.nice(15); ROOT = Path(__file__).resolve().parents[2]; FILM = sys.argv[1]
src = (ROOT / 'tools/music/make.py').read_text().split('PIECES = dict')[0]  # the instruments, without rendering the game music
mk = types.ModuleType('mk'); mk.__file__ = str(ROOT / 'tools/music/make.py'); exec(compile(src, 'make.py', 'exec'), mk.__dict__)
SR, TAU, Mix, band, time, hz = mk.SR, mk.TAU, mk.Mix, mk.band, mk.time, mk.hz; rng = np.random.default_rng(11); BEAT = 0.6
db = lambda x: 10 ** (x / 20)

def load(path, af='anull'):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(ROOT / 'public' / path), '-af', af, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
# as in src/audio/audio.js: small loudspeaker, some presence, a click at both ends and faint noise
RADIO = 'highpass=f=320,equalizer=f=2000:t=q:w=0.8:g=5,lowpass=f=3400,acompressor=threshold=-20dB:ratio=3:attack=4:release=80:makeup=2'
NEAR = 'highpass=f=80,equalizer=f=3000:t=q:w=1:g=2'
def click(open_=True): t = time(.06); return band(rng.standard_normal(len(t)), 500, 3200) * np.exp(-t * (70 if open_ else 45)) * .5
def noise(d, lo, hi): return band(rng.standard_normal(int(d * SR)), lo, hi)
def level(x, rms): return x * rms / (np.sqrt((x[np.abs(x) > .02] ** 2).mean()) + 1e-9)
def part(v, cut): return v if cut is None else v[int(cut[0] * SR):int(cut[1] * SR)]  # whole sentences only
def radio(name, cut=None):
    v = part(load(f'voice/{name}.mp3', RADIO).mean(1), cut); v = level(v, .20); lead, tail = int(.16 * SR), int(.22 * SR)
    x = np.concatenate([np.zeros(lead), v, np.zeros(tail)]); x += noise(len(x) / SR + .01, 500, 3400)[:len(x)] * .016; c = click(); x[:len(c)] += c * .55; c = click(False); x[-len(c):] += c * .7; return x
def near(name, cut=None):
    v = part(level(load(f'voice/{name}.mp3', NEAR).mean(1), .20), cut).copy(); n = int(.03 * SR); v[-n:] *= np.linspace(1, 0, n); return v

def tick(vol=1): t = time(.05); return band(rng.standard_normal(len(t)), 4500, 11000) * np.exp(-t * 95) * vol
def pluck(m, d=.42): # short low strings, the motor of the montage
    t = time(d); f = hz(m); x = sum(np.sin(TAU * f * h * t * (1 + dt)) / h ** .9 * np.exp(-t * (5 + h * 1.6)) for h in range(1, 15) if f * h < 5000 for dt in (-.0012, .0014)); return x * np.minimum(1, t / .004) * .3
def riser(d): t = time(d); k = (t / d) ** 2.6; return noise(d, 400, 6000)[:len(t)] * k * .5 + np.sin(TAU * np.cumsum(90 * 2 ** (t / d * 1.5)) / SR) * k * .22
MORSE = '-.-. --.-'  # CQ: with the word space 34 units, exactly one bar of 2.4 s at 17 words a minute
def morse(m=74, unit=2.4 / 34):
    x = np.zeros(int(2.5 * SR)); at = 0
    for ch in MORSE:
        if ch == ' ': at += 2 * unit; continue
        d = unit * (3 if ch == '-' else 1); t = time(d); e = np.clip(np.minimum(t, d - t) / .005, 0, 1); i = int(at * SR); x[i:i + len(t)] += np.sin(TAU * hz(m) * t) * e; at += d + unit
    return x

class Bus:
    def __init__(s, d): s.x = np.zeros((int(d * SR), 2))
    def put(s, x, at, vol=1, pan=0):
        x = np.asarray(x, float); x = np.stack([x * np.cos((pan + 1) * np.pi / 4) * 1.414, x * np.sin((pan + 1) * np.pi / 4) * 1.414], 1) if x.ndim == 1 else x; i = int(at * SR)
        if i < 0: x = x[-i:]; i = 0
        n = min(len(x), len(s.x) - i); s.x[i:i + n] += x[:n] * vol
def shape(d, *pts):  # gain curve from (second, level)
    return np.interp(np.arange(int(d * SR)) / SR, *zip(*pts))[:, None]

# A chord for every scene: bass, then the upper voices. D minor, opening to F and B flat when help arrives.
DM, BB, GM, A7, F, C = [38, 50, 57, 62, 65], [34, 46, 53, 62, 65], [31, 43, 55, 58, 62], [33, 45, 57, 61, 64], [41, 53, 57, 60, 69], [36, 48, 55, 64, 67]
def score(total, title, parts, end, stop):
    """title: second of the big hit; parts: (second, seconds, chord, energy 0..1); end: closing card; stop: last hit"""
    m = Mix(total + .5); bright = lambda e: .7 + .9 * e
    for at, d, c, e in parts:
        for k, n in enumerate(c): m.add(mk.strings(n, d + 1.6, .35, 1.4, bright(e)), at - .1, [.20, .15, .11, .10, .10][k] * (.6 + .5 * e), [0, -.4, .4, -.2, .5][k], .5)
        b = 0
        while b * BEAT < d - .05:
            t0 = at + b * BEAT
            if e > .3:
                m.add(mk.drum(50, 1.6, .7), t0, .34 * e if b % 2 == 0 else .16 * e, 0, .3)
                if e > .6: m.add(mk.drum(74, .8, 1.2), t0 + BEAT * .75, .15 * e, .3, .35); m.add(mk.drum(88, .7, 1.3), t0 + BEAT * .5, .10 * e, -.4, .35)
                for q in range(4): m.add(pluck(c[0] + 12 + (12 if q == 2 else 7 if (q == 3 and e > .7) else 0)), t0 + q * BEAT / 4, (.34 if q == 0 else .22) * (.5 + .6 * e), (-.25, .25)[q % 2], .18); m.add(tick(), t0 + q * BEAT / 4, (.14, .07, .26, .08)[q] * e, .35, .15)
            b += 1
        m.add(mk.drum(44, 2.4, 1.3), at, .42 * (.4 + .6 * e), 0, .35); m.add(mk.crack(2), at, .07 * e, 0, .5)
    for i, (at, n) in enumerate(MELODY[FILM]): m.add(mk.piano(n, 1, 5), at, .34, (-.2, .2)[i % 2], .6); m.add(mk.piano(n + 12, .7, 4), at, .12, .3, .7)
    return m.render(3.2, 5200)[:int(total * SR)]

G = {'quer': 18.6, 'hoch': 11.4}[FILM]; b = lambda n: G + n * BEAT
if FILM == 'quer':
    TOTAL, END = 58.2, 51.0
    MELODY = {'quer': [(21.0, 69), (22.2, 65), (23.4, 62), (28.2, 69), (29.4, 74), (30.6, 73), (35.4, 77), (36.6, 76), (37.8, 72), (39.0, 69), (41.4, 70), (43.8, 74), (45.0, 77), (46.2, 81), (47.4, 82), (48.6, 81), (49.8, 76), (51.0, 74), (52.2, 77), (53.4, 81), (55.2, 74)]}
    PARTS = [(21.0, 2.4, DM, .55), (23.4, 3.6, BB, .35), (27.0, 2.4, GM, .85), (29.4, 2.4, A7, .8), (31.8, 3.6, DM, .5), (35.4, 3.6, BB, .9), (39.0, 2.4, F, .7), (41.4, 2.4, C, .95), (43.8, 1.2, DM, 1), (45.0, 1.2, BB, 1), (46.2, 1.2, F, 1), (47.4, 1.2, C, 1), (48.6, 2.4, A7, .75)]
    HITS = [6.4, 7.6, 8.8]; OUT = 5.6; SAY = [('r', 'opening-0', 12.0, None, -.5), ('n', 'moser-1', 23.5, None, 0), ('r', 'advice-1', 27.1, None, 0), ('r', 'dispatchInsulin-0', 33.45, (2.28, 4.37), 0), ('n', 'arriveInsulin-0', 35.95, (.06, 3.05), 0), ('r', 'opening-2', 49.3, None, 0)]
else:
    TOTAL, END = 29.4, 24.0
    MELODY = {'hoch': [(13.8, 69), (15.6, 74), (17.4, 76), (18.6, 73), (19.8, 77), (21.6, 81), (22.8, 82), (24.0, 74), (25.2, 77), (26.4, 81)]}
    PARTS = [(13.8, 1.8, DM, .7), (15.6, 1.8, GM, .9), (17.4, 2.4, A7, .7), (19.8, 1.8, BB, .95), (21.6, 1.2, F, 1), (22.8, 1.2, C, 1)]
    HITS = [.9, 2.1, 3.3]; OUT = None; SAY = [('r', 'opening-0', 4.9, None, 0), ('n', 'arriveInsulin-0', 19.4, (.06, 3.05), 0), ('r', 'opening-2', 22.9, None, 0)]
PARTS.append((END, TOTAL - END - 1.2, DM, .28))

if __name__ == '__main__':
    music, fx, voice = Bus(TOTAL), Bus(TOTAL), Bus(TOTAL)
    # ---- the last evening: the piece of the game, moved so that its tape stops when the lamps go
    if OUT:
        x = load('music/before.mp3')[int((11.3 - OUT) * SR):]; n = int(.5 * SR); x[:n] *= np.linspace(0, 1, n)[:, None]; music.put(x, 0, .95)
        t = time(OUT + .3); hum = sum(np.sin(TAU * 50 * k * t) / k for k in (2, 3, 4, 6)) * .5; flick = np.interp(t, [0, 3.6, 3.62, 4.65, 4.66, 4.8, 4.82, 5.2, 5.21, 5.4, 5.41, OUT + .3], [0, 0, 1, 1, .2, .2, 1, 1, .1, .1, .8, 0]); fx.put(band(hum, 90, 900) * flick, 0, .035)
        for at in (4.65, 4.8, 5.2, 5.4, 5.75): t = time(.12); fx.put(noise(.12, 900, 7000) * np.exp(-t * 60), at, .35)  # contactors
    for i, at in enumerate(HITS):
        music.put(load('music/hit.mp3'), at, (.62, .7, .85)[i]); t = time(1.4); k = np.sin(TAU * np.cumsum(120 * np.exp(-t * 1.8) + 30) / SR) * np.exp(-t * 2.2); fx.put(k, at, .28); t = time(.2); fx.put(noise(.2, 1200, 6000) * np.exp(-t * 45), at, .30, (-.5, .5, 0)[i])
    # ---- silence: wind and a little of the dark bed
    t = time(TOTAL); gust = .55 + .25 * np.sin(TAU * .11 * t) + .2 * np.sin(TAU * .23 * t + 1); wind = (band(rng.standard_normal(len(t)), 60, 420) * 1.2 + band(rng.standard_normal(len(t)), 620, 900) * .28 * gust) * gust
    q = HITS[-1]; w = [(0, .02), (q, .02), (q + 1.5, .13), (G - .4, .10), (G, .02), (TOTAL, .02)]
    if FILM == 'quer': w = w[:-1] + [(26.9, .02), (27.1, .22), (29.3, .22), (29.5, .08), (31.7, .08), (31.9, .03), (43.7, .03), (43.8, .16), (45, .16), (45.1, .02), (END, .02), (END + 1, .07), (TOTAL, .05)]
    else: w = w[:-1] + [(15.5, .02), (15.6, .2), (17.3, .2), (17.4, .03), (END, .02), (END + 1, .06), (TOTAL, .05)]
    fx.put(wind[:, None] * shape(TOTAL, *w)[:, 0][:len(wind), None] * [1, 1], 0, 1)
    d = load('music/dark.mp3')[int(8 * SR):int((8 + G - q + 1) * SR)]; music.put(d * np.interp(np.arange(len(d)) / SR, [0, 2, G - q - .6, G - q + .2], [0, .55, .55, 0])[:, None], q + .4, 1)
    # ---- the title, then the score
    T = load('music/title.mp3'); T = T * np.interp(np.arange(len(T)) / SR, [0, 2.2, 5.5, 8], [.8, 1, .8, 0])[:, None]; music.put(T, G - 2.2, .82)
    keep = Path(f'snd/{FILM}-score-{hashlib.md5((repr(PARTS) + repr(MELODY) + inspect.getsource(score) + inspect.getsource(pluck) + inspect.getsource(tick)).encode()).hexdigest()[:8]}.npy'); keep.parent.mkdir(exist_ok=True)  # takes a minute, so it is kept
    if not keep.exists(): np.save(keep, score(TOTAL, G, PARTS, END, TOTAL))
    s = np.load(keep); s /= np.sort(np.abs(s[::50]).ravel())[int(len(s) / 50 * 2 * .985)]; s = np.tanh(s * .95) * .78; music.put(s, 0, 1)
    for at in ([G + 2.4 - .0] if FILM == 'quer' else []): music.put(riser(1.2), at - 1.2, .22)
    music.put(riser(1.2), PARTS[8][0] - 1.2 if FILM == 'quer' else 20.4, .20)
    music.put(load('music/hit.mp3'), END, .55)
    for at, v in ([(G + .1, .05), (END + .1, .045), (END + 2.5, .045), (END + 4.9, .05)] if FILM == 'quer' else [(G + .05, .05), (END + .05, .04), (END + 2.45, .05)]): fx.put(morse(), at, v, .15)
    # ---- what is seen is heard
    def steps(a, z, gap=.36):
        while a < z: t = time(.28); fx.put(noise(.28, 350, 3800) * np.minimum(1, t / .03) * np.exp(-t * 14) * (1 + .5 * np.sin(TAU * 38 * t)), a, .26, rng.uniform(-.2, .2)); a += gap * rng.uniform(.95, 1.05)
    def beep(at, f=(880, 1320)): [fx.put(np.sin(TAU * k * time(.07)) * np.hanning(len(time(.07))), at + i * .085, .12, .3) for i, k in enumerate(f)]
    def rain(a, d): x = noise(d, 1000, 9000); e = np.clip(np.minimum(np.arange(len(x)), len(x) - np.arange(len(x))) / (.05 * SR), 0, 1); fx.put(x * e, a, .10)
    def thunder(a): t = time(3.2); x = noise(3.2, 300, 5000) * np.exp(-t * 9) * .9 + noise(3.2, 30, 260) * np.exp(-t * 1.1) * (1 + .6 * np.sin(TAU * 3.1 * t)) * 1.6; fx.put(x * np.minimum(1, t / .008), a, .42)
    def fire(a, d):
        x = noise(d, 80, 500) * .05
        for _ in range(int(d * 16)): i = rng.integers(0, len(x) - 400); x[i:i + 400] += noise(400 / SR, 1200, 7000)[:400] * np.exp(-np.arange(400) / 60) * rng.uniform(.1, .5)
        fx.put(x, a, .5)
    def siren(a, d, vol): x = load('music/siren.mp3')[int(4.6 * SR):int((4.6 + d) * SR)]; e = np.clip(np.minimum(np.arange(len(x)) / (.5 * SR), (len(x) - np.arange(len(x))) / (1.2 * SR)), 0, 1)[:, None]; fx.put(x * e, a, vol)
    if FILM == 'quer':
        fire(21, 2.4); steps(27.05, 29.3); beep(31.9); beep(33.35, (1320, 1760)); siren(34.9, 5.2, .9); rain(41.4, 2.4); thunder(THUNDER := 42.0); rain(46.2, 1.2); thunder(46.35); fire(43.8, 4.8)
    else:
        fire(13.8, 1.8); steps(15.6, 17.3); beep(17.5); beep(18.95, (1320, 1760)); siren(19.4, 3, .9); thunder(22.85); rain(22.8, .6); fire(21.6, 2.4)
    duck = np.ones(len(music.x))
    for kind, name, at, cut, pan in SAY:
        v = radio(name, cut) if kind == 'r' else near(name, cut); voice.put(v, at, 1.0, 0); a, z = int((at + .05) * SR), int((at + len(v) / SR - .15) * SR); g = np.ones(len(duck)); g[a:z] = .42; duck = np.minimum(duck, g)
    k = int(.2 * SR); w = np.concatenate([np.full(k, duck[0]), duck, np.full(k, duck[-1])]); c = np.cumsum(np.insert(w, 0, 0)); duck = ((c[2 * k:] - c[:-2 * k]) / (2 * k))[:len(duck)]  # soft edges
    x = music.x * duck[:, None] * .60 + fx.x * (.35 + .65 * duck[:, None]) + voice.x * 1.0
    f = int(1.1 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    Path('snd').mkdir(exist_ok=True); sf.write(f'snd/{FILM}-raw.wav', x / max(1, np.abs(x).max()) * .95, SR, subtype='FLOAT')
    for n, y in (('voice', voice.x), ('music', music.x * duck[:, None] * .6), ('fx', fx.x)): sf.write(f'snd/{FILM}-{n}.wav', y, SR, subtype='FLOAT')
    # two passes to -14 LUFS, true peak under -1.2 dB
    M = 'alimiter=limit=0.7:attack=3:release=60:level=0,loudnorm=I=-14:TP=-1.3:LRA=14'
    log = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'snd/{FILM}-raw.wav', '-af', M + ':print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; import json; j = json.loads(log[log.rindex('{'):log.rindex('}') + 1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'snd/{FILM}-raw.wav', '-af', f"{M}:linear=false:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}", '-ar', '48000', f'snd/{FILM}.wav'], check=True)
    print(FILM, TOTAL, 's', {k: j[k] for k in ('input_i', 'input_tp', 'input_lra', 'output_i')})
