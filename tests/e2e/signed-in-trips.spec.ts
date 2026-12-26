import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import {
  anonymous,
  done,
  expectClean,
  expectOnlyErrors,
  makeAdmin,
  type Member,
  member,
  must,
  openPage,
  signIn,
} from "./signed-in-helpers";

/* A trip planned by several people, links that end, and what stays private. */

const plan = async (owner: Member, values: object = {}) =>
  (
    await must(
      owner.db
        .from("travel_plans")
        .insert({
          owner_id: owner.id,
          title: `Trip ${randomUUID().slice(0, 8)}`,
          ...values,
        })
        .select("id")
        .single()
    )
  ).id as string;

const addStop = (who: Member, p_plan: string, p_title: string, more = {}) =>
  who.db.rpc("save_plan_stop", {
    p_plan,
    p_id: randomUUID(),
    p_version: null,
    p_title,
    ...more,
  });

const stopsOf = async (who: Member, id: string) =>
  must(
    who.db
      .from("travel_plan_stops")
      .select("id, title, version")
      .eq("plan_id", id)
      .order("position")
  );

const openForm = (page: Page) =>
  page.locator("form").filter({ hasText: "Currency" });

test("two people edit a trip at once and nobody loses work", async ({
  browser,
}) => {
  const [owner, friend] = await Promise.all([
    member("Owner"),
    member("Friend"),
  ]);
  const id = await plan(owner, {
    participant_ids: [friend.id],
    itinerary: [{ id: "a", title: "Ferry", date: "2027-02-01" }],
  });
  const [ownerPage, friendPage] = await Promise.all([
    signIn(browser, owner),
    signIn(browser, friend),
  ]);
  await Promise.all(
    [ownerPage, friendPage].map((page) => page.goto(`/travel/${id}`))
  );

  // A viewer reads; the owner lets them edit.
  await expect(friendPage.getByTestId("plan-stop")).toContainText("Ferry");
  await expect(
    friendPage.getByRole("button", { name: "Add a stop" })
  ).toHaveCount(0);
  await expect(friendPage.getByText("Emergency contact")).toHaveCount(0);
  await ownerPage.getByLabel("Role").first().selectOption("editor");
  await expect(ownerPage.getByTestId("plan-history")).toContainText(
    "Role changed"
  );
  await friendPage.reload();

  // Both open the same stop; the second to save is told and decides.
  for (const page of [ownerPage, friendPage]) {
    await page.getByRole("button", { name: "Edit: Ferry" }).click();
  }
  const theirs = openForm(friendPage);
  await theirs.getByLabel("Activity").fill("Night ferry");
  await theirs.getByLabel("Estimated cost").fill("40");
  await theirs.getByLabel("Currency").selectOption("NZD");
  await theirs.getByRole("button", { name: "Save" }).click();
  await expect(friendPage.getByTestId("plan-total")).toContainText("40");
  const mine = openForm(ownerPage);
  await mine.getByLabel("Activity").fill("Morning ferry");
  await mine.getByRole("button", { name: "Save" }).click();
  await expect(mine.getByRole("alert")).toContainText("Night ferry");
  await expect(mine.getByLabel("Activity")).toHaveValue("Morning ferry");
  expect(await stopsOf(owner, id)).toMatchObject([{ title: "Night ferry" }]);
  expect(await problems(ownerPage)).toEqual([]);
  await mine.getByRole("button", { name: "Save" }).click();
  await expect(ownerPage.getByTestId("plan-stop")).toContainText(
    "Morning ferry"
  );

  // Two versions of the plan itself: the older one does not win.
  await done(
    owner.db.from("travel_plans").update({ notes: "New" }).eq("id", id)
  );
  await ownerPage.locator('input[name="title"]').fill("Old tab");
  await ownerPage
    .locator("form")
    .filter({ hasText: "Visibility" })
    .getByRole("button", { name: "Save" })
    .click();
  await expect(ownerPage.getByText("nothing was saved")).toBeVisible();

  // Off the plan is off the plan.
  await done(
    owner.db.rpc("set_plan_member", {
      p_plan: id,
      p_user: friend.id,
      p_role: null,
    })
  );
  await friendPage.reload();
  await expect(friendPage.getByText("Plan not found.")).toBeVisible();
  expect(await stopsOf(friend, id)).toEqual([]);
  expect((await addStop(friend, id, "Late")).error?.code).toBe("42501");
  // The stop somebody else had changed in the meantime.
  expectOnlyErrors(ownerPage, ["409 POST /rest/v1/rpc/save_plan_stop"]);
  expectClean(friendPage);
});

