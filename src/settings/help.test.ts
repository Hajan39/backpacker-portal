import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import help from "../../public/locales/en/help.json";

const KEY = /^[a-z][A-Za-z]*\.[a-z][A-Za-z]*$/;

const known = Object.entries(help).flatMap(([form, fields]) =>
  Object.keys(fields).map((field) => `${form}.${field}`)
);
const code = globSync("src/**/*.tsx", {
  exclude: (path) => /test|__tests__/.test(path),
})
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");

it("every question mark has its text", () => {
  const asked = [...code.matchAll(/(?:help|topic)="([^"]+)"/g)].map(
    ([, key]) => key ?? ""
  );
  expect(asked.length).toBeGreaterThan(100);
  expect(asked.filter((key) => KEY.test(key) && !known.includes(key))).toEqual(
    []
  );
});

it("every text belongs to a field", () => {
  // `budget.${name}` takes the names of the fields of that form.
  const byName = new Set(
    [...code.matchAll(/(?:help|topic)=\{`([a-z]+)\.\$\{/g)].map(
      ([, form]) => form
    )
  );
  expect(
    known.filter(
      (key) =>
        !(code.includes(`"${key}"`) || byName.has(key.split(".")[0] ?? ""))
    )
  ).toEqual([]);
});
