# Backpacker Portal - AI Coding Instructions

React 19 + TypeScript SPA for backpackers. Vite, TanStack Router, Supabase, Tailwind CSS v4.

## Architecture

**Stack:** React 19, TypeScript, Vite, TanStack Router (file-based), TanStack Query, Supabase (PostgreSQL + Auth + Realtime), Tailwind CSS v4, shadcn/ui, i18next.

**Key Directories:**
- `src/routes/` - TanStack file-based routes (auto-generates `routeTree.gen.ts` - never edit)
- `src/services/` - Data layer with plain object exports (not classes)
- `src/contexts/` - React contexts (auth, user, messages) using factory pattern
- `src/components/ui/` - Pre-built shadcn/ui components (no `npx shadcn-ui add`)
- `src/types/database.types.ts` - Auto-generated from Supabase (never edit manually)

## Commands

```bash
npm run dev              # Dev server
npm run format           # Ultracite (Biome) fix
npm run tsc              # Type check
npm test                 # Vitest unit tests
npm run e2e              # Playwright e2e tests
npm run regenerate:database  # Regenerate types from Supabase schema
```

## Path Aliases

Always use aliases (configured in `tsconfig.app.json`):
```
@ui/*        → src/components/ui/*
@services/*  → src/services/*
@hooks/*     → src/hooks/*
@contexts/*  → src/contexts/*
@/*          → src/*
```

## Service Layer Pattern

Services are **plain objects with async methods** (not classes):

```tsx
// src/services/jobs/jobs-service.ts
export const JobsService = {
  async getAllJobs(filters?: JobFilters): Promise<Job[]> {
    const { data, error } = await supabase.from("jobs").select("*");
    if (error) throw new Error(`Failed to fetch jobs: ${error.message}`);
    return data as Job[];
  },
  async createJob(data: CreateJobData, currentUser: User | null): Promise<Job> {
    requireAuthentication(currentUser);  // from @/utils/auth-utils
    // ...
  },
};
```

## TanStack Router

Routes in `src/routes/` with file naming: `marketplace/jobs.tsx` → `/marketplace/jobs`, `users.$uid.tsx` → `/users/:uid`.

```tsx
import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/marketplace/jobs")({
  component: JobsPage,
});
```

Use `.lazy.tsx` suffix for code-splitting.

## Supabase Integration

**Single client instance:** Import from `@/settings/supabase` only.

```tsx
import { supabase } from "@/settings/supabase";
import type { Tables, TablesInsert } from "@/settings/supabase";

type User = Tables<"users">;
type CreateJob = TablesInsert<"jobs">;
```

**Realtime subscriptions** (messaging pattern):
```tsx
const channel = supabase
  .channel(`messages:${conversationId}`)
  .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, callback)
  .subscribe();
```

## State Management

- **Server state:** TanStack Query (`useQuery`, `useMutation`)
- **Global state:** React Context via factory (`src/contexts/context-factory.tsx`)

Provider stack in `__root.tsx`: QueryClientProvider → AuthProvider → UserProvider → MessagesProvider → AnalyticsProvider

## Code Quality (Ultracite/Biome)

Run `npm run format` before commits. Key rules:
- Explicit types for function params/returns
- Arrow functions for callbacks
- No `console.log` in production
- React 19: Use `ref` as prop (not `forwardRef`)
- Prefer early returns over nested conditionals

## i18n

Translations: `public/locales/{en,cs,es}/translation.json`

```tsx
import { useTranslation } from "react-i18next";
const { t } = useTranslation();
<h1>{t("welcome.title")}</h1>
```

## Important Constraints

- **Database types auto-generated** - Run `npm run regenerate:database` after schema changes
- **Routes auto-generated** - Modify `src/routes/` files, not `routeTree.gen.ts`
- **shadcn/ui pre-integrated** - Components in `src/components/ui/`, no CLI needed
- **Env vars:** Use `import.meta.env.VITE_*` prefix
