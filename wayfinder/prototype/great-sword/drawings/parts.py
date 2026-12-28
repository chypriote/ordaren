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


def wood_fork():
    s = wrapped("wood", 300, width=32)

    def sawn(x, y, rx, angle):
        """The cut end of a limb, with its rings."""
        turn = f'transform="rotate({angle} {x} {-y})"'
        out = f'<ellipse cx="{x}" cy="{-y}" rx="{rx}" ry="{rx * 0.45:.0f}" fill="#dccfae" stroke="{INK}" stroke-width="3" {turn}/>'
        return out + f'<ellipse cx="{x}" cy="{-y}" rx="{rx * 0.5:.0f}" ry="{rx * 0.2:.0f}" fill="none" stroke="{INK}" stroke-width="2" {turn}/>'

    for x, top, out in ((-1, 196, 0), (1, 232, 8)):  # two thick limbs of one fork, not quite alike
        s += band([(x * 66, 24), (x * (112 + out), 34), (x * (138 + out), 58)], 24, taper=0.3) + sawn(x * (138 + out), 58, 10, x * 50)
        s += band([(0, -26), (x * 56, -16), (x * 88, 34), (x * (94 + out), 108), (x * (108 + out), top)], 64, taper=0.3)
        s += sawn(x * (108 + out), top, 23, x * 14)
        s += line([(x * 22, -30), (x * 66, -8), (x * 84, 42), (x * (90 + out), 110), (x * (102 + out), top - 26)], 2.5)
        s += line([(x * 40, -4), (x * 74, 34), (x * (80 + out), 96)], 2)
    s += circle(0, 0, 38) + circle(0, 0, 29, FITTING_DARK) + stone("wood", 0, 0, 21)
    s += shape([(-30, -322), (20, -316), (46, -346), (36, -388), (2, -400), (-34, -386), (-44, -352)], FITTING, 4)
    for r in (24, 13, 5):
        s += f'<ellipse cx="3" cy="{356}" rx="{r}" ry="{r * 0.8:.0f}" fill="none" stroke="{INK}" stroke-width="2.5"/>'
    return s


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


def earth_geode():
    s = wrapped("earth", 300, top=-60, width=44)

    def geode(cx, cy, rx, ry, teeth):
        """A rough nodule, split open: rings of agate and crystals that grow to the middle."""
        def oval(k, jag=0.0, n=18):
            return [(cx + math.cos(i * math.tau / n) * rx * (k + jag * math.sin(i * 2.7)), cy + math.sin(i * math.tau / n) * ry * (k + jag * math.cos(i * 1.9)), "c") for i in range(n)]

        out = rock(oval(1, 0.08), FITTING_DARK)
        out += shape(oval(0.82, 0.03), "#d9c9a4", 3) + shape(oval(0.7, 0.04), "#a9986f", 2) + shape(oval(0.6, 0.05), "#5a4630", 2)
        for i in range(teeth):
            a = i * math.tau / teeth
            def at(turn, k):
                return (cx + math.cos(a + turn) * rx * k, cy + math.sin(a + turn) * ry * k, "c")
            half = math.pi / teeth
            out += shape([at(-half, 0.6), at(0, 0.34 + 0.08 * (i % 3)), at(half, 0.6)], "#efcd86", 2)
        return out

    s += geode(0, 0, 180, 68, 22) + stone("earth", 0, 0, 25)
    return s + geode(0, -385, 62, 64, 11) + circle(0, -385, 8, "#dd9416", 3)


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
        arm = [(x * a, b) for a, b in ((0, 0), (78, 32), (96, -22), (176, 24), (192, -16), (268, 38))]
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


def water_breaker():
    s = wrapped("water", 290, width=28)
    for x in (-1, 1):  # two heavy waves that break toward the blade, away from the hand
        def at(pts):
            return [(x * p[0], *p[1:]) for p in pts]

        s += shape(at([(0, -30), (86, -40), (152, -18), (190, 34), (188, 100), (158, 144), (112, 154), (76, 132), (66, 100, "c"), (90, 112),
                       (96, 88, "c"), (112, 112), (128, 94, "c"), (136, 116), (150, 88), (138, 52), (100, 30), (50, 26), (0, 30)]), "#d3dee0", 4)
        s += line(at([(30, -8), (96, -12), (150, 12), (168, 62), (156, 108), (128, 132), (96, 128)]), 4)
        s += line(at([(36, 10), (90, 6), (132, 26), (150, 60)]), 3)
    s += circle(0, 0, 36) + stone("water", 0, 0, 21)
    return s + shape([(-20, -318, "c"), (20, -318, "c"), (38, -358), (26, -392), (0, -404), (-26, -392), (-38, -358)], "#d3dee0", 4) + line([(-22, -362), (-8, -386), (12, -386)], 3)


