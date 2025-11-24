# Backpacker Portal - AI Coding Instructions

A React 19 + TypeScript SPA for backpackers, built with Vite, TanStack Router, Supabase, and Tailwind CSS v4.

## Application Overview

**Backpacker Portal** is a comprehensive platform for backpackers and travelers with the following core features:

### 🏪 Marketplace
- **Jobs** (`/marketplace/jobs`) - Browse and apply for backpacker jobs (hostel work, farm work, etc.)
  - Create/edit job postings (`/me/jobs/create`, `/me/jobs/$id`)
  - Job applications with status tracking (pending/accepted/rejected)
  - Filter by category, location, accommodation availability
- **Listings** (`/marketplace/listings`) - Buy/sell travel gear, vehicles, and equipment
  - Vehicle listings with detailed specs (make, model, year, mileage, inspection status)
  - Item categories: camping gear, electronics, clothing, tools, sports, books
  - Listing lifecycle: owned → for_sale → pending_transfer → sold
  - Offers system with accept/reject/counter workflows
  - Location-based search with map integration

### 🗺️ Travel Features
- **Travel Plans** (`/travel`) - Share and discover travel itineraries
  - Create detailed plans with itinerary items (dates, locations, notes)
  - Public/private visibility settings
- **Travel Logs** (`/travel-logs`) - Community-shared travel experiences and stories
  - Rich content with photos, tags, location data
  - Filter by country, date, author

### 👥 Community & Social
- **User Profiles** (`/users/$uid`, `/community/$uid`) - View public profiles
- **Groups** (in development) - Create/join travel groups
  - Group admin/member/moderator roles
  - Public/private groups with member limits
  - Group invitations system
- **Reviews** - Rate and review other users (job context, listing transactions)
- **Messaging** (`/me/messages`) - Real-time conversations via Supabase Realtime
  - 1-on-1 messaging between users
  - Topic-based conversations (job applications, listings, general)
  - Unread status tracking with localStorage persistence

### 🔐 User Account
- **Authentication** (`/auth/*`) - Supabase Auth with email/password
  - Email verification required
  - OAuth support (configured via Supabase)
- **Profile** (`/me/profile`) - Manage personal info, bio, location, profile picture
- **Settings** (`/me/settings`) - App preferences, notifications, privacy
- **Notifications** (`/me/notifications`) - Activity feed

### 📋 Other Features
- **Multi-language** (en, cs, es) - Full i18n support via i18next
- **Feedback** (`/feedback`) - User feedback submission
- **Contact** (`/contact`) - Contact form
- **Legal** - Privacy policy, terms of service, cookies policy
- **GDPR** - Data export/deletion requests

## Architecture Overview

**Tech Stack:**
- **Frontend:** React 19, TypeScript, Vite
- **Routing:** TanStack Router (file-based routing)
- **Backend:** Supabase (PostgreSQL + Auth + Storage)
- **State:** TanStack Query + React Context
- **Styling:** Tailwind CSS v4, shadcn/ui components
- **i18n:** i18next (en, cs, es)
- **Code Quality:** Ultracite (Biome preset)

**Key Directories:**
- `src/services/` - Data layer (BaseService pattern with Supabase)
- `src/contexts/` - React contexts (auth, user, jobs, messages)
- `src/components/` - UI organized by domain (marketplace/, travel/, layout/, ui/)
- `src/pages/` - Page components mirroring route structure
- `src/routes/` - TanStack Router file-based routes
- `src/types/` - TypeScript types (database.types.ts auto-generated from Supabase)

## Critical Workflows

**Development:**
```bash
npm run dev              # Start dev server
npm run format           # Fix code with Ultracite
npm run tsc              # Type check
npm test                 # Run Vitest tests
```

**Database Types:**
```bash
npm run regenerate:database  # Generate types from Supabase schema
```
Auto-generates `src/types/database.types.ts` from Supabase project. **Always regenerate after schema changes.**

**Deployment:**
- Production uses Firebase hosting (`npm run firebase:deploy:prod`)
- Environment-specific configs: `.env`, `.env.production`

## Project-Specific Patterns

### 1. TanStack Router (File-Based Routing)

Routes are defined in `src/routes/` using file naming conventions:
- `index.lazy.tsx` → `/`
- `about.lazy.tsx` → `/about`
- `marketplace/jobs.tsx` → `/marketplace/jobs`
- `users.$uid.tsx` → `/users/:uid` (dynamic param)
- `__root.tsx` → Root layout with QueryClient provider

**Route Pattern:**
```tsx
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/marketplace/jobs')({
  component: JobsPage,
});
```

Use `.lazy.tsx` for code-splitting. The router auto-generates `routeTree.gen.ts`.

### 2. Service Layer (BaseService Pattern)

All data services extend `BaseService` (`src/services/base-service.ts`):
```tsx
class JobsService extends BaseService {
  constructor() {
    super('jobs', 'JobsService');
  }
  
  async getAll() {
    return this.executeListQuery(
      () => supabase.from(this.tableName).select('*'),
      'fetch all jobs'
    );
  }
}
```

**Key Methods:**
- `executeQuery()` - Standard error handling wrapper
- `executeSingleQuery()` - Expects one result or throws
- `executeListQuery()` - Returns array, never null

Services use centralized error logging via `@/utils/error-logger`.

### 3. Supabase Integration

