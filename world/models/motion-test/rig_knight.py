# Builds the painted knight again so that it can bend: joined surfaces, a skeleton, weights.
# Run with Blender: blender -b -P rig_knight.py -- <folder for the results>
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix, Quaternion, Euler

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
J['flap'] = Vector((J['pelvis'].x, -.28, .98)); J['flapEnd'] = Vector((J['pelvis'].x, -.28, .66)); J['flapLow'] = Vector((J['pelvis'].x, -.28, .31))
BONES += [('flap', 'flap', 'flapEnd', 'pelvis'), ('flapLow', 'flapEnd', 'flapLow', 'flap')]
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
            if min(u[2], f[2], h[2]) < .12:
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
def flap(p):
    if p.z > .9: return {'pelvis': 1}
    if p.z > .7: k = clamp((.9 - p.z) / .14); return {'pelvis': 1 - k, 'flap': k}
    k = clamp((.72 - p.z) / .14); return {'flap': 1 - k, 'flapLow': k}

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
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=1, use_grid_fill=True); bm.to_mesh(o.data); bm.free()
# what the skirt always covers is cut away, so that it cannot come through the cloth
for o in meshes:
    if o.name == 'Body':
        bm = bmesh.new(); bm.from_mesh(o.data)
        gone = [f for f in bm.faces if all(.72 < v.co.z < .97 and abs(v.co.x - J['pelvis'].x) < .22 for v in f.verts)]
        bmesh.ops.delete(bm, geom=gone, context='FACES'); bm.to_mesh(o.data); bm.free()
for o in meshes:
    r = rule(o); groups = {}
    for v in o.data.vertices:
        for bone, w in r(v.co).items():
            if w > .001: (groups.get(bone) or groups.setdefault(bone, o.vertex_groups.new(name=bone))).add([v.index], w, 'REPLACE')
    o.parent = rig; m = o.modifiers.new('Skeleton', 'ARMATURE'); m.object = rig; m.use_deform_preserve_volume = True
    if o.name == 'Front cloth':  # clear of the skirt, but still under the belt
        for v in o.data.vertices: v.co.y -= .022 * clamp((.95 - v.co.z) / .07)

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

def pose(s):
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
    # the front cloth goes forward with the leg that is in front
    lead = max(0, max(swing)); put('flap', on('pelvis', 'flap'), Quaternion((1, 0, 0), -lead * .8)); put('flapLow', D['flap'] @ (J['flapEnd'] - J['flap']) + at['flap'], Quaternion((1, 0, 0), lead * .55))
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
        put('shoulder' + k, sho, chest.slerp(qu, .45)); put('uarm' + k, sho, qu); put('farm' + k, elb, farm @ rest_f.inverted()); put('hand' + k, wri, q @ hand0.inverted())
        curl = (80, 95) if armed else (12, 18)
        qf = q @ Quaternion((0, 0, 1), math.radians(-x * curl[0])); qt = qf @ Quaternion((0, 0, 1), math.radians(-x * curl[1]))
        put('finger' + k, on('hand' + k, 'knu' + k), qf @ hand0.inverted()); put('tip' + k, D['finger' + k] @ (J['mid' + k] - J['knu' + k]) + at['finger' + k], qt @ hand0.inverted())
    for name, *_ in BONES:
        r = REST[name]
        rig.pose.bones[name].matrix = Matrix.Translation(at[name]) @ D[name].to_matrix().to_4x4() @ r.to_3x3().to_4x4()
        bpy.context.view_layer.update()
    d = Vector((s['blade'][0], -s['blade'][2], s['blade'][1])).normalized()
    flat = q_right = D['handR'] @ (along(J['knuR'] - J['wriR'], FRONT) @ Vector((1, 0, 0)))
    flat = (flat - d * flat.dot(d)).normalized()
    sword.matrix_world = Matrix.Translation(grip) @ Matrix((flat, d.cross(flat), d)).transposed().to_4x4()
    bpy.context.view_layer.update()

base = dict(hips=(0, -.012, 0), yaw=0, tw=0, ln=1, R=(-.02, 0, -8, 0, 0), L=(.02, 0, 8, 0, 0), grip=(-.37, .75, .1), blade=(-.1, -.42, .9), free=(.33, .86, .06))
POSES = {
    'stand': base,
    'walk': dict(base, hips=(0, -.05, 0), tw=-7, ln=4, R=(0, .2, 0, 0, -8), L=(0, -.2, 0, .07, 20), grip=(-.37, .77, .0), free=(.33, .86, .18)),
    'raise': dict(base, hips=(0, -.07, 0), yaw=-12, tw=-24, ln=-3, R=(-.06, -.16, -30, 0, 0), L=(.04, .14, 0, 0, 0), grip=(-.52, 1.46, .14), blade=(-.35, .8, -.5), free=(.42, 1.04, .22)),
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
    pose(s)
    for i, deg in enumerate((0, 45, 90, 180)):
        a = math.radians(deg); cam.location = (math.sin(a) * 6, -math.cos(a) * 6, 1.0); cam.rotation_euler = (math.radians(90), 0, a)
        sc.render.filepath = os.path.join(OUT, f'{name}_{i}.png'); bpy.ops.render.render(write_still=True)
pose(POSES['stand'])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'knight-rigged.blend'), compress=True)
