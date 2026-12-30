import { expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/settings/supabase", () => ({ supabase: { rpc } }));

import { addPhotoCode, isPhotoCode, photoReply } from "./photo-codes";

it("makes a code that is free, for one advert and one person", async () => {
  rpc.mockResolvedValue({ error: null });
  const codes = new Set<string>();
  for (let n = 0; n < 50; n++) {
    const code = await addPhotoCode();
    // The form the database accepts, without 0, O, 1, I and L.
    expect(code).toMatch(/^PHOTO-[2-9A-HJKMNP-Z]{8}$/);
    expect(isPhotoCode({ code })).toBe(true);
    codes.add(code);
  }
  expect(codes.size).toBe(50);
  expect(rpc).toHaveBeenLastCalledWith("admin_add_boost_discount", {
    p_code: [...codes].at(-1),
    p_percent: 100,
    p_kind: "listing",
    p_people: 1,
    p_ends_on: null,
  });
});

it("gives no code that the database refused", async () => {
  rpc.mockResolvedValue({ error: new Error("no") });
  await expect(addPhotoCode()).rejects.toThrow("no");
});

it("does not count other codes and discounts for everybody", () => {
  expect(isPhotoCode({ code: "START" })).toBe(false);
  expect(isPhotoCode({ code: null })).toBe(false);
});

it("says in the reply what the code gives", () => {
  const reply = photoReply("PHOTO-ABC", 7);
  expect(reply).toContain("PHOTO-ABC");
  expect(reply).toContain("promoted for 7 days");
});
