"""PROTOTYPE, throwaway. Draws the 2D designs of the great swords into index.html.

Run `python3 draw.py` in this folder. Units are millimeters. The middle of the guard is at (0, 0),
the tip goes up (+y). All swords have one scale, so their sizes compare.
"""
import math
import pathlib

INK = "#2a241d"
STEEL, SHADE, FITTING, FITTING_DARK, LEATHER = "#e9e6dd", "#c3bfb3", "#cbbd9b", "#8f8266", "#6a5642"
PAPER = "#efe6d2"


# ---------- paths ----------
def pts_to_path(points, closed=True):
    """A smooth line through the points. A point with a third value "c" is a sharp corner."""
    n = len(points)
    P = [(p[0], -p[1]) for p in points]
    sharp = [len(p) > 2 for p in points]

    def get(i):
        return P[i % n] if closed else P[max(0, min(n - 1, i))]

    d = f"M{P[0][0]:.1f} {P[0][1]:.1f}"
    for i in range(n if closed else n - 1):
        a, b = get(i), get(i + 1)
        before = a if sharp[i % n] else get(i - 1)
        after = b if sharp[(i + 1) % n] else get(i + 2)
        c1 = (a[0] + (b[0] - before[0]) / 6, a[1] + (b[1] - before[1]) / 6)
        c2 = (b[0] - (after[0] - a[0]) / 6, b[1] - (after[1] - a[1]) / 6)
        d += f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {b[0]:.1f} {b[1]:.1f}"
    return d + ("Z" if closed else "")


def shape(points, fill=FITTING, width=4, holes=(), extra=""):
    d = pts_to_path(points) + "".join(pts_to_path(h) for h in holes)
    return f'<path d="{d}" fill="{fill}" fill-rule="evenodd" stroke="{INK}" stroke-width="{width}" stroke-linejoin="round" {extra}/>'


def line(points, width=3, color=INK, opacity=1):
    return f'<path d="{pts_to_path(points, False)}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" opacity="{opacity}"/>'


