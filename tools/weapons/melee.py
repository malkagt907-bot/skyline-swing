# Blades and blunt weapons. Held like a rod: up = +Z, cutting edge / striking side = +Y. Palm at (0, 0, 0). cm.
import math
from kit import *
from guns import GUN, DARK, BLACK, STEEL, CUFF, WOODC, WOODD, TAN, RED, YEL, ORG, BLU, GRN, GOLD, CREAM

SILVER, EDGE = 0xb4c3d2, 0xf2f8ff


def wraps(m, r, z0, z1, col, n=6, t=0.5, tile=WRAP, seg=14, sy=1.0):
    for k in range(n):
        z = z0 + (z1 - z0) * (k + 0.5) / n
        m.lathe([(r * 0.8, -(z1 - z0) / n * 0.5), (r + t * 0.6, -(z1 - z0) / n * 0.42), (r + t, 0), (r + t * 0.6, (z1 - z0) / n * 0.42), (r * 0.8, (z1 - z0) / n * 0.5)],
                col, tile, at=(0, 0, z), seg=seg, squash=(1, sy), d=(0.05 * (-1) ** k, 0, 1))


@model('katana', 'Katana', 'blades')
def katana(m):
    m.lathe([(0, -19.4), (1.5, -19.2), (1.7, -18.6), (1.62, -14), (1.55, -6), (1.62, 5)], CREAM, ITO, seg=16, squash=(0.82, 1.12), size=9)
    m.lathe([(0, -20.4), (1.6, -20.2), (1.95, -19.6), (1.95, -18), (1.7, -17.8)], GOLD, METAL, seg=16, squash=(0.82, 1.12))
    m.lathe([(1.7, 4.2), (1.95, 4.4), (1.95, 5.8), (1.7, 6)], GOLD, METAL, seg=16, squash=(0.82, 1.12))
    m.lathe([(1.4, 6), (3.7, 6), (4.0, 6.3), (4.0, 6.8), (3.7, 7.1), (1.4, 7.1)], BLACK, HAMMER, seg=24, lobe=(4, 0.06))
    m.ring((0, 0, 6.55), 3.95, 0.35, GOLD, METAL, d=(0, 0, 1), n=24, seg=6)
    m.box((0, 0, 8), (1.0, 3.5, 2.2), GOLD, METAL, r=0.3, b=0.25)
    E = [(1.55, 8), (1.6, 25), (0.8, 43), (-0.9, 60), (-2.6, 70), (-5.0, 76)]
    B = [(-1.5, 8), (-1.5, 25), (-2.3, 43), (-3.9, 60), (-5.2, 70), (-5.6, 76)]
    m.blade(E, B, 0.95, SILVER, EDGE, n=5, grind=0.36, back=0.6)
    # red cord with a tassel
    m.tube([(1.2, -1, 4.6), (2.6, -2.8, 3), (2.4, -3.6, -1), (2.8, -3.4, -5)], 0.36, RED, WRAP, n=4, seg=7)
    m.lathe([(0, 0), (0.8, 0.2), (0.85, 1), (0.6, 1.4), (1.1, 5), (0, 4.6)], RED, WRAP, at=(2.8, -3.4, -4.6), d=(0, 0, -1), seg=8)


@model('combat_knife', 'Combat Knife', 'blades')
def combat_knife(m):
    m.plate(smooth([(-1.7, 4.4), (-1.9, 0), (-1.6, -4), (-2, -7.4)], 3) + smooth([(1.9, -7.4), (1.3, -5), (1.9, -3), (1.4, -1), (1.9, 1), (1.6, 4.4)], 3), 2.7, BLACK, CHECK, b=0.9, r=0.4)
    m.box((0, 0, -7.9), (2.8, 4.4, 1.5), CUFF, METAL, r=0.6, b=0.5)
    m.plate([(-3, 4.2), (3.4, 4.2), (4, 5), (3.4, 5.8), (-2.6, 5.8), (-3.2, 5)], 2.5, GUN, METAL, b=0.5, r=0.4)
    m.blade([(1.8, 5.6), (1.9, 12), (1.9, 17), (0.8, 21.4), (-1.7, 25)], [(-1.8, 5.6), (-1.8, 12), (-1.8, 17), (-1.4, 21), (-1.7, 25)], 0.85, 0x8b9bb0, EDGE, n=4, grind=0.4)
    for k in range(6):                              # saw teeth on the back
        z = 7.4 + k * 1.35
        m.plate([(-1.4, z), (-1.4, z + 1.3), (-2.45, z + 0.95)], 0.55, 0x8b9bb0, METAL, b=0.08, r=0.06)
    m.screws([(0, 2.6), (0, -5.6)], 1.3, STEEL, 0.5)


