"""PROTOTYPE, throwaway. The default great swords as parts: blades and hilts that mix.

Run `python3 parts.py` in this folder. Each school has 3 blades with its element engraved and 3 hilts
that grow from its element. parts.html shows the parts in OPEN. The helpers are in draw.py.
"""
import math
import pathlib

from draw import (FITTING, FITTING_DARK, INK, PAPER, PERSON_X, TOP, BOTTOM, HALF,
                  band, blade, pts_to_path, circle, grip, leaf, line, person, ring, shape, stone, mirror)


# ---------- engravings ----------
def x_at(mid, y):
    """The middle of the blade at height y."""
    for (x0, y0), (x1, y1) in zip(mid, mid[1:]):
        if y0 <= y <= y1:
            return x0 + (x1 - x0) * (y - y0) / (y1 - y0 or 1)
    return mid[-1][0]


def cut(points, width=4.5):
    """An engraved line: a dark groove with a light lip."""
    lip = [(p[0] + 4, p[1] - 3, *p[2:]) for p in points]
    return line(lip, width * 0.55, "#ffffff", 0.9) + line(points, width * 0.65, INK, 0.7)


def veins(mid, top):
    out = cut([(x_at(mid, y), y) for y in range(60, int(top) - 60, 90)], 6)
    for i, y in enumerate(range(130, int(top) - 190, 105)):
        for s in (-1, 1):
            h = y + (40 if s > 0 else 0)
            c = x_at(mid, h)
            out += cut([(c, h), (c + s * 24, h + 34), (c + s * 62, h + 120)], 4)
            if i % 2 == (s > 0):
                out += cut([(c + s * 24, h + 34), (c + s * 26, h + 80), (c + s * 40, h + 118)], 2.5)
    return out


def flames(mid, top):
    out = ""
    for i, y in enumerate(range(40, int(top * 0.72), 150)):
        s = 1 if i % 2 else -1
        c = x_at(mid, y)
        out += cut([(c - s * 6, y), (c + s * 30, y + 70), (c + s * 4, y + 150), (c - s * 26, y + 215), (c - s * 4, y + 300, "c")], 6)
        out += cut([(c + s * 16, y + 60), (c + s * 58, y + 130), (c + s * 46, y + 215, "c")], 4)
        out += cut([(c - s * 14, y + 130), (c - s * 56, y + 180), (c - s * 52, y + 260, "c")], 3)
    return out


def strata(mid, top):
    out = ""
    for i, y in enumerate(range(150, int(top) - 60, 135)):
        c = x_at(mid, y)
        jag = [(-130, 8), (-70, -18), (-34, 6), (4, -10), (30, 22), (84, -4), (130, 16)]
        out += cut([(c + dx, y + dy * (1 if i % 2 else -1) + dx * 0.22, "c") for dx, dy in jag], 5)
        out += cut([(c - 120, y + 36, "c"), (c - 30, y + 48, "c"), (c + 40, y + 70, "c")], 2.2)
        out += cut([(c + (18 if i % 2 else -22), y, "c"), (c + (30 if i % 2 else -10), y + 50, "c"), (c + (14 if i % 2 else -28), y + 92, "c")], 2.5)
    return out


def bolts(mid, top):
    out = ""
    y, side, trunk = 40, 1, []
    while y < top - 120:
        trunk.append((x_at(mid, y) + side * 9, y, "c"))
        y, side = y + 70, -side
    out += cut(trunk, 4.5)
    for i, (x, y, _) in enumerate(trunk[2:-1:2]):
        s = 1 if i % 2 else -1
        out += cut([(x, y, "c"), (x + s * 24, y + 34, "c"), (x + s * 14, y + 44, "c"), (x + s * 50, y + 96, "c")], 3)
    return out


def waves(mid, top):
    out = ""
    for phase in (0, 2.4):  # two streams that cross
        out += cut([(x_at(mid, y) + 9 * math.sin(y / 95 + phase), y) for y in range(50, int(top) - 120, 26)], 5.5)
    for i, y in enumerate(range(180, int(top) - 230, 210)):
        c, s = x_at(mid, y), 1 if i % 2 else -1
        spiral = [(c + s * (17 - a * 1.5) * math.cos(a), y + (17 - a * 1.5) * math.sin(a) * 1.5) for a in (k * 0.7 for k in range(12))]
        out += cut(spiral, 4.5)
        out += f'<circle cx="{c - s * 7:.0f}" cy="{-(y + 66)}" r="5" fill="none" stroke="{INK}" stroke-width="2.5" opacity=".7"/>'
    return out


ENGRAVE = {"wood": veins, "fire": flames, "earth": strata, "metal": bolts, "water": waves}


