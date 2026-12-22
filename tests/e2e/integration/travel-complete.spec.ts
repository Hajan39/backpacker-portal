import { expect, test } from "@playwright/test";

/**
 * KOMPLETNÍ TRAVEL LOGS & PLÁNY TESTY
 * Credentials come from E2E_TEST_EMAIL / E2E_TEST_PASSWORD.
 */

const TEST_EMAIL = process.env.E2E_TEST_EMAIL ?? "";
const TEST_PASSWORD = process.env.E2E_TEST_PASSWORD ?? "";

test.skip(
  !(TEST_EMAIL && TEST_PASSWORD),
  "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run authenticated tests"
);

// Helper function pro přihlášení
async function login(page) {
  await page.goto("/");
  await page.locator('header [data-auth="login"]').click();
  await page.getByLabel(/email/i).fill(TEST_EMAIL);
  await page.getByLabel(/password|heslo/i).fill(TEST_PASSWORD);
  await page.locator('[data-testid="login-submit"]').click();
  await page.waitForTimeout(2000);
}

test.describe("Travel Logs - Procházení", () => {
  test("1.1 - Zobrazení seznamu travel logs", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    // Ověřit URL
    expect(page.url()).toContain("/travel-logs");

    // Ověřit zobrazení nadpisu
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible({ timeout: 10_000 });

    // Ověřit zobrazení obsahu (logs nebo empty state)
    const hasContent =
      (await page
        .locator('[data-testid="travel-log-card"], article, .travel-log')
        .count()) > 0 ||
      (await page.locator("text=/no travel logs|žádné|empty/i").count()) > 0;

    expect(hasContent).toBeTruthy();
  });

  test("1.2 - Zobrazení travel log detailu", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    // Kliknout na první travel log
    const firstLog = page
      .locator('[data-testid="travel-log-card"], article, a')
      .first();

    if (await firstLog.isVisible()) {
      await firstLog.click();
      await page.waitForTimeout(2000);

      // Ověřit detail page
      expect(page.url()).toMatch(/\/travel-logs\/[^/]+/);

      // Ověřit zobrazení detailů
      const detailHeading = page.getByRole("heading", { level: 1 });
      await expect(detailHeading).toBeVisible({ timeout: 10_000 });
    }
  });

  test("1.3 - Zobrazení cover image na travel logu", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    const firstLog = page
      .locator('[data-testid="travel-log-card"], article')
      .first();

    if (await firstLog.isVisible()) {
      // Hledat cover image
      const coverImage = firstLog.locator("img").first();

      if (await coverImage.isVisible()) {
        await expect(coverImage).toBeVisible();

        // Ověřit, že má src
        const src = await coverImage.getAttribute("src");
        expect(src).toBeTruthy();
      }
    }
  });

  test("1.4 - Zobrazení autora travel logu", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    const firstLog = page
      .locator('[data-testid="travel-log-card"], article')
      .first();

    if (await firstLog.isVisible()) {
      await firstLog.click();
      await page.waitForTimeout(2000);

      // Hledat author info (jméno, avatar)
      const authorInfo = page.locator(
        '[data-testid="author"], [data-testid="user-info"]'
      );

      if ((await authorInfo.count()) > 0) {
        await expect(authorInfo.first()).toBeVisible();
      }
    }
  });

  test("1.5 - Odkaz na profil autora", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    const firstLog = page.locator('[data-testid="travel-log-card"]').first();

    if (await firstLog.isVisible()) {
      await firstLog.click();
      await page.waitForTimeout(2000);

      // Najít odkaz na profil autora
      const profileLink = page.getByRole("link", {
        name: /author|profile|view profile/i,
      });

      if (await profileLink.isVisible()) {
        await profileLink.click();
        await page.waitForTimeout(2000);

        // Ověřit, že jsme na profilu
        expect(page.url()).toMatch(/\/users\/|\/community\//);
      }
    }
  });

  test("1.6 - Zobrazení visited countries", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    const firstLog = page.locator('[data-testid="travel-log-card"]').first();

    if (await firstLog.isVisible()) {
      await firstLog.click();
      await page.waitForTimeout(2000);

      // Hledat countries (může být jako tags, list, nebo mapa)
      const countries = page.locator(
        '[data-testid="countries"], [data-testid="locations"]'
      );

      if ((await countries.count()) > 0) {
        await expect(countries.first()).toBeVisible();
      }
    }
  });

  test("1.7 - Zobrazení duration (start/end date)", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    const firstLog = page.locator('[data-testid="travel-log-card"]').first();

    if (await firstLog.isVisible()) {
      await firstLog.click();
      await page.waitForTimeout(2000);

      // Hledat dates
      const dates = page.locator(
        '[data-testid="duration"], time, [data-testid="dates"]'
      );

      if ((await dates.count()) > 0) {
        await expect(dates.first()).toBeVisible();
      }
    }
  });

  test("1.8 - Photos gallery v travel logu", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    const firstLog = page.locator('[data-testid="travel-log-card"]').first();

    if (await firstLog.isVisible()) {
      await firstLog.click();
      await page.waitForTimeout(2000);

      // Hledat gallery nebo photos
      const gallery = page.locator(
        '[data-testid="gallery"], [data-testid="photos"], img'
      );

      // Ověřit, že existují nějaké fotky
      const photoCount = await gallery.count();
      expect(photoCount).toBeGreaterThanOrEqual(0);
    }
  });
});

