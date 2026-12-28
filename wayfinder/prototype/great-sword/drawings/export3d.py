"""PROTOTYPE, throwaway. Writes the shapes of the approved drawings to ../data.js for the 3D page.

Run `python3 export3d.py` in this folder. It runs the drawing functions of parts.py and records what
they draw, so the 3D swords have the same shapes. The wood hilts, the metal hilts and
water hilts 2 to 4 are built by hand in sword.js.
"""
import json
import pathlib

import parts

# the approved parts, numbered as in parts.SCHOOLS
APPROVED_BLADES = {"metal": (1, 2, 3, 4)}  # the other schools: 1 to 3
APPROVED_HILTS = {"fire": (1, 2, 3), "earth": (1, 2, 3), "water": (1,)}
FILLS = {parts.FITTING: "main", parts.FITTING_DARK: "dark", parts.GOLD: "gold", parts.GLOW: "glow",
         parts.EMBER: "ember", parts.BRIGHT: "bright", "#d3dee0": "shell", "#eef1ee": "pearl", "#ffffff": "white", parts.PAPER: "paper"}

ops, outline = [], {}


def pts(points):
    """Round the points. A third value 1 marks a sharp corner."""
    return [[round(p[0], 1), round(p[1], 1)] + ([1] if len(p) > 2 else []) for p in points]


def record(**op):
    ops.append(op)
    return ""


parts.band = lambda points, width, fill=parts.FITTING, taper=0.0: record(t="band", p=pts(points), w=width, k=taper, f=FILLS[fill])
parts.lick = lambda spine, width, fill=parts.GOLD: record(t="lick", p=pts(spine), w=width, f=FILLS[fill])
parts.shape = lambda points, fill=parts.FITTING, width=4, holes=(), extra="": record(t="shape", p=pts(points), f=FILLS[fill])
parts.circle = lambda x, y, r, fill=parts.FITTING, width=4: record(t="circle", x=x, y=y, r=r, f=FILLS[fill])
parts.line = lambda points, width=3, color=parts.INK, opacity=1: record(t="carve", p=pts(points), w=round(width, 1)) if color == parts.INK else ""
parts.stone = lambda element, x=0, y=0, r=24: record(t="stone", x=x, y=y, r=r)
parts.column = lambda x, y0, y1, w, fill=parts.FITTING: record(t="column", x=x, y0=y0, y1=y1, w=w, f=FILLS[fill])
parts.wrapped = lambda element, length, top=-28, width=34: record(t="grip", len=length, top=top, w=width)


def blade(right, left=None, ridge=None, holes=(), **_):
    if left is None:
        left = [(-p[0], *p[1:]) for p in right[:-1]]
    outline.update(right=pts(right), left=pts(left), mid=pts(ridge), gap=pts(holes[0]) if holes else None)
    return ""


parts.blade = blade


def run(make):
    ops.clear()
    make()
    return list(ops)


data = {}
for element, name, blades, hilts in parts.SCHOOLS:
    school = data[element] = {"blades": [], "hilts": []}
    for number in APPROVED_BLADES.get(element, (1, 2, 3)):
        title, make = blades[number - 1]
        marks = run(make)  # while a blade is drawn, the only lines are its engraving
        school["blades"].append({"name": title, **outline, "marks": [{"p": m["p"], "w": m["w"]} for m in marks if m["t"] == "carve"]})
    for number in APPROVED_HILTS.get(element, ()):
        title, make = hilts[number - 1]
        school["hilts"].append({"name": title, "ops": run(make)})

target = pathlib.Path(__file__).parent.parent / "data.js"
target.write_text("// written by drawings/export3d.py\nexport default " + json.dumps(data, separators=(",", ":")) + ";\n")
