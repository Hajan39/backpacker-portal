import { expect, test } from "@playwright/test";
import { mockSite } from "./smoke-helpers";

test("the footer gives an e-mail, the contact page the operator", async ({
  page,
}) => {
  await mockSite(page);
  await page.goto("/info/contact");
  const footer = page.locator("footer");
  await expect(
    footer.getByRole("link", { name: "contact@backpackerportal.com" })
  ).toBeVisible();
  await expect(footer).not.toContainText(/Povrly|Ústecká|\+420/);

  // Who runs the site, and where, has to be somewhere on it.
  await expect(page.locator("main")).toContainText(
    /Jan Hanč.*06328229.*Ústecká 94\/9/
  );
});
