import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../api/newsletter";

const TOKEN = "11111111-1111-4111-8111-111111111111";
const URL_ = "https://www.backpackerportal.com/api/newsletter";
const fetchMock = vi.fn();
let ip = 0;

const ask = () =>
  handler(
    new Request(URL_, {
      method: "POST",
      headers: { "x-forwarded-for": `10.0.0.${++ip}` },
      body: JSON.stringify({ email: " A@Example.test", language: "cs" }),
    })
  );

describe("newsletter confirmation", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
    vi.stubEnv("BREVO_API_KEY", "brevo");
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
      .mockResolvedValueOnce(new Response("{}"));
    expect((await ask()).status).toBe(200);
    const mail = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(mail.to).toEqual([{ email: "a@example.test" }]);
    expect(mail.subject).toBe("Potvrďte odběr nabídek práce");
    expect(mail.htmlContent).toContain(`token=${TOKEN}&amp;lang=cs`);
  });

  it.each(["SUPABASE_SERVICE_ROLE_KEY", "BREVO_API_KEY"])(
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
      .mockResolvedValueOnce(new Response("{}", { status: 500 }))
      .mockResolvedValueOnce(Response.json([]));
    expect((await ask()).status).toBe(502);
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({
      confirm_sent_at: null,
    });
  });

  it("changes nothing until the button is pressed", async () => {
    const link = `${URL_}?token=${TOKEN}&lang=de`;
    const shown = await handler(new Request(link));
    expect(await shown.text()).toContain("Bestätigen");
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(Response.json([{}]));
    const done = await handler(new Request(link, { method: "POST" }));
    expect(await done.text()).toContain("Fertig.");
  });
});
