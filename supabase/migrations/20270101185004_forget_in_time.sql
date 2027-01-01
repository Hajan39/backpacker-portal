-- Keeps what the privacy policy promises: messages from the contact page go after
-- three years, reports a year after the decision, and after unsubscribing only the
-- address stays. Until now a report went only when another one came, and nothing
-- deleted the rest. The daily job calls run_admin_schedule already.

-- The name of a member in the history of somebody else's plan goes with the account.
create function private.forget_member_name() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  update public.travel_plan_changes c set subject = null
  where c.action like 'member\_%'
    and ((c.actor_id = old.id and c.action in ('member_joined', 'member_left'))
      or c.subject = left(coalesce(old.display_name, old.name), 200));
  return old;
end;
$$;
revoke all on function private.forget_member_name() from public, anon, authenticated;
create trigger forget_member_name before delete on public.users
  for each row execute function private.forget_member_name();

create function private.forget_in_time() returns void
  language plpgsql security definer set search_path = '' as $$
begin
  delete from public.contact_submissions where created_at < now() - interval '3 years';
  delete from public.reports
  where status in ('resolved', 'dismissed') and updated_at < now() - interval '1 year';

  update public.newsletter_subscribers
  set filters = null, source = null, language = null, user_id = null,
      last_alert_sent_at = null, confirm_sent_at = null
  where unsubscribed_at is not null
    and num_nonnulls(filters, source, language, user_id, last_alert_sent_at, confirm_sent_at) > 0;
  -- Nobody confirmed these addresses, so nothing may ever be sent there.
  delete from public.newsletter_subscribers
  where confirmed_at is null and unsubscribed_at is null
    and coalesce(confirm_sent_at, created_at) < now() - interval '30 days';

  -- Adverts their owners deleted. What was sold or lent is somebody else's record too.
  delete from public.listings l
  where l.status = 'deleted' and l.updated_at < now() - interval '30 days'
    and not exists (select 1 from public.listing_transfers t where t.listing_id = l.id)
    and not exists (select 1 from public.rentals r where r.listing_id = l.id)
    and not exists (select 1 from public.reports r where r.target_id = l.id);
end;
$$;
revoke all on function private.forget_in_time() from public, anon, authenticated;

create or replace function public.run_admin_schedule()
 returns integer
 language plpgsql
 security definer
 set search_path = ''
as $function$
declare
  member uuid;
  done integer := 0;
begin
  for member in select b.user_id from public.account_blocks b
                where b.until <= now() order by b.user_id for update skip locked
  loop
    perform private.lift_block(null, member, null);
    done := done + 1;
  end loop;
  delete from private.kept_blocks where until <= now();
  delete from public.admin_log where created_at < now() - interval '3 years';
  perform private.forget_in_time();
  return done;
end;
$function$;

