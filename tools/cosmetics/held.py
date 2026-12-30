# 12 things to hold. Like the weapons: palm at (0,0,0), +Z up, +Y = forward (away from you).
from ckit import *

C, S = lambda a: math.cos(math.radians(a)), lambda a: math.sin(math.radians(a))


@model('balloon', 'Red Balloon', 'held')
def balloon(m):
    m.lathe([(0, -13.6), (1.7, -13.9), (1.0, -12.5)] + [(11.2 * C(a) * (1 - 0.13 * max(0, -S(a))), 2.2 + 11.4 * S(a) * (1.27 if a < 0 else 1)) for a in range(-80, 81, 10)] + [(0, 13.6)], 0xf5303e, 0, at=(0, 2, 54), seg=26)
    m.ball((-4.8, -4.6, 60), (1.9, 1.2, 2.8), 0xffc9cd, GLOSS, seg=10, rings=6)
    m.tube([(0, 0, -1), (0, 0, 6), (0.8, 0.4, 12), (-0.9, 1.2, 21), (0.6, 1.6, 31), (0, 2, 40.4)], 0.38, WHITE, n=6, seg=6)
    m.tube([(0, 0, 0), (0, 0, -5), (1.2, 0.4, -9), (0.2, 0.8, -13), (1.0, 0.6, -16)], [0.45, 0.45, 0.4, 0.4, 0.3], WHITE, FELT, n=3, seg=6)


@model('ice_cream', 'Triple Ice Cream', 'held')
def ice_cream(m):
    m.lathe([(0, -9), (0.7, -8.6), (4.6, 7.4), (4.9, 8.4), (4.3, 8.8), (0, 8)], 0xe2a052, STRAW, seg=18)
    m.lathe([(4.6, 6.4), (5.3, 6.8), (5.4, 8.6), (4.7, 9)], 0xc9803a, STRAW, seg=18)
    for k, (z, R, c) in enumerate(((12, 5.9, 0xff9ec4), (18.6, 5.3, 0xfff3d4), (24.6, 4.6, 0x8f5a35))):
        m.ball((0.5 * (-1) ** k, 0, z), (R, R, R * 0.88), c, 0, seg=18, rings=12)
        for i in range(9):
            a = 40 * i + 13 * k
            m.ball((R * 0.88 * C(a) + 0.5 * (-1) ** k, R * 0.88 * S(a), z - R * 0.55 + 0.5 * math.sin(i * 2.4)), (1.7, 1.7, 1.3 + 0.5 * (i % 2)), c, 0, seg=8, rings=6)
    for i in range(18):
        t, a = 25 + 14 * (i % 3), i * 137.5
        d = Vector((C(a) * S(t), S(a) * S(t), C(t)))
        p = Vector((0.5, 0, 24.6)) + Vector((d.x * 4.6, d.y * 4.6, d.z * 4.1))
        q = d.orthogonal().normalized()
        m.tube([p - q * 0.55, p + q * 0.55], 0.26, [RED, YEL, 0x35c26a, 0x2fb4ff, WHITE][i % 5], seg=5)
    m.ball((0.5, 0, 30.2), 1.9, 0xe01e3c, GLOSS, seg=12, rings=8)
    m.tube([(0.5, 0, 31.6), (0.9, 0.4, 33.6), (2.2, 0.6, 35)], 0.28, 0x4f8a2e, n=3, seg=5)
    m.lathe([(0, 0), (1.0, 0), (1.0, 9), (0, 9)], 0xf0c06a, STRAW, at=(-3.0, 2.0, 23), d=(-0.45, 0.3, 1), seg=10)


