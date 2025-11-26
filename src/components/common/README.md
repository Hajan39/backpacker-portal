# Reusable Layout Components

This directory contains reusable components for creating consistent page layouts across the application.

## Components

### 1. DarkHeroSection

A dark gradient hero section with animated background icons and centered content.

**Location:** `src/components/common/dark-hero-section.tsx`

**Usage:**
```tsx
import { DarkHeroSection } from "@/components/common/dark-hero-section";
import { Globe, Users, Briefcase } from "lucide-react";
import { Button } from "@ui/button";

<DarkHeroSection
  badge="New Feature"
  title="Welcome to Backpacker Portal"
  subtitle="Your adventure starts here"
  description="Find jobs, buy gear, and connect with travelers worldwide"
  animatedIcons={[
    { Icon: Globe, position: "top-10 left-10", animationClass: "animate-float" },
    { Icon: Users, position: "bottom-20 right-10", animationClass: "animate-pulse" }
  ]}
  actions={
    <>
      <Button size="lg">Get Started</Button>
      <Button variant="outline" size="lg">Learn More</Button>
    </>
  }
/>
```

**Props:**
- `title` (string, required): Main heading
- `subtitle?` (string): Subheading in amber color
- `badge?` (string): Badge text above title
- `description?` (string | ReactNode): Paragraph below title (supports complex content)
- `backgroundImage?` (string): Background image path (default: "/images/backpacker.webp")
- `animatedIcons?` (array): Array of animated icons with position and animation class
- `actions?` (ReactNode): CTA buttons or other action elements
- `children?` (ReactNode): Additional custom content

**Used in:**
- `homepage.tsx`
- `about-page.tsx`
- `contact-page.tsx`
- `help-page.tsx`
- `feedback-page.tsx`
- `privacy-policy-page.tsx`
- `terms-of-service-page.tsx`
- `cookies-page.tsx`

---

### 2. TwoColumnInfoGrid

A two-column grid for displaying side-by-side information boxes with consistent styling.

**Location:** `src/components/common/two-column-info-grid.tsx`

**Usage:**
```tsx
import { TwoColumnInfoGrid } from "@/components/common/two-column-info-grid";

<TwoColumnInfoGrid
  boxes={[
    {
      title: "What you keep",
      content: (
        <ul className="space-y-1">
          <li>• Content you create</li>
          <li>• Your photos</li>
        </ul>
      ),
      variant: "amber",
    },
    {
      title: "What we keep",
      content: "The platform and design",
      variant: "slate",
    },
  ]}
/>
```

**Props:**
- `boxes` (array, required): Exactly 2 info boxes
  - `title` (string): Box heading
  - `content` (string | ReactNode): Box content (text or complex elements)
  - `variant?` ("amber" | "slate"): Color scheme (default: "amber")

**Variants:**
- `amber`: Amber background/borders for highlighted/primary content
- `slate`: Slate background/borders for secondary content

**Used in:**
- `cookies-page.tsx` (Cookie Management section)
- `terms-of-service-page.tsx` (Intellectual Property section)

---

### 3. ContentCard

A reusable white card with rounded corners, border, and shadow for displaying content sections. Supports optional header with icon, customizable max-width, and flexible content layout.

**Location:** `src/components/common/content-card.tsx`

**Usage:**
```tsx
import { ContentCard } from "@/components/common/content-card";
import { Settings, Cookie } from "lucide-react";

// With separated header
<ContentCard
  title="Cookie Management"
  icon={Settings}
  maxWidth="4xl"
  separateHeader
  className="mb-16"
>
  <p>Manage your cookie preferences...</p>
</ContentCard>

// With icon and title inline
<ContentCard
  title="Introduction"
  icon={Cookie}
  maxWidth="4xl"
  className="mb-16"
>
  <p>Welcome to our cookie policy...</p>
</ContentCard>

// Content only (no title)
<ContentCard maxWidth="4xl" className="mt-16">
  <div className="text-center">
    <h3>Custom content here</h3>
  </div>
</ContentCard>
```

