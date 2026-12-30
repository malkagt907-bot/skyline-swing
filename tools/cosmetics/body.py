# Badges, neck, back, shoulder, waist, tail and wrist things. Where (0,0,0) is: PLACES in ckit.py.
from ckit import *

C, S = lambda a: math.cos(math.radians(a)), lambda a: math.sin(math.radians(a))

# ---- badges: back lies on the shirt at y = 0, they look to -Y ------------------------------------------------


@model('banana_badge', 'Banana Badge', 'badge')
def banana_badge(m):
    m.pin(ell(5.6, 5.6, 28), GOLD, 0x27b3a6, r=0)
    b = [(-3.6, 2.4), (-3.4, 0.4), (-1.9, -1.9), (0.4, -3.0), (2.6, -2.4), (4.0, -0.6), (4.2, 0.6), (3.5, 0.5), (2.0, -0.5), (0.3, -0.7), (-1.4, 0.2), (-2.6, 1.8), (-2.9, 2.9)]
    m.front(b, -1.4, 1.0, BAN, SPOTS, r=0.4, b=0.4)
    m.front([(-3.7, 2.2), (-2.8, 2.7), (-2.7, 3.7), (-3.5, 3.6)], -1.5, 0.8, 0x6b4a1e, r=0.15, b=0.15)


@model('star_badge', 'Star Badge', 'badge')
def star_badge(m):
    m.pin(star(6.8, 3.4), GOLD, 0xffdf3f, r=0.8, w=0.9)
    m.front(star(3.0, 1.5), -1.4, 0.7, 0xfff7c9, GLOSS, r=0.3)


@model('heart_badge', 'Heart Badge', 'badge')
def heart_badge(m):
    m.pin(heart(5.8), SILVER, 0xff2e55, r=0, w=0.8)
    m.tube([(-3.6, -1.75, 1.6), (-3.2, -1.8, 3.0), (-2.1, -1.75, 3.5)], 0.42, 0xffd3da, GLOSS, seg=6, n=3)


@model('bolt_badge', 'Lightning Badge', 'badge')
def bolt_badge(m):
    m.pin(ell(5.6, 5.6, 28), 0x8fa1b4, 0x2b3a7a, r=0)
    m.front([(1.4, 5.8), (-3.2, -0.6), (-0.5, -0.6), (-1.7, -6.2), (3.4, 1.4), (0.6, 1.4), (3.0, 5.8)], -1.3, 1.2, 0xffd92e, GLOSS, r=0.25, b=0.35)


@model('smiley_badge', 'Smiley Badge', 'badge')
def smiley_badge(m):
    m.lathe([(0, 0), (5.4, 0), (5.7, 0.4), (5.4, 1.1), (3.8, 1.8), (0, 2.2)], 0xffd92e, GLOSS, d=(0, -1, 0), seg=28)
    for s in (-1, 1):
        m.ball((s * 1.8, -1.95, 1.4), (0.75, 0.5, 1.15), BLACK, GLOSS, seg=10, rings=6)
    m.tube([(3.4 * C(a), -1.75 - 0.25 * abs(S(a)), 0.2 + 3.3 * S(a)) for a in range(200, 341, 14)], 0.45, BLACK, seg=6, up=(0, 1, 0))
    for s in (-1, 1):
        m.ball((s * 3.7, -1.5, -0.6), (0.9, 0.35, 0.7), 0xff9a5a, seg=8, rings=5)


@model('crown_badge', 'Royal Badge', 'badge')
def crown_badge(m):
    m.pin([(-5.4, -5.4), (5.4, -5.4), (5.8, 3.2), (0, 6.6), (-5.8, 3.2)], GOLD, 0x7a35c9, r=1.6)
    m.front([(-3.6, -2.6), (3.6, -2.6), (4.1, 2.4), (1.9, 0.4), (0, 3.6), (-1.9, 0.4), (-4.1, 2.4)], -1.4, 1.0, 0xffd34a, METAL, r=0.25, b=0.3)
    for x, z in ((-4.0, 2.7), (0, 3.9), (4.0, 2.7)):
        m.ball((x, -1.9, z), 0.7, 0xfff0b0, METAL, seg=8, rings=5)
    for x, c in ((-1.9, RED), (0, 0x39d0ff), (1.9, RED)):
        m.ball((x, -2.4, -1.5), 0.6, c, GLOSS, seg=8, rings=5)


@model('paw_badge', 'Monkey Paw Badge', 'badge')
def paw_badge(m):
    m.pin(ell(5.6, 5.6, 28), 0x8a5a38, 0xffb04a, r=0)
    m.ball((0, -1.6, -1.4), (2.6, 0.8, 2.1), 0x5a3524, 0, seg=14, rings=8)
    for x, z in ((-3.1, 0.8), (-1.2, 2.5), (1.2, 2.5), (3.1, 0.8)):
        m.ball((x, -1.6, z), (0.95, 0.7, 1.25), 0x5a3524, 0, seg=10, rings=6)


@model('moon_badge', 'Moon Badge', 'badge')
def moon_badge(m):
    m.pin(ell(5.6, 5.6, 28), SILVER, lambda c: mix(0x1c2462, 0x5a3fb0, max(0, min(1, (c.z + 5) / 10))), r=0)
    out = [(3.7 * C(a) - 0.4, 3.7 * S(a)) for a in range(60, 301, 20)]
    inn = [(3.1 * C(a) + 1.25, 3.1 * S(a)) for a in range(276, 83, -24)]
    m.front(out + inn, -1.4, 1.0, 0xffeeb0, HAMMER, r=0.15, b=0.35)
    for x, z, s in ((2.4, 2.2, 1.2), (3.4, -1.0, 0.9), (1.4, -0.4, 0.8)):
        m.front(star(s, s * 0.45, 4), -1.4, 0.6, WHITE, GLOSS, r=0.08, b=0.12, at=(x, 0, z))


@model('sheriff_badge', 'Sheriff Badge', 'badge')
def sheriff_badge(m):
    m.front(star(6.6, 3.9, 6), 0, 1.3, 0xffc13a, METAL, r=0.6, b=0.4)
    for k in range(6):
        a = 90 + 60 * k
        m.ball((6.6 * C(a), -0.7, 6.6 * S(a)), 0.95, 0xffdf86, METAL, seg=10, rings=6)
    m.ring((0, -1.3, 0), 3.0, 0.35, 0xffe7a2, METAL, d=(0, 1, 0), n=22, seg=6)
    m.front(ell(2.7, 2.7, 20), -1.1, 0.5, 0x9a5f1c, METAL, r=0)
    m.front(star(2.2, 1.0), -1.4, 0.6, 0xffe08a, METAL, r=0.15, b=0.15)


@model('flame_badge', 'Fire Badge', 'badge')
def flame_badge(m):
    f = [(0.4, 7.2), (-0.6, 4.2), (-2.6, 2.6), (-3.2, 4.2), (-5.0, 0.6), (-4.8, -2.8), (-2.6, -5.4), (0, -6.0), (2.8, -5.4), (4.8, -2.8), (5.0, 0.4), (3.8, 3.0), (3.0, 1.6), (2.4, 4.4)]
    m.front(f, 0, 1.2, 0xe5341e, GLOSS, r=0.7, b=0.4)
    m.front(move(f, 0, -0.9, 0.7), -1.0, 0.8, 0xff8f1f, GLOSS, r=0.5, b=0.3)
    m.front(move(f, 0, -2.1, 0.4), -1.6, 0.7, 0xffe24a, GLOSS, r=0.3, b=0.25)


