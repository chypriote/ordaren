"""PROTOTYPE, throwaway. The default great swords as parts: blades and hilts that mix.

Run `python3 parts.py` in this folder. It writes parts.html. Each school has 3 blades with its element
engraved and 3 hilts that grow from its element. The shapes of the helpers are in draw.py.
"""
import math
import pathlib

from draw import (FITTING, FITTING_DARK, INK, PAPER, PERSON_X, TOP, BOTTOM, HALF,
                  band, blade, circle, grip, leaf, line, person, ring, shape, stone, mirror)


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
    for k, amp in ((0, 8), (math.pi, 8)):
        out += cut([(x_at(mid, y) + amp * math.sin(y / 55 + k), y) for y in range(50, int(top) - 130, 28)], 3)
    for y in range(190, int(top) - 250, 260):  # a curl of a wave
        c = x_at(mid, y)
        out += cut([(c - 4, y), (c + 12, y + 30), (c + 8, y + 60), (c - 8, y + 62), (c - 8, y + 44), (c + 1, y + 40)], 3)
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


def water_plain():
    return engraved("water", [(24, 30), (22, 200), (20, 700), (14, 1100), (0, 1390, "c")])


def water_flow():
    return engraved("water", [(24, 30), (40, 110), (18, 210), (32, 320), (20, 450), (18, 900), (13, 1150), (0, 1410, "c")])


def water_hooks():
    return engraved("water", [(24, 30), (54, 70, "c"), (26, 90), (22, 130, "c"), (20, 600), (16, 1100), (27, 1180), (0, 1420, "c")])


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


def wood_arms():
    s = wrapped("wood", 300, width=30)
    s += both(lambda x: band([(x * 0, -14), (x * 70, 6), (x * 140, -4), (x * 188, -44), (x * 186, -110), (x * 152, -124)], 24, taper=0.75)
              + band([(x * 30, 0), (x * 84, 40), (x * 122, 92), (x * 110, 140)], 13, taper=0.85)
              + band([(x * 112, -2), (x * 90, -70), (x * 46, -118), (x * 8, -210), (-x * 16, -282), (x * 6, -330)], 13, taper=0.2)
              + band([(x * 180, -38), (x * 214, -24), (x * 226, 8)], 8, taper=0.85))
    s += circle(0, -2, 34) + stone("wood", 0, -2, 20)
    s += circle(0, -340, 18)
    return s + both(lambda x: band([(0, -340), (x * 34, -372), (x * 20, -410), (x * 4, -430)], 15, taper=0.85))


def tongue(x, pts, width):
    """A flame: a band that ends in a point."""
    return band([(x * a, b) for a, b in pts], width, taper=0.97)


# fire: flames
def fire_rise():
    s = wrapped("fire", 300, width=34)
    s += both(lambda x: tongue(x, [(0, -20), (60, -26), (130, -4), (170, 50), (156, 110), (176, 160)], 46)
              + tongue(x, [(20, -6), (66, 20), (96, 70), (80, 120), (98, 165)], 30)
              + tongue(x, [(10, 10), (44, 56), (32, 104), (48, 150)], 22))
    s += circle(0, -4, 34) + stone("fire", 0, -4, 22)
    s += both(lambda x: tongue(x, [(2, -335), (30, -356), (32, -390), (14, -412), (20, -440)], 30))
    return s + tongue(1, [(0, -325), (6, -370), (-6, -405), (2, -450)], 26)


def fire_cup():
    s = wrapped("fire", 300, width=34)
    s += both(lambda x: tongue(x, [(0, 6), (80, 14), (140, -10), (150, -66), (112, -104), (124, -148)], 42)
              + tongue(x, [(20, -20), (72, -40), (88, -86), (58, -130), (70, -184)], 30)
              + tongue(x, [(30, 8), (80, 50), (84, 96), (108, 126)], 24))
    s += circle(0, 0, 36) + stone("fire", 0, 0, 23)
    return s + circle(0, -342, 26) + both(lambda x: tongue(x, [(10, -350), (44, -346), (52, -316), (40, -286)], 18))


