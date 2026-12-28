"""PROTOTYPE, throwaway. Brangelnar as it is in the Mirage: as it was lost, with the wear of 1,200 years.

Run `python3 brangelnar.py` in this folder; it writes brangelnar.html.
"""
import math
import pathlib

from draw import INK, PAPER, PERSON_X, TOP, BOTTOM, HALF, band, circle, line, person, ring, shape
from famous import RED, brangelnar_falchion, brangelnar_hook, brangelnar_sabre, core, fire_blade
from parts import lick

ASTREL, SANC, MOLTREN = "#e6e8e3", "#a8432f", "#35507a"  # pale metal, red Venross, dark blue Moltren
LEATHER, POLSIER = "#5d4434", "#8d8983"


def both(make):
    return "".join(make(s) for s in (-1, 1))


def metal(body):
    """Venross and Moltren lose their shine with time."""
    return f'<g filter="url(#tarnish)">{body}</g>'


def stained(body):
    return f'<g filter="url(#stain)">{body}</g>'


def flame(x, pts, width, fill):
    """A flame along a line, mirrored for x = -1."""
    return lick([(x * a, b) for a, b in pts], width, fill)


def inlay(x, y, r, fill=SANC):
    return circle(x, y, r, fill, 2.5) + circle(x - r * 0.3, y + r * 0.3, r * 0.25, "#ffffff", 0)


def socket(x, y, r):
    """An inlay that fell out."""
    return circle(x, y, r, "#2b231c", 3) + line([(x - r, y - r), (x - r * 1.9, y - r * 1.6)], 1.5)


def wrapped(end, width=34):
    """A leather grip with Polsier wire across it, two Astrel rings and a loose end of wire."""
    w = width / 2
    top = -34
    s = shape([(-w, top, "c"), (w, top, "c"), (w * 0.85, end, "c"), (-w * 0.85, end, "c")], LEATHER, 4)
    step = (top - end) / 9
    for i in range(9):
        y = top - i * step
        for a in (-1, 1):
            s += line([(a * w * 0.9, y - 3), (-a * w * 0.9, y - step + 3)], 3.4, POLSIER)
    for y in (top - 4, (top + end) / 2, end + 6):
        s += shape([(-w - 4, y + 7, "c"), (w + 4, y + 7, "c"), (w + 4, y - 7, "c"), (-w - 4, y - 7, "c")], ASTREL, 3)
    s += line([(w * 0.8, end + 70), (w + 18, end + 52), (w + 12, end + 26), (w + 22, end + 14)], 2.6, POLSIER)
    return s


def scratches(marks):
    return "".join(line([(x, y), (x + dx, y + dy)], 1.3, INK, 0.55) for x, y, dx, dy in marks)


SCRATCHES = [(-8, 300, 16, 34), (6, 420, -14, 22), (-12, 610, 22, 12), (10, 760, 26, 46), (30, 960, -18, 30), (0, 520, 12, -6), (50, 1040, 30, 8)]


def falchion_blade():
    mid = [(-4, 30), (-6, 600), (0, 1000), (-44, 1270)]
    s = fire_blade([(30, 25), (34, 300), (48, 620), (92, 900), (126, 1080), (96, 1180), (20, 1250, "c"), (-44, 1270, "c")],
                   [(-34, 25), (-36, 300), (-40, 620), (-44, 900), (-46, 1100), (-46, 1200)], mid)
    return stained(s + line([(-24, 40), (-28, 600), (-32, 1200)], 3) + scratches(SCRATCHES))


def sabre_blade():
    mid = [(0, 30), (8, 600), (50, 940), (60, 1150), (-40, 1330)]
    s = fire_blade([(30, 25), (36, 300), (58, 640), (112, 940), (138, 1090), (120, 1190), (60, 1270), (-40, 1330, "c")],
                   [(-32, 25), (-30, 300), (-24, 640), (-6, 940), (6, 1090), (2, 1190), (-12, 1260)], mid)
    return stained(s + line([(-20, 40), (-14, 600), (10, 960), (16, 1100), (-30, 1300)], 3) + scratches(SCRATCHES))


def hook_blade():
    s = fire_blade([(34, 25), (38, 300), (56, 620), (104, 900), (130, 1010), (112, 1110), (40, 1190, "c")],
                   [(-38, 25), (-40, 400), (-44, 820), (-46, 960, "c"), (-112, 1010, "c"), (-62, 1040, "c"), (-48, 1120)],
                   [(-4, 30), (-6, 500), (0, 900), (40, 1190)])
    return stained(s + line([(-28, 40), (-30, 500), (-32, 940)], 3) + scratches(SCRATCHES))


def sleeve(height):
    """A pale plate that holds the root of the blade, with flames cut into it."""
    s = shape([(-36, 10, "c"), (36, 10, "c"), (32, height * 0.6, "c"), (0, height, "c"), (-32, height * 0.6, "c")], ASTREL, 3.5)
    for x in (-1, 1):
        s += line([(x * 26, 26), (x * 8, height * 0.34), (x * 22, height * 0.52), (x * 6, height * 0.76)], 2.2)
    return s + line([(0, 34), (6, height * 0.4), (-4, height * 0.62), (0, height * 0.86)], 2.2)


