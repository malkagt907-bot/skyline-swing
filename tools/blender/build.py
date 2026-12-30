# Arrival block (Skyline Swing) in Blender: buildings with modelled windows, cornices, shopfronts,
# awnings, fire escape, balconies; sidewalk tiles + curbs; asphalt with markings; street props and
# trees exactly where the game's collision boxes are. Run: exec(open(KIT).read()); exec(open(BUILD).read())
import json, random, math, bpy
D = json.load(open(BLOCK_JSON))
rnd = random.Random(7)
coll = bpy.data.collections.get('ArrivalBlock')
if coll:
    for ob in list(coll.objects): bpy.data.objects.remove(ob, do_unlink=True)
else:
    coll = bpy.data.collections.new('ArrivalBlock'); bpy.context.scene.collection.children.link(coll)

H = hexcol
BLD, STR, PROP = Group('Block_Buildings'), Group('Block_Street'), Group('Block_Props')
R, blk, sw = D['R'], D['block'], D['sidewalk']

# --- looks per building (art choice; the boxes stay the game's) --------------------------------
LOOKS = [
    dict(body=0xf4c542, trim=0xfff1d0, frame=0xffffff, glass=0x8fcbe6, kind='plaster', shop=0xe0453a),   # spawn: sunny yellow
    dict(body=0xc4553f, trim=0xf1e3c8, frame=0x2f6b4f, glass=0x86c3de, kind='brick', shop=0x2f6b4f, fire=True),
    dict(body=0x3fb6b2, trim=0xffffff, frame=0xffffff, glass=0x9fd6ec, kind='plaster', shop=0xf39a3c, balcony=True),
    dict(body=0xf29e7d, trim=0xfff4e6, frame=0x2f6fd0, glass=0x8fcbe6, kind='plaster', shop=0x2f8fd8),
    dict(body=0xef6f8a, trim=0xfff4e6, frame=0xffffff, glass=0x9fd6ec, kind='plaster', shop=0x8a5ad8),
]
def look_for(b):
    x0, y0, z0, x1, y1, z1 = b['box']
    if abs((x0 + x1) / 2 - D['spawn']['x']) < 1: return LOOKS[0]
    if z0 > 88: return LOOKS[3] if x0 < -60 else LOOKS[4]
    return LOOKS[1] if x0 < -60 else LOOKS[2]

def shade(hx, k):
    r, g, b = (hx >> 16) & 255, (hx >> 8) & 255, hx & 255
    c = lambda v: max(0, min(255, int(v * k)))
    return (c(r) << 16) | (c(g) << 8) | c(b)

def on_street(axis, f, w):   # wall on the block's outer edge (shops, awnings)
    inner = (blk['x0'] + sw, blk['x1'] - sw, blk['z0'] + sw, blk['z1'] - sw)
    return (axis == 'x' and ((f < 0 and abs(w - inner[0]) < 0.2) or (f > 0 and abs(w - inner[1]) < 0.2))) or \
           (axis == 'z' and ((f < 0 and abs(w - inner[2]) < 0.2) or (f > 0 and abs(w - inner[3]) < 0.2)))

def building(b):
    x0, y0, z0, x1, y1, z1 = b['box']
    L = look_for(b)
    body, trim = H(L['body']), H(L['trim'])
    BLD.box(x0, y0, z0, x1, y1, z1, body, skip=('-y', '+y'))
    roof(x0, z0, x1, z1, y1, abs((x0 + x1) / 2 - D['spawn']['x']) < 1 and y1 == D['spawn']['y'])
    for (axis, f, w, a0, a1) in (('x', -1, x0, z0, z1), ('x', 1, x1, z0, z1), ('z', -1, z0, x0, x1), ('z', 1, z1, x0, x1)):
        facade(Wall(BLD, axis, f, w), L, a0, a1, y0, y1, on_street(axis, f, w) and y0 < 1, (axis, f), alley_wall(b, axis, f, w))