# ---------- blades ----------
def engraved(element, right, left=None, ridge=None, inner=0.3, **kw):
    top = right[-1][1]
    mid = ridge or [(0, 30), (right[-1][0] * 0.3, top * 0.55), (right[-1][0], top)]
    return blade(right, left, ridge=mid, inner=inner, marks=ENGRAVE[element](mid, top), **kw)


def wood_leaf():
    return engraved("wood", [(27, 25), (26, 140), (34, 320), (70, 640), (80, 860), (64, 1010), (42, 1120), (30, 1190, "c")],
                    [(-27, 25), (-32, 140), (-46, 320), (-50, 640), (-42, 860), (-22, 1010), (2, 1120)])


def wood_long():
    return engraved("wood", [(20, 25), (22, 200), (40, 450), (72, 760), (80, 930), (46, 1110), (-4, 1230), (-60, 1310, "c")],
                    [(-20, 25), (-30, 200), (-34, 450), (-24, 760), (-22, 930), (-38, 1110), (-52, 1220)],
                    ridge=[(0, 30), (4, 450), (24, 800), (2, 1100), (-60, 1310)])


def wood_waist():
    return engraved("wood", [(26, 25), (66, 130), (34, 300), (52, 520), (96, 780), (84, 920), (48, 1040), (22, 1150, "c")])


def fire_tongues():
    return engraved("fire", [(28, 25), (36, 200), (52, 480), (78, 760), (112, 940), (104, 1040), (60, 1130), (8, 1210, "c")],
                    [(-28, 25), (-62, 90), (-48, 120, "c"), (-108, 215, "c"), (-54, 205, "c"), (-60, 260), (-104, 355, "c"), (-50, 340, "c"),
                     (-52, 420), (-60, 640), (-58, 850), (-64, 940), (-100, 1030, "c"), (-48, 1005, "c"), (-34, 1080)],
                    ridge=[(0, 30), (-4, 500), (14, 850), (8, 1210)])


def fire_cleaver():
    return engraved("fire", [(30, 25), (40, 250), (58, 520), (96, 800), (140, 1020), (150, 1080, "c"), (40, 1150), (-70, 1240, "c")],
                    [(-30, 25), (-56, 100), (-62, 400), (-66, 700), (-68, 1000), (-78, 1150, "c")],
                    ridge=[(0, 30), (-8, 500), (0, 900), (-70, 1240)])


def fire_sabre():
    return engraved("fire", [(40, 25), (44, 160), (38, 340), (48, 620), (92, 880), (124, 1040), (124, 1160), (90, 1260), (-10, 1330, "c")],
                    [(-40, 25), (-56, 100, "c"), (-36, 180), (-40, 340), (-46, 620), (-44, 880), (-34, 1040), (-30, 1110, "c"), (-60, 1150, "c"), (-30, 1200)],
                    ridge=[(0, 30), (0, 500), (26, 900), (38, 1150), (-10, 1330)])


def earth_slab():
    return engraved("earth", [(92, 30), (88, 600), (94, 1080, "c"), (70, 1110, "c"), (0, 1130, "c")],
                    [(-92, 30), (-88, 600), (-94, 1080, "c"), (-70, 1110, "c")])


def earth_steps():
    return engraved("earth", [(48, 30), (56, 270, "c"), (74, 290, "c"), (78, 540, "c"), (94, 560, "c"), (98, 800, "c"),
                              (114, 822, "c"), (118, 1090, "c"), (108, 1120, "c"), (0, 1120, "c")])


def earth_shoulders():
    return engraved("earth", [(62, 30), (112, 110, "c"), (76, 160), (116, 280, "c"), (80, 330), (82, 800), (90, 1090),
                              (122, 1180, "c"), (84, 1215, "c"), (30, 1195, "c"), (0, 1230, "c")])


def metal_needle():
    return engraved("metal", [(34, 25), (32, 90, "c"), (40, 110, "c"), (34, 500), (28, 900), (16, 1120), (0, 1250, "c")])


def metal_barbs():
    return engraved("metal", [(34, 30), (60, 62, "c"), (36, 84, "c"), (62, 118, "c"), (34, 138, "c"), (58, 176, "c"), (30, 210, "c"), (31, 330),
                              (56, 376, "c"), (32, 410, "c"), (27, 900), (18, 1100), (0, 1270, "c")])


def metal_knot():
    return engraved("metal", [(24, 25), (23, 360), (48, 420, "c"), (22, 480), (21, 900), (18, 1150), (34, 1200, "c"), (0, 1290, "c")])


