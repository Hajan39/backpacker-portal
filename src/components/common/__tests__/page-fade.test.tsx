import { render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const place = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("@tanstack/react-router", () => ({
  useLocation: () => ({ ...place }),
}));

import PageFade from "../page-fade";

const animate = vi.fn();
let lessMotion = false;

beforeEach(() => {
  animate.mockReset();
  lessMotion = false;
  place.pathname = "/";
  vi.stubGlobal("matchMedia", () => ({ matches: lessMotion }));
  const main = document.createElement("main");
  main.id = "main-content";
  main.animate = animate;
  document.body.append(main);
});
afterEach(() => {
  document.getElementById("main-content")?.remove();
  vi.unstubAllGlobals();
});

function visit(...paths: string[]) {
  const { rerender } = render(<PageFade />);
  for (const path of paths) {
    place.pathname = path;
    rerender(<PageFade />);
  }
}

it("fades in a new page, not the first one or the same one", () => {
  visit("/");
  expect(animate).not.toHaveBeenCalled();
  visit("/marketplace", "/marketplace");
  expect(animate).toHaveBeenCalledTimes(1);
});

it("does without for people who want less motion", () => {
  lessMotion = true;
  visit("/marketplace");
  expect(animate).not.toHaveBeenCalled();
});
