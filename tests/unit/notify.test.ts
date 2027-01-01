import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notificationTexts } from "../../api/_notification-texts";
import { createPushKeys } from "../../src/utils/push-keys";
import { isPair, sendPush, vapidHeader } from "../../api/_push";
import handler from "../../api/notify";
import { collectNotificationTexts } from "../../scripts/build/notification-texts.mjs";

const MEMBER = "22222222-2222-4222-8222-222222222222";
const TOKEN = "11111111-1111-4111-8111-111111111111";
const item = {
  id: "22222222-2222-4222-8222-222222222222",
  kind: "offer_new",
  params: { title: "<b>Van</b>", price: 90, currency: "EUR" },
  link: "/me/listings/1",
  email: "seller@example.test",
  language: "de",
  unsubscribe_token: TOKEN,
  endpoints: [] as string[],
};

const fetchMock = vi.fn();
type Call = [string, RequestInit & { body: string }];
const calls = (part: string) =>
  (fetchMock.mock.calls as Call[]).filter(([url]) => url.includes(part));

/** How many members have new jobs; null when the database fails. */
let jobSearches: number | null = 2;

/** Answers by address; anything unexpected fails the test. */
function serve(claimed: unknown[], mailStatus = 200) {
  fetchMock.mockImplementation((url: string) => {
    if (url.includes("claim_notifications")) {
      return Promise.resolve(Response.json(claimed));
    }
    if (url.includes("report_jobs_to_watches")) {
      return Promise.resolve(
        jobSearches === null
          ? new Response("{}", { status: 500 })
          : Response.json(jobSearches)
      );
    }
    if (new URL(url).hostname === "api.resend.com") {
      return Promise.resolve(new Response("{}", { status: mailStatus }));
    }
    if (url.includes("/rest/v1/")) {
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    if (url.includes("/auth/v1/user")) {
      return Promise.resolve(new Response("{}", { status: 401 }));
    }
    throw new Error(`Unexpected request: ${url}`);
  });
}

const cron = () =>
  handler(
    new Request("https://site.test/api/notify", {
      headers: { Authorization: "Bearer cron" },
    })
  );

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("CRON_SECRET", "cron");
  vi.stubEnv("SUPABASE_URL", "https://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("RESEND_API_KEY", "resend");
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  jobSearches = 2;
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("api/notify", () => {
  it("mails in the member's language, escaped, with a way out", async () => {
    serve([item]);
    const result = await (await cron()).json();
    expect(result).toEqual({
      claimed: 1,
      mailed: 1,
      pushed: 0,
      failed: 0,
      jobAlerts: 2,
    });

    const [mail] = JSON.parse(calls("api.resend.com")[0][1].body);
    expect(mail.to).toEqual([item.email]);
    expect(mail.subject).toContain("90 EUR");
    expect(mail.html).toContain("&lt;b&gt;Van&lt;/b&gt;");
    expect(mail.html).not.toContain("<b>Van");
    expect(mail.html).toContain(notificationTexts.de.stop);
    expect(mail.headers["List-Unsubscribe"]).toContain(`member=${TOKEN}`);
  });

  it("shows a part of the advert a saved search found, escaped", async () => {
    const photo = "https://db.test/storage/v1/object/public/listings/a/b.jpg";
    const text = `Two beds <script>\n${"and a cooker ".repeat(40)}`;
    const preview = {
      ...{ photo, text, condition: "good", place: "Perth, Australia" },
      watch: 'Van "A"',
    };
    const match = { ...item, kind: "listing_match", language: "cs" };
    serve([
      { ...match, preview },
      { ...match, preview: { photo: "https://elsewhere.test/count.gif" } },
      { ...match, preview: null },
    ]);
    await cron();
    const [first, second, third] = JSON.parse(
      calls("api.resend.com")[0][1].body
    );
    expect(first.html).toContain(photo);
    expect(first.html).toContain("Perth, Australia · Dobrý");
    expect(first.html).toContain("Two beds &lt;script&gt; and a cooker");
    expect(first.html).toContain("cooker…");
    expect(first.html).toContain("Vaše hledání: Van &quot;A&quot;");
    expect(first.html).toContain("/me/watches");
    expect(second.html).not.toContain("elsewhere.test");
    expect(third.html).toContain(notificationTexts.cs.open);
  });

  it("shows the jobs, the ride and the place a saved search found", async () => {
    const job = { id: "7", title: "Picker", company: "Farm & Co", location: null };
    serve([
      {
        ...item,
        kind: "job_match",
        params: { title: "Farm work", total: 1 },
        preview: { jobs: [job] },
      },
      {
        ...item,
        kind: "ride_match",
        language: "en",
        preview: { date: "2027-03-14", time: "08:30" },
      },
      {
        ...item,
        kind: "stay_match",
        language: "en",
        params: { title: "A bed, Nelson" },
        preview: { place: "Nelson", watch: "New Zealand" },
      },
    ]);
    await cron();
    const [jobs, ride, stay] = JSON.parse(calls("api.resend.com")[0][1].body);
    expect(jobs.html).toContain("/marketplace/jobs/7");
    expect(jobs.html).toContain("Farm &amp; Co");
    expect(ride.html).toContain("Sun, March 14 · 08:30");
    expect(stay.subject).toBe("A new place to stay: A bed, Nelson");
    expect(stay.html).toContain("/me/watches");
  });

  it("says how many jobs a saved search found", async () => {
    const params = { title: "Farm work", total: 3 };
    serve([{ ...item, kind: "job_match", language: "en", params }]);
    await cron();
    const [mail] = JSON.parse(calls("api.resend.com")[0][1].body);
    expect(mail.subject).toBe("New jobs for “Farm work”: 3");
  });

  it("tells administrators what the week brought, without what is not known", async () => {
    const report = {
      ...item,
      kind: "seo_report",
      language: "cs",
      link: "/admin/seo",
      params: { total: 3, urgent: 1, fresh: 2, clicks: 12, clicks_before: 7 },
    };
    serve([report]);
    await cron();
    const [mail] = JSON.parse(calls("api.resend.com")[0][1].body);
    expect(mail.subject).toBe("Vyhledávače za tento týden, k řešení: 3");
    expect(mail.html).toContain("Naléhavé: 1");
    expect(mail.html).toContain("Kliknutí z Googlu za 28 dní: 12, předtím 7");
    expect(mail.html).not.toContain("Registrace");
    expect(mail.html).toContain("/admin/seo");
  });

  it("says how many free days an invitation brought", async () => {
    const reward = { ...item, kind: "invite_reward", language: "en" };
    serve([{ ...reward, params: { days: 7 }, link: "/me/invite" }]);
    await cron();
    const [mail] = JSON.parse(calls("api.resend.com")[0][1].body);
    expect(mail.subject).toContain("7 days of free promotion");
  });

  it("delivers the rest when looking for jobs fails", async () => {
    jobSearches = null;
    serve([item]);
    expect(await (await cron()).json()).toMatchObject({
      mailed: 1,
      jobAlerts: null,
    });
  });

  it("sends nothing to somebody who switched e-mails off", async () => {
    serve([{ ...item, email: null }]);
    await cron();
    expect(calls("api.resend.com")).toHaveLength(0);
  });

  it("returns a refused mail to the queue", async () => {
    serve([item], 500);
    expect(await (await cron()).json()).toMatchObject({ failed: 1 });
    const [[url, init]] = calls("member_notifications");
    expect(url).toContain(item.id);
    expect(JSON.parse(init.body)).toEqual({ delivered_at: null });
  });

  it.each(["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"])(
    "claims nothing while %s is not set",
    async (name) => {
      vi.stubEnv(name, "");
      vi.stubEnv("VITE_SUPABASE_URL", "");
      serve([item]);
      expect((await cron()).status).toBeGreaterThanOrEqual(500);
      expect(fetchMock).not.toHaveBeenCalled();
    }
  );

  /** A member, and whether they are blocked. */
  const signIn = (url: string, blocks: object[] = []) => {
    const answer =
      (url.includes("/auth/v1/user") && { id: MEMBER }) ||
      (url.includes("/account_blocks") && blocks) ||
      (url.includes("/rest/v1/users") && [{ role: "USER" }]);
    return answer ? Promise.resolve(Response.json(answer)) : undefined;
  };

  it("does nothing for a blocked account", async () => {
    serve([item]);
    fetchMock.mockImplementation((url: string) => signIn(url, [{ until: null }]));
    const response = await handler(
      new Request("https://site.test/api/notify", {
        method: "POST",
        headers: { Authorization: "Bearer member" },
      })
    );
    expect(response.status).toBe(401);
    expect(calls("claim_notifications")).toHaveLength(0);
  });

  it("sends what a member's action caused, and only what is new", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    serve([item]);
    const passThrough = fetchMock.getMockImplementation();
    fetchMock.mockImplementation((url: string) =>
      signIn(url) ?? passThrough?.(url)
    );
    const answer = handler(
      new Request("https://site.test/api/notify", {
        method: "POST",
        headers: { Authorization: "Bearer member" },
      })
    );
    await vi.advanceTimersByTimeAsync(5000);
    const response = await answer;
    vi.useRealTimers();
    // The notification belongs to somebody else, so nobody is named.
    const [[, init]] = calls("claim_notifications");
    expect(JSON.parse(init.body)).toEqual({ p_limit: 50, p_fresh_only: true });
    expect(calls("api.resend.com")).toHaveLength(1);
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  it("goes on until nothing waits, also what was refused before", async () => {
    const lots = [Array(50).fill(item), Array(50).fill(item), [item]];
    serve([]);
    const passThrough = fetchMock.getMockImplementation();
    fetchMock.mockImplementation((url: string) =>
      url.includes("claim_notifications")
        ? Promise.resolve(Response.json(lots.shift() ?? []))
        : passThrough?.(url)
    );
    expect(await (await cron()).json()).toMatchObject({
      claimed: 101,
      mailed: 101,
    });
    const [[, init]] = calls("claim_notifications");
    expect(JSON.parse(init.body)).toEqual({ p_limit: 50, p_fresh_only: false });
  });

  it("stops when mails are refused, so that no attempts are lost", async () => {
    serve(Array(50).fill(item), 500);
    expect(await (await cron()).json()).toMatchObject({ failed: 50 });
    expect(calls("claim_notifications")).toHaveLength(1);
  });

  it("tries again to return a refused mail to the queue", async () => {
    serve([item], 500);
    const passThrough = fetchMock.getMockImplementation();
    let refusals = 1;
    fetchMock.mockImplementation((url: string) =>
      url.includes("member_notifications") && refusals-- > 0
        ? Promise.resolve(new Response("{}", { status: 500 }))
        : passThrough?.(url)
    );
    expect((await cron()).status).toBe(200);
    expect(calls("member_notifications")).toHaveLength(2);
  });

  it("does nothing for an anonymous caller", async () => {
    serve([item]);
    const post = await handler(
      new Request("https://site.test/api/notify", { method: "POST" })
    );
    const wrong = await handler(
      new Request("https://site.test/api/notify", {
        headers: { Authorization: "Bearer nope" },
      })
    );
    expect([post.status, wrong.status]).toEqual([401, 401]);
    expect(calls("claim_notifications")).toHaveLength(0);
  });
});

describe("api/notify push", () => {
  it("works without an e-mail service, forgetting only withdrawn devices", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const keys = await crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["sign"]
    );
    const raw = await crypto.subtle.exportKey("raw", keys.publicKey);
    vi.stubEnv(
      "VITE_VAPID_PUBLIC_KEY",
      Buffer.from(raw).toString("base64url")
    );
    vi.stubEnv(
      "VAPID_PRIVATE_KEY",
      (await crypto.subtle.exportKey("jwk", keys.privateKey)).d as string
    );
    const [good, gone] = ["good", "gone"].map(
      (name) => `https://fcm.googleapis.com/fcm/send/${name}`
    );
    serve([{ ...item, endpoints: [good, gone] }]);
    const others = fetchMock.getMockImplementation();
    fetchMock.mockImplementation((url: string, init: RequestInit) => {
      if (url === good || url === gone) {
        return Promise.resolve(
          new Response(null, { status: url === good ? 201 : 410 })
        );
      }
      return others?.(url, init);
    });

    expect(await (await cron()).json()).toEqual({
      claimed: 1,
      mailed: 0,
      pushed: 1,
      failed: 0,
      jobAlerts: 2,
    });
    expect(calls("api.resend.com")).toHaveLength(0);
    const removed = calls("push_subscriptions");
    expect(removed).toHaveLength(1);
    expect(removed[0][0]).toContain(encodeURIComponent(gone));
    expect(removed[0][1].method).toBe("DELETE");
  });
});

describe("push", () => {
  async function newVapid() {
    const keys = await crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["sign", "verify"]
    );
    const raw = await crypto.subtle.exportKey("raw", keys.publicKey);
    const jwk = await crypto.subtle.exportKey("jwk", keys.privateKey);
    return {
      verifyKey: keys.publicKey,
      vapid: {
        publicKey: Buffer.from(raw).toString("base64url"),
        privateKey: jwk.d as string,
        subject: "https://site.test",
      },
    };
  }

  it("knows two keys that belong together", async () => {
    const [one, other] = await Promise.all([createPushKeys(), createPushKeys()]);
    expect(await isPair(one.publicKey, one.privateKey)).toBe(true);
    expect(await isPair(one.publicKey, other.privateKey)).toBe(false);
    expect(await isPair(one.publicKey, "nonsense")).toBe(false);
    expect(await isPair(one.publicKey, undefined)).toBe(false);
  });

  it("signs for the push service that will receive it", async () => {
    const { vapid, verifyKey } = await newVapid();
    const header = await vapidHeader(
      "https://fcm.googleapis.com/fcm/send/abc",
      vapid
    );
    const [head, claims, signature] = (
      header.match(/t=([^,]+)/)?.[1] ?? ""
    ).split(".");
    expect(
      JSON.parse(Buffer.from(claims, "base64url").toString())
    ).toMatchObject({ aud: "https://fcm.googleapis.com", sub: vapid.subject });
    expect(
      await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        verifyKey,
        Buffer.from(signature, "base64url"),
        new TextEncoder().encode(`${head}.${claims}`)
      )
    ).toBe(true);
  });

  it("calls only known push services and forgets withdrawn consent", async () => {
    const { vapid } = await newVapid();
    expect(await sendPush("https://internal.test/x", vapid)).toBe("gone");
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 410 }));
    expect(await sendPush("https://web.push.apple.com/x", vapid)).toBe("gone");
  });
});

it("the server has the same texts as the website", () => {
  expect(notificationTexts).toEqual(collectNotificationTexts());
});
