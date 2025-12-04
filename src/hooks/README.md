# Hooks Documentation

## Infinite Query Pagination

This project uses TanStack Query for server state management with infinite scroll pagination.

### `useInfiniteQueryPagination`

Universal hook for implementing infinite scroll with TanStack Query.

#### Basic Usage

```tsx
import { useInfiniteQueryPagination } from "@/hooks/use-infinite-query";
import { JobsService } from "@/services/jobs/jobs-service";

function JobsPage() {
  const { data, loadMore, hasNextPage, isLoading, isFetchingNextPage } =
    useInfiniteQueryPagination({
      queryKey: ["jobs"],
      queryFn: ({ offset, limit, filters }) =>
        JobsService.getAllJobs({ offset, limit, ...filters }),
      pageSize: 20,
      filters: { category: "tech" },
    });

  return (
    <InfiniteScrollContainer
      hasMore={hasNextPage}
      isLoading={isLoading}
      isFetchingNextPage={isFetchingNextPage}
      onLoadMore={loadMore}
    >
      {data.map((job) => (
        <JobCard key={job.id} job={job} />
      ))}
    </InfiniteScrollContainer>
  );
}
```

#### Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `queryKey` | `string[]` | **required** | Unique query key for caching |
| `queryFn` | `function` | **required** | Function that fetches data |
| `pageSize` | `number` | `20` | Items per page |
| `filters` | `object` | `undefined` | Filters to apply |
| `enabled` | `boolean` | `true` | Enable/disable query |
| `staleTime` | `number` | `300000` | Time data is fresh (5 min) |
| `cacheTime` | `number` | `600000` | Time to keep in cache (10 min) |

#### Return Values

| Property | Type | Description |
|----------|------|-------------|
| `data` | `TData[]` | Flattened array of all items |
| `totalItems` | `number` | Total items loaded |
| `isLoading` | `boolean` | Initial loading state |
| `isFetchingNextPage` | `boolean` | Loading next page |
| `hasNextPage` | `boolean` | More pages available |
| `isError` | `boolean` | Error occurred |
| `error` | `Error` | Error object |
| `loadMore` | `function` | Load next page |
| `refetch` | `function` | Refetch all data |

### `useInfiniteScrollTrigger`

Automatically triggers loading when user scrolls near bottom.

```tsx
import { useInfiniteScrollTrigger } from "@/hooks/use-infinite-query";

function MyList({ loadMore, hasMore, isLoading }) {
  const sentinelRef = useInfiniteScrollTrigger(loadMore, {
    threshold: 300,
    enabled: true,
    hasMore,
    isLoading,
  });

  return (
    <div>
      {items.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
      <div ref={sentinelRef} />
    </div>
  );
}
```

## Components

### `InfiniteScrollContainer`

Wrapper component that handles infinite scroll logic.

```tsx
<InfiniteScrollContainer
  hasMore={hasNextPage}
  isLoading={isLoading}
  isFetchingNextPage={isFetchingNextPage}
  onLoadMore={loadMore}
  threshold={300}
  useButton={false}
  endMessage={<div>End of list</div>}
>
  {items.map((item) => (
    <ItemCard key={item.id} item={item} />
  ))}
</InfiniteScrollContainer>
```

#### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `ReactNode` | **required** | Items to render |
| `onLoadMore` | `function` | **required** | Load more callback |
| `hasMore` | `boolean` | **required** | More items available |
| `isLoading` | `boolean` | `false` | Initial loading |
| `isFetchingNextPage` | `boolean` | `false` | Loading next page |
| `threshold` | `number` | `300` | Distance to trigger (px) |
| `useButton` | `boolean` | `false` | Show "Load More" button |
| `endMessage` | `ReactNode` | Default | End of list message |
| `loadingComponent` | `ReactNode` | Default | Loading indicator |

### `InfiniteScrollGrid` / `InfiniteScrollList`

Layout wrappers for grid or list views.

```tsx
// Grid layout
<InfiniteScrollGrid>
  {items.map((item) => (
    <Card key={item.id} {...item} />
  ))}
</InfiniteScrollGrid>

// List layout
<InfiniteScrollList>
  {items.map((item) => (
    <ListItem key={item.id} {...item} />
  ))}
</InfiniteScrollList>
```

## Backend Service Requirements

Services must support `offset` and `limit` parameters:

