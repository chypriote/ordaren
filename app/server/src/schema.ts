import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const notes = sqliteTable("notes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pageSlug: text("page_slug").notNull(),
  kind: text("kind", { enum: ["note", "proposal", "open", "decided"] })
    .notNull()
    .default("note"),
  text: text("text").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const pins = sqliteTable("pins", {
  pageSlug: text("page_slug").primaryKey(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const pictures = sqliteTable("pictures", {
  pageSlug: text("page_slug").primaryKey(),
  blobKey: text("blob_key").notNull(),
  contentType: text("content_type").notNull(),
  caption: text("caption").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const boardState = sqliteTable("board_state", {
  itemKey: text("item_key").primaryKey(),
  status: text("status", { enum: ["open", "resolved"] })
    .notNull()
    .default("open"),
  note: text("note").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
