# 🧪 E2E Test Suite - Backpacker Portal

## 📋 Přehled

Kompletní end-to-end testovací suite pro Backpacker Portal aplikaci. Testy pokrývají všechny hlavní funkcionality.

## 🔑 Testovací účet

Přihlašovací údaje nejsou v repozitáři. Nastavte je jako proměnné prostředí
`E2E_TEST_EMAIL` a `E2E_TEST_PASSWORD` (vlastní testovací účet, nikdy ne
produkční). Bez `E2E_TEST_EMAIL` se složka `integration/` vůbec nespouští.

## 💨 Smoke testy s mockovaným backendem (běží v CI)

```bash
npm run e2e:smoke
```

Sestaví aplikaci, spustí `vite preview` na http://127.0.0.1:4174 a všechny
požadavky na Supabase nahradí fixturami. Nepotřebuje žádné tajné údaje.
Konfigurace je v `playwright.smoke.config.ts`; pro jiný lokální Chromium lze
nastavit `PW_CHROMIUM_PATH`.

## 📂 Test Soubory

### Kompletní Test Suites

- `auth-complete.spec.ts` - **Autentizace & Autorizace**
  - Login, register, logout
  - Validace formulářů
  - Protected routes
  - Session persistence

- `marketplace-complete.spec.ts` - **Marketplace (Jobs & Listings)**
  - Procházení listings
  - CRUD operace
  - Filtry a vyhledávání
  - Aplikace na jobs
  - Kontaktování prodejců

- `messages-complete.spec.ts` - **Messaging Systém**
  - Seznam konverzací
  - Odesílání zpráv
  - Realtime updates
  - Context-based conversations
  - Participanti

- `travel-complete.spec.ts` - **Travel Logs & Plány**
  - Procházení travel logs
  - CRUD operace
  - Photo galleries
  - Travel plans
  - Filtry

- `user-profile-complete.spec.ts` - **User Profile & Settings**
  - Vlastní profil
  - Editace profilu
  - Cizí profily
  - Settings (jazyk, privacy, notifications)
  - GDPR (data export)

### Původní Test Suites

- `auth.spec.ts` - Základní auth testy
- `smoke.spec.ts` - Smoke testy
- `marketplace.spec.ts` - Základní marketplace testy
- `navigation.spec.ts` - Navigační testy
- `travel.spec.ts` - Základní travel testy
- `community.spec.ts` - Community testy
- `legal.spec.ts` - Legal pages
- `i18n.spec.ts` - Internationalization
- `accessibility.spec.ts` - Accessibility
- `mobile.spec.ts` - Mobile responsiveness
- `performance.spec.ts` - Performance
- `error.spec.ts` - Error handling

## 🚀 Spuštění Testů

### Všechny testy

```bash
npm run e2e
```

### Testy s UI (debugging)

```bash
npm run e2e:ui
```

### Konkrétní test suite

```bash
# Auth testy
npx playwright test tests/e2e/integration/auth-complete.spec.ts

# Marketplace testy
npx playwright test tests/e2e/integration/marketplace-complete.spec.ts

# Messages testy
npx playwright test tests/e2e/integration/messages-complete.spec.ts

# Travel testy
npx playwright test tests/e2e/integration/travel-complete.spec.ts

# User profile testy
npx playwright test tests/e2e/integration/user-profile-complete.spec.ts
```

### Headed režim (viditelný browser)

```bash
npx playwright test --headed
```

### Debug režim

```bash
npx playwright test --debug
```

### Konkrétní test case

```bash
npx playwright test -g "úspěšné přihlášení"
```

### Jen Complete test suites

```bash
npx playwright test tests/e2e/integration
```

## 📊 Test Report

Po spuštění testů:

```bash
npm run e2e:report
```

## ⚙️ Konfigurace

Test konfigurace v `playwright.config.ts`:

