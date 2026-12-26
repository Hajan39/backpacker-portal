/** `valid_until` is the last day an ad is shown; it can be closed before. */
export const isJobExpired = (job: {
  valid_until?: string | null;
  closed_at?: string | null;
}): boolean =>
  !!job.closed_at ||
  (!!job.valid_until &&
    job.valid_until < new Date().toISOString().slice(0, 10));
