import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";

const brotli = promisify(brotliCompress);
const zip = promisify(gzip);

/** More than any form of the site sends. */
const MAX_BODY = 4.5 * 1024 * 1024;
const MIN_COMPRESSED = 1024;
const TIMEOUT_MS = 60_000;
const TEXT = /^(text\/|application\/(json|xml|javascript|rss\+xml)|image\/svg)/;
const BODILESS = new Set(["GET", "HEAD"]);
/** Only the proxy in front of us may say these. */
const FROM_PROXY = ["host", "x-forwarded-for", "x-real-ip"];

export type Settings = {
  /** Where the site is, for example https://www.backpackerportal.com. */
  origin: string;
  /** How many proxies stand in front, each adding one address at the end. */
  proxies: number;
  /** False on a trial address: search engines must not list it. */
  listed: boolean;
};

/** People type the address of a site without https:// too. */
export const originOf = (address: string): string =>
  new URL(address.includes("://") ? address : `https://${address}`).origin;

/**
 * The address of the visitor. Whoever calls can send any beginning of
 * x-forwarded-for, so only the entries our own proxies added are counted.
 */
export function callerOf(
  forwarded: string | undefined,
  socket: string | undefined,
  proxies: number
): string {
  const chain = (forwarded ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  const counted = Math.min(proxies, chain.length);
  return (counted > 0 && chain.at(-counted)) || socket || "?";
}

async function bodyOf(req: IncomingMessage) {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > MAX_BODY) {
      return null;
    }
    parts.push(part);
  }
  return new Uint8Array(Buffer.concat(parts));
}

function toRequest(
  req: IncomingMessage,
  body: Uint8Array<ArrayBuffer> | undefined,
  { origin, proxies }: Settings
): Request {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value !== undefined && !FROM_PROXY.includes(key)) {
      headers.set(key, Array.isArray(value) ? value.join(", ") : value);
    }
  }
  headers.set(
    "x-forwarded-for",
    callerOf(
      [req.headers["x-forwarded-for"]].flat().join(","),
      req.socket.remoteAddress,
      proxies
    )
  );
  // The address of the site comes from the settings, never from the caller:
  // the functions build links and load pages with it.
  return new Request(origin + (req.url ?? "/"), {
    method: req.method,
    headers,
    body,
  });
}

async function compress(body: Buffer, accepted: string) {
  if (accepted.includes("br")) {
    const params = { [constants.BROTLI_PARAM_QUALITY]: 5 };
    return { encoding: "br", bytes: await brotli(body, { params }) };
  }
  return accepted.includes("gzip")
    ? { encoding: "gzip", bytes: await zip(body) }
    : null;
}

/** Compressed files, by their fingerprint. */
const packed = new Map<string, Awaited<ReturnType<typeof compress>>>();

async function send(
  req: IncomingMessage,
  res: ServerResponse,
  response: Response,
  listed: boolean
) {
  const { headers, status } = response;
  if (!listed) {
    headers.set("X-Robots-Tag", "noindex");
  }
  const etag = headers.get("etag");
  if (etag && status === 200 && req.headers["if-none-match"]?.includes(etag)) {
    res.writeHead(304, Object.fromEntries(headers)).end();
    return;
  }
  let body = Buffer.from(await response.arrayBuffer());
  if (
    TEXT.test(headers.get("content-type") ?? "") &&
    body.length >= MIN_COMPRESSED &&
    !headers.has("content-encoding")
  ) {
    const accepted = String(req.headers["accept-encoding"] ?? "");
    const key = etag && `${accepted.includes("br") ? "br" : accepted} ${etag}`;
    const result = (key && packed.get(key)) || (await compress(body, accepted));
    if (result) {
      if (key?.startsWith("br ")) {
        packed.set(key, result);
      }
      body = Buffer.from(result.bytes);
      headers.set("Content-Encoding", result.encoding);
    }
    headers.append("Vary", "Accept-Encoding");
  }
  headers.set("Content-Length", String(body.length));
  res.writeHead(status, Object.fromEntries(headers));
  res.end(req.method === "HEAD" ? undefined : body);
}

export function serve(
  answer: (req: Request) => Promise<Response>,
  settings: Settings
) {
  const { host } = new URL(settings.origin);
  const server = createServer(async (req, res) => {
    try {
      if (`www.${req.headers.host}` === host) {
        const path = req.url?.startsWith("/") ? req.url : "/";
        res.writeHead(308, { Location: settings.origin + path }).end();
        return;
      }
      const body = BODILESS.has(req.method ?? "")
        ? undefined
        : await bodyOf(req);
      if (body === null) {
        res.writeHead(413, { Connection: "close" }).end("Too large");
        return;
      }
      const request = toRequest(req, body, settings);
      const response = await answer(request);
      if (!settings.listed) {
        // On a trial address, to see whether the number of proxies is right.
        res.setHeader(
          "X-Visitor",
          `${request.headers.get("x-forwarded-for")} of ${req.headers["x-forwarded-for"] ?? "none"}`
        );
      }
      await send(req, res, response, settings.listed);
    } catch (error) {
      // An address or a header no request can be made of.
      console.error("Request refused:", error);
      if (!res.headersSent) {
        res.writeHead(400);
      }
      res.end();
    }
  });
  server.requestTimeout = TIMEOUT_MS;
  return server;
}