@model('winner_rosette', 'Winner Rosette', 'badge')
def rosette(m):
    for s in (-1, 1):
        m.front([(s * 0.2, -2), (s * 4.0, -2), (s * 5.4, -12.5), (s * 3.2, -11.2), (s * 1.7, -13)], -0.1 - 0.3 * (s > 0), 0.6, 0xd42a35, FELT, r=0.2, b=0.15)
    def pleat(u, v):
        a = 360 * u
        r = 3.2 + 3.5 * v
        return r * C(a), -0.9 - 0.55 * math.cos(math.radians(a * 14)) * v, r * S(a)
    m.sheet(pleat, 84, 3, 0.5, lambda c: mix(0xe8323a, 0xff7d78, 0.5 - c.y - 0.9), FELT, closed=True)
    m.lathe([(0, 0), (4.1, 0), (4.3, 0.4), (4.0, 1.0), (3.4, 1.0), (3.3, 0.8), (0, 0.8)], GOLD, METAL, at=(0, -1.0, 0), d=(0, -1, 0), seg=24)
    m.front([(-1.5, 1.2), (0.0, 2.4), (0.95, 2.4), (0.95, -1.5), (1.7, -1.5), (1.7, -2.4), (-1.5, -2.4), (-1.5, -1.5), (-0.5, -1.5), (-0.5, 0.9), (-1.0, 0.5)], -1.7, 0.8, 0x9c4f10, PLAIN, r=0.12, b=0.15)


@model('diamond_badge', 'Diamond Badge', 'badge')
def diamond_badge(m):
    t, w, h = [(-3.6, 3.8), (-1.2, 3.8), (1.2, 3.8), (3.6, 3.8)], [(-6.0, 0.8), (-2.2, 0.8), (2.2, 0.8), (6.0, 0.8)], (0, -6.4)
    y = lambda p, d: (p[0], d, p[1])
    V = [y(p, -0.9) for p in t] + [y(w[0], -0.9), y(w[1], -2.6), y(w[2], -2.6), y(w[3], -0.9), y(h, -0.9)] + [y(p, 0) for p in (t[0], t[3], w[3], h, w[0])]
    F = [[0, 4, 5], [0, 5, 1], [1, 5, 6, 2], [2, 6, 3], [3, 6, 7], [4, 8, 5], [5, 8, 6], [6, 8, 7], [0, 1, 2, 3, 10, 9], [3, 7, 11, 10], [7, 8, 12, 11], [8, 4, 13, 12], [4, 0, 9, 13], [9, 10, 11, 12, 13]]
    K = [0xa9f3ff, 0xe9fdff, 0x8be9ff, 0xc9f8ff, 0x5fcdf5, 0x4fc3f0, 0x86e4ff, 0x35a4dd, 0xd2faff, 0x57bfe6, 0x2f97cf, 0x57bfe6, 0xb8f4ff, 0x2f97cf]
    m._add(V, F, K, 0, sharp=5, shade=False)
    for x, z, s in ((4.9, 4.6, 1.9), (-5.4, -2.6, 1.3)):
        m.front(star(s, s * 0.3, 4), -1.5, 0.5, WHITE, GLOSS, r=0.05, b=0.1, at=(x, 0, z))


# ---- neck: (0,0,0) = middle of the neck. Chest in front: y = -18.5, at z = -10 ------------------------------


