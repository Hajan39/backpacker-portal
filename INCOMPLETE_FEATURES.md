# Incomplete & Not Implemented Features

This document tracks features that are partially implemented or have stub/placeholder code but are not fully functional.

## 🚧 Groups Feature (Not Functional - Low Priority)

**Current State:**
- ✅ `GroupsService` exists in `src/services/groups/groups-service.ts`
- ✅ Type definitions exist in `src/types/groups.ts`
- ❌ No routes defined in `src/routes/`
- ❌ No UI components implemented
- ❌ Database table `group_invitations` **does not exist** in schema

**Issues:**
- Service queries non-existent `group_invitations` table → will cause errors
- Missing all frontend implementation (pages, components, routes)

**To Complete:**
- [ ] Create `group_invitations` table in Supabase
- [ ] Regenerate database types (`npm run regenerate:database`)
- [ ] Create routes: `/groups`, `/groups/$id`, `/me/groups`
- [ ] Create page components for group management
- [ ] Create UI components for group lists, details, invitations

---

##  Feedback Comments & Voting (Stub Methods)

**Current State:**
- ❌ `FeedbackService` has placeholder methods (all no-ops):
  - `addComment()` - logs console.warn
  - `removeComment()` - logs console.warn
  - `upvoteFeedback()` - logs console.warn
  - `downvoteFeedback()` - logs console.warn
- ❌ Missing database tables for:
  - `feedback_comments`
  - `feedback_votes`

**To Complete:**
- [ ] Design database schema for comments and votes
- [ ] Create tables in Supabase
- [ ] Regenerate database types
- [ ] Implement actual functionality in `FeedbackService`
- [ ] Create UI components for comments and voting
- [ ] Add to feedback detail pages

---

## �️ Removed Features (Not Implemented)

### GDPR Data Requests
**Status:** UI and stub methods removed (2025-11-26)
- ❌ Database table `gdpr_requests` does not exist
- ❌ Features removed:
  - Data export (download user data as JSON)
  - Data deletion requests
  - Custom data requests
- ℹ️ **Reason:** Non-functional UI that throws errors when used
- 📝 **Future:** If implementing, need to:
  - [ ] Design database schema for `gdpr_requests`
  - [ ] Implement background job for processing (30-day SLA)
  - [ ] Add email notifications
  - [ ] Re-add UI components
  - [ ] Update privacy-settings.tsx

---

## ✅ Completed Features

### Items/Products (Resolved as Listings)
- ✅ **Status:** Items are implemented as "Listings" in `/marketplace/listings`
- ✅ `ListingsPage` handles all products (vehicles, gear, electronics, etc.)
- ✅ Separate `ItemsService` exists but is redundant - everything uses `ListingsService`
- **Note:** `ItemsService` and item-specific forms can be safely removed if not needed

### Authentication Pages
- ✅ **Status:** Login/Register work via modals (intentional UX design)
- ✅ Forms: `@forms/auth/login-form`, `@forms/auth/register-form`
- ✅ Google OAuth works via `/auth/callback`
- ✅ No standalone pages needed - modal approach is by design

### Messages Read Tracking
- ✅ **Status:** Fully implemented and working
- ✅ `MessagesService.markAsRead()` updates `read_by` field in database
- ✅ `MessagesContext` calls database update when conversation opened
- ✅ localStorage used for immediate UI feedback, database for persistence
- ✅ Cross-device sync works via database

---

## 📝 Notes

- **Before implementing any feature:**
  1. Check if database tables exist
  2. Regenerate types if schema changes
  3. Follow existing patterns (BaseService, TanStack Router, etc.)
  4. Update this file when features are completed

- **Database Type Regeneration:**
  ```bash
  npm run regenerate:database
  ```

- **Related Files:**
  - Architecture docs: `.github/copilot-instructions.md`
  - Production TODOs: `PRODUCTION_TODO.md` (if exists)
