import { execFileSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { type Browser, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.VITE_SUPABASE_URL ?? "";
const KEY = process.env.VITE_SUPABASE_ANON_KEY ?? "";

const EMAIL_LABEL = /email/i;

export type Member = {
  id: string;
  email: string;
  password: string;
  /** Same rights as the member has in the app: anon key + their session. */
  db: SupabaseClient;
};

/** Every error the page itself reports; a flow that "works" must be clean. */
const pageErrors = new WeakMap<Page, string[]>();

export async function newMember(name: string): Promise<Member> {
  const email = `member-${randomUUID()}@example.test`;
  const password = `Aa1-${randomUUID()}`;
  const db = createClient(URL, KEY, { auth: { persistSession: false } });
  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } },
  });
  if (error || !data.user) {
    throw error ?? new Error("sign-up returned no user");
  }
  return { id: data.user.id, email, password, db };
}

export async function openPage(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  const errors: string[] = [];
  pageErrors.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    // 406 is PostgREST's "no such row" for .single(), which the app handles.
    if (
      response.url().startsWith(URL) &&
      response.status() >= 400 &&
      response.status() !== 406
    ) {
      const { pathname, search } = new globalThis.URL(response.url());
      errors.push(
        `${response.status()} ${response.request().method()} ${pathname}${search}`
      );
    }
  });
  // Nothing leaves the machine: no maps, fonts or analytics from outside.
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort()
  );
  await page.addLocatorHandler(
    page.getByRole("button", { name: "Essential Only" }),
    (button) => button.click()
  );
  return page;
}

export const signIn = async (browser: Browser, member: Member) =>
  signInOn(await openPage(browser), member);

export async function signInOn(
  page: Page,
  member: Member,
  site = "",
  shown = true
): Promise<Page> {
  await page.goto(`${site}/`);
  await page.locator('header [data-auth="login"]').click();
  await page.getByLabel(EMAIL_LABEL).first().fill(member.email);
  await page.locator('input[type="password"]').fill(member.password);
  await page.getByTestId("login-submit").click();
  await expect(page.locator('header [data-auth="login"]')).toHaveCount(0);
  // The profile row is created on the first sign-in.
  await expect
    .poll(async () => (await member.db.rpc("get_my_profile")).data?.length ?? 0)
    .toBeGreaterThan(0);
  // A new profile is hidden, and most flows are about members who can be found.
  if (shown) {
    const { error } = await member.db
      .from("users")
      .update({ is_visible_in_community: true })
      .eq("id", member.id)
      .is("is_visible_in_community", null);
    expect(error).toBeNull();
  }
  return page;
}

export function expectClean(...pages: Page[]) {
  for (const page of pages) {
    expect(pageErrors.get(page)).toEqual([]);
  }
}

/** The refusals a test asks for, and nothing else. */
export function expectOnlyErrors(page: Page, errors: string[]) {
  expect(pageErrors.get(page)).toEqual(errors);
}

/** The server refuses to sign out an account that no longer exists. Its answer
 * may come after the page already shows a guest. */
export async function expectOnlyGoneAccount(page: Page) {
  await expect
    .poll(() => pageErrors.get(page))
    .toEqual(["403 POST /auth/v1/logout?scope=local"]);
}

export async function must<T>(
  query: PromiseLike<{ data: T; error: { message: string } | null }>
): Promise<NonNullable<T>> {
  const { data, error } = await query;
  if (error || data === null || data === undefined) {
    throw new Error(error?.message ?? "no data");
  }
  return data as NonNullable<T>;
}

/** A write that returns nothing. */
export async function done(
  query: PromiseLike<{ error: { message: string } | null }>
): Promise<void> {
  const { error } = await query;
  if (error) {
    throw new Error(error.message);
  }
}

/** The server itself, with its own key of the throwaway database. */
export const service = () =>
  createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY ?? "", {
    auth: { persistSession: false },
  });

/** Whoever opens the API without an account. */
export const anonymous = () =>
  createClient(
    process.env.VITE_SUPABASE_URL ?? "",
    process.env.VITE_SUPABASE_ANON_KEY ?? "",
    { auth: { persistSession: false } }
  );

/** The site creates the profile at the first sign-in; not everybody signs in. */
export async function member(name: string): Promise<Member> {
  const created = await newMember(name);
  await must(
    created.db
      .from("users")
      .insert({
        id: created.id,
        email: created.email,
        name,
        is_visible_in_community: true,
      })
      .select("id")
  );
  return created;
}

/** Straight into the database of the throwaway stack (scripts/e2e/start-supabase.sh). */
function sql(command: string) {
  execFileSync("docker", [
    "exec",
    "supabase_db_e2e",
    "psql",
    "-U",
    "postgres",
    "-d",
    "postgres",
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    command,
  ]);
}

/** No member can make themselves an admin. */
export const makeAdmin = (id: string) =>
  sql(`update public.users set role = 'ADMIN' where id = '${id}'`);

/** The schema comes without rows, so the prices have to be put in. */
export const sellPromotion = () =>
  sql(`insert into public.boost_prices (kind, amount, currency, days, on_sale)
    values ('listing', 9900, 'CZK', 7, true), ('job', 9900, 'CZK', 30, true)
    on conflict (kind) do update set amount = 9900, on_sale = true`);

/** The database of the throwaway stack, past every rule. */
export const ask = (sql: string) =>
  execFileSync(
    "docker",
    // biome-ignore format: one command
    ["exec", "supabase_db_e2e", "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-Atc", sql],
    { encoding: "utf8" }
  ).trim();

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** What an authenticator app shows for this key (RFC 6238). */
export function appCode(key: string, secondsAhead = 0): string {
  const bits = [...key]
    .map((char) => BASE32.indexOf(char).toString(2).padStart(5, "0"))
    .join("");
  const secret = Buffer.from(
    (bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2))
  );
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(
    BigInt(Math.floor((Date.now() / 1000 + secondsAhead) / 30))
  );
  const hash = createHmac("sha1", secret).update(counter).digest();
  const at = hash[19] % 16;
  const number = hash.readUInt32BE(at) % 2 ** 31;
  return String(number % 1_000_000).padStart(6, "0");
}

/** Something a member sells. */
export async function newListing(
  seller: Member,
  values: { title: string; category: string; price: number }
): Promise<string> {
  const listing = await must(
    seller.db
      .from("listings")
      .insert({
        owner_id: seller.id,
        title: values.title,
        description: "Used for one summer, no damage.",
        category: values.category,
        condition: "good",
        photos: [],
        status: "for_sale",
      })
      .select("id")
      .single()
  );
  await must(
    seller.db
      .from("listing_sales")
      .insert({ listing_id: listing.id, price: values.price, currency: "EUR" })
      .select("id")
  );
  return listing.id;
}
