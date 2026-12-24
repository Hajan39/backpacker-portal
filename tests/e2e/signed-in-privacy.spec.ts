import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { anonymous, type Member, member, must } from "./signed-in-helpers";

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
  expect(await profile(hidden.db)).toHaveLength(1);

  await must(
    partner.db
      .from("conversations")
      .insert({ type: "USER", participant_ids: [partner.id, hidden.id] })
      .select("id")
  );
  const [known] = await profile(partner.db);
  expect(known).toMatchObject({ name: "Hidden", email: "", bio: null });
  expect(await profile(stranger.db)).toEqual([]);
  expect((await stranger.db.rpc("deals_with", { p_member: hidden.id })).error).not.toBeNull();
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
