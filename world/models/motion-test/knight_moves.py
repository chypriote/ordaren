# Stand, walk, cut and parry of the rigged knight, or with FIGURE=ondavan of the Ondavan, written as code. Checks every frame for crossings and draws it.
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
    c, b, w = math.cos(2 * math.pi * t), math.cos(4 * math.pi * t), math.sin(2 * math.pi * t)
    lag = math.cos(2 * math.pi * (t - .06))  # the arms come a little after the hips
    return dict(base, carry=True, hips=(-.032 * w, -.052 - .02 * b, .008 * b), hy=8 * c, roll=5 * w, tw=-11 * lag, croll=-4 * w, ln=5.5 + 2.5 * math.cos(4 * math.pi * (t - .1)),
                R=foot(0, t % 1), L=foot(0, (t + .5) % 1), grip=(-.44, .8 - .014 * b, .04 - .09 * lag), free=(.43 + .01 * w, .86 + .035 * lag - .012 * b, .05 + .19 * lag))
def stand(t):  # t: 0 to 1, one breath
    a, b = math.sin(2 * math.pi * t), math.sin(2 * math.pi * t - 1.2)
    # the weight rests on the right leg, the left foot is a little forward, and the shoulders answer the hips
    return dict(base, carry=True, hips=(-.038 - .008 * b, -.02 + .004 * a, 0), hy=5, roll=4 + .8 * b, tw=-6 + 1.5 * b, croll=-4 - .8 * b, ln=1.5 - 1.6 * a, look=7 * b,
                R=(0, -.02, -8, 0, 0), L=(.035, .09, 18, 0, 0), grip=(-.43, .79 + .012 * a, .08 + .008 * b), free=(.43, .85 + .012 * a, .06 + .01 * b))
MOVES = (('stand', stand, 48), ('walk', walk, 28))

# ---------- cut and parry: a few poses each, from a guard and back to it, with both feet planted
guard = dict(base, hips=(-.02, -.07, 0), yaw=-8, tw=-8, ln=4, R=(-.05, -.13, -32, 0, 0), L=(.04, .15, 4, 0, 0), grip=(-.34, 1.02, .34), blade=(.12, .62, .78), free=(.34, 1.0, .24))
def key(**k): return dict(guard, **k)
CUT = ((0, guard),  # a slow wind-up, a short wait, then a fast strike with the whole body
       (7, key(hips=(-.04, -.08, -.04), grip=(-.44, 1.32, .2), blade=(-.15, .98, .05), free=(.34, 1.1, .34), tw=-18, ln=0)),
       (15, key(hips=(-.06, -.085, -.09), yaw=-12, tw=-25, ln=-6, grip=(-.48, 1.52, .06), blade=(-.15, .68, -.72), free=(.34, 1.14, .36))),
       (19, key(hips=(-.06, -.09, -.1), yaw=-12, tw=-27, ln=-7, grip=(-.48, 1.53, .04), blade=(-.15, .62, -.77), free=(.34, 1.14, .36))),
       (22, key(hips=(-.01, -.1, .06), yaw=-8, tw=-4, ln=9, grip=(-.43, 1.31, .49), blade=(0, .92, .38), free=(.4, 1.08, .28))),
       (25, key(hips=(.03, -.16, .16), yaw=-4, tw=20, ln=24, grip=(-.3, .82, .48), blade=(0, .0, 1), free=(.43, 1.01, .16))),
       (28, key(hips=(.03, -.17, .16), yaw=-4, tw=24, ln=26, grip=(-.3, .74, .4), blade=(0, -.22, .98), free=(.44, .98, .12))),
       (34, key(hips=(.025, -.155, .15), yaw=-5, tw=21, ln=23, grip=(-.3, .77, .41), blade=(0, -.16, .99), free=(.44, .99, .13))),
       (50, guard))
PARRY = ((0, guard),
         (5, key(hips=(-.02, -.08, -.01), tw=-12, grip=(-.3, 1.2, .42), blade=(.55, .8, .22), free=(.36, 1.02, .22))),
         (9, key(hips=(-.02, -.085, -.02), tw=-4, ln=3, grip=(-.22, 1.3, .44), blade=(.8, .56, .2), free=(.4, 1.04, .18))),
         (12, key(hips=(-.04, -.11, -.08), tw=-12, ln=-2, grip=(-.25, 1.25, .34), blade=(.74, .66, .14), free=(.42, 1.06, .16))),
         (19, key(hips=(-.03, -.09, -.05), tw=-10, ln=1, grip=(-.24, 1.26, .38), blade=(.76, .62, .18), free=(.4, 1.04, .18))),
         (34, guard))
