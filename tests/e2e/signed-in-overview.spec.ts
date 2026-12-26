import { expect, test } from "@playwright/test";
import {
  expectClean,
  type Member,
  must,
  newMember,
  signIn,
} from "./signed-in-helpers";

const day = (ahead: number) =>
  new Date(Date.now() + ahead * 86_400_000).toISOString().slice(0, 10);

const newJob = async (author: Member, title: string) =>
  (
    await must(
      author.db
        .from("jobs")
        .insert({
          author_id: author.id,
          title,
          description: "Pick fruit.",
          category: "agriculture",
          location: "Cairns",
          company: "Farm",
          salary: 30,
          duration: "3 months",
        })
        .select("id")
        .single()
    )
  ).id as string;

const newListing = async (owner: Member, title: string) =>
  (
    await must(
      owner.db
        .from("listings")
        .insert({
          owner_id: owner.id,
          title,
          description: "Used for one summer.",
          category: "camping",
          condition: "good",
          photos: [],
          status: "for_sale",
        })
        .select("id")
        .single()
    )
  ).id as string;

test("the home page shows each member their own things and nobody else's", async ({
  browser,
}) => {
  const [ann, ben, eve] = await Promise.all(
    ["Ann", "Ben", "Eve"].map(newMember)
  );
  const pages = await Promise.all(
    [ann, ben, eve].map((member) => signIn(browser, member))
  );
  const [annPage, benPage, evePage] = pages;

  const [job, tent] = await Promise.all([
    newJob(ann, "Ann's orchard"),
    newListing(ann, "Ann's tent"),
    newListing(ben, "Ben's stove"),
  ]);
  const { id: ride } = await must(
    ann.db
      .from("rides")
      .insert({
        driver_id: ann.id,
        from_town: "Cairns",
        to_town: "Darwin",
        country_code: "AU",
        departure_date: day(5),
        departure_time: "08:00",
        seats: 3,
      })
      .select("id")
      .single()
  );
  await must(
    ann.db
      .from("travel_plans")
      .insert({ owner_id: ann.id, title: "Ann's trip", start_date: day(9) })
      .select("id")
  );
  await Promise.all([
    must(
      ben.db
        .from("applications")
        .insert({ job_id: job, applicant_id: ben.id, status: "PENDING" })
        .select("id")
    ),
    must(
      ben.db
        .from("listing_offers")
        .insert({
          listing_id: tent,
          buyer_id: ben.id,
          offered_price: 40,
          currency: "EUR",
        })
        .select("id")
    ),
    must(
      ben.db
        .from("ride_requests")
        .insert({ ride_id: ride, member_id: ben.id, seats: 1 })
        .select("id")
    ),
  ]);

  await Promise.all(pages.map((page) => page.goto("/")));

  // Ann has to answer all three.
  await expect(annPage.getByTestId("todo-applicants")).toHaveAttribute(
    "href",
    `/me/jobs/${job}`
  );
  await expect(annPage.getByTestId("todo-offers")).toHaveAttribute(
    "href",
    `/me/listings/${tent}`
  );
  await expect(annPage.getByTestId("todo-seats")).toHaveAttribute(
    "href",
    `/rides/${ride}`
  );
  await expect(annPage.getByTestId("mine-jobs")).toContainText("orchard");
  await expect(annPage.getByTestId("mine-listings")).toContainText("tent");
  await expect(annPage.getByTestId("mine-rides")).toContainText("Darwin");
  await expect(annPage.getByTestId("mine-plans")).toContainText("trip");
  await expect(annPage.getByTestId("mine-applications")).toHaveCount(0);

  // Ben waits for her.
  await expect(benPage.getByTestId("mine-applications")).toContainText(
    "Ann's orchard"
  );
  await expect(benPage.getByTestId("mine-offersMade")).toContainText(
    "Ann's tent"
  );
  await expect(benPage.getByTestId("mine-rides")).toContainText("Darwin");
  await expect(benPage.getByTestId("mine-listings")).toContainText("stove");
  await expect(benPage.getByTestId("mine-listings")).not.toContainText("tent");
  await expect(benPage.getByTestId("mine-jobs")).toHaveCount(0);
  await expect(benPage.getByTestId("todo-offers")).toHaveCount(0);

  // Eve has nothing, whatever the others do.
  const board = evePage.getByTestId("member-board");
  await expect(board.getByRole("link").first()).toBeVisible();
  await expect(evePage.locator('[data-testid^="mine-"]')).toHaveCount(0);
  await expect(evePage.locator('[data-testid^="todo-"]')).toHaveCount(0);

  // The seller suggests a price: now it is Ben's turn.
  await must(
    ann.db
      .from("listing_offers")
      .update({ counter_price: 45 })
      .eq("listing_id", tent)
      .select("id")
  );
  await Promise.all([annPage.reload(), benPage.reload()]);
  await expect(benPage.getByTestId("todo-counter")).toContainText("Ann's tent");
  await expect(annPage.getByTestId("todo-seats")).toBeVisible();
  await expect(annPage.getByTestId("todo-offers")).toHaveCount(0);

  for (const page of pages) {
    await expect(page.getByTestId("member-board").getByRole("alert")).toHaveCount(0);
  }
  expectClean(...pages);
});
