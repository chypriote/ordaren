"""PROTOTYPE, throwaway. Argorsev: the real, dead sword that Severast hides. It got little rich work.

Run `python3 argorsev.py` in this folder; it writes argorsev.html.
"""
import pathlib

import parts
from brangelnar import TEMPLATE, svg
from draw import PERSON_X, TOP, BOTTOM, HALF, band, circle, line, person, shape
from famous import DEAD, core

ASTREL, SANC = "#e6e8e3", "#a8432f"  # pale metal, red Venross
LEATHER = "#5d4434"


def both(make):
    return "".join(make(s) for s in (-1, 1))


def kept_grip(element, length, top=-28, width=30):
    """Kept well: plain leather turns and two thin Astrel rings."""
    w, end = width / 2, top - length
    s = shape([(-w, top, "c"), (w, top, "c"), (w * 0.82, end, "c"), (-w * 0.82, end, "c")], LEATHER, 4)
    for i in range(1, 12):
        y = top - i * length / 12
        s += line([(-w * 0.9, y), (w * 0.9, y - 14)], 2.5)
    for y in (top - 24, end + 34):
        s += shape([(-w - 3, y + 6, "c"), (w + 3, y + 6, "c"), (w + 3, y - 6, "c"), (-w - 3, y - 6, "c")], ASTREL, 3)
    return s


def base(make):
    """A hilt of the wood school under a leaf blade, with a dead stone."""
    parts.wrapped = kept_grip
    parts.stone = lambda element, x, y, r: core(DEAD, x, y, r)
    return parts.wood_leaf() + make()


def roots():
    s = base(parts.wood_spread)
    for x in (-1, 1):
        for a, b in (((168, 36), (197, 60)), ((163, -40), (177, -73))):  # caps on the root ends
            s += band([(x * a[0], a[1]), (x * b[0], b[1])], 13, ASTREL, taper=0.8)
        for a, b in (((86, 46), (96, 14)), ((106, 6), (116, -18))):  # ties around the roots
            s += band([(x * a[0], a[1]), (x * b[0], b[1])], 9, ASTREL)
    return s


def braid():
    s = base(parts.wood_braid)
    s += both(lambda x: line([(x * 6, -80), (x * 46, -34), (x * 50, 26), (x * 22, 62), (-x * 12, 110), (x * 4, 170)], 8, ASTREL))
    return s + both(lambda x: circle(x * 74, 14, 11, ASTREL, 2.5) + circle(x * 74, 14, 7, SANC, 2))


def leaves():
    s = base(parts.wood_leaves)
    for x in (-1, 1):
        s += band([(x * 34, -2), (x * 112, -21), (x * 182, -39)], 6, ASTREL, taper=0.8)
        for along in (50, 90, 128):
            y = 4 - along * 0.25
            s += line([(x * (14 + along), y), (x * (44 + along), y + 18)], 3.5, ASTREL)
            s += line([(x * (14 + along), y), (x * (36 + along), y - 26)], 3.5, ASTREL)
    return s


DESIGNS = [
    ("Roots", roots, "The hilt Spread roots, with Astrel caps and ties on the roots.",
     "it looks the most left alone.", "a person can take it for a common sword."),
    ("Braid", braid, "The hilt Braid, with one Astrel strand in each braid and two red Venross stones.",
     "the old work is fine and small.", "you do not see it from far away."),
    ("Leaves", leaves, "The hilt Leaves, with Astrel veins in the two large leaves.",
     "the leaf guard agrees with the leaf blade, which proves the sword.", "it has the most new shapes around the hand."),
]


def page():
    cards = ""
    for i, (title, make, text, pro, con) in enumerate(DESIGNS, 1):
        art = make()
        whole = svg(f"{PERSON_X - 240} {-TOP} {HALF - PERSON_X + 250} {TOP - BOTTOM}", person() + f'<g id="m{i}">{art}</g>', "whole", f"Argorsev {i} beside a person")
        near = svg("-265 -270 530 760", f'<use href="#m{i}"/>', "near", f"The hilt of Argorsev {i}")
        cards += f'<figure><div class="pair">{whole}{near}</div><figcaption><b>Argorsev {i} · {title}</b><span>{text}</span><span>Pro: {pro}</span><span>Con: {con}</span></figcaption></figure>'
    start, rest = TEMPLATE.split("<title>", 1)
    style = rest[rest.index("<style>"):rest.index("</head>")]
    return (f'{start}<title>Argorsev, the hidden leaf</title>\n'
            '<meta name="claude:search" content="Line drawings of three ideas for Argorsev, a dead wood sword with a leaf blade in the fantasy world Ordaren, beside a person for scale.">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            f'{style}</head>\n<body>\n<main>\n<h1>Argorsev</h1>\n'
            '<p>The sword of Severo, wood. It is dead, and Severast hides it. It got a little rich work before the order saw that it was dead. After that it got good care, but no new work. The blade is the same on all three.</p>\n'
            f'<div class="row">{cards}</div>\n</main>\n</body>\n</html>\n')


if __name__ == "__main__":
    pathlib.Path(__file__).with_name("argorsev.html").write_text(page())
