"""PROTOTYPE, throwaway. Dongreval: the real, dead sword that Luctarond hides. It got little rich work.

Run `python3 dongreval.py` in this folder; it writes dongreval.html.
"""
import pathlib

import argorsev
import parts
from brangelnar import TEMPLATE, svg
from draw import PERSON_X, TOP, BOTTOM, HALF, person
from famous import DEAD, core
from maforlis import bead


def both(make):
    return "".join(make(s) for s in (-1, 1))


def base(make):
    """A hilt of the water school under a narrow blade, with a dead stone."""
    argorsev.LEATHER = "#2d4a5c"
    parts.wrapped = argorsev.kept_grip
    parts.stone = lambda element, x, y, r: core(DEAD, x, y, r)
    return parts.water_ripple() + make()


def stream():
    return base(parts.water_stream) + both(lambda k: bead(k * 116, k * 110, 9)) + bead(0, -366, 13)


def fountain():
    s = base(parts.water_fountain)
    s += both(lambda x: bead(x * 119, 60, 7) + bead(x * 160, -48, 8) + bead(x * 192, -140, 9))
    return s + bead(0, -368, 13)


def swept():
    return base(parts.water_swept) + both(lambda x: bead(x * 228, -2, 8)) + bead(0, -42, 9) + bead(0, -404, 9)


DESIGNS = [
    ("S stream", stream, "The hilt S stream, with three dark blue Moltren stones.",
     "it is calm, and the S is easy to know.", "it has the least old work."),
    ("Fountain", fountain, "The hilt Fountain. The drops at the ends are Moltren stones.",
     "the blue drops show water clearly.", "it has the most stones."),
    ("Swept", swept, "The hilt Swept, with Moltren stones at the ends of the cross and the pommel.",
     "it protects the hand, like a great old sword.", "the many thin parts hide the narrow blade."),
]


def page():
    cards = ""
    for i, (title, make, text, pro, con) in enumerate(DESIGNS, 1):
        art = make()
        whole = svg(f"{PERSON_X - 240} {-TOP} {HALF - PERSON_X + 250} {TOP - BOTTOM}", person() + f'<g id="m{i}">{art}</g>', "whole", f"Dongreval {i} beside a person")
        near = svg("-265 -270 530 760", f'<use href="#m{i}"/>', "near", f"The hilt of Dongreval {i}")
        cards += f'<figure><div class="pair">{whole}{near}</div><figcaption><b>Dongreval {i} · {title}</b><span>{text}</span><span>Pro: {pro}</span><span>Con: {con}</span></figcaption></figure>'
    start, rest = TEMPLATE.split("<title>", 1)
    style = rest[rest.index("<style>"):rest.index("</head>")]
    return (f'{start}<title>Dongreval, the narrow one</title>\n'
            '<meta name="claude:search" content="Line drawings of three ideas for Dongreval, a dead water sword with a narrow blade in the fantasy world Ordaren, beside a person for scale.">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            f'{style}</head>\n<body>\n<main>\n<h1>Dongreval</h1>\n'
            '<p>The sword of Galbren, water. It is dead, and Luctarond hides it. It got a little rich work before the order saw that it was dead. After that it got good care, but no new work. The blade is the same on all three.</p>\n'
            f'<div class="row">{cards}</div>\n</main>\n</body>\n</html>\n')


if __name__ == "__main__":
    pathlib.Path(__file__).with_name("dongreval.html").write_text(page())
