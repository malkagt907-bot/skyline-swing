# 32 things for the head. (0,0,0) = middle of the hat's opening, just above the eyes. The hair tuft reaches z = 14.
from ckit import *

C, S = lambda a: math.cos(math.radians(a)), lambda a: math.sin(math.radians(a))


@model('banana_hat', 'Banana Peel Hat', 'hat')
def banana_hat(m):
    m.tube([(0, 0.6, 7), (0, 0.4, 13), (0, 0.2, 19), (0, -1.3, 25), (0, -4.4, 29)], [6.2, 6.0, 5.3, 3.9, 1.4], 0xfff1bd, 0, n=4, seg=14)
    # five strips of peel that lie on the skull: short over the eyes, down to the ears, long at the back
    top, w = [(5.9, 14.2), (8.2, 10.4), (11.4, 5.9)], [7.6, 11.6, 14.4]
    for ang, low, lw in ((270, [(14.2, 2.4), (17.4, 1.2), (19.6, 2.8)], [11.5, 6.5, 1.4]),
                         (342, [(14.9, 1.1), (17.0, -2.0), (20.2, -2.4), (22.4, -0.6)], [13, 9.4, 5, 1.4]),
                         (198, [(14.9, 1.1), (17.0, -2.0), (20.2, -2.4), (22.4, -0.6)], [13, 9.4, 5, 1.4]),
                         (54, [(15.4, 0.4), (17.5, -6), (19.4, -11), (22.6, -12), (24.6, -10)], [13.6, 12, 8.4, 4.6, 1.4]),
                         (126, [(15.4, 0.4), (17.5, -6), (19.4, -11), (22.6, -12), (24.6, -10)], [13.6, 12, 8.4, 4.6, 1.4])):
        m.leaf(top + low, w + lw, BAN, SPOTS, ang=ang, t=1.0, bow=0.26, inner=0xfff3c0, nu=6)


@model('crown', "King's Crown", 'hat')
def crown(m):
    def top(u, v):
        a = (u * 7) % 1
        z = 7 + 6.4 * (1 - abs(a - 0.5) * 2) ** 1.25
        r = 1 + 0.09 * v
        return HX * r * C(360 * u), HY * r * S(360 * u), -1 + v * z
    m.sheet(top, 56, 5, 1.0, GOLD, HAMMER, closed=True, rep=(4, 1), inner=0xe09a22)
    m.band(-0.6, 1.2, 0xffd566, METAL, k=1.02)
    m.band(3.2, 0.6, 0xffd566, METAL, k=1.05, n=36, seg=6)
    m.shell(domep(12.4, 2.4, 6, 1.5, 0.93), 0xc92a3e, FELT, seg=20, t=0.6)
    for k in range(7):
        a = 360 * (k + 0.5) / 7
        m.ball((HX * 1.1 * C(a), HY * 1.1 * S(a), 13.4), 1.45, 0xffe08a, METAL, seg=10, rings=6)
        c = [RED, BLU, GRN][k % 3]
        m.ball((HX * 1.045 * C(a), HY * 1.045 * S(a), 1.4), (1.5, 1.5, 1.5), c, GLOSS, seg=8, rings=5)


