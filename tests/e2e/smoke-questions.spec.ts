import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";

const ID = "11111111-1111-4111-8111-111111111111";
const post = {
  author_id: null,
  author_name: null,
  mine: false,
  created_at: "2026-12-20T10:00:00Z",
  edited_at: null,
};
const question = {
  ...post,
  id: ID,
  title: "Where can we camp near Queenstown in May?",
  body: "We have a van and look for quiet places.",
  country_code: "NZ",
  place: "Queenstown",
  context: "Three months from May",
  tags: ["camping", "van life"],
  language: "en",
  accepted_answer_id: "a2",
  answer_count: 2,
  updated_at: "2026-12-20T10:00:00Z",
};
const answer = {
  ...post,
  question_id: ID,
  helpful: 4,
  voted: false,
  log_id: null,
  log_title: null,
};

test("a question reads well with its answers", async ({ page }) => {
  await mockSite(page);
  const asked: string[] = [];
  await page.route("**/rest/v1/public_*", (route) => {
    const { pathname, search } = new URL(route.request().url());
    asked.push(decodeURIComponent(search));
    const rows = {
      public_questions: search.includes("id=eq") ? question : [question],
      public_answers: [
        { ...answer, id: "a1", body: "By the lake, but it gets cold." },
        { ...answer, id: "a2", helpful: 1, body: "The sites in the valley." },
      ],
      public_question_comments: [
        { ...post, id: "c1", answer_id: "a2", body: "Which valley?" },
      ],
    }[pathname.split("/").pop() ?? ""];
    return rows === undefined
      ? route.fallback()
      : route.fulfill({
          json: rows,
          headers: { "content-range": "0-0/1" },
        });
  });
  await page.goto("/questions?q=van%20new%20zealand");
  await expect(page.getByTestId("question")).toContainText("2 answers");
  expect(asked[0]).toContain("country_code=eq.NZ");
  expect(asked[0]).toContain("search=ilike.%van%");
  expect(await problems(page)).toEqual([]);
  await page.getByRole("link", { name: question.title }).click();
  // The chosen answer comes first, whatever the votes say.
  await expect(page.getByTestId("answer").first()).toContainText("valley");
  await expect(page.getByTestId("comment")).toContainText("Which valley?");
  expect(await problems(page)).toEqual([]);
  await expect(page.getByLabel("Your answer")).toHaveCount(0);
});
