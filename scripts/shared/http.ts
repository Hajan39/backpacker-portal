/**
 * HTTP helpers shared by the importers: an identifying User-Agent, a timeout on
 * every request and a single polite retry.
 */

export const BOT_USER_AGENT =
  "BackpackerPortalBot/1.0 (+https://www.backpackerportal.com/info/contact)";

export const FETCH_TIMEOUT_MS = 20_000;
const DEFAULT_BACKOFF_MS = 2000;
// A source asking us to wait longer than this is not retried in this run.
const MAX_RETRY_AFTER_MS = 60_000;

const BLOCKED_STATUSES = new Set([401, 403, 429, 503]);
const CHALLENGE_TITLE = /just a moment|attention required|access denied/i;

export type FetchDeps = {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  /** For a service that takes longer than usual. */
  timeoutMs?: number;
};

export const sleepMs = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** True when a page response means the source does not want the bot there. */
export function isBlocked(status: number, pageTitle = ""): boolean {
  return BLOCKED_STATUSES.has(status) || CHALLENGE_TITLE.test(pageTitle);
}

/** Retry-After is either delta-seconds or an HTTP date. */
export function retryAfterMs(
  value: string | null,
  now = Date.now()
): number | null {
  if (!value) {
    return null;
  }
  const seconds = Number(value);
  if (Number.isFinite(seconds)) {
    return Math.max(0, seconds * 1000);
  }
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}

/** `fetch` that always carries a timeout. */
export function fetchWithTimeout(
  input: Parameters<typeof fetch>[0],
  init: RequestInit = {}
): Promise<Response> {
  return fetch(input, {
    ...init,
    signal: init.signal ?? AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
}

/**
 * GET-style fetch with a timeout and one retry on 429/5xx, waiting for
 * Retry-After when the server sends it.
 */
export async function fetchWithRetry(
  url: string,
  init: RequestInit = {},
  deps: FetchDeps = {}
): Promise<Response> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const sleep = deps.sleep ?? sleepMs;
  const attempt = () =>
    fetchImpl(url, {
      ...init,
      signal: AbortSignal.timeout(deps.timeoutMs ?? FETCH_TIMEOUT_MS),
    });

  const first = await attempt();
  if (first.status !== 429 && first.status < 500) {
    return first;
  }
  const wait =
    retryAfterMs(first.headers.get("retry-after")) ?? DEFAULT_BACKOFF_MS;
  if (wait > MAX_RETRY_AFTER_MS) {
    return first;
  }
  await sleep(wait);
  return attempt();
}
