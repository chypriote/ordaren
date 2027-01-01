# Builds the painted knight again so that it can bend: joined surfaces, a skeleton, weights.
# Run with Blender: blender -b -P rig_knight.py -- <folder for the results>
import bpy, bmesh, itertools, math, os, sys
from mathutils import Vector, Matrix, Quaternion, Euler
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, '../knights/picture/knight.blend'))
WIDE = 1.08
def P(x, y, z, wide=WIDE): return Vector((x * wide, -z * wide, y))  # x to the side, y up, z to the front
clamp = lambda v: max(0.0, min(1.0, v))

# ---------- joints, as the figure stands
J = dict(pelvis=P(-.01, .93, 0), belly=P(-.01, 1.04, 0), chest=P(-.01, 1.18, 0), neck=P(-.01, 1.43, 0), head=P(-.01, 1.52, .02), top=P(-.01, 1.72, .02))
SIDES = (('R', -1), ('L', 1))
for s, x in SIDES:
    for n, (w, y, z) in dict(sho=(.2, 1.36, -.01), elb=(.25, 1.11, -.02), wri=(.287, .84, .035), knu=(.285, .72, .08), mid=(.282, .665, .085), tip=(.28, .605, .085),
                             hip=(.095, .91, 0), knee=(.118, .53, .01), ank=(.14, .12, -.01), toe=(.15, .03, .15)).items():
        J[n + s] = P(x * w - .01, y, z)

# ---------- one joined surface for each part: the file holds every face loose, so a bent part tore apart
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes:
    m = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(m); o.matrix_world = Matrix()
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bm.to_mesh(o.data); bm.free()
    o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))

# ---------- the skeleton
BONES = [('pelvis', 'pelvis', 'belly', None), ('belly', 'belly', 'chest', 'pelvis'), ('chest', 'chest', 'neck', 'belly'), ('neck', 'neck', 'head', 'chest'), ('head', 'head', 'top', 'neck')]
for s, _ in SIDES:
    BONES += [('shoulder' + s, 'sho' + s, 'elb' + s, 'chest'), ('uarm' + s, 'sho' + s, 'elb' + s, 'chest'), ('farm' + s, 'elb' + s, 'wri' + s, 'uarm' + s), ('hand' + s, 'wri' + s, 'knu' + s, 'farm' + s),
              ('finger' + s, 'knu' + s, 'mid' + s, 'hand' + s), ('tip' + s, 'mid' + s, 'tip' + s, 'finger' + s), ('thigh' + s, 'hip' + s, 'knee' + s, 'pelvis'), ('shin' + s, 'knee' + s, 'ank' + s, 'thigh' + s), ('foot' + s, 'ank' + s, 'toe' + s, 'shin' + s)]
# the front cloth is a chain of short bones, so that it can lie on a leg and hang below it
LINKS, TOP, END, FACE = 10, 1.0, .31, .238
CHAIN = [f'cloth{i}' for i in range(LINKS)]; LINK = (TOP - END) / LINKS
for i in range(LINKS + 1): J[f'c{i}'] = Vector((J['pelvis'].x, -FACE, TOP - i * LINK))
BONES += [(n, f'c{i}', f'c{i + 1}', CHAIN[i - 1] if i else 'pelvis') for i, n in enumerate(CHAIN)]
arm = bpy.data.armatures.new('Skeleton'); rig = bpy.data.objects.new('Skeleton', arm); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for name, a, b, parent in BONES:
    e = arm.edit_bones.new(name); e.head, e.tail = J[a], J[b]
    if parent: e.parent = arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- weights
def torso(p):  # the trunk bends smoothly over the belly
    if p.z < 1.05: k = clamp((p.z - .99) / .1); return {'pelvis': 1 - k, 'belly': k}
    if p.z < 1.3: k = clamp((p.z - 1.13) / .1); return {'belly': 1 - k, 'chest': k}
    if p.z > 1.46: k = clamp((p.z - 1.46) / .08); return {'chest': 1 - k, 'head': k}
    return {'chest': 1}
def segment(p, a, b):
    d = b - a; length = d.length; d.normalize(); t = (p - a).dot(d)
    return t, length, (p - a - d * max(-.05, min(length + .05, t))).length