def band(points, width, fill=FITTING, taper=0.0):
    """A round bar along a line: a branch, a ribbon, a bar of a hilt. taper 1 ends in a point."""
    left, right = [], []
    n = len(points)
    for i, (x, y, *_) in enumerate(points):
        a, b = points[max(0, i - 1)], points[min(n - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        length = math.hypot(dx, dy) or 1
        w = width / 2 * (1 - taper * i / (n - 1))
        left.append((x - dy / length * w, y + dx / length * w))
        right.append((x + dy / length * w, y - dx / length * w))
    return shape(left + right[::-1], fill, 3)


def circle(x, y, r, fill=FITTING, width=4):
    return f'<circle cx="{x}" cy="{-y}" r="{r}" fill="{fill}" stroke="{INK}" stroke-width="{width}"/>'


def ring(x, y, rx, ry, width, angle=0, fill=FITTING):
    """An open ring, such as a chain link."""
    body = f'cx="{x}" cy="{-y}" rx="{rx}" ry="{ry}" fill="none" transform="rotate({angle} {x} {-y})"'
    return f'<ellipse {body} stroke="{INK}" stroke-width="{width + 6}"/><ellipse {body} stroke="{fill}" stroke-width="{width}"/>'


def mirror(half):
    """A full outline from its right half, listed from bottom to top."""
    left = [(-p[0], *p[1:]) for p in reversed(half) if abs(p[0]) > 0.01]
    return list(half) + left


def leaf(x, y, angle, length, wide, fill=FITTING):
    a = math.radians(angle)
    ux, uy = math.cos(a), math.sin(a)

    def at(along, across):
        return (x + ux * along - uy * across, y + uy * along + ux * across)

    outline = [(*at(0, 0), "c"), at(length * 0.35, wide), at(length * 0.7, wide * 0.65), (*at(length, 0), "c"), at(length * 0.7, -wide * 0.65), at(length * 0.35, -wide)]
    return shape(outline, fill, 3) + line([at(0, 0), at(length * 0.8, 0)], 2)


def stone(element, x=0, y=0, r=24):
    colour = {"wood": "#2f9e55", "fire": "#d2421f", "earth": "#dd9416", "metal": "#8150d0", "water": "#2279c9"}[element]
    facets = [(x, y + r * 1.25, "c"), (x + r, y, "c"), (x, y - r * 1.25, "c"), (x - r, y, "c")]
    inner = [(x, y + r * 0.62, "c"), (x + r * 0.5, y, "c"), (x, y - r * 0.62, "c"), (x - r * 0.5, y, "c")]
    return shape(facets, colour, 4) + shape(inner, "#ffffff", 2, extra='fill-opacity=".55"') + "".join(
        line([a[:2], b[:2]], 2) for a, b in zip(facets, inner))


def grip(length, top=-28, width=34, turns=None, fill=LEATHER):
    w = width / 2
    body = shape([(-w, top, "c"), (w, top, "c"), (w * 0.82, top - length, "c"), (-w * 0.82, top - length, "c")], fill, 4)
    turns = turns or int(length / 24)
    for i in range(turns):
        y = top - (i + 0.3) * length / turns
        body += line([(-w * 0.9, y), (w * 0.9, y - length / turns * 0.55)], 2.5)
    return body


def blade(right, left=None, holes=(), ridge=None, inner=0.55, base=30, marks=""):
    """right and left are the two edges from the guard to the tip; left is the mirror if missing."""
    tip = right[-1]
    if left is None:
        left = [(-p[0], *p[1:]) for p in right[:-1]]
    outline = [(*p[:2], "c") if i in (0, len(right) - 1) else p for i, p in enumerate(right)]
    back = list(reversed(left))
    back[-1] = (*back[-1][:2], "c")
    outline += back
    d = pts_to_path(outline) + "".join(pts_to_path(h) for h in holes)
    uid = f"b{abs(hash(d)) % 10**9}"
    out = f'<path d="{d}" fill="{STEEL}" fill-rule="evenodd"/>'
    # one half in shade, with pencil strokes
    mid = ridge or [(0, base), (tip[0] * 0.3, tip[1] * 0.55), (tip[0], tip[1])]
    out += f'<clipPath id="{uid}"><path d="{d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#{uid})">'
    out += shape([(*p[:2], "c") for p in mid] + [(-600, tip[1] + 40, "c"), (-600, base - 60, "c")], SHADE, 0)
    y = base
    while y < tip[1]:
        out += line([(-260, y), (-8, y + 70)], 1.4, opacity=0.35)
        y += 17
    out += marks + "</g>"  # marks are engravings, cut off at the edge of the blade
    out += line(mid, 3)
    if inner:  # the line where the edge is ground
        for side in (right, left):
            out += line([(p[0] * (1 - inner * 0.55), p[1]) for p in side[1:-1]] + [(tip[0], tip[1] - 30)], 1.8, opacity=0.6)
    out += f'<path d="{d}" fill="none" fill-rule="evenodd" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
    return out


def slot(x, y, w, h):
    return [(x, y + h / 2, "c"), (x + w / 2, y), (x, y - h / 2, "c"), (x - w / 2, y)]


# ---------- the designs ----------
def wood_branches():
    s = blade([(27, 25), (24, 140), (27, 320), (58, 640), (70, 860), (58, 1010), (38, 1120), (30, 1190, "c")],
              [(-27, 25), (-30, 140), (-40, 320), (-34, 640), (-22, 860), (-10, 1010), (6, 1120)])
    s += grip(270, width=36, fill="#4f5f3a")
    for side in (-1, 1):
        s += band([(0, -6), (side * 70, -8), (side * 135, 12), (side * 165, 62), (side * 150, 112)], 30, taper=0.75)
        s += band([(side * 80, -6), (side * 120, -38), (side * 160, -50)], 13, taper=0.6)
        s += band([(side * 45, -2), (side * 60, 45), (side * 50, 90)], 12, taper=0.7)
        s += band([(side * 8, 15), (side * 30, 80), (side * 8, 135), (side * 24, 195)], 10, taper=0.8)
        for x, y, a in [(150, 110, 100), (160, -50, -10), (50, 90, 105), (135, 14, 20), (24, 195, 80)]:
            s += leaf(side * x, y, a if side > 0 else 180 - a, 52, 13)
    s += ring(0, 2, 36, 42, 9) + stone("wood", 0, 2)
    for a in (-135, -112, -90, -68, -45):
        s += leaf(0, -298, a, 62, 15)
    return s + circle(0, -298, 19)


def wood_open():
    veins = [slot(14, 420, 22, 150), slot(30, 640, 26, 170), slot(30, 850, 24, 160), slot(-12, 530, 18, 130), slot(-6, 745, 20, 140)]
    s = blade([(22, 25), (34, 150), (24, 280), (60, 500), (84, 760), (76, 960), (52, 1130), (44, 1240, "c")],
              [(-22, 25), (-34, 150), (-30, 280), (-56, 500), (-52, 760), (-30, 960), (0, 1130)],
              holes=veins, ridge=[(0, 40), (2, 400), (8, 700), (20, 1000), (44, 1240)], inner=0.3)
    s += grip(300, width=34)
    for side in (-1, 1):
        s += leaf(side * 6, -6, 12 if side > 0 else 168, 175, 42)
        s += leaf(side * 10, 10, 55 if side > 0 else 125, 90, 20)
    s += circle(0, 0, 37) + stone("wood", 0, 0, 22)
    s += shape(mirror([(0, -382, "c"), (30, -352), (34, -326), (14, -326, "c"), (0, -326)]), FITTING)
    return s


def wood_vine():
    s = blade([(20, 25), (20, 200), (34, 450), (62, 760), (70, 930), (40, 1110), (-6, 1220), (-60, 1300, "c")],
              [(-20, 25), (-26, 200), (-22, 450), (-10, 760), (-14, 930), (-32, 1110), (-48, 1220)],
              ridge=[(0, 30), (6, 450), (26, 800), (4, 1100), (-60, 1300)])
    s += grip(300, width=30)
    s += band([(150, 70), (120, 14), (60, 0), (-20, 4), (-90, -6), (-130, -40), (-138, -95)], 24, taper=0.35)
    s += band([(-10, 0), (60, -55), (72, -120), (30, -170), (-40, -200), (-56, -250), (-20, -305), (8, -340)], 17, taper=0.2)
    s += band([(40, 0), (30, 60), (-14, 100), (-24, 160), (6, 210)], 10, taper=0.8)
    for x, y, a in [(150, 70, 60), (-138, -95, -100), (72, -110, 10), (-56, -245, 190), (6, 210, 60)]:
        s += leaf(x, y, a, 58, 15)
    return s + circle(0, 2, 34) + stone("wood", 0, 2, 20) + circle(4, -352, 24)


def fire_flames():
    s = blade([(28, 25), (32, 200), (46, 480), (72, 760), (108, 940), (104, 1040), (60, 1130), (8, 1210, "c")],
              [(-28, 25), (-62, 90), (-48, 120, "c"), (-108, 215, "c"), (-54, 205, "c"), (-60, 260), (-104, 355, "c"), (-50, 340, "c"),
               (-46, 420), (-52, 640), (-50, 850), (-58, 940), (-100, 1030, "c"), (-48, 1005, "c"), (-34, 1080)],
              ridge=[(-6, 40), (-8, 500), (14, 850), (8, 1210)], inner=0.45)
    s += grip(300, width=38, fill="#7a3524")
    for side in (-1, 1):
        s += shape([(0, 24, "c"), (side * 62, 18), (side * 126, 36), (side * 178, 104, "c"), (side * 134, 66), (side * 120, 96, "c"), (side * 96, 40), (side * 52, -12), (0, -30, "c")])
    s += stone("fire", 0, 0, 27)
    s += shape(mirror([(0, -402, "c"), (16, -366), (40, -372, "c"), (24, -340), (14, -328, "c"), (0, -328)]))
    return s


def fire_jaw():
    holes = [slot(-22, 640, 20, 90), slot(-20, 770, 24, 100), slot(-18, 905, 28, 110)]
    s = blade([(30, 25), (40, 250), (58, 520), (96, 800), (140, 1020), (150, 1080, "c"), (40, 1150), (-70, 1240, "c")],
              [(-30, 25), (-56, 100), (-62, 400), (-66, 700), (-68, 1000), (-78, 1150, "c")],
              holes=holes, ridge=[(-24, 40), (-44, 500), (-46, 1000), (-70, 1240)], inner=0.3)
    s += grip(290, width=40, fill="#7a3524")
    for side in (-1, 1):  # two open jaws that bite the root of the blade
        s += shape([(side * 20, -34, "c"), (side * 88, -26), (side * 112, 20), (side * 92, 92), (side * 40, 150, "c"),
                    (side * 54, 104, "c"), (side * 36, 106, "c"), (side * 62, 72, "c"), (side * 42, 64, "c"),
                    (side * 62, 34, "c"), (side * 34, 26, "c"), (side * 20, 10, "c")])
        s += circle(side * 78, 36, 9, INK)
    s += shape([(-34, 30, "c"), (34, 30, "c"), (26, -40, "c"), (-26, -40, "c")]) + stone("fire", 0, -4, 24)
    return s + circle(0, -340, 28) + shape([(-30, -318, "c"), (30, -318, "c"), (18, -334, "c"), (-18, -334, "c")])


def fire_sabre():
    holes = [[(-10, 70, "c"), (18, 150), (2, 250, "c"), (-24, 160)], slot(10, 320, 22, 110)]
    s = blade([(40, 25), (44, 160), (34, 340), (40, 620), (86, 880), (122, 1040), (124, 1160), (90, 1260), (-10, 1330, "c")],
              [(-40, 25), (-56, 100, "c"), (-34, 180), (-36, 340), (-42, 620), (-40, 880), (-32, 1040), (-30, 1110, "c"), (-60, 1150, "c"), (-30, 1200)],
              holes=holes, ridge=[(-20, 30), (-18, 500), (10, 900), (32, 1150), (-10, 1330)], inner=0.4)
    s += grip(310, width=34, fill="#7a3524")
    s += shape([(0, 30, "c"), (80, 34), (150, 8), (170, -52, "c"), (120, -14), (50, -26), (0, -36, "c"), (-60, -20), (-120, 12), (-128, 84, "c"), (-154, 20), (-120, -34), (-50, -50), (0, -36)])
    s += stone("fire", 0, -2, 25)
    return s + ring(8, -362, 22, 26, 13)


def earth_slab():
    s = blade([(92, 30), (88, 600), (94, 1080, "c"), (70, 1110, "c"), (0, 1130, "c")],
              [(-92, 30), (-88, 600), (-94, 1080, "c"), (-70, 1110, "c")], ridge=[(0, 40), (0, 600), (0, 1130)], inner=0.3)
    s += line([(30, 300), (48, 360), (36, 420), (55, 470)], 2.5) + line([(-40, 720), (-22, 770), (-34, 830)], 2.5)
    s += grip(280, top=-50, width=44)
    s += shape(mirror([(0, -48, "c"), (150, -58, "c"), (178, -24, "c"), (160, 22, "c"), (102, 44, "c"), (0, 56, "c")]))
    s += stone("earth", 0, 0, 30)
    s += shape(mirror([(0, -440, "c"), (46, -426, "c"), (62, -380, "c"), (48, -336, "c"), (0, -326, "c")]))
    return s + line([(0, -440), (0, -326)], 2.5) + line([(-62, -380), (62, -380)], 2.5)


def earth_pierced():
    holes = [slot(0, 190, 40, 100), slot(0, 345, 44, 130), slot(0, 520, 38, 140), slot(0, 700, 32, 150)]
    s = blade([(58, 30), (108, 100, "c"), (70, 150), (112, 260, "c"), (72, 300), (104, 420, "c"), (72, 450, "c"),
               (78, 800), (84, 1090), (116, 1180, "c"), (80, 1215, "c"), (30, 1195, "c"), (0, 1230, "c")],
              holes=holes, ridge=[(0, 40), (0, 800), (0, 1230)], inner=0.35)
    s += grip(330, top=-36, width=34)
    s += shape(mirror([(0, -36, "c"), (80, -32, "c"), (136, -62, "c"), (156, -34, "c"), (100, 22, "c"), (0, 40, "c")]))
    s += stone("earth", 0, -2, 25)
    return s + shape(mirror([(0, -430, "c"), (30, -420), (48, -386), (26, -360, "c"), (0, -366)]), FITTING, holes=[slot(0, -394, 26, 34)])


def earth_strata():
    steps = [(46, 30), (52, 270, "c"), (68, 290, "c"), (72, 540, "c"), (88, 560, "c"), (92, 800, "c"), (110, 822, "c"), (114, 1090, "c"), (104, 1120, "c"), (0, 1120, "c")]
    s = blade(steps, ridge=[(0, 40), (0, 600), (0, 1120)], inner=0)
    for y, w in [(280, 60), (550, 80), (811, 101)]:
        s += line([(-w, y + 6), (-w * 0.45, y - 14), (0, y + 2), (w * 0.4, y - 18), (w, y)], 3)
        s += line([(-w * 0.8, y - 30), (w * 0.2, y - 40), (w * 0.75, y - 34)], 1.6, opacity=0.6)
    s += grip(300, top=-40, width=46)
    s += shape(mirror([(0, -40, "c"), (112, -40, "c"), (124, -4, "c"), (112, 32, "c"), (0, 40, "c")]))
    s += stone("earth", 0, 0, 29)
    s += circle(0, -406, 66) + circle(0, -406, 34, PAPER)
    return s + shape([(-26, -336, "c"), (26, -336, "c"), (34, -352, "c"), (-34, -352, "c")])


def metal_needle():
    s = blade([(30, 25), (28, 90, "c"), (34, 110, "c"), (27, 500), (20, 900), (11, 1120), (0, 1250, "c")], inner=0.5)
    s += grip(300, width=30, fill="#3c3846")
    s += band([(-230, -14), (-120, 2), (0, 6), (120, 2), (230, -14)], 17)
    s += circle(-234, -16, 12) + circle(234, -16, 12)
    s += shape(mirror([(0, -30, "c"), (22, -20, "c"), (36, 4), (22, 46, "c"), (0, 66, "c")])) + stone("metal", 0, 4, 20)
    return s + shape(mirror([(0, -400, "c"), (24, -366, "c"), (12, -330, "c"), (0, -326)]))


def metal_thorns():
    s = blade([(34, 30), (60, 62, "c"), (36, 84, "c"), (62, 118, "c"), (34, 138, "c"), (58, 176, "c"), (26, 210, "c"), (25, 330),
               (52, 376, "c"), (26, 410, "c"), (21, 900), (14, 1100), (0, 1270, "c")], inner=0.45)
    s += grip(320, width=30, fill="#3c3846")
    for side in (-1, 1):
        s += band([(0, -2), (side * 70, -4), (side * 130, 14), (side * 176, -2), (side * 214, -34)], 20, taper=0.55)
        s += band([(side * 92, 2), (side * 112, 44), (side * 104, 88)], 13, taper=0.85)
        s += band([(side * 130, 10), (side * 146, -34), (side * 132, -66)], 12, taper=0.85)
    s += circle(0, 0, 36) + stone("metal", 0, 0, 21)
    return s + circle(0, -370, 25) + shape(mirror([(0, -426, "c"), (12, -392, "c"), (0, -390)])) + shape(mirror([(0, -348, "c"), (30, -346, "c"), (16, -332, "c"), (0, -332)]))


def metal_node():
    s = blade([(17, 25), (15, 360), (36, 420, "c"), (13, 480), (12, 900), (10, 1150), (26, 1200, "c"), (0, 1290, "c")], inner=0.4)
    s += line([(0, 385), (36, 420), (0, 455), (-36, 420), (0, 385)], 2.5)
    s += grip(330, top=-80, width=26, fill="#3c3846")
    for side in (-1, 1):
        s += shape([(0, -80, "c"), (side * 40, -56), (side * 96, 2), (side * 100, 92), (side * 76, 150, "c"), (side * 72, 84), (side * 52, 40), (side * 26, 52), (side * 30, 116, "c"), (side * 6, 60), (0, 40, "c")])
    s += stone("metal", 0, -18, 24)
    return s + ring(0, -442, 30, 30, 11) + circle(0, -442, 8) + circle(0, -410, 8)


def water_swept():
    s = blade([(19, 30), (17, 200), (15, 700), (10, 1100), (0, 1390, "c")], ridge=[(0, 40), (0, 700), (0, 1390)], inner=0.6)
    s += grip(250, width=28, fill="#2d4a5c")
    s += band([(-6, 0), (80, -4), (140, 22), (150, 66), (122, 80), (108, 60), (122, 48)], 15, taper=0.4)
    s += band([(6, 0), (-80, -10), (-140, -38), (-150, -82), (-122, -96), (-108, -76), (-122, -64)], 15, taper=0.4)
    s += band([(18, 4), (76, 70), (62, 128), (20, 150), (-30, 130), (-22, 96)], 11, taper=0.35)
    s += band([(-10, -4), (-90, -70), (-112, -160), (-70, -250), (-6, -292)], 13)
    s += band([(30, -6), (86, -40), (80, -100), (20, -96)], 11, taper=0.3)
    return s + circle(0, 0, 33) + stone("water", 0, 0, 19) + circle(0, -310, 30) + circle(0, -347, 9)


def water_chain():
    s = blade([(18, 30), (15, 260), (12, 800), (8, 1150), (0, 1420, "c")], ridge=[(0, 40), (0, 800), (0, 1420)], inner=0.6)
    s += line([(-5, 60), (-4, 330)], 2) + line([(5, 60), (4, 330)], 2)
    s += grip(240, width=30, fill="#2d4a5c")

    def chain(points, rx=22, ry=12):
        out = ""
        for i, (x, y) in enumerate(points):
            a, b = points[max(0, i - 1)], points[min(len(points) - 1, i + 1)]
            angle = -math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
            out += ring(x, y, rx, ry if i % 2 == 0 else ry * 0.55, 8, round(angle))
        return out

    def arc(cx, cy, rx, ry, a0, a1, n):
        return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / (n - 1))), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / (n - 1)))) for i in range(n)]

    s += chain([(x, 0) for x in (-190, -156, -122, -88, -54, 54, 88, 122, 156, 190)])
    s += chain(arc(0, 6, 108, 130, 8, 172, 11))
    s += chain(arc(0, -8, 82, 110, 196, 344, 8))
    s += circle(-212, 0, 15) + circle(212, 0, 15) + circle(0, 0, 34) + stone("water", 0, 0, 20)
    for rx in (52, 26):
        s += ring(0, -330, rx, 60, 9)
    return s + ring(0, -330, 52, 14, 8) + circle(0, -398, 13) + circle(0, -268, 14)


