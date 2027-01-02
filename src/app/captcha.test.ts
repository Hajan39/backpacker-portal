import { afterEach, expect, it, vi } from "vitest";
import { checkOnWebsite } from "./captcha";

const SITE = "https://www.backpackerportal.com";
const start = () => {
  document.body.innerHTML = "<div></div>";
  const slot = document.body.firstElementChild as HTMLElement;
  const answer = checkOnWebsite(slot, "site-key");
  const frame = slot.querySelector("iframe") as HTMLIFrameElement;
  const say = (data: unknown, origin = SITE, source: unknown = frame.contentWindow) =>
    window.dispatchEvent(new MessageEvent("message", { data, origin, source: source as Window }));
  return { answer, frame, say, slot };
};
afterEach(() => vi.useRealTimers());

it("asks the page of the website and believes only that one", async () => {
  const { answer, frame, say, slot } = start();
  expect(frame.src).toMatch(`${SITE}/app-check.html?key=site-key`);
  say({ check: "token", token: "false-1" }, "https://evil.test");
  say({ check: "token", token: "false-2" }, SITE, window);
  say({ check: "token", token: 5 });
  say("nonsense");
  say({ check: "token", token: "right" });
  expect(await answer).toBe("right");
  expect(slot.children).toHaveLength(0);
});

it("goes on without a token when the page does not answer", async () => {
  vi.useFakeTimers();
  const { answer } = start();
  vi.advanceTimersByTime(20_000);
  expect(await answer).toBeUndefined();
});

it("waits for a person who is solving it", async () => {
  vi.useFakeTimers();
  const { answer, frame, say } = start();
  say({ check: "interactive" });
  expect(frame.style.height).not.toBe("0px");
  vi.advanceTimersByTime(60_000);
  say({ check: "failed" });
  expect(await answer).toBeUndefined();
});