def flowing(top, center, half):
    """A water blade from its middle line and half width. t goes from 0 at the guard to 1 at the tip."""
    ts = [i / 30 for i in range(30)]

    def point(t, side):
        narrow = min(1, (1 - t) / 0.2) ** 0.7
        return (center(t) + side * half(t) * narrow, 26 + (top - 26) * t)

    tip = (center(1), top, "c")
    ridge = [(center(t), 26 + (top - 26) * t) for t in ts] + [tip[:2]]
    return engraved("water", [point(t, 1) for t in ts] + [tip], [point(t, -1) for t in ts], ridge=ridge, inner=0)


def water_current():
    return flowing(1390, lambda t: 24 * math.sin(t * math.tau) * min(1, t * 3), lambda t: 36 * (1 - 0.3 * t))


def water_crest():
    return flowing(1370, lambda t: -100 * t ** 2.3, lambda t: 32 + 2 * t + 20 * math.exp(-((t - 0.78) / 0.1) ** 2))


def water_ripple():
    return flowing(1400, lambda t: 10 * math.sin(t * 21) * min(1, t * 6) * (1 - 0.6 * t), lambda t: 35 * (1 - 0.3 * t))


# ---------- hilts ----------
def both(make):
    """The same part on the left and on the right."""
    return "".join(make(s) for s in (-1, 1))


def wrapped(element, length, **kw):
    return grip(length, fill={"wood": "#4a4a36", "fire": "#7a3524", "earth": "#6a5642", "metal": "#3c3846", "water": "#2d4a5c"}[element], **kw)


# wood: roots
def wood_spread():
    s = wrapped("wood", 300, width=30)
    for k in range(3):  # strands that wind down the grip
        s += band([(19 * math.sin(k * 2.1 + i * 0.55), -20 - i * 12) for i in range(27)], 9, taper=0.15)
    s += both(lambda x: band([(x * 8, -62), (x * 40, -28), (x * 44, 10), (x * 90, 30), (x * 140, 14), (x * 196, 58)], 24, taper=0.85)
              + band([(-x * 10, -52), (x * 20, -34), (x * 62, -22), (x * 112, -6), (x * 160, -26), (x * 176, -70)], 20, taper=0.85)
              + band([(x * 36, -10), (x * 44, 50), (x * 20, 92), (x * 8, 150), (x * 20, 215), (x * 4, 280)], 14, taper=0.9)
              + band([(x * 90, 30), (x * 108, 68), (x * 138, 76), (x * 148, 108)], 9, taper=0.85))
    s += circle(0, 0, 33) + stone("wood", 0, 0, 20)
    s += circle(0, -345, 28)
    for a in range(0, 360, 72):
        s += ring(0, -345, 27, 11, 8, a)
    return s


def wood_braid():
    s = wrapped("wood", 270, width=32)
    s += both(lambda x: band([(x * 6, -80), (x * 46, -34), (x * 50, 26), (x * 22, 62), (-x * 12, 110), (x * 4, 170)], 22, taper=0.8)
              + band([(-x * 16, -70), (x * 30, -52), (x * 66, -6), (x * 58, 52), (x * 92, 84), (x * 88, 128)], 17, taper=0.8)
              + band([(x * 40, -10), (x * 88, -18), (x * 106, 14), (x * 90, 34), (x * 76, 20)], 14, taper=0.55))
    s += circle(0, 0, 33) + stone("wood", 0, 0, 20)
    for i, a in enumerate((0, 45, 90, 135, 20, 110)):
        s += ring(0, -320, 36 - i % 3 * 6, 15, 9, a)
    return s + circle(0, -320, 12)


def rings(x, y, radii, squash=0.8):
    """Growth rings of cut wood."""
    return "".join(f'<ellipse cx="{x}" cy="{-y}" rx="{r}" ry="{r * squash:.0f}" fill="none" stroke="{INK}" stroke-width="2.5"/>' for r in radii)


def wood_knot():
    s = wrapped("wood", 300, width=32)
    s += both(lambda x: band([(x * 40, 0), (x * 108, -2), (x * 150, -14), (x * 176, -30)], 44, taper=0.3) + circle(x * 178, -31, 15))
    s += both(lambda x: line([(x * 82, 8), (x * 128, 2), (x * 162, -14)], 2.5) + line([(x * 88, -12), (x * 138, -20)], 2))
    lump = [(math.cos(i * math.tau / 14) * (84 + 9 * math.sin(i * 2.9)), math.sin(i * math.tau / 14) * (62 + 7 * math.cos(i * 1.7))) for i in range(14)]
    s += shape(lump, FITTING, 4) + rings(0, 0, (68, 52, 38)) + stone("wood", 0, 0, 22)
    return s + circle(0, -350, 38) + rings(0, -350, (27, 16, 6))


