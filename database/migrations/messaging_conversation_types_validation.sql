-- ================================================
-- MESSAGING CONVERSATION TYPES VALIDATION
-- ================================================
-- Description: Type constraints and validation for conversations table
-- Author: AI Assistant
-- Date: 2025-11-24
-- 
-- Purpose:
--   - Enforce valid conversation types (USER, JOB, LISTING)
--   - Enforce valid topic reference types (JOB, LISTING)
--   - Validate topic_ref_id references exist in jobs/listings tables
--   - Ensure data integrity for conversation topics
--
-- Tables Modified:
--   - conversations
--
-- Dependencies:
--   - jobs table (for JOB topic validation)
--   - listings table (for LISTING topic validation)
--
-- ================================================

-- ================================================
-- TYPE CONSTRAINTS
-- ================================================

-- Constraint: Valid conversation types
-- Ensures type is one of: USER, JOB, LISTING
ALTER TABLE conversations
DROP CONSTRAINT IF EXISTS conversations_type_check;

ALTER TABLE conversations
ADD CONSTRAINT conversations_type_check
CHECK (type IN ('USER', 'JOB', 'LISTING'));

-- Constraint: Valid topic reference types
-- Ensures topic_ref_type is one of: JOB, LISTING, or NULL
ALTER TABLE conversations
DROP CONSTRAINT IF EXISTS conversations_topic_ref_type_check;

ALTER TABLE conversations
ADD CONSTRAINT conversations_topic_ref_type_check
CHECK (
  topic_ref_type IS NULL
  OR topic_ref_type IN ('JOB', 'LISTING')
);

-- Constraint: Topic consistency
-- If topic_ref_type is set, topic_ref_id must also be set
ALTER TABLE conversations
DROP CONSTRAINT IF EXISTS conversations_topic_consistency_check;

ALTER TABLE conversations
ADD CONSTRAINT conversations_topic_consistency_check
CHECK (
  (topic_ref_type IS NULL AND topic_ref_id IS NULL)
  OR (topic_ref_type IS NOT NULL AND topic_ref_id IS NOT NULL)
);

-- Constraint: USER conversations have no topic
-- USER type conversations should not have topic_ref_type or topic_ref_id
ALTER TABLE conversations
DROP CONSTRAINT IF EXISTS conversations_user_no_topic_check;

ALTER TABLE conversations
ADD CONSTRAINT conversations_user_no_topic_check
CHECK (
  type != 'USER'
  OR (topic_ref_type IS NULL AND topic_ref_id IS NULL)
);

-- Constraint: Non-USER conversations have topic
-- JOB and LISTING type conversations MUST have topic_ref_type and topic_ref_id
ALTER TABLE conversations
DROP CONSTRAINT IF EXISTS conversations_topic_required_check;

ALTER TABLE conversations
ADD CONSTRAINT conversations_topic_required_check
CHECK (
  type = 'USER'
  OR (topic_ref_type IS NOT NULL AND topic_ref_id IS NOT NULL)
);

-- ================================================
-- TOPIC REFERENCE VALIDATION FUNCTION
-- ================================================

-- Function to validate that topic_ref_id exists in the correct table
CREATE OR REPLACE FUNCTION validate_conversation_topic_ref()
RETURNS TRIGGER AS $$
BEGIN
  -- Skip validation if no topic reference
  IF NEW.topic_ref_type IS NULL OR NEW.topic_ref_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Validate JOB reference
  IF NEW.topic_ref_type = 'JOB' THEN
    IF NOT EXISTS (
      SELECT 1 FROM jobs WHERE id = NEW.topic_ref_id
    ) THEN
      RAISE EXCEPTION 'Invalid job reference: job with id % does not exist', NEW.topic_ref_id;
    END IF;
  END IF;

  -- Validate LISTING reference
  IF NEW.topic_ref_type = 'LISTING' THEN
    IF NOT EXISTS (
      SELECT 1 FROM listings WHERE id = NEW.topic_ref_id
    ) THEN
      RAISE EXCEPTION 'Invalid listing reference: listing with id % does not exist', NEW.topic_ref_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ================================================
-- TRIGGER FOR TOPIC VALIDATION
-- ================================================

-- Trigger: Validate topic reference on INSERT and UPDATE
DROP TRIGGER IF EXISTS trigger_validate_conversation_topic_ref ON conversations;

CREATE TRIGGER trigger_validate_conversation_topic_ref
BEFORE INSERT OR UPDATE ON conversations
FOR EACH ROW
EXECUTE FUNCTION validate_conversation_topic_ref();

-- ================================================
-- VERIFICATION QUERIES
-- ================================================

-- Run these queries to verify constraints are active:

-- 1. Check table constraints
-- SELECT
--   conname AS constraint_name,
--   contype AS constraint_type,
--   pg_get_constraintdef(oid) AS constraint_definition
-- FROM pg_constraint
-- WHERE conrelid = 'conversations'::regclass
--   AND contype = 'c' -- CHECK constraints
-- ORDER BY conname;

