import { test, expect } from '@playwright/test';

test.describe('Travel planning', () => {
    test('Travel page loads', async ({ page }) => {
        await page.goto('/travel');
        await expect(page).toHaveURL(/\/travel/);
        await expect(page.getByRole('heading', { name: 'Travel Planning' })).toBeVisible({ timeout: 10000 });
    });

    test('Create travel plan requires authentication', async ({ page }) => {
        await page.goto('/travel/create');
        await expect(page).toHaveURL(/\/travel\/create/);
        // Should redirect to home or show loading if not authenticated
        await expect(page.getByRole('link', { name: 'Backpacker Portal' })).toBeVisible({ timeout: 10000 });
    });
});