def limb(p):  # a point of an arm or a leg; each joint bends over a short length
    step = lambda v: clamp(v / .1 + .5)
    for s, x in SIDES:
        if p.x * x > .19 and .55 < p.z < J['sho' + s].z + .05:
            S, E, W, K, M = (J[n + s] for n in ('sho', 'elb', 'wri', 'knu', 'mid'))
            u, f, h = segment(p, S, E), segment(p, E, W), segment(p, W, K)
            leg = segment(p, J['hip' + s], J['knee' + s])[2]
            if min(u[2], f[2], h[2]) < min(.12, leg * .6 if p.z < .97 else 1):  # the hip beside a hanging hand is not the hand
                if h[0] >= h[1] and h[2] < .1: return {('finger' if h[0] < (M - W).length else 'tip') + s: 1}
                if h[0] > -.05 and h[2] <= f[2]: k = step(h[0]); return {'farm' + s: 1 - k, 'hand' + s: k}
                if f[0] > .05 or f[2] < u[2]: k = step(f[0]); return {'uarm' + s: 1 - k, 'farm' + s: k}
                k = step(u[0]); return {'chest': 1 - k, 'uarm' + s: k}
    if p.z < .93:
        s = 'R' if p.x < J['pelvis'].x else 'L'
        if p.z < .1: return {'foot' + s: 1}
        if p.z < .6: k = clamp((J['knee' + s].z - p.z) / .1 + .5); return {'thigh' + s: 1 - k, 'shin' + s: k}
        k = clamp((p.z - .84) / .1); return {'thigh' + s: 1 - k, 'pelvis': k}
def body(p): return limb(p) or torso(p)
def skirt(p):  # with the hips at the top, with the legs lower down, and half and half between the legs
    k = clamp((1.0 - p.z) / .24) * .92; left = clamp((p.x - J['pelvis'].x) / .16 + .5)
    return {'pelvis': 1 - k, 'thighL': k * left, 'thighR': k * (1 - left)}
def flap(p):  # each point follows the two nearest links
    u = (TOP - p.z) / LINK - .5
    if u < 0: k = clamp(u + .5) ; return {'pelvis': 1 - k, CHAIN[0]: k} if k < 1 else {CHAIN[0]: 1}
    i = min(int(u), LINKS - 2); k = clamp(u - i); return {CHAIN[i]: 1 - k, CHAIN[i + 1]: k}

def rule(o):
    n = o.name.split('.')[0]
    c = sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices)
    s = 'R' if c.x < J['pelvis'].x else 'L'
    one = lambda bone: (lambda p: {bone: 1})
    if n.startswith(('Helmet', 'Fin', 'Visor')): return one('head')
    if n in ('Gorget', 'Shoulder rush') or (n == 'Shoulder edge' and abs(c.x) < .2): return one('chest')
    if n.startswith('Shoulder'): return one('shoulder' + s)
    if n.startswith('Forearm'): return one('farm' + s)
    if n == 'Under sleeve': return one('uarm' + s)
    if n == 'Sleeve': return lambda p: limb(p) or torso(p)
    if n.startswith(('Vest', 'Metal band', 'Stud')): return lambda p: torso(Vector((p.x, p.y, min(p.z, 1.3))))
    if n in ('Boot cuff', 'Shin', 'Leg wrap'): return one('shin' + s)
    if n.startswith('Knee'): return lambda p: {'shin' + s: .5, 'thigh' + s: .5}  # the knee guard turns half as far as the shin
    if n.startswith('Elbow'): return lambda p: {'farm' + s: .5, 'uarm' + s: .5}
    if n.startswith('Boot'): return one('foot' + s)
    if n == 'Thigh': return one('thigh' + s)
    if n in ('Robe skirt', 'Overlap'): return skirt
    if n == 'Front cloth': return flap
    if n in ('Belt', 'Sash'): return one('pelvis')
    if n == 'Collar': return one('chest')
    if n in ('Robe top', 'Fold'): return lambda p: skirt(p) if p.z < 1.0 else torso(p)
    return body

