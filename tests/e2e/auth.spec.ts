import { expect, test } from "@playwright/test";

/**
 * BASIC AUTH UI TESTS
 * These tests verify auth UI without requiring actual authentication
 */

// Regex constants for performance
const CLOSE_BUTTON_REGEX = /close|×|zavřít/i;

test.describe("Auth UI", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/");
	});

	test("login modal opens and closes", async ({ page }) => {
		// Open login modal
		const loginButton = page.locator('header [data-auth="login"]');
		await expect(loginButton).toBeVisible();
		await loginButton.click();

		// Verify modal is open
		const closeButton = page.getByRole("button", { name: CLOSE_BUTTON_REGEX });
		await expect(closeButton).toBeVisible();

		// Close modal
		await closeButton.click();

		// Verify modal is closed
		await expect(closeButton).not.toBeVisible();
	});

	test("register modal opens", async ({ page }) => {
		// Open register modal
		const registerButton = page.locator('header [data-auth="register"]');
		await expect(registerButton).toBeVisible();
		await registerButton.click();

		// Verify modal is open
		const closeButton = page.getByRole("button", { name: CLOSE_BUTTON_REGEX });
		await expect(closeButton).toBeVisible();
	});

	test("login form has required fields", async ({ page }) => {
		// Open login modal
		await page.locator('header [data-auth="login"]').click();

		// Use visible modal inputs to avoid strict mode collisions with hidden/duplicate fields
		const emailInput = page.locator('input[type="email"]:visible').first();
		const passwordInput = page
			.locator('input[type="password"]:visible')
			.first();

		await expect(emailInput).toBeVisible();
		await expect(passwordInput).toBeVisible();

		// Check for submit button
		const submitButton = page.locator('[data-testid="login-submit"]');
		await expect(submitButton).toBeVisible();
	});

	test("form validates empty email", async ({ page }) => {
		await page.locator('header [data-auth="login"]').click();

		// Fill only password
		await page
			.locator('input[type="password"]:visible')
			.first()
			.fill("TestPassword123");

		// Try to submit
		const submitButton = page.locator('[data-testid="login-submit"]');
		await submitButton.click();

		// Email field should have validation error (HTML5)
		const emailInput = page.locator('input[type="email"]:visible').first();
		const isValid = await emailInput.evaluate(
			(el: HTMLInputElement) => el.validity.valid,
		);
		expect(isValid).toBe(false);
	});

	test("form validates invalid email format", async ({ page }) => {
		await page.locator('header [data-auth="login"]').click();

		// Fill invalid email
		const emailInput = page.locator('input[type="email"]:visible').first();
		await emailInput.fill("not-an-email");
		await page
			.locator('input[type="password"]:visible')
			.first()
			.fill("TestPassword123");

		// Try to submit
		const submitButton = page.locator('[data-testid="login-submit"]');
		await submitButton.click();

		// Email field should have validation error
		const isValid = await emailInput.evaluate(
			(el: HTMLInputElement) => el.validity.valid,
		);
		expect(isValid).toBe(false);
	});
});
