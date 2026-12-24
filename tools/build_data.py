"""Build the compact game data in public/data from raw Copernicus DEM and OpenStreetMap extracts.

    uv run --no-project --with numpy --with scipy --with tifffile --with imagecodecs --with pillow \
        python -I tools/build_data.py <raw dir> public/data

Raw dir: dem/n46e014.tif, osm/{buildings,roads,land}.json (Overpass "out geom").
"""
import json, math, struct, sys, zlib
from pathlib import Path
import numpy as np, tifffile
from scipy import ndimage as ndi
from PIL import Image, ImageDraw

raw, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
LAT0, LON0, BASE_Y = 46.6240, 14.3076, 440.0           # keep in step with src/core/geo.js
M_LAT = 111166.0; M_LON = 111320.0 * math.cos(math.radians(LAT0))
loc = lambda la, lo: ((lo - LON0) * M_LON, -(la - LAT0) * M_LAT)
X0, X1, Z0, Z1, CELL, CHUNK = -4000, 4250, -4000, 3200, 25, 250

# --- terrain: the DEM is a surface model, so houses and trees are taken out first
a = tifffile.imread(raw / 'dem/n46e014.tif').astype(np.float64)
nx, nz = (X1 - X0) // CELL + 1, (Z1 - Z0) // CELL + 1
gx, gz = np.meshgrid(X0 + np.arange(nx) * CELL, Z0 + np.arange(nz) * CELL)
r0, r1, c0, c1 = 1100, 1560, 850, 1400
crop = a[r0:r1, c0:c1]
opened = ndi.gaussian_filter(ndi.grey_opening(ndi.median_filter(crop, 3), size=(5, 7)), 1.3)
hill = ndi.gaussian_filter(crop, 1.0)
w = np.clip((ndi.gaussian_filter(opened, 6) - 470) / 40, 0, 1)      # keep the hilltops sharper than the flat city
ground = opened * (1 - w) + (hill - 9 * w) * w                      # about 9 m of canopy on the wooded hills
rows = (47 - (LAT0 - gz / M_LAT)) * 3600 - r0; cols = (LON0 + gx / M_LON - 14) * 3600 - c0
H = ndi.map_coordinates(ground, [rows, cols], order=1)

lands = json.load(open(raw / 'osm/land.json'))['elements']
def ring(g): return [loc(p['lat'], p['lon']) for p in g if p]
def polys(e):
    if e['type'] == 'way':
        return [ring(e['geometry'])] if len(e.get('geometry', [])) > 3 else []
    return [ring(m['geometry']) for m in e.get('members', []) if m.get('role') == 'outer' and len(m.get('geometry', [])) > 3]

# --- land cover, 5 m per pixel: 0 open, 1 grass/garden, 2 field, 3 forest, 4 water, 5 paved area, 6 park
LC = 5; W, Hh = (X1 - X0) // LC, (Z1 - Z0) // LC
img = Image.new('L', (W, Hh), 0); d = ImageDraw.Draw(img)
kind = {'residential': 1, 'grass': 1, 'meadow': 2, 'farmland': 2, 'allotments': 1, 'industrial': 5, 'retail': 5, 'commercial': 5,
        'railway': 5, 'construction': 5, 'forest': 3, 'wood': 3, 'park': 6, 'cemetery': 6, 'water': 4}
order = [1, 2, 5, 6, 3, 4]; layers = {k: [] for k in order}
for e in lands:
    t = e.get('tags', {}); k = kind.get(t.get('landuse')) or kind.get(t.get('natural')) or kind.get(t.get('leisure'))
    if k: layers[k] += polys(e)
for k in order:
    for p in layers[k]: d.polygon([((x - X0) / LC, (z - Z0) / LC) for x, z in p], fill=k)
