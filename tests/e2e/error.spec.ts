import { expect, test } from '@playwright/test';

// Regex constants for performance
const ERROR_TEXT_REGEX = /not found|nenalezeno|404/i;

test.describe('Error/NotFound', () => {
  test('unknown route shows Not Found or redirects to home', async ({
    page,
  }) => {
    await page.goto('/definitely-not-a-real-route');
    // Either shows a Not Found message or redirects to home
    try {
      await expect(page.getByText(ERROR_TEXT_REGEX)).toBeVisible({
        timeout: 3000,
      });
    } catch {
      // If not found text is not visible, check if we're redirected to home
      await expect(
        page.getByRole('link', { name: 'Backpacker Portal' })
      ).toBeVisible({ timeout: 3000 });
    }
  });

  test('invalid marketplace route redirects appropriately', async ({
    page,
  }) => {
    await page.goto('/marketplace/nonexistent');
    // Should either redirect to marketplace home or show not found
    await expect(
      page.getByRole('link', { name: 'Backpacker Portal' })
    ).toBeVisible({ timeout: 5000 });
  });
});
