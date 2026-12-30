# Builds the cosmetics. From the project folder:
#   blender -b --factory-startup -P tools/cosmetics/build.py -- [--only crown,scarf | --group hat,face] [--sheet out.png --monkey monkey.glb] [--pack] [--singles]
# --sheet: one picture of the chosen models, worn by the monkey if --monkey is given (--back: from behind).
# --icons: a 256 px picture without background of every model, assets/cosmetics/<name>.png.
# --pack: assets/cosmetics/cosmetics.glb + cosmetics.json. --singles: one file per model in assets/cosmetics/<name>.glb.
import bpy, sys, os, json, math, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from mathutils import Vector, Matrix
import ckit as kit, catlas as atlas, glb
for _m in ('hats', 'face', 'body', 'held'):
    if os.path.exists(os.path.join(HERE, _m + '.py')):
        __import__(_m)
#  # noqa: F401

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda k: args[args.index(k) + 1] if k in args else None
OUT = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'assets', 'cosmetics')

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

names = [n for n, (_, g, _f) in kit.MODELS.items()
         if (not opt('--only') or n in opt('--only').split(',')) and (not opt('--group') or g in opt('--group').split(','))]

# --- the shared picture and material
px = atlas.picture()
img = bpy.data.images.new('cosmetics_atlas', px.shape[1], px.shape[0])
img.pixels.foreach_set(px.ravel())
img.update()
img.pack()
mat = bpy.data.materials.new('Cosmetics')
try:
    mat.use_nodes = True
except Exception:
    pass
