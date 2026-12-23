import { expect, it } from "vitest";
import { storagePath } from "./storage-path";

it.each([
  ["obývák (1).JPG", /^me\/[0-9a-f-]{36}\.jpg$/],
  ["写真.webp", /^me\/[0-9a-f-]{36}\.webp$/],
  ["../../other/x", /^me\/[0-9a-f-]{36}$/],
])("stores %s under a name every storage accepts", (name, expected) => {
  expect(storagePath("me", name)).toMatch(expected);
});