def fire_burst():
    s = wrapped("fire", 290, width=36)
    for a, length in ((12, 190), (42, 130), (-28, 150), (72, 120), (-62, 90)):
        r = math.radians(a)
        s += both(lambda x: tongue(x, [(math.cos(r) * t * length + 16 * math.sin(t * 7) * -math.sin(r), math.sin(r) * t * length + 16 * math.sin(t * 7) * math.cos(r)) for t in (0, 0.25, 0.5, 0.75, 1)], 32))
    s += circle(0, 0, 40) + stone("fire", 0, 0, 25)
    for a in (-150, -120, -90, -60, -30):
        r = math.radians(a)
        s += tongue(1, [(0, -325), (math.cos(r) * 40 + 8, -325 + math.sin(r) * 40), (math.cos(r) * 80, -325 + math.sin(r) * 92)], 24)
    return s + circle(0, -322, 20)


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


def earth_boulders():
    s = wrapped("earth", 290, top=-36, width=42)
    for x in (-1, 1):
        s += rock([(x * 70, -44), (x * 128, -60), (x * 176, -30), (x * 180, 24), (x * 140, 56), (x * 96, 40), (x * 72, 6)], FITTING_DARK)
        s += rock([(x * 24, -36), (x * 76, -44), (x * 104, -10), (x * 94, 34), (x * 56, 62), (x * 22, 40)])
        s += crack([(x * 128, -60), (x * 134, -6), (x * 180, 24)]) + crack([(x * 24, -36), (x * 62, 4), (x * 94, 34)])
    s += rock([(-38, 0), (-20, 46), (20, 48), (40, 4), (22, -42), (-22, -44)]) + stone("earth", 0, 0, 27)
    for x, y, r in ((-30, -370, 38), (32, -366, 36), (0, -418, 42)):
        s += rock([(x + r * math.cos(a) * (1 + 0.18 * math.sin(a * 3)), y + r * math.sin(a)) for a in (i * math.tau / 7 for i in range(7))])
    return s


def earth_layers():
    s = wrapped("earth", 290, top=-58, width=44)
    for i, (w, y) in enumerate(((186, 40), (164, 14), (176, -12), (132, -38))):
        s += rock([(-w, y - 20), (-w + 14, y + 6), (-20, y + 10), (w - 30, y + 4), (w, y - 8), (w - 22, y - 24), (10, y - 20)], FITTING if i % 2 == 0 else FITTING_DARK)
    s += stone("earth", 0, -4, 30)
    for i, (w, y) in enumerate(((44, -352), (70, -376), (62, -402), (38, -428))):
        s += rock([(-w, y - 12), (-w + 12, y + 12), (w - 6, y + 10), (w, y - 14)], FITTING if i % 2 == 0 else FITTING_DARK)
    return s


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


# metal: lightning
def metal_zigzag():
    s = wrapped("metal", 320, width=28)
    s += both(lambda x: bolt([(0, 0), (x * 74, 22), (x * 104, -14), (x * 180, 14), (x * 236, -20)], 26)
              + bolt([(x * 74, 22), (x * 70, 68), (x * 102, 74), (x * 94, 140)], 16))
    s += rock([(0, 50), (36, 0), (0, -46), (-36, 0)]) + stone("metal", 0, 0, 22)
    return s + bolt([(0, -345), (16, -378), (-10, -392), (6, -450)], 34)


def metal_fork():
    s = wrapped("metal", 320, width=28)
    s += both(lambda x: bolt([(0, -10), (x * 60, -6), (x * 86, 30), (x * 108, 22), (x * 128, 150)], 34)
              + bolt([(x * 60, -6), (x * 126, -30), (x * 148, -4), (x * 214, -36)], 20)
              + bolt([(x * 20, 10), (x * 46, 50), (x * 36, 66), (x * 58, 112)], 16))
    s += circle(0, -4, 36) + stone("metal", 0, -4, 22)
    return s + both(lambda x: bolt([(0, -342), (x * 30, -356), (x * 24, -382), (x * 52, -426)], 20)) + circle(0, -342, 20)


def metal_cage():
    s = wrapped("metal", 320, width=28)
    s += both(lambda x: bolt([(0, 6), (x * 90, 0), (x * 130, 22), (x * 226, 10)], 20)
              + bolt([(x * 130, 22), (x * 144, -54), (x * 108, -66), (x * 118, -150), (x * 68, -168), (x * 66, -250), (x * 10, -348)], 18)
              + bolt([(x * 14, 16), (x * 38, 46), (x * 24, 62), (x * 30, 118)], 14))
    s += rock([(0, 44), (38, 8), (20, -36), (-20, -36), (-38, 8)]) + stone("metal", 0, 4, 21)
    return s + rock([(0, -332), (28, -370), (0, -428), (-28, -370)])


