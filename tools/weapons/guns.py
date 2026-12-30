# Guns and things that shoot. Barrel = +Y, the grip sits in the palm at (0, 0, 0). Outlines are (y, z) in cm.
import math
from kit import *

GUN, DARK, BLACK = 0x4b586b, 0x343d4b, 0x272d37         # blue-grey gun metals (match the monkey's cuffs)
STEEL, CUFF = 0xc3cfdb, 0x93a5b9
WOODC, WOODD, TAN = 0xb9692f, 0x8a4a22, 0xd8b070
RED, YEL, ORG, BLU, GRN, GOLD, CREAM = 0xe5392f, 0xffc52e, 0xff8527, 0x2f7be8, 0x53b548, 0xf4b52f, 0xf7e8c8


def pistol_grip(m, col, tile=CHECK, w=3.4, z=4.5, len_=11, lean=3.6, y0=-2.4, y1=2.2):
    m.plate([(y0, z), (y1, z), (y1 - 0.5, z - 3.2), (y1 - lean, z - len_), (y0 - lean - 0.3, z - len_ + 0.9), (y0 - 0.9, z - 3.4)],
            w, col, tile, b=1.1, r=0.9)


@model('ak47', 'AK-47', 'guns')
def ak47(m):
    pistol_grip(m, WOODD, WOOD)
    m.plate([(-7, 4), (18, 4), (18, 9), (-7, 9)], 4.4, GUN, WORN, b=0.5, r=0.6)
    m.plate([(-6.6, 8.6), (15.5, 8.6), (15.5, 10.6), (14, 11.4), (-4.5, 11.4), (-6.6, 10)], 3.9, DARK, METAL, b=1.1, r=0.6)
    for y in (-2, 2, 6, 10):
        m.box((0, y, 11.25), (3.0, 0.9, 0.7), GUN, METAL, r=0.2, b=0.25)
    m.plate([(-6.5, 9), (-6.5, 4.6), (-12, 2.9), (-29, -1.8), (-31, -0.6), (-31, 8), (-29.6, 8.6), (-14, 8.6)], 3.9, WOODC, WOOD, b=1.1, r=1.1)
    m.plate([(-30.6, -1.9), (-32, -1.4), (-32, 8.2), (-30.6, 8.7)], 4.0, DARK, METAL, b=0.4, r=0.4)
    m.plate([(18, 4.3), (31, 4.9), (31, 8.3), (18, 8.6)], 4.6, WOODC, WOOD, b=1.4, r=0.6)
    m.plate([(18.4, 9.2), (30.6, 9.2), (30.6, 11.2), (18.4, 11.8)], 3.6, WOODC, WOOD, b=1.2, r=0.7)
    m.slab(30.6, 33, 4.6, 11.4, 3.6, GUN, METAL, b=0.6)
    m.slab(15, 18.6, 8.4, 12.2, 3.6, GUN, METAL, b=0.6)
    m.box((0, 16.8, 12.7), (2.2, 3.4, 0.8), DARK, METAL, rot=(8, 0, 0))
    m.pipe((0, 32, 7), (0, 53, 7), 1.0, 0.55, CUFF, METAL)
    m.cyl((0, 33, 10), (0, 40, 10), 1.0, GUN, METAL)
    m.plate([(38, 6), (42, 6), (41, 11), (38, 11)], 2.2, GUN, METAL, b=0.5, r=0.5)
    m.plate([(45.5, 6), (49.5, 6), (48.4, 12.8), (46.6, 12.8)], 1.8, GUN, METAL, b=0.4, r=0.4)
    m.ring((0, 47.5, 13), 1.15, 0.36, DARK, METAL, d=(0, 1, 0), n=14, seg=6)
    m.pipe((0, 51, 7), (0, 56, 7), 1.5, 0.8, DARK, METAL)
    mag = smooth([(8.2, 5), (8.6, -1.5), (11.5, -8), (16, -13.2)], 5) + smooth([(20.6, -10.4), (16.6, -5.6), (14.8, -0.5), (14.6, 5)], 5)
    m.plate(mag, 3.0, ORG, WORN, b=0.6, r=0.5)
    for t in (0.0, 1.0, 2.0):
        z = -0.8 - t * 3.9
        y = 11.6 + t * t * 0.75 + t * 0.7
        for s in (-1, 1):
            m.box((s * 1.5, y, z), (0.7, 4.6, 0.8), 0xffa04a, PLAIN, rot=(12 + 12 * t, 0, 0), r=0.3, b=0.25)
    m.guard(1.6, 8.4, 4.3, 4.2, GUN, METAL)
    m.trigger(3.6, 4)
    m.box((2.5, 2, 6.4), (0.5, 9, 1.0), CUFF, METAL, rot=(-7, 0, 0))
    m.cyl((1.5, 10, 9.4), (4.3, 10.4, 9.4), 0.6, STEEL, METAL)
    m.screws([(-4.8, 6), (13, 5.6), (16.4, 6.6)], 2.2)


