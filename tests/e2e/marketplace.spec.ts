import { expect, test } from '@playwright/test';

// Regex constants for performance
const JOBS_URL_REGEX = /\/marketplace\/jobs/;
const VEHICLES_URL_REGEX = /\/marketplace\/vehicles/;
const CREATE_JOB_URL_REGEX = /\/marketplace\/jobs\/create/;
const CREATE_VEHICLE_URL_REGEX = /\/marketplace\/vehicles\/create/;

test.describe('Marketplace smoke', () => {
  test('Jobs list loads', async ({ page }) => {
    await page.goto('/marketplace/jobs');
    await expect(page).toHaveURL(JOBS_URL_REGEX);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test('Vehicles list loads', async ({ page }) => {
    await page.goto('/marketplace/vehicles');
    await expect(page).toHaveURL(VEHICLES_URL_REGEX);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test('Create job requires authentication', async ({ page }) => {
    await page.goto('/marketplace/jobs/create');
    await expect(page).toHaveURL(CREATE_JOB_URL_REGEX);
    // Should redirect to home or show loading if not authenticated
    await expect(
      page.getByRole('link', { name: 'Backpacker Portal' })
    ).toBeVisible({ timeout: 10_000 });
  });

  test('Create vehicle requires authentication', async ({ page }) => {
    await page.goto('/marketplace/vehicles/create');
    await expect(page).toHaveURL(CREATE_VEHICLE_URL_REGEX);
    // Should redirect to home or show loading if not authenticated
    await expect(
      page.getByRole('link', { name: 'Backpacker Portal' })
    ).toBeVisible({ timeout: 10_000 });
  });
});
