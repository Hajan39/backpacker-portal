import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  anonymous,
  expectClean,
  member,
  must,
  newMember,
  signIn,
} from "./signed-in-helpers";

test("offers a bed for help, and another member finds it", async ({ browser }) => {
  const id = randomUUID().slice(0, 8);
  const [host, traveller] = await Promise.all([
    newMember(`Hana ${id}`),
    newMember(`Tom ${id}`),
  ]);
  const [hostPage, travellerPage] = await Promise.all([
    signIn(browser, host),
    signIn(browser, traveller),
  ]);
  const title = `Bed on an orchard ${id}`;
  await hostPage.goto("/stays/new");
  await hostPage.getByLabel("Heading").fill(title);
  await hostPage.getByLabel("Town").fill(`Nelson ${id}`);
  await hostPage.getByLabel("Country").selectOption("NZ");
  await hostPage.getByLabel("Description").fill("A room in the house by the beach.");
  await hostPage.getByLabel("What the work is").fill("Feeding the chickens");
  await hostPage.getByLabel("Hours a week").fill("20");
  await hostPage.getByLabel("Days a week").fill("5");
  await hostPage.getByRole("button", { name: "Publish" }).click();
  await expect(hostPage).toHaveURL(/\/stays\/[0-9a-f-]{36}$/);
  await expect(hostPage.getByText("On the site until")).toBeVisible();
  const stay = hostPage.url().split("/").pop() ?? "";

  await travellerPage.goto("/stays");
  await travellerPage.getByLabel("Town").fill(id);
  await travellerPage.getByRole("link", { name: title }).click();
  await expect(travellerPage.getByRole("link", { name: `Hana ${id}` })).toBeVisible();
  await expect(travellerPage.getByRole("button", { name: "Send Message" })).toBeVisible();

  // Only its owner changes it; a guest does not learn whose it is.
  const hacked = traveller.db.from("stay_offers").update({ title: "Mine now" });
  expect(await must(hacked.eq("id", stay).select("id"))).toEqual([]);
  const guest = anonymous();
  expect(await must(guest.from("stay_offers").select("id").eq("id", stay))).toHaveLength(1);
  expect((await guest.from("stay_offers").select("owner_id")).error?.code).toBe("42501");

  await hostPage.getByRole("button", { name: "Take off the site" }).click();
  await expect(hostPage.getByText("Not on the site now")).toBeVisible();
  expect(await must(guest.from("stay_offers").select("id").eq("id", stay))).toEqual([]);
  expectClean(hostPage, travellerPage);
});

test("tells a member once about a new place that fits", async ({ browser }) => {
  const id = randomUUID().slice(0, 8);
  const [host, traveller] = await Promise.all([
    member(`Host ${id}`),
    newMember(`Guest ${id}`),
  ]);
  const page = await signIn(browser, traveller);
  await page.goto("/stays");
  await page.getByLabel("Country").selectOption("NZ");
  await page.getByLabel("Town").fill(`Motueka ${id}`);
  await expect(page.getByText(`in Motueka ${id} · New Zealand`)).toBeVisible();
  await page.getByRole("button", { name: "Tell me about new ones" }).click();
  await expect(
    page.getByText("Done. You will be told about new ones.")
  ).toBeVisible();

  const offer = (town: string) =>
    must(
      host.db
        .from("stay_offers")
        .insert({
          owner_id: host.id,
          kind: "free",
          title: "A bed by the sea",
          description: "A quiet room near the beach.",
          town,
          country_code: "NZ",
          place: "room",
          guests: 2,
        })
        .select("id")
        .single()
    );
  const told = (who: typeof host) =>
    must(
      who.db.from("member_notifications").select("link").eq("kind", "stay_match")
    );
  await offer(`Nelson ${id}`);
  expect(await told(traveller)).toEqual([]);
  const stay = await offer(`Motueka ${id}`);
  expect(await told(traveller)).toEqual([{ link: `/stays/${stay.id}` }]);
  expect(await told(host)).toEqual([]);

  const change = (values: { title?: string; ended_at?: string }) =>
    must(
      host.db.from("stay_offers").update(values).eq("id", stay.id).select("id")
    );
  await change({ title: "A bed by the river" });
  expect(await told(traveller)).toHaveLength(1);
  await change({ ended_at: new Date().toISOString() });
  expect(await told(traveller)).toEqual([]);
  expectClean(page);
});