@model('m4', 'M4', 'guns')
def m4(m):
    pistol_grip(m, DARK, CHECK, lean=3.2)
    m.plate([(-7, 5.2), (-4, 4), (8, 4), (8, 2), (14.6, 2), (15, 5), (15, 8.4), (-7, 8.4)], 4.2, GUN, WORN, b=0.5, r=0.6)
    m.plate([(-7.4, 8), (17, 8), (17, 11.6), (-6, 11.6), (-7.4, 10.6)], 4.0, DARK, METAL, b=0.6, r=0.5)
    m.rail(-6, 38, 11.5, BLACK, step=1.9)
    m.plate([(17, 5.6), (37, 5.8), (38, 6.6), (38, 10.8), (37, 11.6), (17, 11.6)], 5.0, TAN, POLY, b=1.3, r=0.5)
    for s in (-1, 1):
        for y in range(5):
            m.box((s * 2.45, 20 + y * 3.8, 8.7), (0.35, 2.5, 1.5), BLACK, PLAIN, r=0.7, b=0.12, seg=2)
    m.pipe((0, 37, 8.7), (0, 50, 8.7), 0.95, 0.5, CUFF, METAL)
    m.plate([(39, 7.6), (44, 7.6), (42.2, 14.4), (41, 14.4)], 1.7, DARK, METAL, b=0.4, r=0.4)
    m.pipe((0, 48.5, 8.7), (0, 54, 8.7), 1.45, 0.75, DARK, METAL)
    for y in (49.8, 51.2, 52.6):
        m.ring((0, y, 8.7), 1.4, 0.2, BLACK, d=(0, 1, 0), n=12, seg=5)
    m.cyl((0, -7, 8.6), (0, -20, 8.6), 1.7, CUFF, METAL)
    m.plate([(-12, 10.6), (-25, 10.8), (-27, 10), (-27.4, 0.6), (-26, -0.4), (-24, 0), (-21.4, 5.4), (-12, 6.4)], 3.9, TAN, POLY, b=1.0, r=1.0)
    m.plate([(-26.6, -0.6), (-28.6, 0), (-28.6, 10.4), (-26.6, 10.8)], 4.1, BLACK, RIB, b=0.5, r=0.5)
    m.plate([(8.6, 3), (14.2, 3), (15.2, -5), (16.6, -11), (11.2, -12), (9.6, -5)], 2.7, CUFF, WORN, b=0.6, r=0.6)
    for k in range(3):
        for s in (-1, 1):
            m.box((s * 1.35, 12.2 + k * 0.5, -2 - k * 3), (0.5, 4.4, 0.7), GUN, METAL, rot=(-10, 0, 0), r=0.25, b=0.2)
    m.guard(1.6, 8.2, 4.3, 3.8, DARK, METAL)
    m.trigger(3.6, 4)
    # red-dot sight
    m.box((0, 5, 13), (3, 6.4, 1.2), BLACK, METAL)
    m.lathe([(2.3, 0), (2.5, 0.3), (2.5, 6), (2.3, 6.4), (1.9, 6.4), (1.8, 5.6, 0xff5a4a), (0, 5.6)], BLACK, METAL, at=(0, 1.6, 15.8), d=(0, 1, 0), seg=18)
    m.cyl((0, 1.5, 15.8), (0, 2.1, 15.8), 1.95, 0x8fd6ff, GLOSS, b=0.1)
    m.cyl((2.2, 5, 15.8), (3.4, 5, 15.8), 0.9, CUFF, METAL)
    # front grip
    m.plate([(28, 6.2), (31.6, 6.2), (31.2, -2), (30.4, -3), (28.6, -3), (28, -2)], 2.8, BLACK, CHECK, b=0.9, r=0.8)
    m.box((2.2, 2, 6.2), (0.5, 2.8, 0.8), STEEL, METAL)
    m.screws([(-5, 6.6), (12.6, 6.6)], 2.1)


@model('glock', 'Glock', 'guns')
def glock(m):
    m.plate([(-2.6, 3.6), (2.6, 3.6), (1.6, 0.4), (0.4, -7.6), (-4.4, -7.2), (-3.4, 0.2), (-4.2, 2.6)], 3.4, DARK, CHECK, b=1.0, r=0.8)
    m.plate([(-4.4, 3.2), (14.6, 3.2), (14.8, 5.4), (-4.4, 5.4)], 3.2, DARK, POLY, b=0.5, r=0.5)
    m.plate([(-4.8, 5.2), (15.4, 5.2), (15.4, 8.2), (14.4, 9), (-4.4, 9), (-4.8, 8.4)], 3.3, CUFF, METAL, b=0.55, r=0.4)
    for s in (-1, 1):
        for k in range(5):
            m.box((s * 1.62, -3.6 + k * 0.95, 7), (0.3, 0.45, 2.8), GUN, r=0, b=0, rot=(-8, 0, 0))
    m.box((1.0, 5.8, 8.5), (1.6, 4.2, 1.2), BLACK, METAL, r=0.2, b=0.15)
    m.pipe((0, 14.4, 7.1), (0, 16, 7.1), 1.05, 0.65, GUN, METAL)
    m.cyl((0, 15, 4.5), (0, 15.6, 4.5), 0.5, GUN, METAL)
    m.box((0, 14, 9.3), (0.7, 1, 0.9), 0xffffff, r=0.2, b=0.2)
    for s in (-1, 1):
        m.box((s * 0.8, -3.6, 9.3), (0.8, 1, 0.9), BLACK, r=0.2, b=0.2)
    m.plate([(0.9, -7.2), (0.6, -8.8), (-4.8, -8.4), (-4.9, -6.8)], 3.5, BLACK, POLY, b=0.5, r=0.4)
    m.guard(1.9, 8.6, 3.7, 3.5, DARK, POLY)
    m.trigger(3.7, 3.6, BLACK)
    m.rail(9.2, 14, 2.6, DARK, w=2.4)
    m.box((1.7, 2.2, 4.4), (0.4, 2, 0.6), STEEL, METAL, r=0.2, b=0.15)


@model('desert_eagle', 'Golden Hand Cannon', 'guns')
def deagle(m):
    m.plate([(-2.8, 4), (3, 4), (2.2, 0.4), (0.8, -8.4), (-4.8, -7.8), (-3.8, 0.2), (-4.8, 3)], 3.6, WOODD, WOOD, b=1.0, r=0.8)
    m.plate([(-5.2, 3.6), (14.4, 3.6), (15, 5), (15, 6.2), (-5.2, 6.2)], 3.6, GOLD, METAL, b=0.5, r=0.5)
    m.plate([(-5.6, 6), (9, 6), (20.5, 6), (20.5, 8.4), (19, 11), (-4.4, 11), (-5.6, 9.6)], 3.8, GOLD, METAL, b=0.9, r=0.5)
    m.plate([(7, 10.4), (20, 10.4), (19.4, 11.9), (7.6, 11.9)], 2.0, 0xffd873, METAL, b=0.4, r=0.3)
    for s in (-1, 1):
        for k in range(5):
            m.box((s * 1.86, -4 + k * 1.05, 8.4), (0.35, 0.5, 3.2), 0xb97a16, r=0, b=0, rot=(-10, 0, 0))
        m.cyl((s * 1.5, -1.6, -2), (s * 1.95, -1.6, -2), 1.1, GOLD, METAL)
    m.pipe((0, 19.6, 8.4), (0, 21.6, 8.4), 1.45, 0.95, 0xffe08a, METAL)
    m.plate([(-6.4, 9.8), (-4.6, 10.4), (-4.4, 7.6), (-5.8, 7.6)], 1.2, BLACK, METAL, b=0.3, r=0.3)
    m.box((0, 18.6, 12.3), (0.7, 1.4, 1.1), RED, r=0.2, b=0.2)
    m.box((0, -3.6, 11.4), (2.2, 1.2, 1.1), BLACK, r=0.2, b=0.2)
    m.guard(2.2, 9.4, 4, 3.8, GOLD, METAL)
    m.trigger(4.2, 4, BLACK)
    m.plate([(1.2, -7.8), (1.0, -9.4), (-5.2, -8.9), (-5.2, -7.3)], 3.7, GOLD, METAL, b=0.5, r=0.4)