**Props:**
- `title?` (string | ReactNode): Card heading
- `icon?` (LucideIcon): Icon component from lucide-react
- `children` (ReactNode, required): Card content
- `maxWidth?` ("4xl" | "6xl" | "none"): Maximum width with auto margins (default: "4xl")
- `separateHeader?` (boolean): Separate header from content with border (default: false)
- `className?` (string): Additional wrapper classes (e.g., "mb-16", "mt-8")

**Layout Variants:**
- `separateHeader={true}`: Header with border-bottom, icon next to title (h3)
- `separateHeader={false}` with icon: Large icon (h-8 w-8) with title (h2) in flex layout
- No title: Just content with padding

**Used in:**
- `cookies-page.tsx` (Introduction, Cookie Management, Third-Party Cookies, Contact)
- `terms-of-service-page.tsx` (Introduction, Intellectual Property, Limitation of Liability, Contact, Updates)
- Can be used in any page requiring consistent card styling

---

### 4. FeatureCard & FeatureGrid
- `feedback-page.tsx`
- All legal pages (privacy, terms, cookies)

---

### 2. FeatureCard & FeatureGrid

Feature cards with icons and descriptions, and a grid container for displaying them.

**Location:** `src/components/common/feature-card.tsx`

**Usage:**
```tsx
import { FeatureGrid } from "@/components/common/feature-card";
import { Briefcase, Car, Users } from "lucide-react";

const features = [
  {
    icon: <Briefcase className="h-8 w-8" />,
    title: "Find Jobs",
    description: "Discover travel jobs worldwide",
    iconBgColor: "bg-amber-50",
    iconColor: "text-amber-600"
  },
  {
    icon: <Car className="h-8 w-8" />,
    title: "Buy Vehicles",
    description: "Find your perfect travel vehicle"
  }
];

<FeatureGrid
  features={features}
  columns={3}
  variant="default"
  title="Our Features"
  subtitle="Everything you need for your journey"
/>
```

**FeatureCard Props:**
- `icon` (ReactNode, required): Icon element (usually from Lucide)
- `title` (string, required): Card title
- `description` (string, required): Card description
- `iconBgColor?` (string): Background color for icon container (default: "bg-amber-50")
- `iconColor?` (string): Icon color class (default: "text-amber-600")
- `variant?` ("default" | "compact"): Card size variant

**FeatureGrid Props:**
- `features` (array, required): Array of feature objects
- `columns?` (2 | 3 | 4): Number of columns (default: 3)
- `variant?` ("default" | "compact"): Card size variant
- `title?` (string): Section title
- `subtitle?` (string): Section subtitle

**Grid Layouts:**
- `columns={2}`: `md:grid-cols-2`
- `columns={3}`: `md:grid-cols-2 lg:grid-cols-3` (default)
- `columns={4}`: `md:grid-cols-2 lg:grid-cols-4`

**Used in:**
- `homepage.tsx` (features, quick navigation)
- `about-page.tsx` (features, mission, values)
- `help-page.tsx` (categories)

---

### 3. StatsSection

Display statistics with icons in a grid layout.

**Location:** `src/components/common/stats-section.tsx`

**Usage:**
```tsx
import { StatsSection } from "@/components/common/stats-section";
import { Globe, Users, Briefcase, Car } from "lucide-react";

const stats = [
  {
    icon: <Globe className="h-6 w-6" />,
    value: "50+",
    label: "Countries",
    iconColor: "text-amber-600"
  },
  {
    icon: <Users className="h-6 w-6" />,
    value: "10,000+",
    label: "Active Users"
  }
];

<StatsSection
  stats={stats}
  title="Our Impact"
  subtitle="Join thousands of travelers worldwide"
  backgroundColor="bg-slate-50"
/>
```