test("roles are kept by the database", async () => {
  const [owner, editor, viewer, stranger] = await Promise.all(
    ["Owner", "Editor", "Viewer", "Stranger"].map((name) => member(name))
  );
  const id = await plan(owner);
  for (const [who, p_role] of [
    [editor, "editor"],
    [viewer, "viewer"],
  ] as const) {
    await done(
      owner.db.rpc("set_plan_member", { p_plan: id, p_user: who.id, p_role })
    );
  }
  await done(addStop(editor, id, "Hike"));
  const [stop] = await stopsOf(viewer, id);
  expect(stop.title).toBe("Hike");
  await done(
    owner.db
      .from("trip_contacts")
      .insert({ plan_id: id, name: "Mum", phone: "+420 123 456" })
  );

  for (const who of [viewer, stranger]) {
    const tries = await Promise.all([
      addStop(who, id, "x"),
      who.db.rpc("delete_plan_stop", { p_id: stop.id, p_version: 1 }),
      who.db.rpc("move_plan_stop", { p_id: stop.id, p_up: true }),
    ]);
    expect(tries.map(({ error }) => error?.code)).toEqual(
      tries.map(() => "42501")
    );
  }
  for (const who of [editor, viewer, stranger]) {
    const tries = await Promise.all([
      who.db.rpc("set_plan_member", {
        p_plan: id,
        p_user: who.id,
        p_role: "editor",
      }),
      who.db.rpc("create_plan_link", {
        p_plan: id,
        p_kind: "share",
        p_days: 7,
      }),
      who.db
        .from("trip_contacts")
        .insert({ plan_id: id, name: "Me", phone: "123" }),
      who.db
        .from("travel_plan_members")
        .insert({ plan_id: id, user_id: who.id } as never),
      who.db.from("travel_plan_links").select("token_hash"),
    ]);
    expect(tries.map(({ error }) => error?.code)).toEqual(
      tries.map(() => "42501")
    );
    expect(await must(who.db.from("trip_contacts").select("name"))).toEqual([]);
  }
  for (const table of [
    "travel_plans",
    "travel_plan_stops",
    "travel_plan_members",
    "travel_plan_changes",
  ] as const) {
    expect(await must(stranger.db.from(table).select("*"))).toEqual([]);
  }

  // Public shows the stops; people, history and the contact stay inside.
  await done(
    owner.db.from("travel_plans").update({ visibility: "PUBLIC" }).eq("id", id)
  );
  const guest = anonymous();
  expect(
    await must(guest.from("travel_plan_stops").select("title").eq("plan_id", id))
  ).toEqual([{ title: "Hike" }]);
  expect(
    await must(guest.from("travel_plans").select("participant_ids").eq("id", id))
  ).toEqual([{ participant_ids: [] }]);
  for (const table of [
    "travel_plan_members",
    "travel_plan_changes",
    "travel_plan_links",
    "trip_contacts",
  ] as const) {
    expect((await guest.from(table).select("plan_id")).error?.code).toBe(
      "42501"
    );
  }

  await done(owner.db.from("travel_plans").delete().eq("id", id));
  expect(await must(owner.db.from("trip_contacts").select("name"))).toEqual([]);
  expect(await stopsOf(owner, id)).toEqual([]);
});

