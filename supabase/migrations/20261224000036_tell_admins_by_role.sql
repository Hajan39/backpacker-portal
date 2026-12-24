-- is_admin() now answers only about the caller, so asking it about every member
-- found nobody and admins were no longer told that a review waits. Read the
-- role itself: the function runs as its owner and returns nothing to the caller.
create or replace function public.tell_admins_about_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_member(u.id, 'employer_reviews', 'review_pending',
    '{}'::jsonb, '/admin/employer-reviews')
  from public.users u
  where u.role = 'ADMIN' and u.deleted_at is null;
  return null;
exception when others then
  raise warning 'tell_admins_about_review: %', sqlerrm;
  return null;
end;
$$;
revoke all on function public.tell_admins_about_review() from public, anon, authenticated;
