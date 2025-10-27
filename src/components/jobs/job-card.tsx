import { Button } from '@ui/button';
import type { Timestamp } from 'firebase/firestore';
import i18n from 'i18next';
import type React from 'react';
import type { Job } from '@/types/jobs';
import { useTranslation } from '@/utils/i18n-helpers';

// Constants for magic numbers
const DAYS_IN_WEEK = 7;
const HOURS_IN_DAY = 24;
const MINUTES_IN_HOUR = 60;
const SECONDS_IN_MINUTE = 60;
const MILLISECONDS_IN_SECOND = 1000;
const MAX_TAGS_TO_SHOW = 3;

type JobCardProps = {
  job: Job;
  onViewDetails: (jobId: string) => void;
  canInteract?: boolean;
};

export const JobCard: React.FC<JobCardProps> = ({
  job,
  onViewDetails,
  canInteract = true,
}) => {
  const { t } = useTranslation();

  const formatDate = (date: Timestamp): string => {
    try {
      const dateObj = date.toDate();

      if (Number.isNaN(dateObj.getTime())) {
        return `${t('common.invalidDate', 'Invalid date')} ${JSON.stringify(date)}`;
      }

      return new Intl.DateTimeFormat(i18n.language, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(dateObj);
    } catch (error) {
      console.error('Error formatting date:', error, 'Input date:', date);
      return t('common.invalidDate', 'Invalid date');
    }
  };

  const isNewJob = (() => {
    try {
      const createdDate = job.createdAt.toDate();
      return (
        !Number.isNaN(createdDate.getTime()) &&
        Date.now() - createdDate.getTime() <
          DAYS_IN_WEEK *
            HOURS_IN_DAY *
            MINUTES_IN_HOUR *
            SECONDS_IN_MINUTE *
            MILLISECONDS_IN_SECOND
      );
    } catch {
      return false;
    }
  })();

  return (
    <div className="group rounded-xl border border-primary-100 bg-white p-6 shadow-lg transition-all hover:border-primary-300 hover:shadow-primary-500/20 hover:shadow-xl">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div className="flex-1">
          <div className="mb-3">
            <h3 className="font-bold text-gray-900 text-xl">{job.title}</h3>
            <p className="mt-1 font-medium text-primary-600">{job.company}</p>
          </div>
          <div className="mb-2 flex items-center justify-end">
            {isNewJob && (
              <span className="ml-3 rounded-full bg-primary-600 px-3 py-1 font-semibold text-white text-xs shadow-sm">
                {t('jobs.badge.new', 'New')}
              </span>
            )}
          </div>

          <div className="mb-3 flex flex-wrap items-center text-gray-600 text-sm">
            <span className="mr-4 flex items-center">
              <svg
                className="mr-1 h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>{t('jobs.common.location', 'Location')}</title>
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
              {job.location}
            </span>
            <span className="mr-4 flex items-center">
              <svg
                className="mr-1 h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>{t('jobs.common.duration', 'Duration')}</title>
                <path
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
              {job.duration}
            </span>
            <span className="mr-4 flex items-center">
              <svg
                className="mr-1 h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>{t('jobs.common.company', 'Company')}</title>
                <path
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
              {job.company}
            </span>
            {job.accommodation && (
              <span className="mr-4 flex items-center">
                <svg
                  className="mr-1 h-4 w-4"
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
                {t('jobs.accommodationIncluded', 'Accommodation included')}
              </span>
            )}
          </div>

          <p className="mb-4 line-clamp-3 text-gray-600">{job.description}</p>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-primary-100 px-3 py-1 font-medium text-primary-800 text-xs">
              {job.category}
            </span>
            {job.tags.slice(0, MAX_TAGS_TO_SHOW).map((tag) => (
              <span
                className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-800 text-xs"
                key={tag}
              >
                {tag}
              </span>
            ))}
            {job.tags.length > MAX_TAGS_TO_SHOW && (
              <span className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-800 text-xs">
                +{job.tags.length - MAX_TAGS_TO_SHOW}{' '}
                {t('jobs.moreTags', 'more')}
              </span>
            )}
          </div>

          <div className="mt-3 text-gray-500 text-xs">
            {t('jobs.createdAt', 'Created at')}: {formatDate(job.createdAt)}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 md:mt-0 md:ml-6">
          <div className="rounded-lg bg-white p-3 text-center shadow-sm ring-1 ring-primary-200">
            <div className="font-bold text-lg text-primary-800">
              {job.salary}
            </div>
          </div>
          {canInteract ? (
            <Button
              className="w-full"
              onClick={() => onViewDetails(job.id)}
              size="sm"
              variant="outline"
            >
              {t('jobs.viewDetails', 'View details')}
            </Button>
          ) : (
            <div className="p-2 text-center text-gray-500 text-sm">
              {t('jobs.loginRequired', 'Login required to view details')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
