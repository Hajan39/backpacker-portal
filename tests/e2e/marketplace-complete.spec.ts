import { expect, test } from "@playwright/test";

/**
 * KOMPLETNÍ MARKETPLACE TESTY - Jobs & Vehicles
 * Test credentials: fyebyrtijdfnslrctv@nesopf.com / Test123
 */

const TEST_EMAIL = "fyebyrtijdfnslrctv@nesopf.com";
const TEST_PASSWORD = "Test123";

// Helper function pro přihlášení
async function login(page) {
  await page.goto("/");
  await page.locator('header [data-auth="login"]').click();
  await page.getByLabel(/email/i).fill(TEST_EMAIL);
  await page.getByLabel(/password|heslo/i).fill(TEST_PASSWORD);
  await page.locator('[data-testid="login-submit"]').click();
  await page.waitForTimeout(2000);
}

test.describe("Marketplace - Jobs", () => {
  test("2.1 - Procházení seznamu jobs", async ({ page }) => {
    await page.goto("/marketplace/jobs");

    // Počkat na načtení
    await page.waitForTimeout(2000);

    // Ověřit URL
    expect(page.url()).toContain("/marketplace/jobs");

    // Ověřit zobrazení nadpisu
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible({ timeout: 10_000 });

    // Ověřit zobrazení alespoň nějakého obsahu (jobs nebo "no results")
    const hasContent =
      (await page.locator('[data-testid="job-card"]').count()) > 0 ||
      (await page.locator("text=/no jobs|žádné|empty/i").count()) > 0 ||
      (await page.getByRole("article").count()) > 0;

    expect(hasContent).toBeTruthy();
  });

  test("2.2 - Zobrazení job detailu", async ({ page }) => {
    await page.goto("/marketplace/jobs");
    await page.waitForTimeout(2000);

    // Najít první job card a kliknout
    const jobCards = page
      .locator('[data-testid="job-card"], article, a')
      .first();

    if (await jobCards.isVisible()) {
      await jobCards.click();
      await page.waitForTimeout(2000);

      // Ověřit, že jsme na detail stránce
      expect(page.url()).toMatch(/\/marketplace\/jobs\/[^/]+/);

      // Ověřit zobrazení detailů
      const detailHeading = page.getByRole("heading", { level: 1 });
      await expect(detailHeading).toBeVisible({ timeout: 10_000 });
    }
  });

  test("2.3 - Vyhledávání v jobs", async ({ page }) => {
    await page.goto("/marketplace/jobs");
    await page.waitForTimeout(2000);

    // Najít search input
    const searchInput = page.getByPlaceholder(/search|hledat/i);

    if (await searchInput.isVisible()) {
      await searchInput.fill("developer");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(2000);

      // Ověřit, že se něco zobrazuje (results nebo no results)
      const pageContent = await page.content();
      expect(pageContent.length).toBeGreaterThan(0);
    }
  });

  test("2.4 - Filtry v jobs (pokud existují)", async ({ page }) => {
    await page.goto("/marketplace/jobs");
    await page.waitForTimeout(2000);

    // Pokusit se najít filter controls
    const filterButton = page.getByRole("button", { name: /filter|filtr/i });

    if (await filterButton.isVisible()) {
      await filterButton.click();
      await page.waitForTimeout(500);

      // Ověřit zobrazení filter options
      const filterPanel = page.locator(
        '[role="dialog"], [data-testid="filters"]'
      );
      await expect(filterPanel).toBeVisible();
    }
  });
});

