-- What search engines need gets where administrators already look: the overview counts
-- what is urgent, and once a week they get a summary (docs/seo.md).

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
    'rental_overdue', 'rental_match', 'job_match', 'ride_match', 'stay_match', 'verification_new',
    'verification_done', 'answer_new', 'answer_accepted', 'content_hidden', 'content_restored',
    'content_released', 'photos_removed', 'account_blocked', 'account_unblocked', 'profile_cleaned',
    'admin_role', 'invite_reward', 'report_resolved',
    'report_dismissed',
    'post_waiting', 'content_approved', 'content_returned', 'seo_report'));

-- Findings worth doing first that nobody set aside, and sources that stopped working.
create function private.urgent_seo() returns table (what text)
language sql stable set search_path = ''
as $$
  select f.rule from public.seo_findings f
  where f.resolved_at is null and f.ignored_at is null and f.priority <= 1
  union all
  select r.source from (
    select distinct on (n.source) n.source, n.problem from public.seo_runs n
    order by n.source, n.started_at desc) r
  where r.problem is not null;
$$;
revoke all on function private.urgent_seo() from public, anon, authenticated;

-- As before, with what is urgent for search engines.
create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'waiting', jsonb_build_object(
      'reports', (select count(*) from public.reports where status in ('open', 'escalated')),
      'employer_checks', (select count(*) from public.employer_verifications where status = 'pending'),
      'employer_reviews', (select count(*) from public.employer_reviews where status = 'pending'),
      'posts', (select count(*) from private.waiting_posts()),
      'messages', (select count(*) from public.contact_submissions where status = 'pending'),
      'feedback', (select count(*) from public.feedback
                   where lower(status) in ('open', 'submitted')),
      'payments', (select count(*) from public.boost_orders where problem is not null),
      'seo', (select count(*) from private.urgent_seo())),
    'members', jsonb_build_object(
      'total', (select count(*) from public.users where deleted_at is null),
      'week', (select count(*) from public.users
               where deleted_at is null and created_at > now() - interval '7 days'),
      'active', (select count(*) from public.users
                 where deleted_at is null and last_login > now() - interval '30 days'),
      'blocked', (select count(*) from public.account_blocks
                  where until is null or until > now()),
      'admins', (select count(*) from public.users where role = 'ADMIN')),
    'newsletter', (select count(*) from public.newsletter_subscribers
                   where confirmed_at is not null and unsubscribed_at is null),
    'imported_jobs', (select count(*) from public.jobs
                      where source is not null and closed_at is null),
    'content', (select jsonb_object_agg(t, (
        select jsonb_build_object(
          'live', count(*) filter (where c.state = 'live'),
          'hidden', count(*) filter (where c.state = 'hidden'),
          'week', count(*) filter (where c.created_at > now() - interval '7 days'))
        from private.site_content(t) c))
      from unnest(private.content_types()) t)
  );
end;
$$;

-- Once a week, from a workflow. Returns how many administrators there are. Another run
-- within three days tells nobody again.
create function public.tell_admins_about_seo() returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  summary jsonb;
begin
  with good as (
    select distinct on (r.source) r.source, r.totals from public.seo_runs r
    -- Older numbers would pass for those of this week.
    where r.problem is null and r.started_at > now() - interval '9 days'
    order by r.source, r.started_at desc
  )
  select pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
    'total', (select count(*) from public.seo_findings f
              where f.resolved_at is null and f.ignored_at is null and f.priority <= 2),
    'urgent', (select count(*) from private.urgent_seo()),
    'fresh', (select count(*) from public.seo_findings f
              where f.resolved_at is null and f.ignored_at is null and f.priority <= 2
                and f.first_seen > now() - interval '7 days'),
    'clicks', (select g.totals #> '{now,clicks}' from good g where g.source = 'search'),
    'clicks_before', (select g.totals #> '{before,clicks}' from good g where g.source = 'search'),
    'sign_ups', (select g.totals #> '{now,sign_ups}' from good g where g.source = 'analytics'),
    'sign_ups_before', (select g.totals #> '{before,sign_ups}' from good g where g.source = 'analytics')
  )) into summary;
  perform public.notify_member(u.id, 'seo_report', 'seo_report', summary, '/admin/seo')
  from public.users u
  where u.role = 'ADMIN' and u.deleted_at is null and not exists (
    select 1 from public.member_notifications n
    where n.user_id = u.id and n.kind = 'seo_report' and n.created_at > now() - interval '3 days');
  return (select count(*) from public.users u where u.role = 'ADMIN' and u.deleted_at is null);
end;
$$;
revoke all on function public.tell_admins_about_seo() from public, anon, authenticated;
grant execute on function public.tell_admins_about_seo() to service_role;
