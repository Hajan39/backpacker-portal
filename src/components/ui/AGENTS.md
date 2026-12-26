# src/components/ui: shared parts from shadcn/ui

[docs/ui-rules.md](../../../docs/ui-rules.md) says when to use which component,
[docs/design-system.md](../../../docs/design-system.md) which colours exist.

- Look here first. What is missing is added with `npx shadcn@latest add <name>`,
  then gets our colours, sizes and texts. Keep its file name and API.
- Only this folder imports `@radix-ui/*`.
- A part that shadcn does not have needs a reason in the pull request. Parts of one
  feature belong in the folder of that feature.
- Variants are in `cva`. Do not add uses of `primary`, `amber`, `success`, `error`
  or `warning` of `Button`; they are being removed.
- Colours by meaning only: `bg-danger`, never `bg-red-600`.
- Join classes with `cn()` and pass `className` last, so the caller can place the
  part.
- What is tapped is at least 44 px high on a phone. Fields have 16 px text there.
- Nothing here knows about Supabase, routes or a feature.

From `src/components/ui/badge.tsx`:

```tsx
function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
```

A change here shows on every page. Run
`npx vitest run src/components/ui tests/unit/ui-rules.test.ts tests/unit/theme.test.ts`
and attach photographs before and after at 390 and 1280 px.