def roof(x0, z0, x1, z1, y, spawn):
    """Roof deck: grout base + tiles (terracotta on the arrival roof, grey slabs elsewhere)."""
    BLD.box(x0, y - 0.02, z0, x1, y, z1, H(0x9a9288 if not spawn else 0x9c6a4e), skip=('-y', '-x', '+x', '-z', '+z'))
    t = 1.5 if spawn else 3.0
    cols = [0xd98a5f, 0xcf7f55, 0xe0956a, 0xd48459] if spawn else [0xc9c3b8, 0xc2bcb1, 0xcfc9be]
    nx, nz = max(1, round((x1 - x0 - 0.8) / t)), max(1, round((z1 - z0 - 0.8) / t))
    for i in range(nx):
        for j in range(nz):
            a, b = x0 + 0.4 + (x1 - x0 - 0.8) * i / nx + 0.04, z0 + 0.4 + (z1 - z0 - 0.8) * j / nz + 0.04
            c, d = x0 + 0.4 + (x1 - x0 - 0.8) * (i + 1) / nx - 0.04, z0 + 0.4 + (z1 - z0 - 0.8) * (j + 1) / nz - 0.04
            BLD.quad((a, y + 0.012, b), (a, y + 0.012, d), (c, y + 0.012, d), (c, y + 0.012, b), H(rnd.choice(cols)))

def alley_wall(me, axis, f, w):
    """True when another building's wall stands within 7 m in front (narrow alley: seen only edge-on)."""
    for o in D['buildings']:
        if o is me: continue
        X0, Y0, Z0, X1, Y1, Z1 = o['box']
        if axis == 'x':
            face = X0 if f > 0 else X1
            if 0 <= (face - w) * f < 7 and min(Z1, me['box'][5]) - max(Z0, me['box'][2]) > 2 and Y1 > me['box'][1] + 3: return True
        else:
            face = Z0 if f > 0 else Z1
            if 0 <= (face - w) * f < 7 and min(X1, me['box'][3]) - max(X0, me['box'][0]) > 2 and Y1 > me['box'][1] + 3: return True
    return False

