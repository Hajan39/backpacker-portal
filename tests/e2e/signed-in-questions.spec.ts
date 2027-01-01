import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import {
  anonymous,
  ask as askDatabase,
  done,
  expectClean,
  type Member,
  makeAdmin,
  member,
  must,
  newMember,
  openPage,
  signIn,
} from "./signed-in-helpers";

/* Questions, answers, and what nobody may do with those of others. */

const ANSWER = "The sites along the lake are cheap and open all year.";

const ask = async (who: Member, more: object = {}) =>
  (await must(
    who.db.rpc("save_question", {
      p_id: null,
      p_title: `Where to camp near ${randomUUID()}?`,
      p_country: "NZ",
      ...more,
    })
  )) as string;

const answersOf = (id: string) =>
  must(
    anonymous()
      .from("public_answers")
      .select("id, body, helpful, author_id, author_name, mine")
      .eq("question_id", id)
  );

test("somebody asks, somebody who was there answers", async ({ browser }) => {
  const [asker, local] = await Promise.all([
    newMember("Asker"),
    newMember("Local"),
  ]);
  const [askerPage, localPage, guest] = await Promise.all([
    signIn(browser, asker),
    signIn(browser, local),
    openPage(browser),
  ]);
  const title = `Free camping near Queenstown ${randomUUID().slice(0, 8)}`;

  await askerPage.goto("/questions/ask");
  await askerPage.getByLabel("Your question").fill(title);
  await askerPage.getByLabel("Country").selectOption("NZ");
  await askerPage.getByLabel("Town or region").fill("Queenstown");
  await askerPage.getByLabel("Tags").fill("Camping, Van life");
  expect(await problems(askerPage)).toEqual([]);
  await askerPage
    .locator("form")
    .getByRole("button", { name: "Ask a question" })
    .click();
  await expect(askerPage.getByRole("heading", { level: 1 })).toHaveText(title);
  const address = new URL(askerPage.url()).pathname;

  // Found by the name of the country, which is not in the text.
  await localPage.goto("/questions?q=camping%20new%20zealand");
  await localPage.getByRole("link", { name: title }).click();
  await localPage.getByLabel("Your answer").fill(ANSWER);
  await localPage.getByRole("button", { name: "Send the answer" }).click();
  await expect(localPage.getByTestId("answer")).toContainText(ANSWER);

  await askerPage.reload();
  const answer = askerPage.getByTestId("answer");
  await answer
    .getByRole("button", { name: "This answers my question" })
    .click();
  await expect(answer).toContainText("chose this answer");
  await answer.getByRole("button", { name: "Add a comment" }).click();
  await answer.getByLabel("Comment").fill("Thank you!");
  await answer.getByRole("button", { name: "Save" }).click();
  await expect(answer.getByTestId("comment")).toContainText("Thank you!");
  expect(await problems(askerPage)).toEqual([]);

  await guest.goto(address);
  await expect(guest.getByTestId("answer")).toContainText(ANSWER);
  await expect(guest.getByLabel("Your answer")).toHaveCount(0);
  await expect
    .poll(async () =>
      (
        await must(
          local.db.from("member_notifications").select("kind").order("kind")
        )
      ).map(({ kind }) => kind)
    )
    .toEqual(["answer_accepted"]);
  expectClean(askerPage, localPage, guest);
});

test("nobody changes, chooses or votes in place of somebody else", async () => {
  const [asker, local, stranger] = await Promise.all([
    member("Asker"),
    member("Local"),
    member("Stranger"),
  ]);
  const id = await ask(asker);
  const saved = await local.db.rpc("save_answer", {
    p_id: null,
    p_question: id,
    p_body: ANSWER,
  });
  expect(saved.error).toBeNull();
  // The name is as public as the profile.
  expect(await answersOf(id)).toMatchObject([
    { author_id: local.id, author_name: "Local" },
  ]);
  await done(
    local.db
      .from("users")
      .update({ is_visible_in_community: false })
      .eq("id", local.id)
  );
  const [answer] = await answersOf(id);
  expect(answer).toMatchObject({ author_id: null, author_name: null });

  const refused = async (
    who: Member,
    name: string,
    args: object,
    code: string
  ) => {
    const { error } = await who.db.rpc(name, args);
    expect(error?.code, name).toBe(code);
  };
  await Promise.all([
    refused(
      stranger,
      "save_answer",
      { p_id: answer.id, p_question: id, p_body: `${ANSWER} Not.` },
      "42501"
    ),
    refused(
      stranger,
      "save_question",
      { p_id: id, p_title: "Taken over by a stranger", p_country: "NZ" },
      "42501"
    ),
    refused(
      stranger,
      "delete_question_post",
      { p_kind: "answer", p_id: answer.id },
      "42501"
    ),
    refused(
      stranger,
      "accept_answer",
      { p_question: id, p_answer: answer.id },
      "42501"
    ),
    refused(
      local,
      "vote_answer",
      { p_answer: answer.id, p_helpful: true },
      "42501"
    ),
    // An account made a moment ago does not vote or post links.
    refused(
      stranger,
      "vote_answer",
      { p_answer: answer.id, p_helpful: true },
      "23514"
    ),
    refused(
      stranger,
      "save_answer",
      { p_id: null, p_question: id, p_body: "Look at https://spam.example now" },
      "23514"
    ),
    refused(
      asker,
      "delete_question_post",
      { p_kind: "question", p_id: id },
      "23514"
    ),
  ]);
  const direct = await stranger.db
    .from("question_answers")
    .update({ body: "x" })
    .eq("id", answer.id);
  expect(direct.error?.code).toBe("42501");
  expect((await answersOf(id))[0]).toMatchObject({ body: ANSWER, helpful: 0 });
});

