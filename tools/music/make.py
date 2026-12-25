"""Composes and renders the game music, offline and without samples: python tools/music/make.py [name ...]
Writes public/music/<name>.mp3. Needs numpy, soundfile and ffmpeg. Loops carry PAD seconds of themselves on both ends;
src/audio/music.js loops between them, so the silence that MP3 adds is never heard."""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np, soundfile as sf
SR, PAD, TAU = 44100, 0.5, 2 * np.pi
OUT = Path(__file__).parents[2] / 'public/music'
rng = np.random.default_rng(5)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
time = lambda d: np.arange(int(d * SR)) / SR

def band(x, lo=0, hi=20000, soft=0.3):
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    g = 1 / (1 + (f / hi) ** (2 / soft)) * (1 / (1 + (lo / f) ** (2 / soft)) if lo else 1)
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))

class Mix:
    """Stereo canvas with a reverb send. loop=True wraps everything around the end."""
    def __init__(s, d, loop=False): s.n = int(d * SR); s.loop = loop; s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2))
    def add(s, x, at=0, vol=1, pan=0, send=0.4):
        i = np.arange(len(x)) + int(at * SR)
        if s.loop: i %= s.n
        else: keep = (i >= 0) & (i < s.n); i, x = i[keep], x[keep]
        lr = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * vol
        np.add.at(s.dry, i, lr * (1 - send * 0.5)); np.add.at(s.wet, i, lr * send)
    def render(s, size=4.5, dark=3800):
        t = time(size); ir = np.stack([band(rng.standard_normal(len(t)) * np.exp(-t * 6.9 / size), 120, dark) for _ in 'lr'], 1); ir *= np.minimum(1, t / 0.02)[:, None]; ir /= np.sqrt((ir ** 2).sum(0))
        n = s.n if s.loop else s.n + len(t); hall = np.zeros((n, 2))
        for c in (0, 1):
            k = np.zeros(n)
            if s.loop: np.add.at(k, np.arange(len(t)) % n, ir[:, c])
            else: k[:len(t)] = ir[:, c]
            hall[:, c] = np.fft.irfft(np.fft.rfft(s.wet[:, c], n) * np.fft.rfft(k), n)
        return s.dry + hall[:s.n]

def swell(d, a, r): t = time(d); return np.clip(t / a, 0, 1) ** 1.5 * np.clip((d - t) / r, 0, 1) ** 1.5
def strings(m, d, a=2.5, r=3, bright=1.0, voices=6):
    """A section: detuned players with their own vibrato."""
    t = time(d); x = np.zeros(len(t)); f0 = hz(m); env = swell(d, a, r)
    for _ in range(voices):
        f = f0 * 2 ** (rng.normal(0, 5) / 1200); v = rng.uniform(4.6, 5.8); ph = TAU * f * t + (f * 0.0035 / v) * np.sin(TAU * v * t + rng.uniform(0, 6)) * np.clip(t / 2, 0, 1)
        for h in range(1, 13):
            if f * h > 7000: break
            x += np.sin(h * ph + rng.uniform(0, 6)) / h ** 1.15 * np.exp(-f * h / (1500 * bright)) * (0.6 + 0.4 * env)
    return x * env / voices
def piano(m, vel=1.0, d=6.0):
    """Felt piano: soft hammer, slightly stretched partials."""
    t = time(d); f = hz(m); x = np.zeros(len(t))
    for h in range(1, 9):
        g = h * f * np.sqrt(1 + 0.0004 * h * h)
        if g < 9000: x += (np.sin(TAU * g * t) + 0.6 * np.sin(TAU * g * 1.0006 * t + 1)) * np.exp(-1.05 * (h - 1) / vel ** 0.4) * np.exp(-t * (0.55 + 0.30 * h) * (f / 260) ** 0.4)
    knock = band(rng.standard_normal(len(t)), 100, 700) * np.exp(-t * 60) * 0.35
    return (x * np.minimum(1, t / 0.006) + knock) * vel * 0.4 * np.clip((d - t) / 0.5, 0, 1)
def drum(f=52, d=2.5, body=1.0):
    t = time(d); ph = TAU * (f * t + f * 0.9 * (1 - np.exp(-t * 26)) / 26); return (np.sin(ph) * np.exp(-t * 3.2) + 0.5 * np.sin(1.59 * ph) * np.exp(-t * 7) + body * band(rng.standard_normal(len(t)), 90, 900) * np.exp(-t * 28) * 0.8) * np.minimum(1, t / 0.003)