def facade(W, L, a0, a1, y0, y1, street, side, alley=False):
    trim, body = H(L['trim']), H(L['body'])
    frame, glass = H(L['frame']), L['glass']
    span = a1 - a0
    if y0 < 1:
        W.box(a0, a1, 0, 0.7, 0, 0.06, H(shade(L['body'], 0.72)))   # plinth
    # cornice + parapet rim at the top (small: hands touch the wall box)
    W.box(a0 - 0.12, a1 + 0.12, y1 - 0.75, y1 - 0.5, 0, 0.14, trim)
    W.box(a0 - 0.2, a1 + 0.2, y1 - 0.5, y1, 0, 0.24, trim)
    W.box(a0, a1, y1 - 0.95, y1 - 0.75, 0, 0.08, trim, skip=('-y',))
    # corner quoins (plaster) / brick piers
    if L['kind'] == 'plaster':
        v, k = y0 + (0.7 if y0 < 1 else 0), 0
        while v < y1 - 1.2:
            wq = 0.75 if k % 2 == 0 else 0.45
            W.box(a0, a0 + 0.8, v, v + 0.62, 0, 0.06, trim); W.box(a1 - 0.8, a1, v, v + 0.62, 0, 0.06, trim)
            v += 1.3; k += 1
    else:
        W.box(a0, a0 + 0.5, y0, y1 - 0.75, 0, 0.08, H(shade(L['body'], 0.9))); W.box(a1 - 0.5, a1, y0, y1 - 0.75, 0, 0.08, H(shade(L['body'], 0.9)))
    # floors
    ground = 4.3 if y0 < 1 else 0
    fy = [y0 + ground + i * 3.3 for i in range(40) if y0 + ground + i * 3.3 + 3.0 < y1 - 0.9]
    bays = max(1, round(span / 3.1)); bw = span / bays
    for i, f in enumerate(fy):
        if i > 0 or y0 > 1: W.box(a0, a1, f - 0.08, f + 0.06, 0, 0.07, trim)   # floor band
        for k in range(bays):
            u = a0 + (k + 0.5) * bw
            if bw < 1.9: continue
            ww, wh = min(1.3, bw - 0.8), 1.75
            u0, u1, v0, v1 = u - ww / 2, u + ww / 2, f + 0.95, f + 0.95 + wh
            g = H(glass if rnd.random() < 0.7 else rnd.choice([0xdcefff, 0xf6e7c8, 0x6fb3d6]))
            if alley:   # cheap window: glass + sill only
                W.strip(u0, u1, v0, v1, 0.02, g)
                W.box(u0 - 0.12, u1 + 0.12, v0 - 0.16, v0 - 0.06, 0, 0.12, trim, skip=('-y',))
                continue
            W.frame(u0, u1, v0, v1, 0.11, 0.1, frame, g)
            W.strip(u0 + ww / 2 - 0.04, u0 + ww / 2 + 0.04, v0, v1, 0.02, frame)          # mullion
            W.strip(u0, u1, v0 + wh * 0.62, v0 + wh * 0.62 + 0.07, 0.02, frame)           # transom
            W.box(u0 - 0.18, u1 + 0.18, v0 - 0.2, v0 - 0.08, 0, 0.2, trim, skip=('-y',))  # sill
            if L['kind'] == 'brick':
                W.box(u0 - 0.12, u1 + 0.12, v1 + 0.11, v1 + 0.3, 0, 0.07, trim)            # lintel
                W.box(u - 0.14, u + 0.14, v1 + 0.11, v1 + 0.38, 0, 0.1, trim)               # keystone
            if L.get('balcony') and i >= 1 and k % 2 == 1 and i % 2 == 1:
                balcony(W, u - bw * 0.45, u + bw * 0.45, f, H(0xffffff))
            elif rnd.random() < 0.14:   # flower box
                W.box(u0 - 0.05, u1 + 0.05, v0 - 0.48, v0 - 0.2, 0, 0.32, H(0xb5603c))
                W.box(u0, u1, v0 - 0.2, v0 - 0.02, 0.03, 0.3, H(0x4fae3c), skip=('-y',))
                for j in range(3): W.box(u0 + (j + 0.3) * ww / 3, u0 + (j + 0.6) * ww / 3, v0 - 0.05, v0 + 0.08, 0.08, 0.25, H(rnd.choice([0xe0453a, 0xf4c542, 0xef6f8a])), skip=('-y',))
    if y0 < 1:
        groundfloor(W, L, a0, a1, street)
    if L.get('fire') and side == ('x', -1):
        fire_escape(W, (a0 + a1) / 2, fy, H(0x2b3038))

def balcony(W, u0, u1, f, col):
    W.box(u0, u1, f - 0.05, f + 0.12, 0, 0.9, col, soft=0.03)
    W.box(u0, u1, f + 1.0, f + 1.06, 0.84, 0.9, col)
    for (a, b) in ((u0, u0 + 0.06), (u1 - 0.06, u1)):
        W.box(a, b, f + 0.12, f + 1.0, 0, 0.9, col)
    n = int((u1 - u0) / 0.3)
    for i in range(1, n):
        u = u0 + i * (u1 - u0) / n
        W.box(u - 0.02, u + 0.02, f + 0.12, f + 1.0, 0.85, 0.89, col)