@model('revolver', 'Revolver', 'guns')
def revolver(m):
    m.plate(smooth([(-1.6, 4.6), (-3.6, 2), (-3.4, -1), (-4.6, -5), (-6.4, -8)], 3) + smooth([(-2, -9.6), (0.2, -5), (1, -1), (2.4, 2), (2.6, 4.6)], 3), 3.3, WOODC, WOOD, b=1.2, r=0.6)
    m.plate([(-3, 3.8), (11.4, 3.8), (11.4, 11), (-1.4, 11), (-3, 8.6)], 2.5, CUFF, METAL, b=0.6, r=1.0)
    m.lathe([(1.6, 0), (3.0, 0), (3.25, 0.3), (3.25, 6.2), (2.8, 6.8), (1.2, 6.8)], STEEL, METAL, at=(0, 3, 7.4), d=(0, 1, 0), seg=18)
    for k in range(6):
        a = k * math.pi / 3 + 0.5
        m.cyl((3.05 * math.cos(a), 5.2, 7.4 + 3.05 * math.sin(a)), (3.05 * math.cos(a), 9.95, 7.4 + 3.05 * math.sin(a)), 0.6, DARK, METAL, seg=8, b=0.3)
        a += math.pi / 6
        m.cyl((1.8 * math.cos(a), 9.4, 7.4 + 1.8 * math.sin(a)), (1.8 * math.cos(a), 9.95, 7.4 + 1.8 * math.sin(a)), 0.65, GOLD, METAL, seg=8, b=0.1)
    m.pipe((0, 10.6, 9.2), (0, 26, 9.2), 1.35, 0.75, CUFF, METAL, seg=16)
    m.plate([(11, 6.4), (24, 7.2), (24, 8.6), (11, 8.6)], 1.7, CUFF, METAL, b=0.5, r=0.4)
    m.plate([(1, 10.8), (25, 10.4), (25, 11.2), (1, 11.6)], 1.3, GUN, METAL, b=0.25, r=0.2)
    m.plate([(22.6, 11), (25.2, 11), (24.8, 12.9), (24.2, 12.9)], 0.7, RED, b=0.2, r=0.2)
    m.plate(smooth([(-2.6, 8), (-3.6, 10.4), (-5.6, 11.4)], 3) + smooth([(-5, 12.4), (-2.4, 11.8), (-0.8, 9)], 3), 1.1, GUN, METAL, b=0.3, r=0.2)
    m.guard(1.9, 8, 4.2, 3.6, CUFF, METAL)
    m.trigger(3.8, 4, GUN)
    m.screws([(-1, 5.4), (-2.6, -2.6)], 1.45, GOLD, 0.55)


@model('uzi', 'Uzi', 'guns')
def uzi(m):
    m.plate([(-2.4, 5), (2.4, 5), (2.2, -7.4), (-2.6, -7.4)], 3.6, BLACK, CHECK, b=0.9, r=0.7)
    m.plate([(-2, -7), (1.8, -7), (1.8, -17), (-2, -17)], 2.4, CUFF, WORN, b=0.5, r=0.4)
    m.box((0, -0.1, -17), (2.8, 4.4, 1), DARK, METAL)
    m.plate([(-12, 5), (15, 5), (15, 10.6), (14, 11.6), (-11, 11.6), (-12, 10.6)], 4.6, GUN, WORN, b=0.6, r=0.5)
    m.plate([(4.4, 3.2), (15, 3.2), (15, 6), (4.4, 6)], 4.9, BLACK, RIB, b=0.9, r=0.8)
    m.cyl((0, 14.6, 8.4), (0, 17.4, 8.4), 1.9, DARK, CHECK)
    m.pipe((0, 17, 8.4), (0, 24, 8.4), 1.0, 0.6, CUFF, METAL)
    m.cyl((0, 2.4, 11.2), (0, 2.4, 13.4), 0.9, STEEL, METAL)
    m.box((0, 2.4, 11.7), (1.6, 12, 0.3), BLACK, r=0.1, b=0.1)
    for y in (-9.6, 12.6):
        m.plate([(y - 1.5, 11.2), (y + 1.5, 11.2), (y + 1.1, 13.8), (y - 1.1, 13.8)], 2.6, DARK, METAL, b=0.4, r=0.4)
    for s in (-1, 1):
        for z in (6.6, 9.8):
            m.slab(-9.6, 12.8, z - 0.35, z + 0.35, 0.5, DARK, METAL, x=s * 2.35, r=0.2, b=0.2)
    # folded-out wire stock
    for s in (-1, 1):
        m.tube([(s * 1.7, -11.5, 9.6), (s * 1.7, -24, 8.6), (s * 1.7, -25, 4), (s * 0.9, -25.2, 2.6), (0, -25.2, 2.5)], 0.55, CUFF, METAL, n=3, seg=8)
    m.slab(-26.2, -24.6, 1.6, 9, 4.2, BLACK, RIB, r=0.6)
    m.guard(2, 7, 4.6, 3.6, GUN, METAL)
    m.trigger(3.4, 4.6)


@model('mp5', 'MP5', 'guns')
def mp5(m):
    pistol_grip(m, BLACK, CHECK, lean=3)
    m.plate([(-6, 4.2), (8.6, 4.2), (8.6, 7.4), (-6, 7.4)], 3.8, DARK, POLY, b=0.6, r=0.6)
    m.plate([(-9, 7), (15, 7), (15, 10.8), (13.6, 11.8), (-8, 11.8), (-9, 11)], 3.7, GUN, WORN, b=1.0, r=0.6)
    m.plate([(15, 5.8), (18, 5), (29, 5.6), (30, 6.8), (30, 10.6), (15, 10.6)], 4.6, BLACK, RIB, b=1.5, r=0.9)
    m.cyl((0, 14, 11), (0, 31.4, 11), 1.1, GUN, METAL)
    m.pipe((0, 29, 8.6), (0, 38, 8.6), 0.95, 0.5, CUFF, METAL)
    m.ring((0, 32, 11.8), 1.7, 0.45, DARK, METAL, d=(0, 1, 0), n=16, seg=6)
    m.plate([(31, 7), (33, 7), (32.6, 12.8), (31.4, 12.8)], 1.1, DARK, METAL, b=0.3, r=0.3)
    m.cyl((0, -6.6, 11.6), (0, -6.6, 14), 1.5, DARK, METAL)
    m.cyl((0, -8, 8.8), (0, -20, 7.6), 1.3, CUFF, METAL)
    m.plate([(-18, 9.8), (-27, 9.8), (-28.4, 9), (-28.4, -1), (-26.6, -1.8), (-23, 1), (-19.4, 5.8)], 3.5, BLACK, POLY, b=1.0, r=1.0)
    mag = smooth([(8.4, 5.4), (8.8, -2), (11.2, -9), (13.6, -13)], 4) + smooth([(18, -10.8), (15.4, -6), (13.6, 0), (13.2, 5.4)], 4)
    m.plate(mag, 2.6, CUFF, WORN, b=0.6, r=0.5)
    m.plate([(7.6, 6.4), (7.6, 3.4), (14, 3.4), (14, 6.4)], 3.4, DARK, METAL, b=0.5, r=0.5)
    m.guard(1.6, 7.8, 4.4, 3.8, DARK, POLY)
    m.trigger(3.6, 4.2)
    m.cyl((-1, 22, 11), (-3.4, 22.6, 12.4), 0.6, STEEL, METAL)
    for k, c in enumerate((0xffffff, RED, RED)):
        m.box((1.95, -1.4 + k * 1.3, 5.6), (0.2, 0.7, 0.9), c, r=0.2, b=0.05)
    m.screws([(-7, 8.6), (6.6, 5.6)], 1.9)


