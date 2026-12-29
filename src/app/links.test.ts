import { describe, expect, it } from "vitest";
import { readOpenedLink, readTappedLink } from "./links";

const SITE = "https://www.backpackerportal.com";
const APP = "com.backpackerportal.app";

describe("a link the phone gives to the app", () => {
  it.each([
    [`${SITE}/marketplace/jobs/1?x=1#a`, "/marketplace/jobs/1?x=1#a"],
    [`${SITE}/auth/callback?token_hash=abc&type=email`, "/auth/callback?token_hash=abc&type=email"],
    [`${SITE}/`, "/"],
  ])("%s is a page", (address, path) => {
    expect(readOpenedLink(address)).toEqual({ kind: "page", path });
  });

  it.each([
    "http://www.backpackerportal.com/rides",
    "https://backpackerportal.com.evil.test/rides",
    "https://www.backpackerportal.com:8443/rides",
    "https://me:you@www.backpackerportal.com/rides",
    `${SITE}//evil.test`,
    `${SITE}/admin`,
    `${SITE}/api/notify`,
    "javascript:alert(1)",
    "file:///etc/passwd",
    "https://localhost/me/settings",
    `${APP}://rides`,
    `${APP}://auth/callback/../../me`,
    `${APP}://auth/reset-password?token_hash=abc`,
    "",
  ])("%s is nothing", (address) => {
    expect(readOpenedLink(address)).toBeNull();
  });

  it("reads only the code of Google from our own scheme", () => {
    const back = `${APP}://auth/callback`;
    expect(readOpenedLink(`${back}?code=0a1b2c3d-e5`)).toEqual({ kind: "google", code: "0a1b2c3d-e5" });
    for (const rest of [
      "?error=access_denied",
      "#access_token=a&refresh_token=b",
      "?token_hash=abcdefghij&type=recovery",
      "?code=%3Cscript%3E",
      "",
    ]) {
      expect(readOpenedLink(back + rest), rest).toEqual({ kind: "google", code: null });
    }
  });
});

describe("a link tapped in the app", () => {
  const here = "capacitor://localhost/faq";

  it.each([
    [`${SITE}/rides?a=1`, { page: "/rides?a=1" }],
    [`${SITE}/jobs/in/australia`, { website: `${SITE}/jobs/in/australia` }],
    ["https://employer.example.com/apply", null],
    ["mailto:somebody@example.test", null],
  ])("%s", (href, expected) => {
    expect(readTappedLink(href, "https://localhost/faq")).toEqual(expected);
    expect(readTappedLink(href, here)).toEqual(expected);
  });

  it("knows its own pages on Android", () => {
    expect(readTappedLink("https://localhost/rides", "https://localhost/faq")).toEqual({ page: "/rides" });
  });
});
