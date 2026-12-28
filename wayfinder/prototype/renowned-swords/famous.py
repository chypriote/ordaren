"""PROTOTYPE, throwaway. Three 2D ideas for each of the five swords of the Cindeval.

Run `python3 famous.py` in this folder; it writes famous.html. draw.py and parts.py are the drawing
helpers of the school swords, unchanged.
"""
import math
import pathlib

from draw import (FITTING, FITTING_DARK, INK, LEATHER, PAPER, PERSON_X, TOP, BOTTOM, HALF,
                  band, blade, circle, grip, leaf, line, mirror, person, shape)
from parts import bolts, engraved, flames, flowing, lick, strata, veins

DEAD = "#8b877c"


def core(colour, x=0, y=0, r=21):
    """The stone in the hilt. A dead one is grey and has no light in it."""
    outer = [(x, y + r * 1.25, "c"), (x + r, y, "c"), (x, y - r * 1.25, "c"), (x - r, y, "c")]
    inner = [(x, y + r * 0.6, "c"), (x + r * 0.48, y, "c"), (x, y - r * 0.6, "c"), (x - r * 0.48, y, "c")]
    light = "" if colour == DEAD else shape(inner, "#ffffff", 2, extra='fill-opacity=".6"')
    return shape(outer, colour, 4) + light + "".join(line([a[:2], b[:2]], 2) for a, b in zip(outer, inner))


def both(make):
    return "".join(make(s) for s in (-1, 1))


def poly(points, fill=FITTING):
    return shape([(*p, "c") for p in points], fill, 4)


def disc(y, r, hub=True):
    return circle(0, y, r) + (circle(0, y, r * 0.42, FITTING_DARK) if hub else "")


# ---------- Argorsev: wood, a leaf ----------
def argorsev_bay():
    s = engraved("wood", [(24, 25), (30, 200), (64, 480), (82, 700), (72, 900), (40, 1080), (0, 1200, "c")])
    s += grip(290)
    s += both(lambda x: band([(0, -12), (x * 55, -10), (x * 110, 2), (x * 138, 30), (x * 128, 52)], 30, taper=0.55))
    return s + circle(0, 0, 34) + core(DEAD) + circle(0, -340, 30)


def argorsev_willow():
    right = [(18, 25), (20, 220), (34, 500), (48, 760), (46, 960), (20, 1150), (-24, 1280), (-70, 1350, "c")]
    left = [(-18, 25), (-24, 220), (-26, 500), (-22, 760), (-30, 960), (-48, 1150), (-64, 1280)]
    s = blade(right, left, ridge=[(0, 30), (6, 450), (14, 750), (-10, 1100), (-70, 1350)], inner=0.35,
              marks=veins([(0, 30), (6, 450), (14, 750), (-10, 1100), (-70, 1350)], 1350))
    s += grip(300, width=30)
    s += band([(-120, 60), (-80, 4), (0, -12), (80, -4), (128, -46), (130, -140), (90, -230), (26, -300), (4, -330)], 24, taper=0.3)
    s += leaf(-120, 60, 112, 58, 15) + circle(0, 0, 32) + core(DEAD)
    return s + leaf(0, -326, -90, 80, 26)


def argorsev_stalk():
    s = engraved("wood", [(17, 25), (16, 170), (38, 255), (98, 500), (108, 700), (80, 940), (34, 1110), (0, 1210, "c")])
    s += grip(300, width=28)
    s += leaf(12, -4, 26, 165, 36) + leaf(-12, -4, 154, 165, 36)
    s += circle(0, 0, 31) + core(DEAD, r=19)
    return s + circle(0, -348, 24) + leaf(0, -322, -90, 26, 17)


# ---------- Dongreval: water, narrow ----------
def dongreval_reed():
    s = engraved("water", [(20, 25), (18, 300), (16, 900), (12, 1180), (0, 1410, "c")], ridge=[(0, 30), (0, 700), (0, 1410)], inner=0)
    s += grip(295, width=28)
    s += band([(-150, 34), (-176, 6), (-150, -14), (-80, -4), (0, 0), (80, 4), (150, 14), (176, -6), (150, -34)], 18)
    s += circle(0, 0, 31) + core(DEAD, r=19)
    return s + poly([(0, -318), (28, -372), (14, -408), (-14, -408), (-28, -372)])


def dongreval_ripple():
    s = flowing(1400, lambda t: 16 * math.sin(t * math.tau * 1.5) * min(1, t * 4) * (1 - 0.5 * t), lambda t: 23 * (1 - 0.3 * t))
    s += grip(280, width=28)
    s += band([(-6, 0), (-70, 10), (-120, 40), (-124, 78), (-100, 90)], 15, taper=0.4)
    s += band([(6, 0), (84, -14), (120, -80), (112, -190), (70, -280), (16, -312)], 16)
    s += circle(0, 0, 31) + core(DEAD, r=19)
    return s + circle(0, -340, 28) + circle(0, -340, 12, FITTING_DARK)


