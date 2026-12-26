const MAX = 99;

/** The number of unread things in the corner of an icon. */
export function CountBadge({ count }: { count: number }) {
  return count > 0 ? (
    <span className="absolute top-0 right-0 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 font-bold text-danger-foreground text-xs">
      {count > MAX ? `${MAX}+` : count}
    </span>
  ) : null;
}
