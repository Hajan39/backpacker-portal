-- ================================================
-- FIX CONVERSATIONS RLS POLICIES
-- ================================================
-- Tento script opraví RLS policies pro conversations tabulku
-- aby umožnil autentizovaným uživatelům vytvářet a číst konverzace
--
-- DŮLEŽITÉ: Spusť tento script v Supabase SQL Editoru
-- ================================================

-- ================================================
-- 1. ENABLE RLS (pokud není enabled)
-- ================================================

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

-- ================================================
-- 2. DROP ALL EXISTING POLICIES
-- ================================================

DROP POLICY IF EXISTS "Users can view their own conversations" ON conversations;
DROP POLICY IF EXISTS "Users can view their conversations" ON conversations;
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;
DROP POLICY IF EXISTS "Participants can update conversations" ON conversations;
DROP POLICY IF EXISTS "Users can update their conversations" ON conversations;
DROP POLICY IF EXISTS "Participants can delete conversations" ON conversations;

-- ================================================
-- 3. CREATE SIMPLE, WORKING POLICIES
-- ================================================

-- Policy: Users can view conversations they participate in
CREATE POLICY "Users can view their conversations"
ON conversations
FOR SELECT
USING (
  -- Zkontroluj jestli current user je v participant_ids
  -- Funguje s text[] i uuid[] díky implicitní konverzi
  auth.uid()::text = ANY(participant_ids)
);

-- Policy: Authenticated users can create conversations
CREATE POLICY "Users can create conversations"
ON conversations
FOR INSERT
WITH CHECK (
  -- User musí být přihlášený A musí být v participant_ids
  auth.uid() IS NOT NULL
  AND auth.uid()::text = ANY(participant_ids)
);

-- Policy: Participants can update conversation metadata
CREATE POLICY "Users can update their conversations"
ON conversations
FOR UPDATE
USING (
  auth.uid()::text = ANY(participant_ids)
)
WITH CHECK (
  auth.uid()::text = ANY(participant_ids)
);

-- ================================================
-- 4. VERIFY POLICIES WERE CREATED
-- ================================================

DO $$
DECLARE
  policy_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO policy_count
  FROM pg_policies
  WHERE tablename = 'conversations'
    AND schemaname = 'public';
  
  RAISE NOTICE '✓ Počet policies na conversations: %', policy_count;
  
  IF policy_count < 3 THEN
    RAISE WARNING '⚠ Očekáváno alespoň 3 policies, nalezeno %', policy_count;
  ELSE
    RAISE NOTICE '✓ RLS policies byly úspěšně vytvořeny!';
  END IF;
END $$;

-- ================================================
-- 5. LIST ALL POLICIES (pro verifikaci)
-- ================================================

SELECT 
  policyname AS "Policy Name",
  cmd AS "Command",
  CASE 
    WHEN permissive = 'PERMISSIVE' THEN '✓ Permissive'
    ELSE '✗ Restrictive'
  END AS "Type"
FROM pg_policies
WHERE tablename = 'conversations'
  AND schemaname = 'public'
ORDER BY cmd, policyname;

-- ================================================
-- 6. TEST RLS (optional - uncomment to test)
-- ================================================

-- Test vytvoření konverzace:
-- INSERT INTO conversations (type, participant_ids, last_message, last_message_at)
-- VALUES ('USER', ARRAY[auth.uid()]::text[], '', NOW())
-- RETURNING id, type, participant_ids;

-- Pokud vrátí UUID, tak to funguje! ✓

-- ================================================
-- TROUBLESHOOTING
-- ================================================
-- 
-- Pokud stále nefunguje:
-- 1. Zkontroluj že jsi přihlášený (auth.uid() není NULL)
-- 2. Zkontroluj typ participant_ids:
--    SELECT pg_typeof(participant_ids) FROM conversations LIMIT 1;
-- 3. Zkontroluj jestli RLS je enabled:
--    SELECT tablename, rowsecurity FROM pg_tables WHERE tablename = 'conversations';
-- 4. Zkontroluj console v browseru pro error messages
-- 
-- ================================================

