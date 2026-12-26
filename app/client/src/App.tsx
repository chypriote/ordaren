import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  KIND_LABEL,
  allTags,
  backlinks,
  boardItems,
  chapterByNum,
  chapters,
  excerpt,
  outgoing,
  pageBySlug,
  pages,
  searchWiki,
  stateDate,
  tagIndex,
  type WikiPage,
} from "./content";
import { Markdown, type Nav } from "./markdown";
import { parseHash, viewToHash, type View } from "./router";
import { FIELDS } from "./fields";
import {
  api,
  fileToBase64,
  type NoteKind,
  type Workspace,
  type WorkspaceNote as Note,
} from "./workspace-api";

const NOTE_KIND_LABEL: Record<NoteKind, string> = {
  note: "Note",
  proposal: "Proposal",
  open: "Open point",
  decided: "Decided",
};

function kindChipStyle(kind: NoteKind): React.CSSProperties {
  if (kind === "proposal") return { color: "var(--proposal)", background: "var(--proposal-bg)" };
  if (kind === "open") return { color: "var(--open)", background: "var(--open-bg)" };
  if (kind === "decided") return { color: "var(--decided)", background: "var(--decided-bg)" };
  return { color: "var(--dim)", background: "var(--surface2)" };
}

export function App() {
  // Hash routing: the URL names the current page (#/page/the-mere), so
  // browser back/forward work and any page can be linked directly.
  const [view, setView] = useState<View>(() => parseHash(window.location.hash));
  const [depth, setDepth] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [searchText, setSearchText] = useState("");
  const viewRef = useRef(view);
  viewRef.current = view;

  const workspace = useQuery({
    queryKey: ["workspace"],
    queryFn: () => api.getWorkspace(),
  });
  const ws: Workspace = workspace.data ?? { notes: [], pins: [], pictures: [], board: [] };

  useEffect(() => {
    window.history.replaceState({ idx: 0 }, "");
    const onPop = (e: PopStateEvent) => {
      setView(parseHash(window.location.hash));
      setDepth(typeof e.state?.idx === "number" ? e.state.idx : 0);
      setDrawer(false);
      window.scrollTo({ top: 0 });
    };
    const onHash = () => {
      // Manual hash edit or an anchor we did not intercept.
      if (window.location.hash !== viewToHash(viewRef.current)) {
        setView(parseHash(window.location.hash));
        window.scrollTo({ top: 0 });
      }
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  useEffect(() => {
    if (view.type === "search") setSearchText(view.q);
    const page = view.type === "page" ? pageBySlug.get(view.slug) : undefined;
    const chapter = view.type === "chapter" ? chapterByNum.get(view.num) : undefined;
    document.title = page
      ? `${page.title} · Ordaren`
      : chapter
        ? `${chapter.title} · Ordaren`
        : view.type === "board"
          ? "Open points · Ordaren"
          : view.type === "pins"
            ? "Session pins · Ordaren"
            : view.type === "tag"
              ? `#${view.tag} · Ordaren`
              : "Ordaren Workspace";
  }, [view]);

  const go = (v: View) => {
    const hash = viewToHash(v);
    if (hash !== window.location.hash) {
      const idx = depth + 1;
      window.history.pushState({ idx }, "", hash);
      setDepth(idx);
    }
    setView(v);
    setDrawer(false);
    window.scrollTo({ top: 0 });
  };
  const back = () => window.history.back();
  const nav: Nav = useMemo(
    () => ({
      openPage: (slug) => go({ type: "page", slug }),
      openChapter: (num) => go({ type: "chapter", num }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [depth],
  );

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    if (searchText.trim().length >= 2) go({ type: "search", q: searchText.trim() });
  };

  const currentChapter =
    view.type === "chapter"
      ? view.num
      : view.type === "page"
        ? pageBySlug.get(view.slug)?.chapter
        : undefined;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-40 bg-[var(--bg)]" style={{ height: "env(safe-area-inset-top)" }} />
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/95 pt-safe backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2">
          {depth > 0 ? (
            <button
              type="button"
              aria-label="Back"
              onClick={back}
              className="rounded-lg px-2 text-lg text-[var(--accent)]"
            >
              ←
            </button>
          ) : (
            <span className="w-8" />
          )}
          <button
            type="button"
            onClick={() => go({ type: "home" })}
            className="font-serif text-lg font-semibold tracking-wide text-[var(--accent)]"
          >
            Ordaren
          </button>
          <form onSubmit={submitSearch} className="min-w-0 flex-1">
            <input
              aria-label="Search the wiki"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search a name, place, beast…"
              className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm outline-none focus:border-[var(--glow)]"
            />
          </form>
          <button
            type="button"
            onClick={() => go({ type: "pins" })}
            aria-label={`Session pins (${ws.pins.length})`}
            className="rounded-lg px-2 text-sm font-medium text-[var(--accent)]"
          >
            📌<span className="ml-1 hidden sm:inline">Pins</span>
            {ws.pins.length > 0 && <span className="ml-1 text-xs text-[var(--dim)]">{ws.pins.length}</span>}
          </button>
          <button
            type="button"
            onClick={() => go({ type: "board" })}
            className="rounded-lg px-2 text-sm font-medium text-[var(--accent)]"
          >
            <span className="hidden sm:inline">Open points</span>
            <span className="sm:hidden">Board</span>
          </button>
          <button
            type="button"
            aria-label="Chapters"
            onClick={() => setDrawer(!drawer)}
            className="rounded-lg px-2 text-lg text-[var(--accent)] lg:hidden"
          >
            ☰
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-8 px-3 pb-16">
        <aside className="sticky top-16 hidden h-[calc(100vh-5rem)] w-60 shrink-0 overflow-y-auto py-5 lg:block">
          <ChapterNav current={currentChapter} go={go} />
        </aside>
        {drawer && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
            <div className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-[var(--surface)] p-4 pt-safe shadow-xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-serif text-lg font-semibold text-[var(--accent)]">Chapters</span>
                <button type="button" aria-label="Close chapters" onClick={() => setDrawer(false)} className="px-2 text-lg">
                  ✕
                </button>
              </div>
              <ChapterNav current={currentChapter} go={go} />
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1 py-5">
          {view.type === "home" && <Home go={go} nav={nav} ws={ws} />}
          {view.type === "chapter" && <ChapterView num={view.num} go={go} nav={nav} ws={ws} />}
          {view.type === "page" && <PageView slug={view.slug} go={go} nav={nav} ws={ws} />}
          {view.type === "board" && <BoardView nav={nav} ws={ws} />}
          {view.type === "pins" && <PinsView go={go} ws={ws} />}
          {view.type === "search" && <SearchView q={view.q} go={go} />}
          {view.type === "tag" && <TagView tag={view.tag} go={go} ws={ws} />}
        </main>
      </div>
    </div>
  );
}

function ChapterNav({ current, go }: { current?: number; go: (v: View) => void }) {
  return (
    <nav aria-label="Chapters" className="space-y-0.5">
      {chapters.map((c) => (
        <a
          key={c.num}
          href={`#/chapter/${c.num}`}
          onClick={(e) => { e.preventDefault(); go({ type: "chapter", num: c.num }); }}
          className={`flex w-full items-baseline gap-2 whitespace-normal rounded-lg px-2.5 py-1.5 text-left text-sm ${
            current === c.num
              ? "bg-[var(--surface2)] font-semibold text-[var(--accent)]"
              : "text-[var(--text)]"
          }`}
        >
          <span className="w-5 shrink-0 text-right font-serif text-xs text-[var(--copper)]">{c.num}</span>
          <span className="min-w-0 flex-1 leading-snug">{c.title}</span>
        </a>
      ))}
      <p className="px-2.5 pt-4 text-xs leading-relaxed text-[var(--dim)]">
        Canon: markdown pages, state of {stateDate}. Unmarked facts are decided;{" "}
        <span className="font-semibold" style={{ color: "var(--proposal)" }}>proposal</span> and{" "}
        <span className="font-semibold" style={{ color: "var(--open)" }}>open</span> marks are kept
        as written.
      </p>
    </nav>
  );
}

function PageCard({ page, go, ws }: { page: WikiPage; go: (v: View) => void; ws: Workspace }) {
  const noteCount = ws.notes.filter((n) => n.pageSlug === page.slug).length;
  const pinned = ws.pins.includes(page.slug);
  return (
    <a
      href={`#/page/${page.slug}`}
      onClick={(e) => { e.preventDefault(); go({ type: "page", slug: page.slug }); }}
      className="block w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3.5 text-left"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-serif text-lg font-semibold leading-snug">{page.title}</span>
        <span className="shrink-0 text-xs text-[var(--dim)]">
          {pinned ? "📌 " : ""}
          {noteCount > 0 ? `${noteCount} note${noteCount > 1 ? "s" : ""}` : ""}
        </span>
      </div>
      {page.subtitle && <div className="text-sm italic text-[var(--copper)]">{page.subtitle}</div>}
      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[var(--dim)]">{excerpt(page)}</p>
      {page.children.length > 0 && (
        <div className="mt-1.5 text-xs font-medium text-[var(--glow)]">
          {page.children.length} pages inside
        </div>
      )}
    </a>
  );
}

function Home({ go, nav, ws }: { go: (v: View) => void; nav: Nav; ws: Workspace }) {
  const short = chapterByNum.get(2);
  const tenNames = pages.find((p) => p.title === "Ten names to know first");
  const board = boardItems();
  const resolved = new Set(ws.board.filter((b) => b.status === "resolved").map((b) => b.itemKey));
  const openCount =
    board.conflicts.filter((i) => !resolved.has(i.key)).length +
    board.open.filter((i) => !resolved.has(i.key)).length;
  const recentNotes = [...ws.notes].slice(-5).reverse();

  return (
    <div>
      <div className="relative overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--accent)] px-5 py-6 text-[var(--on-accent)]">
        <svg aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 opacity-25" viewBox="0 0 200 200">
          {[92, 72, 52, 32].map((r) => (
            <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 5" />
          ))}
          <circle cx="100" cy="100" r="10" fill="currentColor" />
        </svg>
        <h1 className="relative font-serif text-3xl font-semibold">Ordaren in short</h1>
        <div className="relative mt-3 max-w-2xl [&_.wiki-prose]:text-[1.02rem]">
          {short && <Markdown body={short.intro} nav={nav} />}
        </div>
      </div>

      {tenNames && (
        <section className="mt-8">
          <h2 className="font-serif text-2xl font-semibold text-[var(--accent)]">Ten names to know first</h2>
          <div className="mt-3">
            <Markdown body={tenNames.body} nav={nav} selfSlug={tenNames.slug} />
          </div>
        </section>
      )}

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => go({ type: "board" })}
          className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 text-left"
        >
          <div className="font-serif text-xl font-semibold">Conflicts &amp; open points</div>
          <p className="mt-1 text-sm text-[var(--dim)]">
            {openCount} still open from chapter 18 — conflicts, undecided points, and the rejected
            ideas not to propose again.
          </p>
        </button>
        <button
          type="button"
          onClick={() => go({ type: "pins" })}
          className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 text-left"
        >
          <div className="font-serif text-xl font-semibold">Session pins</div>
          <p className="mt-1 text-sm text-[var(--dim)]">
            {ws.pins.length
              ? `${ws.pins.length} page${ws.pins.length > 1 ? "s" : ""} pinned for the table.`
              : "Pin pages while preparing, then keep them one tap away at the table."}
          </p>
        </button>
      </section>

      {recentNotes.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-2xl font-semibold text-[var(--accent)]">Latest workspace notes</h2>
          <ul className="mt-3 space-y-2">
            {recentNotes.map((n) => {
              const p = pageBySlug.get(n.pageSlug);
              return (
                <li key={n.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3.5">
                  <button
                    type="button"
                    onClick={() => p && go({ type: "page", slug: p.slug })}
                    className="font-serif font-semibold text-[var(--glow)]"
                  >
                    {p?.title ?? n.pageSlug}
                  </button>{" "}
                  <span className="rounded-full px-2 py-px text-xs font-semibold" style={kindChipStyle(n.kind)}>
                    {NOTE_KIND_LABEL[n.kind]}
                  </span>
                  <p className="mt-1 line-clamp-2 text-sm text-[var(--dim)]">{n.text}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-[var(--accent)]">Browse by tag</h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {allTags.map(({ tag, count }) => (
            <a
              key={tag}
              href={`#/tag/${encodeURIComponent(tag)}`}
              onClick={(e) => { e.preventDefault(); go({ type: "tag", tag }); }}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-sm text-[var(--glow)]"
            >
              {tag} <span className="text-xs text-[var(--dim)]">{count}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-[var(--accent)]">The nineteen chapters</h2>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {chapters.map((c) => {
            const count = pages.filter((p) => p.chapter === c.num).length;
            return (
              <button
                key={c.num}
                type="button"
                onClick={() => go({ type: "chapter", num: c.num })}
                className="flex items-baseline gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3.5 text-left"
              >
                <span className="font-serif text-2xl font-semibold text-[var(--copper)]">{c.num}</span>
                <span>
                  <span className="block font-serif text-lg font-semibold leading-snug">{c.title}</span>
                  <span className="text-xs text-[var(--dim)]">{count} pages</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function ChapterView({ num, go, nav, ws }: { num: number; go: (v: View) => void; nav: Nav; ws: Workspace }) {
  const chapter = chapterByNum.get(num);
  if (!chapter) return <p>Chapter not found.</p>;
  const sectionPages = chapter.pages
    .map((s) => pageBySlug.get(s))
    .filter((p): p is WikiPage => Boolean(p));
  return (
    <div>
      <div className="text-sm font-medium uppercase tracking-wide text-[var(--copper)]">
        Chapter {chapter.num}
      </div>
      <h1 className="mt-1 font-serif text-3xl font-semibold text-[var(--accent)]">{chapter.title}</h1>
      {chapter.intro && (
        <div className="mt-4">
          <Markdown body={chapter.intro} nav={nav} />
        </div>
      )}
      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        {sectionPages.map((p) => (
          <PageCard key={p.slug} page={p} go={go} ws={ws} />
        ))}
      </div>
      <div className="mt-8 flex justify-between gap-3">
        {num > 1 && (
          <button type="button" onClick={() => go({ type: "chapter", num: num - 1 })} className="text-sm font-medium text-[var(--glow)]">
            ← {chapterByNum.get(num - 1)?.title}
          </button>
        )}
        {num < 19 && (
          <button type="button" onClick={() => go({ type: "chapter", num: num + 1 })} className="ml-auto text-sm font-medium text-[var(--glow)]">
            {chapterByNum.get(num + 1)?.title} →
          </button>
        )}
      </div>
    </div>
  );
}

function PageView({ slug, go, nav, ws }: { slug: string; go: (v: View) => void; nav: Nav; ws: Workspace }) {
  const page = pageBySlug.get(slug);
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["workspace"] });
  const pinMutation = useMutation({
    mutationFn: () => api.togglePin({ pageSlug: slug }),
    onSettled: invalidate,
  });
  if (!page) return <p>Page not found.</p>;
  const parent = page.parent ? pageBySlug.get(page.parent) : undefined;
  const children = page.children
    .map((s) => pageBySlug.get(s))
    .filter((p): p is WikiPage => Boolean(p));
  const links = outgoing(page).filter((p) => p.slug !== page.parent);
  const backs = backlinks(page.slug).filter((p) => p.slug !== page.parent);
  const pinned = ws.pins.includes(page.slug);
  const picture = ws.pictures.find((p) => p.pageSlug === page.slug);
  const showSlot = page.kind !== "section" || Boolean(picture) || Boolean(page.pictureUrl);

  return (
    <article>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--dim)]">
        <button type="button" onClick={() => go({ type: "chapter", num: page.chapter })} className="font-medium text-[var(--glow)]">
          {page.chapter}. {page.chapterTitle}
        </button>
        {parent && (
          <>
            <span aria-hidden>›</span>
            <button type="button" onClick={() => go({ type: "page", slug: parent.slug })} className="font-medium text-[var(--glow)]">
              {parent.title}
            </button>
          </>
        )}
        <span className="ml-auto rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
          {KIND_LABEL[page.kind]}
        </span>
        <button
          type="button"
          onClick={() => pinMutation.mutate()}
          aria-label={pinned ? `Unpin ${page.title}` : `Pin ${page.title} for the session`}
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            pinned ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface2)] text-[var(--accent)]"
          }`}
        >
          📌 {pinned ? "Pinned" : "Pin"}
        </button>
      </div>

      <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight text-[var(--accent)]">{page.title}</h1>
      {page.subtitle && <p className="mt-1 font-serif text-xl italic text-[var(--copper)]">{page.subtitle}</p>}
      {(page.status !== "decided" || page.tags.length > 0) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {page.status !== "decided" && (
            <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={kindChipStyle(page.status)}>
              {page.status}
            </span>
          )}
          {page.tags.map((tag) => (
            <a
              key={tag}
              href={`#/tag/${encodeURIComponent(tag)}`}
              onClick={(e) => { e.preventDefault(); go({ type: "tag", tag }); }}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--glow)]"
            >
              {tag}
            </a>
          ))}
        </div>
      )}

      {showSlot && <PictureSlot page={page} picture={picture} />}

      <div className="mt-4">
        <Markdown body={page.body} nav={nav} selfSlug={page.slug} />
      </div>

      {page.gallery.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-2xl font-semibold text-[var(--accent)]">Pictures</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {page.gallery.map((g) => (
              <figure key={g.file}>
                <a href={g.url} target="_blank" rel="noreferrer">
                  <img
                    src={g.url}
                    alt={g.caption || `Picture of ${page.title}`}
                    loading="lazy"
                    className="h-72 w-full rounded-[var(--radius)] border border-[var(--border)] bg-[#f4f1e8] object-contain"
                  />
                </a>
                {g.caption && <figcaption className="mt-1.5 text-sm text-[var(--dim)]">{g.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      {children.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-2xl font-semibold text-[var(--accent)]">
            {page.kind === "section" && page.chapter === 15
              ? "Animals of this land"
              : page.kind === "section" && page.chapter === 14
                ? "Plants of this land"
                : "Pages in this subject"}
          </h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {children.map((c) => (
              <PageCard key={c.slug} page={c} go={go} ws={ws} />
            ))}
          </div>
        </section>
      )}

      {links.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-xl font-semibold text-[var(--accent)]">See also</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {links.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => go({ type: "page", slug: p.slug })}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-sm text-[var(--glow)]"
              >
                {p.title}
              </button>
            ))}
          </div>
        </section>
      )}

      {backs.length > 0 && (
        <section className="mt-6">
          <h2 className="font-serif text-xl font-semibold text-[var(--accent)]">Mentioned on</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {backs.slice(0, 30).map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => go({ type: "page", slug: p.slug })}
                className="rounded-full bg-[var(--surface2)] px-3 py-1 text-sm text-[var(--text)]"
              >
                {p.title}
              </button>
            ))}
          </div>
        </section>
      )}

      <NotesSection page={page} ws={ws} />
    </article>
  );
}

