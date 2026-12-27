"""Music, noises and voices of the film, the same for both shapes: python sound.py   (in the work folder; writes snd/film.wav); python sound.py story makes snd/story.wav for the story
The score uses the instruments of tools/music/make.py. Voices and the pieces of the opening come from public/. Nothing else."""
import hashlib, inspect, json, os, subprocess, sys, types
from pathlib import Path
import numpy as np, soundfile as sf
os.nice(15); ROOT = Path(__file__).resolve().parents[2]; FILM = 'story' if 'story' in sys.argv else 'film'
src = (ROOT / 'tools/music/make.py').read_text().split('PIECES = dict')[0]  # the instruments, without rendering the game music
mk = types.ModuleType('mk'); mk.__file__ = str(ROOT / 'tools/music/make.py'); exec(compile(src, 'make.py', 'exec'), mk.__dict__)
SR, TAU, Mix, band, time, hz = mk.SR, mk.TAU, mk.Mix, mk.band, mk.time, mk.hz; rng = np.random.default_rng(11); BEAT = 0.6
db = lambda x: 10 ** (x / 20)

def load(path, af='anull'):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(ROOT / 'public' / path), '-af', af, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
# as in src/audio/audio.ts: small loudspeaker, some presence, a click at both ends and faint noise
RADIO = 'highpass=f=320,equalizer=f=2000:t=q:w=0.8:g=5,lowpass=f=3400,acompressor=threshold=-20dB:ratio=3:attack=4:release=80:makeup=2'
NEAR = 'highpass=f=80,equalizer=f=3000:t=q:w=1:g=2'
def click(open_=True): t = time(.06); return band(rng.standard_normal(len(t)), 500, 3200) * np.exp(-t * (70 if open_ else 45)) * .5
def noise(d, lo, hi): return band(rng.standard_normal(int(d * SR)), lo, hi)
def level(x, rms): return x * rms / (np.sqrt((x[np.abs(x) > .02] ** 2).mean()) + 1e-9)
def part(v, cut): return v if cut is None else v[int(cut[0] * SR):int(cut[1] * SR)]  # whole sentences only
def radio(name, cut=None):
    v = part(load(f'voice/{name}.mp3', RADIO).mean(1), cut); v = level(v, .20); lead, tail = int(.16 * SR), int(.22 * SR)
    x = np.concatenate([np.zeros(lead), v, np.zeros(tail)]); x += noise(len(x) / SR + .01, 500, 3400)[:len(x)] * .016; c = click(); x[:len(c)] += c * .55; c = click(False); x[-len(c):] += c * .7; return x
def static(d, k):
    """Noise of a weak channel, k: how much of it, second by second."""
    return noise(d, 400, 3600)[:len(k)] * k
def weak(name, clear):
    """A voice that comes out of the noise; clear: 0..1 over time, as (second, value). Below it breaks up into pieces, as on screen."""
    v = level(load(f'voice/{name}.mp3', RADIO).mean(1), .20); t = np.arange(len(v)) / SR; q = np.interp(t, *zip(*clear))
    hold = np.repeat(rng.random(int(len(v) / SR / .09) + 2), int(.09 * SR))[:len(v)]; gate = (hold < .18 + 1.05 * q).astype(float); k = int(.006 * SR); gate = np.convolve(gate, np.ones(k) / k, 'same')
    return v * gate * (.35 + .75 * q) + static(len(v) / SR + .01, .11 * (1 - q) + .012)
