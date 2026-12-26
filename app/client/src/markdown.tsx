// Small markdown renderer for the pages' own constructs: headings,
// paragraphs, lists, tables, bold/italic/code, links — plus explicit
// [[Page Name]] / [[Page Name|label]] wiki links, auto cross-links on
// known subject names (first mention per page), and status chips for
// (proposal) / (open) marks.
import { useMemo, type ReactNode } from "react";
import { linkNames } from "./content";

export interface Nav {
  openPage: (slug: string) => void;
  openChapter: (num: number) => void;
}

const namePattern = Object.keys(linkNames)
  .sort((a, b) => b.length - a.length)
  .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  .join("|");
const LINK_RE = new RegExp(`\\b(${namePattern})\\b`, "g");
const CHAPTER_RE = /\bChapter (\d{1,2})\b/g;

interface Ctx {
  nav: Nav;
  seen: Set<string>;
  selfSlug: string;
  key: number;
}

function statusChip(kind: "proposal" | "open", key: number): ReactNode {
  return (
    <span
      key={key}
      className="mx-0.5 inline-block rounded-full px-2 py-px align-baseline font-sans text-xs font-semibold"
      style={{
        color: kind === "proposal" ? "var(--proposal)" : "var(--open)",
        background: kind === "proposal" ? "var(--proposal-bg)" : "var(--open-bg)",
      }}
    >
      {kind}
    </span>
  );
}

// Link known names + chapter refs inside a plain-text run.
function linkify(text: string, ctx: Ctx): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  while (rest.length) {
    LINK_RE.lastIndex = 0;
    CHAPTER_RE.lastIndex = 0;
    const lm = LINK_RE.exec(rest);
    const cm = CHAPTER_RE.exec(rest);
    const statusIdx = Math.min(
      ...["(proposal)", "(open)"].map((s) => {
        const i = rest.indexOf(s);
        return i < 0 ? Infinity : i;
      }),
    );
    type Cand = { idx: number; len: number; node: () => ReactNode; plain?: string };
    const cands: Cand[] = [];
    if (lm) {
      const slug = linkNames[lm[1] ?? ""];
      if (slug && slug !== ctx.selfSlug && !ctx.seen.has(slug)) {
        cands.push({
          idx: lm.index,
          len: lm[0].length,
          node: () => {
            ctx.seen.add(slug);
            return (
              <a
                key={ctx.key++}
                className="wiki-link"
                href={`#/page/${slug}`}
                onClick={(e) => { e.preventDefault(); ctx.nav.openPage(slug); }}
              >
                {lm[0]}
              </a>
            );
          },
        });
      }
    }
    if (cm) {
      const num = Number(cm[1]);
      cands.push({
        idx: cm.index,
        len: cm[0].length,
        node: () => (
          <a
            key={ctx.key++}
            className="wiki-link"
            href={`#/chapter/${num}`}
            onClick={(e) => { e.preventDefault(); ctx.nav.openChapter(num); }}
          >
            {cm[0]}
          </a>
        ),
      });
    }
    if (statusIdx !== Infinity) {
      const kind = rest.startsWith("(proposal)", statusIdx) ? "proposal" : "open";
      cands.push({
        idx: statusIdx,
        len: kind.length + 2,
        node: () => statusChip(kind, ctx.key++),
      });
    }
    if (!cands.length) { out.push(rest); break; }
    cands.sort((a, b) => a.idx - b.idx);
    const c = cands[0];
    if (!c) { out.push(rest); break; }
    if (c.idx > 0) out.push(rest.slice(0, c.idx));
    out.push(c.node());
    rest = rest.slice(c.idx + c.len);
  }
  return out;
}

