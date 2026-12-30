"""Which spot of each monkey's picture is fur, shirt or skin -> src/island/npcMasks.js (used by mods/npcs.js to give fur and shirts other colours).
   uv run --no-project --with pillow --with numpy --with scipy python tools/npcMasks.py [folder for test pictures]
Each spot goes to the nearest colour of its monkey's list below (shade counts less than tint); the 3D parts (shirt / not shirt) decide in doubt; then the borders are smoothed.
R = fur, G = shirt, B = skin and the dark mouth line. Run again when npcData.js changes."""
import sys, re, io, json, base64, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import uniform_filter, gaussian_filter, distance_transform_edt
SKIN, DARK = [(236, 196, 166), (214, 160, 130), (232, 178, 148)], (42, 16, 16)
#            fur                                shirt                                             everything else that keeps its colour
P = {
 'kid_cap':   [[(173,114,45),(120,75,28)],      [(92,205,155),(50,140,100)],                      [(40,58,110),(28,38,75)]],
 'girl_bow':  [[(170,89,60),(120,58,38)],       [(245,212,66),(190,150,40)],                      [(125,60,205),(80,35,140)]],
 'dad_green': [[(80,51,38),(58,36,27)],         [(48,130,75),(28,85,48)],                         []],
 'mom_red':   [[(214,184,125),(170,140,85),(130,105,62)], [(228,75,70),(170,45,45)],              [(40,80,105),(25,45,65)]],
 'grandpa':   [[(107,106,109),(70,70,74)],      [(45,85,135),(30,58,98)],                         [(240,240,240),(200,200,200),(45,52,68)]],
 'grandma':   [[(178,175,178),(215,213,218),(130,128,132)], [(45,175,155),(28,120,105)],          [(240,232,185)]],
 'baller':    [[(72,52,45),(52,36,31)],         [(40,150,155),(236,236,236),(36,46,54),(170,175,178)], [(205,150,35),(140,98,20)]],
 'hippie':    [[(153,58,46),(110,38,30)],       [(182,92,70),(205,180,135)],                      [(200,180,120),(40,140,95),(150,155,130)]],
 'runner':    [[(203,174,130),(160,132,92),(125,100,68)], [(35,90,185),(225,228,236),(24,60,130)], [(90,215,55),(50,150,30)]],
 'tourist':   [[(152,88,47),(110,60,30)],       [(238,226,170),(40,155,150),(228,150,55),(190,178,125)], [(205,165,100),(150,115,65),(45,110,180)]],
 'hipster':   [[(122,123,127),(90,91,95)],      [(125,60,175),(238,130,45),(40,165,150),(85,38,120)], [(58,46,54),(38,30,36),(28,30,36)]],
 'builder':   [[(137,85,49),(98,58,32)],        [(236,115,30),(185,190,198),(80,86,96),(165,75,18)], [(250,205,40),(190,145,20)]],
}
def lab(c):
    c = np.asarray(c, float) / 255; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    m = np.cbrt(c @ np.array([[.4122214708, .2119034982, .0883024619], [.5363325363, .6806995451, .2817188376], [.0514459929, .1073969566, .6299787005]]))
    return m @ np.array([[.2104542553, 1.9779984951, .0259040371], [.7936177850, -2.4285922050, .7827717662], [-.0040720468, .4505937099, -.8086757660]])
W = np.array([.42, 1, 1])
def costs(px, name, prior):
    F, C, O = P[name]; L = lab(px) * W
    near = lambda cols: np.min([np.linalg.norm(L - lab(c) * W, axis=-1) for c in cols], axis=0) if cols else np.full(L.shape[:-1], 9.)
    f, s = near(F), near(SKIN)
    if name in ('runner', 'mom_red'):      # fur as light as the skin: only its yellow tone tells them apart
        q = px.astype(float); t = (2 * q[..., 1] - q[..., 0] - q[..., 2]) / np.maximum(q @ [.3, .55, .15], 40); f, s = [np.minimum(f, s) + np.clip(d * 1.5, 0, .1) for d in (np.where(q @ [.3, .55, .15] < 135, -.1, .028 - t), np.where(q @ [.3, .55, .15] < 135, .1, t - .028))]      # dark = the shade under the shirt: fur
    return np.stack([f + .07 * prior, near(C) + .07 * (1 - prior), s + .07 * prior, near([DARK]) + .015, near(O) + .07 * prior], -1)
