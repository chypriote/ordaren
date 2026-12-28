"""PROTOTYPE, throwaway. Maforlis: an earth hilt that got rich work until the sword was found dead.

Run `python3 maforlis.py` in this folder; it writes maforlis.html.
"""
import math
import pathlib

import parts
from brangelnar import TEMPLATE, svg
from draw import INK, PERSON_X, TOP, BOTTOM, HALF, band, circle, leaf, line, person, ring, shape
from famous import DEAD, core, maforlis_blade

ASTREL, MOLTREN = "#e6e8e3", "#35507a"  # pale metal, dark blue metal
SANC, FOY = "#a8432f", "#5f7f4e"  # Venross, red and green
LEATHER = "#5d4434"


def both(make):
    return "".join(make(s) for s in (-1, 1))


def flower(x, y, r, petal=ASTREL, heart=SANC, petals=5, turn=90):
    s = "".join(leaf(x, y, turn + i * 360 / petals, r, r * 2.6 / petals, petal) for i in range(petals))
    return s + circle(x, y, r * 0.3, heart, 3) + circle(x, y, r * 0.12, ASTREL if heart != ASTREL else MOLTREN, 1.5)


def vine(points, width=9, fill=FOY, leaves=()):
    s = band(points, width, fill, taper=0.25)
    return s + "".join(leaf(x, y, a, size, size * 0.28, fill) for x, y, a, size in leaves)


def bead(x, y, r, fill=MOLTREN):
    return circle(x, y, r + 3, ASTREL, 2.5) + circle(x, y, r, fill, 2) + circle(x - r * 0.3, y + r * 0.3, r * 0.25, "#ffffff", 0)


def rich_grip(element, length, top=-28, width=44):
    """Kept well: leather, crossed Astrel wire and three rings with red Venross."""
    w, end = width / 2, top - length
    s = shape([(-w, top, "c"), (w, top, "c"), (w * 0.82, end, "c"), (-w * 0.82, end, "c")], LEATHER, 4)
    step = length / 9
    for i in range(9):
        y = top - i * step
        for a in (-1, 1):
            s += line([(a * w * 0.85, y - 3), (-a * w * 0.85, y - step + 3)], 3, ASTREL)
    for y in (top - 34, top - length / 2, end + 30):
        s += shape([(-w - 4, y + 9, "c"), (w + 4, y + 9, "c"), (w + 4, y - 9, "c"), (-w - 4, y - 9, "c")], ASTREL, 3)
        s += line([(-w, y), (w, y)], 5, SANC)
    return s


def base(make):
    """A hilt of the earth school under the rich work, with a dead stone."""
    parts.wrapped = rich_grip
    parts.stone = lambda element, x, y, r: core(DEAD, x, y, r)
    return maforlis_blade() + make()


def vines():
    s = base(parts.earth_blocks)
    s += both(lambda x: vine([(x * 26, -26), (x * 58, -10), (x * 80, -34), (x * 112, -14), (x * 134, 22), (x * 164, 6)],
                             leaves=[(x * 58, -10, 90 - x * 20, 44), (x * 84, -32, -90 + x * 30, 38), (x * 126, 12, 90 + x * 10, 46)]))
    s += both(lambda x: vine([(x * 24, 24), (x * 52, 56), (x * 30, 110), (x * 56, 176), (x * 36, 240)], 8,
                             leaves=[(x * 34, 100, 90 + x * 40, 36), (x * 54, 172, 90 + x * 30, 34), (x * 38, 234, 90, 30)]))
    s += both(lambda x: flower(x * 168, 6, 50) + flower(x * 100, 40, 28, SANC, ASTREL) + bead(x * 56, -40, 9))
    s += both(lambda x: vine([(x * 8, -330), (x * 46, -346), (x * 60, -390), (x * 40, -430)], 7, leaves=[(x * 56, -366, 90 - x * 60, 30)]))
    return s + flower(0, -386, 46, SANC, ASTREL)


