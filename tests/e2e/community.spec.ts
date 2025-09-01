import { test, expect } from '@playwright/test';

test.describe('Community features', () => {
    test('Community page loads', async ({ page }) => {
        await page.goto('/community');
        await expect(page).toHaveURL(/\/community/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    });

    test('Feedback page loads', async ({ page }) => {
        await page.goto('/feedback');
        await expect(page).toHaveURL(/\/feedback/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    });

    test('FAQ page loads', async ({ page }) => {
        await page.goto('/faq');
        await expect(page).toHaveURL(/\/faq/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    });

    test('About page loads', async ({ page }) => {
        await page.goto('/info/about');
        await expect(page).toHaveURL(/\/info\/about/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    });

    test('Contact page loads', async ({ page }) => {
        await page.goto('/info/contact');
        await expect(page).toHaveURL(/\/info\/contact/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    });

    test('Help page loads', async ({ page }) => {
        await page.goto('/info/help');
        await expect(page).toHaveURL(/\/info\/help/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    });
});
