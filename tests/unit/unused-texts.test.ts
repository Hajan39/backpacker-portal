import { expect, it } from "vitest";
import { unusedTexts, usedIn } from "../../scripts/build/unused-texts.mjs";

/** May only go down. Look at a text before deleting it: npm run i18n:unused */
const MOST = 1;

it("there are no more unused texts than before", () => {
  const unused = unusedTexts();
  expect(unused.length, unused.join("\n")).toBeLessThanOrEqual(MOST);
});

it("finds a key however it is written", () => {
  const isUsed = usedIn([
    "<p>don't</p>;\nt('a.b'); t(`c.${x}.d`); `${n} / ${t(`e.${x}`)}`",
    '"group.of.texts"; t("trips:people"); `${a}.${b}`',
  ]);
  const keys = ["a.b", "a.b_one", "c.1.d", "e.day", "group.of.texts.first", "people"];
  expect(keys.filter((key) => !isUsed(key))).toEqual([]);
  expect(["a.c", "c.1.x", "group.of", "x.y"].filter(isUsed)).toEqual([]);
});