# the front cloth and the skirt have few points: more points bend instead of break
for o in meshes:
    if o.name.split('.')[0] in ('Robe skirt', 'Front cloth', 'Overlap', 'Fold', 'Body'):
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=3 if o.name == 'Front cloth' else 1, use_grid_fill=True); bm.to_mesh(o.data); bm.free()
# the arms and legs under the armor were open shells that tore at a bent joint. Only the hands stay;
# the limbs are built new as closed tubes with rings at the joint, in the red linen of the knight
for o in meshes:
    if o.name == 'Body':
        bm = bmesh.new(); bm.from_mesh(o.data)
        gone = [v for v in bm.verts if (abs(v.co.x - J['pelvis'].x) > .19 and .86 < v.co.z < 1.42) or (abs(v.co.x - J['pelvis'].x) < .23 and .1 < v.co.z < .97 and not (abs(v.co.x - J['pelvis'].x) > .2 and v.co.z < .86))]
        bmesh.ops.delete(bm, geom=gone, context='VERTS'); bm.to_mesh(o.data); bm.free()
for o in [o for o in meshes if o.name.split('.')[0] in ('Sleeve', 'Under sleeve', 'Thigh')]:
    meshes.remove(o); bpy.data.objects.remove(o)
def tube(name, a, b, c, radii, root, upper, lower, sides=9):
    ab, bc = (b - a).length, (c - b).length; rings = []
    for d in (-.025, 0, .04, ab * .5, ab - .06, ab - .025, ab, ab + .025, ab + .06, ab + bc * .5, ab + bc):
        P0, axis, t = (a, (b - a).normalized(), d) if d <= ab else (b, (c - b).normalized(), d - ab)
        if abs(d - ab) < 1e-6: axis = ((b - a).normalized() + (c - b).normalized()).normalized()
        u = axis.orthogonal().normalized() if not rings else (rings[-1][3] - axis * rings[-1][3].dot(axis)).normalized()
        rad = radii[0] + (radii[1] - radii[0]) * d / ab if d <= ab else radii[1] + (radii[2] - radii[1]) * (d - ab) / bc
        if root == 'chest' and d < ab * .6: rad *= .6 if d < .05 else .85  # thin where it starts under the shoulder plates
        rings.append((d, P0 + axis * t, rad, u, axis))
    verts = [p + (u * math.cos(k * math.tau / sides) + axis.cross(u) * math.sin(k * math.tau / sides)) * rad for d, p, rad, u, axis in rings for k in range(sides)]
    n = len(rings); faces = [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for i in range(n - 1) for k in range(sides)]
    faces += [tuple(range(sides))[::-1], tuple(range((n - 1) * sides, n * sides))]
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(verts, [], faces); o = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(o)
    mesh.materials.append(bpy.data.materials['rust linen 1']); uv = mesh.uv_layers.new()
    for f in mesh.polygons:
        for li, vi in zip(f.loop_indices, f.vertices):
            uv.data[li].uv = (.2 + .6 * (vi % sides) / sides, .2 + rings[vi // sides][0] * .7)
    if name.startswith('Arm'):  # the forearm is in dark steel, as on the standing knight
        steel = bpy.data.materials.get('under steel')
        if not steel:
            steel = bpy.data.materials.new('under steel'); steel.use_nodes = True; bsdf = steel.node_tree.nodes['Principled BSDF']
            bsdf.inputs['Base Color'].default_value = (.09, .08, .075, 1); bsdf.inputs['Metallic'].default_value = .6; bsdf.inputs['Roughness'].default_value = .55
        mesh.materials.append(steel)
        for i in range(6, n - 1):
            for k in range(sides): mesh.polygons[i * sides + k].material_index = 1
    def weights(i):
        d = rings[i][0]
        if d <= .001: return {root: .5, upper: .5}
        k = clamp((d - ab) / .12 + .5); return {upper: 1 - k, lower: k}
    for i in range(n):
        for bone, w in weights(i).items():
            if w > .001: (o.vertex_groups.get(bone) or o.vertex_groups.new(name=bone)).add(list(range(i * sides, (i + 1) * sides)), w, 'REPLACE')
    o.parent = rig; m = o.modifiers.new('Skeleton', 'ARMATURE'); m.object = rig
    meshes.append(o); return o
limbs = []
for s, x in SIDES:
    limbs.append(tube('Arm' + s, J['sho' + s], J['elb' + s], J['wri' + s], (.068, .052, .036), 'chest', 'uarm' + s, 'farm' + s))
    limbs.append(tube('Leg' + s, J['hip' + s], J['knee' + s], J['knee' + s].lerp(J['ank' + s], .55), (.088, .064, .052), 'pelvis', 'thigh' + s, 'shin' + s))

for o in [o for o in meshes if o not in limbs]:
    r = rule(o); groups = {}
    for v in o.data.vertices:
        for bone, w in r(v.co).items():
            if w > .001: (groups.get(bone) or groups.setdefault(bone, o.vertex_groups.new(name=bone))).add([v.index], w, 'REPLACE')
    o.parent = rig; m = o.modifiers.new('Skeleton', 'ARMATURE'); m.object = rig; m.use_deform_preserve_volume = True
    if o.name == 'Front cloth':  # flat against the belt, and as thick as cloth
        for v in o.data.vertices:
            v.co.y = -FACE + (v.co.y + .27) * .3
            if v.co.z > .95: k = (v.co.z - .95) / .03; v.co.z += .03 * k; v.co.y += .012 * k  # its top goes into the belt
        m = o.modifiers.new('Thickness', 'SOLIDIFY'); m.thickness = .012; m.offset = 0

# ---------- a sword: blade along +Z, the middle of the grip at the origin
def solid(name, verts, faces, color, metal):
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(verts, [], faces); o = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(o)
    mat = bpy.data.materials.new(name); mat.use_nodes = True; bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1); bsdf.inputs['Metallic'].default_value = metal; bsdf.inputs['Roughness'].default_value = .45; mesh.materials.append(mat)
    return o
def box(x, y, z0, z1, top=1.0):
    v = [(-x, -y, z0), (x, -y, z0), (x, y, z0), (-x, y, z0), (-x * top, -y * top, z1), (x * top, -y * top, z1), (x * top, y * top, z1), (-x * top, y * top, z1)]
    return v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
sword = bpy.data.objects.new('Sword', None); bpy.context.collection.objects.link(sword)
for part in (solid('Blade', *box(.008, .03, .065, .68, .45), (.55, .55, .56), .8), solid('Point', *box(.0036, .0135, .68, .74, .05), (.55, .55, .56), .8),
             solid('Guard', *box(.018, .095, .05, .068), (.22, .22, .23), .8), solid('Grip', *box(.015, .017, -.06, .05), (.12, .06, .03), 0), solid('Pommel', *box(.022, .024, -.09, -.06, .7), (.22, .22, .23), .8)):
    part.parent = sword

# ---------- poses: where the hips, the feet and the hands are (x to the side, y up, z to the front)
REST = {n: arm.bones[n].matrix_local.copy() for n, *_ in BONES}
def turn(yaw, lean=0): return (Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Rotation(math.radians(lean), 4, 'X')).to_quaternion()
def along(d, front):  # a bone that goes along d, with its front to "front"
    y = -d.normalized(); z = (front - y * front.dot(y)).normalized(); return Matrix((y.cross(z), y, z)).transposed().to_quaternion()
def two_bones(a, target, l1, l2, pole):
    n = target - a; d = max(.05, min(n.length, (l1 + l2) * .999)); n.normalize()
    ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d); p = (pole - n * pole.dot(n)).normalized()
    return a + n * ca * l1 + p * l1 * math.sqrt(max(0, 1 - ca * ca)), a + n * d
