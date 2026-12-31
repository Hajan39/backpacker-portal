// Sentry is loaded lazily: the SDK is ~80 kB gzipped and nothing on first
// paint needs it. Calls made before it arrives are queued and replayed, and
// errors thrown in that window are buffered so they are still reported.
type SentryModule = typeof import("@sentry/react");
type Level = "fatal" | "error" | "warning" | "log" | "info" | "debug";

// Regex patterns for ignoreErrors (top-level for performance)
const POSITION_REGEX = /([?&]at=)[^&]*/;
/** Also without the part of the map on screen: it may be where somebody stands. */
const withoutHash = (address: string) =>
  address.split("#")[0].replace(POSITION_REGEX, "$1");
const ADDRESS_REGEX = /^(?:https?:\/\/|\/)/;
const FRAGMENT_REGEX = /fragment$/;

/** What follows # may be a secret, wherever in the measured data it stands. */
export function hideSecrets<T>(data: T): T {
  if (typeof data === "string") {
    return (ADDRESS_REGEX.test(data) ? withoutHash(data) : data) as T;
  }
  if (Array.isArray(data)) {
    return data.map(hideSecrets) as T;
  }
  if (data && typeof data === "object") {
    return Object.fromEntries(
      Object.entries(data)
        .filter(([key]) => !FRAGMENT_REGEX.test(key))
        .map(([key, value]) => [key, hideSecrets(value)])
    ) as T;
  }
  return data;
}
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
    integrations: [s.browserTracingIntegration()],

    // Performance monitoring
    tracesSampleRate: 0.1, // 10% of transactions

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
    beforeSendSpan: hideSecrets,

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

      // What follows # may be a secret, as in a link to a shared trip.
      if (event.request?.url) {
        event.request.url = withoutHash(event.request.url);
      }
      return event;
    },
    beforeBreadcrumb(breadcrumb) {
      for (const key of ["from", "to", "url"]) {
        if (typeof breadcrumb.data?.[key] === "string") {
          breadcrumb.data[key] = withoutHash(breadcrumb.data[key]);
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

// Sentry configuration for error tracking and performance monitoring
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
