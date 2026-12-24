-- Prevent authenticated users from probing whether arbitrary users are admins.
CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT
    (SELECT auth.uid()) IS NOT NULL
    AND user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = (SELECT auth.uid())
        AND u.role = 'ADMIN'
    );
$function$;

-- A caller may mark only their own seller-side offer as read.
CREATE OR REPLACE FUNCTION public.mark_offer_read_by_seller(
  p_offer_id uuid,
  p_seller_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR p_seller_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Not authorized' USING errcode = '42501';
  END IF;

  UPDATE public.listing_offers
  SET read_by_seller = TRUE
  WHERE id = p_offer_id
    AND seller_id = auth.uid();
END;
$function$;

REVOKE ALL ON FUNCTION public.is_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.mark_offer_read_by_seller(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_offer_read_by_seller(uuid, uuid)
TO authenticated, service_role;
