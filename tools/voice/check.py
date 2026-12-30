"""Word error rate per speaker. python tools/voice/check.py <folder with <id>.mp3 or <id>.wav>

--day2, --day3, --asks: the recordings of that day, or the questions, with the pitch, timbre and creaky share of every finished file (on the graphics card)."""
import json, subprocess, sys
from collections import defaultdict
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import generate, hear

day = next((a[2:] for a in sys.argv if a in ('--day2', '--day3', '--asks')), ''); folder = generate.OUT if day else Path(sys.argv[1])
lines = json.loads(subprocess.run(['node', str(Path(__file__).parent / 'lines.ts'), *([day] if day else [])], capture_output=True, text=True, check=True).stdout)
total = defaultdict(lambda: [0, 0])
files = {l['id']: f for l in lines if (f := next((p for e in ('mp3', 'wav') if (p := folder / f"{l['id']}.{e}").exists()), None))}
heards = dict(zip(files, hear.hear_all([str(f) for f in files.values()])))
for l in lines:
    if l['id'] not in files: day or print('missing', l['id']); continue
    heard = heards[l['id']]; ref = hear.norm(l.get('say', l['text'])); errors = hear.dist(ref, hear.norm(heard))
    for k in (l['voice'], 'all'): total[k][0] += errors; total[k][1] += len(ref)
    if errors: print(f"{l['id']:22} {errors}/{len(ref)}  {l['text']}  ->  {heard}", flush=True)
for k, (e, n) in total.items(): print(f'{k:12} {e:3}/{n:<4} {100 * e / n:.1f} %')
if day:
    import pitch, timbre
    print(f'{len(files)} of {len(lines)} lines recorded'); rows = defaultdict(list)
    for l in lines:
        if l['id'] not in files: continue
        p, t = pitch.of(files[l['id']]), timbre.of(files[l['id']], l['voice']); female = l['range'][0] > 165; same = t.get('same'); rows[l['voice']].append((p['pitch'], p['low'], t['woman'], same))
        wrong = [n for n, bad in dict(pitch=not l['range'][0] <= p['pitch'] <= l['range'][1], side=(t['woman'] if female else -t['woman']) < timbre.SIDE, stranger=same is not None and same < timbre.SAME, low=female and p['low'] > generate.LOW.get(l['voice'], .05), flat=day == 'asks' and pitch.flat(l['text'], timbre.load(files[l['id']]))).items() if bad]
        if day == 'asks': print(f"{l['id']:24} {l['voice']:11} pitch {p['pitch']} low {p['low']} woman {t['woman']} same {same} rise {pitch.rise(timbre.load(files[l['id']]))}")
        if wrong: print(l['id'], wrong, p, t)
    for v, r in rows.items():
        hz, low, woman, same = zip(*r); print(f"{v:14} lines {len(r):3}  pitch {min(hz)} to {max(hz)}  low at most {max(low):.2f}  woman {min(woman):5.2f} to {max(woman):5.2f}  same from {'(library voice)' if None in same else min(same)}")
