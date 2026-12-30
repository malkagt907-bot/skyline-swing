# Skyline Swing art kit for Blender (run with exec). All inputs in GAME coordinates (x, y up, z);
# Blender gets (x, -z, y). Geometry is collected per group with a colour per face, then turned
# into one mesh per group with a face-corner colour attribute "Col".
import bpy, bmesh, math
from mathutils import Vector

def hexcol(h, k=1.0):
    r, g, b = ((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r) * k, lin(g) * k, lin(b) * k, 1.0)

class Group:
    def __init__(self, name):
        self.name, self.v, self.f, self.c = name, [], [], []
    def vert(self, x, y, z):
        self.v.append((x, -z, y)); return len(self.v) - 1
    def face(self, idx, col):
        self.f.append(tuple(idx)); self.c.append(col)
    # axis-aligned box; skip = set of faces to leave out ('-x','+x','-y','+y','-z','+z')
    def box(self, x0, y0, z0, x1, y1, z1, col, skip=()):
        if x1 < x0: x0, x1 = x1, x0
        if y1 < y0: y0, y1 = y1, y0
        if z1 < z0: z0, z1 = z1, z0
        P = [self.vert(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        I = lambda i, j, k: P[i * 4 + j * 2 + k]
        F = {'-x': [I(0,0,0), I(0,0,1), I(0,1,1), I(0,1,0)], '+x': [I(1,0,0), I(1,1,0), I(1,1,1), I(1,0,1)],
             '-y': [I(0,0,0), I(1,0,0), I(1,0,1), I(0,0,1)], '+y': [I(0,1,0), I(0,1,1), I(1,1,1), I(1,1,0)],
             '-z': [I(0,0,0), I(0,1,0), I(1,1,0), I(1,0,0)], '+z': [I(0,0,1), I(1,0,1), I(1,1,1), I(0,1,1)]}
        for k, q in F.items():
            if k not in skip: self.face(q, col)
    # chamfered box (soft edges): 8 corner-cut box, bevel b
    def sbox(self, x0, y0, z0, x1, y1, z1, col, b=0.05, skip=()):
        b = min(b, (x1 - x0) * 0.45, (y1 - y0) * 0.45, (z1 - z0) * 0.45)
        if b <= 0.004: return self.box(x0, y0, z0, x1, y1, z1, col, skip)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts: v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=1, affect='EDGES', profile=0.5)
        base = len(self.v)
        for v in bm.verts: self.v.append((v.co.x, -v.co.z, v.co.y))
        for fc in bm.faces: self.face([base + v.index for v in fc.verts], col)
        bm.free()
    def cyl(self, x, y0, z, r, h, col, n=12, caps=True, r2=None):
        r2 = r if r2 is None else r2
        bot = [self.vert(x + math.cos(a) * r, y0, z + math.sin(a) * r) for a in [i / n * 2 * math.pi for i in range(n)]]
        top = [self.vert(x + math.cos(a) * r2, y0 + h, z + math.sin(a) * r2) for a in [i / n * 2 * math.pi for i in range(n)]]
        for i in range(n):
            j = (i + 1) % n
            self.face([bot[i], bot[j], top[j], top[i]], col)
        if caps:
            self.face(list(reversed(bot)), col); self.face(top, col)
    def sphere(self, x, y, z, r, col, sx=1, sy=1, sz=1, sub=1):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
        base = len(self.v)
        for v in bm.verts: self.vert(x + v.co.x * r * sx, y + v.co.z * r * sy, z + v.co.y * r * sz)
        for fc in bm.faces: self.face([base + v.index for v in fc.verts], col)
        bm.free()
    def quad(self, a, b, c, d, col):
        self.face([self.vert(*a), self.vert(*b), self.vert(*c), self.vert(*d)], col)

    def build(self, collection=None):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        me.update()
        attr = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        for poly in me.polygons:
            col = self.c[poly.index]
            for li in poly.loop_indices: attr.data[li].color = col
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0001)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        me.validate()
        ob = bpy.data.objects.new(self.name, me)
        (collection or bpy.context.scene.collection).objects.link(ob)
        mat = bpy.data.materials.get('SkylineVC') or make_vc_material()
        me.materials.append(mat)
        for p in me.polygons: p.use_smooth = False
        return ob