@model('kitchen_knife', 'Kitchen Knife', 'blades')
def kitchen_knife(m):
    m.plate(smooth([(-1.5, 5.4), (-1.6, 0), (-1.8, -5), (-1.4, -7.6)], 3) + smooth([(1.7, -8.2), (1.5, -5), (1.1, 0), (1.4, 5.4)], 3), 2.3, RED, GLOSS, b=0.85, r=0.6)
    m.box((0, 0, 5.8), (2.0, 3.3, 1.5), STEEL, METAL, r=0.4, b=0.4)
    m.blade([(3.6, 6.4), (3.7, 13), (3.0, 20), (1.2, 26), (-1.5, 30)], [(-1.4, 6.4), (-1.4, 13), (-1.4, 20), (-1.4, 26), (-1.5, 30)], 0.7, 0xc8d5e2, EDGE, n=4, grind=0.45)
    m.screws([(0, 3), (-0.1, -1), (-0.1, -5)], 1.1, STEEL, 0.55)


@model('cleaver', 'Cleaver', 'blades')
def cleaver(m):
    m.lathe([(0, -8), (1.7, -7.8), (1.9, -7), (1.6, -3), (1.55, 1), (1.35, 5.6)], WOODC, WOOD, seg=14, squash=(0.8, 1.1))
    m.cyl((0, 0, 5), (0, 0, 7), 1.45, GOLD, METAL)
    m.plate([(-1.6, 6.6), (1.6, 6.6), (2.4, 9.4), (9.2, 9.6, 0.1), (9.2, 26, 0.1), (-1.8, 27, 1.6)], 0.8, 0x9fb0c3, WORN, b=0.25, r=0.5)
    m.blade([(10.7, 9.6), (11, 15), (11, 21), (10.7, 25.8)], [(8.6, 9.6), (8.6, 15), (8.6, 21), (8.6, 25.95)], 0.8, 0x9fb0c3, EDGE, n=2, grind=0.95, back=1)
    m.lathe([(1.0, -0.52), (1.5, -0.52), (1.5, 0.52), (1.0, 0.52)], 0x5d6d80, at=(0, 0.8, 23.6), d=(1, 0, 0), seg=16)
    m.cyl((-0.45, 0.8, 23.6), (0.45, 0.8, 23.6), 1.02, 0x20252d, b=0, seg=16)


@model('machete', 'Machete', 'blades')
def machete(m):
    m.plate(smooth([(-1.6, 5), (-1.7, 0), (-1.8, -5), (-2.6, -8.6)], 3) + smooth([(2.6, -8.8), (1.7, -5.4), (1.5, 0), (1.7, 5)], 3), 2.6, ORG, RIB, b=0.9, r=0.6)
    m.blade([(1.7, 4.6), (2.0, 16), (3.2, 28), (4.6, 38), (3.4, 45), (-1.6, 49)], [(-1.6, 4.6), (-1.5, 16), (-1.2, 28), (-1.0, 38), (-1.2, 45), (-1.6, 49)], 0.8, 0x7f91a6, EDGE, HAMMER, n=4, grind=0.34)
    m.box((0, 0, 5), (2.2, 3.7, 1.4), BLACK, METAL, r=0.4, b=0.4)
    m.screws([(0, 2.4), (0, -2.4)], 1.25, STEEL, 0.6)
    m.tube([(0, -0.6, -7.6), (0.4, 1.4, -11), (0, 0.4, -14), (-0.6, -1.6, -11.6), (0, -0.8, -7.6)], 0.32, GRN, WRAP, n=5, seg=6)


