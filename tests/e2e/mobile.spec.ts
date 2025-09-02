import { expect, test } from '@playwright/test';

// Regex constants for performance
const CLOSE_BUTTON_REGEX = /close|×|zavřít/i;

test.describe('Mobile navigation', () => {
  test('mobile menu opens and closes', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto('/');

    // Mobile menu button should be visible, desktop navigation hidden
    await expect(
      page.getByRole('button', { name: 'Toggle menu' })
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Market' })).not.toBeVisible();

    // Open mobile menu
    await page.getByRole('button', { name: 'Toggle menu' }).click();

    // Mobile navigation should be visible - check the mobile menu container specifically
    const mobileMenu = page.locator(
      '.border-gray-200.border-t.bg-white.shadow-lg.md\\:hidden'
    );
    await expect(mobileMenu).toBeVisible();

    // Check that navigation links are visible in mobile menu
    const mobileLinks = mobileMenu.getByRole('link');
    await expect(mobileLinks.first()).toBeVisible();

    // Try to click on first visible link
    await mobileLinks.first().click();

    // Should navigate somewhere
    await expect(page.url()).not.toBe('http://localhost:5174/');
  });

  test('mobile auth buttons work', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto('/');

    // Open mobile menu
    await page.getByRole('button', { name: 'Toggle menu' }).click();

    // Auth buttons should be visible
    const mobileMenu = page.locator(
      '.border-gray-200.border-t.bg-white.shadow-lg.md\\:hidden'
    );
    await expect(mobileMenu.locator('[data-auth="login"]')).toBeVisible();
    await expect(mobileMenu.locator('[data-auth="register"]')).toBeVisible();

    // Click login button
    await mobileMenu.locator('[data-auth="login"]').click();

    // Auth modal should open
    await expect(
      page.getByRole('button', { name: CLOSE_BUTTON_REGEX })
    ).toBeVisible();
  });
});
