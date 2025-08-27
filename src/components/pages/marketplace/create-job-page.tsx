import { useAuth } from '@contexts/auth/auth-context';
import { useUser } from '@contexts/user/user-context';
import CreateJobForm from '@forms/jobs/create-job-form';
import { useNavigate } from '@tanstack/react-router';
import type React from 'react';
import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { hasAnyRole } from '@/utils/auth-utils';
import { ErrorMessage } from '../../common/error-message';
import { CreateJobPageSEO } from '../../seo/seo-wrapper';

const CreateJobPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { profile, loading } = useUser();

  // Check if user has permission to create jobs
  const canCreateJobs = hasAnyRole(profile, ['JOB_POSTER', 'ADMIN']);

  const handleSuccess = useCallback(() => {
    navigate({ to: '/marketplace/jobs' });
  }, [navigate]);

  const handleCancel = useCallback(() => {
    navigate({ to: '/marketplace/jobs' });
  }, [navigate]);

  useEffect(() => {
    // Redirect if user is not authenticated
    if (!(loading || currentUser)) {
      navigate({ to: '/' });
      return;
    }

    // Redirect if user doesn't have permission
    if (!loading && profile && !canCreateJobs) {
      navigate({ to: '/marketplace/jobs' });
      return;
    }
  }, [currentUser, profile, loading, canCreateJobs, navigate]);

  // Show loading while checking authentication and permissions
  if (loading) {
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

  // Show error if user doesn't have permission
  if (profile && !canCreateJobs) {
    return (
      <CreateJobPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <ErrorMessage
              message={t(
                'jobs.create.noPermission',
                'You do not have permission to create job offers. Contact an administrator to get the JOB_POSTER role.'
              )}
            />
          </div>
        </div>
      </CreateJobPageSEO>
    );
  }

  return (
    <CreateJobPageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <CreateJobForm onCancel={handleCancel} onSuccess={handleSuccess} />
        </div>
      </div>
    </CreateJobPageSEO>
  );
};

export default CreateJobPage;
