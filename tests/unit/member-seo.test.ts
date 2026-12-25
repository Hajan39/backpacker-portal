import { afterEach, expect, it, vi } from "vitest";
import { buildMeta } from "../../api/_seo.ts";
import render from "../../api/render.ts";

const member = {
  title: "Jo",
  bio: null,
  entries: [
    {
      title: "Kiwi picking",
      country_code: "NZ",
      from_year: 2024,
      to_year: 2025,
      details: null,
    },
  ],
};
const SHELL =
  '<head><title>x</title><meta name="robots" content="index"></head><div id="root"></div>';

const open = (rows: object[]) => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://x.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "key");
  vi.stubGlobal("fetch", (url: URL | string) =>
    Promise.resolve(
      String(url).includes("app.html")
        ? new Response(SHELL)
        : Response.json(rows)
    )
  );
  return render(
    new Request("https://www.backpackerportal.com/api/render?type=member&id=1")
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("describes a member with what they show", () => {
  const meta = buildMeta("member", member, "1");
  expect(meta?.canonical).toBe("https://www.backpackerportal.com/users/1");
  expect(meta?.description).toBe("Kiwi picking, New Zealand, 2024–2025");
  expect(meta?.bodyHtml).toContain("not checked");
});

it("keeps everybody else out of search engines, but the page opens", async () => {
  const response = await open([]);
  expect(response.status).toBe(200);
  expect(await response.text()).toContain('content="noindex, follow"');
});

it("lets search engines keep a member who allowed it", async () => {
  const html = await (await open([member])).text();
  expect(html).not.toContain("noindex");
  expect(html).toContain("Kiwi picking");
});