@model('p90', 'P90', 'guns')
def p90(m):
    out = [(-24, 9.6), (-25, 0), (-22, -5.6), (-9, -5.8), (-5.6, -3.4), (-4.4, 2.4), (-1.6, 3.6), (1.6, 3.2), (3.4, -4), (8, -5.6), (12.6, -3.6), (15, 3.4), (18.6, 5), (18.6, 9.6)]
    m.plate(out, 4.8, GRN, POLY, b=1.5, r=1.8)
    m.plate([(-3.6, 2), (-5, -5.4), (-1.6, -5.8), (2.6, -5), (1.2, 2.4)], 3.2, 0x3d8f3a, CHECK, b=1.0, r=0.8)
    m.plate([(-22, 9), (17, 9), (17, 11.4), (-21, 11.4)], 4.2, DARK, METAL, b=0.6, r=0.6)
    m.plate([(-20, 11.2), (11, 11.2), (11, 13.4), (-19, 13.4)], 3.8, 0xffd98a, GLOSS, b=0.7, r=0.6)
    for k in range(12):
        m.cyl((-1.5, -17.4 + k * 2.3, 13.1), (1.5, -17.4 + k * 2.3, 13.1), 0.75, GOLD, METAL, seg=8, b=0.3)
    m.plate([(4, 13), (14, 13), (14.4, 11), (2, 11)], 2.4, DARK, METAL, b=0.5, r=0.6)
    m.lathe([(1.6, 0), (1.9, 0.3), (1.9, 8.6), (1.6, 9), (1.3, 9), (1.2, 8.2, 0x7fd0ff), (0, 8.2)], BLACK, METAL, at=(0, 4.2, 15.2), d=(0, 1, 0))
    m.pipe((0, 18, 7.4), (0, 24, 7.4), 1.1, 0.6, CUFF, METAL)
    m.pipe((0, 22.4, 7.4), (0, 26, 7.4), 1.55, 0.8, DARK, METAL)
    m.plate([(-24, 9.8), (-25.6, 9), (-26.4, 0), (-23.6, -5.4), (-22.4, -4.8), (-24.4, 0)], 4.9, BLACK, RIB, b=0.6, r=0.5)
    m.trigger(2.6, 2.6)
    m.screws([(-20, 6), (-9, 6), (13, 6.6)], 2.35, DARK, 0.55)
    for s in (-1, 1):
        m.plate([(-21, -2.6), (-9.6, -2.6), (-8, 1.6), (-20.4, 3)], 0.4, 0x3d8f3a, POLY, x=s * 2.4, b=0.15, r=0.9)


@model('tommy_gun', 'Tommy Gun', 'guns')
def tommy(m):
    m.plate(smooth([(-2.6, 5), (-3.2, 1), (-4.6, -3), (-5.8, -7)], 3) + smooth([(-1.6, -7.8), (0.4, -3), (1.6, 1), (2.2, 5)], 3), 3.4, WOODC, WOOD, b=1.2, r=0.7)
    m.plate([(-9, 4.4), (16, 4.4), (16, 10), (14.6, 11), (-8, 11), (-9, 10)], 4.0, GUN, WORN, b=0.6, r=0.6)
    m.plate([(-8, 9.4), (-8, 4.8), (-14, 3), (-28, -4), (-30, -3), (-30, 5.4), (-28.6, 6.6), (-15, 8.8)], 3.8, WOODC, WOOD, b=1.2, r=1.2)
    m.box((0, -30.2, 1.2), (3.9, 1, 9.4), DARK, METAL)
    m.lathe([(6.8, 0), (7.4, 0.5), (7.4, 4.5), (6.8, 5)], CUFF, METAL, at=(-2.5, 11, -2.2), d=(1, 0, 0), seg=28)
    for s in (-1, 1):
        m.lathe([(6.0, 0), (5.7, 0.35), (2.4, 0.5), (2.2, 0.9), (0, 0.9)], GUN, METAL, at=(s * 2.4, 11, -2.2), d=(s, 0, 0), seg=24)
        for k in range(6):
            a = k * math.pi / 3
            m.box((s * 2.8, 11 + 4.2 * math.cos(a), -2.2 + 4.2 * math.sin(a)), (0.5, 2.8, 0.8), DARK, METAL, rot=(math.degrees(a), 0, 0), r=0.3, b=0.15)
    m.lathe([(1.3, 0), (1.3, 0.2)] + [q for k in range(9) for q in ((1.9, 0.6 + k * 1.1), (1.9, 1.05 + k * 1.1), (1.35, 1.15 + k * 1.1), (1.35, 1.55 + k * 1.1))] + [(1.1, 10.8), (1.1, 11)],
            CUFF, METAL, at=(0, 15.5, 8.2), d=(0, 1, 0), seg=14)
    m.pipe((0, 26, 8.2), (0, 41, 8.2), 1.05, 0.6, CUFF, METAL)
    m.pipe((0, 39.5, 8.2), (0, 45, 8.2), 1.7, 0.95, GUN, METAL)
    m.plate([(38, 9), (41.6, 9), (40.2, 11.6), (39.6, 11.6)], 0.8, DARK, METAL, b=0.25, r=0.3)
    # front grip with finger waves
    m.plate(smooth([(24.4, 6.6), (24, 3), (22.8, -1), (22, -4.4)], 3) + smooth([(25.8, -5), (26.2, -3), (27.4, -1.4), (27, 0.4), (28.2, 2), (28, 4), (29, 6.6)], 3), 3.0, WOODC, WOOD, b=1.1, r=0.5)
    m.slab(17, 30, 5.8, 7.2, 2.2, DARK, METAL)
    m.guard(1.8, 6.4, 4.6, 3.6, GUN, METAL)
    m.trigger(3.2, 4.4)
    m.cyl((0, 5, 10.6), (0, 5, 12.8), 1.0, STEEL, METAL)
    m.plate([(-7.4, 10.6), (-4.6, 10.6), (-5, 13.4), (-6.8, 13.4)], 2.2, DARK, METAL, b=0.4, r=0.4)
    m.screws([(-6.4, 6.6), (2, 7.4), (14, 6.6)], 2.0)


