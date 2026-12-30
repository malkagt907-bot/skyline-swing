# Writes the models as a .glb: one mesh per weapon, one shared material and picture, colours included.
# (Blender's own exporter left the vertex colours out, and wrote files twice as big.)
import json, struct, os, tempfile
import bpy
import numpy as np


def mesh_arrays(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    n = len(me.loops)
    vi, tri, tl = np.empty(n, np.int32), np.empty(len(me.loop_triangles) * 3, np.int32), me.loop_triangles
    me.loops.foreach_get('vertex_index', vi)
    tl.foreach_get('loops', tri)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co)
    no = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', no)
    uv = np.empty(n * 2, np.float32); me.uv_layers[0].uv.foreach_get('vector', uv)
    cl = np.empty(n * 4, np.float32); me.color_attributes['Col'].data.foreach_get('color', cl)
    co, no, uv, cl = co.reshape(-1, 3)[vi], no.reshape(-1, 3), uv.reshape(-1, 2), cl.reshape(-1, 4)
    ev.to_mesh_clear()
    yup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)          # Blender z-up -> game y-up, forward = -z
    P = yup(co).astype('<f4')
    N = np.round(np.clip(yup(no), -1, 1) * 127).astype('i1')
    U = np.stack([uv[:, 0], 1 - uv[:, 1]], 1).clip(0, 1)
    U = np.round(U * 65535).astype('<u2')
    C = np.round(cl.clip(0, 1) * 65535).astype('<u2')
    key = np.concatenate([np.round(P * 1e5).astype('<i4').view('u1').reshape(n, -1), N.view('u1').reshape(n, -1),
                          U.view('u1').reshape(n, -1), C.view('u1').reshape(n, -1)], 1)
    _, first, inv = np.unique(key.view(f'V{key.shape[1]}').ravel(), return_index=True, return_inverse=True)
    inv = inv.ravel()
    order = np.full(len(first), -1); I = inv[tri]                      # number vertices in the order they are drawn
    _, pos = np.unique(I, return_index=True)
    seq = I[np.sort(pos)]
    order[seq] = np.arange(len(seq))
    I = order[I]
    t = I.reshape(-1, 3)
    f = first[seq]
    q = np.round(P[f] * 1e5).astype('<i4')[t]                          # triangles with two corners in one place: nothing to see
    I = t[(q[:, 0] != q[:, 1]).any(1) & (q[:, 1] != q[:, 2]).any(1) & (q[:, 0] != q[:, 2]).any(1)].ravel()
    used, I = np.unique(I, return_inverse=True)                        # and no points that nothing uses
    f, I = f[used], I.ravel()
    return P[f], N[f], U[f], C[f], I.astype('<u2' if len(f) < 65536 else '<u4')


def jpeg(img, quality=90):
    path = os.path.join(tempfile.gettempdir(), f'weapons_atlas_{os.getpid()}.jpg')
    s = bpy.context.scene.render.image_settings
    s.file_format, s.quality, s.color_mode = 'JPEG', quality, 'RGB'
    bpy.context.scene.view_settings.view_transform = 'Standard'
    img.save_render(path)
    with open(path, 'rb') as fh:
        data = fh.read()
    os.remove(path)
    return data


def write(path, obs, picture, small=True, label='Weapons'):
    """small: packed normals (needs KHR_mesh_quantization, three.js reads it). False = plain file any program opens."""
    blob, views, accs, meshes, nodes = bytearray(), [], [], [], []

    def view(data, target=None):
        while len(blob) % 4:
            blob.append(0)
        v = dict(buffer=0, byteOffset=len(blob), byteLength=len(data))
        if target:
            v['target'] = target
        blob.extend(data); views.append(v)
        return len(views) - 1

    def acc(a, ctype, kind, norm=False, stride=None, **kw):
        v = view(a.tobytes(), 34963 if kind == 'SCALAR' else 34962)
        if stride:
            views[v]['byteStride'] = stride
        d = dict(bufferView=v, componentType=ctype, count=len(a), type=kind, **kw)
        if norm:
            d['normalized'] = True
        accs.append(d)
        return len(accs) - 1

    for o in obs:
        P, N, U, C, I = mesh_arrays(o)
        if small:
            nrm = acc(np.concatenate([N, np.zeros((len(N), 1), 'i1')], 1), 5120, 'VEC3', True, 4)
        else:
            f = N.astype('<f4'); nrm = acc((f / np.linalg.norm(f, axis=1, keepdims=True).clip(1e-6)).astype('<f4'), 5126, 'VEC3')
        at = dict(POSITION=acc(P, 5126, 'VEC3', min=P.min(0).tolist(), max=P.max(0).tolist()), NORMAL=nrm,
                  TEXCOORD_0=acc(U, 5123, 'VEC2', True), COLOR_0=acc(C, 5123, 'VEC4', True))
        meshes.append(dict(name=o.name, primitives=[dict(attributes=at, material=0, indices=acc(I, 5123 if I.dtype.itemsize == 2 else 5125, 'SCALAR'))]))
        nodes.append(dict(name=o.name, mesh=len(meshes) - 1))
    g = dict(asset=dict(version='2.0', generator='Skyline Swing weapon kit'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes,
             materials=[dict(name=label, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=0.62))],
             textures=[dict(source=0, sampler=0)], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)],
             images=[dict(name=label.lower() + '_atlas', mimeType='image/jpeg', bufferView=view(picture))], accessors=accs, bufferViews=views)
    if small:
        g['extensionsUsed'] = g['extensionsRequired'] = ['KHR_mesh_quantization']
    while len(blob) % 4:
        blob.append(0)
    g['buffers'] = [dict(byteLength=len(blob))]
    js = json.dumps(g, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as fh:
        fh.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)))
        fh.write(struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
