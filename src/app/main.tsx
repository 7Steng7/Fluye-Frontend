import "@fontsource-variable/noto-sans-mono";
import "@fontsource-variable/sora";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router";
import { DEMO } from "@/shared/demo";
import { App } from "./App";
import "./index.css";

const client = new QueryClient({
  // Everything is in this computer: it also works without internet.
  defaultOptions: { queries: { networkMode: "always", retry: 1 }, mutations: { networkMode: "always" } },
});

// A static hosting does not know the routes of the page.
const Router = DEMO ? HashRouter : BrowserRouter;

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={client}>
        <Router><App /></Router>
      </QueryClientProvider>
    </StrictMode>,
  );
}
