-- ================================================
-- COMPLETE MESSAGING REALTIME CHECK & FIX
-- ================================================
-- Tento script zkontroluje a opraví vše potřebné pro messaging realtime
-- Spusť v Supabase SQL Editor
-- ================================================

-- ================================================
-- 1. CHECK REALTIME STATUS
-- ================================================

SELECT '========== REALTIME STATUS ==========' as step;

SELECT 
  tablename,
  CASE 
    WHEN tablename IN (
      SELECT tablename FROM pg_publication_tables WHERE pubname = 'supabase_realtime'
    )
    THEN '✓ ENABLED'
    ELSE '✗ DISABLED (needs fix)'
  END as realtime_status
FROM pg_tables
WHERE tablename IN ('conversations', 'messages')
  AND schemaname = 'public';

-- ================================================
-- 2. CHECK RLS POLICIES
-- ================================================

SELECT '========== RLS POLICIES ==========' as step;

SELECT 
  tablename,
  policyname,
  cmd,
  permissive
FROM pg_policies
WHERE tablename = 'conversations'
ORDER BY cmd, policyname;

-- ================================================
-- 3. CHECK CONVERSATIONS DATA
-- ================================================

SELECT '========== RECENT CONVERSATIONS ==========' as step;

SELECT 
  id,
  type,
  participant_ids,
  array_length(participant_ids, 1) as participant_count,
  last_message,
  last_message_sender_id,
  last_message_at,
  created_at
FROM conversations
ORDER BY created_at DESC
LIMIT 5;

-- ================================================
-- 4. CHECK IF PARTICIPANT_IDS TYPE IS CORRECT
-- ================================================

SELECT '========== PARTICIPANT_IDS TYPE ==========' as step;

SELECT 
  table_name,
  column_name,
  data_type,
  udt_name
FROM information_schema.columns
WHERE table_name = 'conversations'
  AND column_name = 'participant_ids';

-- ================================================
-- 5. FIX: ENABLE REALTIME (if not enabled)
-- ================================================

SELECT '========== ENABLING REALTIME ==========' as step;

-- Try to add tables (will error if already added, that's OK)
DO $$
BEGIN
  -- Enable for conversations
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
    RAISE NOTICE '✓ Added conversations to realtime';
  EXCEPTION
    WHEN duplicate_object THEN
      RAISE NOTICE '✓ Conversations already in realtime';
  END;
  
  -- Enable for messages
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE messages;
    RAISE NOTICE '✓ Added messages to realtime';
  EXCEPTION
    WHEN duplicate_object THEN
      RAISE NOTICE '✓ Messages already in realtime';
  END;
END $$;

-- ================================================
-- 6. FIX: RLS POLICIES
-- ================================================

SELECT '========== FIXING RLS POLICIES ==========' as step;

DO $$
BEGIN
  -- Drop old policies
  DROP POLICY IF EXISTS "Users can view their conversations" ON conversations;
  DROP POLICY IF EXISTS "Users can create conversations" ON conversations;
  DROP POLICY IF EXISTS "Users can update their conversations" ON conversations;

  -- Enable RLS
  ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

  -- Create new policies with proper UUID casting
  CREATE POLICY "Users can view their conversations"
  ON conversations
  FOR SELECT
  USING (
    auth.uid()::text = ANY(participant_ids)
  );

  CREATE POLICY "Users can create conversations"
  ON conversations
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND auth.uid()::text = ANY(participant_ids)
  );

  CREATE POLICY "Users can update their conversations"
  ON conversations
  FOR UPDATE
  USING (
    auth.uid()::text = ANY(participant_ids)
  )
  WITH CHECK (
    auth.uid()::text = ANY(participant_ids)
  );

  RAISE NOTICE '✓ RLS policies recreated';
END $$;

-- ================================================
-- 7. VERIFY FINAL STATE
-- ================================================

SELECT '========== FINAL VERIFICATION ==========' as step;

-- Verify realtime
SELECT 
  'Realtime' as component,
  COUNT(*) as tables_enabled
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
  AND tablename IN ('conversations', 'messages');
-- Should return: tables_enabled = 2

-- Verify RLS
SELECT 
  'RLS Policies' as component,
  COUNT(*) as policies_count
FROM pg_policies
WHERE tablename = 'conversations';
-- Should return: policies_count = 3 (SELECT, INSERT, UPDATE)

-- ================================================
-- 8. SUMMARY
-- ================================================

SELECT '========== SUMMARY ==========' as step;

DO $$
DECLARE
  realtime_count INTEGER;
  policy_count INTEGER;
  conv_count INTEGER;
BEGIN
  -- Check realtime
  SELECT COUNT(*) INTO realtime_count
  FROM pg_publication_tables
  WHERE pubname = 'supabase_realtime'
    AND tablename IN ('conversations', 'messages');
  
  -- Check policies
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE tablename = 'conversations';
  
  -- Check conversations
  SELECT COUNT(*) INTO conv_count
  FROM conversations;
  
  RAISE NOTICE '==========================================';
  RAISE NOTICE 'FINAL STATUS:';
  RAISE NOTICE '==========================================';
  
  IF realtime_count = 2 THEN
    RAISE NOTICE '✓ Realtime: ENABLED for conversations and messages';
  ELSE
    RAISE WARNING '✗ Realtime: Only % tables enabled (expected 2)', realtime_count;
  END IF;
  
  IF policy_count >= 3 THEN
    RAISE NOTICE '✓ RLS Policies: % policies active', policy_count;
  ELSE
    RAISE WARNING '✗ RLS Policies: Only % policies (expected 3+)', policy_count;
  END IF;
  
  RAISE NOTICE '• Total conversations: %', conv_count;
  RAISE NOTICE '==========================================';
  
  IF realtime_count = 2 AND policy_count >= 3 THEN
    RAISE NOTICE '✓✓✓ ALL CHECKS PASSED - Messaging should work! ✓✓✓';
  ELSE
    RAISE WARNING '⚠ Some checks failed - review output above';
  END IF;
  
  RAISE NOTICE '==========================================';
END $$;

-- ================================================
-- DONE
-- ================================================
-- Po spuštění tohoto scriptu:
-- 1. Refresh aplikaci (Ctrl+F5) na obou účtech
-- 2. Otevři console (F12) na obou účtech
-- 3. Pošli zprávu z jednoho účtu
-- 4. Zkontroluj console na druhém účtu - měl bys vidět realtime update
-- ================================================