def length(a, b): return (J[b] - J[a]).length
FRONT = Vector((0, -1, 0))

def place(name, head, q):
    rig.pose.bones[name].matrix = Matrix.Translation(head) @ q.to_matrix().to_4x4() @ REST[name].to_3x3().to_4x4(); bpy.context.view_layer.update()

# the front cloth is a weighted strip: it falls, the air of the walk presses it back, and the legs push it away
def legs(yaw):  # where the legs and the skirt are in front of the belt: (how far to the front, how far down)
    pelvis = rig.pose.bones['pelvis']; top = (pelvis.matrix @ REST['pelvis'].inverted()) @ J['c0']
    back = yaw.inverted(); deps = bpy.context.evaluated_depsgraph_get(); way = []
    for o in meshes:
        if o.name.split('.')[0] in ('Robe skirt', 'Knee piece', 'Knee strap', 'Shin', 'Leg wrap', 'Boot cuff', 'LegR', 'LegL'):
            e = o.evaluated_get(deps); mesh = e.to_mesh()
            for v in mesh.vertices:
                q = back @ (v.co - top)
                if abs(q.x) < .105 and -TOP + END < q.z < -.04: way.append((-q.y, -q.z))
            e.to_mesh_clear()
    return top, way
def hang(frames, loops, wind):  # frames: one list of legs() for each moment of a loop; the shape of the strip at each moment
    pts = [[0.0, (i + 1) * LINK] for i in range(LINKS)]; old = [list(q) for q in pts]; shapes = []; n = len(frames)
    for step in range(n * loops):
        way = frames[step % n]
        for i, q in enumerate(pts):
            f, d = q; u = (i + 1) / LINKS
            gust = wind * (1 + .9 * math.sin(4 * math.pi * step / n - 5 * u))  # a wave that runs down the cloth
            q[0] += (f - old[i][0]) * .8 - gust * u * .0085; q[1] += (d - old[i][1]) * .8 + .0085
            old[i] = [f, d]
        for _ in range(12):
            for i, q in enumerate(pts):
                a = pts[i - 1] if i else (0, 0)
                df, dd = q[0] - a[0], q[1] - a[1]; l = math.hypot(df, dd) or 1
                df, dd = df / l, dd / l
                if dd < .25: dd = .25; df = math.copysign(math.sqrt(1 - dd * dd), df)  # it does not fold up
                q[0], q[1] = a[0] + df * LINK, a[1] + dd * LINK
                for wf, wd in way:
                    if abs(wd - q[1]) < LINK * .7 and q[0] < wf + .024: q[0] = wf + .024
        if step >= n * (loops - 1): shapes.append([(q[0], q[1]) for q in pts])
    return shapes
