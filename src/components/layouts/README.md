# Layout Components

This directory contains reusable layout components used throughout the application.

## MainPageLayout

**File:** `main-page-layout.tsx`

Unified layout component for main functional pages (marketplace, listings, community). Provides consistent header, search, filters, and content structure.

### Key Features

- **Optional Hero Mode**: Support for dark gradient hero section (DarkHeroSection-style)
- **Search & Filtering**: Built-in search bar and filter panel with active filters display
- **Flexible Header**: Configurable header with actions, create buttons, extra content
- **Sidebar Support**: Optional sidebar for additional content
- **Loading/Error States**: Built-in loading and error state handling
- **Results Count**: Display results count with custom labels
- **PageLayout Integration**: Optional PageLayout wrapper for SEO

### Props

#### Page Configuration
```tsx
title: string;              // Page title
description?: string;       // Page description
usePageLayout?: boolean;    // Whether to wrap in PageLayout (default: true)
className?: string;         // Additional CSS classes
```

#### Hero Mode (NEW)
```tsx
useHeroMode?: boolean;      // Enable dark gradient hero section (default: false)
heroBadge?: string;         // Optional badge text (e.g., "NEW", "BETA")
heroAnimatedIcons?: Array<{
  Icon: LucideIcon;
  position: string;         // Tailwind positioning classes
  animationClass?: string;  // Animation classes
}>;
```

#### Header Actions
```tsx
createButton?: {
  label: string;
  onClick: () => void;
};
headerExtra?: React.ReactNode;  // Additional header content
```

#### Search & Filtering
```tsx
searchQuery?: string;
onSearchChange?: (query: string) => void;
onSearchKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
searchPlaceholder?: string;

showFilters?: boolean;
onToggleFilters?: () => void;
filtersContent?: React.ReactNode;
hasActiveFilters?: boolean;
onClearFilters?: () => void;
activeFilters?: ActiveFilter[];
```

#### Content
```tsx
resultsCount?: number;
resultsLabel?: string;
loading?: boolean;
error?: string | null;
sidebar?: React.ReactNode;
children: React.ReactNode;
beforeContent?: React.ReactNode;
afterContent?: React.ReactNode;
```

### Usage Examples

#### Standard Functional Page (Jobs, Listings)
```tsx
<MainPageLayout
  title={t("marketplace.jobs.title")}
  description={t("marketplace.jobs.description")}
  searchQuery={searchQuery}
  onSearchChange={setSearchQuery}
  searchPlaceholder={t("marketplace.jobs.search")}
  showFilters={showFilters}
  onToggleFilters={() => setShowFilters(!showFilters)}
  filtersContent={<JobFilters filters={filters} onChange={setFilters} />}
  hasActiveFilters={hasActiveFilters}
  onClearFilters={clearFilters}
  activeFilters={activeFiltersList}
  resultsCount={jobs.length}
  loading={isLoading}
  error={error}
>
  <JobsGrid jobs={jobs} />
</MainPageLayout>
```

#### Hero Mode for Presentational Pages
```tsx
import { Briefcase, MapPin, Users } from "lucide-react";

<MainPageLayout
  title={t("marketplace.title")}
  description={t("marketplace.description")}
  useHeroMode={true}
  heroBadge="NEW"
  heroAnimatedIcons={[
    {
      Icon: Briefcase,
      position: "top-10 left-10",
      animationClass: "animate-float-slow"
    },
    {
      Icon: MapPin,
      position: "bottom-10 right-20",
      animationClass: "animate-float-delayed"
    },
    {
      Icon: Users,
      position: "top-20 right-10",
      animationClass: "animate-float"
    }
  ]}
  usePageLayout={false}
>
  <SectionCards sections={marketplaceSections} />
</MainPageLayout>
```

#### With Sidebar
```tsx
<MainPageLayout
  title={t("community.title")}
  description={t("community.description")}
  searchQuery={searchQuery}
  onSearchChange={setSearchQuery}
  sidebar={<CommunityFilters />}
>
  <UsersList users={users} />
</MainPageLayout>
```

### Design Patterns

**Hero Mode vs Standard Header:**
- **Hero Mode** (`useHeroMode={true}`): For presentational/landing pages with dark gradient header, animated icons, and badges. Best for marketplace index, community index.
- **Standard Header**: For functional pages with search, filters, and actions. Best for jobs listings, item listings, search results.

**When to use PageLayout wrapper:**
- Set `usePageLayout={true}` (default) for SEO benefits (title, description, breadcrumbs)
- Set `usePageLayout={false}` when using custom page structure or hero mode

**Active Filters:**
- Show when `showFilters={false}` and filters are applied
- Automatically hidden when filter panel is open
- Provide `onClearFilters` callback for "Clear all" button

### Migration Guide

#### From Custom Layout to MainPageLayout

**Before:**
```tsx
<PageLayout title={title} description={description}>
  <div className="py-8">
    <div className="mx-auto max-w-7xl px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-gray-600">{description}</p>
      </div>
      <SearchBar searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <div className="mb-6">
        <Button onClick={() => setShowFilters(!showFilters)}>
          Filters
        </Button>
      </div>
      {showFilters && <FiltersPanel />}
      <div className="grid grid-cols-3 gap-4">
        {items.map(item => <ItemCard key={item.id} {...item} />)}
      </div>
    </div>
  </div>
</PageLayout>
```

**After:**
```tsx
<MainPageLayout
  title={title}
  description={description}
  searchQuery={searchQuery}
  onSearchChange={setSearchQuery}
  showFilters={showFilters}
  onToggleFilters={() => setShowFilters(!showFilters)}
  filtersContent={<FiltersPanel />}
>
  <div className="grid grid-cols-3 gap-4">
    {items.map(item => <ItemCard key={item.id} {...item} />)}
  </div>
</MainPageLayout>
```

### Notes

- MainPageLayout automatically handles responsive layout (max-w-7xl, px-4/sm:px-6/lg:px-8)
- Hero mode renders DarkHeroSection above content for dramatic presentation
- Search bar and filters are optional - only render if callbacks provided
- Loading state shows centered spinner with "Loading..." text
- Error state shows red alert box with error message
- Results count automatically formats with i18n "Showing X items" pattern