@model('boombox', 'Boombox', 'held')
def boombox(m):
    # carried by its handle: the box hangs under the hand
    z = -16
    m.box((0, 0, z), (12, 44, 21), 0xff4f8b, POLY, r=3.4, b=2.0, seg=4)
    m.box((0, 0, z + 0.4), (12.8, 40.6, 17.6), 0x2b2f3d, POLY, r=2.4, b=0.6, seg=3)
    for s in (-1, 1):
        for y in (-12.4, 12.4):
            m.lathe([(6.6, 0), (7.2, 0.5), (7.0, 1.3), (6.2, 1.3), (5.0, 0.4), (2.4, -0.2), (2.2, 0.7), (0, 1.1)], 0xffc93a, METAL, at=(s * 6.3, y, z - 0.4), d=(s, 0, 0), seg=24)
            m.lathe([(5.9, 0.9), (5.0, 0.5), (2.5, 0.0), (0, 0.0)], 0x3d4256, RIB, at=(s * 6.5, y, z - 0.4), d=(s, 0, 0), seg=24)
            m.lathe([(2.3, 0), (2.0, 0.8), (0, 1.2)], 0x7ff3ff, GLOSS, at=(s * 6.5, y, z - 0.4), d=(s, 0, 0), seg=14)
        m.box((s * 6.5, 0, z + 1.4), (0.9, 9, 6), 0x7ff3ff, GLOSS, r=0.9, b=0.35)
        for k in (-1, 1):
            m.ring((s * 7.1, k * 2.2, z + 1.2), 1.2, 0.35, 0x2b2f3d, d=(1, 0, 0), n=14, seg=5)
        for k in range(5):
            m.box((s * 6.6, (k - 2) * 1.9, z - 5.4), (0.9, 1.4, 1.6), [RED, YEL, 0x35c26a, 0x2fb4ff, WHITE][k], GLOSS, r=0.3, b=0.2)
    for k in range(4):
        m.cyl((0, -14 + k * 3.6, z + 10), (0, -14 + k * 3.6, z + 11.8), 1.2, 0xffc93a, METAL, seg=12)
    m.tube([(0, -17, z + 9), (0, -17, -3.6), (0, -14, -0.4), (0, -7, 0), (0, 7, 0), (0, 14, -0.4), (0, 17, -3.6), (0, 17, z + 9)], 1.25, 0x2b2f3d, POLY, n=4, seg=10)
    m.cyl((0, -5.4, 0), (0, 5.4, 0), 1.85, 0xff4f8b, RIB, seg=14)
    m.cyl((3, 18, z + 9.6), (3, 27, z + 27), 0.4, SILVER, METAL, seg=8)
    m.ball((3, 27.2, z + 27.4), 1.0, SILVER, METAL, seg=8, rings=6)


