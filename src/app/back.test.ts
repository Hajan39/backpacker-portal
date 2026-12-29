import { expect, it } from "vitest";
import { backStep, closeWhatIsOpen, isSomethingOpen } from "./back";

it("closes first, then goes back, and leaves only from the home page", () => {
  const at = (path: string, canGoBack: boolean, somethingOpen = false) =>
    backStep({ path, canGoBack, somethingOpen });
  expect(at("/", true, true)).toBe("close");
  expect(at("/rides", true)).toBe("back");
  expect(at("/rides", false)).toBe("home");
  expect(at("/", true)).toBe("leave");
  expect(at("/", false)).toBe("leave");
});

it("sees an open dialog and closes it the way the keyboard does", () => {
  expect(isSomethingOpen()).toBe(false);
  document.body.innerHTML = '<div role="dialog" data-state="open"></div>';
  expect(isSomethingOpen()).toBe(true);
  const keys: string[] = [];
  document.addEventListener("keydown", ({ key }) => keys.push(key), { once: true });
  closeWhatIsOpen();
  expect(keys).toEqual(["Escape"]);
  document.body.innerHTML = "";
});
