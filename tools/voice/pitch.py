"""Voice pitch, so that women sound like women and men like men. `python tools/voice/pitch.py` measures every recording into manifest.json."""
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent; OUT = HERE / '../../public/voice'; N = 1024

def pitch(x, rate=16000):
    """Median pitch of the voiced parts in Hz, 0 if there are none."""
    found = []
    for k in range(0, len(x) - N, 320):
        w = x[k:k + N] * np.hanning(N)
        if np.sqrt((w ** 2).mean()) < .02: continue
        a = np.fft.irfft(np.abs(np.fft.rfft(w, 4096)) ** 2)[:N]; a = a / a[0] / (1 - np.arange(N) / N * .9); low = rate // 350
        p = low + a[low:rate // 65].argmax()
        if a[p] > .5: found.append(rate / p)
    return round(float(np.median(found))) if found else 0

def of(file):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(file), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return pitch(np.frombuffer(raw, np.float32))

if __name__ == '__main__':
    path = HERE / 'manifest.json'; m = json.loads(path.read_text())
    with ThreadPoolExecutor(6) as pool:
        for k, hz in zip(m, pool.map(lambda k: of(OUT / f'{k}.mp3'), m)): m[k]['pitch'] = hz
    path.write_text(json.dumps(m, ensure_ascii=False, indent=1) + '\n')
    for v in sorted({e['voice'] for e in m.values()}): hz = [e['pitch'] for e in m.values() if e['voice'] == v]; print(v, min(hz), '-', max(hz), 'Hz')