@model('sword', 'Knight Sword', 'blades')
def sword(m):
    m.lathe([(1.35, -9), (1.5, -4), (1.45, 5)], 0x7a3f22, LEATHER, seg=14)
    wraps(m, 1.35, -8.4, 4.6, 0x8f4d28, 7, 0.3, LEATHER)
    m.ball((0, 0, -11), (2.3, 2.3, 2.3), GOLD, METAL)
    for s in (-1, 1):
        m.ball((s * 1.75, 0, -11), (0.9, 1.2, 1.2), RED, GLOSS, seg=10, rings=6)
    m.tube([(0, -9.6, 7.6), (0, -5, 5.8), (0, 0, 5.6), (0, 5, 5.8), (0, 9.6, 7.6)], [1.3, 1.05, 1.5, 1.05, 1.3], GOLD, METAL, n=4, seg=12)
    for s in (-1, 1):
        m.ball((0, s * 10, 7.9), 1.6, GOLD, METAL, seg=12)
        m.ball((s * 1.3, 0, 5.8), (0.9, 1.3, 1.3), BLU, GLOSS, seg=12, rings=6)
    m.blade([(3.0, 6), (2.9, 25), (2.6, 48), (2.0, 57), (0, 64)], [(-3.0, 6), (-2.9, 25), (-2.6, 48), (-2.0, 57), (0, 64)], 1.35, SILVER, 0xdbe6f0, n=4, double=True)
    m.box((0, 0, 25), (1.5, 1.0, 36), 0x7f91a6, METAL, r=0.45, b=0.2)


@model('axe', 'Fire Axe', 'blades')
def axe(m):
    m.tube([(0, -0.8, -11), (0, 0.4, -6), (0, 0.2, 4), (0, -0.2, 20), (0, 0, 38)], [1.9, 1.5, 1.4, 1.35, 1.4], WOODC, WOOD, n=4, seg=12, flat=0.8)
    m.plate([(-2.6, 30), (2.4, 30), (6, 28.6), (9.6, 26, 0.4), (10.6, 31.5), (10.6, 35), (9.6, 40.4, 0.4), (6, 37.6), (2.4, 36.4), (-2.6, 36.4)], 3.0, RED, WORN, b=0.9, r=1.0)
    m.blade([(10.9, 25), (12.6, 29), (12.8, 33.2), (12.6, 37.4), (10.9, 41.4)], [(9.2, 26.2), (9.6, 29.6), (9.7, 33.2), (9.6, 36.8), (9.2, 40.2)], 2.0, STEEL, EDGE, n=4, grind=0.85, back=1)
    m.plate([(-2, 30.6), (-2, 35.8), (-6, 34.6), (-9, 32.4), (-6, 31.8)], 2.2, STEEL, METAL, b=0.7, r=0.5)
    m.cyl((0, 0, 37), (0, 0, 39), 1.8, CUFF, METAL)
    wraps(m, 1.45, -8.5, 3.5, BLACK, 8, 0.32, LEATHER, sy=1)


@model('kunai', 'Kunai', 'blades')
def kunai(m):
    m.lathe([(1.0, -5), (1.0, 5.6)], BLACK, seg=12)
    wraps(m, 0.95, -5, 5, CREAM, 8, 0.4)
    m.ring((0, 0, -7.6), 2.2, 0.62, GUN, METAL, d=(1, 0, 0), n=22)
    m.lathe([(0.9, 5), (1.6, 5.2), (1.6, 6.4), (0.9, 6.8)], GUN, METAL, seg=12)
    m.blade([(0.9, 6.4), (3.3, 10.6), (2.3, 16), (0, 25)], [(-0.9, 6.4), (-3.3, 10.6), (-2.3, 16), (0, 25)], 1.5, GUN, 0x8fa1b6, n=3, double=True)
    m.tube([(0, -0.6, -9.4), (0.8, -2.4, -12), (0.2, -1.6, -15.6), (0.9, -3.4, -19)], 0.8, RED, WRAP, n=4, seg=8, flat=0.35)


@model('baseball_bat', 'Baseball Bat', 'blunt')
def bat(m):
    m.lathe([(0, -13), (2.2, -12.8), (2.4, -12), (1.6, -10.8), (1.3, -9), (1.35, 4), (1.7, 18), (2.7, 32), (3.35, 42), (3.4, 54), (3.1, 57), (2.0, 58.6), (0, 59)], 0xe0a050, WOOD, seg=18, size=30)
    m.lathe([(1.3, -10), (1.5, -9.8), (1.55, 6), (1.35, 6.4)], BLU, WRAP, seg=16)
    m.lathe([(2.0, 19.5), (1.98, 19.6), (2.12, 20.8), (2.0, 20.9)], RED, seg=18)
    m.lathe([(3.0, 34.5), (2.98, 34.5), (3.3, 38.8), (3.1, 38.9)], RED, seg=18)
    m.lathe([(3.1, 39.8), (3.35, 39.8), (3.42, 40.9), (3.1, 40.9)], RED, seg=18)