@model('pump_shotgun', 'Pump Shotgun', 'guns')
def pump(m):
    m.plate([(3, 10), (3, 4), (1.6, 0), (0.6, -5.6), (-3.8, -5.8), (-4.6, 0.6), (-9, 1.6), (-26, -3), (-27.6, -2), (-27.6, 6.6), (-26, 7.8), (-10, 7.4), (-3, 10)], 3.7, WOODC, WOOD, b=1.2, r=1.2)
    m.slab(-28.8, -27, -2.8, 7.6, 4.0, RED, RIB, r=0.6)
    m.plate([(1, 4), (18, 4), (19, 5), (19, 10.6), (2.6, 10.6), (1, 8.6)], 3.9, GUN, WORN, b=0.8, r=0.8)
    m.pipe((0, 18, 9.2), (0, 53, 9.2), 1.35, 0.9, CUFF, METAL, seg=16)
    m.pipe((0, 18, 5.9), (0, 46, 5.9), 1.3, 0.1, GUN, METAL, depth=0.2)
    m.box((0, 45, 7.2), (3.2, 2, 5.4), DARK, METAL, r=0.8, b=0.6)
    m.plate([(24, 3.4), (39, 3.4), (40, 4.6), (39.6, 7.6), (23.4, 7.6), (23, 4.6)], 4.8, WOODC, WOOD, b=1.6, r=0.8)
    for k in range(6):
        m.box((0, 25.6 + k * 2.3, 4.6), (5.0, 0.9, 2.8), WOODD, WOOD, r=0.3, b=0.3)
    m.ball((0, 51.6, 10.8), 0.5, YEL, seg=8, rings=6)
    m.box((1.7, 10, 8.4), (0.8, 6, 2.2), BLACK, METAL, r=0.5, b=0.2)
    m.guard(2.6, 9.6, 4.4, 3.8, GUN, METAL)
    m.trigger(4.6, 4.2)
    # spare shells on the side
    for k in range(4):
        m.cyl((-2.5, 5 + k * 3, 4.6), (-2.5, 5 + k * 3, 5.6), 1.05, GOLD, METAL, seg=10)
        m.cyl((-2.5, 5 + k * 3, 5.5), (-2.5, 5 + k * 3, 9.3), 1.0, RED, RIB, seg=10)
    m.box((-2.2, 9.5, 7.4), (0.8, 12.6, 1.4), BLACK, LEATHER, r=0.3, b=0.2)


@model('double_barrel', 'Double Barrel', 'guns')
def double(m):
    m.base = Matrix.Translation((0, 4.6, 2.2))
    m.plate(smooth([(-1, 8.4), (-5, 6.4), (-7, 2), (-9.6, -4.4)], 4) + smooth([(-5.4, -7.2), (-2.6, -1.4), (0.4, 2.4), (4, 4)], 4) + [(7, 4), (7, 8.4)], 3.8, WOODC, WOOD, b=1.4, r=0.8)
    for k in range(5):                              # cord round the grip
        m.box((0, -4.9 - k * 0.5, -0.3 - k * 1.0), (4.5, 5.6, 1.05), CREAM, WRAP, rot=(-27, 0, 0), r=0.5, b=0.5)
    m.plate([(4, 3.8), (14, 3.8), (14, 9.4), (5.4, 9.4), (4, 8)], 4.6, CUFF, METAL, b=0.7, r=0.8)
    for s in (-1, 1):
        m.pipe((s * 1.45, 13, 7.9), (s * 1.45, 42, 7.9), 1.6, 1.1, GUN, METAL, seg=16, depth=3)
        m.plate([(3.4, 8.8), (4.8, 9.2), (3.4, 11.8), (2, 11.6)], 0.9, DARK, METAL, x=s * 1.1, b=0.25, r=0.4)
        m.ring((s * 2.35, 9, 6.6), 1.5, 0.28, GOLD, METAL, d=(1, 0, 0), n=16, seg=6)
    for y in (20, 40.4):
        m.box((0, y, 7.9), (6.8, 1.4, 3.8), STEEL, METAL, r=1.0, b=0.7)
    m.slab(14, 41, 9, 9.7, 1.0, DARK, METAL)
    m.ball((0, 40.6, 10), 0.5, GOLD, seg=8, rings=6)
    m.plate([(14, 4), (28, 5), (29.4, 6), (29.4, 7.2), (14, 7.2)], 4.4, WOODC, WOOD, b=1.2, r=0.8)
    m.guard(3, 10.6, 4.2, 3.6, GUN, METAL)
    m.trigger(4.8, 4); m.trigger(6.8, 4)


@model('sniper', 'Sniper Rifle', 'guns')
def sniper(m):
    body = [(2, 4), (1.6, -5.6), (-3, -6.4), (-4.6, -5), (-4.4, 0.4), (-9, 1), (-26, -3), (-28, -2), (-28, 8.6), (-26.6, 9.6), (-12, 9.4), (-6, 8.4), (24, 8.4), (30, 7.6), (30, 5), (20, 4)]
    m.plate(body, 4.4, 0x6d8a45, CAMO, b=1.2, r=1.3)
    m.slab(-29.6, -27.6, -2.6, 9.2, 4.6, BLACK, RIB, r=0.6)
    m.plate([(-22, 9), (-12, 9), (-12.6, 11), (-21, 11)], 3.4, DARK, LEATHER, b=1.0, r=0.8)
    m.cyl((0, -4, 9), (0, 22, 9), 1.75, GUN, METAL)
    m.pipe((0, 21, 9), (0, 66, 9), 1.15, 0.6, CUFF, METAL, seg=14)
    m.pipe((0, 63, 9), (0, 71, 9), 1.9, 0.9, DARK, METAL)
    for y in (65, 67, 69):
        for s in (-1, 1):
            m.box((s * 1.75, y, 9), (0.5, 1.0, 1.6), BLACK, r=0.2, b=0.1)
    m.cyl((1.4, 0, 9.4), (5, -0.6, 7.4), 0.55, STEEL, METAL)
    m.ball((5.4, -0.7, 7.1), 1.1, BLACK, seg=10, rings=6)
    # big scope
    for y in (2, 13):
        m.box((0, y, 11.6), (2.4, 2, 3), DARK, METAL)
    m.lathe([(2.0, 0, 0x7fd0ff), (2.0, 0.05, BLACK), (2.4, 0.1), (2.6, 0.5), (2.6, 4.6), (1.6, 6.4), (1.6, 15), (3.1, 18.4), (3.1, 24), (2.8, 24.4), (2.4, 24.4), (2.3, 23.4, 0x63c1ff), (0, 23.4)], BLACK, METAL, at=(0, -4.6, 14.6), d=(0, 1, 0), seg=18)
    m.cyl((0, 6, 15.6), (0, 6, 17.6), 1.1, CUFF, CHECK)
    m.cyl((1.2, 6, 14.6), (3, 6, 14.6), 1.1, CUFF, CHECK)
    m.plate([(8, 4.4), (14.4, 4.4), (14.8, -0.6), (8.6, -0.6)], 2.8, GUN, WORN, b=0.5, r=0.5)
    for s in (-1, 1):
        m.tube([(s * 1.2, 27, 5.8), (s * 5.6, 30.4, -7.4)], 0.65, CUFF, METAL, seg=8)
        m.cyl((s * 5.3, 30.2, -6.4), (s * 6.0, 30.7, -8.6), 1.0, BLACK, POLY, seg=10)
    m.box((0, 26.8, 5.4), (4, 2.4, 1.8), DARK, METAL)
    m.guard(1.9, 8, 4.3, 3.8, GUN, METAL)
    m.trigger(4, 4)


