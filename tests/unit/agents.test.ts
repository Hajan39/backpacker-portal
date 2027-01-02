/** What assistants and crawlers get without running JavaScript. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  homeHtml,
  homeMarkdown,
  OPERATOR,
  siteJsonLd,
} from "../../api/_site.ts";
import mcp from "../../api/mcp.ts";
import middleware from "../../middleware.ts";
import { CONTACT_CONFIG } from "../../src/settings/contact-config.ts";

const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  rewrites: { source: string; destination: string }[];
};

/** The first rewrite that matches, as Vercel picks it. */
function destination(path: string): string | undefined {
  return vercel.rewrites.find(({ source }) => {
    const pattern = source
      .replaceAll(".", "\\.")
      .replace(/:\w+(\([^)]*\))?/g, (_, group) => group ?? "[^/]+");
    return new RegExp(`^${pattern}$`).test(path);
  })?.destination;
}

describe("addresses", () => {
  it("answers every page of the app, and nothing else", () => {
    const tree = readFileSync("src/routeTree.gen.ts", "utf8");
    const routes = tree.match(
      /interface FileRoutesByFullPath \{([\s\S]*?)\n\}/
    )?.[1];
    const paths = [...(routes ?? "").matchAll(/^ {2}'([^']+)'/gm)]
      .map(([, path]) => path)
      .filter((path) => path !== "/")
      .map((path) =>
        path
          .replace(/\/$/, "")
          .replace("$lang", "cs")
          .replace(/\$\w+/g, "some-id")
      );
    expect(paths.length).toBeGreaterThan(50);
    expect(paths.filter((path) => !destination(path))).toEqual([]);

    for (const path of ["/nonexistent", "/me/nonexistent", "/xx/guides", "/index.php"]) {
      expect(destination(path)).toBeUndefined();
    }
  });

  it("does not take a form for the detail of a story or a ride", () => {
    expect(destination("/travel-logs/create")).toBe("/app.html");
    expect(destination("/travel-logs/a1")).toContain("/api/render");
  });
});

describe("home page", () => {
  it("names the same operator as the rest of the site", () => {
    const { company, address, email } = CONTACT_CONFIG;
    expect(OPERATOR).toEqual({
      ...company,
      postalCode: address.postalCode,
      city: address.city,
      country: address.country,
      countryCode: address.countryCode,
      email: email.general,
      support: email.support,
    });
  });

  it("describes the business in structured data", () => {
    const types = (isHome: boolean) =>
      JSON.parse(siteJsonLd(isHome))["@graph"].map(
        (node: { "@type": string }) => node["@type"]
      );
    expect(types(true)).toEqual([
      "Organization",
      "WebSite",
      "WebPage",
      "WebAPI",
    ]);
    expect(types(false)).toEqual(["Organization", "WebSite"]);
    const [organization] = JSON.parse(siteJsonLd(true))["@graph"];
    expect(organization.email).toBe(OPERATOR.email);
    expect(organization.sameAs.length).toBeGreaterThan(0);
  });

  it("leaves the street and the phone to the contact page", () => {
    const { address, phone } = CONTACT_CONFIG;
    const published = [
      homeHtml(),
      homeMarkdown(),
      siteJsonLd(true),
      siteJsonLd(false),
    ].join();
    expect(published).not.toContain(address.street);
    expect(published).not.toContain(phone.main);
    expect(published).not.toMatch(/tel:|telephone|streetAddress/);
    expect(homeMarkdown()).toContain("/info/contact#operator");
  });

  it("has one main heading, contacts and only links that work", () => {
    const html = homeHtml();
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain(`mailto:${OPERATOR.email}`);
    const links = [...html.matchAll(/href="(\/[^"]*)"/g)].map(([, l]) => l);
    expect(links).toContain("/info/about");
    expect(links).toContain("/legal/terms-of-service");
    expect(
      links.filter((l) => l !== "/llms.txt" && !destination(l))
    ).toEqual([]);
  });

  it("is Markdown only for those who ask for it", async () => {
    const get = (accept: string, path = "/") =>
      middleware(
        new Request(`https://site.test${path}`, { headers: { accept } })
      );
    expect(get("text/html,application/xhtml+xml,*/*;q=0.8")).toBeUndefined();
    expect(get("*/*")).toBeUndefined();
    expect(get("text/html, text/markdown;q=0.5")).toBeUndefined();
    const response = get("text/markdown, text/html;q=0.5");
    expect(response?.headers.get("content-type")).toContain("text/markdown");
    expect(await response?.text()).toBe(homeMarkdown());
    expect(get("*/*", "/index.md")).toBeDefined();
  });
});

describe("MCP server card", () => {
  it("describes the server that really answers", async () => {
    const rewritten = destination("/.well-known/mcp/server-card.json");
    const response = await mcp(new Request(`https://site.test${rewritten}`));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    const card = await response.json();

    const ask = async (method: string) => {
      const answer = await mcp(
        new Request("https://site.test/mcp", {
          method: "POST",
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method }),
        })
      );
      return (await answer.json()).result;
    };
    const server = await ask("initialize");
    expect(card.name).toBe(server.serverInfo.name);
    expect(card.version).toBe(server.serverInfo.version);
    expect(card.capabilities).toEqual(server.capabilities);
    expect(card.tools).toEqual((await ask("tools/list")).tools);
    expect(card.transport.endpoint).toBe(card.remotes[0].url);
    expect(destination(new URL(card.transport.endpoint).pathname)).toBe(
      "/api/mcp"
    );
  });
});
