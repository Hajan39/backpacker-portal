# Měření v Google Analytics

Portál posílá údaje do služby `G-Q0VRH72SLS`. Jinou nastavíte proměnnou
`VITE_MEASUREMENT_ID`, nebo `VITE_GA_MEASUREMENT_ID`. Měří se jen návštěvníci,
kteří v liště cookies povolili analytiku, takže čísla budou vždy nižší než
skutečnost. Souhlas platí jen v prohlížeči, kde ho člověk dal, a odhlášením končí.
Odmítnutí platí u člena ve všech prohlížečích. Používejte je k porovnání, ne jako přesný počet lidí.

## Co se posílá

| Událost | Kdy | Podrobnosti |
| --- | --- | --- |
| `page_view` | každá stránka | adresa bez hledání a bez čísla člena; místo názvu stránky také adresa, v názvu může být jméno |
| `search` | hledání nebo filtr, až se ustálí | `area` (jobs, sale, rent, trips), `results` |
| `job_view`, `job_apply_click` | otevřená nabídka, klik na odpověď | kategorie |
| `view_item` | otevřený inzerát | `category` |
| `seller_contacted`, `offer_made`, `rental_requested` | zájem o inzerát | |
| `sign_up`, `login` | nový účet, přihlášení | `method` (email, google) |
| `listing_created` | uložený inzerát | `category`, `for_sale` |
| `ride_offered`, `trip_created`, `question_asked`, `watch_created` | nový obsah | |
| `start_click` | tlačítko na téměř prázdné stránce | `area`, `action` |
| `newsletter_signup`, `share`, `pwa_install` | | |

Neposílá se, co kdo hledal nebo napsal, ani kdo to byl. Seznam nových událostí
je v `src/services/analytics/steps.ts`; při rozšiřování toto pravidlo dodržte.

## Co nastavit jednou

1. **Klíčové události.** Správce, Zobrazení dat, Události: u `sign_up`,
   `listing_created`, `seller_contacted`, `offer_made`, `rental_requested` a
   `job_apply_click` zapněte hvězdičku. V seznamu se objeví, až k nim poprvé
   dojde, obvykle do druhého dne.
2. **Vlastní dimenze.** Správce, Zobrazení dat, Vlastní definice: přidejte
   dimenze `area`, `action`, `method`, `category` a metriku `results`, všechny s
   rozsahem Událost.

## Kde lidé odcházejí

Prozkoumat, Průzkum cesty (trychtýř). Doporučené kroky:

- **Práce:** `page_view` → `search` s `area` = jobs → `job_view` →
  `job_apply_click`
- **Nákup:** `page_view` → `view_item` → `sign_up` nebo `login` →
  `seller_contacted` nebo `offer_made`
- **Prodej:** `page_view` → `sign_up` → `listing_created` s `for_sale` = true

Hledání s `results` = 0 ukazuje, kde na portálu něco chybí. Dokud je
návštěvníků pár za den, vyplatí se dívat se na delší období, třeba na měsíc.

Kolik lidí z vyhledávačů se zaregistruje nebo odpoví, ukazuje i `/admin/seo`, záložka
Registrace. Nastavení je v [docs/seo.md](seo.md).
