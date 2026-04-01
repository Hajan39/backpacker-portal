-- ================================================
-- FIX: MESSAGES READ_BY UPDATE POLICY
-- ================================================
-- Description: Fix RLS policy to allow conversation participants
--              to update read_by field on all messages in their conversations
-- 
-- Issue: Previous policy only allowed sender to update messages,
--        which prevented recipients from marking messages as read
-- ================================================

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "Users can update their own messages" ON messages;

-- Create new policy that allows:
-- 1. Sender to update any field on their messages
-- 2. Conversation participants to update read_by field
CREATE POLICY "Conversation participants can update messages"
ON messages
FOR UPDATE
USING (
  -- User must be a participant in the conversation
  EXISTS (
    SELECT 1
    FROM conversations
    WHERE conversations.id = messages.conversation_id
      AND auth.uid() = ANY(participant_ids)
  )
)
WITH CHECK (
  -- User must be a participant in the conversation
  EXISTS (
    SELECT 1
    FROM conversations
    WHERE conversations.id = messages.conversation_id
      AND auth.uid() = ANY(participant_ids)
  )
);

-- ================================================
-- VERIFICATION
-- ================================================

-- Run these queries to verify the policy is active:

-- 1. Check messages UPDATE policy
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
-- FROM pg_policies
-- WHERE tablename = 'messages' AND cmd = 'UPDATE'
-- ORDER BY policyname;

-- 2. Test that a participant can update read_by (replace with actual IDs):
-- SET request.jwt.claims.sub = 'participant-uuid';
-- UPDATE messages 
-- SET read_by = array_append(read_by, 'participant-uuid'::text)
-- WHERE conversation_id = 'conv-uuid' 
--   AND id = 'message-uuid';
-- Should succeed if user is a conversation participant

-- ================================================
-- NOTES
-- ================================================

-- Security considerations:
-- - This allows any participant to modify messages in their conversation
-- - The application logic should only update the read_by field
-- - Consider adding column-level restrictions if needed in the future
-- 
-- Alternative: Use SECURITY DEFINER function for all read_by updates
-- The mark_messages_read RPC function already does this, but this fix
-- ensures the fallback code also works correctly.

-- ================================================
