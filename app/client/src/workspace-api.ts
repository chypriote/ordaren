// The workspace layer (notes, pins, pictures, board state) behind one
// interface with two implementations:
//   - in the Muse Space: server actions + database (see api.ts)
//   - locally (static site): localStorage in the browser (see
//     local/src/local-api.ts)
// App.tsx only talks to this interface, so the same UI runs in both.

export type NoteKind = "note" | "proposal" | "open" | "decided";

export interface WorkspaceNote {
  id: number;
  pageSlug: string;
  kind: NoteKind;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface Workspace {
  notes: WorkspaceNote[];
  pins: string[];
  pictures: { pageSlug: string; url: string; caption: string }[];
  board: { itemKey: string; status: "open" | "resolved"; note: string }[];
}

export interface WorkspaceApi {
  getWorkspace(): Promise<Workspace>;
  addNote(args: { pageSlug: string; kind: NoteKind; text: string }): Promise<{ id: number }>;
  updateNote(args: { id: number; kind: NoteKind; text: string }): Promise<{ ok: boolean }>;
  deleteNote(args: { id: number }): Promise<{ ok: boolean }>;
  togglePin(args: { pageSlug: string }): Promise<{ pinned: boolean }>;
  setPicture(args: {
    pageSlug: string;
    dataBase64: string;
    mimeType: string;
    caption: string;
  }): Promise<{ url: string }>;
  removePicture(args: { pageSlug: string }): Promise<{ ok: boolean }>;
  setBoardState(args: {
    itemKey: string;
    status: "open" | "resolved";
    note: string;
  }): Promise<{ ok: boolean }>;
}

let impl: WorkspaceApi | null = null;

export function setWorkspaceApi(next: WorkspaceApi): void {
  impl = next;
}

function requireImpl(): WorkspaceApi {
  if (!impl) throw new Error("Workspace API not initialised by the entry point.");
  return impl;
}

export const api: WorkspaceApi = {
  getWorkspace: () => requireImpl().getWorkspace(),
  addNote: (args) => requireImpl().addNote(args),
  updateNote: (args) => requireImpl().updateNote(args),
  deleteNote: (args) => requireImpl().deleteNote(args),
  togglePin: (args) => requireImpl().togglePin(args),
  setPicture: (args) => requireImpl().setPicture(args),
  removePicture: (args) => requireImpl().removePicture(args),
  setBoardState: (args) => requireImpl().setBoardState(args),
};

export function fileToBase64(
  file: File,
): Promise<{ dataBase64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const comma = result.indexOf(",");
      resolve({
        dataBase64: comma >= 0 ? result.slice(comma + 1) : result,
        mimeType: file.type,
      });
    };
    reader.readAsDataURL(file);
  });
}
