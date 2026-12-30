# Small modelling kit for the weapon models (runs inside Blender, see build.py).
# Units while modelling: centimetres. +Y = forward (barrel / cutting edge), +Z = up (blade), +X = right.
# The origin (0,0,0) is the middle of the palm. Everything is soft: rounded corners, rounded edges, lighter edges.
import math, random
import bpy, bmesh
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

# tiles in the shared picture (4 x 4), see atlas.py
PLAIN, WOOD, METAL, POLY, CHECK, WRAP, RIB, WORN, BREAD, SPOTS, SCALES, HAMMER, ITO, CAMO, LEATHER, GLOSS = range(16)

MODELS = {}   # name -> (title, group, function)


def model(name, title, group):
    def deco(f):
        MODELS[name] = (title, group, f)
        return f
    return deco


def lin(h):
    """0xRRGGBB (or a tuple that is linear already) -> linear rgb"""
    if isinstance(h, tuple):
        return h
    out = []
    for s in (16, 8, 0):
        c = ((h >> s) & 255) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def mix(a, b, t):
    a, b = lin(a), lin(b)
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def area2(p):
    return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))


def fillet(pts, r, seg=3):
    """Round the corners of a closed outline. A point may carry its own radius: (a, b, r).
    Gives [(a, b)], [True where the side after this point belongs to a rounded outer corner]"""
    P = [(p[0], p[1]) for p in pts]
    R = [p[2] if len(p) > 2 else r for p in pts]
    if area2(P) < 0:
        P.reverse(); R.reverse()
    out, arc, n = [], [], len(P)
    for i in range(n):
        p, a, b = Vector(P[i]), Vector(P[i - 1]), Vector(P[(i + 1) % n])
        u, v = (a - p), (b - p)
        lu, lv = u.length, v.length
        u /= lu; v /= lv
        ang = math.acos(max(-1, min(1, u.dot(v))))
        if R[i] <= 0 or ang > math.pi - 0.12:
            out.append(tuple(p)); arc.append(False); continue
        d = min(R[i] / math.tan(ang / 2), 0.46 * lu, 0.46 * lv)
        rr = d * math.tan(ang / 2)
        c = p + (u + v).normalized() * (rr / math.sin(ang / 2))
        s, e = p + u * d - c, p + v * d - c
        sweep = math.pi - ang
        convex = (p - a).cross(b - p) > 0
        k = max(1, min(seg, round(seg * sweep / (math.pi / 2) + 0.3)))
        for j in range(k + 1):
            t = sweep * j / k * (1 if convex else -1)
            q = Matrix.Rotation(t, 2) @ s
            out.append(tuple(c + q)); arc.append(convex and j < k)
    return out, arc


def inset(poly, d):
    if d <= 0:
        return list(poly)
    out, n = [], len(poly)
    for i in range(n):
        p, a, b = Vector(poly[i]), Vector(poly[i - 1]), Vector(poly[(i + 1) % n])
        e1, e2 = (p - a).normalized(), (b - p).normalized()
        n1, n2 = Vector((-e1.y, e1.x)), Vector((-e2.y, e2.x))
        m = n1 + n2
        m = m.normalized() if m.length > 1e-6 else n1
        out.append(tuple(p + m * (d / max(0.55, m.dot(n1)))))
    return out


def crossed(a, b):
    """True if the inset outline b of a runs through itself."""
    n = len(b)
    side = lambda p, q, r: (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    for i in range(n):
        p, q = b[i], b[(i + 1) % n]
        for j in range(i + 2, n):
            if (j + 1) % n == i:
                continue
            r, s = b[j], b[(j + 1) % n]
            if side(p, q, r) * side(p, q, s) < 0 and side(r, s, p) * side(r, s, q) < 0:
                return True
    return area2(b) <= 0


def smooth(pts, n=6):
    """A soft curve through the points (any number of dimensions)."""
    P = [Vector(p) for p in pts]
    if len(P) < 3:
        return [tuple(p) for p in P]
    out = []
    for i in range(len(P) - 1):
        p0 = P[i - 1] if i else P[0] * 2 - P[1]
        p1, p2 = P[i], P[i + 1]
        p3 = P[i + 2] if i + 2 < len(P) else P[-1] * 2 - P[-2]
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)))
    out.append(tuple(P[-1]))
    return out


def circle(cy, cz, r, n=20, a0=0, a1=360):
    full = abs(a1 - a0) >= 360
    return [(cy + r * math.cos(math.radians(a0 + (a1 - a0) * i / (n if full else n - 1))),
             cz + r * math.sin(math.radians(a0 + (a1 - a0) * i / (n if full else n - 1)))) for i in range(n)]


