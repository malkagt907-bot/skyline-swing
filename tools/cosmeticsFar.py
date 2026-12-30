# Lighter copies of the cosmetics for looking at them from further away (the originals stay as they are).
#   blender -b --factory-startup -P tools/cosmeticsFar.py      reads assets/cosmetics/cosmetics.glb, writes assets/cosmetics/cosmetics-far.bin
# File: uint32 length of the JSON, the JSON { levels: [{ name: { v, i, at, min, max } }] } (padded to 4), then per model: position 4 x int16 (within min..max), normal 4 x int8, uv 2 x uint16, colour 4 x uint8, index uint16 (padded to 4).
import bpy, json, struct, array, itertools
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D = 'assets/cosmetics/'; LEVELS = [((0.30, 0.42, 0.6, 0.8, 1), 200, 0.012, 6, 0.345), ((0.06, 0.075, 0.11, 0.16, 0.24, 0.35), 60, 0.05, 15, 0.0885)]
# shares of the triangles to try, never fewer than this, good enough: holes (share of what you see) and wrong colour (percent of what you see: stripes run into each other), and the BUDGET of all copies together (share of all full models; tests/cityLobby.test.js allows 0.35 and 0.09)
# The budget goes where it helps most: thin chains and petals fall apart (more triangles, or both sides drawn), stripes need the points where the colours meet.
SIDES = [Vector(d).normalized() for d in itertools.product((-1, 0, 1), repeat=3) if any(d)]
def holes(q, n=22):
    """Share of the picture, from 26 sides, where you look at the back of a surface: the game does not draw backs, so there is a hole."""
    V = [v.co.copy() for v in q.vertices]; T = [tuple(t.vertices) for t in q.loop_triangles]; tree = BVHTree.FromPolygons(V, T, all_triangles=True); lo = Vector([min(v[k] for v in V) for k in range(3)]); hi = Vector([max(v[k] for v in V) for k in range(3)]); c = (lo + hi) / 2; R = (hi - lo).length / 2; seen = back = 0
    for d in SIDES:
        a = d.orthogonal().normalized(); b = d.cross(a)
        for i in range(n):
            for j in range(n):
                p, nor, t, _ = tree.ray_cast(c - d * 2 * R + a * R * ((i + 0.37) / n * 2 - 1) + b * R * ((j + 0.61) / n * 2 - 1), d)
                if t is not None: x, y, z = T[t]; seen += 1; back += (V[y] - V[x]).cross(V[z] - V[x]).dot(d) > 0
    return back / max(1, seen)
def cols(q):
    c=q.color_attributes[0]; return [Vector(c.data[l.index if c.domain=='CORNER' else l.vertex_index].color[:3]) for l in q.loops]
s=lambda v: Vector([max(0,x)**.5 for x in v]); diff=lambda a,b: sum(abs(x) for x in s(a)-s(b))
class M:
    """A mesh you can ask for its colour: at a point of a triangle, or at the nearest place that looks the same way."""
    def __init__(m,q,C=None):
        q.calc_loop_triangles(); m.V=[v.co.copy() for v in q.vertices]; m.C=C or cols(q); m.T=[tuple(t.vertices) for t in q.loop_triangles]; m.L=[tuple(t.loops) for t in q.loop_triangles]; m.N=[t.normal.copy() for t in q.loop_triangles]; m.t=BVHTree.FromPolygons(m.V,m.T,all_triangles=True)
    def at(m,p,t):
        a,b,c=[m.V[i] for i in m.T[t]]; v0,v1,v2=b-a,c-a,p-a; A,B,E=v0.dot(v0),v0.dot(v1),v1.dot(v1); x,y=v2.dot(v0),v2.dot(v1); d=A*E-B*B
        if abs(d)<1e-18: return m.C[m.L[t][0]]
        w=[0,min(1,max(0,(E*x-B*y)/d)),min(1,max(0,(A*y-B*x)/d))]; w[0]=max(0,1-w[1]-w[2]); return sum((m.C[l]*k for l,k in zip(m.L[t],w)),Vector((0,0,0)))/sum(w)
    def near(m,p,n):
        best=None
        for q,_,t,d in m.t.find_nearest_range(p,0.02) or []:
            k=d+(0.02 if m.N[t].dot(n)<0.3 else 0)
            if best is None or k<best[0]: best=(k,q,t)
        if best is None: q,_,t,_=m.t.find_nearest(p); best=(0,q,t)
        return m.at(best[1],best[2])
def smeared(F, Q, n=22):
    """Percent of the picture, from 9 sides, where the copy Q has clearly another colour than the full model F."""
    lo=Vector([min(v[k] for v in F.V) for k in range(3)]); hi=Vector([max(v[k] for v in F.V) for k in range(3)]); c=(lo+hi)/2; R=(hi-lo).length/2; N=b=0
    for d in SIDES[::3]:
        a=d.orthogonal().normalized(); h=d.cross(a)
        for i in range(n):
            for j in range(n):
                o=c-d*2*R+a*R*((i+.4)/n*2-1)+h*R*((j+.6)/n*2-1); f=F.t.ray_cast(o,d); g=Q.t.ray_cast(o,d)
                if f[2] is None or g[2] is None: continue
                N+=1; b+=diff(F.at(f[0],f[2]),Q.at(g[0],g[2]))>0.5
    return 100 * b / max(1, N)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=D + 'cosmetics.glb', merge_vertices=True)
