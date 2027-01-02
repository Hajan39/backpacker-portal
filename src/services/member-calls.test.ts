import type { User } from "@supabase/supabase-js";
import { beforeEach, expect, it, vi } from "vitest";
import { recordQueries } from "@/test/query-recorder";

const db = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  storage: { from: vi.fn() },
  auth: { getUser: vi.fn(), signOut: vi.fn() },
}));
const deliver = vi.hoisted(() => vi.fn());
const rentalPhotos = vi.hoisted(() => vi.fn());
vi.mock("@/settings/supabase", () => ({ supabase: db }));
vi.mock("@/services/notifications/notifications-service", () => ({
  deliverNotifications: deliver,
}));
vi.mock("@/services/rentals/rental-photos", () => ({
  deleteMyRentalPhotos: rentalPhotos,
}));

import { acceptOffer, updateOffer } from "./listings/listings-service";
import { MessagesService } from "./messages/messages-service";
import { requestRental } from "./rentals/rentals-service";
import { searchRides } from "./rides/rides-service";
import { deleteMyAccount, exportMyData } from "./user/account-service";
import { setBlocked } from "./user/blocking-service";
import { UserService } from "./user/user-service";

const me = { id: "me" } as User;
let calls: unknown[][];

/** What the database answers to queries, in turn. */
function answer(...results: Record<string, unknown>[]) {
  const recorded = recordQueries(...results);
  calls = recorded.calls;
  db.from.mockImplementation(recorded.from);
}

beforeEach(() => {
  vi.clearAllMocks();
  answer({ data: [], error: null });
  db.rpc.mockResolvedValue({ data: null, error: null });
  db.auth.getUser.mockResolvedValue({ data: { user: me }, error: null });
});

it("lifts the block the member made, not the one made against them", async () => {
  await setBlocked("me", "them", false);
  expect(calls).toContainEqual(["eq", "blocker_id", "me"]);
  expect(calls).toContainEqual(["eq", "blocked_id", "them"]);
  await setBlocked("me", "them", true);
  expect(calls).toContainEqual([
    "insert",
    { blocker_id: "me", blocked_id: "them" },
  ]);
});

it("tells a refused message from one that did not arrive", async () => {
  const refused = { code: "42501", message: "You cannot contact this member" };
  answer({ data: null, error: refused });
  await expect(
    MessagesService.sendMessage("c", { text: "Hi" } as never, me)
  ).rejects.toMatchObject({ cause: refused });
});

it("deletes the files before the account", async () => {
  const order: string[] = [];
  rentalPhotos.mockImplementation(async () => order.push("rental photos"));
  db.storage.from.mockImplementation((bucket: string) => {
    const pages = [[{ name: "a.jpg" }], []];
    return {
      list: async () => ({ data: pages.shift(), error: null }),
      remove: async (paths: string[]) => {
        order.push(`${bucket}: ${paths}`);
        return { data: paths, error: null };
      },
    };
  });
  db.rpc.mockImplementation(async (name: string) => {
    order.push(name);
    return { error: null };
  });
  await deleteMyAccount("me");
  expect(order).toEqual([
    "rental photos",
    "listings: me/a.jpg",
    "profiles: me/a.jpg",
    "stays: a.jpg",
    "delete_my_account",
  ]);
});

it("keeps the account when a file cannot be deleted", async () => {
  db.storage.from.mockReturnValue({
    list: async () => ({ data: [{ name: "a.jpg" }], error: null }),
    remove: async () => ({ data: null, error: { message: "down" } }),
  });
  await expect(deleteMyAccount("me")).rejects.toThrow("down");
  expect(db.rpc).not.toHaveBeenCalled();
});

it("gives the member everything the database exported", async () => {
  const data = { profile: { name: "Ann" }, messages: ["Hi"] };
  db.rpc.mockResolvedValue({ data, error: null });
  const text = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    void exportMyData().then((file) => reader.readAsText(file));
  });
  expect(JSON.parse(text)).toEqual(data);
});

it("accepts an offer at the very price that was shown", async () => {
  await acceptOffer("offer", 99.5, "EUR");
  expect(db.rpc).toHaveBeenCalledWith("accept_offer", {
    p_offer_id: "offer",
    p_price: 99.5,
    p_currency: "EUR",
  });
  expect(deliver).toHaveBeenCalled();
});

it("changes only an own offer that is still open", async () => {
  await updateOffer("offer", 80, "EUR");
  expect(calls).toContainEqual(["eq", "buyer_id", "me"]);
  expect(calls).toContainEqual(["eq", "status", "pending"]);
});

it("asks to borrow for the terms and with the message that were shown", async () => {
  await requestRental(
    "tent",
    "2030-01-01",
    "2030-01-03",
    { price_per_day: 10, deposit: 200, currency: "NZD" },
    "Is it dry?"
  );
  expect(db.rpc).toHaveBeenCalledWith("request_rental", {
    p_listing: "tent",
    p_first_day: "2030-01-01",
    p_last_day: "2030-01-03",
    p_price_per_day: 10,
    p_deposit: 200,
    p_currency: "NZD",
    p_message: "Is it dry?",
  });
  expect(deliver).toHaveBeenCalled();
});

it("does not offer a ride that was called off", async () => {
  await searchRides({ from: "", to: "", date: "" });
  expect(calls).toContainEqual(["is", "cancelled_at", null]);
});

it("never writes into a conversation that somebody else reads too", async () => {
  const group = { id: "group", participant_ids: ["me", "them", "third"] };
  answer(
    { data: [group], error: null },
    { data: { id: "new" }, error: null }
  );
  const ask = { type: "USER", participant_ids: ["them"] } as Parameters<
    typeof MessagesService.getOrCreateConversation
  >[0];
  expect(await MessagesService.getOrCreateConversation(ask, me)).toMatchObject({
    id: "new",
  });
  const pair = { id: "pair", participant_ids: ["them", "me"] };
  answer({ data: [group, pair], error: null });
  expect(await MessagesService.getOrCreateConversation(ask, me)).toBe(pair);
});

it("tells the other side about a new message", async () => {
  answer({ data: { id: "message" }, error: null });
  await MessagesService.sendMessage(
    "conversation",
    { conversation_id: "conversation", sender_id: "me", text: "Hi" },
    me
  );
  expect(deliver).toHaveBeenCalledTimes(1);
});

it("lists no hidden member, also when the function of the database fails", async () => {
  vi.spyOn(console, "warn").mockReturnValue(undefined);
  db.rpc.mockResolvedValue({ data: null, error: { message: "missing" } });
  await UserService.getPublicProfiles();
  expect(calls).toContainEqual(["eq", "is_visible_in_community", true]);
  expect(calls).toContainEqual(["is", "deleted_at", null]);
});
