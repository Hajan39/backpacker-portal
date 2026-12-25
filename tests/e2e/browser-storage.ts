import type { Page } from "@playwright/test";
import { BROWSER_STORAGE } from "../../src/settings/browser-storage";

// i18next and Supabase write these to see if storage works, then remove them.
const PROBES = /^localStorage (?:i18next\.translate\.boo|lswt-[\d.]+)$/;

/** Notes every name written to the browser, even one deleted right after. */
export async function noteStorage(page: Page): Promise<Set<string>> {
  const seen = new Set<string>();
  await page.exposeFunction("noteStored", (entry: string) => {
    seen.add(entry);
  });
  await page.addInitScript(() => {
    const note = (entry: string) =>
      (window as unknown as { noteStored: (e: string) => void }).noteStored(
        entry
      );
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function setItem(name, value) {
      note(
        `${this === window.localStorage ? "localStorage" : "sessionStorage"} ${name}`
      );
      original.call(this, name, value);
    };
  });
  return seen;
}

/** What was stored although the cookie page does not mention it. */
export function unlisted(seen: Set<string>): string[] {
  const listed = BROWSER_STORAGE.flatMap(({ names, where }) =>
    names.map((name) => `${where} ${name}`)
  );
  return [...seen].filter(
    (entry) =>
      !(
        PROBES.test(entry) ||
        listed.some((name) =>
          name.endsWith("*")
            ? entry.startsWith(name.slice(0, -1))
            : entry === name
        )
      )
  );
}
