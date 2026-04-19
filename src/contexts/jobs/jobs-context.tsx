import { JobsService } from "@services/jobs/jobs-service";
import type { User } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import type {
  CreateJobData,
  Job,
  JobFilters,
  JobsServiceError,
  UpdateJobData,
} from "@/types/jobs";
import type { UserProfile } from "@/types/user";
import { AuthorizationError } from "@/utils/auth-utils";

type JobsContextType = {
  jobs: Job[];
  loading: boolean;
  error: string | null;
  // Read operations (public access)
  getAllJobs: (filters?: JobFilters) => Promise<void>;
  getJobById: (id: string) => Promise<Job | null>;
  searchJobs: (query: string, filters?: JobFilters) => Promise<void>;
  // Write operations (requires JOB_POSTER role)
  createJob: (
    jobData: CreateJobData,
    user: User | null,
    userProfile: UserProfile | null
  ) => Promise<Job | null>;
  updateJob: (
    jobId: string,
    updateData: UpdateJobData,
    user: User | null,
    userProfile: UserProfile | null
  ) => Promise<Job | null>;
  deleteJob: (
    jobId: string,
    user: User | null,
    userProfile: UserProfile | null
  ) => Promise<boolean>;
  // Utility
  clearError: () => void;
  // React Query specific
  refetchJobs: () => Promise<void>;
};

type JobsProviderProps = {
  children: ReactNode;
};

const JobsContext = createContext<JobsContextType | undefined>(undefined);

export const useJobs = (): JobsContextType => {
  const context = useContext(JobsContext);
  if (context === undefined) {
    throw new Error("useJobs must be used within a JobsProvider");
  }
  return context;
};

