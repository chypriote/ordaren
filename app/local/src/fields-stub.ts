// Local stand-in for client/src/fields.ts (which uses a Muse SDK
// macro): the same input limits as the server action schemas in
// server/src/actions.ts. Wired up by the alias in local/vite.config.ts.
export const FIELDS = {
  setPicture: { caption: { maxLength: 300 } },
  addNote: { text: { maxLength: 4000, required: true } },
  updateNote: { text: { maxLength: 4000, required: true } },
  setBoardState: { note: { maxLength: 2000 } },
} as const;
