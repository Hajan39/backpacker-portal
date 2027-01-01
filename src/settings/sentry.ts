// Sentry is loaded lazily: the SDK is ~80 kB gzipped and nothing on first
// paint needs it. Calls made before it arrives are queued and replayed, and
// errors thrown in that window are buffered so they are still reported.
type SentryModule = typeof import("@sentry/react");
type Level = "fatal" | "error" | "warning" | "log" | "info" | "debug";

const QUERY_REGEX = /[?#]/;
/** An address without what was searched for, the map on screen and secrets. */
export const plainAddress = (address: string) => address.split(QUERY_REGEX)[0];

/** They report visits and every line of the console, not errors. */
const NOT_ERRORS = ["BrowserSession", "Console"];

// Regex patterns for ignoreErrors (top-level for performance)
const EXTENSION_CONTEXT_REGEX = /Extension context invalidated/;
const REACT_DEVTOOLS_REGEX = /__REACT_DEVTOOLS_GLOBAL_HOOK__/;
const SERVICE_WORKER_REGEX = /ServiceWorker/;
// Messages browsers use for a failed request. Chunk-loading failures ("Failed to
// fetch dynamically imported module") are real signal and must not match.
const NETWORK_ERROR_REGEX =
  /^(?:Failed to fetch(?! dynamically)|Load failed|NetworkError)/;

const MAX_QUEUE = 50;
const LOAD_DELAY_MS = 2000;

const enabled = Boolean(
  import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN
);

let sdk: SentryModule | null = null;
let queue: Array<(s: SentryModule) => void> = [];

function run(fn: (s: SentryModule) => void): void {
  if (!enabled) {
    return;
  }
  if (sdk) {
    fn(sdk);
  } else if (queue.length < MAX_QUEUE) {
    queue.push(fn);
  }
}

async function loadSentry(): Promise<void> {
  const s = await import("@sentry/react");
  s.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    // Errors only, as the privacy policy says: no visits and no performance.
    integrations: (defaults) =>
      defaults.filter(({ name }) => !NOT_ERRORS.includes(name)),

    // Environment
    environment: import.meta.env.VITE_APP_ENV || "development",
    release:
      import.meta.env.VITE_VERCEL_GIT_COMMIT_SHA ||
      import.meta.env.VITE_APP_VERSION ||
      "1.0.0",

    // Debug mode
    debug: import.meta.env.DEV,

    // Only what is needed to find a bug. The library would send more by itself.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },

    // Before send hook for error filtering
    beforeSend(event) {
      // A request that failed because the device is offline is not a bug.
      const exception = event.exception?.values?.[0];
      if (
        !navigator.onLine &&
        exception?.type === "TypeError" &&
        NETWORK_ERROR_REGEX.test(exception.value ?? "")
      ) {
        return null;
      }

      if (event.request?.url) {
        event.request.url = plainAddress(event.request.url);
      }
      return event;
    },
    beforeBreadcrumb(breadcrumb) {
      for (const key of ["from", "to", "url"]) {
        if (typeof breadcrumb.data?.[key] === "string") {
          breadcrumb.data[key] = plainAddress(breadcrumb.data[key]);
        }
      }
      return breadcrumb;
    },

    // Ignorujeme určité chyby
    ignoreErrors: [
      // Ignorujeme chyby z browser extensions
      EXTENSION_CONTEXT_REGEX,
      // Ignorujeme chyby z development tools
      REACT_DEVTOOLS_REGEX,
      // Ignorujeme chyby z service workers
      SERVICE_WORKER_REGEX,
    ],
  });
  sdk = s;
  window.removeEventListener("error", onEarlyError);
  window.removeEventListener("unhandledrejection", onEarlyRejection);
  const pending = queue;
  queue = [];
  for (const fn of pending) {
    fn(s);
  }
}

function onEarlyError(event: ErrorEvent): void {
  const error = event.error ?? new Error(event.message);
  run((s) => s.captureException(error));
}

function onEarlyRejection(event: PromiseRejectionEvent): void {
  run((s) => s.captureException(event.reason));
}

// Sentry configuration for error tracking
export function initSentry(): void {
  if (!enabled) {
    return;
  }
  window.addEventListener("error", onEarlyError);
  window.addEventListener("unhandledrejection", onEarlyRejection);

  const start = (): void => {
    loadSentry().catch(() => {
      // Monitoring must never break the app (e.g. blocked by an ad blocker).
      queue = [];
    });
  };
  // The first idle moment comes while the page still waits for its data, and
  // on a slow phone the SDK would then compete with that data.
  setTimeout(() => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(start, { timeout: LOAD_DELAY_MS });
    } else {
      start();
    }
  }, LOAD_DELAY_MS);
}

// Utility funkce pro manuální error reporting
export const SentryUtils = {
  captureException: (error: Error, context?: Record<string, unknown>): void => {
    run((s) => s.captureException(error, { extra: context }));
  },

  captureMessage: (message: string, level: Level = "info"): void => {
    run((s) => s.captureMessage(message, level));
  },

  addBreadcrumb: (breadcrumb: {
    message: string;
    category?: string;
    level?: Level;
  }): void => {
    run((s) => s.addBreadcrumb(breadcrumb));
  },

  setUser: (user: { id: string }): void => {
    run((s) => s.setUser(user));
  },

  setTag: (key: string, value: string): void => {
    run((s) => s.setTag(key, value));
  },

  setExtra: (key: string, value: unknown): void => {
    run((s) => s.setExtra(key, value));
  },
};