def tuned(name, cut, glide):
    """Single sideband: off frequency everything is shifted by the same number of Hz. glide: seconds until the dial is right, as F.dial() in scenes.mjs turns it."""
    v = part(load(f'voice/{name}.mp3', RADIO).mean(1), cut); v = level(v, .20); t = np.arange(len(v)) / SR + .1; off = -9200 * (1 - np.clip(t / glide, 0, 1)) ** 2.2
    X = np.fft.fft(v); n = len(v); h = np.zeros(n); h[0] = 1; h[1:(n + 1) // 2] = 2; z = np.fft.ifft(X * h) * np.exp(1j * TAU * np.cumsum(off) / SR); y = band(z.real, 300, 2700) * (off > -2600)
    fade = .8 + .2 * np.sin(TAU * .5 * t); m = int(.35 * SR); y[-m:] *= np.linspace(1, 0, m); return y * fade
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
    for i, (at, n) in enumerate(MELODY): m.add(mk.piano(n, 1, 5), at, .34, (-.2, .2)[i % 2], .6); m.add(mk.piano(n + 12, .7, 4), at, .12, .3, .7)
    return m.render(3.2, 5200)[:int(total * SR)]

CUTS = json.loads(subprocess.run(['node', str(Path(__file__).with_name('films.mjs')), 'story' if FILM == 'story' else 'quer'], capture_output=True, text=True, check=True).stdout)
at, TOTAL = CUTS['at'], CUTS['total']; G, END, HOPE = at['title'], at['closing'], at['rise']; HITS = [at['outage'] + x for x in CUTS['hits']]; OUT = at['street'] + 1.5 if 'street' in at else HITS[0]; LAMP = at['green'] + 1.2
q = lambda name, beats=0: round(at[name] + beats * BEAT, 3)
# The score is silent while the wind has the mast and until the lamp is green; at the end the game's own piece takes over.
PARTS = [('moser', 3.6, BB, .28), ('map', 3.6, GM, .5), ('climb', 1.8, DM, .85), ('raise', 1.8, A7, .95), (LAMP, 1.2, F, .5), ('readback', 4.2, DM, .48), ('stranger', 4.2, A7, .22),
         ('pmr', 1.2, DM, .95), ('cb', 1.2, BB, .95), ('mesh', 1.2, F, .95), ('ham', 1.2, C, .95), ('tuning', 3.6, GM, .12), ('birth', 1.2, DM, .9), ('farm', 1.2, BB, .9), ('cellar', 1.2, F, .85), ('interpreter', 1.2, C, .85), ('ambulance', 2.4, A7, .8)]
PARTS = [(q(p[0]) if isinstance(p[0], str) else p[0], *p[1:]) for p in PARTS if not isinstance(p[0], str) or p[0] in at]  # a film that leaves out a scene leaves out its bars
MELODY = [('moser', 0, 69), ('moser', 3, 65), ('map', 0, 70), ('map', 2, 67), ('climb', 0, 74), ('raise', 0, 73), ('green', 2, 81), ('green', 3, 84), ('readback', 0, 69), ('readback', 3.5, 74), ('pmr', 0, 74), ('cb', 0, 77), ('mesh', 0, 81), ('ham', 0, 79), ('birth', 0, 74), ('farm', 0, 77), ('cellar', 0, 81), ('interpreter', 0, 79), ('ambulance', 0, 81), ('ambulance', 2, 76)]
MELODY = [(q(n, b), m) for n, b, m in MELODY if n in at]

if __name__ == '__main__':
    music, fx, voice = Bus(TOTAL), Bus(TOTAL), Bus(TOTAL); fade = lambda n, a, b: np.linspace(a, b, n)[:, None]
    # ---- the last evening: the piece of the game, moved so that its tape stops when the lamps go
    x = load('music/before.mp3')[int((11.3 - OUT) * SR):]; n = int(.5 * SR); x[:n] *= fade(n, 0, 1); music.put(x, 0, .95)
    S = OUT - 13.4; t = time(OUT + .3); hum = sum(np.sin(TAU * 50 * k * t) / k for k in (2, 3, 4, 6)) * .5; pts = [(-99, 0), (S + 12.3, 0), (S + 12.31, .3), (S + 12.45, .3), (S + 12.46, 1), (S + 12.85, 1), (S + 12.86, .1), (S + 13.05, .1), (S + 13.06, .8), (S + 13.4, .8), (S + 13.41, 0), (OUT + .3, 0)]
    fx.put(band(hum, 90, 900) * np.interp(t, *zip(*pts)), 0, .035)
    for a in (12.3, 12.45, 12.85, 13.05, 13.4):
        if S + a < 0: continue
        t = time(.12); fx.put(noise(.12, 900, 7000) * np.exp(-t * 60), S + a, .35)  # contactors
    for i, a in enumerate(HITS):
        music.put(load('music/hit.mp3'), a, (.62, .7, .85)[i]); t = time(1.4); k = np.sin(TAU * np.cumsum(120 * np.exp(-t * 1.8) + 30) / SR) * np.exp(-t * 2.2); fx.put(k, a, .28); t = time(.2); fx.put(noise(.2, 1200, 6000) * np.exp(-t * 45), a, .30, (-.5, .5, 0)[i])
    # ---- wind, wherever it blows
    t = time(TOTAL); gust = .55 + .25 * np.sin(TAU * .11 * t) + .2 * np.sin(TAU * .23 * t + 1); wind = (band(rng.standard_normal(len(t)), 60, 420) * 1.2 + band(rng.standard_normal(len(t)), 620, 900) * .28 * gust) * gust
    h, r, c, g_ = HITS[-1], at['raise'], at.get('climb'), at.get('gust')
    if c is not None:
        w = [(0, .02), (h, .02), (h + 1.5, .13), (G - .4, .08), (G, .02), (c - .1, .02), (c + .1, .22), (r, .20), (r + .3, .12), (g_ - .1, .14), (g_ + .3, .40), (g_ + 1.5, .36), (g_ + 2.3, .10), (LAMP - .8, .045), (LAMP, .03), (at['stranger'], .05), (at['pmr'], .02), (HOPE, .02), (HOPE + 1, .05), (TOTAL, .04)]
    else: w = [(0, .02), (h, .02), (h + 1.5, .13), (G - .4, .08), (G, .02), (r - .1, .02), (r + .2, .30), (r + 1.5, .26), (LAMP - .8, .05), (LAMP, .03), (at['stranger'], .05), (at['pmr'], .02), (HOPE, .02), (HOPE + 1, .05), (TOTAL, .04)]
    fx.put(wind[:, None] * shape(TOTAL, *w)[:len(wind)] * [1, 1], 0, 1)
    if g_ is not None: howl = time(2.6); f = 360 + 130 * np.sin(np.pi * np.clip(howl / 2.2, 0, 1)) + 14 * np.sin(TAU * 3.1 * howl); fx.put(band(np.sin(TAU * np.cumsum(f) / SR) * .5 + noise(2.61, 300, 700)[:len(howl)], 200, 1500) * np.sin(np.pi * howl / 2.6) ** 1.5, g_, .10, -.3)
    d = load('music/dark.mp3')[int(8 * SR):int((8 + G - h + 1) * SR)]; music.put(d * np.interp(np.arange(len(d)) / SR, [0, 2, G - h - .6, G - h + .2], [0, .55, .55, 0])[:, None], h + .4, 1)
    d = load('music/dark.mp3')[int(34 * SR):int((34 + at['pmr'] - at['stranger'] + .6) * SR)]; music.put(d * np.interp(np.arange(len(d)) / SR, [0, .5, 3.8, 4.7], [0, .5, .5, 0])[:, None], at['stranger'], 1)
    # ---- the title, then the score
    T = load('music/title.mp3'); music.put(T * np.interp(np.arange(len(T)) / SR, [0, 2.2, 4, 5.6], [.8, 1, .75, 0])[:, None], G - 2.2, .82)
    keep = Path(f'snd/score-{hashlib.md5((repr(PARTS) + repr(MELODY) + inspect.getsource(score) + inspect.getsource(pluck) + inspect.getsource(tick)).encode()).hexdigest()[:8]}.npy'); keep.parent.mkdir(exist_ok=True)  # takes a minute, so it is kept
    if not keep.exists(): np.save(keep, score(TOTAL, G, PARTS, END, TOTAL))
    s = np.load(keep); s /= np.sort(np.abs(s[::50]).ravel())[int(len(s) / 50 * 2 * .985)]; s = np.tanh(s * .95) * .78
    quiet = at['green'] if g_ is None else g_
    s *= shape(TOTAL, (0, 1), (quiet - .15, 1), (quiet + .25, 0), (LAMP - .02, 0), (LAMP, 1), (HOPE - .1, 1), (HOPE + 1.2, 0), (TOTAL, 0))[:len(s)]; music.put(s, 0, 1)
    p = load('music/hope.mp3')[int((.5 + 5 * 4.8) * SR):int((.5 + 5 * 4.8 + TOTAL - HOPE) * SR)]; n = int(.25 * SR); p[:n] *= fade(n, 0, 1); music.put(p * np.interp(np.arange(len(p)) / SR, [0, END - HOPE], [1.5, 1.7])[:, None], HOPE, 1)  # the same tempo as the film: bar 6 is the light, bar 7 the closing card
    for a, v in ((at['pmr'], .24), (at['birth'], .20)): music.put(riser(1.2), a - 1.2, v)
    music.put(load('music/title.mp3')[int(2.2 * SR):int(5 * SR)] * fade(int(5 * SR) - int(2.2 * SR), 1, 0), LAMP, .30)
    # ---- what is seen is heard
    def beep(a, f=(880, 1320), v=.12): [fx.put(np.sin(TAU * k * time(.07)) * np.hanning(len(time(.07))), a + i * .085, v, .3) for i, k in enumerate(f)]
    def steps(a, z, gap=.36):
        while a < z: t = time(.28); fx.put(noise(.28, 350, 3800) * np.minimum(1, t / .03) * np.exp(-t * 14) * (1 + .5 * np.sin(TAU * 38 * t)), a, .26, rng.uniform(-.2, .2)); a += gap * rng.uniform(.95, 1.05)
    def clack(a, v=.4): t = time(.18); fx.put(noise(.18, 500, 5200) * np.exp(-t * 55) + np.sin(TAU * 1240 * t) * np.exp(-t * 40) * .35, a, v)
    def heart(a, v=.5):
        for d, k in ((0, 1), (.19, .7)): t = time(.22); fx.put((np.sin(TAU * np.cumsum(62 * np.exp(-t * 6) + 40) / SR) + noise(.23, 120, 420)[:len(t)] * .35) * np.exp(-t * 17) * np.minimum(1, t / .006), a + d, v * k)
    a = at['answer']; fx.put(click(), a + .1, .5); fx.put(static(.7, np.full(int(.7 * SR), .03)), a + .1, 1); fx.put(click(False), a + .8, .6)  # the talk key
    if c is not None: steps(c + .02, r - .1)
    [clack(r + x, v) for x, v in ((.1, .4), (.65, .3), (1.5, .55))]
    slide = time(.8); fx.put(noise(.81, 700, 2600)[:len(slide)] * np.sin(np.pi * slide / .8) * (1 + .6 * np.sign(np.sin(TAU * 17 * slide))), r + .7, .09)
    for x in (.35, .95, 1.6) if g_ is not None else ():
        t = time(.5); fx.put(band(np.sign(np.sin(TAU * np.cumsum(70 + 40 * t) / SR)) * (rng.random(len(t)) > .3), 250, 1800) * np.sin(np.pi * t / .5) ** 2, g_ + x, .10, .2)  # the mast creaks
    for x in np.arange(0, 2.1, .52) if g_ is not None else (): heart(g_ + .1 + x, .42)
    heart(at['green'] + .1, .34); heart(at['green'] + .72, .26)
    beep(LAMP, (1320, 1760), .15); beep(at['readback'] + 1.9, (880, 660), .10); beep(at['readback'] + 3.5, (1320, 1760), .12)
    for x in np.arange(0, 4.1, .82): heart(at['stranger'] + .1 + x, .30)
    [fx.put(tick(), at['mesh'] + i * .09, .30) for i in range(12)]; [fx.put(click(), at[k], .35) for k in ('pmr', 'cb', 'ham')]
    # the band while the knob turns: noise, Morse further down, a carrier that whistles past; clear noise stays under the voice
    if 'tuning' in at: a = at['tuning']; k = np.interp(np.arange(int(3.7 * SR)) / SR, [0, .15, 1.3, 1.9, 3.3, 3.7], [0, .10, .09, .035, .03, 0]); fx.put(static(3.71, k), a, 1); u = time(1.0); fx.put(np.sin(TAU * np.cumsum(2300 * np.exp(-u * 1.9) + 240) / SR) * np.sin(np.pi * u) ** 2, a + .05, .05, .2); fx.put(morse(79, .055)[:int(1.2 * SR)] * np.interp(np.arange(int(1.2 * SR)) / SR, [0, .5, 1.2], [1, .8, 0]), a, .035, -.3)
    siren = load('music/siren.mp3')[int(4.6 * SR):int(8.4 * SR)]; e = np.clip(np.minimum(np.arange(len(siren)) / (.5 * SR), (len(siren) - np.arange(len(siren))) / (1.4 * SR)), 0, 1)[:, None]; fx.put(siren * e, at['ambulance'] - .3, .85)
    rain = noise(1.2, 1000, 9000); fx.put(rain * np.sin(np.pi * np.arange(len(rain)) / len(rain)) ** .3, at['cellar'], .08)
    fx.put(morse(), END + .1, .035, .15)
    duck = np.ones(len(music.x))
    for scene, a, name, _, kind, cut, _ in CUTS['spoken']:
        a += at[scene]; v = {'r': lambda: radio(name, cut), 'n': lambda: near(name, cut), 'w': lambda: weak(name, [(0, .22), (.9, .3), (2.4, .85), (6, 1)]), 't': lambda: tuned(name, cut, CUTS['tuned'])}[kind](); voice.put(v, a, 1.0, 0)
        i, z = int((a + .05) * SR), int((a + len(v) / SR - .15) * SR); g = np.ones(len(duck)); g[i:z] = .38; duck = np.minimum(duck, g)
    k = int(.2 * SR); w = np.concatenate([np.full(k, duck[0]), duck, np.full(k, duck[-1])]); c = np.cumsum(np.insert(w, 0, 0)); duck = ((c[2 * k:] - c[:-2 * k]) / (2 * k))[:len(duck)]  # soft edges
    x = music.x * duck[:, None] * .60 + fx.x * (.35 + .65 * duck[:, None]) + voice.x * 1.0
    f = int(1.1 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    sf.write(f'snd/{FILM}-raw.wav', x / max(1, np.abs(x).max()) * .95, SR, subtype='FLOAT')
    for n, y in (('voice', voice.x), ('music', music.x * duck[:, None] * .6), ('fx', fx.x)): sf.write(f'snd/{FILM}-{n}.wav', y, SR, subtype='FLOAT')
    # two passes to -16 LUFS, true peak under -1.5 dB
    M = 'alimiter=limit=0.7:attack=3:release=60:level=0,loudnorm=I=-16:TP=-1.5:LRA=14'
    log = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'snd/{FILM}-raw.wav', '-af', M + ':print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; j = json.loads(log[log.rindex('{'):log.rindex('}') + 1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'snd/{FILM}-raw.wav', '-af', f"{M}:linear=false:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}", '-ar', '48000', f'snd/{FILM}.wav'], check=True)
    print(TOTAL, 's', {k: j[k] for k in ('input_i', 'input_tp', 'input_lra', 'output_i')})
