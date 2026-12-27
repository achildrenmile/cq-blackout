"""The WeSpeaker network of timbre.py on the graphics card: onnxruntime here knows only the processor, so the file is read and run with torch.

`embed(x)` gives the same vector as timbre.embed_cpu(x) (python tools/voice/speaker.py a.wav compares both, that one time on the processor)."""
import struct, sys
from pathlib import Path
import numpy as np
import torch
sys.path.insert(0, str(Path(__file__).parent))
import timbre

def _int(b, i):
    r = s = 0
    while True:
        c = b[i]; i += 1; r |= (c & 127) << s; s += 7
        if c < 128: return r, i
def _msg(b):
    i, out = 0, []
    while i < len(b):
        k, i = _int(b, i); t = k & 7
        if t == 0: v, i = _int(b, i)
        else:
            n = 4 if t == 5 else 8
            if t == 2: n, i = _int(b, i)
            v = b[i:i + n]; i += n
        out.append((k >> 3, v))
    return out
_signed = lambda v: v - (1 << 64) if v >> 63 else v
def _ints(vs): # packed or not
    out = []
    for v in vs:
        if isinstance(v, int): out.append(_signed(v)); continue
        i = 0
        while i < len(v): x, i = _int(v, i); out.append(_signed(x))
    return out
def _tensor(b):
    m = _msg(b); get = lambda n: [v for k, v in m if k == n]; dims = _ints(get(1)); kind = get(2)[0]
    if get(9): a = np.frombuffer(get(9)[0], {1: '<f4', 7: '<i8'}[kind])
    else: a = np.frombuffer(b''.join(get(4)), '<f4') if kind == 1 else np.array(_ints(get(7)))
    return next((v.decode() for k, v in m if k == 8), ''), torch.from_numpy(a.reshape(dims).copy())
def _attr(b):
    m = dict(); name = ''; ints = []
    for k, v in _msg(b):
        if k == 1: name = v.decode()
        elif k == 2: m['f'] = struct.unpack('<f', v)[0]
        elif k == 3: m['i'] = _signed(v)
        elif k == 5: m['t'] = _tensor(v)[1]
        elif k == 8: ints.append(v)
    return name, _ints(ints) if ints else next(iter(m.values()))

class Net:
    def __init__(self, file=timbre.MODEL):
        if not torch.cuda.is_available(): raise SystemExit('No graphics card in this environment: use ~/.cache/cq-voice/gpu/bin/python with HIP_VISIBLE_DEVICES=0, see tools/voice/README.md.')
        torch.backends.cudnn.enabled = False
        graph = _msg(next(v for k, v in _msg(Path(file).read_bytes()) if k == 7)); self.w = {}
        for k, v in graph:
            if k == 5: n, t = _tensor(v); self.w[n] = t.cuda()
        self.nodes = [([v.decode() for k, v in n if k == 1], next(v.decode() for k, v in n if k == 2), next(v.decode() for k, v in n if k == 4), dict(_attr(v) for k, v in n if k == 5)) for n in (_msg(v) for k, v in graph if k == 1)]
    @torch.inference_mode()
    def __call__(self, feats):
        e = {**self.w, 'feats': feats.cuda()}; F = torch.nn.functional
        for ins, out, op, a in self.nodes:
            x = [e[i] for i in ins]
            if op == 'Conv': r = F.conv2d(x[0], x[1], x[2] if len(x) > 2 else None, a['strides'], a['pads'][:2], a['dilations'], a['group'])
            elif op == 'Relu': r = x[0].relu()
            elif op == 'Add': r = x[0] + x[1]
            elif op == 'Sub': r = x[0] - x[1]
            elif op == 'Mul': r = x[0] * x[1]
            elif op == 'Div': r = x[0] / x[1]
            elif op == 'Sqrt': r = x[0].sqrt()
            elif op == 'Constant': r = a['value'].cuda()
            elif op == 'Transpose': r = x[0].permute(a['perm'])
            elif op == 'Unsqueeze': r = x[0].unsqueeze(int(x[1].reshape(-1)[0]))
            elif op == 'ReduceMean': r = x[0].mean(a['axes'], keepdim=bool(a.get('keepdims', 1)))
            elif op == 'Shape': r = torch.tensor(x[0].shape).cuda()
            elif op == 'Gather': r = x[0][x[1]]
            elif op == 'ReduceProd': r = x[0].prod()
            elif op == 'Cast': r = x[0].float()
            elif op == 'Flatten': r = x[0].flatten(1)
            elif op == 'Concat': r = torch.cat(x, a['axis'])
            elif op == 'Gemm': r = x[0] @ (x[1].T if a.get('transB') else x[1]) + x[2]
            else: raise NotImplementedError(op)
            e[out] = r
        return e['embs'][0].cpu().numpy()

_net = None
def embed(x):
    global _net
    _net = _net or Net()
    return timbre.unit(_net(torch.from_numpy(timbre.fbank(x)[None])))

if __name__ == '__main__':
    for f in sys.argv[1:]: x = timbre.radio(timbre.load(f)); a, b = timbre.embed_cpu(x), embed(x); print(f, 'likeness of both ways', round(float(a @ b), 5))
