// Hash routing: every subject is a real, linkable page —
//   #/                 home
//   #/chapter/4        chapter index
//   #/page/the-mere    one subject page (stable slug URL)
//   #/board            conflicts & open points
//   #/pins             session pins
//   #/search/mere      search results
//   #/tag/animal       pages carrying a tag
// Hash URLs work the same in the Muse Space iframe and in the local
// static build (no server rewrites needed), and browser back/forward
// walk the navigation history.

export type View =
  | { type: "home" }
  | { type: "chapter"; num: number }
  | { type: "page"; slug: string }
  | { type: "board" }
  | { type: "pins" }
  | { type: "search"; q: string }
  | { type: "tag"; tag: string };

export function viewToHash(view: View): string {
  switch (view.type) {
    case "home":
      return "#/";
    case "chapter":
      return `#/chapter/${view.num}`;
    case "page":
      return `#/page/${view.slug}`;
    case "board":
      return "#/board";
    case "pins":
      return "#/pins";
    case "search":
      return `#/search/${encodeURIComponent(view.q)}`;
    case "tag":
      return `#/tag/${encodeURIComponent(view.tag)}`;
  }
}

export function parseHash(hash: string): View {
  const raw = hash.replace(/^#/, "");
  if (!raw || raw === "/") return { type: "home" };
  const parts = raw.replace(/^\//, "").split("/");
  const [head, arg] = parts;
  if (head === "chapter" && arg && /^\d+$/.test(arg)) {
    return { type: "chapter", num: Number(arg) };
  }
  if (head === "page" && arg) return { type: "page", slug: decodeURIComponent(arg) };
  if (head === "board") return { type: "board" };
  if (head === "pins") return { type: "pins" };
  if (head === "search" && arg) return { type: "search", q: decodeURIComponent(arg) };
  if (head === "tag" && arg) return { type: "tag", tag: decodeURIComponent(arg) };
  // Legacy links from before routing: #the-mere, #chapter-4
  const legacyChapter = raw.match(/^chapter-(\d+)$/);
  if (legacyChapter?.[1]) return { type: "chapter", num: Number(legacyChapter[1]) };
  if (/^[a-z0-9][a-z0-9-]*$/.test(raw)) return { type: "page", slug: raw };
  return { type: "home" };
}
