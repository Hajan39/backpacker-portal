# Places to stay

`/stays` lists places to sleep that members offer each other: for free, or for a
few hours of help a week. Offering and answering are free. The site books nothing
and takes no money; people agree in messages.

- Table `public.stay_offers`, rules in the function `private.guard_stay_offers`,
  tests in `supabase/tests/stay-offers.test.sql`. The same limits for the form are
  in `src/services/stays/stay-form.ts`.
- Everybody reads the offers. Whose they are, only members see, through
  `stay_host`. Somebody the host blocked sees nothing.
- An offer names the town, never an address.
- Up to six photos, the first one is on the card. They are in the bucket `stays`
  under a random name. The other buckets have folders named after the member, and
  that would tell guests whose place it is. The column `owner_id` of the storage
  says whose a file is, and `private.check_stay_photos` lets an offer show only
  files of its owner.
- The browser draws every photo again before it is uploaded, so the place where it
  was taken is not in the file. The form asks not to show the house number.
- Files are deleted with the offer, when they are taken off it, and with the account.
  What a failed attempt leaves behind goes a day later, the next time the member
  saves or deletes an offer (`src/services/stays/stay-photos.ts`).
- It leaves the site on the last day on offer, after 90 days at the latest. Saving
  it again renews it. A member has five at once.
- A member can save the filters of the page and is told about new places
  (`listing_watches` with the kind `stay`, like things, jobs and rides). One offer
  brings one alert, also when it is changed or renewed. Own, hidden, ended and
  expired offers and those of members who blocked each other bring none. An unread
  alert goes when the offer does. Tests are in `supabase/tests/stay-watches.test.sql`.
- Reports, hiding, blocking, the export and deleting an account work as for other
  things, with the type `stay`.
- The overview after sign-in shows a member their own offers, reminds them in the
  last week of one, and lists the three newest of other members.

## Help for a bed

An offer for help has to say what the work is, how many hours and days a week, and
what is included. Thirty hours a week is the most; whoever needs more offers a
job. The page recommends up to 2 hours a day for a bed and 4 at most for a bed and
meals, but does not refuse more. Both are the choice of the owner, not a law.

In New Zealand and Australia a bed and food for work can make somebody an employee,
who needs a visa for work and at least the minimum wage. The page and the form say
so and link the official rules (`RULES` in `src/components/stays/stay-parts.tsx`).

## Not here yet

Places for money. In the EU, platforms where guests book short stays have duties
under Regulation (EU) 2024/1028, so a lawyer has to say first whether adverts are
concerned. Links to hostels with a commission go through [ads.md](ads.md).
