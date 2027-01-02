/**
 * Texts in public/locales/en that no code seems to use: `npm run i18n:unused`.
 *
 * A guess from reading the code: a key counts as used when it, or the group it is
 * in, is written somewhere, also with a part filled in, as in `status.${state}`.
 * So look before you delete one. tests/unit/unused-texts.test.ts keeps the number.
 */
import { globSync, readdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const ENGLISH = "public/locales/en";
// Every text of it goes into the sign-in e-mails, see auth-mails.mjs.
const NOT_OF_THE_SITE = "auth-mail.json";
const CODE = [
  "src/**/*.{ts,tsx}",
  "api/**/*.ts",
  "middleware.ts",
  "scripts/build/native-texts.mjs",
];
const NOT_CODE = /\.test\.|__tests__|\.gen\.ts$|_notification-texts|database\./;
const PLURAL = /_(zero|one|two|few|many|other)$/;
// One after another and line by line: the quote in "don't" hides less.
// The last one is for a template inside a template.
const TEXTS = [
  /"([^"\n]*)"/g,
  /'([^'\n]*)'/g,
  /`([^`\n]*)`/g,
  /\(`([^`\n]*)`/g,
];
const FILLED = /\$\{[^}]*\}/;
const NAMESPACE = /^[a-z]+:/;
const WORD = /[a-z]/i;
const KEY = /^[\w.-]+$/;
const SPECIAL = /[.*+?^${}()|[\]\\]/g;

const flatten = (value, path = "") =>
  typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([key, child]) =>
        flatten(child, path ? `${path}.${key}` : key)
      )
    : [path];

/** @returns tells for a key whether the code mentions it */
export function usedIn(sources) {
  const whole = new Set();
  const patterns = new Set();
  for (const source of sources) {
    for (const [, quoted] of TEXTS.flatMap((text) => [
      ...source.matchAll(text),
    ])) {
      const text = quoted.replace(NAMESPACE, "");
      const parts = text.split(FILLED);
      if (parts.length === 1) {
        whole.add(text);
      } else if (
        // Not `${a}.${b}`, which would fit every key.
        WORD.test(parts.join("")) &&
        parts.join("").includes(".") &&
        parts.every((part) => part === "" || KEY.test(part))
      ) {
        patterns.add(
          parts.map((part) => part.replace(SPECIAL, "\\$&")).join("[^.]+")
        );
      }
    }
  }
  const filled = new RegExp(`^(${[...patterns].join("|") || "(?!)"})(\\.|$)`);
  return (key) => {
    const stem = key.replace(PLURAL, "");
    const steps = stem.split(".");
    return (
      whole.has(stem) ||
      whole.has(key) ||
      filled.test(stem) ||
      // The group is handed over as a whole. One word alone says too little.
      steps.some((_, at) => at > 1 && whole.has(steps.slice(0, at).join(".")))
    );
  };
}

export function unusedTexts() {
  const isUsed = usedIn(
    globSync(CODE)
      .filter((file) => !NOT_CODE.test(file))
      .map((file) => readFileSync(file, "utf8"))
  );
  const files = readdirSync(ENGLISH).filter((file) => file !== NOT_OF_THE_SITE);
  return files.flatMap((file) =>
    flatten(JSON.parse(readFileSync(`${ENGLISH}/${file}`, "utf8")))
      .filter((key) => !isUsed(key))
      .map((key) => `${file}: ${key}`)
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const unused = unusedTexts();
  console.log([...unused, `${unused.length} texts look unused.`].join("\n"));
}
