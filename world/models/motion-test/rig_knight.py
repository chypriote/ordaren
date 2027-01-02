# Gives the painted knight a skeleton so that it can move: joined surfaces, bones, weights. The sword is the long sword.
# With FIGURE=ondavan it does the same for the man of dry Tranelle, built by peoples-picture/build/people.py.
# Run with Blender: blender -b -P rig_knight.py -- <folder for the results>
import bpy, bmesh, itertools, math, os, subprocess, sys, tempfile
from mathutils import Vector, Matrix, Quaternion, Euler
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[sys.argv.index('--') + 1]
FIGURE = os.environ.get('FIGURE', 'knight'); PERSON = FIGURE != 'knight'
if PERSON:  # only the .blend of the builder knows the parts of a person
    built = tempfile.mkdtemp(); subprocess.run([sys.executable, os.path.join(HERE, '../peoples-picture/build/people.py'), built, 'tranelle-dry', 'Man 1'], check=True, stdout=subprocess.DEVNULL)
    bpy.ops.wm.open_mainfile(filepath=os.path.join(built, 'tranelle-dry.blend'))
else: bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, '../knights/picture/knight.blend'))
clamp = lambda v: max(0.0, min(1.0, v))

# ---------- joints, as the figure stands (x to its left, y to the back, z up; the builder of the knight has the same measures)
SIDES = (('R', -1), ('L', 1))
J = {n: Vector(v) for n, v in dict(pelvis=(0, 0, .93), belly=(0, 0, 1.04), chest=(0, 0, 1.18), neck=(0, 0, 1.43), head=(0, -.02, 1.5), top=(0, -.02, 1.72)).items()}
for s, x in SIDES:
    for n, (a, b, c) in dict(sho=(.175, .026, 1.33), elb=(.297, .045, 1.07), wri=(.353, -.02, .83), knu=(.383, -.035, .72), grip=(.352, -.035, .70),
                             hip=(.11, 0, .9), knee=(.155, -.015, .5), ank=(.178, .01, .16), toe=(.21, -.17, .03)).items():
        J[n + s] = Vector((a * x, b, c))
SHIFT = {s: Vector((0, 0, 0)) for s, _ in SIDES}  # the hands of the movements are placed for the knight; a narrower body holds them nearer
if PERSON:
    for s, x in SIDES:
        for n, (a, b, c) in dict(sho=(.165, .005, 1.365), elb=(.262, .008, 1.04), wri=(.288, -.012, .80), knu=(.293, -.035, .672), grip=(.264, -.04, .657),
                                 hip=(.085, 0, .9), knee=(.10, 0, .5), ank=(.11, .01, .1), toe=(.14, -.15, .03)).items():
            J[n + s] = Vector((a * x, b, c))
        SHIFT[s] = Vector((-x * .055, 0, 0))

# ---------- a person is one body: cut it into its parts, and the parts of the limbs into two sides
LIMBS = ('Sleeve', 'Arm', 'Hand', 'Finger', 'Thumb', 'Leg', 'Foot', 'Toe', 'Cord', 'Sole', 'Strap')
def cut_into_parts():
    body = next(o for o in bpy.data.objects if o.type == 'MESH' and len(o.vertex_groups) > 1)
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and o != body]: bpy.data.objects.remove(o)  # spear, shield and belt
    names = {g.index: g.name for g in body.vertex_groups}; old = body.data; uvs = old.uv_layers.active.data; found = {}
    for f in old.polygons:
        g = names[old.vertices[f.vertices[0]].groups[0].group]
        right = g.startswith(LIMBS) and f.center.x < 0
        if not (right and g in ('Finger end', 'Thumb end')): found.setdefault(g + ('.R' if right else ''), []).append(f)  # the closed fist has its own ends
    for name, faces in found.items():
        me = bpy.data.meshes.new(name); me.from_pydata([old.vertices[i].co.copy() for f in faces for i in f.vertices], [], [(3 * k, 3 * k + 1, 3 * k + 2) for k in range(len(faces))])
        layer = me.uv_layers.new(name='paint'); layer.data.foreach_set('uv', [c for f in faces for i in f.loop_indices for c in uvs[i].uv]); me.materials.append(old.materials[0])
        bpy.context.collection.objects.link(bpy.data.objects.new(name, me))
    bpy.data.objects.remove(body)
