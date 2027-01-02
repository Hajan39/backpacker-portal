import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import {
  anonymous,
  ask,
  appCode,
  done,
  expectClean,
  type Member,
  makeAdmin,
  member,
  must,
  newListing,
  service,
  openPage,
  signInOn,
  signIn,
} from "./signed-in-helpers";

/** Public ones are approved right away; approving has its own test below. */
const story = async (author: Member, title: string, visibility = "PUBLIC") => {
  const { id } = await must(
    author.db
      .from("travel_logs")
      .insert({
        user_id: author.id,
        title,
        // The site takes no text twice, and the database stays between tests.
        content: `On the road. ${crypto.randomUUID()} ${crypto.randomUUID()}`,
        visibility,
      })
      .select("id")
      .single()
  );
  ask(`update travel_logs set visibility = 'PUBLIC'
    where id = '${id}' and visibility = 'WAITING'`);
  return id as string;
};
const code = async (query: PromiseLike<{ error: unknown }>) =>
  ((await query).error as { code?: string } | null)?.code;
const message = async (query: PromiseLike<{ error: unknown }>) =>
  ((await query).error as { message?: string } | null)?.message;
const seenByGuests = async (table: string, id: string) =>
  (await must(anonymous().from(table).select("id").eq("id", id))).length;

const AD = {
  p_advertiser: "Me",
  p_kind: "paid",
  p_place: "jobs",
  p_category: null,
  p_country: null,
  p_url: "https://partner.example",
  p_texts: { en: { title: "T", text: "T", button: "B" } },
  p_starts_on: "2026-01-01",
  p_ends_on: null,
};
/** Every function of the administration with arguments that would work. */
const calls = (them: string, id: string): [string, object][] => [
  ["admin_overview", {}],
  ["admin_members", {}],
  ["admin_member", { p_member: them }],
  ["admin_content", { p_type: "story" }],
  ["admin_hide", { p_type: "story", p_id: id, p_reason: "because" }],
  ["admin_restore", { p_type: "story", p_id: id }],
  ["admin_block_member", { p_member: them, p_reason: "because" }],
  ["admin_unblock_member", { p_member: them }],
  ["admin_set_role", { p_member: them, p_role: "ADMIN" }],
  ["admin_clean_profile", { p_member: them, p_parts: ["bio"], p_reason: "because" }],
  ["admin_messages", {}],
  ["admin_set_message", { p_id: id, p_status: "read" }],
  ["admin_feedback", {}],
  ["admin_set_feedback", { p_id: id, p_status: "planned" }],
  ["admin_history", {}],
  ["run_admin_schedule", {}],
  ["admin_waiting_posts", {}],
  ["admin_post_signals", {}],
  ["admin_boost_discounts", {}],
  [
    "admin_add_boost_discount",
    { p_percent: 100, p_code: null, p_kind: null, p_people: null, p_ends_on: null },
  ],
  ["admin_end_boost_discount", { p_id: id }],
  [
    "admin_save_boost_price",
    {
      p_kind: "job",
      p_amount: 100,
      p_currency: "CZK",
      p_days: 1,
      p_on_sale: true,
      p_seen: "2026-01-01",
    },
  ],
  ["admin_job_promotions", {}],
  ["admin_promote_job", { p_job: id, p_until: "2999-01-01" }],
  ["admin_ignore_seo_finding", { p_id: 1, p_ignored: true }],
  ["admin_ads", {}],
  ["admin_save_ad", AD],
  ["admin_set_ad", { p_id: id, p_seen: "2026-01-01", p_action: "deleted" }],
  ["admin_faq", {}],
  ["admin_save_faq", { p_texts: { en: { question: "Q", answer: "A" } } }],
  ["admin_set_faq", { p_id: id, p_seen: "2026-01-01", p_action: "deleted" }],
  ["admin_move_faq", { p_id: id, p_up: true }],
  ["admin_mail_texts", {}],
  [
    "admin_save_mail_texts",
    { p_language: "en", p_texts: { open: "Go" }, p_seen: {} },
  ],
  ["admin_claim_test_mail", { p_mail: "digest", p_language: "en" }],
  ["admin_decide_post", { p_type: "story", p_id: id, p_seen: "2026-01-01", p_approve: true }],
];

