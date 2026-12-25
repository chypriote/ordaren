// Compiles the markdown canon (pages/*.md + chapters/*.md + pictures/)
// into the bundle the app reads:
//   client/src/content.generated.json   chapters, pages, link names, state
//   client/src/pictures.generated.ts    imports for front-matter pictures
//
// The markdown files are the source of truth — editing a page means editing
// one .md file, then rebuilding. This script runs automatically as part of
// the Space client build (client/build.mjs) and the local build
// (local/package.json). Plain Node, no dependencies.
//
// Front matter is a small YAML subset: `key: value` lines where value is a
// plain scalar, a "double-quoted" string, a number, or an inline list
// [a, b, "c d"]. See README.md for the fields.

import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const KINDS = ["section", "place", "order", "school", "beast", "plant", "animal", "clan"];
const STATUSES = ["decided", "proposal", "open"];
// Entry kinds are linkable by their title; sections/schools link only via
// explicit `aliases:` in front matter (their titles are often phrases or
// duplicated across chapters).
const ENTRY_KINDS = new Set(["place", "order", "beast", "plant", "animal", "clan"]);

function parseValue(raw, where) {
  const v = raw.trim();
  if (v.startsWith("[") && v.endsWith("]")) {
    const inner = v.slice(1, -1).trim();
    if (!inner) return [];
    return splitList(inner).map((item) => parseValue(item, where));
  }
  if (v.startsWith('"')) {
    try {
      return JSON.parse(v);
    } catch {
      throw new Error(`${where}: bad quoted string ${v}`);
    }
  }
  if (/^-?\d+$/.test(v)) return Number(v);
  return v;
}

function splitList(inner) {
  const out = [];
  let cur = "";
  let inQuote = false;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (inQuote) {
      cur += ch;
      if (ch === "\\") cur += inner[++i] ?? "";
      else if (ch === '"') inQuote = false;
    } else if (ch === '"') {
      inQuote = true;
      cur += ch;
    } else if (ch === ",") {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function parseMarkdownFile(path, label) {
  const text = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
  if (!text.startsWith("---\n")) {
    throw new Error(`${label}: missing front matter (file must start with ---)`);
  }
  const end = text.indexOf("\n---\n", 4);
  if (end < 0) throw new Error(`${label}: front matter is not closed with ---`);
  const fm = {};
  for (const line of text.slice(4, end).split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const m = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*):\s*(.*)$/);
    if (!m) throw new Error(`${label}: cannot parse front-matter line: ${line}`);
    fm[m[1]] = parseValue(m[2], label);
  }
  const body = text.slice(end + 5).replace(/^\n+/, "").replace(/\s+$/, "");
  return { fm, body };
}

function requireString(fm, key, label) {
  if (typeof fm[key] !== "string" || !fm[key]) {
    throw new Error(`${label}: front matter needs a non-empty "${key}"`);
  }
  return fm[key];
}

function stringList(fm, key, label) {
  if (fm[key] === undefined) return [];
  if (!Array.isArray(fm[key]) || fm[key].some((x) => typeof x !== "string")) {
    throw new Error(`${label}: "${key}" must be a list like [a, b]`);
  }
  return fm[key];
}

