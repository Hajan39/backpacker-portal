import {
  createRouter,
  lazyRouteComponent,
  RouterProvider,
} from "@tanstack/react-router";
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import "./settings/i18n.ts";
import { isApp, phone } from "@/settings/platform";
import { initSentry } from "@/settings/sentry";
import { installChunkReload } from "@/utils/chunk-reload";
import { installWebMcp } from "@/utils/web-mcp";
import { routeTree } from "./routeTree.gen";

// Initialize Sentry pro error tracking
initSentry();

// Auto-recover from stale-deploy chunk import failures.
installChunkReload();

// Tools for an assistant built into the browser.
if (!isApp) {
  void installWebMcp();
}

// Offline page and push notifications (public/sw.js). It caches no app files.
if (import.meta.env.PROD && !isApp && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
      console.warn("Service worker registration failed:", error);
    });
  });
}

// Create a new router instance
const router = createRouter({
  routeTree,
  // "Back" returns to the same place in a long list.
  scrollRestoration: true,
  // Every address without a page, and every route that throws notFound().
  defaultNotFoundComponent: lazyRouteComponent(
    () => import("@/pages/not-found-page")
  ),
});

if (phone) {
  phone.start().then(({ startApp }) => startApp(router));
}

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
// Dispatch a custom event when the app is considered hydrated/ready
if (typeof window !== "undefined") {
  // Wait for next tick to ensure initial paint
  queueMicrotask(() => {
    // Mark app as hydrated for prerender waiters
    (window as unknown as { __appHydrated?: boolean }).__appHydrated = true;
    window.dispatchEvent(new Event("app-hydrated"));
  });
}