-- 2. Check triggers
-- SELECT
--   trigger_name,
--   event_manipulation,
--   event_object_table,
--   action_statement
-- FROM information_schema.triggers
-- WHERE event_object_table = 'conversations'
--   AND trigger_schema = 'public'
-- ORDER BY trigger_name;

-- 3. Check function
-- SELECT
--   routine_name,
--   routine_type,
--   data_type
-- FROM information_schema.routines
-- WHERE routine_name = 'validate_conversation_topic_ref'
--   AND routine_schema = 'public';

-- ================================================
-- TESTING
-- ================================================

-- Test CHECK constraints:

-- 1. Test invalid type (should fail)
-- INSERT INTO conversations (id, type, participant_ids)
-- VALUES ('test-1', 'INVALID_TYPE', ARRAY['user-1']);
-- Expected: ERROR: new row violates check constraint "conversations_type_check"

-- 2. Test invalid topic_ref_type (should fail)
-- INSERT INTO conversations (id, type, topic_ref_type, topic_ref_id, participant_ids)
-- VALUES ('test-2', 'JOB', 'INVALID_TOPIC', 'job-1', ARRAY['user-1']);
-- Expected: ERROR: new row violates check constraint "conversations_topic_ref_type_check"

-- 3. Test USER with topic (should fail)
-- INSERT INTO conversations (id, type, topic_ref_type, topic_ref_id, participant_ids)
-- VALUES ('test-3', 'USER', 'JOB', 'job-1', ARRAY['user-1', 'user-2']);
-- Expected: ERROR: new row violates check constraint "conversations_user_no_topic_check"

-- 4. Test JOB without topic (should fail)
-- INSERT INTO conversations (id, type, participant_ids)
-- VALUES ('test-4', 'JOB', ARRAY['user-1', 'user-2']);
-- Expected: ERROR: new row violates check constraint "conversations_topic_required_check"

-- 5. Test topic_ref_id mismatch (should fail)
-- INSERT INTO conversations (id, type, topic_ref_type, topic_ref_id, participant_ids)
-- VALUES ('test-5', 'JOB', 'JOB', 'non-existent-job-id', ARRAY['user-1']);
-- Expected: ERROR: Invalid job reference: job with id non-existent-job-id does not exist

-- Test valid data:

-- 6. Test valid USER conversation (should succeed)
-- INSERT INTO conversations (id, type, participant_ids)
-- VALUES ('test-6', 'USER', ARRAY['user-1', 'user-2']);

-- 7. Test valid JOB conversation (should succeed if job exists)
-- INSERT INTO conversations (id, type, topic_ref_type, topic_ref_id, participant_ids)
-- VALUES ('test-7', 'JOB', 'JOB', 'valid-job-id', ARRAY['user-1', 'job-owner-id']);

-- 8. Test valid LISTING conversation (should succeed if listing exists)
-- INSERT INTO conversations (id, type, topic_ref_type, topic_ref_id, participant_ids)
-- VALUES ('test-8', 'LISTING', 'LISTING', 'valid-listing-id', ARRAY['user-1', 'listing-owner-id']);

-- ================================================
-- ROLLBACK (if needed)
-- ================================================

-- To remove all constraints, triggers, and functions:

-- DROP TRIGGER IF EXISTS trigger_validate_conversation_topic_ref ON conversations;
-- DROP FUNCTION IF EXISTS validate_conversation_topic_ref();

-- ALTER TABLE conversations DROP CONSTRAINT IF EXISTS conversations_type_check;
-- ALTER TABLE conversations DROP CONSTRAINT IF EXISTS conversations_topic_ref_type_check;
-- ALTER TABLE conversations DROP CONSTRAINT IF EXISTS conversations_topic_consistency_check;
-- ALTER TABLE conversations DROP CONSTRAINT IF EXISTS conversations_user_no_topic_check;
-- ALTER TABLE conversations DROP CONSTRAINT IF EXISTS conversations_topic_required_check;

-- ================================================
-- NOTES
-- ================================================

-- Constraint Enforcement:
-- - CHECK constraints validated on INSERT and UPDATE
-- - Trigger function runs BEFORE INSERT/UPDATE
-- - Trigger validates foreign key references (jobs, listings)
-- - All validation happens at database level (bulletproof)

-- Performance Impact:
-- - CHECK constraints: Negligible (simple comparisons)
-- - Trigger function: Requires additional SELECT per conversation create
-- - Consider denormalizing if performance becomes an issue
-- - Indexes on jobs.id and listings.id recommended

-- Alternative Approaches:
-- 1. True foreign keys: Not possible with polymorphic associations
-- 2. Separate tables: Overhead of multiple tables
-- 3. Application validation only: Not bulletproof
-- 4. Current approach: Balance of flexibility and integrity

-- Migration Strategy:
-- 1. Run this migration on empty tables (ideal)
-- 2. For existing data:
--    a. Fix invalid types first
--    b. Add constraints one by one
--    c. Handle validation errors
--    d. Apply trigger last

-- Future Enhancements:
-- - Add soft delete validation (deleted jobs/listings)
-- - Add conversation archiving
-- - Add conversation type-specific metadata validation
-- - Add participant count limits per type