export function buildContent(root = ROOT) {
  const pagesDir = join(root, "pages");
  const chaptersDir = join(root, "chapters");
  const picturesDir = join(root, "pictures");

  // --- chapters ---
  const chapterFiles = readdirSync(chaptersDir).filter((f) => f.endsWith(".md")).sort();
  const chapters = [];
  const chapterBySlug = new Map();
  let state = "";
  for (const file of chapterFiles) {
    const label = `chapters/${file}`;
    const { fm, body } = parseMarkdownFile(join(chaptersDir, file), label);
    const slug = requireString(fm, "slug", label);
    const title = requireString(fm, "title", label);
    if (!Number.isInteger(fm.num)) throw new Error(`${label}: "num" must be a number`);
    if (chapterBySlug.has(slug)) throw new Error(`${label}: duplicate chapter slug "${slug}"`);
    if (typeof fm.state === "string" && fm.state) state = fm.state;
    const chapter = { num: fm.num, slug, title, intro: body, pages: [] };
    chapters.push(chapter);
    chapterBySlug.set(slug, chapter);
  }
  chapters.sort((a, b) => a.num - b.num);

  // --- pages ---
  const pageFiles = readdirSync(pagesDir).filter((f) => f.endsWith(".md")).sort();
  const pages = [];
  const pageBySlug = new Map();
  for (const file of pageFiles) {
    const label = `pages/${file}`;
    const { fm, body } = parseMarkdownFile(join(pagesDir, file), label);
    const slug = requireString(fm, "slug", label);
    const title = requireString(fm, "title", label);
    const kind = fm.kind ?? "section";
    if (!KINDS.includes(kind)) {
      throw new Error(`${label}: kind "${kind}" is not one of ${KINDS.join(", ")}`);
    }
    const chapterSlug = requireString(fm, "chapter", label);
    const chapter = chapterBySlug.get(chapterSlug);
    if (!chapter) {
      throw new Error(
        `${label}: chapter "${chapterSlug}" does not exist (known: ${[...chapterBySlug.keys()].join(", ")})`,
      );
    }
    const status = fm.status ?? "decided";
    if (!STATUSES.includes(status)) {
      throw new Error(`${label}: status "${status}" is not one of ${STATUSES.join(", ")}`);
    }
    if (pageBySlug.has(slug)) throw new Error(`${label}: duplicate page slug "${slug}"`);
    if (file !== `${slug}.md`) {
      console.warn(`warning: ${label} — filename does not match slug "${slug}" (rename to ${slug}.md)`);
    }
    let picture = null;
    if (fm.picture !== undefined) {
      if (typeof fm.picture !== "string" || !fm.picture) {
        throw new Error(`${label}: "picture" must be a filename in pictures/`);
      }
      const name = fm.picture.replace(/^pictures\//, "");
      if (!existsSync(join(picturesDir, name))) {
        throw new Error(`${label}: picture "${fm.picture}" not found in pictures/`);
      }
      picture = name;
    }
    const page = {
      slug,
      title,
      subtitle: typeof fm.subtitle === "string" ? fm.subtitle : "",
      kind,
      chapter: chapter.num,
      chapterTitle: chapter.title,
      parent: typeof fm.parent === "string" && fm.parent ? fm.parent : null,
      order: Number.isInteger(fm.order) ? fm.order : Number.MAX_SAFE_INTEGER,
      status,
      tags: stringList(fm, "tags", label),
      aliases: stringList(fm, "aliases", label),
      linkable: fm.linkable !== false && fm.linkable !== "false",
      picture,
      pictureCaption: typeof fm.picture_caption === "string" ? fm.picture_caption : "",
      body,
      children: [],
    };
    pages.push(page);
    pageBySlug.set(slug, page);
  }
  pages.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

  // --- parents, children, chapter page lists ---
  for (const page of pages) {
    if (page.parent) {
      const parent = pageBySlug.get(page.parent);
      if (!parent) throw new Error(`pages/${page.slug}.md: parent "${page.parent}" does not exist`);
      parent.children.push(page.slug);
    } else {
      chapterBySlug.get(
        chapters.find((c) => c.num === page.chapter).slug,
      ).pages.push(page.slug);
    }
  }

  // --- link names: entry titles + explicit aliases ---
  const links = {};
  for (const page of pages) {
    const names = [
      ...(ENTRY_KINDS.has(page.kind) && page.linkable ? [page.title] : []),
      ...page.aliases,
    ];
    for (const name of names) {
      if (links[name] && links[name] !== page.slug) {
        console.warn(
          `warning: link name "${name}" claimed by both ${links[name]} and ${page.slug}; keeping ${links[name]}`,
        );
        continue;
      }
      links[name] = page.slug;
    }
  }

  // Warn about [[...]] links that resolve to nothing.
  for (const page of pages) {
    for (const m of page.body.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)) {
      if (!links[m[1].trim()]) {
        console.warn(`warning: pages/${page.slug}.md links [[${m[1]}]] but no page has that name/alias`);
      }
    }
  }

  const content = {
    chapters: chapters.map(({ num, slug, title, intro, pages: ps }) => ({
      num, slug, title, intro, pages: ps,
    })),
    pages: pages.map(({ order, aliases, linkable, ...rest }) => rest),
    links,
    state,
  };

  const outJson = join(root, "client/src/content.generated.json");
  writeFileSync(outJson, JSON.stringify(content) + "\n");

  // --- front-matter pictures as bundler imports ---
  const withPictures = pages.filter((p) => p.picture);
  const lines = [
    "// Generated by scripts/build-content.mjs from pages/*.md front matter.",
    "// Do not edit — add a picture file to pictures/ and name it in the",
    "// page's front matter (picture: file.jpg), then rebuild.",
  ];
  withPictures.forEach((p, i) => {
    lines.push(`import pic${i} from "../../pictures/${p.picture}";`);
  });
  lines.push(
    "export const pagePictures: Record<string, string> = {" +
      withPictures.map((p, i) => `${JSON.stringify(p.slug)}: pic${i}`).join(", ") +
      "};",
    "",
  );
  writeFileSync(join(root, "client/src/pictures.generated.ts"), lines.join("\n"));

  return { pageCount: pages.length, chapterCount: chapters.length, linkCount: Object.keys(links).length };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = buildContent();
  console.log(
    `content: ${r.pageCount} pages, ${r.chapterCount} chapters, ${r.linkCount} link names -> client/src/content.generated.json`,
  );
}
