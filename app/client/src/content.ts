// Canon content, compiled at build time from the markdown pages in
// pages/*.md + chapters/*.md (see scripts/build-content.mjs) — those
// files are the source of truth; edit one .md file to edit a page.
import raw from "./content.generated.json";
import { pictureUrls } from "./pictures.generated";

export type PageKind =
  | "section" | "place" | "order" | "school" | "beast" | "plant" | "animal" | "clan";

export type PageStatus = "decided" | "proposal" | "open";

export interface GalleryPicture {
  file: string;
  caption: string;
  url: string;
}

export interface WikiPage {
  slug: string;
  title: string;
  subtitle: string;
  kind: PageKind;
  chapter: number;
  chapterTitle: string;
  parent: string | null;
  status: PageStatus;
  tags: string[];
  /** Path in pictures/ named in front matter, if any. */
  picture: string | null;
  pictureCaption: string;
  /** Bundled URL of the front-matter picture, if any. */
  pictureUrl: string | null;
  /** More pictures, shown below the text. */
  gallery: GalleryPicture[];
  body: string;
  children: string[];
}

export interface Chapter {
  num: number;
  slug: string;
  title: string;
  intro: string;
  pages: string[];
}

interface Content {
  chapters: Chapter[];
  pages: (Omit<WikiPage, "pictureUrl" | "gallery"> & { gallery: Omit<GalleryPicture, "url">[] })[];
  links: Record<string, string>;
  state: string;
}

const content = raw as unknown as Content;

export const chapters = content.chapters;
export const pages: WikiPage[] = content.pages.map((p) => ({
  ...p,
  pictureUrl: p.picture ? pictureUrls[p.picture] ?? null : null,
  gallery: p.gallery.map((g) => ({ ...g, url: pictureUrls[g.file] ?? "" })),
}));
export const stateDate = content.state;

export const pageBySlug = new Map(pages.map((p) => [p.slug, p]));
export const chapterByNum = new Map(chapters.map((c) => [c.num, c]));

// Name -> slug for wiki cross-links: entry titles plus the aliases
// declared in front matter (e.g. Mere, Cindeval, Tranelle).
export const linkNames: Record<string, string> = { ...content.links };

// Tag index: every tag from front matter, with its pages.
export const tagIndex = new Map<string, WikiPage[]>();
for (const p of pages) {
  for (const tag of p.tags) {
    const arr = tagIndex.get(tag) ?? [];
    arr.push(p);
    tagIndex.set(tag, arr);
  }
}
export const allTags = [...tagIndex.entries()]
  .map(([tag, tagged]) => ({ tag, count: tagged.length }))
  .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

export const KIND_LABEL: Record<PageKind, string> = {
  section: "Subject",
  place: "Place",
  order: "Knight order",
  school: "Sword school",
  beast: "Huge beast",
  plant: "Plant",
  animal: "Animal",
  clan: "Sorenai clan",
};

// Backlinks: pages whose body mentions a linked name of this page.
const namesBySlug = new Map<string, string[]>();
for (const [name, slug] of Object.entries(linkNames)) {
  const arr = namesBySlug.get(slug) ?? [];
  arr.push(name);
  namesBySlug.set(slug, arr);
}

const backlinkCache = new Map<string, WikiPage[]>();
export function backlinks(slug: string): WikiPage[] {
  const hit = backlinkCache.get(slug);
  if (hit) return hit;
  const names = namesBySlug.get(slug) ?? [];
  const out: WikiPage[] = [];
  if (names.length) {
    const re = new RegExp(
      `\\b(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`,
    );
    for (const p of pages) {
      if (p.slug === slug || p.parent === slug) continue;
      if (re.test(p.body)) out.push(p);
    }
  }
  backlinkCache.set(slug, out);
  return out;
}

// Outgoing links from a page (subjects it mentions), for "See also".
export function outgoing(page: WikiPage): WikiPage[] {
  const seen = new Set<string>();
  const out: WikiPage[] = [];
  for (const [name, slug] of Object.entries(linkNames)) {
    if (slug === page.slug || seen.has(slug)) continue;
    if (new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(page.body)) {
      const target = pageBySlug.get(slug);
      if (target) { seen.add(slug); out.push(target); }
    }
  }
  return out.slice(0, 24);
}

export interface SearchHit {
  page: WikiPage;
  snippet: string;
  titleMatch: boolean;
}

export function searchWiki(query: string): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const p of pages) {
    const titleHit =
      p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q);
    const idx = p.body.toLowerCase().indexOf(q);
    if (!titleHit && idx < 0) continue;
    let snippet = "";
    if (idx >= 0) {
      const start = Math.max(0, idx - 70);
      snippet =
        (start > 0 ? "…" : "") +
        p.body.slice(start, idx + q.length + 90).replace(/[#*|`[\]]/g, "").replace(/\s+/g, " ") +
        "…";
    } else {
      snippet = p.body.replace(/[#*|`[\]]/g, "").replace(/\s+/g, " ").slice(0, 160) + "…";
    }
    hits.push({ page: p, snippet, titleMatch: titleHit });
  }
  hits.sort((a, b) => Number(b.titleMatch) - Number(a.titleMatch));
  return hits.slice(0, 80);
}

// Chapter 18 board items, derived from its three pages.
export interface BoardItem {
  key: string;
  group: string;
  text: string;
}

function boardKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);
}

export function boardItems(): { conflicts: BoardItem[]; open: BoardItem[]; rejected: string } {
  const conflictsPage = pages.find((p) => p.chapter === 18 && p.title.startsWith("Facts"));
  const openPage = pages.find((p) => p.chapter === 18 && p.title === "Open points");
  const rejectedPage = pages.find((p) => p.chapter === 18 && p.title.startsWith("Rejected"));
  const conflicts: BoardItem[] = [];
  for (const line of (conflictsPage?.body ?? "").split("\n")) {
    const m = line.match(/^\d+\.\s+(.*)$/);
    if (m?.[1]) conflicts.push({ key: boardKey(m[1]), group: "Facts that do not agree", text: m[1] });
  }
  const open: BoardItem[] = [];
  let group = "Open points";
  for (const line of (openPage?.body ?? "").split("\n")) {
    const g = line.match(/^\*\*(.+)\*\*$/);
    if (g?.[1]) { group = g[1]; continue; }
    const m = line.match(/^-\s+(.*)$/);
    if (m?.[1]) open.push({ key: boardKey(m[1]), group, text: m[1] });
  }
  return { conflicts, open, rejected: rejectedPage?.body ?? "" };
}

export function excerpt(page: WikiPage, len = 150): string {
  const text = page.body.replace(/[#*|`[\]]/g, "").replace(/\s+/g, " ").trim();
  return text.length > len ? text.slice(0, len).trimEnd() + "…" : text;
}
