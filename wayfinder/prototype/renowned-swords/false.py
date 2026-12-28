"""PROTOTYPE, throwaway. The two false swords, living swords that people believe to be Argorsev and Dongreval.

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
VIOLET, AMBER = "#8150d0", "#e09a1c"  # the cores of a metal and an earth sword
LEATHER = "#3c3038"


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
    s = shape([(-w, top, "c"), (w, top, "c"), (w * 0.82, end, "c"), (-w * 0.82, end, "c")], LEATHER, 4)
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


def base(blade, make, colour):
    parts.wrapped = rich_grip
    parts.stone = lambda element, x, y, r: core(colour, x, y, r)
    return blade() + make()


def zigzag(x, points, width, fill):
    return band([(x * a, b) for a, b in points], width, fill, taper=0.6)


# ---------- the false Argorsev: a living sword of metal ----------
def fins():
    s = base(parts.metal_bolt, parts.metal_fins, VIOLET)
    for x in (-1, 1):
        s += poly([(86, 30), (146, 56), (128, 24), (104, 18)], MOLTREN, x=x) + poly([(150, -30), (180, -40), (182, -104), (160, -150), (146, -90)], MOLTREN, x=x)
        s += line(pts([(36, 4), (78, 24), (74, 0), (128, 2), (120, -26), (162, -62), (148, -74), (158, -150), (118, -224)], x), 6, ASTREL)
        s += line(pts([(36, -8), (92, -28), (86, -48), (132, -66), (122, -96), (146, -120)], x), 4, FOY)
        s += bead(x * 186, -112, 10) + bead(x * 150, 66, 10, MEGRE) + bead(x * 94, -262, 8, FOY)
        s += pearl(x * 66, -14, 12) + small_stone(x * 112, 22, VIOLET, 8)
    s += ring(0, 0, 44, 48, 8, 0, ASTREL)
    return s + small_stone(0, -378, VIOLET, 14) + bead(0, -446, 9)


def window():
    s = base(parts.metal_bolt, parts.metal_window_arrow, VIOLET)
    for x in (-1, 1):
        s += poly([(36, 28), (76, 70), (84, 46)], PEARL, x=x) + poly([(22, -20), (54, 10), (36, 11)], PEARL, x=x)
        s += line(pts([(40, -26), (80, 4), (72, 20), (116, 56), (108, 72), (160, 100)], x), 6, MOLTREN)
        s += line(pts([(34, 40), (84, 92), (150, 140)], x), 4, FOY)
        for a, b, fill in ((106, 46, SANC), (122, 82, MEGRE), (60, 50, FOY)):
            s += bead(x * a, b, 7, fill)
        s += "".join(small_stone(x * a, b, VIOLET, 8) for a, b in ((162, 52), (188, 104), (184, 160)))
    s += ring(0, 0, 40, 46, 8, 0, ASTREL)
    return s + pearl(0, -376, 13) + bead(0, -346, 7) + small_stone(0, -446, VIOLET, 9)


def star():
    parts_behind = shape([(*p[:2], "c") for p in parts.mirror([(0, -120), (24, -40), (128, -108), (48, -22), (172, 0), (48, 22), (128, 108), (24, 40), (0, 190)])], MOLTREN, 3)
    s = parts_behind + base(parts.metal_bolt, parts.metal_star, VIOLET)
    for x in (-1, 1):
        s += line(pts([(30, 4), (96, 12), (90, -4), (160, 6), (154, -4), (230, 0)], x), 5, ASTREL)
        s += bead(x * 252, 0, 11) + small_stone(x * 172, 0, VIOLET, 9) + small_stone(x * 128, 108, VIOLET, 8) + small_stone(x * 128, -108, VIOLET, 8)
        s += pearl(x * 74, 0, 12) + bead(x * 58, 58, 7, FOY) + bead(x * 58, -58, 7, MEGRE)
    s += ring(0, 0, 46, 46, 9, 0, ASTREL) + small_stone(0, 188, VIOLET, 11)
    return s + core(VIOLET, 0, 0, 22) + pearl(0, -386, 14) + bead(0, -442, 8)


# ---------- the false Dongreval: a living sword of earth ----------
def rock_hilt():
    s = base(parts.earth_steps, parts.earth_blocks, AMBER)
    for x in (-1, 1):
        s += poly([(52, -34), (92, -44), (104, -8), (80, 24), (48, 12)], PEARL, x=x) + poly([(110, -40), (136, -36), (140, 0), (116, 18)], GLASS, x=x)
        s += line(pts([(48, -52), (60, 40)], x), 9, ASTREL) + line(pts([(106, -52), (112, 42)], x), 9, ASTREL)
        s += line(pts([(44, 30), (90, 36), (150, 12)], x), 5, MOLTREN)
        s += "".join(bead(x * a, b, 6, fill) for a, b, fill in ((58, 22, SANC), (110, 26, FOY), (138, -18, MEGRE)))
        s += small_stone(x * 166, -12, AMBER, 11) + pearl(x * 76, -14, 11) + small_stone(x * 46, -386, AMBER, 9)
    s += ring(0, 0, 44, 48, 9, 0, ASTREL) + core(AMBER, 0, 0, 30)
    return s + pearl(0, -386, 17) + bead(0, -340, 8, FOY) + bead(0, -440, 9)


def columns():
    s = base(parts.earth_steps, parts.earth_columns, AMBER)
    for x, y in ((-158, 40), (-116, 64), (-74, 34), (74, 40), (116, 76), (158, 28)):
        s += shape([(x - 26, y - 4, "c"), (x - 18, y + 26, "c"), (x - 7, y + 10, "c"), (x, y + 30, "c"), (x + 7, y + 10, "c"), (x + 18, y + 26, "c"), (x + 26, y - 4, "c")], ASTREL, 3)
        s += line([(x - 22, y - 18), (x + 22, y - 18)], 8, MOLTREN) + bead(x, y - 36, 7) + small_stone(x, y + 46, AMBER, 7)
    s += both(lambda x: pearl(x * 116, -10, 12) + bead(x * 74, -8, 8, FOY) + bead(x * 158, -6, 8, MEGRE))
    s += ring(0, -4, 48, 48, 10, 0, ASTREL) + "".join(bead(48 * math.cos(a * math.pi / 3), -4 + 48 * math.sin(a * math.pi / 3), 5) for a in range(6))
    s += core(AMBER, 0, -4, 30) + pearl(0, -392, 15)
    return s + both(lambda x: small_stone(x * 30, -392, AMBER, 8)) + bead(0, -446, 9, SANC)


def carved():
    s = base(parts.earth_steps, parts.earth_lintel, AMBER)
    for x in (-1, 1):
        for points, fill in ((((52, -40), (52, 20), (112, 20), (112, -18), (76, -18), (76, 2), (92, 2)), ASTREL),
                             (((128, 10), (174, 10), (174, -96), (150, -96), (150, -52), (164, -52)), MEGRE)):
            s += line(pts(points, x), 6, fill)
        s += poly([(118, -26), (134, -26), (134, -2), (118, -2)], GLASS, x=x) + poly([(56, 28), (96, 28), (84, 38), (62, 38)], PEARL, x=x)
        s += line(pts([(96, 40), (120, 24), (188, 24)], x), 7, MOLTREN)
        s += small_stone(x * 163, -112, AMBER, 11) + pearl(x * 162, 4, 11) + bead(x * 92, -18, 7) + bead(x * 130, 28, 7, FOY)
        s += small_stone(x * 58, -382, AMBER, 9)
    s += ring(0, 0, 54, 56, 9, 0, ASTREL)
    s += "".join(small_stone(54 * math.cos(a * math.pi / 2 + math.pi / 4), 56 * math.sin(a * math.pi / 2 + math.pi / 4), AMBER, 6) for a in range(4))
    return s + core(AMBER, 0, 0, 23) + pearl(0, -382, 17) + bead(0, -436, 8)


ROWS = [
    ("The false Argorsev", VIOLET, "Severast shows it as Argorsev. It is a living sword of metal, with the lightning blade.", [
        ("Fins", fins, "The hilt Fins, with lightning of Astrel, plates of Moltren, pearl and Venross.",
         "the lightning is what people expect of Argorsev.", "it covers much of the metal shape."),
        ("Window", window, "The hilt Window arrow, with mother-of-pearl in the windows and stones on the points.",
         "it is rich, and its shape stays clear.", "the points can catch on armor."),
        ("Star", star, "The hilt Storm star on a second star of Moltren.",
         "it has the strongest shape.", "Dardembra has the same hilt under it.")]),
    ("The false Dongreval", AMBER, "Luctarond shows it as Dongreval. It is a living sword of earth, with a heavy stepped blade.", [
        ("Rock", rock_hilt, "The hilt One rock, with mother-of-pearl, black glass and Astrel bands.",
         "the rock looks heavy, as people expect.", "Maforlis has the same hilt under it."),
        ("Columns", columns, "The hilt Columns, with a crown and an amber stone on each column.",
         "it is the most splendid.", "it has many small parts."),
        ("Carved", carved, "The hilt Carved stone, filled with Astrel, Venross and black glass.",
         "it looks like very old royal work.", "you see the inlays best close up.")]),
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