for e in lands:
    ww = {'river': 14, 'canal': 14, 'stream': 4}.get(e.get('tags', {}).get('waterway'))
    if ww and e['type'] == 'way': d.line([((x - X0) / LC, (z - Z0) / LC) for x, z in ring(e['geometry'])], fill=4, width=max(1, ww // LC))
lc = np.asarray(img)
near = np.minimum((gx - X0) // LC, W - 1).astype(int), np.minimum((gz - Z0) // LC, Hh - 1).astype(int)
U = np.clip(np.round((H - BASE_Y + 100) * 50), 0, 65535).astype('<u2')
(out / 'terrain.bin').write_bytes(struct.pack('<4sHHiiHH', b'CQT1', nx, nz, X0, Z0, CELL, 50) + U.tobytes())
img.save(out / 'landcover.png', optimize=True)

def hgt(x, z):
    i = min(max((x - X0) / CELL, 0), nx - 1.001); j = min(max((z - Z0) / CELL, 0), nz - 1.001); a_, b_ = int(i), int(j); u, v = i - a_, j - b_
    return (H[b_, a_] * (1-u) + H[b_, a_+1] * u) * (1-v) + (H[b_+1, a_] * (1-u) + H[b_+1, a_+1] * u) * v

# --- buildings, grouped in 250 m chunks, footprints in decimetres relative to the chunk corner
LOW = {'garage', 'garages', 'shed', 'hut', 'carport', 'roof', 'greenhouse', 'kiosk', 'service', 'cabin'}
HALL = {'industrial', 'commercial', 'retail', 'warehouse', 'supermarket', 'hangar', 'sports_hall', 'farm_auxiliary', 'barn'}
def num(s):
    try: return float(str(s).replace(',', '.').split()[0])
    except ValueError: return None
def area(p): return 0.5 * sum(p[i][0] * p[i-1][1] - p[i-1][0] * p[i][1] for i in range(len(p)))
def simplify(p):
    q = []
    for v in p:
        if not q or math.dist(v, q[-1]) > 0.35: q.append(v)
    if len(q) > 1 and math.dist(q[0], q[-1]) <= 0.35: q.pop()
    k = 0
    while len(q) > 4 and k < len(q):
        A, B, C = q[k-1], q[k], q[(k+1) % len(q)]
        L = math.dist(A, C); dev = abs((C[0]-A[0])*(A[1]-B[1]) - (A[0]-B[0])*(C[1]-A[1])) / L if L > .01 else 0
        if dev < 0.18: q.pop(k)
        else: k += 1
    return q
core = lambda x, z: math.hypot(x, z) < 650
chunks = {}; nb = 0
for e in json.load(open(raw / 'osm/buildings.json'))['elements']:
    t = e['tags']; p = simplify(ring(e.get('geometry', [])))
    if len(p) < 3 or len(p) > 250: continue
    A = area(p)
    if abs(A) < 9: continue
    if A < 0: p = p[::-1]
    A = abs(A); cx = sum(v[0] for v in p) / len(p); cz = sum(v[1] for v in p) / len(p)
    if not (X0 + 30 < cx < X1 - 30 and Z0 + 30 < cz < Z1 - 30): continue
    b = t['building']; rnd = zlib.crc32(str(e['id']).encode()) % 1000 / 1000
    lev = num(t.get('building:levels')); hh = num(t.get('height'))
    if b in LOW or A < 45: cls, ht = 0, 2.6
    elif b in HALL: cls, ht = 2, 5.5 + 3 * rnd
    elif b in ('church', 'cathedral', 'chapel'): cls, ht = 4, 9 if A < 150 else 15
    elif b == 'apartments' or A > 420: cls, ht = 3, 3 * (4 + int(rnd * 3))
    elif core(cx, cz) and A > 90: cls, ht = 3, 3.4 * (3 + int(rnd * 2))
    else: cls, ht = 1, 3.0 * (1 + (A > 70) + (rnd > .8)) + .5
    if hh: ht = hh
    elif lev and cls: ht = 3.1 * lev + .4
    ht = min(max(ht, 2.2), 75)
    rs = t.get('roof:shape')
    flat = rs == 'flat' or cls in (0, 2) or (rs is None and cls == 3 and not core(cx, cz) and rnd > .35)
    roof = 0 if flat else 2 if rs in ('hipped', 'pyramidal', 'half-hipped') or len(p) != 4 else 1
    base = min(hgt(*v) for v in p) - BASE_Y
    c = (int((cx - X0) // CHUNK), int((cz - Z0) // CHUNK))
    ox, oz = X0 + c[0] * CHUNK, Z0 + c[1] * CHUNK
    rec = struct.pack('<BBBBhH', len(p), cls, roof, int(rnd * 255), int(round(base * 20)), int(round(ht * 10)))
    rec += b''.join(struct.pack('<hh', int(round((x - ox) * 10)), int(round((z - oz) * 10))) for x, z in p)
    chunks.setdefault(c, []).append(rec); nb += 1

# --- roads, clipped to chunks: class, width, polyline
RW = {'motorway': (0, 11), 'motorway_link': (0, 6), 'trunk': (0, 9), 'primary': (0, 9), 'primary_link': (0, 5), 'secondary': (0, 8), 'tertiary': (0, 7),
      'unclassified': (0, 5.5), 'residential': (0, 5.5), 'living_street': (0, 5), 'service': (0, 3.6), 'pedestrian': (1, 5), 'footway': (1, 1.9), 'cycleway': (1, 2.2),
      'path': (2, 1.6), 'track': (2, 2.6), 'steps': (1, 1.8)}
roads = {}; nr = 0
def dens(p, step=12.0):
    q = [p[0]]
    for A_, B_ in zip(p, p[1:]):
        n = max(1, math.ceil(math.dist(A_, B_) / step))
        q += [(A_[0] + (B_[0]-A_[0]) * i / n, A_[1] + (B_[1]-A_[1]) * i / n) for i in range(1, n + 1)]
    return q
for e in json.load(open(raw / 'osm/roads.json'))['elements']:
    t = e['tags']; rw = RW.get(t['highway'])
    if not rw or t.get('tunnel') in ('yes', 'building_passage') or t.get('area') == 'yes' or t.get('indoor') == 'yes': continue
    p = dens(ring(e['geometry'])); wd = min(max(num(t.get('width')) or rw[1], 1.2), 20)
    lit = t.get('lit') == 'yes' or t['highway'] in ('residential', 'primary', 'secondary', 'tertiary', 'pedestrian', 'living_street')
    run, cur = [], None
    def flush(run, cur):
        global nr
        if cur is None or len(run) < 2 or not (0 <= cur[0] < math.ceil((X1-X0)/CHUNK) and 0 <= cur[1] < math.ceil((Z1-Z0)/CHUNK)): return
        ox, oz = X0 + cur[0] * CHUNK, Z0 + cur[1] * CHUNK
        for i in range(0, len(run) - 1, 200):
            s = run[i:i + 201]
            roads.setdefault(cur, []).append(struct.pack('<BBBB', len(s), rw[0], int(wd * 10), lit) + b''.join(struct.pack('<hh', int(round((x-ox)*10)), int(round((z-oz)*10))) for x, z in s)); nr += 1
    for v in p:
        c = (int((v[0] - X0) // CHUNK), int((v[1] - Z0) // CHUNK))
        if c != cur:
            if cur is not None: run.append(v); flush(run, cur); run = [v]  # both chunks share this vertex, so there is no gap
            else: run = [v]
            cur = c
        else: run.append(v)
    flush(run, cur)

keys = sorted(set(chunks) | set(roads)); body = b''; index = []
for c in keys:
    bs, rs = chunks.get(c, []), roads.get(c, []); blob = b''.join(bs) + b''.join(rs)
    index.append(struct.pack('<BBHHI', c[0], c[1], len(bs), len(rs), len(body))); body += blob
(out / 'city.bin').write_bytes(struct.pack('<4sHHii', b'CQC1', len(keys), CHUNK, X0, Z0) + b''.join(index) + body)
for f in ('terrain.bin', 'landcover.png', 'city.bin'):
    B = (out / f).read_bytes(); print(f, len(B) // 1024, 'KiB, zlib', len(zlib.compress(B, 9)) // 1024, 'KiB')
print(nb, 'buildings', nr, 'road pieces', len(keys), 'chunks', 'terrain', round(H.min(), 1), round(H.max(), 1), (nx, nz))
np.save(raw / 'H.npy', H)
Image.fromarray((np.clip((H - 430) / 200, 0, 1) * 255).astype('uint8')).resize((W // 2, Hh // 2)).save(raw / 'preview-h.png')
Image.fromarray(np.array([[200,200,200],[170,200,150],[225,215,160],[60,110,60],[70,110,190],[160,150,150],[130,190,120]], 'uint8')[lc]).resize((W // 2, Hh // 2)).save(raw / 'preview-lc.png')