def dongreval_ring():
    s = engraved("water", [(22, 25), (13, 180), (14, 700), (24, 1120), (30, 1220), (0, 1400, "c")], ridge=[(0, 30), (0, 700), (0, 1400)], inner=0)
    s += grip(300, width=28)
    s += band([(-190, -30), (-140, -4), (0, 6), (140, -4), (190, -30)], 17)
    for x in (-1, 1):
        s += poly([(x * 190, -12), (x * 208, -48), (x * 196, -68), (x * 178, -66), (x * 172, -46)])
    for side in (-1, 1):
        s += band([(side * 40, 4), (side * 56, 54), (side * 28, 92), (0, 100)], 10)
    s += circle(0, 0, 32) + core(DEAD, r=19)
    return s + disc(-352, 32)


# ---------- Maforlis: earth, wide with a square tip ----------
def maforlis_blade(half=92, tip=1110, flare=0):
    right = [(half - flare, 30), (half - flare - 4, 560), (half, tip - 40, "c"), (half - 24, tip - 8, "c"), (0, tip + 16, "c")]
    mid = [(0, 30), (0, tip * 0.5), (0, tip + 16)]
    return blade(right, ridge=mid, inner=0.3, marks=strata(mid, tip))


def flower(x, y, r, angle=90):
    """Five petals around a round heart."""
    s = ""
    for i in range(5):
        a = math.radians(angle + i * 72)
        s += leaf(x, y, angle + i * 72, r, r * 0.52, "#b98f55")
    return s + circle(x, y, r * 0.26, "#8f6a35", 3)


def maforlis_slab():
    s = maforlis_blade()
    s += grip(300, top=-50, width=46)
    s += poly(mirror([(0, -50), (150, -54), (172, -18), (150, 20), (96, 40), (0, 52)]))
    s += core(DEAD, r=26)
    return s + poly([(-44, -348), (44, -348), (68, -392), (50, -446), (-50, -446), (-68, -392)])


def maforlis_flowers():
    s = maforlis_blade()
    s += grip(300, top=-50, width=46)
    s += poly(mirror([(0, -44), (140, -44), (152, -4), (140, 30), (0, 46)]))
    for x in (-1, 1):
        s += flower(x * 162, -4, 52, 0 if x > 0 else 180)
        s += band([(x * 40, -2), (x * 70, 14), (x * 98, -12), (x * 124, 2)], 9, "#b98f55")
    s += core(DEAD, r=26)
    return s + flower(0, -402, 66, -90)


def maforlis_flare():
    s = maforlis_blade(half=128, tip=1000, flare=58)
    s += grip(330, top=-46, width=44)
    s += poly([(-118, -46), (118, -46), (132, 0), (104, 36), (-104, 36), (-132, 0)])
    s += line([(-96, -18, "c"), (-48, 12, "c"), (-40, -30, "c")], 3) + line([(52, 16, "c"), (60, -20, "c"), (100, -12, "c")], 3)
    s += core(DEAD, r=26)
    return s + circle(0, -428, 58) + circle(0, -428, 26, PAPER)


# ---------- Dardembra: metal, a needle point, alive ----------
VIOLET = "#8150d0"


def dardembra_blade(shoulder=False):
    right = [(29, 25), (27, 500), (20, 900), (12, 1130), (0, 1260, "c")]
    if shoulder:
        right = [(36, 25), (36, 150, "c"), (25, 180, "c"), (23, 700), (15, 1050), (0, 1260, "c")]
    mid = [(0, 30), (0, 700), (0, 1260)]
    return blade(right, ridge=mid, inner=0.45, marks=bolts(mid, 560))


def dardembra_cross():
    s = dardembra_blade() + grip(300, width=30)
    s += poly(mirror([(0, -16), (196, -11), (210, -2), (196, 8), (0, 18)]))
    return s + circle(0, 0, 31) + core(VIOLET, r=19) + disc(-354, 34)


def dardembra_bow():
    s = dardembra_blade() + grip(300, width=30)
    s += band([(-176, 24, "c"), (-130, 0, "c"), (132, 0, "c"), (132, -130, "c"), (44, -330, "c"), (8, -338, "c")], 17)
    s += circle(0, 0, 32) + core(VIOLET, r=19)
    return s + poly([(0, -326), (30, -346), (30, -374), (0, -394), (-30, -374), (-30, -346)])


