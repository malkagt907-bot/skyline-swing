# Everyday things to hit with. Held like a rod: up = +Z, striking side = +Y. Palm at (0, 0, 0). cm.
# Small things (pen, pencil, scissors, lollipop) are made far too big on purpose: funnier, and readable in VR.
import math
from kit import *
from guns import GUN, DARK, BLACK, STEEL, CUFF, WOODC, WOODD, TAN, RED, YEL, ORG, BLU, GRN, GOLD, CREAM, BAN
from melee import wraps, EDGE, SILVER

PINK, WHITE = 0xff7fa8, 0xfbfbf6


@model('pen', 'Giant Pen', 'fun')
def pen(m):
    m.lathe([(0, -11), (1.0, -10.9), (1.35, -10.4), (1.5, -9.6), (1.5, -1)], BLU, GLOSS, seg=16)
    m.lathe([(1.3, -1.4), (1.62, -1.2), (1.62, 0.2), (1.3, 0.4)], GOLD, METAL, seg=16)
    m.lathe([(1.45, 0), (1.5, 0.4), (1.5, 14), (1.35, 15)], 0x4f9bff, GLOSS, seg=16)
    m.lathe([(1.35, 14.6), (1.45, 15), (0.75, 20.4), (0.7, 20.6)], STEEL, METAL, seg=16)
    m.lathe([(0.55, 20), (0.5, 21.4), (0.32, 22.6)], GOLD, METAL, seg=12)
    m.ball((0, 0, 22.7), 0.42, 0x1b3f9a, seg=10, rings=6)
    m.cyl((0, 0, -12.6), (0, 0, -10.6), 0.75, GOLD, METAL)
    m.plate([(1.2, -9.8), (2.5, -9.8), (2.6, -9), (2.4, -1.6), (2.0, -1), (1.9, -8.4), (1.2, -8.6)], 0.9, GOLD, METAL, b=0.2, r=0.3)
    for k in range(5):
        m.lathe([(1.4, -0.35), (1.68, -0.15), (1.68, 0.15), (1.4, 0.35)], 0x1f5fc4, at=(0, 0, 8.2 + k * 1.15), seg=16)


@model('pencil', 'Giant Pencil', 'fun')
def pencil(m):
    m.lathe([(1.75, -9), (1.75, 19)], YEL, WORN, seg=6, sharp=70)
    for k in range(3):
        a = math.radians(60 * k + 30)
        for s in (-1, 1):
            m.box((s * 1.49 * math.cos(a), s * 1.49 * math.sin(a), 5), (0.16, 0.7, 27.6), 0xf09a1c, r=0.1, b=0.05, rot=(0, 0, math.degrees(a)))
    m.lathe([(1.75, 18.8), (1.7, 19.2), (0.62, 25)], 0xf3cf98, WOOD, seg=12)
    m.lathe([(0.66, 24.7), (0.5, 25.6), (0.16, 27.4), (0, 27.5)], 0x30343c, seg=12)
    m.lathe([(1.6, -12), (1.95, -11.8), (1.95, -11), (1.7, -10.8), (1.7, -10.4), (1.95, -10.2), (1.95, -9.4), (1.7, -8.8)], 0x8fd0a8, METAL, seg=16)
    m.lathe([(0, -15.4), (1.2, -15.2), (1.65, -14.4), (1.7, -11.8)], PINK, PLAIN, seg=16)


@model('frying_pan', 'Frying Pan', 'fun')
def frying_pan(m):
    # the flat bottom hits (+Y); an egg is still in it
    c = 25
    m.lathe([(0, 3.0), (8.6, 3.0), (9.4, 2.7), (11.6, -1.0), (11.9, -1.5), (11.6, -1.8), (11.1, -1.5), (8.9, 1.8), (8.4, 2.1), (0, 2.1)], DARK, HAMMER, at=(0, 0, c), d=(0, 1, 0), seg=30)
    m.plate([(-1.2, 12.6), (1.2, 12.6), (1.5, -6), (1.0, -9.4), (-1.0, -9.4), (-1.5, -6)], 1.9, RED, GLOSS, axis='y', b=0.7, r=0.8)
    m.box((0, 0.1, 13), (2.4, 1.4, 5), CUFF, METAL, r=0.5, b=0.4)
    m.ring((0, 0, -9.9), 0.9, 0.36, CUFF, METAL, d=(0, 1, 0), n=14, seg=6)
    egg = [((5.0 + 0.9 * math.sin(3 * a + 1) + 0.6 * math.cos(5 * a)) * math.cos(a) + 0.6, (5.0 + 0.9 * math.sin(3 * a + 1) + 0.6 * math.cos(5 * a)) * math.sin(a) + c) for a in [2 * math.pi * k / 26 for k in range(26)]]
    m.plate(egg, 1.0, WHITE, axis='y', x=1.8, b=0.4, r=0)
    m.ball((0.9, 1.3, c + 0.4), (2.2, 1.4, 2.2), 0xffb01f, GLOSS)