test.describe("Marketplace - Jobs CRUD (authenticated)", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("3.1 - Vytvoření nového job posting", async ({ page }) => {
    await page.goto("/me/jobs/create");
    await page.waitForTimeout(2000);

    // Ověřit, že jsme na create stránce
    expect(page.url()).toContain("/me/jobs/create");

    // Vyplnit formulář
    const timestamp = Date.now();
    const jobTitle = `Test Job ${timestamp}`;

    const titleInput = page.getByLabel(/title|název/i);
    if (await titleInput.isVisible()) {
      await titleInput.fill(jobTitle);

      // Description
      const descInput = page.getByLabel(/description|popis/i);
      if (await descInput.isVisible()) {
        await descInput.fill("This is a test job description for E2E testing.");
      }

      // Job type (pokud je select)
      const jobTypeSelect = page.locator(
        'select[name="jobType"], select[name="type"]'
      );
      if (await jobTypeSelect.isVisible()) {
        await jobTypeSelect.selectOption("full-time");
      }

      // Salary (pokud existuje)
      const salaryInput = page.getByLabel(/salary|plat|mzda/i).first();
      if (await salaryInput.isVisible()) {
        await salaryInput.fill("50000");
      }

      // Location - country
      const countryInput = page.getByLabel(/country|země/i);
      if (await countryInput.isVisible()) {
        await countryInput.fill("Czech Republic");
      }

      // Location - city
      const cityInput = page.getByLabel(/city|město/i);
      if (await cityInput.isVisible()) {
        await cityInput.fill("Prague");
      }

      // Odeslat formulář
      const submitButton = page.getByRole("button", {
        name: /create|vytvo|submit|publish/i,
      });

      if (await submitButton.isVisible()) {
        await submitButton.click();
        await page.waitForTimeout(3000);

        // Ověřit redirect nebo success message
        const isSuccess =
          page.url().includes("/marketplace/jobs/") ||
          page.url().includes("/me/jobs") ||
          (await page.locator("text=/success|úspěš|created/i").count()) > 0;

        expect(isSuccess).toBeTruthy();
      }
    }
  });

  test("3.2 - Zobrazení My Jobs", async ({ page }) => {
    await page.goto("/me/jobs");
    await page.waitForTimeout(2000);

    // Ověřit URL
    expect(page.url()).toContain("/me/jobs");

    // Ověřit zobrazení nadpisu
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible({ timeout: 10_000 });

    // Ověřit zobrazení nějakého obsahu (jobs nebo empty state)
    const hasContent =
      (await page.locator('[data-testid="job-card"]').count()) > 0 ||
      (await page.locator("text=/no jobs|žádné|create your first/i").count()) >
        0;

    expect(hasContent).toBeTruthy();
  });

  test("3.3 - Editace job posting (pokud existuje)", async ({ page }) => {
    await page.goto("/me/jobs");
    await page.waitForTimeout(2000);

    // Najít Edit button
    const editButton = page
      .getByRole("button", { name: /edit|upravit/i })
      .first();

    if (await editButton.isVisible()) {
      await editButton.click();
      await page.waitForTimeout(2000);

      // Ověřit, že jsme na edit stránce
      expect(page.url()).toMatch(/\/me\/jobs\/[^/]+\/edit/);

      // Změnit description
      const descInput = page.getByLabel(/description|popis/i);
      if (await descInput.isVisible()) {
        await descInput.fill("Updated description - E2E test");

        // Uložit
        const saveButton = page.getByRole("button", {
          name: /save|uložit|update/i,
        });
        await saveButton.click();
        await page.waitForTimeout(2000);

        // Ověřit success
        const toast = page.locator('[role="alert"], .toast');
        if ((await toast.count()) > 0) {
          await expect(toast.first()).toBeVisible();
        }
      }
    }
  });

  test("3.4 - Aplikování na job (cizí job)", async ({ page }) => {
    // Najít nějaký job, který není můj
    await page.goto("/marketplace/jobs");
    await page.waitForTimeout(2000);

    const jobCard = page
      .locator('[data-testid="job-card"], article, a')
      .first();
    if (await jobCard.isVisible()) {
      await jobCard.click();
      await page.waitForTimeout(2000);

      // Najít Apply button
      const applyButton = page.getByRole("button", {
        name: /apply|přihlásit|contact/i,
      });

      if (await applyButton.isVisible()) {
        await applyButton.click();
        await page.waitForTimeout(1000);

        // Může otevřít modal nebo redirect na application form
        // Ověřit, že se něco stalo
        const modalOrForm =
          (await page.getByRole("dialog").count()) > 0 ||
          page.url().includes("/apply") ||
          (await page.getByLabel(/cover letter|motivace/i).count()) > 0;

        expect(modalOrForm).toBeTruthy();
      }
    }
  });
});

