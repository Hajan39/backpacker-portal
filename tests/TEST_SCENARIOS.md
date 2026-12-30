# 🧪 KOMPLETNÍ TESTOVACÍ SCÉNÁŘE - BACKPACKER PORTAL

## 📝 Přehled
Tento dokument obsahuje kompletní testovací scénáře pro end-to-end testování celé aplikace Backpacker Portal.

Seznam pro ruční kontrolu. Automatické testy popisuje `tests/e2e/README.md`.

---

## 1️⃣ AUTENTIZACE & AUTORIZACE

### 1.1 Registrace nového uživatele
- [ ] Otevřít registrační modal z headeru
- [ ] Vyplnit email, heslo, jméno
- [ ] Validace formuláře (slabé heslo, neplatný email)
- [ ] Úspěšná registrace
- [ ] Ověřit přesměrování na homepage jako přihlášený
- [ ] Ověřit zobrazení user menu v headeru

### 1.2 Přihlášení existujícího uživatele
- [ ] Otevřít login modal z headeru
- [ ] Vyplnit testovací credentials
- [ ] Úspěšné přihlášení
- [ ] Ověřit zobrazení user menu
- [ ] Ověřit přístup k chráněným stránkám

### 1.3 Odhlášení
- [ ] Přihlásit se jako testovací user
- [ ] Otevřít user menu
- [ ] Kliknout na Odhlásit
- [ ] Ověřit přesměrování na homepage
- [ ] Ověřit ztrátu přístupu k chráněným stránkám

### 1.4 Zapomenuté heslo
- [ ] Otevřít "Forgot password" formulář
- [ ] Zadat email
- [ ] Ověřit zobrazení success message
- [ ] (Manuálně) Ověřit přijetí emailu

### 1.5 Google OAuth
- [ ] Kliknout na "Sign in with Google"
- [ ] (Vyžaduje manuální interakci s Google)
- [ ] Ověřit callback na /auth/callback
- [ ] Ověřit úspěšné přihlášení

---

## 2️⃣ MARKETPLACE - JOBS

### 2.1 Procházení pracovních nabídek
- [ ] Navigovat na /marketplace/jobs
- [ ] Ověřit zobrazení seznamu jobs
- [ ] Ověřit fungování filtrů (lokace, typ práce, plat)
- [ ] Ověřit fungování vyhledávání
- [ ] Kliknout na konkrétní job detail
- [ ] Ověřit zobrazení všech detailů (popis, požadavky, plat, lokace)

### 2.2 Vytvoření pracovní nabídky
- [ ] Přihlásit se jako test user
- [ ] Navigovat na /me/jobs/create
- [ ] Vyplnit job title
- [ ] Vyplnit description
- [ ] Vybrat job type (full-time, part-time, seasonal)
- [ ] Zadat plat (min/max, currency)
- [ ] Zadat lokaci (country, city)
- [ ] Přidat požadavky (skills)
- [ ] Odeslat formulář
- [ ] Ověřit redirect na job detail
- [ ] Ověřit zobrazení v My Jobs

### 2.3 Editace pracovní nabídky
- [ ] Navigovat na My Jobs
- [ ] Kliknout Edit na existující job
- [ ] Změnit title a description
- [ ] Změnit plat
- [ ] Uložit změny
- [ ] Ověřit aktualizaci na detail stránce

### 2.4 Smazání pracovní nabídky
- [ ] Navigovat na My Jobs
- [ ] Kliknout Delete na job
- [ ] Potvrdit smazání
- [ ] Ověřit odstranění ze seznamu

### 2.5 Přihlášení na job
Detail nabídky je veřejný. Importované nabídky se vyřizují externím odkazem na web zaměstnavatele; formulář v aplikaci mají jen nabídky od členů (vyžaduje přihlášení).

- [ ] U importované nabídky ověřit externí odkaz "Apply for this job" (`rel="noopener"`)
- [ ] Navigovat na job detail (cizí job)
- [ ] Kliknout "Apply for this job"
- [ ] Vyplnit application form (cover letter)
- [ ] Odeslat aplikaci
- [ ] Ověřit zobrazení v My Applications
- [ ] Ověřit, že nelze aplikovat dvakrát

