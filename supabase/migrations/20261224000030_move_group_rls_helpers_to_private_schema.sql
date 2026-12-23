-- Keep privileged RLS helper functions outside the exposed public API schema.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_group_admin(p_group_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.group_id = p_group_id
      AND gm.user_id = (SELECT auth.uid())
      AND gm.role = 'ADMIN'
  );
$function$;

CREATE OR REPLACE FUNCTION private.is_group_member(p_group_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.group_id = p_group_id
      AND gm.user_id = (SELECT auth.uid())
  );
$function$;

CREATE OR REPLACE FUNCTION private.is_group_public(p_group_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.groups g
    WHERE g.id = p_group_id
      AND g.is_public IS TRUE
  );
$function$;

CREATE OR REPLACE FUNCTION private.can_manage_group_members(p_group_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.groups g
    WHERE g.id = p_group_id
      AND (
        g.owner_id = (SELECT auth.uid())
        OR private.is_group_admin(p_group_id)
      )
  );
$function$;

REVOKE ALL ON FUNCTION private.is_group_admin(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.is_group_member(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.is_group_public(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.can_manage_group_members(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION private.is_group_admin(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_group_member(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_group_public(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.can_manage_group_members(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Members can view group membership" ON public.group_members;
CREATE POLICY "Members can view group membership"
ON public.group_members FOR SELECT TO anon, authenticated
USING (private.is_group_public(group_id) OR user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can join public groups" ON public.group_members;
CREATE POLICY "Users can join public groups"
ON public.group_members FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()) AND private.is_group_public(group_id));

DROP POLICY IF EXISTS "Owners and admins can manage members" ON public.group_members;
CREATE POLICY "Owners and admins can manage members"
ON public.group_members FOR ALL TO authenticated
USING (private.can_manage_group_members(group_id))
WITH CHECK (private.can_manage_group_members(group_id));

DROP POLICY IF EXISTS "Members can view their groups" ON public.groups;
CREATE POLICY "Members can view their groups"
ON public.groups FOR SELECT TO authenticated
USING (private.is_group_member(id));

DROP POLICY IF EXISTS "Owners and admins can update groups" ON public.groups;
CREATE POLICY "Owners and admins can update groups"
ON public.groups FOR UPDATE TO authenticated
USING (private.can_manage_group_members(id))
WITH CHECK (private.can_manage_group_members(id));

DROP FUNCTION IF EXISTS public.is_group_admin(uuid);
DROP FUNCTION IF EXISTS public.is_group_member(uuid);
DROP FUNCTION IF EXISTS public.is_group_public(uuid);
DROP FUNCTION IF EXISTS public.can_manage_group_members(uuid);