def dardembra_collar():
    s = dardembra_blade(shoulder=True) + grip(310, width=30)
    s += poly([(-138, -12), (138, -12), (138, 14), (-138, 14)])
    for x in (-1, 1):
        s += poly([(x * 138, -20), (x * 186, -30), (x * 176, 2), (x * 188, 34), (x * 138, 22)])
    s += poly([(0, 46), (38, 0), (0, -44), (-38, 0)]) + core(VIOLET, r=19)
    return s + poly([(-20, -336), (20, -336), (36, -368), (20, -400), (-20, -400), (-36, -368)])


# ---------- Brangelnar: fire, broad at the front with a thick back, alive ----------
RED = "#d2421f"
BRONZE = "#b98548"


def fire_blade(right, left, mid, hooks=""):
    return blade(right, left, ridge=mid, inner=0.3, marks=flames(mid, right[-1][1])) + hooks


def brangelnar_falchion():
    s = fire_blade([(30, 25), (34, 300), (48, 620), (92, 900), (126, 1080), (96, 1180), (20, 1250, "c"), (-44, 1270, "c")],
                   [(-34, 25), (-36, 300), (-40, 620), (-44, 900), (-46, 1100), (-46, 1200)], [(-4, 30), (-6, 600), (0, 1000), (-44, 1270)])
    s += line([(-24, 40), (-28, 600), (-32, 1200)], 3)  # the thick back
    s += grip(300, width=36)
    s += both(lambda x: lick([(x * a, b) for a, b in ((8, -8), (50, -22), (96, -12), (130, 14), (142, 52), (134, 92))], 46, BRONZE))
    return s + circle(0, 0, 35) + core(RED, r=23) + circle(0, -340, 29)


def brangelnar_sabre():
    s = fire_blade([(30, 25), (36, 300), (58, 640), (112, 940), (138, 1090), (120, 1190), (60, 1270), (-40, 1330, "c")],
                   [(-32, 25), (-30, 300), (-24, 640), (-6, 940), (6, 1090), (2, 1190), (-12, 1260)], [(0, 30), (8, 600), (50, 940), (60, 1150), (-40, 1330)])
    s += line([(-20, 40), (-14, 600), (10, 960), (16, 1100), (-30, 1300)], 3)
    s += grip(300, width=34)
    s += band([(-130, 52), (-96, 6), (0, -4), (74, -16), (118, -70), (108, -190), (60, -290), (10, -322)], 20, BRONZE, taper=0.25)
    s += lick([(x, y) for x, y in ((-130, 52), (-148, 84), (-136, 112), (-150, 146))], 26, BRONZE)
    return s + circle(0, 0, 33) + core(RED, r=21) + lick([(0, -324), (10, -356), (-8, -386), (6, -424)], 44, BRONZE)


def brangelnar_hook():
    s = fire_blade([(34, 25), (38, 300), (56, 620), (104, 900), (130, 1010), (112, 1110), (40, 1190, "c")],
                   [(-38, 25), (-40, 400), (-44, 820), (-46, 960, "c"), (-112, 1010, "c"), (-62, 1040, "c"), (-48, 1120)],
                   [(-4, 30), (-6, 500), (0, 900), (40, 1190)])
    s += line([(-28, 40), (-30, 500), (-32, 940)], 3)
    s += grip(300, width=38)
    s += poly([(-130, -10), (-70, -22), (70, -22), (130, -10), (176, 66), (110, 24), (0, 30), (-110, 24), (-176, 66)], BRONZE)
    return s + circle(0, 0, 35) + core(RED, r=23) + poly([(-30, -322), (30, -322), (44, -366), (0, -404), (-44, -366)], BRONZE)


