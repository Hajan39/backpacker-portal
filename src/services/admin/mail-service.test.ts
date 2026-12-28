import { expect, it } from "vitest";
import { changesOf, unknownPlaceholders } from "./mail-service";

const usual = { a: "Usual {{title}}", b: "Usual" };

it("saves only what differs, and forgets what is usual again", () => {
  expect(changesOf(usual, {}, usual)).toEqual({});
  expect(changesOf(usual, {}, { ...usual, b: " New " })).toEqual({ b: "New" });
  expect(changesOf(usual, { b: "New" }, { ...usual, b: "New" })).toEqual({});
  expect(changesOf(usual, { b: "New" }, usual)).toEqual({ b: null });
});

it("finds placeholders the site cannot fill in", () => {
  expect(unknownPlaceholders(usual, { a: "{{title}}", b: "x" })).toEqual([]);
  expect(unknownPlaceholders(usual, { a: "{{ name }}", b: "{{title}}" })).toEqual(
    ["name", "title"]
  );
});