@model('minigun', 'Minigun', 'guns')
def minigun(m):
    c = 0.0                                       # held by the back handle, belly gun: everything runs along y
    pistol_grip(m, BLACK, CHECK, z=5, w=3.6, lean=2)
    m.plate([(-6, 4.4), (12, 4.4), (14, 2), (22, 2), (22, 14), (-2, 14), (-6, 10)], 6.4, YEL, WORN, b=1.0, r=1.4)
    m.lathe([(4.4, 0), (5.6, 0.6), (5.6, 5), (5.0, 6), (5.0, 8), (3.4, 9.6)], GUN, METAL, at=(0, 21, 8), d=(0, 1, 0), seg=22)
    for k in range(6):
        a = k * math.pi / 3
        m.pipe((3.0 * math.cos(a), 28, 8 + 3.0 * math.sin(a)), (3.0 * math.cos(a), 62, 8 + 3.0 * math.sin(a)), 1.1, 0.65, CUFF, METAL, seg=10)
    for y, r in ((36, 4.6), (46, 4.6), (57, 4.8)):
        m.lathe([(2.2, 0), (r - 0.3, 0), (r, 0.3), (r, 1.6), (r - 0.3, 1.9), (2.2, 1.9)], DARK, METAL, at=(0, y, 8), d=(0, 1, 0), seg=20)
    m.cyl((0, 28, 8), (0, 58, 8), 1.1, GUN, METAL)
    # motor and ammo drum
    m.cyl((0, 6, 15.6), (0, 19, 15.6), 2.6, CUFF, METAL)
    m.cyl((0, 5, 15.6), (0, 7, 15.6), 2.9, RED, PLAIN)
    m.lathe([(5.6, 0), (6.2, 0.6), (6.2, 8.4), (5.6, 9)], GRN, WORN, at=(-4.5, 14, -4), d=(1, 0, 0), seg=26)
    for s in (-1, 1):
        m.lathe([(4.6, 0), (4.4, 0.5), (1.6, 0.6), (1.4, 1.2), (0, 1.2)], 0x3d8f3a, METAL, at=(s * 4.4, 14, -4), d=(s, 0, 0), seg=20)
    pts = smooth([(3.6, 11, 1.4), (6, 11, 5), (5.4, 13, 9.6), (3, 16, 11)], 4)
    for i, p in enumerate(pts):
        m.cyl((p[0], p[1] - 2.2, p[2]), (p[0], p[1] + 1.6, p[2]), 0.62, GOLD, METAL, seg=7, b=0.2)
        m.cyl((p[0], p[1] + 1.5, p[2]), (p[0], p[1] + 3, p[2]), 0.5, 0xd9702a, METAL, seg=7, r1=0.2, b=0.05)
    m.tube([(0, 2, 13), (0, 2, 19.6), (0, 6, 21), (0, 15, 21), (0, 18, 19.6), (0, 18, 14)], 1.0, BLACK, POLY, n=3, seg=10)
    m.guard(1.8, 7.6, 4.8, 3.6, DARK, METAL); m.trigger(3.6, 4.6, RED)
    for k in range(3):
        for s in (-1, 1):
            m.box((s * 3.15, 1 + k * 3, 9), (0.4, 1.5, 6), BLACK, rot=(-30, 0, 0), r=0, b=0)


@model('rocket_launcher', 'Rocket Launcher', 'guns')
def rocket(m):
    pistol_grip(m, WOODD, WOOD, z=5.6)
    m.pipe((0, 12, 10), (0, 30, 10), 2.6, 2.0, 0x6d8a45, WORN, seg=18)
    m.lathe([(4.6, 0), (4.9, 0.4), (4.4, 1), (2.7, 6), (2.6, 7), (2.6, 39)], 0x6d8a45, WORN, at=(0, -26, 10), d=(0, 1, 0), seg=20)
    m.lathe([(4.2, 0, 0x15181d), (0, 3)], 0x15181d, at=(0, -26.08, 10), d=(0, 1, 0), seg=20)
    m.lathe([(3.4, 0), (3.6, 0.3), (3.6, 13), (3.4, 13.3)], WOODC, WOOD, at=(0, -8, 10), d=(0, 1, 0), seg=18)
    for y in (-8.6, 5):
        m.cyl((0, y, 10), (0, y + 1.6, 10), 3.9, GUN, METAL, seg=18)
    m.slab(-2.6, 8, 4.8, 7.6, 2.8, GUN, WORN, b=0.6)
    m.plate([(16, 8), (20, 8), (19.6, -1), (18.6, -2.4), (16.6, -2.4), (15.8, -1)], 2.8, WOODD, WOOD, b=1.0, r=0.9)
    # the rocket: red, cartoon
    m.lathe([(1.6, 0), (1.6, 6), (4.6, 12), (4.9, 14), (4.9, 15.4, CREAM), (4.7, 17.4, RED), (3.4, 23), (1.5, 28, GOLD), (1.3, 29.6), (0.7, 30.4), (0, 30.5)], RED, WORN, at=(0, 28, 10), d=(0, 1, 0), seg=20)
    m.guard(1.8, 7.6, 5.2, 3.8, GUN, METAL); m.trigger(3.6, 5)
    m.slab(2, 12, 12.4, 13.4, 1.6, DARK, METAL)
    m.box((-3.4, 7, 15), (2.4, 9, 3.4), BLACK, METAL, r=0.7, b=0.5)
    m.cyl((-3.4, 11, 15), (-3.4, 12.2, 15), 1.4, 0x63c1ff, GLOSS)
    m.box((-1.7, 7, 13), (2.6, 3, 1.2), DARK, METAL)
    m.plate([(24, 12), (27, 12), (26, 16), (25, 16)], 0.8, DARK, METAL, b=0.25, r=0.4)


