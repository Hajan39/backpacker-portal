/**
 * Recover from stale-deploy chunk errors.
 *
 * After a new deploy the hashed JS chunk filenames change. A tab still running
 * an older build (or one served a stale service-worker cache) then fails to
 * dynamically import a chunk that no longer exists — surfacing as
 * "Importing a module script failed" / "Failed to fetch dynamically imported
 * module". Force a reload so the browser pulls the fresh HTML + chunks.
 *
 * A timestamp guard in sessionStorage prevents a reload loop when the failure
 * is not deploy-related (at most one reload per window).
 */

const RELOAD_TS_KEY = "chunk-reload-ts";
const RELOAD_COOLDOWN_MS = 30_000;

const CHUNK_ERROR_RE =
  /(importing a module script failed|failed to fetch dynamically imported module|error loading dynamically imported module)/i;

function isChunkError(value: unknown): boolean {
  const message =
    typeof value === "string"
      ? value
      : ((value as { message?: string } | null)?.message ?? "");
  return CHUNK_ERROR_RE.test(message);
}

function reloadOnce(): void {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_TS_KEY) ?? "0");
    if (Date.now() - last < RELOAD_COOLDOWN_MS) {
      // Reloaded very recently — the fresh build still fails, so stop to avoid
      // an infinite loop and let the error surface / boundary handle it.
      return;
    }
    sessionStorage.setItem(RELOAD_TS_KEY, String(Date.now()));
  } catch {
    // sessionStorage unavailable (private mode / blocked) — reload best-effort.
  }
  window.location.reload();
}

/** Install global listeners that reload once on a stale-chunk import error. */
export function installChunkReload(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.addEventListener("error", (event) => {
    if (isChunkError(event.message) || isChunkError(event.error)) {
      reloadOnce();
    }
  });

  window.addEventListener("unhandledrejection", (event) => {
    if (isChunkError(event.reason)) {
      reloadOnce();
    }
  });
}
