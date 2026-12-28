"""PROTOTYPE, throwaway. Rough 2D drawings of the regular swords (not great swords). All designs are proposals.

Run `python3 draw.py` in this folder. It writes index.html. 1 unit is 1 millimeter, y is up, 0 is the top of the grip.
"""
import json
import pathlib

HERE = pathlib.Path(__file__).parent
GREAT = HERE.parents[2] / "world/models/swords/data.js"

INK, STEEL, STEEL_DARK = "#2b2b2e", "#cfd3d8", "#9aa1a9"
IRON, IRON_LIGHT, LEATHER, WRAP = "#565a61", "#7d828a", "#6a4730", "#3f2a1c"
WOOD, WOOD_DARK, ROPE = "#b08a57", "#8d6a3f", "#c9b489"


def path(d, fill="none", stroke=INK, width=3.0, extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" stroke-linejoin="round" {extra}/>'


def poly(points, fill, **kw):
    return path("M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in points) + " Z", fill, **kw)


def smooth(points):
    """A smooth line through the points, as the end of an SVG path that starts at points[0]."""
    d = ""
    for i in range(len(points) - 1):
        p0, p1, p2 = points[max(i - 1, 0)], points[i], points[i + 1]
        p3 = points[min(i + 2, len(points) - 1)]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f" C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}"
    return d


def blade(right, left, ridge, fill=STEEL, shade=STEEL_DARK):
    """right and left go from the base to the point; both end at the same point. ridge splits the two faces."""
    whole = f"M{right[0][0]},{right[0][1]}" + smooth(right) + smooth(left[::-1]) + " Z"
    face = f"M{ridge[0][0]},{ridge[0][1]}" + smooth(ridge) + smooth(right[::-1]) + " Z"
    return path(whole, fill) + path(face, shade, "none") + path(whole) + path(
        f"M{ridge[0][0]},{ridge[0][1]}" + smooth(ridge), stroke=INK, width=1.5)


def straight(length, base, waist, point):
    """A double-edged blade: width `base` at the guard, `waist` where the point of length `point` starts."""
    r = [(base / 2, 0), ((base + waist) / 4, (length - point) / 2), (waist / 2, length - point),
         (waist / 3, length - point * 0.45), (0, length)]
    return blade(r, [(-x, y) for x, y in r], [(0, 0), (0, length / 2), (0, length)])


def fuller(length, width):
    return path(f"M{-width / 2},8 L{width / 2},8 L{width / 5},{length} Q0,{length + 25} {-width / 5},{length} Z",
                "#8a9199", INK, 1.5)


def grip(length, width, wrap=WRAP, fill=LEATHER, step=26):
    w = width / 2
    out = path(f"M{-w},0 C{-w - 3},{-length * .4} {-w * .82},{-length * .7} {-w * .85},{-length} "
               f"L{w * .85},{-length} C{w * .82},{-length * .7} {w + 3},{-length * .4} {w},0 Z", fill)
    for y in range(int(step), int(length), int(step)):
        out += path(f"M{-w * .9},{-y} L{w * .9},{-y + step * .6}", stroke=wrap, width=4)
    return out


def circle(x, y, r, fill):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{INK}" stroke-width="3"/>'


# ---------- the knight's long sword, two hands ----------
def long_cross():
    guard = poly([(-125, -8), (-118, 14), (-24, 9), (24, 9), (118, 14), (125, -8), (24, -16), (-24, -16)], IRON)
    pommel = circle(0, -276, 34, IRON) + circle(0, -276, 14, IRON_LIGHT)
    return straight(950, 54, 34, 150) + fuller(430, 18) + grip(248, 36) + guard + pommel


def long_bent():
    guard = path("M-24,14 L24,14 C70,10 105,-8 122,-40 L104,-48 C82,-20 55,-12 22,-14 L-22,-14 "
                 "C-55,-12 -82,-20 -104,-48 L-122,-40 C-105,-8 -70,10 -24,14 Z", IRON)
    pommel = poly([(-16, -238), (16, -238), (30, -278), (16, -306), (-16, -306), (-30, -278)], IRON)
    return straight(930, 68, 30, 130) + grip(238, 36) + guard + pommel


def long_single():
    edge = [(27, 0), (26, 300), (32, 600), (34, 790), (10, 890), (-32, 950)]
    back = [(-25, 0), (-28, 300), (-31, 600), (-33, 790), (-34, 880), (-32, 950)]
    ridge = [(-8, 0), (-10, 300), (-13, 600), (-16, 790), (-24, 890), (-32, 950)]
    guard = poly([(-70, -16), (-70, 6), (95, 10), (100, -14)], IRON)
    ring = path("M27,8 C92,20 100,86 40,92", stroke=INK, width=19) + path("M27,8 C92,20 100,86 40,92", stroke=IRON, width=13)
    pommel = poly([(-22, -240), (20, -240), (30, -282), (6, -300), (-28, -270)], IRON)
    return blade(edge, back, ridge) + ring + grip(242, 36) + guard + pommel


# ---------- the sword of a court knight, one hand with a shield ----------
def court_cross():
    guard = poly([(-90, -12), (-90, 10), (90, 10), (90, -12)], IRON)
    pommel = circle(0, -150, 36, IRON) + circle(0, -150, 18, IRON_LIGHT)
    return straight(780, 58, 40, 120) + fuller(520, 20) + grip(118, 36, step=22) + guard + pommel


def court_broad():
    guard = path("M-26,-14 L26,-14 C60,-10 80,8 84,56 L66,58 C60,24 46,14 24,14 L-24,14 "
                 "C-46,14 -60,24 -66,58 L-84,56 C-80,8 -60,-10 -26,-14 Z", IRON)
    return straight(690, 82, 62, 150) + grip(112, 38, step=22) + guard + circle(0, -142, 33, IRON)


def court_single():
    edge = [(26, 0), (30, 250), (46, 500), (56, 610), (30, 680), (-18, 725)]
    back = [(-24, 0), (-24, 250), (-24, 500), (-23, 610), (-20, 680), (-18, 725)]
    ridge = [(-8, 0), (-7, 250), (-4, 500), (-4, 610), (-10, 680), (-18, 725)]
    bow = "M62,4 C104,-40 96,-112 16,-134"
    guard = poly([(-44, -13), (-44, 9), (72, 9), (72, -13)], IRON)
    pommel = poly([(-22, -114), (18, -114), (24, -150), (-14, -156)], IRON)
    return (blade(edge, back, ridge) + grip(116, 36, step=22) + guard + path(bow, stroke=INK, width=19)
            + path(bow, stroke=IRON, width=13) + pommel)


# ---------- wooden practice swords ----------
def wooden(length, width, hilt, guard):
    r = [(width / 2, 0), (width * .46, length * .6), (width * .42, length - 30), (width * .2, length - 4), (0, length)]
    out = blade(r, [(-x, y) for x, y in r], [(0, 0), (0, length / 2), (0, length)], WOOD, WOOD_DARK)
    for x, a, b in ((-.22, .1, .4), (.2, .35, .75), (-.18, .55, .85)):
        out += path(f"M{x * width},{a * length} Q{x * width * 1.5},{(a + b) * length / 2} {x * width},{b * length}",
                    stroke=WRAP, width=1.5)
    out += grip(hilt, 34, wrap=WOOD_DARK, fill=ROPE, step=18)
    out += poly([(-guard, -16), (-guard, 10), (guard, 10), (guard, -16)], WOOD_DARK)
    return out + poly([(-24, -hilt), (24, -hilt), (20, -hilt - 30), (-20, -hilt - 30)], WOOD_DARK)


# ---------- the accepted great swords, to compare the size ----------
def great(school, name, core):
    text = GREAT.read_text()
    data = json.loads(text[text.index("{"):text.rindex("}") + 1])
    b = next(b for b in data[school]["blades"] if b["name"] == name)
    pts = lambda side: [(p[0], p[1]) for p in b[side]]
    out = blade(pts("right"), pts("left"), pts("mid"))
    out += grip(320, 38) + poly([(-110, -18), (-90, 30), (90, 30), (110, -18)], IRON)
    return out + circle(0, 0, 24, core) + circle(0, -350, 30, IRON)


def person(x, floor):
    """An Ondavan of 1.7 m, only as a gray shape."""
    return (f'<g transform="translate({x},{floor})" fill="#8b857b">'
            '<circle cx="0" cy="1575" r="120"/>'
            '<path d="M-95,1450 L95,1450 Q235,1420 240,1270 L255,780 L185,775 L150,1180 L140,820 L120,0 L30,0 L0,700 '
            'L-30,0 L-120,0 L-140,820 L-150,1180 L-185,775 L-255,780 L-240,1270 Q-235,1420 -95,1450 Z"/></g>')


def svg(view, body, label):
    x, top, w, h = view
    return (f'<svg viewBox="{x} {-top} {w} {h}" role="img" aria-label="{label}">'
            f'<g transform="scale(1,-1)">{body}</g></svg>')


def card(key, name, body, view, close, note):
    return (f'<figure><h3>{key} · {name}</h3>{svg(view, body, name)}'
            f'<div class="close">{svg(close, body, name + ", hilt")}</div><figcaption>{note}</figcaption></figure>')


LONG = (-160, 1000, 320, 1330)
LONG_HILT = (-145, 110, 290, 440)
COURT = (-160, 830, 320, 1030)
COURT_HILT = (-145, 100, 290, 300)


def size_row():
    items = [  # name, drawing, how far the sword goes below 0, x
        ("Great sword|Current", great("water", "Current", "#2f93ff"), 380, 700),
        ("Great sword|Slab", great("earth", "Slab", "#ffab24"), 380, 1150),
        ("Long sword", long_cross(), 310, 1650),
        ("Court sword", court_cross(), 186, 2100),
        ("School, wood", wooden(900, 58, 260, 105), 290, 2500),
        ("Child, wood", wooden(520, 46, 150, 70), 180, 2900),
    ]
    body = path("M-300,0 L3150,0", width=6) + person(0, 0)
    labels = ""
    for name, drawing, low, x in items:
        body += f'<g transform="translate({x},{low})">{drawing}</g>'
        labels += "".join(f'<text x="{x}" y="{90 + 72 * i}" text-anchor="middle">{line}</text>'
                          for i, line in enumerate(name.split("|")))
    return (f'<svg viewBox="-300 -1850 3450 2040" role="img" aria-label="Sizes next to a person">'
            f'<g transform="scale(1,-1)">{body}</g>{labels}<text x="0" y="90" text-anchor="middle">Ondavan, 1.7 m</text></svg>')


def main():
    sections = [
        ("Long sword of a knight", "Two hands, about 1.25 m. For a knight without a great sword, and to practice.", [
            card("A", "Cross", long_cross(), LONG, LONG_HILT,
                 "For: you see at once that it is a normal sword. Against: it is the plainest of the three."),
            card("B", "Bent guard", long_bent(), LONG, LONG_HILT,
                 "For: the guard and the wide base give it its own outline. Against: a smith needs more work for it."),
            card("C", "One edge", long_single(), LONG, LONG_HILT,
                 "For: its outline is different from the two others. Against: it is a little like the Sabre of fire."),
        ]),
        ("Sword of a court knight", "One hand with a shield, about 0.95 m. It costs 150 g of Astrel.", [
            card("D", "Short cross", court_cross(), COURT, COURT_HILT,
                 "For: plain and cheap. Against: it is a small copy of A."),
            card("E", "Broad", court_broad(), COURT, COURT_HILT,
                 "For: short and strong. Against: it uses more metal for its length."),
            card("F", "One edge", court_single(), COURT, COURT_HILT,
                 "For: the bow protects the hand. Against: the most complex of the three."),
        ]),
        ("Wooden practice swords", "No metal. A rope grip.", [
            card("G", "School", wooden(900, 58, 260, 105), LONG, LONG_HILT, "About 1.2 m, to learn the long sword."),
            card("H", "Child", wooden(520, 46, 150, 70), COURT, COURT_HILT, "About 0.7 m, from about 7 years."),
        ]),
    ]
    html = "".join(f"<section><h2>{t}</h2><p>{s}</p><div class='row'>{''.join(c)}</div></section>" for t, s, c in sections)
    page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Regular swords, rough drawings</title>
<meta name="claude:search" content="Rough 2D drawings of the regular swords of the fantasy world Ordaren: long swords, court swords and wooden practice swords, with their sizes next to the great swords. A person compares the designs and picks some.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body {{ margin: 0; padding: 20px; background: #ece6d8; color: #26241f; font: 15px/1.45 system-ui, sans-serif; }}
  main {{ max-width: 1100px; margin: 0 auto; }}
  h1 {{ font-size: 22px; margin: 0; }}
  h2 {{ font-size: 18px; margin: 34px 0 0; }}
  h3 {{ font-size: 15px; margin: 0 0 6px; }}
  p {{ margin: 4px 0 12px; }}
  .size svg {{ width: 100%; height: auto; }}
  .size text {{ font-size: 62px; fill: #26241f; }}
  .row {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }}
  figure {{ margin: 0; background: #f6f2e8; border: 1px solid #cfc7b4; border-radius: 10px; padding: 12px; }}
  figure > svg {{ display: block; width: 100%; height: 420px; }}
  .close {{ border-top: 1px solid #cfc7b4; margin-top: 8px; padding-top: 8px; }}
  .close svg {{ display: block; width: 100%; height: 220px; }}
  figcaption {{ margin-top: 8px; }}
</style>
</head>
<body>
<main>
<h1>Regular swords: rough drawings</h1>
<p>Swords of normal steel: no stone, no core, no engraving. A normal sword can break on a great sword. All shapes and sizes here are proposals.</p>
<section class="size"><h2>Size</h2><p>The great sword blades are the accepted ones; their hilts are only sketched.</p>{size_row()}</section>
{html}
</main>
</body>
</html>
"""
    (HERE / "index.html").write_text(page)


if __name__ == "__main__":
    main()
