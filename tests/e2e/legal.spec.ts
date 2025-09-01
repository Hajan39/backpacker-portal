import { test, expect } from '@playwright/test';

test.describe('Legal pages content', () => {
    test('Terms has hero, sections and contact info', async ({ page }) => {
        await page.goto('/legal/terms-of-service');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.getByText(/Podmínky použití|Terms of use/i)).toBeVisible();
        await expect(page.getByText(/Kontakt pro právní otázky|Contact for legal questions/i)).toBeVisible();

        // Check for key sections
        await expect(page.getByText(/Acceptance of terms|Acceptance of terms/i)).toBeVisible();
        await expect(page.getByText(/User obligations|User obligations/i)).toBeVisible();
        await expect(page.getByText(/Prohibited activities|Prohibited activities/i)).toBeVisible();
    });

    test('Privacy Policy has content', async ({ page }) => {
        await page.goto('/legal/privacy-policy');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.getByRole('heading', { level: 1 })).toContainText(/Privacy Policy|Ochrana osobních údajů/i);
    });

    test('Cookies page has content', async ({ page }) => {
        await page.goto('/legal/cookies');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.getByRole('heading', { level: 1 })).toContainText(/Cookie Policy|Cookies|Cookie Usage/i);
    });

    test('Legal pages have breadcrumb navigation', async ({ page }) => {
        await page.goto('/legal/terms-of-service');
        await expect(page.getByText(/Legal|Právní/i)).toBeVisible();

        await page.goto('/legal/privacy-policy');
        await expect(page.getByText(/Legal|Právní/i)).toBeVisible();
    });
});