- **Base URL**: http://127.0.0.1:4173 (dev server spuštěný Playwrightem, lze přepsat `E2E_BASE_URL`)
- **Timeout**: 30 sekund
- **Retries**: 0 (lokálně), 2 (CI)
- **Workers**: max (lokálně), 2 (CI)
- **Video**: jen při failure
- **Screenshot**: jen při failure

## 🎯 Coverage

### Critical Tests (🔴 Must Pass)

- ✅ Auth - přihlášení, registrace, odhlášení
- ✅ Protected routes - autorizace
- ✅ Marketplace - basic CRUD
- ✅ Messages - odesílání a příjem

### High Priority (🟡 Should Pass)

- ✅ Travel logs - vytváření a zobrazení
- ✅ User profile - editace
- ✅ Filters a search
- ✅ Navigation

### Medium Priority (🟢 Nice to Have)

- ✅ Settings a preferences
- ✅ Community features
- ✅ Legal pages
- ✅ Mobile responsiveness

## 🐛 Debugging

### Kdy test failuje

1. **Zkontrolovat screenshot** - `test-results/` složka
2. **Zkontrolovat video** - `test-results/` složka
3. **Spustit s --headed** - vidět browser
4. **Spustit s --debug** - krokovat test
5. **Zkontrolovat console** - browser console logs

### Časté problémy

**Problem**: Test timeout
- **Řešení**: Zvýšit timeout nebo počkat na loading states

**Problem**: Element not found
- **Řešení**: Zkontrolovat selektory, data attributes

**Problem**: Flaky test (někdy projde, někdy ne)
- **Řešení**: Přidat explicitní wait, stabilizovat race conditions

**Problem**: Auth test fails
- **Řešení**: Ověřit test credentials, zkontrolovat session state

## 📝 Best Practices

### 1. Selektory

Preferovaná pořadí:

1. Data attributes (`data-testid`)
2. Role + Name (`getByRole("button", { name: "Submit" })`)
3. Label (`getByLabel("Email")`)
4. Placeholder (`getByPlaceholder("Search...")`)
5. Text (jen pro stable text)

### 2. Waits

```typescript
// ✅ Good - wait for specific element
await expect(page.getByRole("heading")).toBeVisible({ timeout: 10_000 });

// ❌ Bad - arbitrary wait
await page.waitForTimeout(5000);
```

### 3. Authentication

Použít helper funkci `login(page)` pro rychlejší setup.

### 4. Cleanup

Testy by měly být idempotentní - možnost opakovaného spuštění.

### 5. Data Attributes

Přidat `data-testid` do komponent pro stabilní selektory:

```tsx
<button data-testid="submit-job">Submit</button>
<div data-testid="job-card">{...}</div>
```

## 🔄 CI/CD Integration

CI (`.github/workflows/ci.yml`) spouští jen mockované smoke testy
(`npm run e2e:smoke`). Ostatní sady potřebují živý Supabase projekt a spouští se
ručně.

## 📈 Metriky

Cílové metriky pro produkci:

- ✅ **100% critical tests passing**
- ✅ **>95% high priority tests passing**
- ✅ **>90% medium priority tests passing**
- ✅ **<2% flaky tests**
- ✅ **<30s average test execution time**

## 🔐 Security Tests

Bezpečnostní aspekty testované:

- ✅ Input sanitization (XSS prevention)
- ✅ Protected routes authorization
- ✅ Session management
- ✅ Password validation
- ✅ GDPR compliance

## 🌐 Cross-Browser Testing

Aktuálně testováno:

- ✅ Chromium (Chrome, Edge)
- ⏳ Firefox (není v config)
- ⏳ WebKit (Safari) (není v config)

Pro spuštění na všech browserech:

```bash
npx playwright test --project=chromium,firefox,webkit
```

---

**Poslední aktualizace**: 29.11.2025
**Verze test suite**: 1.0.0
**Playwright verze**: 1.56.1

