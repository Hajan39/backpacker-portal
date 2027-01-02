import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { noteStorage, unlisted } from "./browser-storage";
import {
  anonymous,
  expectClean,
  type Member,
  member,
  must,
  newListing,
  newMember,
  openPage,
  signInOn,
} from "./signed-in-helpers";

/* What members can learn about each other, asked straight from the API. */

const rpc = async (
  who: Pick<Member["db"], "rpc">,
  name: string,
  args: object = {}
) => must(who.rpc(name, args));

test("a hidden member is known only to whom they deal with", async () => {
  const [hidden, partner, stranger] = await Promise.all([
    member("Hidden"),
    member("Partner"),
    member("Stranger"),
  ]);
  const profile = (who: Pick<Member["db"], "rpc">) =>
    rpc(who, "get_user_profile", { p_user_id: hidden.id });
  expect(await profile(stranger.db)).toHaveLength(1);

  await must(
    hidden.db
      .from("users")
      .update({ is_visible_in_community: false })
      .eq("id", hidden.id)
      .select("id")
  );
  expect(await profile(stranger.db)).toEqual([]);
  expect(await profile(partner.db)).toEqual([]);
  expect(await profile(anonymous())).toEqual([]);
  expect(await rpc(stranger.db, "get_user_rating", { user_uuid: hidden.id })).toMatchObject([{ review_count: 0 }]);
  expect(await profile(hidden.db)).toHaveLength(1);

  // Nobody gets to know them by starting something on their own.
  const { id: conversation } = await must(
    partner.db
      .from("conversations")
      .insert({ type: "USER", participant_ids: [partner.id, hidden.id] })
      .select("id")
      .single()
  );
  const write = (who: Member) =>
    must(
      who.db
        .from("messages")
        .insert({ conversation_id: conversation, sender_id: who.id, text: "Hi" })
        .select("id")
    );
  await write(partner);
  await must(
    partner.db
      .from("travel_plans")
      .insert({
        owner_id: partner.id,
        title: "Trip",
        participant_ids: [hidden.id],
      })
      .select("id")
  );
  expect(await profile(partner.db)).toEqual([]);
  // Whoever gets a message or a reply knows who wrote it.
  await write(hidden);
  const [known] = await profile(partner.db);
  expect(known).toMatchObject({ name: "Hidden", email: "", bio: null });
  expect(await profile(stranger.db)).toEqual([]);
  expect((await stranger.db.rpc("deals_with", { p_member: hidden.id })).error).not.toBeNull();
});

test("a new profile is hidden until its owner shows it", async ({ browser }) => {
  const fresh = await newMember("Fresh");
  const seenByGuest = () =>
    rpc(anonymous(), "get_user_profile", { p_user_id: fresh.id });
  const page = await signInOn(await openPage(browser), fresh, "", false);
  const question = page.getByTestId("profile-question");
  await expect(question).toBeVisible();
  expect(await seenByGuest()).toEqual([]);

  await question.getByLabel("Display name").fill("Fresh Fruit");
  await question.getByRole("button", { name: "Show my profile" }).click();
  await expect(question).toHaveCount(0);
  expect(await seenByGuest()).toMatchObject([{ display_name: "Fresh Fruit" }]);
  // Answered once, not asked again.
  await page.reload();
  await expect(page.getByTestId("member-board")).toBeVisible();
  await expect(question).toHaveCount(0);
  expectClean(page);
});

test("nobody takes over the notifications of another browser", async () => {
  const [first, second] = await Promise.all([
    member("First"),
    member("Second"),
  ]);
  const p_endpoint = `https://fcm.googleapis.com/fcm/send/${randomUUID()}`;
  const save = (who: Member) =>
    who.db.rpc("save_push_subscription", { p_endpoint });
  expect((await save(first)).error).toBeNull();
  expect((await save(second)).error?.code).toBe("42501");
  expect((await save(first)).error).toBeNull();
  // Once the first one signs out, the browser is free.
  await first.db.rpc("delete_push_subscription", { p_endpoint });
  expect((await save(second)).error).toBeNull();
});

const NOBODY = "00000000-0000-4000-8000-000000000000";