export const JobsProvider: React.FC<JobsProviderProps> = ({ children }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Default query for jobs list (can be overridden by getAllJobs/searchJobs)
  const [currentFilters, setCurrentFilters] = useState<JobFilters | undefined>(
    undefined
  );
  const [currentSearchQuery, setCurrentSearchQuery] = useState<
    string | undefined
  >(undefined);

  // Main jobs query
  const {
    data: jobs = [],
    isLoading: jobsLoading,
    error: jobsError,
    refetch: refetchJobsQuery,
  } = useQuery<Job[], Error>({
    queryKey: ["jobs", currentFilters, currentSearchQuery],
    queryFn: () => {
      if (currentSearchQuery) {
        return JobsService.searchJobs(currentSearchQuery, currentFilters);
      }
      return JobsService.getAllJobs(currentFilters);
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Individual job query (for getJobById)
  const [jobIdToFetch, setJobIdToFetch] = useState<string | null>(null);
  const {
    data: _singleJob,
    isLoading: singleJobLoading,
    error: singleJobError,
  } = useQuery<Job | null, Error>({
    queryKey: ["job", jobIdToFetch],
    queryFn: () => {
      if (!jobIdToFetch) {
        return null;
      }
      return JobsService.getJobById(jobIdToFetch);
    },
    enabled: !!jobIdToFetch,
    staleTime: 1000 * 60 * 5,
  });

  // Create job mutation
  const createJobMutation = useMutation({
    mutationFn: async ({
      jobData,
      user,
      userProfile,
    }: {
      jobData: CreateJobData;
      user: User | null;
      userProfile: UserProfile | null;
    }) => JobsService.createJob(jobData, user, userProfile),
    onSuccess: () => {
      // Invalidate and refetch jobs queries
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
    },
    onError: (error) => {
      console.error("[JobsContext] Error creating job:", error);
    },
  });

  // Update job mutation
  const updateJobMutation = useMutation({
    mutationFn: async ({
      jobId,
      updateData,
      user,
      userProfile,
    }: {
      jobId: string;
      updateData: UpdateJobData;
      user: User | null;
      userProfile: UserProfile | null;
    }) => JobsService.updateJob(jobId, updateData, user, userProfile),
    onSuccess: (_, variables) => {
      // Invalidate and refetch jobs queries
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["job", variables.jobId] });
      queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
    },
    onError: (error) => {
      console.error("[JobsContext] Error updating job:", error);
    },
  });

  // Delete job mutation
  const deleteJobMutation = useMutation({
    mutationFn: async ({
      jobId,
      user,
      userProfile,
    }: {
      jobId: string;
      user: User | null;
      userProfile: UserProfile | null;
    }) => {
      await JobsService.deleteJob(jobId, user, userProfile);
      return jobId;
    },
    onSuccess: () => {
      // Invalidate and refetch jobs queries
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
    },
    onError: (error) => {
      console.error("[JobsContext] Error deleting job:", error);
    },
  });

  const handleError = useCallback(
    (err: unknown): string => {
      console.error("Jobs context error:", err);

      if (err instanceof AuthorizationError) {
        return `${t("jobs.errors.insufficientPermissions", "Insufficient permissions:")} ${err.message}`;
      }
      if (err instanceof Error) {
        const jobsError = err as JobsServiceError;
        switch (jobsError.code) {
          case "NOT_FOUND":
            return t("jobs.errors.jobNotFound", "Job posting not found");
          case "UNAUTHORIZED":
            return t(
              "jobs.errors.noPermission",
              "You don't have permission for this action"
            );
          case "VALIDATION_ERROR":
            return t("jobs.errors.invalidData", "Invalid data");
          default:
            return t(
              "jobs.errors.unexpectedError",
              "An unexpected error occurred"
            );
        }
      }
      return t("jobs.errors.unexpectedError", "An unexpected error occurred");
    },
    [t]
  );

  // Derive error from queries and mutations
  const error = useMemo(() => {
    if (jobsError?.message) {
      return jobsError.message;
    }
    if (singleJobError?.message) {
      return singleJobError.message;
    }
    if (createJobMutation.error) {
      return handleError(createJobMutation.error);
    }
    if (updateJobMutation.error) {
      return handleError(updateJobMutation.error);
    }
    if (deleteJobMutation.error) {
      return handleError(deleteJobMutation.error);
    }
    return null;
  }, [
    jobsError,
    singleJobError,
    createJobMutation.error,
    updateJobMutation.error,
    deleteJobMutation.error,
    handleError,
  ]);

  // Derive loading state
  const loading =
    jobsLoading ||
    singleJobLoading ||
    createJobMutation.isPending ||
    updateJobMutation.isPending ||
    deleteJobMutation.isPending;

  const clearError = useCallback(() => {
    // Errors are managed by React Query, but we can reset mutations
    createJobMutation.reset();
    updateJobMutation.reset();
    deleteJobMutation.reset();
  }, [createJobMutation, updateJobMutation, deleteJobMutation]);

  // Read operations (public access)
  const getAllJobs = useCallback(
    async (filters?: JobFilters) => {
      setCurrentFilters(filters);
      setCurrentSearchQuery(undefined);
      await refetchJobsQuery();
    },
    [refetchJobsQuery]
  );

  const getJobById = useCallback(
    async (id: string): Promise<Job | null> => {
      setJobIdToFetch(id);
      // Wait for query to complete
      const result = await queryClient.fetchQuery({
        queryKey: ["job", id],
        queryFn: () => JobsService.getJobById(id),
      });
      return result;
    },
    [queryClient]
  );

  const searchJobs = useCallback(
    async (query: string, filters?: JobFilters) => {
      setCurrentSearchQuery(query);
      setCurrentFilters(filters);
      await refetchJobsQuery();
    },
    [refetchJobsQuery]
  );

  // Write operations (requires JOB_POSTER role)
  const createJob = useCallback(
    async (
      jobData: CreateJobData,
      user: User | null,
      userProfile: UserProfile | null
    ): Promise<Job | null> => {
      try {
        const result = await createJobMutation.mutateAsync({
          jobData,
          user,
          userProfile,
        });
        return result;
      } catch (_err) {
        return null;
      }
    },
    [createJobMutation]
  );

  const updateJob = useCallback(
    async (
      jobId: string,
      updateData: UpdateJobData,
      user: User | null,
      userProfile: UserProfile | null
    ): Promise<Job | null> => {
      try {
        const result = await updateJobMutation.mutateAsync({
          jobId,
          updateData,
          user,
          userProfile,
        });
        return result;
      } catch (_err) {
        return null;
      }
    },
    [updateJobMutation]
  );

  const deleteJob = useCallback(
    async (
      jobId: string,
      user: User | null,
      userProfile: UserProfile | null
    ): Promise<boolean> => {
      try {
        await deleteJobMutation.mutateAsync({
          jobId,
          user,
          userProfile,
        });
        return true;
      } catch (_err) {
        return false;
      }
    },
    [deleteJobMutation]
  );

  const refetchJobs = useCallback(async () => {
    await refetchJobsQuery();
  }, [refetchJobsQuery]);

  const value: JobsContextType = {
    jobs,
    loading,
    error,
    getAllJobs,
    getJobById,
    searchJobs,
    createJob,
    updateJob,
    deleteJob,
    clearError,
    refetchJobs,
  };

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
};