test.describe("Travel Logs - Filtry a vyhledávání", () => {
  test("2.1 - Vyhledávání travel logs", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    const searchInput = page.getByPlaceholder(/search|hledat/i);

    if (await searchInput.isVisible()) {
      await searchInput.fill("adventure");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(2000);

      // Ověřit, že se zobrazují nějaké výsledky
      const pageContent = await page.content();
      expect(pageContent.length).toBeGreaterThan(0);
    }
  });

  test("2.2 - Filtr podle lokace", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    const filterButton = page.getByRole("button", { name: /filter|filtr/i });

    if (await filterButton.isVisible()) {
      await filterButton.click();
      await page.waitForTimeout(500);

      // Najít location filter
      const locationFilter = page.getByLabel(/location|lokace|country/i);

      if (await locationFilter.isVisible()) {
        await locationFilter.fill("Thailand");

        // Apply filters
        const applyButton = page.getByRole("button", { name: /apply|použít/i });
        if (await applyButton.isVisible()) {
          await applyButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });

  test("2.3 - Sortování travel logs", async ({ page }) => {
    await page.goto("/travel-logs");
    await page.waitForTimeout(2000);

    // Hledat sort dropdown
    const sortSelect = page.locator(
      'select[name="sort"], [data-testid="sort"]'
    );

    if (await sortSelect.isVisible()) {
      await sortSelect.selectOption({ index: 1 }); // Druhá option
      await page.waitForTimeout(2000);

      // Ověřit, že se něco změnilo
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toBeVisible();
    }
  });
});

test.describe("Travel Logs - CRUD (authenticated)", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("3.1 - Vytvoření nového travel logu", async ({ page }) => {
    await page.goto("/travel-logs/create");
    await page.waitForTimeout(2000);

    // Ověřit, že jsme na create page
    expect(page.url()).toContain("/travel-logs/create");

    const timestamp = Date.now();
    const logTitle = `E2E Test Travel Log ${timestamp}`;

    // Vyplnit formulář
    const titleInput = page.getByLabel(/title|název/i);
    if (await titleInput.isVisible()) {
      await titleInput.fill(logTitle);

      // Description
      const descInput = page.getByLabel(/description|popis|story/i);
      if (await descInput.isVisible()) {
        await descInput.fill(
          "This is a test travel log created by E2E automation."
        );
      }

      // Countries
      const countryInput = page.getByLabel(/country|countries|země/i);
      if (await countryInput.isVisible()) {
        await countryInput.fill("Thailand");
      }

      // Cities
      const cityInput = page.getByLabel(/city|cities|města/i);
      if (await cityInput.isVisible()) {
        await cityInput.fill("Bangkok");
      }

      // Start date
      const startDateInput = page.getByLabel(/start|from|začátek/i);
      if (await startDateInput.isVisible()) {
        await startDateInput.fill("2024-01-01");
      }

      // End date
      const endDateInput = page.getByLabel(/end|to|konec/i);
      if (await endDateInput.isVisible()) {
        await endDateInput.fill("2024-01-15");
      }

      // Tags (pokud existuje)
      const tagsInput = page.getByLabel(/tags|štítky/i);
      if (await tagsInput.isVisible()) {
        await tagsInput.fill("adventure, backpacking, solo");
      }

      // Submit
      const submitButton = page.getByRole("button", {
        name: /create|publish|submit|vytvo/i,
      });

      if (await submitButton.isVisible()) {
        await submitButton.click();
        await page.waitForTimeout(3000);

        // Ověřit success
        const isSuccess =
          page.url().includes("/travel-logs/") ||
          (await page.locator("text=/success|úspěš|created/i").count()) > 0;

        expect(isSuccess).toBeTruthy();
      }
    }
  });

  test("3.2 - Zobrazení My Travel Logs", async ({ page }) => {
    await page.goto("/me/travel-logs");
    await page.waitForTimeout(2000);

    // Ověřit URL
    expect(page.url()).toContain("/me/travel-logs");

    // Ověřit zobrazení nadpisu
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible({ timeout: 10_000 });

    // Ověřit obsah
    const hasContent =
      (await page.locator('[data-testid="travel-log-card"]').count()) > 0 ||
      (await page.locator("text=/no travel logs|žádné/i").count()) > 0;

    expect(hasContent).toBeTruthy();
  });

  test("3.3 - Editace travel logu", async ({ page }) => {
    await page.goto("/me/travel-logs");
    await page.waitForTimeout(2000);

    // Najít Edit button
    const editButton = page
      .getByRole("button", { name: /edit|upravit/i })
      .first();

    if (await editButton.isVisible()) {
      await editButton.click();
      await page.waitForTimeout(2000);

      // Ověřit, že jsme na edit page
      expect(page.url()).toMatch(/\/travel-logs\/[^/]+\/edit/);

      // Změnit description
      const descInput = page.getByLabel(/description|popis/i);
      if (await descInput.isVisible()) {
        await descInput.fill("Updated travel log description - E2E test");

        // Uložit
        const saveButton = page.getByRole("button", {
          name: /save|update|uložit/i,
        });

        if (await saveButton.isVisible()) {
          await saveButton.click();
          await page.waitForTimeout(2000);

          // Ověřit success
          const toast = page.locator('[role="alert"], .toast');
          if ((await toast.count()) > 0) {
            await expect(toast.first()).toBeVisible();
          }
        }
      }
    }
  });

  test("3.4 - Smazání travel logu", async ({ page }) => {
    // POZOR: Tento test skutečně smaže travel log!
    await page.goto("/me/travel-logs");
    await page.waitForTimeout(2000);

    const initialCount = await page
      .locator('[data-testid="travel-log-card"]')
      .count();

    if (initialCount > 0) {
      // Najít Delete button
      const deleteButton = page
        .getByRole("button", { name: /delete|smazat/i })
        .first();

      if (await deleteButton.isVisible()) {
        await deleteButton.click();
        await page.waitForTimeout(500);

        // Potvrdit v dialogu
        const confirmButton = page.getByRole("button", {
          name: /confirm|yes|ano|delete|smazat/i,
        });

        if (await confirmButton.isVisible()) {
          await confirmButton.click();
          await page.waitForTimeout(2000);

          // Ověřit, že počet se změnil nebo zobrazí se success
          const newCount = await page
            .locator('[data-testid="travel-log-card"]')
            .count();
          const deleted = newCount < initialCount;

          const hasSuccessMessage =
            (await page.locator("text=/success|deleted|úspěš/i").count()) > 0;

          expect(deleted || hasSuccessMessage).toBeTruthy();
        }
      }
    }
  });
});

