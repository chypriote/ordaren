"""Puts the website together in _site/: a front page, the wiki, the compendium, the globe and the map.

    pip install markdown
    python site/build.py
    python -m http.server --directory _site

The wiki stays plain Markdown. This script only makes web pages from it.
"""
import csv, html, io, json, os, re, shutil
from urllib.parse import parse_qs
from pathlib import Path
import markdown

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"
WIKI = ROOT / "wiki"

# Address on the website -> folder in the repository.
COPIES = {"compendium": "compendium", "globe": "globe/page", "maps": "maps", "wiki/pictures": "wiki/pictures", "base/first-day": "base/first-day", "base/rules/dueling": "base/rules/dueling", "base/land": "base/land", "world/models": "world/models"}


MODELS = "worldbuilding/decided/3d-models.md"


def is_page(f):
    """A page of one subject: not a chapter and not the front page."""
    return f.startswith("../base/") or "/" in f and not f.startswith(("chapters/", "../"))


def read(path):
    """The names in the front matter, and the text without it."""
    text = path.read_text(encoding="utf-8")
    names = {}
    if text.startswith("---\n"):
        head, text = text[4:].split("\n---\n", 1)
        names = dict(line.split(": ", 1) for line in head.split("\n") if ": " in line)
    return names, text.strip()


def web(link):
    return re.sub(r"README\.html", "index.html", re.sub(r"\.md(?=#|$)", ".html", link))


def link(path, folder):
    return Path(os.path.relpath(path, folder)).as_posix()


def table(link, folder):
    """A list of the base as a table, in place of a link to it that stands alone on its line."""
    file, _, asked = link[1].partition("?")
    text = (folder / file).read_text(encoding="utf-8")
    head, *rows = road_rows(json.loads(text)) if file.endswith("/roads.json") else csv.reader(io.StringIO(text))
    head, rows = part(head, rows, parse_qs(asked))
    row = lambda cells, tag: "<tr>" + "".join(f"<{tag}>{html.escape(cell)}</{tag}>" for cell in cells) + "</tr>"
    names = [name[:1].upper() + name[1:].replace("_", " ") for name in head]
    return (f'<table><thead>{row(names, "th")}</thead><tbody>{"".join(row(cells, "td") for cells in rows)}</tbody></table>\n\n'
            f'<p><a href="{file}">This list as a file</a></p>')


def part(head, rows, asked):
    """A part of a list. "role=duke,count" keeps the rows whose role starts with one of the two, and "show=name,role" keeps these columns."""
    show = asked.pop("show", [",".join(head)])[0].split(",")
    for column, starts in asked.items():
        at = head.index(column)
        rows = [cells for cells in rows if cells[at].startswith(tuple(starts[0].split(",")))]
    keep = [head.index(column) for column in show]
    return show, [[cells[at] for at in keep] for cells in rows]


WAYS = {"r": "Road", "c": "Path through the crevices", "m": "Mountain path", "w": "Wooden road", "o": "Floating path", "b": "Water way", "f": "Path over open land", "p": "Path along the shore of Mirova", "s": "Path of the Sorenai"}


def road_rows(roads):
    """The roads and the ways as a list. A number behind a stop is the way from the stop before it."""
    yield "road", "from", "to", "through", "length_in_km", "order", "kind"
    for road in sorted(roads, key=lambda road: (not road.get("n"), road.get("n") or "", road["a"], road["b"])):
        stops = ", ".join(f"{stop} {km:g}" for stop, km in zip(road.get("v") or [], road.get("s") or []))
        yield road.get("n") or "", road["a"], road["b"], stops, f'{road["km"]:g}', road.get("o") or "", WAYS[road["k"]]


