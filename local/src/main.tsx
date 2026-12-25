// Local entry point: same UI as the Space (../../client/src/App), with
// the localStorage workspace API instead of Muse server actions.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../../client/src/App";
import "../../client/src/theme.css";
import "./local-api";

const queryClient = new QueryClient();
const rootEl = document.querySelector<HTMLElement>("#root");
if (!rootEl) throw new Error("missing #root element");

createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
