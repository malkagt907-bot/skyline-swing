# 16 things for the face. (0,0,0) = between the eyes, just in front of them. Eyes: x = +-6.85, radius 5.1.
# Nose tip (0,-6.2,-11.7), mouth z = -14.7, ears x = 17..21, y = 22.
from ckit import *

C, S = lambda a: math.cos(math.radians(a)), lambda a: math.sin(math.radians(a))
EX = 6.95


def arms(m, col, x=14.2, z=1.5, y=-1.0, tile=GLOSS, r=0.85):
    for s in (-1, 1):
        m.tube([(s * x, y, z), (s * (x + 2.4), y + 2.6, z), (s * 18.3, 10, z), (s * 18.4, 17, z + 0.3), (s * 18.2, 21.5, z)],      # ends in front of the ear
               [r, r, r, r, r * 0.8], col, tile, n=3, seg=8, flat=0.75, up=(1, 0, 0))


def glasses(m, outline, frame, lens, r=0.95, w=0.7, tile=GLOSS, y=-1.2, bridge=True, mirror=True, lens2=None):
    for s in (-1, 1):
        pts = [(s * p[0] if mirror else p[0], p[1]) for p in outline]
        poly, _ = fillet(pts, 0.7, 3)
        P = [(s * EX + a, y + 0.012 * (abs(s * EX + a) - 3) ** 2 * (1 if abs(s * EX + a) > 3 else 0), b) for a, b in poly]
        m.tube(P, r, frame, tile, seg=8, closed=True, up=(0, 1, 0))
        q = inset(poly, 0.2)
        c = lens2 if lens2 is not None and s > 0 else lens
        m.plate([(s * EX + a, b) for a, b in q], w, c, GLOSS, axis='y', x=y + 0.4, r=0, b=0.2)
    if bridge:
        m.tube([(-1.5, y - 0.1, 1.4), (0, y - 0.6, 2.2), (1.5, y - 0.1, 1.4)], r * 0.95, frame, tile, seg=8, n=3)
    arms(m, frame, tile=tile)


def grad(top, bot, h=6.0):
    return lambda c: mix(bot, top, max(0, min(1, (c.z + h) / (2 * h))))


@model('sunglasses', 'Cool Sunglasses', 'face')
def sunglasses(m):
    o = [(-6.0, 5.0, 1.5), (0, 5.4), (6.9, 5.6, 1.6), (6.6, 0.5, 2), (4.2, -4.8, 3), (-2.4, -5.2, 3), (-5.4, -1.8, 2)]
    glasses(m, o, 0x20232c, grad(0x23273a, 0x6a52b8), r=1.1)


@model('star_glasses', 'Star Glasses', 'face')
def star_glasses(m):
    glasses(m, star(8.2, 4.6), 0xffc62e, grad(0xff8ad0, 0xff4f9e), r=0.95)


@model('heart_glasses', 'Heart Glasses', 'face')
def heart_glasses(m):
    glasses(m, heart(7.2), 0xff2f63, grad(0xff7d9c, 0xffc1cf), r=1.0)


@model('pixel_glasses', 'Pixel Shades', 'face')
def pixel_glasses(m):
    u, k = 2.05, 0x17181f
    rows = [[(-8, 8)], [(-7, -1), (1, 7)], [(-6.99, -1), (1, 6.99)], [(-6, -2), (2, 6)], [(-5, -3), (3, 5)]]
    for j, row in enumerate(rows):
        for a, b in row:
            m.box(((a + b) / 2 * u, -1.6, 5.0 - j * u), ((b - a) * u, 2.0, u * 1.02), k, PLAIN, r=0.12, b=0.12)
    for x, z in ((-5.5, 1), (-4.5, 2), (-4.5, 1.02), (-3.5, 2.02), (2.5, 1), (3.5, 2), (3.5, 1.02), (4.5, 2.02), (-5.5, 2.0), (2.5, 2.0)):
        m.box((x * u, -2.6, 5.0 - round(z) * u), (u * 0.96, 0.5, u * 0.96), 0xf5f7ff, PLAIN, r=0, b=0)
    for s in (-1, 1):
        for k_, (y, z) in enumerate(((0.4, 5), (4.4, 5), (8.4, 5), (12.4, 5), (16.4, 5), (20.4, 5))):
            m.box((s * (16.6 + min(1.8, k_ * 0.6)), y + 0.6, z), (1.5, 4.3, u), k, PLAIN, r=0.12, b=0.12)


