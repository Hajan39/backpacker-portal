# The apps for Android and iOS

One React app in this repository gives the website and both apps.
[Capacitor](https://capacitorjs.com) puts the built pages into an app and gives
them access to the phone. `android/` and `ios/` are the two native projects.

The website does not load anything of this. Steps for the owner are at the
[end](#kroky-pro-provozovatele), in Czech.

## How it works

| Part | Where |
| --- | --- |
| What differs between website and app | `src/settings/platform.ts`, and only there |
| Addresses, name of the app, paths that open in it | `src/settings/app-addresses.ts` |
| Code that runs only in the app | `src/app/`, loaded through `phone` from `platform.ts` |
| Build | `npm run build:app` (Vite mode `app`, output `dist-app`), `scripts/build/app-shell.ts` |
| Files that tie the website to the apps | `scripts/build/app-links.ts` |
| Calls from the app to our server | `api/_cors.ts` |
| Push to the apps | `api/_push-app.ts`, column `kind` in `push_subscriptions` |
| Texts of the phone in 16 languages | `npm run i18n:native`, from `public/locales/*/app.json` |
| Icons and opening screens | `node scripts/marketing/render-app-icons.mjs` |
| Texts, pictures and data answers for the stores | `store/` |

Try it: `npm run app:sync` builds and copies the pages into both projects. Then
open `android/` in Android Studio or `ios/App/App.xcodeproj` in Xcode. The build
needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Decisions

| Decision | Why |
| --- | --- |
| Capacitor 8, not 9 | The tools of version 9 need Node 24, the project uses 22. |
| Pages are part of the app, not loaded from the website | Starts without a network. Both stores refuse an app that is only a website in a frame. |
| Name `com.backpackerportal.app` | It can never change after the first upload. |
| iPhone only, no iPad | An iPad needs its own pictures and testing. It still runs the iPhone version. |
| Sign-in with Google goes through the browser of the phone and comes back over `com.backpackerportal.app://auth/callback` | Google refuses its sign-in inside an app window. Another app could claim that scheme, so it carries only a code that is worth nothing without the secret kept in our app (PKCE). |
| No Google on the iPhone | Apple asks for an equal sign-in with less data next to it (guideline 4.8). Members with Google set a password by "Forgot your password?". |
| Links from e-mails are plain `https` links | Only an app confirmed by a file on our website can open them. |
| Turnstile runs in `/app-check.html` on the website, in a frame | Cloudflare allows web addresses only, not the address inside an app. The page passes the answer only to our two app addresses. |
| Push through Firebase for both phones | One way to send. The push says only what kind of thing happened, as on the web. |
| No payment for promotion anywhere in the app | Apple 3.1.3(g) and Google Play payments want their own payment for it. Days earned by inviting friends stay. |
| No statistics, no cookie question, no administration | Less data to declare. Sentry stays. |
| No camera permission on Android | The camera app of the phone takes the photo. |
| Copies of the phone (backup) do not contain the app | The sign-in is stored in it. |

## Security

- The app sends the token of a member only to `https://www.backpackerportal.com`
  and Supabase. The functions answer to `https://localhost` and
  `capacitor://localhost`, never to `*`. That header is no protection by itself:
  any program can send it. The functions check the token and the limits as before.
- A link opens only a path of our own website. Another host, `javascript:`, a
  password in the address and similar are refused, see `src/app/links.test.ts`.
- A token for push belongs to one member. Signing out deletes it. A token that
  Firebase calls dead is deleted too.
- The app contains nothing secret. The address and the public key of Supabase are
  in the website as well; the rules in the database protect the data.

## Workflow `mobile.yml`

Runs on a push to `claude/mobile-app`, on a tag `app-v*` and by hand (by hand only
once the file is in `main`). It never sends an app to review and never publishes it.

| Job | What it does | Files |
| --- | --- | --- |
| App tests | The app build in a browser with a mocked phone | |
| Android build | APK to try, AAB for Google Play, Android lint | `android-apk`, `android-aab-signed` or `-unsigned` |
| Android start | Starts the app on an emulator, opens links, goes back, dark mode | `android-screens` |
| iOS build | Builds for an iPhone; the file cannot be installed without signing | `ios-unsigned` |
| iOS start | Starts the app on a simulator and reads what is on the screen, dark mode | `ios-screens` |

A job for iOS can end as cancelled when GitHub has no free Mac for a quarter of an
hour. Run it again.

Files stay for 30 days. The repository is public, so any signed-in user of GitHub
can download them. A name that ends in `-without-backend` was built without
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`: the app starts and shows no data.

### GitHub Secrets

| Name | What it is | Without it |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | The same values as in Vercel | App without data, no upload |
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | Upload key | AAB is not signed |
| `PLAY_SERVICE_ACCOUNT_JSON` | Service account with the right to release to testing | No upload to Google Play |
| `GOOGLE_SERVICES_JSON` | `google-services.json` from Firebase | No push on Android |
| `GOOGLE_SERVICE_INFO_PLIST` | `GoogleService-Info.plist` from Firebase | No push on iOS |
| `APPLE_TEAM_ID`, `APPSTORE_KEY_ID`, `APPSTORE_ISSUER_ID`, `APPSTORE_PRIVATE_KEY` | Key of App Store Connect | No upload to TestFlight |

Variables, not secret: `VITE_TURNSTILE_SITE_KEY`, `VITE_SENTRY_DSN` (the values from
Vercel) and `PLAY_RELEASE_STATUS`.

### Variables in Vercel

| Name | What it is |
| --- | --- |
| `FCM_SERVICE_ACCOUNT` | Secret. JSON of a service account that may send through Firebase. Without it push works on the web only. |
| `ANDROID_CERT_SHA256` | Fingerprint of the key Google signs the app with. More than one with commas. |
| `APPLE_TEAM_ID` | Ten characters. |

The last two are public. Without them the website does not publish the files that
let links open in the app. Each needs a new deployment.

## Bot protection of Vercel

A call from the app does not come from a browser that visited the website, so Bot
Protection can answer it with a challenge (HTTP 403). The app then says that the
server refused it and to try again later. The crawlers of Google and Apple can be
refused the two files for links in the same way. Rules under "Configure" run before
the managed ones
([order](https://vercel.com/docs/vercel-firewall/firewall-concepts),
[bot management](https://vercel.com/docs/bot-management),
[custom rules](https://vercel.com/docs/vercel-firewall/vercel-waf/custom-rules)).
Bypass cannot be set in `vercel.json`. Two rules, both with the action **Bypass** and
placed first:

1. `App API`: Request Path is any of `/api/notify`, `/api/send-email`,
   `/api/newsletter`, `/api/rental-photo` **and** Method is any of `POST`, `OPTIONS`
   **and** Request Header `Origin` is any of `https://localhost`,
   `capacitor://localhost`.
2. `App links`: Request Path is any of `/.well-known/assetlinks.json`,
   `/.well-known/apple-app-site-association`, `/app-check.html`, `/app-check.js`
   **and** Method is any of `GET`, `HEAD`.

`Origin` in the first rule only makes it narrow. Anybody can write it, which is why
the functions keep their own checks. How many rules the free plan allows was not
verified.

## New version

1. Raise `APP_VERSION` in `mobile.yml`. The number of the build rises by itself.
2. Write `store/texts/*/release-notes.txt`.
3. Push a tag such as `app-v1.1.0` on `main`.
4. Try it from internal testing and TestFlight. A person sends it to the store.

Old versions stay on phones for months. A change in `api/` or in the database must
keep working with them. Before Turnstile is switched on in Supabase, a version with
`VITE_TURNSTILE_SITE_KEY` has to be on the phones, or nobody can sign in in the app.

Pictures for the stores: `npm run app:screens`, banner:
`node scripts/marketing/render-store-banner.mjs`. The adverts in them are made up.

## Rules of the stores

Read on 29 December 2026. **Read** means the page itself, **excerpt** that only parts
of it came from a search, because the pages of Google's help could not be opened from
where this was written. Check those before you rely on them.

### Google Play

| Rule | How we meet it | Source |
| --- | --- | --- |
| New apps and updates target API 36 since 31 August 2026 | `targetSdkVersion = 36` | [Target API](https://developer.android.com/google/play/requirements/target-sdk), read |
| New apps are uploaded as AAB and signed by Google (Play App Signing); we sign with an upload key | Workflow | [App signing](https://developer.android.com/studio/publish/app-signing), excerpt |
| A personal account created after 13 November 2023 needs a closed test with 12 testers for 14 days without a break before publishing | Step for the owner | [Testing](https://support.google.com/googleplay/android-developer/answer/14151465), excerpt |
| Developer verification: apps on Play not registered by 30 September 2026 are removed; everywhere from 2027 | Step for the owner | [Verification](https://developer.android.com/developer-verification/guides), excerpt |
| One-time fee of 25 USD | Step for the owner | [Registration](https://support.google.com/googleplay/android-developer/answer/6112435), excerpt |
| Account can be deleted in the app and at a web address | Settings; `https://www.backpackerportal.com/me/settings` | [Deletion](https://support.google.com/googleplay/android-developer/answer/13327111), excerpt |
| Content of users: terms, reporting, blocking, moderation | All exist | [User content](https://support.google.com/googleplay/android-developer/answer/9876937), excerpt |
| No app that only shows a website | Pages are in the app; push, camera, links, share | [Functionality](https://support.google.com/googleplay/android-developer/answer/9898783), excerpt |
| Digital things sold in an app use Google's payment | Nothing is sold. Promoted adverts are not named in what we could read | [Payments](https://support.google.com/googleplay/android-developer/answer/9858738), excerpt |
| Data safety form | [store/privacy.md](../store/privacy.md) | [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469), excerpt |
| Age rating by questionnaire | Step for the owner | [Rating](https://support.google.com/googleplay/android-developer/answer/9859655), excerpt |
| Trader status in the EEA and the UK: new accounts at once, existing ones by 1 February 2027. The address and phone of a trader are shown from 1 March 2027 | Step for the owner | [Trader](https://support.google.com/googleplay/android-developer/answer/17594752), excerpt |
| Name 30, short text 80, long text 4,000 characters | `tests/unit/store-texts.test.ts` | [Listing](https://support.google.com/googleplay/android-developer/answer/9859152), excerpt |
| Icon 512 x 512, banner 1024 x 500, at least two pictures; four of 1080 pixels to be promoted; longer side at most 2.3 times the shorter | `store/google-play/` | [Pictures](https://support.google.com/googleplay/android-developer/answer/9866151), excerpt |

### App Store

| Rule | How we meet it | Source |
| --- | --- | --- |
| Built with Xcode 26 and the SDK of iOS 26 since 28 April 2026 | Runner `macos-26` | [Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/), read |
| New questions about age since 31 January 2026 | Step for the owner | same page, read |
| 1.2 Content of users: filter, report, block, contact | All exist | [Guidelines](https://developer.apple.com/app-store/review/guidelines/), read |
| 3.1.1 and 3.1.3(g) Promotion of adverts inside the app needs in-app purchase | Hidden in the app | same page, read |
| 4.2 More than a repackaged website | As for Google. The reviewer decides | same page, read |
| 4.5.4 Push not required, no advertising without consent | Switched on by the member | same page, read |
| 4.8 Another sign-in next to Google | No Google on the iPhone | same page, read |
| 5.1.1(v) Account can be deleted in the app | Settings | [Account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/), read |
| Privacy manifest and reasons for some system calls since 1 May 2024 | `ios/App/App/PrivacyInfo.xcprivacy` | [Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/), read |
| Answers about privacy, address of the privacy policy | [store/privacy.md](../store/privacy.md) | [App privacy](https://developer.apple.com/app-store/app-privacy-details/), read |
| Encryption: `ITSAppUsesNonExemptEncryption` is NO when only exempt encryption is used | Only HTTPS of the system | [Key](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption), excerpt |
| Trader status in the EU. Address, phone and e-mail of a trader are shown | Step for the owner | [DSA](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/), read |
| Pictures of 1206 x 2622 or 1179 x 2556; larger ones voluntary; one to ten, no transparency | `store/app-store/` | [Pictures](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/), read |
| Name and subtitle 30, promotional text 170, description 4,000 characters, keywords 100 bytes | `tests/unit/store-texts.test.ts` | [Fields](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/), read |
| 99 USD a year | Step for the owner | [Enrolment](https://developer.apple.com/programs/enroll/), read |

## Known gaps

- Nobody has tried the app on a real phone. Not tried at all: push, sign-in with
  Google, links opened by the system after verification, the camera, Turnstile,
  signing and both uploads. They need accounts, keys or a phone.
- Until this branch is in `main` and deployed, the live server does not know the
  app. Contact form, newsletter, photos of lent gear and Turnstile fail in it, and no
  push is sent. Reading, sign-in with a password and messages go straight to Supabase.
- An iPhone has no sign-in with Google.
- A tap on a push opens the page of notifications in the app, as on the web, not the
  message itself, because the push does not say which one it is.
- Promoted adverts sold on the web show in the app with their label.
- The terms do not mention the apps. The privacy policy names Firebase and Apple as
  recipients of the address for push; a lawyer has not read it.

## Kroky pro provozovatele

Nic z toho se nestane samo. Hodnoty klíčů nikam neposílejte, vložte je rovnou
do GitHubu (Settings, Secrets and variables, Actions) nebo do Vercelu.

### A. Vyzkoušení na telefonu, zdarma

1. Do GitHub Secrets vložte `VITE_SUPABASE_URL` a `VITE_SUPABASE_ANON_KEY`. Jsou to
   stejné hodnoty jako ve Vercelu.
2. V GitHubu otevřete Actions, Mobile apps, poslední běh a zvolte Re-run all jobs.
3. Stáhněte `android-apk`, rozbalte a nainstalujte na telefon s Androidem. Je to
   zkušební verze a pracuje s ostrými daty.
4. Prohlédněte si obrázky v `android-screens` a `ios-screens`.

### B. Nasazení na web

5. Rozhodněte o sloučení PR. Sloučením se spustí migrace
   `20261231090000_push_in_the_apps.sql` na produkci a nasadí se web.
6. V Supabase otevřete Authentication, URL Configuration a do Redirect URLs přidejte
   `com.backpackerportal.app://auth/callback`. Bez toho se v aplikaci nepřihlásíte
   přes Google.
7. Ve Vercelu ve Firewallu přidejte dvě pravidla přesně podle části
   [Bot protection of Vercel](#bot-protection-of-vercel), dejte je na první místo a
   změnu zveřejněte.
8. Pokud používáte Turnstile, vložte v GitHubu do Variables
   `VITE_TURNSTILE_SITE_KEY`. Pokud Sentry, tak i `VITE_SENTRY_DSN`. Hodnoty jsou ve
   Vercelu.

### C. Upozornění

9. Na <https://console.firebase.google.com> založte projekt. Google Analytics
   nezapínejte. Zůstaňte na bezplatném tarifu.
10. Přidejte aplikaci pro Android a aplikaci pro Apple, obě s názvem
    `com.backpackerportal.app`. Obsah staženého `google-services.json` vložte do
    GitHub Secrets jako `GOOGLE_SERVICES_JSON`, obsah `GoogleService-Info.plist`
    jako `GOOGLE_SERVICE_INFO_PLIST`.
11. V Google Cloud u téhož projektu založte servisní účet s rolí Firebase Cloud
    Messaging API Admin, vytvořte k němu klíč JSON a celý jeho obsah vložte do
    Vercelu jako `FCM_SERVICE_ACCOUNT`. Web znovu nasaďte.
12. Pro iPhone vytvořte po kroku 18 v Apple Developer v části Keys klíč pro Apple
    Push Notifications a nahrajte ho do Firebase, Project settings, Cloud Messaging.

### D. Google Play, jednorázově 25 USD

13. Na <https://play.google.com/console> založte účet vývojáře a ověřte totožnost.
    Účet firmy a osobní účet mají jiná pravidla, viz tabulka výše.
14. Vytvořte klíč pro nahrávání a dobře ho zálohujte:
    `keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000`.
    Do GitHub Secrets vložte `ANDROID_KEYSTORE_BASE64` (výstup `base64 -w0 upload.jks`),
    `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`upload`) a
    `ANDROID_KEY_PASSWORD`. Soubor nedávejte do repozitáře.
15. V Play Console založte aplikaci. Spusťte workflow, stáhněte `android-aab-signed` a
    první verzi nahrajte ručně do Internal testing.
16. V Play Console najděte otisk SHA-256 klíče, kterým podepisuje Google (App signing),
    a vložte ho do Vercelu jako `ANDROID_CERT_SHA256`. Web znovu nasaďte.
17. Pro další automatické nahrávání založte v Google Cloud servisní účet, v Play Console
    ho pozvěte v části Users and permissions s právem vydávat jen do testování a jeho
    klíč JSON vložte do GitHub Secrets jako `PLAY_SERVICE_ACCOUNT_JSON`. V Google Cloud
    k tomu zapněte Google Play Android Developer API. Nahrané verze jsou koncepty. Až
    bude aplikace vydaná, nastavte v GitHubu proměnnou `PLAY_RELEASE_STATUS` na
    `completed` a testeři je dostanou hned.

### E. App Store, 99 USD ročně

18. Přihlaste se do Apple Developer Program. V části Identifiers založte
    `com.backpackerportal.app` a zapněte Associated Domains a Push Notifications.
19. V App Store Connect založte aplikaci se stejným identifikátorem.
20. V App Store Connect v části Users and Access, Integrations vytvořte klíč pro API.
    Podle vývojářů na fóru Apple musí mít pro podpis roli Admin, v dokumentaci jsme to
    neověřili. Do GitHub Secrets vložte `APPSTORE_KEY_ID`, `APPSTORE_ISSUER_ID`,
    `APPSTORE_PRIVATE_KEY` (obsah souboru `.p8`) a `APPLE_TEAM_ID` (deset znaků z části
    Membership).
21. `APPLE_TEAM_ID` vložte také do Vercelu a web znovu nasaďte.

### F. Před zveřejněním

22. Vyplňte údaje obchodů podle složky `store/`: texty, obrázky a odpovědi z
    `store/privacy.md`. Pak věkové hodnocení. Adresa zásad je
    `https://www.backpackerportal.com/legal/privacy-policy`.
23. Rozhodněte, zda jste obchodník podle evropských pravidel. Obchodníkovi oba obchody
    zveřejní adresu a telefon. Web dnes telefon podle vašeho rozhodnutí neuvádí.
    Poraďte se s právníkem.
24. Pro posouzení připravte zkušební účet, oba obchody ho budou chtít.
25. Osobní účet Google založený po 13. listopadu 2023 potřebuje uzavřený test s 12
    testery po 14 dní bez přerušení.
26. Na telefonu vyzkoušejte přihlášení, přihlášení přes Google, odkaz z e-mailu,
    focení, tlačítko zpět, upozornění a smazání účtu. Teprve pak odešlete aplikaci
    ke schválení.
27. Zvažte doplnění podmínek o větu, že platí i pro aplikace. Text jsme neměnili.
