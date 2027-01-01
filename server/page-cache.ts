/**
 * What a network in front would do with `s-maxage`: a page made for everybody is
 * kept for a while, and an old copy is sent while a new one is being made.
 * Browsers are always told to ask again.
 */
type Copy = { status: number; headers: [string, string][]; body: ArrayBuffer };
type Entry = { copy: Copy; fresh: number; stale: number };

const MAX_PAGES = 300;
const FOR_BROWSERS = "public, max-age=0, must-revalidate";
const SHARED = /s-maxage=(\d+)/;
const WHILE = /stale-while-revalidate=(\d+)/;

const seconds = (header: string, pattern: RegExp) =>
  Number(header.match(pattern)?.[1] ?? 0) * 1000;

const answer = ({ status, headers, body }: Copy) =>
  new Response(body, { status, headers });

export function pageCache(now: () => number = Date.now) {
  const pages = new Map<string, Entry>();
  const refreshing = new Set<string>();

  async function make(key: string, render: () => Promise<Response>) {
    const response = await render();
    const header = response.headers.get("Cache-Control") ?? "";
    const shared = seconds(header, SHARED);
    if (!shared) {
      return response;
    }
    response.headers.set("Cache-Control", FOR_BROWSERS);
    if (response.status !== 200 || response.headers.has("Set-Cookie")) {
      return response;
    }
    const copy = {
      status: response.status,
      headers: [...response.headers],
      body: await response.arrayBuffer(),
    };
    const fresh = now() + shared;
    pages.delete(key);
    pages.set(key, { copy, fresh, stale: fresh + seconds(header, WHILE) });
    if (pages.size > MAX_PAGES) {
      // A Map keeps the order, so the first one is the oldest.
      pages.delete(pages.keys().next().value ?? key);
    }
    return answer(copy);
  }

  return (key: string, render: () => Promise<Response>): Promise<Response> => {
    const page = pages.get(key);
    if (!page || page.stale <= now()) {
      pages.delete(key);
      return make(key, render);
    }
    if (page.fresh <= now() && !refreshing.has(key)) {
      refreshing.add(key);
      make(key, render)
        .catch((error) => console.error("Page not refreshed:", error))
        .finally(() => refreshing.delete(key));
    }
    return Promise.resolve(answer(page.copy));
  };
}
