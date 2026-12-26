// Client bundle for the space.
//
// First compile the markdown canon (pages/*.md + chapters/*.md) into
// client/src/content.generated.json — the .md files are the source of
// truth, so every build picks up page edits. Then bundle with the SDK
// (identical production-mode React bundle for every space).

import { buildClient } from "@hatch/space-sdk/build";
import { buildContent } from "../scripts/build-content.mjs";

const r = buildContent();
console.log(`content: ${r.pageCount} pages, ${r.chapterCount} chapters compiled from markdown`);

await buildClient();
