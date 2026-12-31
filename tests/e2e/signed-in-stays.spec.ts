import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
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

test("photos belong to the host, do not tell who it is and go with the offer", async ({
  browser,
}) => {
  const id = randomUUID().slice(0, 8);
  const [host, other] = await Promise.all([
    newMember(`Host ${id}`),
    newMember(`Other ${id}`),
  ]);
  const page = await signIn(browser, host);
  await page.goto("/stays/new");
  await page.getByLabel("What for").selectOption("free");
  await page.getByLabel("Heading").fill(`Couch ${id}`);
  await page.getByLabel("Town").fill(`Nelson ${id}`);
  await page.getByLabel("Country").selectOption("NZ");
  await page.getByLabel("Description").fill("A quiet couch near the beach.");
  const photo = async (background: string) => ({
    name: "image.jpg",
    mimeType: "image/jpeg",
    buffer: await sharp({ create: { width: 60, height: 40, channels: 3, background } })
      .withExif({ IFD3: { GPSLatitudeRef: "S", GPSLatitude: "41/1 16/1 0/1" } })
      .jpeg()
      .toBuffer(),
  });
  await page
    .locator('input[type="file"]')
    .setInputFiles([await photo("#0a0"), await photo("#00a")]);
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page).toHaveURL(/\/stays\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("img", { name: `Couch ${id}` })).toBeVisible();
  const stay = page.url().split("/").pop() ?? "";

  const guest = anonymous();
  const photosOf = async () =>
    (await must(guest.from("stay_offers").select("photos").eq("id", stay)))[0]
      ?.photos ?? [];
  const [first = "", second = ""] = await photosOf();
  expect(first).toMatch(/\/stays\/[0-9a-f-]{36}\.jpg$/);
  expect(first + second).not.toContain(host.id);
  const file = await page.request.get(first);
  expect(file.ok()).toBe(true);
  expect((await sharp(await file.body()).metadata()).exif).toBeUndefined();

  // Another member neither lists, deletes, replaces nor shows them.
  const names = [first, second].map((url) => url.split("/").pop() ?? "");
  const theirs = other.db.storage.from("stays");
  expect((await theirs.list()).data).toEqual([]);
  expect((await theirs.remove(names)).data ?? []).toEqual([]);
  const { buffer } = await photo("#a00");
  const type = { contentType: "image/jpeg" };
  const refused = await Promise.all([
    theirs.upload(names[0] ?? "", buffer, { ...type, upsert: true }),
    theirs.upload(`${host.id}/${randomUUID()}.jpg`, buffer, type),
    guest.storage.from("stays").upload(`${randomUUID()}.jpg`, buffer, type),
  ]);
  for (const { error } of refused) {
    expect(error).not.toBeNull();
  }
  const stolen = await other.db.from("stay_offers").insert({
    owner_id: other.id,
    kind: "free",
    title: "Not my photo",
    description: "A photo of somebody else.",
    town: "Nelson",
    country_code: "NZ",
    place: "couch",
    guests: 1,
    photos: [first],
  });
  expect(stolen.error?.message).toBe("bad_photo");

  // What is taken off is deleted, and the rest goes with the offer.
  const mine = async () =>
    (await must(host.db.storage.from("stays").list())).map(({ name }) => name);
  await page.getByRole("link", { name: "Change the offer" }).click();
  await page.getByRole("button", { name: "Remove 1" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("On the site until")).toBeVisible();
  expect(await photosOf()).toEqual([second]);
  await expect.poll(mine).toEqual([names[1]]);
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/stays$/);
  await expect.poll(mine).toEqual([]);
  expectClean(page);
});
