import { createFileRoute, useNavigate } from '@tanstack/react-router';
import type { Timestamp } from 'firebase/firestore';
import i18n from 'i18next';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '../../components/common/error-message';
import { Button } from '../../components/ui/button';
import { useAuth } from '../../contexts/auth/auth-context';
import { useJobs } from '../../contexts/jobs/jobs-context';
import { useMessages } from '../../contexts/messages/messages-context';
import { useUser } from '../../contexts/user/user-context';
import type { Job } from '../../types/jobs';
import { hasAnyRole } from '../../utils/auth-utils';

const JobDetailPage = () => {
  const { jobId } = Route.useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { currentUser } = useAuth();
  const { profile } = useUser();
  const { getJobById, loading, error, clearError } = useJobs();
  const { openOrStartConversation } = useMessages();

  const [job, setJob] = useState<Job | null>(null);

  // Check if user can edit/delete this job
  const canEditJob =
    job &&
    hasAnyRole(profile, ['JOB_POSTER', 'ADMIN']) &&
    (profile?.role === 'ADMIN' || job.authorId === currentUser?.uid);

  useEffect(() => {
    const fetchJob = async () => {
      const fetchedJob = await getJobById(jobId);
      setJob(fetchedJob);
    };

    fetchJob();
  }, [jobId, getJobById]);

  const formatDate = (date: Timestamp): string => {
    try {
      const dateObj = date.toDate();

      if (Number.isNaN(dateObj.getTime())) {
        return t('common.invalidDate', 'Neplatné datum');
      }

      return new Intl.DateTimeFormat(i18n.language, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(dateObj);
    } catch (error) {
      console.error('Error formatting date:', error);
      return t('common.invalidDate', 'Neplatné datum');
    }
  };

  const handleBack = () => {
    navigate({ to: '/jobs' });
  };

  const handleEdit = () => {
    // TODO: Navigate to edit form when implemented
    console.log('Edit job:', jobId);
  };

  const handleApply = () => {
    // Start conversation with job author
    if (!job) {
      return;
    }
    if (!job.authorId) {
      return;
    }
    if (currentUser) {
      void openOrStartConversation({
        type: 'JOB',
        topicRef: { type: 'JOB', id: job.id },
        participantIds: [job.authorId],
      })
        .catch(() => {
          console.error('Error opening conversation');
        })
        .finally(() => navigate({ to: '/messages' }));
    } else {
      navigate({ to: '/messages' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
            <span className="ml-3 text-gray-600">
              {t('common.loading', 'Načítání...')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <ErrorMessage message={error} onDismiss={clearError} />
          </div>
          <Button onClick={handleBack} variant="secondary">
            {t('common.back', 'Zpět')}
          </Button>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="py-12 text-center">
            <div className="mb-4 text-gray-400">
              <svg
                className="mx-auto h-16 w-16"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Job not found</title>
                <path
                  d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.29.82-5.657 2.172M12 9a3 3 0 110-6 3 3 0 010 6z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1}
                />
              </svg>
            </div>
            <h3 className="mb-2 font-medium text-gray-900 text-lg">
              {t('jobs.notFound', 'Pracovní nabídka nebyla nalezena')}
            </h3>
            <p className="mb-4 text-gray-600">
              {t(
                'jobs.notFoundDescription',
                'Nabídka možná již neexistuje nebo byla smazána'
              )}
            </p>
            <Button onClick={handleBack} variant="secondary">
              {t('common.back', 'Zpět na přehled')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Back button */}
        <div className="mb-6">
          <Button onClick={handleBack} size="sm" variant="secondary">
            <svg
              className="mr-2 h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <title>Back arrow</title>
              <path
                d="M15 19l-7-7 7-7"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
              />
            </svg>
            {t('common.back', 'Zpět')}
          </Button>
        </div>

        {/* Job header */}
        <div className="mb-8 rounded-lg border border-gray-100 bg-white p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between">
            <div className="flex-1">
              <div className="mb-4 flex items-center">
                <h1 className="font-bold text-3xl text-gray-900">
                  {job.title}
                </h1>
                {/* Show "New" badge for jobs created in last 7 days */}
                {(() => {
                  try {
                    const createdDate = job.createdAt.toDate();
                    return (
                      !Number.isNaN(createdDate.getTime()) &&
                      Date.now() - createdDate.getTime() <
                        7 * 24 * 60 * 60 * 1000
                    );
                  } catch {
                    return false;
                  }
                })() && (
                  <span className="ml-4 rounded-full bg-secondary-100 px-3 py-1 font-medium text-secondary-800 text-sm">
                    {t('jobs.badge.new', 'Nové')}
                  </span>
                )}
              </div>

              <div className="mb-6 flex flex-wrap items-center gap-6 text-gray-600">
                <div className="flex items-center">
                  <svg
                    className="mr-2 h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <title>Company</title>
                    <path
                      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                    />
                  </svg>
                  <span className="font-medium">{job.company}</span>
                </div>

                <div className="flex items-center">
                  <svg
                    className="mr-2 h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <title>Location</title>
                    <path
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                    />
                    <path
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                    />
                  </svg>
                  <span>{job.location}</span>
                </div>

                <div className="flex items-center">
                  <svg
                    className="mr-2 h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <title>Duration</title>
                    <path
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                    />
                  </svg>
                  <span>{job.duration}</span>
                </div>

                {job.accommodation && (
                  <div className="flex items-center">
                    <svg
                      className="mr-2 h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <title>Accommodation</title>
                      <path
                        d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2 2z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                      <path
                        d="M8 21v-4a2 2 0 012-2h4a2 2 0 012 2v4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                    </svg>
                    <span>
                      {t('jobs.accommodationIncluded', 'Ubytování zahrnuto')}
                    </span>
                  </div>
                )}
              </div>

              <div className="mb-6">
                <span className="rounded-full bg-primary-100 px-4 py-2 font-medium text-primary-800 text-sm">
                  {job.category}
                </span>
              </div>

              <div className="text-gray-500 text-sm">
                {t('jobs.createdAt', 'Vytvořeno')}: {formatDate(job.createdAt)}
              </div>
            </div>

            <div className="mt-6 lg:mt-0 lg:ml-8">
              <div className="text-center">
                <div className="mb-4 font-bold text-4xl text-gray-900">
                  {job.salary}
                </div>
                <div className="space-y-2">
                  <Button className="w-full" onClick={handleApply}>
                    {t('jobs.apply', 'Odpovědět na nabídku')}
                  </Button>
                  {canEditJob && (
                    <Button
                      className="w-full"
                      onClick={handleEdit}
                      variant="outline"
                    >
                      {t('jobs.edit', 'Upravit nabídku')}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Job description */}
        <div className="mb-8 rounded-lg border border-gray-100 bg-white p-8 shadow-sm">
          <h2 className="mb-4 font-semibold text-gray-900 text-xl">
            {t('jobs.description', 'Popis pozice')}
          </h2>
          <div className="prose max-w-none text-gray-700">
            <p className="whitespace-pre-wrap leading-relaxed">
              {job.description}
            </p>
          </div>
        </div>

        {/* Tags */}
        {job.tags.length > 0 && (
          <div className="mb-8 rounded-lg border border-gray-100 bg-white p-8 shadow-sm">
            <h2 className="mb-4 font-semibold text-gray-900 text-xl">
              {t('jobs.tags', 'Klíčová slova')}
            </h2>
            <div className="flex flex-wrap gap-2">
              {job.tags.map((tag) => (
                <span
                  className="rounded-full bg-gray-100 px-4 py-2 font-medium text-gray-800 text-sm"
                  key={tag}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Additional info */}
        <div className="rounded-lg border border-gray-100 bg-white p-8 shadow-sm">
          <h2 className="mb-4 font-semibold text-gray-900 text-xl">
            {t('jobs.additionalInfo', 'Další informace')}
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="font-medium text-gray-900 text-sm">
                {t('jobs.filters.category', 'Kategorie')}
              </dt>
              <dd className="mt-1 text-gray-700 text-sm">{job.category}</dd>
            </div>
            <div>
              <dt className="font-medium text-gray-900 text-sm">
                {t('jobs.filters.duration', 'Délka trvání')}
              </dt>
              <dd className="mt-1 text-gray-700 text-sm">{job.duration}</dd>
            </div>
            <div>
              <dt className="font-medium text-gray-900 text-sm">
                {t('jobs.filters.accommodation', 'Ubytování')}
              </dt>
              <dd className="mt-1 text-gray-700 text-sm">
                {job.accommodation
                  ? t('jobs.filters.accommodationProvided', 'Zahrnuto')
                  : t('jobs.filters.accommodationNotProvided', 'Nezahrnuto')}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-gray-900 text-sm">
                {t('jobs.salary', 'Mzda')}
              </dt>
              <dd className="mt-1 text-gray-700 text-sm">{job.salary}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
};

export const Route = createFileRoute('/jobs/$jobId')({
  component: JobDetailPage,
});