if PERSON: cut_into_parts()

# ---------- one joined surface for each part: the file holds every face loose, so a bent part tore apart
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes:
    m = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(m); o.matrix_world = Matrix()
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bm.to_mesh(o.data); bm.free()
    o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))

# ---------- the sword hand: the painted fingers hang open, so they go round the grip here
def close_fist():
    middle = lambda points: sum(points, Vector()) / len(points)
    named = {o.name: o for o in meshes if o.name.endswith('.R') or '.R.' in o.name}
    grip = J['gripR']; axis = (J['knuR'] - J['wriR']).normalized(); axis = (Vector((0, -1, 0)) - axis * -axis.y).normalized()  # where the blade points
    flat = lambda v: v - axis * v.dot(axis)
    out = flat(middle([v.co for v in named['Hand.R'].data.vertices]) - grip).normalized(); side = axis.cross(out)
    angle = lambda v: math.atan2(flat(v - grip).dot(side), flat(v - grip).dot(out))
    curl.frame = grip, axis, out, side
    fingers = [o for name, o in sorted(named.items()) if name.startswith('Finger')]
    thumb = named['Thumb.R']
    # the four fingers are one solid fist: side by side, each round the grip, with no gap between them
    ends = [v.co for o in fingers for v in o.data.vertices]
    along_grip = [(v - grip).dot(axis) for v in ends]; lo, hi = min(along_grip), max(along_grip); slot = (hi - lo) / 4
    start = angle(middle([v for v in ends if v.z > max(q.z for q in ends) - .012]))
    turns = angle(middle([v for v in ends if v.z < min(q.z for q in ends) + .012])) - start
    way = 1 if math.sin(turns) > 0 else -1
    curl(fingers[0], [(lo + slot * (i + .5), start, way * 260, slot * .5, .029 - .001 * abs(i - 1.5), .013) for i in range(4)])
    for o in fingers[1:]: meshes.remove(o); bpy.data.objects.remove(o)
    root = max((v.co for v in thumb.data.vertices), key=lambda v: v.z)
    curl(thumb, [((root - grip).dot(axis), angle(root), -way * 150, .016, .036, .013)])  # the thumb closes over the fingers
def curl(o, digits):  # one finger for each (place on the grip, start angle, sweep, half width, distance from the grip, half thickness)
    grip, axis, out, side = curl.frame
    layer = o.data.uv_layers.active  # the paint of the finger: each new face takes the paint of an old one
    name_of_paint = layer.name if layer else None; paint = [[layer.data[i].uv.copy() for i in p.loop_indices] for p in o.data.polygons] if layer else []
    bm = bmesh.new()
    for at, start, sweep, wide, far, thick in digits:
        rings = []
        for i in range(7):
            a = start + math.radians(sweep * i / 6); r = out * math.cos(a) + side * math.sin(a); thin = 1 - .25 * (i / 6) ** 3
            rings.append([bm.verts.new(grip + axis * (at + w * wide * thin) + r * (far + t * thick * thin)) for w, t in ((-1, .6), (-.6, 1), (.6, 1), (1, .6), (1, -1), (-1, -1))])
        for A, B in zip(rings, rings[1:]):
            for i in range(6): bm.faces.new((A[i], A[(i + 1) % 6], B[(i + 1) % 6], B[i]))
        bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if paint:
        uvs = bm.loops.layers.uv.new(name_of_paint)
        for n, face in enumerate(bm.faces):
            for k, loop in enumerate(face.loops): uv = paint[n % len(paint)]; loop[uvs].uv = uv[k % len(uv)]
    bm.to_mesh(o.data); bm.free()
close_fist()

# ---------- the skeleton
BONES = [('pelvis', 'pelvis', 'belly', None), ('belly', 'belly', 'chest', 'pelvis'), ('chest', 'chest', 'neck', 'belly'), ('neck', 'neck', 'head', 'chest'), ('head', 'head', 'top', 'neck')]
for s, _ in SIDES:
    BONES += [('shoulder' + s, 'sho' + s, 'elb' + s, 'chest'), ('uarm' + s, 'sho' + s, 'elb' + s, 'chest'), ('farm' + s, 'elb' + s, 'wri' + s, 'uarm' + s), ('hand' + s, 'wri' + s, 'knu' + s, 'farm' + s),
              ('thigh' + s, 'hip' + s, 'knee' + s, 'pelvis'), ('shin' + s, 'knee' + s, 'ank' + s, 'thigh' + s), ('foot' + s, 'ank' + s, 'toe' + s, 'shin' + s)]
