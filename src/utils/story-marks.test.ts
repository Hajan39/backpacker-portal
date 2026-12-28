import { expect, it } from "vitest";
import { addLink, HEADING, ITEM, nextItem, toggleMark } from "./story-marks";

/** "|" is the cursor, two of them hold what is chosen. */
const at = (marked: string) => {
  const start = marked.indexOf("|");
  const rest = marked.slice(0, start) + marked.slice(start + 1);
  const second = rest.indexOf("|");
  return {
    text: rest.replaceAll("|", ""),
    start,
    end: second === -1 ? start : second,
  };
};
const shown = ({ text, start, end }: ReturnType<typeof at>) =>
  start === end
    ? `${text.slice(0, start)}|${text.slice(start)}`
    : `${text.slice(0, start)}|${text.slice(start, end)}|${text.slice(end)}`;

it("marks the line of the cursor and takes the mark off again", () => {
  const heading = toggleMark(at("One\nT|wo\nThree"), HEADING);
  expect(shown(heading)).toBe("One\n## Two|\nThree");
  expect(shown(toggleMark(heading, HEADING))).toBe("One\nTwo|\nThree");
});

it("makes a list of all chosen lines, also of a heading", () => {
  expect(shown(toggleMark(at("|## One\nTwo|"), ITEM))).toBe("|- One\n- Two|");
});

it("starts an address and completes a chosen one", () => {
  expect(shown(addLink(at("See|")))).toBe("See https://|");
  expect(shown(addLink(at("See |example.org/a| now")))).toBe(
    "See https://example.org/a| now"
  );
  expect(shown(addLink(at("|my blog|")))).toBe("my blog https://|");
});

it("goes on with a list and ends it", () => {
  expect(shown(nextItem(at("- one|")) ?? at("|"))).toBe("- one\n- |");
  expect(shown(nextItem(at("- one\n- |")) ?? at("|"))).toBe("- one\n|");
  expect(nextItem(at("one|"))).toBeNull();
});