test("the administration is closed to everybody else", async () => {
  const [author, other] = await Promise.all([member("Author"), member("Other")]);
  const id = await story(author, "Mine");
  for (const [name, args] of calls(author.id, id)) {
    for (const db of [anonymous(), other.db, author.db]) {
      expect(await code(db.rpc(name, args)), name).toBe("42501");
    }
  }
  for (const table of ["admin_log", "hidden_items"]) {
    expect(await code(other.db.from(table).select("*")), table).toBe("42501");
  }
  expect(await must(other.db.from("account_blocks").select("reason"))).toEqual([]);
  // Nor does anybody become an administrator, not even with help of one.
  expect(
    await code(
      other.db.from("users").update({ role: "ADMIN" }).eq("id", other.id)
    )
  ).toBe("42501");
  const admin = await member("Admin");
  makeAdmin(admin.id);
  await admin.db.from("users").update({ role: "ADMIN" }).eq("id", other.id);
  expect(ask(`select role from users where id = '${other.id}'`)).toBe("USER");
  // The log cannot be rewritten, not even with the key of the server.
  expect(await code(service().from("admin_log").delete().gt("id", 0))).toBe("42501");
  expect(
    await code(admin.db.from("admin_log").insert({ action: "x", target_type: "y" }))
  ).toBe("42501");
});

test("every table a member writes to refuses a blocked one", () => {
  // A table added later has to be decided about: see docs/administration.md.
  expect(
    ask(`select string_agg(c.relname, ',' order by c.relname) from pg_class c
      where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
        and not exists (select 1 from pg_trigger t
          where t.tgrelid = c.oid and t.tgname = 'refuse_blocked_account')`).split(",")
  ).toEqual([
    "account_blocks",
    "admin_log",
    "contact_submissions",
    "gdpr_consents",
    "hidden_items",
    "member_contact",
    "member_notifications",
    "newsletter_subscribers",
    "privacy_settings",
    "profile_visibility",
    "push_subscriptions",
    // No member writes these, only the SEO workflows: supabase/tests/seo*.test.sql.
    "seo_changes",
    "seo_findings",
    "seo_index",
    "seo_pages",
    "seo_runs",
    "seo_search_days",
    "seo_search_queries",
    "seo_speed",
    "seo_visit_days",
    "user_settings",
    "write_log",
  ]);
});

test("an administrator hides a story and puts it back", async ({ browser }) => {
  const [author, reader, moderator] = await Promise.all([
    member("Author"),
    member("Reader"),
    member("Moderator"),
  ]);
  const title = `Story ${author.id.slice(0, 8)}`;
  const id = await story(author, title);
  const secret = await story(author, `${title} secret`, "PRIVATE");
  const page = await signIn(browser, moderator);
  makeAdmin(moderator.id);
  // Private things stay private, also from administrators.
  expect(
    await must(moderator.db.from("travel_logs").select("id").eq("id", secret))
  ).toEqual([]);

  await page.goto("/admin/content?type=story");
  const items = page.getByTestId("admin-content-item");
  await page.getByLabel("Hledat v textu").fill(title);
  await page.getByRole("button", { name: "Hledat" }).click();
  await expect(items).toHaveCount(1);
  await items.getByRole("button", { name: "Skrýt" }).click();
  await items.getByLabel("Důvod (dotyčný člen ho uvidí)").fill("An advert");
  await items.getByRole("button", { name: "Skrýt" }).click();
  await expect(items.getByText("Důvod skrytí:")).toBeVisible();
  expect(await problems(page)).toEqual([]);
  expect(await seenByGuests("travel_logs", id)).toBe(0);
  expect(
    await must(reader.db.from("travel_logs").select("id").eq("id", id))
  ).toEqual([]);

  // The author learns why and cannot publish it again.
  const [notice] = await must(
    author.db.from("member_notifications").select("kind, params")
  );
  expect(notice).toMatchObject({
    kind: "content_hidden",
    params: { title, reason: "An advert" },
  });
  expect(
    await message(
      author.db.from("travel_logs").update({ visibility: "PUBLIC" }).eq("id", id)
    )
  ).toBe("hidden_by_moderator");

  await items.getByRole("button", { name: "Vrátit na web" }).click();
  await expect(items.getByText("Na webu", { exact: true })).toBeVisible();
  expect(await seenByGuests("travel_logs", id)).toBe(1);
  await page.goto("/admin/log");
  await expect(page.getByText(`Vráceno na web: ${title}`)).toBeVisible();
  expectClean(page);
});

