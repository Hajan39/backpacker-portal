import { prefersMarkdown } from "../api/_site.js";
import guides from "../api/guides.js";
import health from "../api/health.js";
import jobsLanding from "../api/jobs-landing.js";
import mcp from "../api/mcp.js";
import newsletter from "../api/newsletter.js";
import notify from "../api/notify.js";
import render from "../api/render.js";
// biome-ignore lint/performance/noNamespaceImport: every method it exports is served, also a later one
import * as rentalPhoto from "../api/rental-photo.js";
import sendEmail from "../api/send-email.js";
import sendJobAlerts from "../api/send-job-alerts.js";
import sitemap from "../api/sitemap.js";
import unsubscribe from "../api/unsubscribe.js";
import middleware, { config } from "../middleware.js";
import type { Files } from "./files.js";
import { pageCache } from "./page-cache.js";
import { decode, headersFor, redirectFor, rewriteFor } from "./rules.js";

type Context = { waitUntil: (work: Promise<unknown>) => void };
type Handler = (req: Request, context: Context) => Response | Promise<Response>;

const text = (body: string, status: number, headers?: HeadersInit) =>
  new Response(body, { status, headers });

/** A function on Node exports one handler for each method it knows. */
const byMethod =
  (handlers: object): Handler =>
  (req, given) => {
    const handler = Object.entries(handlers).find(
      ([name]) => name === req.method
    )?.[1] as Handler | undefined;
    return handler
      ? handler(req, given)
      : text("Method not allowed", 405, { "Cache-Control": "no-store" });
  };

/** The functions of Vercel by their address. */
export const functions: Record<string, Handler> = {
  "/api/guides": guides,
  "/api/health": health,
  "/api/jobs-landing": jobsLanding,
  "/api/mcp": mcp,
  "/api/newsletter": newsletter,
  "/api/notify": notify,
  "/api/render": render,
  "/api/rental-photo": byMethod(rentalPhoto),
  "/api/send-email": sendEmail,
  "/api/send-job-alerts": sendJobAlerts,
  "/api/sitemap": sitemap,
  "/api/unsubscribe": unsubscribe,
};

const context: Context = {
  waitUntil: (work) => {
    work.catch((error) => console.error("Work after the answer:", error));
  },
};

const isRead = ({ method }: Request) => method === "GET" || method === "HEAD";

/** Answers as Vercel does: moved addresses, files, then rewrites. */
export function site(files: Files, apply: Record<string, Handler> = functions) {
  const cached = pageCache();

  function call(handler: Handler, target: URL, req: Request) {
    const run = async () => handler(new Request(target, req), context);
    // Signed-in requests are never shared.
    if (req.method !== "GET" || req.headers.has("authorization")) {
      return run();
    }
    // The one header an answer depends on.
    return cached(`${prefersMarkdown(req)} ${target.href}`, run);
  }

  async function find(req: Request, url: URL): Promise<Response> {
    if (isRead(req) && config.matcher.includes(url.pathname)) {
      const early = middleware(req);
      if (early) {
        return early;
      }
    }
    const direct = apply[url.pathname];
    if (direct) {
      return await call(direct, url, req);
    }
    const file = files(decode(url.pathname));
    if (file) {
      return isRead(req) ? file : text("Method not allowed", 405);
    }
    const target = rewriteFor(url);
    if (target) {
      const handler = apply[target.pathname];
      if (handler) {
        return await call(handler, target, req);
      }
      const page = files(target.pathname);
      if (page) {
        return isRead(req) ? page : text("Method not allowed", 405);
      }
    }
    const missing = files("/404.html");
    return new Response(missing?.body ?? "Not found", {
      status: 404,
      headers: missing?.headers,
    });
  }

  return async (req: Request): Promise<Response> => {
    const url = new URL(req.url);
    const moved = redirectFor(url);
    const answer = moved
      ? text("", 308, { Location: moved })
      : await find(req, url).catch((error) => {
          console.error(`${req.method} ${url.pathname}:`, error);
          return text("Internal server error", 500, {
            "Cache-Control": "no-store",
          });
        });
    const headers = headersFor(url.pathname);
    // What a function says about its own answer wins.
    for (const [key, value] of answer.headers) {
      headers.set(key, value);
    }
    return new Response(answer.body, { status: answer.status, headers });
  };
}