@model('banana', 'Banana', 'fun')
def banana(m):
    m.tube([(0, 1.2, -7), (0, -0.4, -2), (0, -0.6, 4), (0, 1.0, 10), (0, 4.6, 15.4), (0, 7.4, 17.8)], [1.3, 2.05, 2.4, 2.3, 1.7, 0.9], BAN, SPOTS, n=5, seg=6, sharp=75)
    m.tube([(0, 1.0, -6.4), (0, 2.4, -9.6), (0, 3.2, -11.6)], [1.3, 0.75, 0.95], 0xb9b23c, WOOD, n=3, seg=8)
    m.ball((0, 7.6, 18), 0.85, 0x5a3d1c, seg=8, rings=6)
    m.lathe([(0, -1.2), (1.25, -1.2), (1.2, 0.2), (0, 0.25)], BLU, at=(2.12, -0.5, 4.4), d=(1, 0, 0), seg=16)
    m.lathe([(0, 0), (0.8, 0), (0.76, 0.14), (0, 0.16)], WHITE, at=(2.3, -0.5, 4.4), d=(1, 0, 0), seg=14)


@model('umbrella', 'Umbrella', 'fun')
def umbrella(m):
    m.tube([(0, 6.6, -10.6), (0, 6.4, -13.6), (0, 3.4, -16), (0, 0.4, -13.6), (0, 0, -9), (0, 0, 0), (0, 0, 8)], [1.2, 1.25, 1.25, 1.25, 1.2, 1.1, 1.0], WOODC, WOOD, n=5, seg=12)
    m.cyl((0, 0, 7), (0, 0, 9), 1.3, GOLD, METAL)
    m.cyl((0, 0, 8), (0, 0, 62), 0.55, STEEL, METAL, seg=8)
    def stripes(c):
        a = math.degrees(math.atan2(c.y, c.x)) % 360
        return RED if int((a + 22.5) // 45) % 2 else WHITE
    m.lathe([(0.7, 13), (3.0, 12.4), (3.5, 14), (3.4, 20), (2.9, 30), (2.2, 42), (1.2, 54), (0.6, 57)], stripes, PLAIN, seg=48, lobe=(8, 0.13), size=40)
    m.lathe([(3.1, -0.8), (3.75, -0.7), (3.75, 0.7), (3.1, 0.8)], BLU, at=(0, 0, 19.4), seg=20)
    m.cyl((3.4, 0, 19.4), (4.1, 0, 19.4), 0.8, GOLD, METAL, seg=12)
    m.lathe([(1.0, 55.6), (1.1, 56), (0.6, 58), (0.5, 62.4), (0.2, 63)], CUFF, METAL, seg=12)
    for k in range(8):
        a = 2 * math.pi * k / 8
        m.ball((3.35 * math.cos(a), 3.35 * math.sin(a), 12.6), 0.42, STEEL, METAL, seg=6, rings=4)


@model('guitar', 'Electric Guitar', 'fun')
def guitar(m):
    # held by the neck, the body is the hammer. Strings face -Y, so the hard back hits
    B = smooth([(0, 21), (-4.6, 19.6), (-9.4, 13), (-8.6, 21), (-10.8, 27), (-9.4, 32), (-11.8, 39), (-8, 46.4), (0, 48.4), (8, 46.4), (11.8, 39), (9.4, 32), (10.4, 27), (9.4, 18.6), (4.6, 19.6)], 4)
    m.plate(B, 4.0, RED, GLOSS, axis='y', b=1.0, r=0)
    G = smooth([(1, 24), (-5.4, 25), (-7.4, 33), (-6, 40), (-2, 37), (3.4, 37), (4, 25)], 4)
    m.plate(G, 0.5, WHITE, axis='y', x=-2.1, b=0.15, r=0)
    m.plate([(-1.9, 25.6), (1.9, 25.6), (1.45, -13), (-1.45, -13)], 1.9, 0xe0a050, WOOD, axis='y', x=-1.3, b=0.7, r=0.2)
    m.plate([(-1.8, 26), (1.8, 26), (1.42, -13), (-1.42, -13)], 0.55, 0x5a3017, WOOD, axis='y', x=-2.5, b=0.12, r=0.1)
    for k in range(13):
        z = 24 - 37 * (1 - 0.92 ** (k * 1.35)) * 1.32
        m.box((0, -2.8, z), (3.2, 0.25, 0.32), STEEL, r=0, b=0)
    m.plate([(-1.6, -12.6), (1.6, -12.6), (2.6, -15), (2.6, -21), (0.4, -23.6), (-2.8, -21.6), (-2.6, -15)], 1.6, RED, GLOSS, axis='y', x=-1.1, b=0.5, r=0.8)
    for k in range(3):
        for s in (-1, 1):
            m.cyl((s * 2.4, -1.2, -15 - k * 2.3), (s * 3.9, -1.2, -15 - k * 2.3), 0.35, STEEL, METAL, seg=6)
            m.ball((s * 4.2, -1.2, -15 - k * 2.3), (0.75, 0.55, 0.8), WHITE, GLOSS, seg=8, rings=6)
    for z in (28, 32.4):
        m.box((0, -2.6, z), (5.0, 1.0, 1.7), BLACK, r=0.7, b=0.3)
        for k in range(6):
            m.cyl((-1.75 + k * 0.7, -3.0, z), (-1.75 + k * 0.7, -3.25, z), 0.24, STEEL, METAL, seg=6, b=0)
    m.box((0, -2.7, 37.8), (5.4, 1.2, 1.9), CUFF, METAL, r=0.4, b=0.3)
    for k in range(6):
        x0, x1 = -1.2 + k * 0.48, -1.75 + k * 0.7
        m.tube([(x0, -3.05, -14), (x1, -3.35, 37.6)], 0.09, 0xeef3f8, seg=4, cap=False)
    for x, z in ((6.4, 36), (7.6, 40), (5.2, 42.4)):
        m.cyl((x, -1.8, z), (x, -3.1, z), 0.95, GOLD, METAL, seg=14)
    m.tube([(2.4, -2.8, 38), (4.6, -4.2, 36), (5.2, -4.4, 31)], 0.3, STEEL, METAL, n=3, seg=6)


@model('plunger', 'Plunger', 'fun')
def plunger(m):
    m.tube([(0, 0, -12), (0, 0, 26)], 1.35, 0xe0a050, WOOD, seg=12)
    m.ball((0, 0, -12.2), 1.65, 0xe0a050, WOOD, seg=12)
    m.lathe([(1.4, 22.4), (2.2, 22.6), (2.5, 23.6), (2.4, 25), (3.0, 26), (5.4, 27.6), (6.6, 30.4), (6.7, 33), (7.3, 33.4), (7.5, 34.2), (7.2, 35), (6.4, 35), (5.8, 33), (5.2, 30, 0x8e1d1a), (2.6, 28), (0, 27.6)], RED, PLAIN, seg=26)
    m.lathe([(2.0, 24.8), (2.75, 25), (2.75, 25.5), (2.2, 25.8)], 0xb3241f, seg=20)


@model('fish', 'Slap Fish', 'fun')
def fish(m):
    def skin(c):                                  # belly forward (+Y), dark back
        t = max(0, min(1, (c.y + 3.0) / 6.5))
        return mix(0x2c7fb8, 0x9fdcf0, t * 2) if t < 0.5 else mix(0x9fdcf0, 0xfff1dc, t * 2 - 1)
    m.loft([(-3, 0, 1.6, 1.0), (0, 0, 1.75, 1.2), (5, 0.1, 2.9, 1.9), (13, 0.2, 5.2, 3.0), (21, 0.2, 5.6, 3.3), (28, 0, 4.3, 2.9), (32.5, -0.2, 2.6, 1.9), (34.2, -0.3, 1.2, 0.9)], skin, SCALES, n=3, seg=18, size=24)
    m.plate(smooth([(0, -1.6), (-3.4, -4.6), (-6.4, -10.6)], 3) + smooth([(-2.4, -9.6), (0, -7), (2.4, -9.6)], 3) + smooth([(6.4, -10.6), (3.4, -4.6)], 3), 0.9, 0x2469a8, RIB, b=0.35, r=0.4)
    m.plate(smooth([(-3.6, 11), (-7.4, 11.6), (-9.0, 16), (-7.4, 20.4), (-4.6, 23)], 3), 0.8, 0x2469a8, RIB, b=0.3, r=0.3)
    m.plate(smooth([(4, 9), (6.8, 8), (7.4, 11), (5, 14)], 3), 0.7, 0x2469a8, RIB, b=0.3, r=0.3)
    for s in (-1, 1):
        m.plate([(1.4, 22.4), (3.6, 17.6), (2, 15), (-0.6, 18), (-0.2, 21.6)], 0.6, 0x2e86c9, RIB, b=0.2, r=0.9, at=(s * 3.3, 0, 0), rot=(0, 0, s * 12))
        m.ball((s * 2.35, -1.4, 28.4), 1.5, WHITE, GLOSS, seg=14)
        m.ball((s * 3.2, -1.2, 28.8), 0.85, 0x14171c, GLOSS, seg=12)
        m.tube([(s * 3.05, -3.0, 24.6), (s * 3.35, 0, 23.4), (s * 2.9, 3.0, 24.6)], 0.28, 0x2469a8, n=4, seg=6)
    m.ring((0, -0.2, 34.2), 1.35, 0.6, 0xff9d8a, d=(0, -0.05, 1), n=16)
    m.cyl((0, -0.3, 33.2), (0, -0.3, 34.3), 1.0, 0x5a2030, b=0)


@model('baguette', 'Baguette', 'fun')
def baguette(m):
    m.loft([(-15, 0, 0.7, 0.6), (-13.6, 0, 2.1, 1.9), (-9, 0, 2.7, 2.4), (0, 0, 2.9, 2.6), (14, 0, 3.4, 3.0), (28, 0, 3.5, 3.1), (38, 0, 2.9, 2.6), (43, 0, 1.9, 1.7), (44.6, 0, 0.7, 0.6)], 0xd98a3a, BREAD, n=3, seg=16, size=26)
    for k in range(7):
        z = -8.6 + k * 7.3
        w = 2.75 if k in (0, 6) else 3.2
        m.tube([(-1.7, w * 0.66, z - 2.4), (-0.5, w * 0.9, z - 0.4), (0.5, w * 0.9, z + 1), (1.7, w * 0.66, z + 3)], [0.2, 0.85, 0.85, 0.2], 0xf7dca0, BREAD, n=3, seg=8, flat=0.5, up=(0, 1, 0))
    m.lathe([(2.5, -6), (3.05, -5.8), (3.2, 5.6), (2.9, 6)], WHITE, PLAIN, seg=16, squash=(0.92, 1.0))
    m.lathe([(3.0, -1), (3.2, -0.9), (3.24, 1.6), (3.0, 1.7)], BLU, seg=16, squash=(0.92, 1.0))


@model('keyboard', 'Keyboard', 'fun')
def keyboard(m):
    # held at one short end; keys face -Y
    m.plate([(-6.6, -6), (6.6, -6), (6.6, 36), (-6.6, 36)], 2.2, DARK, POLY, axis='y', b=0.6, r=1.2)
    cols = [WHITE, 0xe7edf3]
    rows = 5
    for r in range(rows):
        x = -5.0 + r * 2.5
        z, k = -4.6, 0
        while z < 34:
            L = 2.35
            c = cols[(r + k) % 2]
            if r == 4 and k == 3:
                L, c = 14.6, WHITE
            if k == 0:
                c = YEL if r % 2 else ORG
            if r == 2 and z > 28:
                L, c = 34.7 - z, GRN
            if (r, k) in ((1, 2), (2, 1), (2, 2), (2, 3)):
                c = RED                            # W A S D
            if z + L > 34.9:
                break
            m.box((x, -1.5, z + L / 2), (2.1, 1.5, L - 0.25), c, PLAIN, r=0.35, b=0.3, seg=1)
            z += L; k += 1
    m.tube([(0, 0, 35.6), (0, 0.4, 39), (3, 1, 41), (6.4, 0.6, 38), (9, 0.4, 32), (8.4, 0.8, 26)], 0.45, BLACK, n=5, seg=8)
    m.box((8.3, 0.8, 24.6), (2.2, 1.1, 3), CUFF, METAL, r=0.3, b=0.25)


@model('stop_sign', 'Stop Sign', 'fun')
def stop_sign(m):
    m.cyl((0, 0, -16), (0, 0, 52), 1.3, CUFF, METAL, seg=12)
    for k in range(9):
        m.cyl((0, 0.9, -12 + k * 5), (0, 1.36, -12 + k * 5), 0.5, DARK, seg=8, b=0.1)
    c = 46
    oct_ = lambda r: [(r * math.cos(math.radians(22.5 + 45 * k)), c + r * math.sin(math.radians(22.5 + 45 * k))) for k in range(8)]
    m.plate(oct_(14.8), 0.8, CUFF, METAL, axis='y', x=1.4, b=0.3, r=0.8)
    m.plate(oct_(15), 0.8, WHITE, WORN, axis='y', x=2.0, b=0.3, r=0.8)
    m.plate(oct_(13.7), 1.0, RED, WORN, axis='y', x=2.1, b=0.12, r=0.6)
    m.text('STOP', 9.6, 0.5, (0, 2.65, c), (90, 0, 180), WHITE)
    for z in (38, 54):
        m.cyl((0, 1, z), (0, 3.0, z), 0.8, STEEL, METAL, seg=8, b=0.2)
    m.lathe([(0, 0), (3.6, 0.3), (4.4, 1.6), (3.4, 3.4), (1.6, 4.4), (0, 4.6)], 0x8b8f96, HAMMER, at=(0, 0, -15.2), d=(0, 0, -1), seg=12, lobe=(3, 0.12))


@model('lollipop', 'Giant Lollipop', 'fun')
def lollipop(m):
    m.cyl((0, 0, -13), (0, 0, 20), 0.95, WHITE, PLAIN, seg=12)
    c = 28
    m.lathe([(0, -2.0), (6.6, -2.0), (8.0, -1.4), (8.6, 0), (8.0, 1.4), (6.6, 2.0), (0, 2.0)], PINK, GLOSS, at=(0, 0, c), d=(0, 1, 0), seg=30)
    for s in (-1, 1):
        for ph, col in ((0, WHITE), (2 * math.pi / 3, 0xff3f74), (4 * math.pi / 3, 0x57d0e8)):
            pts = []
            for k in range(15):
                t = k / 14
                a = ph + t * 3.6 * s
                r = 0.5 + 6.6 * t
                pts.append((r * math.cos(a), s * (1.95 - 0.35 * max(0, t - 0.8) * 5), c + r * math.sin(a)))
            m.tube(pts, [0.4 + 0.75 * k / 14 for k in range(15)], col, GLOSS, seg=8, flat=0.42, up=(0, 1, 0))
    for s in (-1, 1):                               # ribbon bow
        m.tube([(0, 1.2, 17.4), (s * 3, 1.5, 19.4), (s * 4.6, 1.4, 17.4), (s * 3, 1.5, 15.6), (0, 1.2, 17.4)], 0.8, BLU, n=5, seg=8, flat=0.4, up=(0, 1, 0))
        m.tube([(0, 1.2, 17), (s * 1.6, 1.5, 14), (s * 2.4, 1.3, 11.4)], 0.8, BLU, n=4, seg=8, flat=0.35, up=(0, 1, 0))
    m.ball((0, 1.4, 17.4), 1.1, 0x4f9bff, seg=10, rings=6)


@model('scissors', 'Giant Scissors', 'fun')
def scissors(m):
    for s in (-1, 1):
        m.base = Matrix.Translation((s * 0.42, 0, 9)) @ Matrix.Rotation(math.radians(s * 11), 4, 'X') @ Matrix.Translation((0, 0, -9))
        # edge faces the other blade
        m.blade([(-s * 0.3, 8), (-s * 0.5, 16), (-s * 0.6, 24), (s * 0.4, 32)], [(s * 2.3, 8), (s * 2.3, 16), (s * 1.9, 24), (s * 0.4, 32)], 0.8, SILVER, EDGE, n=3, grind=0.35)
        m.plate([(-1.5, 6), (1.5, 6), (1.7, 11), (-1.7, 11)], 0.8, SILVER, METAL, b=0.2, r=0.7)
        m.tube([(0, 0, 8), (0, -s * 0.6, 4), (0, -s * 0.9, 2.4)], [1.1, 1.2, 1.3], ORG, GLOSS, n=3, seg=10)
        m.tube([(0, -s * 0.6 + 2.9 * math.cos(a) - s * 1.6, -3.6 + (5.6 if s > 0 else 4.6) * math.sin(a) + (0 if s > 0 else 0.8)) for a in [2 * math.pi * k / 22 for k in range(22)]],
               1.05, ORG, GLOSS, closed=True, seg=10)
    m.base = Matrix()
    m.cyl((-1.2, 0, 9), (1.2, 0, 9), 1.15, GOLD, METAL)
    m.box((1.2, 0, 9), (0.3, 1.6, 0.35), DARK, r=0, b=0, rot=(30, 0, 0))