function PictureSlot({
  page,
  picture,
}: {
  page: WikiPage;
  picture?: { pageSlug: string; url: string; caption: string };
}) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["workspace"] });
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.setPicture({ pageSlug: page.slug, dataBase64, mimeType, caption });
    },
    onSuccess: () => { setCaption(""); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Upload failed."),
    onSettled: invalidate,
  });
  const remove = useMutation({
    mutationFn: () => api.removePicture({ pageSlug: page.slug }),
    onError: (e) => setError(e instanceof Error ? e.message : "Could not remove."),
    onSettled: invalidate,
  });

  if (picture) {
    return (
      <figure className="mt-4">
        <img
          src={picture.url}
          alt={picture.caption || `Picture of ${page.title}`}
          className="max-h-[32rem] w-full rounded-[var(--radius)] border border-[var(--border)] object-contain bg-[var(--surface)]"
        />
        <figcaption className="mt-1.5 flex items-center gap-3 text-sm text-[var(--dim)]">
          <span className="flex-1">{picture.caption}</span>
          <button type="button" onClick={() => fileRef.current?.click()} className="font-medium text-[var(--glow)]">
            Replace
          </button>
          <button type="button" onClick={() => remove.mutate()} className="font-medium text-[var(--open)]">
            Remove
          </button>
        </figcaption>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          aria-label={`Replace picture of ${page.title}`}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload.mutate(f);
            e.target.value = "";
          }}
        />
        {error && <p role="alert" className="mt-1 text-sm" style={{ color: "var(--open)" }}>{error}</p>}
      </figure>
    );
  }

  if (page.pictureUrl) {
    return (
      <figure className="mt-4">
        <img
          src={page.pictureUrl}
          alt={page.pictureCaption || `Picture of ${page.title}`}
          className="max-h-[32rem] w-full rounded-[var(--radius)] border border-[var(--border)] object-contain bg-[#f4f1e8]"
        />
        {page.pictureCaption && (
          <figcaption className="mt-1.5 text-sm text-[var(--dim)]">{page.pictureCaption}</figcaption>
        )}
      </figure>
    );
  }

  return (
    <div className="mt-4 rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-5 text-center">
      <svg aria-hidden className="mx-auto h-10 w-10 text-[var(--dim)]" viewBox="0 0 200 200">
        {[88, 62, 36].map((r) => (
          <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="10 8" />
        ))}
      </svg>
      <p className="mt-2 text-sm text-[var(--dim)]">
        Picture slot — {page.title} waits for your picture.
      </p>
      <div className="mx-auto mt-3 flex max-w-md gap-2">
        <input
          {...FIELDS.setPicture.caption}
          aria-label="Picture caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Caption (optional)"
          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm outline-none"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={upload.isPending}
          className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50"
        >
          {upload.isPending ? "Uploading…" : "Add picture"}
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        aria-label={`Add picture of ${page.title}`}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload.mutate(f);
          e.target.value = "";
        }}
      />
      {error && <p role="alert" className="mt-2 text-sm" style={{ color: "var(--open)" }}>{error}</p>}
    </div>
  );
}

