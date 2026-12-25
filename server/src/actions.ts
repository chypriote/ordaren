// Ordaren Workspace actions: the design-workspace layer over the bundled
// handoff canon. Canon text ships in the client bundle (parsed from Nico's
// handoff file at build time); everything stored here is Nico's own
// developing work — notes/proposals per page, session pins, pictures he
// drops into slots, and open-point resolutions from chapter 18.

import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { asc, eq } from "drizzle-orm";
import * as schema from "./schema";

const noteKind = z.enum(["note", "proposal", "open", "decided"]);
const slug = z.string().min(1).max(120);

const noteShape = z.object({
  id: z.number(),
  pageSlug: z.string(),
  kind: noteKind,
  text: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const Actions = {
  getWorkspace: defineAction({
    description:
      "Loads the whole workspace layer: all page notes, pinned pages, uploaded pictures (with URLs), and chapter-18 board states.",
    request: z.object({}),
    response: z.object({
      notes: z.array(noteShape),
      pins: z.array(z.string()),
      pictures: z.array(
        z.object({
          pageSlug: z.string(),
          url: z.string(),
          caption: z.string(),
        }),
      ),
      board: z.array(
        z.object({
          itemKey: z.string(),
          status: z.enum(["open", "resolved"]),
          note: z.string(),
        }),
      ),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [noteRows, pinRows, picRows, boardRows] = await Promise.all([
        db.select().from(schema.notes).orderBy(asc(schema.notes.id)),
        db.select().from(schema.pins).orderBy(asc(schema.pins.createdAt)),
        db.select().from(schema.pictures),
        db.select().from(schema.boardState),
      ]);
      const pictures = await Promise.all(
        picRows.map(async (p) => ({
          pageSlug: p.pageSlug,
          url: await ctx.blobs.getUrl(p.blobKey),
          caption: p.caption,
        })),
      );
      return {
        notes: noteRows.map((n) => ({
          id: n.id,
          pageSlug: n.pageSlug,
          kind: n.kind,
          text: n.text,
          createdAt: n.createdAt.toISOString(),
          updatedAt: n.updatedAt.toISOString(),
        })),
        pins: pinRows.map((p) => p.pageSlug),
        pictures,
        board: boardRows.map((b) => ({
          itemKey: b.itemKey,
          status: b.status,
          note: b.note,
        })),
      };
    },
  }),

  addNote: defineAction({
    description:
      "Adds a workspace note to a wiki page; kind marks it as a plain note, a (proposal), an (open) point, or a decided change to fold into canon.",
    request: z.object({
      pageSlug: slug,
      kind: noteKind.default("note"),
      text: z.string().trim().min(1).max(4000),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .insert(schema.notes)
        .values({ pageSlug: args.pageSlug, kind: args.kind, text: args.text })
        .returning();
      if (!row) throw new Error("Could not save the note.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  updateNote: defineAction({
    description: "Edits a workspace note's text and/or status kind.",
    request: z.object({
      id: z.number().int().positive(),
      kind: noteKind,
      text: z.string().trim().min(1).max(4000),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.notes)
        .set({ kind: args.kind, text: args.text, updatedAt: new Date() })
        .where(eq(schema.notes.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteNote: defineAction({
    description: "Deletes a workspace note.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.notes).where(eq(schema.notes.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  togglePin: defineAction({
    description:
      "Pins or unpins a page to the session-prep list; returns whether it is now pinned.",
    request: z.object({ pageSlug: slug }),
    response: z.object({ pinned: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.pins)
        .where(eq(schema.pins.pageSlug, args.pageSlug));
      if (existing.length > 0) {
        await db.delete(schema.pins).where(eq(schema.pins.pageSlug, args.pageSlug));
        ctx.invalidateQueries();
        return { pinned: false };
      }
      await db.insert(schema.pins).values({ pageSlug: args.pageSlug });
      ctx.invalidateQueries();
      return { pinned: true };
    },
  }),

  setPicture: defineAction({
    description:
      "Puts one of Nico's own pictures into a page's picture slot (replacing any previous one), with an optional caption.",
    request: z.object({
      pageSlug: slug,
      dataBase64: z.string().min(1).max(14_000_000),
      mimeType: z.string().min(1).max(60),
      caption: z.string().max(300).default(""),
    }),
    response: z.object({ url: z.string() }),
    async handler(ctx, args) {
      if (!/^image\/(png|jpeg|webp|gif)$/.test(args.mimeType)) {
        throw new Error("That file is not a PNG, JPEG, WebP or GIF picture.");
      }
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      if (bytes.length > 10_000_000) {
        throw new Error("That picture is over 10 MB; a smaller export will fit.");
      }
      const ext = args.mimeType.split("/")[1] ?? "png";
      const key = `pictures/${args.pageSlug}.${ext}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.pictures)
        .values({
          pageSlug: args.pageSlug,
          blobKey: key,
          contentType: args.mimeType,
          caption: args.caption,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: schema.pictures.pageSlug,
          set: {
            blobKey: key,
            contentType: args.mimeType,
            caption: args.caption,
            updatedAt: new Date(),
          },
        });
      ctx.invalidateQueries();
      return { url: await ctx.blobs.getUrl(key) };
    },
  }),

  removePicture: defineAction({
    description: "Empties a page's picture slot.",
    request: z.object({ pageSlug: slug }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.pictures)
        .where(eq(schema.pictures.pageSlug, args.pageSlug));
      for (const r of rows) await ctx.blobs.delete(r.blobKey).catch(() => undefined);
      await db.delete(schema.pictures).where(eq(schema.pictures.pageSlug, args.pageSlug));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setBoardState: defineAction({
    description:
      "Marks a chapter-18 conflict/open point resolved (with the decision as note) or reopens it.",
    request: z.object({
      itemKey: z.string().min(1).max(200),
      status: z.enum(["open", "resolved"]),
      note: z.string().max(2000).default(""),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.boardState)
        .values({
          itemKey: args.itemKey,
          status: args.status,
          note: args.note,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: schema.boardState.itemKey,
          set: { status: args.status, note: args.note, updatedAt: new Date() },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
