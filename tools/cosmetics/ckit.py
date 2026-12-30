# Modelling kit for the cosmetics = the weapon kit (tools/weapons/kit.py) + thin shells, leaves, fur, pins.
# Units while modelling: cm. Worn things are made in the monkey's own space (assets/monkey.glb of the player model):
# -Y = where the monkey looks, +X = the monkey's left, +Z = up; (0,0,0) = the attach point of its place (PLACES).
# Things you hold are made like the weapons: palm at (0,0,0), +Z up, +Y = forward.
import os, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'weapons'))
import kit
from kit import *
from kit import M as Base
from mathutils import Vector, Matrix

# tiles that are different from the weapons' picture (see catlas.py)
KNIT, FELT, STRAW, FEATHER, FUR = 4, 5, 8, 12, 13

MODELS = {}
# place -> (attach point in the monkey's file in cm, words)
PLACES = {
    'hat': ((0, -2, 86), 'Head'), 'face': ((0, -22, 78.7), 'Face'), 'badge': ((10.5, -17.6, 47), 'Badge'),
    'neck': ((0, 1, 56), 'Neck'), 'back': ((0, 17.5, 42), 'Back'), 'shoulder': ((31, 0, 51), 'Shoulder'),
    'waist': ((0, -2.5, 14), 'Waist'), 'tail': ((0, 12.5, 9), 'Tail'), 'wrist': ((41.6, -0.3, 10), 'Wrist'),
    'finger': ((46.6, -9.7, -24.6), 'Finger'), 'held': ((44, -8, -26), 'Hand'),
}
TURN = {'wrist': (0, -11, 0), 'finger': (-5.7, 8, 0)}      # degrees: the forearm and the relaxed finger lean a little

WHITE, CREAM, BLACK, DARK = 0xfbfaf4, 0xfff0cf, 0x24272f, 0x3a3f4a
RED, ORG, YEL, GRN, BLU, PUR, PINK = 0xe8322f, 0xff8a1f, 0xffcf2e, 0x3fb950, 0x2f7df0, 0x8a4be0, 0xff7fb0
GOLD, SILVER, CUFF, WOODC, FURC, SKIN = 0xffc23a, 0xdfe7ef, 0x93a5b8, 0x9a5f34, 0x6d4634, 0xe2ab8c
TEAL, SKY, LIME, BAN, TAN = 0x1fb5a8, 0x7fd0ff, 0x9be03c, 0xffd83a, 0xd9a867
RAIN = [RED, ORG, YEL, GRN, BLU, PUR]
HX, HY = 14.9, 14.7            # a hat's opening: half width / half depth (the skull there is 14.0 x 13.5)


# The monkey's body round the neck: distance from the middle (x = 0, y = 1). Rows: z = 36, 38 ... 62 cm;
# columns: angle from the front (-90) over the side (0) to the back (90), every 15 degrees.
BODY = [
    [18.4, 18.6, 19.3, 20.2, 21.0, 26.8, 27.5, 24.3, 24.1, 20.1, 16.4, 15.5, 15.2],
    [18.5, 18.8, 19.6, 20.6, 21.3, 30.8, 31.6, 25.3, 23.9, 20.1, 16.9, 15.7, 15.4],
    [18.6, 19.0, 20.2, 21.4, 21.8, 32.3, 34.9, 28.2, 23.7, 20.4, 17.4, 16.0, 15.6],
    [18.7, 19.3, 20.7, 22.1, 22.4, 32.6, 34.7, 29.8, 23.4, 20.7, 17.9, 16.3, 15.8],
    [18.7, 19.5, 21.2, 22.6, 22.9, 32.8, 34.9, 30.5, 23.1, 20.9, 18.3, 16.6, 16.0],
    [18.7, 19.5, 21.3, 22.7, 23.1, 32.8, 34.8, 30.6, 22.9, 21.1, 18.7, 17.0, 16.4],
    [18.6, 19.4, 21.0, 22.4, 23.0, 32.4, 34.6, 30.1, 22.7, 21.1, 19.0, 17.5, 16.8],
    [17.7, 18.3, 20.1, 21.5, 22.6, 31.5, 34.0, 28.5, 22.7, 21.1, 19.2, 17.9, 17.3],
    [16.8, 17.1, 18.2, 19.6, 21.5, 29.4, 32.9, 25.9, 22.8, 21.1, 19.3, 18.0, 17.5],
    [16.1, 16.2, 16.9, 18.4, 20.8, 23.4, 30.6, 25.0, 23.0, 21.2, 19.3, 18.1, 17.5],
    [15.4, 15.6, 16.1, 17.5, 20.2, 22.8, 26.4, 24.7, 22.9, 21.4, 19.4, 18.1, 17.6],
    [14.7, 15.0, 15.6, 16.0, 19.2, 21.9, 24.3, 23.7, 22.6, 21.4, 19.4, 18.1, 17.6],
    [14.0, 14.4, 15.0, 16.0, 15.6, 16.9, 20.1, 21.9, 22.0, 21.1, 18.2, 18.0, 17.4],
    [13.5, 14.0, 15.0, 16.0, 16.0, 15.7, 16.4, 19.1, 20.0, 19.2, 17.6, 16.3, 15.8]]


