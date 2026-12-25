# Access for AI assistants

`/mcp` (`api/mcp.ts`) is open and free: no account, key or fee. It is read-only
and there is nothing in it that a visitor without an account does not see.
People are sent to `/ai`, which explains how to connect.

## What it offers

| Tool | Data |
| --- | --- |
| `search_jobs`, `get_job`, `job_overview` | listed jobs that have not expired |
| `search_listings` | things for sale and, unless rentals are switched off, to borrow |
| `travel_work_guides` | our guides |

Records have a stable `id`, a `url`, the days they were published and updated,
and a search says `total`, `nextOffset` and `retrievedAt`.

Not offered, on purpose: rides (only members see them), names or contacts of
members, exact places, messages, saved items, and anything that writes.

The database decides what is visible: requests use the public key, so row level
security applies as it does to the website. The service key is not used.

## Limits

| What | Usual | Change |
| --- | --- | --- |
| Requests of one address | 60 a minute, 15 at once | `MCP_LIMIT=60/15` |
| Searches of one address | 20 a minute, 10 at once | `MCP_SEARCH_LIMIT=20/10` |
| Records in one answer | 20 | code |
| Offset | 200 | code |
| Length of a text filter | 100 characters | code |
| Whole server | on | `MCP_DISABLED=1` answers 503 |

Over a limit the answer is HTTP 429 with `Retry-After` and
`error.data.reason = "rate_limited"`. Variables are set in Vercel and need a
redeploy. The same question within a minute is answered from memory.

Assistants that run in somebody's cloud share addresses between their users,
which is why searches are allowed more often than one person would need.

**Known limit:** counters live in the memory of one server instance. A flood
spread over many instances or addresses is only slowed down. Stopping it needs
a rule in Vercel Firewall, or `MCP_DISABLED=1` for the time being.

## What is written down

One line per tool call in the Vercel log: tool, status (`ok`, `refused`,
`limited`, `failed`), milliseconds and size. No address, no question, nothing
that was returned. The log is kept as long as the Vercel plan keeps it. Many
`limited` lines mean abuse or a limit that is too low.

## Fair use

Personal searches, also scheduled ones, are welcome. Bulk collection, resale,
mirroring or copying of the database is not.

## Clients

`/ai` names a client as tested only after it really was; the day is `TESTED_ON`
in `src/pages/ai/clients.ts`. Claude Code 2.1 connected to the live server and
returned current jobs on 2026-12-25.