```typescript
// Example service function
async function getItems(options: {
  offset: number;
  limit: number;
  filters?: Record<string, unknown>;
}): Promise<Item[]> {
  const { offset, limit, filters } = options;

  let query = supabase
    .from("items")
    .select("*")
    .range(offset, offset + limit - 1);

  // Apply filters
  if (filters?.category) {
    query = query.eq("category", filters.category);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}
```

## Best Practices

### 1. Query Keys

Use descriptive, hierarchical query keys:

```tsx
// ✅ Good
queryKey: ["jobs", { category, location }]
queryKey: ["listings", userId, "favorites"]

// ❌ Bad
queryKey: ["data"]
queryKey: [Math.random().toString()]
```

### 2. Page Size

Choose appropriate page sizes:

- **20-50 items**: Standard lists
- **10-20 items**: Cards with images
- **50-100 items**: Simple text lists

### 3. Stale Time

Set based on data update frequency:

```tsx
// Frequently updated (real-time data)
staleTime: 0

// Moderate updates (user profiles)
staleTime: 5 * 60 * 1000 // 5 minutes

// Rarely updated (static data)
staleTime: 60 * 60 * 1000 // 1 hour
```

### 4. Error Handling

Always handle errors gracefully:

```tsx
const { data, isError, error } = useInfiniteQueryPagination({
  queryKey: ["items"],
  queryFn: fetchItems,
});

if (isError) {
  return <ErrorMessage error={error} />;
}
```

### 5. Loading States

Distinguish between initial load and pagination:

```tsx
// Initial loading
if (isLoading) {
  return <Skeleton count={20} />;
}

// Loading more
{isFetchingNextPage && <Spinner />}
```

## Examples

### Example 1: Simple List

```tsx
function SimpleList() {
  const { data, loadMore, hasNextPage, isLoading, isFetchingNextPage } =
    useInfiniteQueryPagination({
      queryKey: ["items"],
      queryFn: ({ offset, limit }) => api.getItems({ offset, limit }),
    });

  return (
    <InfiniteScrollContainer
      hasMore={hasNextPage}
      isLoading={isLoading}
      isFetchingNextPage={isFetchingNextPage}
      onLoadMore={loadMore}
    >
      <InfiniteScrollList>
        {data.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </InfiniteScrollList>
    </InfiniteScrollContainer>
  );
}
```

### Example 2: With Filters

```tsx
function FilteredList() {
  const [filters, setFilters] = useState({ category: "", search: "" });

  const { data, loadMore, hasNextPage, isLoading, isFetchingNextPage } =
    useInfiniteQueryPagination({
      queryKey: ["items"],
      queryFn: ({ offset, limit, filters }) =>
        api.getItems({ offset, limit, ...filters }),
      filters,
    });

  return (
    <>
      <Filters onChange={setFilters} />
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
    </>
  );
}
```

### Example 3: Load More Button

```tsx
function ButtonList() {
  const { data, loadMore, hasNextPage, isFetchingNextPage } =
    useInfiniteQueryPagination({
      queryKey: ["items"],
      queryFn: fetchItems,
    });

  return (
    <InfiniteScrollContainer
      hasMore={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      onLoadMore={loadMore}
      useButton={true} // Show button instead of auto-load
    >
      {data.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </InfiniteScrollContainer>
  );
}
```

## Migration Guide

### From Old Pattern

```tsx
// Old: Manual state management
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

### To New Pattern

```tsx
// New: TanStack Query
const { data, loadMore, isLoading } = useInfiniteQueryPagination({
  queryKey: ["items"],
  queryFn: ({ offset, limit }) => api.getItems({ offset, limit }),
});
```

## Troubleshooting

### Issue: Data not loading

**Solution**: Check that:
1. Service function returns array
2. Query key is correct
3. `enabled` is not false
4. Backend pagination is implemented

### Issue: Duplicate items

**Solution**: Ensure:
1. Items have unique `key` props
2. Backend returns correct offset/limit
3. Not calling `loadMore` multiple times

### Issue: Infinite loading

**Solution**: Verify:
1. `getNextPageParam` returns `undefined` when done
2. Last page has fewer items than `pageSize`
3. Backend returns empty array when no more data

## Additional Resources

- [TanStack Query Docs](https://tanstack.com/query/latest)
- [Infinite Queries Guide](https://tanstack.com/query/latest/docs/react/guides/infinite-queries)
- [React Query Patterns](https://tkdodo.eu/blog/practical-react-query)