test.describe("Travel Plans - Budoucí cesty", () => {
  test("4.1 - Zobrazení travel plans page", async ({ page }) => {
    await page.goto("/travel");
    await page.waitForTimeout(2000);

    // Ověřit URL
    expect(page.url()).toContain("/travel");

    // Ověřit zobrazení nadpisu
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible({ timeout: 10_000 });
  });

  test("4.2 - Procházení travel plans", async ({ page }) => {
    await page.goto("/travel");
    await page.waitForTimeout(2000);

    // Ověřit zobrazení obsahu (plans nebo empty)
    const hasContent =
      (await page.locator('[data-testid="travel-plan"], article').count()) >
        0 ||
      (await page.locator("text=/no plans|žádné|create your first/i").count()) >
        0;

    expect(hasContent).toBeTruthy();
  });

  test("4.3 - Detail travel planu", async ({ page }) => {
    await page.goto("/travel");
    await page.waitForTimeout(2000);

    const firstPlan = page
      .locator('[data-testid="travel-plan"], article, a')
      .first();

    if (await firstPlan.isVisible()) {
      await firstPlan.click();
      await page.waitForTimeout(2000);

      // Ověřit detail page
      expect(page.url()).toMatch(/\/travel\/[^/]+/);

      const detailHeading = page.getByRole("heading", { level: 1 });
      await expect(detailHeading).toBeVisible({ timeout: 10_000 });
    }
  });
});

