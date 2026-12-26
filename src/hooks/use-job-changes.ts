import type { User } from "@supabase/supabase-js";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { JobsService } from "@/services/jobs/jobs-service";
import { refresh } from "@/settings/refresh";
import type { CreateJobData, UpdateJobData } from "@/types/jobs";
import type { UserProfile } from "@/types/user";

/**
 * Posting, changing and deleting a job. An error reaches the caller, so that a
 * failed save is never taken for a success.
 */
export function useJobChanges() {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: (change: () => Promise<unknown>) => change(),
    onSuccess: () => refresh(queryClient, "jobs"),
  });

  return {
    loading: isPending,
    createJob: (
      data: CreateJobData,
      user: User | null,
      profile: UserProfile | null
    ) => mutateAsync(() => JobsService.createJob(data, user, profile)),
    updateJob: (
      id: string,
      data: UpdateJobData,
      user: User | null,
      profile: UserProfile | null
    ) => mutateAsync(() => JobsService.updateJob(id, data, user, profile)),
    deleteJob: (id: string, user: User | null, profile: UserProfile | null) =>
      mutateAsync(() => JobsService.deleteJob(id, user, profile)),
  };
}