def water_ribbon():
    s = blade([(24, 30), (30, 90, "c"), (20, 130), (18, 600), (13, 1050), (0, 1400, "c")], ridge=[(0, 40), (0, 700), (0, 1400)], inner=0.55)
    for y in range(180, 640, 90):
        s += line([(-12, y), (2, y + 34), (10, y + 62), (-2, y + 78)], 2, opacity=0.7)
    s += band([(-160, -10), (-60, 6), (60, 6), (160, -10)], 16)
    s += grip(280, width=26, fill="#2d4a5c")
    s += band([(-150, -12), (-110, 30), (-40, 24), (50, -30), (66, -92), (20, -130), (-48, -150), (-56, -200), (-6, -232), (46, -250), (40, -296), (4, -322)], 22, "#d9d8d0", taper=0.15)
    s += band([(150, -12), (132, -70), (84, -106), (60, -168), (12, -206)], 13, "#d9d8d0", taper=0.6)
    return s + circle(0, 4, 30) + stone("water", 0, 4, 18) + shape(mirror([(0, -370, "c"), (26, -350), (22, -316, "c"), (0, -308)]))


SCHOOLS = [
    ("wood", "Wood", "A leaf with a light curve.", [
        ("W1", "Branches", "Your painting: branches as the guard, leaves as the pommel.", wood_branches),
        ("W2", "Open leaf", "Slits pass through the blade like the veins of a leaf.", wood_open),
        ("W3", "One vine", "One vine makes the guard and climbs down around the hand.", wood_vine)]),
    ("fire", "Fire", "Broad and heavy at the front, with a thick back.", [
        ("F1", "Tongues", "Thorns like flames on the back, and a hook near the point.", fire_flames),
        ("F2", "Jaws", "Two jaws bite the root of a wide cleaver.", fire_jaw),
        ("F3", "Long sabre", "A curve with openings at the root.", fire_sabre)]),
    ("earth", "Earth", "The widest blade, a square tip and a heavy pommel.", [
        ("E1", "Slab", "Your painting: one block of a blade.", earth_slab),
        ("E2", "Windows", "Openings down the middle and notched shoulders.", earth_pierced),
        ("E3", "Layers", "The blade widens in steps, like layers of rock.", earth_strata)]),
    ("metal", "Metal", "Straight and narrow, a needle point, polished like a mirror.", [
        ("M1", "Cross", "Your painting: a long plain cross.", metal_needle),
        ("M2", "Thorns", "Sharp points at the root and a guard that forks.", metal_thorns),
        ("M3", "Crown", "A very thin blade with one knot, and a guard like a crown.", metal_node)]),
    ("water", "Water", "The longest and narrowest, almost a rapier.", [
        ("A1", "Waves", "Your painting: loops that curl like waves.", water_swept),
        ("A2", "Chain", "The whole hilt is a cage of links.", water_chain),
        ("A3", "Ribbon", "A band of metal flows around the hand.", water_ribbon)]),
]

