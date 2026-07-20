-- GROWTH: unsubscribe support for the newsletter (required for bulk email —
-- CAN-SPAM / GDPR). Each subscriber gets a token used in the unsubscribe link;
-- unsubscribing sets unsubscribed_at (checked before any send).

alter table public.newsletter_subscribers
  add column if not exists unsubscribe_token uuid not null default gen_random_uuid(),
  add column if not exists unsubscribed_at timestamptz;

create unique index if not exists newsletter_unsubscribe_token_idx
  on public.newsletter_subscribers (unsubscribe_token);
