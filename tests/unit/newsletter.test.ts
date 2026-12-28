import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../api/newsletter";

const TOKEN = "11111111-1111-4111-8111-111111111111";
const URL_ = "https://www.backpackerportal.com/api/newsletter";
const fetchMock = vi.fn();
let ip = 0;

const request = () =>
  new Request(URL_, {
    method: "POST",
    headers: { "x-forwarded-for": `10.0.0.${++ip}` },
    body: JSON.stringify({ email: " A@Example.test", language: "cs" }),
  });
const ask = () => handler(request());

describe("newsletter confirmation", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
    vi.stubEnv("RESEND_API_KEY", "resend");
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("mails the link in the reader's language", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(TOKEN))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(new Response("{}"));
    expect((await ask()).status).toBe(200);
    const [mail] = JSON.parse(fetchMock.mock.calls[2][1].body);
    expect(mail.to).toEqual(["a@example.test"]);
    expect(mail.subject).toBe("Potvrďte odběr nabídek práce");
    expect(mail.html).toContain(`token=${TOKEN}&amp;lang=cs`);
  });

  it.each(["SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY"])(
    "promises nothing while %s is not set",
    async (name) => {
      vi.stubEnv(name, "");
      expect((await ask()).status).toBe(503);
      expect(fetchMock).not.toHaveBeenCalled();
    }
  );

  it("sends nothing when there is nothing to confirm", async () => {
    fetchMock.mockResolvedValueOnce(Response.json(null));
    expect((await ask()).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("allows another try after a refused mail", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(TOKEN))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(new Response("{}", { status: 500 }))
      .mockResolvedValueOnce(Response.json([]));
    vi.spyOn(console, "error").mockReturnValue(undefined);
    expect((await ask()).status).toBe(200);
    expect(JSON.parse(fetchMock.mock.calls[3][1].body)).toEqual({
      confirm_sent_at: null,
    });
  });

  it("answers every address alike, before anything is known", async () => {
    vi.spyOn(console, "error").mockReturnValue(undefined);
    const answers: [number, string][] = [];
    for (const first of [
      Response.json(TOKEN),
      Response.json(null),
      new Response("", { status: 500 }),
    ]) {
      let asked = () => undefined as undefined;
      const held = new Promise<Response>((resolve) => {
        asked = () => resolve(first) as undefined;
      });
      fetchMock.mockReturnValueOnce(held).mockResolvedValue(Response.json([]));
      const work: Promise<unknown>[] = [];
      const response = await handler(request(), {
        waitUntil: (promise) => work.push(promise),
      });
      answers.push([response.status, await response.text()]);
      asked();
      await Promise.all(work);
    }
    expect(new Set(answers.map(String)).size).toBe(1);
  });

  it("changes nothing until the button is pressed", async () => {
    const link = `${URL_}?token=${TOKEN}&lang=de`;
    const shown = await handler(new Request(link));
    expect(await shown.text()).toContain("Bestätigen");
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(Response.json([{}]));
    const done = await handler(new Request(link, { method: "POST" }));
    expect(await done.text()).toContain("Fertig.");
    // Somebody who left does not come back through an old link.
    expect(new URL(fetchMock.mock.calls[0][0]).search).toBe(
      `?unsubscribe_token=eq.${TOKEN}&unsubscribed_at=is.null`
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      confirmed_at: expect.any(String),
      language: "de",
    });
  });
});