function NotesSection({ page, ws }: { page: WikiPage; ws: Workspace }) {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["workspace"] });
  const notes = ws.notes.filter((n) => n.pageSlug === page.slug);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<NoteKind>("proposal");
  const [error, setError] = useState("");
  const add = useMutation({
    mutationFn: () => api.addNote({ pageSlug: page.slug, kind, text: text.trim() }),
    onSuccess: () => { setText(""); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save."),
    onSettled: invalidate,
  });

  return (
    <section className="mt-10 border-t border-[var(--border)] pt-6">
      <h2 className="font-serif text-2xl font-semibold text-[var(--accent)]">Workspace</h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Developing {page.title}: new ideas start as proposals, undecided questions as open points —
        canon above stays as the page states it.
      </p>
      {notes.length > 0 && (
        <ul className="mt-4 space-y-2.5">
          {notes.map((n) => (
            <NoteItem key={n.id} note={n} />
          ))}
        </ul>
      )}
      <form
        className="mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) { setError("Write the idea first — an empty note decides nothing."); return; }
          add.mutate();
        }}
      >
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Note kind">
          {(Object.keys(NOTE_KIND_LABEL) as NoteKind[]).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className="rounded-full px-3 py-1 text-sm font-semibold"
              style={
                kind === k
                  ? kindChipStyle(k)
                  : { color: "var(--dim)", background: "transparent", border: "1px solid var(--border)" }
              }
            >
              {NOTE_KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <textarea
          aria-label={`New workspace note on ${page.title}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          {...FIELDS.addNote.text}
          rows={3}
          placeholder={
            kind === "proposal"
              ? "A new idea, marked as a proposal until you accept it…"
              : kind === "open"
                ? "A question nobody has decided yet…"
                : kind === "decided"
                  ? "A decision to fold into canon everywhere it appears…"
                  : "A note for the next design session…"
          }
          className="mt-3 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--glow)]"
        />
        {error && <p role="alert" className="mt-1 text-sm" style={{ color: "var(--open)" }}>{error}</p>}
        <button
          type="submit"
          disabled={add.isPending}
          className="mt-2 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50"
        >
          {add.isPending ? "Saving…" : "Add to workspace"}
        </button>
      </form>
    </section>
  );
}

function NoteItem({ note }: { note: Note }) {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["workspace"] });
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.text);
  const [kind, setKind] = useState<NoteKind>(note.kind);
  const [error, setError] = useState("");
  const update = useMutation({
    mutationFn: () => api.updateNote({ id: note.id, kind, text: text.trim() }),
    onSuccess: () => { setEditing(false); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save."),
    onSettled: invalidate,
  });
  const del = useMutation({
    mutationFn: () => api.deleteNote({ id: note.id }),
    onError: (e) => setError(e instanceof Error ? e.message : "Could not delete."),
    onSettled: invalidate,
  });

  return (
    <li className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="flex items-center gap-2">
        <span className="rounded-full px-2 py-px text-xs font-semibold" style={kindChipStyle(note.kind)}>
          {NOTE_KIND_LABEL[note.kind]}
        </span>
        <span className="text-xs text-[var(--dim)]">
          {new Date(note.createdAt).toLocaleDateString(undefined, {
            day: "numeric", month: "short", year: "numeric",
          })}
        </span>
        <span className="ml-auto flex gap-2 text-sm">
          <button type="button" onClick={() => { setEditing(!editing); setText(note.text); setKind(note.kind); }} className="font-medium text-[var(--glow)]">
            {editing ? "Cancel" : "Edit"}
          </button>
          <button type="button" onClick={() => del.mutate()} aria-label="Delete note" className="font-medium text-[var(--open)]">
            Delete
          </button>
        </span>
      </div>
      {editing ? (
        <div className="mt-2">
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Note kind">
            {(Object.keys(NOTE_KIND_LABEL) as NoteKind[]).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                className="rounded-full px-3 py-1 text-sm font-semibold"
                style={
                  kind === k
                    ? kindChipStyle(k)
                    : { color: "var(--dim)", background: "transparent", border: "1px solid var(--border)" }
                }
              >
                {NOTE_KIND_LABEL[k]}
              </button>
            ))}
          </div>
          <textarea
            aria-label="Edit note text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            {...FIELDS.updateNote.text}
            rows={3}
            className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none"
          />
          <button
            type="button"
            disabled={update.isPending || !text.trim()}
            onClick={() => update.mutate()}
            className="mt-2 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50"
          >
            Save
          </button>
        </div>
      ) : (
        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed">{note.text}</p>
      )}
      {error && <p role="alert" className="mt-1 text-sm" style={{ color: "var(--open)" }}>{error}</p>}
    </li>
  );
}

function BoardView({ nav, ws }: { nav: Nav; ws: Workspace }) {
  const board = useMemo(() => boardItems(), []);
  const stateByKey = new Map(ws.board.map((b) => [b.itemKey, b]));
  const groups = useMemo(() => {
    const map = new Map<string, typeof board.open>();
    for (const item of board.open) {
      const arr = map.get(item.group) ?? [];
      arr.push(item);
      map.set(item.group, arr);
    }
    return [...map.entries()];
  }, [board]);

  return (
    <div>
      <div className="text-sm font-medium uppercase tracking-wide text-[var(--copper)]">Chapter 18</div>
      <h1 className="mt-1 font-serif text-3xl font-semibold text-[var(--accent)]">
        Conflicts, open points &amp; rejected ideas
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
        The design board from the handoff. When you decide one, mark it resolved with the decision —
        then the fact gets changed on every page that states it.
      </p>

      <h2 className="mt-8 font-serif text-2xl font-semibold" style={{ color: "var(--open)" }}>
        Facts that do not agree
      </h2>
      <p className="mt-1 text-sm text-[var(--dim)]">Do not choose alone — these wait for your call.</p>
      <ul className="mt-3 space-y-2.5">
        {board.conflicts.map((item) => (
          <BoardItemRow key={item.key} item={item} nav={nav} state={stateByKey.get(item.key)} />
        ))}
      </ul>

      <h2 className="mt-10 font-serif text-2xl font-semibold text-[var(--accent)]">Open points</h2>
      {groups.map(([group, items]) => (
        <section key={group} className="mt-5">
          <h3 className="font-serif text-lg font-semibold text-[var(--copper)]">{group}</h3>
          <ul className="mt-2 space-y-2.5">
            {items.map((item) => (
              <BoardItemRow key={item.key} item={item} nav={nav} state={stateByKey.get(item.key)} />
            ))}
          </ul>
        </section>
      ))}

      <h2 className="mt-10 font-serif text-2xl font-semibold text-[var(--accent)]">
        Rejected — do not propose again
      </h2>
      <div className="mt-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
        <Markdown body={board.rejected} nav={nav} />
      </div>
    </div>
  );
}

function BoardItemRow({
  item,
  nav,
  state,
}: {
  item: { key: string; text: string };
  nav: Nav;
  state?: { status: "open" | "resolved"; note: string };
}) {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["workspace"] });
  const [note, setNote] = useState(state?.note ?? "");
  const [error, setError] = useState("");
  const resolved = state?.status === "resolved";
  const save = useMutation({
    mutationFn: (status: "open" | "resolved") =>
      api.setBoardState({ itemKey: item.key, status, note: note.trim() }),
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save."),
    onSettled: invalidate,
  });

  return (
    <li
      className={`rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3.5 ${
        resolved ? "opacity-70" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={resolved}
          aria-label={`Mark resolved: ${item.text.slice(0, 60)}`}
          onChange={(e) => save.mutate(e.target.checked ? "resolved" : "open")}
          className="mt-1 h-5 w-5 shrink-0 accent-[var(--glow)]"
        />
        <div className="min-w-0 flex-1 [&_.wiki-prose]:text-[0.98rem]">
          <Markdown body={item.text} nav={nav} />
        </div>
        <span
          className="shrink-0 rounded-full px-2 py-px text-xs font-semibold"
          style={kindChipStyle(resolved ? "decided" : "open")}
        >
          {resolved ? "decided" : "open"}
        </span>
      </div>
      <div className="ml-8 mt-2 flex gap-2">
        <input
          {...FIELDS.setBoardState.note}
          aria-label="Decision note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="The decision, when you make it…"
          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm outline-none"
        />
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => save.mutate(resolved ? "resolved" : "open")}
          className="rounded-lg bg-[var(--surface2)] px-3 py-1.5 text-sm font-semibold text-[var(--accent)] disabled:opacity-50"
        >
          Save
        </button>
      </div>
      {error && <p role="alert" className="ml-8 mt-1 text-sm" style={{ color: "var(--open)" }}>{error}</p>}
    </li>
  );
}

function PinsView({ go, ws }: { go: (v: View) => void; ws: Workspace }) {
  const pinned = ws.pins
    .map((s) => pageBySlug.get(s))
    .filter((p): p is WikiPage => Boolean(p));
  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold text-[var(--accent)]">Session pins</h1>
      <p className="mt-2 text-sm text-[var(--dim)]">
        Pages pinned for the table — tonight&apos;s town, the beast on the road, the order at the gate.
      </p>
      {pinned.length === 0 ? (
        <p className="mt-6 rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--surface)] p-5 text-center text-sm text-[var(--dim)]">
          Nothing pinned yet. Open any page and tap 📌 Pin.
        </p>
      ) : (
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {pinned.map((p) => (
            <PageCard key={p.slug} page={p} go={go} ws={ws} />
          ))}
        </div>
      )}
    </div>
  );
}

