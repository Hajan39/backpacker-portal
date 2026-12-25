import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { buildMeta, injectMeta } from "../../api/_seo.ts";

const question = {
  title: "Where to camp <near> Queenstown?",
  body: "In May, with a van.",
  country_code: "NZ",
  place: "Queenstown",
  answer_count: 2,
  created_at: "2026-12-25T10:00:00Z",
  top_answers: [
    {
      body: "DOC sites </script>",
      helpful: 3,
      accepted: true,
      created_at: "2026-12-25T11:00:00Z",
    },
    {
      body: "By the lake.",
      helpful: 1,
      accepted: null,
      created_at: "2026-12-25T12:00:00Z",
    },
  ],
};

it("gives search engines the question with its answers", () => {
  const meta = buildMeta("question", question, "1");
  expect(meta?.canonical).toBe(
    "https://www.backpackerportal.com/questions/1"
  );
  expect(meta?.noindex).toBe(false);
  expect(meta?.jsonLd).toMatchObject({
    "@type": "QAPage",
    mainEntity: {
      acceptedAnswer: { upvoteCount: 3 },
      suggestedAnswer: [{ text: "By the lake." }],
    },
  });
  const html = injectMeta(
    '<head><title>x</title></head><div id="root"></div>',
    meta as NonNullable<typeof meta>
  );
  expect(html).not.toContain("DOC sites </script>");
  expect(html).toContain("By the lake.");
});

it("keeps a question without an answer out of the index", () => {
  const meta = buildMeta(
    "question",
    { ...question, answer_count: 0, top_answers: [] },
    "1"
  );
  expect(meta?.noindex).toBe(true);
  expect(meta?.jsonLd).toBeUndefined();
});

it("keeps the form away from the renderer", () => {
  const sources = (
    JSON.parse(readFileSync("vercel.json", "utf8")) as {
      rewrites: { source: string }[];
    }
  ).rewrites.map(({ source }) => source);
  expect(sources.indexOf("/questions/ask")).toBeGreaterThanOrEqual(0);
  expect(sources.indexOf("/questions/ask")).toBeLessThan(
    sources.indexOf("/questions/:id")
  );
});