def drape(yaw, top, shape):
    f = down = 0
    for i, name in enumerate(CHAIN):
        a = math.atan2(shape[i][0] - f, max(.01, shape[i][1] - down))
        place(name, top + yaw @ Vector((0, -f, -down)), yaw @ Quaternion((1, 0, 0), -a))
        f += LINK * math.sin(a); down += LINK * math.cos(a)

# the shoulder plates are stiff: after the arm is posed, they turn with it and rise until it does not cross them
def tree(points, polys): return BVHTree.FromPolygons(points, polys)
def evaluated(o):
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); mesh = e.to_mesh()
    out = [v.co.copy() for v in mesh.vertices], [list(f.vertices) for f in mesh.polygons]; e.to_mesh_clear(); return out
def joined(parts):
    points, polys = [], []
    for pts, fs in parts:
        polys += [[i + len(points) for i in f] for f in fs]; points += pts
    return tree(points, polys)
def plates(k):
    return [([v.co.copy() for v in o.data.vertices], [list(f.vertices) for f in o.data.polygons]) for o in meshes
            if o.vertex_groups and o.vertex_groups[0].name == 'shoulder' + k]
def clear(k, x, chest):
    sho = rig.pose.bones['uarm' + k].head.copy(); elb = rig.pose.bones['farm' + k].head.copy()
    swing = (J['elb' + k] - J['sho' + k]).rotation_difference(chest.inverted() @ (elb - sho))
    arm_points, arm_polys = evaluated(bpy.data.objects['Arm' + k])
    others = [evaluated(o) for o in meshes if o.name.startswith(('Forearm', 'Elbow')) and o.vertex_groups[0].name.endswith(k)]
    arm = joined([(arm_points, arm_polys)] + others)
    head = joined([evaluated(o) for o in meshes if o.name.startswith(('Helmet', 'Visor'))])
    mine = plates(k); best = None
    top = chest @ swing @ Vector((x, 0, .4)).normalized()  # the outer side of the upper arm
    under = arm_points[3 * 9:7 * 9]  # the upper arm near the shoulder: the plates stay on top of it
    for roll, pitch, up, out in itertools.product(range(0, 71, 10), range(-40, 41, 20), (0, .02, .04, .06, .09), (0, .03, .06)):
                q = chest @ Quaternion((1, 0, 0), math.radians(pitch)) @ Quaternion((0, 1, 0), math.radians(-x * roll))
                at = sho + chest @ Vector((x * out, 0, up))
                M = Matrix.Translation(at) @ q.to_matrix().to_4x4() @ Matrix.Translation(-J['sho' + k])
                t = joined([([M @ v for v in pts], fs) for pts, fs in mine])
                crossed = len(t.overlap(arm)) + len(t.overlap(head)) + sum(t.ray_cast(v, -top, .25)[0] is not None for v in under)
                bare = sum(t.ray_cast(v, top, .25)[0] is None for v in under)
                score = (crossed, .02 * bare + (roll + abs(pitch)) / 200 + (up + out) * 5, bare)  # as near to its place as it can be
                if best is None or score < best[0]: best = (score, at, q, roll, pitch, up + out)
    place('shoulder' + k, best[1], best[2])
    return best[0][0], best[3], best[4], round(best[5], 3)

