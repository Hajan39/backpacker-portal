# Infinite Scroll Implementation Guide

## Overview

This project now implements **infinite scroll pagination** using **TanStack Query** across all major listing pages:

- ✅ **Jobs Page** - Browse job offers with infinite scroll
- ✅ **Community Page** - Explore traveler profiles
- ✅ **Listings Page** - Marketplace items (vehicles, gear)
- ✅ **Travel Page** - Travel plans

## Architecture

### Core Components

#### 1. **`useInfiniteQueryPagination` Hook**
Location: `src/hooks/use-infinite-query.ts`

Universal hook for infinite scroll with TanStack Query:

```tsx
const { data, loadMore, hasNextPage, isLoading, isFetchingNextPage } =
  useInfiniteQueryPagination({
    queryKey: ["items"],
    queryFn: ({ offset, limit, filters }) => api.getItems({ offset, limit, ...filters }),
    pageSize: 20,
    filters: { category: "tech" },
  });
```

**Features:**
- Automatic page management
- Built-in caching & refetching
- Type-safe filters
- Configurable page size
- Loading states

#### 2. **`InfiniteScrollContainer` Component**
Location: `src/components/common/infinite-scroll-container.tsx`

Wrapper component for automatic infinite scroll:

```tsx
<InfiniteScrollContainer
  hasMore={hasNextPage}
  isLoading={isLoading}
  isFetchingNextPage={isFetchingNextPage}
  onLoadMore={loadMore}
>
  {items.map(item => <Card key={item.id} item={item} />)}
</InfiniteScrollContainer>
```

**Features:**
- Intersection Observer for scroll detection
- Custom loading indicators
- End-of-list messages
- Optional "Load More" button
- Grid/List layout wrappers

#### 3. **`useInfiniteScrollTrigger` Hook**
Location: `src/hooks/use-infinite-query.ts`

Low-level hook for custom scroll implementations:

```tsx
const sentinelRef = useInfiniteScrollTrigger(loadMore, {
  threshold: 300, // pixels from bottom
  enabled: true,
  hasMore,
  isLoading,
});
```

### Backend Services

All services now support `offset` and `limit` parameters:

**Jobs Service:**
```typescript
JobsService.getAllJobs({ offset: 0, limit: 20, ...filters })
```

**User Service:**
```typescript
UserService.getPublicProfiles({ offset: 0, limit: 24 })
```

**Travel Service:**
```typescript
TravelService.getPublicPlans({ offset: 0, limit: 12 })
```

**Listings Service:**
```typescript
getActiveListings({ 
  filters, 
  pagination: { offset: 0, limit: 20 } 
})
```

## Implementation Examples

### Basic Infinite Scroll

```tsx
import { useInfiniteQueryPagination } from "@/hooks/use-infinite-query";
import { InfiniteScrollContainer } from "@/components/common/infinite-scroll-container";

function MyPage() {
  const { data, loadMore, hasNextPage, isLoading, isFetchingNextPage } =
    useInfiniteQueryPagination({
      queryKey: ["items"],
      queryFn: ({ offset, limit }) => api.getItems({ offset, limit }),
      pageSize: 20,
    });

  return (
    <InfiniteScrollContainer
      hasMore={hasNextPage}
      isLoading={isLoading}
      isFetchingNextPage={isFetchingNextPage}
      onLoadMore={loadMore}
    >
      {data.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </InfiniteScrollContainer>
  );
}
```

### With Filters & Search

```tsx
const [searchQuery, setSearchQuery] = useState("");
const [filters, setFilters] = useState({ category: "" });

const { data, loadMore, hasNextPage, isLoading, isFetchingNextPage } =
  useInfiniteQueryPagination({
    queryKey: ["items"],
    queryFn: ({ offset, limit, filters }) =>
      api.getItems({ offset, limit, search: searchQuery, ...filters }),
    pageSize: 20,
    filters: { ...filters, search: searchQuery },
  });

// When filters change, TanStack Query automatically refetches
```

### With Grid Layout

```tsx
import { InfiniteScrollGrid } from "@/components/common/infinite-scroll-container";

<InfiniteScrollContainer {...props}>
  <InfiniteScrollGrid>
    {items.map(item => <Card key={item.id} item={item} />)}
  </InfiniteScrollGrid>
</InfiniteScrollContainer>
```

### Load More Button (Instead of Auto-scroll)

```tsx
<InfiniteScrollContainer
  {...props}
  useButton={true} // Shows button instead of auto-loading
>
  {items}
</InfiniteScrollContainer>
```

## TanStack Query Configuration

### Query Keys

Use consistent, hierarchical query keys:

```tsx
["jobs"]                          // All jobs
["jobs", filters]                 // Jobs with filters
["listings", userId, "favorites"] // User's favorite listings
["travel-plans", "my"]            // User's travel plans
["travel-plans", "public"]        // Public travel plans
```

### Cache Management

```tsx
const queryClient = useQueryClient();

// Invalidate and refetch
queryClient.invalidateQueries({ queryKey: ["jobs"] });

// Prefetch next page
await queryClient.prefetchInfiniteQuery({
  queryKey: ["jobs"],
  queryFn: ({ pageParam }) => api.getJobs({ offset: pageParam }),
  initialPageParam: 0,
});
```

## Performance Optimization

### 1. **Stale Time Configuration**

```tsx
useInfiniteQueryPagination({
  queryKey: ["items"],
  queryFn: fetchItems,
  staleTime: 5 * 60 * 1000, // 5 minutes
  cacheTime: 10 * 60 * 1000, // 10 minutes
});
```