def wood_heart():
    heartwood = "#9a7650"
    s = wrapped("wood", 300, width=32)
    s += shape([(-192, 26, "c"), (-176, 30, "c"), (-60, 20), (0, 32), (60, 20), (176, 30, "c"), (192, 26, "c"), (192, -26, "c"), (176, -30, "c"), (60, -20), (0, -32), (-60, -20), (-176, -30, "c"), (-192, -26, "c")], heartwood, 4)
    for x in (-1, 1):
        for y, lift in ((13, 6), (0, -5), (-13, 4)):  # the grain
            s += line([(x * 30, y), (x * 80, y * 0.6 + lift * 0.4), (x * 130, y + lift), (x * 178, y)], 2.2)
        s += rock([(x * 150, 34), (x * 168, 34), (x * 168, -34), (x * 150, -34)], FITTING_DARK)
    s += rock([(-36, 0), (0, 40), (36, 0), (0, -40)], FITTING_DARK) + stone("wood", 0, 0, 21)
    s += rock([(-24, -322), (24, -322), (40, -340), (40, -376), (24, -394), (-24, -394), (-40, -376), (-40, -340)], heartwood)
    return s + rings(0, -358, (26, 15, 5), 1)


def wood_leaves():
    green = "#b4bb8a"
    s = wrapped("wood", 300, width=32)
    s += leaf(14, 4, -14, 186, 48, green) + leaf(-14, 4, 194, 186, 48, green)
    for x in (-1, 1):
        for along in (50, 90, 128):  # side veins
            y = 4 - along * 0.25
            s += line([(x * (14 + along), y), (x * (14 + along + 30), y + 18)], 2) + line([(x * (14 + along), y), (x * (14 + along + 22), y - 26)], 2)
    s += circle(0, 0, 34) + stone("wood", 0, 0, 22)
    for a in (-64, -116, -90):
        s += leaf(0, -322, a, 92, 24, green)
    return s + circle(0, -324, 17)


def tongue(x, pts, width):
    """A flame: a band that ends in a point."""
    return band([(x * a, b) for a, b in pts], width, taper=0.97)


# fire: flames
GOLD, GLOW, EMBER = "#d99a45", "#f4cf74", "#c4482a"


def lick(spine, width, fill=GOLD):
    """One flame along a line: broad near its root, a sharp tip."""
    n = len(spine) - 1
    left, right = [], []
    for i, (x, y) in enumerate(spine[:-1]):
        a, b = spine[max(0, i - 1)], spine[i + 1]
        dx, dy = b[0] - a[0], b[1] - a[1]
        d = math.hypot(dx, dy) or 1
        t = i / n
        w = width / 2 * (1 - t) ** 0.75 * (0.8 + 0.6 * math.sin(math.pi * min(1, t * 1.5)))
        left.append((x - dy / d * w, y + dx / d * w))
        right.append((x + dy / d * w, y - dx / d * w))
    return shape(left + [(*spine[-1], "c")] + right[::-1], fill, 3)


def flame(x0, y0, angle, length, width, wave, phase=0.0):
    """A flame with a brighter heart and a small side tongue."""
    r = math.radians(angle)
    ux, uy = math.cos(r), math.sin(r)

    def spine(reach):
        out = []
        for i in range(17):
            t = i / 16 * reach
            off = wave * math.sin(t * math.tau * 0.95 + phase) * (0.35 + t)
            out.append((x0 + ux * t * length - uy * off, y0 + uy * t * length + ux * off))
        return out

    full = spine(1)
    bx, by = full[6]
    side = math.radians(angle + (38 if wave > 0 else -38))
    branch = [(bx + math.cos(side) * length * 0.34 * t - math.sin(side) * 9 * math.sin(t * 5),
               by + math.sin(side) * length * 0.34 * t + math.cos(side) * 9 * math.sin(t * 5)) for t in (0, 0.25, 0.5, 0.75, 1)]
    return lick(branch, width * 0.45) + lick(full, width) + lick(spine(0.68), width * 0.42, GLOW)


def fire_blaze():
    s = wrapped("fire", 300, width=34)
    for x in (-1, 1):
        mirrored = (lambda a: a) if x > 0 else (lambda a: 180 - a)
        for angle, length, width, wave in ((-38, 120, 44, -16), (4, 215, 66, 24), (38, 190, 56, -22), (70, 215, 46, 20)):
            s += flame(x * 14, 0, mirrored(angle), length, width, x * wave)
    s += circle(0, 0, 36) + circle(0, 0, 29, EMBER) + stone("fire", 0, 0, 22)
    for angle, length in ((-90, 125), (-128, 90), (-52, 90)):
        s += flame(0, -330, angle, length, 40, 12)
    return s + circle(0, -328, 22)


