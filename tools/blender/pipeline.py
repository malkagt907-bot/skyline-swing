# Whole art-zone pipeline inside Blender (run from the Blender MCP or Blender's Python console):
#   ZONE_JSON = '<node tools/exportArtZone.mjs output>'; OUT = '<repo>/assets/city/'; NAME = 'arrival'
#   TOOLS = '<repo>/tools/blender/'; exec(open(TOOLS + 'pipeline.py').read())
# Builds the zone (kit.py + build.py), bakes ambient occlusion (Cycles, CPU, small pictures),
# writes OUT/NAME_block.glb (Draco, vertex colours) + OUT/NAME_<part>_ao.jpg, saves the .blend next to ZONE_JSON.
import bpy, bmesh, os, time
t0 = time.time()
BLOCK_JSON = ZONE_JSON
exec(open(TOOLS + 'kit.py').read())
exec(open(TOOLS + 'build.py').read())
sc = bpy.context.scene
PARTS = {'Block_Buildings': 2048, 'Block_Street': 1024, 'Block_Props': 1024}
# flat paint quads (street marks, roof tiles) are made in any winding: loose ones facing down are turned
# up (a down face bakes black: its "sky" is the inside of the building)
for _n in PARTS:
    me = bpy.data.objects[_n].data
    bm = bmesh.new(); bm.from_mesh(me)
    flip = [f for f in bm.faces if f.normal.z < -0.5 and (_n == 'Block_Street' or all(e.is_boundary for e in f.edges))]
    bmesh.ops.reverse_faces(bm, faces=flip); bm.to_mesh(me); bm.free()
    print(_n, 'turned up', len(flip))
prev = sc.render.engine
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 96
if sc.world is None: sc.world = bpy.data.worlds.new('World')
sc.world.light_settings.distance = 1.6
for name, size in PARTS.items():
    ob = bpy.data.objects[name]; me = ob.data
    me.uv_layers.new(name='AO'); me.uv_layers.active = me.uv_layers['AO']
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004 if size > 1024 else 0.006)
    bpy.ops.object.mode_set(mode='OBJECT')
    flat = 0
    if name == 'Block_Buildings':
        # roof tiles = hundreds of tiny islands that blur into dark spots when the game shrinks the picture
        # (mipmaps): pack them all onto one white spot in the corner instead (open roof = no shadow anyway)
        uv = me.uv_layers['AO'].data
        for l in uv: l.uv = (l.uv[0] * 0.97, l.uv[1] * 0.97)
        for poly in me.polygons:
            if poly.normal.z > 0.9 and poly.area < 4 and len(poly.loop_indices) == 4:
                flat += 1
                for li in poly.loop_indices: uv[li].uv = (0.99, 0.99)
    if name == 'Block_Street':
        # ground seen from above = one top-down map (no tiny islands = no speckles far away); the few
        # side faces (curbs) keep their unwrap, squeezed into the top strip of the picture
        xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
        X0, Y0 = min(xs), min(ys); W = max(max(xs) - X0, max(ys) - Y0)
        top = (max(ys) - Y0) / W * 0.98
        uv = me.uv_layers['AO'].data
        for poly in me.polygons:
            for li in poly.loop_indices:
                if poly.normal.z > 0.9:
                    co = me.vertices[me.loops[li].vertex_index].co
                    uv[li].uv = (0.01 + (co.x - X0) / W * 0.98, 0.01 + (co.y - Y0) / W * 0.98)
                else:
                    uv[li].uv = (uv[li].uv[0], top + 0.03 + uv[li].uv[1] * (0.96 - top))
    old = bpy.data.images.get(name + '_AO')
    if old: bpy.data.images.remove(old)
    img = bpy.data.images.new(name + '_AO', size, size)
    mat = bpy.data.materials['SkylineVC'].copy(); mat.name = name + '_mat'
    me.materials.clear(); me.materials.append(mat)
    node = mat.node_tree.nodes.new('ShaderNodeTexImage'); node.image = img; mat.node_tree.nodes.active = node
    bpy.ops.object.bake(type='AO', margin=16 if size > 1024 else 6)
    if flat:
        import numpy as np
        px = np.empty(size * size * 4, dtype=np.float32); img.pixels.foreach_get(px); px = px.reshape(size, size, 4)
        k = int(size * 0.975); px[k:, k:, :3] = 1.0; img.pixels.foreach_set(px.ravel()); img.update()
    if size > 1024: img.scale(1024, 1024)
    s = sc.render.image_settings; s.file_format = 'JPEG'; s.color_mode = 'BW'; s.quality = 85
    s.color_management = 'OVERRIDE'   # save the raw shading values: no film look (it turned white into grey)
    try: s.view_settings.view_transform = 'Standard'
    except TypeError as e: print('view transforms', e)
    s.view_settings.look = 'None'; s.view_settings.exposure = 0; s.view_settings.gamma = 1
    img.save_render(OUT + NAME + '_' + name.split('_')[1].lower() + '_ao.jpg', scene=sc)
    print(name, 'baked', round(time.time() - t0, 1))
sc.render.engine = prev
bpy.ops.object.select_all(action='DESELECT')
for name in PARTS: bpy.data.objects[name].select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT + NAME + '_block.glb', use_selection=True, export_vertex_color='ACTIVE',
                          export_materials='PLACEHOLDER', export_texcoords=True, export_normals=True, export_yup=True, export_apply=True,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7)
bpy.ops.wm.save_as_mainfile(filepath=os.path.splitext(ZONE_JSON)[0] + '.blend')
print({n: sum(len(p.vertices) - 2 for p in bpy.data.objects[n].data.polygons) for n in PARTS}, 'secs', round(time.time() - t0, 1))
