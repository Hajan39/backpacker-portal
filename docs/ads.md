# Adverts of partners

`/admin/ads` adds adverts to the guides, the jobs and the marketplace. Nothing is shown
until one is published. It covers three ways to earn: a commission from a partner
(insurance, eSIM, accommodation, flights), a paid place for a hostel or an agency,
and our own things, such as the book.

## What a visitor sees

- At most one advert on a page, always with the label, the name of the advertiser
  and what the site gets for it. `AdCard` is the only way to show one.
- In a guide it stands between the text and the tips, in the results of jobs and of the
  marketplace after the fourth, and on the page of one job or advert at the end.
- It can be limited to a theme of guides, a kind of work or a kind of goods. Then it is
  shown on pages of that category and in results filtered by it. A new guide
  needs a theme in `GUIDE_THEMES`.
- Only in a language it was written in, or in English.
- An advert for the category goes first, then one for the country, then the rest. Several take turns by days.
- It is text and a link. Nothing is loaded from the partner and no cookie is set
  before the visitor clicks. A click is counted in the statistics with consent.

## Before the first one (kroky pro provozovatele)

1. **Hosting.** Bezplatný tarif Vercelu nedovoluje výdělečný provoz. Reklamu
   zveřejněte až po přechodu na Hostinger.
2. **Daně a podmínky.** Příjmy a případné DPH z provizí ze zahraničí proberte s
   účetní. Reklamní místo prodávejte na objednávku a fakturu.
3. **Partnerský program.** Zaregistrujte se u něj sami a přečtěte pravidla: některé
   zakazují srovnávání cen, zkracování odkazů nebo vyžadují vlastní větu o provizi.
   Tu napište do textu reklamy.
4. **Odkaz** od partnera vložte do `/admin/ads` celý, včetně kódu, podle kterého
   vás partner pozná. Není tajný.
5. Doporučujte jen to, co byste doporučili i bez provize. Ceny a slevy do textu
   nepište, zastarají.

## Rules in the code

The table is `public.ads` (`20261230110000_ads.sql`). Row level security gives
members and guests only what is published and runs today. Writing goes through
`admin_save_ad` and `admin_set_ad`, which ask for an administrator and write into
the log. `tests/unit/legal-rules.test.ts` checks the label and `rel="sponsored"`.
