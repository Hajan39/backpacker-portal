# Checked employers

A member can show that they act for a business. When a moderator agrees, adverts
written **by that member**, for **that business and country**, carry the mark
"Checked employer", and so does the page of the employer when it has one.

The mark says that this member acts for this business. It does not say that the
job is safe, well paid or real, and the text next to it says so. It is free,
cannot be bought and does not change the order of adverts.

## What a moderator needs

All three:

1. The business is in an **official register** of its country, found through the
   link the member sent or by searching the register itself. Name and town fit
   what the member wrote.
2. The **website** or the register gives a contact of the business. Use that
   one, never a contact that only the member gave.
3. Somebody at that contact **confirms** that the member may offer jobs in its
   name. An answer from another address does not count.

Do not ask for identity documents or contracts, and do not accept them: the site
has no place to keep them safely. When one of the three is missing, reject and
say what is missing. The member can change the request and send it again.

## Decisions

`pending` → `approved` or `rejected`; `approved` → `revoked`. A change by the
member always goes back to `pending` and takes the mark away. Nobody can decide
about their own request. Every step is in `employer_verification_events`, which
only moderators can read. It stays after the request is withdrawn, with the name
of the business and without the evidence, for two years.

Revoke when the business says the member no longer acts for it, or when a report
about an advert shows that the mark misleads.

## Adverts worth a look

`/admin/employer-checks` also lists adverts written by members that match simple
rules: the same text for another business, a contact used by several members,
words that often mean a demand for money, the name of a checked employer used by
somebody else, and open reports. Each line says which rule matched and on what.
Nothing happens to an advert because of them; "Open a case" adds it to Reports,
where a decision is recorded.