---

## 3️⃣ MARKETPLACE - VEHICLES

### 3.1 Procházení vozidel
- [ ] Navigovat na /marketplace/listings
- [ ] Ověřit zobrazení seznamu vehicles
- [ ] Ověřit filtry (typ vozidla, cena, rok, lokace)
- [ ] Ověřit vyhledávání
- [ ] Otevřít detail vozidla
- [ ] Ověřit zobrazení fotek, specifikací, ceny

### 3.2 Vytvoření inzerátu vozidla
- [ ] Přihlásit se jako test user
- [ ] Navigovat na /me/listings/create
- [ ] Vyplnit vehicle type (Camper Van, RV, SUV, atd.)
- [ ] Vyplnit title a description
- [ ] Zadat cenu a currency
- [ ] Zadat rok výroby
- [ ] Zadat značku a model
- [ ] Zadat lokaci
- [ ] Upload fotek (max 5)
- [ ] Přidat features (4WD, solar panels, atd.)
- [ ] Odeslat formulář
- [ ] Ověřit redirect na vehicle detail
- [ ] Ověřit zobrazení v My Vehicles

### 3.3 Editace inzerátu vozidla
- [ ] Navigovat na My Vehicles
- [ ] Kliknout Edit
- [ ] Změnit cenu a description
- [ ] Přidat/odebrat fotky
- [ ] Uložit změny
- [ ] Ověřit aktualizaci

### 3.4 Smazání inzerátu vozidla
- [ ] Navigovat na My Vehicles
- [ ] Kliknout Delete
- [ ] Potvrdit smazání
- [ ] Ověřit odstranění

### 3.5 Kontaktování prodejce
- [ ] Otevřít detail cizího vozidla
- [ ] Kliknout "Contact Seller"
- [ ] Ověřit otevření conversation v Messages
- [ ] Poslat zprávu prodejci

---

## 4️⃣ MESSAGING SYSTÉM

### 4.1 Zobrazení konverzací
- [ ] Přihlásit se jako test user
- [ ] Navigovat na /me/messages
- [ ] Ověřit zobrazení seznamu conversations
- [ ] Ověřit zobrazení preview poslední zprávy
- [ ] Ověřit indikaci nepřečtených zpráv (badge)
- [ ] Ověřit řazení podle času (nejnovější nahoře)

### 4.2 Otevření konverzace
- [ ] Kliknout na konverzaci
- [ ] Ověřit načtení historie zpráv
- [ ] Ověřit označení jako přečtené
- [ ] Ověřit zobrazení participantů
- [ ] Ověřit zobrazení času každé zprávy

### 4.3 Poslání zprávy
- [ ] Otevřít konverzaci
- [ ] Napsat text zprávy
- [ ] Poslat zprávu
- [ ] Ověřit okamžité zobrazení (optimistic update)
- [ ] Ověřit realtime doručení druhému uživateli

### 4.4 Vytvoření nové konverzace
- [ ] Otevřít profil jiného uživatele
- [ ] Kliknout "Send Message"
- [ ] Napsat první zprávu
- [ ] Odeslat
- [ ] Ověřit vytvoření nové conversation
- [ ] Ověřit zobrazení v Messages

### 4.5 Context-based konverzace
- [ ] Otevřít job/vehicle detail
- [ ] Kliknout "Contact" / "Apply"
- [ ] Ověřit vytvoření konverzace s kontextem (job/vehicle)
- [ ] Ověřit zobrazení kontextu v konverzaci
- [ ] Napsat zprávu s otázkou
- [ ] Ověřit doručení

### 4.6 Realtime synchronizace
- [ ] Otevřít Messages v dvou tabech (dva uživatelé)
- [ ] Poslat zprávu z tab 1
- [ ] Ověřit okamžité zobrazení v tab 2
- [ ] Ověřit update conversation listu v tab 2
- [ ] Ověřit unread badge v tab 2

---

## 5️⃣ TRAVEL LOGS & PLÁNY