test("a blocked member reads, exports and leaves, nothing else", async ({
  browser,
}) => {
  const [bad, other, moderator] = await Promise.all([
    member("Trouble"),
    member("Other"),
    member("Moderator"),
  ]);
  const tent = await newListing(bad, {
    title: "Tent",
    category: "camping_gear",
    price: 50,
  });
  const rental = await must(
    service()
      .from("rentals")
      .insert({
        listing_id: tent,
        owner_id: bad.id,
        borrower_id: other.id,
        title: "Tent",
        first_day: "2027-01-01",
        last_day: "2027-01-02",
        price_per_day: 50,
        deposit: 0,
        currency: "CZK",
        status: "approved",
      })
      .select("id")
      .single()
  );
  const id = await story(bad, "Visible");
  await done(
    bad.db.from("users").update({ is_visible_in_community: true }).eq("id", bad.id)
  );
  const theirs = await signIn(browser, bad);
  const page = await signIn(browser, moderator);
  makeAdmin(moderator.id);

  await page.goto("/admin/members");
  await page.getByLabel("Jméno nebo celá e-mailová adresa").fill(bad.email);
  await page.getByRole("button", { name: "Hledat" }).click();
  await page.getByTestId("admin-member").click();
  await expect(page.getByText(bad.email)).toBeVisible();
  expect(await problems(page)).toEqual([]);
  await page.getByRole("button", { name: "Zablokovat účet" }).click();
  await page.getByLabel("Častý důvod").selectOption({ index: 1 });
  await page.getByLabel("Poznámka jen pro správce").fill("Seen elsewhere");
  expect(await problems(page)).toEqual([]);
  await page.getByRole("button", { name: "Zablokovat účet" }).click();
  await expect(page.getByText(/^Zablokovaný od/)).toBeVisible();

  expect(await seenByGuests("listings", tent)).toBe(0);
  expect(await seenByGuests("travel_logs", id)).toBe(0);
  const { db } = bad;
  expect(
    await message(
      db.rpc("reserve_rental_photo", {
        p_rental: rental.id,
        p_stage: "handover",
      })
    )
  ).toBe("account_blocked");
  const refused: [string, PromiseLike<{ error: unknown }>][] = [
    ["listing", db.from("listings").update({ status: "for_sale" }).eq("id", tent)],
    ["delete", db.from("listings").delete().eq("id", tent)],
    ["story", db.from("travel_logs").insert({ user_id: bad.id, title: "x" })],
    ["profile", db.from("users").update({ bio: "x" }).eq("id", bad.id)],
    [
      "conversation",
      db.from("conversations").insert({
        type: "PRIVATE",
        participant_ids: [bad.id, other.id],
      }),
    ],
    [
      "question",
      db.rpc("save_question", {
        p_id: null,
        p_title: "Where do I get a tax number?",
        p_country: "NZ",
        p_body: "I have just arrived and need one for work.",
        p_language: "en",
      }),
    ],
    ["report", db.rpc("create_report", { p_type: "member", p_id: other.id, p_reason: "spam" })],
  ];
  for (const [name, query] of refused) {
    expect(await message(query), name).toBe("account_blocked");
  }
  const { error: upload } = await db.storage
    .from("listings")
    .upload(`${bad.id}/x.png`, new Blob(["x"], { type: "image/png" }));
  expect(upload).not.toBeNull();

  // What stays theirs.
  await done(
    db.from("contact_submissions").insert({
      name: "Trouble",
      email: bad.email,
      subject: "Why",
      message: "I disagree",
      user_id: bad.id,
    })
  );
  const exported = await must(db.rpc("export_my_data"));
  expect(exported.account_block).toMatchObject({ user_id: bad.id });
  expect(JSON.stringify(exported)).not.toContain("Seen elsewhere");
  await theirs.reload();
  await expect(theirs.getByTestId("blocked-notice")).toBeVisible();
  expect(await problems(theirs)).toEqual([]);

  // Others are not touched by it.
  await story(other, "Mine");

  await page.getByRole("button", { name: "Odblokovat účet" }).click();
  await page.getByRole("button", { name: "Potvrdit" }).click();
  await expect(page.getByRole("button", { name: "Zablokovat účet" })).toBeVisible();
  expect(await seenByGuests("listings", tent)).toBe(1);
  expect(await seenByGuests("travel_logs", id)).toBe(1);
  await story(bad, "Again");
  expectClean(page, theirs);
});

test("blocks end by themselves, and a blocked member can leave", async () => {
  const [first, second, moderator] = await Promise.all([
    member("First"),
    member("Second"),
    member("Moderator"),
  ]);
  makeAdmin(moderator.id);
  const id = await story(first, "Visible");
  for (const { id: p_member } of [first, second]) {
    await done(
      moderator.db.rpc("admin_block_member", {
        p_member,
        p_reason: "because",
        p_days: 7,
      })
    );
  }
  ask(
    `update account_blocks set until = now() - interval '1 minute' where user_id = '${first.id}'`
  );
  await story(first, "Already allowed");
  expect(await seenByGuests("travel_logs", id)).toBe(0);
  ask("select run_admin_schedule()");
  expect(await seenByGuests("travel_logs", id)).toBe(1);

  await done(second.db.rpc("delete_my_account"));
  expect(ask(`select count(*) from account_blocks where user_id = '${second.id}'`)).toBe("0");
});

