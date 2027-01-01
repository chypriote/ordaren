# Stand and walk of the rigged knight, written as code. Checks every frame for crossings and draws it.
# Run with Blender: blender -b -P knight_moves.py -- <folder for the frames>
import bpy, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
rig = os.path.join(HERE, 'rig_knight.py')
exec(compile(open(rig).read().split('# ---------- pictures')[0] + '# ----------' + open(rig).read().split('# ---------- pictures: each pose from four sides')[1].split('for name, s in POSES.items():')[0], rig, 'exec'))

def ease(a, b, u): u = clamp(u); return a + (b - a) * u * u * (3 - 2 * u)
def foot(x, p):  # one leg over a step: 60 % on the ground going back, 40 % in the air going forward
    if p < .6:
        z, up = .2 - .4 * p / .6, 0
        pitch = ease(-8, 0, p / .1) if p < .45 else ease(0, 20, (p - .45) / .15)
    else:
        u = (p - .6) / .4; z, up, pitch = ease(-.2, .2, u), .09 * math.sin(math.pi * u), ease(20, -8, u)
    return (x, z, 0, up + max(0, math.sin(math.radians(pitch))) * .16, pitch)
def walk(t):  # t: 0 to 1, two steps
    c, b = math.cos(2 * math.pi * t), math.cos(4 * math.pi * t)
    return dict(base, hips=(0, -.048 - .014 * b, 0), tw=-7 * c, ln=4, R=foot(0, t % 1), L=foot(0, (t + .5) % 1),
                grip=(-.43, .8 - .008 * b, .045 - .05 * c), free=(.42, .85 - .008 * b, .06 + .12 * c))
def stand(t):  # t: 0 to 1, one breath
    a = math.sin(2 * math.pi * t)
    return dict(base, hips=(0, -.012 + .005 * a, 0), ln=1 - .9 * a, grip=(-.43, .79 + .006 * a, .08), free=(.42, .85 + .006 * a, .05))
MOVES = (('stand', stand, 48), ('walk', walk, 28))

def crossings():
    named = lambda *starts: [o for o in meshes if o.name.startswith(starts)]
    of = lambda objs: joined([evaluated(o) for o in objs])
    cloth = of(named('Front cloth'))
    out = {}
    out['arm-plate'] = sum(len(arm_of(k)[0].overlap(of([o for o in meshes if o.vertex_groups[0].name == 'shoulder' + k]))) for k in 'RL')
    if not cloth.overlap(of(named('Metal band 3', 'Belt plate', 'Vest', 'Hips'))): out['cloth-off-belt'] = 1
    out['cloth-legs'] = len(cloth.overlap(of(named('Rush tier', 'Knee', 'Leg', 'Ankle'))))
    points, polys = evaluated(sword); blade = tree([sword.matrix_world @ v for v in points], polys); out['sword'] = len(blade.overlap(of([o for o in meshes if not o.name.startswith(('Hand', 'Finger', 'Thumb', 'Gauntlet'))])))
    out['hand-skirt'] = len(of(named('Hand', 'Finger', 'Thumb')).overlap(of(named('Rush tier', 'Front cloth'))))
    return out

if __name__ == '__main__':
    OUT = sys.argv[sys.argv.index('--') + 1]; draw = '--check' not in sys.argv
    sc.render.resolution_x, sc.render.resolution_y = 440, 560; cam.data.ortho_scale = 2.15; sc.cycles.samples = 8
    for name, move, n in MOVES:
        worst = {}
        ways = []
        for f in range(n):
            s = move(f / n); pose(s); ways.append(s['way'])
        shapes = hang(ways, 5, .3 if name == 'walk' else .04)
        for f in range(n):
            pose(move(f / n), shapes[f])
            for key, v in crossings().items():
                if v: worst.setdefault(key, []).append((f, v))
            if draw:
                for i, deg in enumerate((0, 45, 90, 180)):
                    a = math.radians(deg); cam.location = (math.sin(a) * 6, -math.cos(a) * 6, .95); cam.rotation_euler = (math.radians(90), 0, a)
                    sc.render.filepath = os.path.join(OUT, f'{name}_{f:02d}_{i}.png'); bpy.ops.render.render(write_still=True)
        print('CHECK', name, n, 'frames', {k: (len(v), v[:6]) for k, v in worst.items()} or 'no crossings')
