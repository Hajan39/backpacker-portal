# Legal rules

What the site has to say and ask because of data protection, consumer and
online platform law. Binding for every change of a form, a page or a service.
`tests/unit/legal-rules.test.ts` and `tests/e2e/smoke-legal.spec.ts` check the
rules marked with (T).

This is a working list for developers, written from public summaries. It is not
legal advice: a lawyer has not read it yet (issue #35).

## Footer and contact page

- The footer of every page links to the privacy policy, terms, cookies, contact
  and to who runs the site (T). It shows an e-mail address and, by decision of
  the owner, no postal address and no phone number.
- `/info/contact#operator` gives the full name, company ID and address of the
  operator (T). The street and the phone are nowhere else, also not in structured
  data (`api/_site.ts`). Section 435 of the Czech Civil Code asks for them on the site.
  They come from `src/settings/contact-config.ts` and from nowhere else.

## Forms

A form that asks for personal data says next to the button what the data are for
and links to the privacy policy (Article 13 GDPR). Use `DataNote` from
`src/components/common/data-note.tsx` (T).

| Form | What it says |
| --- | --- |
| Registration and sign-in with Google | The account, and that the terms are accepted |
| Contact | Used only to answer |
| Job application | Who gets the letter, the CV link, the profile and the e-mail address |
| Job alerts and newsletter | What is sent and how to stop it |

- Ask only for what the form needs. Mark what is required.
- No box may be ticked in advance.
- Consent is one thing, the terms are another. Do not join them in one box.
- When a form sends data to another member, it says to whom before it is sent.

## Cookies and statistics

- Nothing but what the site needs runs before consent. Google Analytics is not
  even loaded.
- Accepting and refusing look the same and take one click each (T).
- The Cookies page opens the choice again, also for guests (T). Refusing deletes
  the cookies of Google Analytics.
- A yes counts only in the browser where it was given, and ends with signing out. A no
  of a member counts in every browser.
- The question comes back after twelve months, not sooner than after six.
- What the browser stores is listed in `src/settings/browser-storage.ts`.

## E-mails

- An advert or a digest goes only to somebody who asked for it and confirmed the
  address. Every such e-mail has a link that stops it and says who sends it
  (section 7 of Act 480/2004).
- Messages about an account, a deal or safety are not advertising. Put no
  advertising into them.

## Privacy policy

It has to name the controller, purposes, legal bases, recipients, transfers
outside the EU, how long data are kept, all rights with the right to take
consent back and to complain, and what is required (T).

**A new service, field or purpose** changes these in the same pull request:

1. the table of recipients or the kinds of data in the policy, in all its
   languages (en, cs, es);
2. the date `privacy` in `LEGAL_UPDATED` in `src/settings/legal-texts.ts`;
3. the export and the deletion of an account, when the data belong to a member;
4. the register below.

Write only what the code does. "Anonymous" is not true for data under a number.

### Register of processing

| Purpose | Data | Legal basis | Kept |
| --- | --- | --- | --- |
| Account and everything done with it | Sign-in with its passkeys, profile, adverts, applications, messages, loans, rides, places to stay, places outside on the map, trips | Contract | Until the account is deleted; records of loans, reports and moderation as in the policy |
| Job alerts | E-mail address, language, filters | Consent | Until unsubscribed, then the address only as a refusal |
| Notifications of the browser | Address of the browser at its push service | Consent | Until switched off |
| Notifications in the apps | Token of the app at Firebase, which hands iPhones over to Apple | Consent | Until switched off or signed out |
| Visit statistics | Pages, device, random number | Consent | Two years at most |
| Answers to messages from the contact page | Name, e-mail address, message | Legitimate interest | Three years at most |
| Errors | Error, page, number of the account | Legitimate interest | As set in Sentry |
| Safety and moderation | Reports, blocks, record of decisions | Legal duty, legitimate interest | One to three years, see the policy |
| Payments for promotion | Order, amount | Contract, legal duty | As tax law asks |
| Backups | Encrypted copy of all of it | Legitimate interest | The last three |

Processors: Supabase, Hostinger for the site and its backups, Resend, Sentry, Google, and
Cloudflare and Stripe once they are switched on. The owner keeps the agreements with them (Article 28).

## Terms and marketplace

- Terms name the operator, its contact point and its role: members make contracts
  with each other.
- Whoever sells or lends as a business says so in the form of the advert
  (`listings.seller_business`). The advert shows it, and what it means for the
  rights of the buyer. An advert from before says nothing until it is saved.
- An advert of somebody else is labelled, says whose it is and what the site gets
  for it, and its link has `rel="sponsored"`. `AdCard` does all of it (T). It loads
  nothing from the partner. See [ads.md](ads.md).
- Paid placement is marked wherever it changes the order, and the terms describe
  the order of results.
- Before a payment the buyer sees the full price, what they get, the right to
  withdraw within 14 days and when it ends. The button says that it costs money.
- The terms name the Czech Trade Inspection Authority for disputes out of court.
  Do not link the former European ODR platform: it closed in July 2025.
- Do not exclude liability for intent, gross negligence, harm to health, or
  rights of consumers.
- A change of the terms is announced 30 days ahead. Change `terms` in `LEGAL_UPDATED` in
  `src/settings/legal-texts.ts` with the text (en, cs).

## Reports and moderation

- Everything a member publishes has a Report button. A guest can write through
  the contact page.
- A person decides. The one whose content is hidden or account blocked gets the
  reason and can object. The one who reported it learns the decision.
- Never state in a text a check that nobody does.

The Digital Services Act has more duties for large platforms. Micro and small
companies are exempt from its section on platforms (Article 19), not from the
contact point, the terms, reports and reasons.

## What the owner has to settle

- Agreements on processing with the services above.
- Review by a lawyer (#35), including the exact wording of the entry in the trade
  register and whether VAT applies.
- Deleting old messages from the contact page in `/admin`.

## Sources

Read as summaries in December 2026. The official texts could not be opened from
the development environment, so compare them before relying on a detail.

- [What a site of a business has to show](https://www.podnikatel.cz/clanky/chybi-vam-na-webu-identifikacni-udaje/)
- [Article 13 GDPR](https://www.legislation.gov.uk/eur/2016/679/article/13)
- [Cookie consent, guidance of the Czech authority](https://www.epravo.cz/top/clanky/urad-pro-ochranu-osobnich-udaju-shrnul-pravidla-pro-udelovani-souhlasu-s-pouzitim-cookies-prostrednictvim-cookies-listy-116200.html)
- [Article 19 of the Digital Services Act](https://www.springlex.eu/en/packages/dsa/dsa-regulation/article-19/)
- [End of the ODR platform](https://www.businessinfo.cz/clanky/skoncila-informacni-povinnost-obchodniku-o-platforme-odr/)
- [Disputes of consumers out of court](https://www.kurzy.cz/zakony/634-1992-zakon-o-ochrane-spotrebitele/paragraf-14/)
