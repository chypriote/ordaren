import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = dirname(fileURLToPath(import.meta.url));

// The local static build reuses the Space's client source (../client/src)
// and the markdown canon (../../pages etc. in the repo layout). Only the
// workspace layer differs: localStorage instead of Muse server actions.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative asset paths so the built site works from any static host
  // or sub-path; hash routing needs no server rewrites.
  base: "./",
  resolve: {
    alias: [
      {
        // client/src/fields.ts uses a Muse SDK macro; locally use the
        // stub with the same limits.
        find: /\/fields$/,
        replacement: "fields-stub",
        customResolver: () => resolve(here, "src/fields-stub.ts"),
      },
      // The shared UI lives in ../client/src, outside this package, so
      // point its bare imports at this package's node_modules.
      { find: /^react$/, replacement: resolve(here, "node_modules/react") },
      { find: /^react\/jsx-runtime$/, replacement: resolve(here, "node_modules/react/jsx-runtime") },
      { find: /^react-dom$/, replacement: resolve(here, "node_modules/react-dom") },
      { find: /^react-dom\/client$/, replacement: resolve(here, "node_modules/react-dom/client") },
      { find: /^@tanstack\/react-query$/, replacement: resolve(here, "node_modules/@tanstack/react-query") },
      { find: /^tailwindcss$/, replacement: resolve(here, "node_modules/tailwindcss") },
      { find: /^tailwindcss-safe-area$/, replacement: resolve(here, "node_modules/tailwindcss-safe-area") },
    ],
    dedupe: ["react", "react-dom"],
  },
  server: {
    fs: { allow: [resolve(here, ".."), resolve(here, "../..")] },
  },
});
