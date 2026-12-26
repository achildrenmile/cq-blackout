"""Word error rate per speaker. python tools/voice/check.py <folder with <id>.mp3 or <id>.wav>"""
import json, subprocess, sys
from collections import defaultdict
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import hear

lines = json.loads(subprocess.run(['node', str(Path(__file__).parent / 'lines.mjs')], capture_output=True, text=True, check=True).stdout)
total = defaultdict(lambda: [0, 0])
files = {l['id']: f for l in lines if (f := next((p for e in ('mp3', 'wav') if (p := Path(sys.argv[1]) / f"{l['id']}.{e}").exists()), None))}
heards = dict(zip(files, hear.hear_all([str(f) for f in files.values()])))
for l in lines:
    if l['id'] not in files: print('missing', l['id']); continue
    heard = heards[l['id']]; ref = hear.norm(l.get('say', l['text'])); errors = hear.dist(ref, hear.norm(heard))
    for k in (l['voice'], 'all'): total[k][0] += errors; total[k][1] += len(ref)
    if errors: print(f"{l['id']:22} {errors}/{len(ref)}  {l['text']}  ->  {heard}", flush=True)
for k, (e, n) in total.items(): print(f'{k:12} {e:3}/{n:<4} {100 * e / n:.1f} %')
