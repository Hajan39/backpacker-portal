-- ================================================
-- ADD USER CONVERSATION TYPE SUPPORT
-- ================================================
-- Adds USER type to conversations type constraint
-- Allows direct user-to-user messaging
-- ================================================

-- 1. Drop existing type constraint (if exists)
ALTER TABLE conversations
DROP CONSTRAINT IF EXISTS conversations_type_check;

-- 2. Add new type constraint with USER support
ALTER TABLE conversations
ADD CONSTRAINT conversations_type_check
CHECK (type IN ('USER', 'JOB', 'LISTING'));

-- 3. Ensure USER conversations don't require topic
ALTER TABLE conversations
DROP CONSTRAINT IF EXISTS conversations_user_no_topic_check;

ALTER TABLE conversations
ADD CONSTRAINT conversations_user_no_topic_check
CHECK (
  type != 'USER'
  OR (topic_ref_type IS NULL AND topic_ref_id IS NULL)
);

-- 4. Ensure JOB/LISTING conversations require topic
ALTER TABLE conversations
DROP CONSTRAINT IF EXISTS conversations_topic_required_check;

ALTER TABLE conversations
ADD CONSTRAINT conversations_topic_required_check
CHECK (
  type = 'USER'
  OR (topic_ref_type IS NOT NULL AND topic_ref_id IS NOT NULL)
);

-- 5. Verify constraints are active
SELECT
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'conversations'::regclass
  AND contype = 'c'
  AND conname LIKE '%type%'
ORDER BY conname;

-- 6. Test USER conversation creation (optional - uncomment to test)
-- DO $$
-- BEGIN
--   INSERT INTO conversations (type, participant_ids, last_message, last_message_at)
--   VALUES ('USER', ARRAY[auth.uid(), 'test-user-id']::text[], '', NOW())
--   ON CONFLICT DO NOTHING;
--   
--   RAISE NOTICE 'USER conversation type test: SUCCESS ✓';
-- EXCEPTION WHEN OTHERS THEN
--   RAISE NOTICE 'USER conversation type test: FAILED - %', SQLERRM;
-- END $$;