@model('teddy_bear', 'Teddy Bear', 'held')
def teddy(m):
    f, l = 0xc98848, 0xf3d3a0
    # the bear hangs from one arm, the fist is round that arm: turned so that its weight is under the hand,
    # on the inner side (the monkey's metal claw is on the outer side)
    m.base = Matrix.Rotation(math.radians(-27), 4, 'Y') @ Matrix.Translation((11.5, -0.6, -22))
    m.ball((0, 0, 0), (7.2, 6.4, 8.2), f, FUR, seg=18, rings=12)
    m.ball((0, 3.0, -0.6), (4.8, 4.4, 5.8), l, FUR, seg=14, rings=10)
    m.ball((0, 0.6, 13.6), (7.6, 6.9, 6.9), f, FUR, seg=18, rings=12)
    m.ball((0, 6.4, 11.8), (3.5, 2.8, 2.8), l, FUR, seg=12, rings=8)
    m.ball((0, 9.0, 13.0), (1.35, 0.9, 1.0), 0x3a2418, GLOSS, seg=10, rings=6)
    m.tube([(-1.6, 8.6, 10.8), (0, 9.2, 10.4), (0, 9.2, 12.0), (0, 9.2, 10.4), (1.6, 8.6, 10.8)], 0.24, 0x3a2418, seg=5)
    for s in (-1, 1):
        m.ball((s * 2.9, 6.4, 15.6), 1.05, 0x20161a, GLOSS, seg=10, rings=7)
        m.ball((s * 2.6, 7.3, 16.1), 0.32, WHITE, seg=6, rings=4)
        m.ball((s * 6.2, 0, 19.2), (2.9, 1.8, 2.9), f, FUR, seg=12, rings=8)
        m.ball((s * 6.2, 1.2, 19.2), (1.7, 1.2, 1.7), l, FUR, seg=10, rings=6)
        if s < 0:
            m.tube([(-5.0, 0.6, 5.2), (-8.6, 0.6, 9.6), (-10.2, 0.6, 16), (-11.5, 0.6, 22), (-13.9, 0.6, 27.4)], [2.6, 2.6, 2.2, 2.1, 2.7], f, FUR, n=3, seg=10)
            m.ball((-14.2, 0.6, 28.0), (2.7, 2.6, 2.7), f, FUR, seg=10, rings=7)
        else:
            m.tube([(s * 5.6, 0.6, 5.4), (s * 9.4, 2.4, 3.2), (s * 11.2, 4.4, -0.6)], [2.6, 2.8, 2.5], f, FUR, n=3, seg=10)
        m.tube([(s * 3.8, 1, -5.6), (s * 5.4, 5, -7.8), (s * 6.0, 8.6, -7.6)], [3.2, 3.3, 3.0], f, FUR, n=3, seg=10)
        m.ball((s * 6.1, 10.2, -7.6), (2.2, 0.9, 2.2), l, FELT, seg=10, rings=6)
        m.ball((s * 2.6, 6.9, 7.0), (2.6, 1.2, 1.8), RED, FELT, seg=10, rings=6, rot=(0, s * 14, 0))
    m.ball((0, 7.4, 7.0), 1.2, 0xb51a2e, FELT, seg=8, rings=6)
    m.box((-3.6, 6.0, -3.0), (2.8, 0.8, 2.8), 0x7ab6ff, FELT, r=0.3, b=0.2, rot=(16, 10, 24))
    m.base = Matrix()


@model('banana_flag', 'Banana Team Flag', 'held')
def flag(m):
    m.cyl((0, 0, -12), (0, 0, 52), 1.15, WOODC, WOOD, seg=12)
    m.ball((0, 0, 53.4), 2.2, GOLD, METAL, seg=12, rings=8)
    m.lathe([(1.1, -1), (1.6, -0.8), (1.6, 0.8), (1.1, 1)], GOLD, METAL, at=(0, 0, -11), seg=12)
    def fn(u, v):
        y = 1 + 33 * v
        return 2.4 * math.sin(v * 7.2 + u * 0.8) * v ** 0.6, y, 50 - 21 * u - 1.8 * v * v + 0.8 * math.sin(v * 7)
    m.sheet(fn, 8, 26, 0.6, 0, FELT, cells=lambda i, j: 0x1f9d8f if 1 <= i <= 6 and 2 <= j <= 23 else 0xfff1d0)
    out = [(10.0 * C(a), 5.0 + 10.0 * S(a)) for a in range(196, 345, 12)]
    poly = out + [(9.2 * C(a) * 0.96, 8.2 + 8.0 * S(a)) for a in range(338, 199, -12)]
    for s in (-1, 1):                             # the banana follows the waves of the cloth
        V, F, n = [], [], len(poly)
        for lift in (0.2, 0.75):
            for y, z in poly:
                v, u = (y + 17 - 1) / 33, (50 - (z + 39.5)) / 21
                p = fn(u, v)
                V.append((p[0] - 0.3 + s * (0.3 + lift), p[1], z + 39.0))
        F = [list(range(n)), [n + k for k in range(n)]] + [[k, (k + 1) % n, n + (k + 1) % n, n + k] for k in range(n)]
        m._add(V, F, lambda c: lin(0x6b4a1e) if abs(c.y - 17) > 9.2 else lin(BAN), SPOTS)