def body_r(ang, z):
    """ang in degrees (-90 = front, 0 = the monkey's left, 90 = back), z in cm from the floor of the model"""
    a = (ang + 90) % 360
    a = 360 - a if a > 180 else a
    i, j = min(11.999, a / 15), min(12.999, max(0, (z - 36) / 2))
    p, q = int(i), int(j)
    f, g = i - p, j - q
    R = lambda r, c: BODY[r][c]
    return (R(q, p) * (1 - f) + R(q, p + 1) * f) * (1 - g) + (R(q + 1, p) * (1 - f) + R(q + 1, p + 1) * f) * g


def neck_loop(front, margin, side=60.6, back=58.6, n=40, k=1.0):
    """A closed line that lies on the shoulders and hangs to z = front on the chest (points in the neck's space)"""
    out = []
    for i in range(n):
        a = -90 + 360 * i / n
        t = abs((a + 90 + 180) % 360 - 180)            # 0 = front, 180 = back
        if t < 82:
            s = (1 - t / 82) ** k if k < 1 else 0.5 + 0.5 * math.cos(math.pi * t / 82)
            z = side - (side - front) * s
        else:
            s = min(1, (t - 82) / 80)
            z = side - (side - back) * s * s * (3 - 2 * s)
        r = max(body_r(a + d, z) for d in (-4, 0, 4)) + margin
        out.append(Vector((r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), z - 56)))
    for _ in range(2):
        out = [(out[i - 1] + out[i] * 2 + out[(i + 1) % n]) / 4 for i in range(n)]
    return out


# The head round its middle (0, -3, 78): distance to the skin. Rows: 36, 27, 18, 9 degrees below the middle and level;
# columns: from the front (-90) over the side (0) to the back (90), every 10 degrees. (ears left out)
HEAD = [
    [27.2, 26.5, 23.7, 20.6, 20.0, 19.9, 19.6, 18.8, 17.9, 18.2, 18.4, 18.6, 19.6, 20.2, 20.6, 21.6, 22.6, 23.2, 23.5],
    [27.5, 27.4, 24.7, 19.7, 19.0, 19.2, 18.9, 18.1, 17.1, 17.0, 17.0, 16.6, 15.9, 15.9, 16.6, 17.7, 17.8, 17.8, 17.8],
    [25.5, 24.6, 19.4, 18.5, 18.0, 18.5, 18.3, 17.6, 16.5, 16.4, 16.2, 16.0, 16.0, 15.7, 15.9, 15.9, 15.9, 15.9, 15.9],
    [17.0, 17.1, 18.4, 18.9, 18.9, 18.3, 18.2, 17.5, 16.6, 16.4, 16.4, 16.4, 16.4, 16.5, 16.6, 16.6, 16.5, 16.6, 16.7],
    [16.8, 17.0, 19.8, 20.1, 19.0, 19.6, 19.3, 18.6, 17.7, 16.9, 17.0, 17.1, 17.1, 17.2, 17.3, 17.2, 17.2, 17.1, 17.8]]


def on_head(lon, lat, gap, place):
    """A point on the skin of the head (lat -36 .. 0), gap cm above it, in the space of a place"""
    a = (lon + 90) % 360
    a = 360 - a if a > 180 else a
    i, j = min(17.999, a / 10), min(3.999, max(0, (lat + 36) / 9))
    p, q = int(i), int(j)
    f, g = i - p, j - q
    r = (HEAD[q][p] * (1 - f) + HEAD[q][p + 1] * f) * (1 - g) + (HEAD[q + 1][p] * (1 - f) + HEAD[q + 1][p + 1] * f) * g + gap
    u, v = math.radians(lon), math.radians(lat)
    return Vector((r * math.cos(v) * math.cos(u), -3 + r * math.cos(v) * math.sin(u), 78 + r * math.sin(v))) - Vector(PLACES[place][0])


