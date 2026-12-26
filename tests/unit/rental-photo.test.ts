// @vitest-environment node
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanPhoto, POST } from "../../api/rental-photo";
import currencies from "../../src/assets/Common-Currency.json";

const RENTAL = "11111111-1111-4111-8111-111111111111";
const NAME = `${RENTAL}/handover-22222222-2222-4222-8222-222222222222-33333333-3333-4333-8333-333333333333.jpg`;

const picture = (width = 60, height = 40) =>
  sharp({ create: { width, height, channels: 3, background: "#a33" } });
/** As from a phone: turned on its side, with the place it was taken. */
const fromPhone = () =>
  picture()
    .withExif({
      IFD0: { Model: "Secret Phone" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "49/1 11/1 0/1" },
    })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();

describe("a photo of a rental", () => {
  it("is drawn again without anything but the picture", async () => {
    const original = await fromPhone();
    expect((await sharp(original).metadata()).exif).toBeDefined();
    const clean = await cleanPhoto(original);
    const seen = await sharp(clean as Buffer).metadata();
    expect(seen).toMatchObject({ format: "jpeg", width: 40, height: 60 });
    expect(seen.exif).toBeUndefined();
    expect(seen.icc).toBeUndefined();
  });

  it("loses what was hidden behind the picture", async () => {
    const script = "<script>alert(1)</script>";
    const file = Buffer.concat([await fromPhone(), Buffer.from(script)]);
    const clean = await cleanPhoto(file);
    expect(clean).not.toBeNull();
    expect(clean?.includes(script)).toBe(false);
  });

  it("is made smaller when it is too big", async () => {
    const big = await picture(3000, 1500).jpeg().toBuffer();
    expect(
      await sharp((await cleanPhoto(big)) as Buffer).metadata()
    ).toMatchObject({ width: 2000, height: 1000 });
  });

  it("has to be a whole JPEG", async () => {
    const jpeg = await picture(600, 600).jpeg().toBuffer();
    const files = [
      Buffer.from("<html></html>"),
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]),
      await picture().png().toBuffer(),
      jpeg.subarray(0, jpeg.length / 2),
      Buffer.alloc(0),
    ];
    for (const [index, file] of files.entries()) {
      expect(await cleanPhoto(file), `file ${index}`).toBeNull();
    }
  });
});

describe("api/rental-photo", () => {
  const fetched = vi.fn();
  beforeEach(() => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
    fetched.mockReset();
    vi.stubGlobal("fetch", fetched);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const send = (
    body: BodyInit,
    { query = `rental=${RENTAL}&stage=handover`, token = "member" } = {}
  ) =>
    POST(
      new Request(`https://site.test/api/rental-photo?${query}`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body,
      })
    );

  it("asks as the member and stores under the name it is given", async () => {
    fetched
      .mockResolvedValueOnce(Response.json(NAME))
      .mockResolvedValueOnce(Response.json({}));
    const response = await send(new Uint8Array(await fromPhone()));
    expect(response.status).toBe(201);
    const [[ask, asked], [store, stored]] = fetched.mock.calls;
    expect(ask).toBe("https://db.test/rest/v1/rpc/reserve_rental_photo");
    expect(asked.headers.Authorization).toBe("Bearer member");
    expect(store).toBe(
      `https://db.test/storage/v1/object/rental-photos/${NAME}`
    );
    expect(stored.headers.Authorization).toBe("Bearer service");
    expect((await sharp(stored.body).metadata()).exif).toBeUndefined();
  });

  it("stores nothing when the database or the photo says no", async () => {
    fetched.mockResolvedValueOnce(
      Response.json({ message: "rental_not_found" }, { status: 403 })
    );
    const refused = await send(new Uint8Array(await fromPhone()));
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "rental_not_found" });
    fetched.mockResolvedValueOnce(Response.json(NAME));
    expect((await send("<html></html>")).status).toBe(415);
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it("stores nothing when a blocked member is refused by the reservation RPC", async () => {
    fetched.mockResolvedValueOnce(
      Response.json({ message: "account_blocked" }, { status: 403 })
    );
    const refused = await send(new Uint8Array(await fromPhone()));
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "account_blocked" });
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it("does not even ask for a request that makes no sense", async () => {
    expect((await send("x", { token: "" })).status).toBe(401);
    expect((await send("x", { query: "rental=1&stage=return" })).status).toBe(400);
    expect(
      (await send("x", { query: `rental=${RENTAL}&stage=../x` })).status
    ).toBe(400);
    expect((await send(new Uint8Array(4_000_001))).status).toBe(413);
    expect(fetched).not.toHaveBeenCalled();
  });
});

it("the database knows the same currencies as the site", () => {
  const sql = readFileSync(
    "supabase/migrations/20261224200000_rental_hardening.sql",
    "utf8"
  );
  const list = sql.slice(sql.indexOf("array["), sql.indexOf("]);"));
  expect(list.match(/[A-Z]{3}/g)?.sort()).toEqual(
    Object.keys(currencies).sort()
  );
});
