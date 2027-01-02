import { readdirSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type Block,
  GUIDES,
  guideSources,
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
  "accc.gov.au",
  "triplezero.gov.au",
  "vic.gov.au",
  "immigration.govt.nz",
  "doc.govt.nz",
  "mbie.govt.nz",
  "wellington.govt.nz",
  "ccc.govt.nz",
  "at.govt.nz",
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

const migrations = () =>
  readdirSync("supabase/migrations")
    .map((file) => readFileSync(`supabase/migrations/${file}`, "utf8"))
    .join("\n");

describe("guide content", () => {
  it("has the eleven guides with unique slugs", () => {
    expect(new Set(GUIDES.map((g) => g.slug)).size).toBe(11);
    expect(guideUrls).toHaveLength(12 * 16);
    expect(guideSummaries).toHaveLength(11);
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

  it("uses every source, and cites none that does not exist", () => {
    const used = new Set(GUIDES.flatMap(guideSources));
    expect([...used].sort()).toEqual(Object.keys(SOURCES).sort());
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

it("has a row for the tips of every guide", () => {
  const sql = migrations();
  for (const { slug } of GUIDES) {
    expect(sql).toContain(`('${slug}', 'Tips for the guide`);
  }
});

describe("guides for more than one passport", () => {
  const OFFICIAL_LISTS: [country: string, list: string][] = [
    ["australia", SOURCES.auFirst.url],
    ["new-zealand", "https://www.immigration.govt.nz/"],
    ["canada", SOURCES.caEligibility.url],
    ["japan", SOURCES.jpProgramme.url],
  ];

  it.each(OFFICIAL_LISTS)(
    "%s says first that it depends on the passport",
    (country, list) => {
      const guide = GUIDES.find((g) => g.slug === `working-holiday-${country}`);
      expect(guide?.description).toMatch(/depends? on your passport/);
      const first = guide?.answer[0];
      const text = first ? blockText(first) : "";
      expect(text).toMatch(/^\*\*[^*]*depends on your passport\.\*\*/);
      expect(text).toContain(`](${list})`);
      expect(text).toMatch(/below are for (a Czech passport|Czech citizens)/);
      expect(first?.src?.length).toBeTruthy();
    }
  );
});

describe("job lists", () => {
  // The countries the import asks for, see scripts/job-scrapers/api/adzuna.ts.
  const COVERED = ["australia", "new-zealand", "canada", "united-kingdom"];
  const CODES = ["AU", "NZ", "CA", "GB"];

  it("lead only to countries the job board has offers from", () => {
    for (const { href } of GUIDES.flatMap((g) => g.jobs)) {
      const place = href.match(/\/in\/([a-z-]+)/)?.[1];
      const code = href.match(/country=([A-Z]{2})/)?.[1];
      expect(place === undefined || COVERED.includes(place), href).toBe(true);
      expect(code === undefined || CODES.includes(code), href).toBe(true);
    }
  });

  it("are left out with their heading when there are none", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const path = "/api/guides?slug=working-holiday-japan";
    expect(await (await get(path)).text()).not.toContain("job-lists");
    expect(await (await get(`${path}.md`)).text()).not.toContain("Find jobs");
    vi.unstubAllGlobals();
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

const SHELL =
  '<html lang="en"><head><title>x</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>';

describe("handler", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(SHELL)));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("serves the guide in the language of the address", async () => {
    const texts = readFileSync("public/guide-texts/cs.json", "utf8");
    const site = (translation: () => Response) =>
      vi.stubGlobal(
        "fetch",
        vi.fn(async (url: URL) =>
          url.pathname === "/guide-texts/cs.json"
            ? translation()
            : new Response(SHELL)
        )
      );
    site(() => new Response(texts));
    const path = "/api/guides?lang=cs&slug=working-holiday-canada";
    const canonical = "https://www.backpackerportal.com/cs/guides/working-holiday-canada";
    const html = await (await get(path)).text();
    expect(html).toContain('<html lang="cs"');
    expect(html).toContain("Minimální mzda podle provincií");
    expect(html).toContain("CAN$17,95");
    expect(html).toContain(`<link rel="canonical" href="${canonical}">`);
    expect(html).toContain(`hreflang="cs" href="${canonical}"`);
    expect(html).toContain('hreflang="x-default"');
    expect(jsonLd(html)[0].inLanguage).toBe("cs");
    const index = await (await get("/cs/guides")).text();
    expect(index).toContain('href="/cs/guides/ski-season-jobs"');
    const markdown = await (await get(`${path}.md`)).text();
    expect(markdown).toContain("## Zdroje");

    // Without the translation: English, under the English address, not kept.
    site(() => new Response("", { status: 500 }));
    const res = await get(path);
    expect(res.headers.get("cache-control")).toBe("public, s-maxage=60");
    expect(await res.text()).toContain(
      '<link rel="canonical" href="https://www.backpackerportal.com/guides/working-holiday-canada">'
    );
    expect((await get("/api/guides?lang=xx")).status).toBe(404);
  });

  it("puts the guide into the app, and stands alone without it", async () => {
    const path = "/api/guides?slug=working-holiday-canada";
    const inApp = await (await get(path)).text();
    expect(inApp).toContain('<script src="/app.js">');
    expect(inApp).toMatch(/<div id="root">[\s\S]*CAN\$17\.95/);
    expect(inApp).toContain('type="text/markdown"');
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const alone = await (await get(path)).text();
    expect(alone).not.toContain("/app.js");
    expect(alone).toContain("CAN$17.95");
  });

  it.each(GUIDES.map((g) => [g.slug, g] as const))(
    "renders %s",
    async (slug, guide) => {
      const res = (await get(`/api/guides?slug=${slug}`));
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
      // Search engines are told the questions the page shows, no others.
      expect(
        (faqPage?.mainEntity ?? []).map((q: { name: string }) => q.name)
      ).toEqual(guide.faq.map(({ q }) => q));
      for (const { q } of guide.faq) {
        expect(html).toContain(`<h3>${escapeHtml(q)}</h3>`);
      }
      expect(html.includes('id="faq"')).toBe(guide.faq.length > 0);
      const md = await (await get(`/api/guides?slug=${slug}.md`)).text();
      expect(md.includes("## Common questions")).toBe(guide.faq.length > 0);
      // Every reference has its source, and every source a reference.
      const refs = [...html.matchAll(/href="#src-(\d+)"/g)].map(([, n]) => n);
      const listed = [...html.matchAll(/id="src-(\d+)"/g)].map(([, n]) => n);
      expect([...new Set(refs)].sort()).toEqual(listed.sort());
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
      const html = await (await get(path)).text();
      for (const g of GUIDES) {
        expect(html).toContain(`href="/guides/${g.slug}"`);
      }
    }
    expect(await (await get("/guides/ski-season-jobs")).text()).toContain(
      "staff housing"
    );
  });

  it("returns a real 404 for an unknown slug", async () => {
    const res = (await get("/api/guides?slug=nope"));
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("noindex");
    expect((await get("/guides/nope.md")).status).toBe(404);
  });

  it("serves Markdown by suffix and by Accept header", async () => {
    const bySuffix = (await get("/api/guides?slug=working-holiday-canada.md"));
    const byHeader = await get(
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
      (await get("/guides", "text/markdown")).headers.get("content-type")
    ).toContain("text/markdown");
  });

  it("serves HTML to browsers", async () => {
    const res = await get(
      "/guides/avoid-job-scams",
      "text/html,application/xhtml+xml,*/*;q=0.8"
    );
    expect(res.headers.get("content-type")).toContain("text/html");
  });
});
