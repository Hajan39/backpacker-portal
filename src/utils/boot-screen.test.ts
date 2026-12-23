import { expect, it } from "vitest";
import { bootQuery, removeBootScreen } from "./boot-screen";

it("hands over the typed text and focus, then disappears", () => {
  document.body.innerHTML = '<div id="boot-screen"><input value="farm"></div>';
  document.querySelector("input")?.focus();
  expect(bootQuery()).toBe("farm");
  expect(removeBootScreen()).toBe(true);
  expect(document.getElementById("boot-screen")).toBeNull();
  expect(bootQuery()).toBe("");
  expect(removeBootScreen()).toBe(false);
});
