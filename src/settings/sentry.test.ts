import { expect, it } from "vitest";
import { plainAddress } from "./sentry";

it.each([
  ["/marketplace/jobs?q=secret", "/marketplace/jobs"],
  ["https://x.com/trip/join?a=1#KEY", "https://x.com/trip/join"],
  ["/trip#KEY", "/trip"],
  ["/stays/outdoors?at=50.8500,14.3000,12", "/stays/outdoors"],
])("sends %s as %s", (address, sent) => {
  expect(plainAddress(address)).toBe(sent);
});