# the front cloth is a chain of short bones, so that it can lie on a leg and hang below it
LINKS, TOP, END, FACE = 10, .96, .25, .19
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
def torso(p):  # the trunk bends smoothly from the belt to the ribs
    if p.z < 1.1: k = clamp((p.z - .96) / .14); return {'pelvis': 1 - k, 'belly': k}
    if p.z < 1.3: k = clamp((p.z - 1.1) / .18); return {'belly': 1 - k, 'chest': k}
    if p.z > 1.46: k = clamp((p.z - 1.46) / .08); return {'chest': 1 - k, 'head': k}
    return {'chest': 1}
def part_of(o): return o.name.split('.')[0]  # the name without the side and the number
def side(o): return 'R' if '.R' in o.name else 'L'
def along_bone(p, a, b): return (p - J[a]).dot((J[b] - J[a]).normalized())
def arm_weights(s):  # the sleeve bends at the elbow over its edge rings, and stays with the chest at its root
    def f(p):
        t = along_bone(p, 'sho' + s, 'elb' + s)
        if t < .03: return {'chest': .6, 'uarm' + s: .4}
        k = clamp((t - (J['elb' + s] - J['sho' + s]).length) / .1 + .5); return {'uarm' + s: 1 - k, 'farm' + s: k}
    return f
def leg_weights(s):
    def f(p):
        k = clamp((along_bone(p, 'hip' + s, 'knee' + s) - (J['knee' + s] - J['hip' + s]).length) / .12 + .5); up = clamp((p.z - .84) / .06) * .6
        return {'thigh' + s: (1 - k) * (1 - up), 'shin' + s: k, 'pelvis': (1 - k) * up}
    return f
def skirt(legs):  # with the hips at the top, with the legs lower down, and half and half between the legs
    def f(p):
        k = clamp((.99 - p.z) / .16) * legs; left = clamp(p.x / .16 + .5)
        return {'pelvis': 1 - k, 'thighL': k * left, 'thighR': k * (1 - left)}
    return f
def flap(p):  # each point follows the two nearest links
    u = (TOP - p.z) / LINK - .5
    if u < 0: k = clamp(u + .5) ; return {'pelvis': 1 - k, CHAIN[0]: k} if k < 1 else {CHAIN[0]: 1}
    i = min(int(u), LINKS - 2); k = clamp(u - i); return {CHAIN[i]: 1 - k, CHAIN[i + 1]: k}

def rule(o):
    n, s = part_of(o), side(o); one = lambda bone: (lambda p: {bone: 1}); half = lambda a, b: (lambda p: {a: .5, b: .5})
    if n.startswith(('Helmet', 'Visor', 'Slit', 'Bevor', 'Rivet', 'Comb', 'Ridge')): return one('head')
    if n.startswith('Collar'): return one('chest')
    if n in ('Shoulder', 'Shoulder band', 'Shoulder rim') or n.startswith('Flange'): return one('shoulder' + s)
    if n.startswith(('Shoulder 2', 'Shoulder 3', 'Rush sleeve', 'Arm strap')): return one('uarm' + s)
    if n == 'Upper arm': return arm_weights(s)
    if n.startswith('Elbow'): return half('farm' + s, 'uarm' + s)
    if n.startswith(('Gauntlet 1', 'Gauntlet 2', 'Gauntlet 3')): return one('farm' + s)
    if n.startswith(('Gauntlet 4', 'Hand', 'Finger', 'Thumb')): return one('hand' + s)
    if n in ('Leg', 'Leg rim'): return leg_weights(s)
    if n.startswith('Leg wrap'): return one(('thigh' if int(n.split()[2]) <= 4 else 'shin') + s)
    if n.startswith('Knee'): return half('shin' + s, 'thigh' + s)  # the knee guard turns half as far as the shin
    if n.startswith('Ankle'): return one('shin' + s)
    if n.startswith(('Foot', 'Toe', 'Heel')): return one('foot' + s)
    if n.startswith('Front cloth'): return flap
    if n.startswith('Hips'): return skirt(.8)
    if n.startswith('Rush tier'): return skirt(.92)
    if n.startswith(('Belt', 'Cross strap', 'Metal band 3')): return one('pelvis')
    return lambda p: torso(Vector((p.x, p.y, min(p.z, 1.3))))  # vest, neck, bands and studs