### 5.1 Procházení travel logs
- [ ] Navigovat na /travel-logs
- [ ] Ověřit zobrazení grid travel logs
- [ ] Ověřit zobrazení cover image, title, autor
- [ ] Filtrovat podle lokace
- [ ] Vyhledat konkrétní log
- [ ] Otevřít detail travel logu

### 5.2 Čtení travel log detailu
- [ ] Otevřít travel log detail
- [ ] Ověřit zobrazení cover image
- [ ] Ověřit zobrazení title, description
- [ ] Ověřit zobrazení visited countries a cities
- [ ] Ověřit zobrazení duration (start/end date)
- [ ] Ověřit zobrazení photos gallery
- [ ] Ověřit zobrazení autora a tlačítko na profil

### 5.3 Vytvoření travel logu
- [ ] Přihlásit se jako test user
- [ ] Navigovat na /travel-logs/create
- [ ] Vyplnit title
- [ ] Napsat description (bohatý obsah)
- [ ] Přidat cover image
- [ ] Přidat další fotky (max 10)
- [ ] Vybrat visited countries
- [ ] Vybrat visited cities
- [ ] Zadat start a end date
- [ ] Přidat tags (backpacking, adventure, solo, atd.)
- [ ] Odeslat
- [ ] Ověřit redirect na detail
- [ ] Ověřit zobrazení v My Travel Logs

### 5.4 Editace travel logu
- [ ] Navigovat na My Travel Logs
- [ ] Kliknout Edit na logu
- [ ] Změnit description
- [ ] Přidat nové fotky
- [ ] Změnit tags
- [ ] Uložit
- [ ] Ověřit aktualizaci

### 5.5 Smazání travel logu
- [ ] Navigovat na My Travel Logs
- [ ] Kliknout Delete
- [ ] Potvrdit
- [ ] Ověřit odstranění

### 5.6 Travel plány (budoucí cesty)
- [ ] Navigovat na /travel
- [ ] Ověřit zobrazení travel plans
- [ ] Vytvořit nový travel plan
- [ ] Zadat destination (countries, cities)
- [ ] Zadat plánované datum
- [ ] Zadat budget
- [ ] Přidat poznámky
- [ ] Uložit
- [ ] Ověřit zobrazení v seznamu

---

## 6️⃣ USER PROFILE & SETTINGS

### 6.1 Zobrazení vlastního profilu
- [ ] Přihlásit se
- [ ] Navigovat na /me/profile
- [ ] Ověřit zobrazení profile photo
- [ ] Ověřit zobrazení display name, bio
- [ ] Ověřit zobrazení email (pokud veřejný)
- [ ] Ověřit zobrazení location
- [ ] Ověřit počty (jobs, vehicles, travel logs)

### 6.2 Editace profilu
- [ ] Navigovat na /me/profile
- [ ] Kliknout Edit
- [ ] Změnit display name
- [ ] Změnit bio
- [ ] Upload novou profile photo
- [ ] Změnit location (country, city)
- [ ] Přidat social links (Instagram, atd.)
- [ ] Uložit
- [ ] Ověřit aktualizaci všude (header, messages, atd.)

### 6.3 Zobrazení cizího profilu
- [ ] Kliknout na jméno jiného uživatele
- [ ] Ověřit zobrazení public profilu
- [ ] Ověřit zobrazení jeho jobs/vehicles/travel logs
- [ ] Ověřit tlačítko "Send Message"
- [ ] Kliknout Send Message
- [ ] Ověřit otevření conversation

### 6.4 Settings - Základní nastavení
- [ ] Navigovat na /me/settings
- [ ] Ověřit sekce: Account, Privacy, Notifications, Language
- [ ] Změnit jazyk (EN -> CS)
- [ ] Ověřit okamžité přeložení UI
- [ ] Změnit zpět na EN

### 6.5 Settings - Privacy
- [ ] Navigovat na Privacy settings
- [ ] Změnit viditelnost profilu (Public/Private)
- [ ] Změnit viditelnost emailu
- [ ] Změnit "Who can message me" (Anyone/Connections only)
- [ ] Uložit
- [ ] Odhlásit se a zkusit zobrazit profil (ověřit privacy)

