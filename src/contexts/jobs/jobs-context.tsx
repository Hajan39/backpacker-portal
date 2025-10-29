import { JobsService } from '@services/jobs/jobs-service'
import type { User } from '@supabase/supabase-js'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next';
import type {
  CreateJobData,
  Job,
  JobFilters,
  JobsServiceError,
  UpdateJobData,
} from '@/types/jobs';
import type { UserProfile } from '@/types/user';
import { AuthorizationError } from '@/utils/auth-utils';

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
};

type JobsProviderProps = {
  children: ReactNode;
};

const JobsContext = createContext<JobsContextType | undefined>(undefined);

export const useJobs = (): JobsContextType => {
  const context = useContext(JobsContext);
  if (context === undefined) {
    throw new Error('useJobs must be used within a JobsProvider');
  }
  return context;
};

export const JobsProvider: React.FC<JobsProviderProps> = ({ children }) => {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const handleError = useCallback(
    (err: unknown) => {
      console.error('Jobs context error:', err)

      if (err instanceof AuthorizationError) {
        setError(
          `${t('jobs.errors.insufficientPermissions', 'Insufficient permissions:')} ${err.message}`,
        )
      } else if (err instanceof Error) {
        const jobsError = err as JobsServiceError
        switch (jobsError.code) {
          case 'NOT_FOUND':
            setError(t('jobs.errors.jobNotFound', 'Job posting not found'))
            break
          case 'UNAUTHORIZED':
            setError(
              t(
                'jobs.errors.noPermission',
                "You don't have permission for this action",
              ),
            )
            break
          case 'VALIDATION_ERROR':
            setError(t('jobs.errors.invalidData', 'Invalid data'))
            break
          default:
            setError(
              t('jobs.errors.unexpectedError', 'An unexpected error occurred'),
            )
        }
      } else {
        setError(
          t('jobs.errors.unexpectedError', 'An unexpected error occurred'),
        )
      }
    },
    [t],
  )

  // Read operations (public access)
  const getAllJobs = useCallback(
    async (filters?: JobFilters) => {
      console.log('[JobsContext] getAllJobs called with filters:', filters);
      setLoading(true);
      setError(null);

      try {
        const fetchedJobs = await JobsService.getAllJobs(filters);
        console.log('[JobsContext] Fetched jobs:', fetchedJobs.length);
        setJobs(fetchedJobs);
      } catch (err) {
        console.error('[JobsContext] Error fetching jobs:', err);
        handleError(err);
      } finally {
        setLoading(false);
      }
    },
    [handleError]
  );

  const getJobById = useCallback(
    async (id: string): Promise<Job | null> => {
      setLoading(true);
      setError(null);

      try {
        const job = await JobsService.getJobById(id);
        return job;
      } catch (err) {
        handleError(err);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [handleError]
  );

  const searchJobs = useCallback(
    async (query: string, filters?: JobFilters) => {
      setLoading(true);
      setError(null);

      try {
        const searchResults = await JobsService.searchJobs(query, filters);
        setJobs(searchResults);
      } catch (err) {
        handleError(err);
      } finally {
        setLoading(false);
      }
    },
    [handleError]
  );

  // Write operations (requires JOB_POSTER role)
  const createJob = useCallback(
    async (
      jobData: CreateJobData,
      user: User | null,
      userProfile: UserProfile | null
    ): Promise<Job | null> => {
      setLoading(true);
      setError(null);

      try {
        const newJob = await JobsService.createJob(jobData, user, userProfile);

        // Add to local state
        setJobs((prevJobs) => [newJob, ...prevJobs]);

        return newJob;
      } catch (err) {
        handleError(err);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [handleError]
  );

  const updateJob = useCallback(
    async (
      jobId: string,
      updateData: UpdateJobData,
      user: User | null,
      userProfile: UserProfile | null
    ): Promise<Job | null> => {
      setLoading(true);
      setError(null);

      try {
        const updatedJob = await JobsService.updateJob(
          jobId,
          updateData,
          user,
          userProfile
        );

        // Update local state
        setJobs((prevJobs) =>
          prevJobs.map((job) => (job.id === jobId ? updatedJob : job))
        );

        return updatedJob;
      } catch (err) {
        handleError(err);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [handleError]
  );

  const deleteJob = useCallback(
    async (
      jobId: string,
      user: User | null,
      userProfile: UserProfile | null
    ): Promise<boolean> => {
      setLoading(true);
      setError(null);

      try {
        await JobsService.deleteJob(jobId, user, userProfile);

        // Remove from local state
        setJobs((prevJobs) => prevJobs.filter((job) => job.id !== jobId));

        return true;
      } catch (err) {
        handleError(err);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [handleError]
  );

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
  };

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
};