def headband(tilt=0, end=12, R=16.7):
    """A band over the skull (a ball: middle (0, 0, -8), radius 16.1 in the hat's space), its top tilted to the front (degrees)"""
    k = math.radians(tilt)
    out = []
    for i in range(16):
        t = math.radians(end + (180 - 2 * end) * i / 15)
        out.append((R * math.cos(t), -R * math.sin(t) * math.sin(k), -8 + R * math.sin(t) * math.cos(k)))
    return out


def model(name, title, place, tags=''):
    def deco(f):
        MODELS[name] = (title, place, f)
        return f
    return deco


def domep(H, p=2.0, n=8, z0=0.0, r=1.0):
    """Profile of a dome: (share of the radius, height)"""
    out = []
    for i in range(n + 1):
        t = math.pi / 2 * i / n
        out.append((r * max(0.0, math.cos(t)) ** (2 / p), z0 + H * math.sin(t) ** (2 / p)))
    out[-1] = (0, z0 + H)
    return out


def star(R, r, n=5, a0=90):
    return [((R if k % 2 == 0 else r) * math.cos(math.radians(a0 + 180 * k / n)), (R if k % 2 == 0 else r) * math.sin(math.radians(a0 + 180 * k / n))) for k in range(2 * n)]


def heart(s, n=28):
    out = []
    for k in range(n):
        t = 2 * math.pi * k / n
        out.append((s * 16 * math.sin(t) ** 3 / 16, s * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16 + 0.12 * s))
    return out


def ell(rx, rz, n=24, cx=0, cz=0, p=2.0):
    f = lambda v: math.copysign(abs(v) ** (2 / p), v)
    return [(cx + rx * f(math.cos(2 * math.pi * k / n)), cz + rz * f(math.sin(2 * math.pi * k / n))) for k in range(n)]


def move(pts, dx, dz, s=1.0, a=0.0):
    c, d = math.cos(math.radians(a)), math.sin(math.radians(a))
    return [(dx + s * (p[0] * c - p[1] * d), dz + s * (p[0] * d + p[1] * c)) for p in pts]