test("functions for members refuse everybody else", async () => {
  // Every function that runs with the rights of its owner and is not public.
  const calls: Record<string, object> = {
    accept_offer: { p_offer_id: NOBODY, p_price: 1 },
    stay_host: { p_stay: NOBODY },
    spot_author: { p_spot: NOBODY },
    answer_ride_request: { p_request_id: NOBODY, p_accept: true },
    create_report: { p_type: "member", p_id: NOBODY, p_reason: "spam" },
    decide_report: {
      p_report: NOBODY,
      p_seen: "2026-01-01",
      p_status: "resolved",
    },
    admin_overview: {},
    admin_members: {},
    admin_member: { p_member: NOBODY },
    admin_content: { p_type: "story" },
    admin_hide: { p_type: "story", p_id: NOBODY, p_reason: "because" },
    admin_waiting_posts: {},
    admin_post_signals: {},
    note_story_writing: { p_story: NOBODY, p_pasted: 0 },
    similar_stories: { p_title: "Picking apples" },
    admin_boost_discounts: {},
    admin_add_boost_discount: {
      p_percent: 100,
      p_code: null,
      p_kind: null,
      p_people: null,
      p_ends_on: null,
    },
    admin_end_boost_discount: { p_id: NOBODY },
    admin_save_boost_price: {
      p_kind: "job",
      p_amount: 100,
      p_currency: "CZK",
      p_days: 1,
      p_on_sale: true,
      p_seen: "2026-01-01",
    },
    admin_job_promotions: {},
    admin_promote_job: { p_job: NOBODY, p_until: "2999-01-01" },
    admin_ads: {},
    admin_save_ad: {
      p_advertiser: "Me",
      p_kind: "paid",
      p_place: "jobs",
      p_category: null,
  p_country: null,
      p_url: "https://partner.example",
      p_texts: { en: { title: "T", text: "T", button: "B" } },
      p_starts_on: "2026-01-01",
      p_ends_on: null,
    },
    admin_set_ad: { p_id: NOBODY, p_seen: "2026-01-01", p_action: "deleted" },
    admin_faq: {},
    admin_save_faq: { p_texts: { en: { question: "Q", answer: "A" } } },
    admin_set_faq: {
      p_id: NOBODY,
      p_seen: "2026-01-01",
      p_action: "deleted",
    },
    admin_move_faq: { p_id: NOBODY, p_up: true },
    admin_mail_texts: {},
    admin_save_mail_texts: {
      p_language: "en",
      p_texts: { open: "Go" },
      p_seen: {},
    },
    admin_claim_test_mail: { p_mail: "digest", p_language: "en" },
    admin_decide_post: {
      p_type: "story",
      p_id: NOBODY,
      p_seen: "2026-01-01",
      p_approve: true,
    },
    admin_restore: { p_type: "story", p_id: NOBODY },
    admin_block_member: { p_member: NOBODY, p_reason: "because" },
    admin_unblock_member: { p_member: NOBODY },
    admin_set_role: { p_member: NOBODY, p_role: "ADMIN" },
    admin_clean_profile: {
      p_member: NOBODY,
      p_parts: ["bio"],
      p_reason: "because",
    },
    admin_remove_photos: {
      p_type: "story",
      p_id: NOBODY,
      p_photos: ["x"],
      p_reason: "because",
    },
    admin_photos_to_delete: {},
    admin_messages: {},
    admin_set_message: { p_id: NOBODY, p_status: "read" },
    admin_feedback: {},
    admin_set_feedback: { p_id: NOBODY, p_status: "open" },
    admin_history: {},
    run_admin_schedule: {},
    settle_invites: {},
    accept_invite: { p_code: NOBODY },
    use_promotion_credit: { p_credit: NOBODY, p_listing: NOBODY },
    decide_employer_check: {
      p_id: NOBODY,
      p_seen: "2026-01-01",
      p_status: "approved",
    },
    delete_my_account: {},
    delete_push_subscription: { p_endpoint: "x" },
    drives_ride: { p_ride: NOBODY },
    export_my_data: {},
    get_applicant_contacts: { p_job_id: NOBODY },
    get_my_profile: {},
    get_public_profiles: {},
    is_admin: { user_id: NOBODY },
    job_signals: {},
    accept_answer: { p_question: NOBODY, p_answer: NOBODY },
    delete_question_post: { p_kind: "answer", p_id: NOBODY },
    save_answer: { p_id: null, p_question: NOBODY, p_body: "x" },
    save_question: { p_id: null, p_title: "x", p_country: "NZ" },
    save_question_comment: {
      p_id: null,
      p_question: NOBODY,
      p_answer: null,
      p_body: "x",
    },
    vote_answer: { p_answer: NOBODY, p_helpful: true },
    accept_plan_invite: { p_secret: "x" },
    create_plan_link: { p_plan: NOBODY, p_kind: "share", p_days: 1 },
    delete_plan_stop: { p_id: NOBODY, p_version: 1 },
    move_plan_stop: { p_id: NOBODY, p_up: true },
    plan_invite: { p_secret: "x" },
    revoke_plan_link: { p_id: NOBODY },
    save_plan_stop: {
      p_plan: NOBODY,
      p_id: NOBODY,
      p_version: null,
      p_title: "x",
    },
    set_plan_member: { p_plan: NOBODY, p_user: NOBODY, p_role: "viewer" },
    leave_travel_plan: { p_plan_id: NOBODY },
    mark_offer_read_by_buyer: { p_offer_id: NOBODY, p_buyer_id: NOBODY },
    mark_offer_read_by_seller: { p_offer_id: NOBODY, p_seller_id: NOBODY },
    match_employers: { p_name: "farm" },
    moderate_employer_review: {
      p_review_id: NOBODY,
      p_seen: "2026-01-01",
      p_status: "approved",
    },
    my_blocked_members: {},
    people_nearby: {
      p_town: "x",
      p_country: "AU",
      p_from: "2026-01-01",
      p_to: "2026-01-02",
    },
    remove_job: { p_job_id: NOBODY },
    request_employer_check: {
      p_name: "xx",
      p_town: "x",
      p_country: "NZ",
      p_register_url: "https://x.test",
      p_position: "xx",
    },
    reserve_rental_photo: { p_rental: NOBODY, p_stage: "handover" },
    ride_people: { p_ride_ids: [NOBODY] },
    save_push_subscription: { p_endpoint: "x" },
    save_push_token: { p_token: "x", p_kind: "android" },
    search_users: { search_term: "an" },
    withdraw_employer_check: { p_id: NOBODY },
    withdraw_ride_request: { p_request_id: NOBODY },
  };
  const nobody = anonymous();
  for (const [name, args] of Object.entries(calls)) {
    expect((await nobody.rpc(name, args)).error?.code, name).toBe("42501");
  }
  // For the server alone.
  const someone = await member("Someone");
  const server: Record<string, object> = {
    claim_notifications: { p_limit: 1, p_fresh_only: true },
    count_write: {
      p_writer: "x",
      p_action: "x",
      p_per_hour: 1,
      p_per_day: 1,
    },
    report_jobs_to_watches: {},
    notify_member: {
      p_user: someone.id,
      p_subject: "x",
      p_kind: "x",
      p_params: {},
      p_link: "/",
    },
    run_rental_schedule: {},
  };
  for (const [name, args] of Object.entries(server)) {
    expect((await someone.db.rpc(name, args)).error?.code, name).toBe("42501");
  }
});