# the same frame for every sword: 1,900 mm high
TOP, BOTTOM, HALF = 1440, -490, 250
PERSON_X = -440  # the person stands left of each sword, at the same scale


def person():
    """1.75 m tall, standing on the line of the lowest pommel."""
    body = [(0, 1750), (62, 1726), (72, 1640), (40, 1560), (44, 1520, "c"), (185, 1470), (205, 1380), (235, 1050), (262, 850), (215, 830),
            (180, 1040), (150, 1280, "c"), (130, 1050), (160, 900), (150, 480), (130, 90), (175, 20, "c"), (50, 0, "c"), (55, 480), (0, 780, "c")]
    full = body + [(-p[0], *p[1:]) for p in reversed(body[1:-1])]
    moved = [(p[0] * 0.9 + PERSON_X, p[1] + BOTTOM + 10, *p[2:]) for p in full]
    return f'<path d="{pts_to_path(moved)}" fill="#c5bba2"/>'


def page():
    rows = ""
    for element, name, rule, designs in SCHOOLS:
        cards = ""
        for code, title, text, make in designs:
            art = make()
            cards += f'''<figure>
<div class="pair"><svg viewBox="{PERSON_X - 240} {-TOP} {HALF - PERSON_X + 240} {TOP - BOTTOM}" class="whole" aria-label="{code}, {title}, beside a person">{person()}<g id="{code}">{art}</g></svg>
<svg viewBox="-240 -190 480 700" class="hilt" aria-label="The hilt of {code}"><use href="#{code}"/></svg></div>
<figcaption><b>{code} · {title}</b><span>{text}</span></figcaption>
</figure>'''
        rows += f'<section><h2 class="{element}">{name} <small>{rule}</small></h2><div class="row">{cards}</div></section>'
    return TEMPLATE.replace("{rows}", rows)


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Great sword drawings</title>
<meta name="claude:search" content="Fifteen line drawings of great swords for the fantasy world Ordaren, three for each of the five sword schools: wood, fire, earth, metal and water. Each shows the whole sword and its hilt, at one scale with a person.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  /* a sheet of drawings on paper: one row for each school, three swords in a row */
  :root { --paper: """ + PAPER + """; --ink: """ + INK + """; --dim: #6b6152; --rule: #c9bc9e; --font: "Iowan Old Style", Palatino, Georgia, serif; color-scheme: light; }
  body { margin: 0; padding: 20px 16px 40px; background: var(--paper); color: var(--ink); font: 15px/1.45 var(--font); }
  main { max-width: 1400px; margin: 0 auto; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  p { margin: 0; color: var(--dim); max-width: 65ch; }
  h2 { font-size: 20px; margin: 34px 0 10px; padding-bottom: 6px; border-bottom: 3px solid var(--element); }
  h2 small { font-weight: normal; font-size: 14px; color: var(--dim); margin-left: 8px; }
  .wood { --element: #2f9e55; } .fire { --element: #d2421f; } .earth { --element: #dd9416; } .metal { --element: #8150d0; } .water { --element: #2279c9; }
  .row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  figure { margin: 0; }
  .pair { display: grid; grid-template-columns: 1.6fr 1fr; align-items: end; gap: 4px; }
  svg { width: 100%; height: auto; display: block; }
  .hilt { border: 1px solid var(--rule); border-radius: 6px; align-self: center; }
  figcaption b { display: block; margin-top: 6px; }
  figcaption span { color: var(--dim); display: block; }
  @media (max-width: 900px) { .row { grid-template-columns: minmax(0, 1fr); } figure { max-width: 460px; } }
</style>
</head>
<body>
<main>
<h1>Great sword drawings</h1>
<p>Three ideas for each school, all at one scale. The person beside each sword is 1.75 m tall. Name the ones you like, or the parts to mix, such as “the guard of W3 on W1”.</p>
{rows}
</main>
</body>
</html>
"""

if __name__ == "__main__":
    pathlib.Path(__file__).with_name("index.html").write_text(page())