### 6.6 Settings - Notifications
- [ ] Navigovat na Notifications settings
- [ ] Zapnout/vypnout email notifications
- [ ] Zapnout/vypnout push notifications
- [ ] Nastavit preference (new messages, job applications, atd.)
- [ ] Uložit
- [ ] (Manuálně) Ověřit přijímání notifikací

### 6.7 GDPR - Data Export
- [ ] Navigovat na Privacy Settings
- [ ] Kliknout "Download My Data"
- [ ] Počkat na generování
- [ ] Stáhnout JSON soubor
- [ ] Ověřit obsah (profile, messages, jobs, atd.)

### 6.8 GDPR - Account Deletion
- [ ] Navigovat na Settings
- [ ] Kliknout "Delete Account"
- [ ] Potvrdit v dialogu
- [ ] Zadat heslo
- [ ] Potvrdit smazání
- [ ] Ověřit odhlášení
- [ ] Ověřit nemožnost přihlášení
- [ ] (Varování: Toto smaže test účet!)

---

## 7️⃣ COMMUNITY & SOCIAL

### 7.1 Community feed
- [ ] Navigovat na /community
- [ ] Ověřit zobrazení feed (posts, travel logs, atd.)
- [ ] Ověřit filtrování podle typu obsahu
- [ ] Ověřit infinite scroll
- [ ] Kliknout na post
- [ ] Ověřit zobrazení detailu

### 7.2 Sledování uživatelů (pokud implementováno)
- [ ] Otevřít profil jiného uživatele
- [ ] Kliknout Follow
- [ ] Ověřit změnu na Unfollow
- [ ] Ověřit přidání do Following list
- [ ] Kliknout Unfollow
- [ ] Ověřit odebrání

### 7.3 Reviews a ratings (pokud implementováno)
- [ ] Najít uživatele s dokončenou transakcí
- [ ] Kliknout "Leave Review"
- [ ] Dát rating (1-5 stars)
- [ ] Napsat review text
- [ ] Odeslat
- [ ] Ověřit zobrazení na profilu

---

## 8️⃣ FEEDBACK SYSTÉM

### 8.1 Vytvoření feedback
- [ ] Navigovat na /feedback
- [ ] Kliknout "Submit Feedback"
- [ ] Vybrat typ (Bug, Feature Request, Improvement)
- [ ] Vyplnit title
- [ ] Napsat description
- [ ] Přidat screenshot (optional)
- [ ] Odeslat
- [ ] Ověřit zobrazení v feedback listu

### 8.2 Voting na feedback
- [ ] Procházet feedback list
- [ ] Kliknout Upvote na feedbacku
- [ ] Ověřit zvýšení počtu votes
- [ ] Kliknout Downvote
- [ ] Ověřit snížení počtu votes

### 8.3 Komentáře na feedback (pokud implementováno)
- [ ] Otevřít feedback detail
- [ ] Napsat komentář
- [ ] Odeslat
- [ ] Ověřit zobrazení komentáře
- [ ] Odpovědět na komentář

---

## 9️⃣ VYHLEDÁVÁNÍ & FILTRY

### 9.1 Global search (pokud implementováno)
- [ ] Otevřít search bar v headeru
- [ ] Napsat search query
- [ ] Ověřit zobrazení results (jobs, vehicles, users, travel logs)
- [ ] Kliknout na result
- [ ] Ověřit přesměrování na detail

### 9.2 Advanced filtry - Jobs
- [ ] Navigovat na Jobs
- [ ] Otevřít Advanced Filters
- [ ] Filtrovat podle:
  - Job type (full-time, part-time, seasonal)
  - Salary range
  - Location (country, city, radius)
  - Skills required
- [ ] Aplikovat filtry
- [ ] Ověřit filtrované výsledky
- [ ] Vymazat filtry