SWORDS = [
    ("Argorsev", "#2f9e55", "Wood, shaped like a leaf. Dead. Severast hides it.", [
        ("Bay leaf", argorsev_bay, "A broad, even leaf with two short roots.", "you read a leaf from far away.", "it is very plain."),
        ("Willow", argorsev_willow, "A long, bent leaf with one root around the hand.", "it looks old and fine.", "it is near the school blade Long leaf."),
        ("Stalk", argorsev_stalk, "A broad leaf on a thin stem, with two leaves as the guard.", "you cannot take it for a different sword.", "the stem looks weak.")]),
    ("Dongreval", "#2279c9", "Water, narrow. Dead. Luctarond hides it.", [
        ("Reed", dongreval_reed, "A straight, narrow blade with two small curls.", "the narrow shape shows the lie at once.", "it has the least ornament."),
        ("Ripple", dongreval_ripple, "A blade with a soft wave and a loop around the hand.", "it shows water clearly.", "a wave makes the blade look less narrow."),
        ("Drops", dongreval_ring, "A blade that widens near the point, with drops on the cross.", "it has a shape of its own.", "the wide end is less like a water sword.")]),
    ("Maforlis", "#dd9416", "Earth, wide with a square tip. Dead. Everybody can see it at Belisond.", [
        ("Slab", maforlis_slab, "The plain sword of a knight, with layers of rock in the blade.", "it agrees with the earth school.", "it does not show why people think of wood."),
        ("Flowers", maforlis_flowers, "Belisond added bronze flowers, because it thinks that the sword is wood (my proposal).", "it shows why people are wrong.", "it adds a new fact to the world."),
        ("Flare", maforlis_flare, "The blade is widest at the square end, with a ring pommel.", "it has the strongest outline.", "it looks like a cleaver.")]),
    ("Dardembra", VIOLET, "Metal, straight with a needle point. Alive. An Ambrast knight uses it and does not know its name.", [
        ("Cross", dardembra_cross, "A long plain cross with a little lightning at the root.", "nobody would think that it is special.", "it is the least special to look at."),
        ("Bow", dardembra_bow, "One angled bar goes around the hand.", "it is different from a common sword.", "a sword that people notice is harder to lose."),
        ("Points", dardembra_collar, "Square shoulders on the blade and two points on each side.", "it has the most character.", "it is busy for a sword that nobody notices.")]),
    ("Brangelnar", RED, "Fire, broad at the front with a thick back. Lost in the Mirage, maybe alive.", [
        ("Falchion", brangelnar_falchion, "One edge, a heavy front and two flames as the guard.", "it agrees with the fire school.", "it is the quietest of the three."),
        ("Sabre", brangelnar_sabre, "A long curve with a flame around the hand.", "it is the most graceful.", "it is near the school blade Sabre."),
        ("Hook", brangelnar_hook, "A hook on the thick back.", "the hook is easy to know again.", "a hook can catch the sword of the bearer in armor.")]),
]


def svg(box, body, cls, label):
    return f'<svg viewBox="{box}" class="{cls}" role="img" aria-label="{label}">{body}</svg>'


def page():
    rows = ""
    for name, colour, facts, designs in SWORDS:
        cards = ""
        for i, (title, make, text, pro, con) in enumerate(designs, 1):
            uid = f"{name}{i}"
            art = make()
            whole = svg(f"{PERSON_X - 240} {-TOP} {HALF - PERSON_X + 270} {TOP - BOTTOM}", person() + f'<g id="{uid}">{art}</g>', "whole", f"{name} {i} beside a person")
            near = svg("-230 -290 460 790", f'<use href="#{uid}"/>', "near", f"The hilt of {name} {i}")
            cards += f'<figure><div class="pair">{whole}{near}</div><figcaption><b>{name} {i} · {title}</b><span>{text}</span><span>Pro: {pro}</span><span>Con: {con}</span></figcaption></figure>'
        rows += f'<section><h2 style="--element:{colour}">{name}</h2><p>{facts}</p><div class="row">{cards}</div></section>'
    return TEMPLATE.replace("{rows}", rows)


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The five swords of the Cindeval</title>
<meta name="claude:search" content="Line drawings of three ideas for each of the five swords of the Cindeval in the fantasy world Ordaren: Argorsev, Dongreval, Maforlis, Dardembra and Brangelnar.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  /* a sheet of drawings on paper: one row for each sword, three ideas in a row */
  :root { --paper: """ + PAPER + """; --ink: """ + INK + """; --dim: #6b6152; --rule: #c9bc9e; --font: "Iowan Old Style", Palatino, Georgia, serif; color-scheme: light; }
  body { margin: 0; padding: 20px 16px 40px; background: var(--paper); color: var(--ink); font: 15px/1.45 var(--font); }
  main { max-width: 1400px; margin: 0 auto; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  p { margin: 0 0 8px; color: var(--dim); max-width: 70ch; }
  h2 { font-size: 20px; margin: 34px 0 4px; padding-bottom: 6px; border-bottom: 3px solid var(--element); }
  .row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  figure { margin: 0; }
  .pair { display: grid; grid-template-columns: 1.5fr 1fr; align-items: end; gap: 4px; }
  svg { width: 100%; height: auto; display: block; }
  .near { border: 1px solid var(--rule); border-radius: 6px; align-self: center; }
  figcaption b { display: block; margin-top: 6px; }
  figcaption span { color: var(--dim); display: block; }
  @media (max-width: 900px) { .row { grid-template-columns: minmax(0, 1fr); } figure { max-width: 480px; } }
</style>
</head>
<body>
<main>
<h1>The five swords of the Cindeval</h1>
<p>Three ideas for each sword, all at one scale. The person is 1.75 m tall. A grey stone is dead (my proposal). Name the number that you like for each sword, or the parts to mix.</p>
{rows}
</main>
</body>
</html>
"""

if __name__ == "__main__":
    pathlib.Path(__file__).with_name("famous.html").write_text(page())