def fire_swirl():
    s = wrapped("fire", 300, width=34)

    def turn(cx, cy, start, sweep, r0, r1, width):
        pts = []
        for i in range(17):
            t = i / 16
            a = math.radians(start + sweep * t)
            r = r0 + (r1 - r0) * t + 9 * math.sin(t * math.tau)
            pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
        return lick(pts, width) + lick(pts[:12], width * 0.4, GLOW)

    for k in range(5):
        s += turn(0, 0, k * 72 + 10, 125, 24, 128 - 16 * (k % 2), 48)
    for k in range(3):  # one fire winds down the grip
        s += lick([(30 * math.sin(k * 2.1 + i * 0.42) * (1 - i / 34), -30 - k * 70 - i * 9) for i in range(18)], 26 - k * 3)
    s += circle(0, 0, 36) + circle(0, 0, 29, EMBER) + stone("fire", 0, 0, 22)
    for k in range(3):
        s += turn(0, -350, k * 120 + 200, 150, 8, 62, 30)
    return s + circle(0, -350, 16)


def fire_wings():
    s = wrapped("fire", 300, width=34)
    for x in (-1, 1):
        for i, (bx, by, angle, length) in enumerate(((132, -6, 30, 130), (104, 2, 52, 175), (72, 8, 68, 215), (40, 10, 82, 170))):
            a = angle if x > 0 else 180 - angle
            s += flame(x * bx, by, a, length, 52 - i * 4, x * (-20 if i % 2 else 20), 0.6)
        s += lick([(x * a, b) for a, b in ((0, -6), (50, -14), (100, -4), (146, -12), (184, -34), (206, -10), (214, 34))], 40)
        s += flame(x * 20, -20, -52 if x > 0 else 232, 130, 36, x * 14)
    s += circle(0, 0, 36) + circle(0, 0, 29, EMBER) + stone("fire", 0, 0, 22)
    s += flame(0, -334, -90, 140, 56, 14)
    return s + circle(0, -332, 22)


def rock(points, fill=FITTING):
    return shape([(*p, "c") for p in points], fill, 4)


def crack(points):
    return line([(*p, "c") for p in points], 2.5)


# earth: rock
def earth_blocks():
    s = wrapped("earth", 280, top=-44, width=46)
    s += rock([(-168, -40), (-120, -62), (-40, -50), (40, -60), (130, -52), (176, -22), (158, 30), (96, 46), (34, 58), (-30, 52), (-110, 44), (-166, 18)])
    s += crack([(-108, -54), (-92, -8), (-118, 18), (-104, 40)]) + crack([(92, -52), (110, -12), (86, 14), (102, 42)]) + crack([(-92, -8), (-56, 2), (-44, 28)])
    s += stone("earth", 0, 0, 30)
    s += rock([(-52, -322), (50, -320), (72, -366), (58, -420), (8, -446), (-48, -432), (-70, -380)])
    return s + crack([(-52, -322), (-10, -368), (-48, -432)]) + crack([(-10, -368), (72, -366)])


def column(x, y0, y1, w, fill=FITTING):
    """One six-sided column of rock."""
    h = w * 0.28
    out = rock([(x - w / 2, y0), (x - w / 2, y1), (x - w / 6, y1 + h), (x + w / 4, y1 + h * 0.8), (x + w / 2, y1 - 2), (x + w / 2, y0 + 3), (x + w / 6, y0 - h), (x - w / 4, y0 - h * 0.8)], fill)
    return out + crack([(x - w / 2, y1), (x - w / 8, y1 - h * 0.6), (x + w / 2, y1 - 2)]) + crack([(x - w / 8, y1 - h * 0.6), (x - w / 8, y0 - h * 0.9)])


def earth_columns():
    s = wrapped("earth", 290, top=-50, width=44)
    for x, y0, y1 in ((-158, -28, 40), (158, -38, 28), (-116, -52, 64), (116, -46, 76), (-74, -40, 34), (74, -56, 40), (-34, -60, 58), (34, -52, 50), (0, -66, 40)):
        s += column(x, y0, y1, 44, FITTING if abs(x) % 84 < 50 else FITTING_DARK)
    s += stone("earth", 0, -4, 31)
    for x, y0, y1, fill in ((-30, -428, -352, FITTING_DARK), (30, -420, -360, FITTING_DARK), (0, -446, -340, FITTING)):
        s += column(x, y0, y1, 42, fill)
    return s


