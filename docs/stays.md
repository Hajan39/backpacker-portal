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

## Sleeping outdoors

`/stays/outdoors` is a map of campsites, places for a car or van, shelters, huts
and hostels, and on request water, showers and toilets. It comes from
OpenStreetMap and is not kept in our database. Members add places of their own.

- `api/_outdoors.ts` asks the public Overpass server for whole squares of one
  degree (water a quarter). `api/newsletter.ts` answers `/api/outdoors` with it,
  because the number of functions is limited. A square is kept for a week, and
  only one question runs at a time: the public server is shared and allows about
  10,000 a day. A visitor may ask for 30 squares a minute.
- Overpass learns the square and the address of our server, nothing about the
  visitor. "Around me" uses the position only in the browser. It then stands in the
  address of the page, which the statistics cut off.
- A mark never means that sleeping is allowed. The page says so and links the
  official rules (`RULES` in `src/components/outdoors/outdoor-place.tsx`). Do not
  add a sentence about what a country allows.
- A fact is shown only when somebody wrote it down. Silence is not a "no".
- Pins never cover each other: where several would, one stays, a bed or a pitch
  before a roof and a roof before a tap (`pinsFor`). The list under the map has
  the nearest places whether they have a pin or not.
- A web address is passed on only when it is a real `http` or `https` one. The
  link is marked `nofollow`.
- An empty list at `/stays` leads to this map.
- The menus, the tabs and the home page open the map, not the list of beds:
  `opensSecond` in `src/settings/features.ts`. Take the line away when enough
  people offer a bed for the list to be the better start.

### Added by members

Members can put a place for a tent or a car, a shelter or water on the map.

- Table `public.outdoor_spots`, rules in `private.guard_outdoor_spots`, tests in
  `supabase/tests/outdoor-spots.test.sql`. The limits for the form are in
  `src/services/outdoors/spot-form.ts`.
- The point is exact, unlike the town of an offer. It is a place, not a home.
- A photo can mark the point (`src/services/outdoors/photo-point.ts`). Its position is read
  in the browser and the photo is not sent or kept. Nominatim of OpenStreetMap then gives
  the nearest village or town for an empty name, asked with about 100 metres of accuracy.
  Phones often take the position out of what they hand to a browser, Android nearly always
  for the gallery. So the field asks for a file, not for a picture, and says when there
  is no position.
- Everybody sees the places. Who added one, only members see, through `spot_author`.
  Somebody the author blocked sees nothing.
- Each says who allows it: `allowed` (official, or a sign says so), `asked` (the
  owner agreed) or `unknown`. `free` is empty when nobody knows.
- Ten a day and a hundred altogether for a member. They do not end by themselves.
- Reports, hiding, blocking, the export and deleting an account work as for other
  things, with the type `spot`.
- Each has a page of its own, `/stays/outdoors/<id>`, with its text and position for
  search engines. With a note under 100 characters (`NOTE_WORTH_FINDING`) it gets
  `noindex` and is not in `/sitemap-spots.xml`. Places from OpenStreetMap get no
  pages: copies by the thousand are what Google calls scaled content abuse.

## Not here yet

Places for money. In the EU, platforms where guests book short stays have duties
under Regulation (EU) 2024/1028, so a lawyer has to say first whether adverts are
concerned. Links to hostels with a commission go through [ads.md](ads.md).