@model('baseball_cap', 'Baseball Cap', 'hat')
def baseball_cap(m):
    m.shell(domep(15.6, 2.25, 9, -1), 0, FELT, seg=30, rep=(6, 1), cells=lambda i, j: 0x7a3fd6 if (i // 5) % 2 == 0 else 0x8c50e6, inner=0x4f2796)
    m.band(-0.6, 0.7, 0x4f2796, FELT, k=1.0)
    def bill(u, v):
        a = 200 + 140 * u
        r = 1 - v * 0.03
        x, y = HX * r * C(a), HY * r * S(a) - v * 12.5 * math.sin(math.pi * u) ** 0.55
        return x, y, 0.2 - 2.6 * v - 0.012 * x * x * (0.35 + 0.65 * v) + 1.2 * math.sin(math.pi * u) * (1 - v) ** 2
    m.sheet(bill, 18, 6, 0.9, 0xffb52e, FELT, rep=(2, 1))
    m.ball((0, 0, 14.8), (1.6, 1.6, 1.0), 0xffb52e, FELT)
    m.base = Matrix.Translation((0, -HY + 1.2, 6.6)) @ Matrix.Rotation(math.radians(-17), 4, 'X')
    m.front([(-4.6, 3.6), (4.6, 3.6), (4.6, -0.6), (0, -5.0), (-4.6, -0.6)], 0.3, 0.9, 0x34e0d0, FELT, r=1.2)
    ban = [(-2.9, 1.1), (-2.6, 0.2), (-1.5, -1.2), (0.2, -1.9), (2.0, -1.4), (3.1, -0.1), (3.3, 0.9), (2.7, 0.8), (1.6, 0.2), (0.2, -0.1), (-1.2, 0.4), (-2.3, 1.4)]
    m.front(ban, -0.5, 0.7, YEL, SPOTS, r=0.2)
    m.base = Matrix()


@model('top_hat', 'Top Hat', 'hat')
def top_hat(m):
    m.shell([(0.98, 0), (0.97, 5), (0.95, 12), (0.99, 19), (1.05, 24.4), (1.03, 25.6), (0.98, 26), (0.6, 26.1), (0, 26.2)], 0x2b2d3a, FELT, seg=28, rep=(4, 1))
    m.shell([(1.6, 1.4), (1.52, 0.1), (1.35, -0.9), (1.15, -0.8), (0.97, 0)], 0x2b2d3a, FELT, seg=32, rep=(4, 1), t=-0.9)
    m.band(1.4, 0.75, 0x40435a, FELT, k=1.6, n=36, seg=6)
    m.shell([(1.0, 0), (1.01, 0.4), (1.0, 5.2), (0.98, 5.6)], 0xc42347, FELT, seg=28, t=0.9)
    m.plate(ell(2.4, 2.4, 16), 1.2, GOLD, METAL, axis='y', x=-HY - 0.4, at=(0, 0, 2.9))
    m.leaf([(0, 0), (1.5, 5), (1.8, 11), (0.4, 15)], [1.2, 3.6, 3.4, 0.5], 0x3fc4b4, FEATHER, ang=0, t=0.4, bow=-0.3, at=(HX * 0.96, 0, 4), nu=4)


@model('chef_hat', "Chef's Hat", 'hat')
def chef_hat(m):
    m.shell([(1.0, -1), (1.02, 0), (1.02, 1.6), (1.02, 3.2), (1.02, 5.2), (1.02, 7), (1.02, 8.4), (0.99, 9)], WHITE, FELT, seg=28, rep=(4, 1), t=1)
    puff = lambda a, r, z: (r * (1 + (0.07 * abs(math.cos(a * 4)) if z > 9.5 else 0) * min(1, r * 1.6)), z)
    m.shell([(0.96, 8.4), (1.12, 10.4), (1.32, 14.5), (1.33, 19), (1.12, 23), (0.7, 24.8), (0.3, 24.4), (0, 24)], WHITE, FELT, seg=48, rep=(4, 1), n=2, wob=puff)
    m.band(0.2, 0.7, 0xe9e6dc, FELT, k=1.03)
    m.band(8.6, 0.7, 0xe9e6dc, FELT, k=1.02)


@model('pirate_hat', 'Pirate Hat', 'hat')
def pirate_hat(m):
    m.shell(domep(15.8, 2.6, 7, -1), 0x2f2a33, LEATHER, seg=24, rep=(4, 1))
    def brim(u, v):
        a = 360 * u
        up = 7 + 9.5 * abs(math.sin(math.radians(a))) ** 1.6
        r = 1.0 + 0.36 * v + 0.42 * v * abs(C(a)) ** 3
        return HX * r * C(a), HY * (1.02 + 0.2 * v) * S(a), -1 + v * up
    m.sheet(brim, 40, 6, 1.0, 0x3a3440, LEATHER, closed=True, rep=(4, 1), inner=0x29252d)
    m.tube([Vector(brim(k / 40, 1)) for k in range(40)], 0.75, GOLD, METAL, seg=6, closed=True, up=(0, 0, 1))
    m.base = Matrix.Translation((0, -HY * 1.16, 7.6)) @ Matrix.Rotation(math.radians(10), 4, 'X')
    m.front(ell(3.5, 3.1, 20, 0, 0.8), 0, 1.0, WHITE, 0, b=0.4)
    m.front([(-2, -1), (2, -1), (1.7, -3.6), (-1.7, -3.6)], 0, 1.0, WHITE, 0, b=0.3, r=0.6)
    for s in (-1, 1):
        m.front(ell(1.0, 1.15, 12, s * 1.45, 0.6), -0.85, 0.4, 0x2f2a33, b=0.1, r=0)
        m.tube([(s * -5.4, -0.2, -5.2), (s * 5.4, -0.2, -1.6)], 0.75, 0xf1ede2, seg=6)
        for d in (-0.75, 0.75):
            m.ball((s * 5.6, -0.2, -1.5 + d), 0.95, 0xf1ede2, seg=8, rings=5)
            m.ball((s * -5.6, -0.2, -5.3 + d), 0.95, 0xf1ede2, seg=8, rings=5)
    m.base = Matrix()
    m.leaf([(0, 0), (4, 7), (10, 11), (16, 10)], [1.5, 5, 5, 0.6], RED, FEATHER, ang=40, t=0.5, bow=0.3, at=(9, 6, 9), nu=4)


@model('party_hat', 'Party Hat', 'hat')
def party_hat(m):
    cl = [PINK, YEL, SKY, 0x9d6bff]
    def fn(u, v):
        r = (1 - v) * 0.98 + 0.03
        return HX * r * C(360 * u), HY * r * S(360 * u), -1 + 31 * v
    m.sheet(fn, 32, 16, 0.8, 0, GLOSS, closed=True, cells=lambda i, j: cl[((i + j * 2) // 4) % 4], inner=WHITE)
    m.fur((0, 0, 31), 3.2, YEL, 0xfff2a0, n=26, L=0.9, fat=0.3)
    for k in range(18):
        a = 20 * k
        m.ball((HX * 1.01 * C(a), HY * 1.01 * S(a), -0.6), 1.7, [WHITE, YEL, PINK][k % 3], FUR, seg=8, rings=6)
    for k in range(9):
        a, v = 40 * k + 20, 0.24 + 0.24 * (k % 3)
        x, y, z = fn(a / 360, v)
        m.ball((x, y, z), 0.9, WHITE, seg=8, rings=5)


@model('viking_helmet', 'Viking Helmet', 'hat')
def viking(m):
    m.shell(domep(16, 2.2, 8, -1), CUFF, HAMMER, seg=28, rep=(4, 1))
    m.shell([(1.03, -1.6), (1.07, -1.2), (1.07, 2.6), (1.03, 3)], WOODC, LEATHER, t=1.2)
    for a in (0, 90):
        q = [(1.04 * (HX if a == 0 else HY) * C(t), 1 + 15.2 * S(t)) for t in range(8, 173, 12)]
        m.tube([(x * C(a), x * S(a), z) for x, z in q], 1.0, GOLD, METAL, seg=8, flat=1.0, up=(0, 0, 1))
    m.ball((0, 0, 16), 1.9, GOLD, METAL)
    for k in range(10):
        a = 36 * k + 18
        m.ball((HX * 1.08 * C(a), HY * 1.08 * S(a), 0.7), 0.95, GOLD, METAL, seg=8, rings=5)
    for s in (-1, 1):
        m.lathe([(0, 0), (4.0, 0), (4.3, 1), (3.9, 2.2), (0, 2.4)], GOLD, METAL, at=(s * 13.2, 0, 6.6), d=(s, 0, 0.35), seg=16)
        P = [(s * 14.6, 0, 7.2), (s * 19.5, 0, 9), (s * 23.5, 0, 13.5), (s * 24.2, 0, 19.5), (s * 22, 0, 25)]
        m.tube(P, [3.4, 3.1, 2.5, 1.6, 0.3], lambda c: mix(0xfff0d2, 0xb98a55, max(0, (c.z - 18) / 7)), WOOD, n=4, seg=12, up=(0, 1, 0))


@model('propeller_cap', 'Propeller Cap', 'hat')
def propeller_cap(m):
    m.shell(domep(15.2, 2.1, 8, -1), 0, FELT, seg=30, rep=(6, 1), cells=lambda i, j: [RED, YEL, BLU, GRN, ORG, SKY][i // 5], inner=0x365b9c)
    m.band(-0.6, 0.85, BLU, FELT)
    def bill(u, v):
        a = 212 + 116 * u
        x, y = HX * C(a), HY * S(a) - v * 6.5 * math.sin(math.pi * u) ** 0.6
        return x, y, -0.4 - 1.6 * v + 1.0 * math.sin(math.pi * u) * v
    m.sheet(bill, 14, 4, 0.9, BLU, FELT)
    m.cyl((0, 0, 14), (0, 0, 18.6), 0.7, SILVER, METAL, seg=10)
    m.ball((0, 0, 14.6), (2.2, 2.2, 1.2), RED, GLOSS)
    for s in (-1, 1):
        def blade(u, v, s=s):
            w = 2.7 * math.sin(math.pi * (0.12 + 0.86 * v)) ** 0.6
            x = (u - 0.5) * 2 * w
            return s * (0.8 + 12 * v), s * x * 0.92, 18.6 + x * 0.42
        m.sheet(blade, 4, 10, 0.55, YEL if s > 0 else RED, GLOSS)
    m.ball((0, 0, 18.8), 1.5, YEL, GLOSS)


@model('cowboy_hat', 'Cowboy Hat', 'hat')
def cowboy(m):
    def crown_(u, v):
        t = math.pi / 2 * v
        r = math.cos(t) ** 0.62
        x, y = HX * 0.99 * r * C(360 * u), HY * r * S(360 * u)
        z = 18.5 * math.sin(t) ** 0.7
        dent = math.exp(-(x / 4.2) ** 2) * 4.0 * max(0, (z - 11) / 7.5) * (1 if y > -9 else 0.6)
        return x * (1 - 0.1 * v), y, z - dent - 0.12 * max(0, y) * v
    m.sheet(crown_, 32, 12, 0.9, 0xa8672f, LEATHER, closed=True, rep=(4, 1))
    def brim(u, v):
        a = 360 * u
        r = 1 + 0.78 * v
        return HX * r * C(a) * (1 - 0.1 * v), HY * r * S(a), 0.2 + 9.5 * v * v * abs(C(a)) ** 2.2 - 3.2 * v * v * abs(S(a)) ** 3 - 1.0 * math.sin(math.pi * v)
    m.sheet(brim, 40, 6, -0.9, 0xa8672f, LEATHER, closed=True, rep=(4, 1))
    m.tube([Vector(brim(k / 40, 1)) for k in range(40)], 0.6, 0x7c4720, LEATHER, seg=6, closed=True, up=(0, 0, 1))
    m.shell([(1.0, 0.4), (1.02, 0.8), (1.0, 3.8), (0.985, 4.2)], 0x5b3218, LEATHER, t=0.8)
    m.front(star(3.2, 1.6), -HY - 0.2, 1.1, GOLD, METAL, r=0.3, at=(0, 0, 2.6))


@model('beanie', 'Bobble Beanie', 'hat')
def beanie(m):
    rib = lambda a, r, z: (r * (1 + 0.018 * math.cos(a * 16)), z)
    m.shell(domep(16.5, 2.3, 10, 1, 1.02), 0, KNIT, seg=48, rep=(6, 1), cells=lambda i, j: [TEAL, TEAL, WHITE, ORG, WHITE, TEAL, TEAL, TEAL, TEAL, TEAL][j], t=0.9)
    m.shell([(1.0, -2.2), (1.09, -1.6), (1.12, 1.4), (1.09, 4.2), (1.0, 4.8)], 0x178a80, KNIT, seg=64, rep=(8, 1), wob=rib, t=1.4)
    m.fur((0, 0, 19), 4.6, WHITE, 0xffffff, n=40, L=0.4)


@model('headphones', 'Headphones', 'hat')
def headphones(m):
    # the cups sit on the ears (x = 19, z = -10)
    q = [(19.6 * C(t), 0.5, -9 + 22.5 * S(t)) for t in range(0, 181, 12)]
    m.tube(q, 1.9, 0x2b2f3d, POLY, seg=10, up=(0, 1, 0), flat=1.9)
    m.tube([(x * 0.965, y, z * 0.965 - 0.2) for x, y, z in q[4:-4]], 1.5, 0xff4f8b, FELT, seg=10, up=(0, 1, 0), flat=2.1)
    for s in (-1, 1):
        at = lambda k: (s * k, 0.5, -10.5)
        m.lathe([(0, 0), (6.4, 0), (7.4, 1), (7.4, 2.6), (6.0, 3.4), (0, 3.4)], 0x3b3f50, LEATHER, at=at(17.6), d=(s, 0, 0), seg=22, squash=(1.15, 1))
        m.lathe([(0, 0), (6.6, 0), (7.0, 0.8), (6.4, 2.8), (4.2, 3.6), (0, 3.7)], 0xff4f8b, GLOSS, at=at(20.6), d=(s, 0, 0), seg=22, squash=(1.12, 1))
        m.ring(at(23.6), 4.3, 0.5, 0x7ff3ff, GLOSS, d=(1, 0, 0), n=22, seg=6)
        m.base = Matrix.Translation(at(24.3)) @ Matrix.Rotation(math.radians(90 * s), 4, 'Z')
        m.front([(-0.7, -1.6), (0.2, -1.6), (0.2, 1.4), (2.0, 0.6), (2.0, 1.6), (0.2, 2.5), (-0.7, 2.5)], 0.3, 0.8, WHITE, r=0.15, b=0.12)
        m.ball((-1.1, -0.1, -1.6), (1.2, 0.45, 0.95), WHITE, seg=10, rings=6)
        m.base = Matrix()


@model('halo', 'Angel Halo', 'hat')
def halo(m):
    m.ring((0, 0, 19), 12.5, 1.7, 0xffd84a, GLOSS, d=(0, -0.16, 1), n=36, seg=12)
    m.ring((0, 0, 19), 12.5, 1.0, 0xfff6c4, GLOSS, d=(0, -0.16, 1), n=36, seg=8, at=(0, 0, 1.0))
    for k in range(6):
        a = 60 * k
        m.plate(star(2.0, 0.6, 4), 0.7, 0xfff4b0, GLOSS, axis='y', b=0.2, r=0.1, at=(17 * C(a), 17 * S(a), 20.5 + 1.8 * (-1) ** k))


@model('devil_horns', 'Devil Horns', 'hat')
def devil_horns(m):
    q = headband()
    m.tube(q, 0.75, 0x33161c, LEATHER, seg=8, up=(0, 1, 0), flat=2)
    for s in (-1, 1):
        P = [(s * 8.2, 0, 6.2), (s * 11.4, 0, 11.2), (s * 15, -0.6, 15), (s * 15.6, -1.4, 20), (s * 12.6, -2, 24.5)]
        m.tube(P, [4.2, 3.7, 2.9, 1.8, 0.25], lambda c: mix(0xd91f2c, 0x3a0f16, max(0, (c.z - 18) / 9)), RIB, n=4, seg=14, up=(0, 1, 0))
        m.lathe([(0, -0.6), (4.8, -0.6), (5.0, 0.4), (4.4, 1.4), (0, 1.6)], 0x5a1220, FELT, at=(s * 8.0, 0, 6.4), d=(s * 0.5, 0, 0.86), seg=16)


@model('bunny_ears', 'Bunny Ears', 'hat')
def bunny_ears(m):
    q = headband()
    m.tube(q, 0.85, PINK, FELT, seg=8, up=(0, 1, 0), flat=2)
    for s in (-1, 1):
        fl = s < 0
        P = [(5.4, 7.2), (7.4, 18), (9.4, 29), (12, 35), (16.8, 36), (20, 31)] if fl else [(5.4, 7.2), (7, 18), (8.6, 29), (9.4, 38), (9, 44)]
        W = [3.2, 5.0, 5.4, 5, 4.4, 0.8] if fl else [3.2, 5.0, 5.4, 4.2, 0.8]
        m.tube([(s * x, 0, z) for x, z in P], W, WHITE, FUR, n=3, seg=12, up=(0, 1, 0), flat=0.42)
        m.tube([(s * x, -1.45 - 0.02 * k, z) for k, (x, z) in enumerate(P)], [w * 0.62 for w in W], 0xffa5c6, FELT, n=3, seg=10, up=(0, 1, 0), flat=0.42)


@model('mohawk', 'Punk Mohawk', 'hat')
def mohawk(m):
    # a row of spikes from the forehead to the back of the head
    n = 11
    for k in range(n):
        t = 8 + 150 * k / (n - 1)
        y, z = -13.2 * C(t), -1 + 11.6 * S(t)
        L = 13.5 + 5.5 * math.sin(math.pi * min(1, (k + 1) / n * 1.05))
        d = Vector((0, -C(t) * 0.92, S(t) + 0.12)).normalized()
        p = Vector((0, y, z))
        for x in (-1, 1):
            q = p + Vector((x * 1.0, 0, 0))
            m.tube([q - d * 1.5, q + d * L * 0.4, q + d * L * 0.78 + Vector((x * 0.6, 0.7, 0)), p + d * L + Vector((x * 0.5, 1.8, 0))],
                   [2.0, 2.3, 1.5, 0.2], lambda c, k=k, d=d, p=p, L=L: mix(0xff2f92, 0x36e0ff, max(0, min(1, ((c - p).dot(d) / L - 0.25) * 1.5))), FUR, n=2, seg=8)
    m.tube([(0, -13.4 * C(t), -1.2 + 11.4 * S(t)) for t in range(0, 171, 12)], 1.7, 0xb01c66, FUR, seg=8, flat=2)


@model('wizard_hat', 'Wizard Hat', 'hat')
def wizard(m):
    ax = smooth([(0, 0, 0, 1.0), (0, 0, 8, 0.82), (0, 1, 17, 0.55), (0, 4, 25, 0.33), (0, 9.5, 30.5, 0.19), (0, 15.5, 31, 0.02)], 4)
    def fn(u, v):
        x, y, z, r = ax[round(v * (len(ax) - 1))]
        w = 1 + 0.035 * math.sin(v * 40)
        tilt = min(1, max(0, v - 0.45) * 2.0)
        cy = HY * r * w * S(360 * u)
        return HX * r * w * C(360 * u), y + cy * (1 - 0.6 * tilt), z + cy * -0.75 * tilt
    m.sheet(fn, 28, len(ax) - 1, 0.9, lambda c: mix(0x3a2fb0, 0x7a49e8, min(1, max(0, c.z / 30))), FELT, closed=True, rep=(4, 1))
    m.shell([(1.68, 0.4), (1.5, -1.2), (1.25, -1.3), (0.98, 0.2)], 0x3a2fb0, FELT, seg=36, rep=(4, 1), t=-0.9, wob=lambda a, r, z: (r, z + (r - 1) * 2.4 * math.sin(3 * a)))
    m.shell([(0.98, 0.4), (1.0, 0.8), (0.95, 3.6), (0.92, 4)], GOLD, METAL, t=0.9)
    for a, z, k, s in ((262, 8.6, 0.83, 2.6), (315, 13.5, 0.7, 1.8), (222, 14.5, 0.68, 2.0), (285, 18.5, 0.53, 1.5), (20, 9, 0.83, 2.2), (160, 9.5, 0.82, 2.4), (90, 10, 0.86, 2.4)):
        p = Vector((HX * k * C(a), HY * k * S(a) + max(0, z - 10) * 0.14, z))
        m.base = Matrix.Translation(p) @ Matrix.Rotation(math.radians(a + 90), 4, 'Z') @ Matrix.Rotation(math.radians(-28), 4, 'X')
        m.front(star(s, s * 0.5), 0.3, 0.9, 0xffe066, GLOSS, r=0.12, b=0.2)
    m.base = Matrix()


@model('jester_hat', 'Jester Hat', 'hat')
def jester(m):
    cl = [PUR, YEL, 0x22b8a0]
    m.shell(domep(11, 2.2, 6, -1), 0, FELT, seg=30, rep=(6, 1), cells=lambda i, j: cl[(i // 10) % 3], inner=0x4b2a86)
    for k, a in enumerate((60, 180, 300)):
        P = [(4, 6), (10, 13.5), (17, 16.5), (23, 13), (25.5, 6)]
        a = {60: 12, 180: 168, 300: 270}[a]
        R = [8.4, 6.8, 4.8, 3.0, 1.4]
        m.tube([(r * C(a), r * S(a), z) for r, z in P], R, cl[k], FELT, n=4, seg=14, up=(-S(a), C(a), 0))
        e = (25.8 * C(a), 25.8 * S(a), 4.2)
        m.ball(e, 2.3, GOLD, METAL, seg=12, rings=8)
        m.ring(e, 2.25, 0.35, 0xd9861c, METAL, d=(0, 0, 1), n=14, seg=6)
        m.ball((e[0], e[1], e[2] - 2.1), 0.6, DARK, seg=6, rings=4)
    m.band(-0.4, 1.2, YEL, FELT)
    for k in range(12):
        a = 30 * k + 15
        m.leaf([(0.2, 0), (1.2, -2.2), (2.0, -4.2)], [6.4, 4, 0.4], cl[k % 2], FELT, ang=a, at=(HX * C(a), HY * S(a), -0.6), t=0.6, nu=2, n=2)


@model('pumpkin_hat', 'Pumpkin Hat', 'hat')
def pumpkin(m):
    m.shell([(0.9, -1.5), (1.12, 0.6), (1.27, 6), (1.2, 12), (0.9, 16.4), (0.5, 17.6), (0.2, 16.8), (0, 16.4)], lambda c: mix(0xe86a12, 0xffa02c, max(0, min(1, c.z / 16))), 0, seg=60, n=2, rep=(4, 1),
            wob=lambda a, r, z: (r * (1 - 0.1 * (0.5 + 0.5 * math.cos(a * 10)) ** 3 * min(1, r * 1.5)), z), inner=0xb8500c)
    m.tube([(0, 0, 15.5), (0.2, 0.3, 19), (1.4, 0.8, 22), (3.8, 1, 23.6)], [2.6, 1.8, 1.5, 1.9], 0x5f8a2e, WOOD, n=3, seg=8)
    m.spiral(2.2, 17.6, 23.5, 2.2, 0.42, 0x6fae38, seg=5, axis_at=(-5.5, -3))
    m.leaf([(0, 0), (4, 1.4), (8, 0.4), (11, -2.4)], [1, 7, 6.4, 0.6], 0x4c9c35, FEATHER, ang=215, at=(-1.4, -1, 17.4), t=0.5, bow=0.25)
    y = -HY * 1.25
    for s in (-1, 1):
        m.front([(s * 2.6, 10), (s * 8.4, 12), (s * 7.2, 7.6)], y + 2.2 , 1.8, 0x3a1a08, r=0.5)
    m.front([(-9, 6.4), (-6, 4.6), (-3.4, 5.4), (-2, 3.8), (0, 5), (2, 3.8), (3.4, 5.4), (6, 4.6), (9, 6.4), (5.5, 2.6), (0, 1.4), (-5.5, 2.6)], y + 2.0, 1.8, 0x3a1a08, r=0.25)


@model('astronaut_helmet', 'Astronaut Helmet', 'hat')
def astronaut(m):
    # the head (ears and mouth too) is in the middle of it, the ring rests on the shoulders
    cy, cz, RX, RY, RZ = -4.0, -8.5, 25.0, 27.0, 25.0
    at = lambda a, t, k=1.0: Vector((RX * k * C(t) * C(a), cy + RY * k * C(t) * S(a), cz + RZ * k * S(t)))
    AW, TW, T0 = 58, 38, -4                       # the opening: half width, half height, middle (degrees)
    m.sheet(lambda u, v: at(360 * u, -46 + 136 * v), 48, 24, 1.2, WHITE, POLY, closed=True, rep=(4, 2), inner=0xb9c4d2,
            keep=lambda u, v: ((360 * u - 270) / AW) ** 2 + ((-46 + 136 * v - T0) / TW) ** 2 > 1.0)
    rim = lambda f, k=1.0, e=1.0: at(270 + AW * e * C(f), T0 + TW * e * S(f), k)
    m.tube([tuple(rim(9 * k, 1.0, 1.02)) for k in range(40)], 2.3, 0x8797a8, METAL, seg=8, closed=True, up=(0, -1, 0))
    # the gold visor is pushed up and lies round the top of the opening
    m.sheet(lambda u, v: rim(12 + 156 * u, 1.045, 1.12 + 0.46 * v * math.sin(math.pi * (0.06 + 0.88 * u)) ** 0.7), 26, 6, 0.9, lambda q: mix(0xff9d1c, 0xffe27a, max(0, min(1, (q.z - 4) / 12))), GLOSS)
    for s in (-1, 1):
        p = (s * (RX - 0.2), cy + 5, cz)
        m.lathe([(0, 0), (5.4, 0), (5.6, 0.8), (4.8, 2.2), (0, 2.4)], ORG, POLY, at=p, d=(s, 0.18, 0), seg=20)
        m.lathe([(0, 0), (3, 0), (3, 1.2), (0, 1.4)], WHITE, METAL, at=(p[0] + s * 2.1, p[1] + 0.4, p[2]), d=(s, 0.18, 0), seg=16)
    a = at(12, 34)
    m.cyl(tuple(a), (a.x + 1.5, a.y + 1, a.z + 15), 0.5, SILVER, METAL, seg=8)
    m.ball((a.x + 1.5, a.y + 1, a.z + 15.6), 1.3, RED, GLOSS)
    ring = [(17.2, 0), (19.6, 0.4), (20.0, 2.2), (19.0, 3.6), (17.2, 3.8), (16.6, 2), (17.2, 0)]
    m.lathe(ring, 0x8797a8, METAL, at=(0, cy, -28.6), seg=36, squash=(1, 1.06))
    m.tube([(19.9 * C(10 * k), cy + 21.1 * S(10 * k), -27.2) for k in range(36)], 0.6, ORG, POLY, seg=6, closed=True, up=(0, 0, 1))


@model('traffic_cone', 'Traffic Cone', 'hat')
def cone(m):
    q = [(1.0, 0.6), (0.8, 8), (0.62, 15), (0.42, 23), (0.27, 29), (0.2, 31), (0.12, 31.4), (0, 31.3)]
    m.shell(q, 0, WORN, seg=28, rep=(4, 1), cells=lambda i, j: WHITE if j in (1, 3) else 0xff6a1a, t=1, inner=0xc24a0c)
    m.plate([(-19.5, -19.5), (19.5, -19.5), (19.5, 19.5), (-19.5, 19.5)], 1.7, 0xff6a1a, WORN, axis='z', x=0.2, r=5, b=0.6)
    m.lathe([(HX + 1.4, 0.8), (HX + 1.2, 2.2), (HX - 0.6, 2.8)], 0xe2540d, WORN, seg=28)


@model('mushroom_cap', 'Mushroom Cap', 'hat')
def mushroom(m):
    f = lambda t: (1.55 * math.cos(math.radians(t)) ** 0.85, 1 + 17.5 * math.sin(math.radians(t)) ** 0.9)
    P = [f(t) for t in range(0, 90, 10)] + [(0, 18.5)]
    m.shell([(1.0, 0.2), (1.3, -0.8), (1.5, -0.3)] + P, lambda c: mix(0xc9202a, 0xf24638, max(0, min(1, c.z / 16))), 0, seg=36, rep=(4, 1), inner=0xffe9c9)
    m.shell([(1.49, -0.45), (1.3, -1.0), (1.0, 0.0), (0.95, 1.5)], 0xffe6c0, RIB, seg=36, rep=(6, 1), t=-0.5)
    for a, t, s in ((270, 28, 4.2), (330, 14, 3.0), (212, 16, 3.2), (300, 52, 3.0), (232, 54, 3.4), (30, 34, 4.2), (90, 20, 3.8), (150, 36, 4.0), (90, 62, 3.6), (0, 78, 3.2)):
        r, z = f(t)
        p = Vector((HX * r * C(a), HY * r * S(a), z))
        n = Vector((C(a) * C(t), S(a) * C(t), S(t) * 1.2)).normalized()
        m.lathe([(0, -1), (s, -0.8), (s * 0.94, 0.25), (s * 0.6, 0.6), (0, 0.7)], 0xfff8ea, 0, at=tuple(p), d=tuple(n), seg=14)


@model('shark_hat', 'Shark Hat', 'hat')
def shark(m):
    # the shark bites the head: upper jaw with teeth over the eyes
    top, low = 0x4f86b8, 0xeaf4fb
    def fn(u, v):
        t = math.pi / 2 * v
        a = 360 * u
        r = math.cos(t) ** 0.8
        nose = 1 + 0.5 * max(0, -S(a)) ** 3 * (1 - v) ** 0.6
        return HX * 1.13 * r * C(a), HY * 1.1 * r * S(a) * nose, -2 + 19 * math.sin(t) ** 0.85 + 2.5 * max(0, -S(a)) ** 2 * (1 - v)
    m.sheet(fn, 36, 10, 1.0, lambda c: mix(low, top, max(0, min(1, (c.z - 0.6) / 2.4))), 0, closed=True, rep=(4, 1), inner=0xd8566a)
    n = 17
    for k in range(n):
        u = 0.5 + 0.5 * (k + 0.5) / n
        p = Vector(fn(u, 0)) * 0.965
        m.lathe([(0, 1), (1.7, 1), (1.45, -0.6), (0.25, -4.4), (0, -4.6)], WHITE, GLOSS, at=(p.x, p.y, p.z + 0.7), seg=8)
    m.plate([(-5, 14), (6.5, 12), (9, 13), (10.5, 27.5), (8.5, 28), (2, 24)], 2.2, top, 0, b=0.9, r=1.4)
    for s in (-1, 1):
        m.eye((s * 11.2, -13.5, 7), 2.5, (s * 0.6, -0.8, 0.1))
        for k in range(3):
            m.box((s * 16.6, -1 + 2.6 * k, 4.6), (0.6, 0.8, 5), 0x31597f, r=0.3, b=0.2, rot=(-14, 0, 0))
    m.tube([(0, 14, 5), (0, 21, 4), (0, 27, 7)], [5.5, 3, 1.4], top, 0, n=3, seg=12, flat=0.7)
    m.plate([(25, 6), (33, 16), (31, 7), (31.5, 0), (28, 3)], 1.8, top, 0, b=0.7, r=1)


@model('frog_hat', 'Frog Hat', 'hat')
def frog(m):
    g, d = 0x5cc944, 0x3a9b30
    m.shell(domep(15.8, 2.4, 9, -2, 1.05), lambda c: mix(d, g, max(0, min(1, (c.z + 2) / 9))), FELT, seg=30, rep=(5, 1), t=1.2, inner=0xc9efb0)
    for s in (-1, 1):
        m.ball((s * 8.4, -6.2, 13.6), 5.4, g, FELT, seg=16, rings=10)
        m.eye((s * 8.8, -8.4, 14.6), 4.2, (s * 0.12, -1, 0.05), p=0.52)
        m.ball((s * 11.6, -11.4, 3.4), (2.0, 1.1, 1.4), 0xff9db0, FELT, seg=10, rings=6)
    P = [(16.1 * C(a), 15.9 * S(a), 3.4 + 3.2 * ((a - 270) / 42) ** 2) for a in range(228, 313, 7)]
    m.tube(P, 0.55, 0x246b20, seg=6, up=(0, 0, 1))


@model('flower_crown', 'Flower Crown', 'hat')
def flower_crown(m):
    for ph in (0, 1, 2):
        m.band(0, 0.75, [0x6f8f3a, 0x8a6236, 0x55802f][ph], WOOD, k=1.02, n=36, seg=6, wob=lambda a, ph=ph: 1.1 * math.sin(6 * a + ph * 2.1))
    cl = [(0xff6fa5, YEL), (WHITE, YEL), (0xffb52e, 0x8a4a1c), (0x9d7bff, 0xffe98a), (0xff5a4d, 0xffe08a), (0x6fc6ff, WHITE)]
    for k in range(12):
        a = 30 * k + 90
        R = [4.6, 3.5, 4.0][k % 3] * (1.12 if k == 6 else 1)
        o = Vector((C(a), S(a), 0))
        p = Vector((HX * 1.07 * C(a), HY * 1.07 * S(a), 0.9 * (-1) ** k + 0.5))
        m.petals(tuple(p + o * 0.4), R, *cl[k % 6], n=5 + k % 2, d=(o.x, o.y, 0.35))
        b = a + 15
        for up in (1, -1):
            m.leaf([(0, 0), (1.8, 1.6 * up), (2.4, 5.0 * up)], [0.8, 3.2, 0.3], 0x4ea63a, FEATHER, ang=b, at=(HX * 1.04 * C(b), HY * 1.04 * S(b), 0), t=0.35, nu=2, n=3)


@model('unicorn_horn', 'Unicorn Horn', 'hat')
def unicorn(m):
    # a band that runs over the forehead: horn, ears and flowers all sit on it
    tilt, c = 26, Vector((0, 0, -8))
    q = headband(tilt, 10)
    m.tube(q, 0.85, 0xc9a2ff, FELT, seg=8, up=(0, 1, 0), flat=2)
    k = math.radians(tilt)
    on = lambda t, r=16.7: c + Vector((r * S(t), -r * C(t) * math.sin(k), r * C(t) * math.cos(k)))        # t degrees from the top
    d = (on(0) - c).normalized()
    base, tip = on(0, 15.6), on(0, 43)
    m.lathe([(0, 0), (4.9, 0), (4.6, 1.0), (3.4, 1.6), (0, 1.7)], 0xc9a2ff, FELT, at=tuple(on(0, 16.2)), d=tuple(d), seg=18)
    pal = [0xffd9f0, 0xffb7dd]
    P = [base.lerp(tip, i / 26) for i in range(27)]
    a = d.orthogonal().normalized()
    b = d.cross(a)
    for h in range(2):                            # two strands twisted round each other
        m.tube([p + (a * math.cos(i * 0.72 + h * math.pi) + b * math.sin(i * 0.72 + h * math.pi)) * 1.8 * (1 - i / 27) for i, p in enumerate(P)],
               [2.7 * (1 - i / 27.5) + 0.12 for i in range(27)], lambda c, h=h: mix(pal[h], [0xffcf5a, 0xfff0b8][h], max(0, min(1, (c.z - 12) / 18))), GLOSS, seg=8)
    for s in (-1, 1):
        P = [on(s * 36, 16.2), on(s * 37, 20.5), on(s * 36, 25), on(s * 32, 29.4)]
        W = [2.6, 3.6, 2.6, 0.3]
        m.tube([tuple(p) for p in P], W, WHITE, FUR, n=3, seg=10, up=(0, 1, 0), flat=0.45)
        m.tube([(p.x, p.y - 1.1, p.z) for p in P], [w * 0.6 for w in W], 0xffa5cf, FELT, n=3, seg=8, up=(0, 1, 0), flat=0.4)
    for t, col in ((-23, 0xff8fc2), (-13.5, 0xb58cff), (13.5, 0x8fdcff), (23, 0xffe07a)):
        p = on(t, 17.4)
        m.petals(tuple(p), 2.7, col, WHITE, d=tuple((p - c).normalized() + Vector((0, -0.25, 0))))


@model('graduation_cap', 'Graduation Cap', 'hat')
def grad(m):
    k = 0x2b3050
    m.shell([(1.0, -1.4), (1.02, 0), (1.0, 9), (0.95, 13.5)], k, FELT, seg=28, rep=(4, 1), t=1)
    m.plate([(0, -24.5), (24.5, 0), (0, 24.5), (-24.5, 0)], 1.5, k, FELT, axis='z', x=15, r=1.2, b=0.5)
    m.lathe([(0, 0), (1.7, 0), (1.6, 0.9), (0, 1.1)], GOLD, METAL, at=(0, 0, 15.7), seg=14)
    m.tube([(0, 0, 16.4), (8, -4, 16.2), (15.6, -7.6, 16.2), (17.2, -8.4, 14.6), (17.4, -8.4, 7)], 0.5, GOLD, FELT, seg=6, n=4)
    m.ball((17.4, -8.4, 6.6), 1.3, GOLD, FELT)
    m.lathe([(0, 0), (1.0, 0), (1.9, -7), (1.6, -7.6), (0, -7.4)], 0xffd76a, FUR, at=(17.4, -8.4, 5.9), seg=12, lobe=(8, 0.1))
    m.band(-1, 0.6, GOLD, METAL, k=1.02)


@model('hard_hat', 'Builder Helmet', 'hat')
def hard_hat(m):
    m.shell(domep(16.6, 2.35, 9, 0, 1.03), YEL, WORN, seg=30, rep=(4, 1), t=1, inner=0xe0a81c)
    m.shell([(1.03, 0.6), (1.2, 0), (1.24, -0.6), (1.2, -1.0), (1.02, -0.4)], YEL, WORN, seg=36, t=0.6,
            wob=lambda a, r, z: (r + (0.32 * max(0, -math.sin(a)) ** 2.5 if r > 1.1 else 0), z - (1.0 * max(0, -math.sin(a)) ** 2 if r > 1.1 else 0)))
    for x, w in ((0, 1.5), (-6, 0.9), (6, 0.9)):
        P = []
        for t in range(12, 169, 12):
            y = -HY * 1.03 * C(t) ** 1 * math.sqrt(max(0, 1 - (x / 15.3) ** 2))
            P.append((x * (0.8 + 0.2 * abs(C(t))), y, 16.6 * math.sqrt(1 - (x / 15.3) ** 2 * 0.8) * S(t) ** 0.85))
        m.tube(P, w, 0xffdf6a, WORN, seg=8, flat=1.4)
    m.box((0, -HY - 0.8, 7), (6.6, 3.4, 5.4), DARK, POLY, r=1.2, b=0.6, rot=(-8, 0, 0))
    m.lathe([(0, 0), (2.3, 0), (2.5, 0.8), (2.1, 1.3), (1.9, 1.0), (0, 0.8)], SILVER, METAL, at=(0, -HY - 2.2, 7), d=(0, -1, -0.12), seg=18)
    m.ball((0, -HY - 2.9, 6.9), (1.8, 0.8, 1.8), 0xfff6c0, GLOSS)


@model('afro', 'Disco Afro', 'hat')
def afro(m):
    # big curls all over a wig, with a comb in it
    col = lambda c: mix(0x3a2018, 0x7a4630, max(0, min(1, (c.z + 6) / 32)))
    m.shell(domep(20, 2.1, 7, -1, 1.12), 0x3a2018, FUR, seg=22, t=1.5)
    n = 74
    for i in range(n):
        z = 1 - 1.28 * (i + 0.5) / n
        a = i * 137.508
        q = math.sqrt(1 - z * z)
        p = (20.5 * q * C(a), 1.5 + 19.5 * q * S(a), 4 + 20 * z)
        if p[1] < -12.5 and p[2] < 1.5:
            continue
        s = 4.9 + 0.8 * math.sin(i * 2.3)
        m.ball(p, (s, s, s * 0.92), col, FUR, seg=8, rings=5)
    m.box((13, -12.5, 19), (8.4, 1.1, 3), 0xff5a8a, GLOSS, r=0.9, b=0.35, rot=(0, 34, 20))
    for k in range(6):
        t = (k - 2.5) * 1.35
        m.box((13 + t * C(34) * 0.94 - 2.0, -12.5 + t * 0.28, 19 - t * S(34) - 3.0), (0.75, 0.75, 5), 0xff5a8a, GLOSS, r=0.2, b=0.15, rot=(0, 34, 20))


@model('knight_helmet', 'Knight Helmet', 'hat')
def knight(m):
    c = CUFF
    def fn(u, v):
        t = -40 + 130 * v
        r = 19.6 * max(0, C(t)) ** 0.75
        a = 360 * u
        keel = 1 + 0.12 * max(0, -S(a)) ** 6
        return r * C(a), -1.5 + r * 1.02 * S(a) * keel, -7 + 25 * (S(t) if t > 0 else 0.95 * S(t) * 1.15)
    def open_(u, v):
        a, t = 360 * u - 270, -40 + 130 * v
        return not (abs(a) < 62 and -40 <= t < 16)
    m.sheet(fn, 44, 22, 1.2, c, HAMMER, closed=True, keep=open_, rep=(4, 2), inner=0x55606e)
    # visor pushed up on the forehead, with slits
    def visor(u, v):
        a, k = 205 + 130 * u, 1.09
        t = 14 + 40 * v
        r = 19.6 * C(t) ** 0.75 * k
        return r * C(a), -1.5 + r * 1.02 * S(a) * (1 + (0.3 * (1 - abs(2 * u - 1)) ** 1.5) * math.sin(math.pi * (0.15 + 0.7 * v))), -7 + 25 * k * S(t)
    m.sheet(visor, 26, 12, 1.0, 0xb9c8d6, HAMMER, keep=lambda u, v: not (0.3 < v < 0.42 and 0.12 < u < 0.88 and not 0.46 < u < 0.54) and not (0.62 < v < 0.8 and (int(u * 26) % 3 == 1) and 0.2 < u < 0.8), rep=(2, 1))
    for s in (-1, 1):
        m.lathe([(0, 0), (2.6, 0), (2.7, 0.8), (1.8, 1.8), (0, 2)], GOLD, METAL, at=(s * 19.6, -4, 0.5), d=(s, 0, 0), seg=14)
    m.tube([(0, -1.5 - 20.6 * C(t), -7 + 25.6 * S(t)) for t in range(62, 171, 9)], 1.0, GOLD, METAL, seg=8, flat=1)
    for k in range(5):
        m.leaf([(0, 0), (4, 6 - k * 0.4), (12, 7 - k), (19, 0.5 - k * 2.2), (22, -9 - k)], [3, 7, 8, 6, 0.8], mix(0xe2263a, 0xff6a4a, k / 5), FEATHER, ang=90 + (k - 2) * 13, at=((k - 2) * 1.0, 1, 17.6), t=0.8, bow=0.4, nu=4)
    m.ball((0, 1, 18), 2.4, GOLD, METAL)


@model('sombrero', 'Sombrero', 'hat')
def sombrero(m):
    m.shell([(1.0, 0), (0.94, 6), (0.78, 13), (0.52, 19.4), (0.28, 21.6), (0, 22)], 0xe9b75c, STRAW, seg=32, rep=(4, 1), n=2)
    m.shell([(2.45, 6.6), (2.36, 4.4), (2.1, 1.4), (1.7, -0.4), (1.3, -0.9), (1.0, 0.2)], 0xe9b75c, STRAW, seg=48, rep=(8, 1), t=-1.0)
    m.band(6.5, 1.0, RED, FELT, k=2.45, n=48, seg=6)
    m.shell([(1.0, 0.6), (1.01, 1.0), (0.985, 4.6), (0.96, 5)], 0xd6293a, FELT, t=0.9, seg=32)
    for k in range(20):
        a = 18 * k
        m.box((HX * 1.03 * C(a), HY * 1.03 * S(a), 2.8), (1.0, 2.7, 2.7), [YEL, 0x2fb5a0][k % 2], FELT, r=0.3, b=0.25, rot=(45, 0, a))
        m.ball((HX * 2.5 * C(a), HY * 2.5 * S(a), 5.0), 1.5, [YEL, 0x2fb5a0, WHITE][k % 3], FUR, seg=8, rings=5)


@model('duck_hat', 'Rubber Duck Hat', 'hat')
def duck(m):
    y = 0xffd21f
    m.loft([(-1, 0, 15.4, 15.4), (3, 0.5, 18, 17), (8, 1, 18, 16.6), (12.5, 1.4, 14.5, 13), (15.5, 1, 8, 7.5), (16.4, 1, 1, 1)], y, 0, seg=24, n=2)
    m.tube([(0, 14, 8), (0, 19.5, 11), (0, 22.5, 15.5)], [7, 4.4, 1.0], y, 0, n=3, seg=12)
    m.ball((0, -5.5, 21.5), 9.6, y, 0, seg=20, rings=14)
    m.loft([(-1.5, 0, 3, 4.2), (0, 0, 4.2, 5.4), (1.2, 0.5, 3.2, 4.4)], 0xff8a1c, GLOSS, seg=16, n=2, at=(0, -16.4, 19.4), rot=(-8, 0, 0))
    m.loft([(-0.9, 0.6, 2.6, 3.4), (0, 0.4, 3.2, 4.2), (0.8, 0.8, 2.4, 3.2)], 0xe86e12, GLOSS, seg=14, n=2, at=(0, -15.8, 17.6), rot=(14, 0, 0))
    for s in (-1, 1):
        m.ball((s * 4.2, -13.0, 24.4), (1.7, 1.3, 2.1), BLACK, GLOSS, seg=10, rings=7)
        m.ball((s * 3.8, -14.2, 25.2), 0.6, WHITE, seg=6, rings=4)
        m.ball((s * 15.6, 3, 8), (3.2, 8.2, 5.2), 0xffc010, FEATHER, seg=12, rings=8)
    m.ball((0, -4, 31), (1.6, 2.6, 1.8), y, seg=8, rings=5)