### 9.3 Advanced filtry - Vehicles
- [ ] Navigovat na Vehicles
- [ ] Filtrovat podle:
  - Vehicle type
  - Price range
  - Year (min/max)
  - Location
  - Features (4WD, solar, atd.)
- [ ] Aplikovat filtry
- [ ] Ověřit výsledky

---

## 🔟 LEGAL & INFO PAGES

### 10.1 Legal pages
- [ ] Navigovat na /legal/terms-of-service
- [ ] Ověřit zobrazení Terms of Service
- [ ] Navigovat na /legal/privacy-policy
- [ ] Ověřit zobrazení Privacy Policy
- [ ] Navigovat na /legal/cookies
- [ ] Ověřit zobrazení Cookie Policy

### 10.2 Info pages
- [ ] Navigovat na /info/about
- [ ] Ověřit zobrazení About page
- [ ] Navigovat na /info/contact
- [ ] Vyplnit contact form
- [ ] Odeslat
- [ ] Ověřit success message

### 10.3 FAQ
- [ ] Navigovat na /faq
- [ ] Ověřit otázky a odkazy na AI asistenta a kontakt
- [ ] Ověřit, že /info/help vede na /faq
- [ ] Zvýraznit práci v /admin/boosts a ověřit rámeček nad výsledky i s filtrem,
  pak zvýraznění ukončit
- [ ] Zveřejnit reklamu v /admin/ads a ověřit v průvodci i mezi pracemi na
  telefonu: označení, jméno inzerenta, věta o provizi, odkaz s kódem partnera
- [ ] Zveřejnit dotaz v /admin/faq a ověřit, že je na /faq za stálými
- [ ] V /admin/emails změnit text, poslat si zkušební e-mail, uložit a vrátit původní text

---

## 1️⃣1️⃣ PERFORMANCE & UX

### 11.1 Loading states
- [ ] Navigovat na různé stránky
- [ ] Ověřit zobrazení loading skeletons
- [ ] Ověřit smooth transitions
- [ ] Ověřit absence "flash of unstyled content"

### 11.2 Error handling
- [ ] Simulovat network error (offline)
- [ ] Ověřit zobrazení error message
- [ ] Ověřit retry functionality
- [ ] Ověřit offline indicator banner

### 11.3 Toast notifications
- [ ] Provést různé akce (create, update, delete)
- [ ] Ověřit zobrazení success toasts
- [ ] Ověřit zobrazení error toasts
- [ ] Ověřit auto-dismiss
- [ ] Ověřit možnost ručního zavření

### 11.4 Image lazy loading
- [ ] Scrollovat seznam s mnoha obrázky
- [ ] Ověřit postupné načítání (lazy load)
- [ ] Ověřit placeholder/skeleton před načtením
- [ ] Ověřit smooth appearance po načtení

### 11.5 Virtual scrolling (dlouhé seznamy)
- [ ] Otevřít seznam s 100+ položkami
- [ ] Scrollovat rychle nahoru/dolů
- [ ] Ověřit plynulý scroll
- [ ] Ověřit správné renderování viditelných položek
- [ ] Ověřit absenci performance issues

---

## 1️⃣2️⃣ MOBILE & RESPONSIVE

### 12.1 Mobile menu
- [ ] Otevřít na mobile viewport (375px)
- [ ] Ověřit hamburger menu
- [ ] Otevřít menu
- [ ] Ověřit zobrazení navigace
- [ ] Kliknout na link
- [ ] Ověřit zavření menu a navigaci

### 12.2 Mobile bottom navigation
- [ ] Scrollovat na mobile
- [ ] Ověřit zobrazení bottom nav
- [ ] Kliknout na ikony (Home, Marketplace, Messages, Profile)
- [ ] Ověřit navigaci

### 12.3 Touch gestures (pokud implementováno)
- [ ] Swipe left/right na mobile
- [ ] Ověřit přechod mezi sekcemi
- [ ] Pull to refresh
- [ ] Ověřit refresh obsahu

### 12.4 Responsive breakpoints
- [ ] Testovat na různých viewports:
  - Mobile (375px)
  - Tablet (768px)
  - Desktop (1024px, 1440px, 1920px)