// Inline: **bold**, *italic*, `code`, [text](url), bare URLs.
function inline(text: string, ctx: Ctx): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(...linkify(text.slice(last, m.index), ctx));
    const tok = m[0];
    if (tok.startsWith("[[")) {
      const inner = tok.slice(2, -2);
      const [namePart, labelPart] = inner.split("|");
      const name = (namePart ?? "").trim();
      const label = (labelPart ?? namePart ?? "").trim();
      const slug = linkNames[name];
      if (slug && slug !== ctx.selfSlug) {
        ctx.seen.add(slug);
        out.push(
          <a
            key={ctx.key++}
            className="wiki-link"
            href={`#/page/${slug}`}
            onClick={(e) => { e.preventDefault(); ctx.nav.openPage(slug); }}
          >
            {label}
          </a>,
        );
      } else {
        out.push(label);
      }
    } else if (tok.startsWith("**")) {
      out.push(<strong key={ctx.key++}>{inline(tok.slice(2, -2), ctx)}</strong>);
    } else if (tok.startsWith("`")) {
      out.push(<code key={ctx.key++}>{tok.slice(1, -1)}</code>);
    } else if (tok.startsWith("[")) {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      out.push(
        <a key={ctx.key++} className="ext-link" href={lm?.[2]} target="_blank" rel="noreferrer">
          {lm?.[1]}
        </a>,
      );
    } else if (tok.startsWith("http")) {
      out.push(
        <a key={ctx.key++} className="ext-link" href={tok} target="_blank" rel="noreferrer">
          {tok}
        </a>,
      );
    } else {
      out.push(<em key={ctx.key++}>{inline(tok.slice(1, -1), ctx)}</em>);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(...linkify(text.slice(last), ctx));
  return out;
}

function splitRow(line: string): string[] {
  return line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
}

export function Markdown({
  body,
  nav,
  selfSlug = "",
}: {
  body: string;
  nav: Nav;
  selfSlug?: string;
}) {
  const blocks = useMemo(() => {
    const ctx: Ctx = { nav, seen: new Set(), selfSlug, key: 0 };
    const lines = body.split("\n");
    const out: ReactNode[] = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i] ?? "";
      if (!line.trim()) { i++; continue; }
      const h = line.match(/^(#{3,5})\s+(.*)$/);
      if (h) {
        const level = (h[1] ?? "").length;
        const text = h[2] ?? "";
        out.push(
          level <= 4 ? (
            <h3 key={ctx.key++}>{inline(text, ctx)}</h3>
          ) : (
            <h4 key={ctx.key++}>{inline(text, ctx)}</h4>
          ),
        );
        i++; continue;
      }
      if (line.trim().startsWith("|")) {
        const rows: string[][] = [];
        while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) {
          const cells = splitRow((lines[i] ?? "").trim());
          if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
          i++;
        }
        const [head, ...rest] = rows;
        out.push(
          <div key={ctx.key++} className="wiki-table-wrap">
            <table>
              {head && (
                <thead>
                  <tr>{head.map((c, j) => <th key={j}>{inline(c, ctx)}</th>)}</tr>
                </thead>
              )}
              <tbody>
                {rest.map((r, j) => (
                  <tr key={j}>{r.map((c, k) => <td key={k}>{inline(c, ctx)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }
      if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
        const ordered = /^\d+\.\s+/.test(line);
        const items: string[] = [];
        while (i < lines.length) {
          const l = lines[i] ?? "";
          const m = l.match(/^(?:[-*]|\d+\.)\s+(.*)$/);
          if (m) { items.push(m[1] ?? ""); i++; }
          else if (l.trim() && items.length && !l.startsWith("#") && !l.trim().startsWith("|")) {
            items[items.length - 1] += " " + l.trim(); i++;
          } else break;
        }
        const Tag = ordered ? "ol" : "ul";
        out.push(
          <Tag key={ctx.key++}>
            {items.map((it, j) => <li key={j}>{inline(it, ctx)}</li>)}
          </Tag>,
        );
        continue;
      }
      // paragraph: gather until blank / heading / table / list
      const parts = [line.trim()];
      i++;
      while (i < lines.length) {
        const l = lines[i] ?? "";
        if (!l.trim() || l.startsWith("#") || l.trim().startsWith("|") || /^[-*]\s+/.test(l) || /^\d+\.\s+/.test(l)) break;
        parts.push(l.trim()); i++;
      }
      out.push(<p key={ctx.key++}>{inline(parts.join(" "), ctx)}</p>);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body, selfSlug]);
  return <div className="wiki-prose">{blocks}</div>;
}
