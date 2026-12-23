import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildMeta, injectMeta, TYPE_CONFIG } from "../../api/_seo.ts";

const entity = {
  title: "Hill <Orchard>",
  town: "Nelson",
  country_code: "NZ",
  rating: 4,
  review_count: 1,
};

describe("employer pages for search engines", () => {
  it("states only what the page shows, without rating markup", () => {
    const meta = buildMeta("employer", entity, "hill-orchard-1a2b");
    expect(meta?.canonical).toBe(
      "https://www.backpackerportal.com/employers/hill-orchard-1a2b"
    );
    expect(meta?.description).toContain("1 review by travellers");
    expect(meta?.description).toContain("4.0 of 5");
    expect(meta?.jsonLd).toBeUndefined();
    const html = injectMeta(
      '<head><title>x</title></head><div id="root"></div>',
      meta as NonNullable<typeof meta>
    );
    expect(html).toContain("Hill &lt;Orchard&gt;");
    expect(html).not.toContain("<Orchard>");
  });

  it("reads the public view by slug", () => {
    expect(TYPE_CONFIG.employer.table).toBe("public_employers");
    expect(TYPE_CONFIG.employer.key).toBe("slug");
  });

  it("keeps the review form away from the renderer", () => {
    const sources = (
      JSON.parse(readFileSync("vercel.json", "utf8")) as {
        rewrites: { source: string }[];
      }
    ).rewrites.map((r) => r.source);
    expect(sources.indexOf("/employers/review")).toBeGreaterThanOrEqual(0);
    expect(sources.indexOf("/employers/review")).toBeLessThan(
      sources.indexOf("/employers/:slug")
    );
  });
});
