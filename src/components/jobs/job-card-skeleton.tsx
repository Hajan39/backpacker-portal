const KEYS = ["a", "b", "c", "d", "e", "f"];

export function JobCardSkeletons({ count = 4 }: { count?: number }) {
  return KEYS.slice(0, count).map((key) => (
    <div
      aria-hidden="true"
      className="h-44 animate-pulse space-y-3 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm"
      data-testid="job-skeleton"
      key={key}
    >
      <div className="h-5 w-3/4 rounded bg-slate-200" />
      <div className="h-4 w-1/3 rounded bg-slate-200" />
      <div className="h-4 w-1/2 rounded bg-slate-200" />
      <div className="h-4 w-1/4 rounded bg-slate-200" />
    </div>
  ));
}
