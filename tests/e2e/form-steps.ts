import { expect, type Page } from "@playwright/test";

/** The heading of the open step of a long form. */
export const stepHeading = (page: Page) =>
  page.locator("main form").getByRole("heading", { level: 2 });

/** The first step of an advert. Nothing is chosen in advance. */
export async function chooseCategory(page: Page, name: string) {
  await page.getByLabel("Category").click();
  await page.getByRole("option", { name, exact: true }).click();
}

/** Goes on to the step with this name. */
export async function nextStep(page: Page, name: string) {
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(stepHeading(page)).toContainText(name);
}
