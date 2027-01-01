import { afterEach, expect, it, vi } from "vitest";
import { buildMeta, injectMeta } from "../../api/_seo.ts";
import sitemap from "../../api/sitemap.ts";

const NOTE =
  "A flat meadow behind the last farm. The path starts at the bus stop and takes ten minutes. Carry out your rubbish.";
const spot = {
  title: "Meadow </script> above Hřensko",
  note: NOTE,
  kind: "tent",
  lat: 50.853,
  lng: 14.301,
  access: "asked",
  free: true,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("gives search engines the place with its position", () => {
  const meta = buildMeta("spot", spot, "7");
  expect(meta).toMatchObject({
    canonical: "https://www.backpackerportal.com/stays/outdoors/7",
    noindex: false,
    jsonLd: {
      "@type": "Place",
      geo: { latitude: 50.853, longitude: 14.301 },
      isAccessibleForFree: true,
    },
  });
  const html = injectMeta(
    '<head><title>x</title></head><div id="root"></div>',
    meta as NonNullable<typeof meta>
  );
  expect(html).toContain("50.853, 14.301");
  expect(html).toContain("The owner agreed, says the member");
  expect(html).not.toContain("Meadow </script>");
});

it("keeps a place that says too little out of the index", () => {
  expect(
    buildMeta("spot", { ...spot, note: "A flat meadow." }, "7")?.noindex
  ).toBe(true);
});

it("lists in the sitemap only what may be indexed", async () => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "public");
  vi.stubGlobal("fetch", (url: string) =>
    Promise.resolve(
      Response.json(
        String(url).includes("outdoor_spots")
          ? [
              { id: "long", updated_at: "2026-12-31T08:00:00Z", note: NOTE },
              { id: "short", updated_at: "2026-12-31T08:00:00Z", note: "Tap." },
            ]
          : []
      )
    )
  );
  const xml = await (
    await sitemap(new Request("https://x.test/api/sitemap?part=spots"))
  ).text();
  expect(xml).toContain("/stays/outdoors/long</loc><lastmod>2026-12-31");
  expect(xml).not.toContain("short");
  const index = await (
    await sitemap(new Request("https://x.test/api/sitemap"))
  ).text();
  expect(index).toContain("/sitemap-spots.xml");
});