obs = [o for o in bpy.data.objects if o.type == 'MESH']; blob = bytearray(); head = {'levels': []}
full = {}
for o in obs:
    # points where two colours meet: 'lock' never moves them, 'soft' moves them last
    F = M(o.data); first = {}; edge = set()
    for l in o.data.loops:
        c = first.setdefault(l.vertex_index, F.C[l.index])
        if diff(c, F.C[l.index]) > 0.35: edge.add(l.vertex_index)
    for name, w in (('lock', 1.0), ('soft', 0.9)): g = o.vertex_groups.new(name=name); g.add(list(range(len(o.data.vertices))), 0.0, 'REPLACE'); g.add(list(edge), w, 'REPLACE')
    full[o.name] = (F, bool(edge))
def thin(o, m, way):
    """One copy: the mesh, its holes and its colours (from the full model again if way[1])."""
    m.vertex_group = way[0]; m.invert_vertex_group = True; m.vertex_group_factor = 1
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = ev.to_mesh(); q.calc_loop_triangles(); Q = M(q); F = full[o.name][0]
    if way[1]:
        for t in range(len(Q.T)):
            P = [Q.V[i] for i in Q.T[t]]; c = (P[0] + P[1] + P[2]) / 3
            for l, p in zip(Q.L[t], P): Q.C[l] = F.near(p.lerp(c, 0.25), Q.N[t])
    return ev, q, holes(q), Q
for shares, least, most, wrong, budget in LEVELS:
    lev = {}; total = 0; tries = {}; every = sorted(obs, key=lambda o: o.name)
    for o in every:
        for m in list(o.modifiers): o.modifiers.remove(m)
        m = o.modifiers.new('d', 'DECIMATE'); m.use_collapse_triangulate = True; n = len(full[o.name][0].T); L = tries[o.name] = []
        for share in shares:
            m.ratio = min(1, max(share, least / n)); good = False
            for way in [('', 0), ('', 1)] + ([('lock', 0), ('soft', 0)] if full[o.name][1] else []):
                ev, q, h, Q = thin(o, m, way); e = smeared(full[o.name][0], Q); t = len(Q.T); ev.to_mesh_clear()
                bad = lambda h, e: max(0, h - most) * 100 + max(0, e - wrong) * 0.5 + h * 10 + e * 0.05
                L.append((t, bad(h, e), m.ratio, way, 1, h, e))
                if h > most: L.append((t * 2, bad(0, e) + h * 25, m.ratio, way, 2, 0, e))      # both sides drawn: no holes, but still a thinner shape
                if e <= wrong: good = h <= most; break
            if good or m.ratio >= 1: break
    pick = {k: min(L) for k, L in tries.items()}; room = budget * sum(len(F.T) for F, _ in full.values()) - sum(p[0] for p in pick.values())
    while True:                                          # the step that takes away the most badness for each triangle, as long as there is room
        step = max((((pick[k][1] - c[1]) / max(1, c[0] - pick[k][0]), k, c) for k, L in tries.items() for c in L if c[1] < pick[k][1] - 0.05 and c[0] - pick[k][0] <= room), default=None)
        if step is None: break
        room -= step[2][0] - pick[step[1]][0]; pick[step[1]] = step[2]
    for o in every:
        t, b, ratio, way, sides, h0, e = pick[o.name]; m = o.modifiers['d']; m.ratio = ratio; ev, q, h, Q = thin(o, m, way); CO = Q.C
        print('COPY', o.name, len(full[o.name][0].T), '->', t, 'share %.2f' % ratio, way, 'sides', sides, 'holes %.1f %% wrong colour %.0f %%' % (h0 * 100, e), flush=True)
        uv = q.uv_layers.active.data; nor = q.corner_normals; W = o.matrix_world
        cs = [W @ v.co for v in q.vertices]; P = [(c.x, c.z, -c.y) for c in cs]; lo = [min(p[k] for p in P) for k in range(3)]; hi = [max(p[k] for p in P) for k in range(3)]
        seen = {}; idx = []; vp = array.array('h'); vn = array.array('b'); vu = array.array('H'); vc = array.array('B'); clamp = lambda x: max(0.0, min(1.0, x))
        for t in q.loop_triangles:
            for li in t.loops:
                vi = q.loops[li].vertex_index; N = nor[li].vector; u = uv[li].uv; c = CO[li]
                key = (vi, round(N.x * 12), round(N.y * 12), round(N.z * 12), round(u[0] * 2048), round(u[1] * 2048), round(c[0] * 32), round(c[1] * 32), round(c[2] * 32))
                if key not in seen:
                    seen[key] = len(vn) // 4; p = P[vi]
                    vp.extend([round(((p[k] - lo[k]) / ((hi[k] - lo[k]) or 1) * 2 - 1) * 32767) for k in range(3)] + [0]); vn.extend([round(N.x * 127), round(N.z * 127), round(-N.y * 127), 0])
                    vu.extend([round(clamp(u[0]) * 65535), round(clamp(1 - u[1]) * 65535)]); vc.extend([round(clamp(c[k]) * 255) for k in range(3)] + [255])
                idx.append(seen[key])
        if sides == 2: idx += [i for k in range(0, len(idx), 3) for i in (idx[k], idx[k + 2], idx[k + 1])]
        lev[o.name] = {'v': len(vn) // 4, 'i': len(idx), 'at': len(blob), 'min': [round(x, 5) for x in lo], 'max': [round(x, 5) for x in hi]}; total += len(idx) // 3
        for a in (vp, vn, vu, vc, array.array('H', idx)): blob += a.tobytes()
        blob += b'\0' * (-len(blob) % 4); ev.to_mesh_clear()
    head['levels'].append(lev); print('LEVEL', shares[0], len(lev), 'models', total, 'triangles, %.3f of the full ones' % (total / sum(len(F.T) for F, _ in full.values())), flush=True)
j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(D + 'cosmetics-far.bin', 'wb').write(struct.pack('<I', len(j)) + j + bytes(blob)); print('WROTE', len(blob) + len(j))
