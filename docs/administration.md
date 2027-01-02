# Administration

`/admin` is for members with the role `ADMIN`. It is in Czech, for the operator
of the site. The pages only show things: every rule below is in the database
(`20261226100000_administration.sql`), so a changed page or a direct request
gets no further.

The pages are in sectors, by what somebody comes to do. The list is in
`src/components/admin/admin-pages.ts`; the menu and the overview are made from it.
A page has a heading with its main action, then search and filters, then the list
(`AdminPage`, `SearchForm`, `Choices`, `ListState`, `AdminTable`).

| Page | What for |
| --- | --- |
| `/admin` | What waits, numbers of members and content |
| `/admin/approvals` | Stories, articles and tips that wait to be published |
| `/admin/reports` | Reports from members |
| `/admin/content` | Everything members published: hide it or put it back |
| `/admin/members` | Find a member, block, clean the profile, give rights |
| `/admin/messages` | Messages from the contact page |
| `/admin/feedback` | Feedback and its status |
| `/admin/employer-checks`, `/admin/employer-reviews` | Approve businesses and reviews |
| `/admin/ads` | Adverts of partners, see `ads.md` |
| `/admin/print` | Leaflets and stickers to print, and a one-time code for whoever sent a photo of a sticker. The list is in `src/components/admin/print-files.ts`, each file in `public/print` as `name.pdf` with the preview `name.webp`, public like all of `public/` |
| `/admin/boosts` | Paid adverts, see `boost.md` |
| `/admin/imports` | Jobs from other sites |
| `/admin/faq` | Questions added to `/faq` |
| `/admin/emails` | The words of the e-mails, a preview and a trial |
| `/admin/seo` | What keeps our pages out of search engines or weakens them, see `seo.md` |
| `/admin/log` | Every step of every administrator |
| `/admin/security` | The second step of signing in |
| `/admin/setup` | What is left to set up |

## What administrators do not see

Messages between members, private plans, stories and articles saved only for their author, and things not on offer.
An e-mail address is shown only in the detail of one member, and the search finds
it only when it is typed whole. In a report they see a copy of the reported thing.

## Approving

Travel stories, articles and tips under guides are published after an administrator
has read them (`20261230100300_approve_posts.sql`). A story that waits has the
visibility `WAITING`, a tip has `waiting_since`; only the author and
`/admin/approvals` see it. Questions, answers and comments are published at once.

- A change of a published text makes it wait again and takes it off the site.
- What is sent back stays with the author, with the reason. A tip sent back is
  hidden; its author can write another one.
- What changed since the administrator read it is not published: load the page again.
- Posts of a blocked member are not in the list until the block ends.
- An administrator approves their own texts in the same way.

Administrators get one notification until they read it, not one for every text.

### What the database refuses

`private.check_story` (`20261230100500_articles.sql`) refuses a story sent for
approval, with a reason for the author, when

- the author did not confirm the e-mail address,
- it is the 7th in an hour or 13th in a day (4th and 6th on the first day of an account),
- it has less than 20 letters, repeats the same words or is mostly links,
- it is nearly the same as a public story or another one of the author. The app
  leads to that story,
- it shows a photo that is not stored here in the folder of its author.

A photo a waiting or published story shows cannot be replaced by another file at the
same address either: nobody overwrites a photo of a member, and the name of a deleted
one is taken until the story stops showing it (`20261230100600_admin_gaps.sql`).
The address of our storage is in `private.photo_path`; a new project needs a new
migration.

What a member saves only for themselves is not checked.

### Signals

A signal says why a waiting text may need more attention. It decides nothing, is not
shown to the author and is counted when the page opens, not stored.

| Signal | When |
| --- | --- |
| Similar text, similar title | Another story, public or waiting, shares much of the text, or the title and place |
| Many links | More than three |
| New account | Younger than seven days |
| Pasted, written fast | Told by the browser of the author, so it can be missing or wrong. Many people write elsewhere and paste. Deleted when the story is published |
| Phrases | At least three different set phrases that programs like, one more for every 2000 letters |

Nothing recognises a text by a machine for sure. "Bez signálů" does not mean that a
person wrote it, and a signal does not mean the opposite.

The phrases are in `private.set_phrases()`; a new migration changes them. Sources:

