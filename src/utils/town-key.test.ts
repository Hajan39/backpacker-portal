import { describe, expect, it } from "vitest";
import { townKey } from "./town-key";

describe("townKey", () => {
  it("ignores case, accents and surrounding spaces", () => {
    expect(townKey("  Taupō ")).toBe(townKey("taupo"));
    expect(townKey("QUEENSTOWN")).toBe("queenstown");
    expect(townKey("Łódź")).toBe("lodz");
    expect(townKey("Byron   Bay")).toBe("byron bay");
  });

  it("keeps different towns apart", () => {
    expect(townKey("Nelson")).not.toBe(townKey("Napier"));
  });
});