def make_vc_material():
    mat = bpy.data.materials.new('SkylineVC')
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'
    nt.links.new(ca.outputs[0], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.8
    return mat

# --- facade helper: local (u along the wall, v up, o out of the wall) -> game coords -------------
class Wall:
    def __init__(self, g, axis, f, w):
        self.g, self.axis, self.f, self.w = g, axis, f, w   # axis 'x' = wall at x = w facing f (u = z); 'z' = wall at z = w (u = x)
    def p(self, u, v, o):
        return (self.w + self.f * o, v, u) if self.axis == 'x' else (u, v, self.w + self.f * o)
    def box(self, u0, u1, v0, v1, o0, o1, col, soft=0.0, skip=()):
        a, b = self.p(u0, v0, o0), self.p(u1, v1, o1)
        back = ('-x' if self.f > 0 else '+x') if self.axis == 'x' else ('-z' if self.f > 0 else '+z')
        if soft > 0: self.g.sbox(min(a[0], b[0]), min(a[1], b[1]), min(a[2], b[2]), max(a[0], b[0]), max(a[1], b[1]), max(a[2], b[2]), col, soft)
        else: self.g.box(min(a[0], b[0]), min(a[1], b[1]), min(a[2], b[2]), max(a[0], b[0]), max(a[1], b[1]), max(a[2], b[2]), col, skip=(back,) + tuple(skip))
    def quad(self, a, b, c, d, col, ref=None, sign=1):
        """Flat quad turned to face the right way (a face turned inward bakes black): out of the wall, or
        when ref is given, away from (sign 1) / toward (sign -1) the point ref."""
        e1 = [b[i] - a[i] for i in range(3)]; e2 = [d[i] - a[i] for i in range(3)]
        n = (e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0])
        if ref is None: want = (self.f, 0, 0) if self.axis == 'x' else (0, 0, self.f)
        else: want = tuple(sign * ((a[i] + c[i]) / 2 - ref[i]) for i in range(3))
        if sum(n[i] * want[i] for i in range(3)) < 0: a, b, c, d = d, c, b, a
        self.g.quad(a, b, c, d, col)
    def frame(self, u0, u1, v0, v1, t, depth, col, inner=None):
        """Window frame as one ring: front face, outer edge, inner recess (24 triangles); glass at o=0.01."""
        q, P, o = self.quad, self.p, depth
        U0, U1, V0, V1 = u0 - t, u1 + t, v0 - t, v1 + t
        mid = P((u0 + u1) / 2, (v0 + v1) / 2, o / 2)
        for (a, b, c, d) in (((U0, V1), (U1, V1), (u1, v1), (u0, v1)), ((u0, v0), (u1, v0), (U1, V0), (U0, V0)),
                             ((U0, V0), (U0, V1), (u0, v1), (u0, v0)), ((u1, v0), (u1, v1), (U1, V1), (U1, V0))):
            q(P(*a, o), P(*b, o), P(*c, o), P(*d, o), col)                                  # front
        for (a, b) in (((U0, V1), (U1, V1)), ((U1, V0), (U0, V0)), ((U0, V0), (U0, V1)), ((U1, V1), (U1, V0))):
            q(P(*a, 0), P(*b, 0), P(*b, o), P(*a, o), col, mid, 1)                          # outer edge
        for (a, b) in (((u0, v1), (u1, v1)), ((u1, v0), (u0, v0)), ((u0, v0), (u0, v1)), ((u1, v1), (u1, v0))):
            q(P(*a, o), P(*b, o), P(*b, 0.01), P(*a, 0.01), col, mid, -1)                   # recess
        if inner is not None:
            q(P(u0, v0, 0.01), P(u1, v0, 0.01), P(u1, v1, 0.01), P(u0, v1, 0.01), inner)
    def strip(self, u0, u1, v0, v1, o, col):
        self.quad(self.p(u0, v0, o), self.p(u1, v0, o), self.p(u1, v1, o), self.p(u0, v1, o), col)