def to_html(text, folder):
    text = re.sub(r"^\[[^\]]*\]\(([\w./-]+(?:\.csv|/roads\.json)(?:\?[^)\s]*)?)\)$", lambda link: table(link, folder), text, flags=re.M)
    # Python-Markdown needs an empty line before a list that follows a paragraph.
    text = re.sub(r"^(?![-|#]|\* |\d+\. |\s)(.+)\n(?=- |\d+\. )", r"\1\n\n", text, flags=re.M)
    out = markdown.markdown(text, extensions=["tables", "sane_lists", "toc", "fenced_code"], tab_length=2)
    out = re.sub(r'href="(?!https?:)([^"]+)"', lambda m: f'href="{web(m[1])}"', out)
    out = out.replace("<table>", '<div class="table"><table>').replace("</table>", "</table></div>")
    return out.replace("<img ", '<img loading="lazy" ')


def plain(text):
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", text)
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    return re.sub(r"\s+", " ", re.sub(r"[*#|`]|-{3,}", " ", text)).strip()


def own_text(text):
    """The text of a page without its title, the line of links above it and the lists of pages."""
    text = re.split(r"^## (?:In this part|Pages|More pictures)$", text, flags=re.M)[0]
    return re.sub(r"\A# .*\n+(?:\[(?:Chapter|All chapters).*\n*)?", "", text)


PROVINCES = ROOT / "base/land/provinces.csv"
PEOPLE = ROOT / "base/first-day/places.csv"
ROADS = ROOT / "base/first-day/roads.csv"
PLACES = ROOT / "base/land/places.json"


def city_lists():
    """The folder of each city, its people and its roads, from the base."""
    with PROVINCES.open(encoding="utf-8", newline="") as f:
        folder_of = {r["place"]: r["folder"] for r in csv.DictReader(f)}
    with PEOPLE.open(encoding="utf-8", newline="") as f:
        people = {r["place"]: r["people"] for r in csv.DictReader(f)}
    with ROADS.open(encoding="utf-8", newline="") as f:
        roads = list(csv.DictReader(f))
    return folder_of, people, roads


def positions():
    """The position of each place on the globe, as people write it: 81.8° W, 9.6° S."""
    def degrees(value, plus, minus):
        return f"{round(abs(value), 1):g}° {plus if value >= 0 else minus}"
    return {p["n"]: f'{degrees(p["x"], "E", "W")}, {degrees(p["y"], "N", "S")}' for p in json.loads(PLACES.read_text(encoding="utf-8"))}


def place_facts(name, position, people):
    """The lines of a card that come from the base."""
    return (f"<dt>Position</dt><dd>{position[name]}</dd>" if name in position else "") + (f"<dt>People</dt><dd>{int(people[name]):,}</dd>" if people.get(name, "").isdigit() else "")


def place_card(name, text, position, people):
    """The card of a place that is no city: a stronghold, a ruin or a mine."""
    kind = re.search(r"^\*([^*\n]+)\*$", text, re.M)
    return ('<aside class="card" aria-label="The place">'
            + (f'<p class="kind">{html.escape(kind[1])}</p>' if kind else "")
            + f"<dl>{place_facts(name, position, people)}</dl></aside>")


def province_link(region, folder):
    """A province with a page of its own gets a link to it."""
    page = WIKI / "places" / region / "index.md"
    if not page.exists():
        return html.escape(region.capitalize())
    return f'<a href="{web(link(page, folder))}">{html.escape(region.capitalize())}</a>'


