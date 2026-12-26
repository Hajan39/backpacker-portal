# Testy v prohlížeči

Obě sady běží na GitHubu samy. Co se nespouští, sem nepatří.

| Sada | Soubory | Příkaz | Proti čemu |
| --- | --- | --- | --- |
| Veřejný web | `smoke-*.spec.ts` | `npm run test:e2e` | produkční build, databáze nahrazená v prohlížeči |
| Přihlášení členové | `signed-in*.spec.ts` | `npm run test:e2e:signed-in` | skutečná Supabase spuštěná jen pro test (`scripts/e2e/start-supabase.sh`) |

Přihlášené testy nikdy nespouštějte proti ostrému projektu: zakládají účty a data.

Dobrý test selže, když se funkce rozbije. Než ho přidáte, zkuste kontrolovanou
věc na chvíli pokazit a ověřte, že si toho všimne. Nepoužívejte
`waitForTimeout` ani podmínky typu „pokud tlačítko existuje“.
