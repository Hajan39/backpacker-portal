-- ================================================
-- MESSAGING DATABASE INDEXES
-- ================================================
-- Description: Performance indexes for conversations and messages tables
-- Author: AI Assistant
-- Date: 2025-11-24
-- 
-- Purpose:
--   - Optimize query performance for messaging features
--   - Speed up participant lookups in conversations
--   - Improve message fetching and sorting
--   - Enhance unread message queries
--
-- Tables Modified:
--   - conversations
--   - messages
--
-- Impact:
--   - Faster conversation listing by user
--   - Faster message retrieval by conversation
--   - Faster unread counting
--   - Slightly slower writes (index maintenance)
--
-- ================================================

-- ================================================
-- CONVERSATIONS TABLE INDEXES
-- ================================================

-- GIN Index: Participant lookups
-- Used by: "WHERE auth.uid() = ANY(participant_ids)"
-- Performance: O(log n) instead of O(n) for array containment checks
CREATE INDEX IF NOT EXISTS idx_conversations_participant_ids
ON conversations
USING GIN(participant_ids);

-- B-tree Index: Last message timestamp (DESC)
-- Used by: Conversation list sorting by recent activity
-- Performance: Enables fast ORDER BY last_message_at DESC
CREATE INDEX IF NOT EXISTS idx_conversations_last_message_at
ON conversations(last_message_at DESC NULLS LAST);

-- B-tree Index: Conversation type
-- Used by: Filtering by type (USER, JOB, LISTING)
-- Performance: Fast filtering in conversation lists
CREATE INDEX IF NOT EXISTS idx_conversations_type
ON conversations(type);

-- Composite Index: Topic reference lookups
-- Used by: Finding conversations for specific job/listing
-- Performance: Fast lookups like "WHERE topic_ref_type = 'JOB' AND topic_ref_id = 'job-uuid'"
CREATE INDEX IF NOT EXISTS idx_conversations_topic_ref
ON conversations(topic_ref_type, topic_ref_id)
WHERE topic_ref_type IS NOT NULL AND topic_ref_id IS NOT NULL;

-- GIN Index: Unread tracking
-- Used by: "WHERE auth.uid() = ANY(unread_by)"
-- Performance: Fast unread conversation queries
CREATE INDEX IF NOT EXISTS idx_conversations_unread_by
ON conversations
USING GIN(unread_by);

-- Composite Index: User's recent conversations
-- Used by: Main conversations query with participant filter + sorting
-- Performance: Optimizes the most common query pattern
CREATE INDEX IF NOT EXISTS idx_conversations_participant_recent
ON conversations(last_message_at DESC NULLS LAST)
WHERE participant_ids IS NOT NULL;

-- ================================================
-- MESSAGES TABLE INDEXES
-- ================================================

-- B-tree Index: Conversation ID
-- Used by: "WHERE conversation_id = 'uuid'" (most common query)
-- Performance: Fast message retrieval for a conversation
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id
ON messages(conversation_id);

-- B-tree Index: Sender ID
-- Used by: User message history, sender filtering
-- Performance: Fast lookups like "WHERE sender_id = 'user-uuid'"
CREATE INDEX IF NOT EXISTS idx_messages_sender_id
ON messages(sender_id);

-- B-tree Index: Created timestamp (DESC)
-- Used by: Message sorting (newest first)
-- Performance: Fast ORDER BY created_at DESC
CREATE INDEX IF NOT EXISTS idx_messages_created_at
ON messages(created_at DESC);

-- GIN Index: Read tracking
-- Used by: "WHERE auth.uid() = ANY(read_by)" for unread queries
-- Performance: Fast unread message counting
CREATE INDEX IF NOT EXISTS idx_messages_read_by
ON messages
USING GIN(read_by);

-- Composite Index: Conversation messages ordered
-- Used by: Primary message fetching query
-- Performance: Optimizes "WHERE conversation_id = X ORDER BY created_at"
CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
ON messages(conversation_id, created_at DESC);

-- Partial Index: Unread messages per conversation
-- Used by: Counting unread messages
-- Performance: Smaller index size, faster unread queries
-- Note: Requires read_by to be non-null array
CREATE INDEX IF NOT EXISTS idx_messages_unread
ON messages(conversation_id)
WHERE read_by IS NOT NULL;

-- ================================================
-- INDEX STATISTICS AND MONITORING
-- ================================================

-- Run these queries to monitor index usage and performance:

-- 1. Check index sizes
-- SELECT
--   schemaname,
--   tablename,
--   indexname,
--   pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
-- FROM pg_stat_user_indexes
-- WHERE schemaname = 'public'
--   AND tablename IN ('conversations', 'messages')
-- ORDER BY pg_relation_size(indexrelid) DESC;