def city_parts(f, names, text, title, folder, lists, page_of, position):
    """The card at the top, the two boxes and the debug box of a city page."""
    folder_of, people, roads = lists
    name = title[f]
    where = folder_of.get(name, "")
    region, _, sub = where.partition("/")
    kind = re.search(r"^\*([^*\n]+)\*$", text, re.M)
    other = [a for a in re.findall(r'"([^"]+)"', names.get("aliases", "")) if a != name]
    tags = ", ".join(t for t in re.findall(r"[\w-]+", names.get("tags", "").strip("[]")) if t != "place")
    def item(n):
        return f'<a href="{web(link(WIKI / page_of[n], folder))}">{html.escape(n)}</a>' if n in page_of else html.escape(n)
    own = [(r["road"] or "Unnamed road", r["to"] if r["from"] == name else r["from"]) for r in roads if name in (r["from"], r["to"])]
    card = ('<aside class="card" aria-label="The city">'
            + (f'<p class="kind">{html.escape(kind[1])}</p>' if kind else "")
            + '<dl>'
            + (f"<dt>Also called</dt><dd>{html.escape(', '.join(other))}</dd>" if other else "")
            + f"<dt>Region</dt><dd>{html.escape(region.capitalize())}</dd>"
            + (f"<dt>Sub-region</dt><dd>{html.escape(sub.replace('-', ' ').capitalize())}</dd>" if sub else "")
            + place_facts(name, position, people)
            + (f"<dt>Tags</dt><dd>{html.escape(tags)}</dd>" if tags else "")
            + "<dt>Roads</dt><dd><ul>" + "".join(f"<li>{html.escape(road)} to {item(end)}</li>" for road, end in own) + "</ul></dd>"
            + "</dl></aside>")
    same = sorted(n for n, fo in folder_of.items() if fo == where)
    provinces = sorted({fo.split("/")[0] for fo in folder_of.values()})
    boxes = ('<div class="boxes">'
             f'<div><h2>{html.escape((sub or region).replace('-', ' ').capitalize())}</h2><ul>' + "".join(f"<li>{item(n)}</li>" for n in same) + "</ul></div>"
             "<div><h2>Provinces</h2><ul>" + "".join(f"<li>{province_link(p, folder)}</li>" for p in provinces) + "</ul></div>"
             "</div>")
    key = re.search(r"Key: `([^`]+)`", text)
    debug = ('<details class="debug"><summary>Debug</summary>'
             f"<p>Key: <code>{html.escape(key[1]) if key else 'none'}</code></p><p>Name: {html.escape(name)}</p></details>")
    opens = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines() if "(open)" in line]
    open_points = ""
    if names.get("status") == "proposal" and opens:
        open_points = ('<div class="open"><h2>Open points</h2><ul>'
                       + "".join(f"<li>{html.escape(o)}</li>" for o in opens) + "</ul></div>")
    chapter = re.search(r"\[(Chapter \d+: [^\]]+)\]\([^)]*chapters/([\w-]+\.md)\)", text)
    refs = ["base/land/provinces.csv"]
    if name in position:
        refs.append("base/land/places.json")
    if name in people:
        refs.append("base/first-day/places.csv")
    if own:
        refs.append("base/first-day/roads.csv")
    if chapter:
        refs.insert(0, f"{chapter[1]} (wiki/chapters/{chapter[2]})")
    references = ('<details class="refs"><summary>References</summary><ul>'
                  + "".join(f"<li>{html.escape(r)}</li>" for r in refs) + "</ul></details>")
    return card, boxes, open_points, references, debug


def fold(links):
    """Each heading of the list opens and closes what stands under it."""
    start, *parts = re.split(r"<h([23])[^>]*>(.*?)</h\1>", links)
    out, open_levels = [start], []
    for level, name, under in zip(parts[::3], parts[1::3], parts[2::3]):
        while open_levels and open_levels[-1] >= level:
            out.append("</details>")
            open_levels.pop()
        open_levels.append(level)
        out.append(f"<details><summary>{name}</summary>{under}")
    return "".join(out) + "</details>" * len(open_levels)


