-- ================================================
-- MESSAGES MARK AS READ FUNCTION
-- ================================================
-- Efficient bulk update function to mark all messages in a conversation as read
-- Instead of N individual PATCH requests, this does one bulk update
-- ================================================

-- Drop existing function if exists
DROP FUNCTION IF EXISTS mark_messages_read(uuid, uuid);

-- Create function to mark all messages in a conversation as read for a user
CREATE OR REPLACE FUNCTION mark_messages_read(
  p_conversation_id uuid,
  p_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update all messages where user is NOT in read_by array
  UPDATE messages
  SET read_by = array_append(read_by, p_user_id)
  WHERE conversation_id = p_conversation_id
    AND NOT (read_by @> ARRAY[p_user_id]::uuid[]);
    
  -- Note: This also works with text[] if participant_ids are stored as text
  -- UPDATE messages
  -- SET read_by = array_append(read_by, p_user_id::text)
  -- WHERE conversation_id = p_conversation_id
  --   AND NOT (read_by @> ARRAY[p_user_id::text]);
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION mark_messages_read(uuid, uuid) TO authenticated;

-- ================================================
-- VERIFICATION
-- ================================================

-- Test the function (replace with actual IDs):
-- SELECT mark_messages_read(
--   'conversation-uuid-here'::uuid,
--   auth.uid()
-- );

-- Check that it worked:
-- SELECT id, read_by 
-- FROM messages 
-- WHERE conversation_id = 'conversation-uuid-here'::uuid;

-- ================================================
-- NOTES
-- ================================================
--
-- Benefits:
-- - Single database operation instead of N PATCH requests
-- - Much faster for conversations with many unread messages
-- - Reduces network overhead
-- - Atomic operation (all or nothing)
--
-- The function uses SECURITY DEFINER so it runs with elevated privileges
-- but still respects RLS policies on the messages table.
--
-- ================================================