@model('torch', 'Jungle Torch', 'held')
def torch(m):
    m.lathe([(0, -13), (1.5, -12.8), (1.7, -11), (1.6, 6), (2.3, 12), (2.6, 13)], WOODC, WOOD, seg=12)
    m.spiral(1.75, -4.6, 4.2, 5, 0.42, 0xc7a06a, FELT, seg=6)
    m.lathe([(2.4, 11), (3.8, 12), (4.5, 16.6), (4.9, 17), (4.7, 18.2), (3.6, 18), (0, 16.4)], 0x3f4552, HAMMER, seg=16)
    for k in range(4):
        m.tube([(3.6 * C(90 * k), 3.6 * S(90 * k), 11.6), (4.8 * C(90 * k), 4.8 * S(90 * k), 15), (4.4 * C(90 * k), 4.4 * S(90 * k), 19.4)], 0.55, 0x5a6270, METAL, n=3, seg=6)
    for n, R, H, c0, c1, tw in ((7, 3.7, 13, 0xff5a14, 0xff8a1f, 0), (5, 2.5, 17, 0xff9a1f, 0xffc93a, 30), (3, 1.2, 12, 0xffe04a, 0xfff8c4, 10)):
        for k in range(n):
            a = 360 * k / n + tw
            h = H * (0.82 + 0.22 * ((k * 5) % 3))
            m.tube([(R * 0.7 * C(a), R * 0.7 * S(a), 16.4), (R * 1.15 * C(a), R * 1.15 * S(a), 16.4 + h * 0.3), (R * 0.7 * C(a + 25), R * 0.7 * S(a + 25), 16.4 + h * 0.68), (R * 0.45 * C(a + 60), R * 0.45 * S(a + 60), 16.4 + h)],
                   [1.6, 2.3, 1.4, 0.15], lambda c, c0=c0, c1=c1, h=h: mix(c0, c1, max(0, min(1, (c.z - 17) / h))), 0, n=3, seg=8)


@model('microphone', 'Superstar Mic', 'held')
def microphone(m):
    m.lathe([(0, -11), (1.6, -10.8), (1.8, -10), (2.0, 3), (2.7, 7.4), (2.9, 8.2)], 0x7a35c9, GLOSS, seg=18)
    m.lathe([(2.6, 7.8), (3.5, 8.2), (3.6, 9.4), (3.0, 10)], GOLD, METAL, seg=20)
    m.ball((0, 0, 13.4), (4.5, 4.5, 4.8), 0xcdd7e2, STRAW, seg=20, rings=14)
    m.lathe([(4.4, -0.6), (4.9, -0.4), (4.9, 0.4), (4.4, 0.6)], GOLD, METAL, at=(0, 0, 13.4), seg=22)
    m.box((0, 2.05, 2.6), (1.3, 0.8, 2.6), WHITE, POLY, r=0.5, b=0.25)
    for k in range(5):
        a, z = 72 * k + 40, -8 + 2.6 * k
        q = m.base
        m.base = Matrix.Translation((1.9 * C(a), 1.9 * S(a), z)) @ Matrix.Rotation(math.radians(a + 90), 4, 'Z')
        m.front(star(1.1, 0.5), 0.15, 0.5, 0xffd84a, GLOSS, r=0.08, b=0.12)
        m.base = q