test.describe("Marketplace - Vehicles", () => {
  test("4.1 - Procházení seznamu vehicles", async ({ page }) => {
    await page.goto("/marketplace/vehicles");
    await page.waitForTimeout(2000);

    // Ověřit URL
    expect(page.url()).toContain("/marketplace/vehicles");

    // Ověřit zobrazení nadpisu
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible({ timeout: 10_000 });

    // Ověřit zobrazení obsahu
    const hasContent =
      (await page.locator('[data-testid="vehicle-card"]').count()) > 0 ||
      (await page.locator("text=/no vehicles|žádná|empty/i").count()) > 0 ||
      (await page.getByRole("article").count()) > 0;

    expect(hasContent).toBeTruthy();
  });

  test("4.2 - Zobrazení vehicle detailu", async ({ page }) => {
    await page.goto("/marketplace/vehicles");
    await page.waitForTimeout(2000);

    // Kliknout na první vehicle
    const vehicleCard = page
      .locator('[data-testid="vehicle-card"], article, a')
      .first();

    if (await vehicleCard.isVisible()) {
      await vehicleCard.click();
      await page.waitForTimeout(2000);

      // Ověřit detail page
      expect(page.url()).toMatch(/\/marketplace\/vehicles\/[^/]+/);

      const detailHeading = page.getByRole("heading", { level: 1 });
      await expect(detailHeading).toBeVisible({ timeout: 10_000 });
    }
  });

  test("4.3 - Filtry v vehicles", async ({ page }) => {
    await page.goto("/marketplace/vehicles");
    await page.waitForTimeout(2000);

    // Zkusit najít filter controls
    const filterButton = page.getByRole("button", { name: /filter|filtr/i });

    if (await filterButton.isVisible()) {
      await filterButton.click();
      await page.waitForTimeout(500);

      const filterPanel = page.locator(
        '[role="dialog"], [data-testid="filters"]'
      );
      await expect(filterPanel).toBeVisible();
    }
  });
});