def groundfloor(W, L, a0, a1, street):
    shop, frame = H(L['shop']), H(0x3a3f48)
    span = a1 - a0
    n = max(1, round(span / 6.5)); w = span / n
    awn = [H(L['shop']), H(0xfff8ee)]
    for k in range(n):
        u0, u1 = a0 + k * w + 0.5, a0 + (k + 1) * w - 0.5
        if u1 - u0 < 2.5: continue
        if street:
            door = k % 2 == 0
            du0 = u1 - 1.5 if door else u1
            W.frame(u0, du0 - 0.15, 0.55, 3.2, 0.14, 0.12, shop, H(0xa9dcf0))
            W.box(u0 - 0.14, du0 - 0.01, 0.3, 0.55, 0, 0.14, H(0x5b4a3d))      # shop sill
            if door:
                W.frame(du0 + 0.05, u1, 0.0, 2.6, 0.12, 0.12, shop, H(0x6b4a33))
                W.box(du0 + 0.75, du0 + 0.83, 1.1, 1.3, 0, 0.17, H(0xf4c542))    # handle
            # sign board + awning with stripes and a scalloped edge
            W.box(u0 - 0.1, u1 + 0.1, 3.6, 4.15, 0, 0.16, shop, soft=0.04)
            W.box(u0 + 0.3, u1 - 0.3, 3.72, 4.03, 0.16, 0.18, H(0xfff8ee))
            stripes = max(2, int((u1 - u0) / 0.55))
            for s in range(stripes):
                sa, sb = u0 - 0.1 + s * (u1 - u0 + 0.2) / stripes, u0 - 0.1 + (s + 1) * (u1 - u0 + 0.2) / stripes
                c = awn[s % 2]
                low, high = W.p((sa + sb) / 2, 0, 0), W.p((sa + sb) / 2, 9, 0)
                W.quad(W.p(sa, 3.5, 0.02), W.p(sb, 3.5, 0.02), W.p(sb, 2.95, 1.35), W.p(sa, 2.95, 1.35), c, low, 1)
                W.quad(W.p(sa, 2.95, 1.35), W.p(sb, 2.95, 1.35), W.p(sb, 2.65, 1.37), W.p(sa, 2.65, 1.37), c)
                W.quad(W.p(sa, 3.5, 0.0), W.p(sa, 2.95, 1.35), W.p(sb, 2.95, 1.35), W.p(sb, 3.5, 0.0), c, high, 1)   # underside
        else:   # alley side: small high windows + a back door
            W.frame(u0 + 0.6, u0 + 1.8, 1.9, 2.9, 0.1, 0.08, H(L['frame']), H(0x86c3de))
            if k == 0: W.frame(u1 - 1.4, u1 - 0.3, 0, 2.3, 0.1, 0.08, frame, H(0x7a8693))

def fire_escape(W, u, floors, col):
    for i, f in enumerate(floors[1:], 1):
        W.box(u - 2.4, u + 2.4, f - 0.08, f, 0, 1.25, col)
        W.box(u - 2.4, u + 2.4, f + 0.95, f + 1.02, 1.18, 1.25, col)
        W.box(u - 2.4, u + 2.4, f + 0.45, f + 0.5, 1.19, 1.24, col)
        for k in range(9):
            uu = u - 2.4 + k * 0.6
            W.box(uu, uu + 0.035, f, f + 0.97, 1.2, 1.235, col)
        for e in (u - 2.4, u + 2.37):
            W.box(e, e + 0.03, f, f + 1.0, 0.0, 1.25, col)
        # stair to the floor above (diagonal: steps)
        if i < len(floors) - 1:
            for s in range(10):
                t = s / 10
                W.box(u - 2.2 + t * 3.6, u - 2.2 + t * 3.6 + 0.4, f + t * 3.3, f + t * 3.3 + 0.05, 0.25, 1.05, col)
    if floors:
        f = floors[1] if len(floors) > 1 else floors[0]
        for r in (u + 1.6, u + 2.05):
            W.box(r, r + 0.04, f - 3.0, f, 1.0, 1.04, col)   # drop ladder rails
        for s in range(8): W.box(u + 1.6, u + 2.09, f - 3.0 + s * 0.38, f - 3.0 + s * 0.38 + 0.04, 1.0, 1.04, col)

for b in D['buildings']: building(b)

# spawn roof: parapet + gardens with brick edges (the game's parapet / garden spots)
sx0, sy0, sz0, sx1, sy1, sz1 = D['spawnBox']
for p in D['props']:
    x0, y0, z0, x1, y1, z1 = p['box']
    if abs(y0 - sy1) < 0.01 and (x1 - x0 > 20 or z1 - z0 > 20):
        BLD.sbox(x0, y0, z0, x1, y1 + 0.05, z1, H(0xfff1d0), b=0.06)
for q in D['slabs']:
    BLD.sbox(q['x0'] - 0.2, q['y0'], q['z0'] - 0.2, q['x1'] + 0.2, q['y0'] + 0.45, q['z1'] + 0.2, H(0xb5603c), b=0.08)
    BLD.box(q['x0'], q['y0'] + 0.3, q['z0'], q['x1'], q['y0'] + 0.5, q['z1'], H(0x4fae3c), skip=('-y',))