**StatItem Props:**
- `icon` (ReactNode, required): Icon element
- `value` (string, required): Statistic value (e.g., "50+", "10,000+")
- `label` (string, required): Stat description
- `iconColor?` (string): Icon color class (default: "text-amber-600")

**StatsSection Props:**
- `stats` (array, required): Array of stat objects
- `title?` (string): Section title
- `subtitle?` (string): Section subtitle
- `backgroundColor?` (string): Background color class (default: "bg-slate-50")

**Layout:** Always displays as 4 columns on desktop (`grid-cols-2 md:grid-cols-4`)

**Used in:**
- `homepage.tsx`
- `about-page.tsx`

---

## Design System

All components follow the unified design system:

**Colors:**
- **Dark sections:** `bg-linear-to-br from-slate-800 via-slate-700 to-slate-900`
- **Light sections:** `bg-white` or `bg-linear-to-b from-slate-50 to-white`
- **Accent color:** `bg-linear-to-br from-amber-500 to-amber-600`
- **Headings:** `text-slate-800`
- **Body text:** `text-slate-600`
- **Borders:** `border-slate-200`
- **Hover borders:** `border-amber-300`

**Icon Colors:**
- Primary: `text-amber-600` with `bg-amber-50` background
- Secondary: `text-slate-600` with `bg-slate-50` background

**Typography:**
- Hero titles: `text-5xl md:text-7xl font-bold text-white`
- Section titles: `text-4xl font-bold text-slate-800`
- Card titles: `text-xl font-semibold text-slate-800`
- Body text: `text-sm text-slate-600`

---

## Migration Guide

### Before (Old Pattern):
```tsx
<section className="relative overflow-hidden bg-linear-to-br from-slate-800 via-slate-700 to-slate-900">
  <div className="absolute inset-0">
    <img src="/images/backpacker.webp" className="h-full w-full object-cover opacity-10" />
    <div className="absolute inset-0 bg-linear-to-br from-slate-800/95 via-slate-700/95 to-slate-900/95" />
  </div>
  <div className="absolute inset-0 z-10 opacity-10">
    <div className="absolute top-10 left-10 animate-float">
      <Globe className="h-16 w-16 text-white" />
    </div>
  </div>
  <div className="relative z-20 px-4 py-24">
    <div className="container mx-auto max-w-4xl text-center">
      <h1 className="mb-6 font-bold text-5xl text-white md:text-7xl">
        About Us
      </h1>
      <p className="mx-auto mb-8 max-w-2xl text-slate-200 text-xl">
        Learn about our mission
      </p>
    </div>
  </div>
</section>
```

### After (New Pattern):
```tsx
<DarkHeroSection
  title="About Us"
  description="Learn about our mission"
  animatedIcons={[
    { Icon: Globe, position: "top-10 left-10" }
  ]}
/>
```

**Lines of code:** ~30 → ~6 (80% reduction)

---

## Example: Refactored About Page

See `src/pages/info/about-page-refactored.tsx` for a complete example showing how to use all three components together.

**Before:** 257 lines with repetitive HTML
**After:** ~175 lines with reusable components (32% reduction)

**Benefits:**
- ✅ Consistent design across all pages
- ✅ Easier to maintain and update
- ✅ Less code duplication
- ✅ Type-safe props
- ✅ Accessible by default
- ✅ Responsive out of the box

---

## Future Improvements

Consider creating these additional components:

1. **CTASection** - Call-to-action sections with background gradients
2. **TestimonialCard** - User testimonials with avatars
3. **PricingCard** - Pricing tiers (if needed)
4. **TimelineSection** - Company milestones/history
5. **TeamMemberCard** - Team member profiles

---

## Notes

- All components use Tailwind CSS v4 (`bg-linear-to-*` instead of `bg-gradient-to-*`)
- Icons are passed as ReactNode elements (already rendered with className)
- All components are fully typed with TypeScript
- Components follow Ultracite (Biome) code style