@model('glasses_3d', 'Movie 3D Glasses', 'face')
def glasses_3d(m):
    o = [(-5.4, 4.6), (5.8, 4.6), (5.8, -4.6), (-3.2, -4.6), (-5.4, -2)]
    glasses(m, o, WHITE, 0xff3b3b, r=1.35, tile=0, lens2=0x2fb4ff)
    for s in (-1, 1):
        m.box((s * 18.35, 13, 1.5), (0.7, 9, 3.4), WHITE, 0, r=0.6, b=0.2)


@model('nerd_glasses', 'Taped Nerd Glasses', 'face')
def nerd_glasses(m):
    for s in (-1, 1):
        m.ring((s * EX, -1.4, 0), 6.4, 1.15, 0x3a2a22, GLOSS, d=(0, 1, 0), n=26, seg=10)
        for a in (35, 215):                      # two little shines instead of glass: the eyes stay free
            m.tube([(s * EX + 5.0 * C(t), -1.7, 5.0 * S(t)) for t in range(a, a + 41, 10)], 0.35, WHITE, GLOSS, seg=6, up=(0, 1, 0))
    m.box((0, -1.9, 1.2), (3.0, 2.4, 3.2), 0xf6f1e2, FELT, r=0.5, b=0.35, rot=(0, 5, 0))
    m.box((0, -1.9, 1.2), (3.3, 2.6, 1.0), 0xe9e2cd, FELT, r=0.3, b=0.2, rot=(0, -12, 0))
    arms(m, 0x3a2a22)


@model('monocle', 'Fancy Monocle', 'face')
def monocle(m):
    m.base = Matrix.Translation((0, 2.6, 0))                    # sits round the eye, not in front of it
    m.ring((EX, -1.4, 0), 6.3, 1.0, GOLD, METAL, d=(0, 1, 0), n=28, seg=10)
    m.ring((EX, -1.9, 0), 5.5, 0.4, 0xfff0b8, METAL, d=(0, 1, 0), n=28, seg=6)
    m.tube([(EX + 5.0 * C(t), -1.6, 5.0 * S(t)) for t in range(30, 81, 10)], 0.4, WHITE, GLOSS, seg=6, up=(0, 1, 0))
    m.ball((EX + 6.2, -1.6, -3.6), 1.1, GOLD, METAL, seg=8, rings=6)
    m.base = Matrix()                                           # the chain lies on the cheek, up to the ear
    P = smooth([(EX + 6.4, 1.4, -4.4)] + [tuple(on_head(*q, 1.0, 'face')) for q in ((-42, -20), (-28, -27), (-13, -25), (-2, -12))], 6)
    for i in range(0, len(P) - 1):
        d = Vector(P[i + 1]) - Vector(P[i])
        m.ring(P[i], 0.85, 0.28, GOLD, METAL, d=tuple(d.cross(Vector((0, 0, 1) if i % 2 else (0, 1, 0)))), n=10, seg=5)


