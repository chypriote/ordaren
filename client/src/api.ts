// Space implementation of the workspace API: typed RPC to the server
// actions in server/src/actions.ts. Only the Space entry point
// (main.tsx) imports this file — the local static build registers a
// localStorage implementation instead and never touches the Muse SDK.
import { createActionClient } from "@hatch/space-sdk/client";
import type { Actions } from "../../server/src/actions";
import { setWorkspaceApi, type WorkspaceApi } from "./workspace-api";

const actions = createActionClient<typeof Actions>();

const spaceApi: WorkspaceApi = {
  getWorkspace: () => actions.getWorkspace({}),
  addNote: (args) => actions.addNote(args),
  updateNote: (args) => actions.updateNote(args),
  deleteNote: (args) => actions.deleteNote(args),
  togglePin: (args) => actions.togglePin(args),
  setPicture: (args) => actions.setPicture(args),
  removePicture: (args) => actions.removePicture(args),
  setBoardState: (args) => actions.setBoardState(args),
};

setWorkspaceApi(spaceApi);