# ---------- the three hilts ----------
def crown():
    """Three flames on each side, red over pale, and a whole Moltren disc with eight points as the pommel."""
    s = falchion_blade() + sleeve(150) + wrapped(-318)
    red = both(lambda x: flame(x, [(10, -4), (52, -28), (104, -22), (146, 4), (160, 48), (148, 92), (162, 128)], 54, SANC)
               + flame(x, [(20, 14), (58, 34), (92, 28), (112, 48), (110, 82), (122, 108)], 34, SANC)
               + flame(x, [(40, -22), (84, -44), (122, -46), (156, -62), (182, -54)], 28, SANC))
    pale = both(lambda x: flame(x, [(14, -4), (54, -20), (100, -14), (134, 8), (146, 44), (138, 76)], 22, ASTREL))
    s += metal(red) + pale
    s += both(lambda x: inlay(x * 84, -22, 9, MOLTREN)) + inlay(-124, -4, 8, MOLTREN) + socket(124, -4, 8)
    s += "".join(lick([(0, 0), (40 * math.cos(a), 40 * math.sin(a)), (58 * math.cos(a + 0.22), 58 * math.sin(a + 0.22))], 20, ASTREL)
                 for a in (math.radians(20 + i * 45) for i in range(8)))
    s += circle(0, 0, 36, ASTREL) + core(RED, r=22)
    star = []
    for i in range(16):
        a = math.radians(90 + i * 22.5)
        r = 58 if i % 2 == 0 else 40
        star.append((r * math.cos(a), -388 + r * math.sin(a), "c"))
    s += metal(shape(star, MOLTREN, 4)) + circle(0, -388, 17, PAPER)
    s += both(lambda x: flame(x, [(8, -314), (34, -326), (46, -350), (40, -376)], 18, ASTREL))
    return s


def cage():
    """Flames that twist around the hand, pale and red, and a closed bud as the pommel."""
    s = sabre_blade() + sleeve(120) + wrapped(-312)

    def twist(points, amp, fill, phase):
        out, run = [], 0.0
        for (x, y), (x1, y1) in zip(points, points[1:]):
            d = math.hypot(x1 - x, y1 - y) or 1
            off = amp * math.sin(run / 17 + phase)
            out.append((x - (y1 - y) / d * off, y + (x1 - x) / d * off))
            run += d
        return band(out, 11, fill)

    spine = [(20, -6), (70, -14), (112, -46), (126, -104), (122, -170), (100, -236), (70, -292), (28, -334), (6, -340)]
    dense = [(a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8) for a, b in zip(spine, spine[1:]) for k in range(8)]
    s += metal(twist(dense, 12, SANC, math.pi)) + twist(dense, 12, ASTREL, 0)
    s += metal(flame(1, [(96, -40), (138, -44), (162, -74), (158, -108), (176, -128)], 24, SANC)
               + flame(1, [(122, -150), (148, -176), (146, -212), (164, -236)], 22, SANC)
               + flame(1, [(90, -254), (116, -282), (110, -318), (128, -340)], 20, SANC))
    s += metal(flame(-1, [(10, -2), (58, 2), (100, 26), (114, 70), (102, 108), (118, 146)], 46, SANC)
               + flame(-1, [(54, -4), (98, -26), (140, -20), (166, 6), (160, 40)], 30, SANC))
    s += flame(-1, [(14, -2), (58, 6), (94, 28), (104, 64), (96, 90)], 18, ASTREL) + flame(1, [(20, 10), (50, 30), (54, 62), (70, 86)], 30, ASTREL)
    s += inlay(126, -104, 10) + socket(100, -236, 9) + inlay(-70, 10, 9, MOLTREN)
    s += circle(0, 0, 36, ASTREL) + ring(0, 0, 30, 30, 4, fill=SANC) + core(RED, r=21)
    for x, w, fill in ((-1, 34, SANC), (1, 34, SANC), (0, 38, ASTREL)):
        petal = lick([(x * 4, -316), (x * 34, -350), (x * 36, -386), (x * 18, -414), (0, -446)], w, fill)
        s += metal(petal) if fill == SANC else petal
    return s + inlay(0, -336, 9, MOLTREN)


