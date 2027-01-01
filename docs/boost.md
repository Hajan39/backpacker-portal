# Paid promotion of adverts

A seller pays once and their advert for sale is shown for seven days in a
labelled box above the results of the marketplace. The order of the results
does not change. Assistants get `isSponsored`, `promotionType` and
`promotionExpiresAt` with each advert.

The site itself is free, all of it. Promotion only adds a place on top; no feature,
limit or order of results may ever depend on having paid.

Nothing is on sale until every variable below is set and the price is switched on in
`/admin/boosts`. Without that the site shows no button, no price and no box. Adverts
and jobs have a price each and go on sale each on their own.

## Prices and discounts

Both are set in `/admin/boosts` and hold at once, without a deployment.

- A price has an amount, a currency, a number of days and a switch.
- A discount is a percentage, for everybody or behind a code, for goods, jobs or
  both, for the first so many people and until a day. "The first 40 people for
  free" is 100 %, no code, 40 people.
- One member uses one discount once. Discounts do not add up, the best one counts.
- A member can try 20 codes an hour and 40 a day (`mayTryCode`). After that the
  page shows the price without a discount and asks to try later.
- What costs nothing starts at once, without Stripe. A payment cannot be less than
  15 CZK or 0.50 of another currency, because Stripe refuses it.
- A free promotion has no payment to return, so it runs to its end. Hide the advert
  or the job if it must go.
- An order holds its place in a limited discount for the hour it can be paid in.
- The member pays the price they saw. When it changed meanwhile, the page shows the
  new one and asks again.
- Do not raise a price only to make a discount look bigger. Consumers may take that
  as misleading, and so may the authorities.

The database works out the price (`private.boost_price`), the server and the page only
show it.

## Variables (server only, in Vercel)

| Name | Value |
| --- | --- |
| `STRIPE_SECRET_KEY` | Secret key. A test key starts a trial, a live key takes money. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret of the webhook below. |
| `BOOST_VAT` | `included` when the price contains VAT, `none` when the operator is not a VAT payer. |
| `BOOST_LIVE` | `1` once everything under "Before taking money" is done. Only needed with a live key. |

None of them may start with `VITE_`, that would put them into the browser.

Webhook in Stripe: `https://www.backpackerportal.com/api/boost` with the events
`checkout.session.completed`, `checkout.session.async_payment_succeeded`,
`checkout.session.async_payment_failed`, `checkout.session.expired`,
`charge.refunded`, `charge.dispute.created` and `charge.dispute.closed`.
Test mode and live mode each have their own webhook and secret. The address has
to contain `www`: the one without it redirects, and Stripe does not follow that.
If Stripe shows the answer 400, `STRIPE_WEBHOOK_SECRET` belongs to another
webhook. After changing it in Vercel, deploy again.

## Trial

With a test key only moderators can buy, because anybody can pay with the test
card 4242 4242 4242 4242. The promotion is then visible only to the owner of
the advert.

1. Open your own advert that is for sale and choose Promote.
2. Pay with the test card. The page has to say "Promoted until" by itself.
3. Return the money in Stripe. The promotion has to end within a minute.
4. Look at `/admin/boosts`: the order lists the messages from Stripe.

## Before taking money

To be decided by the operator, with an accountant and a lawyer. The code does
not replace any of it.

- Price, and whether the operator is a VAT payer.
- Conditions: the page before payment tells a consumer about the right to withdraw
  within 14 days and links the terms. Whoever pays confirms that promotion starts at
  once and that the right ends with it. Have a lawyer check it, and the duty to offer
  a button for withdrawing.
- Invoices or receipts. Stripe can send receipts by e-mail, which is a setting
  in Stripe. The site issues no invoices.
- Who returns money and how fast. Stripe is where it is done.
- The whole trial above.

## Highlighted jobs

A job of an employer can be shown in a labelled box above the results of the
jobs. With its price switched on the author buys it through Stripe on
`/me/boost/job/<id>`, with the same trial, refunds and orders as an advert.
It can also be sold by hand, without Stripe:

1. The employer writes. With `VITE_JOB_PROMOTION_OFFER=1` the page with their own
   jobs offers it and leads to the contact page. Without it nothing is offered.
2. Agree on the price and the days, send an invoice, wait for the money.
3. In `/admin/boosts` paste the link of the job, the last day and the number of the
   invoice. The number stays only in the log.

At most two are shown at once, in random turns, and only those that fit the
filters of the visitor. The order of the results does not change. A job that ends
or is taken down is not shown. Jobs imported from other sites cannot be highlighted.
Before the first one is sold, "Before taking money" above holds as well, and the
site has to run on a host whose plan allows earning.

The table is `job_promotions`. `admin_promote_job` writes the rows without an order,
`settle_boost_order` those that were paid; a refund or a dispute deletes them.

## How it works

- `boost_orders` is the payment, `listing_promotions` the promotion. Only the
  server writes them. The amount, currency and length are saved in the order.
- A promotion can also be a reward for inviting friends, see
  [invites.md](invites.md). Then it has no order. It works without Stripe.
- The promotion starts when Stripe, asked by our server, says that the money is
  there. The return of the seller to the site proves nothing, and a webhook is
  only a reason to ask. Repeated, late or swapped messages do no harm.
- An advert that is sold, withdrawn or taken down is not shown as promoted.
- A full refund and a dispute end the promotion. A partial refund does not.
- Paid but not promoted (another amount, or the advert was no longer on sale):
  `/admin/boosts` lists it under "Needs attention" and the money goes back.
- The page the seller comes back to also asks our server, and that asks Stripe.
  So the promotion starts even without a message. Refunds and disputes still
  depend on the messages.
- An order is opened only after the box under the conditions is ticked, so
  `created_at` is also the time of that consent.
- Once a real payment is there, the buyer gets a confirmation by e-mail with the
  price, the dates, the consent and the right to withdraw (`confirmOrder`).
  `confirmation_sent_at` makes sure it goes once. What was free gets none. The words
  are in `/admin/emails`.
- When somebody withdraws, return the part for the days that are left, in Stripe. A
  partial refund does not end the promotion and `/admin/boosts` has no button for it
  yet, so the promotion runs to its end.
- "Compare with Stripe" on the same page repairs an order whose message never
  came.

`/api/boost` is answered by the function in `api/newsletter.ts`, because the
hosting plan allows twelve functions. The code is in `api/_boost.ts`.

## Switching off

Remove `BOOST_LIVE` to stop selling. Running promotions go on to their end, and
refunds still end them. Keep the two Stripe variables until the last promotion
is over; without them the site no longer hears about refunds.
