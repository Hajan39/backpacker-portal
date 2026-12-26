# Supabase Row Level Security (RLS) Policies

> **Historické, nespouštějte.** Tyto soubory nic nepoužívá a neodpovídají dnešní
> databázi. Platná pravidla jsou v `supabase/migrations`. Změna je nová migrace,
> viz [supabase/AGENTS.md](../AGENTS.md).

Tento adresář obsahuje SQL soubory s Row Level Security policies pro Backpacker Portal databázi.

## Jak aplikovat policies

### 1. Povolení RLS na tabulkách

Nejprve spusťte `enable-rls.sql` v Supabase SQL editoru nebo pomocí Supabase CLI:

```bash
supabase db push
```

nebo manuálně v Supabase Dashboard > SQL Editor.

### 2. Aplikace jednotlivých policies

Spusťte jednotlivé SQL soubory v tomto pořadí:

1. `enable-rls.sql` - Povolí RLS na všech tabulkách
2. `user-profiles-policies.sql` - Policies pro uživatele (tabulka `users`)
3. `jobs-policies.sql` - Policies pro pracovní nabídky
4. `vehicle-listings-policies.sql` - Policies pro listings marketplace (tabulka `listings`)
5. `listings-related-policies.sql` - Policies pro listing_offers, listing_sales, listing_transfers, listing_locations, listing_vehicle_details
6. `messages-policies.sql` - Policies pro zprávy a konverzace
7. `applications-policies.sql` - Policies pro žádosti o práci
8. `feedback-policies.sql` - Policies pro zpětnou vazbu
9. `feedback-interactions-policies.sql` - Policies pro feedback komentáře a hlasování
10. `reviews-policies.sql` - Policies pro hodnocení uživatelů
11. `travel-policies.sql` - Policies pro cestovatelské deníky a plány
12. `privacy-settings-policies.sql` - Policies pro nastavení soukromí
13. `misc-policies.sql` - Policies pro contact_submissions, user_settings, imported_jobs, gdpr_consents

### 3. Testování policies

Po aplikaci policies otestujte, že:

- **Neregistrovaní uživatelé** vidí pouze veřejné profily a aktivní nabídky
- **Registrovaní uživatelé** vidí své vlastní data a mohou vytvářet nový obsah
- **Vlastníci obsahu** mohou upravovat pouze svůj vlastní obsah
- **Administrátoři** mají přístup podle svých rolí

## Bezpečnostní principy

### 1. Princip nejmenších práv (Least Privilege)

- Uživatelé vidí pouze data, která potřebují
- Vlastníci mohou upravovat pouze svůj obsah

### 2. Veřejný vs. soukromý obsah

- Veřejný obsah (jobs, vehicles) je viditelný všem
- Soukromý obsah (messages, applications) pouze účastníkům

### 3. GDPR Compliance

- Privacy settings kontrolují, jak se data používají
- Uživatelé mohou smazat svá data

## Troubleshooting

### Policies nejsou aplikované

```sql
-- Zkontrolujte, zda je RLS povoleno
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public';
```

### Test konkrétní policy

```sql
-- Zkontrolujte policies na tabulce
SELECT * FROM pg_policies WHERE tablename = 'jobs';
```

### Debug RLS issues

```sql
-- Povolte RLS logging
SET log_statement = 'all';
SET log_min_messages = 'debug1';
```

## Aktualizace policies

Při změně databázového schématu:

1. Aktualizujte odpovídající policy soubory
2. Otestujte změny na staging prostředí
3. Aplikujte na produkci během maintenance okna

## Kontakt

Při problémech s RLS policies kontaktujte:

- **Security Team**: security@backpackerportal.com
- **DevOps Team**: devops@backpackerportal.com