@model('trophy', 'Golden Banana Trophy', 'held')
def trophy(m):
    m.lathe([(0, -12), (5.6, -12), (5.8, -11.4), (5.6, -7.8), (4.6, -7.2), (0, -7.2)], 0x5b3218, WOOD, seg=22)
    m.box((0, 5.5, -9.7), (5.4, 0.8, 2.3), 0xffe08a, METAL, r=0.3, b=0.25)
    m.lathe([(3.8, -7.4), (3.2, -6.4), (1.75, -4.8), (1.55, 0), (1.75, 4.6), (2.4, 6.4), (3.0, 7)], GOLD, METAL, seg=20)
    m.base = Matrix.Translation((0, 0, 2.2))
    m.lathe([(2.0, 4.6), (5.0, 6), (7.6, 10), (8.6, 15.4), (9.2, 17.6), (9.0, 18.2), (8.2, 18), (7.4, 15), (0, 13.4)], GOLD, METAL, seg=26)
    for s in (-1, 1):
        m.tube([(s * 7.6, 0, 16), (s * 12, 0, 16.6), (s * 13, 0, 12), (s * 9.4, 0, 8.4), (s * 6.2, 0, 8.4)], 0.95, GOLD, METAL, n=5, seg=8)
    m.front(star(3.2, 1.6), 0, 1.2, 0xfff0b0, METAL, r=0.25, b=0.35, at=(0, 9.2, 12.0), rot=(-16, 0, 0))
    m.tube([(0, 1.2, 14), (0, -1.4, 19), (0, -1.8, 25), (0, 0.4, 31), (0, 4.2, 35)], [1.6, 2.5, 2.8, 2.4, 1.2], 0xffd23c, METAL, n=5, seg=8)
    m.tube([(0, 4, 34.8), (0, 5.4, 37)], [1.1, 0.9], 0xc98a1c, METAL, seg=8)
    m.base = Matrix()


@model('magic_wand', 'Star Wand', 'held')
def magic_wand(m):
    m.lathe([(0, -9), (1.5, -8.6), (1.5, -7), (1.0, -6.4), (0.9, 22), (1.0, 23)], 0xc79bff, GLOSS, seg=12)
    m.tube([(1.15 * C(40 * k), 1.15 * S(40 * k), -6 + 0.64 * k) for k in range(38)], 0.35, WHITE, GLOSS, seg=6)
    m.ball((0, 0, -9), 1.9, GOLD, METAL, seg=12, rings=8)
    q = [(x, z + 25.6) for x, z in star(8.6, 4.5)]
    m.plate(q, 3.2, 0xffd02e, GLOSS, axis='y', b=1.1, r=1.3)
    m.plate([(x, z + 25.6) for x, z in star(5.2, 2.7)], 4.0, 0xfff0a0, GLOSS, axis='y', b=0.6, r=0.8)
    for s in (-1, 1):
        for k, c in enumerate((0xff7fb8, 0x7fd8ff)):
            m.leaf([(0, 0), (2.4, -4), (2.2 + k * 2.2, -9), (4.4 + k * 1.6, -14 + 2 * k)], [1.0, 1.7, 1.7, 1.2], c, FELT, ang=90 - 90 * s + 25 * k, at=(0, 0, 19), t=0.35, nu=2)
    for x, z, r in ((9.6, 33, 1.8), (-10.4, 31, 1.4), (10.6, 20.6, 1.2)):
        m.plate(star(r, r * 0.35, 4), 0.7, WHITE, GLOSS, axis='y', b=0.15, r=0.08, at=(x, 0, z))


@model('pinwheel', 'Pinwheel', 'held')
def pinwheel(m):
    m.cyl((0, 0, -12), (0, 0, 26), 0.95, WHITE, GLOSS, seg=10)
    m.cyl((0, -1, 25), (0, 3.4, 25), 0.6, GOLD, METAL, seg=8)
    cl = [(RED, 0xff9a9a), (YEL, 0xfff0a8), (0x35c26a, 0xb4f0c4), (0x2fb4ff, 0xb8e6ff), (0xff7fb8, 0xffd0e4), (ORG, 0xffd0a0)]
    for k in range(6):
        c, d = cl[k]
        a0 = 60 * k
        def sail(u, v, a0=a0):
            # a paper corner bent to the middle
            r = 1.2 + 13.4 * v
            a = a0 + 54 * u * (1 - 0.25 * v)
            lift = 4.0 * math.sin(math.pi * v * 0.9) * u ** 1.3
            return r * C(a) * (1 - 0.15 * u * v), 2.6 + lift, 25 + r * S(a) * (1 - 0.15 * u * v)
        m.sheet(sail, 6, 8, 0.45, c, FELT, inner=d)
    m.ball((0, 4.0, 25), (2.1, 1.7, 2.1), GOLD, METAL, seg=12, rings=8)


