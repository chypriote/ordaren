# One picture of six stances side by side, so that Nico can judge them before they move: the five of the wiki, and water with the
# hilt at chest height as the exchange has it. Run: python3 picture.py   (needs pip install bpy pillow). Writes stances.jpg.
import bpy, math, os, sys, tempfile
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = tempfile.mkdtemp(); sys.argv = ['picture', '--', OUT]
moves = os.path.join(HERE, '../../motion-test/knight_moves.py')
exec(compile(open(moves).read(), moves, 'exec'), g := dict(__file__=moves, __name__='moves'))
pose, base, sc = g['pose'], g['base'], g['sc']

def take(school, grip):  # the first great sword of the school; grip: where the middle of the hand is, right under the crossguard
    bpy.data.objects.remove(g['sword'])
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, f'../../swords/glb/{school}-1.glb'))
    g['sword'] = (set(bpy.data.objects) - before).pop(); g['sword'].name = 'Sword'; g['GRIP'] = grip

def pos(R, L, **k): return dict(base, R=R, L=L, **k)  # the feet as (x, forward, turn, lift, pitch)
def hand(yaw): a = math.radians(yaw); return (.42 * math.cos(a) + .05 * math.sin(a), .85, -.42 * math.sin(a) + .05 * math.cos(a))  # the free hand hangs at the hip
W = ((-.02, .2, -20, 0, 0), (.06, -.2, 60, 0, 0))
water = dict(hips=(0, -.08, 0), yaw=38, tw=8, ln=2, free=hand(38))
STANCES = (  # label, sword, hand on the sword, pose
    ('Metal', 'metal', .13, pos((.05, -.08, -20, 0, 0), (-.05, .12, 0, 0, 0), hips=(0, -.03, 0), yaw=16, tw=6, ln=0, grip=(-.06, 1.14, .36), blade=(.07, .2, .98), free=(.34, .9, -.1))),
    ('Water (wiki)', 'water', .19, pos(*W, **water, grip=(-.4, 1.3, .4), blade=(.3, .45, .84))),
    ('Wood', 'wood', .24, pos((-.02, -.2, -32, 0, 0), (.03, .25, 6, 0, 0), hips=(0, -.02, .02), yaw=-14, tw=-14, ln=-2, grip=(-.42, 1.48, .06), blade=(-.15, .72, -.68), free=(.2, 1.28, .52))),
    ('Fire', 'fire', .29, pos((-.05, -.18, -32, 0, 0), (.04, .22, 4, 0, 0), hips=(-.02, -.11, .03), yaw=-8, tw=-8, ln=11, grip=(-.34, .93, .22), blade=(.08, .62, .78), free=(.38, 1.0, .24))),
    ('Earth', 'earth', .29, pos((-.16, -.03, -22, 0, 0), (.16, .05, 22, 0, 0), hips=(0, -.19, -.02), yaw=0, tw=0, ln=12, grip=(-.12, .96, .5), blade=(.05, -.6, .8), free=(.3, .95, .4))),
    ('Water, chest (new)', 'water', .19, pos(*W, **water, grip=(-.21, 1.08, .42), blade=(.15, .8, .58))),
)

for o in [o for o in sc.objects if o.type in ('CAMERA', 'LIGHT')]: bpy.data.objects.remove(o)
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True; bg = world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.75, .73, .7, 1); bg.inputs[1].default_value = .65
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (math.radians(50), 0, math.radians(-30)); sc.collection.objects.link(sun)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 3.7
W_, H = 500, 580
sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = True; sc.render.resolution_x = W_; sc.render.resolution_y = H; sc.view_settings.view_transform = 'Standard'
VIEWS = (('from the front right', -40), ('from the right side', -90))  # the enemy is to the front
sheet = Image.new('RGB', (W_ * len(STANCES), 44 + H * len(VIEWS)), (24, 30, 32)); draw = ImageDraw.Draw(sheet); font = ImageFont.load_default(26); small = ImageFont.load_default(18)
for n, (label, school, grip, p) in enumerate(STANCES):
    take(school, grip); crossed = {k: v for k, v in (pose(p), g['crossings']())[1].items() if v}
    s = g['sword']; tip = s.matrix_world @ Vector((0, 0, max(v.co.z for v in s.data.vertices))); hilt = s.matrix_world @ Vector((0, 0, grip))
    wanted = Vector((p['blade'][0], -p['blade'][2], p['blade'][1]))
    print('STANCE', label, '| crossings', crossed or 'none', '| blade turned by the wrist limit %.0f deg' % math.degrees(wanted.angle(tip - hilt)), '| hilt %.2f m, point %.2f m' % (hilt.z, tip.z))
    draw.text((W_ * n + 12, 8), label, fill=(240, 236, 220), font=font)
    for row, (view, deg) in enumerate(VIEWS):
        a = math.radians(deg); cam.location = (math.sin(a) * 6, -math.cos(a) * 6 - .4, 1.35); cam.rotation_euler = (math.radians(90), 0, a)
        sc.render.filepath = os.path.join(OUT, f'{n}_{row}.png'); bpy.ops.render.render(write_still=True)
        sheet.paste(Image.open(sc.render.filepath).convert('RGB'), (W_ * n, 44 + H * row))
        if not n: draw.text((10, 44 + H * row + 8), view, fill=(30, 30, 30), font=small)
    if n: draw.line((W_ * n, 0, W_ * n, sheet.height), fill=(90, 90, 90), width=2)
sheet.save(os.path.join(HERE, 'stances.jpg'), quality=88)
