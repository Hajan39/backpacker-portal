import { expect, it } from "vitest";
import { cleanLinks, shownLinks, socialLink } from "../social-link";

it.each([
  ["instagram", "@alex", "https://www.instagram.com/alex"],
  ["instagram", "https://instagram.com/alex?igsh=1", "https://instagram.com/alex"],
  ["facebook", "facebook.com/alex", "https://facebook.com/alex"],
  ["facebook", "http://facebook.com/alex", "https://facebook.com/alex"],
  [
    "facebook",
    "https://www.facebook.com/profile.php?id=12",
    "https://www.facebook.com/profile.php?id=12",
  ],
  ["youtube", "@alex", "https://www.youtube.com/@alex"],
  ["youtube", "youtube.com/channel/UC1", "https://youtube.com/channel/UC1"],
  ["tiktok", "alex", "https://www.tiktok.com/@alex"],
  ["linkedin", "alex-b", "https://www.linkedin.com/in/alex-b"],
  ["website", "my-blog.example.org", "https://my-blog.example.org/"],
  ["website", "https://example.org/a?b=1", "https://example.org/a?b=1"],
] as const)("%s: %s", (service, typed, expected) => {
  expect(socialLink(service, typed)).toBe(expected);
});

it.each([
  ["website", "http://example.org"],
  ["website", "javascript:alert(1)"],
  ["website", "https://user@example.org"],
  ["website", "https://localhost/"],
  ["website", "https://127.0.0.1/"],
  ["website", "my blog"],
  ["instagram", "https://example.org/instagram.com/alex"],
  ["instagram", "https://instagram.com.example.org/alex"],
  ["instagram", "javascript:alert(1)"],
  ["facebook", "https://l.facebook.com/l.php?u=https://example.org"],
  ["youtube", "https://eviltube.example/@alex"],
  ["tiktok", "https://tiktok.com/"],
  ["linkedin", "https://www.linkedin.com/redir/redirect?url=x"],
  ["linkedin", ""],
] as const)("%s refuses %s", (service, typed) => {
  expect(socialLink(service, typed)).toBeNull();
});

it("shows only what leads somewhere", () => {
  expect(
    shownLinks({ tiktok: "alex", instagram: "https://example.org", website: "" })
  ).toEqual([{ service: "tiktok", href: "https://www.tiktok.com/@alex" }]);
  expect(shownLinks(undefined)).toEqual([]);
});

it("says which field is wrong", () => {
  expect(cleanLinks({ instagram: "@alex", website: "http://x.org" })).toEqual({
    links: { instagram: "https://www.instagram.com/alex" },
    wrong: ["website"],
  });
});
