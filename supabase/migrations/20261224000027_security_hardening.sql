-- Security hardening based on the production Supabase audit.
-- These changes have already been applied to the production database and verified.
-- This migration keeps the repository's migration history aligned with production.

-- Restrict internal privileged helpers.
REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, service_role;
ALTER FUNCTION public.is_admin(uuid) SET search_path = '';

REVOKE EXECUTE ON FUNCTION public.get_referral_count(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_referral_count(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_referral_count(uid uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR uid IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Not authorized' USING errcode = '42501';
  END IF;

  RETURN (
    SELECT count(*)::int
    FROM public.referrals
    WHERE referrer_id = auth.uid()
  );
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
ALTER FUNCTION public.handle_new_user() SET search_path = '';

-- Remove direct Data API access to backend-only tables.
REVOKE ALL ON TABLE public.geocode_cache FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.newsletter_subscribers FROM PUBLIC, anon, authenticated;

-- Pin search_path for public SECURITY DEFINER functions.
ALTER FUNCTION public.approved_employer_reviews() SET search_path = '';
ALTER FUNCTION public.approved_employers() SET search_path = '';
ALTER FUNCTION public.employer_for_job(text, text, text) SET search_path = '';
ALTER FUNCTION public.get_user_profile(uuid) SET search_path = '';
ALTER FUNCTION public.get_user_rating(uuid) SET search_path = '';
ALTER FUNCTION public.subscribe_newsletter(text, text, jsonb) SET search_path = '';

-- Pin search_path for trigger functions.
ALTER FUNCTION public.handle_updated_at() SET search_path = '';
ALTER FUNCTION public.update_contact_submissions_updated_at() SET search_path = '';
ALTER FUNCTION public.update_feedback_comments_updated_at() SET search_path = '';
ALTER FUNCTION public.update_imported_jobs_updated_at() SET search_path = '';
ALTER FUNCTION public.update_listing_offers_updated_at() SET search_path = '';
ALTER FUNCTION public.update_updated_at_column() SET search_path = '';
ALTER FUNCTION public.update_user_settings_updated_at() SET search_path = '';

CREATE OR REPLACE FUNCTION public.validate_conversation_topic_ref()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  IF NEW.topic_ref_type IS NULL OR NEW.topic_ref_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.topic_ref_type = 'JOB' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.jobs WHERE id = NEW.topic_ref_id
    ) THEN
      RAISE EXCEPTION 'Invalid job reference: job with id % does not exist', NEW.topic_ref_id;
    END IF;
  END IF;

  IF NEW.topic_ref_type = 'LISTING' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.listings WHERE id = NEW.topic_ref_id
    ) THEN
      RAISE EXCEPTION 'Invalid listing reference: listing with id % does not exist', NEW.topic_ref_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- Prevent users from marking messages as read on behalf of another account
-- or in conversations they do not participate in.
CREATE OR REPLACE FUNCTION public.mark_messages_read(
  p_conversation_id text,
  p_user_id text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id text := auth.uid()::text;
  v_conversation_id uuid;
BEGIN
  IF v_user_id IS NULL OR p_user_id IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'Not authorized' USING errcode = '42501';
  END IF;

  BEGIN
    v_conversation_id := p_conversation_id::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    RAISE EXCEPTION 'Invalid conversation' USING errcode = '22023';
  END;

  IF NOT EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.id = v_conversation_id
      AND v_user_id = ANY(c.participant_ids)
  ) THEN
    RAISE EXCEPTION 'You are not part of this conversation' USING errcode = '42501';
  END IF;

  UPDATE public.messages m
  SET read_by = array_append(coalesce(m.read_by, ARRAY[]::text[]), v_user_id)
  WHERE m.conversation_id = v_conversation_id
    AND NOT (v_user_id = ANY(coalesce(m.read_by, ARRAY[]::text[])));

  UPDATE public.conversations c
  SET unread_by = array_remove(c.unread_by, v_user_id)
  WHERE c.id = v_conversation_id
    AND v_user_id = ANY(coalesce(c.unread_by, ARRAY[]::text[]));
END;
$function$;

-- Prevent users from marking another buyer's offer as read.
CREATE OR REPLACE FUNCTION public.mark_offer_read_by_buyer(
  p_offer_id uuid,
  p_buyer_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR p_buyer_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Not authorized' USING errcode = '42501';
  END IF;

  UPDATE public.listing_offers
  SET read_by_buyer = TRUE
  WHERE id = p_offer_id
    AND buyer_id = auth.uid();
END;
$function$;

-- A permissive listing upload policy previously bypassed the owner-folder
-- restriction in the separate owner-scoped policy.
ALTER POLICY "Authenticated users can upload listing images"
ON storage.objects
TO authenticated
WITH CHECK (
  bucket_id = 'listings'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

-- RLS expressions evaluate auth.uid() once per statement rather than per row.
DO $$
DECLARE
  p record;
  stmt text;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        coalesce(qual, '') LIKE '%auth.uid()%'
        OR coalesce(with_check, '') LIKE '%auth.uid()%'
      )
  LOOP
    stmt := format(
      'ALTER POLICY %I ON %I.%I',
      p.policyname, p.schemaname, p.tablename
    );

    IF p.qual IS NOT NULL THEN
      stmt := stmt || format(
        ' USING (%s)',
        replace(p.qual, 'auth.uid()', '(select auth.uid())')
      );
    END IF;

    IF p.with_check IS NOT NULL THEN
      stmt := stmt || format(
        ' WITH CHECK (%s)',
        replace(p.with_check, 'auth.uid()', '(select auth.uid())')
      );
    END IF;

    EXECUTE stmt;
  END LOOP;
END;
$$;

-- Service-role access is expressed through the policy role, not auth.role().
ALTER POLICY "Service role can do anything"
ON public.users
TO service_role
USING (true)
WITH CHECK (true);
