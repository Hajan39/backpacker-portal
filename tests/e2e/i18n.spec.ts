import { test, expect } from '@playwright/test';

test.describe('Language switcher', () => {
    test('switch language in header', async ({ page }) => {
        await page.goto('/');
        const select = page.getByLabel(/Language|Jazyk/i);
        await expect(select).toBeVisible();
        await select.selectOption('cs');

        // Check for Czech navigation text that appears after language switch
        await expect(page.locator('nav').getByRole('link', { name: 'Market' })).toBeVisible();
        await expect(page.locator('nav').getByRole('link', { name: 'Práce' })).toBeVisible();
        await expect(page.locator('nav').getByRole('link', { name: 'Cestování' })).toBeVisible();
    });

    test('switch back to English', async ({ page }) => {
        await page.goto('/');
        const select = page.getByLabel(/Language|Jazyk/i);
        await select.selectOption('cs');
        await select.selectOption('en');

        // Check for English navigation text
        await expect(page.locator('nav').getByRole('link', { name: 'Vehicles' })).toBeVisible();
        await expect(page.locator('nav').getByRole('link', { name: 'Job Offers' })).toBeVisible();
    });
});