# water: waves and frost
def water_curls():
    s = wrapped("water", 260, width=28)
    s += both(lambda x: band([(x * 6, 0), (x * 76, x * 8 - 4), (x * 140, 18 + x * 8), (x * 160, 62 + x * 8), (x * 136, 92 + x * 8), (x * 108, 76 + x * 8), (x * 116, 54 + x * 8), (x * 132, 60 + x * 8)], 17, taper=0.6))
    s += band([(12, -12), (80, -50), (106, -140), (66, -240), (6, -292)], 13)
    s += band([(76, -48), (132, -60), (152, -104), (128, -130), (106, -112), (118, -96)], 11, taper=0.55)
    s += band([(-20, -4), (-96, -34), (-112, -88), (-84, -112), (-62, -92), (-76, -76)], 11, taper=0.55)
    s += circle(0, 0, 34) + stone("water", 0, 0, 20)
    return s + band([(0, -320), (30, -334), (36, -366), (14, -386), (-6, -372), (-2, -354), (10, -356)], 17, taper=0.6) + circle(0, -318, 18)


def water_frost():
    s = wrapped("water", 280, width=28)

    def crystal(x0, y0, angle, length):
        r = math.radians(angle)
        tip = (x0 + math.cos(r) * length, y0 + math.sin(r) * length)
        out = rock([(x0 - math.sin(r) * 9, y0 + math.cos(r) * 9), tip, (x0 + math.sin(r) * 9, y0 - math.cos(r) * 9)])
        for at in (0.45, 0.7):
            bx, by = x0 + math.cos(r) * length * at, y0 + math.sin(r) * length * at
            for side in (-1, 1):
                b = math.radians(angle + side * 48)
                out += rock([(bx - math.sin(b) * 5, by + math.cos(b) * 5), (bx + math.cos(b) * length * 0.24, by + math.sin(b) * length * 0.24), (bx + math.sin(b) * 5, by - math.cos(b) * 5)])
        return out

    for a, length in ((0, 186), (180, 186), (55, 112), (125, 112), (-55, 112), (-125, 112)):
        s += crystal(0, 0, a, length)
    s += circle(0, 0, 36) + stone("water", 0, 0, 21)
    for a in (-30, -90, -150, 30, 150):
        s += crystal(0, -340, a, 74)
    return s + circle(0, -340, 20)


def water_stream():
    s = wrapped("water", 300, width=28)
    s += band([(-176, -26), (-116, 12), (-50, -4), (50, 6), (116, -12), (176, 26)], 17)
    s += band([(-140, -6), (-108, 44), (-40, 34), (40, -30), (62, -90), (22, -132), (-46, -152), (-56, -202), (-6, -234), (44, -254), (38, -300), (4, -326)], 22, "#d9d8d0", taper=0.2)
    s += band([(150, 12), (138, -60), (86, -108), (58, -170), (8, -208), (-40, -252), (-22, -298)], 13, "#d9d8d0", taper=0.5)
    s += circle(0, 2, 30) + stone("water", 0, 2, 18)
    return s + shape(mirror([(0, -388, "c"), (30, -354), (22, -318, "c"), (0, -308)]))


SCHOOLS = [
    ("wood", "Wood", "Leaf veins cut into the blade. Roots of metal make the hilt.",
     [("Leaf", wood_leaf), ("Long leaf", wood_long), ("Waisted leaf", wood_waist)],
     [("Spread roots", wood_spread), ("Braid", wood_braid), ("Long arms", wood_arms)]),
    ("fire", "Fire", "Flames cut into the blade. Tongues of flame make the hilt.",
     [("Tongues", fire_tongues), ("Cleaver", fire_cleaver), ("Sabre", fire_sabre)],
     [("Rising", fire_rise), ("Cup", fire_cup), ("Burst", fire_burst)]),
    ("earth", "Earth", "Layers and cracks cut into the blade. Blocks of rock make the hilt.",
     [("Slab", earth_slab), ("Steps", earth_steps), ("Shoulders", earth_shoulders)],
     [("One rock", earth_blocks), ("Boulders", earth_boulders), ("Layers", earth_layers)]),
    ("metal", "Metal", "Lightning cut into the blade. Bolts make the hilt.",
     [("Needle", metal_needle), ("Barbs", metal_barbs), ("Knot", metal_knot)],
     [("Zigzag", metal_zigzag), ("Fork", metal_fork), ("Cage", metal_cage)]),
    ("water", "Water", "Waves cut into the blade. Water or ice makes the hilt.",
     [("Straight", water_plain), ("Flowing", water_flow), ("Hooks", water_hooks)],
     [("Curls", water_curls), ("Frost", water_frost), ("Stream", water_stream)]),
]


