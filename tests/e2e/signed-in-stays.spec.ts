import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { anonymous, expectClean, must, newMember, signIn } from "./signed-in-helpers";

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

  // The overview shows it to both: as mine, and as new from somebody else.
  await Promise.all([hostPage, travellerPage].map((page) => page.goto("/")));
  await expect(hostPage.getByTestId("mine-stays")).toContainText(title);
  await expect(
    travellerPage.getByTestId("new-stays").getByRole("link", { name: title })
  ).toHaveAttribute("href", `/stays/${stay}`);
  await expect(travellerPage.getByTestId("mine-stays")).toHaveCount(0);
  await expect(
    hostPage.getByTestId("member-board").getByRole("link", { name: title })
  ).toHaveCount(1);

  // Only its owner changes it; a guest does not learn whose it is.
  const hacked = traveller.db.from("stay_offers").update({ title: "Mine now" });
  expect(await must(hacked.eq("id", stay).select("id"))).toEqual([]);
  const guest = anonymous();
  expect(await must(guest.from("stay_offers").select("id").eq("id", stay))).toHaveLength(1);
  expect((await guest.from("stay_offers").select("owner_id")).error?.code).toBe("42501");

  await hostPage.goto(`/stays/${stay}`);
  await hostPage.getByRole("button", { name: "Take off the site" }).click();
  await expect(hostPage.getByText("Not on the site now")).toBeVisible();
  expect(await must(guest.from("stay_offers").select("id").eq("id", stay))).toEqual([]);
  expectClean(hostPage, travellerPage);
});