def between(keys, f):  # a smooth curve through the poses: it stops where two poses are the same
    times = [t for t, _ in keys]; i = max(0, min(len(keys) - 2, sum(t <= f for t in times) - 1)); t0, t1 = times[i], times[i + 1]; u = clamp((f - t0) / (t1 - t0))
    def mix(get):
        p0, p1 = get(i), get(i + 1)
        def slope(j):
            if j <= 0 or j >= len(keys) - 1: return 0
            a, b, c = get(j - 1), get(j), get(j + 1)
            return 0 if (b - a) * (c - b) <= 0 else (c - a) / (times[j + 1] - times[j - 1])
        m0, m1, h = slope(i) * (t1 - t0), slope(i + 1) * (t1 - t0), u
        return p0 * (2*h**3 - 3*h**2 + 1) + m0 * (h**3 - 2*h**2 + h) + p1 * (-2*h**3 + 3*h**2) + m1 * (h**3 - h**2)
    out = {}
    for name, v in keys[0][1].items():
        if isinstance(v, tuple): out[name] = tuple(mix(lambda j: keys[j][1][name][n]) for n in range(len(v)))
        elif isinstance(v, (int, float)): out[name] = mix(lambda j: keys[j][1][name])
    return out
ONCE = (('cut', CUT), ('parry', PARRY))

def evaluated_plate(k): return joined([evaluated(o) for o in meshes if o.vertex_groups[0].name == 'shoulder' + k])
def crossings():
    if PERSON: return person_crossings()
    named = lambda *starts: [o for o in meshes if o.name.startswith(starts)]
    of = lambda objs: joined([evaluated(o) for o in objs])
    cloth = of(named('Front cloth'))
    out = {}
    out['arm-plate'] = sum(len(arm_of(k)[0].overlap(of([o for o in meshes if o.vertex_groups[0].name == 'shoulder' + k]))) for k in 'RL')
    if not cloth.overlap(of(named('Metal band 3', 'Belt plate', 'Vest', 'Hips'))): out['cloth-off-belt'] = 1
    out['cloth-legs'] = len(cloth.overlap(of(named('Rush tier', 'Knee', 'Leg', 'Ankle'))))
    points, polys = evaluated(sword); blade = tree([sword.matrix_world @ v for v in points], polys); out['sword'] = len(blade.overlap(of([o for o in meshes if not o.name.startswith(('Hand', 'Finger', 'Thumb', 'Gauntlet'))])))
    out['arm-body'] = sum(len(of([o for o in named('Gauntlet', 'Elbow', 'Hand') if side(o) == k]).overlap(of(named('Vest', 'Helmet', 'Rush tier', 'Bevor')))) for k in 'RL')
    out['hand-skirt'] = len(of(named('Hand', 'Finger', 'Thumb')).overlap(of(named('Rush tier', 'Front cloth'))))
    return out

def person_crossings():
    of = lambda objs: joined([evaluated(o) for o in objs])
    named = lambda *starts: [o for o in meshes if o.name.startswith(starts)]
    points, polys = evaluated(sword); blade = tree([sword.matrix_world @ v for v in points], polys)
    out = {'sword': len(blade.overlap(of([o for o in meshes if not o.name.startswith(('Hand', 'Finger', 'Thumb'))])))}
    out['hand-body'] = len(of(named('Hand', 'Finger', 'Thumb')).overlap(of(named('Robe top', 'Robe skirt', 'Wrap', 'Head', 'Face', 'Hat'))))
    out['legs-robe'] = len(of(named('Leg', 'Cord')).overlap(of(named('Robe skirt'))))
    return out

