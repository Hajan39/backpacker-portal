import { expect, type Page } from "@playwright/test";

/** The heading of the open step of a long form. */
export const stepHeading = (page: Page) =>
  page.locator("main form").getByRole("heading", { level: 2 });

/** The first step of an advert. Nothing is chosen in advance. */
export async function chooseCategory(page: Page, name: string) {
  await page
    .getByRole("group", { name: "Category" })
    .getByLabel(name, { exact: true })
    .check();
}

/** Goes on to the step with this name. */
export async function nextStep(page: Page, name: string) {
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(stepHeading(page)).toContainText(name);
}

/**
 * The names of the fields that show the star, that tell a screen reader they
 * are required, and that are marked as wrong.
 */
export const fieldsOf = (page: Page) =>
  page.locator("main form").evaluate((form) => {
    const found = {
      marked: [] as string[],
      required: [] as string[],
      refused: [] as string[],
    };
    for (const label of form.querySelectorAll("label, legend")) {
      // One star for a whole group of choices.
      const inGroup = label.matches("fieldset[data-testid^=choice-] label");
      const control = (
        label instanceof HTMLLabelElement
          ? label.control
          : label.parentElement?.querySelector("input")
      ) as HTMLElement | null | undefined;
      if (inGroup) {
        continue;
      }
      if (!control?.checkVisibility()) {
        continue;
      }
      const name =
        label.querySelector("span")?.textContent || label.textContent || "";
      const mark = label.querySelector('[data-slot="required-mark"]');
      if (mark?.checkVisibility()) {
        found.marked.push(name);
      }
      if (control.matches(":required, [aria-required=true]")) {
        found.required.push(name);
      }
      if (control.getAttribute("aria-invalid") === "true") {
        found.refused.push(name);
      }
    }
    return found;
  });
