-- The feedback page lists ideas for members to vote on, but members could only
-- read their own. Signed-in members may now read the others too, except:
-- * security reports, which stay between the author and the administrators;
-- * anything sent before this change, whose authors were not told that others
--   would see it. The form says so now.
drop policy if exists "feedback_select_members" on public.feedback;
create policy "feedback_select_members" on public.feedback
  for select to authenticated
  using (
    created_at >= timestamptz '2026-12-23 12:00:00+00'
    and lower(coalesce(category, '')) <> 'security'
  );