@model('scarf', 'Striped Scarf', 'neck')
def scarf(m):
    st = lambda c: [0xe23b3b, 0xfff1d6][int((math.degrees(math.atan2(c.y, c.x)) + 360) // 24) % 2]
    m.tube(neck_loop(53.5, 2.2), 4.0, st, KNIT, seg=12, closed=True, up=(0, 0, 1), flat=0.95, size=30)
    m.tube([p + Vector((0, 0, 3.4)) for p in neck_loop(53.8, 0.6)], 3.0, st, KNIT, seg=10, closed=True, up=(0, 0, 1), size=30)
    m.ball((6.5, -19.2, -4), (4.4, 3.4, 4.2), 0xe23b3b, KNIT, seg=14, rings=9)
    for x, y, L, t in ((8.5, -20.0, 27, 7), (4.0, -20.6, 20, -5)):
        z0 = -5
        sl = lambda c, L=L: [0xe23b3b, 0xfff1d6][int((c.z + 0.02) // 4.5) % 2]
        def tail(u, v, x=x, y=y, L=L, t=t):
            return x + (0.5 - u) * 7.2 + t * 0.5 * v * v, y - 0.8 * math.sin(math.pi * u) + 1.1 * math.sin(v * 3), z0 - L * v
        m.sheet(lambda u, v, f=tail: f(1 - u, v), 6, 12, 1.7, 0, KNIT, cells=lambda i, j: [0xe23b3b, 0xfff1d6][(j // 2) % 2])
        for k in range(5):
            p = Vector(tail((k + 0.5) / 5, 1))
            m.tube([p + Vector((0, 0.8, 0.4)), p + Vector((0.1, 0.8, -3.4))], [0.75, 0.55], 0xe23b3b, FUR, seg=6)


@model('bow_tie', 'Bow Tie', 'neck')
def bow_tie(m):
    m.tube(neck_loop(50.5, 0.5), 0.9, 0x9d1430, FELT, seg=8, closed=True, up=(0, 0, 1), flat=1.8)
    for s in (-1, 1):
        def wing(u, v, s=s):
            a = 360 * u
            w = 1 - (1 - v) ** 1.5 * 0.72
            fold = 1 + 0.1 * math.cos(math.radians(3 * a))
            return s * (0.8 + 10.4 * v), -19.0 - 2.1 * S(a) * w * (1.05 - 0.35 * v), -6 + 5.6 * C(a) * w * fold
        old = m.base
        m.base = Matrix.Translation((s * 0.6, -19.6, -6)) @ Matrix.Rotation(math.radians(90 * s), 4, 'Y') @ Matrix.Rotation(math.radians(0), 4, 'Z')
        m.loft([(0, 0, 1.6, 1.8), (3, 0, 2.4, 3.2), (7, 0, 2.6, 5.0), (10.4, 0, 2.0, 5.8), (11.4, 0, 1.0, 5.0)], 0xd81f45, FELT, seg=16, n=3)
        for x, z in ((2.2, 4.6), (-1.6, 6.8), (2.4, 8.8), (-3.8, 9.4), (0, 3.2)):
            for f in (-1, 1):
                m.ball((x, f * 2.35 if z < 9 else f * 1.95, z), (0.75, 0.5, 0.75), WHITE, seg=8, rings=5)
        m.base = old
    m.box((0, -20.2, -6), (3.6, 3.2, 4.4), 0xb01736, FELT, r=1.1, b=0.9)


@model('necktie', 'Banana Necktie', 'neck')
def necktie(m):
    m.tube(neck_loop(51.5, 0.5), 1.0, 0x5a2bb0, FELT, seg=8, closed=True, up=(0, 0, 1), flat=2.0)
    y = lambda z: -20.0 - 0.9 * math.sin(max(0, min(1, (-z - 6) / 24)) * math.pi)
    m.loft([(-9.4, 0, 1.3, 2.3), (-7.6, 0, 1.9, 3.1), (-5.0, 0, 2.1, 3.6), (-3.6, 0, 1.4, 3.2)], 0x5a2bb0, FELT, seg=14, n=2, at=(0, -19.8, 0))
    def tie(u, v):
        z = -8.4 - 26 * v
        w = 2.3 + 3.3 * v ** 0.8
        if v > 0.86:
            k = (v - 0.86) / 0.14
            return (0.5 - u) * 2 * w * (1 - k), y(z) - 0.9 * (1 - (2 * u - 1) ** 2), z
        return (0.5 - u) * 2 * w, y(z) - 0.9 * (1 - (2 * u - 1) ** 2), z
    m.sheet(lambda u, v: tie(1 - u, v), 8, 14, 1.0, 0, FELT, cells=lambda i, j: 0x7d45dc if (i + j) % 6 > 1 else 0x5a2bb0)
    for z, x, r in ((-14.5, 0.2, 25), (-21.5, -0.6, -15), (-28.4, 0.4, 30)):
        b = [(-2.0, 1.2), (-1.8, 0.1), (-0.8, -1.0), (0.5, -1.3), (1.8, -0.7), (2.4, 0.3), (1.9, 0.4), (0.7, -0.1), (-0.5, 0.1), (-1.4, 1.3)]
        m.front(b, y(z) - 0.8, 0.8, BAN, SPOTS, r=0.2, b=0.25, at=(x, 0, z), rot=(0, r, 0))


@model('gold_medal', 'Champion Medal', 'neck')
def gold_medal(m):
    L = neck_loop(36.5, 0.9, k=0.9, n=60)
    for part in (L[1:31], [L[0]] + L[:29:-1]):
        m.ribbon(part if part[1].x > 0 else part[1:], 4.2, [0xe23b3b, 0xfbfaf4, 0x2163d8])
    m.ring((0, -19.8, -19.8), 1.5, 0.45, GOLD, METAL, d=(0, 1, 0), n=16, seg=6)
    m.lathe([(0, 0), (6.4, 0), (6.9, 0.5), (6.9, 1.2), (6.4, 1.7), (5.6, 1.7), (5.3, 1.3), (0, 1.3)], GOLD, METAL, at=(0, -18.9, -27.4), d=(0, -1, 0), seg=30)
    m.front(star(4.3, 2.1), -20.1, 0.9, 0xffe28a, METAL, r=0.3, b=0.3, at=(0, 0, -27.4))


@model('gold_chain', 'Big Gold Chain', 'neck')
def gold_chain(m):
    fine = neck_loop(41.5, 1.5, n=160)
    run = [0]
    for i in range(160):
        run.append(run[-1] + (fine[(i + 1) % 160] - fine[i]).length)
    n = 2 * round(run[-1] / 2.55 / 2)
    P = []
    for k in range(n):
        d = run[-1] * k / n
        i = max(q for q in range(160) if run[q] <= d)
        P.append(fine[i].lerp(fine[(i + 1) % 160], (d - run[i]) / (run[i + 1] - run[i])))
    for i, p in enumerate(P):
        d = (P[(i + 1) % n] - P[i - 1]).normalized()
        o = Vector((p.x, p.y, abs(p.x))).normalized()
        nrm = d.cross(o) if i % 2 else o
        m.ring(p, 1.75, 0.62, GOLD, METAL, d=tuple(nrm), n=9, seg=5)
    m.lathe([(0, 0), (4.8, 0), (5.2, 0.5), (5.0, 1.4), (4.4, 1.7), (0, 1.5)], GOLD, METAL, at=(0, -18.6, -20.4), d=(0, -1, 0), seg=26)
    b = [(-2.9, 1.6), (-2.6, 0.2), (-1.3, -1.5), (0.6, -2.0), (2.4, -1.2), (3.4, 0.3), (2.6, 0.5), (1.0, -0.1), (-0.6, 0.1), (-1.9, 1.9)]
    m.front(b, -20.0, 1.0, 0xffeca6, METAL, r=0.3, b=0.3, at=(0, 0, -20.2))


@model('flower_lei', 'Flower Necklace', 'neck')
def flower_lei(m):
    n = 22
    cl = [(0xff5fa2, YEL), (WHITE, YEL), (0xffa52e, 0xc7461c), (0x9d6bff, 0xffe98a)]
    P = neck_loop(43, 1.4, n=n)
    m.tube(P, 0.5, 0x3f8f34, seg=5, closed=True, up=(0, 0, 1))
    for i, p in enumerate(P):
        o = Vector((p.x, p.y, 0)).normalized() + Vector((0, 0, 0.9 * (abs(p.x) / 20) + 0.15))
        m.petals(tuple(p + o.normalized() * 0.4), 3.9 - 0.4 * (i % 2), *cl[i % 4], n=5, d=tuple(o))


# ---- back: (0,0,0) on the shirt between the shoulder blades, +Y = away from the back -------------------------
def straps(m, col, tile=LEATHER, r=0.7):
    """Two shoulder straps: over the shoulder, down the chest, back under the arm"""
    for s in (-1, 1):
        P = [(s * 9, 1.4, 9), (s * 16, 0.2, 14.8), (s * 20.6, -8, 18.8), (s * 21, -17, 19.2), (s * 19.8, -26, 15.6), (s * 16, -33.0, 9), (s * 13.8, -35.6, 1), (s * 15.8, -34.8, -7), (s * 22.0, -27, -12), (s * 24.6, -17, -13.5), (s * 20, -4, -13.5), (s * 11, 0.4, -13)]
        m.tube(P, r, col, tile, n=4, seg=8, flat=2.4, up=(1, 0, 0))
        m.box((s * 13.9, -36.2, 0.4), (4.4, 1.2, 2.6), SILVER, METAL, r=0.5, b=0.3)


@model('jetpack', 'Jetpack', 'back')
def jetpack(m):
    m.box((0, 3, 0), (16, 5, 24), 0x53606f, METAL, r=2, b=1.2)
    for s in (-1, 1):
        x = s * 7.6
        m.lathe([(0, 19), (2.4, 18.4), (4.8, 15.6), (6.2, 11), (6.4, 6)], RED, GLOSS, at=(x, 8.4, 0), seg=22)
        m.lathe([(6.4, 6.2), (6.4, -11), (5.6, -13.4), (4.2, -14.6)], WHITE, WORN, at=(x, 8.4, 0), seg=22)
        for z in (5.6, -8.6):
            m.lathe([(6.2, -0.8), (6.8, -0.6), (6.8, 0.6), (6.2, 0.8)], 0x53606f, METAL, at=(x, 8.4, z), seg=22)
        m.lathe([(3.4, -13.6), (3.6, -15.4), (5.4, -19), (4.9, -19), (3, -15.4), (0, -15.4, 0x2a1a14)], 0x6e7c8c, METAL, at=(x, 8.4, 0), seg=18)
        for k, (R, L, c) in enumerate(((4.0, 13, 0xff6a1a), (2.9, 9.5, 0xffb52e), (1.7, 6, 0xfff3b0))):
            m.lathe([(R * 0.7, -16), (R, -19.4), (R * 0.72, -19 - L * 0.5), (R * 0.28, -19 - L * 0.85), (0, -19 - L)], c, 0, at=(x, 8.4 + 0.0 * k, 0), seg=12, lobe=(5, 0.09))
        m.plate([(s * 13.4, 1), (s * 21.5, -8), (s * 21.5, -15), (s * 13.4, -10)], 1.5, RED, GLOSS, axis='y', x=8.4, b=0.5, r=1.4)
        m.lathe([(0, 0), (2.2, 0), (2.2, 0.8), (1.8, 1.0), (0, 1.0)], [0x2be8a0, 0xffd34a][s > 0], GLOSS, at=(x, 14.6, 1), d=(0, 1, 0), seg=14)
    m.box((0, 7.6, 3), (3.6, 3, 9), 0x8fa1b4, METAL, r=0.8, b=0.6)
    straps(m, 0x3a3f4a)


def feather_wing(m, s, rows, base, n, col, spread=(78, -38), tile=FEATHER, back=10):
    """Rows of feathers fanning out from a shoulder"""
    for r, (L0, L1, w, y, c) in enumerate(rows):
        k_n = n - r
        for k in range(k_n):
            t = k / (k_n - 1)
            a = spread[0] + (spread[1] - spread[0]) * t
            L = L0 + (L1 - L0) * t
            # start points run along the wing's upper bone
            p = Vector(base) + Vector((3 + 12 * (1 - t) * 0.9, y + 0.12 * k, 4 + 10 * (1 - t)))
            d = Vector((math.cos(math.radians(a)), 0, math.sin(math.radians(a))))
            nrm = Vector((-d.z, 0, d.x))
            def fn(u, v, p=p, d=d, nrm=nrm, L=L, w=w, k=k):
                ww = w * (math.sin(math.pi * min(1, 0.12 + v * 0.5 + max(0, v - 0.75) * 1.5)) ** 0.7)
                x = (u - 0.5) * ww
                q = p + d * (L * v) + nrm * (x - 0.12 * L * v * v)
                return s * q.x, q.y + back * (q.x / 40) ** 1.6 + 0.8 * (1 - (2 * u - 1) ** 2), q.z
            m.sheet(fn if s < 0 else (lambda u, v, f=fn: f(1 - u, v)), 2, 7, 0.7, c(t), tile)


@model('angel_wings', 'Angel Wings', 'back')
def angel_wings(m):
    for s in (-1, 1):
        feather_wing(m, s, [(36, 20, 8, 2.0, lambda t: mix(0xdfeaf7, 0xffffff, t)), (24, 14, 7, 3.4, lambda t: 0xf6faff), (14, 9, 6, 4.8, lambda t: 0xffffff)], (0, 0, 0), 10, WHITE)
        m.tube([(s * 1, 2, -6), (s * 5, 4, 5), (s * 12, 6, 14), (s * 17.5, 7.5, 19)], [2.0, 2.8, 2.6, 1.4], WHITE, FUR, n=4, seg=10)
    m.ball((0, 1.6, -2), (4.6, 2, 6.4), 0xffd34a, METAL, seg=14, rings=8)


@model('bat_wings', 'Bat Wings', 'back')
def bat_wings(m):
    for s in (-1, 1):
        # finger tips and the arch between them
        w, tips = Vector((17, 6, 21)), [Vector((44, 13, 14)), Vector((37, 12, -8)), Vector((24, 9, -20)), Vector((9, 4, -20))]
        def skin(u, v):
            t = u * 3
            k = min(2, int(t)); f = t - k
            e = tips[k].lerp(tips[k + 1], f)
            e = e.lerp(w, 0.3 * math.sin(math.pi * f))
            c = w.lerp(Vector((3, 2, 2)), u ** 1.5)
            q = c.lerp(e, v)
            return s * q.x, q.y + 1.8 * math.sin(math.pi * f) * v, q.z
        m.sheet(skin if s < 0 else (lambda u, v: skin(1 - u, v)), 18, 8, 0.7, lambda c: mix(0xd4304a, 0x6a1f5a, max(0, min(1, (c.z + 18) / 34))), LEATHER)
        d = 0x33203f
        m.tube([(s * 2, 2, -4), (s * 5, 4, 8), (s * w.x, w.y, w.z)], [2.4, 2.3, 1.6], d, LEATHER, n=4, seg=10)
        for t in tips[:3]:
            q = w.lerp(t, 0.5) + Vector((1.2, 1.2, 3.0))
            m.tube([(s * w.x, w.y, w.z), (s * q.x, q.y, q.z), (s * t.x, t.y, t.z)], [1.5, 1.05, 0.35], d, LEATHER, n=5, seg=8)
        m.tube([(s * w.x, w.y, w.z - 0.5), (s * (w.x + 0.6), w.y, w.z + 3), (s * (w.x - 1.6), w.y - 0.6, w.z + 6.4)], [1.5, 1.1, 0.15], 0xf3e6cf, seg=8, n=3)
    m.ball((0, 1.6, -1), (4, 2.2, 6), 0x33203f, LEATHER, seg=12, rings=8)


@model('butterfly_wings', 'Butterfly Wings', 'back')
def butterfly(m):
    up = [(2, 0), (4, 12), (13, 25), (26, 31), (37, 28), (38, 17), (30, 7), (16, 0)]
    lo = [(2, 0), (14, 0), (27, -4), (31, -13), (25, -23), (15, -25), (8, -16)]
    for s in (-1, 1):
        for q, a, b in ((up, 0xff9d1c, 0xff4f9e), (lo, 0x9d5bff, 0x36c6ff)):
            poly = [tuple(p) for p in smooth(q + [q[0]], 4)][:-1]
            cx, cz = sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly)
            m.base = Matrix.Rotation(math.radians(s * 16), 4, 'Z') @ Matrix.Translation((0, 2, 0))
            m.plate([(s * x, z) for x, z in poly], 1.0, 0x2b2140, FELT, axis='y', x=0.4, r=0, b=0.4)
            k = lambda f: [(s * (cx + (x - cx) * f), cz + (z - cz) * f) for x, z in poly]
            m.plate(k(0.84), 1.7, lambda c, a=a, b=b: mix(a, b, max(0, min(1, abs(c.x) / 34))), FEATHER, axis='y', x=0.4, r=0, b=0.3)
            m.plate(ell(4.2, 5.0, 16, s * (cx + 3.5), cz + (3 if q is up else -2)), 2.4, 0xfff0a8, GLOSS, axis='y', x=0.4, r=0, b=0.3)
            m.plate(ell(2.3, 2.9, 14, s * (cx + 3.5), cz + (3 if q is up else -2)), 3.0, 0x2b2140, GLOSS, axis='y', x=0.4, r=0, b=0.3)
        m.base = Matrix()
        m.tube([(s * 0.8, 3, 11), (s * 3, 6, 18), (s * 6.4, 8, 23)], 0.5, 0x2b2140, n=4, seg=6)
        m.ball((s * 6.6, 8.1, 23.4), 1.2, 0xffb52e, seg=8, rings=6)
    m.loft([(-15, 3, 1.0, 1.0), (-8, 3, 2.5, 2.4), (2, 3, 3.0, 2.8), (9, 3, 2.6, 2.4), (12.4, 3, 0.8, 0.8)], 0x3a2c58, FUR, seg=12, n=3)


@model('turtle_shell', 'Turtle Shell', 'back')
def turtle(m):
    R = 19
    cell = []
    cen = [(0, 0)] + [(1.02 * C(60 * k + 30), 1.02 * S(60 * k + 30)) for k in range(6)]
    def h(x, z):
        return 13.5 * math.sqrt(max(0, 1 - x * x - z * z))
    m.loft([(0.4, 0, 20.4, 18.6), (2.6, 0, 21.2, 19.4), (4.4, 0, 19.8, 18.2)], 0xf2d79a, 0, seg=32, n=2, rot=(-90, 0, 0))
    def dome(u, v):
        t = math.radians(90 * v)
        r = math.cos(t)
        return 17.6 * r * C(360 * u), 3.4 + 12.5 * math.sin(t), 19.2 * r * S(360 * u)
    m.sheet(lambda u, v: dome(1 - u, v), 30, 8, 1.2, 0x2f7a35, 0, closed=True, inner=0x24612a)
    # raised plates: one six-corner in the middle, six round it
    def scute(poly, c):
        P, _ = fillet(poly, 0.09, 2)
        cx, cz = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)
        V, F, n = [], [], len(P)
        for f, up in ((1.0, 0.0), (0.93, 0.9), (0.6, 1.5), (0.25, 1.7)):
            for x, z in P:
                a, b = cx + (x - cx) * f, cz + (z - cz) * f
                rr = min(0.999, math.hypot(a, b)); k = 1 + up / 17
                V.append((17.6 * a * k, 3.4 + 12.5 * math.sqrt(1 - rr * rr) * k + up * 0.25, 19.2 * b * k))
        for j in range(3):
            for i in range(n):
                F.append([j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i])
        F.append([3 * n + i for i in range(n)]); F.append(list(range(n))[::-1])
        m._add(V, F, c, HAMMER)
    hexa = [(0.40 * C(60 * k), 0.40 * S(60 * k)) for k in range(6)]
    scute(hexa, 0x6cc24a)
    for k in range(6):
        a = 60 * k
        q = [(0.46, a + 3), (0.93, a + 5), (0.955, a + 30), (0.93, a + 55), (0.46, a + 57)]
        scute([(r * C(t), r * S(t)) for r, t in q], [0x4fa83e, 0x5db847][k % 2])
    straps(m, 0x8a5a2c)


@model('backpack', 'Explorer Backpack', 'back')
def backpack(m):
    c = 0xc8762e
    m.box((0, 8.2, -1), (27, 15, 31), c, FELT, r=5, b=4, seg=4)
    m.box((0, 9.6, 9.6), (28.4, 16, 12.5), 0xa75c20, LEATHER, r=4.6, b=3.6, seg=4)
    m.box((0, 17.4, -7), (18, 6, 13), 0xd98a3c, FELT, r=3, b=2.2)
    m.box((0, 18.2, -2.4), (18.8, 6, 5), 0xa75c20, LEATHER, r=1.8, b=1.4)
    for s in (-1, 1):
        m.box((s * 7.8, 18.0, 3.4), (2.6, 1.4, 9), 0x6b3a18, LEATHER, r=0.6, b=0.4)
        m.box((s * 7.8, 18.7, 0.6), (3.8, 1.2, 3.2), GOLD, METAL, r=0.6, b=0.35)
        m.box((s * 15.2, 8.5, -6.5), (5, 10, 13), 0xd98a3c, FELT, r=2.2, b=1.8)
    # rolled blanket on top, a bottle and a banana
    m.lathe([(0, -17), (3.4, -17), (4.4, -16.2), (4.4, 16.2), (3.4, 17), (0, 17)], 0x2f9f8f, KNIT, at=(0, 9.5, 19.6), d=(1, 0, 0), seg=18)
    for s in (-1, 1):
        m.lathe([(4.3, -1), (4.9, -0.8), (4.9, 0.8), (4.3, 1)], 0x6b3a18, LEATHER, at=(s * 8, 9.5, 19.6), d=(1, 0, 0), seg=18)
    m.lathe([(0, -2), (2.6, -2), (2.8, -1.4), (2.8, 9), (1.5, 11.4), (1.5, 13), (0, 13)], 0x3fb0e8, METAL, at=(15.4, 9, -4), seg=14)
    m.cyl((15.4, 9, 8.8), (15.4, 9, 11.6), 1.9, WHITE, POLY, seg=12)
    m.tube([(-15.6, 9, -3), (-16.0, 9.6, 3), (-15.4, 9.4, 8), (-13.6, 8.6, 12)], [1.8, 2.2, 1.9, 0.8], BAN, SPOTS, n=4, seg=8)
    straps(m, 0x6b3a18)


@model('hero_cape', 'Hero Cape', 'back')
def cape(m):
    def fn(u, v):
        x = (u - 0.5) * 2
        w = 17 + 13.5 * v ** 0.9
        fold = 1.7 * math.sin(x * 9.5) * v
        back = 2.8 + 12 * v ** 1.7 - 1.4 * x * x * (1 - v)
        return x * w, back + fold, 17.6 - 55 * v + 1.6 * math.cos(x * 9.5) * v * v
    m.sheet(fn, 40, 18, 0.9, 0xe0263a, FELT, rep=(2, 2), inner=0xffb52e)
    # collar over the shoulders, held by two golden buttons
    P = [(-15.4, -33.8, 8.0), (-20, -26.5, 15.6), (-21.4, -15, 19.4), (-17, -0.5, 18.4), (0, 3.0, 17.0), (17, -0.5, 18.4), (21.4, -15, 19.4), (20, -26.5, 15.6), (15.4, -33.8, 8.0)]
    m.tube(P, [1.6, 2.2, 2.7, 2.8, 2.8, 2.8, 2.7, 2.2, 1.6], 0xb51a2e, FELT, n=4, seg=10)
    for s in (-1, 1):
        m.ball((s * 14.6, -35.2, 6.6), (2.9, 1.8, 2.9), GOLD, METAL, seg=14, rings=8)
    m.tube([(-14, -36, 6), (-7, -37.4, 1.8), (0, -37.6, 0.6), (7, -37.4, 1.8), (14, -36, 6)], 0.7, GOLD, METAL, n=5, seg=6)


@model('surfboard', 'Surfboard', 'back')
def surfboard(m):
    m.base = Matrix.Translation((0, 6.6, 4)) @ Matrix.Rotation(math.radians(24), 4, 'Y')
    z0, z1 = -46, 46
    w = lambda t: 12.2 * math.sin(math.pi * (0.03 + 0.95 * t)) ** 0.55 * (1 - 0.12 * t)
    st = [(z0 + (z1 - z0) * t, 3.4 * (2 * t - 1) ** 4, 1.7 * math.sin(math.pi * (0.04 + 0.92 * t)) ** 0.4, w(t)) for t in [i / 24 for i in range(25)]]
    def col(c):
        x, z = c.x, c.z
        if abs(x) < 0.9:
            return lin(0xb9763a)
        if -8 < z - abs(x) * 0.9 < -1:
            return lin(0xffd34a)
        if -16 < z - abs(x) * 0.9 <= -8:
            return lin(0xff6a3c)
        return mix(0x18b8b0, 0x7ff0dc, max(0, min(1, (z + 46) / 92)))
    m.loft(st, col, GLOSS, seg=24)
    for s in (-1, 0, 1):
        m.plate([(1.0, -35 + 3 * abs(s)), (1.0, -42 + 3 * abs(s)), (7.0, -43 + 3 * abs(s)), (4.0, -37 + 3 * abs(s))], 0.9, 0xff6a3c, GLOSS, x=s * 4.4, b=0.35, r=1.0)
    m.petals((0, 2.0, 22), 6.4, WHITE, YEL, n=5, d=(0, 1, 0), thick=0.22)
    m.base = Matrix()
    straps(m, 0xff6a3c, FELT)


@model('balloon_bunch', 'Balloon Backpack', 'back')
def balloon_bunch(m):
    m.box((0, 2.4, 0), (15, 4.4, 15), 0xff8f2a, FELT, r=2.4, b=1.4)
    m.ring((0, 5.2, 5), 1.8, 0.55, GOLD, METAL, d=(1, 0, 0), n=14, seg=6)
    pts = [(-13, 14, 47, RED), (11, 12, 50, YEL), (-1, 21, 57, 0x2fb4ff), (1, 6, 63, 0x5fd44a), (-17, 20, 62, 0xff8ad0), (16, 21, 64, ORG), (0, 16, 74, 0x9d6bff)]
    for x, y, z, c in pts:
        m.lathe([(0, -9.6), (1.3, -9.8), (0.7, -8.8)] + [(7.9 * C(a) * (1 - 0.13 * max(0, -S(a))), 1.6 + 8.3 * S(a) * (1.25 if a < 0 else 1)) for a in range(-78, 79, 13)] + [(0, 9.9)], c, 0, at=(x, y, z), seg=18)
        m.ball((x - 3.4, y - 5.4, z + 4.4), (1.3, 0.8, 1.8), WHITE, GLOSS, seg=8, rings=5)
        m.tube([(0, 5.2, 6), (x * 0.25, 5.6 + (y - 5) * 0.2, 20), (x, y, z - 9.6)], 0.28, WHITE, n=3, seg=4)
    straps(m, 0xd96a14, FELT)


@model('wind_up_key', 'Wind-up Key', 'back')
def wind_up_key(m):
    m.lathe([(0, 0), (6.0, 0), (6.4, 0.6), (6.0, 1.6), (4, 2), (0, 2)], 0x8fa1b4, METAL, d=(0, 1, 0), seg=24)
    for k in range(6):
        m.ball((4.8 * C(60 * k), 1.9, 4.8 * S(60 * k)), 0.7, DARK, METAL, seg=8, rings=5)
    m.cyl((0, 1.5, 0), (0, 15, 0), 1.9, GOLD, METAL, seg=14)
    m.lathe([(1.9, 0), (2.8, 0.2), (2.8, 1.4), (1.9, 1.6)], 0xffdf86, METAL, at=(0, 6.5, 0), d=(0, 1, 0), seg=16)
    for s in (-1, 1):
        o = [(s * 7.2 + 6.0 * C(a), 5.0 * S(a)) for a in range(0, 360, 18)]
        m.tube([(x, 17, z) for x, z in o], 1.9, GOLD, METAL, seg=10, closed=True, up=(0, 1, 0), flat=0.9)
    m.ball((0, 17, 0), (3.2, 2.2, 3.4), GOLD, METAL, seg=14, rings=8)


# ---- shoulder: (0,0,0) = top of the monkey's left shoulder ---------------------------------------------------
@model('parrot', 'Shoulder Parrot', 'shoulder')
def parrot(m):
    m.base = Matrix.Translation((0, 0.8, -1.6))                 # the feet stand on the shoulder
    r, d = 0xe8282d, 0xb81c28
    m.loft([(2, 2.4, 2.6, 2.4), (5, 1.2, 5.2, 4.8), (10, 0, 6.0, 5.4), (15, -0.6, 5.0, 4.6), (18, -1, 4.0, 4.0)], r, FELT, seg=18, n=3)
    m.ball((0, -1.6, 20.5), 5.6, r, FELT, seg=18, rings=12)
    for s in (-1, 1):
        m.ball((s * 3.6, -4.2, 21), (2.0, 2.2, 2.6), WHITE, FELT, seg=12, rings=8)
        m.ball((s * 4.6, -5.2, 21.4), 1.15, BLACK, GLOSS, seg=8, rings=6)
        m.ball((s * 5.1, -5.9, 21.9), 0.35, WHITE, seg=6, rings=4)
        for k, c in enumerate((YEL, GRN, 0x2f7df0)):
            m.tube([(s * 5.0, 0.2 + k * 0.9, 14.5 - k * 2.2), (s * 6.6, 2.6 + k, 9 - k * 2.4), (s * 4.6, 6.4 + k * 1.8, 2.6 - k * 2.4)], [2.6 - k * 0.3, 2.9 - k * 0.4, 0.5], c, FEATHER, n=4, seg=8, flat=0.5)
        for k in (-1, 0, 1):
            m.tube([(s * 2.4, -0.4, 2.0), (s * 2.4 + k * 1.3, -2.8 + abs(k) * 0.5, 0.7), (s * 2.4 + k * 1.6, -3.8 + abs(k) * 0.6, 0.0)], [0.8, 0.7, 0.4], 0x8a8f98, seg=6)
    m.tube([(0, -5.6, 21.6), (0, -9.2, 21.6), (0, -11.0, 19), (0, -10.4, 16.8)], [3.0, 2.6, 1.7, 0.3], 0xffb52e, GLOSS, n=4, seg=12)
    m.tube([(0, -5.6, 18.8), (0, -8.4, 18.2)], [1.9, 1.0], 0x3a3f4a, GLOSS, seg=8)
    for k in range(3):
        m.tube([(0, 0.2 + k * 1.2, 25), (0, 1.2 + k * 2.2, 29 - k), (0, 4 + k * 2.6, 31 - k * 2.4)], [1.5, 1.2, 0.2], [YEL, ORG, r][k], FEATHER, n=3, seg=8, flat=0.6)
    for k, c in enumerate((d, 0x2f7df0, YEL)):
        m.tube([((k - 1) * 1.6, 4.6, 5), ((k - 1) * 2.4, 9, -2), ((k - 1) * 3.2, 11.5, -10 + abs(k - 1) * 2)], [2.0, 1.7, 0.5], c, FEATHER, n=4, seg=8, flat=1.0)


@model('baby_ghost', 'Shoulder Ghost', 'shoulder')
def ghost(m):
    wob = lambda a, r, z: (r * (1 + (0.12 * math.cos(6 * a) if z < 4 else 0)), z + (1.2 * math.cos(6 * a) if z < 3 else 0))
    m.shell([(1.02, 1.6), (0.92, 4), (0.86, 9), (0.92, 14), (0.86, 18.5), (0.6, 22), (0.3, 23.4), (0, 23.8)], lambda c: mix(0xb9dcff, 0xffffff, max(0, min(1, c.z / 12))), 0, hx=8.2, hy=7.6, seg=36, n=2, wob=wob, t=0.9, inner=0x8fb8ea)
    for s in (-1, 1):
        m.ball((s * 2.9, -6.5, 15.4), (1.4, 0.9, 2.1), BLACK, GLOSS, seg=10, rings=7)
        m.ball((s * 2.5, -7.3, 16.4), 0.5, WHITE, seg=6, rings=4)
        m.ball((s * 4.8, -5.5, 12.4), (1.3, 0.6, 0.8), 0xffa9c4, seg=8, rings=5)
        m.tube([(s * 6.2, -1, 12), (s * 9.4, -3, 12.4), (s * 11, -4.6, 15)], [2.1, 1.7, 0.9], WHITE, 0, n=3, seg=10)
    m.ball((0, -6.9, 12.0), (1.1, 0.7, 1.3), 0x5a3f7a, seg=8, rings=6)
    m.tube([(1, 0.5, 23), (1.8, 1.4, 25.6), (4.2, 2, 26.2)], [1.6, 1.0, 0.2], WHITE, n=3, seg=8)


# ---- waist: (0,0,0) = middle of the belly; the belly is about 15.5 x 16.2 there -------------------------------
WX, WY = 16.8, 17.4


@model('champion_belt', 'Champion Belt', 'waist')
def champion_belt(m):
    m.shell([(1.0, -4.2), (1.02, -3.6), (1.02, 3.6), (1.0, 4.2)], 0x2b2830, LEATHER, hx=WX, hy=WY, seg=36, t=1.0, rep=(4, 1))
    y = lambda x: -WY * math.sqrt(max(0, 1 - (x / WX) ** 2))
    m.lathe([(0, 0), (8.6, 0), (9.2, 0.6), (9.0, 1.4), (8.0, 1.9), (7.4, 1.5), (0, 1.9)], GOLD, METAL, at=(0, -WY - 0.2, 0.4), d=(0, -1, 0), seg=30)
    for k in range(12):
        a = 30 * k
        m.ball((8.2 * C(a), -WY - 1.9, 0.4 + 8.2 * S(a)), 0.7, [RED, 0x39d0ff][k % 2], GLOSS, seg=8, rings=5)
    m.front([(-4.4, -3.2), (4.4, -3.2), (5.2, 3), (2.4, 0.6), (0, 5), (-2.4, 0.6), (-5.2, 3)], -WY - 1.8, 1.3, 0xffe28a, METAL, r=0.3, b=0.4, at=(0, 0, 0.2))
    for s in (-1, 1):
        for x, r in ((12.4, 4.4),):
            a = math.degrees(math.atan2(y(x) / WY, x / WX))
            m.lathe([(0, 0), (r, 0), (r + 0.3, 0.5), (r - 0.4, 1.2), (0, 1.4)], GOLD, METAL, at=(s * x, y(x) - 0.3, 0), d=(s * C(a), S(a), 0), seg=20)
            m.ball((s * (x + 1.0), y(x) - 1.4, 0), 1.5, 0x39d0ff, GLOSS, seg=10, rings=6)


@model('tutu', 'Ballet Tutu', 'waist')
def tutu(m):
    for k, (L, z, dr, c) in enumerate(((15, 1.2, -1.6, 0xffb3d6), (13, 2.2, 0.6, 0xff8fc2), (10.5, 3.2, 3.0, 0xffcfe6))):
        def fn(u, v, L=L, z=z, dr=dr, k=k):
            a = 360 * u
            r = 1 + L / WX * v
            return WX * r * C(a), WY * r * S(a), z + dr * v - 3.0 * v * v + 1.9 * v * math.sin(math.radians(a * 18 + k * 50))
        m.sheet(fn, 108, 3, 0.5, c, FELT, closed=True, rep=(4, 1))
    m.shell([(1.0, 0.6), (1.03, 1.2), (1.03, 5.0), (1.0, 5.6)], 0xff5fa8, GLOSS, hx=WX, hy=WY, seg=32, t=1)
    for s in (-1, 1):
        m.ball((s * 3.2, -WY - 1.4, 3.4), (3.0, 1.3, 2.2), WHITE, FELT, seg=10, rings=6, rot=(0, s * 14, 0))
    m.ball((0, -WY - 1.8, 3.2), 1.3, 0xff5fa8, GLOSS, seg=8, rings=6)


# ---- tail: (0,0,0) = low on the back, +Y = away from the body -------------------------------------------------
@model('monkey_tail', 'Curly Monkey Tail', 'tail')
def monkey_tail(m):
    m.base = Matrix.Rotation(math.radians(-58), 4, 'Z')         # curls to the side, so that you see it from behind
    P = [(6.6, -4.2, 1.6), (3.4, 0.6, -0.6), (0.4, 8, -3.2), (0, 16, -2), (0, 23, 5), (0, 25, 15), (0, 21, 23.6), (0, 13.6, 25), (0, 9.6, 20.4), (0, 11.8, 16), (0, 15.4, 16.4)]
    m.tube(P, [4.2, 3.6, 2.9, 2.5, 2.4, 2.3, 2.2, 2.2, 2.2, 1.9], lambda c: lin(0x6d4634), FUR, n=5, seg=12)
    m.ball((0, 16.0, 16.8), 2.7, 0x8a5c45, FUR, seg=12, rings=8)


@model('fox_tail', 'Fox Tail', 'tail')
def fox_tail(m):
    P = [(0, -5, 1), (0, 7, -2.6), (0, 17, 2), (0, 24, 13), (0, 25.5, 25), (0, 21, 36)]
    R = [3.2, 4.0, 6.6, 8.0, 6.4, 0.5]
    col = lambda c: mix(0xff8a2a, 0xfff6e6, 1 if c.z > 26 + 1.6 * math.sin(c.x * 2 + c.y) else 0)
    m.tube(P, R, col, FUR, n=5, seg=16, flat=0.9)
    S_ = smooth([(*p, r) for p, r in zip(P, R)], 5)
    for i in range(6, len(S_) - 2, 3):             # soft pointed tufts that lie on the tail
        p, r = Vector(S_[i][:3]), S_[i][3]
        d = (Vector(S_[i + 1][:3]) - Vector(S_[i - 1][:3])).normalized()
        for k in range(7):
            a = 360 / 7 * (k + 0.5 * (i % 2))
            o = Vector((C(a), 0, 0)) + d.cross(Vector((1, 0, 0))) * S(a)
            q = p + o * r * 0.74
            m.tube([q - d * 2.5, q + o * r * 0.08 + d * 1.5, q + o * r * 0.2 + d * 5, q + o * r * 0.36 + d * 8.5], [r * 0.2, r * 0.4, r * 0.28, 0.1], col, FUR, seg=8, n=2)


@model('dino_tail', 'Dinosaur Tail', 'tail')
def dino_tail(m):
    # thick where it grows out of the back, then it swings to the side and up
    P = [(0, -8, 4), (0, -1, 2.5), (0.5, 7, -1.5), (3, 16, -6), (8, 25, -7.5), (14.5, 32, -4), (19.5, 36, 3), (21, 37, 10)]
    R = [10, 9.4, 8.0, 6.2, 4.7, 3.3, 1.9, 0.4]
    m.tube(P, R, lambda c: mix(0x3a9b4a, 0x7ed05a, max(0, min(1, (c.y + 3) / 40))), SCALES, n=5, seg=16)
    S_ = smooth([(*p, r) for p, r in zip(P, R)], 5)
    for i in range(3, len(S_) - 3, 3):
        p, r = Vector(S_[i][:3]), S_[i][3]
        d = (Vector(S_[i + 1][:3]) - Vector(S_[i - 1][:3])).normalized()
        n = (Vector((0, 0, 1)) - d * d.z).normalized()
        e = d.cross(n)
        h = 1.6 + r * 0.8
        if p.y < 3:                                   # still inside the body
            continue
        m.base = Matrix(((e.x, d.x, n.x, p.x), (e.y, d.y, n.y, p.y), (e.z, d.z, n.z, p.z), (0, 0, 0, 1)))
        m.plate([(-h * 0.66, r * 0.8), (h * 0.66, r * 0.8), (h * 0.42, r + h)], 1.6, 0xff9a2e, 0, b=0.6, r=0.8)
    m.base = Matrix()


# ---- wrist: (0,0,0) = middle of the forearm just above the metal cuff, the arm runs along Z ------------------
RW, RD = 8.9, 7.9            # half width / half depth of a band


@model('wrist_watch', 'Big Wrist Watch', 'wrist')
def watch(m):
    m.shell([(1.0, -2.4), (1.05, -1.7), (1.05, 1.7), (1.0, 2.4)], 0x2f6fe0, LEATHER, hx=RW, hy=RD, seg=28, t=0.9, rep=(4, 1))
    m.base = Matrix.Translation((RW + 0.3, 0, 0)) @ Matrix.Rotation(math.radians(90), 4, 'Z')       # the face looks outside
    m.lathe([(0, 0), (4.9, 0), (5.4, 0.6), (5.4, 1.8), (4.9, 2.4), (4.3, 2.4), (4.2, 2.0), (0, 2.0)], GOLD, METAL, d=(0, -1, 0), seg=28)
    m.lathe([(0, 0), (4.2, 0), (4.2, 0.2), (0, 0.2)], WHITE, 0, at=(0, -1.95, 0), d=(0, -1, 0), seg=24)
    for k in range(12):
        m.box((3.5 * S(30 * k), -2.2, 3.5 * C(30 * k)), (0.35 if k % 3 else 0.55, 0.25, 0.7 if k % 3 else 1.1), BLACK, r=0, b=0, rot=(0, 30 * k, 0))
    for a, L, w in ((-60, 2.2, 0.6), (48, 3.1, 0.45)):
        m.box((L / 2 * S(a), -2.4, L / 2 * C(a)), (w, 0.3, L), BLACK, r=0.1, b=0.05, rot=(0, a, 0))
    m.ball((0, -2.4, 0), 0.5, RED, seg=8, rings=5)
    m.cyl((0, -1.2, 5.2), (0, -1.2, 6.6), 0.8, GOLD, METAL, seg=10)
    m.base = Matrix()


@model('spike_bracelet', 'Spiked Bracelet', 'wrist')
def spikes(m):
    m.shell([(1.0, -2.8), (1.06, -2.3), (1.06, 2.3), (1.0, 2.8)], 0x24222b, LEATHER, hx=RW, hy=RD, seg=28, t=1.0, rep=(4, 1))
    for k in range(20):
        a = 18 * k
        z = 1.25 * (-1) ** k
        m.lathe([(1.15, 0), (1.0, 0.5), (0.18, 3.0), (0, 3.1)], SILVER, METAL, at=(RW * 1.05 * C(a), RD * 1.05 * S(a), z), d=(C(a), S(a), 0), seg=8)


@model('bead_bracelet', 'Bead Bracelet', 'wrist')
def beads(m):
    cl = [RED, YEL, 0x35c26a, 0x2fb4ff, 0xff8ad0, WHITE, ORG, PUR]
    n = 20
    for k in range(n):
        a = 360 * k / n
        if k == 15:
            continue
        m.ball(((RW + 0.8) * C(a), (RD + 0.8) * S(a), 0.25 * (-1) ** k), 1.55, cl[k % 8], GLOSS, seg=10, rings=7)
    m.tube([((RW + 0.7) * C(12 * k), (RD + 0.7) * S(12 * k), 0) for k in range(30)], 0.35, CREAM, seg=5, closed=True, up=(0, 0, 1))
    m.front(star(2.8, 1.45), -RD - 0.2, 1.3, GOLD, METAL, r=0.35, b=0.4)


@model('sweatband', 'Sport Sweatband', 'wrist')
def sweatband(m):
    P = [(1.0, -3.6), (1.08, -3.2), (1.13, -1.6), (1.14, 0), (1.13, 1.6), (1.08, 3.2), (1.0, 3.6)]
    m.shell(P, 0, KNIT, hx=RW, hy=RD, seg=32, t=1.2, rep=(8, 1), cells=lambda i, j: [WHITE, RED, WHITE, WHITE, 0x2f6fe0, WHITE][j], inner=0xe9e6dc)


@model('diamond_ring', 'Giant Diamond Ring', 'finger')
def diamond_ring(m):
    # the finger runs along Z, the stone looks out and to the front (the metal claw is right beside the hand)
    m.base = Matrix.Rotation(math.radians(35), 4, 'Z')
    m.lathe([(1.85, -0.9), (2.4, -0.8), (2.6, 0), (2.4, 0.8), (1.85, 0.9), (1.75, 0), (1.85, -0.9)], GOLD, METAL, seg=24)
    m.lathe([(0.8, 0), (1.5, 0.9), (1.7, 1.5), (0.6, 1.5)], GOLD, METAL, at=(0, -2.5, 0), d=(0, -1, 0), seg=8)
    n = 8
    V = [(2.7 * C(45 * k), -4.7, 2.7 * S(45 * k)) for k in range(n)] + [(1.6 * C(45 * k + 22.5), -5.9, 1.6 * S(45 * k + 22.5)) for k in range(n)] + [(0, -2.5, 0)]
    F, K = [], []
    for k in range(n):
        j = (k + 1) % n
        F += [[k, j, 8 + k], [8 + k, j, 8 + j], [j, k, 16]]
        K += [[0x9af0ff, 0xd8fbff][k % 2], [0x6fdcff, 0xb8f5ff][k % 2], [0x3fb0e0, 0x7fdcf8][k % 2]]
    F.append([8 + k for k in range(n)]); K.append(0xeafeff)
    m._add(V, F, K, 0, sharp=5, shade=False)
