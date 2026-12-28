"""PROTOTYPE, throwaway. The two false swords: a living wood sword and a living water sword, shown as Argorsev and Dongreval.

Run `python3 false.py` in this folder; it writes false.html. People believe in them, so they got the richest work.
"""
import math
import pathlib

import parts
from brangelnar import TEMPLATE, svg
from draw import PERSON_X, TOP, BOTTOM, HALF, band, circle, leaf, line, person, ring, shape
from famous import core

ASTREL, MOLTREN, POLSIER = "#e6e8e3", "#35507a", "#8d8983"
SANC, FOY, MEGRE = "#a8432f", "#5f7f4e", "#c9a13c"  # Venross, red, green, yellow
PEARL, GLASS = "#efe3ee", "#1c1a22"  # mother-of-pearl, black glass
GREEN, BLUE = "#2f9e55", "#2279c9"  # the cores of a wood and a water sword
LEATHER = ["#3a4230"]


def both(make):
    return "".join(make(s) for s in (-1, 1))


def pts(points, x=1):
    return [(x * a, b, "c") for a, b in points]


def poly(points, fill, width=3, x=1):
    return shape(pts(points, x), fill, width)


def bead(x, y, r, fill=SANC):
    return circle(x, y, r + 3, ASTREL, 2.5) + circle(x, y, r, fill, 2) + circle(x - r * 0.3, y + r * 0.3, r * 0.25, "#ffffff", 0)


def small_stone(x, y, colour, r=10):
    """A small magical stone in a seat of Astrel, with its shining core."""
    return circle(x, y, r * 1.7, ASTREL, 2.5) + core(colour, x, y, r)


def pearl(x, y, r):
    return circle(x, y, r + 3, ASTREL, 2.5) + circle(x, y, r, PEARL, 2) + circle(x - r * 0.3, y + r * 0.3, r * 0.35, "#ffffff", 0) + circle(x + r * 0.3, y - r * 0.25, r * 0.3, "#bfe0dc", 0)


def rich_grip(element, length, top=-28, width=34):
    """Leather, crossed Polsier wire, three rings of Astrel with Moltren, and a Venross stud between them."""
    width = max(width, 34)
    w, end = width / 2, top - length
    s = shape([(-w, top, "c"), (w, top, "c"), (w * 0.82, end, "c"), (-w * 0.82, end, "c")], LEATHER[0], 4)
    step = length / 12
    for i in range(12):
        y = top - i * step
        for a in (-1, 1):
            s += line([(a * w * 0.85, y - 2), (-a * w * 0.85, y - step + 2)], 3, POLSIER)
    for y in (top - 26, top - length / 2, end + 28):
        s += shape([(-w - 5, y + 11, "c"), (w + 5, y + 11, "c"), (w + 5, y - 11, "c"), (-w - 5, y - 11, "c")], ASTREL, 3)
        s += line([(-w, y), (w, y)], 7, MOLTREN)
    for y, fill in ((top - length * 0.29, SANC), (top - length * 0.71, FOY)):
        s += bead(0, y, 7, fill)
    return s


def base(blade, make, colour, leather):
    LEATHER[0] = leather
    parts.wrapped = rich_grip
    parts.stone = lambda element, x, y, r: core(colour, x, y, r)
    return blade() + make()


# ---------- the false Argorsev: a living sword of wood ----------
def wood(make):
    return base(parts.wood_waist, make, GREEN, "#3a4230")


def braid():
    s = wood(parts.wood_braid)
    for x in (-1, 1):
        s += line(pts([(6, -80), (46, -34), (50, 26), (22, 62), (-12, 110), (4, 170)], x), 7, ASTREL)
        s += line(pts([(-16, -70), (30, -52), (66, -6), (58, 52), (92, 84), (88, 128)], x), 5, MEGRE)
        s += bead(x * 74, 14, 9) + bead(x * 70, 66, 7, FOY) + pearl(x * 44, -38, 10)
        s += small_stone(x * 88, 134, GREEN, 9) + small_stone(x * 118, 8, GREEN, 10) + leaf(x * 100, -20, 90 - x * 118, 56, 16, ASTREL)
    s += ring(0, 0, 44, 48, 8, 0, ASTREL) + core(GREEN, 0, 0, 24)
    return s + small_stone(0, -322, GREEN, 13) + bead(0, -372, 8)


