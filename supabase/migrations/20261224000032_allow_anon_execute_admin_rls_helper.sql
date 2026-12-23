-- RLS policies intentionally call is_admin(auth.uid()) for PUBLIC roles.
-- The function only returns true when its argument is the caller's own auth.uid(),
-- so allowing anon to execute it does not permit probing another account.
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO anon;
