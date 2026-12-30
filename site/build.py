"""Puts the website together in _site/: a front page, the wiki, the compendium, the globe and the map.

    pip install markdown
    python site/build.py
    python -m http.server --directory _site

The wiki stays plain Markdown. This script only makes web pages from it.
"""
import csv, html, json, os, re, shutil
from pathlib import Path
import markdown

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"
WIKI = ROOT / "wiki"
PAGES = ("pages/", "places/", "../base/")

# Address on the website -> folder in the repository.
COPIES = {"compendium": "compendium", "globe": "globe/page", "maps": "maps", "wiki/pictures": "wiki/pictures", "base/first-day": "base/first-day", "base/rules/dueling": "base/rules/dueling", "base/land": "base/land"}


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
    with open(folder / link[1], encoding="utf-8", newline="") as f:
        head, *rows = csv.reader(f)
    row = lambda cells, tag: "<tr>" + "".join(f"<{tag}>{html.escape(cell)}</{tag}>" for cell in cells) + "</tr>"
    names = [name[:1].upper() + name[1:].replace("_", " ") for name in head]
    return (f'<table><thead>{row(names, "th")}</thead><tbody>{"".join(row(cells, "td") for cells in rows)}</tbody></table>\n\n'
            f'<p><a href="{link[1]}">This list as a file</a></p>')


def to_html(text, folder):
    text = re.sub(r"^\[[^\]]*\]\(([\w./-]+\.csv)\)$", lambda link: table(link, folder), text, flags=re.M)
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

    # Which pages mention a page?
    mentions = {f: [] for f in files}
    for f, (_, text) in files.items():
        if f.startswith(PAGES):
            for name in sorted({link(WIKI / f"{f}/../{name}", WIKI) for name in re.findall(r"\]\(([\w./-]+\.md)", own_text(text))}):
                if name != f and name.startswith(PAGES):
                    mentions[name].append(f)

    search = []
    for f, (names, text) in files.items():
        url = web(f)
        folder = (WIKI / f).parent
        up = "" if folder == WIKI else link(WIKI, folder) + "/"
        place = re.search(r"chapters/([\w-]+\.md)", text) if f.startswith(PAGES) else None
        here = f"chapters/{place[1]}" if place else f
        menu = "".join(
            f'<li><a href="{up}{web(c)}"{" aria-current=\"true\"" if c == here else ""}>{html.escape(title[c])}</a></li>'
            for c in chapters)
        body = to_html(text, folder)
        if names.get("status", "decided") != "decided":
            body = body.replace("</h1>", f'</h1><p class="status">{names["status"]}</p>', 1)
        if mentions[f]:
            body += '<h2 id="mentioned">Mentioned on</h2><p class="mentions">' + " ".join(
                f'<a href="{web(link(WIKI / m, folder))}">{html.escape(title[m])}</a>' for m in sorted(mentions[f], key=title.get)) + "</p>"
        page = OUT / "wiki" / url
        page.parent.mkdir(parents=True, exist_ok=True)
        page.write_text(PAGE.format(title=html.escape(title[f]), up=up, root=up + "../", menu=menu, body=body), encoding="utf-8", newline="\n")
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
  <nav id="books" aria-label="Chapters"><ol><li><a href="{up}index.html">The wiki, for the DM</a></li>{menu}</ol></nav>
  <main id="page" tabindex="-1">{body}</main>
</div>
<script src="{root}wiki.js"></script>
</body>
</html>
"""

if __name__ == "__main__":
    main()
