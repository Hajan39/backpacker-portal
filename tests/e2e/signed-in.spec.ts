import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.VITE_SUPABASE_URL ?? "";
const KEY = process.env.VITE_SUPABASE_ANON_KEY ?? "";

type Member = {
  id: string;
  email: string;
  password: string;
  /** Same rights as the member has in the app: anon key + their session. */
  db: SupabaseClient;
};

/** Every error the page itself reports; a flow that "works" must be clean. */
const pageErrors = new WeakMap<Page, string[]>();

async function newMember(name: string): Promise<Member> {
  const email = `member-${randomUUID()}@example.test`;
  const password = randomUUID();
  const db = createClient(URL, KEY, { auth: { persistSession: false } });
  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } },
  });
  if (error || !data.user) {
    throw error ?? new Error("sign-up returned no user");
  }
  return { id: data.user.id, email, password, db };
}

async function openPage(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  const errors: string[] = [];
  pageErrors.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    // 406 is PostgREST's "no such row" for .single(), which the app handles.
    if (
      response.url().startsWith(URL) &&
      response.status() >= 400 &&
      response.status() !== 406
    ) {
      const { pathname, search } = new globalThis.URL(response.url());
      errors.push(
        `${response.status()} ${response.request().method()} ${pathname}${search}`
      );
    }
  });
  // Nothing leaves the machine: no maps, fonts or analytics from outside.
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort()
  );
  await page.addLocatorHandler(
    page.getByRole("button", { name: "Essential Only" }),
    (button) => button.click()
  );
  return page;
}

async function signIn(browser: Browser, member: Member): Promise<Page> {
  const page = await openPage(browser);
  await page.goto("/");
  await page.locator('header [data-auth="login"]').click();
  await page.getByLabel(/email/i).first().fill(member.email);
  await page.locator('input[type="password"]').fill(member.password);
  await page.getByTestId("login-submit").click();
  await expect(page.locator('header [data-auth="login"]')).toHaveCount(0);
  // The profile row is created on the first sign-in.
  await expect
    .poll(async () => (await member.db.rpc("get_my_profile")).data?.length ?? 0)
    .toBeGreaterThan(0);
  return page;
}

function expectClean(...pages: Page[]) {
  for (const page of pages) {
    expect(pageErrors.get(page)).toEqual([]);
  }
}

/** The server refuses to sign out an account that no longer exists. */
function expectOnlyGoneAccount(page: Page) {
  expect(pageErrors.get(page)).toEqual([
    "403 POST /auth/v1/logout?scope=local",
  ]);
}

async function must<T>(
  query: PromiseLike<{ data: T; error: { message: string } | null }>
): Promise<NonNullable<T>> {
  const { data, error } = await query;
  if (error || !data) {
    throw new Error(error?.message ?? "no data");
  }
  return data as NonNullable<T>;
}

test("registers from the site and signs in", async ({ browser }) => {
  const page = await openPage(browser);
  const email = `new-${randomUUID()}@example.test`;
  const password = randomUUID();
  await page.goto("/");
  await page.locator('header [data-auth="register"]').first().click();
  const form = page.getByTestId("register-form");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(password);
  await form.locator('input[name="confirmPassword"]').fill(password);
  await page.getByTestId("register-submit").click();
  await expect(page.locator('header [data-auth="login"]')).toHaveCount(0);

  await page.goto("/me/profile");
  await expect(page.locator('input[name="displayName"]')).toBeVisible();
  expectClean(page);
});

test("edits the profile", async ({ browser }) => {
  const member = await newMember("Alex");
  const page = await signIn(browser, member);
  await page.goto("/me/profile");
  await page.locator('input[name="displayName"]').fill("Alex Traveller");
  await page.locator('main form button[type="submit"]').click();
  await expect
    .poll(async () => {
      const { data } = await member.db.rpc("get_my_profile");
      return data?.[0]?.display_name;
    })
    .toBe("Alex Traveller");
  expectClean(page);
});