test("a reported job from another site really goes", async () => {
  const [reader, moderator] = await Promise.all([
    member("Reader"),
    member("Moderator"),
  ]);
  makeAdmin(moderator.id);
  const { id } = await must(
    service()
      .from("jobs")
      .insert({
        author_id: moderator.id,
        title: "Too good",
        company: "Nobody",
        location: "Hastings",
        salary: 1,
        description: "Pay first",
        category: "farm",
        duration: "1-3",
        source: "elsewhere",
        apply_url: "https://jobs.example/1",
      })
      .select("id")
      .single()
  );
  expect(await seenByGuests("jobs", id)).toBe(1);
  await done(
    reader.db.rpc("create_report", {
      p_type: "job",
      p_id: id,
      p_reason: "scam",
    })
  );
  const report = await must(
    moderator.db
      .from("reports")
      .select("id, updated_at")
      .eq("target_id", id)
      .single()
  );
  await done(
    moderator.db.rpc("decide_report", {
      p_report: report.id,
      p_seen: report.updated_at,
      p_status: "resolved",
      p_take_down: true,
      p_reason: "because",
    })
  );
  // Not even by its address, and no program puts it back.
  expect(await seenByGuests("jobs", id)).toBe(0);
  await done(service().from("jobs").update({ listed: true }).eq("id", id));
  expect(ask(`select listed from jobs where id = '${id}'`)).toBe("f");
});

test("what the author wrote in a hidden story stays private", async () => {
  const [author, moderator] = await Promise.all([
    member("Author"),
    member("Moderator"),
  ]);
  makeAdmin(moderator.id);
  const id = await story(author, "Public title");
  const item = { p_type: "story", p_id: id };
  await done(moderator.db.rpc("admin_hide", { ...item, p_reason: "because" }));
  await done(
    author.db.from("travel_logs").update({ content: "My secret" }).eq("id", id)
  );
  const seen = await must(
    moderator.db.rpc("admin_content", {
      p_type: "story",
      p_member: author.id,
    })
  );
  expect(JSON.stringify(seen)).not.toContain("My secret");
  await done(moderator.db.rpc("admin_restore", item));
  expect(await seenByGuests("travel_logs", id)).toBe(0);
  // Another number would not make it another story either.
  expect(
    await code(
      author.db
        .from("travel_logs")
        .update({ id: moderator.id, visibility: "PUBLIC" })
        .eq("id", id)
    )
  ).toBe("42501");
});

