"""PROTOTYPE, throwaway. Dardembra: a great sword in daily use that nobody knows.

Run `python3 dardembra.py` in this folder; it writes dardembra.html.
"""
import pathlib
import random

from brangelnar import TEMPLATE, svg
from draw import INK, PERSON_X, TOP, BOTTOM, HALF, LEATHER, blade, line, person, shape
import parts
from parts import bolts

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


def school_hilt(make, marks):
    """A hilt of the metal school, as on each living sword of metal, with the old grip and the scratches of use."""
    parts.wrapped = lambda element, length, **kw: used_grip(-28 - length)
    return worn_blade() + make() + "".join(scratch(*m) for m in marks)


def fins():
    return school_hilt(parts.metal_fins, [(60, 16, 24, 10), (104, 28, 16, -12), (150, -40, 8, -22), (164, -120, -6, -26), (-66, 12, -30, 8),
                                          (-130, 24, -10, -20), (-168, -84, 8, -18), (-142, -200, 10, -20), (-10, -382, 14, -22)])


def window_arrow():
    return school_hilt(parts.metal_window_arrow, [(30, 30, 22, 14), (104, 70, 18, 16), (128, 140, 10, -16), (-40, -20, -18, 10), (-100, 62, -20, 18),
                                                  (-146, 100, 6, 20), (12, 40, 16, -6), (-8, -420, 14, 16)])


def storm_star():
    return school_hilt(parts.metal_star, [(60, 6, 34, 5), (150, -3, 40, 2), (-90, 8, -30, -4), (-200, 2, -24, -2), (6, 70, 4, 34),
                                          (26, -34, 16, -14), (-34, 30, -12, 14), (-14, -390, 22, -6)])


DESIGNS = [
    ("Fins", fins, "Two horns turn down beside the hand.",
     "it protects the hand best.", "the horns are its most special part, and people remember them."),
    ("Window arrow", window_arrow, "An arrow with windows that points up the blade.",
     "you can know it again from the windows.", "it is the busiest of the three."),
    ("Storm star", storm_star, "A star with long straight points.",
     "it is the most simple outline for a cross.", "the wide points can get in the way."),
]


def page():
    cards = ""
    for i, (title, make, text, pro, con) in enumerate(DESIGNS, 1):
        art = make()
        whole = svg(f"{PERSON_X - 240} {-TOP} {HALF - PERSON_X + 250} {TOP - BOTTOM}", person() + f'<g id="d{i}">{art}</g>', "whole", f"Dardembra {i} beside a person")
        near = svg("-265 -240 530 710", f'<use href="#d{i}"/>', "near", f"The hilt of Dardembra {i}")
        part = svg("-50 -760 100 420", f'<use href="#d{i}"/>', "near", f"The blade of Dardembra {i}")
        cards += f'<figure><div class="pair three">{whole}{near}{part}</div><figcaption><b>Dardembra {i} · {title}</b><span>{text}</span><span>Pro: {pro}</span><span>Con: {con}</span></figcaption></figure>'
    start, rest = TEMPLATE.split("<title>", 1)
    style = rest[rest.index("<style>"):rest.index("</head>")]
    return (f'{start}<title>Dardembra, the sword that nobody knows</title>\n'
            '<meta name="claude:search" content="Line drawings of three ideas for Dardembra, a fire-named lightning sword of the fantasy world Ordaren, with a scratched blade and a used hilt of the metal school beside a person for scale.">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            f'{style}<style>.pair.three {{ grid-template-columns: 1fr 1.7fr .45fr; }} .three svg:last-child {{ align-self: stretch; height: 100%; }}</style>\n</head>\n<body>\n<main>\n<h1>Dardembra</h1>\n'
            '<p>The sword of Ambra, metal. A knight of Ambrast fights with it and does not know its name. The blade has many scratches and its lightning is faint. The hilt is one of the three hilts of the metal school, as on other living swords. It is scratched, the leather is dark where the hand holds it, and a newer strip is at the end.</p>\n'
            f'<div class="row">{cards}</div>\n</main>\n</body>\n</html>\n')


if __name__ == "__main__":
    pathlib.Path(__file__).with_name("dardembra.html").write_text(page())
