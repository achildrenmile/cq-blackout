"""Voice pitch. It says nothing about the timbre, that is timbre.py. `python tools/voice/pitch.py` measures every recording into manifest.json."""
import json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent; OUT = HERE / '../../public/voice'; N = 1024

def track(x, rate=16000):
    """Pitch of every voiced frame in Hz."""
    found = []
    for k in range(0, len(x) - N, 320):
        w = x[k:k + N] * np.hanning(N)
        if np.sqrt((w ** 2).mean()) < .02: continue
        a = np.fft.irfft(np.abs(np.fft.rfft(w, 4096)) ** 2)[:N]; a = a / a[0] / (1 - np.arange(N) / N * .9); low = rate // 350
        p = low + a[low:rate // 65].argmax()
        if a[p] > .5: found.append(rate / p)
    return np.array(found)

def pitch(x, rate=16000):
    """Median pitch of the voiced parts in Hz, 0 if there are none."""
    f = track(x, rate); return round(float(np.median(f))) if len(f) else 0

def low(x, rate=16000):
    """Share of voiced frames under 135 Hz: in a woman's line these are creaky or dropped parts, an ordinary end of a sentence stays above."""
    f = track(x, rate); return float((f < 135).mean()) if len(f) else 1.

def rise(x, rate=16000):
    """How far the voice goes up at the end, in semitones: the last voiced sixth of a second against the half second before it."""
    f = track(x, rate); return round(float(12 * np.log2(np.median(f[-8:]) / np.median(f[-33:-8]))), 1) if len(f) > 16 else 0.

def flat(text, x):
    """A question that can only be heard as one by the voice (its last sentence does not begin with a question word), and the voice does not go up."""
    last = re.split(r'(?<=[.?!:])\s+', text)[-1]
    return last.endswith('?') and not re.match(r'((und|and|so|in|auf) )*(wo|wie|was|wann|welche\w*|where|how|what|when|which)\b', last, re.I) and rise(x) < 1.5

def of(file):
    """Median pitch and share of low frames of a finished recording."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(file), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32); return {'pitch': pitch(x), 'low': round(low(x), 3)}

if __name__ == '__main__':
    path = HERE / 'manifest.json'; m = json.loads(path.read_text())
    with ThreadPoolExecutor(6) as pool:
        for k, e in zip(m, pool.map(lambda k: of(OUT / f'{k}.mp3'), m)): m[k].update(e)
    path.write_text(json.dumps(m, ensure_ascii=False, indent=1) + '\n')
    for v in sorted({e['voice'] for e in m.values()}): hz = [e['pitch'] for e in m.values() if e['voice'] == v]; print(v, min(hz), '-', max(hz), 'Hz')
