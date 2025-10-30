import { useAuth } from '@contexts/auth/auth-context';
import { JobsService } from '@services/jobs/jobs-service';
import { Link, useNavigate } from '@tanstack/react-router';
import type React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { Job } from '@/types/jobs';
import { MyJobsPageSEO } from '../../seo/seo-wrapper';

const MyJobsPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  if (!currentUser) {
    navigate({ to: '/' });
  }

  const {
    data: jobs = [],
    isLoading: loading,
    isError,
    error,
    refetch,
  } = useQuery<Job[], Error>(
    {
      queryKey: ['my-jobs', currentUser?.id],
      queryFn: () => JobsService.getMyJobs(currentUser!),
      enabled: !!currentUser,
    }
  );

  if (loading) {
    return (
      <MyJobsPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
              <span className="ml-3 text-gray-600">
                {t('common.loading', 'Loading...')}
              </span>
            </div>
          </div>
        </div>
      </MyJobsPageSEO>
    );
  }

  return (
    <MyJobsPageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="font-semibold text-2xl">
              {t('jobs.my.title', 'My Job Offers')}
            </h1>
            <Link
              className="inline-flex items-center rounded-md bg-primary-600 px-4 py-2 text-white hover:bg-primary-700"
              to="/me/jobs/create"
            >
              {t('jobs.create.new', 'Create Offer')}
            </Link>
          </div>
          {isError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700 text-sm">
              {(error as Error)?.message || t('common.error', 'Something went wrong')}
              <button className="ml-3 underline" onClick={() => refetch()} type="button">
                {t('common.retry', 'Retry')}
              </button>
            </div>
          )}
          {jobs.length === 0 ? (
            <div className="rounded-lg border bg-white p-8 text-center text-gray-600">
              {t('jobs.my.empty', "You don't have any job offers yet.")}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <div
                  className="rounded-lg border bg-white p-4 shadow-sm"
                  key={job.id}
                >
                  <div className="mb-1 font-medium text-lg">{job.title}</div>
                  <div className="text-gray-600 text-sm">
                    {job.company} • {job.location}
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <Link
                      className="inline-flex items-center rounded-md bg-gray-100 px-3 py-1.5 text-gray-800 text-sm hover:bg-gray-200"
                      params={{ jobId: job.id }}
                      to="/me/jobs/$jobId"
                    >
                      {t('jobs.viewDetails')}
                    </Link>
                    <Link
                      className="inline-flex items-center rounded-md bg-primary-600 px-3 py-1.5 text-sm text-white hover:bg-primary-700"
                      params={{ jobId: job.id }}
                      to="/marketplace/jobs/$jobId/edit"
                    >
                      {t('common.edit', 'Edit')}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </MyJobsPageSEO>
  );
};

export default MyJobsPage;