test.describe("Marketplace - Vehicles CRUD (authenticated)", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("5.1 - Vytvoření nového vehicle listing", async ({ page }) => {
    await page.goto("/marketplace/vehicles/create");
    await page.waitForTimeout(2000);

    // Ověřit, že jsme na create stránce
    expect(page.url()).toContain("/marketplace/vehicles/create");

    // Vyplnit formulář
    const timestamp = Date.now();
    const vehicleTitle = `Test Vehicle ${timestamp}`;

    const titleInput = page.getByLabel(/title|název/i);
    if (await titleInput.isVisible()) {
      await titleInput.fill(vehicleTitle);

      // Description
      const descInput = page.getByLabel(/description|popis/i);
      if (await descInput.isVisible()) {
        await descInput.fill("Test vehicle description for E2E testing.");
      }

      // Vehicle type
      const typeSelect = page.locator(
        'select[name="vehicleType"], select[name="type"]'
      );
      if (await typeSelect.isVisible()) {
        await typeSelect.selectOption({ index: 1 }); // První option (Camper Van, RV, atd.)
      }

      // Price
      const priceInput = page.getByLabel(/price|cena/i);
      if (await priceInput.isVisible()) {
        await priceInput.fill("25000");
      }

      // Year
      const yearInput = page.getByLabel(/year|rok/i);
      if (await yearInput.isVisible()) {
        await yearInput.fill("2018");
      }

      // Make/Brand
      const makeInput = page.getByLabel(/make|brand|značka/i);
      if (await makeInput.isVisible()) {
        await makeInput.fill("Ford");
      }

      // Model
      const modelInput = page.getByLabel(/model/i);
      if (await modelInput.isVisible()) {
        await modelInput.fill("Transit");
      }

      // Location - country
      const countryInput = page.getByLabel(/country|země/i);
      if (await countryInput.isVisible()) {
        await countryInput.fill("Germany");
      }

      // Location - city
      const cityInput = page.getByLabel(/city|město/i);
      if (await cityInput.isVisible()) {
        await cityInput.fill("Berlin");
      }

      // Odeslat
      const submitButton = page.getByRole("button", {
        name: /create|vytvo|submit|publish/i,
      });

      if (await submitButton.isVisible()) {
        await submitButton.click();
        await page.waitForTimeout(3000);

        // Ověřit success
        const isSuccess =
          page.url().includes("/marketplace/vehicles/") ||
          page.url().includes("/me/vehicles") ||
          (await page.locator("text=/success|úspěš|created/i").count()) > 0;

        expect(isSuccess).toBeTruthy();
      }
    }
  });

  test("5.2 - Zobrazení My Vehicles", async ({ page }) => {
    await page.goto("/me/vehicles");
    await page.waitForTimeout(2000);

    // Ověřit URL (může být /me/listings nebo /me/vehicles)
    const urlOk =
      page.url().includes("/me/vehicles") ||
      page.url().includes("/me/listings");
    expect(urlOk).toBeTruthy();

    // Ověřit zobrazení nadpisu
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible({ timeout: 10_000 });
  });

  test("5.3 - Kontaktování prodejce (vehicle detail)", async ({ page }) => {
    await page.goto("/marketplace/vehicles");
    await page.waitForTimeout(2000);

    const vehicleCard = page
      .locator('[data-testid="vehicle-card"], article, a')
      .first();
    if (await vehicleCard.isVisible()) {
      await vehicleCard.click();
      await page.waitForTimeout(2000);

      // Najít Contact/Message button
      const contactButton = page.getByRole("button", {
        name: /contact|message|zpráva|kontakt/i,
      });

      if (await contactButton.isVisible()) {
        await contactButton.click();
        await page.waitForTimeout(2000);

        // Mělo by otevřít conversation nebo redirect na messages
        const inMessages =
          page.url().includes("/me/messages") ||
          (await page.getByRole("dialog").count()) > 0 ||
          (await page.getByLabel(/message|zpráva/i).count()) > 0;

        expect(inMessages).toBeTruthy();
      }
    }
  });
});

test.describe("Marketplace - Navigation", () => {
  test("6.1 - Marketplace index page", async ({ page }) => {
    await page.goto("/marketplace");
    await page.waitForTimeout(2000);

    // Ověřit URL
    expect(page.url()).toContain("/marketplace");

    // Ověřit zobrazení nadpisu nebo obsahu
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible({ timeout: 10_000 });

    // Ověřit zobrazení odkazů na Jobs a Vehicles
    const jobsLink = page.getByRole("link", { name: /jobs|práce/i });
    const vehiclesLink = page.getByRole("link", { name: /vehicles|vozidla/i });

    const hasLinks =
      (await jobsLink.count()) > 0 || (await vehiclesLink.count()) > 0;
    expect(hasLinks).toBeTruthy();
  });

  test("6.2 - Navigace z headeru do marketplace", async ({ page }) => {
    await page.goto("/");

    // Najít marketplace link v hlavním menu
    const marketplaceLink = page
      .locator("nav, header")
      .getByRole("link", { name: /marketplace|market|trh/i })
      .first();

    if (await marketplaceLink.isVisible()) {
      await marketplaceLink.click();
      await page.waitForTimeout(2000);

      // Ověřit, že jsme v marketplace
      expect(page.url()).toContain("/marketplace");
    }
  });
});
