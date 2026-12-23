-- Fix group membership authorization.
-- The previous policy compared gm.group_id to itself, allowing any group admin
-- to satisfy the admin branch for every group. The recursive table lookup also
-- risked RLS recursion. This helper bypasses RLS only for this scoped membership
-- check and is callable only by authenticated users.

CREATE OR REPLACE FUNCTION public.is_group_admin(p_group_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.group_members gm
    WHERE gm.group_id = p_group_id
      AND gm.user_id = (SELECT auth.uid())
      AND gm.role = 'ADMIN'
  );
$function$;

REVOKE ALL ON FUNCTION public.is_group_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_group_admin(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Owners and admins can manage members"
ON public.group_members;

CREATE POLICY "Owners and admins can manage members"
ON public.group_members
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.groups g
    WHERE g.id = group_members.group_id
      AND (
        g.owner_id = (SELECT auth.uid())
        OR public.is_group_admin(group_members.group_id)
      )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.groups g
    WHERE g.id = group_members.group_id
      AND (
        g.owner_id = (SELECT auth.uid())
        OR public.is_group_admin(group_members.group_id)
      )
  )
);

-- Preserve the intentionally public aggregate-rating endpoint without relying
-- on PostgreSQL's implicit PUBLIC execute grant.
REVOKE EXECUTE ON FUNCTION public.get_user_rating(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_rating(uuid)
TO anon, authenticated, service_role;