def wings():
    """A wide wing of flames on each side, with Moltren rivets, and an open ring of flames as the pommel."""
    s = hook_blade() + sleeve(170) + wrapped(-314, 38)
    feathers = both(lambda x: "".join(flame(x, [(bx, -10), (bx + 18, 22 + h * 0.2), (bx + 14, 30 + h * 0.6), (bx + 34, 30 + h)], w, SANC)
                                      for bx, h, w in ((30, 30, 32), (68, 52, 34), (106, 74, 34), (142, 98, 32))))
    s += metal(feathers)
    s += both(lambda x: flame(x, [(8, -8), (60, -20), (112, -14), (160, -4), (196, 22), (214, 60)], 42, ASTREL))
    s += metal(both(lambda x: flame(x, [(24, -24), (70, -46), (118, -40), (146, -54), (176, -46)], 24, SANC)))
    s += both(lambda x: inlay(x * 56, -18, 8, MOLTREN) + inlay(x * 104, -16, 8, MOLTREN))
    s += inlay(-150, -2, 8, MOLTREN) + socket(150, -2, 8)
    s += shape([(0, 58, "c"), (42, 0, "c"), (0, -54, "c"), (-42, 0, "c")], ASTREL, 4) + core(RED, r=23)
    s += metal(both(lambda x: flame(x, [(6, -316), (40, -336), (54, -372), (40, -408), (8, -424), (-8, -446)], 30, SANC)))
    return s + circle(0, -376, 22, ASTREL) + inlay(0, -376, 11, MOLTREN)


DESIGNS = [
    ("Disc", crown, "The falchion blade. Red flames over pale ones. The pommel is a whole Moltren disc.",
     "the flames are clear from far away.", "a coin as a pommel is a new idea for the world."),
    ("Twist", cage, "The sabre blade. A red and a pale bar twist around the hand.",
     "it is the most intricate, and it protects the hand.", "the hilt is harder to read from far away."),
    ("Wings", wings, "The hook blade. A wide wing of flames on each side.",
     "it has the biggest outline.", "the wide guard looks heavy."),
]

FILTERS = """<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<filter id="tarnish" x="-5%" y="-5%" width="110%" height="110%">
<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" result="n"/>
<feColorMatrix in="n" values="0 0 0 0 0.17  0 0 0 0 0.16  0 0 0 0 0.12  3.2 0 0 0 -1.55" result="t"/>
<feComposite in="t" in2="SourceAlpha" operator="in" result="p"/>
<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="p"/></feMerge>
</filter>
<filter id="stain" x="-5%" y="-5%" width="110%" height="110%">
<feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="9" result="n"/>
<feColorMatrix in="n" values="0 0 0 0 0.35  0 0 0 0 0.24  0 0 0 0 0.12  3 0 0 0 -1.45" result="t"/>
<feComposite in="t" in2="SourceAlpha" operator="in" result="p"/>
<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="p"/></feMerge>
</filter>
</defs></svg>"""


def svg(box, body, cls, label):
    return f'<svg viewBox="{box}" class="{cls}" role="img" aria-label="{label}">{body}</svg>'


def page():
    cards = ""
    for i, (title, make, text, pro, con) in enumerate(DESIGNS, 1):
        art = make()
        whole = svg(f"{PERSON_X - 240} {-TOP} {HALF - PERSON_X + 250} {TOP - BOTTOM}", person() + f'<g id="b{i}">{art}</g>', "whole", f"Brangelnar {i} beside a person")
        near = svg("-230 -240 460 710", f'<use href="#b{i}"/>', "near", f"The hilt of Brangelnar {i}")
        cards += f'<figure><div class="pair">{whole}{near}</div><figcaption><b>Brangelnar {i} · {title}</b><span>{text}</span><span>Pro: {pro}</span><span>Con: {con}</span></figcaption></figure>'
    return TEMPLATE.replace("{filters}", FILTERS).replace("{cards}", cards)


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Brangelnar, the lost sword</title>
<meta name="claude:search" content="Line drawings of three ideas for Brangelnar, the lost fire sword of the fantasy world Ordaren, each with a large view of its rich and worn hilt beside a person for scale.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  /* a sheet of drawings on paper: three ideas in a row, the hilt large */
  :root { --paper: """ + PAPER + """; --ink: """ + INK + """; --dim: #6b6152; --rule: #c9bc9e; --font: "Iowan Old Style", Palatino, Georgia, serif; color-scheme: light; }
  body { margin: 0; padding: 20px 16px 40px; background: var(--paper); color: var(--ink); font: 15px/1.45 var(--font); }
  main { max-width: 1500px; margin: 0 auto; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  p { margin: 0 0 12px; color: var(--dim); max-width: 75ch; }
  .row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
  figure { margin: 0; }
  .pair { display: grid; grid-template-columns: 1.1fr 1.9fr; align-items: end; gap: 6px; }
  svg { width: 100%; height: auto; display: block; }
  .near { border: 1px solid var(--rule); border-radius: 6px; align-self: center; }
  figcaption b { display: block; margin-top: 8px; }
  figcaption span { color: var(--dim); display: block; }
  @media (max-width: 1000px) { .row { grid-template-columns: minmax(0, 1fr); } figure { max-width: 560px; } }
</style>
</head>
<body>
{filters}
<main>
<h1>Brangelnar</h1>
<p>The sword of Nagaro, fire. The last Sorenai knight took it home about 1,200 years ago, and the Mirage ate them both. Its hilt is as it was then. Pale Astrel never rusts. Red Venross and blue Moltren are dull and spotted, one inlay is gone, and the wire of the grip is loose.</p>
<div class="row">{cards}</div>
</main>
</body>
</html>
"""

if __name__ == "__main__":
    pathlib.Path(__file__).with_name("brangelnar.html").write_text(page())
