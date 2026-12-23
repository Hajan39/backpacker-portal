-- The export of one's own data also covers the additions of migrations 20 to 23.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'exported_at', now(),
    'profile', (select to_jsonb(u) from users u where u.id = me),
    'settings', (select to_jsonb(s) from user_settings s where s.user_id = me),
    'privacy_settings', (select to_jsonb(p) from privacy_settings p where p.user_id = me),
    'newsletter', (select jsonb_agg(to_jsonb(n) - 'unsubscribe_token')
                   from newsletter_subscribers n where n.user_id = me),
    'listings', (select jsonb_agg(to_jsonb(l) || jsonb_build_object(
        'sales', (select jsonb_agg(to_jsonb(x)) from listing_sales x where x.listing_id = l.id),
        'locations', (select jsonb_agg(to_jsonb(x)) from listing_locations x where x.listing_id = l.id),
        'vehicle', (select jsonb_agg(to_jsonb(x)) from listing_vehicle_details x where x.listing_id = l.id)))
      from listings l where l.owner_id = me),
    'offers_made', (select jsonb_agg(to_jsonb(o)) from listing_offers o where o.buyer_id = me),
    'handovers', (select jsonb_agg(case when t.buyer_id = me then to_jsonb(t)
                                        else to_jsonb(t) - 'buyer_email' end)
                  from listing_transfers t where me in (t.buyer_id, t.seller_id)),
    'jobs', (select jsonb_agg(to_jsonb(j)) from jobs j where j.author_id = me),
    'applications', (select jsonb_agg(to_jsonb(a)) from applications a where a.applicant_id = me),
    'messages_sent', (select jsonb_agg(to_jsonb(m) order by m.created_at)
                      from messages m where m.sender_id = me),
    'travel_plans', (select jsonb_agg(to_jsonb(p)) from travel_plans p where p.owner_id = me),
    'travel_logs', (select jsonb_agg(to_jsonb(g)) from travel_logs g where g.user_id = me),
    'reviews_written', (select jsonb_agg(to_jsonb(r)) from reviews r where r.reviewer_id = me),
    'reviews_received', (select jsonb_agg(to_jsonb(r)) from reviews r where r.reviewed_id = me),
    'favorites', (select jsonb_agg(to_jsonb(f)) from user_favorites f where f.user_id = me),
    'feedback', (select jsonb_agg(to_jsonb(f)) from feedback f where f.user_id = me),
    'feedback_comments', (select jsonb_agg(to_jsonb(c)) from feedback_comments c where c.user_id = me),
    'contact_messages', (select jsonb_agg(to_jsonb(c)) from contact_submissions c where c.user_id = me)
  ) || jsonb_build_object(
    'marketplace_alerts', (select jsonb_agg(to_jsonb(w)) from listing_watches w where w.owner_id = me),
    'stays', (select jsonb_agg(to_jsonb(s)) from member_stays s where s.member_id = me),
    'rides', (select jsonb_agg(to_jsonb(r)) from rides r where r.driver_id = me),
    'ride_requests', (select jsonb_agg(to_jsonb(q)) from ride_requests q where q.member_id = me),
    'employer_reviews', (select jsonb_agg(to_jsonb(r) || jsonb_build_object(
        'employer', (select e.name from employers e where e.id = r.employer_id)))
      from employer_reviews r where r.author_id = me)
  );
end;
$$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
