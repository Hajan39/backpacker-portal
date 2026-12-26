# Administration

`/admin` is for members with the role `ADMIN`. It is in Czech, for the operator
of the site. The pages only show things: every rule below is in the database
(`20261226100000_administration.sql`), so a changed page or a direct request
gets no further.

| Page | What for |
| --- | --- |
| `/admin` | What waits, numbers of members and content |
| `/admin/reports` | Reports from members |
| `/admin/content` | Everything members published: hide it or put it back |
| `/admin/members` | Find a member, block, clean the profile, give rights |
| `/admin/messages` | Messages from the contact page |
| `/admin/feedback` | Feedback and its status |
| `/admin/employer-checks`, `/admin/employer-reviews` | Approve businesses and reviews |
| `/admin/boosts` | Paid adverts, see `boost.md` |
| `/admin/imports` | Jobs from other sites |
| `/admin/log` | Every step of every administrator |
| `/admin/setup` | What is left to set up |

## What administrators do not see

Messages between members, private stories and plans, and things not on offer.
An e-mail address is shown only in the detail of one member, and the search finds
it only when it is typed whole. In a report they see a copy of the reported thing.

## Hiding

The author gets a notification with the reason, can still see and edit the thing
and cannot publish it again. Putting it back returns it to where it was: an advert
with its price and lending, a review to approved or waiting. A ride stays
cancelled, because its passengers were told. An advert in the middle of a handover
cannot be hidden until the handover ends.

Photos stay in the storage under their long random address. Somebody who saved
the address can still open one. Remove a picture that must not exist at all in
the dashboard of Supabase (Storage).

## Blocking

A blocked member can sign in, read, export their data, delete the account and
write to us. The database refuses everything else (`account_blocked`), and so do
uploads and paid adverts. We do not ban the sign-in, so that they learn the reason
and keep the rights they have by law.

Open handovers, offers, requests and seats in rides are cancelled. What is
already lent goes on, so that the other side can close it. With the box ticked,
everything they published is hidden and comes back with the end of the block.
Paid promotion of a hidden advert is not returned by itself: do that in Stripe.

A block for some days stops applying at that minute. The hidden content comes
back with the daily job (`cleanup-jobs.yml`).

Somebody who deletes a blocked account can register again. The site keeps no list
of such people.

**A new table** needs the trigger `refuse_blocked_account`, or a reason not to
have it. A test lists the tables without it.

## Rights

Only another administrator gives or takes them, so at least one always remains.
Nobody changes their own, and an administrator cannot be blocked before losing
the rights. All others get a notification. The first administrator is set in the
SQL editor of Supabase:

```sql
update public.users set role = 'ADMIN' where id = '...';
```

An administrator should have a password used nowhere else.

## The log

It says who did what to whom and why. Nobody can add, change or delete a line,
not even with the key of the server. Lines go after three years. When a member
deletes the account, the line stays without them.
