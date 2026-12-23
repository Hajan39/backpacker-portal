/** `valid_until` is the last day an ad is shown. */
export const isJobExpired = (job: { valid_until?: string | null }): boolean =>
  !!job.valid_until && job.valid_until < new Date().toISOString().slice(0, 10);