test("a password alone does not open the administration once a phone is paired", async ({
  browser,
}) => {
  const [boss, author] = await Promise.all([member("Boss"), member("Author")]);
  const id = await story(author, "Second step");
  const page = await signIn(browser, boss);
  makeAdmin(boss.id);
  await page.goto("/admin");
  await page.getByRole("link", { name: "Zapnout druhé ověření" }).click();
  await page.getByRole("button", { name: "Spárovat telefon" }).click();
  const key = (await page.locator("main code").textContent()) ?? "";
  await expect(page.getByAltText("QR kód pro ověřovací aplikaci")).toBeVisible();
  // Pairing that was not finished takes no rights away.
  expect(await code(boss.db.rpc("admin_overview"))).toBeUndefined();
  await page.getByLabel("Šestimístný kód z aplikace").fill(appCode(key));
  await page.getByRole("button", { name: "Zapnout druhé ověření" }).click();
  await expect(
    page.getByRole("heading", { name: "Druhé ověření je zapnuté" })
  ).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByTestId("waiting-reports")).toBeVisible();
  expectClean(page);

  // Whoever has only the password gets the rights of a member.
  for (const [name, args] of calls(author.id, id)) {
    expect(await code(boss.db.rpc(name, args)), name).toBe("42501");
  }
  expect(
    await must(boss.db.from("imported_jobs").select("id").limit(1))
  ).toEqual([]);
  expect(await must(boss.db.from("reports").select("id").limit(1))).toEqual([]);
  // Nor can they take the phone off or pair their own.
  const factor = ask(`select id from auth.mfa_factors where user_id = '${boss.id}'`);
  expect(
    (await boss.db.auth.mfa.unenroll({ factorId: factor })).error
  ).not.toBeNull();
  expect(
    (await boss.db.auth.mfa.enroll({ factorType: "totp", friendlyName: "Mine" }))
      .error
  ).not.toBeNull();
  expect(ask(`select status from auth.mfa_factors where user_id = '${boss.id}'`)).toBe(
    "verified"
  );

  const later = await signIn(browser, boss);
  await later.goto("/admin/members");
  await expect(
    later.getByRole("heading", { level: 1, name: "Potvrzení správce" })
  ).toBeVisible();
  const field = later.getByLabel("Šestimístný kód z aplikace");
  const right = appCode(key, 30);
  await field.fill(right === "000000" ? "111111" : "000000");
  await later.getByRole("button", { name: "Pokračovat" }).click();
  await expect(later.getByRole("alert")).toContainText("Kód nesouhlasí");
  await field.fill(appCode(key, 30));
  await later.getByRole("button", { name: "Pokračovat" }).click();
  await expect(
    later.getByRole("heading", { level: 1, name: "Členové" })
  ).toBeVisible();

  // A new password needs the phone as well, or a stolen mailbox would be enough.
  const forgot = await signIn(browser, boss);
  await forgot.goto("/auth/reset-password");
  boss.password = `Bb2-${boss.password}`;
  await forgot.getByLabel("New Password", { exact: true }).fill(boss.password);
  await forgot.getByLabel("Confirm Password").fill(boss.password);
  await forgot.getByRole("button", { name: "Update Password" }).click();
  const digits = forgot.getByLabel("Six-digit code from your authenticator app");
  const now = appCode(key, 30);
  await digits.fill(now === "000000" ? "111111" : "000000");
  await forgot.getByRole("button", { name: "Update Password" }).click();
  await expect(forgot.getByRole("alert")).toContainText("The code is not right");
  await digits.fill(appCode(key, 30));
  await forgot.getByRole("button", { name: "Update Password" }).click();
  await expect(
    forgot.getByRole("heading", { name: "Password Updated" })
  ).toBeVisible();

  await forgot.goto("/admin/security");
  await forgot
    .getByRole("button", { name: "Vypnout nebo změnit telefon" })
    .click();
  await forgot.getByRole("button", { name: "Vypnout", exact: true }).click();
  await expect(
    forgot.getByRole("button", { name: "Spárovat telefon" })
  ).toBeVisible();
  expect(await code(boss.db.rpc("admin_overview"))).toBeUndefined();
});

test("a block waits for the address of a deleted account", async ({
  browser,
}) => {
  const [first, admin] = await Promise.all([member("First"), member("Admin")]);
  makeAdmin(admin.id);
  await done(
    admin.db.rpc("admin_block_member", {
      p_member: first.id,
      p_reason: "Repeated spam",
    })
  );
  await done(first.db.rpc("delete_my_account"));
  const db = anonymous();
  const { data } = await db.auth.signUp({
    email: first.email,
    password: first.password,
  });
  const again = { ...first, id: data.user?.id ?? "", db };
  expect(again.id).not.toBe(first.id);
  // A blocked account may not change its profile, so nobody makes it visible.
  const page = await signInOn(await openPage(browser), again, "", false);
  await expect(page.getByTestId("blocked-notice")).toContainText("Repeated spam");
  expect(
    await message(
      db.from("travel_logs").insert({ user_id: again.id, title: "x", content: "y" })
    )
  ).toBe("account_blocked");
  await done(admin.db.rpc("admin_unblock_member", { p_member: again.id }));
  await story(again, "Allowed again");
  expect(
    ask(
      `select count(*) from private.kept_blocks where address = private.address_mark('${first.email}')`
    )
  ).toBe("0");
});

test("a link to a trip shows what it should, until it ends", async () => {
  const owner = await member("Owner");
  const { id } = await must(
    owner.db
      .from("travel_plans")
      .insert({ owner_id: owner.id, title: "South", notes: "Friday" })
      .select("id")
      .single()
  );
  const secret = await must(
    owner.db.rpc("create_plan_link", { p_plan: id, p_kind: "share", p_days: 7 })
  );
  const read = async (key: unknown) =>
    (await anonymous().rpc("shared_trip", { p_secret: key })).data;
  const seen = await read(secret);
  // No numbers of accounts, no money, no people.
  expect(Object.keys(seen).sort()).toEqual([
    "budget",
    "by",
    "changed_at",
    "destinations",
    "end_date",
    "expires_at",
    "notes",
    "rides",
    "start_date",
    "stops",
    "title",
  ]);
  // Money and rides only when the owner turned them on for links.
  expect(seen).toMatchObject({ budget: null, rides: [] });
  for (const wrong of [id, "", null, `${secret}0`, String(secret).toUpperCase()]) {
    expect(await read(wrong)).toBeNull();
  }
  ask(
    `update travel_plan_links set expires_at = now() - interval '1 minute' where plan_id = '${id}'`
  );
  expect(await read(secret)).toBeNull();
});