def earth_lintel():
    s = wrapped("earth", 300, top=-60, width=44)
    s += rock([(-96, 40), (96, 40), (120, 26), (188, 26), (188, -112), (138, -112), (138, -34), (96, -34), (72, -56), (-72, -56), (-96, -34), (-138, -34), (-138, -112), (-188, -112), (-188, 26), (-120, 26)])
    for x in (-1, 1):  # square spirals cut into the stone
        s += crack([(x * a, b) for a, b in ((52, -40), (52, 20), (112, 20), (112, -18), (76, -18), (76, 2), (92, 2))])
        s += crack([(x * a, b) for a, b in ((128, 10), (174, 10), (174, -96), (150, -96), (150, -52), (164, -52))])
    s += rock([(-42, 0), (0, 44), (42, 0), (0, -44)], FITTING_DARK) + stone("earth", 0, 0, 23)
    s += rock([(-34, -326), (34, -326), (56, -350), (56, -412), (34, -436), (-34, -436), (-56, -412), (-56, -350)])
    return s + crack([(-32, -356), (32, -356), (32, -408), (-32, -408), (-32, -374), (12, -374), (12, -392)])


def bolt(points, width, fill=FITTING):
    """A zigzag bar that ends in a point."""
    n = len(points) - 1
    left, right = [], []
    for i, (x, y) in enumerate(points[:-1]):
        a, b = points[max(0, i - 1)], points[i + 1]
        dx, dy = b[0] - a[0], b[1] - a[1]
        d = math.hypot(dx, dy) or 1
        w = width / 2 * (1 - 0.6 * i / n)
        left.append((x - dy / d * w, y + dx / d * w, "c"))
        right.append((x + dy / d * w, y - dx / d * w, "c"))
    return shape(left + [(*points[-1], "c")] + right[::-1], fill, 3)


# metal: polished, sharp facets, lightning cut into them
BRIGHT = "#d5d6da"


def facet(points):
    return shape([(*p, "c") for p in points], BRIGHT, 4)


def shine(points):
    pts = [(*p, "c") for p in points]
    return line(pts, 7, "#ffffff", 0.9) + line([(p[0] + 5, p[1] - 5, "c") for p in points], 2, INK, 0.6)


def spark(points):
    return cut([(*p, "c") for p in points], 3.5)


def metal_strike():
    s = wrapped("metal", 320, width=28)
    for x in (-1, 1):
        arm = [(x * a, b) for a, b in ((0, 0), (58, 29), (72, -20), (132, 22), (144, -15), (200, 34))]
        s += bolt(arm, 46, BRIGHT) + spark(arm[:-1])
    s += facet([(0, 46), (34, 0), (0, -46), (-34, 0)]) + stone("metal", 0, 0, 20)
    s += facet([(0, -326), (34, -370), (0, -440), (-34, -370)])
    return s + spark([(-6, -340), (10, -368), (-8, -378), (4, -418)])


def metal_mirror_cross():
    s = wrapped("metal", 320, width=28)
    s += facet(mirror([(0, -44), (34, -18), (170, -13), (196, -30), (262, 0), (196, 30), (170, 13), (34, 20), (0, 62)]))
    for x in (-1, 1):
        s += shine([(x * 36, 3), (x * 248, 0)])
        s += spark([(x * 44, -12), (x * 80, 4), (x * 92, -8), (x * 134, 8), (x * 146, -4), (x * 180, 6)])
    s += facet([(0, 40), (30, 0), (0, -32), (-30, 0)]) + stone("metal", 0, 2, 19)
    return s + facet([(0, -326), (30, -362), (0, -468), (-30, -362)]) + shine([(0, -336), (0, -450)])


def metal_fins():
    s = wrapped("metal", 320, width=28)
    for x in (-1, 1):
        s += facet([(x * a, b) for a, b in ((0, 26), (76, 34), (150, 62), (132, 22), (182, -26), (188, -108), (158, -188), (92, -262), (132, -164), (134, -92), (108, -52), (58, -30), (0, -34))])
        s += shine([(x * 62, 6), (x * 128, -2), (x * 160, -52), (x * 160, -126), (x * 116, -214)])
        s += spark([(x * 40, -12), (x * 84, 16), (x * 98, -2), (x * 140, -24), (x * 148, -76), (x * 172, -92), (x * 146, -160)])
    s += facet([(0, 48), (34, 2), (0, -48), (-34, 2)]) + stone("metal", 0, 0, 20)
    return s + facet(mirror([(0, -336), (16, -340), (40, -330), (18, -376), (0, -440)]))


# water: waves and frost
def water_curls():
    s = wrapped("water", 260, width=28)
    s += both(lambda x: band([(x * 6, 0), (x * 76, x * 8 - 4), (x * 140, 18 + x * 8), (x * 160, 62 + x * 8), (x * 136, 92 + x * 8), (x * 108, 76 + x * 8), (x * 116, 54 + x * 8), (x * 132, 60 + x * 8)], 17, taper=0.6))
    s += band([(12, -12), (80, -50), (106, -140), (66, -240), (6, -292)], 13)
    s += band([(76, -48), (132, -60), (152, -104), (128, -130), (106, -112), (118, -96)], 11, taper=0.55)
    s += band([(-20, -4), (-96, -34), (-112, -88), (-84, -112), (-62, -92), (-76, -76)], 11, taper=0.55)
    s += circle(0, 0, 34) + stone("water", 0, 0, 20)
    return s + band([(0, -320), (30, -334), (36, -366), (14, -386), (-6, -372), (-2, -354), (10, -356)], 17, taper=0.6) + circle(0, -318, 18)


