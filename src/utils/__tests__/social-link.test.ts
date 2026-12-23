import { expect, it } from "vitest";
import { socialLink } from "../social-link";

it.each([
  ["instagram", "@alex", "https://www.instagram.com/alex"],
  ["facebook", "facebook.com/alex", "https://facebook.com/alex"],
  ["facebook", "https://facebook.com/alex", "https://facebook.com/alex"],
  ["linkedin", "alex-b", "https://www.linkedin.com/in/alex-b"],
  ["linkedin", "javascript:x", "https://www.linkedin.com/in/javascript:x"],
] as const)("%s: %s", (network, typed, expected) => {
  expect(socialLink(network, typed)).toBe(expected);
});