test("a member cannot use another member's id or job", async () => {
  const [author, applicant, stranger] = await Promise.all([
    member("Author"),
    member("Applicant"),
    member("Stranger"),
  ]);
  const { id: job } = await must(
    author.db
      .from("jobs")
      .insert({
        author_id: author.id,
        title: "Fruit picker",
        description: "Pick fruit.",
        category: "agriculture",
        location: "Cairns",
        company: "Farm",
        salary: 30,
        duration: "3 months",
      })
      .select("id")
      .single()
  );
  const { id: application } = await must(
    applicant.db
      .from("applications")
      .insert({ job_id: job, applicant_id: applicant.id, status: "PENDING" })
      .select("id")
      .single()
  );
  const contacts = (who: Member) =>
    rpc(who.db, "get_applicant_contacts", { p_job_id: job });
  expect(await contacts(author)).toEqual([
    { applicant_id: applicant.id, email: applicant.email },
  ]);
  expect(await contacts(stranger)).toEqual([]);
  expect(await contacts(applicant)).toEqual([]);
  await must(
    applicant.db
      .from("applications")
      .update({ status: "WITHDRAWN" })
      .eq("id", application)
      .select("id")
  );
  expect(await contacts(author)).toEqual([]);

  const refused = [
    stranger.db.rpc("remove_job", { p_job_id: job }),
    stranger.db.rpc("mark_offer_read_by_seller", {
      p_offer_id: NOBODY,
      p_seller_id: author.id,
    }),
    stranger.db.rpc("moderate_employer_review", {
      p_review_id: NOBODY,
      p_seen: "2026-01-01",
      p_status: "approved",
    }),
  ];
  for (const { error } of await Promise.all(refused)) {
    expect(error?.code).toBe("42501");
  }
  expect(await rpc(stranger.db, "is_admin", { user_id: author.id }) as unknown).toBe(false);
});

