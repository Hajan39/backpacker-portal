# Running the site on another host than Vercel

Production is on Vercel. `server/` runs the same site as one Node process, for a
host such as the Business plan of Hostinger. Vercel does not use this folder.

## How it works

| Part | On Vercel | Elsewhere |
| --- | --- | --- |
| Addresses, headers, redirects | `vercel.json` | The same file, read by `server/rules.ts` |
| Functions in `api/`, `middleware.ts` | Edge and Node functions | The same code, called by `server/site.ts` |
| Built pages | Network of Vercel | `server/files.ts` |
| Pages kept for a while (`s-maxage`) | Network of Vercel | Memory of the process, `server/page-cache.ts` |
| Address of the visitor | Set by Vercel | Counted from the end of `x-forwarded-for`, `server/http.ts` |

`tests/unit/server.test.ts` fails when a function or a rewrite is missing here. A
new kind of rule in `vercel.json` stops the start with an error.

The database, sign-in, e-mails, the job import and the migrations do not change.

## Settings

Build with `npm run build:server`, start with `npm start`. The entry file is
`dist-server/index.js`, Node 22. It installs the
development packages itself, because a host may leave them out.

All variables in [README.md](../README.md) are needed here too, the ones starting
with `VITE_` already during the build. In addition:

| Name | Purpose |
| --- | --- |
| `SITE_URL` | Address the site runs on. `https://www.backpackerportal.com` when unset. With any other address search engines are told not to list the site. |
| `PORT` | Usually set by the host, otherwise 3000. |
| `PROXIES` | How many proxies stand in front of the process, 2 when unset: the network of Hostinger and its web server. Too high and a caller can invent an address and pass the limits, too low and all visitors share one. |

## Moving to Hostinger (kroky pro provozovatele)

Nic z toho neruší dnešní web. Doména se přepíná až v kroku 8.

1. V hPanelu přidejte nový web jako **Node.js** aplikaci na zkušební adrese, datové
   centrum v EU. Když tam Node.js není, tarif ho nemá a dál nepokračujte.
2. Připojte repozitář z GitHubu a dejte přístup jen k němu. Jako
   Framework preset zvolte **Other**. S Vite by se nahrály jen stránky bez serveru a
   Express nemá pole pro sestavení.
3. Nastavte Node 22, Build command `npm run build:server`, Entry file
   `dist-server/index.js`, Output directory nechte prázdné.
4. Doplňte proměnné prostředí. Hodnoty kopírujte přímo z Vercelu do hPanelu, ne přes
   chat ani e-mail. Navíc `SITE_URL` se zkušební adresou.
5. Pokud se na zkušební adrese chcete přihlásit, přidejte ji v Supabase mezi povolené
   adresy pro přesměrování a v Cloudflare Turnstile mezi povolené domény.
6. Zkuste úvod, práci, detail inzerátu, průvodce, přihlášení, fotku, zprávu, `/health`
   a `/sitemap.xml`. Ověřte `PROXIES`, viz níže.
7. Naplánujte tři úlohy v hPanelu, viz níže. Zapněte je až po přepnutí domény, jinak
   by e-maily odešly dvakrát.
8. Změňte `SITE_URL` na `https://www.backpackerportal.com`, sestavte znovu a přepněte
   v DNS jen záznamy webu (`www` a hlavní doménu). Záznamy pro e-mail (MX, TXT, DKIM)
   nechte být. Zapněte SSL a přesměrování na https.
9. Vypněte úlohy na Vercelu (Settings → Cron Jobs). Projekt tam pár týdnů nechte:
   návrat znamená vrátit záznamy DNS.

Zkušební adresa pracuje s ostrou databází. Inzeráty a zprávy, které na ní vytvoříte,
jsou skutečné.

### Scheduled jobs

They are in `vercel.json` under `crons`, times in UTC. Put the line
`Authorization: Bearer <CRON_SECRET>` into a file outside the public folder that only
you can read (`chmod 600`), so that the secret is not in the list of jobs:

```text
0 8 * * *   curl -fsS https://www.backpackerportal.com/api/health
0 16 * * *  curl -fsS -H @/home/USER/cron-auth https://www.backpackerportal.com/api/notify
0 9 * * 1   curl -fsS -H @/home/USER/cron-auth https://www.backpackerportal.com/api/send-job-alerts
```

### Checking `PROXIES`

From one computer send a wrong request to the contact form more often than its limit
allows, each time with another invented `X-Forwarded-For`. It has to answer 429 at
some point. From a second connection, such as a phone without Wi-Fi, it must still
answer. When the first one fails, lower the number, when the second one fails, raise it.

## Not tried yet

- Hostinger itself: the plan, its build and its proxy were only read about.
- Protection against bots as on Vercel. Turnstile and the limits in the functions stay.
- `data-backup.yml` keeps backups in Vercel Blob. The store can stay there or needs
  another place, in both cases it is independent of where the site runs.
- The mobile app and the texts in `/admin/setup` name Vercel.
- `VERCEL_GIT_COMMIT_SHA` is missing, so errors in Sentry carry `VITE_APP_VERSION`.
