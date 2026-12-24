"""Coarse real mountain backdrop (about 40 km around Klagenfurt) from the same DEM tile -> public/data/far.bin"""
import math, struct, sys
from pathlib import Path
import numpy as np, tifffile
from scipy import ndimage as ndi
raw, out = Path(sys.argv[1]), Path(sys.argv[2])
a = tifffile.imread(raw / 'dem/n46e014.tif').astype(np.float64)
S, X0, X1, Z0, Z1 = 400, -23200, 40000, -40000, 40000
nx, nz = (X1 - X0) // S + 1, (Z1 - Z0) // S + 1
gx, gz = np.meshgrid(X0 + np.arange(nx) * S, Z0 + np.arange(nz) * S)
f = ndi.gaussian_filter(ndi.maximum_filter(a, 7), 2)           # maximum keeps the ridge line
r = (47 - (46.6240 - gz / 111166)) * 3600; c = (14.3076 + gx / (111320 * math.cos(math.radians(46.6240))) - 14) * 3600
H = ndi.map_coordinates(f, [r, c], order=1, mode='nearest')
(out / 'far.bin').write_bytes(struct.pack('<4sHHiiHH', b'CQF1', nx, nz, X0, Z0, S, 10) + np.round(H * 10).astype('<u2').tobytes())
print((nx, nz), H.min(), H.max(), (out / 'far.bin').stat().st_size)