test("the cookie page names everything a member's browser keeps", async ({
  browser,
}) => {
  const page = await openPage(browser);
  const seen = await noteStorage(page);
  await signInOn(page, await newMember("Keeper"));
  await page.goto("/me/messages");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect
    .poll(() => [...seen])
    .toContain("localStorage backpacker-portal-auth");
  expect(unlisted(seen)).toEqual([]);
});

test("the VIN of a car is known only to its owner", async ({ browser }) => {
  const [owner, stranger] = await Promise.all([
    member("Owner"),
    member("Stranger"),
  ]);
  const car = await newListing(owner, {
    title: "Mazda Bongo",
    category: "vehicle",
    price: 4000,
  });
  await must(
    owner.db
      .from("listing_vehicle_details")
      .insert({
        listing_id: car,
        make: "Mazda",
        model: "Bongo",
        year: 2004,
        vin: "JM0TESTVIN0000001",
      })
      .select("listing_id")
  );
  const vins = (who: Pick<Member["db"], "from">) =>
    who.from("listing_vins").select("vin").eq("listing_id", car);

  // The advert is public, its VIN is not.
  for (const who of [anonymous(), stranger.db]) {
    const { data } = await who
      .from("listing_vehicle_details")
      .select("make, vin")
      .eq("listing_id", car);
    expect(data).toEqual([{ make: "Mazda", vin: null }]);
  }
  expect((await vins(anonymous())).error).toBeTruthy();
  expect((await vins(stranger.db)).data).toEqual([]);

  // Nobody else changes it either.
  await stranger.db
    .from("listing_vehicle_details")
    .update({ vin: "STOLEN" })
    .eq("listing_id", car);
  expect((await vins(owner.db)).data).toEqual([{ vin: "JM0TESTVIN0000001" }]);

  // The owner still sees it on the site, and it survives an edit.
  const page = await signInOn(await openPage(browser), owner);
  await page.goto(`/marketplace/listings/${car}`);
  await expect(page.getByText("JM0TESTVIN0000001")).toBeVisible();
  await must(
    owner.db
      .from("listing_vehicle_details")
      .update({ mileage_km: 210_000 })
      .eq("listing_id", car)
      .select("listing_id")
  );
  expect((await vins(owner.db)).data).toHaveLength(1);
  await must(
    owner.db
      .from("listing_vehicle_details")
      .update({ vin: "" })
      .eq("listing_id", car)
      .select("listing_id")
  );
  expect((await vins(owner.db)).data).toEqual([]);
});

test("nobody becomes a member of long standing by themselves", async () => {
  const someone = await member("Newcomer");
  const since = async () =>
    (await rpc(anonymous(), "member_trust", { p_member: someone.id }))[0]
      .member_since;
  const before = await since();
  await must(
    someone.db
      .from("users")
      .update({ created_at: "2001-01-01" })
      .eq("id", someone.id)
      .select("id")
  );
  expect(await since()).toBe(before);
});