def pose(s, shape=None):  # shape: the front cloth at this moment; without it, the cloth comes to rest
    D, at = {}, {}
    def put(bone, head, q):  # q: how the bone turns from where it stands
        D[bone] = q; at[bone] = head
    def on(parent, point):
        a = next(h for n, h, t, p in BONES if n == parent); return D[parent] @ (J[point] - J[a]) + at[parent]
    hips = J['pelvis'] + Vector((s['hips'][0], -s['hips'][2], s['hips'][1]))
    yaw, tw, ln = s['yaw'], s['tw'], s['ln']
    put('pelvis', hips, turn(yaw + tw * .15, ln * .35)); put('belly', on('pelvis', 'belly'), turn(yaw + tw * .5, ln * .7)); put('chest', on('belly', 'chest'), turn(yaw + tw, ln))
    put('neck', on('chest', 'neck'), turn(yaw + tw * .6, ln * .5)); put('head', on('neck', 'head'), turn(yaw + tw * .25, ln * .25))
    swing = []
    for k, x in SIDES:
        fx, fz, ft, lift, pitch = s[k]
        hip = on('pelvis', 'hip' + k); ankle = J['ank' + k] + Vector((fx, -fz, lift))
        front = turn(yaw + ft) @ Vector((x * .15, -1, 0))
        knee, a = two_bones(hip, ankle, length('hip' + k, 'knee' + k), length('knee' + k, 'ank' + k), front)
        for bone, head, d, ja, jb in (('thigh' + k, hip, knee - hip, 'hip' + k, 'knee' + k), ('shin' + k, knee, a - knee, 'knee' + k, 'ank' + k)):
            put(bone, head, along(d, front) @ along(J[jb] - J[ja], FRONT).inverted())
        put('foot' + k, a, turn(ft, pitch))
        swing.append(math.atan2(-(knee - hip).y, -(knee - hip).z))
    grip = None
    chest = D['chest']
    for k, x in SIDES:
        sho = on('chest', 'sho' + k); armed = k == 'R'; target = s['grip'] if armed else s['free']
        T = Vector((target[0] * 1.0, -target[2], target[1]))
        low = clamp((sho.z - T.z - .3) / .2)
        pole = chest @ Vector((x * .7, .4, -.8)).lerp(Vector((x * .15, 1, 0)), low)  # a hanging arm bends back, a raised arm bends out
        l1, l2 = length('sho' + k, 'elb' + k), length('elb' + k, 'wri' + k)
        hand0 = along(J['knu' + k] - J['wri' + k], FRONT)
        if armed:  # the grip lies across the palm, so the hand follows from the blade and the forearm
            blade = Vector((s['blade'][0], -s['blade'][2], s['blade'][1])).normalized()
            hold = Vector((-x * .035, -length('wri' + k, 'knu' + k) * .85, 0))
            wri = T.copy()
            for _ in range(8):
                elb, wri = two_bones(sho, wri, l1, l2, pole); f = wri - elb; f -= blade * f.dot(blade); q = along(f, blade); wri = T - q @ hold
            elb, wri = two_bones(sho, wri, l1, l2, pole); grip = wri + q @ hold; hinge = blade
        else:
            elb, wri = two_bones(sho, T, l1, l2, pole); hinge = chest @ FRONT
        farm = along(wri - elb, hinge)
        if not armed: q = farm
        rest_u, rest_f = along(J['elb' + k] - J['sho' + k], FRONT), along(J['wri' + k] - J['elb' + k], FRONT)
        qu = along(elb - sho, hinge) @ rest_u.inverted()
        put('shoulder' + k, sho, chest)  # clear() turns it out of the way of the arm
        put('uarm' + k, sho, qu); put('farm' + k, elb, farm @ rest_f.inverted()); put('hand' + k, wri, q @ hand0.inverted())
        curl = (80, 95) if armed else (12, 18)
        qf = q @ Quaternion((0, 0, 1), math.radians(-x * curl[0])); qt = qf @ Quaternion((0, 0, 1), math.radians(-x * curl[1]))
        put('finger' + k, on('hand' + k, 'knu' + k), qf @ hand0.inverted()); put('tip' + k, D['finger' + k] @ (J['mid' + k] - J['knu' + k]) + at['finger' + k], qt @ hand0.inverted())
    for name, *_ in BONES:
        if name not in CHAIN: place(name, at[name], D[name])
    crossed = {k: clear(k, x, D['chest']) for k, x in SIDES}
    q = turn(yaw + tw * .15); top, way = legs(q)
    drape(q, top, shape or hang([way] * 20, 6, .12)[-1])
    s['way'] = way
    d = Vector((s['blade'][0], -s['blade'][2], s['blade'][1])).normalized()
    flat = q_right = D['handR'] @ (along(J['knuR'] - J['wriR'], FRONT) @ Vector((1, 0, 0)))
    flat = (flat - d * flat.dot(d)).normalized()
    sword.matrix_world = Matrix.Translation(grip) @ Matrix((flat, d.cross(flat), d)).transposed().to_4x4()
    bpy.context.view_layer.update()
    return crossed