test("a photo is deleted for good, and only the one chosen", async ({
  browser,
}) => {
  const [author, victim, moderator] = await Promise.all([
    member("Author"),
    member("Victim"),
    member("Moderator"),
  ]);
  const dot = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );
  const upload = async (who: Member, name: string) => {
    const bucket = who.db.storage.from("profiles");
    const path = `${who.id}/${name}.png`;
    const { error } = await bucket.upload(path, dot, {
      contentType: "image/png",
    });
    expect(error).toBeNull();
    return bucket.getPublicUrl(path).data.publicUrl;
  };
  const [bad, good, foreign] = await Promise.all([
    upload(author, "bad"),
    upload(author, "good"),
    upload(victim, "face"),
  ]);
  const title = `Photos ${author.id.slice(0, 8)}`;
  const id = await story(author, title);
  // Members publish only their own photos; older stories may show others.
  expect(
    await message(
      author.db
        .from("travel_logs")
        .update({ photos: [bad, good, foreign] })
        .eq("id", id)
    )
  ).toContain("bad_photo");
  await done(
    author.db
      .from("travel_logs")
      .update({ photos: [bad, good] })
      .eq("id", id)
  );
  ask(
    `update travel_logs set visibility = 'PUBLIC', photos = photos || '${foreign}'::text where id = '${id}'`
  );
  // Nor do they put another file where an approved photo was.
  const again = await author.db.storage
    .from("profiles")
    .upload(`${author.id}/bad.png`, dot, {
      contentType: "image/png",
      upsert: true,
    });
  expect(again.error).not.toBeNull();
  const files = () =>
    ask(
      `select string_agg(split_part(name, '/', 2), ',' order by name) from storage.objects where name like '${author.id}/%'`
    );

  const page = await signIn(browser, moderator);
  makeAdmin(moderator.id);
  // Being an administrator is not enough to delete a file.
  await moderator.db.storage
    .from("profiles")
    .remove([`${author.id}/good.png`]);
  expect(files()).toBe("bad.png,good.png");

  await page.goto("/admin/content?type=story");
  await page.getByLabel("Hledat v textu").fill(title);
  await page.getByRole("button", { name: "Hledat" }).click();
  const item = page.getByTestId("admin-content-item");
  await expect(item.getByRole("img")).toHaveCount(3);
  await item.getByRole("button", { name: "Smazat fotky" }).click();
  await item.getByRole("checkbox", { name: "Fotka 1" }).check();
  await item.getByRole("checkbox", { name: "Fotka 3" }).check();
  await item.getByLabel("Důvod (dotyčný člen ho uvidí)").fill("Not yours");
  expect(await problems(page)).toEqual([]);
  await item.getByRole("button", { name: "Smazat vybrané fotky" }).click();
  await expect(item.getByRole("img")).toHaveCount(1);
  expect(files()).toBe("good.png");
  // Showing a photo of somebody else does not cost them the file.
  expect(
    ask(`select count(*) from storage.objects where name like '${victim.id}/%'`)
  ).toBe("1");
  expect(
    await must(author.db.from("travel_logs").select("photos").eq("id", id))
  ).toEqual([{ photos: [good] }]);
  expectClean(page);
});

test("rights are given and taken only by others", async () => {
  const [first, second, third] = await Promise.all([
    member("First"),
    member("Second"),
    member("Third"),
  ]);
  makeAdmin(first.id);
  const role = (who: Member, p_member: string, p_role: string) =>
    message(who.db.rpc("admin_set_role", { p_member, p_role }));
  expect(await role(first, first.id, "USER")).toBe("not_yourself");
  expect(await role(first, second.id, "ADMIN")).toBeUndefined();
  expect(
    await message(
      first.db.rpc("admin_block_member", {
        p_member: second.id,
        p_reason: "because",
      })
    )
  ).toBe("is_admin");
  // Both at once: one of them has to remain.
  const both = await Promise.all([
    role(first, second.id, "USER"),
    role(second, first.id, "USER"),
  ]);
  expect(both.filter((answer) => answer === undefined)).toHaveLength(1);
  await done(
    (both[0] ? second : first).db.rpc("admin_block_member", {
      p_member: third.id,
      p_reason: "because",
    })
  );
});

