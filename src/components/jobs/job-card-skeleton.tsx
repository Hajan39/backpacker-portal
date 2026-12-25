const KEYS = ["a", "b", "c", "d", "e", "f"];

export function JobCardSkeletons({ count = 4 }: { count?: number }) {
  return KEYS.slice(0, count).map((key) => (
    <div
      aria-hidden="true"
      className="h-44 animate-pulse space-y-3 rounded-2xl border border-border bg-card p-5 shadow-sm"
      data-testid="job-skeleton"
      key={key}
    >
      <div className="h-5 w-3/4 rounded bg-muted-strong" />
      <div className="h-4 w-1/3 rounded bg-muted-strong" />
      <div className="h-4 w-1/2 rounded bg-muted-strong" />
      <div className="h-4 w-1/4 rounded bg-muted-strong" />
    </div>
  ));
}