class M:
    """One model: parts are added one by one, finish() makes a single mesh out of them."""

    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        self.col = self.bm.loops.layers.float_color.new('Col')
        self.base = Matrix()                       # extra transform for all following parts

    # ---- shared ending of every part -------------------------------------------------------------
    def _add(self, verts, faces, col, tile, hi=(), at=(0, 0, 0), rot=(0, 0, 0), uvs=None, size=12.0, sharp=50, edge=0.3, shade=True):
        mat = self.base @ Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
        tmp = bmesh.new()
        vs = [tmp.verts.new(v) for v in verts]
        lay = tmp.faces.layers.int.new('id')
        for i, f in enumerate(faces):
            idx = []
            for k in f:
                if k not in idx:
                    idx.append(k)
            if len(idx) < 3:
                continue
            try:
                g = tmp.faces.new([vs[k] for k in idx])
                g[lay] = i
            except ValueError:
                pass
        order = {v: i for i, v in enumerate(vs)}
        bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
        if all(len(e.link_faces) == 2 for e in tmp.edges if e.link_faces) and tmp.calc_volume(signed=True) < 0:
            bmesh.ops.reverse_faces(tmp, faces=tmp.faces)          # Blender guesses which side is outside, and is wrong for strongly bent shapes
        tmp.normal_update()
        lo = Vector([min(v[k] for v in verts) for k in range(3)])
        hi_ = Vector([max(v[k] for v in verts) for k in range(3)])
        dim = hi_ - lo
        long = max(range(3), key=lambda k: dim[k])
        scale = 1 / max(size, dim[long] * 1.001)
        tx, ty = tile % 4, 3 - tile // 4
        hi = set(hi)
        soft = math.cos(math.radians(sharp))
        for e in tmp.edges:
            if len(e.link_faces) == 2 and e.link_faces[0].normal.dot(e.link_faces[1].normal) < soft:
                e.smooth = False
        new = {}
        for v in tmp.verts:
            new[v] = self.bm.verts.new(mat @ v.co)
        h = max(dim.z, 1e-4)
        for f in tmp.faces:
            g = self.bm.faces.new([new[v] for v in f.verts])
            g.smooth = True
            fid = f[lay]
            ax = max(range(3), key=lambda k: abs(f.normal[k]))
            ua = long if long != ax else max((k for k in range(3) if k != ax), key=lambda k: dim[k])
            va = 3 - ax - ua
            for l, m in zip(f.loops, g.loops):
                c = l.vert.co
                if uvs:
                    u, w = uvs[fid][faces[fid].index(order[l.vert])]
                else:
                    u, w = (c[ua] - lo[ua]) * scale, (c[va] - lo[va]) * scale
                m[self.uv].uv = ((tx + 0.02 + 0.96 * min(1, max(0, u))) / 4, (ty + 0.02 + 0.96 * min(1, max(0, w))) / 4)
                k = lin(col(c) if callable(col) else col[fid] if isinstance(col, list) else col)
                if fid in hi:                      # lighter rounded edges = the painted cartoon look
                    k = tuple(a + (1 - a) * edge * (0.25 + 0.75 * a) + 0.035 * edge for a in k)
                s = 0.9 + 0.16 * (c.z - lo.z) / h if shade else 1
                m[self.col] = (*[a * s for a in k], 1)
        for e in tmp.edges:
            if not e.smooth:
                q = self.bm.edges.get([new[v] for v in e.verts])
                if q:
                    q.smooth = False
        tmp.free()

    # ---- parts -----------------------------------------------------------------------------------
    def plate(self, pts, w, col, tile=PLAIN, x=0, b=0.35, r=0.5, axis='x', seg=3, **kw):
        """A flat outline made thick, with soft edges. axis x: outline is (y, z); y: (x, z); z: (x, y)."""
        poly, arc = fillet(pts, r, seg)
        n, W = len(poly), w / 2
        b = min(b, W * 0.98)
        while b > 0.02 and crossed(poly, inset(poly, b)):       # too thin a spot for this soft an edge
            b *= 0.85
        if 0 < b <= 0.31:                                        # small parts: one bevel step is enough
            lv = [(-W, b), (-W + b, 0), (W - b, 0), (W, b)]
        elif b > 0:
            lv = [(-W, b), (-W + 0.293 * b, 0.293 * b), (-W + b, 0), (W - b, 0), (W - 0.293 * b, 0.293 * b), (W, b)]
        else:
            lv = [(-W, 0), (W, 0)]
        verts = []
        for t, d in lv:
            for a, c in inset(poly, d):
                verts.append((t + x, a, c) if axis == 'x' else (a, t + x, c) if axis == 'y' else (a, c, t + x))
        faces, hi, L = [], [], len(lv)
        for k in range(L - 1):
            for i in range(n):
                j = (i + 1) % n
                if (L > 2 and k != L // 2 - 1) or arc[i]:
                    hi.append(len(faces))
                faces.append([k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i])
        faces.append(list(range(n)))
        faces.append(list(range((L - 1) * n, L * n)))
        self._add(verts, faces, col, tile, hi, **kw)

    def box(self, c, s, col, tile=PLAIN, r=0.4, b=0.35, rot=(0, 0, 0), **kw):
        """Rounded box: centre, size. r = b = 0 gives a plain 12-triangle box for tiny teeth."""
        hy, hz = s[1] / 2, s[2] / 2
        self.plate([(-hy, -hz), (hy, -hz), (hy, hz), (-hy, hz)], s[0], col, tile, r=r, b=b, at=c, rot=rot, seg=kw.pop('seg', 2), **kw)

    def slab(self, y0, y1, z0, z1, w, col, tile=PLAIN, **kw):
        self.box((kw.pop('x', 0), (y0 + y1) / 2, (z0 + z1) / 2), (w, y1 - y0, z1 - z0), col, tile, **kw)

    def lathe(self, prof, col, tile=PLAIN, at=(0, 0, 0), d=(0, 0, 1), seg=16, lobe=None, r=0, turns=1, squash=(1, 1), size=12.0, **kw):
        """Turned part: prof = [(radius, height[, colour])] along direction d."""
        cols = [p[2] if len(p) > 2 else None for p in prof]
        P = [(p[0], p[1]) for p in prof]
        if r > 0:                                 # soften the outline's corners
            Q, C = [P[0]], [cols[0]]
            for i in range(1, len(P) - 1):
                a, p, q = Vector(P[i - 1]), Vector(P[i]), Vector(P[i + 1])
                u, v = a - p, q - p
                if u.length < 1e-5 or v.length < 1e-5 or abs(u.normalized().dot(v.normalized())) > 0.995:
                    Q.append(P[i]); C.append(cols[i]); continue
                k = min(r, 0.45 * u.length, 0.45 * v.length)
                s, e = p + u.normalized() * k, p + v.normalized() * k
                for t in (0, 0.5, 1):
                    Q.append(tuple(s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t)); C.append(cols[i])
            Q.append(P[-1]); C.append(cols[-1]); P, cols = Q, C
        d = Vector(d).normalized()
        q = Vector((0, 0, 1)).rotation_difference(d).to_matrix()
        verts, faces, uvs, fcol, last = [], [], [], [], col
        length = sum((Vector(P[i]) - Vector(P[i - 1])).length for i in range(1, len(P))) or 1
        run, us = 0, []
        for i, (rad, h) in enumerate(P):
            if i:
                run += (Vector(P[i]) - Vector(P[i - 1])).length
            us.append(run / max(size, length))
            for k in range(seg):
                a = 2 * math.pi * k / seg
                R = rad * (1 + (lobe[1] * math.cos(lobe[0] * a) if lobe else 0))
                verts.append(tuple(q @ Vector((R * math.cos(a) * squash[0], R * math.sin(a) * squash[1], h)) + Vector(at)))
        for i in range(len(P) - 1):
            if cols[i] is not None:
                last = cols[i]
            for k in range(seg):
                j = (k + 1) % seg
                quad = [i * seg + k, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k]
                uv = [(us[i], k / seg), (us[i], (k + 1) / seg), (us[i + 1], (k + 1) / seg), (us[i + 1], k / seg)]
                if P[i][0] < 1e-4:
                    quad[1] = quad[0] = i * seg
                if P[i + 1][0] < 1e-4:
                    quad[2] = quad[3] = (i + 1) * seg
                faces.append(quad); uvs.append(uv); fcol.append(last)
        ringlike = (Vector(P[0]) - Vector(P[-1])).length < 1e-4        # closed outline: a real hole, no lids
        for i in (0, len(P) - 1):
            if P[i][0] > 1e-4 and not ringlike:
                faces.append([i * seg + k for k in range(seg)])
                uvs.append([(0.5 + 0.4 * math.cos(2 * math.pi * k / seg), 0.5 + 0.4 * math.sin(2 * math.pi * k / seg)) for k in range(seg)])
                fcol.append(last if i else (cols[0] if cols[0] is not None else col))
        self._add(verts, faces, col if callable(col) else fcol, tile, uvs=uvs, **kw)

    def cyl(self, p0, p1, r0, col, tile=PLAIN, r1=None, b=0.25, seg=14, **kw):
        p0, p1 = Vector(p0), Vector(p1)
        r1 = r0 if r1 is None else r1
        L = (p1 - p0).length
        b = min(b, L * 0.45, r0 * 0.9, r1 * 0.9)
        prof = [(r0 - b, 0), (r0 - 0.3 * b, 0.3 * b), (r0, b), (r1, L - b), (r1 - 0.3 * b, L - 0.3 * b), (r1 - b, L)] if b > 0 else [(r0, 0), (r1, L)]
        self.lathe(prof, col, tile, at=tuple(p0), d=tuple(p1 - p0), seg=seg, **kw)

    def pipe(self, p0, p1, r, hole, col, tile=PLAIN, dark=0x15181d, depth=2.0, seg=14, **kw):
        """A barrel end with a real hole in it (at p1)."""
        L = (Vector(p1) - Vector(p0)).length
        b = min(0.2, (r - hole) * 0.4)
        self.lathe([(r - b, 0), (r, b), (r, L - b), (r - b, L), (hole + b * 0.3, L), (hole, L - b, dark), (hole, L - depth), (0, L - depth)],
                   col, tile, at=tuple(p0), d=tuple(Vector(p1) - Vector(p0)), seg=seg, **kw)

    def ball(self, c, r, col, tile=PLAIN, seg=14, rings=8, **kw):
        rr = r if isinstance(r, (tuple, list)) else (r, r, r)
        prof = [(math.sin(math.pi * i / rings), -math.cos(math.pi * i / rings)) for i in range(rings + 1)]
        prof[0], prof[-1] = (0, -1), (0, 1)
        verts, faces, uvs = [], [], []
        for a, h in prof:
            for k in range(seg):
                t = 2 * math.pi * k / seg
                verts.append((a * math.cos(t) * rr[0], a * math.sin(t) * rr[1], h * rr[2]))
        for i in range(rings):
            for k in range(seg):
                j = (k + 1) % seg
                q = [i * seg + k, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k]
                if i == 0:
                    q[0] = q[1] = 0
                if i == rings - 1:
                    q[2] = q[3] = rings * seg
                faces.append(q)
                uvs.append([(k / seg, i / rings), ((k + 1) / seg, i / rings), ((k + 1) / seg, (i + 1) / rings), (k / seg, (i + 1) / rings)])
        self._add(verts, faces, col, tile, at=c, uvs=uvs, **kw)

    def tube(self, path, r, col, tile=PLAIN, seg=10, closed=False, n=0, flat=1.0, cap=True, up=(1, 0, 0), size=12.0, **kw):
        """A round (or flattened) rod along a path. r: one radius or one per point. flat: thickness across `up`."""
        rs = list(r) if isinstance(r, (list, tuple)) else None
        P = [tuple(p) for p in path]
        if n:
            if rs:
                S = smooth([(*p, q) for p, q in zip(P, rs)], n)
                P, rs = [s[:3] for s in S], [s[3] for s in S]
            else:
                P = smooth(P + [P[0]], n)[:-1] if closed else smooth(P, n)
        P = [Vector(p) for p in P]
        rs = rs or [r] * len(P)
        N, verts, faces, uvs = len(P), [], [], []
        if cap and not closed:                    # round ends
            t0, t1 = (P[1] - P[0]).normalized(), (P[-1] - P[-2]).normalized()
            f = 0.4 if N == 2 else 0.6                    # a round end is never longer than the first piece, or it folds back into itself
            k0, k1 = min(rs[0] * 0.3, (P[1] - P[0]).length * f), min(rs[-1] * 0.3, (P[-1] - P[-2]).length * f)
            P = [P[0], P[0] + t0 * k0] + P[1:-1] + [P[-1] - t1 * k1, P[-1]]
            rs = [rs[0] * 0.55, rs[0]] + rs[1:-1] + [rs[-1], rs[-1] * 0.55]
            N = len(P)
        L = sum((P[i] - P[i - 1]).length for i in range(1, N))
        run, us, side = 0, [], Vector(up).normalized()
        for i in range(N):
            a, c = P[i - 1] if i or closed else P[0], P[(i + 1) % N] if i < N - 1 or closed else P[-1]
            t = (c - a).normalized()
            side = side - t * side.dot(t)
            side = side.normalized() if side.length > 1e-4 else t.orthogonal().normalized()
            o = t.cross(side)
            if i:
                run += (P[i] - P[i - 1]).length
            us.append(run / max(size, L))
            for k in range(seg):
                g = 2 * math.pi * k / seg
                verts.append(tuple(P[i] + side * (rs[i] * flat * math.cos(g)) + o * (rs[i] * math.sin(g))))
        for i in range(N if closed else N - 1):
            e = (i + 1) % N
            for k in range(seg):
                j = (k + 1) % seg
                faces.append([i * seg + k, i * seg + j, e * seg + j, e * seg + k])
                u1 = us[e] if e else us[i] + 0.02
                uvs.append([(us[i], k / seg), (us[i], (k + 1) / seg), (u1, (k + 1) / seg), (u1, k / seg)])
        if not closed:
            for i in (0, N - 1):
                faces.append([i * seg + k for k in range(seg)])
                uvs.append([(0.5, 0.5)] * seg)
        self._add(verts, faces, col, tile, uvs=uvs, size=size, **kw)

    def ring(self, c, R, r, col, tile=PLAIN, d=(1, 0, 0), n=20, seg=8, **kw):
        q = Vector((0, 0, 1)).rotation_difference(Vector(d).normalized()).to_matrix()
        path = [q @ Vector((R * math.cos(2 * math.pi * i / n), R * math.sin(2 * math.pi * i / n), 0)) + Vector(c) for i in range(n)]
        self.tube(path, r, col, tile, seg=seg, closed=True, up=d, **kw)

    def loft(self, st, col, tile=PLAIN, seg=16, n=0, power=1.0, **kw):
        """Soft body: stations (z, y centre, half width y, half width x). power < 1 = boxier."""
        S = smooth(st, n) if n else st
        verts, faces, uvs, N = [], [], [], len(S)
        z0, z1 = S[0][0], S[-1][0]
        f = lambda v: math.copysign(abs(v) ** power, v)
        for z, yc, hy, hx in S:
            for k in range(seg):
                g = 2 * math.pi * k / seg
                verts.append((max(hx, 0.01) * f(math.cos(g)), yc + max(hy, 0.01) * f(math.sin(g)), z))
        L = max(abs(z1 - z0), 12)
        for i in range(N - 1):
            for k in range(seg):
                j = (k + 1) % seg
                faces.append([i * seg + k, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k])
                a, b = abs(S[i][0] - z0) / L, abs(S[i + 1][0] - z0) / L
                uvs.append([(a, k / seg), (a, (k + 1) / seg), (b, (k + 1) / seg), (b, k / seg)])
        for i in (0, N - 1):
            faces.append([i * seg + k for k in range(seg)]); uvs.append([(0.5, 0.5)] * seg)
        self._add(verts, faces, col, tile, uvs=uvs, **kw)

    def blade(self, E, B, t, col, edgecol, tile=METAL, grind=0.42, n=5, back=0.7, double=False, x=0, **kw):
        """Blade from an edge line E and a back line B (same number of (y, z) points, meeting at the tip)."""
        E, B = (smooth(E, n), smooth(B, n)) if n else (E, B)
        N, verts, faces, cols = len(E), [], [], []
        ts = t if isinstance(t, list) else [t] * N
        for i in range(N):
            e, k = Vector(E[i]), Vector(B[i])
            w = (e - k).length
            h = min(ts[i], w * 0.8) / 2 if i > N - 4 else ts[i] / 2
            g = e.lerp(k, 0.5 if double else grind)
            verts += [(x, *e), (x + h, *g), (x + (0 if double else h * back), *k), (x - (0 if double else h * back), *k), (x - h, *g)]
        for i in range(N - 1):
            a, b = i * 5, i * 5 + 5
            for p, q, c in ((0, 1, edgecol), (1, 2, edgecol if double else col), (2, 3, col), (3, 4, edgecol if double else col), (4, 0, edgecol)):
                if double and p == 2:
                    continue
                if double and p in (1, 3):
                    c = col
                q1, q2 = (3 if double and p == 3 else p), q
                faces.append([a + p, a + q, b + q, b + p]); cols.append(c)
        faces.append([0, 1, 2, 3, 4]); cols.append(col)
        faces.append([(N - 1) * 5 + k for k in range(5)]); cols.append(edgecol)
        if double:                                # both edges are single lines: weld the doubled back points
            faces = [[v - 1 if v % 5 == 3 else v for v in f] for f in faces]
        self._add(verts, faces, cols, tile, sharp=9, **kw)

    def text(self, s, size, depth, at, rot, col, tile=PLAIN):
        cu = bpy.data.curves.new('t', 'FONT')
        cu.body, cu.size, cu.extrude, cu.align_x, cu.align_y = s, size, depth / 2, 'CENTER', 'CENTER'
        cu.resolution_u = 2
        o = bpy.data.objects.new('t', cu)
        me = o.to_mesh()
        self._add([tuple(v.co) for v in me.vertices], [list(p.vertices) for p in me.polygons], col, tile, at=at, rot=rot, shade=False)
        o.to_mesh_clear()
        bpy.data.objects.remove(o)

    def spiral(self, r, z0, z1, turns, rad, col, tile=PLAIN, seg=6, per=12, ph=0, axis_at=(0, 0), **kw):
        k = int(turns * per)
        self.tube([(axis_at[0] + r * math.cos(ph + 2 * math.pi * turns * i / k), axis_at[1] + r * math.sin(ph + 2 * math.pi * turns * i / k), z0 + (z1 - z0) * i / k)
                   for i in range(k + 1)], rad, col, tile, seg=seg, **kw)

    # ---- gun bits --------------------------------------------------------------------------------
    def trigger(self, y, z, col=0x2a2f38, s=1.0):
        self.tube([(0, y, z), (0, y + 0.7 * s, z - 1.0 * s), (0, y + 0.4 * s, z - 2.0 * s), (0, y + 1.0 * s, z - 2.8 * s)], 0.42 * s, col, n=3, seg=8)

    def guard(self, y0, y1, z, drop, col, tile=PLAIN, r=0.42):
        self.tube([(0, y0, z), (0, y0 + 0.2, z - drop * 0.75), (0, y0 + 1.2, z - drop), (0, y1 - 1.6, z - drop), (0, y1 - 0.2, z - drop * 0.6), (0, y1, z)],
                  r, col, tile, n=3, seg=8, flat=1.7)

    def rail(self, y0, y1, z, col, w=2.2, step=1.5):
        self.slab(y0, y1, z, z + 0.5, w * 0.8, col, METAL, r=0.1, b=0.1)
        k = int((y1 - y0) / step)
        for i in range(k):
            self.box((0, y0 + (i + 0.5) * (y1 - y0) / k, z + 0.75), (w, step * 0.55, 0.6), col, METAL, r=0, b=0)

    def screws(self, pts, x, col=0xc7d2de, r=0.45):
        for y, z in pts:
            for s in (-1, 1):
                self.cyl((s * (x - 0.3), y, z), (s * (x + 0.18), y, z), r, col, METAL, seg=8, b=0.12)

    # ---- finish ----------------------------------------------------------------------------------
    def finish(self, mat, rays=20, reach=5.0):
        """Bake soft contact shadows into the colours and make the object (metres, one mesh, one material)."""
        bm = self.bm
        bm.normal_update()
        tree = BVHTree.FromBMesh(bm)
        rnd = random.Random(7)
        dirs = []
        for i in range(rays):
            z = math.sqrt(1 - (i + 0.5) / rays); a = i * 2.39996
            q = math.sqrt(1 - z * z)
            dirs.append(Vector((q * math.cos(a), q * math.sin(a), z)))
        for v in bm.verts:
            n = v.normal
            if n.length < 0.5:
                continue
            q = Vector((0, 0, 1)).rotation_difference(n)
            o, occ = v.co + n * 0.06, 0
            for d in dirs:
                h = tree.ray_cast(o, q @ d, reach)
                if h[0] is not None:
                    occ += 1 - h[3] / reach
            k = 1 - 0.55 * min(1, occ / rays * 1.25)
            for l in v.link_loops:
                c = l[self.col]
                l[self.col] = (min(1, c[0] * k), min(1, c[1] * k), min(1, c[2] * (k * 0.94 + 0.06)), 1)   # shadows a touch blue
        bmesh.ops.scale(bm, vec=(0.01,) * 3, verts=bm.verts)
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me); bm.free()
        me.materials.append(mat)
        me.color_attributes.active_color = me.color_attributes['Col']
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        w = ob.modifiers.new('wn', 'WEIGHTED_NORMAL')
        w.keep_sharp = True; w.weight = 60
        return ob