def water_shell():
    s = wrapped("water", 290, width=28)
    s += both(lambda x: band([(x * 40, 2), (x * 118, 6), (x * 160, 2)], 14) + circle(x * 170, 2, 14))
    rim = [(-112, -14)]
    for i in range(1, 8):  # the scalloped lip of the shell
        a = math.pi + math.pi * i / 7
        mid = math.pi + math.pi * (i - 0.5) / 7
        rim.append((math.cos(mid) * 132, math.sin(mid) * 142 - 10))
        rim.append((math.cos(a) * 112, math.sin(a) * 122 - 14, "c"))
    s += shape([(-112, -14, "c"), (-60, 16), (0, 24), (60, 16), (112, -14, "c")] + rim[::-1][1:-1], "#d3dee0", 4)
    for i in range(1, 7):
        a = math.pi + math.pi * i / 7
        s += line([(math.cos(a) * 34, math.sin(a) * 34), (math.cos(a + 0.09) * 76, math.sin(a + 0.09) * 80 - 8), (math.cos(a) * 108, math.sin(a) * 118 - 14)], 3)
    s += circle(0, 0, 36) + stone("water", 0, 0, 21)
    return s + circle(0, -340, 27, "#eef1ee") + circle(-8, -332, 7, "#ffffff", 2)


def fist(top):
    """An armored hand on the grip, seen from the side: the knuckles to the right, the thumb to the left."""
    steel = "#a9adb3"
    s = shape([(-30, top, "c"), (38, top - 4), (60, top - 20), (64, top - 88), (48, top - 108), (-28, top - 110, "c"), (-50, top - 82), (-50, top - 26)], steel, 4)
    for k in (1, 2, 3):  # four fingers
        y = top - k * 27
        s += line([(-6, y), (28, y - 3), (62, y)], 3)
    return s + shape([(-46, top - 14), (-12, top - 4), (14, top - 26), (2, top - 40), (-30, top - 28), (-52, top - 34)], steel, 3)


def shell_cut():
    """The shell hilt cut from the side: one armored hand in the shell, the other below it."""
    s = shape([(-7, 24, "c"), (7, 24, "c"), (4, 120, "c"), (-4, 120, "c")], "#e9e6dd", 3)
    s += wrapped("water", 290, width=28) + fist(-26) + fist(-176)
    s += both(lambda x: band([(x * 8, 16), (x * 58, 10), (x * 96, -20), (x * 112, -70), (x * 114, -118), (x * 108, -150)], 14, "#d3dee0"))
    s += circle(0, 2, 24) + stone("water", 0, 2, 15)
    return s + circle(0, -340, 27, "#eef1ee") + circle(-8, -332, 7, "#ffffff", 2)


def water_tides():
    s = wrapped("water", 290, width=28)
    for k in (-1, 0, 1):  # three streams that meet at the two ends
        s += band([(x, k * 46 * (1 - (x / 168) ** 2) + 12 * math.sin(x / 26)) for x in range(-168, 169, 14)], 12)
    s += circle(-168, -12 * math.sin(168 / 26), 14) + circle(168, 12 * math.sin(168 / 26), 14)
    s += circle(0, 0, 34) + stone("water", 0, 0, 21)
    s += shape([(0, -316, "c"), (20, -346), (32, -378), (18, -402), (0, -408), (-18, -402), (-32, -378), (-20, -346)], FITTING, 4)
    return s + line([(-22, -380), (-8, -368), (8, -386), (22, -374)], 3)


SCHOOLS = [
    ("wood", "Wood", [("Leaf", wood_leaf), ("Long leaf", wood_long), ("Waisted leaf", wood_waist)],
     [("Spread roots", wood_spread), ("Braid", wood_braid), ("Knot", wood_knot), ("Heartwood bar", wood_heart), ("Two leaves", wood_leaves)]),
    ("fire", "Fire", [("Tongues", fire_tongues), ("Cleaver", fire_cleaver), ("Sabre", fire_sabre)],
     [("Blaze", fire_blaze), ("Swirl", fire_swirl), ("Wings", fire_wings)]),
    ("earth", "Earth", [("Slab", earth_slab), ("Steps", earth_steps), ("Shoulders", earth_shoulders)],
     [("One rock", earth_blocks), ("Columns", earth_columns), ("Carved stone", earth_lintel)]),
    ("metal", "Metal", [("Needle", metal_needle), ("Barbs", metal_barbs), ("Knot", metal_knot)],
     [("Strike", metal_strike), ("Mirror cross", metal_mirror_cross), ("Fins", metal_fins)]),
    ("water", "Water", [("Current", water_current), ("Crest", water_crest), ("Ripple", water_ripple)],
     [("Curls", water_curls), ("Shell", water_shell), ("Three tides", water_tides)]),
]