ICE = "#dbe6e8"


def water_frost():
    s = wrapped("water", 290, width=28)
    for x in (-1, 1):  # ice grows toward the blade only; the side of the hand is smooth
        for bx, tx, ty, w in ((44, 62, 176, 36), (82, 124, 134, 34), (122, 176, 92, 32), (150, 208, 44, 28)):
            px, py = -(ty - 6) / math.hypot(tx - bx, ty - 6) * w / 2, (tx - bx) / math.hypot(tx - bx, ty - 6) * w / 2
            s += rock([(x * (bx - px), 6 - py), (x * (tx - px * 0.45), ty - py * 0.45 - 16), (x * tx, ty), (x * (tx + px * 0.45), ty + py * 0.45 - 16), (x * (bx + px), 6 + py)], ICE)
            s += crack([(x * bx, 10), (x * (tx - (tx - bx) * 0.12), ty - 22)])
    s += shape([(-184, 4), (-150, 24, "c"), (150, 24, "c"), (184, 4), (158, -24), (90, -36), (0, -40), (-90, -36), (-158, -24)], ICE, 4)
    s += line([(-140, -8), (-60, -20), (60, -20), (140, -8)], 3, "#ffffff")
    s += rock([(0, 44), (36, 0), (0, -42), (-36, 0)], ICE) + stone("water", 0, 0, 21)
    return s + shape([(-18, -318, "c"), (18, -318, "c"), (34, -362), (22, -396), (0, -408), (-22, -396), (-34, -362)], ICE, 4) + line([(-20, -366), (-8, -390), (8, -392)], 4, "#ffffff")


SCHOOLS = [
    ("wood", "Wood", [("Leaf", wood_leaf), ("Long leaf", wood_long), ("Waisted leaf", wood_waist)],
     [("Spread roots", wood_spread), ("Braid", wood_braid), ("Forked limb", wood_fork)]),
    ("fire", "Fire", [("Tongues", fire_tongues), ("Cleaver", fire_cleaver), ("Sabre", fire_sabre)],
     [("Blaze", fire_blaze), ("Swirl", fire_swirl), ("Wings", fire_wings)]),
    ("earth", "Earth", [("Slab", earth_slab), ("Steps", earth_steps), ("Shoulders", earth_shoulders)],
     [("One rock", earth_blocks), ("Columns", earth_columns), ("Geode", earth_geode)]),
    ("metal", "Metal", [("Needle", metal_needle), ("Barbs", metal_barbs), ("Knot", metal_knot)],
     [("Strike", metal_strike), ("Mirror cross", metal_mirror_cross), ("Fins", metal_fins)]),
    ("water", "Water", [("Current", water_current), ("Crest", water_crest), ("Ripple", water_ripple)],
     [("Curls", water_curls), ("Breaker", water_breaker), ("Frost crown", water_frost)]),
]

# what Nico has not approved: (school, "b" blade or "h" hilt, number)
OPEN = [("wood", "h", 3), ("fire", "h", 2), ("earth", "h", 3), ("metal", "h", 1),
        ("water", "b", 1), ("water", "b", 2), ("water", "b", 3), ("water", "h", 2), ("water", "h", 3)]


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
                else:
                    near = svg("-280 -420 560 910", f'<use href="#{uid}w"/>', "near boxed", f"{name} hilt {i}")
                cards += f'<figure><div class="pair">{whole}{near}</div><figcaption><b>{key} {word} {i}</b> {title}</figcaption></figure>'
            if cards:
                rows += f'<section><h2 class="{element}">{name} <small>new {word}s</small></h2><div class="row">{cards}</div></section>'
    return TEMPLATE.replace("{rows}", rows)


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Great sword rework</title>
<meta name="claude:search" content="Line drawings of new hilts and water blades for the default great swords of the fantasy world Ordaren. Each new part is shown on a whole sword beside a person, and close up.">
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
<p>Only the parts that changed. A new hilt is on blade 1 of its school, and a new water blade is on water hilt 1.</p>
{rows}
</main>
</body>
</html>
"""

if __name__ == "__main__":
    pathlib.Path(__file__).with_name("parts.html").write_text(page())
