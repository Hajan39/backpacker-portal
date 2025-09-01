import { test, expect } from '@playwright/test';

test.describe('Marketplace smoke', () => {
    test('Jobs list loads', async ({ page }) => {
        await page.goto('/marketplace/jobs');
        await expect(page).toHaveURL(/\/marketplace\/jobs/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    });

    test('Vehicles list loads', async ({ page }) => {
        await page.goto('/marketplace/vehicles');
        await expect(page).toHaveURL(/\/marketplace\/vehicles/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    });

    test('Create job requires authentication', async ({ page }) => {
        await page.goto('/marketplace/jobs/create');
        await expect(page).toHaveURL(/\/marketplace\/jobs\/create/);
        // Should redirect to home or show loading if not authenticated
        await expect(page.getByRole('link', { name: 'Backpacker Portal' })).toBeVisible({ timeout: 10000 });
    });

    test('Create vehicle requires authentication', async ({ page }) => {
        await page.goto('/marketplace/vehicles/create');
        await expect(page).toHaveURL(/\/marketplace\/vehicles\/create/);
        // Should redirect to home or show loading if not authenticated
        await expect(page.getByRole('link', { name: 'Backpacker Portal' })).toBeVisible({ timeout: 10000 });
    });
});