@model('eye_patch', 'Pirate Eye Patch', 'face')
def eye_patch(m):
    m.loft([(-4.8, 0, 7.6, 7.2), (-1.2, 0, 7.5, 7.1), (0.4, 0, 7.0, 6.6), (1.6, 0, 4.4, 4.2), (2.0, 0, 0.5, 0.5)], 0x2b2830, LEATHER, seg=22, n=2, at=(EX, -0.2, -0.2), rot=(90, 0, 0))
    m.tube([(EX + 6.7 * C(t), 0.6, -0.2 + 7.1 * S(t)) for t in range(0, 360, 15)], 0.6, 0x4a4552, LEATHER, seg=6, closed=True, up=(0, 1, 0))
    m.base = Matrix.Translation((EX, -2.1, -0.2))
    m.front(ell(2.0, 1.8, 14, 0, 0.5), 0, 0.5, 0xf4efe2, b=0.2, r=0)
    m.front([(-1.1, -0.8), (1.1, -0.8), (0.9, -2.3), (-0.9, -2.3)], 0, 0.5, 0xf4efe2, b=0.15, r=0.2)
    for s in (-1, 1):
        m.front(ell(0.55, 0.62, 8, s * 0.8, 0.45), -0.42, 0.25, 0x2b2830, b=0, r=0)
    m.base = Matrix()
    # over the forehead, above both ears, round the back; the skull is a ball there
    def on(lon, lat, gap):
        r = 16.1 + gap
        return r * C(lat) * C(lon), 20 + r * C(lat) * S(lon), -0.7 + r * S(lat)
    way = [(-28, 20, 2.2), (0, 29, 1.0), (30, 27, 0.9), (60, 21, 0.9), (90, 18, 1.0), (120, 21, 0.9), (150, 28, 0.9), (180, 35, 0.9), (210, 38, 1.1), (240, 36, 1.8), (262, 31, 2.8)]
    m.tube([(EX + 6.4, 1.6, 3.4)] + [on(*w) for w in way] + [(EX - 3.6, -0.6, 6.0)], 0.75, 0x2b2830, LEATHER, seg=6, n=3, flat=1.5, up=(0, 0, 1))


@model('ski_goggles', 'Ski Goggles', 'face')
def ski_goggles(m):
    o = [(-14.6, 5.4), (0, 7.2), (14.6, 5.4), (15.2, -2), (11, -6.6), (4.4, -6.2), (0, -2.6), (-4.4, -6.2), (-11, -6.6), (-15.2, -2)]
    poly, _ = fillet(o, 3.4, 4)
    y = lambda x: -2.0 + 0.021 * x * x
    # frame
    m.tube([(a, y(a) + 1.4, b) for a, b in poly], 1.7, 0x262a36, FELT, seg=8, closed=True, up=(0, 1, 0))
    m.tube([(a * 0.99, y(a) - 0.2, b * 0.99) for a, b in poly], 1.25, 0xff7a1c, GLOSS, seg=8, closed=True, up=(0, 1, 0))
    # curved mirror lens
    lo = lambda x: max([-6.4 + (0 if 4.4 < abs(x) < 11 else (3.8 * (1 - abs(x) / 4.4) ** 0.8 if abs(x) <= 4.4 else (abs(x) - 11) * 1.05))])
    hi = lambda x: 7.0 - 0.0085 * x * x
    def lens(u, v):
        x = (u - 0.5) * 2 * 14.6
        return x, y(x) - 0.9 - 0.9 * math.sin(math.pi * v) * math.cos(x / 14.6 * 1.4), lo(x) + (hi(x) - lo(x)) * v
    m.sheet(lens, 24, 8, 0.5, lambda c: mix(mix(0xffd84a, 0xff4f8a, max(0, min(1, (c.x + 13) / 20))), 0x5a5cff, max(0, min(1, (c.x + c.z) / 18))), GLOSS)
    strap = [(18.4 * C(a), 20 + 17.8 * S(a), 0.6 + 0.8 * S(a)) for a in range(-38, 219, 12)]
    m.tube(strap, 1.0, 0x2fc2b2, KNIT, seg=8, flat=2.6, up=(0, 0, 1))