base = dict(hips=(0, -.012, 0), yaw=0, tw=0, ln=1, R=(-.02, 0, -8, 0, 0), L=(.02, 0, 8, 0, 0), grip=(-.37, .75, .1), blade=(-.1, -.42, .9), free=(.37, .86, .06))
POSES = {
    'stand': base,
    'walk': dict(base, hips=(0, -.05, 0), tw=-7, ln=4, R=(0, .2, 0, 0, -8), L=(0, -.2, 0, .07, 20), grip=(-.37, .77, .0), free=(.37, .86, .18)),
    'raise': dict(base, hips=(0, -.08, -.02), yaw=-10, tw=-18, ln=-4, R=(-.07, -.18, -30, 0, 0), L=(.04, .18, 0, 0, 0), grip=(-.45, 1.52, .1), blade=(-.15, .72, -.68), free=(.3, 1.2, .3)),
    'strike': dict(base, hips=(0, -.11, .1), yaw=-12, tw=12, ln=12, R=(-.06, -.16, -30, 0, 0), L=(.05, .3, 0, 0, 0), grip=(-.36, 1.1, .6), blade=(.1, .0, 1), free=(.42, .95, .05)),
}

# ---------- pictures: each pose from four sides
sc = bpy.context.scene
for o in [o for o in sc.objects if o.type in ('CAMERA', 'LIGHT')]: bpy.data.objects.remove(o)
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True; bg = world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.75, .73, .7, 1); bg.inputs[1].default_value = .65
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (math.radians(50), 0, math.radians(-30)); sc.collection.objects.link(sun)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.4
sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = True; sc.render.film_transparent = False; sc.render.resolution_x = 700; sc.render.resolution_y = 760; sc.view_settings.view_transform = 'Standard'
for name, s in POSES.items():
    print('crossings', name, pose(s))
    for i, deg in enumerate((0, 45, 90, 180)):
        a = math.radians(deg); cam.location = (math.sin(a) * 6, -math.cos(a) * 6, 1.0); cam.rotation_euler = (math.radians(90), 0, a)
        sc.render.filepath = os.path.join(OUT, f'{name}_{i}.png'); bpy.ops.render.render(write_still=True)
pose(POSES['stand'])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'knight-rigged.blend'), compress=True)