- [ ] Ověřit správné zobrazení layoutu
- [ ] Ověřit čitelnost textu
- [ ] Ověřit funkčnost všech prvků

---

## 1️⃣3️⃣ ACCESSIBILITY (A11Y)

### 13.1 Keyboard navigation
- [ ] Navigovat pouze pomocí klávesnice (Tab, Enter, Space)
- [ ] Ověřit focus indicators
- [ ] Ověřit správné pořadí tab order
- [ ] Ověřit fungování dialogů a modals s klávesnicí
- [ ] Ověřit Escape zavře modaly

### 13.2 Screen reader (pokud dostupný)
- [ ] Spustit screen reader (NVDA, JAWS)
- [ ] Navigovat aplikací
- [ ] Ověřit ARIA labels
- [ ] Ověřit oznámení statusů (loading, success, error)
- [ ] Ověřit správné čtení formulářů

### 13.3 Color contrast
- [ ] Zkontrolovat kontrast textu (min 4.5:1)
- [ ] Zkontrolovat kontrast tlačítek
- [ ] Ověřit čitelnost disabled prvků
- [ ] Testovat s color blindness simulátorem

---

## 1️⃣4️⃣ INTERNATIONALIZATION (i18n)

### 14.1 Language switching
- [ ] Přepnout na češtinu (CS)
- [ ] Ověřit přeložení všech textů
- [ ] Ověřit formátování datumů (DD.MM.YYYY)
- [ ] Ověřit formátování měn (CZK)
- [ ] Přepnout na španělštinu (ES)
- [ ] Ověřit překlady
- [ ] Přepnout zpět na angličtinu (EN)

### 14.2 RTL support (pokud implementováno)
- [ ] Přepnout na arabštinu (AR)
- [ ] Ověřit right-to-left layout
- [ ] Ověřit správné zarovnání textu
- [ ] Ověřit funkčnost navigace

---

## 1️⃣5️⃣ SECURITY

### 15.1 Input sanitization
- [ ] Zkusit XSS injection v text fields (<script>alert('XSS')</script>)
- [ ] Ověřit escapování výstupu
- [ ] Zkusit SQL injection v search (<SELECT * FROM users>)
- [ ] Ověřit ochrannou validaci

### 15.2 Protected routes
- [ ] Odhlásit se
- [ ] Zkusit přímý přístup na /me/profile
- [ ] Ověřit přesměrování nebo zobrazení login
- [ ] Zkusit přístup na /me/jobs/create
- [ ] Ověřit ochranu

### 15.3 Rate limiting (pokud implementováno)
- [ ] Zkusit rychlé opakované odeslání formuláře (spam)
- [ ] Ověřit blokování nebo throttling
- [ ] Ověřit zobrazení error message

---

## 1️⃣6️⃣ INTEGRACE & THIRD-PARTY

### 16.1 File uploads
- [ ] Upload fotky (valid JPEG, PNG)
- [ ] Ověřit preview před uploadem
- [ ] Zkusit upload příliš velkého souboru (>5MB)
- [ ] Ověřit error message
- [ ] Zkusit upload neplatného formátu (.exe)
- [ ] Ověřit zamítnutí

### 16.2 Maps (Leaflet)
- [ ] Otevřít stránku s mapou
- [ ] Ověřit zobrazení mapy
- [ ] Ověřit zobrazení markers
- [ ] Zoom in/out
- [ ] Pan mapu
- [ ] Kliknout na marker
- [ ] Ověřit zobrazení popup

### 16.3 Analytics (pokud implementováno)
- [ ] Otevřít DevTools -> Network
- [ ] Navigovat po aplikaci
- [ ] Ověřit odesílání analytics events
- [ ] Ověřit tracking page views

---

## 1️⃣7️⃣ COOKIE BANNER & GDPR

### 17.1 Cookie consent
- [ ] Otevřít aplikaci poprvé (vymazat cookies)
- [ ] Ověřit zobrazení cookie banneru
- [ ] Kliknout "Accept All"
- [ ] Ověřit zmizení banneru
- [ ] Ověřit uložení consent do localStorage

