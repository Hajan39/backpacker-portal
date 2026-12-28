import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { storyIn } from "../../utils/story-versions";
import { StoryText, storyBlocks } from "./story-text";

it("reads headings, lists and paragraphs", () => {
  expect(
    storyBlocks("## Before\nTake cash.\nAnd water.\n\n- one\n- two\nAfter\n##no")
  ).toEqual([
    { kind: "heading", lines: ["Before"] },
    { kind: "text", lines: ["Take cash.", "And water."] },
    { kind: "list", lines: ["one", "two"] },
    { kind: "text", lines: ["After", "##no"] },
  ]);
});

it("makes links of web addresses only and never runs what somebody wrote", () => {
  const { container } = render(
    <StoryText
      text={
        "See https://example.org/a?b=1. Not javascript:alert(1)\n\n<img src=x onerror=alert(1)>"
      }
    />
  );
  const link = screen.getByRole("link");
  expect(link.getAttribute("href")).toBe("https://example.org/a?b=1");
  expect(link.getAttribute("rel")).toContain("nofollow");
  expect(container.querySelector("img")).toBeNull();
  expect(container.textContent).toContain("<img src=x onerror=alert(1)>");
});

it("shows the version of the reader and otherwise the one of the author", () => {
  const story = {
    title: "Picking",
    content: "Text",
    language: "en",
    translations: { cs: { title: "Sklizeň", content: "Obsah" } },
  };
  expect(storyIn(story, "cs").title).toBe("Sklizeň");
  expect(storyIn(story, "de")).toEqual({
    title: "Picking",
    content: "Text",
    language: "en",
  });
});
