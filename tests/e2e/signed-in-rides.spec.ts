import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  expectClean,
  type Member,
  must,
  newMember,
  signIn,
} from "./signed-in-helpers";

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

const told = async (member: Member, kind: string) =>
  (
    await must(
      member.db
        .from("member_notifications")
        .select("params")
        .eq("kind", kind)
    )
  ).map((row) => row.params);

test("offers a ride, takes a passenger and cancels", async ({ browser }) => {
  const id = randomUUID().slice(0, 8);
  const [driver, passenger, stranger] = await Promise.all([
    newMember(`Dana ${id}`),
    newMember(`Pavel ${id}`),
    newMember(`Stranger ${id}`),
  ]);
  const [driverPage, passengerPage] = await Promise.all([
    signIn(browser, driver),
    signIn(browser, passenger),
  ]);
  const from = `Auckland ${id}`;
  const title = `${from} → Rotorua`;

  await driverPage.goto("/rides/new");
  await driverPage.locator('main input[name="from"]').fill(from);
  await driverPage.locator('main input[name="to"]').fill("Rotorua");
  await driverPage.locator('main select[name="country"]').selectOption("NZ");
  await driverPage.locator('main input[name="date"]').fill(day(7));
  await driverPage.locator('main input[name="time"]').fill("09:30");
  await driverPage.locator('main input[name="seats"]').fill("2");
  await driverPage.locator('main input[name="contribution"]').fill("20");
  await driverPage.getByRole("button", { name: "Publish ride" }).click();
  await expect(driverPage).toHaveURL(/\/rides\/[0-9a-f-]{36}$/);
  await expect(driverPage.getByText("Nobody has asked yet.")).toBeVisible();
  const rideId = driverPage.url().split("/").pop() ?? "";

  await passengerPage.goto("/rides");
  await passengerPage.locator('main input[name="from"]').fill(id);
  await passengerPage
    .locator("main")
    .getByRole("button", { name: "Search" })
    .click();
  const found = passengerPage.getByTestId("rides-found").getByRole("link");
  await expect(found).toHaveCount(1);
  await found.click();
  await passengerPage
    .locator('main textarea[name="message"]')
    .fill("One backpack.");
  await passengerPage.getByRole("button", { name: "Send request" }).click();
  await expect(passengerPage.getByTestId("request-status")).toHaveText(
    "Waiting for an answer"
  );
  expect(await told(driver, "ride_request")).toEqual([{ title }]);

  // A stranger sees the ride, but no request, and can change nothing.
  expect(
    (await stranger.db.from("ride_requests").select("*")).data
  ).toEqual([]);
  const [request] = await must(
    driver.db.from("ride_requests").select("id").eq("ride_id", rideId)
  );
  expect(
    (
      await stranger.db.rpc("answer_ride_request", {
        p_request_id: request.id,
        p_accept: true,
      })
    ).error?.code
  ).toBe("42501");
  expect(
    (
      await stranger.db.rpc("withdraw_ride_request", {
        p_request_id: request.id,
      })
    ).error?.code
  ).toBe("42501");
  expect(
    (
      await passenger.db
        .from("ride_requests")
        .update({ status: "accepted" })
        .eq("id", request.id)
    ).error?.code
  ).toBe("42501");
  expect(
    (
      await stranger.db
        .from("rides")
        .update({ cancelled_at: new Date().toISOString() })
        .eq("id", rideId)
        .select("id")
    ).data
  ).toEqual([]);
  expect(
    (
      await stranger.db
        .from("ride_requests")
        .insert({ ride_id: rideId, member_id: passenger.id, seats: 1 })
    ).error?.code
  ).toBe("42501");

  // What was asked for stays, also before the driver answers.
  expect(
    (
      await driver.db
        .from("rides")
        .update({ to_town: "Wellington", contribution: 500 })
        .eq("id", rideId)
    ).error?.message
  ).toBe("ride_locked");

  // The page of the driver learns about the request by itself.
  await expect(driverPage.getByText("One backpack.")).toBeVisible();
  await driverPage
    .getByRole("button", { name: "Accept", exact: true })
    .click();
  await expect(driverPage.getByTestId("ride-request")).toContainText(
    "Accepted"
  );
  await expect(driverPage.getByText("1 seat free")).toBeVisible();
  expect(await told(passenger, "ride_accepted")).toEqual([{ title }]);

  // What the passenger agreed to stays.
  expect(
    (
      await driver.db
        .from("rides")
        .update({ departure_time: "11:00" })
        .eq("id", rideId)
    ).error?.message
  ).toBe("ride_locked");

  await driverPage.getByRole("button", { name: "Cancel the ride" }).click();
  await driverPage
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel the ride" })
    .click();
  await expect(
    driverPage.getByText("Cancelled", { exact: true })
  ).toBeVisible();
  await passengerPage.reload();
  await expect(
    passengerPage.getByText("Cancelled", { exact: true })
  ).toBeVisible();
  expect(await told(passenger, "ride_cancelled")).toEqual([{ title }]);
  expectClean(driverPage, passengerPage);
});
