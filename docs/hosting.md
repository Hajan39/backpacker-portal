# Running the site on another host than Vercel

Production is on Hostinger since 31 December 2026. `server/` runs the same site as one Node process, for a
host such as the Business plan of Hostinger. Vercel does not use this folder.

## How it works

| Part | On Vercel | Elsewhere |
| --- | --- | --- |
| Addresses, headers, redirects | `vercel.json` | The same file, read by `server/rules.ts` |
| Functions in `api/`, `middleware.ts` | Edge and Node functions | The same code, called by `server/site.ts` |
| Built pages | Network of Vercel | `server/files.ts` |
| Pages kept for a while (`s-maxage`) | Network of Vercel | Memory of the process, `server/page-cache.ts` |
| Address of the visitor | Set by Vercel | Counted from the end of `x-forwarded-for`, `server/http.ts` |

Visitors who ask for the same page at once wait for one rendering. Parameters that
only follow a visit, such as `fbclid` and `utm_source`, do not make another page:
`server/site.ts` leaves them out of the address a shared page is made from.

`tests/unit/server.test.ts` fails when a function or a rewrite is missing here. A
new kind of rule in `vercel.json` stops the start with an error.

The database, sign-in, e-mails, the job import and the migrations do not change.
Backups go to the same hosting, see README, "Backup and restore".

## Settings

Build with `npm run build:server`, start with `npm start`. The entry file is
`dist-server/index.js`, Node 24. It installs the
development packages itself, because a host may leave them out.

`engines` in `package.json` allows Node 22 as well, because on Hostinger the version
is chosen in the panel by hand and the site has to start before and after the change.
Vercel takes the highest version the range allows. Once Hostinger runs on 24, `engines`
can be `24.x` and `target` in `vite.server.config.ts` `node24`.

All variables in [README.md](../README.md) are needed here too, the ones starting
with `VITE_` already during the build. In addition:

| Name | Purpose |
| --- | --- |
| `SITE_URL` | Address the site runs on. `https://www.backpackerportal.com` when unset. With any other address search engines are told not to list the site. |
| `PORT` | Usually set by the host, otherwise 3000. |
| `PROXIES` | How many proxies stand in front of the process, 1 when unset, as Hostinger says about its network. Too high and a caller can invent an address and pass the limits, too low and all visitors share one. |

## Moving to Hostinger (kroky pro provozovatele)

Nic z toho neruší dnešní web. Doména se přepíná až v kroku 8.

1. V hPanelu přidejte nový web jako **Node.js** aplikaci na zkušební adrese, datové
   centrum v EU. Když tam Node.js není, tarif ho nemá a dál nepokračujte.
2. Připojte repozitář z GitHubu a dejte přístup jen k němu. Jako
   Framework preset zvolte **Other**. S Vite by se nahrály jen stránky bez serveru a
   Express nemá pole pro sestavení.
3. Nastavte Node 24, Build command `npm run build:server`, Entry file
   `dist-server/index.js`, Output directory nechte prázdné.
4. Doplňte proměnné prostředí. Hodnoty kopírujte přímo z Vercelu do hPanelu, ne přes
   chat ani e-mail. Navíc `SITE_URL` se zkušební adresou.
5. Pokud se na zkušební adrese chcete přihlásit, přidejte ji v Supabase mezi povolené
   adresy pro přesměrování a v Cloudflare Turnstile mezi povolené domény.
6. Zkuste úvod, práci, detail inzerátu, průvodce, přihlášení, fotku, zprávu, `/health`
   a `/sitemap.xml`. Ověřte `PROXIES`, viz níže.
7. Naplánujte tři úlohy v hPanelu, viz níže. Zapněte je až po přepnutí domény, jinak
   by e-maily odešly dvakrát.
8. Změňte `SITE_URL` na `https://www.backpackerportal.com`, sestavte znovu, připojte
   doménu přes **Connect domain** a změňte v DNS jen záznamy webu (`www` a hlavní
   doménu). Záznamy pro e-mail (MX, TXT, DKIM) nechte být. Až bude certifikát,
   zapněte přesměrování na https. Do té doby prohlížeče web neotevřou.

   Doména je registrovaná u Hostingeru, ale DNS řídí Vercel (`ns1.vercel-dns.com`).
   Nameservery neměňte: zóna u Hostingeru ani u Cloudflare (stav Pending) není
   úplná a přestaly by chodit e-maily.
9. Ve stejný den slučte větev `claude/hostinger-switch`. Mění hostitele v zásadách
   soukromí, u cookies a v administraci a vypíná úlohy na Vercelu.
10. Zkontrolujte `https://www.backpackerportal.com/robots.txt`. Na zkušební adrese
   místo něj Hostinger posílá vlastní soubor, který Googlebot zakazuje. Na doméně
   musí být náš, jinak by web vypadl z vyhledávání.
11. Projekt na Vercelu pár týdnů nechte: návrat znamená vrátit záznamy DNS a tuto
   větev (`git revert`), aby se vrátily i úlohy.

V hPanelu v části Databases nic nevytvářejte. Web používá Supabase přes proměnné.

Zkušební adresa pracuje s ostrou databází. Inzeráty a zprávy, které na ní vytvoříte,
jsou skutečné.

### Scheduled jobs

Times are in UTC. Put the line
`Authorization: Bearer <CRON_SECRET>` into a file outside the public folder that only
you can read (`chmod 600`), so that the secret is not in the list of jobs:

```text
0 8 * * *   curl -fsS https://www.backpackerportal.com/api/health
0 16 * * *  curl -fsS -H @/home/USER/cron-auth https://www.backpackerportal.com/api/notify
0 9 * * 1   curl -fsS -H @/home/USER/cron-auth https://www.backpackerportal.com/api/send-job-alerts
```

### Checking `PROXIES`

On a trial address every answer has a header `X-Visitor`: the address the limits
count, then everything the proxies sent. The first one has to be your own public
address, and stay so when you send an invented `X-Forwarded-For` yourself. The real
address of the site does not send this header.

## Not tried yet

- Scheduled jobs on Hostinger. Reading, sign-in, the contact form with its e-mail
  and the upload of a photo work there.
- Push notifications on Hostinger. They need a new pair of VAPID keys.
- Protection against bots as on Vercel. Turnstile and the limits in the functions stay.
- The mobile app names Vercel.
- `VERCEL_GIT_COMMIT_SHA` is missing, so errors in Sentry carry `VITE_APP_VERSION`.