def boom(d=5.0):
    t = time(d); ph = TAU * np.cumsum(27 + 48 * np.exp(-t * 2.6)) / SR; return np.tanh(1.8 * np.sin(ph) * np.exp(-t * 1.0)) + drum(46, d, 1.6) * 0.9 + band(rng.standard_normal(len(t)), 40, 260) * np.exp(-t * 2.0) * 1.3
def drone(m, d, beat=0.11):
    t = time(d); f = round(hz(m) * d) / d; g = lambda k, w: np.sin(TAU * round(f * k * d) / d * t) * (0.7 + 0.3 * np.sin(TAU * round(w * d) / d * t + k)); return sum(a * g(k, beat * (1 + k / 3)) for k, a in [(1, 1), (1.004, .7), (2, .5), (2.996, .22), (4.01, .10)])

DARK = [[38, 45, 53, 57], [34, 46, 53, 58], [31, 43, 50, 58], [33, 45, 52, 58], [38, 45, 53, 60], [34, 41, 50, 57], [36, 43, 52, 55], [33, 45, 52, 57]]  # last bars lean on A
def before():
    """An ordinary evening; at the end the power goes and takes the tape with it."""
    m = Mix(15.5); chords = [[41, 53, 57, 60], [36, 52, 55, 60], [38, 53, 57, 62], [34, 53, 58, 62]]
    for i, c in enumerate(chords):
        for n in c: m.add(strings(n, 5.6, 1.4, 2, 0.6), i * 3.4 - 0.3, 0.075, (n - 54) / 30, 0.6)
        for j, n in enumerate([c[0] + 12, c[2] + 12, c[3] + 12, c[1] + 24, c[3] + 12, c[2] + 12, c[1] + 24, c[3] + 24]): m.add(piano(n, 0.55 + 0.1 * (j == 0), 4), i * 3.4 + j * 0.425 + rng.normal(0, .008), 0.26, (n - 70) / 25, 0.5)
    x = m.render(3.5, 5000); t = time(15.5); stop = 11.3; speed = np.where(t < stop, 1, np.clip(1 - (t - stop) / 1.7, 0, 1) ** 1.4); pos = np.cumsum(speed); i = np.minimum(pos.astype(int), len(x) - 2); fr = (pos - i)[:, None]
    y = x[i] * (1 - fr) + x[i + 1] * fr; return y[:int(13.2 * SR)] * (np.clip(speed * 4, 0, 1)[:, None])[:int(13.2 * SR)]
def dark():
    m = Mix(64, True); m.add(drone(26, 64), 0, 0.10, 0, 0.1)
    for i, c in enumerate(DARK):
        for k, n in enumerate(c): m.add(strings(n, 11, 3.5, 4, 0.55 + 0.25 * (i > 3)), i * 8 - 1.5, [.17, .13, .085, .075][k], [-.5, .4, -.2, .55][k], 0.55)
    for b in range(16): m.add(drum(48, 2, .4), b * 4, 0.20, 0, 0.45); m.add(drum(44, 2, .3), b * 4 + .62, 0.11, 0, 0.45)
    for at, n, v in [(2, 69, .7), (5, 65, .5), (10, 70, .7), (11.5, 69, .45), (18, 67, .6), (21, 62, .5), (26, 64, .6), (29, 61, .5), (34, 74, .7), (36, 72, .5), (37.5, 69, .5), (42, 70, .6), (45, 65, .5), (50, 67, .6), (53, 64, .5), (58, 69, .6), (61, 61, .45)]: m.add(piano(n, v, 7), at, 0.30, (n - 67) / 14, 0.75)
    return m.render(6, 3200)
