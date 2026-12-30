# Builds the weapon models. From the project folder:
#   blender -b --factory-startup -P tools/weapons/build.py -- [--only ak47,pen | --group guns] [--sheet out.png] [--pack] [--singles]
# --sheet: one picture of the chosen models. --pack: assets/weapons/weapons.glb + weapons.json (what the game loads).
# --singles: one self-contained file per model in assets/weapons/<name>.glb.
import bpy, sys, os, json, math, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from mathutils import Vector, Matrix
import kit, atlas, glb
import guns, melee, fun  # noqa: F401  (they register their models)

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda k: args[args.index(k) + 1] if k in args else None
OUT = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'assets', 'weapons')

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

names = [n for n, (_, g, _f) in kit.MODELS.items()
         if (not opt('--only') or n in opt('--only').split(',')) and (not opt('--group') or g in opt('--group').split(','))]

# --- the shared picture and material
px = atlas.picture()
img = bpy.data.images.new('weapons_atlas', px.shape[1], px.shape[0])
img.pixels.foreach_set(px.ravel())
img.update()
img.pack()
mat = bpy.data.materials.new('Weapons')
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
    info.append(dict(name=n, title=title, group=group, tris=tris,
                     min=[round(v, 3) + 0.0 for v in small], max=[round(v, 3) + 0.0 for v in big]))
    print(f'{n:18s} {tris:6d} tris  {hi[0]-lo[0]:.2f} x {hi[1]-lo[1]:.2f} x {hi[2]-lo[2]:.2f} m')
print('built', len(names), 'models', sum(i['tris'] for i in info), 'tris in', round(time.time() - t0, 1), 's')


if '--pack' in args or '--singles' in args:
    picture = glb.jpeg(img)
if '--pack' in args:
    os.makedirs(OUT, exist_ok=True)
    glb.write(os.path.join(OUT, 'weapons.glb'), obs, picture)
    with open(os.path.join(OUT, 'weapons.json'), 'w', newline='\n') as fh:
        fh.write('[\n' + ',\n'.join('  ' + json.dumps(i) for i in info) + '\n]\n')
if '--singles' in args:                                  # next to the pack: deeper folders get too long for Windows
    os.makedirs(OUT, exist_ok=True)
    img.scale(512, 512)
    small = glb.jpeg(img, 85)
    for o in obs:
        glb.write(os.path.join(OUT, o.name + '.glb'), [o], small, small=False)

if opt('--sheet'):
    cols = int(opt('--cols') or 4)
    rows = math.ceil(len(obs) / cols)
    W, H = 1.5, 1.0
    view = Vector((1, 0.75 if '--front' in args else -0.42, 0.34)).normalized()      # from the right, a bit from behind (or in front)
    right = Vector((0, 0, 1)).cross(view).normalized()
    up = view.cross(right)
    for i, o in enumerate(obs):
        pts = [v.co for v in o.data.vertices]
        a, b = [p.dot(right) for p in pts], [p.dot(up) for p in pts]
        tall = (max(b) - min(b)) > 1.25 * (max(a) - min(a))
        c = Vector([(min(p[k] for p in pts) + max(p[k] for p in pts)) / 2 for k in range(3)])
        R = Matrix.Rotation(math.radians(-52), 3, view) if tall else Matrix()      # long upright things lie across the cell
        q = [R @ (p - c) for p in pts]
        a, b = [p.dot(right) for p in q], [p.dot(up) for p in q]
        s = min(W * 0.9 / (max(a) - min(a)), H * 0.86 / (max(b) - min(b)))
        cell = right * ((i % cols - (cols - 1) / 2) * W - s * (max(a) + min(a)) / 2) + up * (((rows - 1) / 2 - i // cols) * H - s * (max(b) + min(b)) / 2)
        o.matrix_world = Matrix.Translation(cell) @ R.to_4x4() @ Matrix.Scale(s, 4) @ Matrix.Translation(-c)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co); sc.camera = co
    cam.type = 'ORTHO'; cam.ortho_scale = max(cols * W, rows * H)
    co.location = view * 20; co.rotation_euler = view.to_track_quat('Z', 'Y').to_euler()
    for e, d, col in ((3.0, view + right * -0.6 + up * 0.9, (1, 0.93, 0.8)), (0.8, view + right * 1.2 - up * 0.2, (0.7, 0.85, 1))):
        l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.color = col; l.angle = 0.2
        lo = bpy.data.objects.new('l', l); lo.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(lo)
    w = bpy.data.worlds.new('w'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (0.42, 0.62, 0.85, 1)
    sc.render.engine = 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = 16
    sc.view_settings.view_transform = 'Standard'
    px = int(opt('--px') or 400)
    sc.render.resolution_x, sc.render.resolution_y = int(cols * px), int(rows * px * H / W)
    sc.render.filepath = opt('--sheet')
    bpy.ops.render.render(write_still=True)
print('done in', round(time.time() - t0, 1), 's')
