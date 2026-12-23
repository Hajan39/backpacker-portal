import { describe, expect, it } from "vitest";
import { dbErrorKey } from "./db-error";

describe("dbErrorKey", () => {
  it("knows its own codes and hides every other message", () => {
    expect(dbErrorKey({ message: "ride_full" }, ["ride_full"])).toBe(
      "ride_full"
    );
    expect(dbErrorKey({ code: "23505", message: "duplicate" }, [])).toBe(
      "already"
    );
    expect(dbErrorKey({ message: "permission denied" }, ["ride_full"])).toBe(
      "generic"
    );
    expect(dbErrorKey(null, [])).toBe("generic");
  });
});