test("posts a job, another member saves it, applies and writes", async ({
  browser,
}) => {
  const [employer, worker] = await Promise.all([
    newMember("Employer"),
    newMember("Worker"),
  ]);
  const [employerPage, workerPage] = await Promise.all([
    signIn(browser, employer),
    signIn(browser, worker),
  ]);
  const title = `Orchard hand ${randomUUID().slice(0, 8)}`;

  await employerPage.goto("/me/jobs/create");
  await employerPage.locator('input[name="title"]').fill(title);
  await employerPage.locator('input[name="company"]').fill("Hill Orchard");
  await employerPage.locator('input[name="location"]').fill("Nelson");
  await employerPage
    .locator('textarea[name="description"]')
    .fill("Picking apples and packing them. Six weeks from February.");
  const selects = employerPage.locator('main form button[role="combobox"]');
  for (let i = 0; i < (await selects.count()); i++) {
    await selects.nth(i).click();
    await employerPage.getByRole("option").first().click();
  }
  await employerPage.locator('main form button[type="submit"]').click();
  await expect(employerPage).toHaveURL(/\/me\/jobs$/);
  await expect(employerPage.getByText(title).first()).toBeVisible();

  const [job] = await must(
    employer.db.from("jobs").select("id").eq("title", title)
  );
  // An expired ad takes no applications until its author extends it.
  await must(
    employer.db
      .from("jobs")
      .update({ valid_until: "2026-01-31" })
      .eq("id", job.id)
      .select("id")
  );
  await workerPage.goto(`/marketplace/jobs/${job.id}`);
  await expect(
    workerPage
      .getByText("This job is no longer open.")
      .filter({ visible: true })
      .first()
  ).toBeVisible();
  await employerPage.reload();
  await employerPage.getByRole("button", { name: "Extend by 60 days" }).click();
  await expect(employerPage.getByText(/^Shown until/)).toBeVisible();

  await workerPage.goto(`/marketplace/jobs/${job.id}`);
  await expect(
    workerPage.getByRole("heading", { level: 1, name: title })
  ).toBeVisible();

  await workerPage
    .getByRole("button", { name: "Add to favorites" })
    .first()
    .click();
  await expect
    .poll(async () => {
      const { data } = await worker.db.from("user_favorites").select("item_id");
      return data?.map((row) => row.item_id);
    })
    .toEqual([job.id]);

  await workerPage.getByRole("button", { name: "Apply Now" }).first().click();
  await workerPage.locator("#cover-letter").fill("I picked cherries last year.");
  await workerPage.getByRole("button", { name: "Submit Application" }).click();
  await expect(workerPage.getByRole("dialog")).toHaveCount(0);
  const seen = await must(
    employer.db.from("applications").select("applicant_id").eq("job_id", job.id)
  );
  expect(seen).toEqual([{ applicant_id: worker.id }]);

  await workerPage
    .getByRole("button", { name: "Message Author" })
    .first()
    .click();
  await expect(workerPage).toHaveURL(/\/me\/messages/);
  await workerPage.getByLabel("Type a message").fill("When does it start?");
  await workerPage.getByRole("button", { name: "Send", exact: true }).click();
  await expect(
    workerPage.getByText("When does it start?").first()
  ).toBeVisible();

  const [conversation] = await must(
    employer.db.from("conversations").select("id")
  );
  await employerPage.goto(`/me/messages?convId=${conversation.id}`);
  await expect(
    employerPage.getByText("When does it start?").first()
  ).toBeVisible();
  await employerPage.getByLabel("Type a message").fill("On 1 February.");
  await employerPage.getByRole("button", { name: "Send", exact: true }).click();
  await expect
    .poll(
      async () => (await worker.db.from("messages").select("id")).data?.length
    )
    .toBe(2);

  // Blocking ends the conversation for both, and only one of them knows.
  await employerPage.getByRole("button", { name: "Block", exact: true }).click();
  await employerPage
    .getByRole("dialog")
    .getByRole("button", { name: "Block", exact: true })
    .click();
  await expect(employerPage.getByText(/^You blocked this member/)).toBeVisible();
  const write = (member: Member, text: string) =>
    member.db
      .from("messages")
      .insert({ conversation_id: conversation.id, sender_id: member.id, text });
  expect((await write(worker, "Still there?")).error?.code).toBe("42501");
  expect((await write(employer, "Yes")).error?.code).toBe("42501");
  expect((await worker.db.from("member_blocks").select("*")).data).toEqual([]);
  await employerPage.goto("/me/settings");
  await expect(employerPage.getByText("Blocked members")).toBeVisible();
  await employerPage.getByRole("button", { name: "Unblock" }).click();
  await expect(employerPage.getByText("Blocked members")).toHaveCount(0);
  expect((await write(worker, "Still there?")).error).toBeNull();

  // Removing the ad keeps the application, and its author learns about it.
  expect(
    (await employer.db.from("jobs").delete().eq("id", job.id)).error?.code
  ).toBe("42501");
  await employerPage.goto("/me/jobs");
  await pressAndConfirm(employerPage, "Delete");
  await expect(employerPage.getByText(title)).toHaveCount(0);
  const told = await must(
    worker.db
      .from("member_notifications")
      .select("params")
      .eq("kind", "job_closed")
  );
  expect(told).toEqual([{ params: { title } }]);
  await workerPage.goto("/me/applications");
  await expect(workerPage.getByText(title).first()).toBeVisible();
  // Nobody can put it back or apply for it.
  expect(
    (
      await employer.db
        .from("jobs")
        .update({ valid_until: "2027-12-31" })
        .eq("id", job.id)
    ).error?.code
  ).toBe("42501");

  // Someone outside the conversation reads nothing.
  const stranger = await newMember("Stranger");
  expect((await stranger.db.from("messages").select("id")).data).toEqual([]);
  expect((await stranger.db.from("applications").select("id")).data).toEqual(
    []
  );
  expectClean(employerPage, workerPage);
});