test("links let people read or join until they end", async ({ browser }) => {
  const [owner, friend] = await Promise.all([
    member("Owner"),
    member("Friend"),
  ]);
  const id = await plan(owner, { notes: "Back on Friday" });
  await done(
    addStop(owner, id, "Hut", { p_cost: 77, p_currency: "NZD", p_note: "Bed" })
  );
  const [page, friendPage, guest] = await Promise.all([
    signIn(browser, owner),
    signIn(browser, friend),
    openPage(browser),
  ]);
  await page.goto(`/travel/${id}`);
  const link = page.getByTestId("new-link");
  await page.getByRole("button", { name: "Create a link" }).click();
  const share = await link.inputValue();
  expect(share).toMatch(/\/trip#[0-9a-f]{64}$/);

  await guest.goto(share);
  await expect(guest.getByTestId("shared-stop")).toContainText("Hut");
  await expect(guest.getByText("Back on Friday")).toBeVisible();
  await expect(guest.getByTestId("shared-stop")).not.toContainText(/77|NZD/);
  await expect(guest.getByText("never calls for help")).toBeVisible();
  await expect(guest.locator('meta[name="robots"]').last()).toHaveAttribute(
    "content",
    /noindex/
  );
  expect(await problems(guest)).toEqual([]);

  await page.getByRole("button", { name: "End this link" }).click();
  await expect(page.getByTestId("plan-link")).toHaveCount(0);
  await guest.reload();
  await expect(guest.getByText("has ended or is not valid")).toBeVisible();

  await page.getByLabel("What for").selectOption("invite");
  await page.getByRole("button", { name: "Create a link" }).click();
  await expect(link).toHaveValue(/\/trip\/join#/);
  const invite = await link.inputValue();
  // An invitation does not read and somebody without an account cannot join.
  const secret = invite.split("#")[1];
  expect(
    (await anonymous().rpc("shared_trip", { p_secret: secret })).data
  ).toBeNull();
  await friendPage.goto(invite);
  await friendPage.getByRole("button", { name: "Join the plan" }).click();
  await expect(friendPage).toHaveURL(new RegExp(`/travel/${id}$`));
  await expect(friendPage.getByTestId("plan-stop")).toContainText("Hut");

  // They leave; with the invitation ended there is no way back.
  await friendPage.getByRole("button", { name: "Leave this plan" }).click();
  await friendPage
    .getByRole("dialog")
    .getByRole("button", { name: "Leave this plan" })
    .click();
  await expect(friendPage).toHaveURL(/\/travel$/);
  await page.getByRole("button", { name: "End this link" }).click();
  await expect(page.getByTestId("plan-link")).toHaveCount(0);
  expect(
    (await friend.db.rpc("accept_plan_invite", { p_secret: secret })).error
      ?.code
  ).toBe("P0002");

  // The emergency contact comes and goes.
  await page.getByLabel("Name", { exact: true }).fill("Mum");
  await page.getByLabel("Phone").fill("+420 123 456");
  const contact = page.locator("form").filter({ hasText: "Phone" });
  await contact.getByRole("button", { name: "Save" }).click();
  await contact.getByRole("button", { name: "Delete" }).click();
  await expect(contact.getByLabel("Phone")).toHaveValue("");
  expect(await must(owner.db.from("trip_contacts").select("name"))).toEqual([]);
  expectClean(page, friendPage, guest);
});

test("a link shows nothing once the trip or its owner is gone", async () => {
  const [owner, blocked, leaving, friend, moderator] = await Promise.all(
    ["Owner", "Blocked", "Leaving", "Friend", "Moderator"].map((name) =>
      member(name)
    )
  );
  makeAdmin(moderator.id);
  const linkTo = async (who: Member, p_plan: string, p_kind = "share") =>
    (await must(
      who.db.rpc("create_plan_link", { p_plan, p_kind, p_days: 7 })
    )) as string;
  const guest = anonymous();
  const read = async (p_secret: string) => {
    const { data, error } = await guest.rpc("shared_trip", { p_secret });
    expect(error).toBeNull();
    return data;
  };

  const [hidden, ofBlocked, ofLeaving] = await Promise.all(
    // A moderator can hide only what is public.
    [owner, blocked, leaving].map((who) => plan(who, { visibility: "PUBLIC" }))
  );
  const [first, second, third] = await Promise.all([
    linkTo(owner, hidden),
    linkTo(blocked, ofBlocked),
    linkTo(leaving, ofLeaving),
  ]);
  for (const secret of [first, second, third]) {
    expect(await read(secret)).not.toBeNull();
  }

  // Hidden by a moderator, and back.
  const item = { p_type: "plan", p_id: hidden };
  await done(moderator.db.rpc("admin_hide", { ...item, p_reason: "test" }));
  expect(await read(first)).toBeNull();
  await done(moderator.db.rpc("admin_restore", item));
  expect(await read(first)).not.toBeNull();

  await done(
    moderator.db.rpc("admin_block_member", {
      p_member: blocked.id,
      p_reason: "test",
    })
  );
  expect(await read(second)).toBeNull();

  await done(leaving.db.rpc("delete_my_account"));
  expect(await read(third)).toBeNull();

  // Ended by the owner: the address itself stops, not only the list in the app.
  const [{ id: link }] = await must(
    owner.db.from("travel_plan_links").select("id").eq("plan_id", hidden)
  );
  await done(owner.db.rpc("revoke_plan_link", { p_id: link }));
  expect(await read(first)).toBeNull();

  // A link to read does not let anybody join.
  const share = await linkTo(owner, hidden);
  expect(
    (await friend.db.rpc("accept_plan_invite", { p_secret: share })).error?.code
  ).toBe("P0002");
});

test("a budget and rides are for the people on the plan and links the owner chose", async ({
  browser,
}) => {
  const [owner, friend, driver, stranger] = await Promise.all(
    ["Owner", "Friend", "Driver", "Stranger"].map((name) => member(name))
  );
  const id = await plan(owner, { participant_ids: [friend.id] });
  const town = `Town ${randomUUID().slice(0, 8)}`;
  const ride = (
    await must(
      driver.db
        .from("rides")
        .insert({
          driver_id: driver.id,
          from_town: "Picton",
          to_town: town,
          country_code: "NZ",
          departure_date: new Date(Date.now() + 9 * 86_400_000)
            .toISOString()
            .slice(0, 10),
          departure_time: "09:00",
          seats: 3,
          contribution: 12,
          currency: "NZD",
          note: "Behind the church",
        })
        .select("id")
        .single()
    )
  ).id as string;
  const share = (await must(
    owner.db.rpc("create_plan_link", { p_plan: id, p_kind: "share", p_days: 7 })
  )) as string;

  const [page, friendPage, guest] = await Promise.all([
    signIn(browser, owner),
    signIn(browser, friend),
    openPage(browser),
  ]);
  await page.goto(`/travel/${id}`);
  await page.getByRole("button", { name: "Write a budget" }).click();
  const form = page.getByTestId("budget-form");
  await form.getByLabel("Total for everybody").fill("2400");
  await form.getByLabel("How you settle").fill("Account 123");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("trip-budget")).toContainText("2,400");

  await page.getByRole("button", { name: "Add a ride" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("To", { exact: true }).fill(town);
  await dialog.getByRole("button", { name: "Search" }).click();
  await dialog.getByRole("button", { name: `Add: Picton → ${town}` }).click();
  await expect(dialog.getByText("On the plan")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("plan-ride")).toContainText(town);

  await friendPage.goto(`/travel/${id}`);
  await expect(friendPage.getByTestId("trip-budget")).toContainText(
    "Account 123"
  );
  await expect(friendPage.getByTestId("plan-ride")).toContainText("3 seats");

  // Nobody else reads or changes them.
  const budget = {
    p_plan: id,
    p_seen: null,
    p_currency: "EUR",
    p_split: "equal",
    p_total: 1,
  };
  const attach = { p_plan: id, p_ride: ride, p_in_links: true };
  for (const { db } of [friend, driver, stranger, { db: anonymous() }]) {
    expect((await db.rpc("save_plan_budget", budget)).error?.code).toBe(
      "42501"
    );
    expect((await db.rpc("set_plan_ride", attach)).error?.code).toBe("42501");
  }
  for (const { db } of [driver, stranger]) {
    expect(await must(db.from("travel_plan_budgets").select("*"))).toEqual([]);
    expect(await must(db.from("travel_plan_rides").select("*"))).toEqual([]);
  }

  // A link shows them after the owner says so.
  await guest.goto(`/trip#${share}`);
  await expect(guest.getByText("Shared by")).toBeVisible();
  await expect(guest.getByTestId("trip-budget")).toHaveCount(0);
  await expect(guest.getByTestId("shared-rides")).toHaveCount(0);
  await page.getByTestId("plan-ride").getByRole("switch").click();
  await expect(
    page.getByTestId("plan-ride").getByRole("switch")
  ).toBeChecked();
  await page.getByRole("button", { name: "Edit: Trip budget" }).click();
  await form.getByLabel("Show the budget in links to read").click();
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  await guest.reload();
  await expect(guest.getByTestId("trip-budget")).toContainText("2,400");
  await expect(guest.getByTestId("shared-rides")).toContainText(town);
  await expect(guest.locator("main")).not.toContainText(
    /Account 123|Behind the church|Driver/
  );

  // The driver cancels: members see that, a link no longer shows the ride.
  await done(
    driver.db
      .from("rides")
      .update({ cancelled_at: new Date().toISOString() })
      .eq("id", ride)
  );
  await friendPage.reload();
  await expect(friendPage.getByTestId("plan-ride")).toContainText("Cancelled");
  await guest.reload();
  await expect(guest.getByTestId("trip-budget")).toBeVisible();
  await expect(guest.getByTestId("shared-rides")).toHaveCount(0);
  expectClean(page, friendPage, guest);
});
