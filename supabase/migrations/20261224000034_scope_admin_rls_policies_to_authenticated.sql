-- These admin-only policies do not need to run for anonymous visitors.
-- Restrict them to authenticated sessions so anon never needs EXECUTE on is_admin.
ALTER POLICY "Admins can manage all applications"
  ON public.applications TO authenticated;
ALTER POLICY "Admins can update feedback"
  ON public.feedback TO authenticated;
ALTER POLICY "Admins can view all feedback"
  ON public.feedback TO authenticated;
ALTER POLICY "Admins can manage reviews"
  ON public.reviews TO authenticated;
ALTER POLICY "Admins can manage all travel logs"
  ON public.travel_logs TO authenticated;
ALTER POLICY "Admins can update all profiles"
  ON public.users TO authenticated;
ALTER POLICY "Admins can view all profiles"
  ON public.users TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM anon;
