-- Break the groups <-> group_members RLS recursion.
-- All helper functions use SECURITY DEFINER only for narrowly scoped checks,
-- pin search_path, and are not executable by PUBLIC/anon unless needed for the
-- public-group read path.

CREATE OR REPLACE FUNCTION public.is_group_member(p_group_id uuid)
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
  );
$function$;

CREATE OR REPLACE FUNCTION public.is_group_public(p_group_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.groups g
    WHERE g.id = p_group_id
      AND g.is_public IS TRUE
  );
$function$;

CREATE OR REPLACE FUNCTION public.can_manage_group_members(p_group_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.groups g
    WHERE g.id = p_group_id
      AND (
        g.owner_id = (SELECT auth.uid())
        OR public.is_group_admin(p_group_id)
      )
  );
$function$;

REVOKE ALL ON FUNCTION public.is_group_member(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_manage_group_members(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_group_member(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_manage_group_members(uuid) TO authenticated, service_role;

-- Anonymous users may check whether a group is public because public group
-- membership listings remain available to signed-out visitors.
REVOKE ALL ON FUNCTION public.is_group_public(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_group_public(uuid)
TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Members can view group membership" ON public.group_members;
CREATE POLICY "Members can view group membership"
ON public.group_members
FOR SELECT
TO anon, authenticated
USING (
  public.is_group_public(group_id)
  OR user_id = (SELECT auth.uid())
);

DROP POLICY IF EXISTS "Users can join public groups" ON public.group_members;
CREATE POLICY "Users can join public groups"
ON public.group_members
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND public.is_group_public(group_id)
);

DROP POLICY IF EXISTS "Owners and admins can manage members" ON public.group_members;
CREATE POLICY "Owners and admins can manage members"
ON public.group_members
FOR ALL
TO authenticated
USING (public.can_manage_group_members(group_id))
WITH CHECK (public.can_manage_group_members(group_id));

DROP POLICY IF EXISTS "Members can view their groups" ON public.groups;
CREATE POLICY "Members can view their groups"
ON public.groups
FOR SELECT
TO authenticated
USING (public.is_group_member(id));

DROP POLICY IF EXISTS "Owners and admins can update groups" ON public.groups;
CREATE POLICY "Owners and admins can update groups"
ON public.groups
FOR UPDATE
TO authenticated
USING (public.can_manage_group_members(id))
WITH CHECK (public.can_manage_group_members(id));
