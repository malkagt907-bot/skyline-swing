# The one picture all weapons share: 16 hand-painted looking surfaces (4 x 4 tiles), light grey so that the
# colours of the model (vertex colours) tint them. Order = the names in kit.py. Each tile repeats in both directions.
import numpy as np

T = 256
yy, xx = np.mgrid[0:T, 0:T] / T          # x = along the part, y = around / across it
rng = np.random.default_rng(11)


def noise(fx, fy, seed):
    """Smooth random blobs that repeat; fx / fy = blobs along x / y."""
    g = np.random.default_rng(seed).random((fy, fx))
    u, v = xx * fx, yy * fy
    i, j = u.astype(int), v.astype(int)
    a, b = u - i, v - j
    a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    G = lambda p, q: g[p % fy, q % fx]
    return (G(j, i) * (1 - a) + G(j, i + 1) * a) * (1 - b) + (G(j + 1, i) * (1 - a) + G(j + 1, i + 1) * a) * b


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def wrap(d):
    return np.abs((d + 0.5) % 1 - 0.5)


def scratches(n, seed, lo=0.05, hi=0.22):
    r, out = np.random.default_rng(seed), np.zeros((T, T))
    for _ in range(n):
        cx, cy, L, a = r.random(), r.random(), r.uniform(lo, hi), r.normal(0, 0.35)
        dx, dy = (xx - cx + 0.5) % 1 - 0.5, (yy - cy + 0.5) % 1 - 0.5
        al, ac = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a)
        out = np.maximum(out, step(0.007, 0.002, np.abs(ac)) * step(L / 2, L / 2 * 0.5, np.abs(al)))
    return out


def tiles():
    mott = 0.5 * noise(4, 4, 1) + 0.3 * noise(9, 9, 2) + 0.2 * noise(20, 20, 3) - 0.5
    fine = rng.random((T, T)) - 0.5
    fine = (fine + np.roll(fine, 1, 0) + np.roll(fine, 1, 1) + np.roll(fine, 1, (0, 1))) / 4
    t = {}
    t[0] = 0.93 + 0.12 * mott
    # wood: long bent grain lines and two knots
    bend = 0.35 * noise(3, 4, 5) + 0.12 * noise(6, 8, 6)
    knot = sum(np.exp(-(((xx - a + .5) % 1 - .5) ** 2 / 0.006 + ((yy - b + .5) % 1 - .5) ** 2 / 0.0016)) for a, b in ((0.3, 0.3), (0.76, 0.72)))
    ring = 0.5 + 0.5 * np.sin(2 * np.pi * (yy * 7 + bend * 2.6 + knot * 1.3))
    t[1] = 0.98 - 0.26 * step(0.62, 0.98, ring) - 0.08 * noise(3, 40, 8) - 0.16 * knot + 0.1 * mott
    # brushed metal with a soft shine band and scratches
    shine = np.exp(-((yy - 0.62 - 0.05 * (noise(3, 2, 9) - 0.5)) / 0.13) ** 2)
    t[2] = 0.86 + 0.09 * shine + 0.1 * (noise(4, 90, 10) - 0.5) + 0.08 * mott + 0.1 * scratches(14, 1)
    t[3] = 0.92 + 0.22 * fine + 0.08 * mott
    # diamond grip
    a, b = (xx * 12 + yy * 12) % 1, (xx * 12 - yy * 12) % 1
    dia = np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b))
    t[4] = 0.66 + 0.32 * step(0.03, 0.26, dia) + 0.06 * mott
    # diagonal cloth / leather wrap
    s = (xx * 9 + yy) % 1
    t[5] = 0.62 + 0.36 * step(0, 0.16, s) * step(1, 0.7, s) + 0.1 * (noise(50, 6, 12) - 0.5) + 0.06 * mott
    s = (xx * 12) % 1
    t[6] = 0.6 + 0.38 * step(0.0, 0.18, s) * step(1, 0.82, s) + 0.05 * mott
    # painted metal with chips
    chips = step(0.71, 0.75, 0.6 * noise(11, 11, 13) + 0.4 * noise(27, 27, 14))
    t[7] = 0.9 + 0.1 * mott + 0.1 * chips + 0.09 * scratches(16, 2) - 0.12 * step(0.66, 0.7, 0.6 * noise(11, 11, 13) + 0.4 * noise(27, 27, 14)) * (1 - chips)
    t[8] = 0.9 + 0.3 * mott + 0.12 * step(0.6, 0.85, noise(24, 24, 15)) + 0.12 * fine
    # banana: brown flecks along the fruit
    fl = step(0.8, 0.88, noise(16, 34, 16)) * step(0.35, 0.6, noise(5, 5, 17))
    t[9] = 0.97 - 0.42 * fl + 0.06 * mott - 0.05 * step(0.5, 0.9, noise(3, 26, 18))
    # fish scales
    sc = np.zeros((T, T))
    for row in range(2):
        u, v = xx * 14 + row * 0.5, yy * 14
        d = np.hypot((u % 1) - 0.5, ((v + row * 0.5) % 1) - 0.5)
        sc = np.maximum(sc, step(0.52, 0.2, d) * (1 if row else 0.8))
    t[10] = 0.74 + 0.25 * sc + 0.08 * mott
    t[11] = 0.9 + 0.32 * (noise(9, 9, 19) - 0.5) * (0.6 + noise(18, 18, 20)) + 0.08 * scratches(8, 3)
    # sword handle: dark cord crossing over light diamonds
    a, b = (xx * 7 + yy * 2) % 1, (xx * 7 - yy * 2) % 1
    cord = np.maximum(step(0.34, 0.24, np.abs(a - 0.5)), step(0.34, 0.24, np.abs(b - 0.5)))
    t[12] = 0.95 - 0.8 * cord + 0.14 * cord * (0.5 + 0.5 * np.sin(2 * np.pi * yy * 60)) + 0.05 * mott
    c1, c2 = 0.65 * noise(5, 5, 21) + 0.35 * noise(11, 11, 22), 0.65 * noise(5, 5, 23) + 0.35 * noise(11, 11, 24)
    t[13] = 0.97 - 0.3 * step(0.5, 0.52, c1) - 0.24 * step(0.55, 0.57, c2) + 0.05 * mott
    cells = 0.5 * noise(30, 30, 25) + 0.5 * noise(17, 17, 26)
    t[14] = 0.93 - 0.24 * step(0.09, 0.0, np.abs(cells - 0.5)) + 0.1 * mott
    s = (xx * 2 + yy) % 1
    t[15] = 0.9 + 0.1 * step(0.03, 0.05, s) * step(0.2, 0.18, s) + 0.1 * step(0.24, 0.26, s) * step(0.31, 0.29, s) + 0.04 * mott
    return [np.clip(t[i], 0, 1) for i in range(16)]


def picture():
    """4T x 4T x 4 float array, first row = bottom (Blender's order)."""
    out = np.ones((4 * T, 4 * T, 4), dtype=np.float32)
    for i, a in enumerate(tiles()):
        r, c = 3 - i // 4, i % 4
        # warm lights, cool darks: reads as paint instead of dirt
        rgb = np.stack([a ** 0.96, a, a ** 1.0 * 0.985 + 0.015], -1)
        out[r * T:(r + 1) * T, c * T:(c + 1) * T, :3] = rgb
    return out