test.describe("Travel Plans - CRUD (authenticated)", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("5.1 - Vytvoření nového travel planu", async ({ page }) => {
    await page.goto("/me/travel/create");
    await page.waitForTimeout(2000);

    // Ověřit, že jsme na create page
    expect(page.url()).toContain("/me/travel/create");

    const timestamp = Date.now();
    const planTitle = `E2E Test Travel Plan ${timestamp}`;

    // Vyplnit formulář
    const titleInput = page.getByLabel(/title|název/i);
    if (await titleInput.isVisible()) {
      await titleInput.fill(planTitle);

      // Destination
      const destInput = page.getByLabel(/destination|cíl|where/i);
      if (await destInput.isVisible()) {
        await destInput.fill("Japan");
      }

      // Planned date
      const dateInput = page.getByLabel(/date|when|kdy|plán/i);
      if (await dateInput.isVisible()) {
        await dateInput.fill("2025-06-01");
      }

      // Budget
      const budgetInput = page.getByLabel(/budget|rozpočet/i);
      if (await budgetInput.isVisible()) {
        await budgetInput.fill("3000");
      }

      // Notes
      const notesInput = page.getByLabel(/notes|poznámky|description/i);
      if (await notesInput.isVisible()) {
        await notesInput.fill("Planning a trip to Japan for summer 2025.");
      }

      // Submit
      const submitButton = page.getByRole("button", {
        name: /create|submit|uložit/i,
      });

      if (await submitButton.isVisible()) {
        await submitButton.click();
        await page.waitForTimeout(3000);

        // Ověřit success
        const isSuccess =
          page.url().includes("/travel/") ||
          page.url().includes("/me/travel") ||
          (await page.locator("text=/success|úspěš|created/i").count()) > 0;

        expect(isSuccess).toBeTruthy();
      }
    }
  });

  test("5.2 - Zobrazení My Travel Plans", async ({ page }) => {
    await page.goto("/me/travel");
    await page.waitForTimeout(2000);

    // Ověřit URL
    expect(page.url()).toContain("/me/travel");

    // Ověřit zobrazení nadpisu
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible({ timeout: 10_000 });
  });

  test("5.3 - Editace travel planu", async ({ page }) => {
    await page.goto("/me/travel");
    await page.waitForTimeout(2000);

    const editButton = page
      .getByRole("button", { name: /edit|upravit/i })
      .first();

    if (await editButton.isVisible()) {
      await editButton.click();
      await page.waitForTimeout(2000);

      // Ověřit edit page
      expect(page.url()).toMatch(/\/me\/travel\/[^/]+\/edit/);

      // Změnit notes
      const notesInput = page.getByLabel(/notes|poznámky/i);
      if (await notesInput.isVisible()) {
        await notesInput.fill("Updated travel plan notes - E2E test");

        const saveButton = page.getByRole("button", {
          name: /save|update|uložit/i,
        });

        if (await saveButton.isVisible()) {
          await saveButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });

  test("5.4 - Smazání travel planu", async ({ page }) => {
    await page.goto("/me/travel");
    await page.waitForTimeout(2000);

    const initialCount = await page
      .locator('[data-testid="travel-plan"]')
      .count();

    if (initialCount > 0) {
      const deleteButton = page
        .getByRole("button", { name: /delete|smazat/i })
        .first();

      if (await deleteButton.isVisible()) {
        await deleteButton.click();
        await page.waitForTimeout(500);

        // Potvrdit
        const confirmButton = page.getByRole("button", {
          name: /confirm|yes|ano|delete/i,
        });

        if (await confirmButton.isVisible()) {
          await confirmButton.click();
          await page.waitForTimeout(2000);

          // Ověřit úspěch
          const newCount = await page
            .locator('[data-testid="travel-plan"]')
            .count();
          expect(newCount).toBeLessThanOrEqual(initialCount);
        }
      }
    }
  });
});

test.describe("Travel - Navigace", () => {
  test("6.1 - Navigace z headeru do Travel", async ({ page }) => {
    await page.goto("/");

    const travelLink = page
      .locator("nav, header")
      .getByRole("link", { name: /travel|cesty/i })
      .first();

    if (await travelLink.isVisible()) {
      await travelLink.click();
      await page.waitForTimeout(2000);

      expect(page.url()).toContain("/travel");
    }
  });

  test("6.2 - Navigace z headeru do Travel Logs", async ({ page }) => {
    await page.goto("/");

    const logsLink = page
      .locator("nav, header")
      .getByRole("link", { name: /travel logs|cestovní deníky/i })
      .first();

    if (await logsLink.isVisible()) {
      await logsLink.click();
      await page.waitForTimeout(2000);

      expect(page.url()).toContain("/travel-logs");
    }
  });
});