def leaves():
    s = wood(parts.wood_leaves)
    for x in (-1, 1):
        s += line(pts([(34, -2), (112, -21), (182, -39)], x), 6, ASTREL)
        for along in (50, 90, 128):
            y = 4 - along * 0.25
            s += line(pts([(14 + along, y), (44 + along, y + 18)], x), 3.5, ASTREL) + line(pts([(14 + along, y), (36 + along, y - 26)], x), 3.5, ASTREL)
        s += line(pts([(30, 20), (64, 70), (92, 92)], x), 5, MEGRE) + line(pts([(26, -20), (58, -72), (80, -96)], x), 5, MOLTREN)
        s += small_stone(x * 190, -41, GREEN, 9) + small_stone(x * 96, 96, GREEN, 8) + small_stone(x * 82, -98, GREEN, 8)
        s += pearl(x * 66, -10, 12) + bead(x * 112, -22, 8) + bead(x * 150, -32, 7, MEGRE)
    s += ring(0, 0, 46, 48, 9, 0, ASTREL) + core(GREEN, 0, 0, 25)
    return s + pearl(0, -324, 15) + small_stone(0, -418, GREEN, 9)


def roots():
    s = wood(parts.wood_spread)
    for x in (-1, 1):
        s += line(pts([(8, -62), (40, -28), (44, 10), (90, 30), (140, 14), (196, 58)], x), 5, ASTREL)
        s += line(pts([(-10, -52), (20, -34), (62, -22), (112, -6), (160, -26), (176, -70)], x), 4, MEGRE)
        s += leaf(x * 130, 20, 90 - x * 60, 62, 18, FOY) + leaf(x * 98, -12, 90 - x * 120, 56, 16, ASTREL) + leaf(x * 26, 120, 90 + x * 30, 54, 16, FOY)
        s += small_stone(x * 196, 60, GREEN, 9) + small_stone(x * 176, -72, GREEN, 9) + small_stone(x * 148, 108, GREEN, 8) + small_stone(x * 6, 282, GREEN, 8)
        s += bead(x * 90, 30, 9) + bead(x * 112, -6, 8, FOY) + pearl(x * 46, -26, 10)
    s += ring(0, 0, 44, 46, 8, 0, ASTREL) + core(GREEN, 0, 0, 24)
    return s + small_stone(0, -345, GREEN, 13) + bead(0, -392, 8)


# ---------- the false Dongreval: a living sword of water ----------
def water(make):
    return base(parts.water_crest, make, BLUE, "#23384a")


def stream():
    s = water(parts.water_stream)
    for k in (1, -1):
        s += line([(k * a, k * b, "c") for a, b in ((20, -2), (70, -8), (124, 12), (160, 54), (168, 100), (150, 126), (126, 124))], 7, ASTREL)
        s += line([(k * a, k * b, "c") for a, b in ((30, -22), (94, -30), (152, -6), (192, 40), (202, 78))], 4, MOLTREN)
        s += small_stone(k * 116, k * 110, BLUE, 11) + small_stone(k * 207, k * 86, BLUE, 8)
        s += pearl(k * 82, k * -4, 12) + pearl(k * 140, k * 28, 9) + bead(k * 171, k * 96, 7)
    s += ring(0, 0, 46, 46, 9, 0, ASTREL) + core(BLUE, 0, 0, 24)
    return s + pearl(0, -374, 17) + small_stone(0, -334, BLUE, 8) + bead(0, -412, 9)


def swept():
    s = water(parts.water_swept)
    for x in (-1, 1):
        s += line(pts([(34, -2), (188, -2)], x), 5, ASTREL) + small_stone(x * 232, -2, BLUE, 10)
        s += pearl(x * 70, -2, 10) + pearl(x * 120, -2, 9) + bead(x * 165, -2, 7)
    s += line(pts([(40, -8), (82, -66), (98, -150), (80, -240), (40, -306)]), 5, ASTREL) + line(pts([(104, -2), (150, -56), (168, -150), (142, -262), (84, -334)]), 5, MOLTREN)
    s += "".join(small_stone(a, b, BLUE, 8) for a, b in ((98, -150), (168, -150))) + "".join(pearl(a, b, 9) for a, b in ((80, -240), (142, -262), (150, -56)))
    s += "".join(bead(a, b, 6, FOY) for a, b in ((82, -66), (84, -334)))
    s += ring(0, 0, 42, 44, 8, 0, ASTREL) + core(BLUE, 0, 0, 23)
    return s + small_stone(0, -42, BLUE, 9) + small_stone(0, -408, BLUE, 12)


