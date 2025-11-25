# Database Migrations

## Overview
This directory contains SQL migration files for database schema changes, RLS policies, and performance optimizations.

## Migration Files

### 1. Applications System
**File:** `applications_rls_policies.sql`

**Purpose:** Row Level Security policies and indexes for job applications

**What it does:**
- RLS policies for applications table (view, create, update, delete)
- Performance indexes for applicant_id, job_id, status, created_at
- Composite index for duplicate application checks

**Impact:** Secures job application data, improves query performance

---

### 2. Messaging RLS Policies ⚠️ **CRITICAL**
**File:** `messaging_rls_policies.sql`

**Purpose:** Row Level Security for conversations and messages tables

**What it does:**
- Enables RLS on conversations and messages
- Policies: view, create, update, delete for participants only
- Prevents unauthorized access to private conversations

**Impact:** **CRITICAL SECURITY** - Without this, anyone can read anyone's messages

**Status:** 🔴 **MUST APPLY IMMEDIATELY**

---

### 3. Messaging Performance Indexes
**File:** `messaging_indexes.sql`

**Purpose:** Performance optimization for messaging queries

**What it does:**
- GIN indexes for participant_ids and unread_by arrays
- B-tree indexes for conversation_id, sender_id, timestamps
- Composite indexes for common query patterns

**Impact:** 10-100x faster queries for conversations and messages

---

### 4. Messaging Type Validation
**File:** `messaging_conversation_types_validation.sql`

**Purpose:** Data integrity constraints for conversation types

**What it does:**
- CHECK constraints for valid types (USER, JOB, LISTING)
- Trigger to validate topic_ref_id exists in jobs/listings

**Impact:** Prevents invalid conversation data

---

## Application Order

**Apply in this order:**

1. `applications_rls_policies.sql` (if not already applied)
2. **`messaging_rls_policies.sql`** ← **CRITICAL - DO FIRST**
3. `messaging_indexes.sql` 
4. `messaging_conversation_types_validation.sql`

---

## How to Apply

### Supabase Dashboard (Recommended)
1. Go to https://supabase.com/dashboard
2. Select project: `ywxpegrotohnswhlhjyg`
3. Navigate to **SQL Editor**
4. Copy migration file contents
5. Click **Run**

### Supabase CLI
```bash
npx supabase db execute -f database/migrations/messaging_rls_policies.sql
npx supabase db execute -f database/migrations/messaging_indexes.sql
npx supabase db execute -f database/migrations/messaging_conversation_types_validation.sql
```

---

## Verification

```sql
-- Check RLS enabled
SELECT tablename, rowsecurity FROM pg_tables 
WHERE tablename IN ('conversations', 'messages', 'applications');

-- Check policies
SELECT tablename, policyname FROM pg_policies 
WHERE tablename IN ('conversations', 'messages', 'applications');

-- Check indexes
SELECT tablename, indexname FROM pg_indexes 
WHERE tablename IN ('conversations', 'messages', 'applications');
```

---

## Summary

**Before Migrations:**
- ❌ Messages not secured
- ❌ Slow queries
- ❌ LISTING type not supported

**After Migrations:**
- ✅ Secure (RLS enforced)
- ✅ Fast (10-100x improvement)
- ✅ LISTING type supported

**Status:**
- Applications: ✅ Ready
- Messaging RLS: 🔴 **CRITICAL - APPLY NOW**
- Messaging Indexes: ✅ Ready
- Type Validation: ✅ Ready

---

## Detailed Instructions

See each migration file for:
- Full documentation
- Verification queries
- Testing examples
- Rollback procedures

**Next Steps:**
1. Apply `messaging_rls_policies.sql` immediately
2. Apply `messaging_indexes.sql`
3. Apply `messaging_conversation_types_validation.sql`
4. Run `npm run regenerate:database`
5. Test messaging functionality

## Troubleshooting

### Error: "policy with name X already exists"
Solution: Drop the existing policy first or rename the new one

### Error: "permission denied"
Solution: Make sure you're running as a superuser or have appropriate privileges

### Error: "relation applications does not exist"
Solution: Make sure the applications table exists in your database schema

## Impact on Application

After applying these policies:
- ✅ Job applicants can view only their own applications
- ✅ Job owners can view and manage applications for their jobs
- ✅ Users cannot see other users' applications
- ✅ Faster queries due to new indexes
- ✅ Secure by default - RLS enforced at database level