src = open('src/island/npcData.js', encoding='utf8').read(); NPCS = json.loads(src[src.index('=', src.index('export const NPCS')) + 1:].strip().rstrip(';'))
B = lambda s, t: np.frombuffer(base64.b64decode(s), t)
def one(n):
    im = np.asarray(Image.open(io.BytesIO(base64.b64decode(n['tex']))).convert('RGB')); H, Wd = im.shape[:2]; l = n['lods'][0]
    uv = B(l['uv'], '<u2').reshape(-1, 2) / 65535; m = B(l['mask'], 'u1').reshape(-1, 2); ix = B(l['idx'], '<u2').reshape(-1, 3)
    k = Image.new('L', (Wd, H), 255); D = ImageDraw.Draw(k); K = np.array([127 if 0 < a < 254 else int(a / 255 * 126) for a in m[:, 1]])
    XY = uv * [Wd, H]; shade = (m[ix, 1].mean(1) / 255 * 200).astype(int)
    for t, q in zip(ix, shade): D.polygon([tuple(XY[i]) for i in t], fill=int(q))
    pos = B(l['pos'], '<i2').reshape(-1, 3) / 32767 * 2; bare = Image.new('L', (Wd, H)); D = ImageDraw.Draw(bare); D.rectangle([.745 * Wd, 0, .88 * Wd, .255 * H], fill=255)      # the eyes, and the lips and nose: never fur
    c = pos[ix].mean(1)
    for t in ix[(m[ix, 0].min(1) > 200) & (uv[ix, 0].max(1) < .501) & (abs(c[:, 0]) < .1) & (c[:, 1] > .635) & (c[:, 1] < .745) & (c[:, 2] > .12)]: D.polygon([(uv[i][0] * Wd, uv[i][1] * H) for i in t], fill=255)
    bare = gaussian_filter(np.asarray(bare) / 255., 1.5) > .5
    a = np.asarray(k).astype(float); idx = distance_transform_edt(a > 210, return_distances=False, return_indices=True); prior = gaussian_filter(a[idx[0], idx[1]] / 200, 3)      # gaps between the pieces take the nearest piece
    cost = costs(im, n['name'], prior); cost = np.stack([uniform_filter(cost[..., i], 9 if n['name'] in ('runner', 'mom_red') else 5) for i in range(5)], -1); cost[bare, 0] += 5; cost[bare, 1] += 5; best = cost.argmin(-1)
    M = np.stack([best == 0, best == 1, (best == 2) | (best == 3)], -1).astype(float); M = np.stack([gaussian_filter(M[..., i], 1.1) for i in range(3)], -1)
    pic = Image.fromarray((M * 255).round().astype('u1')).resize((Wd // 2, H // 2), Image.BOX); f = io.BytesIO(); pic.save(f, 'webp', quality=60, method=6)
    far = n['lods'][4]; col = (B(far['col'], 'u1').reshape(-1, 4)[:, :3] / 255.) ** 2; col = np.where(col <= .0031308, col * 12.92, 1.055 * np.maximum(col, 1e-9) ** (1 / 2.4) - .055) * 255
    fm = B(far['mask'], 'u1').reshape(-1, 2)[:, 1] / 255.; b = costs(col, n['name'], fm).argmin(-1); fb = np.stack([b == 0, b == 1], -1).astype('u1') * 255
    res = dict(pic=base64.b64encode(f.getvalue()).decode(), far=base64.b64encode(fb.tobytes()).decode())
    print(n['name'], len(f.getvalue()) // 1024, 'KB', (M.mean((0, 1)) * 100).round())
    if len(sys.argv) > 1:
        x = im / 255.; q = np.asarray(pic.resize((Wd, H), Image.BILINEAR)) / 255.; lum = x @ [.3, .55, .15]; fl = np.array(P[n['name']][0][0]) @ [.3, .55, .15] / 255
        y = x * (1 - q[..., :1]) + np.array([50, 48, 54]) / 255 * np.clip(lum / fl, .55, 1.35)[..., None] * q[..., :1]; y = y * (1 - q[..., 1:2]) + lum[..., None] * np.array([1, .45, 1.3]) * q[..., 1:2]
        Image.fromarray((np.clip(y, 0, 1) * 255).astype('u1')).save(f'{sys.argv[1]}/{n["name"]}_t.webp', quality=90)
    return n['name'], res
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(4) as pool: out = dict(pool.map(one, [n for n in NPCS if not n.get('tool')]))
open('src/island/npcMasks.js', 'w', encoding='utf8', newline='\n').write('// Made by tools/npcMasks.py, do not edit: per monkey a picture (R fur, G shirt, B skin) and the same for the corners of the far model.\nexport const MASKS = ' + json.dumps(out) + ';\n')