def once(keys, name):  # a movement that is played once: how many frames, the shoulder plates and the front cloth of each
    n = keys[-1][0] + 1; ways = []; settings = []
    for t, s in keys:  # each shoulder plate goes smoothly from its setting in one pose to that in the next
        found = pose(between(keys, t)); settings.append((t, {k + str(j): float(found[k][1][j]) if PLATED else 0 for k in 'RL' for j in range(4)}))
    at = lambda f: {k: tuple(between(settings, f)[k + str(j)] for j in range(4)) for k in 'RL'}
    per = {}
    for k, x in SIDES if PLATED else ():  # one setting for the whole movement where one is free in every frame: then the plate is still
        def free(v):
            for f in range(n):
                pose(between(keys, f), fixed={'R': at(f)['R'], 'L': at(f)['L'], k: v})
                if arm_of(k)[0].overlap(evaluated_plate(k)): return False
            return True
        one = next((v for v in sorted({tuple(found_[k + str(j)] for j in range(4)) for _, found_ in settings} | {tuple(float(a) for a in pose(between(keys, f))[k][1]) for f in range(0, n, 2)}, key=sum) if free(v)), None)
        if one:
            for _, found_ in settings: found_.update({k + str(j): one[j] for j in range(4)})
        else:  # no one setting is free: follow the arm, but evenly, so that the plate does not shake
            raw = [[float(a) for a in pose(between(keys, f))[k][1]] for f in range(n)]
            raw = [[max(raw[max(0, min(n - 1, f + d))][j] for d in (-2, -1, 0, 1, 2)) if j == 2 else raw[f][j] for j in range(4)] for f in range(n)]  # the lift first takes the most of its neighbours, so that the even path does not drop below it
            for _ in range(1): raw = [[sum(raw[max(0, min(n - 1, f + d))][j] for d in (-2, -1, 0, 1, 2)) / 5 for j in range(4)] for f in range(n)]
            per[k] = raw
        print('PLATE', name, k, one)
    at = lambda f: {k: tuple(per[k][f]) if k in per else tuple(between(settings, f)[k + str(j)] for j in range(4)) for k in 'RL'}
    for f in range(n): s = between(keys, f); pose(s, fixed=at(f)); ways.append(legs(turn(s['yaw'] + s['tw'] * .15))[1])
    return n, at, hang(ways, 4, .04)

if __name__ == '__main__':
    OUT = sys.argv[sys.argv.index('--') + 1]; draw = '--check' not in sys.argv
    sc.render.resolution_x, sc.render.resolution_y = 440, 560; cam.data.ortho_scale = 2.15; sc.cycles.samples = 8
    def render(name, f):
        for i, deg in enumerate((0, 45, 90, 180)):
            a = math.radians(deg); cam.location = (math.sin(a) * 6, -math.cos(a) * 6, 1.05); cam.rotation_euler = (math.radians(90), 0, a)
            sc.render.filepath = os.path.join(OUT, f'{name}_{f:02d}_{i}.png'); bpy.ops.render.render(write_still=True)
    only = os.environ.get('ONLY', 'stand walk cut parry').split()
    for name, keys in ONCE:
        if name not in only: continue
        n, at, shapes = once(keys, name); worst = {}; last = None; jump = {}
        for f in range(n):
            pose(between(keys, f), shapes[f], at(f))
            for k2, v in crossings().items():
                if v: worst.setdefault(k2, []).append((f, v))
            now = {b: rig.pose.bones[b].matrix.to_quaternion() for b in ('uarmR', 'farmR', 'handR', 'shoulderR', 'shoulderL')}
            if last:
                for b in now: jump[b] = max(jump.get(b, 0), round(min(a := math.degrees(now[b].rotation_difference(last[b]).angle), 360 - a)))
            last = now
            if draw: render(name, f)
        print('CHECK', name, n, 'frames', {k: (len(v), v[:8]) for k, v in worst.items()} or 'no crossings')
        print('CHECK', name, 'largest turn in one frame', jump)
    for name, move, n in MOVES:
        if name not in only: continue
        worst = {}
        ways, seen = [], []
        for f in range(n):
            s = move(f / n); found = pose(s); ways.append(s['way']); seen.append({k: v[1] for k, v in found.items()})
        fixed = {}
        for k, x in SIDES if PLATED else ():  # one setting of each shoulder plate for the whole movement: the smallest one that is clear in every frame
            tries = sorted({(0, 0, 0, 0), *(v[k] for v in seen)}, key=lambda v: (v[0] + abs(v[1])) / 200 + (v[2] + v[3]) * 5)
            def crossed_at(v):
                total = 0
                for f in range(n):
                    pose(move(f / n), fixed={'R': v, 'L': v}); total += len(arm_of(k)[0].overlap(joined([evaluated(o) for o in meshes if o.vertex_groups[0].name == 'shoulder' + k])))
                    if total: break
                return total
            fixed[k] = next((v for v in tries if not crossed_at(v)), tries[-1])
        print('PLATES', name, fixed)
        shapes = hang(ways, 5, .3 if name == 'walk' else .04)
        for f in range(n):
            pose(move(f / n), shapes[f], fixed)
            for key, v in crossings().items():
                if v: worst.setdefault(key, []).append((f, v))
            if draw: render(name, f)
        print('CHECK', name, n, 'frames', {k: (len(v), v[:6]) for k, v in worst.items()} or 'no crossings')