@model('hammer', 'Hammer', 'blunt')
def hammer(m):
    m.tube([(0, 0, -9), (0, 0.2, -4), (0, 0, 4), (0, 0, 22)], [1.75, 1.65, 1.35, 1.2], WOODC, WOOD, n=4, seg=12, flat=0.8)
    wraps(m, 1.45, -8, 4, RED, 7, 0.45, RIB)
    m.box((0, 0, 21.6), (3.4, 4.4, 4), GUN, METAL, r=0.8, b=0.7)
    m.cyl((0, 2, 21.8), (0, 5.4, 21.8), 1.5, GUN, METAL)
    m.cyl((0, 5, 21.8), (0, 8.2, 21.8), 2.3, STEEL, METAL, b=0.5, seg=18)
    for s in (-1, 1):
        m.tube([(s * 0.6, -1.6, 22), (s * 1.0, -5, 22.4), (s * 1.5, -8, 20.8), (s * 1.8, -10, 18.2)], [1.4, 1.1, 0.8, 0.45], STEEL, METAL, n=4, seg=8, flat=0.75)
    m.cyl((0, 0, 23), (0, 0, 24.2), 1.1, WOODC, WOOD)


@model('sledgehammer', 'Sledgehammer', 'blunt')
def sledge(m):
    m.tube([(0, 0, -16), (0, 0, 0), (0, 0, 44)], [1.8, 1.6, 1.5], YEL, WORN, n=3, seg=14)
    wraps(m, 1.65, -14, 5, BLACK, 9, 0.45, RIB)
    m.plate([(-9, 38), (-9.6, 38.6), (-9.6, 45.6), (-9, 46.2), (9, 46.2), (9.6, 45.6), (9.6, 38.6), (9, 38)], 8.2, GUN, HAMMER, b=1.5, r=0.6)
    for s in (-1, 1):
        m.box((0, s * 9.6, 42.1), (7.6, 1.6, 7.6), STEEL, METAL, r=1.4, b=0.6)
        m.box((0, s * 6, 42.1), (8.7, 1.6, 8.7), RED, WORN, r=1.6, b=0.4)
    m.cyl((0, 0, 45.4), (0, 0, 47.4), 2.1, CUFF, METAL)
    m.ball((0, 0, -16.6), 2.1, BLACK, POLY)


@model('mace', 'Spiked Mace', 'blunt')
def mace(m):
    m.tube([(0, 0, -10), (0, 0, 30)], 1.35, WOODD, WOOD, seg=12)
    wraps(m, 1.35, -9, 5, 0xa0592d, 7, 0.4, LEATHER)
    m.ball((0, 0, -10.8), 1.9, GUN, HAMMER, seg=12)
    m.lathe([(1.4, 24), (2.1, 24.4), (2.1, 27), (1.5, 28)], GOLD, METAL)
    m.ball((0, 0, 33), 5.6, GUN, HAMMER, seg=20, rings=12)
    g = (1 + 5 ** 0.5) / 2
    V = [(a, b * g, 0) for a in (-1, 1) for b in (-1, 1)] + [(0, a, b * g) for a in (-1, 1) for b in (-1, 1)] + [(a * g, 0, b) for a in (-1, 1) for b in (-1, 1)]
    for v in V:
        d = Vector(v).normalized()
        if d.z < -0.8:
            continue
        m.lathe([(1.7, 0), (1.75, 0.5), (1.35, 0.9), (0.3, 4.2), (0, 4.4)], STEEL, METAL, at=tuple(Vector((0, 0, 33)) + d * 5.1), d=tuple(d), seg=10)


