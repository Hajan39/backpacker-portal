-- Shows people less about each other. The seller got the e-mail address of the buyer,
-- an employer could read an application after it was taken back, administrators could
-- read and change every application, guests could read who voted for which idea, and a
-- downloaded copy of the data said who wrote a review.

-- Nothing needs the address: both sides write to each other in the messages. It was
-- only a copy, so clearing it loses nothing.
do $$
declare
  body text := pg_get_functiondef('public.guard_listing_transfers_write()'::regprocedure);
  filled text := $q$    new.buyer_email := coalesce(
      (select u.email from public.users u where u.id = offer.buyer_id),
      ''
    );$q$;
begin
  if position(filled in body) = 0 then
    raise exception 'guard_listing_transfers_write changed, look at it again';
  end if;
  execute replace(body, filled, $q$    new.buyer_email := '';$q$);
end;
$$;
update public.listing_transfers set buyer_email = '' where buyer_email <> '';

drop policy "Job owners can view applications for their jobs" on public.applications;
create policy "Job owners can view applications for their jobs" on public.applications
  for select to authenticated
  using (status <> 'WITHDRAWN' and exists (
    select 1 from public.jobs j
    where j.id = applications.job_id and j.author_id = (select auth.uid())));
-- Nothing in the administration uses it. A reported message has its own copy.
drop policy "Admins can manage all applications" on public.applications;

-- A guest gets the numbers of votes, not the voters.
revoke all on public.feedback_votes from anon;
grant select (id, feedback_id, vote_type) on public.feedback_votes to anon;

create function private.export_rest(me uuid) returns jsonb
  language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    -- Who wrote it stays hidden, as it is on the site.
    'reviews_received', (select jsonb_agg(to_jsonb(r) - 'reviewer_id')
      from public.reviews r where r.reviewed_id = me),
    'consents', (select jsonb_agg(to_jsonb(c)) from public.gdpr_consents c where c.user_id = me),
    'contact_settings', (select to_jsonb(c) - 'unsubscribe_token'
      from public.member_contact c where c.user_id = me),
    'notifications', (select jsonb_agg(to_jsonb(n) - 'attempts' order by n.created_at)
      from public.member_notifications n where n.user_id = me),
    'browsers_with_notifications', (select jsonb_agg(p.created_at)
      from public.push_subscriptions p where p.user_id = me),
    'feedback_votes', (select jsonb_agg(to_jsonb(v)) from public.feedback_votes v where v.user_id = me),
    'story_reactions', (select jsonb_agg(to_jsonb(x)) from public.travel_log_reactions x where x.user_id = me),
    'earlier_versions', (select jsonb_agg(to_jsonb(v)) from public.question_revisions v where v.author_id = me),
    'files', (select jsonb_agg(o.bucket_id || '/' || o.name order by o.bucket_id, o.name)
      from storage.objects o
      where o.bucket_id in ('profiles', 'listings', 'stays')
        and (split_part(o.name, '/', 1) = me::text or o.owner_id = me::text))
  );
$$;
revoke all on function private.export_rest(uuid) from public, anon, authenticated;

do $$
declare
  body text := pg_get_functiondef('public.export_my_data()'::regprocedure);
  more text := 'private.export_more((select auth.uid()))';
begin
  if position(more in body) = 0 then
    raise exception 'export_my_data changed, look at it again';
  end if;
  execute replace(body, more, more || E'\n    || private.export_rest((select auth.uid()))');
end;
$$;
