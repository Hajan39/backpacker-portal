import { expect, test } from "@playwright/test";
import { anonymous, done, makeAdmin, member, must } from "./signed-in-helpers";

test("admin-hidden listings no longer expose locations or vehicle details", async () => {
  const [owner, reader, moderator] = await Promise.all([
    member("Listing owner"),
    member("Listing reader"),
    member("Listing moderator"),
  ]);
  makeAdmin(moderator.id);

  const listing = await must(
    owner.db
      .from("listings")
      .insert({
        owner_id: owner.id,
        title: "Synthetic vehicle",
        description: "Test-only listing",
        category: "vehicle",
        condition: "good",
        photos: [],
        status: "for_sale",
      })
      .select("id")
      .single()
  );
  const id = listing.id;

  await done(
    owner.db.from("listing_locations").insert({
      listing_id: id,
      country: "CZ",
      city: "Test City",
      latitude: 50,
      longitude: 15,
      is_primary: true,
    })
  );
  await done(
    owner.db.from("listing_vehicle_details").insert({
      listing_id: id,
      make: "Test Make",
      model: "Test Model",
      year: 2020,
      mileage_km: 12345,
      vin: "1ABCDEFGHJKLMNPRS",
      inspection_notes: "Synthetic test data",
      equipment: ["test"],
    })
  );

  const location = (db: typeof owner.db) =>
    must(
      db
        .from("listing_locations")
        .select("latitude, longitude")
        .eq("listing_id", id)
    );
  const vehicle = (db: typeof owner.db) =>
    must(
      db
        .from("listing_vehicle_details")
        .select("vin, make, model")
        .eq("listing_id", id)
    );

  // A visible listing shows its place and car. The VIN is kept elsewhere, for
  // the owner alone.
  expect(await location(anonymous())).toEqual([
    { latitude: 50, longitude: 15 },
  ]);
  expect(await vehicle(anonymous())).toEqual([
    { vin: null, make: "Test Make", model: "Test Model" },
  ]);

  await done(
    moderator.db.rpc("admin_hide", {
      p_type: "listing",
      p_id: id,
      p_reason: "Synthetic moderation test",
    })
  );

  // The hidden record is not available to anonymous or unrelated members.
  expect(await location(anonymous())).toEqual([]);
  expect(await vehicle(anonymous())).toEqual([]);
  expect(await location(reader.db)).toEqual([]);
  expect(await vehicle(reader.db)).toEqual([]);

  // The owner retains access to their own hidden listing.
  expect(await location(owner.db)).toEqual([
    { latitude: 50, longitude: 15 },
  ]);
  expect(await vehicle(owner.db)).toEqual([
    { vin: null, make: "Test Make", model: "Test Model" },
  ]);

  const vins = (db: typeof owner.db) =>
    must(db.from("listing_vins").select("vin").eq("listing_id", id));
  expect(await vins(owner.db)).toEqual([{ vin: "1ABCDEFGHJKLMNPRS" }]);
  expect(await vins(reader.db)).toEqual([]);

  // Restoring the listing makes the public details available again.
  await done(
    moderator.db.rpc("admin_restore", {
      p_type: "listing",
      p_id: id,
    })
  );
  expect(await location(anonymous())).toHaveLength(1);
  expect(await vehicle(anonymous())).toHaveLength(1);
});