test("members who blocked each other do not answer each other", async () => {
  const [asker, blocked] = await Promise.all([
    member("Asker"),
    member("Blocked"),
  ]);
  const id = await ask(asker);
  const { error } = await asker.db
    .from("member_blocks")
    .insert({ blocker_id: asker.id, blocked_id: blocked.id });
  expect(error).toBeNull();
  const answer = await blocked.db.rpc("save_answer", {
    p_id: null,
    p_question: id,
    p_body: ANSWER,
  });
  expect(answer.error?.code).toBe("P0002");
});

test("a reported question disappears and an old text stays private", async () => {
  const [asker, reader, admin] = await Promise.all([
    member("Asker"),
    member("Reader"),
    member("Admin"),
  ]);
  makeAdmin(admin.id);
  const id = await ask(asker, { p_body: "My number is 000" });
  await must(
    asker.db.rpc("save_question", {
      p_id: id,
      p_title: "Where to camp by the lake?",
      p_country: "NZ",
    })
  );
  const revisions = (who: Member) =>
    must(who.db.from("question_revisions").select("body").eq("post_id", id));
  expect(await revisions(asker)).toEqual([{ body: "My number is 000" }]);
  expect(await revisions(reader)).toEqual([]);

  const report = await reader.db.rpc("create_report", {
    p_type: "question",
    p_id: id,
    p_reason: "scam",
  });
  expect(report.error).toBeNull();
  const [open] = await must(
    admin.db.from("reports").select("id, updated_at").eq("target_id", id)
  );
  const decided = await admin.db.rpc("decide_report", {
    p_report: open.id,
    p_seen: open.updated_at,
    p_status: "resolved",
    p_note: "Advert",
    p_take_down: true,
  });
  expect(decided.error).toBeNull();
  expect(
    await must(anonymous().from("public_questions").select("id").eq("id", id))
  ).toEqual([]);
});

test("a member adds a tip to a guide and a guest reads it", async ({
  browser,
}) => {
  // CI builds its database from the structure of the real one, without rows.
  askDatabase(`insert into questions (guide_slug, title, country_code, language, search)
    values ('first-seasonal-job', 'Tips for the guide', 'AU', 'en', '')
    on conflict (guide_slug) do nothing`);
  const who = await newMember("Traveller");
  const [page, guest] = await Promise.all([
    signIn(browser, who),
    openPage(browser),
  ]);
  const tip = `Ask who pays for the bus ${randomUUID()}.`;
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/guides/first-seasonal-job");
  await page.getByLabel("Your tip").focus();
  // Written and sent without a mouse.
  await page.keyboard.type(tip);
  await page.keyboard.press("Tab");
  await expect(page.locator("#tips form").getByRole("button", { name: "Help" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Add the tip" })).toBeFocused();
  expect(await problems(page)).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
  ).toBeLessThanOrEqual(0);
  await page.keyboard.press("Enter");
  await expect(page.locator("#tips").getByTestId("answer")).toContainText(tip);
  await expect(page.getByLabel("Your tip")).toHaveCount(0);
  await expect(page.locator("#tips")).toContainText("Waiting for approval");
  await guest.goto("/guides/first-seasonal-job");
  await expect(guest.locator("#tips")).toContainText("Tips from travellers");
  await expect(guest.locator("#tips")).not.toContainText(tip);
  // How it is approved is in signed-in-admin.spec.ts.
  askDatabase("update question_answers set waiting_since = null");
  await guest.goto("/guides/first-seasonal-job");
  await expect(guest.locator("#tips")).toContainText(tip);

  // With three posts of members the home page shows them.
  await Promise.all([ask(who), ask(who)]);
  await guest.goto("/");
  await expect(
    guest.getByRole("region", { name: "New from the community" })
  ).toContainText(tip);
  expectClean(page, guest);
});