@model('snorkel_mask', 'Snorkel Mask', 'face')
def snorkel(m):
    o = [(-12, 6.6), (12, 6.6), (13.6, 0), (10.5, -6.0), (4.2, -6.2), (2.8, -3.2), (-2.8, -3.2), (-4.2, -6.2), (-10.5, -6.0), (-13.6, 0)]
    poly, _ = fillet(o, 3, 4)
    y = lambda x: -1.6 + 0.022 * x * x
    m.tube([(a, y(a) + 2.2, b) for a, b in poly], 1.8, 0x1c8fe0, 0, seg=8, closed=True, up=(0, 1, 0))
    m.tube([(a * 0.98, y(a) - 0.2, b * 0.98) for a, b in poly], 1.2, 0xffd12e, GLOSS, seg=8, closed=True, up=(0, 1, 0))
    for a, b, c, d in ((-8.6, 3.0, -5.4, 5.2), (-9.4, 0.2, -3.6, 4.6), (4.6, 2.6, 8.0, 5.0)):
        m.tube([(a, y(a) - 0.6, b), (c, y(c) - 0.6, d)], 0.4, WHITE, GLOSS, seg=6)
    strap = [(18.4 * C(a), 20 + 17.8 * S(a), 0.8) for a in range(-38, 219, 12)]
    m.tube(strap, 0.8, 0x1c8fe0, 0, seg=8, flat=2.4, up=(0, 0, 1))
    # the pipe runs from the mouth past the ear to above the head
    P = [(3.5, -6.6, -15), (10.5, -6.5, -16.2), (17.6, 1, -14), (21.8, 8, -4), (22.6, 11, 8), (22.0, 13, 22)]
    m.tube(P, [1.7, 1.8, 1.8, 1.8, 1.8, 1.8], 0xffd12e, GLOSS, n=5, seg=12)
    m.lathe([(1.9, 0), (2.4, 0.4), (2.4, 5.6), (1.7, 6.2), (1.3, 5.6), (1.3, 4), (0, 4)], 0xff5a2a, GLOSS, at=(22.0, 13, 21), seg=14)
    m.ball((1.6, -6.4, -14.8), (3.2, 1.9, 1.9), 0x23262f, 0, seg=12, rings=8)
    m.box((19.4, 8.6, 0.8), (2.4, 2.4, 3), 0x23262f, 0, r=0.6, b=0.4)


@model('robot_visor', 'Robot Visor', 'face')
def robot_visor(m):
    c = lambda a, k, z: (19.3 * k * C(a), 20 + 22.6 * k * S(a), z)
    prof = lambda u: 6.4 - 2.2 * abs(2 * u - 1) ** 3
    def shell(u, v):
        a = 185 + 170 * u
        return c(a, 1.0 + 0.05 * math.sin(math.pi * v), 0.4 + prof(u) * (2 * v - 1))
    m.sheet(shell, 34, 8, 1.4, 0xe4ebf2, METAL, rep=(1, 1))
    def glow(u, v):
        a = 203 + 134 * u
        return c(a, 1.075, 0.4 + 3.1 * (2 * v - 1) * (1 - 0.35 * abs(2 * u - 1) ** 4))
    m.sheet(glow, 28, 4, 0.8, lambda q: mix(0x12304a, 0x2be8ff, max(0, 1 - abs(q.z - 0.4) / 3.2) ** 0.7), GLOSS)
    for s in (-1, 1):
        m.ball(c(270 + s * 19, 1.09, 0.6), (2.2, 0.7, 2.2), 0xd6ffff, GLOSS, seg=12, rings=6)
        m.lathe([(0, 0), (5.2, 0), (5.6, 0.8), (5.0, 2.6), (3, 3.0), (0, 3.0)], 0xff7a2a, POLY, at=(s * 18.6, 19, 0), d=(s, 0, 0), seg=18)
        m.lathe([(0, 0), (2.6, 0), (2.4, 0.8), (0, 1)], 0x8fa1b4, METAL, at=(s * 21.4, 19, 0), d=(s, 0, 0), seg=14)
    m.cyl((20.6, 19, 4), (21.6, 20, 15), 0.45, 0x8fa1b4, METAL, seg=8)
    m.ball((21.7, 20, 15.6), 1.4, 0xff4040, GLOSS)