def svg(box, body, cls, label):
    return f'<svg viewBox="{box}" class="{cls}" role="img" aria-label="{label}">{body}</svg>'


def page():
    rows = ""
    for element, name, rule, blades, hilts in SCHOOLS:
        key = name[0] if element != "water" else "A"
        defs = "".join(f'<g id="{key}b{i}">{make()}</g>' for i, (_, make) in enumerate(blades, 1))
        defs += "".join(f'<g id="{key}h{i}">{make()}</g>' for i, (_, make) in enumerate(hilts, 1))

        def use(part):
            return f'<use href="#{key}{part}"/>'

        blade_cells = "".join(
            f'<figure>{svg(f"-190 {-TOP} 380 {TOP + 10}", use(f"b{i}"), "blade", f"{name} blade {i}")}<figcaption><b>{key} blade {i}</b> {title}</figcaption></figure>'
            for i, (title, _) in enumerate(blades, 1))
        hilt_cells = "".join(
            f'<figure>{svg("-250 -420 500 910", use(f"b{i}") + use(f"h{i}"), "hilt", f"{name} hilt {i}")}<figcaption><b>{key} hilt {i}</b> {title}</figcaption></figure>'
            for i, (title, _) in enumerate(hilts, 1))
        mixes = "".join(
            f'<figure>{svg(f"-250 {-TOP} 500 {TOP - BOTTOM}", use(f"b{b}") + use(f"h{h}"), "mix", f"{name}, blade {b} with hilt {h}")}<figcaption>{b} + {h}</figcaption></figure>'
            for b in (1, 2, 3) for h in (1, 2, 3))
        scale = svg(f"{PERSON_X - 240} {-TOP} 480 {TOP - BOTTOM}", person(), "who", "A person of 1.75 m")
        rows += f'''<section><h2 class="{element}">{name} <small>{rule}</small></h2>
<svg width="0" height="0" style="position:absolute"><defs>{defs}</defs></svg>
<div class="parts">{blade_cells}{hilt_cells}</div>
<h3>The nine swords from these parts</h3>
<div class="mixes"><figure>{scale}<figcaption>1.75 m</figcaption></figure>{mixes}</div></section>'''
    return TEMPLATE.replace("{rows}", rows)


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Default great swords</title>
<meta name="claude:search" content="Line drawings of the default great swords of the five sword schools of the fantasy world Ordaren: wood, fire, earth, metal and water. Each school has three engraved blades, three hilts and the nine swords that they make together.">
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
  .parts { display: grid; grid-template-columns: repeat(3, minmax(0, 0.55fr)) repeat(3, minmax(0, 1fr)); gap: 10px; align-items: end; }
  .mixes { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 4px; align-items: end; }
  figure { margin: 0; text-align: center; }
  svg { width: 100%; height: auto; display: block; }
  .hilt { border: 1px solid var(--rule); border-radius: 6px; }
  figcaption { color: var(--dim); font-size: 13px; }
  figcaption b { display: block; color: var(--ink); }
  @media (max-width: 800px) { .parts { grid-template-columns: repeat(3, minmax(0, 1fr)); } .mixes { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
</style>
</head>
<body>
<main>
<h1>Default great swords</h1>
<p>Each school has three engraved blades and three hilts. Any blade goes with any hilt. Name a part to keep, change or drop, such as “W hilt 2”.</p>
{rows}
</main>
</body>
</html>
"""

if __name__ == "__main__":
    pathlib.Path(__file__).with_name("parts.html").write_text(page())
