# Incomplete & Not Implemented Features

This document tracks features that are partially implemented or not yet built.

## 🚧 Groups Feature (Not Implemented - Low Priority)

**Current State:**

- ✅ Database table `groups` exists in schema
- ❌ `group_invitations` table does **not** exist
- ❌ No service, routes, pages, or UI components
- ❌ Dead code cleaned up (service & types files removed)

**To Implement:**

- [ ] Create `group_invitations` table in Supabase
- [ ] Regenerate database types (`npm run regenerate:database`)
- [ ] Create `GroupsService` in `src/services/groups/`
- [ ] Create routes: `/groups`, `/groups/$id`, `/me/groups`
- [ ] Create page components and UI

---

## 🗑️ Removed Features

### GDPR Data Requests

**Status:** UI and stub methods removed (2025-11-26)

- ❌ Database table `gdpr_requests` does not exist
- ❌ Features removed: data export, data deletion requests, custom requests
- ℹ️ **Reason:** Non-functional UI that threw errors
- 📝 **Future:** Needs DB schema, background job processing, email notifications

---

## ✅ Completed Features

### Feedback Comments & Voting

- ✅ `FeedbackService` methods fully implemented (addComment, removeComment, upvote, downvote, getComments, getVoteCounts, getUserVote)
- ✅ Database tables `feedback_comments` and `feedback_votes` exist
- ✅ Voting UI integrated in feedback list

### Reviews System

- ✅ `ReviewsService` in `src/services/reviews/reviews-service.ts`
- ✅ Full CRUD + getUserRating + hasReviewed

### Items/Products (Resolved as Listings)

- ✅ Implemented as "Listings" in `/marketplace/listings`
- ✅ `ItemsService` removed — everything uses `ListingsService`

### Authentication

- ✅ Login/Register via modal (intentional UX design)
- ✅ Google OAuth via `/auth/callback`
- ✅ Password reset via `/auth/reset-password`

### Messages Read Tracking

- ✅ Fully implemented with database persistence + cross-device sync

### Travel Log Editing

- ✅ Edit page and route at `/travel-logs/$logId/edit`
- ✅ `EditTravelLogForm` component wired up

---

## 📝 Notes

- **Before implementing any feature:**
  1. Check if database tables exist
  2. Regenerate types if schema changes (`npm run regenerate:database`)
  3. Follow existing patterns (plain object services, TanStack Router, etc.)
  4. Update this file when features are completed

- **Related Files:**
  - Architecture docs: `.github/copilot-instructions.md`
  - Production TODOs: `PRODUCTION_TODO.md`
