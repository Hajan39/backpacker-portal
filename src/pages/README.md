# Pages Organization

Tato složka obsahuje všechny page komponenty organizované do logických skupin podobně jako je to v `@routes/`.

## Struktura složek

### 📁 `marketplace/`
Stránky související s marketplace funkcionalitou:
- **Jobs**: `create-job-page.tsx`, `edit-job-page.tsx`, `jobs-page.tsx`, `my-jobs-page.tsx`
- **Vehicles**: `create-vehicle-page.tsx`, `edit-vehicle-page.tsx`, `vehicles-market-page.tsx`, `my-vehicles-page.tsx`

### 📁 `travel/`
Stránky související s cestováním:
- `edit-travel-plan-page.tsx`
- `my-travel-plans-page.tsx`

### 📁 `legal/`
Právní a smluvní stránky:
- `cookies-page.tsx`
- `privacy-policy-page.tsx`
- `terms-of-service-page.tsx`

### 📁 `info/`
Informační stránky:
- `about-page.tsx`
- `contact-page.tsx`
- `faq-page.tsx`
- `help-page.tsx`

### 📁 `feedback/`
Stránky související s feedbackem:
- `feedback-page.tsx`

### 📁 `user/`
Stránky související s uživatelským profilem (zatím prázdné)

### 📄 `homepage.tsx`
Hlavní stránka aplikace (zůstává v root složce)

## Import aliasy

Všechny importy používají `@pages/*` alias, který směřuje na `./src/components/pages/*`:

```tsx
// Příklad importu
import FAQPage from '@pages/info/faq-page';
import CreateJobPage from '@pages/marketplace/create-job-page';
import EditTravelPlanPage from '@pages/travel/edit-travel-plan-page';
```

## Aktualizované importy

Po reorganizaci byly aktualizovány všechny importy v:
- `src/routes/faq.lazy.tsx`
- `src/routes/contact.lazy.tsx`
- `src/routes/feedback.lazy.tsx`
- `src/routes/me/travel/index.tsx`
- `src/routes/marketplace/**/*.tsx`
- `src/routes/travel_/$planId/edit.tsx`

## Výhody nové organizace

1. **Lepší přehlednost** - související stránky jsou seskupené
2. **Konzistence** - podobná struktura jako v `@routes/`
3. **Snadnější údržba** - logické seskupení podle funkcionality
4. **Škálovatelnost** - snadné přidávání nových stránek do příslušných kategorií