### 2. **Client-side Filtering**

For fast operations (search, simple filters), filter on client:

```tsx
const { data: allItems } = useInfiniteQueryPagination({...});

const filteredItems = useMemo(() => 
  allItems.filter(item => item.name.includes(search)),
  [allItems, search]
);
```

### 3. **Lazy Loading Images**

```tsx
<img
  src={item.image}
  loading="lazy"
  alt={item.name}
/>
```

## Testing

### Manual Testing Checklist

- [ ] **Scroll to Bottom**: Verify next page loads automatically
- [ ] **Loading States**: Check initial load spinner
- [ ] **Loading More**: Check "loading more" indicator
- [ ] **End of List**: Verify end message appears
- [ ] **Filters**: Change filters and verify refetch
- [ ] **Search**: Type search query and verify refetch
- [ ] **Empty State**: Remove all items and check empty state
- [ ] **Error State**: Simulate API error and check error display
- [ ] **Network Offline**: Test offline behavior
- [ ] **Fast Scrolling**: Rapid scroll to test debouncing
- [ ] **Browser Back**: Navigate away and back (cache should work)

### Unit Testing

```tsx
import { renderHook, waitFor } from "@testing-library/react";
import { useInfiniteQueryPagination } from "@/hooks/use-infinite-query";

test("loads initial data", async () => {
  const { result } = renderHook(() =>
    useInfiniteQueryPagination({
      queryKey: ["test"],
      queryFn: mockFetch,
      pageSize: 10,
    })
  );

  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(result.current.data).toHaveLength(10);
});
```

## Migration from Old Pattern

### Before

```tsx
const [items, setItems] = useState([]);
const [loading, setLoading] = useState(false);
const [page, setPage] = useState(0);

useEffect(() => {
  const load = async () => {
    setLoading(true);
    const data = await api.getItems({ page });
    setItems((prev) => [...prev, ...data]);
    setLoading(false);
  };
  load();
}, [page]);
```

### After

```tsx
const { data: items, loadMore, isLoading } = useInfiniteQueryPagination({
  queryKey: ["items"],
  queryFn: ({ offset, limit }) => api.getItems({ offset, limit }),
});
```

**Benefits:**
- ✅ Automatic caching
- ✅ Background refetching
- ✅ Error handling
- ✅ Loading states
- ✅ Optimistic updates
- ✅ Less boilerplate

## Cursor AI Configuration

Added `.cursor/rules/tanstack.mdc` with guidelines for:

- **TanStack Router** - File-based routing
- **TanStack Query** - Server state management
- **TanStack Table** - Headless tables
- **TanStack Form** - Type-safe forms

The AI will now automatically prefer TanStack libraries and patterns.

## Best Practices

### 1. **Always Use Query Keys**

```tsx
// ✅ Good
queryKey: ["jobs", { category, location }]

// ❌ Bad
queryKey: ["data"]
```

### 2. **Handle Loading States**

```tsx
if (isLoading) return <Skeleton />;
if (isError) return <Error error={error} />;
return <Content data={data} />;
```

### 3. **Optimize Page Sizes**

- **20-50 items**: Standard lists
- **10-20 items**: Cards with images
- **50-100 items**: Simple text

### 4. **Use Meaningful Query Keys**

Include all dependencies:

```tsx
queryKey: ["items", filters, searchQuery]
```

### 5. **Invalidate Queries After Mutations**

```tsx
const mutation = useMutation({
  mutationFn: createItem,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["items"] });
  },
});
```

## Troubleshooting

### Issue: Duplicate items

**Solution:** Check backend pagination logic. Ensure `offset` and `limit` are applied correctly.

### Issue: Infinite loading loop

**Solution:** Verify `getNextPageParam` returns `undefined` when done.

### Issue: Data not updating

**Solution:** Check query keys. Must include all filter dependencies.

### Issue: Slow performance

**Solution:** 
1. Reduce page size
2. Enable staleTime
3. Use client-side filtering for simple operations

## File Structure

```
src/
├── hooks/
│   ├── use-infinite-query.ts           # Main hook
│   └── README.md                         # Hooks documentation
├── components/
│   └── common/
│       └── infinite-scroll-container.tsx # Container component
├── services/
│   ├── jobs/jobs-service.ts             # Updated with pagination
│   ├── user/user-service.ts             # Updated with pagination
│   ├── travel/travel-service.ts         # Updated with pagination
│   └── listings/listings-service.ts     # Updated with pagination
├── pages/
│   ├── marketplace/
│   │   ├── jobs-page.tsx                # ✅ Infinite scroll
│   │   └── listings-page.tsx            # ✅ Infinite scroll
│   ├── community-page.tsx               # ✅ Infinite scroll
│   └── travel/
│       └── travel-page.tsx              # ✅ Infinite scroll
└── .cursor/
    └── rules/
        └── tanstack.mdc                  # AI configuration
```

## Additional Resources

- [TanStack Query Docs](https://tanstack.com/query/latest)
- [Infinite Queries Guide](https://tanstack.com/query/latest/docs/react/guides/infinite-queries)
- [Hook Documentation](./src/hooks/README.md)
- [Practical React Query](https://tkdodo.eu/blog/practical-react-query)

## Next Steps

1. ✅ All major pages have infinite scroll
2. ✅ Backend services support pagination
3. ✅ Documentation complete
4. ⏳ Add E2E tests for infinite scroll
5. ⏳ Monitor performance metrics
6. ⏳ Gather user feedback

---

**Implementation Date:** November 29, 2025  
**Version:** 1.0.0  
**Status:** ✅ Complete