def robe(p):  # the long robe follows the thighs, and below the knee partly the shins
    k = clamp((.99 - p.z) / .3) * .85; low = clamp((.55 - p.z) / .25) * (.95 if p.y > .02 else .55)  # the back of the hem goes back with the shins
    left = clamp(p.x / .2 + .5)
    return {'pelvis': 1 - k, 'thighL': k * (1 - low) * left, 'thighR': k * (1 - low) * (1 - left), 'shinL': k * low * left, 'shinR': k * low * (1 - left)}
def person_rule(o):
    n, s = part_of(o), side(o); one = lambda bone: (lambda p: {bone: 1})
    if n.startswith(('Face', 'Head', 'Brow', 'Eye', 'Lid', 'Iris', 'Pupil', 'Lip', 'Mouth', 'Nostril', 'Ear', 'Hat', 'Mane')): return one('head')
    if n.startswith(('Sleeve', 'Arm')): return arm_weights(s)
    if n.startswith(('Hand', 'Finger', 'Thumb')): return one('hand' + s)
    if n == 'Leg': return leg_weights(s)
    if n == 'Cord': return one('shin' + s)
    if n.startswith(('Foot', 'Toe', 'Sole', 'Strap')): return one('foot' + s)
    if n.startswith('Robe') and n != 'Robe top': return robe
    if n.startswith(('Sash', 'Knot')): return one('pelvis')
    return lambda p: torso(Vector((p.x, p.y, min(p.z, 1.3))))  # the top of the robe, the collar and the wraps
if PERSON: rule = person_rule

# more points where a part bends
for o in meshes:
    if o.name.startswith(('Front cloth', 'Upper arm', 'Leg.', 'Rush tier', 'Hips')) or o.name == 'Leg' or PERSON and part_of(o) in ('Robe skirt', 'Robe inside', 'Sleeve', 'Arm'):
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=3 if o.name.startswith('Front cloth') else 1, use_grid_fill=True); bm.to_mesh(o.data); bm.free()
for o in meshes:
    r = rule(o); groups = {}
    for v in o.data.vertices:
        for bone, w in r(v.co).items():
            if w > .001: (groups.get(bone) or groups.setdefault(bone, o.vertex_groups.new(name=bone))).add([v.index], w, 'REPLACE')
    o.parent = rig; m = o.modifiers.new('Skeleton', 'ARMATURE'); m.object = rig; m.use_deform_preserve_volume = True

# ---------- the sword: blade along +Z
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '../swords/regular/glb/long-sword.glb'))
sword = (set(bpy.data.objects) - before).pop(); sword.name = 'Sword'; GRIP = .165  # the middle of the hand from the end of the pommel: the fist sits right under the crossguard

# ---------- poses: where the hips, the feet and the hands are (x to the side, y up, z to the front)
REST = {n: arm.bones[n].matrix_local.copy() for n, *_ in BONES}
def turn(yaw, lean=0, roll=0): return (Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Rotation(math.radians(lean), 4, 'X') @ Matrix.Rotation(math.radians(roll), 4, 'Y')).to_quaternion()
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
        if part_of(o) in ('Hips', 'Knee', 'Knee rim', 'Leg', 'Leg rim', 'Ankle', 'Ankle rim') or o.name.startswith(('Rush tier', 'Leg wrap')):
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
def arm_of(k):  # the arm that must stay clear of the plates, and the points of it that the plates cover
    o = bpy.data.objects['Upper arm.R' if k == 'R' else 'Upper arm']; points, polys = evaluated(o)
    t = [along_bone(v.co, 'sho' + k, 'elb' + k) for v in o.data.vertices]
    others = [evaluated(q) for q in meshes if q.name.startswith(('Elbow', 'Gauntlet 1', 'Gauntlet 2')) and side(q) == k]
    return joined([(points, [f for f in polys if min(t[i] for i in f) > .06])] + others), [points[i] for i, v in enumerate(t) if .06 < v < .17]