@model('nunchucks', 'Nunchucks', 'blunt')
def nunchucks(m):
    def stick(base):
        m.base = base
        m.lathe([(0, -13), (1.7, -12.8), (1.9, -12.2), (1.75, -4), (1.5, 11), (1.2, 12), (0, 12.2)], BLACK, GLOSS, seg=14)
        for z in (-11, -9.4, 9.6):
            m.lathe([(1.5, -0.45), (2.02 - 0.02 * z, -0.4), (2.02 - 0.02 * z, 0.4), (1.5, 0.45)], GOLD, METAL, at=(0, 0, z), seg=14)
        m.lathe([(1.7, -7.6), (1.92, -7.4), (1.75, 1), (1.6, 1.2)], RED, ITO, seg=14)
        m.cyl((0, 0, 11.6), (0, 0, 13), 0.9, CUFF, METAL)
    stick(Matrix())
    stick(Matrix.Translation((0, 17, 5)) @ Matrix.Rotation(math.radians(-24), 4, 'X'))
    m.base = Matrix()
    P = smooth([(0, 0, 13.4), (0, 1.6, 17.4), (0, 6.5, 20.6), (0, 13.5, 21.6), (0, 21, 20.4), (0, 22.6, 17.2)], 12)
    L, last, k = 0, -1.3, 0
    for i in range(1, len(P)):
        L += (Vector(P[i]) - Vector(P[i - 1])).length
        if L - last > 1.95:
            t = (Vector(P[i]) - Vector(P[i - 1])).normalized()
            s = Vector((1, 0, 0)) if k % 2 else t.cross(Vector((1, 0, 0)))
            c = Vector(P[i])
            m.tube([tuple(c + t * (1.35 * math.cos(a)) + s * (0.75 * math.sin(a))) for a in [2 * math.pi * j / 10 for j in range(10)]], 0.36, STEEL, METAL, closed=True, seg=6, up=tuple(t.cross(s)))
            last, k = L, k + 1


@model('crowbar', 'Crowbar', 'blunt')
def crowbar(m):
    m.tube([(0, 0.6, -14.6), (0, 0, -11), (0, 0, 0), (0, 0, 30), (0, 1.2, 36), (0, 5.4, 39.2), (0, 9.6, 36.6), (0, 11.2, 33)],
           [1.0, 1.25, 1.25, 1.25, 1.25, 1.25, 1.1, 0.7], RED, WORN, n=5, seg=6)
    m.plate([(0.2, -13), (1.6, -13), (3.2, -17.4), (2.2, -18), (-0.6, -14.6)], 2.6, STEEL, METAL, b=0.4, r=0.3)
    for s in (-1, 1):
        m.plate([(9.6, 36), (11.6, 35.4), (13, 30.4), (12.2, 30), (10, 33)], 1.0, STEEL, METAL, x=s * 0.85, b=0.3, r=0.3)
    wraps(m, 1.2, -6, 6, BLACK, 7, 0.45, RIB)


@model('wrench', 'Wrench', 'blunt')
def wrench(m):
    m.plate([(-1.5, -9), (1.5, -9), (1.3, 18), (-1.3, 18)], 1.5, CUFF, METAL, b=0.45, r=0.5)
    m.plate([(-0.75, -5), (0.75, -5), (0.65, 14), (-0.65, 14)], 1.75, GUN, METAL, b=0.15, r=0.6)
    m.lathe([(1.5, -1), (3.0, -1), (3.3, -0.7), (3.3, 0.7), (3.0, 1), (1.5, 1), (1.5, -1)], CUFF, METAL, at=(0, 0, -11), d=(1, 0, 0), seg=20)
    jaw = circle(0, 21.5, 4.7, 26, 118, 420)
    m.plate(jaw + [(1.5, 24.4, 0.3), (1.5, 21, 0.8), (-1.6, 21, 0.8), (-1.6, 24.4, 0.3)], 2.0, STEEL, METAL, b=0.4, r=0.25)
    for s in (-1, 1):
        m.box((s * 0.55, 0, 0), (1.1, 3.7, 10), BLU, RIB, r=1.0, b=0.45)


@model('brass_knuckles', 'Brass Knuckles', 'blunt')
def knuckles(m):
    # the fingers go through along x, the spikes face +Y
    for k in range(4):
        z = 3.9 - k * 2.6
        m.ring((0, 2.2 - 0.18 * (k - 1.4) ** 2, z), 1.45, 0.62, GOLD, METAL, d=(1, 0, 0), n=20, seg=10)
        m.lathe([(1.0, 0), (1.05, 0.6), (0.35, 2), (0, 2.1)], 0xffd873, METAL, at=(0, 3.9 - 0.18 * (k - 1.4) ** 2, z), d=(0, 1, 0), seg=10)
    m.tube([(0, 0.6, 5), (0, -1.2, 4.2), (0, -2.8, 3), (0, -3.3, 0), (0, -2.8, -3), (0, -1.2, -4.2), (0, 0.3, -5)], [0.65, 0.75, 1.0, 1.25, 1.0, 0.75, 0.65], GOLD, METAL, n=4, seg=12)
    for z in (1.7, -1.7):
        m.tube([(0, 0.9, z * 0.75), (0, -2.8, z)], 0.6, GOLD, METAL, seg=10)