**Client Setup:** Single instance in `src/settings/supabase.ts`
```tsx
export const supabase = createClient<Database>(url, key);
```

**Type Exports:**
```tsx
import type { Tables, TablesInsert, TablesUpdate } from '@/settings/supabase';
type User = Tables<'users'>;
```

**Auth:** Managed via `AuthContext` (`src/contexts/auth/auth-context.tsx`) with:
- Auto session refresh
- Local storage persistence (key: `backpacker-portal-auth`)
- Auth state sync via `supabase.auth.onAuthStateChange()`

**Real-time Subscriptions:** Used for messaging (`MessagesContext` + `MessagesService`)
- Conversations subscribe via `supabase.channel()` filtered by `participant_ids`
- Messages subscribe per conversation with `conversation_id` filter
- Pattern: Initial fetch + realtime updates trigger React Query cache invalidation
- Example in `src/services/messages/messages-service.ts`:
```tsx
const channel = supabase.channel(`messages:${conversationId}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'messages',
    filter: `conversation_id=eq.${conversationId}`
  }, () => fetchMessages())
  .subscribe();
```

### 4. State Management

**React Query + Contexts:**
- Use `@tanstack/react-query` for server state (jobs, travel plans)
- Use React Context for global state (auth, user profile)
- Context factory in `src/contexts/context-factory.tsx` standardizes context creation

**Pattern:**
```tsx
const { data, isLoading } = useQuery({
  queryKey: ['jobs'],
  queryFn: () => jobsService.getAll()
});
```

### 5. Path Aliases

Configured in `tsconfig.app.json` and `vite.config.ts`:
```tsx
@ui/*        → src/components/ui/*
@pages/*     → src/pages/*
@services/*  → src/services/*
@hooks/*     → src/hooks/*
@contexts/*  → src/contexts/*
@/*          → src/*
```

Always use aliases for cleaner imports.

### 6. Component Organization

**shadcn/ui:** Custom components in `src/components/ui/` (not standard shadcn - pre-built for this project)
- Import via `@ui/button`, `@ui/dialog`, etc.
- No `npx shadcn-ui add` - components already integrated

**Page Components:** In `src/pages/` organized by domain:
- `marketplace/` (jobs, vehicles)
- `travel/` (travel plans, logs)
- `legal/`, `info/`, `feedback/`

Pages are referenced from routes using `@pages/*` alias.

### 7. Internationalization

**i18next Setup:** `src/settings/i18n.ts`
- Translations in `public/locales/{en,cs,es}/translation.json`
- Default language: English
- Auto language detection enabled

**Usage:**
```tsx
import { useTranslation } from 'react-i18next';
const { t } = useTranslation();
<h1>{t('welcome.title')}</h1>
```

## Code Quality (Ultracite)

**Format before commit:** `npm run format`

This project uses **Ultracite** (Biome preset) - see `.cursor/rules/ultracite.mdc` for full rules. Key points:
- Explicit types for function params/returns
- Arrow functions for callbacks
- No `console.log` in production code
- React 19: Use `ref` as prop (not `forwardRef`)
- Always handle async/await properly

## Documentation & Library References

**Always use Context7 for up-to-date library documentation:** https://context7.com/

When working with third-party libraries, use Context7 to get current API references instead of relying on potentially outdated knowledge:
- React Query (TanStack Query)
- TanStack Router
- Supabase JS SDK
- i18next
- Tailwind CSS v4
- React 19 APIs

Example: Before implementing a new feature with TanStack Router, check Context7 for the latest API patterns.

## Important Notes

- **Database types are auto-generated** - Never manually edit `src/types/database.types.ts`
- **Supabase client is singleton** - Import from `@/settings/supabase`, not create new instances
- **Routes auto-generate** - Don't edit `routeTree.gen.ts`, modify files in `src/routes/`
- **Env vars:** Use `import.meta.env.VITE_*` for Vite env vars
- **Build optimization:** Vite config includes compression (gzip, brotli) and image optimization

## Domain Entities & Key Tables

**Jobs:**
- `jobs` - Job postings with category, location, accommodation, duration
- `applications` - Job applications with status tracking (PENDING/ACCEPTED/REJECTED/WITHDRAWN)

**Listings:**
- `listings` - Main listing table (category, condition, status, photos)
- `listing_vehicle_details` - Vehicle-specific data (make, model, year, mileage, inspection)
- `listing_sales` - Sale info (price, currency, negotiable, payment methods)
- `listing_locations` - Multiple locations per listing (current, available regions)
- `listing_offers` - Buy offers with status (pending/accepted/rejected/cancelled/expired)
- `listing_transfers` - Ownership transfer tracking

**Travel:**
- `travel_plans` - Itineraries with JSON itinerary field (array of items with date, title, note, location)
- `travel_logs` - Community travel stories with photos, tags, countries

**Social:**
- `users` - User profiles with bio, location, languages, profile_picture
- `groups` - Travel groups with admin/member/moderator roles
- `group_members` - Membership tracking
- `reviews` - User reviews with context (JOB/LISTING/OTHER), rating 1-5
- `conversations` - Chat conversations with participant_ids array, real-time sync
- `messages` - Chat messages with attachments, read tracking

**System:**
- `feedback` - User feedback submissions
- `gdpr_requests` - Data export/deletion requests
- `settings` - User app preferences