def crowns():
    s = base(parts.earth_columns)
    for x, y in ((-158, 40), (-116, 64), (-74, 34), (74, 40), (116, 76), (158, 28)):
        s += shape([(x - 24, y - 4, "c"), (x - 16, y + 20, "c"), (x, y + 8, "c"), (x + 16, y + 20, "c"), (x + 24, y - 4, "c")], ASTREL, 3)
        s += line([(x - 22, y - 16), (x + 22, y - 16)], 7, SANC) + bead(x, y - 34, 7)
    s += "".join(leaf(0, -4, a, 70, 20, FOY) for a in (30, 90, 150, 210, 270, 330))
    s += ring(0, -4, 40, 40, 8, 0, ASTREL) + core(DEAD, 0, -4, 28)
    s += both(lambda x: flower(x * 116, 94, 30, SANC, ASTREL) + flower(x * 158, 52, 22))
    return s + flower(0, -402, 62, ASTREL, SANC, 7, -90) + flower(0, -402, 30, SANC, ASTREL, 5)


def inlay():
    s = base(parts.earth_lintel)
    for x in (-1, 1):
        for points in (((52, -40), (52, 20), (112, 20), (112, -18), (76, -18), (76, 2), (92, 2)),
                       ((128, 10), (174, 10), (174, -96), (150, -96), (150, -52), (164, -52))):
            s += line([(x * a, b, "c") for a, b in points], 6, FOY if points[0][0] == 52 else ASTREL)
        s += flower(x * 84, -30, 26, SANC, ASTREL) + flower(x * 163, -96, 34)
        s += bead(x * 150, 26, 9) + bead(x * 112, 36, 7, SANC)
        s += "".join(leaf(x * a, b, angle, 34, 11, FOY) for a, b, angle in ((60, 40, 90 - x * 50), (100, 40, 90 - x * 50), (163, -52, 90)))
    s += flower(0, 0, 66, ASTREL, ASTREL, 8) + core(DEAD, 0, 0, 24)
    s += both(lambda x: vine([(x * 6, -430), (x * 44, -420), (x * 52, -380), (x * 34, -348)], 7, ASTREL))
    return s + flower(0, -382, 40, SANC, ASTREL)


DESIGNS = [
    ("Vines", vines, "The hilt One rock. Green vines climb to the blade, with pale and red flowers.",
     "it shows best why people think of wood.", "the vines on the blade hide the layers of rock."),
    ("Crowns", crowns, "The hilt Columns. Each column has a pale crown and a red band, around a ring of leaves.",
     "it is rich, and the columns still show earth.", "it has many small parts."),
    ("Inlay", inlay, "The hilt Carved stone. Metal fills the carved lines, with one large flower around the stone.",
     "it is calm and old, and the best work is close up.", "you do not see the inlays from far away."),
]


def page():
    cards = ""
    for i, (title, make, text, pro, con) in enumerate(DESIGNS, 1):
        art = make()
        whole = svg(f"{PERSON_X - 240} {-TOP} {HALF - PERSON_X + 250} {TOP - BOTTOM}", person() + f'<g id="m{i}">{art}</g>', "whole", f"Maforlis {i} beside a person")
        near = svg("-265 -270 530 760", f'<use href="#m{i}"/>', "near", f"The hilt of Maforlis {i}")
        cards += f'<figure><div class="pair">{whole}{near}</div><figcaption><b>Maforlis {i} · {title}</b><span>{text}</span><span>Pro: {pro}</span><span>Con: {con}</span></figcaption></figure>'
    start, rest = TEMPLATE.split("<title>", 1)
    style = rest[rest.index("<style>"):rest.index("</head>")]
    return (f'{start}<title>Maforlis, the flower sword</title>\n'
            '<meta name="claude:search" content="Line drawings of three ideas for Maforlis, a dead earth sword of the fantasy world Ordaren, with a rich hilt of rare metals and flowers beside a person for scale.">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            f'{style}</head>\n<body>\n<main>\n<h1>Maforlis</h1>\n'
            '<p>The sword of Belisa, earth. Belisond had the best artisans work on the hilt, until it saw that the sword was dead, about 300 years ago. It still keeps the sword well. The rare metals are pale Astrel, red and green Venross and blue Moltren.</p>\n'
            f'<div class="row">{cards}</div>\n</main>\n</body>\n</html>\n')


if __name__ == "__main__":
    pathlib.Path(__file__).with_name("maforlis.html").write_text(page())
