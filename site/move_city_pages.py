"""Move the city pages from wiki/pages/ to wiki/places/<region>/<sub-region>/, and fix the relative links.

Usage: python3 site/move_city_pages.py <cities-by-province.md> [--dry-run]

The list gives the folder of each city. A page moves only when its file is a place (kind: place) and its name is in the list.
"""
import posixpath
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WIKI = ROOT / "wiki"
LINK = re.compile(r"\]\(([^)\s]+)\)")


def folders(list_path):
    """Map each place name to its folder, such as varagne/west-valleys-north."""
    found, folder = {}, None
    for line in Path(list_path).read_text(encoding="utf-8").splitlines():
        m = re.match(r"^`([a-z-]+(?:/[a-z-]+)?)` ·", line)
        if m:
            folder = m.group(1)
            continue
        if folder and line.strip() and not line.startswith(("#", "`", "-", "Nico", "Province", "561", "Choices", "A province", "Chapter")):
            for name in re.split(r",\s*", line.strip()):
                name = name.strip().strip("*").strip()
                if name:
                    found[name.lower()] = folder
            folder = None
    return found


def moves(list_path):
    """Old path -> new path from the root of the repository, for every city page of the list."""
    where = folders(list_path)
    out = {}
    for page in sorted((WIKI / "pages").glob("*.md")):
        if page.stem not in where:
            continue
        if not re.search(r"^kind: place$", page.read_text(encoding="utf-8"), re.M):
            continue
        out[f"wiki/pages/{page.name}"] = f"wiki/places/{where[page.stem]}/{page.name}"
    return out


def relink(text, old_dir, new_dir, mapping):
    """Rewrite each relative link so that it still leads to the same file."""
    moved_source = old_dir != new_dir

    def fix(m):
        target = m.group(1)
        if re.match(r"^[a-z]+:", target) or target.startswith("#"):
            return m.group(0)
        path, _, anchor = target.partition("#")
        absolute = posixpath.normpath(posixpath.join(old_dir, path))
        if not moved_source and absolute not in mapping:
            return m.group(0)
        new_abs = mapping.get(absolute, absolute)
        new_rel = posixpath.relpath(new_abs, new_dir or ".")
        if path.endswith("/") and not new_rel.endswith("/"):
            new_rel += "/"
        return "](" + new_rel + (f"#{anchor}" if anchor else "") + ")"
    return LINK.sub(fix, text)


def main():
    list_path = sys.argv[1]
    dry = "--dry-run" in sys.argv
    mapping = moves(list_path)
    print(f"{len(mapping)} city pages to move")
    for old, new in mapping.items():
        print(f"  {old} -> {new}")
    if dry:
        return
    for md in ROOT.rglob("*.md"):
        if any(part in (".git", "_site") for part in md.relative_to(ROOT).parts):
            continue
        rel = md.relative_to(ROOT).as_posix()
        new_rel = mapping.get(rel, rel)
        text = md.read_text(encoding="utf-8")
        fixed = relink(text, posixpath.dirname(rel), posixpath.dirname(new_rel), mapping)
        if fixed != text:
            md.write_text(fixed, encoding="utf-8")
    for old, new in mapping.items():
        target = ROOT / new
        target.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["git", "mv", old, new], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
