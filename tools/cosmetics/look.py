# Looks at every model from 26 sides, like an eye would, and reports what the plain numbers cannot tell:
#   hole    = share of the picture where you look into the inside of a surface (the game does not draw backs, so you would see through it)
#   flicker = share where two different looking surfaces lie in the same place, so they fight for the pixel
#   blender -b --factory-startup -P tools/cosmetics/look.py -- <file.glb or cosmetics-far.bin> [<name,name> or -] [first] [last]
import sys, json, struct, math, itertools
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--') + 1:]
b = open(a[0], 'rb').read(); FAR = a[0].endswith('.bin'); N = 44
if FAR:                                              # the light copies of the mall (cosmetics-far.bin), both levels
    n = struct.unpack_from('<I', b, 0)[0]; at = 4 + n; g = {'meshes': [dict(name=k + ' level %d' % (i + 1), far=q) for i, lev in enumerate(json.loads(b[4:4 + n])['levels']) for k, q in lev.items()]}
else: n = struct.unpack_from('<I', b, 12)[0]; g = json.loads(b[20:20 + n]); at = 28 + n
def acc(i):
    q = g['accessors'][i]; v = g['bufferViews'][q['bufferView']]; T = {5120: 'i1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[q['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[q['type']]
    s = v.get('byteStride') or k * np.dtype(T).itemsize; o = at + v.get('byteOffset', 0) + q.get('byteOffset', 0)
    r = np.ndarray((q['count'], k), T, b, o, (s, np.dtype(T).itemsize)).astype(float)
    return r / {5120: 127, 5123: 65535}[q['componentType']] if q.get('normalized') else r
only = a[1].split(',') if len(a) > 1 and a[1] != '-' else None
M = g['meshes'][int(a[2]):int(a[3])] if len(a) > 3 else g['meshes']
dirs = [Vector(d).normalized() for d in itertools.product((-1, 0, 1), repeat=3) if any(d)]
for m in M:
    if only and m['name'] not in only: continue
    if FAR:
        q = m['far']; v, k = q['v'], at + q['at']; lo, hi = np.array(q['min']), np.array(q['max']); P = lo + (np.frombuffer(b, '<i2', v * 4, k).reshape(-1, 4)[:, :3] / 32767 + 1) / 2 * (hi - lo)
        U = np.frombuffer(b, '<u2', v * 2, k + v * 12).reshape(-1, 2) / 65535; C = np.frombuffer(b, 'u1', v * 4, k + v * 16).reshape(-1, 4) / 255; I = np.frombuffer(b, '<u2', q['i'], k + v * 20).astype(int).reshape(-1, 3)
    else: p = m['primitives'][0]; P = acc(p['attributes']['POSITION']); U = acc(p['attributes']['TEXCOORD_0']); C = acc(p['attributes']['COLOR_0']); I = acc(p['indices']).astype(int).reshape(-1, 3)
    c = (P.min(0) + P.max(0)) / 2; R = np.linalg.norm(P - c, axis=1).max() * 1.001
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); L = np.linalg.norm(fn, axis=1); keep = L > 1e-11; I = I[keep]; fn = fn[keep] / L[keep][:, None]
    col = C[I].mean(1)[:, :3]; tile = np.floor(U[I].mean(1) * 4).astype(int); tree = BVHTree.FromPolygons([tuple(v) for v in P], I.tolist(), all_triangles=True); FN = [Vector(v) for v in fn]
    two = set(); one = set()                         # light copies of thin things are drawn from both sides: no hole there
    for x in I: k = frozenset(x.tolist()); (two if k in one else one).add(k)
    hit = hole = fight = 0; gap = []; where = {}; bad = {}
    for d in dirs:
        e1 = d.orthogonal().normalized(); e2 = d.cross(e1)
        for i in range(N):
            for j in range(N):
                o = Vector(c) - d * 2 * R + e1 * R * ((i + 0.37) / N * 2 - 1) + e2 * R * ((j + 0.61) / N * 2 - 1); q, _, t, s = tree.ray_cast(o, d)
                if t is None: continue
                hit += 1; f = FN[t].dot(d)
                if f > 0.02 and FAR and frozenset(I[t].tolist()) in two: continue
                if f > 0.02: hole += 1; k = tuple(round(x, 2) for x in q); where[k] = where.get(k, 0) + 1; continue
                q2, _, t2, s2 = tree.ray_cast(q + d * 2e-6, d, 1e-3)
                if t2 is not None and FN[t2].dot(FN[t]) > 0.995 and s2 * abs(f) < 2.5e-4 and (np.abs(col[t] - col[t2]).sum() > 0.08 or (tile[t] != tile[t2]).any()): fight += 1; gap.append(s2 * abs(f)); k = tuple(round(x, 2) for x in q); bad[k] = bad.get(k, 0) + 1
    if hole or fight: print('LOOK', m['name'], 'hole %.2f%%' % (100 * hole / hit), sorted(where.items(), key=lambda x: -x[1])[:3], 'flicker %.2f%% gap %.3f mm' % (100 * fight / hit, 1e3 * float(np.median(gap)) if gap else 0), sorted(bad.items(), key=lambda x: -x[1])[:3], flush=True)
print('LOOKED', len(M))
