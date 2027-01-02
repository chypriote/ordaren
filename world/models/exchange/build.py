# One exchange for the page: a knight cuts, a knight parries, both with a great sword. Writes attack.glb and parry.glb with the movement, and times.json.
# The knight and the movements are those of motion-test/. Run: python3 build.py   (needs pip install bpy)
import bpy, json, math, os, sys
from mathutils import Vector, Matrix
EX = os.path.dirname(os.path.abspath(__file__))
sys.argv = ['build', '--', EX]
moves = os.path.join(EX, '../motion-test/knight_moves.py')
exec(compile(open(moves).read(), moves, 'exec'), g := dict(__file__=moves, __name__='moves'))
pose, between, once, base, meshes, rig, sc = (g[k] for k in 'pose between once base meshes rig sc'.split())

# no knight ever stands still: on top of every pose the body breathes and sways. PHASE keeps the two knights apart
plain = between; PHASE = 0
def between(keys, f):
    s = plain(keys, f)
    if 'hips' not in s: return s  # the settings of the shoulder plates go through here too
    a = 2 * math.pi * f / 30 + PHASE; move = lambda v, x, y, z: (v[0] + x, v[1] + y, v[2] + z)
    return dict(s, hips=move(s['hips'], .012 * math.sin(a / 2), .014 * math.sin(a), 0), tw=s['tw'] + 3 * math.sin(a / 2 + 1), ln=s['ln'] + 2 * math.sin(a + .6),
                grip=move(s['grip'], .012 * math.sin(a / 2), .018 * math.sin(a + .3), 0), free=move(s['free'], .03 * math.sin(a + 1), .035 * math.sin(a + .3), .02 * math.cos(a / 2)))
g['between'] = between  # the movements of motion-test use it as well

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

# ---------- the poses, after the stances in the wiki: fire waits low and then lifts the sword, water stands side-on with a long arm
DISTANCE, STEP = 2.9, .55  # from one knight to the other when they start, and how far the cut steps forward
def pos(R, L, **k):  # a pose: the feet as (x, forward, turn, lift, pitch)
    return dict(base, R=R, L=L, **k)
def forward(p, dz, dr=None):  # the same pose, dz further to the front; dr: how far the right foot has come
    move = lambda v, by: (v[0], v[1], v[2] + by)
    return dict(p, hips=move(p['hips'], dz), grip=move(p['grip'], dz), free=move(p['free'], dz), L=(p['L'][0], p['L'][1] + dz) + p['L'][2:], R=(p['R'][0], p['R'][1] + (dz if dr is None else dr)) + p['R'][2:])
# fire: the front knee bent, the body forward, the hilt at the hip and the point up at the enemy
F = ((-.05, -.18, -32, 0, 0), (.04, .22, 4, 0, 0))
fire = pos(*F, hips=(-.02, -.11, .03), yaw=-8, tw=-8, ln=11, grip=(-.34, .93, .22), blade=(.08, .62, .78), free=(.38, 1.0, .24))
# the breath in: the blade rises above the head, and the body waits there
up = pos(*F, hips=(-.06, -.085, -.09), yaw=-16, tw=-34, ln=-10, grip=(-.48, 1.52, .06), blade=(-.15, .68, -.72), free=(.22, 1.3, .52))
top = dict(up, hips=(-.06, -.09, -.1), tw=-38, ln=-12, grip=(-.48, 1.53, .04), blade=(-.15, .62, -.77))
stride = pos((F[0][0], F[0][1], F[0][2], 0, 14), (F[1][0], F[1][1], F[1][2], .13, -10), hips=(-.01, -.07, .02), yaw=-8, tw=0, ln=12, grip=(-.47, 1.31, .49), blade=(0, .92, .38), free=(.42, 1.08, .28))
down = pos(*F, hips=(.03, -.17, .14), yaw=2, tw=34, ln=31, grip=(-.3, .95, .52), blade=(0, .06, 1), free=(.55, .98, -.22))
swing = pos(*F, hips=(-.04, -.08, -.04), yaw=-9, tw=-18, ln=0, grip=(-.45, 1.3, .24), blade=(-.15, .98, .08), free=(.34, 1.1, .34))
TOP = 46  # the frame in which the sword above the head starts to come down; the parry starts with it
CUT = ((0, fire), (10, fire), (19, swing), (28, up), (TOP, top), (52, forward(stride, STEP * .55, 0)), (59, forward(down, STEP, STEP * .4)), (64, forward(down, STEP, STEP * .9)))
# the free hand hangs in front of the hip and turns with the body, so that the wrist stays straight
def hand(yaw): a = math.radians(yaw); return (.42 * math.cos(a) + .05 * math.sin(a), .85, -.42 * math.sin(a) + .05 * math.cos(a))
# water: side-on, a long arm, the hilt near the shoulder, and the point draws small circles
W = ((-.02, .2, -20, 0, 0), (.06, -.2, 60, 0, 0))
water = pos(*W, hips=(0, -.08, 0), yaw=38, tw=8, ln=2, grip=(-.21, 1.08, .42), blade=(.15, .8, .58), free=hand(38))
def circle(a): return dict(water, hips=(.008 * math.sin(a / 2), -.08 - .008 * math.sin(a), 0), tw=8 - 2.5 * math.sin(a / 2), ln=2 + 1.5 * math.sin(a), free=(water['free'][0] + .03 * math.cos(a / 2), water['free'][1] + .03 * math.sin(a), water['free'][2]), blade=(.15 + .07 * math.cos(a), .8 + .05 * math.sin(a), .58 - .06 * math.sin(a)))
# the parry: the blade lies across, on the way of the blow, and the body turns with it
block = pos(*W, hips=(-.03, -.11, -.08), yaw=24, tw=-16, ln=7, grip=(-.32, 1.08, .5), blade=(.9, .38, .2), free=(.54, 1.08, -.16))
give = dict(block, hips=(-.04, -.15, -.17), tw=-22, ln=-8, grip=(-.33, 1.08, .46), free=(.62, 1.18, -.26))
brace = dict(block, hips=(-.035, -.13, -.11), tw=-18, ln=9)  # it sinks against the blow
recover = dict(block, hips=(-.03, -.12, -.1), tw=-8, ln=0, free=(.5, 1.02, -.16))
over = pos(*W, hips=(-.015, -.095, -.04), yaw=34, tw=17, ln=-5, grip=(-.26, 1.1, .5), blade=(.5, .82, .28), free=hand(31))  # on the way the point goes over the top

