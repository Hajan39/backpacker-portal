import { describe, expect, it } from "vitest";
import {
  type Block,
  GUIDES,
  guideSummaries,
  guideUrls,
  SOURCES,
  type SourceId,
} from "../../api/_guides";
import handler, {
  escapeHtml,
  inlineHtml,
  renderGuideHtml,
} from "../../api/guides";

const OFFICIAL_HOSTS = [
  "immi.homeaffairs.gov.au",
  "fairwork.gov.au",
  "ato.gov.au",
  "scamwatch.gov.au",
  "nsw.gov.au",
  "qld.gov.au",
  "transport.wa.gov.au",
  "immigration.govt.nz",
  "employment.govt.nz",
  "ird.govt.nz",
  "workandincome.govt.nz",
  "police.govt.nz",
  "canada.ca",
  "ircc.canada.ca",
  "service.canada.ca",
  "treaty-accord.gc.ca",
  "antifraudcentre-centreantifraude.ca",
  "gov.uk",
  "reportfraud.police.uk",
  "citizensinformation.ie",
  "ireland.ie",
  "gov.ie",
  "revenue.ie",
  "workplacerelations.ie",
  "garda.ie",
  "mofa.go.jp",
  "cz.emb-japan.go.jp",
  "moj.go.jp",
  "mhlw.go.jp",
  "nta.go.jp",
  "keishicho.metro.tokyo.lg.jp",
];

// Money, percentages, ages, durations, quotas and phone numbers.
const NUMERIC_FACT =
  /(AUD|NZD|CAN\$|GBP|EUR|JPY|CZK)\s?\d|\d%|\b\d[\d,]*\s?(to \d+|months?|years?|weeks?|days?|hours?|places)\b|\baged? \d|\b\d{2} to \d{2}\b|\b\d{3,4}[ -]\d{2,3}([ -]\d{2,4})?\b/;

const blockText = (b: Block): string => {
  if (b.type === "p") {
    return b.text;
  }
  return b.type === "table" ? b.rows.flat().join(" | ") : b.items.join(" | ");
};

const get = (path: string, accept?: string) =>
  handler(
    new Request(`https://www.backpackerportal.com${path}`, {
      headers: accept ? { accept } : {},
    })
  );

const jsonLd = (html: string) =>
  [
    ...html.matchAll(
      /<script type="application\/ld\+json">(.*?)<\/script>/gs
    ),
  ].map((m) => JSON.parse(m[1]));

