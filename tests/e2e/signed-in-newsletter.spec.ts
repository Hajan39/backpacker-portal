import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { anonymous, member, must, service } from "./signed-in-helpers";

const filters = (country: string) => ({ country });

const email = (label: string) =>
  `newsletter-${label}-${randomUUID()}@example.test`;

// The generated database types predate the newsletter confirmation columns.
const admin = () => service() as unknown as SupabaseClient;

const subscriber = async (
  address: string,
  values: Record<string, unknown> = {}
) =>
  must(
    admin()
      .from("newsletter_subscribers")
      .insert({ email: address, ...values })
      .select("id")
      .single()
  );

const readSubscriber = async (address: string) =>
  must(
    admin()
      .from("newsletter_subscribers")
      .select("email, user_id, filters, confirmed_at, unsubscribed_at")
      .eq("email", address)
      .single()
  );

test("anonymous newsletter requests never reveal subscription state", async () => {
  const active = email("active");
  const pending = email("pending");
  const unsubscribed = email("unsubscribed");
  const unknown = email("unknown");
  const now = new Date().toISOString();

  await subscriber(active, {
    confirmed_at: now,
    filters: { q: "owner preference", country: "NZ" },
  });
  await subscriber(pending, {
    filters: filters("DE"),
  });
  await subscriber(unsubscribed, {
    confirmed_at: now,
    unsubscribed_at: now,
    filters: filters("FR"),
  });

  const anon = anonymous();
  const addresses = [active, pending, unsubscribed, unknown];
  const responses = await Promise.all(
    addresses.map((p_email) =>
      anon.rpc("subscribe_newsletter", {
        p_email,
        p_source: "security-test",
        p_filters: filters("AU"),
      })
    )
  );

  expect(responses.map(({ error }) => error)).toEqual([
    null,
    null,
    null,
    null,
  ]);
  expect(responses.map(({ data }) => data)).toEqual([
    "confirm",
    "confirm",
    "confirm",
    "confirm",
  ]);

  const activeRow = await readSubscriber(active);
  expect(new Date(activeRow.confirmed_at).toISOString()).toBe(now);
  expect(activeRow.unsubscribed_at).toBeNull();
  expect(activeRow.filters).toEqual({
    q: "owner preference",
    country: "NZ",
  });

  const pendingRow = await readSubscriber(pending);
  expect(pendingRow.confirmed_at).toBeNull();
  expect(pendingRow.unsubscribed_at).toBeNull();
  expect(pendingRow.filters).toEqual(filters("AU"));

  const unsubscribedRow = await readSubscriber(unsubscribed);
  expect(unsubscribedRow.confirmed_at).toBeNull();
  expect(unsubscribedRow.unsubscribed_at).toBeNull();
  expect(unsubscribedRow.filters).toEqual(filters("AU"));

  const unknownRow = await readSubscriber(unknown);
  expect(unknownRow.confirmed_at).toBeNull();
  expect(unknownRow.user_id).toBeNull();
});

test("only the signed-in owner can change a confirmed subscription", async () => {
  const owner = await member("Newsletter owner");
  const stranger = await member("Newsletter stranger");
  const own = await owner.db.rpc("subscribe_newsletter", {
    p_email: owner.email,
    p_source: "security-test",
    p_filters: filters("NZ"),
  });

  expect(own.error).toBeNull();
  expect(own.data).toBe("subscribed");

  const created = await readSubscriber(owner.email);
  expect(created.user_id).toBe(owner.id);
  expect(created.confirmed_at).not.toBeNull();
  expect(created.filters).toEqual(filters("NZ"));

  const other = await stranger.db.rpc("subscribe_newsletter", {
    p_email: owner.email,
    p_source: "security-test",
    p_filters: filters("US"),
  });
  expect(other.error).toBeNull();
  expect(other.data).toBe("confirm");
  expect(await readSubscriber(owner.email)).toMatchObject({
    user_id: owner.id,
    filters: filters("NZ"),
  });

  const updated = await owner.db.rpc("subscribe_newsletter", {
    p_email: owner.email,
    p_source: "security-test",
    p_filters: filters("AU"),
  });
  expect(updated.error).toBeNull();
  expect(updated.data).toBe("subscribed");
  expect(await readSubscriber(owner.email)).toMatchObject({
    user_id: owner.id,
    filters: filters("AU"),
  });

  const unchanged = await owner.db.rpc("subscribe_newsletter", {
    p_email: owner.email,
    p_source: "security-test",
  });
  expect(unchanged.error).toBeNull();
  expect(unchanged.data).toBe("already");
  expect(await readSubscriber(owner.email)).toMatchObject({
    user_id: owner.id,
    filters: filters("AU"),
  });
});

test("concurrent anonymous requests create only one subscription", async () => {
  const address = email("race");
  const anon = anonymous();

  const responses = await Promise.all(
    Array.from({ length: 4 }, () =>
      anon.rpc("subscribe_newsletter", {
        p_email: address,
        p_source: "security-test",
      })
    )
  );

  expect(responses.map(({ error }) => error)).toEqual([
    null,
    null,
    null,
    null,
  ]);
  expect(responses.map(({ data }) => data)).toEqual([
    "confirm",
    "confirm",
    "confirm",
    "confirm",
  ]);

  const rows = await must(
    admin()
      .from("newsletter_subscribers")
      .select("id")
      .eq("email", address)
  );
  expect(rows).toHaveLength(1);
});

test("the digest finds the language of a member and of a guest", async () => {
  const reader = await member("Newsletter reader");
  await must(
    reader.db
      .from("member_contact")
      .upsert({ user_id: reader.id, language: "de" }, { onConflict: "user_id" })
      .select("user_id")
  );
  const guest = email("language");
  await subscriber(guest, { language: "cs" });
  await reader.db.rpc("subscribe_newsletter", { p_email: reader.email });

  // The same question api/send-job-alerts.ts asks.
  const rows = await must(
    admin()
      .from("newsletter_subscribers")
      .select("email, language, member:users(contact:member_contact(language))")
      .in("email", [guest, reader.email])
  );
  expect(rows).toHaveLength(2);
  expect(rows).toEqual(
    expect.arrayContaining([
      { email: guest, language: "cs", member: null },
      {
        email: reader.email,
        language: null,
        member: { contact: { language: "de" } },
      },
    ])
  );
});