def viewer(body):
    """The page of the 3D models: its list on the left, and the chosen model beside it."""
    head, rest = body.split("<h2", 1)
    first = re.search(r'href="([^"]+)"', rest)[1]
    links = fold("<h2" + rest).replace('<a href=', '<a target="model" href=')
    return (f'{head}<div class="viewer"><div>{links}</div>'
            f'<div><a id="full" href="{first}">Open full screen</a><iframe name="model" title="The chosen model" src="{first}" allowfullscreen></iframe></div></div>')


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    for address, folder in COPIES.items():
        shutil.copytree(ROOT / folder, OUT / address)
    for name in ("index.html", "icon.svg", "wiki.css", "wiki.js"):
        shutil.copy(ROOT / "site" / name, OUT / name)

    # Each page by its way from the folder of the wiki. The rules in the base are pages too.
    files = {link(p, WIKI): read(p) for p in [*sorted(WIKI.rglob("*.md")), *sorted((ROOT / "base/rules").glob("*.md"))]}
    title = {f: re.search(r"^# (.+)$", text, re.M)[1] for f, (_, text) in files.items()}
    chapters = [f for f in files if f.startswith("chapters/")]
    lists, position = city_lists(), positions()
    page_of = {title[f]: f for f in files if f.startswith("places/")}

    # Which pages mention a page?
    mentions = {f: [] for f in files}
    for f, (_, text) in files.items():
        if is_page(f):
            for name in sorted({link(WIKI / f"{f}/../{name}", WIKI) for name in re.findall(r"\]\(([\w./-]+\.md)", own_text(text))}):
                if name != f and is_page(name):
                    mentions[name].append(f)

    search = []
    for f, (names, text) in files.items():
        url = web(f)
        folder = (WIKI / f).parent
        up = "" if folder == WIKI else link(WIKI, folder) + "/"
        place = re.search(r"chapters/([\w-]+\.md)", text) if is_page(f) else None
        here = f"chapters/{place[1]}" if place else f
        menu = "".join(
            f'<li><a href="{up}{web(c)}"{" aria-current=\"true\"" if c == here else ""}>{html.escape(title[c])}</a></li>'
            for c in chapters)
        body = to_html(text, folder)
        if names.get("status", "decided") != "decided":
            body = body.replace("</h1>", f'</h1><p class="status">{names["status"]}</p>', 1)
        if f == MODELS:
            body = viewer(body)
        if f.startswith("places/") and (title[f] in lists[0] or f.endswith("/index.md")):
            card, boxes, open_points, references, debug = city_parts(f, names, text, title, folder, lists, page_of, position)
            body = body.replace("</h1>", "</h1>" + card, 1) + boxes + open_points + references + debug
        elif is_page(f) and names.get("kind") == "place" and title[f] in position:
            body = body.replace("</h1>", "</h1>" + place_card(title[f], text, position, lists[1]), 1)
        if mentions[f]:
            body += '<h2 id="mentioned">Mentioned on</h2><p class="mentions">' + " ".join(
                f'<a href="{web(link(WIKI / m, folder))}">{html.escape(title[m])}</a>' for m in sorted(mentions[f], key=title.get)) + "</p>"
        page = OUT / "wiki" / url
        page.parent.mkdir(parents=True, exist_ok=True)
        page.write_text(PAGE.format(title=html.escape(title[f]), up=up, root=up + "../", menu=menu, body=body,
            models=f'<li><a href="{up}{web(MODELS)}"{" aria-current=\"true\"" if f == MODELS else ""}>3D models</a></li>'), encoding="utf-8", newline="\n")
        if "old" in names:
            old = page.parent / (names["old"] + ".html")
            old.write_text(MOVED.format(to=link(page, old.parent)), encoding="utf-8", newline="\n")
        search.append([url, title[f], plain(own_text(text))])
    (OUT / "wiki" / "search.json").write_text(json.dumps(search, ensure_ascii=False), encoding="utf-8")
    print(f"{len(files)} wiki pages in {OUT}")


# The old address of a page that has a new name.
MOVED = """<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<title>This page has a new name</title>
<meta http-equiv="refresh" content="0; url={to}">
<link rel="canonical" href="{to}">
<p>This page has a new name: <a href="{to}">{to}</a></p>
</html>
"""

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title} · Ordaren wiki</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="{root}icon.svg">
<link rel="stylesheet" href="{root}compendium/fonts/fonts.css">
<link rel="stylesheet" href="{root}wiki.css">
</head>
<body data-wiki="{up}">
<a class="skip" href="#page">Go to the text</a>
<header>
  <a class="name" href="{root}index.html">Ordaren</a>
  <button id="menu" aria-expanded="false" aria-controls="books">Chapters</button>
  <input id="search" type="search" placeholder="Search the wiki" aria-label="Search the wiki">
</header>
<div id="wrap">
  <nav id="books" aria-label="Chapters"><ol><li><a href="{up}index.html">The wiki, for the DM</a></li>{models}{menu}</ol></nav>
  <main id="page" tabindex="-1">{body}</main>
</div>
<script src="{root}wiki.js"></script>
</body>
</html>
"""

if __name__ == "__main__":
    main()