@model('moustache', 'Curly Moustache', 'face')
def moustache(m):
    for s in (-1, 1):
        for k, (dz, dr, c) in enumerate(((0, 0, 0x3b2318), (-0.9, 0.7, 0x4d2f20), (0.9, 0.75, 0x5a3826))):
            P = [(s * 0.4, -7.0, -11.8 + dz * 0.4), (s * 4.4, -7.4, -12.8 + dz), (s * 9, -5.0, -13.0 + dz), (s * 13.2, -2.4, -10.2 + dz * 0.7), (s * 14.4, -1.8, -6.6 + dz * 0.3), (s * 12.0, -2.2, -5.2)]
            m.tube(P, [1.5 - dr * 0.5, 2.6 - dr, 2.2 - dr, 1.5 - dr * 0.7, 0.9 - dr * 0.4, 0.3], c, FUR, n=4, seg=10)


@model('beard', 'Big Beard', 'face')
def beard(m):
    a_, b_ = 0xb4551c, 0xe8832f
    rnd = __import__('random').Random(4)
    # rows of locks from ear to ear, under the mouth; the mouth stays free
    for row in range(3):
        n = [17, 15, 11][row]
        for k in range(n):
            t = -1 + 2 * k / (n - 1)
            x = 15.6 * math.sin(t * 1.5) * [1, 0.94, 0.8][row]
            y = -3.4 + 17.0 * abs(t) ** 2.1 + [0.8, -1.2, -2.6][row]
            z = -19.4 + 11.5 * abs(t) ** 1.7 + [0, -1.0, 0.4][row] * (1 - abs(t))
            L = [15, 11, 7][row] * (1 - 0.5 * abs(t) ** 1.5) + rnd.random() * 1.6
            w = 3.1 - 0.5 * abs(t)
            q = Vector((x * 0.012, -0.12 + 0.05 * row, -1)).normalized()
            p = Vector((x, y, z))
            m.tube([p + Vector((0, 1, 2)), p + q * L * 0.35 + Vector((0, -1.0, 0)), p + q * L * 0.75 + Vector((-t * 1.2, -0.8, 0)), p + q * L + Vector((-t * 2.4, 0.4, 0))],
                   [w * 0.75, w, w * 0.7, 0.3], mix(a_, b_, rnd.random()), FUR, n=2, seg=8)


@model('clown_nose', 'Clown Nose', 'face')
def clown_nose(m):
    m.ball((0, -6.6, -8.6), 4.6, 0xf52b2b, 0, seg=20, rings=14)
    m.ball((-1.4, -10.4, -6.6), (1.1, 0.5, 0.8), 0xffc9c4, GLOSS, seg=8, rings=6)


@model('duck_bill', 'Duck Bill', 'face')
def duck_bill(m):
    # goes over the monkey's nose and mouth like a mask, both halves start at the cheeks
    m.loft([(-1, 0.6, 5.6, 10.6), (5, 0.8, 6.3, 10.4), (11, 0.4, 5.6, 9.6), (15.5, -0.6, 3.2, 9.4), (20, -1.4, 1.9, 10.6), (24, -1.2, 1.4, 10.4), (27, -0.5, 1.0, 7.4), (28.6, 0, 0.3, 2.4)],
           lambda c: mix(0xffb52e, 0xff8a10, max(0, min(1, -c.y / 26))), 0, seg=24, n=3, at=(0, 4.6, -9.6), rot=(90, 0, 0))
    m.loft([(-1, 0.4, 3.0, 9.8), (6, 0.2, 2.8, 9.6), (12, -0.4, 2.2, 8.8), (17, -0.8, 1.7, 9.2), (21, -0.4, 1.1, 8), (23.6, 0.4, 0.3, 2.8)], 0xe5701a, 0, seg=22, n=3, at=(0, 4.6, -15.6), rot=(94, 0, 0))
    for s in (-1, 1):
        m.ball((s * 2.8, -8.6, -4.4), (0.8, 1.7, 0.7), 0x9c4a0c, seg=8, rings=5)
        m.ball((s * 10.3, 2.6, -11.0), (0.7, 1.3, 1.3), 0xff8a10, seg=10, rings=6)
    # the rubber band runs under the ears and round the back of the head
    side = [(-44, -33), (-30, -34), (-14, -35), (2, -35), (18, -33), (34, -28), (50, -24), (66, -22), (90, -21)]
    half = [on_head(a, b, 0.5, 'face') for a, b in side]
    left = [Vector((10.6, 2.6, -11.0))] + half
    m.tube(smooth([tuple(p) for p in left + [Vector((-p.x, p.y, p.z)) for p in reversed(left[:-1])]], 2), 0.5, WHITE, FELT, seg=6, up=(0, 0, 1))