describe("guide content", () => {
  it("has the ten guides with unique slugs", () => {
    expect(new Set(GUIDES.map((g) => g.slug)).size).toBe(10);
    expect(guideUrls).toHaveLength(11);
    expect(guideSummaries).toHaveLength(10);
  });

  it("cites only https pages on official domains", () => {
    for (const { url } of Object.values(SOURCES)) {
      const { protocol, hostname } = new URL(url);
      expect(protocol).toBe("https:");
      expect(
        OFFICIAL_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`)),
        url
      ).toBe(true);
    }
  });

  it("gives every numeric fact a source", () => {
    for (const guide of GUIDES) {
      const items: { text: string; src?: SourceId[] }[] = [
        ...[...guide.answer, ...guide.sections.flatMap((s) => s.blocks)].map(
          (b) => ({ text: blockText(b), src: b.src })
        ),
        ...guide.faq.map((f) => ({ text: f.a, src: f.src })),
      ];
      for (const item of items) {
        if (NUMERIC_FACT.test(item.text)) {
          expect(item.src?.length, `${guide.slug}: ${item.text}`).toBeTruthy();
        }
      }
    }
  });

  it("keeps unsourced fees and wages out of summaries", () => {
    for (const g of GUIDES) {
      expect(`${g.summary} ${g.description}`).not.toMatch(
        /(AUD|NZD|CAN\$|GBP|EUR|JPY|CZK)\s?\d|\d%/
      );
    }
  });

  it("links only to known job filters", () => {
    for (const { href } of GUIDES.flatMap((g) => g.jobs)) {
      expect(href).toMatch(/^\/(jobs\/|marketplace\/jobs)/);
    }
  });
});

describe("escaping", () => {
  it("escapes markup and refuses unsafe link targets", () => {
    expect(escapeHtml(`<a b="'&">`)).toBe(
      "&lt;a b=&quot;&#39;&amp;&quot;&gt;"
    );
    expect(inlineHtml("[x](javascript:alert(1)) <img>")).toBe(
      "[x](javascript:alert(1)) &lt;img&gt;"
    );
  });

  it("escapes every content field", () => {
    const evil = `"><script>alert(1)</script>`;
    const html = renderGuideHtml({
      slug: "x",
      title: evil,
      description: evil,
      summary: evil,
      published: "2026-12-22",
      updated: "2026-12-22",
      answer: [{ type: "p", text: evil }],
      sections: [
        {
          id: "a",
          heading: evil,
          blocks: [
            { type: "ul", items: [evil] },
            { type: "table", head: [evil], rows: [[evil, evil]] },
          ],
        },
      ],
      faq: [{ q: evil, a: evil }],
      jobs: [{ href: evil, label: evil }],
    });
    expect(html).not.toContain("<script>alert");
    expect(jsonLd(html)).toHaveLength(3);
  });
});

describe("handler", () => {
  it.each(GUIDES.map((g) => [g.slug, g] as const))(
    "renders %s",
    async (slug, guide) => {
      const res = get(`/api/guides?slug=${slug}`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/html");
      const html = await res.text();
      expect(html).toContain(`<h1>${escapeHtml(guide.title)}</h1>`);
      expect(html).toContain(
        `<link rel="canonical" href="https://www.backpackerportal.com/guides/${slug}">`
      );
      expect(html).toContain(`Updated ${Number(guide.updated.slice(-2))} December 2026`);
      const [article, , faqPage] = jsonLd(html);
      expect(article.dateModified).toBe(guide.updated);
      for (const q of faqPage.mainEntity) {
        expect(html).toContain(`<h3>${escapeHtml(q.name)}</h3>`);
      }
      // Every in-page anchor has a target.
      for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) {
        expect(html).toContain(`id="${id}"`);
      }
      // No unrendered inline marks.
      expect(html).not.toMatch(/\*\*|\]\(/);
    }
  );

  it("renders the index, from a rewritten or original path", async () => {
    for (const path of ["/api/guides", "/guides"]) {
      const html = await get(path).text();
      for (const g of GUIDES) {
        expect(html).toContain(`href="/guides/${g.slug}"`);
      }
    }
    expect(await get("/guides/ski-season-jobs").text()).toContain(
      "staff housing"
    );
  });

  it("returns a real 404 for an unknown slug", async () => {
    const res = get("/api/guides?slug=nope");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("noindex");
    expect(get("/guides/nope.md").status).toBe(404);
  });

  it("serves Markdown by suffix and by Accept header", async () => {
    const bySuffix = get("/api/guides?slug=working-holiday-canada.md");
    const byHeader = get(
      "/api/guides?slug=working-holiday-canada",
      "text/markdown, text/html;q=0.8"
    );
    for (const res of [bySuffix, byHeader]) {
      expect(res.headers.get("content-type")).toContain("text/markdown");
      expect(res.headers.get("vary")).toBe("Accept");
    }
    const md = await bySuffix.text();
    expect(md).toBe(await byHeader.text());
    expect(md).toContain("# Working holiday in Canada");
    expect(md).toContain("| Ontario | CAN$17.95 |");
    expect(md).toContain(SOURCES.caWage.url);
    expect(md).not.toMatch(/\]\(\//);
    expect(
      get("/guides", "text/markdown").headers.get("content-type")
    ).toContain("text/markdown");
  });

  it("serves HTML to browsers", () => {
    const res = get(
      "/guides/avoid-job-scams",
      "text/html,application/xhtml+xml,*/*;q=0.8"
    );
    expect(res.headers.get("content-type")).toContain("text/html");
  });
});