@model('grenade_launcher', 'Grenade Launcher', 'guns')
def gl(m):
    pistol_grip(m, BLACK, CHECK, lean=3)
    m.plate([(-7, 4.4), (4.6, 4.4), (4.6, 12), (-5, 12), (-7, 10.6)], 4.2, GUN, WORN, b=0.8, r=0.9)
    m.lathe([(4.6, 0), (6.2, 0), (6.6, 0.4), (6.6, 9.6), (6.2, 10), (4, 10)], ORG, WORN, at=(0, 4.8, 8), d=(0, 1, 0), seg=24)
    for k in range(6):
        a = k * math.pi / 3 + math.pi / 6
        x, z = 3.95 * math.cos(a), 8 + 3.95 * math.sin(a)
        m.lathe([(1.75, 0, BLACK), (1.75, 0.35), (1.45, 0.35, GRN), (1.4, 0.8), (0.9, 1.4), (0, 1.6)], GRN, PLAIN, at=(x, 14.6, z), d=(0, 1, 0), seg=12)
        m.cyl((x, 4.4, z), (x, 5, z), 1.5, GOLD, METAL, seg=12, b=0.15)
        b = a + math.pi / 6
        m.box((6.35 * math.cos(b), 9.8, 8 + 6.35 * math.sin(b)), (0.9, 7, 1.7), DARK, METAL, rot=(0, -math.degrees(b), 0), r=0.6, b=0.3)
    m.slab(3, 18, 13.6, 15.4, 3, GUN, WORN, b=0.6)
    m.plate([(15.2, 5), (18.6, 6), (18.6, 15.4), (15.2, 15.4)], 4.4, GUN, WORN, b=0.8, r=0.7)
    m.slab(-6, 4.4, 11.6, 15.4, 3, GUN, WORN, b=0.6)
    m.pipe((0, 17, 11.8), (0, 35, 11.8), 2.7, 2.1, CUFF, METAL, seg=18, depth=4)
    m.pipe((0, 33, 11.8), (0, 36.4, 11.8), 3.1, 2.15, DARK, METAL, seg=18, depth=3.4)
    m.plate([(22, 10), (27, 10), (26.2, 1), (25, -0.6), (23, -0.6), (22, 1)], 3.0, BLACK, CHECK, b=1.0, r=0.9)
    m.cyl((0, -6.6, 9), (0, -19, 8.4), 1.3, CUFF, METAL)
    m.plate([(-17, 11), (-26, 11), (-27.6, 10), (-27.6, 0), (-25.6, -0.8), (-20, 5)], 3.8, BLACK, POLY, b=1.1, r=1.1)
    m.guard(1.8, 6, 4.6, 3.8, DARK, METAL); m.trigger(3.2, 4.4)
    m.rail(-4, 15, 15.2, BLACK)
    m.box((0, 31, 15), (0.9, 1.4, 1.4), RED, r=0.3, b=0.25)


BAN, BAND = 0xffd63a, 0x7a5420


def banana_path():
    return [(0, -7.5, -2.5), (0, -4, 4), (0, 3, 9.6), (0, 12, 12.4), (0, 22, 12.2), (0, 30, 9.6)]


@model('banana_blaster', 'Banana Blaster', 'guns')
def banana_blaster(m):
    m.tube(banana_path(), [1.7, 3.0, 3.9, 4.1, 3.6, 2.6], BAN, SPOTS, n=5, seg=7, cap=True)
    m.tube([(0, -6.5, -1), (0, -8.4, -4.8), (0, -9, -7.4)], [1.7, 1.0, 1.25], 0xb7a13a, WOOD, n=3, seg=8)
    m.plate([(-2.4, 7), (2.4, 8), (2.0, 0), (0.4, -7), (-4.2, -6.4), (-2.8, 0)], 3.4, BLU, CHECK, b=1.1, r=0.9)
    m.cyl((0, 27.6, 10.6), (0, 30.4, 9.6), 3.5, RED, PLAIN, seg=18, b=0.6)
    m.pipe((0, 30, 9.8), (0, 38, 7.0), 2.0, 1.45, CUFF, METAL, seg=16)
    m.pipe((0, 36.6, 7.5), (0, 40, 6.3), 2.9, 1.8, RED, PLAIN, seg=18)
    # glass tank with banana juice
    m.lathe([(0, 0), (2.4, 0.1), (3.0, 1), (3.0, 5, 0xbfeaff), (3.0, 7.4), (2.2, 9), (2.0, 9.4, RED), (2.3, 9.6), (2.3, 11), (1.9, 11.4), (0, 11.4)], 0xffb52a, GLOSS, at=(0, 11, 15.4), d=(0, -0.12, 1), seg=16)
    m.tube([(0, 9.6, 26), (3, 6, 26.6), (4.6, 1, 21), (3.6, 0, 12)], 0.6, GRN, RIB, n=5, seg=8)
    m.ring((0, 12, 12.4), 4.4, 0.75, CUFF, METAL, d=(0, 1, 0.1), n=20)
    m.guard(1.6, 9.4, 8.2, 7.0, RED); m.trigger(3.8, 5.6, BLACK, 1.1)
    m.plate([(24, 14.4), (28, 13.2), (26.8, 17.4), (25.4, 17.4)], 1.0, GRN, b=0.3, r=0.5)
    for s in (-1, 1):
        m.cyl((s * 3.2, 5, 9.4), (s * 4.1, 5, 9.4), 1.5, GRN, PLAIN)


@model('crossbow', 'Crossbow', 'guns')
def crossbow(m):
    m.plate([(3, 5), (2.2, 0), (0.6, -7), (-4, -6.4), (-3.4, 0), (-6, 2.4), (-22, -1.6), (-24, -0.6), (-24, 7), (-22.4, 8), (28, 8), (29.4, 7), (29.4, 4.8), (28, 4)], 3.6, WOODC, WOOD, b=1.1, r=1.1)
    m.slab(-24.8, -23, -2, 7.8, 3.9, CUFF, METAL, r=0.6)
    m.slab(-4, 28, 7.7, 8.8, 1.6, STEEL, METAL)
    for s in (-1, 1):
        m.tube([(s * 1, 26, 6.6), (s * 8, 26.6, 6.6), (s * 16, 23, 6.6), (s * 21, 16.6, 6.6), (s * 22.4, 15.6, 6.6)], [1.5, 1.4, 1.15, 0.8, 0.9], RED, WORN, n=4, seg=10, up=(0, 0, 1), flat=1.35)
        m.tube([(s * 21.6, 16.2, 7), (s * 0.3, 1.6, 9.4)], 0.22, CREAM, seg=6)
        m.cyl((s * 21, 16.8, 5.5), (s * 21, 16.8, 7.8), 1.0, GOLD, METAL, seg=10)
        for k in range(3):
            m.ring((s * (5 + k * 1.5), 26.5, 6.6), 1.55, 0.4, CREAM, WRAP, d=(1, -0.1 * s, 0), n=12, seg=6)
    m.box((0, 26.4, 6.4), (5.4, 4.4, 4.6), CUFF, METAL, r=0.8, b=0.7)
    m.tube([(-2.2, 28.6, 5), (-2.2, 34, 5), (0, 35.6, 5), (2.2, 34, 5), (2.2, 28.6, 5)], 0.55, GUN, METAL, n=3, seg=8)
    # bolt
    m.cyl((0, 1.8, 9.7), (0, 33, 9.7), 0.5, TAN, WOOD, seg=8)
    m.lathe([(0.5, 0), (1.3, 0.3), (0, 4.4)], STEEL, METAL, at=(0, 32.6, 9.7), d=(0, 1, 0), seg=4)
    for a in (90, 210, 330):
        x, z = math.cos(math.radians(a)), math.sin(math.radians(a))
        m.plate([(2.4, 0.3), (8, 0.3), (6.6, 1.9), (2.0, 1.9)], 0.24, GRN, b=0.08, r=0.3, at=(0, 0, 9.7), rot=(0, 90 - a, 0))
    m.box((0, 0.6, 9.4), (2.4, 2.6, 2), GUN, METAL)
    m.guard(2.2, 8.2, 5, 3.8, GUN, METAL); m.trigger(4.4, 4.8)