# --- street: asphalt, markings, sidewalk tiles, curbs ---------------------------------------------
ASP = [0x4a4e55, 0x474b52, 0x4e525a, 0x45494f]
def asphalt(x0, z0, x1, z1):
    nx, nz = max(1, round((x1 - x0) / 3)), max(1, round((z1 - z0) / 3))
    for i in range(nx):
        for j in range(nz):
            a, b = x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz
            STR.quad((a, 0.075, b), (a, 0.075, b + (z1 - z0) / nz), (a + (x1 - x0) / nx, 0.075, b + (z1 - z0) / nz), (a + (x1 - x0) / nx, 0.075, b), H(rnd.choice(ASP)))
bx0, bz0, bx1, bz1 = blk['x0'], blk['z0'], blk['x1'], blk['z1']
asphalt(R['x0'], R['z0'], R['x1'], bz0)        # north avenue half + corners
asphalt(bx1, bz0, R['x1'], R['z1'])            # east main street half
asphalt(R['x0'], bz0, bx0, R['z1'])            # west street half
asphalt(bx0, bz1, bx1, R['z1'])                # south street half
def paint(x0, z0, x1, z1, col=0xf7f4ee, y=0.082):
    STR.quad((x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0), H(col))
paint(R['x0'], R['z0'] + 0.08, R['x1'], R['z0'] + 0.24, 0xf4c542)               # avenue centre (yellow)
paint(R['x1'] - 0.24, bz0, R['x1'] - 0.08, R['z1'], 0xf4c542)                    # main street centre
for x in range(int(R['x0']) + 2, -14, 7): paint(x, 46.4, x + 3, 46.58)            # avenue lane dashes
for z in range(int(bz0) + 6, int(R['z1']) - 2, 7): paint(-5.6, z, -5.42, z + 3)   # main street lane dashes
for z in range(int(bz0) + 6, int(R['z1']) - 2, 7): paint(R['x0'] + 0.05, z, R['x0'] + 0.2, z + 3)
for x in range(int(bx0) + 6, int(bx1) - 4, 7): paint(x, R['z1'] - 0.2, x + 3, R['z1'] - 0.05)
def zebra(x0, z0, x1, z1, along_x):
    if along_x:
        x = x0 + 0.4
        while x < x1 - 0.5: paint(x, z0, x + 0.6, z1); x += 1.2
    else:
        z = z0 + 0.4
        while z < z1 - 0.5: paint(x0, z, x1, z + 0.6); z += 1.2
zebra(bx1 - 3.6, R['z0'], bx1 - 0.6, bz0 - 0.4, False)
zebra(bx0 + 0.6, R['z0'], bx0 + 3.6, bz0 - 0.4, False)
zebra(bx1 + 0.4, bz0 + 0.6, R['x1'], bz0 + 3.6, True)
zebra(R['x0'], bz0 + 0.6, bx0 - 0.4, bz0 + 3.6, True)
for (x, z) in ((bx1 + 4, bz0 + 14), (bx0 + 20, bz0 - 5), (bx0 - 4, bz1 - 10)):   # manholes + drains
    STR.cyl(x, 0.07, z, 0.45, 0.02, H(0x3a3d42), n=14); STR.cyl(x, 0.07, z, 0.32, 0.025, H(0x55595f), n=14)
# sidewalk: grout base + tiles, curb stones
STR.box(bx0, 0.0, bz0, bx1, 0.165, bz1, H(0xa59d90), skip=('-y',))
def tiles(x0, z0, x1, z1):
    nx, nz = max(1, round((x1 - x0) / 1.25)), max(1, round((z1 - z0) / 1.25))
    for i in range(nx):
        for j in range(nz):
            a, b = x0 + (x1 - x0) * i / nx + 0.035, z0 + (z1 - z0) * j / nz + 0.035
            c, d = x0 + (x1 - x0) * (i + 1) / nx - 0.035, z0 + (z1 - z0) * (j + 1) / nz - 0.035
            STR.quad((a, 0.172, b), (a, 0.172, d), (c, 0.172, d), (c, 0.172, b), H(rnd.choice([0xdcd5c8, 0xd4cdbf, 0xe0d9cc, 0xd8d0c2])))