- Czech: partly [anti-ai-slop-cz](https://github.com/nowork-ai/anti-ai-slop-cz),
  MIT License, Copyright (c) 2026 Filip Dřímalka.
- English: partly [anti-ai-slop-writing](https://github.com/jalaalrd/anti-ai-slop-writing)
  by jalaalrd, MIT according to its README.
- The other 14 languages: our own short lists. No native speaker has checked them.

## Frequent questions

The ten fixed questions of `/faq` are in `public/locales`. Others are added in
`/admin/faq` or from a message in `/admin/messages`, and shown after them
(`20261230100400_faq_entries.sql`). A new one is not published. Czech or English is
needed to publish it; a visitor reads their language, else English, else what there
is. The text is plain. Leave out names, contacts and whatever tells who asked: the
page is public. The log keeps the words only of questions that were public.

## E-mails

The usual words of every e-mail are in `public/locales`. A text changed in
`/admin/emails` is kept in `mail_texts` (`20261230100700_mail_texts.sql`) and takes
its place in that language from the next e-mail on. The app and push notifications
keep their own words. "Vrátit původní text" and saving deletes the row. When the
table cannot be read, the usual words are sent.

The preview and the trial are made by the code that makes the real e-mail, with
examples in place of members (`api/_mail-admin.ts`). A trial has [TEST] in front of
the subject, its links only open the site, and it can go to any address. The site
sends at most 30 a day. The log keeps which e-mail and who, not the address.

Where the usual text gives a reason for a hidden post or a blocked account, the
changed one has to have `{{reason}}` as well.

### Sign-in e-mails

Supabase sends the e-mails for a registration, a new password, a new address and a
code to sign in from `supabase/templates`, whatever is in `/admin/emails`. With its Send Email hook
on, it asks `/api/send-email?do=sign-in` to send them (`api/_sign-in-mail.ts`), and
the changed words apply. The steps are in `/admin/setup`: first the secret
`SEND_EMAIL_HOOK_SECRET` in Vercel and a new deployment, then the switch. Bot
Protection in the Vercel Firewall may turn Supabase away, so it needs a rule that
lets POST to `/api/send-email` pass; the signature is what protects it. When it
does not work, switch the hook off and Supabase sends them itself again.

The apps for Android and iOS need two more such rules, see
[mobile-app.md](mobile-app.md#bot-protection-of-vercel).

## Hiding

The author gets a notification with the reason, can still see and edit the thing
and cannot publish it again. When the author changes a hidden story or plan, it
counts as private: administrators do not see the new text, and putting it back only
lets the author publish it. Otherwise putting it back returns it to where it was: an advert
with its price and lending, a review to approved or waiting. A ride stays
cancelled, because its passengers were told. Hidden jobs and rides cannot be opened by their address either, except by the
author and by those who applied or have a seat. Jobs from other sites are hidden
in the same way; the programs that sort them cannot list them again.

An advert in the middle of a handover
cannot be hidden until the handover ends.

Photos of a hidden thing stay in the storage under their long random address, and
somebody who saved the address can still open one. "Smazat fotky" deletes them for
good, and so does deleting the picture of a profile. The database allows it only
for the files an administrator named with a reason, and only from the folder of
the author or of whoever sold the thing before. Photos of a place to stay have no
folder; there it asks whose the file is. Being an administrator is not
enough: the policy `own_folder_delete` asks `private.may_delete_photo`, which knows
only the files that `admin_remove_photos` or the removal of a profile picture put
on the list. Without that policy the older, wider rules of the buckets would decide. A copy may stay for a while in
browsers and in the network that delivers the files.

## Blocking

A blocked member can sign in, read, export their data, delete the account and
write to us. The database refuses everything else (`account_blocked`), and so do
uploads and paid adverts. We do not ban the sign-in, so that they learn the reason
and keep the rights they have by law.

Open handovers, offers, requests and seats in rides are cancelled. What is
already lent goes on: a blocked member can still confirm that it came back. With the box ticked,
everything they published is hidden and comes back with the end of the block.
Paid promotion of a hidden advert is not returned by itself: do that in Stripe.

A block for some days stops applying at that minute. The hidden content comes
back with the daily job (`cleanup-jobs.yml`).

When somebody deletes a blocked account, the block waits for their address
(`private.kept_blocks`): an account registered again with it, or with
`name+anything@`, starts blocked with the same reason. The site keeps a mark made
from the address with a secret key, not the address, until the end of the block
and three years at most. Unblocking the new account deletes it. Another address
gets around this.

**A new table** needs the trigger `refuse_blocked_account`, or a reason not to
have it. A test lists the tables without it.

## What goes by itself

The daily job (`cleanup-jobs.yml`) deletes messages from the contact page after three
years, reports a year after the decision, deleted adverts after thirty days unless they
were sold, lent or reported, and everything but the address of whoever unsubscribed.

It also counts photos that belong to no account and fails when there are any. The browser
deletes the files before the account, so this means it did not manage to. Delete the
folder in Supabase, Storage, buckets `profiles`, `listings` and `stays`.

## Rights

Only another administrator gives or takes them, and the last administrator cannot delete the account, so one always remains.
Nobody changes their own, and an administrator cannot be blocked before losing
the rights. All others get a notification. The first administrator is set in the
SQL editor of Supabase:

```sql
update public.users set role = 'ADMIN' where id = '...';
```

An administrator should have a password used nowhere else.

## Second step

In `/admin/security` an administrator pairs an authenticator app. From then on the
database gives the rights only to a session confirmed with a code from it
(`is_admin` reads the level `aal2`), and so does the server (`api/_member.ts`).
With the password alone the account is an ordinary member, and Supabase does not
let it remove the app or add another. Signing in to the site stays the same.

It is voluntary: an administrator without a paired app keeps the rights. The
overview reminds them.

A lost phone: add the key saved at pairing to a new one. Without the key,
delete the pairing in the SQL editor of Supabase and pair again:

```sql
delete from auth.mfa_factors where user_id = '...';
```

## The log

It says who did what to whom and why. Nobody can add, change or delete a line,
not even with the key of the server. Lines go after three years. When a member
deletes the account, the line stays without them. Of an administrator who left,
only the number of the account stays.
