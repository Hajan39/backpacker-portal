import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import {
  anonymous,
  ask,
  expectClean,
  type Member,
  member,
  must,
  newListing,
  newMember,
  openPage,
  signIn,
  signInOn,
} from "./signed-in-helpers";

const tent = (who: Member, title: string) =>
  newListing(who, { title, category: "camping_gear", price: 80 });

const creditsOf = async (who: Member) =>
  (
    await must(
      who.db.from("promotion_credits").select("id, days, reason").order("days")
    )
  ).map(({ days, reason }) => `${reason} ${days}`);

const code = async (call: PromiseLike<{ error: { code: string } | null }>) =>
  (await call).error?.code;

/** Does what counts, eight days ago. */
const takePart = async (who: Member) => {
  const advert = await tent(who, "Friend's tent");
  ask(
    `update listings set photos = '{tent.jpg}', created_at = now() - interval '8 days' where id = '${advert}'`
  );
  return advert;
};

test("an invitation rewards both, and the friend's link does it all", async ({
  browser,
}) => {
  const petra = await member("Petra Nova");
  const friend = await newMember("Friend");

  // A guest learns who invites them and what it brings, also when signing up.
  const page = await openPage(browser);
  await page.goto(`/?ref=${petra.id}`);
  const welcome = page.getByTestId("invite-welcome");
  await expect(welcome.first()).toContainText("Petra invites you");
  await page.locator('header [data-auth="register"]').click();
  await expect(
    page.getByRole("dialog").getByTestId("invite-welcome")
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await signInOn(page, friend);
  await expect
    .poll(() =>
      ask(
        `select count(*) from referrals where referred_user_id = '${friend.id}'`
      )
    )
    .toBe("1");

  // Nothing for anybody until the friend took part for a week.
  ask("select settle_invites()");
  expect(await creditsOf(friend)).toEqual([]);
  expect(await creditsOf(petra)).toEqual([]);
  const advert = await takePart(friend);
  ask("select settle_invites()");
  ask("select settle_invites()");
  expect(await creditsOf(petra)).toEqual(["friend 7"]);
  expect(await creditsOf(friend)).toEqual(["invited 3"]);

  // The friend uses the three days.
  await page.goto("/me/invite");
  await expect(page.getByTestId("credit")).toContainText("3 days");
  await page.getByRole("link", { name: "Choose an advert" }).click();
  await page.getByRole("link", { name: "Promote" }).click();
  expect(await problems(page)).toEqual([]);
  await page.getByRole("button", { name: "Promote for free for 3 days" }).click();
  await expect(page.getByText("Promoted until")).toBeVisible();
  // The page of the advert: the places in the list are shared with others.
  await page.goto(`/marketplace/listings/${advert}`);
  await expect(page.getByText("TOP · Promoted").first()).toBeVisible();
  expect(
    await must(
      anonymous()
        .from("listing_promotions")
        .select("listing_id")
        .eq("listing_id", advert)
    )
  ).toHaveLength(1);

  // The inviter sees what came of it and was told.
  const petraPage = await signIn(browser, petra);
  await petraPage.goto("/me/invite");
  await expect(petraPage.getByTestId("credit")).toContainText("7 days");
  await expect(petraPage.getByText("Scout")).toBeVisible();
  await petraPage.goto("/me/notifications");
  await expect(
    petraPage.getByText("You have 7 days of free promotion.").first()
  ).toBeVisible();
  expectClean(page, petraPage);
});

test("the invitation survives confirming the e-mail elsewhere", async () => {
  const inviter = await member("Inviter");
  const friend = await member("Friend");
  ask(
    `update auth.users set raw_user_meta_data = raw_user_meta_data || '{"invited_by":"${inviter.id}"}' where id = '${friend.id}'`
  );
  expect(await must(friend.db.rpc("accept_invite", {}))).toBe(true);
  await takePart(friend);
  ask("select settle_invites()");
  expect(await creditsOf(friend)).toEqual(["invited 3"]);
});

test("nobody can reward themselves or use what is not theirs", async () => {
  const [inviter, friend, old] = await Promise.all(
    ["Inviter", "Friend", "Old"].map(member)
  );
  ask(
    `update auth.users set created_at = now() - interval '30 days' where id = '${old.id}'`
  );
  const accept = (who: Member, from: string) =>
    must(who.db.rpc("accept_invite", { p_code: from }));
  expect(await accept(old, inviter.id)).toBe(false);
  expect(await accept(friend, friend.id)).toBe(false);
  expect(await accept(friend, inviter.id)).toBe(true);
  expect(await accept(friend, old.id)).toBe(false);
  expect(await accept(inviter, friend.id)).toBe(false);

  // Only the server writes invitations and rewards.
  expect(
    await code(
      old.db
        .from("referrals")
        .insert({ referrer_id: inviter.id, referred_user_id: old.id })
    )
  ).toBe("42501");
  expect(
    await code(
      old.db
        .from("promotion_credits")
        .insert({ member_id: old.id, days: 90, reason: "friend" })
    )
  ).toBe("42501");
  expect(await code(old.db.rpc("settle_invites"))).toBe("42501");

  await takePart(friend);
  ask("select settle_invites()");
  const [credit] = await must(friend.db.from("promotion_credits").select("id"));
  expect(await must(old.db.from("promotion_credits").select("id"))).toEqual([]);
  const [mine, foreign] = await Promise.all([
    tent(friend, "Mine"),
    tent(old, "Foreign"),
  ]);
  const use = (who: Member, listing: string) =>
    code(
      who.db.rpc("use_promotion_credit", {
        p_credit: credit.id,
        p_listing: listing,
      })
    );
  expect(await use(old, foreign)).toBe("23514");
  expect(await use(friend, foreign)).toBe("42501");
  // A blocked account keeps its reward and cannot use it.
  ask(
    `insert into account_blocks (user_id, reason) values ('${friend.id}', 'spam')`
  );
  expect(await use(friend, mine)).toBe("42501");
  ask(`delete from account_blocks where user_id = '${friend.id}'`);
  // Two clicks at once use it once.
  const both = await Promise.all([use(friend, mine), use(friend, mine)]);
  expect(both.filter((answer) => answer === undefined)).toHaveLength(1);
  expect(await use(friend, mine)).toBe("23514");
});