### 17.2 Cookie preferences
- [ ] Vymazat cookies a reload
- [ ] Kliknout "Manage Preferences"
- [ ] Vypnout Analytics cookies
- [ ] Ponechat Essential cookies
- [ ] Uložit preference
- [ ] Ověřit neposílání analytics

---

## 1️⃣8️⃣ OFFLINE & PWA (pokud implementováno)

### 18.1 Service Worker
- [ ] Otevřít aplikaci
- [ ] Otevřít DevTools -> Application -> Service Workers
- [ ] Ověřit registraci SW
- [ ] Ověřit status: Activated

### 18.2 Offline mode
- [ ] Zapnout aplikaci online
- [ ] Načíst několik stránek (cache)
- [ ] Přepnout na offline (DevTools -> Network -> Offline)
- [ ] Navigovat na cached stránky
- [ ] Ověřit zobrazení offline verze
- [ ] Zkusit akci vyžadující síť
- [ ] Ověřit zobrazení offline indicator

### 18.3 Install as PWA
- [ ] Otevřít v Chrome/Edge
- [ ] Kliknout na install ikonu v adresním řádku
- [ ] Nainstalovat PWA
- [ ] Spustit jako standalone app
- [ ] Ověřit funkčnost
- [ ] Ověřit zobrazení ikony na ploše

---

## 🎯 PRIORITY TESTOVÁNÍ

### 🔴 Critical (must test)
- Autentizace (přihlášení, registrace, odhlášení)
- Marketplace (jobs, vehicles) - základní CRUD
- Messages - odesílání a příjem
- Protected routes - autorizace

### 🟡 High (should test)
- Travel logs - vytváření a zobrazení
- User profile - editace
- Filters a search
- Mobile responsiveness

### 🟢 Medium (nice to test)
- Feedback systém
- Settings a preferences
- Notifications
- Community feed

### ⚪ Low (optional)
- Analytics
- PWA features
- Advanced accessibility
- Performance monitoring

---

## 📊 METRIKY ÚSPĚŠNOSTI

- [ ] **100% critical tests passing**
- [ ] **>95% high priority tests passing**
- [ ] **>90% medium priority tests passing**
- [ ] **Zero security vulnerabilities**
- [ ] **All forms validated correctly**
- [ ] **All protected routes secured**
- [ ] **Responsive na všech breakpoints**
- [ ] **Keyboard navigation funguje**
- [ ] **Loading states everywhere**
- [ ] **Error handling všude**

---

## 🚀 JAK SPUSTIT TESTY

```bash
# Spustit dev server
npm run dev

# V druhém terminálu - spustit všechny E2E testy
npm run test:e2e

# Spustit s UI pro debugging
npm run test:e2e:ui

# Spustit konkrétní test soubor
npx playwright test tests/e2e/auth.spec.ts

# Spustit s headed režimem (viditelný browser)
npx playwright test --headed

# Spustit s debug režimem
npx playwright test --debug
```

---

## 📝 POZNÁMKY

- Některé testy vyžadují manuální interakci (Google OAuth, email verification)
- Testy by měly být idempotentní (možnost opakovaného spuštění)
- Používat data attributes pro selektory místo textu (kvůli i18n)
- Využívat fixtures pro setup (authenticated user)
- Mockovat third-party služby kde je to možné
- Testovat edge cases (prázdné seznamy, dlouhé texty, speciální znaky)

---

## ✅ CHECKLIST PRO PRODUKCI

Před nasazením do produkce ověřit:

- [ ] Všechny critical tests prošly
- [ ] Všechny security tests prošly
- [ ] Testováno na real zařízení (mobile, tablet)
- [ ] Testováno v různých browserech (Chrome, Firefox, Safari, Edge)
- [ ] Load testing proběhl úspěšně
- [ ] Error tracking funguje (Sentry)
- [ ] Analytics funguje
- [ ] GDPR compliance ověřena
- [ ] Legal pages aktuální
- [ ] Backup strategie funkční
- [ ] Monitoring alerts nastaveny

