/**
 * Edge function that serves detail pages (jobs/listings/travel) with
 * entity-specific meta tags injected into the SPA shell, so crawlers and
 * social-share bots get correct titles/descriptions/previews. Humans still
 * receive the same shell and the app hydrates normally.
 *
 * Wired via vercel.json rewrites: /marketplace/jobs/:id → /api/render?type=job&id=:id
 *
 * People always get the shell, so a detail page never breaks because of this
 * function. The status tells search engines the truth: 404 for what does not
 * exist, 503 when the database did not answer.
 */
import {
  buildMeta,
  type DetailType,
  employersEnabled,
  featureOn,
  injectMeta,
  TYPE_CONFIG,
} from "./_seo.js";

export const config = {
  runtime: "edge",
};

const CACHE_HEADER = "public, s-maxage=3600, stale-while-revalidate=86400";
// Members can make these private or delete them at any moment, and a review
// can be taken down again.
const MEMBER_CACHE_HEADER = "public, s-maxage=60";
const TIMEOUT_MS = 8000;
const MEMBER_TYPES = new Set<string>([
  "job",
  "travel_log",
  "travel_plan",
  "listing",
  "employer",
  "question",
  "member",
]);

async function getShell(req: Request): Promise<string> {
  const res = await fetch(new URL("/app.html", req.url), {
    headers: { "x-prerender-shell": "1" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for the app shell`);
  }
  return res.text();
}

function htmlResponse(
  html: string,
  status = 200,
  cache = CACHE_HEADER
): Response {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": cache,
    },
  });
}

const ROBOTS_META = /<meta\s+name="robots"[^>]*>/i;

/**
 * The item does not exist (expired job, deleted listing, private log). Serve
 * the app shell so the SPA still shows its own "not found" screen, but with a
 * real 404 and noindex. Returning 200 here made Google file thousands of
 * expired job URLs as duplicates of the homepage.
 */
function notFoundResponse(shell: string, status = 404): Response {
  const tag = '<meta name="robots" content="noindex, follow">';
  const html = ROBOTS_META.test(shell)
    ? shell.replace(ROBOTS_META, tag)
    : shell.replace("</head>", `${tag}</head>`);
  return htmlResponse(html, status, MEMBER_CACHE_HEADER);
}

/** The app tries on its own; a search engine comes back later. */
function unavailableResponse(shell: string): Response {
  const response = htmlResponse(shell, 503, "no-store");
  response.headers.set("Retry-After", "300");
  return response;
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") as DetailType | null;
  const id = url.searchParams.get("id");

  // Always have the shell ready as the fallback.
  let shell: string;
  try {
    shell = await getShell(req);
  } catch {
    // Last resort: let the platform serve the static file.
    return Response.redirect(new URL("/app.html", req.url), 302);
  }

  if (
    !(type && id && TYPE_CONFIG[type]) ||
    (type === "employer" && !employersEnabled()) ||
    (type === "question" && !featureOn("questions"))
  ) {
    return htmlResponse(shell);
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!(supabaseUrl && supabaseKey)) {
    return htmlResponse(shell);
  }

  try {
    const { table, select, filter, key = "id" } = TYPE_CONFIG[type];
    const endpoint = `${supabaseUrl}/rest/v1/${table}?${key}=eq.${encodeURIComponent(
      id
    )}&select=${encodeURIComponent(select)}${
      filter ? `&${filter}` : ""
    }&limit=1`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 400) {
      // The address holds something that is not an id.
      return notFoundResponse(shell);
    }
    if (!res.ok) {
      return unavailableResponse(shell);
    }
    const rows = (await res.json()) as Record<string, unknown>[];
    const entity = rows?.[0];
    if (!entity) {
      // A profile that search engines may not keep still opens for people.
      return notFoundResponse(shell, type === "member" ? 200 : 404);
    }
    const meta = buildMeta(type, entity, id);
    if (!meta) {
      return htmlResponse(shell);
    }
    return htmlResponse(
      injectMeta(shell, meta),
      200,
      MEMBER_TYPES.has(type) ? MEMBER_CACHE_HEADER : CACHE_HEADER
    );
  } catch {
    return unavailableResponse(shell);
  }
}