class M(Base):
    def sheet(self, fn, nu, nv, t, col, tile=0, closed=False, keep=None, rep=(1, 1), cells=None, inner=None, **kw):
        """A thin shell over the surface fn(u, v) (u, v = 0..1), t thick to the inside. keep(u, v) = False cuts a hole.
        rep = how often the picture repeats, cells(i, j) = colour of one cell, inner = colour of the inside."""
        N = nu if closed else nu + 1
        key, pos, gid = {}, [], []
        for j in range(nv + 1):
            for i in range(N):
                p = Vector(fn(i / nu, j / nv))
                k = tuple(round(c, 4) for c in p)
                if k not in key:
                    key[k] = len(pos); pos.append(p)
                gid.append(key[k])
        g = lambda i, j: gid[j * N + (i % N if closed else i)]
        on = lambda i, j: 0 <= j < nv and (closed or 0 <= i < nu) and (keep is None or keep(((i % nu) + 0.5) / nu, (j + 0.5) / nv))
        nor = [Vector() for _ in pos]
        cell = [(i, j) for j in range(nv) for i in range(nu) if on(i, j)]
        for i, j in cell:
            q = [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)]
            n = (pos[q[2]] - pos[q[0]]).cross(pos[q[3]] - pos[q[1]])
            for a in q:
                nor[a] += n
        L = len(pos)
        verts = [tuple(p) for p in pos] + [tuple(p - (n.normalized() if n.length > 1e-9 else Vector()) * t) for p, n in zip(pos, nor)]
        faces, uvs, cols, hi = [], [], [], []
        ku, kv = max(1, nu // rep[0]), max(1, nv // rep[1])
        base = (lambda i, j: cells(i, j)) if cells else (lambda i, j: None)
        for i, j in cell:
            q = [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)]
            u, v = (i % ku) / ku, (j % kv) / kv
            uv = [(v, u), (v, u + 1 / ku), (v + 1 / kv, u + 1 / ku), (v + 1 / kv, u)]      # the picture runs along v
            c = base(i, j)
            faces.append(q); uvs.append(uv); cols.append(c)
            faces.append([a + L for a in reversed(q)]); uvs.append(uv[::-1]); cols.append(inner if inner is not None else c)
            for (di, dj), (a, b) in (((0, -1), (0, 1)), ((1, 0), (1, 2)), ((0, 1), (2, 3)), ((-1, 0), (3, 0))):
                if not on(i + di, j + dj) and q[a] != q[b]:
                    hi.append(len(faces))
                    faces.append([q[b], q[a], q[a] + L, q[b] + L]); uvs.append([uv[b], uv[a], uv[a], uv[b]]); cols.append(c)
        if cells or inner is not None:
            C = [c if c is not None else col for c in cols]
            if callable(col) and not cells:
                # colour function outside, plain colour inside
                C = None
                flag = {tuple(round(x, 3) for x in verts[k]) for k in range(L)}
                inn, f0 = lin(inner), col
                col = lambda c: f0(c) if tuple(round(x, 3) for x in c) in flag else inn
            else:
                col = C
        self._add(verts, faces, col, tile, hi, uvs=uvs, **kw)

    def shell(self, prof, col, tile=0, hx=HX, hy=HY, t=0.8, seg=28, rep=(3, 1), n=0, wob=None, **kw):
        """A hollow turned shape (cap, brim, helmet) from (share of the radius, height) points."""
        P = smooth(prof, n) if n else prof
        K = len(P) - 1

        def fn(u, v):
            r, z = P[round(v * K)][:2]
            a = 2 * math.pi * u
            if wob:
                r, z = wob(a, r, z)
            return hx * max(r, 0) * math.cos(a), hy * max(r, 0) * math.sin(a), z
        self.sheet(fn, seg, K, t, col, tile, closed=True, rep=rep, **kw)

    def band(self, z, r, col, tile=0, k=1.0, hx=HX, hy=HY, n=28, seg=8, flat=1.0, wob=None, **kw):
        """A soft ring round the head (k = size against the hat's opening)"""
        pts = []
        for i in range(n):
            a = 2 * math.pi * i / n
            pts.append((hx * k * math.cos(a), hy * k * math.sin(a), z + (wob(a) if wob else 0)))
        self.tube(pts, r, col, tile, seg=seg, closed=True, up=(0, 0, 1), flat=flat, **kw)

    def leaf(self, path, w, col, tile=0, ang=0, t=0.6, bow=0.0, nu=6, n=3, at=(0, 0, 0), rep=(1, 1), **kw):
        """A strip that follows (out, up) points in direction ang (degrees), w = widths, bow = how much the sides bend in."""
        S = smooth([(*p, q) for p, q in zip(path, w)], n)
        a = math.radians(ang)
        o, s = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
        K = len(S) - 1

        def fn(u, v):
            k = round(v * K)
            r, z, q = S[k]
            d = Vector(S[min(k + 1, K)][:2]) - Vector(S[max(k - 1, 0)][:2])
            d.normalize()
            x = (0.5 - u) * 2
            b = bow * x * x * max(q, 0.02) / 2
            return Vector(at) + o * (r + d.y * b) + Vector((0, 0, 1)) * (z - d.x * b) + s * (x * max(q, 0.02) / 2)
        self.sheet(fn, nu, K, t, col, tile, rep=rep, **kw)

    def petals(self, c, R, col, mid, n=5, d=(0, 0, 1), r=None, mr=None, tile=0, thick=0.45, seg=7):
        """A small flower: n round petals and a middle, looking along d"""
        q = Vector((0, 0, 1)).rotation_difference(Vector(d).normalized()).to_matrix().to_4x4()
        keep = self.base
        self.base = keep @ Matrix.Translation(c) @ q
        r = r or R * 0.5
        for k in range(n):
            a = 2 * math.pi * k / n
            self.ball((math.cos(a) * R * 0.62, math.sin(a) * R * 0.62, 0.1), (r, r, r * thick), col, tile, seg=seg, rings=4)
        self.ball((0, 0, 0.35 * r), (mr or R * 0.36,) * 2 + ((mr or R * 0.36) * 0.7,), mid, tile, seg=seg, rings=4)
        self.base = keep

    def ball(self, c, r, col, tile=0, seg=14, rings=8, **kw):
        if tile not in (FUR, FEATHER):
            return super().ball(c, r, col, tile, seg, rings, **kw)
        # fur runs from the top down, not round and round
        rr = r if isinstance(r, (tuple, list)) else (r, r, r)
        verts, faces, uvs = [], [], []
        for i in range(rings + 1):
            t = math.pi * i / rings
            for k in range(seg):
                a = 2 * math.pi * k / seg
                verts.append((math.sin(t) * math.cos(a) * rr[0], math.sin(t) * math.sin(a) * rr[1], -math.cos(t) * rr[2]))
        for i in range(rings):
            for k in range(seg):
                j = (k + 1) % seg
                q = [i * seg + k, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k]
                if i == 0:
                    q[0] = q[1] = 0
                if i == rings - 1:
                    q[2] = q[3] = rings * seg
                faces.append(q)
                uvs.append([(i / rings, k / seg), (i / rings, (k + 1) / seg), ((i + 1) / rings, (k + 1) / seg), ((i + 1) / rings, k / seg)])
        self._add(verts, faces, col, tile, at=c, uvs=uvs, **kw)

    def ribbon(self, pts, w, cols, t=0.6, tile=FELT):
        """A flat ribbon along points that lie round the body, cols = its long stripes"""
        P = [Vector(p) for p in pts]
        N = len(P) - 1
        def fn(u, v):
            i = round(v * N)
            d = (P[min(N, i + 1)] - P[max(0, i - 1)]).normalized()
            o = Vector((P[i].x, P[i].y, 0.6 * abs(P[i].x))).normalized()
            return P[i] + d.cross(o).normalized() * (0.5 - u) * w
        self.sheet(fn, len(cols), N, t, 0, tile, cells=lambda i, j: cols[i])

    def eye(self, c, r, look=(0, -1, 0), iris=BLACK, white=WHITE, p=0.5):
        d = Vector(look).normalized()
        self.ball(c, r, white, GLOSS, seg=14, rings=8)
        q = Vector(c) + d * r * 0.62
        self.ball(tuple(q), r * p * 0.98, iris, GLOSS, seg=10, rings=6)
        h = Vector(c) + d * r * 0.98 + Vector((r * 0.16, 0, r * 0.2))
        self.ball(tuple(h), r * 0.13, WHITE, seg=6, rings=4)

    def fur(self, c, r, col, tips, n=26, L=0.45, seed=3, zmin=-1, ang=None, fat=0.34):
        """Soft fluffy lump: a ball with chunky tufts lying over it"""
        rr = r if isinstance(r, (tuple, list)) else (r, r, r)
        self.ball(c, tuple(x * 0.9 for x in rr), col, FUR, seg=14, rings=9)
        for i in range(n):
            z = 1 - 2 * (i + 0.5) / n
            if z < zmin:
                continue
            a = i * 2.39996 + seed
            q = math.sqrt(1 - z * z)
            d = Vector((q * math.cos(a), q * math.sin(a), z))
            p = Vector([c[k] + d[k] * rr[k] * 0.62 for k in range(3)])
            e = Vector([c[k] + d[k] * rr[k] * (1 + L * 0.5) for k in range(3)]) + Vector((0, 0, -0.18 * max(rr)))
            w = min(rr) * fat
            self.tube([p, p.lerp(e, 0.55) + Vector((0, 0, 0.1 * max(rr))), e], [w, w * 0.85, w * 0.16], mix(col, tips, 0.4 + 0.6 * ((i * 7) % 5) / 4), FUR, seg=6, n=2)

    def pin(self, outline, rim=GOLD, col=RED, r=0.5, w=0.75, tile=GLOSS, inner=None):
        """An enamel pin: metal edge, shiny colour inside. Lies against the chest (back at y = 0), looks to -Y."""
        poly, _ = fillet(outline, r, 3)
        self.plate(poly, 1.3, rim, METAL, axis='y', x=-0.65, r=0, b=0.35)
        cx, cz = sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly)
        k = 1 - 1.35 * w / max(math.hypot(p[0] - cx, p[1] - cz) for p in poly)
        self.plate(inner or [(cx + (p[0] - cx) * k, cz + (p[1] - cz) * k) for p in poly], 1.0, col, tile, axis='y', x=-1.05, r=0, b=0.3)

    def front(self, pts, y, w, col, tile=0, b=0.25, r=0.3, **kw):
        """Outline (x, z) lying on the front: from y towards -Y, w thick"""
        self.plate(pts, w, col, tile, axis='y', x=y - w / 2, b=b, r=r, **kw)
