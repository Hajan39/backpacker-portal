-- ================================================
-- CHECK AND ENABLE SUPABASE REALTIME
-- ================================================
-- Tento script zkontroluje a zapne Realtime pro conversations tabulku
--
-- DŮLEŽITÉ: Spusť tento script v Supabase SQL Editoru
-- ================================================

-- ================================================
-- 1. CHECK IF REALTIME IS ENABLED FOR CONVERSATIONS
-- ================================================

-- Zkontroluj realtime nastavení pro conversations table
SELECT 
  schemaname,
  tablename,
  CASE 
    WHEN tablename IN (
      SELECT tablename 
      FROM pg_publication_tables 
      WHERE pubname = 'supabase_realtime'
    )
    THEN '✓ Realtime ENABLED'
    ELSE '✗ Realtime DISABLED'
  END as realtime_status
FROM pg_tables
WHERE tablename = 'conversations'
  AND schemaname = 'public';

-- ================================================
-- 2. ENABLE REALTIME FOR CONVERSATIONS (if needed)
-- ================================================

-- Zapni realtime pro conversations tabulku
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;

-- Ověř že bylo zapnuto
DO $$
DECLARE
  is_enabled BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 
    FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
      AND tablename = 'conversations'
  ) INTO is_enabled;
  
  IF is_enabled THEN
    RAISE NOTICE '✓ Realtime is ENABLED for conversations table';
  ELSE
    RAISE WARNING '✗ Realtime is still DISABLED for conversations table';
  END IF;
END $$;

-- ================================================
-- 3. CHECK REALTIME FOR MESSAGES TABLE
-- ================================================

-- Zkontroluj realtime nastavení pro messages table
SELECT 
  schemaname,
  tablename,
  CASE 
    WHEN tablename IN (
      SELECT tablename 
      FROM pg_publication_tables 
      WHERE pubname = 'supabase_realtime'
    )
    THEN '✓ Realtime ENABLED'
    ELSE '✗ Realtime DISABLED'
  END as realtime_status
FROM pg_tables
WHERE tablename = 'messages'
  AND schemaname = 'public';

-- ================================================
-- 4. ENABLE REALTIME FOR MESSAGES (if needed)
-- ================================================

-- Zapni realtime pro messages tabulku
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- Ověř že bylo zapnuto
DO $$
DECLARE
  is_enabled BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 
    FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
      AND tablename = 'messages'
  ) INTO is_enabled;
  
  IF is_enabled THEN
    RAISE NOTICE '✓ Realtime is ENABLED for messages table';
  ELSE
    RAISE WARNING '✗ Realtime is still DISABLED for messages table';
  END IF;
END $$;

-- ================================================
-- 5. LIST ALL TABLES WITH REALTIME ENABLED
-- ================================================

SELECT 
  schemaname,
  tablename,
  '✓ Realtime ENABLED' as status
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
  AND schemaname = 'public'
ORDER BY tablename;

-- ================================================
-- POZNÁMKY
-- ================================================
--
-- Realtime v Supabase funguje přes PostgreSQL publikace.
-- Tabulka musí být přidána do publikace 'supabase_realtime'.
--
-- Pokud vidíš error "publication already contains relation":
-- - To je OK, znamená to že realtime už je zapnutý
--
-- Pokud realtime stále nefunguje:
-- 1. Zkontroluj Supabase Dashboard → Database → Replication
-- 2. Ujisti se že 'supabase_realtime' publikace existuje
-- 3. Zkontroluj že conversations a messages mají replication zapnutou
-- 4. Refresh aplikaci po změnách
--
-- ================================================

