/**
 * The apps for Android and iOS (docs/mobile-app.md) ask from an address of their
 * own, so a browser inside them needs our permission to read an answer. Only these
 * two, never a star. Any Capacitor app has the same address, and a program can
 * claim any: this lets nobody in. Each function still asks for the token of the
 * member and counts requests.
 */
const APPS = ["https://localhost", "capacitor://localhost"];
const DAY_S = "86400";

function appHeaders(req: Request): Record<string, string> | null {
  const origin = req.headers.get("origin");
  return origin && APPS.includes(origin)
    ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Max-Age": DAY_S,
      }
    : null;
}

type Answer<Rest extends unknown[]> = (
  req: Request,
  ...rest: Rest
) => Promise<Response>;

/** The question a browser asks before the request itself. */
function answerPreflight(req: Request): Response | null {
  const headers = req.method === "OPTIONS" ? appHeaders(req) : null;
  return headers
    ? new Response(null, {
        status: 204,
        headers: { ...headers, Vary: "Origin" },
      })
    : null;
}

/** The answer, readable in the apps as well. For everybody else unchanged. */
function readable(req: Request, response: Response): Response {
  const headers = appHeaders(req);
  if (!headers) {
    return response;
  }
  const out = new Response(response.body, response);
  out.headers.set(
    "Access-Control-Allow-Origin",
    headers["Access-Control-Allow-Origin"]
  );
  out.headers.append("Vary", "Origin");
  return out;
}

/** Lets the apps ask this function too. For everybody else nothing changes. */
export const forApps =
  <Rest extends unknown[]>(answer: Answer<Rest>): Answer<Rest> =>
  async (req, ...rest) =>
    answerPreflight(req) ?? readable(req, await answer(req, ...rest));
