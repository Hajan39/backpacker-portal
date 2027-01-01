import { expect, it } from "vitest";
import { hideSecrets } from "./sentry";

it("takes out whatever follows # in an address, at any depth", () => {
  const span = {
    name: "https://x.com/trip#KEY",
    status: "ok",
    attributes: {
      "url.full": { type: "string", value: "https://x.com/trip/join?a=1#KEY" },
      "url.path": "/trip#KEY",
      "url.fragment": "KEY",
      "http.fragment": "#KEY",
      list: ["/trip#KEY"],
      count: 3,
      none: null,
    },
  };
  const sent = hideSecrets(span);
  expect(JSON.stringify(sent)).not.toContain("KEY");
  expect(sent).toMatchObject({
    name: "https://x.com/trip",
    status: "ok",
    attributes: { "url.path": "/trip", count: 3, none: null },
  });
});

it("leaves other texts alone", () => {
  expect(hideSecrets("button#save")).toBe("button#save");
});

it("does not say which part of the map was open", () => {
  expect(hideSecrets("/stays/outdoors?at=50.8500,14.3000,12&water=true")).toBe(
    "/stays/outdoors?at=&water=true"
  );
});