@model('soda_cup', 'Banana Shake', 'held')
def soda_cup(m):
    m.shell([(0.74, -9), (0.76, -8.6), (0.82, -4), (0.9, 2), (1.0, 9)], 0, GLOSS, hx=6, hy=6, seg=24, t=0.5, cells=lambda i, j: [0xffd33a, WHITE][(i // 2) % 2])
    m.lathe([(0, -8.8), (4.4, -8.8), (4.4, -8.2), (0, -8.2)], WHITE, seg=24)
    m.lathe([(6.0, 8.4), (6.6, 8.8), (6.6, 10), (6.0, 10.4), (0, 10.4)], 0xff5a8a, GLOSS, seg=24)
    m.loft([(10, 0, 5.2, 5.2), (12, 0, 5.6, 5.6), (14.4, 0, 3.9, 3.9), (15.4, 0, 3.6, 3.6), (17, 0, 1.9, 1.9), (18.6, 0.3, 0.2, 0.2)], 0xfffaf0, 0, seg=18, n=3)
    m.ball((0, -0.4, 19), 1.7, 0xe01e3c, GLOSS, seg=12, rings=8)
    m.tube([(2.4, 1.4, 9), (3.4, 2.4, 19), (3.8, 2.9, 23.4), (6.8, 4.6, 26)], 0.85, lambda c: lin(0xff5a8a if int((c.z + 0.01) // 1.8) % 2 else WHITE), GLOSS, n=5, seg=8)
    b = [(-2.7, 1.8), (-2.4, 0.4), (-1.3, -1.2), (0.6, -1.8), (2.4, -1.0), (3.2, 0.6), (2.5, 0.6), (1.0, -0.1), (-0.5, 0.2), (-1.9, 2.0)]
    m.lathe([(0, 0), (4.0, 0), (3.8, 0.7), (0, 0.8)], 0x1fb5a8, GLOSS, at=(0, 5.0, 0.6), d=(0, 1, 0.12), seg=20)
    m.plate([(-x, z) for x, z in b], 0.8, BAN, SPOTS, axis='y', x=6.0, r=0.3, b=0.25, at=(0, 0, 0.6))


@model('popcorn', 'Popcorn Bucket', 'held')
def popcorn(m):
    m.shell([(0.74, -8), (0.76, -7.6), (0.88, 0), (1.0, 8.4)], 0, GLOSS, hx=8, hy=8, seg=24, t=0.5, cells=lambda i, j: [RED, WHITE][(i // 2) % 2])
    m.lathe([(0, -7.8), (5.8, -7.8), (5.8, -7), (0, -7)], WHITE, seg=24)
    m.tube([(8 * C(a), 8 * S(a), 8.6 + 0.7 * math.cos(math.radians(a * 12))) for a in range(0, 360, 10)], 0.5, WHITE, seg=6, closed=True, up=(0, 0, 1))
    m.lathe([(0, 5), (7.4, 6.4), (6.4, 9), (3.4, 11.4), (0, 12)], 0xf6d27a, seg=16)
    rnd = __import__('random').Random(5)
    pts = [(C(i * 137.5) * 7.0 * math.sqrt((i + 0.5) / 30), S(i * 137.5) * 7.0 * math.sqrt((i + 0.5) / 30), 12.4 - 3.6 * (i + 0.5) / 30) for i in range(30)]
    for i, p in enumerate(pts):
        c = [0xfffbe9, 0xffefb8, 0xffe08a][i % 3]
        for k in range(3):
            q = Vector([rnd.uniform(-1, 1) for _ in range(3)]).normalized() * 0.95
            m.ball((p[0] + q.x, p[1] + q.y, p[2] + q.z), 1.35, c, 0, seg=7, rings=5)
    m.ball((0, 6.7, 1.0), (3.8, 1.0, 2.8), 0xffd33a, GLOSS, seg=16, rings=8)
    m.text('POP', 2.6, 0.9, (0, 7.6, 1.0), (90, 0, 180), 0xd42a2a)