def setting(k, x, chest, sho, roll, pitch, up, out):  # the turn and the place of a shoulder plate
    return sho + chest @ Vector((x * out, 0, up)), chest @ Quaternion((1, 0, 0), math.radians(pitch)) @ Quaternion((0, 1, 0), math.radians(-x * roll))
PLATED = any(o.name.startswith('Shoulder') for o in meshes)
def clear(k, x, chest, fixed=None):  # fixed: one setting for a whole movement, so that the plate does not jump
    sho = rig.pose.bones['uarm' + k].head.copy(); elb = rig.pose.bones['farm' + k].head.copy()
    swing = (J['elb' + k] - J['sho' + k]).rotation_difference(chest.inverted() @ (elb - sho))
    arm, under = arm_of(k)
    head = joined([evaluated(o) for o in meshes if o.name.startswith(('Helmet', 'Visor', 'Bevor'))])
    mine = plates(k); best = None
    top = chest @ swing @ Vector((x, 0, .4)).normalized()  # the outer side of the upper arm
    if fixed:
        at, q = setting(k, x, chest, sho, *fixed); place('shoulder' + k, at, q); return
    for roll, pitch, up, out in itertools.product(range(0, 71, 10), range(-40, 41, 20), (0, .02, .04, .06, .09), (0, .03, .06)):
                at, q = setting(k, x, chest, sho, roll, pitch, up, out)
                M = Matrix.Translation(at) @ q.to_matrix().to_4x4() @ Matrix.Translation(-J['sho' + k])
                t = joined([([M @ v for v in pts], fs) for pts, fs in mine])
                crossed = len(t.overlap(arm)) + len(t.overlap(head)) + sum(t.ray_cast(v, -top, .25)[0] is not None for v in under)
                bare = sum(t.ray_cast(v, top, .25)[0] is None for v in under)
                score = (crossed, .02 * bare + (roll + abs(pitch)) / 200 + (up + out) * 5, bare)  # as near to its place as it can be
                if best is None or score < best[0]: best = (score, at, q, roll, pitch, up, out)
    place('shoulder' + k, best[1], best[2])
    return best[0][0], best[3:]

def blade_of(turned): return turned @ (along(J['knuR'] - J['wriR'], FRONT) @ Vector((0, 0, 1)))  # where the blade points, from how the right hand turned
WRIST_NOW = [None]  # how the right hand stands against its forearm in the last pose
def in_reach(blade, arm):  # a wrist bends only so far: the blade stays 35 to 105 degrees from the forearm
    arm = arm.normalized(); a = math.degrees(blade.angle(arm)); a2 = math.radians(max(35, min(105, a)))
    return arm * math.cos(a2) + (blade - arm * blade.dot(arm)).normalized() * math.sin(a2)
