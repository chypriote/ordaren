// Input limits taken from the server action schemas, so the form and
// the server cannot disagree. This is the one client module that uses a
// Muse SDK macro; the local static build aliases it to
// local/src/fields-stub.ts with the same values (see local/vite.config.ts).
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";

export const FIELDS = actionFields<typeof Actions>();