def hope():
    m = Mix(38.4, True); prog = [[38, 50, 57, 65], [34, 50, 58, 65], [41, 53, 57, 60], [36, 52, 55, 64]] * 2; bar = 4.8
    for i, c in enumerate(prog):
        up = 12 * (i > 3)
        for k, n in enumerate(c + ([c[3] + 12] if up else [])): m.add(strings(n, 7.4, 1.8, 2.6, 0.8 + .4 * (i > 3)), i * bar - 1, [.16, .12, .10, .10, .06][k], [-.5, .4, -.2, .5, 0][k], 0.55)
        for j, n in enumerate([c[1] + 12, c[2] + 12, c[3] + 12, c[2] + 12, c[1] + 24, c[3] + 12, c[2] + 12, c[3] + 12]): m.add(piano(n, .5 + .15 * (j in (0, 4)), 5), i * bar + j * bar / 8 + rng.normal(0, .008), 0.24, (n - 68) / 22, 0.5)
        m.add(drum(50, 2.5, .3), i * bar, 0.16, 0, 0.5)
    for at, n in [(0, 77), (3.6, 76), (4.8, 74), (9.6, 72), (13.2, 69), (14.4, 67), (19.2, 77), (22.8, 81), (24, 82), (28.8, 81), (32.4, 77), (33.6, 79)]: m.add(piano(n, .8, 6), at, 0.27, .2, 0.7)
    return m.render(5, 4500)
def crack(d=3.5):
    """The part of a hit that small loudspeakers can play: a slammed iron door."""
    t = time(d); return band(rng.standard_normal(len(t)), 250, 2600) * np.exp(-t * 7) * 1.1 + sum(np.sin(TAU * f * t + i) * np.exp(-t * (2.2 + i * .6)) * .22 for i, f in enumerate((311, 466, 587, 831, 1109))) * np.minimum(1, t / .002)
def hit(): m = Mix(5); m.add(boom(), 0, .42, 0, .35); m.add(crack(), 0, .5, 0, .6); return m.render(4, 1800) * np.clip((5 - time(5)) / 1.5, 0, 1)[:, None]
def title():
    m = Mix(11); r = time(2.2); m.add(band(rng.standard_normal(len(r)), 300, 5000) * (r / 2.2) ** 3 * .5 + strings(50, 2.2, 2.1, .08, 1.5) * .5, 0, .30, 0, .3)
    m.add(boom(6), 2.2, .5, 0, .4); m.add(crack(), 2.2, .4, 0, .6)
    for k, n in enumerate([26, 38, 45, 50, 57, 62, 64, 65, 69]): m.add(strings(n, 8.6, .12, 6, 1.7 if n > 40 else 1), 2.2, [.30, .24, .16, .15, .13, .11, .07, .09, .06][k], [0, 0, -.4, .4, -.5, .5, -.2, .3, 0][k], .5)
    for n in (38, 50, 69, 77): m.add(piano(n, 1, 7), 2.2, .3, 0, .6)
    return m.render(6, 4200) * np.clip((11 - time(11)) / 3, 0, 1)[:, None]
def siren():
    """An emergency vehicle several streets away."""
    d = 13; t = time(d); f = np.where((t % 1.6) < .8, 435, 580) * (1.012 - .024 / (1 + np.exp(-(t - 6.5) * 1.1))); ph = TAU * np.cumsum(f) / SR; x = sum(np.sin(h * ph) / h ** .8 for h in (1, 2, 3, 4, 5)); m = Mix(d + 3); m.add(band(x, 200, 900) * np.exp(-((t - 6.2) / 3.4) ** 2), 0, .3, -.3, .95); return m.render(5, 1100)

PIECES = dict(before=before, dark=dark, hope=hope, hit=hit, title=title, siren=siren); LOOPS = ('dark', 'hope'); LUFS = dict(before=-15, dark=-20, hope=-20, title=-14, hit=-13, siren=-24)
OUT.mkdir(parents=True, exist_ok=True)
for name in sys.argv[1:] or PIECES:
    x = PIECES[name]()
    if name in LOOPS: p = int(PAD * SR); x = np.concatenate([x[-p:], x, x[:p]])
    x = x / np.abs(x).max() * .9
    with tempfile.TemporaryDirectory() as tmp:
        w = f'{tmp}/a.wav'; sf.write(w, x, SR); log = subprocess.run(['ffmpeg', '-hide_banner', '-i', w, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
        g = LUFS[name] - float(log.rsplit('I:', 1)[1].split('LUFS')[0]); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'volume={g:.2f}dB,alimiter=limit=0.9:level=0', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', str(OUT / f'{name}.mp3')], check=True)
    print(name, round(len(x) / SR, 1), 's', f'{g:+.1f} dB', (OUT / f'{name}.mp3').stat().st_size // 1024, 'KB', flush=True)
