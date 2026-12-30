# The player's own monkey for the mall: a light one for the mirror, and plain shop dummies cut from it (head, body), so that every cosmetic sits exactly as it will on the player.
#   blender -b --factory-startup -P tools/monkeyShop.py -- <monkey.glb> <hand.json>      writes assets/cosmetics/monkey-shop.bin
#   monkey.glb = assets/monkey.glb of the game, hand.json = tools/cosmetics/hand.json of the cosmetics branch (the hand closed round every held thing)
# File like cosmetics-far.bin (see cosmeticsFar.py), levels = [the monkey, near dummies, far dummies], plus pic = { at, n }: the JPEG of the monkey. Colour alpha 0 = no picture.
import bpy, bmesh, json, struct, array, sys, os, tempfile
from mathutils import Vector
MONKEY, HAND = sys.argv[sys.argv.index('--') + 1:][:2]; OUT = 'assets/cosmetics/monkey-shop.bin'; CREAM = (0.80, 0.66, 0.49)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=MONKEY, merge_vertices=True); bpy.context.view_layer.update()
blob = bytearray(); levels = [{}, {}, {}]; clamp = lambda x: max(0.0, min(1.0, x))
def write(lev, name, o, ratio, W=None, colour=None, tex=True):
    for m in list(o.modifiers): o.modifiers.remove(m)
    if ratio < 1: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.use_collapse_triangulate = True
    q = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q.calc_loop_triangles(); uv = q.uv_layers.active.data if tex and q.uv_layers else None; col = q.color_attributes[0] if q.color_attributes else None; nor = q.corner_normals
    cs = [(W @ v.co) if W else v.co for v in q.vertices]; P = [(c.x, c.z, -c.y) for c in cs]; lo = [min(p[k] for p in P) for k in range(3)]; hi = [max(p[k] for p in P) for k in range(3)]
    seen = {}; idx = []; vp = array.array('h'); vn = array.array('b'); vu = array.array('H'); vc = array.array('B')
    for t in q.loop_triangles:
        for li in t.loops:
            vi = q.loops[li].vertex_index; N = nor[li].vector; u = uv[li].uv if uv else (0, 1); c = colour or (col.data[li if col.domain == 'CORNER' else vi].color if col else (1, 1, 1)); key = (vi, round(N.x * 8), round(N.y * 8), round(N.z * 8), round(u[0] * 2048), round(u[1] * 2048))
            if key not in seen:
                seen[key] = len(vn) // 4; p = P[vi]; vp.extend([round(((p[k] - lo[k]) / ((hi[k] - lo[k]) or 1) * 2 - 1) * 32767) for k in range(3)] + [0]); vn.extend([round(N.x * 127), round(N.z * 127), round(-N.y * 127), 0])
                vu.extend([round(clamp(u[0]) * 65535), round(clamp(1 - u[1]) * 65535)]); vc.extend([round(clamp(c[k]) * 255) for k in range(3)] + [255 if tex else 0])
            idx.append(seen[key])
    levels[lev][name] = {'v': len(vn) // 4, 'i': len(idx), 'at': len(blob), 'min': [round(x, 5) for x in lo], 'max': [round(x, 5) for x in hi]}
    for a in (vp, vn, vu, vc, array.array('H', idx)): blob.extend(a.tobytes())
    blob.extend(b'\0' * (-len(blob) % 4)); print(lev, name, len(idx) // 3, 'triangles', levels[lev][name]['min'], levels[lev][name]['max'])
ob = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
for n, r in {'Body': 0.5, 'Eye_L': 0.2, 'Eye_R': 0.2, 'UpperArm_L': 0.5, 'UpperArm_R': 0.5, 'Forearm_L': 0.5, 'Forearm_R': 0.5, 'Gauntlet_L': 0.3, 'Gauntlet_R': 0.4}.items(): write(0, n, ob[n], r)
H = json.load(open(HAND)); F = [tuple(H['index'][i:i + 3]) for i in range(0, len(H['index']), 3)]; C = H['color']
for n, p in H['poses'].items():
    me = bpy.data.meshes.new('h'); me.from_pydata([(p[i] / 1e4, -p[i + 2] / 1e4, p[i + 1] / 1e4) for i in range(0, len(p), 3)], [], F); a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    for i in range(len(p) // 3): a.data[i].color = (C[i * 3] / 255, C[i * 3 + 1] / 255, C[i * 3 + 2] / 255, 1)
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(me); b.free(); me.shade_smooth(); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o); write(0, 'hand_' + n, o, 0.28, tex=False)
# dummies: z here is up; everything in the space of the whole monkey
def cut(names, planes, fix=None):
    b = bmesh.new()
    for n in names: t = bmesh.new(); t.from_mesh(ob[n].data); t.transform(ob[n].matrix_world); m = bpy.data.meshes.new('t'); t.to_mesh(m); t.free(); b.from_mesh(m)
    for co, no in planes:      # keeps the side no points to, closes the hole
        g = bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=co, plane_no=no, clear_inner=True); e = [x for x in g['geom_cut'] if isinstance(x, bmesh.types.BMEdge)]; bmesh.ops.holes_fill(b, edges=e, sides=0)
    if fix:
        for v in b.verts: fix(v.co)
    bmesh.ops.triangulate(b, faces=b.faces[:]); m = bpy.data.meshes.new('d'); b.to_mesh(m); b.free(); m.shade_smooth(); o = bpy.data.objects.new('d', m); bpy.context.collection.objects.link(o); return o
def flat(c):      # the tuft of hair lies down under the hats
    if c.z > 0.9: c.z = 0.9 + (c.z - 0.9) * 0.25
head = cut(['Body', 'Eye_L', 'Eye_R'], [(Vector((0, 0, 0.605)), Vector((0, 0, 1)))], flat)
torso = cut(['Body', 'UpperArm_L', 'UpperArm_R'], [(Vector((0, 0, 0.015)), Vector((0, 0, 1))), (Vector((0, 0, 0.6)), Vector((0, 0, -1))), (Vector((0.30, 0, 0.30)), Vector((-0.75, 0, 0.66))), (Vector((-0.30, 0, 0.30)), Vector((0.75, 0, 0.66)))])
for n, o in (('head', head), ('body', torso)):      # one smooth skin like a real shop dummy: no eyes, seams or fringes
    bpy.context.view_layer.objects.active = o; m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.009; m = o.modifiers.new('s', 'SMOOTH'); m.factor = 0.5; m.iterations = 9 if n == 'head' else 22; o.data = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data.shade_smooth()
    k = sum(len(p.vertices) - 2 for p in o.data.polygons)
    for lev, want in ((1, 1500), (2, 260)): write(lev, n, o, min(1, want / k), colour=CREAM, tex=False)
im = max((i for i in bpy.data.images if i.size[0]), key=lambda i: i.size[0]); print('PICTURE', im.name, im.size[:]); im.scale(1024, 1024); f = os.path.join(tempfile.mkdtemp(), 'm.jpg'); im.filepath_raw = f; im.file_format = 'JPEG'; bpy.context.scene.render.image_settings.quality = 88; im.save(); pic = open(f, 'rb').read()
j = json.dumps({'levels': levels, 'pic': {'at': len(blob), 'n': len(pic)}}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(OUT, 'wb').write(struct.pack('<I', len(j)) + j + bytes(blob) + pic); print('WROTE', len(blob) + len(j) + len(pic), 'picture', len(pic))