@model('slingshot', 'Slingshot', 'throw')
def slingshot(m):
    m.tube([(0, 0, -8), (0, 0.2, -3), (0, 0, 3), (0, 0, 6)], [1.75, 1.6, 1.7, 2.0], WOODC, WOOD, n=3, seg=12)
    for s in (-1, 1):
        m.tube([(0, 0, 4.6), (s * 2.6, 0, 7.4), (s * 4.8, 0, 11), (s * 5.2, 0, 16)], [1.8, 1.55, 1.3, 1.2], WOODC, WOOD, n=4, seg=12)
        m.cyl((s * 5.1, 0, 13.4), (s * 5.15, 0, 15), 1.45, RED, WRAP)
        m.tube([(s * 5.1, -0.8, 14.2), (s * 4, -6, 13.4), (s * 1.6, -12.4, 12.4)], 0.5, RED, PLAIN, n=3, seg=8, flat=1.6, up=(0, 0, 1))
    m.box((0, -12.8, 12.3), (4, 1.1, 2.6), WOODD, LEATHER, r=0.9, b=0.5)
    m.ball((0, -11.3, 12.4), 1.35, CUFF, HAMMER, seg=12)
    for k in range(5):
        m.ring((0, 0, -4.6 + k * 1.05), 1.68, 0.55, BLU, WRAP, d=(0, 0, 1), n=14, seg=6)
    m.ball((0, 0, -8.4), 2.0, WOODD, WOOD, seg=12)


@model('grenade', 'Grenade', 'throw')
def grenade(m):
    G = 0x5c9a3c
    m.ball((0, 0, 0), (3.3, 3.3, 4.2), 0x3f7030, PLAIN, seg=16, rings=10)
    for i, z in enumerate((-2.6, -0.9, 0.9, 2.6)):
        rr = 3.3 * math.sqrt(1 - (z / 4.3) ** 2)
        for k in range(8):
            a = 2 * math.pi * k / 8
            m.box(((rr + 0.05) * math.cos(a), (rr + 0.05) * math.sin(a), z), (0.9, rr * 0.62, 1.45), G, HAMMER, rot=(0, math.degrees(math.asin(z / 4.3)) * -0.75, math.degrees(a)), r=0.4, b=0.3)
    m.cyl((0, 0, 3.6), (0, 0, 5.6), 1.6, CUFF, METAL)
    m.cyl((0, 0, 5.4), (0, 0, 7), 1.2, GUN, METAL)
    m.plate([(-1, 7.6), (1.8, 7.6), (3.2, 6.6), (4.4, 1), (4.1, -2.6), (3.5, -2.4), (3.6, 1), (2.6, 5.8), (1.4, 6.6), (-1, 6.6)], 1.7, STEEL, METAL, b=0.22, r=0.5)
    m.ring((-3.4, 0, 6.4), 1.75, 0.3, GOLD, METAL, d=(0.2, 1, 0), n=18, seg=6)
    m.cyl((-1.8, 0, 6.4), (1.6, 0, 6.4), 0.32, GOLD, METAL, seg=8)


@model('dynamite', 'Dynamite', 'throw')
def dynamite(m):
    P = [(0, 0)] + [(3.05 * math.cos(a), 3.05 * math.sin(a)) for a in [k * math.pi / 3 for k in range(6)]]
    for i, (x, y) in enumerate(P):
        h = 0.5 * math.sin(i * 2.4)
        m.lathe([(0, -9 + h), (1.3, -9 + h), (1.55, -8.7 + h), (1.55, 8.7 + h), (1.3, 9 + h, 0xf0c9a0), (0, 9 + h)], RED, PLAIN, at=(x, y, 0), seg=12)
    for z in (-4.6, 4.6):
        m.lathe([(4.5, -0.9), (4.8, -0.7), (4.8, 0.7), (4.5, 0.9)], WOODD, LEATHER, at=(0, 0, z), seg=24)
    m.tube([(0, 0, 8.6), (0.4, 0, 11.4), (2.2, 0.4, 13), (3, 1, 15.4), (2, 1.2, 17.4)], 0.42, CREAM, WRAP, n=4, seg=8)
    m.lathe([(0, 0), (0.9, 0.3), (1.35, 1.2), (1.2, 2.2), (0.7, 3.3, YEL), (0.25, 4.4), (0, 4.9)], ORG, at=(1.9, 1.2, 16.8), seg=12, lobe=(3, 0.14))
    m.box((0, 5.0, 0), (5.4, 1.6, 6), GUN, WORN, r=0.7, b=0.4)
    m.cyl((0, 5.6, 0.8), (0, 6.1, 0.8), 1.9, CREAM, PLAIN, seg=18, b=0.15)
    m.box((0, 6.15, 1.5), (0.3, 0.2, 1.4), BLACK, r=0, b=0)
    m.box((0.5, 6.15, 0.8), (1.0, 0.2, 0.3), RED, r=0, b=0)
    for s, c in ((-1, YEL), (1, BLU)):
        m.tube([(s * 1.8, 5.4, 2.6), (s * 2.8, 5, 6.6), (s * 1.4, 2.6, 10), (s * 0.8, 1, 8.8)], 0.3, c, n=4, seg=6)


@model('shuriken', 'Ninja Star', 'throw')
def shuriken(m):
    # flat, thrown edge first: lies in the y-z plane, held by one point
    for k in range(4):
        a = math.radians(90 * k)
        def q(y, z):
            return (y * math.cos(a) - z * math.sin(a), y * math.sin(a) + z * math.cos(a) + 6.5)
        m.blade([q(2.6, 1.6), q(1.8, 5), q(0.2, 9.6)], [q(-1.8, 1.8), q(-1.5, 4.4), q(0.2, 9.6)], 1.1, GUN, STEEL, n=3, double=True)
    m.lathe([(0.9, -0.7), (2.9, -0.7), (3.2, -0.4), (3.2, 0.4), (2.9, 0.7), (0.9, 0.7), (0.9, -0.7)], DARK, HAMMER, at=(0, 0, 6.5), d=(1, 0, 0), seg=20)
    m.ring((0, 0, 6.5), 1.15, 0.6, RED, d=(1, 0, 0), n=18)
