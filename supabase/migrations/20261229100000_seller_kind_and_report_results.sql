-- A buyer sees whether a seller acts as a business, and who reported something
-- learns the decision.
--
-- seller_business is empty on adverts from before: nobody may be called a
-- private person without having said so. A new owner has not said it either.
--
-- Back: drop the two triggers, their functions and the column. The notifications
-- of the two new kinds go before the old list of kinds comes back.

alter table public.listings add column seller_business boolean;

comment on column public.listings.seller_business is
  'What the owner says: true a business, false a private person, null not said';

create function private.forget_seller_kind() returns trigger
language plpgsql set search_path to ''
as $$
begin
  new.seller_business := null;
  return new;
end;
$$;

revoke all on function private.forget_seller_kind() from public, anon, authenticated;

create trigger forget_seller_kind before update of owner_id on public.listings
for each row when (old.owner_id is distinct from new.owner_id)
execute function private.forget_seller_kind();

create function private.tell_reporter() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  perform public.notify_member(new.reporter_id, 'report:' || new.id,
    'report_' || new.status, '{}'::jsonb, '/contact');
  return null;
end;
$$;

revoke all on function private.tell_reporter() from public, anon, authenticated;

create trigger tell_reporter after update of status on public.reports
for each row when (new.reporter_id is not null
  and old.status is distinct from new.status
  and new.status in ('resolved', 'dismissed'))
execute function private.tell_reporter();

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter', 'counter_accepted',
    'offer_accepted', 'offer_rejected', 'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared', 'job_expiring',
    'job_closed', 'listing_match', 'ride_request', 'ride_accepted', 'ride_declined',
    'ride_cancelled', 'ride_withdrawn', 'review_pending', 'report_new', 'rental_request',
    'rental_changed', 'rental_approved', 'rental_declined', 'rental_cancelled', 'rental_expired',
    'rental_active', 'rental_returned', 'rental_completed', 'rental_starts', 'rental_ends',
    'rental_overdue', 'rental_match', 'job_match', 'ride_match', 'verification_new',
    'verification_done', 'answer_new', 'answer_accepted', 'content_hidden', 'content_restored',
    'content_released', 'photos_removed', 'account_blocked', 'account_unblocked', 'profile_cleaned',
    'admin_role', 'invite_reward', 'report_resolved',
    'report_dismissed'));
