// Local implementation of the workspace API: everything persists in the
// browser's localStorage. Notes, pins and board decisions work exactly
// like in the Space; pictures are stored as data URLs (browser storage
// is limited, so very large pictures may be refused — front-matter
// pictures in ../pictures are the durable way to ship images locally).
import {
  setWorkspaceApi,
  type Workspace,
  type WorkspaceApi,
} from "../../client/src/workspace-api";

const KEY = "ordaren-workspace-v1";

const empty: Workspace = { notes: [], pins: [], pictures: [], board: [] };

function load(): Workspace {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return structuredClone(empty);
    const parsed = JSON.parse(raw) as Partial<Workspace>;
    return {
      notes: parsed.notes ?? [],
      pins: parsed.pins ?? [],
      pictures: parsed.pictures ?? [],
      board: parsed.board ?? [],
    };
  } catch {
    return structuredClone(empty);
  }
}

function save(ws: Workspace): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ws));
  } catch {
    throw new Error(
      "Browser storage is full — that picture is too large to keep locally. " +
        "Put it in pictures/ and name it in the page's front matter instead.",
    );
  }
}

function checkText(text: string, max: number, what: string): string {
  const trimmed = text.trim();
  if (!trimmed) throw new Error(`Write the ${what} first.`);
  if (trimmed.length > max) throw new Error(`That ${what} is over ${max} characters.`);
  return trimmed;
}

const localApi: WorkspaceApi = {
  async getWorkspace() {
    return load();
  },
  async addNote({ pageSlug, kind, text }) {
    const ws = load();
    const now = new Date().toISOString();
    const id = Math.max(0, ...ws.notes.map((n) => n.id)) + 1;
    ws.notes.push({
      id,
      pageSlug,
      kind,
      text: checkText(text, 4000, "note"),
      createdAt: now,
      updatedAt: now,
    });
    save(ws);
    return { id };
  },
  async updateNote({ id, kind, text }) {
    const ws = load();
    const note = ws.notes.find((n) => n.id === id);
    if (note) {
      note.kind = kind;
      note.text = checkText(text, 4000, "note");
      note.updatedAt = new Date().toISOString();
      save(ws);
    }
    return { ok: true };
  },
  async deleteNote({ id }) {
    const ws = load();
    ws.notes = ws.notes.filter((n) => n.id !== id);
    save(ws);
    return { ok: true };
  },
  async togglePin({ pageSlug }) {
    const ws = load();
    const pinned = !ws.pins.includes(pageSlug);
    ws.pins = pinned ? [...ws.pins, pageSlug] : ws.pins.filter((s) => s !== pageSlug);
    save(ws);
    return { pinned };
  },
  async setPicture({ pageSlug, dataBase64, mimeType, caption }) {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(mimeType)) {
      throw new Error("That file is not a PNG, JPEG, WebP or GIF picture.");
    }
    const url = `data:${mimeType};base64,${dataBase64}`;
    const ws = load();
    ws.pictures = [
      ...ws.pictures.filter((p) => p.pageSlug !== pageSlug),
      { pageSlug, url, caption: caption.slice(0, 300) },
    ];
    save(ws);
    return { url };
  },
  async removePicture({ pageSlug }) {
    const ws = load();
    ws.pictures = ws.pictures.filter((p) => p.pageSlug !== pageSlug);
    save(ws);
    return { ok: true };
  },
  async setBoardState({ itemKey, status, note }) {
    const ws = load();
    ws.board = [
      ...ws.board.filter((b) => b.itemKey !== itemKey),
      { itemKey, status, note: note.slice(0, 2000) },
    ];
    save(ws);
    return { ok: true };
  },
};

setWorkspaceApi(localApi);
