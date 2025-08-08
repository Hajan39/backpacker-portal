import { useNavigate } from '@tanstack/react-router';
import type React from 'react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { useUser } from '../../contexts/user/user-context';
import { hasAnyRole } from '../../utils/auth-utils';
import { ErrorMessage } from '../common/error-message';
import CreateJobForm from '../forms/jobs/create-job-form';

const CreateJobPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { profile, loading } = useUser();

  // Check if user has permission to create jobs
  const canCreateJobs = hasAnyRole(profile, ['JOB_POSTER', 'ADMIN']);

  useEffect(() => {
    // Redirect if user is not authenticated
    if (!(loading || currentUser)) {
      navigate({ to: '/auth/login' });
      return;
    }

    // Redirect if user doesn't have permission
    if (!loading && profile && !canCreateJobs) {
      navigate({ to: '/jobs' });
      return;
    }
  }, [currentUser, profile, loading, canCreateJobs, navigate]);

  // Show loading while checking authentication and permissions
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-blue-600 border-b-2" />
            <span className="ml-3 text-gray-600">
              {t('common.loading', 'Načítání...')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Show error if user doesn't have permission
  if (profile && !canCreateJobs) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <ErrorMessage
            message={t(
              'jobs.create.noPermission',
              'Nemáte oprávnění k vytváření pracovních nabídek. Kontaktujte administrátora pro získání role JOB_POSTER.'
            )}
          />
        </div>
      </div>
    );
  }

  const handleSuccess = () => {
    navigate({ to: '/jobs' });
  };

  const handleCancel = () => {
    navigate({ to: '/jobs' });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <CreateJobForm onCancel={handleCancel} onSuccess={handleSuccess} />
      </div>
    </div>
  );
};

export default CreateJobPage;
