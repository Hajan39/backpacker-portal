import { useAuth } from '@contexts/auth/auth-context';
import { useJobs } from '@contexts/jobs/jobs-context';
import { useUser } from '@contexts/user/user-context';
import { useNavigate } from '@tanstack/react-router';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { Job } from '@/types/jobs';
import { hasAnyRole } from '@/utils/auth-utils';
import { ErrorMessage } from '../../common/error-message';
import EditJobForm from '../../forms/jobs/edit-job-form';
import { CreateJobPageSEO } from '../../seo/seo-wrapper';
import { Route } from '../../../routes/me/jobs.$id';

const EditJobPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { profile, loading: profileLoading } = useUser();
  const { getJobById } = useJobs();
  const { id: jobId } = Route.useParams();

  const [job, setJob] = useState<Job | null>(null);
  const { data, isLoading: jobLoading, isError, error } = useQuery<Job | null, Error>({
    queryKey: ['job', jobId],
    queryFn: () => getJobById(jobId),
  });

  // Check if user has permission to edit jobs
  const canEditJobs = hasAnyRole(profile, ['JOB_POSTER', 'ADMIN']);

  // Spojit loading stavy
  const isLoading = jobLoading || profileLoading;

  useEffect(() => {
    setJob(data ?? null);
  }, [data]);

  const handleSuccess = () => {
    navigate({ to: '/me/jobs' });
  };

  const handleCancel = () => {
    navigate({ to: '/me/jobs' });
  };

  if (isLoading) {
    return (
      <CreateJobPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
              <span className="ml-3 text-gray-600">
                {t('common.loading', 'Loading...')}
              </span>
            </div>
          </div>
        </div>
      </CreateJobPageSEO>
    );
  }

  if (isError) {
    return (
      <CreateJobPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <ErrorMessage message={error?.message || 'Failed to load job.'} />
          </div>
        </div>
      </CreateJobPageSEO>
    );
  }

  if (!job) {
    return (
      <CreateJobPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <ErrorMessage message="Job not found." />
          </div>
        </div>
      </CreateJobPageSEO>
    );
  }

  if (!currentUser) {
    return (
      <CreateJobPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <ErrorMessage message="You must be logged in to edit jobs." />
          </div>
        </div>
      </CreateJobPageSEO>
    );
  }

  if (!profile) {
    return (
      <CreateJobPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <ErrorMessage message="Profile not found." />
          </div>
        </div>
      </CreateJobPageSEO>
    );
  }

  if (!canEditJobs) {
    return (
      <CreateJobPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <ErrorMessage
              message={t(
                'jobs.edit.noPermission',
                'You do not have permission to edit job offers. Contact an administrator to get the JOB_POSTER role.'
              )}
            />
          </div>
        </div>
      </CreateJobPageSEO>
    );
  }

  if (job.author_id !== currentUser.id) {
    return (
      <CreateJobPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <ErrorMessage message="You can only edit your own job offers." />
          </div>
        </div>
      </CreateJobPageSEO>
    );
  }

  return (
    <CreateJobPageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <EditJobForm
            job={job}
            onCancel={handleCancel}
            onSuccess={handleSuccess}
          />
        </div>
      </div>
    </CreateJobPageSEO>
  );
};

export default EditJobPage;
