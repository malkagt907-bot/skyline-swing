# The cosmetics' picture: the weapons' 16 tiles, five of them replaced by soft ones (knit, felt, straw, feather, fur).
import atlas
from atlas import *

old = atlas.tiles


def tiles():
    t = old()
    mott = 0.5 * noise(4, 4, 31) + 0.3 * noise(9, 9, 32) + 0.2 * noise(20, 20, 33) - 0.5
    # knitted wool: columns of V stitches running along x
    n = 8
    u, v = (xx * n) % 1, (yy * n) % 1
    s = np.abs(v - 0.5) * 2
    w = (u + s * 0.55) % 1
    t[4] = 0.7 + 0.3 * step(0, 0.3, w) * step(1, 0.72, w) * step(0, 0.16, s) * step(1.0, 0.8, s) + 0.06 * (noise(60, 60, 34) - 0.5)
    # felt / cloth: soft weave with little fibres
    t[5] = 0.93 + 0.07 * mott + 0.035 * np.sin(2 * np.pi * xx * 42) * np.sin(2 * np.pi * yy * 42) + 0.09 * (noise(70, 24, 35) - 0.5) + 0.07 * (noise(24, 70, 36) - 0.5)
    # woven straw
    a, b = (xx * 10) % 1, (yy * 10) % 1
    chk = ((np.floor(xx * 10) + np.floor(yy * 10)) % 2)
    r1 = np.sin(np.pi * b) ** 0.6 * (0.82 + 0.18 * np.sin(np.pi * a))
    r2 = np.sin(np.pi * a) ** 0.6 * (0.82 + 0.18 * np.sin(np.pi * b))
    t[8] = 0.62 + 0.36 * np.where(chk > 0, r1, r2) + 0.05 * mott + 0.05 * (noise(60, 60, 37) - 0.5)
    # hammered metal, softer than on the weapons
    t[11] = 0.92 + 0.13 * (noise(12, 12, 19) - 0.5) + 0.05 * scratches(8, 3) + 0.03 * mott
    # feathers: barbs running off a middle line
    s = np.abs(yy - 0.5) * 2
    f = (xx * 16 - s * 3.2) % 1
    t[12] = 0.84 + 0.13 * step(0, 0.3, f) * step(1, 0.7, f) + 0.05 * mott + 0.05 * step(0.07, 0.03, s)
    # fur: long soft strokes along x
    st = 0.5 * noise(5, 44, 38) + 0.32 * noise(9, 72, 39) + 0.18 * noise(3, 18, 40)
    t[13] = 0.72 + 0.5 * (st - 0.2) + 0.06 * mott
    # lighter and calmer than on the weapons: white has to look as clean as the monkey's eyes, not dirty
    for i, k in {0: 0.55, 3: 0.6, 4: 0.8, 5: 0.5, 7: 0.75, 11: 0.75, 12: 0.6, 13: 0.62, 15: 0.7}.items():
        t[i] = 1 - (1 - np.clip(t[i], 0, 1)) * k
    return [np.clip(a, 0, 1) for a in t]


atlas.tiles = tiles
picture = atlas.picture
