"""PROTOTYPE, throwaway. Dardembra: a great sword in daily use that nobody knows.

Run `python3 dardembra.py` in this folder; it writes dardembra.html.
"""
import pathlib
import random

from brangelnar import TEMPLATE, svg
from draw import INK, PERSON_X, TOP, BOTTOM, HALF, LEATHER, band, blade, circle, line, person, ring, shape
from famous import VIOLET, core
from parts import bolts

IRON, IRON_DARK = "#b4ae9f", "#807a6c"
MID = [(0, 30), (0, 700), (0, 1260)]


def scratch(x, y, dx, dy, width=1.4, opacity=0.6):
    return line([(x, y), (x + dx, y + dy)], width, INK, opacity)


def worn_blade():
    """Narrow, straight, a needle point. The lightning is faint from years of polish, and it has many scratches."""
    rng = random.Random(3)
    marks = f'<g opacity="0.45">{bolts(MID, 1260)}</g>'
    for _ in range(70):
        y = rng.uniform(70, 1150)
        x = rng.uniform(-22, 18) * (1 - 0.6 * y / 1260)
        marks += scratch(x, y, rng.uniform(-14, 14), rng.uniform(-9, 22), rng.uniform(0.7, 1.7), rng.uniform(0.3, 0.75))
    return blade([(29, 25), (27, 500), (20, 900), (12, 1130), (0, 1260, "c")], ridge=MID, inner=0.45, marks=marks)


def used_grip(end=-328):
    """Old leather, dark where the hand holds it, with a newer strip of a different color at the end."""
    s = shape([(-15, -28, "c"), (15, -28, "c"), (13, end, "c"), (-13, end, "c")], LEATHER, 4)
    s += f'<ellipse cx="0" cy="130" rx="13" ry="70" fill="#2a1a10" opacity="0.55"/>'
    for y in range(-52, int(end) + 76, -24):
        s += line([(-13, y), (13, y - 14)], 2.5)
    s += shape([(-14, end + 76, "c"), (14, end + 76, "c"), (13, end + 2, "c"), (-13, end + 2, "c")], "#9a7a52", 3)
    for y in range(int(end) + 66, int(end) + 8, -13):
        s += line([(-13, y), (13, y - 7)], 2)
    return s + line([(12, end + 74), (26, end + 58), (21, end + 40)], 2.2, "#9a7a52")


def used(body, marks):
    """Plain iron with the marks of use."""
    return body + "".join(scratch(*m) for m in marks)


def middle():
    return circle(0, 0, 30, IRON) + core(VIOLET, r=18)


def disc():
    return circle(0, -358, 31, IRON) + circle(0, -358, 12, IRON_DARK) + scratch(-20, -350, 14, -18) + scratch(8, -372, 16, 6)


def cross():
    guard = shape([(-190, -10, "c"), (190, -10, "c"), (190, 9, "c"), (-190, 9, "c")], IRON, 4)
    marks = [(-168, -6, 18, 11), (-120, 6, 26, -9), (-92, -7, 10, 12), (60, -4, 30, 8), (112, 7, 8, -13), (150, -8, 22, 10), (164, 6, 14, -8)]
    return worn_blade() + used_grip() + used(guard, marks) + middle() + disc()


def bent():
    guard = band([(-168, -48), (-150, -10), (-100, 2), (0, 2), (100, 2), (150, -10), (168, -48)], 18, IRON)
    marks = [(-152, -18, 12, 14), (-112, -5, 24, 9), (-70, 6, 16, -8), (66, -4, 26, 9), (120, 6, 10, -12), (152, -22, 10, -14)]
    return worn_blade() + used_grip() + used(guard, marks) + middle() + disc()


def side_ring():
    guard = shape([(-150, -10, "c"), (150, -10, "c"), (150, 9, "c"), (-150, 9, "c")], IRON, 4)
    bow = ring(0, 34, 76, 36, 13, 0, IRON)
    marks = [(-134, -6, 20, 11), (-96, 6, 14, -10), (70, -5, 30, 9), (120, 7, 12, -12), (-72, 40, 10, 14), (58, 56, 14, -6)]
    return worn_blade() + used_grip() + bow + used(guard, marks) + middle() + disc()


DESIGNS = [
    ("Cross", cross, "A straight iron cross and a flat round pommel.",
     "nobody would look at it two times.", "it is the least special to look at."),
    ("Bent cross", bent, "The two ends of the cross turn down.",
     "it has a shape that you can know again.", "it is a little less plain."),
    ("Ring", side_ring, "A straight cross with one ring over the root of the blade.",
     "it looks like a sword for work, which protects the hand.", "the ring hides part of the blade."),
]


def page():
    cards = ""
    for i, (title, make, text, pro, con) in enumerate(DESIGNS, 1):
        art = make()
        whole = svg(f"{PERSON_X - 240} {-TOP} {HALF - PERSON_X + 250} {TOP - BOTTOM}", person() + f'<g id="d{i}">{art}</g>', "whole", f"Dardembra {i} beside a person")
        near = svg("-230 -240 460 710", f'<use href="#d{i}"/>', "near", f"The hilt of Dardembra {i}")
        part = svg("-50 -760 100 420", f'<use href="#d{i}"/>', "near", f"The blade of Dardembra {i}")
        cards += f'<figure><div class="pair three">{whole}{near}{part}</div><figcaption><b>Dardembra {i} · {title}</b><span>{text}</span><span>Pro: {pro}</span><span>Con: {con}</span></figcaption></figure>'
    start, rest = TEMPLATE.split("<title>", 1)
    style = rest[rest.index("<style>"):rest.index("</head>")]
    return (f'{start}<title>Dardembra, the sword that nobody knows</title>\n'
            '<meta name="claude:search" content="Line drawings of three ideas for Dardembra, a fire-named lightning sword of the fantasy world Ordaren, with a scratched blade and a plain used hilt beside a person for scale.">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            f'{style}<style>.pair.three {{ grid-template-columns: 1fr 1.7fr .45fr; }} .three svg:last-child {{ align-self: stretch; height: 100%; }}</style>\n</head>\n<body>\n<main>\n<h1>Dardembra</h1>\n'
            '<p>The sword of Ambra, metal. A knight of Ambrast fights with it and does not know its name. The blade has many scratches and its lightning is faint. The hilt is plain: dark leather where the hand holds it, and a newer strip at the end.</p>\n'
            f'<div class="row">{cards}</div>\n</main>\n</body>\n</html>\n')


if __name__ == "__main__":
    pathlib.Path(__file__).with_name("dardembra.html").write_text(page())