nt = mat.node_tree
bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
att = nt.nodes.new('ShaderNodeVertexColor'); att.layer_name = 'Col'
mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'
fac = next(s for s in mul.inputs if s.enabled and s.type == 'VALUE'); fac.default_value = 1
ca, cb = [s for s in mul.inputs if s.type == 'RGBA']
nt.links.new(tex.outputs[0], ca); nt.links.new(att.outputs[0], cb)
nt.links.new(next(s for s in mul.outputs if s.type == 'RGBA'), bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.62
bsdf.inputs['Metallic'].default_value = 0

HAND = json.load(open(os.path.join(HERE, 'hand.json')))      # the game's hand, closed round every held thing (hand.mjs)
t0, info, obs = time.time(), [], []
for n in names:
    title, group, f = kit.MODELS[n]
    m = kit.M(n)
    f(m)
    o = m.finish(mat)
    obs.append(o)
    P, _n, _u, _c, I = glb.mesh_arrays(o)                  # sizes of what is really drawn, in the game's axes: x right, y up, z back
    tris, small, big = len(I) // 3, P.min(0).tolist(), P.max(0).tolist()
    c = [Vector(b) for b in o.bound_box]
    lo, hi = [min(v[k] for v in c) for k in range(3)], [max(v[k] for v in c) for k in range(3)]
    info.append(dict(name=n, title=title, place=group, tris=tris,
                     min=[round(v, 3) + 0.0 for v in small], max=[round(v, 3) + 0.0 for v in big],
                     at=[round(v / 100, 4) for v in (lambda q: (q[0], q[2], -q[1]))(kit.PLACES[group][0])],
                     turn=[round(math.radians(v), 4) for v in (lambda q: (q[0], q[2], -q[1]))(kit.TURN.get(group, (0, 0, 0)))]))
    if n in HAND['held']:                              # goes into the hand (node Hand_L), not on the standing monkey
        info[-1].update(on='Hand_L', at=HAND['held'][n]['at'], turn=HAND['held'][n]['turn'], arm=HAND['held'][n]['arm'], fingers=HAND['held'][n]['fingers'])
    print(f'{n:18s} {tris:6d} tris  {hi[0]-lo[0]:.2f} x {hi[1]-lo[1]:.2f} x {hi[2]-lo[2]:.2f} m')
print('built', len(names), 'models', sum(i['tris'] for i in info), 'tris in', round(time.time() - t0, 1), 's')


if '--pack' in args or '--singles' in args:
    picture = glb.jpeg(img)
if '--pack' in args:
    os.makedirs(OUT, exist_ok=True)
    glb.write(os.path.join(OUT, 'cosmetics.glb'), obs, picture, label='Cosmetics')
    with open(os.path.join(OUT, 'cosmetics.json'), 'w', newline='\n') as fh:
        fh.write('[\n' + ',\n'.join('  ' + json.dumps(i) for i in info) + '\n]\n')
if '--singles' in args:                                  # next to the pack: deeper folders get too long for Windows
    os.makedirs(OUT, exist_ok=True)
    img.scale(512, 512)
    small = glb.jpeg(img, 85)
    for o in obs:
        glb.write(os.path.join(OUT, o.name + '.glb'), [o], small, small=False, label='Cosmetics')


def lights(view, right, up):
    for e, d, col in ((3.0, view + right * -0.6 + up * 0.9, (1, 0.93, 0.8)), (0.8, view + right * 1.2 - up * 0.2, (0.7, 0.85, 1))):
        l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.color = col; l.angle = 0.2
        lo = bpy.data.objects.new('l', l); lo.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(lo)
        lamps.append(lo)
    if not sc.world:
        sc.world = bpy.data.worlds.new('w')
    next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (0.42, 0.62, 0.85, 1)
    sc.render.engine = 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = 12
    sc.view_settings.view_transform = 'Standard'


lamps = []
if '--icons' in args:
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    cam.type = 'ORTHO'; cam.ortho_scale = 1; cam.clip_end = 50
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = 256
    s_ = sc.render.image_settings; s_.file_format, s_.color_mode, s_.compression = 'PNG', 'RGBA', 90
    for o in obs:
        o.hide_render = True
    # seen from the front; back, tail and held things from behind; wrists and the ring from the outside
    for side, view in ((0, (-0.5, -1, 0.25)), (1, (-0.5, 1, 0.25)), (2, (1, -0.6, 0.35))):
        view = Vector(view).normalized()
        right = Vector((0, 0, 1)).cross(view).normalized(); up = view.cross(right)
        for l in lamps:
            bpy.data.objects.remove(l)
        lamps.clear(); lights(view, right, up)
        co.location = view * 20; co.rotation_euler = view.to_track_quat('Z', 'Y').to_euler()
        for o, i in zip(obs, info):
            if side != {'back': 1, 'tail': 1, 'held': 1, 'wrist': 2, 'finger': 2}.get(i['place'], 0):
                continue
            a, b = [v.co.dot(right) for v in o.data.vertices], [v.co.dot(up) for v in o.data.vertices]
            k = 0.94 / max(max(a) - min(a), max(b) - min(b))
            o.matrix_world = Matrix.Translation(-(right * (max(a) + min(a)) + up * (max(b) + min(b))) * k / 2) @ Matrix.Scale(k, 4)
            o.hide_render = False
            sc.render.filepath = os.path.join(OUT, o.name + '.png')
            bpy.ops.render.render(write_still=True)
            o.hide_render = True

if opt('--sheet'):
    cols = int(opt('--cols') or 5)
    rows = math.ceil(len(obs) / cols)
    places = [i['place'] for i in info]
    head = all(p in ('hat', 'face') for p in places)
    monk = None
    if opt('--monkey'):
        bpy.ops.import_scene.gltf(filepath=opt('--monkey'))
        ms = [o for o in sc.objects if o.type == 'MESH' and o not in obs]
        for o in ms:
            o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
            if o.name.startswith('Hand_'):
                bpy.data.objects.remove(o)                 # the game shows its own hand instead
        ms = [o for o in sc.objects if o.type == 'MESH' and o not in obs]
        flip = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))       # the file's axes to Blender's
        def hand(pose, sx):
            p, ix = HAND['poses'][pose], HAND['index']
            me = bpy.data.meshes.new('hand')
            me.from_pydata([(p[i] * sx / 1e4, p[i + 1] / 1e4, p[i + 2] / 1e4) for i in range(0, len(p), 3)], [], [ix[i:i + 3][::sx] for i in range(0, len(ix), 3)])
            ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            ca.data.foreach_set('color', [v for i in range(0, len(HAND['color']), 3) for v in (*[c / 255 for c in HAND['color'][i:i + 3]], 1)])
            me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
            me.materials.append(hm)
            return me
        hm = bpy.data.materials.new('hand'); hm.use_nodes = True
        q_ = hm.node_tree.nodes.new('ShaderNodeVertexColor'); q_.layer_name = 'Col'
        hb = next(n for n in hm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); hb.inputs['Roughness'].default_value = 0.8
        hm.node_tree.links.new(q_.outputs[0], hb.inputs['Base Color'])
        WRIST = lambda sx: Matrix.Translation((0.465 * sx, -0.125, 0.05))
        ELBOW = Matrix.Translation((0.395, 0.165, -0.005))
        BEND = ELBOW @ Matrix.Rotation(-math.pi / 2, 4, 'X') @ ELBOW.inverted()        # the arm bent: the hand in front, thumb up
        fore = [o.data for o in ms if o.name.startswith(('Forearm_L', 'Gauntlet_L'))]
        if head:                                  # only the bust
            ms2 = [o for o in ms if o.name.startswith(('Body', 'Eye'))]
            for o in ms:
                if o not in ms2:
                    bpy.data.objects.remove(o)
            ms = ms2
            import bmesh
            for o in ms:
                b = bmesh.new(); b.from_mesh(o.data)
                bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z < 0.56], context='VERTS')
                b.to_mesh(o.data); b.free()
        monk = [o.data for o in ms]
        for o in ms:
            bpy.data.objects.remove(o)
    W, H = (0.86, 0.84) if head else (1.3, 1.6)
    mid = Vector((0, 0, 0.86 if head else 0.28))
    view = (Vector((-0.5, 1, 0.25)) if '--back' in args or '--yfront' in args else Vector([float(v) for v in opt('--view').split(',')]) if opt('--view') else Vector((-0.55, -1, 0.22))).normalized()
    if '--small' in args:                         # close-up: every model alone, filling its cell
        W, H, monk = 1, 1, None
    right = Vector((0, 0, 1)).cross(view).normalized()
    up = view.cross(right)
    for i, o in enumerate(obs):
        cell = right * ((i % cols - (cols - 1) / 2) * W) + up * (((rows - 1) / 2 - i // cols) * H)
        if monk is None:
            a, b = [v.co.dot(right) for v in o.data.vertices], [v.co.dot(up) for v in o.data.vertices]
            k = 0.9 / max(max(a) - min(a), max(b) - min(b))
            o.matrix_world = Matrix.Translation(cell - (right * (max(a) + min(a)) + up * (max(b) + min(b))) * k / 2) @ Matrix.Scale(k, 4)
            continue
        T = Matrix.Translation(cell - mid)
        h = HAND['held'].get(o.name)
        bend = flip @ BEND @ flip.inverted() if h and h['arm'] == 'up' else Matrix()
        for d in monk:
            q = bpy.data.objects.new('m', d); q.matrix_world = T @ bend if d in fore else T; sc.collection.objects.link(q)
        if not head:
            for sx in (-1, 1):
                q = bpy.data.objects.new('h', hand(o.name if h and sx > 0 else 'open', sx))
                q.matrix_world = T @ (bend if sx > 0 else Matrix()) @ flip @ WRIST(sx); sc.collection.objects.link(q)
        if h:
            o.matrix_world = T @ bend @ flip @ WRIST(1) @ Matrix.Translation(h['at']) @ kit.Euler(h['turn'], 'ZYX').to_matrix().to_4x4() @ flip.inverted()
            continue
        at, rot = kit.PLACES[places[i]][0], kit.TURN.get(places[i], (0, 0, 0))
        o.matrix_world = T @ Matrix.Translation(Vector(at) * 0.01) @ kit.Euler([math.radians(r) for r in rot]).to_matrix().to_4x4()
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co); sc.camera = co
    cam.type = 'ORTHO'; cam.ortho_scale = max(cols * W, rows * H)
    co.location = view * 20; co.rotation_euler = view.to_track_quat('Z', 'Y').to_euler()
    lights(view, right, up)
    px = int(opt('--px') or 380)
    sc.render.resolution_x, sc.render.resolution_y = int(cols * px), int(rows * px * H / W)
    sc.render.filepath = opt('--sheet')
    bpy.ops.render.render(write_still=True)
print('done in', round(time.time() - t0, 1), 's')
