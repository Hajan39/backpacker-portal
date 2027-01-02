# How the site runs

The site is one Node process at Hostinger, made from `server/`. Until January 2027 it
ran on Vercel.

| Part | Where |
| --- | --- |
| Addresses, headers, redirects | `routes.json`, read by `server/rules.ts` |
| Functions in `api/` | Called by `server/site.ts` |
| The home page in Markdown, for assistants | `server/home-markdown.ts` |
| Built pages | `server/files.ts` |
| Pages kept for a while (`s-maxage`) | Memory of the process, `server/page-cache.ts` |
| Address of the visitor | Counted from the end of `x-forwarded-for`, `server/http.ts` |

Visitors who ask for the same page at once wait for one rendering. Parameters that
only follow a visit, such as `fbclid` and `utm_source`, do not make another page:
`server/site.ts` leaves them out of the address a shared page is made from.

`tests/unit/server.test.ts` fails when a function or a rewrite is missing here. A
new kind of rule in `routes.json` stops the start with an error.

Backups go to the same hosting, see README, "Backup and restore".

## Settings

Build with `npm run build:server`, start with `npm start`. The entry file is
`dist-server/index.js`, Node 24. It installs the
development packages itself, because a host may leave them out.

All variables in [README.md](../README.md) are set in hPanel, the ones starting
with `VITE_` are needed already during the build. In addition:

| Name | Purpose |
| --- | --- |
| `SITE_URL` | Address the site runs on. `https://www.backpackerportal.com` when unset. With any other address search engines are told not to list the site. |
| `PORT` | Usually set by the host, otherwise 3000. |
| `PROXIES` | How many proxies stand in front of the process, 1 when unset, as Hostinger says about its network. Too high and a caller can invent an address and pass the limits, too low and all visitors share one. |

## Setting up the app again (kroky pro provozovatele)

1. V hPanelu přidejte web jako **Node.js** aplikaci, datové centrum v EU. Připojte
   repozitář z GitHubu a dejte přístup jen k němu. Framework preset je **Other**.
   S Vite by se nahrály jen stránky bez serveru.
2. Nastavte Node 24, Build command `npm run build:server`, Entry file
   `dist-server/index.js`, Output directory nechte prázdné.
3. Doplňte proměnné prostředí přímo v hPanelu, ne přes chat ani e-mail.
4. Naplánujte tři úlohy, viz níže.
5. Zkontrolujte `https://www.backpackerportal.com/robots.txt`. Na zkušební adrese
   místo něj Hostinger posílá vlastní soubor, který Googlebot zakazuje. Na doméně
   musí být náš, jinak by web vypadl z vyhledávání.

V hPanelu v části Databases nic nevytvářejte. Web používá Supabase přes proměnné.

Zkušební adresa pracuje s ostrou databází. Inzeráty a zprávy, které na ní vytvoříte,
jsou skutečné.

## Scheduled jobs

Times are in UTC. Put the line
`Authorization: Bearer <CRON_SECRET>` into a file outside the public folder that only
you can read (`chmod 600`), so that the secret is not in the list of jobs:

```text
0 8 * * *   curl -fsS https://www.backpackerportal.com/api/health
0 16 * * *  curl -fsS -H @/home/USER/cron-auth https://www.backpackerportal.com/api/notify
0 9 * * 1   curl -fsS -H @/home/USER/cron-auth https://www.backpackerportal.com/api/send-job-alerts
```

## Checking `PROXIES`

On a trial address every answer has a header `X-Visitor`: the address the limits
count, then everything the proxies sent. The first one has to be your own public
address, and stay so when you send an invented `X-Forwarded-For` yourself. The real
address of the site does not send this header.
