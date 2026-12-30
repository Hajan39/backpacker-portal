# Inviting friends

Every member has a link `https://www.backpackerportal.com/?ref=<member id>` on
`/me/invite`. Whoever signs up through it brings days of promotion for an
advert (see [boost.md](boost.md) for what promotion is).

| Who | When | Days | `reason` |
| --- | --- | --- | --- |
| The friend | did something | 3 | `invited` |
| The inviter | the friend did something | 7 | `friend` |
| The inviter | third friend who did something | 14 | `three` |
| The inviter | tenth friend who did something | 30 | `ten` |

"Did something" is an advert for sale with a photo, an application for a job of
somebody other than the inviter, or a public travel plan. It has to be seven days
old and still there, not withdrawn and not taken down by a moderator. Signing up
alone brings nothing to anybody.

## How it works

- The browser keeps the code for 30 days. The sign-up form also saves it with
  the account, because the e-mail may be confirmed on another device.
- After signing in the site calls `accept_invite`. It accepts accounts up to 14
  days old with a confirmed e-mail, one inviter each. Two members cannot have
  invited each other.
- `settle_invites` runs once a day in `cleanup-jobs.yml`. It counts friends,
  writes the rewards and tells the inviter; the friend finds theirs on `/me/invite`.
  At most three friends in 30 days count for one member. The others wait for
  their turn, their own three days do not.
- `use_promotion_credit` starts the promotion under the same conditions as a
  paid one. It works without Stripe.
- `promotion_credits` holds the rewards. Members read their own and write none.
  A reward is valid for a year.
- The badge on a profile counts friends who did something. Friends from before
  the rewards keep counting and brought no days.

## What it does not stop

One person with several e-mail addresses can still invite themselves, and has to
keep an advert, an application or a plan for a week with each of them. The limit of
three in 30 days and a reward without a money value keep the gain small. Such
rewards can be deleted from `promotion_credits`, which ends their promotions.

## Changing the rewards

The numbers of days are in `settle_invites`, and in the
texts of `public/locales/*/invite.json` and `translation.json` (`invite`).
Change them together. To stop giving rewards, remove the step "Count invited
friends" from the workflow and take `accept_invite` away from `authenticated`.