/** A listing on sale, created the way the app does it. */
async function newListing(
  seller: Member,
  values: { title: string; category: string; price: number }
): Promise<string> {
  const listing = await must(
    seller.db
      .from("listings")
      .insert({
        owner_id: seller.id,
        title: values.title,
        description: "Used for one summer, no damage.",
        category: values.category,
        condition: "good",
        photos: [],
        status: "for_sale",
      })
      .select("id")
      .single()
  );
  await must(
    seller.db
      .from("listing_sales")
      .insert({ listing_id: listing.id, price: values.price, currency: "EUR" })
      .select("id")
  );
  return listing.id;
}

async function makeOffer(page: Page, listingId: string, price: string) {
  await page.goto(`/marketplace/listings/${listingId}`);
  await page.getByRole("button", { name: /make (an )?offer/i }).click();
  await page.locator("#offered-price").fill(price);
  await page.getByRole("button", { name: "Submit Offer" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

/** Press a button and the button of the same name in the confirmation. */
async function pressAndConfirm(page: Page, name: string | RegExp) {
  await page.getByRole("button", { name }).first().click();
  await page.getByRole("dialog").getByRole("button", { name }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

async function ownerOf(member: Member, listingId: string) {
  const { data } = await member.db
    .from("listings")
    .select("owner_id")
    .eq("id", listingId)
    .maybeSingle();
  return data?.owner_id;
}

test("sells an item: offer, acceptance, both confirmations, new owner", async ({
  browser,
}) => {
  const [seller, buyer] = await Promise.all([
    newMember("Seller"),
    newMember("Buyer"),
  ]);
  const [sellerPage, buyerPage] = await Promise.all([
    signIn(browser, seller),
    signIn(browser, buyer),
  ]);
  const listing = await newListing(seller, {
    title: "Two-person tent",
    category: "camping",
    price: 100,
  });
  await makeOffer(buyerPage, listing, "90");

  // The bell tells the seller and leads to the offer.
  const bell = sellerPage.getByRole("button", { name: "Notifications (1)" });
  await expect(bell).toBeVisible({ timeout: 15_000 });
  await bell.click();
  await sellerPage
    .getByRole("button", { name: /New offer for Two-person tent: €90/ })
    .click();
  await expect(sellerPage).toHaveURL(new RegExp(`/me/listings/${listing}$`));
  await expect(
    sellerPage.getByRole("button", { name: "Notifications", exact: true })
  ).toBeVisible();

  // No reload on either side: the pages follow what the other one does.
  await pressAndConfirm(sellerPage, "Accept Offer");
  await pressAndConfirm(sellerPage, "Confirm Delivery");
  await expect(
    buyerPage.getByRole("button", { name: "Confirm Receipt" })
  ).toBeVisible({ timeout: 15_000 });
  await pressAndConfirm(buyerPage, "Confirm Receipt");

  await expect.poll(() => ownerOf(buyer, listing)).toBe(buyer.id);

  // Both sides are asked how it went; others see the answer.
  await expect(buyerPage.getByText("How did it go with Seller?")).toBeVisible();
  await buyerPage.getByRole("button", { name: "5 out of 5 stars" }).click();
  await buyerPage.getByLabel("Comment (optional)").fill("Quick and friendly");
  await buyerPage.getByRole("button", { name: "Send rating" }).click();
  await expect(buyerPage.getByText("How did it go with Seller?")).toHaveCount(
    0
  );
  await buyerPage.goto(`/users/${seller.id}`);
  await expect(buyerPage.getByText("Quick and friendly")).toBeVisible();
  await sellerPage.goto("/me/listings");
  await expect(sellerPage.getByText("How did it go with Buyer?")).toBeVisible();

  // Without a deal there is nothing to rate.
  const { error } = await seller.db.from("reviews").insert({
    reviewer_id: seller.id,
    reviewed_id: buyer.id,
    rating: 1,
    context_type: "OTHER",
  });
  expect(error?.message).toContain("made a deal with");
  expectClean(sellerPage, buyerPage);
});

test("shares a travel plan with another member", async ({ browser }) => {
  const friendName = `Friend ${randomUUID().slice(0, 8)}`;
  const [owner, friend] = await Promise.all([
    newMember("Planner"),
    newMember(friendName),
  ]);
  const [ownerPage, friendPage] = await Promise.all([
    signIn(browser, owner),
    signIn(browser, friend),
  ]);
  await ownerPage.goto("/me/travel/create");
  await ownerPage.locator('input[name="title"]').fill("Iceland in June");
  // The route can be corrected while it is being written.
  const destination = ownerPage.getByPlaceholder("Add destination...");
  for (const place of ["Reykjavik", "Akureyri"]) {
    await destination.fill(place);
    await destination.press("Enter");
  }
  await ownerPage.getByRole("button", { name: "Remove Reykjavik" }).click();
  await expect(ownerPage.getByText("Reykjavik")).toHaveCount(0);
  await ownerPage.getByLabel("Add a member by name").fill(friendName);
  await ownerPage.getByRole("button", { name: friendName }).click();
  await ownerPage.getByRole("button", { name: "Create Plan" }).click();
  await expect(ownerPage).toHaveURL(/\/travel\/[0-9a-f-]{36}$/);

  await ownerPage.locator('input[name="title"]').last().fill("Hot springs");
  await ownerPage.getByRole("button", { name: "Add", exact: true }).click();
  await expect(ownerPage.getByText("Hot springs")).toBeVisible();
  await ownerPage.getByRole("button", { name: "Save itinerary" }).click();

  // The plan is private, yet the friend is told about it and can open it.
  await friendPage
    .getByRole("button", { name: "Notifications (1)" })
    .click({ timeout: 15_000 });
  await friendPage
    .getByRole("button", { name: /travel plan Iceland in June/ })
    .click();
  await expect(friendPage.getByText("Iceland in June").first()).toBeVisible();
  await expect(friendPage.getByText("Akureyri")).toBeVisible();
  await expect(friendPage.getByText("Hot springs")).toBeVisible();
  expectClean(ownerPage, friendPage);
});

test("haggles over a car: other price, cancelled handover, second try", async ({
  browser,
}) => {
  const [seller, buyer, rival] = await Promise.all([
    newMember("Seller"),
    newMember("Buyer"),
    newMember("Rival"),
  ]);
  const [sellerPage, buyerPage] = await Promise.all([
    signIn(browser, seller),
    signIn(browser, buyer),
    signIn(browser, rival),
  ]);
  const car = await newListing(seller, {
    title: "Toyota HiAce",
    category: "vehicle",
    price: 5000,
  });
  await must(
    seller.db
      .from("listing_vehicle_details")
      .insert({
        listing_id: car,
        make: "Toyota",
        model: "HiAce",
        year: 2008,
        mileage_km: 240_000,
      })
      .select("listing_id")
  );
  await must(
    rival.db
      .from("listing_offers")
      .insert({
        listing_id: car,
        buyer_id: rival.id,
        offered_price: 3900,
        currency: "EUR",
      })
      .select("id")
  );
  await makeOffer(buyerPage, car, "4000");
  await expect(buyerPage.getByText("HiAce").first()).toBeVisible();

  await sellerPage.goto(`/me/listings/${car}`);
  const suggest = sellerPage.getByRole("button", {
    name: "Suggest another price",
  });
  await expect(suggest).toHaveCount(2);
  await sellerPage
    .locator('[data-offer-price="4000"]')
    .getByRole("button", { name: "Suggest another price" })
    .click();
  await sellerPage.locator("#counter-price").fill("4500");
  await sellerPage.locator("#counter-note").fill("New tyres included.");
  await sellerPage.getByRole("button", { name: "Send", exact: true }).click();
  await expect(
    sellerPage.getByText("You suggested €4,500. Waiting for the buyer.")
  ).toBeVisible();

  await expect(
    buyerPage.getByText("The seller suggests €4,500").first()
  ).toBeVisible({ timeout: 15_000 });
  await expect(buyerPage.getByText("New tyres included.")).toBeVisible();
  await pressAndConfirm(buyerPage, "Accept €4,500");
  await expect(
    buyerPage.getByRole("button", { name: "Confirm Receipt" })
  ).toBeVisible();

  // The seller already confirmed, the buyer changes their mind.
  await pressAndConfirm(sellerPage, "Confirm Delivery");
  await pressAndConfirm(buyerPage, "Cancel Transfer");
  await expect.poll(() => ownerOf(seller, car)).toBe(seller.id);

  await makeOffer(buyerPage, car, "4600");
  await sellerPage.goto(`/me/listings/${car}`);
  await sellerPage
    .locator('[data-offer-price="4600"]')
    .getByRole("button", { name: "Accept Offer" })
    .click();
  await sellerPage
    .getByRole("dialog")
    .getByRole("button", { name: "Accept Offer" })
    .click();
  await pressAndConfirm(sellerPage, "Confirm Delivery");
  await expect(
    buyerPage.getByRole("button", { name: "Confirm Receipt" })
  ).toBeVisible({ timeout: 15_000 });
  await pressAndConfirm(buyerPage, "Confirm Receipt");
  await expect.poll(() => ownerOf(buyer, car)).toBe(buyer.id);

  // The rival learns that it is gone; the new owner sees none of their offer.
  const news = await must(
    rival.db.from("member_notifications").select("kind").is("read_at", null)
  );
  expect(news).toEqual([{ kind: "offer_rejected" }]);
  const offers = await must(
    buyer.db.from("listing_offers").select("buyer_id")
  );
  expect(new Set(offers.map((offer) => offer.buyer_id))).toEqual(
    new Set([buyer.id])
  );
  expectClean(sellerPage, buyerPage);
});

test("votes on feedback once", async ({ browser }) => {
  const [author, voter] = await Promise.all([
    newMember("Author"),
    newMember("Voter"),
  ]);
  await signIn(browser, author);
  const page = await signIn(browser, voter);
  const title = `Idea ${randomUUID().slice(0, 8)}`;
  await must(
    author.db
      .from("feedback")
      .insert({
        user_id: author.id,
        title,
        description: "Show the pay on the map.",
        type: "feature",
        category: "ui-ux",
        priority: "medium",
        status: "submitted",
      })
      .select("id")
  );
  await must(
    author.db
      .from("feedback")
      .insert({
        user_id: author.id,
        title: "A hole",
        description: "Only for the administrators.",
        type: "bug",
        category: "security",
        priority: "high",
        status: "submitted",
      })
      .select("id")
  );
  const visible = await must(voter.db.from("feedback").select("category"));
  expect(visible).toEqual([{ category: "ui-ux" }]);
  await page.goto("/feedback");
  const upvote = page.getByRole("button", { name: /^Upvote/ }).first();
  await expect(page.getByText(title).first()).toBeVisible();
  await expect(upvote).toHaveAccessibleName("Upvote (0)");
  await upvote.click();
  await expect(upvote).toHaveAccessibleName("Upvote (1)");
  expectClean(page);
});

test("downloads the data and deletes the account", async ({ browser }) => {
  const [leaver, other] = await Promise.all([
    newMember("Leaver"),
    newMember("Other"),
  ]);
  const [page, otherPage] = await Promise.all([
    signIn(browser, leaver),
    signIn(browser, other),
  ]);
  const own = await newListing(leaver, {
    title: "Old stove",
    category: "camping",
    price: 20,
  });
  // The leaver is also buying something, and the handover has started.
  const wanted = await newListing(other, {
    title: "Bike bag",
    category: "camping",
    price: 40,
  });
  await makeOffer(page, wanted, "40");
  await otherPage.goto(`/me/listings/${wanted}`);
  await pressAndConfirm(otherPage, "Accept Offer");

  await page.goto("/me/settings");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download my data" }).click(),
  ]);
  const data = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(data.profile.id).toBe(leaver.id);
  expect(data.listings[0].title).toBe("Old stove");
  expect(data.offers_made).toHaveLength(1);

  // A conversation about something the leaver takes down with them.
  const talk = await must(
    leaver.db
      .from("conversations")
      .insert({
        type: "LISTING",
        topic_ref_type: "LISTING",
        topic_ref_id: own,
        participant_ids: [leaver.id, other.id],
        last_message: "Bye",
        last_message_sender_id: leaver.id,
      })
      .select("id")
      .single()
  );
  for (const [member, text] of [
    [other, "Is the stove still there?"],
    [leaver, "Bye"],
  ] as const) {
    await must(
      member.db
        .from("messages")
        .insert({ conversation_id: talk.id, sender_id: member.id, text })
        .select("id")
    );
  }

  await pressAndConfirm(page, "Delete account");
  await expect(page.locator('header [data-auth="login"]')).toBeVisible();

  // The other side keeps their half of the conversation.
  const { data: kept } = await other.db
    .from("conversations")
    .select("last_message, last_message_sender_id")
    .eq("id", talk.id)
    .single();
  expect(kept).toEqual({
    last_message: "Is the stove still there?",
    last_message_sender_id: other.id,
  });
  // Writing on about something that is gone must work as well.
  await otherPage.goto("/me/messages");
  await expect(
    otherPage.getByText("Is the stove still there?").first()
  ).toBeVisible();
  // A device that is still signed in cannot bring the profile back.
  const { error: revived } = await leaver.db
    .from("users")
    .insert({ id: leaver.id, name: "Leaver", email: leaver.email });
  expect(revived?.message).toContain("no longer exists");

  const { error } = await leaver.db.auth.signInWithPassword(leaver);
  expect(error?.message).toMatch(/invalid login/i);
  expect(await ownerOf(other, own)).toBeUndefined();
  // The seller has the item back and may sell it to somebody else.
  const { data: rest } = await other.db
    .from("listings")
    .select("status")
    .eq("id", wanted)
    .single();
  expect(rest?.status).toBe("for_sale");
  expectClean(otherPage);
  expectOnlyGoneAccount(page);
});

// A 1x1 image under a name that storage would refuse.
const PHOTO = {
  name: "obývák č. 1.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  ),
};

test("adds photos to a car, a story and the profile", async ({ browser }) => {
  const member = await newMember("Photographer");
  const page = await signIn(browser, member);

  await page.goto("/me/listings/create");
  await page.locator('input[name="title"]').fill("Camper van");
  await page.locator("textarea").first().fill("Ready for the road.");
  await page.getByLabel("Category").click();
  await page.getByRole("option", { name: "Vehicle", exact: true }).click();
  await page.getByLabel("Make").fill("Toyota");
  await page.getByLabel("Model").fill("Hiace");
  await page.getByLabel("Year").fill("2012");
  await page.getByLabel("Mileage (km)").fill("210000");
  await page.locator('input[type="file"]').setInputFiles(PHOTO);
  await page.getByLabel("List this item for sale in the marketplace").click();
  await page.getByLabel("Price").fill("4500");
  await page.locator('main form button[type="submit"]').click();
  await expect
    .poll(async () => {
      const { data } = await member.db
        .from("listings")
        .select("photos, status, listing_vehicle_details(year)")
        .eq("owner_id", member.id);
      return data?.[0];
    })
    .toMatchObject({
      photos: [expect.stringContaining(member.id)],
      status: "for_sale",
    });

  await page.goto("/travel-logs/create");
  await page.locator("#travel-log-title").fill("Ring road");
  await page.locator("#travel-log-content").fill("Ten days, one van.");
  await page.locator('input[type="file"]').setInputFiles(PHOTO);
  await page.locator('main form button[type="submit"]').click();
  await expect(page).toHaveURL(/\/user\/travel-logs$/);
  const { data: logs } = await member.db
    .from("travel_logs")
    .select("photos")
    .eq("user_id", member.id);
  expect(logs?.[0]?.photos).toHaveLength(1);

  await page.goto("/me/profile");
  await page.locator("#profile-image").setInputFiles(PHOTO);
  await expect
    .poll(
      async () =>
        (await member.db.rpc("get_my_profile")).data?.[0]?.profile_picture
    )
    .toContain(member.id);

  // Leaving takes the files along.
  await page.goto("/me/settings");
  await pressAndConfirm(page, "Delete account");
  await expect(page.locator('header [data-auth="login"]')).toBeVisible();
  const photo = await page.request.get(logs?.[0]?.photos?.[0]);
  expect(photo.ok()).toBe(false);
  expectOnlyGoneAccount(page);
});

test("does not let anybody bend a deal", async ({ browser }) => {
  const [seller, buyer] = await Promise.all([
    newMember("Seller"),
    newMember("Buyer"),
  ]);
  const pages = await Promise.all([
    signIn(browser, seller),
    signIn(browser, buyer),
  ]);
  const item = await newListing(seller, {
    title: "Tent",
    category: "camping",
    price: 100,
  });
  const offer = await must(
    buyer.db
      .from("listing_offers")
      .insert({
        listing_id: item,
        buyer_id: buyer.id,
        offered_price: 100,
        currency: "EUR",
      })
      .select("id")
      .single()
  );

  // The seller still sees 100 EUR when the buyer switches to 100 CZK.
  await must(
    buyer.db
      .from("listing_offers")
      .update({ currency: "CZK" })
      .eq("id", offer.id)
      .select("id")
  );
  const accept = (currency: string) =>
    seller.db.rpc("accept_offer", {
      p_offer_id: offer.id,
      p_price: 100,
      p_currency: currency,
    });
  expect((await accept("EUR")).error?.message).toContain("price has changed");

  // Offers survive an attempt to erase the listing.
  const erased = await seller.db.from("listings").delete().eq("id", item);
  expect(erased.error?.message).toContain("cannot be erased");
  expect((await accept("CZK")).error).toBeNull();

  // Ratings need a context, notifications a confirmed address.
  const rating = await buyer.db.from("reviews").insert({
    reviewer_id: buyer.id,
    reviewed_id: seller.id,
    rating: 1,
    context_id: item,
    context_type: null,
  });
  expect(rating.error?.message).toContain("made a deal with");
  await must(
    buyer.db
      .from("users")
      .update({ email: "stranger@example.test" })
      .eq("id", buyer.id)
      .select("id")
  );
  const { data: profile } = await buyer.db.rpc("get_my_profile");
  expect(profile?.[0]?.email).toBe(buyer.email);

  // A withdrawn application stays withdrawn.
  const job = await must(
    seller.db
      .from("jobs")
      .insert({
        author_id: seller.id,
        title: "Camp helper",
        company: "Camp",
        location: "Nelson",
        description: "Help around the camp.",
        category: "other",
        duration: "1-3 months",
        salary: 0,
      })
      .select("id")
      .single()
  );
  const application = await must(
    buyer.db
      .from("applications")
      .insert({ job_id: job.id, applicant_id: buyer.id })
      .select("id")
      .single()
  );
  await must(
    buyer.db
      .from("applications")
      .update({ status: "WITHDRAWN" })
      .eq("id", application.id)
      .select("id")
  );
  const revived = await seller.db
    .from("applications")
    .update({ status: "ACCEPTED" })
    .eq("id", application.id);
  expect(revived.error?.message).toContain("was withdrawn");
  expectClean(...pages);
});

test("keeps members to what is theirs, and lets them edit it", async ({
  browser,
}) => {
  const [author, other] = await Promise.all([
    newMember("Author"),
    newMember("other.person@example.test"),
  ]);
  const [page, otherPage] = await Promise.all([
    signIn(browser, author),
    signIn(browser, other),
  ]);

  // A story can be corrected after it was published.
  const log = await must(
    author.db
      .from("travel_logs")
      .insert({
        user_id: author.id,
        title: "South Iceland",
        content: "Rain.",
        visibility: "PUBLIC",
      })
      .select("id")
      .single()
  );
  await page.goto(`/travel-logs/${log.id}/edit`);
  await page.locator("#edit-travel-log-title").fill("South Island");
  await page.locator('main form button[type="submit"]').click();
  await expect(page).toHaveURL(/\/user\/travel-logs$/);
  const { data: stories } = await author.db
    .from("travel_logs")
    .select("title")
    .eq("id", log.id);
  expect(stories).toEqual([{ title: "South Island" }]);

  // Notes that were cleared are gone, and the invited can leave.
  const plan = await must(
    author.db
      .from("travel_plans")
      .insert({
        owner_id: author.id,
        title: "Ten days",
        notes: "Secret beach",
        participant_ids: [other.id],
        visibility: "PRIVATE",
      })
      .select("id")
      .single()
  );
  await page.goto(`/me/travel/${plan.id}`);
  await page.getByText("Secret beach").fill("");
  await page.locator('main form button[type="submit"]').click();
  await expect(page).toHaveURL(/\/me\/travel$/);
  await otherPage.goto(`/travel/${plan.id}`);
  await otherPage.getByRole("button", { name: "Leave this plan" }).click();
  await expect(otherPage).toHaveURL(/\/travel$/);
  const { data: plans } = await author.db
    .from("travel_plans")
    .select("notes, participant_ids")
    .eq("id", plan.id);
  expect(plans).toEqual([{ notes: null, participant_ids: [] }]);

  // The preview of a conversation shows messages, not whatever is written in.
  const conversation = await must(
    author.db
      .from("conversations")
      .insert({ type: "USER", participant_ids: [author.id, other.id].sort() })
      .select("id")
      .single()
  );
  await must(
    author.db
      .from("messages")
      .insert({
        conversation_id: conversation.id,
        sender_id: author.id,
        text: "Hello",
      })
      .select("id")
  );
  await author.db
    .from("conversations")
    .update({ last_message: "Forged", last_message_sender_id: other.id })
    .eq("id", conversation.id);
  const preview = () =>
    must(
      other.db
        .from("conversations")
        .select("last_message, last_message_sender_id, unread_by")
        .eq("id", conversation.id)
        .single()
    );
  expect(await preview()).toEqual({
    last_message: "Hello",
    last_message_sender_id: author.id,
    unread_by: [other.id],
  });
  await otherPage.goto(`/me/messages?convId=${conversation.id}`);
  await expect.poll(async () => (await preview()).unread_by).toEqual([]);

  // No dates in the future, no sign-ups past the confirmation, no addresses
  // in names.
  const job = await must(
    author.db
      .from("jobs")
      .insert({
        author_id: author.id,
        title: "Always on top",
        company: "Camp",
        location: "Nelson",
        description: "Help around the camp.",
        category: "other",
        duration: "1-3 months",
        salary: 0,
        created_at: "2030-01-01T00:00:00Z",
      })
      .select("created_at")
      .single()
  );
  expect(new Date(job.created_at).getFullYear()).toBeLessThan(2030);
  const address = `${randomUUID()}@example.test`;
  expect(
    (
      await author.db.from("newsletter_subscribers").insert({ email: address })
    ).error?.code
  ).toBe("42501");
  const subscribe = (email: string) =>
    author.db.rpc("subscribe_newsletter", { p_email: email });
  expect((await subscribe(address)).data).toBe("confirm");
  expect((await subscribe(author.email)).data).toBe("subscribed");
  const { data: named } = await author.db
    .from("users")
    .select("name")
    .eq("id", other.id);
  expect(named?.[0]?.name).toBe("other.person");
  expectClean(page, otherPage);
});
