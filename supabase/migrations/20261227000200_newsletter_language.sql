-- The language of a subscriber without an account, for the weekly digest. It is
-- set when they confirm the address. Members have theirs in member_contact.
-- Changes no existing rows: nobody told us their language, they stay in English.
-- Going back: drop the column.
alter table public.newsletter_subscribers
  add column language text
    constraint newsletter_subscribers_language_check check (language ~ '^[a-z]{2}$');
