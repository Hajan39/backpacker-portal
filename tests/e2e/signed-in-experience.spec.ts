import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import {
  anonymous,
  expectClean,
  type Member,
  makeAdmin,
  member,
  must,
  newMember,
  openPage,
  signIn,
} from "./signed-in-helpers";

/* Experience on a profile: only what is switched on, only by its owner. */

const shown = async (id: string, who = anonymous()) =>
  (await must(who.rpc("member_portfolio", { p_member: id })))[0] ?? null;

const indexed = async (id: string) =>
  (await must(anonymous().from("public_portfolios").select("id").eq("id", id)))
    .length;

const makePublic = async (who: Member, isPublic = true) => {
  const { error } = await who.db
    .from("users")
    .update({ is_visible_in_community: isPublic })
    .eq("id", who.id);
  expect(error).toBeNull();
};

const add = async (who: Member, section: string, title: string) =>
  (
    await must(
      who.db
        .from("member_experiences")
        .insert({ section, title, country_code: "NZ", from_year: 2024 })
        .select("id")
        .single()
    )
  ).id as string;

test("a member shows one section and nothing else", async ({ browser }) => {
  const owner = await newMember("Traveller");
  const [page, guest] = await Promise.all([
    signIn(browser, owner),
    openPage(browser),
  ]);
  await makePublic(owner);
  await add(owner, "travel", "South Island by bike");

  await page.goto("/me/experience");
  await page.getByRole("button", { name: "Add experience" }).click();
  await page.getByTestId("choice-section").getByLabel("Work", { exact: true }).check();
  await page.getByLabel("What it was").fill("Kiwi picking");
  await page.getByLabel("From year").fill("2023");
  await page.getByLabel("To year").fill("2024");
  expect(await problems(page)).toEqual([]);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("experience")).toHaveCount(2);
  expect(await shown(owner.id)).toBeNull();

  await page
    .getByRole("switch", { name: "Work", exact: true })
    .click({ force: true });
  await expect
    .poll(async () =>
      (await shown(owner.id))?.entries.map(
        ({ title }: { title: string }) => title
      )
    )
    .toEqual(["Kiwi picking"]);

  const invited = await anonymous().rpc("get_referral_count", {
    uid: owner.id,
  });
  expect(invited.error).toBeNull();
  await guest.goto(`/users/${owner.id}`);
  const portfolio = guest.getByTestId("portfolio");
  await expect(portfolio).toContainText("2023–2024");
  await expect(portfolio).toContainText("not checked by us");
  await expect(portfolio).not.toContainText("South Island");
  await expect(guest.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/
  );
  expect(await problems(guest)).toEqual([]);
  expectClean(page, guest);
});

test("search engines get a profile only while its owner wants it", async () => {
  const owner = await member("Traveller");
  await add(owner, "work", "Barista");
  await makePublic(owner);
  const allow = async (values: object) => {
    const { error } = await owner.db
      .from("profile_visibility")
      .upsert({ user_id: owner.id, ...values });
    expect(error).toBeNull();
  };
  await allow({ show_work: true });
  expect(await indexed(owner.id)).toBe(0);
  await allow({ in_search: true });
  expect(await indexed(owner.id)).toBe(1);
  await makePublic(owner, false);
  expect(await indexed(owner.id)).toBe(0);
  expect(await shown(owner.id)).toBeNull();
});

test("others neither read nor change it, moderators take it down", async () => {
  const [owner, stranger, admin] = await Promise.all([
    member("Traveller"),
    member("Stranger"),
    member("Admin"),
  ]);
  makeAdmin(admin.id);
  await makePublic(owner);
  const id = await add(owner, "skills", "Ship captain");
  const visible = await owner.db
    .from("profile_visibility")
    .upsert({ user_id: owner.id, show_skills: true });
  expect(visible.error).toBeNull();

  const table = () => stranger.db.from("member_experiences");
  expect(await must(table().select("id").eq("id", id))).toEqual([]);
  await table().update({ title: "Pirate" }).eq("id", id);
  await table().delete().eq("id", id);
  const forged = await table().insert({
    member_id: owner.id,
    section: "work",
    title: "Written by somebody else",
  });
  expect(forged.error?.code).toBe("42501");
  const visibility = await stranger.db
    .from("profile_visibility")
    .upsert({ user_id: owner.id, show_travel: true });
  expect(visibility.error?.code).toBe("42501");
  expect((await shown(owner.id)).entries).toHaveLength(1);

  const report = await stranger.db.rpc("create_report", {
    p_type: "experience",
    p_id: id,
    p_reason: "fake",
  });
  expect(report.error).toBeNull();
  const [open] = await must(
    admin.db.from("reports").select("id, updated_at").eq("target_id", id)
  );
  const decided = await admin.db.rpc("decide_report", {
    p_report: open.id,
    p_seen: open.updated_at,
    p_status: "resolved",
    p_note: "Not true",
    p_take_down: true,
  });
  expect(decided.error).toBeNull();
  expect((await shown(owner.id)).entries).toEqual([]);
  // The owner cannot bring it back.
  const back = await owner.db
    .from("member_experiences")
    .update({ hidden_at: null })
    .eq("id", id);
  expect(back.error?.code).toBe("42501");
});
