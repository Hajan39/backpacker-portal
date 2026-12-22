import { useQuery } from "@tanstack/react-query";
import { JobsService } from "@/services/jobs/jobs-service";

const FACETS_STALE_MS = 10 * 60 * 1000;

/** Counts shown next to filters. `data` stays undefined if the RPC fails. */
export function useJobFacets() {
  return useQuery({
    queryKey: ["job-facets"],
    queryFn: () => JobsService.getFacets(),
    staleTime: FACETS_STALE_MS,
    retry: false,
  });
}
