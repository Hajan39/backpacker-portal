// @vitest-environment node
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { globSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import vercel from "../../vercel.json";
import { filesIn } from "../../server/files.ts";
import { callerOf, originOf, serve } from "../../server/http.ts";
import { pageCache } from "../../server/page-cache.ts";
import { compile, headersFor, redirectFor, rewriteFor } from "../../server/rules.ts";
import { functions, site } from "../../server/site.ts";

const SITE = "https://www.backpackerportal.com";
const at = (path: string) => new URL(path, SITE);
const rewritten = (path: string) => {
  const url = rewriteFor(at(path));
  return url && url.pathname + url.search;
};

describe("rules of vercel.json", () => {
  it("fill in values and keep what the visitor asked for", () => {
    expect(rewritten("/marketplace/jobs/7")).toBe("/api/render?type=job&id=7");
    expect(rewritten("/cs/guides/van")).toBe("/api/guides?lang=cs&slug=van");
    expect(rewritten("/xx/guides/van")).toBeNull();
    expect(rewritten("/sitemap-jobs.xml")).toBe("/api/sitemap?part=jobs");
    expect(rewritten("/jobs/in/new-zealand?page=2")).toBe(
      "/api/jobs-landing?page=2&type=country&value=new-zealand"
    );
    expect(rewritten("/nothing/here")).toBeNull();
  });

  it("do not let a visitor overwrite what a rule says", () => {
    expect(rewritten("/api/boost?do=other&do=more")).toBe(
      "/api/newsletter?do=boost"
    );
    expect(rewritten("/marketplace/jobs/7%26type=member")).toBe(
      "/api/render?type=job&id=7%26type%3Dmember"
    );
  });

  it("keep offers of a bed out of search engines, not the map", () => {
    const robots = (path: string) => headersFor(path).get("x-robots-tag");
    expect(robots("/stays/0b8f5c1e-1111-4222-8333-444455556666")).toBe(
      "noindex, follow"
    );
    expect(robots("/stays/new")).toBe("noindex, follow");
    expect(robots("/stays/spot")).toBe("noindex, follow");
    expect(robots("/stays/outdoors")).toBeNull();
    expect(rewritten("/api/outdoors?what=sleep&lat=50&lng=14")).toBe(
      "/api/newsletter?what=sleep&lat=50&lng=14&do=outdoors"
    );
  });

  it("tell a filtered list from a plain one", () => {
    expect(rewritten("/marketplace/jobs")).toBe("/api/render?list=jobs");
    expect(rewritten("/marketplace/jobs?q=farm")).toBe(
      "/pages/marketplace-jobs.html?q=farm"
    );
  });

  it("set every header, a later rule over an earlier one", () => {
    const every = Object.fromEntries(
      vercel.headers[0].headers.map(({ key, value }) => [key.toLowerCase(), value])
    );
    expect(Object.fromEntries(headersFor("/faq"))).toEqual(every);
    expect(headersFor("/assets/x.js").get("cache-control")).toContain("immutable");
    expect(headersFor("/api/mcp").get("cache-control")).toContain("no-store");
  });

  it("move an address, and never to another site", () => {
    expect(redirectFor(at("/road"))).toBe("/#areas");
    expect(redirectFor(at("/faq/?a=1"))).toBe("/faq?a=1");
    expect(redirectFor(at("/faq"))).toBeNull();
    expect(redirectFor(at("/"))).toBeNull();
    expect(redirectFor(new URL(`${SITE}//evil.test/`))).toBe("/evil.test");
    expect(redirectFor(new URL(`${SITE}/%5Cevil.test/`))).toBe("/%5Cevil.test");
  });

  it("stop the start when there is a kind nobody wrote", () => {
    expect(() => compile({ source: "/", has: [] } as never)).toThrow();
    expect(() =>
      compile({ source: "/", missing: [{ type: "header", key: "x" }] })
    ).toThrow();
  });
});

it("every function of Vercel is there, and every rewrite leads somewhere", () => {
  const files = globSync("api/*.ts")
    .map((file) => file.replaceAll("\\", "/").replace(/^api\/|\.ts$/g, ""))
    .filter((name) => !name.startsWith("_"));
  expect(Object.keys(functions).sort()).toEqual(
    files.map((name) => `/api/${name}`).sort()
  );
  const lost = vercel.rewrites
    .map(({ destination }) => destination.split("?")[0])
    .filter((path) => !(path.endsWith(".html") || functions[path]));
  expect(lost).toEqual([]);
});

it("a function that knows methods refuses the others", async () => {
  const photo = (method: string) =>
    functions["/api/rental-photo"](new Request(`${SITE}/api/rental-photo`, { method }), {
      waitUntil: () => undefined,
    });
  expect((await photo("GET")).status).toBe(405);
  expect((await photo("POST")).status).not.toBe(405);
});

it("takes the address of the site with or without https", () => {
  expect(originOf("trial.test")).toBe("https://trial.test");
  expect(originOf("https://trial.test/")).toBe("https://trial.test");
  expect(originOf("http://127.0.0.1:4199")).toBe("http://127.0.0.1:4199");
});

describe("who calls", () => {
  it("is what our proxy saw, not what the caller claims", () => {
    expect(callerOf("1.1.1.1, 203.0.113.9", "10.0.0.1", 1)).toBe("203.0.113.9");
    expect(callerOf("1.1.1.1, 203.0.113.9, 10.0.0.2", "10.0.0.1", 2)).toBe(
      "203.0.113.9"
    );
    expect(callerOf("1.1.1.1", "10.0.0.1", 0)).toBe("10.0.0.1");
    expect(callerOf(undefined, "10.0.0.1", 1)).toBe("10.0.0.1");
  });
});

describe("page cache", () => {
  const page = (body: string, cache = "public, s-maxage=60, stale-while-revalidate=600") =>
    new Response(body, { headers: { "Cache-Control": cache } });

  it("keeps a page, then sends the old one while it makes a new one", async () => {
    let time = 0;
    let made = 0;
    const cached = pageCache(() => time);
    const render = vi.fn(async () => page(`v${++made}`));
    const read = async () => (await cached("a", render)).text();
    const first = await cached("a", render);
    expect(first.headers.get("cache-control")).toBe(
      "public, max-age=0, must-revalidate"
    );
    expect(await read()).toBe("v1");
    expect(render).toHaveBeenCalledTimes(1);
    time = 61_000;
    expect(await read()).toBe("v1");
    await vi.waitFor(async () => expect(await read()).toBe("v2"));
    time = 10_000_000;
    expect(await read()).toBe("v3");
  });

  it("never keeps what is private, new cookies or a mistake", async () => {
    const cached = pageCache();
    const answers = [
      () => page("x", "no-store"),
      () => new Response("x", { status: 404, headers: { "Cache-Control": "public, s-maxage=60" } }),
      () => {
        const answer = page("x");
        answer.headers.set("Set-Cookie", "a=b");
        return answer;
      },
    ];
    for (const [i, make] of answers.entries()) {
      const render = vi.fn(async () => make());
      await cached(String(i), render);
      await cached(String(i), render);
      expect(render).toHaveBeenCalledTimes(2);
    }
  });

  it("makes a page once for everybody who asks at the same time", async () => {
    const cached = pageCache();
    const render = vi.fn(async () => page("one"));
    const answers = await Promise.all(Array.from({ length: 20 }, () => cached("a", render)));
    expect(await Promise.all(answers.map((answer) => answer.text()))).toEqual(
      new Array(20).fill("one")
    );
    expect(render).toHaveBeenCalledTimes(1);
  });

  it("gives an answer meant for one caller to nobody who waited with them", async () => {
    const cached = pageCache();
    let asked = 0;
    const render = vi.fn(async () => page(`for ${++asked}`, "no-store"));
    const answers = await Promise.all([1, 2, 3].map(() => cached("a", render)));
    const texts = await Promise.all(answers.map((answer) => answer.text()));
    expect(texts.sort()).toEqual(["for 1", "for 2", "for 3"]);
  });

  it("lets those who waited try again when the first one failed", async () => {
    const cached = pageCache();
    const render = vi
      .fn(async () => page("fine"))
      .mockRejectedValueOnce(new Error("down"));
    const [first, second] = await Promise.allSettled([cached("a", render), cached("a", render)]);
    expect(first.status).toBe("rejected");
    expect(second.status).toBe("fulfilled");
    expect(await (await cached("a", render)).text()).toBe("fine");
  });
});

describe("the server", () => {
  const seen: Request[] = [];
  const echo = vi.fn(async (req: Request) => {
    seen.push(req);
    return Response.json(
      { url: req.url, body: await req.text(), ip: req.headers.get("x-forwarded-for") },
      { headers: { "Cache-Control": "public, s-maxage=60" } }
    );
  });
  const broken = () => {
    throw new Error("secret detail");
  };
  let port = 0;
  let server: ReturnType<typeof serve>;

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), "site-"));
    mkdirSync(join(dir, "assets"));
    writeFileSync(join(dir, "index.html"), `<p>${"home ".repeat(400)}</p>`);
    writeFileSync(join(dir, "app.html"), "app");
    writeFileSync(join(dir, "404.html"), "lost");
    writeFileSync(join(dir, "assets", "a.js"), "1");
    writeFileSync(join(dir, "..", "outside.txt"), "outside");
    server = serve(
      site(filesIn(dir), { "/api/render": echo, "/api/newsletter": echo, "/api/health": broken }),
      { origin: SITE, proxies: 1, listed: false }
    ).listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    port = (server.address() as AddressInfo).port;
  });
  afterAll(() => server.close());

  /** Sends the path as it is, which fetch would tidy up. */
  const get = (path: string, headers = {}, method = "GET", body?: string | Buffer) =>
    new Promise<{ status: number; headers: Record<string, unknown>; text: string }>(
      (resolve, reject) => {
        const req = request(
          { host: "127.0.0.1", port, path, method, headers },
          (res) => {
            const parts: Buffer[] = [];
            res.on("data", (part) => parts.push(part));
            res.on("end", () =>
              resolve({
                status: res.statusCode ?? 0,
                headers: res.headers,
                text: Buffer.concat(parts).toString(),
              })
            );
          }
        );
        req.on("error", reject);
        req.end(body);
      }
    );

  it("shows on a trial address whom the limits count", async () => {
    const chain = "198.51.100.1, 203.0.113.9";
    const { headers } = await get("/", { "x-forwarded-for": chain });
    expect(headers["x-visitor"]).toBe(`203.0.113.9 of ${chain}`);
  });

  it("sends files with the headers of the site", async () => {
    const home = await get("/");
    expect(home.status).toBe(200);
    expect(home.headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(home.headers["x-robots-tag"]).toBe("noindex");
    const again = await get("/", { "if-none-match": home.headers.etag });
    expect(again).toMatchObject({ status: 304, text: "" });
    const zipped = await get("/", { "accept-encoding": "gzip, br" });
    expect(zipped.headers["content-encoding"]).toBe("br");
    expect(zipped.text.length).toBeLessThan(200);
    expect((await get("/assets/a.js")).headers["cache-control"]).toContain("immutable");
    expect(await get("/", {}, "HEAD")).toMatchObject({ status: 200, text: "" });
    expect((await get("/", {}, "POST")).status).toBe(405);
  });

  it("answers assistants in Markdown", async () => {
    const answer = await get("/", { accept: "text/markdown" });
    expect(answer.headers["content-type"]).toContain("text/markdown");
  });

  it("opens the app for its pages and says 404 for the rest", async () => {
    expect((await get("/me/watches")).text).toBe("app");
    expect(await get("/nowhere")).toMatchObject({ status: 404, text: "lost" });
    for (const path of ["/../outside.txt", "/%2e%2e/outside.txt", "/..%2foutside.txt"]) {
      expect((await get(path)).text).not.toContain("outside");
    }
  });

  it("gives a function the address from the settings, not from the caller", async () => {
    const answer = await get(
      "/api/boost?x=1",
      { host: "evil.test", "x-forwarded-for": "1.1.1.1, 203.0.113.9", "x-real-ip": "1.1.1.1" },
      "POST",
      "hello"
    );
    expect(JSON.parse(answer.text)).toEqual({
      url: `${SITE}/api/newsletter?x=1&do=boost`,
      body: "hello",
      ip: "203.0.113.9",
    });
    expect(seen.at(-1)?.headers.has("x-real-ip")).toBe(false);
  });

  it("shares a page between visitors but nothing of a signed-in member", async () => {
    echo.mockClear();
    await get("/marketplace/jobs/1");
    await get("/marketplace/jobs/1");
    expect(echo).toHaveBeenCalledTimes(1);
    await get("/marketplace/jobs/1", { authorization: "Bearer a" });
    expect(echo).toHaveBeenCalledTimes(2);
  });

  it("makes one page for links that differ only in what follows a visitor", async () => {
    echo.mockClear();
    const plain = await get("/marketplace/jobs/2");
    const marks = "fbclid=anna&GCLID=b&utm_source=flyer&utm_campaign=c&msclkid=d";
    const marked = await get(`/marketplace/jobs/2?${marks}`);
    expect(echo).toHaveBeenCalledTimes(1);
    expect(marked.text).toBe(plain.text);
  });

  it("keeps what follows a visitor out of the page, whoever asks first", async () => {
    const first = await get("/marketplace/jobs/3?fbclid=anna&page=2");
    expect(JSON.parse(first.text).url).toBe(`${SITE}/api/render?page=2&type=job&id=3`);
    echo.mockClear();
    await get("/marketplace/jobs/3?page=3");
    expect(echo).toHaveBeenCalledTimes(1);
  });

  it("gives the whole address to a request that is not shared", async () => {
    const answer = await get("/api/boost?utm_source=mail", {}, "POST", "x");
    expect(JSON.parse(answer.text).url).toContain("utm_source=mail");
  });

  it("refuses a body that is too large and hides what went wrong", async () => {
    const large = Buffer.alloc(5 * 1024 * 1024);
    const status = await get("/api/render", {}, "POST", large).then(
      (answer) => answer.status,
      () => 413 // The connection may close before everything is sent.
    );
    expect(status).toBe(413);
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failed = await get("/api/health");
    expect(failed.status).toBe(500);
    expect(failed.text).not.toContain("secret");
    log.mockRestore();
  });

  it("moves the address without www", async () => {
    const answer = await get("/faq?a=1", { host: "backpackerportal.com" });
    expect(answer.status).toBe(308);
    expect(answer.headers.location).toBe(`${SITE}/faq?a=1`);
  });
});