@model('tiki_mask', 'Tiki Mask', 'face')
def tiki(m):
    w = lambda z: 17.5 * (1 - 0.32 * max(0, (-z - 4) / 20) ** 1.8) * (1 - 0.1 * max(0, z / 17) ** 2)
    front = lambda x, z: -9.5 + 0.034 * x * x + 0.006 * (z + 4) ** 2
    def face(u, v):
        z = -24 + 43 * v
        x = (u - 0.5) * 2 * w(z)
        return x, front(x, z), z
    m.tube([(18.1 * C(a), 19.8 + 18.0 * S(a), 2.4) for a in range(-78, 259, 14)], 0.8, 0x6b3a1c, LEATHER, seg=6, flat=1.6, up=(0, 0, 1))      # strap round the head
    m.sheet(face, 24, 26, 1.8, lambda c: mix(0x6b3a1c, 0xa8642f, max(0, min(1, (c.z + 24) / 40))), WOOD, rep=(1, 1),
            keep=lambda u, v: all(((((u - 0.5) * 2 * w(-24 + 43 * v)) - s * 7.6) / 5.0) ** 2 + ((-24 + 43 * v - 0.6) / 4.6) ** 2 > 1 for s in (-1, 1)))
    on = lambda x, z, d=0.4: (x, front(x, z) - d, z)
    for s in (-1, 1):
        for R, r, c in ((5.6, 1.25, 0xffc42e), (7.5, 0.8, 0x21b5a5)):
            m.tube([on(s * 7.6 + R * C(a), 0.6 + R * 0.93 * S(a)) for a in range(0, 360, 18)], r, c, 0, seg=6, closed=True, up=(0, 1, 0))
        m.tube([on(s * 1.6, 8.6, 1), on(s * 7, 11.4, 1.2), on(s * 14.6, 10.0, 1)], [1.8, 2.0, 0.9], 0xe5432b, WOOD, n=3, seg=8)
        for k in range(3):
            m.tube([on(s * (11.4 - k * 0.7), -6.6 - 3.0 * k), on(s * (14.8 - k * 1.3), -5.4 - 3.0 * k)], 0.75, [0xffc42e, WHITE, 0x21b5a5][k], 0, seg=6)
    m.tube([on(0, 7, 0.6), on(0, 0, 2.4), on(0, -6, 3.0)], [1.7, 2.4, 3.2], 0x8a4d25, WOOD, n=3, seg=10)
    m.plate(ell(9.2, 4.2, 26, 0, -15.6, 2.6), 1.2, 0x2a140b, axis='y', x=front(0, -15) - 0.5, r=0, b=0.4)
    m.tube([(9.4 * C(a), front(9.4 * C(a), -15.6) - 1.0, -15.6 + 4.6 * S(a)) for a in range(0, 360, 18)], 1.0, 0xe5432b, WOOD, seg=6, closed=True, up=(0, 1, 0))
    for k in range(6):
        for up in (1, -1):
            x = (k - 2.5) * 2.7
            m.box((x, front(x, -15.6) - 1.4, -15.6 + up * 2.0), (2.3, 1.2, 2.6), WHITE, r=0.3, b=0.2, seg=1)
    for k in range(9):                             # grass hair and feathers on top
        a = (k - 4) * 15
        c = [0x4db848, 0xffc42e, 0xe5432b][k % 3]
        m.leaf([(0, 0), (0.8, 6), (0.4, 12 + 3 * (k % 2)), (-1.5, 17 + 4 * (k % 2) - abs(k - 4))], [1.6, 4.6, 4.4, 0.4], c, FEATHER, ang=90, at=((k - 4) * 3.3, 0.5 + 0.12 * (k - 4) ** 2 - 6.5, 17), t=0.5, nu=2, rot=(0, 0, 0))
