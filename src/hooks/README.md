# Lists that load page by page

`useInfiniteQueryPagination` in `use-infinite-query.ts` reads the pages,
`InfiniteScrollContainer` in `src/components/common` shows them. Used by jobs,
adverts, people, trips and stories; `src/pages/marketplace/jobs-page.tsx` is the
one to look at.

- The first three pages load while scrolling, then there is a button. Otherwise
  nobody could reach the footer.
- When the next page fails, what is loaded stays and there is a button to try it
  again. `isError` is only for a list that has nothing to show;
  `isNextPageError` is the other case.
- Filters belong to the query key, so a change starts at the first page. A list
  that filters in the browser gives no `pages` while it does.
- The service takes `offset` and `limit` and has to sort by something unique at
  the end (`.order("id")`). Rows with the same time would otherwise repeat or
  get lost between pages.
- "Back" returns to the same place: the router remembers it
  (`scrollRestoration` in `src/main.tsx`), and React Query still has the pages.

After a change call `refresh()` from `src/settings/refresh.ts`. It knows every
list that shows the thing.