def pose(s, shape=None, fixed=None):  # shape: the front cloth at this moment; without it, the cloth comes to rest
    D, at = {}, {}
    def put(bone, head, q):  # q: how the bone turns from where it stands
        D[bone] = q; at[bone] = head
    def on(parent, point):
        a = next(h for n, h, t, p in BONES if n == parent); return D[parent] @ (J[point] - J[a]) + at[parent]
    hips = J['pelvis'] + Vector((s['hips'][0], -s['hips'][2], s['hips'][1]))
    yaw, tw, ln = s['yaw'], s['tw'], s['ln']
    # the hips turn and tilt on their own; the chest turns and tilts against them, and the head stays level
    hy, roll, croll, look = s.get('hy', tw * .15), s.get('roll', 0), s.get('croll', 0), s.get('look', 0)
    put('pelvis', hips, turn(yaw + hy, ln * .35, roll)); put('belly', on('pelvis', 'belly'), turn(yaw + (hy + tw) * .5, ln * .7, (roll + croll) * .5)); put('chest', on('belly', 'chest'), turn(yaw + tw, ln, croll))
    put('neck', on('chest', 'neck'), turn(yaw + tw * .4 + look * .5, ln * .5, croll * .4)); put('head', on('neck', 'head'), turn(yaw + tw * .1 + look, ln * .2, 0))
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
        T = Vector((target[0] * 1.0, -target[2], target[1])) + SHIFT[k]
        low = clamp((sho.z - T.z - .3) / .2)
        pole = chest @ Vector((x * .7, .4, -.8)).lerp(Vector((x * .15, 1, 0)), low)  # a hanging arm bends back, a raised arm bends out
        l1, l2 = length('sho' + k, 'elb' + k), length('elb' + k, 'wri' + k)
        hand0 = along(J['knu' + k] - J['wri' + k], FRONT)
        if armed and not s.get('carry'):  # the grip lies across the palm, so the hand follows from the blade and the forearm
            blade = Vector((s['blade'][0], -s['blade'][2], s['blade'][1])).normalized()
            hold = hand0.inverted() @ (J['grip' + k] - J['wri' + k])
            wri = T.copy()
            for _ in range(8):
                elb, wri = two_bones(sho, wri, l1, l2, pole); blade = in_reach(blade, wri - elb); f = wri - elb; f -= blade * f.dot(blade); q = along(f, blade); wri = T - q @ hold
            elb, wri = two_bones(sho, wri, l1, l2, pole); grip = wri + q @ hold; hinge = blade
        else:
            elb, wri = two_bones(sho, T, l1, l2, pole); hinge = chest @ FRONT
        farm = along(wri - elb, hinge)
        if not armed: q = farm
        elif s.get('carry'):  # the sword is carried with a still wrist: it swings with the forearm
            q = farm @ WRIST; grip = wri + q @ hand0.inverted() @ (J['grip' + k] - J['wri' + k]); blade = q @ FRONT
        if armed: WRIST_NOW[0] = farm.inverted() @ q
        rest_u, rest_f = along(J['elb' + k] - J['sho' + k], FRONT), along(J['wri' + k] - J['elb' + k], FRONT)
        qu = along(elb - sho, wri - elb if armed and not s.get('carry') else hinge) @ rest_u.inverted()
        put('shoulder' + k, sho, chest)  # clear() turns it out of the way of the arm
        put('uarm' + k, sho, qu); put('farm' + k, elb, farm @ rest_f.inverted()); put('hand' + k, wri, q @ hand0.inverted())
    for name, *_ in BONES:
        if name not in CHAIN: place(name, at[name], D[name])
    crossed = {k: clear(k, x, D['chest'], fixed and fixed[k]) for k, x in SIDES} if PLATED else {}
    q = turn(yaw + hy); top, way = legs(q)
    drape(q, top, shape or hang([way] * 20, 6, .12)[-1])
    s['way'] = way
    d = blade_of(D['handR'])
    flat = D['handR'] @ (J['knuR'] - J['wriR']).normalized()  # the edges face where the knuckles do, so a cut lands on an edge
    flat = (flat - d * flat.dot(d)).normalized()
    sword.matrix_world = Matrix.Translation(grip) @ Matrix((flat, d.cross(flat), d)).transposed().to_4x4() @ Matrix.Translation((0, 0, -GRIP))
    bpy.context.view_layer.update()
    return crossed

base = dict(hips=(0, -.012, 0), yaw=0, tw=0, ln=1, R=(0, 0, -8, 0, 0), L=(0, 0, 8, 0, 0), grip=(-.43, .79, .08), blade=(-.1, -.42, .9), free=(.42, .85, .05))
POSES = {
    'stand': base,
    'walk': dict(base, hips=(0, -.05, 0), tw=-7, ln=4, R=(0, .2, 0, 0, -8), L=(0, -.2, 0, .07, 20), grip=(-.43, .8, .0), free=(.42, .85, .17)),
    'raise': dict(base, hips=(0, -.08, -.02), yaw=-10, tw=-18, ln=-4, R=(-.07, -.18, -30, 0, 0), L=(.04, .18, 0, 0, 0), grip=(-.45, 1.52, .1), blade=(-.15, .72, -.68), free=(.3, 1.2, .3)),
    'strike': dict(base, hips=(0, -.11, .1), yaw=-12, tw=12, ln=12, R=(-.06, -.16, -30, 0, 0), L=(.05, .3, 0, 0, 0), grip=(-.36, 1.1, .6), blade=(.1, .0, 1), free=(.42, .95, .05)),
}
pose(base); WRIST = WRIST_NOW[0].copy()  # the wrist of the standing knight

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
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f'{FIGURE}-rigged.blend'), compress=True)
