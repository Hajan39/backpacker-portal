-- ================================================
-- MESSAGING RLS POLICIES
-- ================================================
-- Description: Row Level Security policies for conversations and messages tables
-- Author: AI Assistant
-- Date: 2025-11-24
-- 
-- Purpose:
--   - Ensure users can only view/modify conversations they participate in
--   - Protect message privacy between conversation participants
--   - Allow authenticated users to create new conversations
--   - Prevent unauthorized access to private messages
--
-- Tables Modified:
--   - conversations
--   - messages
--
-- ================================================

-- ================================================
-- ENABLE ROW LEVEL SECURITY
-- ================================================

-- Enable RLS on conversations table
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

-- Enable RLS on messages table
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- ================================================
-- DROP EXISTING POLICIES (if any)
-- ================================================

-- Drop existing conversations policies
DROP POLICY IF EXISTS "Users can view their own conversations" ON conversations;
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON conversations;
DROP POLICY IF EXISTS "Participants can update conversations" ON conversations;
DROP POLICY IF EXISTS "Participants can delete conversations" ON conversations;

-- Drop existing messages policies
DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages;
DROP POLICY IF EXISTS "Participants can send messages" ON messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON messages;
DROP POLICY IF EXISTS "Conversation participants can update messages" ON messages;
DROP POLICY IF EXISTS "Users can delete their own messages" ON messages;

-- ================================================
-- CONVERSATIONS TABLE POLICIES
-- ================================================

-- Policy: Users can view conversations they participate in
-- Allows SELECT if current user is in participant_ids array
CREATE POLICY "Users can view their own conversations"
ON conversations
FOR SELECT
USING (
  participant_ids @> ARRAY[auth.uid()::text]
);

-- Policy: Authenticated users can create conversations
-- Ensures creator is included in participant_ids
CREATE POLICY "Authenticated users can create conversations"
ON conversations
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND participant_ids @> ARRAY[auth.uid()::text]
);

-- Policy: Participants can update conversation metadata
-- Allows updating last_message, unread_by, etc.
CREATE POLICY "Participants can update conversations"
ON conversations
FOR UPDATE
USING (
  participant_ids @> ARRAY[auth.uid()::text]
)
WITH CHECK (
  participant_ids @> ARRAY[auth.uid()::text]
);

-- Policy: Participants can delete conversations (soft delete)
-- Optional: Only enable if you implement conversation deletion
CREATE POLICY "Participants can delete conversations"
ON conversations
FOR DELETE
USING (
  participant_ids @> ARRAY[auth.uid()::text]
);

-- ================================================
-- MESSAGES TABLE POLICIES
-- ================================================

-- Policy: Users can view messages in their conversations
-- Uses subquery to check conversation participation
CREATE POLICY "Users can view messages in their conversations"
ON messages
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM conversations
    WHERE conversations.id = messages.conversation_id
      AND participant_ids @> ARRAY[auth.uid()::text]
  )
);

-- Policy: Conversation participants can send messages
-- Ensures sender is a participant and sender_id matches auth.uid()
CREATE POLICY "Participants can send messages"
ON messages
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND sender_id::text = auth.uid()::text
  AND EXISTS (
    SELECT 1
    FROM conversations
    WHERE conversations.id = messages.conversation_id
      AND participant_ids @> ARRAY[auth.uid()::text]
  )
);

-- Policy: Conversation participants can update messages
-- Allows participants to update messages in their conversations
-- This enables recipients to mark messages as read (update read_by field)
-- Note: participant_ids is uuid[], so use auth.uid() directly (no text cast)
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

-- Policy: Users can delete their own messages (soft delete)
-- Optional: Only enable if you implement message deletion
CREATE POLICY "Users can delete their own messages"
ON messages
FOR DELETE
USING (
  sender_id::text = auth.uid()::text
);

-- ================================================
-- VERIFICATION QUERIES
-- ================================================

-- Run these queries to verify policies are active:

-- 1. Check conversations policies
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
-- FROM pg_policies
-- WHERE tablename = 'conversations'
-- ORDER BY policyname;

-- 2. Check messages policies
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
-- FROM pg_policies
-- WHERE tablename = 'messages'
-- ORDER BY policyname;

-- 3. Verify RLS is enabled
-- SELECT tablename, rowsecurity
-- FROM pg_tables
-- WHERE tablename IN ('conversations', 'messages')
--   AND schemaname = 'public';

-- ================================================
-- TESTING
-- ================================================

-- Test as authenticated user (replace 'user-uuid' with actual UUID):

-- 1. Test conversation access
-- SET request.jwt.claims.sub = 'user-uuid';
-- SELECT * FROM conversations WHERE id = 'some-conversation-id';
-- Should return only conversations where user is a participant

-- 2. Test message access
-- SET request.jwt.claims.sub = 'user-uuid';
-- SELECT * FROM messages WHERE conversation_id = 'some-conversation-id';
-- Should return messages only if user is conversation participant

-- 3. Test insert protection
-- INSERT INTO messages (conversation_id, sender_id, text)
-- VALUES ('conversation-id', 'different-user-id', 'Test');
-- Should fail if sender_id != auth.uid()

-- ================================================
-- ROLLBACK (if needed)
-- ================================================

-- To remove all policies and disable RLS:

-- DROP POLICY IF EXISTS "Users can view their own conversations" ON conversations;
-- DROP POLICY IF EXISTS "Authenticated users can create conversations" ON conversations;
-- DROP POLICY IF EXISTS "Participants can update conversations" ON conversations;
-- DROP POLICY IF EXISTS "Participants can delete conversations" ON conversations;

-- DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages;
-- DROP POLICY IF EXISTS "Participants can send messages" ON messages;
-- DROP POLICY IF EXISTS "Users can update their own messages" ON messages;
-- DROP POLICY IF EXISTS "Users can delete their own messages" ON messages;

-- ALTER TABLE conversations DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE messages DISABLE ROW LEVEL SECURITY;

-- ================================================
-- NOTES
-- ================================================

-- Performance Considerations:
-- - The subquery in message SELECT policy may impact performance on large datasets
-- - Consider creating an index on conversations.participant_ids (GIN index)
-- - Monitor query performance with EXPLAIN ANALYZE

-- Security Considerations:
-- - RLS policies are evaluated BEFORE application logic
-- - Even if application has bugs, database enforces access control
-- - Service role bypasses RLS - use only for admin operations

-- Optional Enhancements:
-- - Add policy for blocking users (exclude from participant_ids)
-- - Add policy for reporting/moderating messages
-- - Add policy for group conversation admins with special permissions
