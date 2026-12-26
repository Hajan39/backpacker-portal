import { globSync, readFileSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";

/** docs/ui-rules.md. The numbers of the old code may only go down. */
const LIMITS = "tests/unit/ui-rules.limits.json";
const CLASSES = /"[^"]*"/g;

const matches = (pattern: RegExp) => (code: string) =>
  code.match(pattern)?.length ?? 0;

const RULES: Record<string, (code: string) => number> = {
  button: matches(/<button\b/g),
  // Choosing files has no component of its own.
  input: (code) =>
    [...code.matchAll(/<input\b[\s\S]*?\/>/g)].filter(
      ([tag]) => !/type="(file|hidden)"/.test(tag)
    ).length,
  textarea: matches(/<textarea\b/g),
  select: matches(/<select\b/g),
  card: (code) =>
    (code.match(CLASSES) ?? []).filter(
      (text) =>
        /(^"|\s)rounded(-\w+)?[\s"]/.test(text) &&
        /(^"|\s)border[\s"]/.test(text) &&
        /(^"|\s)bg-card[\s"]/.test(text)
    ).length,
  role: matches(
    /role="(alertdialog|dialog|listbox|menu|switch|tablist)"/g
  ),
  radix: matches(/from "@radix-ui\//g),
  size: matches(/-\[[\d.]+(px|rem|vh|vw|dvh)\]/g),
  style: matches(/\bstyle=\{/g),
  oldVariant: matches(/variant="(amber|error|primary|success|warning)"/g),
};

type Limits = Record<string, Record<string, number>>;

function count(): Limits {
  const files = globSync("src/**/*.tsx")
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => !/components\/ui\/|__tests__|\.test\./.test(file))
    .sort();
  const found: Limits = {};
  for (const file of files) {
    const code = readFileSync(file, "utf8");
    const broken = Object.entries(RULES)
      .map(([rule, of]) => [rule, of(code)] as const)
      .filter(([, times]) => times > 0);
    if (broken.length > 0) {
      found[file] = Object.fromEntries(broken);
    }
  }
  return found;
}

it("counts what the rules are about", () => {
  expect(RULES.card('className="rounded-xl border bg-card p-4"')).toBe(1);
  expect(RULES.card('className="rounded-xl border-t bg-card/50"')).toBe(0);
  expect(RULES.input('<input type="file" /><input\n value={a} />')).toBe(1);
  expect(RULES.button("<Button /><button>")).toBe(1);
  expect(RULES.size('"w-[327px] max-w-md grid-cols-[1fr_auto]"')).toBe(1);
});

it("no file breaks the UI rules more often than before", () => {
  const found = count();
  const limits: Limits = JSON.parse(readFileSync(LIMITS, "utf8"));
  const differences = (sign: 1 | -1) =>
    [...new Set([...Object.keys(found), ...Object.keys(limits)])].flatMap(
      (file) =>
        Object.keys(RULES).flatMap((rule) => {
          const now = found[file]?.[rule] ?? 0;
          const most = limits[file]?.[rule] ?? 0;
          return (now - most) * sign > 0
            ? [`${file}: ${rule} ${most} -> ${now}`]
            : [];
        })
    );
  expect(differences(1), "See docs/ui-rules.md").toEqual([]);
  if (process.env.UPDATE_UI_LIMITS) {
    writeFileSync(LIMITS, `${JSON.stringify(found, null, 2)}\n`);
  } else {
    expect(
      differences(-1),
      "Better than before. Run: UPDATE_UI_LIMITS=1 npx vitest run tests/unit/ui-rules"
    ).toEqual([]);
  }
});