cw = 0.3
tiles(bx0 + cw, bz0 + cw, bx1 - cw, bz0 + sw)
tiles(bx0 + cw, bz1 - sw, bx1 - cw, bz1 - cw)
tiles(bx0 + cw, bz0 + sw, bx0 + sw, bz1 - sw)
tiles(bx1 - sw, bz0 + sw, bx1 - cw, bz1 - sw)
for (a, b, c, d) in ((bx0, bz0, bx1, bz0 + cw), (bx0, bz1 - cw, bx1, bz1), (bx0, bz0, bx0 + cw, bz1), (bx1 - cw, bz0, bx1, bz1)):
    STR.sbox(a, 0.0, b, c, 0.19, d, H(0xeae6de), b=0.05)
# yard between the buildings (alleys)
STR.box(bx0 + sw, 0.0, bz0 + sw, bx1 - sw, 0.14, bz1 - sw, H(0x8f8a82), skip=('-y',))

# --- street props: every collision box of the game, rebuilt nicer -------------------------------
lamp_heads = []
for p in D['props'] + D['deco']:
    x0, y0, z0, x1, y1, z1 = p['box']
    w, h, d = x1 - x0, y1 - y0, z1 - z0
    col = p['color']
    if abs(y0 - sy1) < 0.01 and (w > 20 or d > 20): continue   # parapet: done above
    if h > 3.5 and w < 0.3 and d < 0.3:                          # lamp post: tapered pole, base, curved arm, lantern
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        PROP.cyl(cx, 0.0, cz, 0.16, 0.5, H(0x2b3038), n=10, r2=0.11)
        PROP.cyl(cx, 0.5, cz, 0.08, h - 0.5, H(0x2f3a44), n=8, r2=0.06)
        PROP.sphere(cx, y1 + 0.05, cz, 0.12, H(0x2f3a44))
        lamp_heads.append((cx, y1, cz))
        continue
    if col == 0x2b3038 and abs(w - 0.4) < 0.05 and abs(h - 0.6) < 0.05:   # lantern head (game deco) -> glass lantern
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        PROP.cyl(cx, y0, cz, 0.22, 0.08, H(0x2b3038), n=8)
        PROP.cyl(cx, y0 + 0.08, cz, 0.18, 0.38, H(0xfff1b8), n=8, r2=0.22)
        PROP.cyl(cx, y0 + 0.46, cz, 0.28, 0.16, H(0x2b3038), n=8, r2=0.05)
        continue
    if col in (0xb8743a, 0xa8743f, 0xb07a45):   # wood: benches, posts
        PROP.sbox(x0, y0, z0, x1, y1, z1, H(col), b=min(0.04, w * 0.3, d * 0.3))
        continue
    PROP.sbox(x0, y0, z0, x1, y1, z1, H(col), b=min(0.06, w * 0.3, h * 0.3, d * 0.3))
for k in D['cyls']:
    n = max(8, k.get('sides', 10))
    if k.get('cone'): PROP.cyl(k['x'], k['y0'], k['z'], k['r'], k['h'], H(k['color']), n=n, r2=0.02)
    else:
        PROP.cyl(k['x'], k['y0'], k['z'], k['r'], k['h'], H(k['color']), n=n)
        if k['color'] == 0x2f7d4f:   # bin: rim + lid
            PROP.cyl(k['x'], k['y0'] + k['h'], k['z'], k['r'] + 0.03, 0.06, H(0x23603c), n=n)
        if k['color'] == 0xe0393a:   # hydrant: cap + side nozzles
            PROP.sphere(k['x'], k['y0'] + k['h'], k['z'], k['r'] * 0.9, H(0xe0393a), sy=0.7)
            PROP.cyl(k['x'] - k['r'] - 0.08, k['y0'] + k['h'] * 0.6, k['z'] - 0.05, 0.06, 0.1, H(0xf4c542), n=6)

