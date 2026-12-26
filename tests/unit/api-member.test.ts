import { afterEach, expect, it, vi } from "vitest";
import { memberOf } from "../../api/_member.ts";

const ID = "00000000-0000-4000-8000-000000000001";
const token = (aal?: string) =>
  `x.${Buffer.from(JSON.stringify({ aal })).toString("base64url")}.y`;
const APP = [{ status: "verified" }];

const ask = (bearer: string, factors?: { status: string }[], role = "ADMIN") => {
  vi.stubEnv("SUPABASE_URL", "https://x.supabase.co");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "key");
  vi.stubGlobal("fetch", (url: string) =>
    Promise.resolve(
      Response.json(
        url.includes("/auth/v1/user")
          ? { id: ID, factors }
          : url.includes("account_blocks")
            ? []
            : [{ role }]
      )
    )
  );
  return memberOf(
    new Request("https://x", { headers: { Authorization: `Bearer ${bearer}` } })
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  ["no app", token("aal1"), undefined, true],
  ["an app not finished", token("aal1"), [{ status: "unverified" }], true],
  ["an app, password only", token("aal1"), APP, false],
  ["an app, a token without a level", token(), APP, false],
  ["an app, an unreadable token", "nonsense", APP, false],
  ["an app and its code", token("aal2"), APP, true],
])("an administrator with %s", async (_name, bearer, factors, admin) => {
  expect(await ask(bearer, factors)).toEqual({ id: ID, admin });
});

it("the code makes no administrator of a member", async () => {
  expect(await ask(token("aal2"), APP, "USER")).toEqual({ id: ID, admin: false });
});