def frames(keys, name):  # every frame of a movement: the bones and the sword
    n, at, shapes = once(keys, name); out = []
    for f in range(n):
        pose(between(keys, f), shapes[f], at(f))
        s = g['sword']; reach = max(-(s.matrix_world @ v.co).y for v in s.data.vertices)  # how far to the front the sword goes
        out.append(dict(bones={b.name: b.matrix_basis.copy() for b in rig.pose.bones}, sword=s.matrix_world.copy(), blade=blade()[:2], reach=reach, crossed=g['crossings']()))
    return out

# the water stands before the blow, turns into the parry, holds it and stands again. hit: the frame of the blow
def parry(hit):
    wait = tuple((f, circle(f / 12 * math.pi / 2)) for f in range(0, TOP, 6))
    return wait + ((TOP, water), (TOP + 4, over), (hit - 6, block), (hit, brace), (hit + 4, give), (hit + 16, recover), (hit + 30, over), (hit + 46, water), (hit + 52, water))

# the surge of water grows in front of the sword that parries, so the cut stops there
sword = take(*SWORDS['parry']); wall = DISTANCE - max(x['reach'] for x in frames(parry(57), 'parry')[57 - 5:57 + 17]) - .05
sword = take(*SWORDS['attack'])
def reached(f):
    pose(between(CUT, f)); a, b, _ = blade(); return a, b
hit = next(f for f in range(TOP + 1, 64) if -reached(f)[1].y >= wall)
a, b = reached(hit); p = a.lerp(b, max(0, min(1, (wall + a.y) / (a.y - b.y))))
# the cut stops at the shield: it springs back, and the knight holds there before it stands again
done = lambda s: dict(forward(s, STEP), hips=(s['hips'][0], s['hips'][1], s['hips'][2] + STEP))
gather = dict(forward(fire, STEP), hips=(-.02, -.13, .03 + STEP), tw=4, ln=16, grip=(-.46, 1.12, .34 + STEP))  # it draws the sword back
back = forward(dict(fire, grip=(-.42, .95, .26)), STEP)  # the wait again, with the sword clear of the right arm
STOPPED = tuple(k for k in CUT if k[0] < hit) + ((hit, plain(CUT, hit)), (hit + 7, plain(CUT, hit - 2)), (hit + 22, gather), (hit + 38, back), (hit + 52, back))
PARRY = parry(hit)
times = dict(distance=DISTANCE, hit=hit / 24, ready=(hit - 6) / 24, end=(hit + 52) / 24, point=[p.x, p.z, wall - .12], swords={})
for who, keys in (('attack', STOPPED), ('parry', PARRY)):
    PHASE = 0 if who == 'attack' else 2.1
    sword = take(*SWORDS[who]); times['swords'][who] = dict(grip=SWORDS[who][1], top=blade()[2])
    got = frames(keys, who)
    print('CHECK', who, {f: x['crossed'] for f, x in enumerate(got) if any(x['crossed'].values())} or 'no crossings')
    # keys are written after all poses, so that a written key cannot move the next pose
    rig.animation_data_clear(); sword.animation_data_clear(); sword.rotation_mode = 'QUATERNION'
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
