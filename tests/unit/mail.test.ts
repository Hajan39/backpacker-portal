import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mailService, mailState, sendMail, sendMails } from "../../api/_mail.ts";

const fetchMock = vi.fn();
const mail = (to: string) => ({ to, subject: "Hi", html: "<p>Hi</p>" });
const sentTo = (call: number) =>
  JSON.parse(fetchMock.mock.calls[call][1].body).map(
    (m: { to: string[] }) => m.to[0]
  );

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("RESEND_API_KEY", "resend");
  vi.stubEnv("BREVO_API_KEY", "");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("e-mail", () => {
  it("sends through Resend from the site's own address", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ data: [{ id: "1" }] }));
    expect(
      await sendMail({ ...mail("a@example.test"), unsubscribeUrl: "https://x" })
    ).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails/batch");
    expect(init.headers.Authorization).toBe("Bearer resend");
    expect(JSON.parse(init.body)).toEqual([
      {
        from: "BackpackerPortal <noreply@backpackerportal.com>",
        to: ["a@example.test"],
        subject: "Hi",
        html: "<p>Hi</p>",
        headers: {
          "List-Unsubscribe": "<https://x>",
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      },
    ]);
  });

  it("tells which addresses were refused, across lots", async () => {
    fetchMock
      .mockResolvedValueOnce(
        Response.json({ data: [], errors: [{ index: 1, message: "bad" }] })
      )
      .mockResolvedValueOnce(new Response("{}", { status: 500 }));
    const accepted = await sendMails(
      Array.from({ length: 52 }, (_, i) => mail(`${i}@example.test`))
    );
    expect(accepted).toHaveLength(52);
    expect(accepted.flatMap((ok, i) => (ok ? [] : [i]))).toEqual([1, 50, 51]);
    expect(sentTo(1)).toEqual(["50@example.test", "51@example.test"]);
  });

  it("waits out a burst limit, but not a spent daily quota", async () => {
    vi.useFakeTimers();
    const limited = (seconds: string) =>
      new Response("{}", { status: 429, headers: { "retry-after": seconds } });
    fetchMock
      .mockResolvedValueOnce(limited("1"))
      .mockResolvedValueOnce(Response.json({ data: [{ id: "1" }] }));
    const burst = sendMail(mail("a@example.test"));
    await vi.advanceTimersByTimeAsync(1000);
    expect(await burst).toBe(true);

    fetchMock.mockResolvedValueOnce(limited("3600"));
    expect(await sendMail(mail("a@example.test"))).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("says whether the sender's domain is ready, without sending", async () => {
    const domains = (name: string) =>
      Response.json({ data: [{ name, status: "pending" }] });
    fetchMock
      .mockResolvedValueOnce(domains("backpackerportal.com"))
      .mockResolvedValueOnce(domains("other.test"))
      .mockResolvedValueOnce(
        Response.json({ name: "restricted_api_key" }, { status: 401 })
      );
    expect(await mailState()).toBe("pending");
    expect(await mailState()).toBe("missing");
    expect(await mailState()).toBe("restricted_api_key");
    expect(fetchMock.mock.calls.every(([, init]) => !init.method)).toBe(true);
  });

  it("does not throw when the service cannot be reached", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect(await sendMail(mail("a@example.test"))).toBe(false);
  });

  it("uses Brevo only until Resend is set up", async () => {
    vi.stubEnv("BREVO_API_KEY", "brevo");
    expect(mailService()).toBe("resend");
    vi.stubEnv("RESEND_API_KEY", "");
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 201 }));
    expect(await sendMail(mail("a@example.test"))).toBe(true);
    expect(fetchMock.mock.calls[0][0]).toContain("api.brevo.com");
    vi.stubEnv("BREVO_API_KEY", "");
    expect(mailService()).toBeNull();
    expect(await sendMails([mail("a@example.test")])).toEqual([false]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
