import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Options = Record<string, (value?: string) => unknown> & {
  sitekey: string;
};

let options: Options | undefined;
const remove = vi.fn();
const render = vi.fn((_slot: HTMLElement, given: Options) => {
  options = given;
  return "widget";
});

const script = () =>
  document.querySelector<HTMLScriptElement>('script[src*="cloudflare"]');

/** The key is read when the module loads. */
async function start(key: string) {
  vi.resetModules();
  vi.stubEnv("VITE_TURNSTILE_SITE_KEY", key);
  return (await import("./captcha")).getCaptchaToken;
}

/** Asks for a token and lets the (fake) script of Cloudflare arrive. */
async function ask(getCaptchaToken: () => Promise<string | undefined>) {
  const token = getCaptchaToken();
  vi.stubGlobal("turnstile", { render, remove });
  script()?.dispatchEvent(new Event("load"));
  await vi.waitFor(() => expect(render).toHaveBeenCalled());
  return token;
}

beforeEach(() => {
  options = undefined;
  vi.clearAllMocks();
  document.head.innerHTML = "";
  document.body.innerHTML =
    '<div data-captcha id="page"></div><div role="dialog"><div data-captcha id="dialog"></div></div>';
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("captcha", () => {
  it("does nothing, and loads nothing, without a key", async () => {
    const getCaptchaToken = await start("");
    expect(await getCaptchaToken()).toBeUndefined();
    expect(script()).toBeNull();
  });

  it("returns the token and clears up, inside the open dialog", async () => {
    render.mockImplementationOnce((_slot, given) => {
      setTimeout(() => given.callback("token-1"));
      return "widget";
    });
    expect(await ask(await start("key"))).toBe("token-1");
    expect(render.mock.calls[0][0].id).toBe("dialog");
    expect(render.mock.calls[0][1].sitekey).toBe("key");
    expect(remove).toHaveBeenCalledWith("widget");
  });

  it.each([
    [278, "compact"],
    [400, "flexible"],
  ])("in a form %i px wide the check is %s", async (width, size) => {
    render.mockImplementationOnce((_slot, given) => {
      setTimeout(() => given.callback("token"));
      return "widget";
    });
    const form = document.querySelector('[role="dialog"]') as HTMLElement;
    Object.defineProperty(form, "clientWidth", { value: width });
    await ask(await start("key"));
    expect(render.mock.calls[0][1].size).toBe(size);
  });

  it("asks for a new token every time, loading the script once", async () => {
    let n = 0;
    render.mockImplementation((_slot, given) => {
      setTimeout(() => given.callback(`token-${++n}`));
      return "widget";
    });
    const getCaptchaToken = await start("key");
    expect(await ask(getCaptchaToken)).toBe("token-1");
    expect(await getCaptchaToken()).toBe("token-2");
    expect(document.querySelectorAll("script")).toHaveLength(1);
  });

  it("does not block the form when Cloudflare fails or is blocked", async () => {
    const getCaptchaToken = await start("key");
    const blocked = getCaptchaToken();
    script()?.dispatchEvent(new Event("error"));
    expect(await blocked).toBeUndefined();

    render.mockImplementationOnce((_slot, given) => {
      setTimeout(() => given["error-callback"]("110200"));
      return "widget";
    });
    expect(await ask(getCaptchaToken)).toBeUndefined();
  });

  it("gives up on silence, but not on a person who is solving it", async () => {
    vi.useFakeTimers();
    const getCaptchaToken = await start("key");
    const settled = vi.fn();
    const begin = async () => {
      getCaptchaToken().then(settled);
      vi.stubGlobal("turnstile", { render, remove });
      script()?.dispatchEvent(new Event("load"));
      await vi.advanceTimersByTimeAsync(0);
    };
    render.mockImplementation((_slot, given) => {
      options = given;
      return "widget";
    });

    await begin();
    await vi.advanceTimersByTimeAsync(15_000);
    expect(settled).toHaveBeenCalledWith(undefined);

    settled.mockClear();
    await begin();
    options?.["before-interactive-callback"]();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(settled).not.toHaveBeenCalled();
    options?.callback("late");
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toHaveBeenCalledWith("late");
  });
});
