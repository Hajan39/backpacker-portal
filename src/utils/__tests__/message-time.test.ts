import { describe, expect, it } from "vitest";
import { areTogether, dayTitle, shortTime } from "../message-time";

const now = new Date(2026, 11, 26, 10, 0);

describe("the time of a message", () => {
  it("names today and yesterday, also right after midnight", () => {
    expect(dayTitle(new Date(2026, 11, 26, 0, 1), "en", now)).toBe("Today");
    expect(dayTitle(new Date(2026, 11, 25, 23, 59), "en", now)).toBe(
      "Yesterday"
    );
    expect(dayTitle(new Date(2026, 11, 26, 9, 0), "cs", now)).toBe("Dnes");
  });

  it("gives the year only when it is another one", () => {
    expect(dayTitle(new Date(2026, 5, 1), "en", now)).not.toContain("2026");
    expect(dayTitle(new Date(2025, 5, 1), "en", now)).toContain("2025");
  });

  it("is short in the list", () => {
    expect(shortTime(new Date(2026, 11, 26, 9, 5), "cs", now)).toBe("09:05");
    expect(shortTime(new Date(2026, 11, 24), "en", now)).toBe("Thu");
    expect(shortTime(new Date(2026, 10, 2), "cs", now)).toBe("2. 11.");
  });

  it("joins what one person wrote within minutes", () => {
    const at = (minute: number, sender_id = "a") => ({
      sender_id,
      created_at: new Date(2026, 11, 26, 9, minute).toISOString(),
    });
    expect(areTogether(at(0), at(4))).toBe(true);
    expect(areTogether(at(0), at(6))).toBe(false);
    expect(areTogether(at(0), at(1, "b"))).toBe(false);
    expect(areTogether(undefined, at(1))).toBe(false);
  });
});