def fountain():
    s = water(parts.water_fountain)
    for x in (-1, 1):
        s += line(pts([(10, 6), (34, 110), (68, 146), (102, 130), (114, 88)], x), 5, ASTREL)
        s += line(pts([(14, 4), (60, 60), (112, 68), (148, 32), (154, -18)], x), 6, ASTREL)
        s += line(pts([(16, -2), (92, 10), (160, -6), (192, -58), (190, -108)], x), 5, MOLTREN)
        s += small_stone(x * 119, 60, BLUE, 8) + small_stone(x * 160, -48, BLUE, 9) + small_stone(x * 192, -140, BLUE, 11)
        s += pearl(x * 66, 150, 10) + pearl(x * 112, 70, 10) + pearl(x * 162, -8, 10) + bead(x * 30, 108, 6)
    s += ring(0, 0, 46, 48, 9, 0, ASTREL) + core(BLUE, 0, 0, 25)
    return s + pearl(0, -372, 16) + small_stone(0, -330, BLUE, 8) + bead(0, -414, 10)


ROWS = [
    ("The false Argorsev", GREEN, "Severast shows it as Argorsev. It is a living sword of wood, with a waisted leaf blade.", [
        ("Braid", braid, "The hilt Braid, with strands of Astrel and Venross, pearl and green stones.",
         "it is rich and looks very old.", "from far it looks dark."),
        ("Leaves", leaves, "The hilt Leaves, with veins of Astrel, yellow Venross, pearl and green stones.",
         "the leaves agree with the blade.", "it has the least depth."),
        ("Roots", roots, "The hilt Spread roots, with new leaves and green stones at the ends.",
         "it is the most splendid.", "your real Argorsev has the same hilt under it.")]),
    ("The false Dongreval", BLUE, "Luctarond shows it as Dongreval. It is a living sword of water, with a crested blade.", [
        ("S stream", stream, "The hilt S stream, with mother-of-pearl, Astrel and blue stones.",
         "it is calm and royal.", "it has the least metal around the hand."),
        ("Swept", swept, "The hilt Swept, with mother-of-pearl and blue stones on the cross and the bows.",
         "it is the most royal and protects the hand.", "it has many thin parts."),
        ("Fountain", fountain, "The hilt Fountain, with mother-of-pearl, Astrel and blue stones.",
         "it looks most like your real Dongreval, so people accept it.", "your real Dongreval has the same hilt under it.")]),
]


def page():
    body, n = "", 0
    for name, colour, facts, designs in ROWS:
        cards = ""
        for i, (title, make, text, pro, con) in enumerate(designs, 1):
            n += 1
            art = make()
            whole = svg(f"{PERSON_X - 240} {-TOP} {HALF - PERSON_X + 270} {TOP - BOTTOM}", person() + f'<g id="m{n}">{art}</g>', "whole", f"{name} {i} beside a person")
            near = svg("-280 -270 560 760", f'<use href="#m{n}"/>', "near", f"The hilt of {name} {i}")
            cards += f'<figure><div class="pair">{whole}{near}</div><figcaption><b>{name} {i} · {title}</b><span>{text}</span><span>Pro: {pro}</span><span>Con: {con}</span></figcaption></figure>'
        body += f'<section><h2 style="--element:{colour}">{name}</h2><p>{facts}</p><div class="row">{cards}</div></section>'
    start, rest = TEMPLATE.split("<title>", 1)
    style = rest[rest.index("<style>"):rest.index("</head>")]
    return (f'{start}<title>The two false swords</title>\n'
            '<meta name="claude:search" content="Line drawings of rich hilts for the two false swords of the fantasy world Ordaren, which people take for Argorsev and Dongreval, beside a person for scale.">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            f'{style}</head>\n<body>\n<main>\n<h1>The two false swords</h1>\n'
            '<p>People believe that these are Argorsev and Dongreval, so the best artisans still add to them, with rare materials from all over the world.</p>\n'
            f'{body}\n</main>\n</body>\n</html>\n')


if __name__ == "__main__":
    pathlib.Path(__file__).with_name("false.html").write_text(page())