-- 2. Check index usage stats
-- SELECT
--   schemaname,
--   tablename,
--   indexname,
--   idx_scan AS scans,
--   idx_tup_read AS tuples_read,
--   idx_tup_fetch AS tuples_fetched
-- FROM pg_stat_user_indexes
-- WHERE schemaname = 'public'
--   AND tablename IN ('conversations', 'messages')
-- ORDER BY idx_scan DESC;

-- 3. Identify unused indexes (run after app has been live for a while)
-- SELECT
--   schemaname,
--   tablename,
--   indexname,
--   idx_scan
-- FROM pg_stat_user_indexes
-- WHERE schemaname = 'public'
--   AND tablename IN ('conversations', 'messages')
--   AND idx_scan = 0
-- ORDER BY pg_relation_size(indexrelid) DESC;

-- ================================================
-- QUERY PERFORMANCE TESTING
-- ================================================

-- Test query performance with EXPLAIN ANALYZE:

-- 1. User's conversations (should use idx_conversations_participant_ids)
-- EXPLAIN ANALYZE
-- SELECT * FROM conversations
-- WHERE 'user-uuid' = ANY(participant_ids)
-- ORDER BY last_message_at DESC NULLS LAST;

-- 2. Messages in conversation (should use idx_messages_conversation_created)
-- EXPLAIN ANALYZE
-- SELECT * FROM messages
-- WHERE conversation_id = 'conv-uuid'
-- ORDER BY created_at ASC
-- LIMIT 100;

-- 3. Unread conversations (should use idx_conversations_unread_by)
-- EXPLAIN ANALYZE
-- SELECT COUNT(*) FROM conversations
-- WHERE 'user-uuid' = ANY(unread_by);

-- 4. Topic-specific conversation (should use idx_conversations_topic_ref)
-- EXPLAIN ANALYZE
-- SELECT * FROM conversations
-- WHERE topic_ref_type = 'JOB'
--   AND topic_ref_id = 'job-uuid';

-- ================================================
-- MAINTENANCE
-- ================================================

-- Reindex if data distribution changes significantly:
-- REINDEX TABLE conversations;
-- REINDEX TABLE messages;

-- Or reindex specific indexes:
-- REINDEX INDEX idx_conversations_participant_ids;
-- REINDEX INDEX idx_messages_conversation_created;

-- Analyze tables to update query planner statistics:
-- ANALYZE conversations;
-- ANALYZE messages;

-- ================================================
-- ROLLBACK (if needed)
-- ================================================

-- To remove all indexes:

-- DROP INDEX IF EXISTS idx_conversations_participant_ids;
-- DROP INDEX IF EXISTS idx_conversations_last_message_at;
-- DROP INDEX IF EXISTS idx_conversations_type;
-- DROP INDEX IF EXISTS idx_conversations_topic_ref;
-- DROP INDEX IF EXISTS idx_conversations_unread_by;
-- DROP INDEX IF EXISTS idx_conversations_participant_recent;

-- DROP INDEX IF EXISTS idx_messages_conversation_id;
-- DROP INDEX IF EXISTS idx_messages_sender_id;
-- DROP INDEX IF EXISTS idx_messages_created_at;
-- DROP INDEX IF EXISTS idx_messages_read_by;
-- DROP INDEX IF EXISTS idx_messages_conversation_created;
-- DROP INDEX IF EXISTS idx_messages_unread;

-- ================================================
-- NOTES
-- ================================================

-- Index Types:
-- - GIN (Generalized Inverted Index): Best for array containment (@>, &&, =)
-- - B-tree: Best for equality, range queries, sorting (=, <, >, <=, >=, ORDER BY)
-- - Partial: Only indexes rows matching WHERE condition (smaller, faster)

-- Trade-offs:
-- - Indexes speed up reads but slow down writes (INSERT, UPDATE, DELETE)
-- - Each index consumes disk space
-- - Too many indexes can hurt performance
-- - Monitor index usage and drop unused indexes

-- Best Practices:
-- - Create indexes based on actual query patterns
-- - Use EXPLAIN ANALYZE to verify index usage
-- - Monitor index size and usage over time
-- - Reindex periodically if data distribution changes
-- - Consider partial indexes for frequently queried subsets

-- Expected Index Sizes (estimates for 10,000 conversations, 100,000 messages):
-- - idx_conversations_participant_ids: ~500 KB (GIN)
-- - idx_conversations_last_message_at: ~200 KB (B-tree)
-- - idx_messages_conversation_id: ~2 MB (B-tree)
-- - idx_messages_conversation_created: ~3 MB (Composite B-tree)