test("messages from the site are answered and deleted", async ({ browser }) => {
  const moderator = await member("Moderator");
  const subject = `Lost ${moderator.id.slice(0, 8)}`;
  await done(
    anonymous().from("contact_submissions").insert({
      name: "Guest",
      email: "guest@example.test",
      subject,
      message: "<img src=x onerror=alert(1)>",
    })
  );
  const page = await signIn(browser, moderator);
  makeAdmin(moderator.id);
  await page.goto("/admin/messages");
  const item = page.getByTestId("contact-message").filter({ hasText: subject });
  await expect(item).toContainText("<img src=x");
  expect(await problems(page)).toEqual([]);
  await item.getByRole("button", { name: "Zodpovězeno" }).click();
  await expect(item).toHaveCount(0);
  await page.getByRole("button", { name: "Zodpovězené" }).click();
  await item.getByRole("button", { name: "Smazat" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Smazat" }).click();
  await expect(item).toHaveCount(0);
  expect(
    ask(`select count(*) from contact_submissions where subject = '${subject}'`)
  ).toBe("0");
  expectClean(page);
});

test("an article is read, sent back, approved and rated", async ({ browser }) => {
  const [author, moderator, reader] = await Promise.all([
    member("Author"),
    member("Moderator"),
    member("Reader"),
  ]);
  makeAdmin(moderator.id);
  const title = `Picking ${author.id.slice(0, 8)}`;
  const page = await signIn(browser, author);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/travel-logs/create");
  await page.getByLabel("Article", { exact: true }).check();
  await page.locator("#travel-log-title").fill(title);
  await page.locator("#travel-log-content").fill(`## Money\n- Paid by the bin, says ${author.id}`);
  await page
    .getByRole("button", { name: "Add another language" })
    .click();
  await page.locator("#travel-log-0-language").selectOption("cs");
  await page.locator("#travel-log-0-title").fill(`${title} česky`);
  await page.locator("#travel-log-0-content").fill(`Platí se za bednu. ${author.id}`);
  // Filling the last field scrolled the page and left the first buttons half under the
  // header, where every button counts as too small.
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  expect(await problems(page)).toEqual([]);
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(page).toHaveURL(/\/user\/travel-logs$/);
  const card = page.getByTestId("travel-log-card").filter({ hasText: title });
  await expect(card).toContainText("Waiting for approval");
  const [{ id }] = await must(
    author.db.from("travel_logs").select("id").eq("user_id", author.id)
  );
  expect(await seenByGuests("travel_logs", id)).toBe(0);

  // Sent back with a reason, then approved as it is.
  const desk = await signIn(browser, moderator);
  await desk.goto("/admin/approvals");
  const post = desk.getByTestId("waiting-post").filter({ hasText: title });
  await expect(post).toContainText("Platí se za bednu.");
  expect(await problems(desk)).toEqual([]);
  await post.getByRole("button", { name: "Vrátit s důvodem" }).click();
  await post.getByLabel("Důvod (dotyčný člen ho uvidí)").fill("Say how much");
  await post.getByRole("button", { name: "Vrátit autorovi" }).click();
  await expect(post).toHaveCount(0);
  await page.reload();
  await expect(card).toContainText("Say how much");
  await card.getByRole("link", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(card).toContainText("Waiting for approval");
  await desk.reload();
  await post.getByRole("button", { name: "Schválit a zveřejnit" }).click();
  await expect(post).toHaveCount(0);
  expect(await seenByGuests("travel_logs", id)).toBe(1);

  const visit = await signIn(browser, reader);
  await visit.goto(`/travel-logs/${id}`);
  await expect(visit.getByRole("heading", { name: "Money" })).toBeVisible();
  await visit.getByRole("button", { name: "Useful 0", exact: true }).click();
  await expect(visit.getByRole("button", { name: "Useful 1", exact: true })).toBeVisible();
  await visit.getByRole("button", { name: "Not useful 0", exact: true }).click();
  await expect(visit.getByRole("button", { name: "Not useful 1", exact: true })).toBeVisible();
  await expect(visit.getByRole("button", { name: "Useful 0", exact: true })).toBeVisible();
  await visit.getByLabel("Read in").selectOption("cs");
  await expect(visit.getByText("Platí se za bednu.")).toBeVisible();
  expect(await problems(visit)).toEqual([]);
  expectClean(page, desk, visit);
});

test("a question is added, published and taken back", async ({ browser }) => {
  const moderator = await member("Moderator");
  const question = `How long does it take ${moderator.id.slice(0, 8)}?`;
  const page = await signIn(browser, moderator);
  makeAdmin(moderator.id);
  await page.goto("/admin/faq");
  await page.getByRole("button", { name: "Přidat dotaz" }).click();
  const english = page.getByRole("group", { name: "angličtina" });
  await english.getByLabel("Otázka").fill(question);
  await english.getByLabel("Odpověď").fill("Two days.");
  await page.getByRole("button", { name: "Uložit bez zveřejnění" }).click();
  const item = page.getByTestId("admin-faq").filter({ hasText: question });
  await expect(item).toContainText("Nezveřejněné");
  const seen = async () =>
    JSON.stringify(await must(anonymous().from("faq_entries").select("texts")));
  expect(await seen()).not.toContain(question);
  await item.getByRole("button", { name: "Zveřejnit" }).click();
  await expect(item).toContainText("Na webu");
  expect(await seen()).toContain(question);
  await page.goto("/faq");
  await expect(page.getByText(question)).toBeVisible();
  await page.goto("/admin/faq");
  await item.getByRole("button", { name: "Smazat" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Smazat" }).click();
  await expect(item).toHaveCount(0);
  expect(await seen()).not.toContain(question);
  await page.goto("/admin/log");
  await expect(page.getByText(`Častý dotaz smazán: ${question}`)).toBeVisible();
  expectClean(page);
});

test("a paid job stands above the results until it is ended", async ({
  browser,
}) => {
  const [employer, moderator] = await Promise.all([
    member("Employer"),
    member("Moderator"),
  ]);
  makeAdmin(moderator.id);
  const title = `Paid picking ${employer.id.slice(0, 8)}`;
  const { id } = await must(
    employer.db
      .from("jobs")
      .insert({
        author_id: employer.id,
        title,
        company: "Orchard",
        location: "Nelson, New Zealand",
        salary: 25,
        description: "Outdoors.",
        category: "farm",
        duration: "1-3",
      })
      .select("id")
      .single()
  );
  const page = await signIn(browser, moderator);
  await page.goto("/admin/boosts");
  await page.getByLabel("Odkaz na nabídku práce").fill(`/marketplace/jobs/${id}`);
  await page
    .getByLabel("Poslední den")
    .fill(new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10));
  await page.getByRole("button", { name: "Zvýraznit", exact: true }).click();
  const item = page.getByTestId("promoted-job").filter({ hasText: title });
  await expect(item).toContainText("na webu");
  await page.goto(`/marketplace/jobs?q=${encodeURIComponent(title)}`);
  const box = page.locator('section[aria-labelledby="promoted-jobs"]');
  await expect(box).toContainText(title);
  await page.goto("/admin/boosts");
  await item.getByRole("button", { name: "Ukončit zvýraznění" }).click();
  await expect(item).toHaveCount(0);
  expect(await seenByGuests("jobs", id)).toBe(1);
  expect(
    await must(anonymous().from("job_promotions").select("job_id").eq("job_id", id))
  ).toEqual([]);
  expectClean(page);
});

test("an advert is added, published and taken back", async ({ browser }) => {
  const moderator = await member("Moderator");
  const partner = `Partner ${moderator.id.slice(0, 8)}`;
  const page = await signIn(browser, moderator);
  makeAdmin(moderator.id);
  await page.goto("/admin/ads");
  await page.getByRole("button", { name: "Přidat reklamu" }).click();
  await page.getByLabel(/^Čí je to reklama/).fill(partner);
  await page.getByLabel("Kde se ukáže").selectOption("guides");
  await page.getByLabel("Jen u země").selectOption("JP");
  await page.getByLabel("Odkaz od partnera").fill("https://partner.example/a?ref=1");
  const english = page.getByRole("group", { name: "angličtina" });
  await english.getByLabel("Nadpis").fill("Travel insurance");
  await english.getByLabel("Text", { exact: true }).fill("For a year away.");
  await english.getByLabel("Tlačítko").fill("See the prices");
  await page.getByRole("button", { name: "Uložit bez zveřejnění" }).click();
  const item = page.getByTestId("admin-ad").filter({ hasText: partner });
  await expect(item).toContainText("Nezveřejněná");
  const seen = async () =>
    JSON.stringify(await must(anonymous().from("ads").select("advertiser")));
  expect(await seen()).not.toContain(partner);
  await item.getByRole("button", { name: "Zveřejnit" }).click();
  await expect(item).toContainText("Na webu");
  await page.goto("/guides/working-holiday-japan");
  await expect(page.getByTestId("ad")).toContainText(partner);
  await page.goto("/guides/working-holiday-canada");
  await expect(page.locator("#tips")).toBeVisible();
  await expect(page.getByText(partner)).toHaveCount(0);
  await page.goto("/admin/ads");
  await item.getByRole("button", { name: "Smazat" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Smazat" }).click();
  await expect(item).toHaveCount(0);
  expect(await seen()).not.toContain(partner);
  expectClean(page);
});