# --- trees: palms on the sidewalk, a round tree + a palm in the roof gardens -------------------
def palm(x, y, z, s):
    hgt = 6.2 * s
    for i in range(7):   # bent, ringed trunk
        t0, t1 = i / 7, (i + 1) / 7
        PROP.cyl(x + math.sin(t0 * 1.2) * 0.6 * s, y + t0 * hgt, z, 0.24 * s * (1 - t0 * 0.35), hgt / 7 + 0.02, H(0x9a6b45 if i % 2 else 0x8a5d3b), n=8, r2=0.24 * s * (1 - t1 * 0.35))
    tx, ty = x + math.sin(1.2) * 0.6 * s, y + hgt
    for i in range(8):
        a = i / 8 * 2 * math.pi + 0.3
        for j in range(5):   # drooping leaf from segments
            r0, r1 = 0.3 + j * 0.62, 0.3 + (j + 1) * 0.62
            d0, d1 = -0.08 * j * j, -0.08 * (j + 1) * (j + 1)
            wdt = 0.42 * math.sin((j + 0.5) / 5 * math.pi) * s + 0.06
            ca, sa = math.cos(a), math.sin(a)
            px, pz = -sa * wdt, ca * wdt
            c = H(0x3f9a32 if j % 2 else 0x4fae3c)
            p0 = (tx + ca * r0 * s, ty + d0 * s, z + sa * r0 * s); p1 = (tx + ca * r1 * s, ty + d1 * s, z + sa * r1 * s)
            PROP.quad((p0[0] - px, p0[1] + 0.05, p0[2] - pz), (p1[0] - px * 0.7, p1[1] + 0.05, p1[2] - pz * 0.7), (p1[0] + px * 0.7, p1[1] + 0.05, p1[2] + pz * 0.7), (p0[0] + px, p0[1] + 0.05, p0[2] + pz), c)
            PROP.quad((p0[0], p0[1] + 0.16, p0[2]), (p1[0], p1[1] + 0.16, p1[2]), (p1[0] + px * 0.7, p1[1] + 0.05, p1[2] + pz * 0.7), (p0[0] + px, p0[1] + 0.05, p0[2] + pz), c)
    for i in range(3): PROP.sphere(tx + math.cos(i * 2.1) * 0.25, ty - 0.25, z + math.sin(i * 2.1) * 0.25, 0.17 * s, H(0x7a5a2f))
    PROP.cyl(x, y, z, 0.55 * s, 0.12, H(0x6b4a33), n=10)   # soil ring
def round_tree(x, y, z, s):
    PROP.cyl(x, y, z, 0.32 * s, 2.6 * s, H(0x8a5d3b), n=8, r2=0.22 * s)
    for (dx, dy, dz, r) in ((0, 3.6, 0, 1.6), (0.9, 3.1, 0.4, 1.15), (-0.8, 3.2, -0.5, 1.2), (0.2, 4.4, -0.3, 1.1), (-0.3, 3.0, 0.9, 1.0)):
        PROP.sphere(x + dx * s, y + dy * s, z + dz * s, r * s, H(rnd.choice([0x5cbd47, 0x4fae3c, 0x63c24e])), sy=0.9, sub=2)
for t in D['trees']:
    if t['kind'] == 'palm': palm(t['x'], t['y'], t['z'], t['s'])
    else: round_tree(t['x'], t['y'], t['z'], t['s'])

# --- alley clutter: dumpster, crates, barrels (drawn only; small) --------------------------------
for (x, z) in ((-68.8, 70), (-37.8, 62), (-53.3, 93.2)):
    PROP.sbox(x - 0.8, 0.14, z - 1.1, x + 0.8, 1.35, z + 1.1, H(0x3a8a4e), b=0.05)
    PROP.sbox(x - 0.85, 1.3, z - 1.15, x + 0.85, 1.42, z + 1.15, H(0x2c6b3c), b=0.03)
    PROP.sbox(x - 0.5, 0.14, z + 1.4, x + 0.5, 1.14, z + 2.4, H(0xb07a45), b=0.04)
    PROP.cyl(x + 0.2, 0.14, z - 1.8, 0.32, 0.95, H(0x2f6fd0), n=12)

objs = [g.build(coll) for g in (BLD, STR, PROP)]
print({o.name: len(o.data.polygons) for o in objs}, 'tris~', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs))