function TagView({ tag, go, ws }: { tag: string; go: (v: View) => void; ws: Workspace }) {
  const tagged = tagIndex.get(tag) ?? [];
  return (
    <div>
      <div className="text-sm font-medium uppercase tracking-wide text-[var(--copper)]">Tag</div>
      <h1 className="mt-1 font-serif text-3xl font-semibold text-[var(--accent)]">{tag}</h1>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {tagged.length} page{tagged.length === 1 ? "" : "s"} carry this tag in their front matter.
      </p>
      {tagged.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--dim)]">No page carries this tag yet.</p>
      ) : (
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {tagged.map((p) => (
            <PageCard key={p.slug} page={p} go={go} ws={ws} />
          ))}
        </div>
      )}
    </div>
  );
}

function SearchView({ q, go }: { q: string; go: (v: View) => void }) {
  const hits = useMemo(() => searchWiki(q), [q]);
  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold text-[var(--accent)]">
        “{q}”
      </h1>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {hits.length} page{hits.length === 1 ? "" : "s"} mention it.
      </p>
      {hits.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--dim)]">
          Nothing in the pages matches. If it should exist, that is an open point worth noting on
          the nearest page.
        </p>
      ) : (
        <ul className="mt-5 space-y-2.5">
          {hits.map(({ page, snippet }) => (
            <li key={page.slug}>
              <button
                type="button"
                onClick={() => go({ type: "page", slug: page.slug })}
                className="w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3.5 text-left"
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-serif text-lg font-semibold">{page.title}</span>
                  <span className="shrink-0 text-xs text-[var(--dim)]">
                    {KIND_LABEL[page.kind]} · ch. {page.chapter}
                  </span>
                </span>
                {page.subtitle && <span className="block text-sm italic text-[var(--copper)]">{page.subtitle}</span>}
                <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-[var(--dim)]">{snippet}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
