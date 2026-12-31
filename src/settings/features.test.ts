import { describe, expect, it } from "vitest";
import { FEATURES, startOf } from "./features";

describe("where the menus lead", () => {
  it("is the list of a feature", () => {
    expect(startOf("rides")).toBe("/rides");
  });
  it("is the map for places to stay, which has more to show than the list", () => {
    expect(startOf("stays")).toBe("/stays/outdoors");
  });
  it("is a second list only where there is one", () => {
    for (const { opensSecond, second } of FEATURES) {
      expect(Boolean(opensSecond) && !second).toBe(false);
    }
  });
});
