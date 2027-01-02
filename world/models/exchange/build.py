# One exchange for the page: a knight cuts, a knight parries, both with a great sword. Writes attack.glb and parry.glb with the movement, and times.json.
# The knight and the movements are those of motion-test/. Run: python3 build.py   (needs pip install bpy)
import bpy, json, math, os, sys
from mathutils import Vector, Matrix
from mathutils.geometry import intersect_line_line
EX = os.path.dirname(os.path.abspath(__file__))
sys.argv = ['build', '--', EX]
moves = os.path.join(EX, '../motion-test/knight_moves.py')
exec(compile(open(moves).read(), moves, 'exec'), g := dict(__file__=moves, __name__='moves'))
pose, between, once, turn, legs, CUT, PARRY, guard, meshes, rig, sc = (g[k] for k in 'pose between once turn legs CUT PARRY guard meshes rig sc'.split())

# the great swords, and where the middle of the hand is on each, from the end of the pommel: right under the crossguard
SWORDS = {'attack': ('fire-1', .29), 'parry': ('water-1', .19)}
def take(name, grip):
    old = g['sword']; bpy.data.objects.remove(old)
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(EX, f'../swords/glb/{name}.glb'))
    new = (set(bpy.data.objects) - before).pop(); new.name = 'Sword'; g['sword'] = new; g['GRIP'] = grip
    return new
def blade():  # the ends of the blade, from above the crossguard to the point
    s = g['sword']; top = max(v.co.z for v in s.data.vertices)
    return s.matrix_world @ Vector((0, 0, g['GRIP'] + .15)), s.matrix_world @ Vector((0, 0, top)), top

def frames(keys, name):  # every frame of a movement: the bones and the sword
    n, at, shapes = once(keys, name); out = []
    for f in range(n):
        pose(between(keys, f), shapes[f], at(f))
        crossed = g['crossings']()
        out.append(dict(bones={b.name: b.matrix_basis.copy() for b in rig.pose.bones}, sword=g['sword'].matrix_world.copy(), blade=blade()[:2], crossed=crossed))
    return out

# where the two blades are nearest, with the defender turned around, d in front of the attacker
def nearest(a, b, d):
    back = Matrix.Translation((0, -d, 0)) @ Matrix.Rotation(math.pi, 4, 'Z'); b0, b1 = back @ b[0], back @ b[1]
    p, q = intersect_line_line(a[0], a[1], b0, b1) or (a[0], b0)
    def on(x, s0, s1): u = max(0, min(1, (x - s0).dot(s1 - s0) / (s1 - s0).length_squared)); return s0.lerp(s1, u)
    p = on(p, *a); q = on(q, b0, b1); p = on(q, *a)
    return (p - q).length, p, q
HOLD = 12  # the frame of the parry that stands against the blow
def meeting(cut, stand):  # the distance at which the cut first meets the parry high on its way down
    best = None
    for d in (x / 20 for x in range(36, 64)):
        for f in range(19, 29):
            gap, p, q = nearest(cut[f]['blade'], stand[HOLD]['blade'], d)
            if gap < .06:
                score = abs(p.z - 1.45) + abs(f - 23) * .05 + gap
                if best is None or score < best[0]: best = (score, d, f, p, q)
                break
    return best[1:]

sword = take(*SWORDS['parry']); stand = frames(PARRY, 'parry')
sword = take(*SWORDS['attack']); d, hit, p, q = meeting(frames(CUT, 'cut'), stand)
# the cut stops at the parry: it springs back and returns to the guard
STOPPED = tuple(k for k in CUT if k[0] < hit) + ((hit, between(CUT, hit)), (hit + 4, between(CUT, hit - 2)), (hit + 9, between(CUT, hit - 3)), (hit + 24, guard))
times = dict(distance=d, hit=hit / 24, point=[(p.x + q.x) / 2, (p.z + q.z) / 2, -(p.y + q.y) / 2], swords={})
for who, keys in (('attack', STOPPED), ('parry', PARRY)):
    sword = take(*SWORDS[who]); top = blade()[2]
    times['swords'][who] = dict(grip=SWORDS[who][1], top=top)
    got = frames(keys, 'cut' if who == 'attack' else 'parry')
    print('CHECK', who, {f: x['crossed'] for f, x in enumerate(got) if any(x['crossed'].values())} or 'no crossings')
    # keys are written after all poses, so that a written key cannot move the next pose
    rig.animation_data_clear(); sword.animation_data_clear(); sword.rotation_mode = 'QUATERNION'
    late = hit - HOLD if who == 'parry' else 0
    if late > 0: got = [got[0]] * late + got
    for f, x in enumerate(got):
        for b in rig.pose.bones:
            b.rotation_mode = 'QUATERNION'; b.matrix_basis = x['bones'][b.name]
            for path in ('location', 'rotation_quaternion', 'scale'): b.keyframe_insert(path, frame=f)
        sword.matrix_world = x['sword']
        for path in ('location', 'rotation_quaternion'): sword.keyframe_insert(path, frame=f)
    sc.render.fps = 24; sc.frame_start = 0; sc.frame_end = len(got) - 1
    bpy.ops.object.select_all(action='DESELECT')
    for o in [rig, sword] + meshes: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(EX, who + '.glb'), use_selection=True, export_animation_mode='SCENE', export_image_format='WEBP', export_force_sampling=True)
json.dump(times, open(os.path.join(EX, 'times.json'), 'w'))
print('TIMES', times)