# what Nico has not approved: (school, "b" blade or "h" hilt, number)
OPEN = [("wood", "h", 3), ("wood", "h", 4), ("wood", "h", 5), ("water", "h", 2), ("water", "h", 3)]
# three ideas for one place
LABEL = {("wood", "h", 3): "3a", ("wood", "h", 4): "3b", ("wood", "h", 5): "3c"}


def svg(box, body, cls, label):
    return f'<svg viewBox="{box}" class="{cls}" role="img" aria-label="{label}">{body}</svg>'


def page():
    rows = ""
    for element, name, blades, hilts in SCHOOLS:
        key = name[0] if element != "water" else "A"
        for kind, word, parts in (("b", "blade", blades), ("h", "hilt", hilts)):
            cards = ""
            for school, k, i in OPEN:
                if (school, k) != (element, kind):
                    continue
                title, make = parts[i - 1]
                # each new part is shown with an approved partner
                b, h = (make(), hilts[0][1]()) if kind == "b" else (blades[0][1](), make())
                uid = f"{key}{kind}{i}"
                whole = svg(f"{PERSON_X - 240} {-TOP} {HALF - PERSON_X + 270} {TOP - BOTTOM}", person() + f'<g id="{uid}w">{b}{h}</g>', "whole", f"{name} {word} {i} on a sword")
                if kind == "b":
                    near = svg(f"-200 {-TOP} 400 {TOP + 10}", b, "near", f"{name} blade {i}")
                elif (element, i) == ("water", 2):
                    near = svg("-190 -140 380 520", shell_cut(), "near boxed", "The shell cut from the side, with two armored hands")
                else:
                    near = svg("-280 -420 560 910", f'<use href="#{uid}w"/>', "near boxed", f"{name} hilt {i}")
                cards += f'<figure><div class="pair">{whole}{near}</div><figcaption><b>{key} {word} {LABEL.get((school, k, i), i)}</b> {title}</figcaption></figure>'
            if cards:
                rows += f'<section><h2 class="{element}">{name} <small>new {word}s</small></h2><div class="row">{cards}</div></section>'
    return TEMPLATE.replace("{rows}", rows)


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Great sword rework</title>
<meta name="claude:search" content="Line drawings of new hilts for the default great swords of the fantasy world Ordaren. Each new part is shown on a whole sword beside a person, and close up.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  /* a sheet of parts on paper: for each school the blades, the hilts and then every mix */
  :root { --paper: """ + PAPER + """; --ink: """ + INK + """; --dim: #6b6152; --rule: #c9bc9e; --font: "Iowan Old Style", Palatino, Georgia, serif; color-scheme: light; }
  body { margin: 0; padding: 20px 16px 40px; background: var(--paper); color: var(--ink); font: 15px/1.45 var(--font); }
  main { max-width: 1300px; margin: 0 auto; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  p { margin: 0; color: var(--dim); max-width: 65ch; }
  h2 { font-size: 20px; margin: 36px 0 10px; padding-bottom: 6px; border-bottom: 3px solid var(--element); }
  h2 small { font-weight: normal; font-size: 14px; color: var(--dim); margin-left: 8px; }
  h3 { font-size: 15px; margin: 18px 0 6px; }
  .wood { --element: #2f9e55; } .fire { --element: #d2421f; } .earth { --element: #dd9416; } .metal { --element: #8150d0; } .water { --element: #2279c9; }
  .row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .pair { display: grid; grid-template-columns: 1.5fr 1fr; align-items: end; gap: 4px; }
  figure { margin: 0; }
  svg { width: 100%; height: auto; display: block; }
  .boxed { border: 1px solid var(--rule); border-radius: 6px; align-self: center; }
  figcaption { color: var(--dim); }
  figcaption b { color: var(--ink); margin-right: 4px; }
  @media (max-width: 900px) { .row { grid-template-columns: minmax(0, 1fr); } figure { max-width: 520px; } }
</style>
</head>
<body>
<main>
<h1>Great sword rework</h1>
<p>Only the parts that are still open. Each hilt is on blade 1 of its school. Water hilt 2 is cut from the side, to show that the hands fit.</p>
{rows}
</main>
</body>
</html>
"""

if __name__ == "__main__":
    pathlib.Path(__file__).with_name("parts.html").write_text(page())
